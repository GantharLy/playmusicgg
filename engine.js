// Motor del juego. Solo corre en el móvil que crea la sala (anfitrión), que es quien
// decide canciones, tiempos y puntos. Cada jugador recibe una "vista" de la partida sin
// las respuestas (viewFor). El motor no toca la interfaz ni la red: todo entra por
// action() y sale por emit().

import { CONFIG } from './config.js';
import { GENRES, CONFUSABLE, mainArtist } from './songs.js';
import { normalize, wordMatches, shuffle, clamp } from './text.js';
import { pickCloze } from './lyrics.js';

const P = CONFIG.POINTS;
const pts = (n) => `${n} punto${Math.abs(n) === 1 ? '' : 's'}`;

export const ROUND_TYPES = {
  intro: {
    name: 'Sin letra',
    desc: `Suena una versión instrumental (sin voz) de la canción. El primero que acierte el título gana ${pts(P.intro)}. Si fallas, te quedas fuera de esa canción.`,
  },
  year: {
    name: 'Adivina el año',
    desc: `Ves la canción y suena un fragmento. Di en qué año salió: el que más se acerque gana ${pts(P.yearClosest)}, y si clavas el año, ${pts(P.yearExact)}.`,
  },
  genre: {
    name: 'Adivina el género',
    desc: `Aparece el nombre de una canción. Elige su género: cada acierto vale ${pts(P.genre)}.`,
  },
  flash: {
    name: '1 · 2 · 5 segundos',
    desc: `Suena 1 segundo de la canción. Si nadie acierta, 2 segundos; después, 5. Vale ${P.flash.join(', ')} puntos según cuándo aciertes.`,
  },
  artist: {
    name: 'Adivina el cantante',
    desc: `Suena un fragmento. El primero que acierte quién canta gana ${pts(P.artist)}.`,
  },
  lyrics: {
    name: 'Completa la letra',
    desc: `Aparecen unos versos con una palabra tapada. Escríbela: el primero que acierte gana ${pts(P.lyrics)} (tienes ${P.lyricsAttempts} intentos).`,
  },
  mime: {
    name: 'Mímica',
    desc: `Uno ve el título de una canción y lo representa sin hablar ni tararear. Si el otro lo adivina, gana ${pts(P.mimeGuessed)}; si no, pierde ${pts(-P.mimeFailed)}. Después se cambian los papeles.`,
  },
};

export function defaultSettings() {
  return {
    lang: 'mix', // mix | es | en
    rounds: [
      { type: 'intro', on: true, count: 3 },
      { type: 'flash', on: true, count: 3 },
      { type: 'artist', on: true, count: 3 },
      { type: 'year', on: true, count: 3 },
      { type: 'genre', on: true, count: 3 },
      { type: 'lyrics', on: true, count: 3 },
      { type: 'mime', on: true, count: 1 }, // por jugador
    ],
  };
}

const clone = (x) => JSON.parse(JSON.stringify(x));

export class GameEngine {
  constructor({ catalog, music, emit, rng = Math.random, now = () => Date.now(), timers } = {}) {
    this.catalog = catalog;
    this.music = music;
    this.emit = emit || (() => {});
    this.rng = rng;
    this.now = now;
    this.timers = timers || { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) };
    this.handles = new Set();
    this.used = new Set();
    this.token = 0; // invalida tareas asíncronas viejas
    this.secret = null;
    this.s = {
      phase: 'lobby', // lobby | round-intro | loading | question | reveal | final
      players: {},
      order: [],
      settings: defaultSettings(),
      plan: [],
      roundIdx: -1,
      round: null,
      qIdx: 0,
      q: null,
      reveal: null,
      deadlineAt: null,
      notice: null,
      history: [], // una entrada por canción jugada (marcador)
    };
  }

  // ---------- utilidades ----------
  later(fn, ms) {
    const h = { id: null };
    h.id = this.timers.set(() => { this.handles.delete(h); fn(); }, ms);
    this.handles.add(h);
  }

  clearTimers() {
    for (const h of this.handles) this.timers.clear(h.id);
    this.handles.clear();
  }

  publish() { this.emit({ type: 'state' }); }

  playClip(uri, startMs, durMs) {
    if (!uri) return;
    this.emit({ type: 'audio', cmd: { op: 'play', uri, startMs, durMs } });
  }

  stopAudio() { this.emit({ type: 'audio', cmd: { op: 'stop' } }); }

  active() { return this.s.order.filter((p) => this.s.players[p]?.connected); }

  other(pid) { return this.active().find((p) => p !== pid) || null; }

  // ---------- jugadores y ajustes ----------
  addPlayer(pid, name) {
    const p = this.s.players[pid];
    if (p) { p.name = name || p.name; p.connected = true; } else {
      this.s.players[pid] = { name: name || pid, score: 0, connected: true };
      this.s.order.push(pid);
    }
    this.publish();
  }

  setConnected(pid, connected) {
    if (!this.s.players[pid]) return;
    this.s.players[pid].connected = connected;
    // Si el que se va estaba bloqueando una pregunta, la resolvemos.
    const q = this.s.q;
    if (!connected && this.s.phase === 'question' && q && q.mode === 'simul') {
      if (this.active().every((p) => this.secret.answers[p] !== undefined)) { this.resolveSimul(); return; }
    }
    this.publish();
  }

  setSettings(settings) {
    if (this.s.phase !== 'lobby' && this.s.phase !== 'final') return;
    const d = defaultSettings();
    this.s.settings = {
      lang: ['mix', 'es', 'en'].includes(settings?.lang) ? settings.lang : d.lang,
      rounds: d.rounds.map((r) => {
        const x = settings?.rounds?.find((y) => y.type === r.type) || { ...r, on: false };
        return { type: r.type, on: !!x.on, count: clamp(Number(x.count) || r.count, 1, 10) };
      }),
    };
    this.publish();
  }

  // ---------- flujo de la partida ----------
  start() {
    this.clearTimers();
    this.token++;
    for (const p of Object.values(this.s.players)) p.score = 0;
    this.used.clear();
    this.s.history = [];
    const n = Math.max(1, this.active().length);
    this.s.plan = this.s.settings.rounds.filter((r) => r.on).map((r) => ({
      type: r.type,
      total: r.type === 'mime' ? r.count * n : r.count,
    }));
    this.s.roundIdx = -1;
    this.s.notice = null;
    if (!this.s.plan.length) { this.s.notice = 'Activa al menos una prueba.'; this.publish(); return; }
    this.nextRound();
  }

  nextRound() {
    this.clearTimers();
    this.s.roundIdx++;
    if (this.s.roundIdx >= this.s.plan.length) { this.finish(); return; }
    const r = this.s.plan[this.s.roundIdx];
    this.s.round = { ...r, ...ROUND_TYPES[r.type], index: this.s.roundIdx, count: this.s.plan.length };
    this.s.qIdx = 0;
    this.s.q = null;
    this.s.reveal = null;
    this.s.phase = 'round-intro';
    this.s.deadlineAt = this.now() + CONFIG.TIMES.roundIntro;
    this.publish();
    this.later(() => this.nextQuestion(), CONFIG.TIMES.roundIntro);
  }

  async nextQuestion() {
    this.clearTimers();
    const round = this.s.round;
    if (this.s.qIdx >= round.total) { this.nextRound(); return; }
    this.s.phase = 'loading';
    this.s.q = null;
    this.s.reveal = null;
    this.s.deadlineAt = null;
    this.publish();
    const my = ++this.token;
    const data = await this.prepare(round.type);
    if (my !== this.token) return;
    if (!data) {
      this.s.notice = this.lastError
        ? `No he podido preparar más canciones (${this.lastError}). Paso a la siguiente prueba.`
        : 'No quedan canciones para esta prueba. Paso a la siguiente.';
      this.nextRound();
      return;
    }
    this.s.notice = null;
    this.s.qIdx++;
    this.begin(round.type, data);
  }

  pickSong() {
    const lang = this.s.settings.lang;
    const pool = this.catalog.filter((s) => !this.used.has(s.id) && (lang === 'mix' || s.lang === lang));
    if (!pool.length) return null;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  async prepare(type) {
    this.lastError = null;
    for (let tries = 0; tries < 8; tries++) {
      const song = this.pickSong();
      if (!song) return null;
      this.used.add(song.id);
      let info;
      try {
        info = await this.music.prepare(song, { instrumental: type === 'intro', lyrics: type === 'lyrics' });
      } catch (e) {
        this.lastError = e?.message || String(e);
        if (type === 'mime' || type === 'genre') return { song, info: {} }; // se pueden jugar sin audio
        continue;
      }
      if (!info?.uri && type !== 'mime' && type !== 'genre') {
        if (type === 'intro') this.lastError = 'no hay versiones instrumentales';
        continue;
      }
      if (type === 'lyrics') {
        const cloze = pickCloze(info.lines, this.rng);
        if (!cloze) { this.lastError = 'sin letra disponible'; continue; }
        info.cloze = cloze;
      }
      return { song, info };
    }
    return null;
  }

  // ---------- opciones ----------
  titleOptions(song) {
    const seen = new Set([normalize(song.title)]);
    const others = shuffle(this.catalog.filter((s) => s.id !== song.id), this.rng)
      .sort((a, b) => (a.lang === song.lang ? 0 : 1) - (b.lang === song.lang ? 0 : 1));
    const opts = [song.title];
    for (const s of others) {
      const n = normalize(s.title);
      if (seen.has(n)) continue;
      seen.add(n);
      opts.push(s.title);
      if (opts.length === 4) break;
    }
    return shuffle(opts, this.rng);
  }

  artistOptions(song) {
    const key = (a) => normalize(mainArtist(a));
    const seen = new Set([key(song.artist)]);
    const others = shuffle(this.catalog, this.rng)
      .sort((a, b) => (a.lang === song.lang ? 0 : 1) - (b.lang === song.lang ? 0 : 1));
    const opts = [mainArtist(song.artist)];
    for (const s of others) {
      const k = key(s.artist);
      if (seen.has(k)) continue;
      seen.add(k);
      opts.push(mainArtist(s.artist));
      if (opts.length === 4) break;
    }
    return shuffle(opts, this.rng);
  }

  genreOptions(song) {
    const bad = new Set([song.genre, ...(CONFUSABLE[song.genre] || [])]);
    const pool = shuffle(Object.keys(GENRES).filter((g) => !bad.has(g)), this.rng).slice(0, 3);
    return shuffle([song.genre, ...pool], this.rng).map((g) => GENRES[g]);
  }

  // ---------- preguntas ----------
  begin(type, { song, info }) {
    const T = CONFIG.TIMES;
    const C = CONFIG.CLIPS;
    const base = { id: this.token, type, num: this.s.qIdx, total: this.s.round.total, locked: {}, answered: {}, attempts: {} };
    this.secret = { song, info, answers: {}, correct: null, deltas: {} };
    let q;
    let clip = null;
    let answerMs = null;

    switch (type) {
      case 'intro': {
        clip = { startMs: C.introStartMs, durMs: C.introMs };
        q = { ...base, mode: 'buzz', input: 'choice', prompt: '¿Qué canción es?', options: this.titleOptions(song), allowReplay: true };
        this.secret.correct = song.title;
        answerMs = T.intro;
        break;
      }
      case 'flash': {
        clip = { startMs: C.flashStartMs, durMs: 1000 };
        q = { ...base, mode: 'buzz', input: 'choice', prompt: '¿Qué canción es?', options: this.titleOptions(song), stage: 0, allowReplay: false };
        this.secret.correct = song.title;
        answerMs = T.flashStage;
        break;
      }
      case 'artist': {
        clip = { startMs: C.otherStartMs, durMs: C.artistMs };
        q = { ...base, mode: 'buzz', input: 'choice', prompt: '¿Quién canta?', options: this.artistOptions(song), allowReplay: true };
        this.secret.correct = mainArtist(song.artist);
        answerMs = T.artist;
        break;
      }
      case 'year': {
        clip = { startMs: C.otherStartMs, durMs: C.yearMs };
        q = { ...base, mode: 'simul', input: 'year', prompt: '¿En qué año salió?', song: { title: song.title, artist: song.artist }, allowReplay: true };
        this.secret.correct = song.year;
        answerMs = T.year;
        break;
      }
      case 'genre': {
        q = { ...base, mode: 'simul', input: 'choice', prompt: '¿De qué género es?', song: { title: song.title, artist: song.artist }, options: this.genreOptions(song) };
        this.secret.correct = GENRES[song.genre];
        answerMs = T.genre;
        break;
      }
      case 'lyrics': {
        q = { ...base, mode: 'buzz', input: 'text', prompt: 'Completa la palabra que falta', cloze: info.cloze.shown, song: { artist: song.artist } };
        this.secret.correct = info.cloze.answer;
        answerMs = T.lyrics;
        break;
      }
      case 'mime': {
        const actors = this.active();
        const actor = actors[(this.s.qIdx - 1) % Math.max(1, actors.length)] || this.s.order[0];
        q = { ...base, mode: 'mime', input: 'mime', actor, started: false, timeUp: false, skipsLeft: 1, secretFor: { [actor]: { title: song.title, artist: song.artist } } };
        this.secret.correct = song.title;
        break;
      }
      default: throw new Error(`Tipo desconocido: ${type}`);
    }

    this.s.q = q;
    this.s.reveal = null;
    this.s.phase = 'question';
    if (clip && info.uri) {
      q.clip = { uri: info.uri, ...clip };
      this.playClip(info.uri, clip.startMs, clip.durMs);
    }
    if (answerMs) this.setDeadline(answerMs);
    this.publish();
  }

  setDeadline(ms) {
    this.clearTimers();
    this.s.deadlineAt = this.now() + ms;
    const my = this.token;
    const stage = this.s.q?.stage;
    this.later(() => { if (my === this.token && this.s.q?.stage === stage) this.onTimeout(); }, ms);
  }

  onTimeout() {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q) return;
    if (q.mode === 'simul') this.resolveSimul();
    else if (q.type === 'flash') this.nextFlashStage();
    else this.doReveal([]);
  }

  nextFlashStage() {
    const q = this.s.q;
    q.stage++;
    if (q.stage > 2) { this.doReveal([]); return; }
    q.locked = {};
    const dur = [1000, 2000, 5000][q.stage];
    q.clip = { ...q.clip, durMs: dur };
    this.playClip(q.clip.uri, q.clip.startMs, dur);
    this.setDeadline(CONFIG.TIMES.flashStage);
    this.publish();
  }

  isCorrect(value) {
    const c = this.secret.correct;
    const q = this.s.q;
    if (q.input === 'text') return wordMatches(value, c);
    return normalize(value) === normalize(c);
  }

  award(pid, pts) {
    if (!pid || !this.s.players[pid] || !pts) return;
    this.s.players[pid].score += pts;
    this.secret.deltas[pid] = (this.secret.deltas[pid] || 0) + pts;
  }

  answer(pid, value, qid) {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q || (qid != null && qid !== q.id)) return;
    if (!this.s.players[pid]) return;

    if (q.mode === 'buzz') {
      if (q.locked[pid]) return;
      if (this.isCorrect(value)) {
        const P = CONFIG.POINTS;
        const pts = q.type === 'flash' ? P.flash[q.stage] : P[q.type];
        this.award(pid, pts);
        this.secret.answers[pid] = value;
        this.doReveal([pid]);
        return;
      }
      if (q.input === 'text') {
        q.attempts[pid] = (q.attempts[pid] || 0) + 1;
        if (q.attempts[pid] >= CONFIG.POINTS.lyricsAttempts) q.locked[pid] = true;
      } else {
        q.locked[pid] = true;
      }
      q.lastWrong = { pid, value: String(value).slice(0, 40) };
      if (this.active().every((p) => q.locked[p])) {
        if (q.type === 'flash') this.nextFlashStage(); else this.doReveal([]);
        return;
      }
      this.publish();
      return;
    }

    if (q.mode === 'simul') {
      if (this.secret.answers[pid] !== undefined) return;
      this.secret.answers[pid] = value;
      q.answered[pid] = true;
      if (this.active().every((p) => this.secret.answers[p] !== undefined)) this.resolveSimul();
      else this.publish();
    }
  }

  resolveSimul() {
    const q = this.s.q;
    const P = CONFIG.POINTS;
    const answers = this.secret.answers;
    const winners = [];
    if (q.type === 'year') {
      const target = this.secret.correct;
      const diffs = Object.entries(answers)
        .map(([pid, v]) => [pid, Math.abs(Number(v) - target)])
        .filter(([, d]) => Number.isFinite(d));
      const exact = diffs.filter(([, d]) => d === 0).map(([p]) => p);
      if (exact.length) {
        exact.forEach((p) => { this.award(p, P.yearExact); winners.push(p); });
      } else if (diffs.length) {
        const min = Math.min(...diffs.map(([, d]) => d));
        if (min <= P.yearMaxDiff) {
          diffs.filter(([, d]) => d === min).forEach(([p]) => { this.award(p, P.yearClosest); winners.push(p); });
        }
      }
    } else {
      for (const [pid, v] of Object.entries(answers)) {
        if (this.isCorrect(v)) { this.award(pid, P[q.type]); winners.push(pid); }
      }
    }
    this.doReveal(winners);
  }

  // ---------- mímica ----------
  mime(pid, action) {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q || q.mode !== 'mime' || pid !== q.actor) return;
    if (action.type === 'mime-start' && !q.started) {
      q.started = true;
      const my = this.token;
      this.s.deadlineAt = this.now() + CONFIG.TIMES.mime;
      this.later(() => { if (my === this.token && this.s.q === q) { q.timeUp = true; this.publish(); } }, CONFIG.TIMES.mime);
      this.publish();
    } else if (action.type === 'mime-skip' && !q.started && q.skipsLeft > 0) {
      q.skipsLeft--;
      const my = ++this.token;
      q.id = my;
      this.prepare('mime').then((data) => {
        if (my !== this.token || !data) return;
        this.secret = { song: data.song, info: data.info, answers: {}, correct: data.song.title, deltas: {} };
        q.secretFor = { [q.actor]: { title: data.song.title, artist: data.song.artist } };
        this.publish();
      });
    } else if (action.type === 'mime-result' && q.started) {
      const guesser = this.other(q.actor);
      const P = CONFIG.POINTS;
      if (guesser) this.award(guesser, action.guessed ? P.mimeGuessed : P.mimeFailed);
      this.doReveal(action.guessed && guesser ? [guesser] : [], { guessed: !!action.guessed, actor: q.actor });
    }
  }

  // ---------- solución ----------
  doReveal(winners, extra = {}) {
    this.clearTimers();
    this.token++;
    const q = this.s.q;
    const { song, info } = this.secret;
    const answers = {};
    if (q.mode === 'simul') for (const [p, v] of Object.entries(this.secret.answers)) answers[p] = v;
    this.s.reveal = {
      correct: String(this.secret.correct),
      song: { title: song.title, artist: song.artist, year: song.year, genre: GENRES[song.genre], image: info?.image || null },
      winners,
      deltas: { ...this.secret.deltas },
      answers,
      cloze: q.type === 'lyrics' ? q.cloze.map((l) => l.replace('_____', `[${this.secret.correct}]`)) : null,
      ...extra,
    };
    this.s.phase = 'reveal';
    this.s.deadlineAt = this.now() + CONFIG.TIMES.reveal;
    const revealUri = info?.revealUri || info?.uri;
    if (revealUri) this.playClip(revealUri, CONFIG.CLIPS.revealStartMs, CONFIG.TIMES.revealClip);
    this.s.history.push({
      round: q.type,
      title: song.title,
      artist: song.artist,
      deltas: { ...this.secret.deltas },
      ...(q.type === 'mime' ? { actor: extra.actor } : {}),
    });
    this.publish();
    const my = this.token;
    this.later(() => { if (my === this.token) this.goNext(); }, CONFIG.TIMES.reveal);
  }

  goNext() {
    this.clearTimers();
    this.stopAudio();
    this.nextQuestion();
  }

  finish() {
    this.clearTimers();
    this.token++;
    this.stopAudio();
    this.s.phase = 'final';
    this.s.q = null;
    this.s.reveal = null;
    this.s.deadlineAt = null;
    const scores = this.s.order.map((p) => [p, this.s.players[p].score]);
    const max = Math.max(...scores.map(([, s]) => s));
    this.s.winners = scores.filter(([, s]) => s === max).map(([p]) => p);
    this.publish();
  }

  // ---------- entrada única de acciones ----------
  action(pid, a) {
    if (!a || typeof a !== 'object') return;
    const host = this.s.order[0];
    switch (a.type) {
      case 'answer': this.answer(pid, a.value, a.qid); break;
      case 'next':
        if (this.s.phase === 'reveal') this.goNext();
        else if (this.s.phase === 'round-intro') this.nextQuestion();
        break;
      case 'mime-start': case 'mime-skip': case 'mime-result': this.mime(pid, a); break;
      case 'settings': if (pid === host) this.setSettings(a.settings); break;
      case 'start': if (pid === host && (this.s.phase === 'lobby' || this.s.phase === 'final')) this.start(); break;
      case 'lobby': if (pid === host) { this.clearTimers(); this.token++; this.stopAudio(); this.s.phase = 'lobby'; this.s.q = null; this.s.reveal = null; this.publish(); } break;
      default: break;
    }
  }

  // ---------- lo que ve cada jugador ----------
  viewFor(pid) {
    const v = clone(this.s);
    if (v.q?.secretFor) {
      v.q.secret = v.q.secretFor[pid] || null;
      delete v.q.secretFor;
    }
    v.you = pid;
    v.remainingMs = v.deadlineAt ? Math.max(0, v.deadlineAt - this.now()) : null;
    delete v.deadlineAt;
    return v;
  }
}
