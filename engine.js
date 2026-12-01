// Motor del juego. Solo corre en el móvil que crea la sala (anfitrión), que es quien
// decide canciones, tiempos y puntos. Cada jugador recibe una "vista" de la partida sin
// las respuestas (viewFor). El motor no toca la interfaz ni la red: todo entra por
// action() y sale por emit().
//
// Reglas generales:
// - Las respuestas se escriben (no hay opciones) y se comparan con tolerancia (match.js).
// - Los dos jugadores responden y los dos pueden puntuar.
// - Para pasar de la presentación de una prueba o de la solución de una canción,
//   los dos jugadores tienen que pulsar "Siguiente".

import { CONFIG } from './config.js';
import { genreLabel } from './songs.js';
import { clamp } from './text.js';
import { pickCloze } from './lyrics.js';
import { matchSongTitle, matchArtist, matchGenre, matchWord } from './match.js';
import { mainArtist } from './songs.js';

const P = CONFIG.POINTS;
const pts = (n) => `${n} punto${Math.abs(n) === 1 ? '' : 's'}`;
const secs = (ms) => `${Math.round(ms / 1000)} s`;

export const ROUND_TYPES = {
  intro: {
    name: 'Sin letra',
    desc: `Suena una versión instrumental (sin voz). Escribe el título de la canción: si aciertas, ${pts(P.intro)}.`,
  },
  flash: {
    name: '1 · 2 · 5 segundos',
    desc: `Suena 1 segundo de la canción; luego 2 y luego 5. Escribe el título: vale ${P.flash.join(', ')} puntos según en qué fase aciertes.`,
  },
  artist: {
    name: 'Adivina el cantante',
    desc: `Suena un fragmento. Escribe quién canta: si aciertas, ${pts(P.artist)}.`,
  },
  year: {
    name: 'Adivina el año',
    desc: `Ves la canción y suena un fragmento. Elige en qué año salió: el que más se acerque gana ${pts(P.yearClosest)}, y si clavas el año, ${pts(P.yearExact)}.`,
  },
  genre: {
    name: 'Adivina el género',
    desc: `Ves la canción y suena un fragmento. Escribe su género (pop, rock, reguetón, rap…): si aciertas, ${pts(P.genre)}.`,
  },
  lyrics: {
    name: 'Completa la letra',
    desc: `Aparecen unos versos con una palabra tapada. Escríbela: si aciertas, ${pts(P.lyrics)}.`,
  },
  mime: {
    name: 'Mímica',
    desc: `Uno ve el título de una canción y lo representa sin hablar ni tararear; el otro escribe el título. Si lo adivina, gana ${pts(P.mimeGuessed)}; si no, el que hace la mímica pierde ${pts(-P.mimeFailed)}. Después se cambian los papeles.`,
  },
};

export const GENRE_HINT = 'pop, rock, indie, metal, reguetón, rap, R&B / soul, electrónica, funk / disco, flamenco / rumba, salsa / bachata, balada';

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
    this.allTitles = [...new Set(catalog.map((x) => x.title))];
    this.allArtists = [...new Set(catalog.map((x) => x.artist))];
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
      ready: {}, // quién ha pulsado "Siguiente"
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
    if (!connected) {
      // Si los que quedan ya han terminado / están listos, no esperamos al que se fue.
      if (this.s.phase === 'question' && this.s.q?.mode === 'answer' && this.allFinished()) { this.onAllFinished(); return; }
      if ((this.s.phase === 'reveal' || this.s.phase === 'round-intro') && this.allReady()) { this.advance(); return; }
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
    this.s.ready = {};
    this.s.phase = 'round-intro';
    this.s.deadlineAt = null; // se espera a que los dos pulsen "Siguiente"
    this.publish();
  }

  async nextQuestion() {
    this.clearTimers();
    const round = this.s.round;
    if (this.s.qIdx >= round.total) { this.nextRound(); return; }
    this.s.phase = 'loading';
    this.s.q = null;
    this.s.reveal = null;
    this.s.ready = {};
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

  // Los dos han pulsado "Siguiente"
  allReady() { return this.active().every((p) => this.s.ready[p]); }

  advance() {
    this.clearTimers();
    this.stopAudio();
    this.s.ready = {};
    this.nextQuestion();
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

  // ---------- preguntas ----------
  begin(type, { song, info }) {
    const T = CONFIG.TIMES;
    const C = CONFIG.CLIPS;
    const base = {
      id: this.token, type, num: this.s.qIdx, total: this.s.round.total,
      mode: 'answer', input: 'text',
      done: {},      // ha acertado
      out: {},       // sin intentos (en esta fase)
      attempts: {},  // intentos gastados (en esta fase)
      maxAttempts: P.attempts,
    };
    this.secret = { song, info, answers: {}, hits: {}, correct: null, deltas: {} };
    let q;
    let clip = null;
    let answerMs = null;

    switch (type) {
      case 'intro':
        clip = { startMs: C.introStartMs, durMs: C.introMs };
        q = { ...base, prompt: '¿Qué canción es?', placeholder: 'Título de la canción', allowReplay: true };
        this.secret.correct = song.title;
        answerMs = T.intro;
        break;
      case 'flash':
        clip = { startMs: C.flashStartMs, durMs: 1000 };
        q = { ...base, prompt: '¿Qué canción es?', placeholder: 'Título de la canción', stage: 0, allowReplay: true };
        this.secret.correct = song.title;
        answerMs = T.flashStage;
        break;
      case 'artist':
        clip = { startMs: C.otherStartMs, durMs: C.artistMs };
        q = { ...base, prompt: '¿Quién canta?', placeholder: 'Cantante o grupo', allowReplay: true };
        this.secret.correct = mainArtist(song.artist);
        answerMs = T.artist;
        break;
      case 'year':
        clip = { startMs: C.otherStartMs, durMs: C.yearMs };
        q = { ...base, input: 'year', maxAttempts: 1, prompt: '¿En qué año salió?', song: { title: song.title, artist: song.artist }, allowReplay: true };
        this.secret.correct = song.year;
        answerMs = T.year;
        break;
      case 'genre':
        clip = { startMs: C.otherStartMs, durMs: C.genreMs };
        q = { ...base, prompt: '¿De qué género es?', placeholder: 'Género', hint: GENRE_HINT, song: { title: song.title, artist: song.artist }, allowReplay: true };
        this.secret.correct = genreLabel(song);
        answerMs = T.genre;
        break;
      case 'lyrics':
        q = { ...base, prompt: 'Completa la palabra que falta', placeholder: 'La palabra que falta', cloze: info.cloze.shown, song: { artist: song.artist } };
        this.secret.correct = info.cloze.answer;
        answerMs = T.lyrics;
        break;
      case 'mime': {
        const actors = this.active();
        const actor = actors[(this.s.qIdx - 1) % Math.max(1, actors.length)] || this.s.order[0];
        q = { ...base, mode: 'mime', input: 'mime', placeholder: 'Título de la canción', actor, started: false, skipsLeft: 1, secretFor: { [actor]: { title: song.title, artist: song.artist } } };
        this.secret.correct = song.title;
        break;
      }
      default: throw new Error(`Tipo desconocido: ${type}`);
    }

    this.s.q = q;
    this.s.reveal = null;
    this.s.ready = {};
    this.s.phase = 'question';
    if (clip && info.uri) {
      q.clip = { uri: info.uri, ...clip };
      this.playClip(info.uri, clip.startMs, clip.durMs);
    }
    // En 1-2-5 el tiempo no corre mientras suena el fragmento.
    if (answerMs) this.setDeadline(answerMs, type === 'flash' ? 1000 + CONFIG.CLIPS.flashHoldMs : 0);
    this.publish();
  }

  // ms: tiempo para responder. holdMs: espera antes de que empiece a contar
  // (mientras suena el fragmento); la barra se queda llena durante ese rato.
  setDeadline(ms, holdMs = 0) {
    this.clearTimers();
    this.s.deadlineAt = this.now() + holdMs + ms;
    if (this.s.q) this.s.q.answerMs = ms;
    const my = this.token;
    const stage = this.s.q?.stage;
    this.later(() => { if (my === this.token && this.s.q?.stage === stage) this.onTimeout(); }, holdMs + ms);
  }

  onTimeout() {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q) return;
    if (q.type === 'flash') this.nextFlashStage();
    else this.resolve();
  }

  nextFlashStage() {
    const q = this.s.q;
    if (q.stage >= 2 || this.active().every((p) => q.done[p])) { this.resolve(); return; }
    q.stage++;
    q.out = {};
    q.attempts = {};
    const dur = [1000, 2000, 5000][q.stage];
    q.clip = { ...q.clip, durMs: dur };
    this.playClip(q.clip.uri, q.clip.startMs, dur);
    this.setDeadline(CONFIG.TIMES.flashStage, dur + CONFIG.CLIPS.flashHoldMs);
    this.publish();
  }

  isCorrect(type, value) {
    const { song, correct } = this.secret;
    switch (type) {
      case 'intro': case 'flash': return matchSongTitle(value, song, this.catalog);
      case 'artist': return matchArtist(value, song.artist, this.allArtists);
      case 'genre': return matchGenre(value, song.genres || [song.genre]);
      case 'lyrics': return matchWord(value, correct);
      default: return false;
    }
  }

  award(pid, n) {
    if (!pid || !this.s.players[pid] || !n) return;
    this.s.players[pid].score += n;
    this.secret.deltas[pid] = (this.secret.deltas[pid] || 0) + n;
  }

  // Todos los jugadores han acertado o se han quedado sin intentos.
  allFinished() {
    const q = this.s.q;
    return this.active().every((p) => q.done[p] || q.out[p]);
  }

  onAllFinished() {
    const q = this.s.q;
    if (q.type === 'flash' && !this.active().every((p) => q.done[p])) this.nextFlashStage();
    else this.resolve();
  }

  answer(pid, value, qid) {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q || (qid != null && qid !== q.id)) return;
    if (!this.s.players[pid] || q.done[pid] || q.out[pid]) return;
    const text = String(value ?? '').trim().slice(0, 80);
    if (!text) return;
    if (q.mode === 'mime') { this.mimeAnswer(pid, text); return; }
    if (q.mode !== 'answer') return;
    this.secret.answers[pid] = text;
    q.attempts[pid] = (q.attempts[pid] || 0) + 1;

    if (q.type === 'year') {
      q.done[pid] = true; // en el año solo hay un envío; se puntúa al final
    } else if (this.isCorrect(q.type, text)) {
      q.done[pid] = true;
      this.secret.hits[pid] = true;
      this.award(pid, q.type === 'flash' ? P.flash[q.stage] : P[q.type]);
    } else {
      q.lastWrong = { ...(q.lastWrong || {}), [pid]: text.slice(0, 40) };
      if (q.attempts[pid] >= q.maxAttempts) q.out[pid] = true;
    }

    if (this.allFinished()) { this.onAllFinished(); return; }
    this.publish();
  }

  resolve() {
    const q = this.s.q;
    const winners = [];
    if (q.type === 'year') {
      const target = this.secret.correct;
      const diffs = Object.entries(this.secret.answers)
        .map(([pid, v]) => [pid, Math.abs(Number(v) - target)])
        .filter(([, d]) => Number.isFinite(d));
      const exact = diffs.filter(([, d]) => d === 0).map(([p]) => p);
      if (exact.length) {
        exact.forEach((p) => { this.award(p, P.yearExact); winners.push(p); });
      } else if (diffs.length) {
        const min = Math.min(...diffs.map(([, d]) => d));
        if (min <= P.yearMaxDiff) diffs.filter(([, d]) => d === min).forEach(([p]) => { this.award(p, P.yearClosest); winners.push(p); });
      }
    } else {
      winners.push(...Object.keys(this.secret.hits));
    }
    this.doReveal(winners);
  }

  // ---------- mímica ----------
  // El que hace la mímica ve el título y pulsa "Empezar"; el otro escribe el título.
  // Si lo adivina: +P.mimeGuessed para él. Si falla (sin intentos o sin tiempo):
  // P.mimeFailed (negativo) para el que hace la mímica.
  mime(pid, action) {
    const q = this.s.q;
    if (this.s.phase !== 'question' || !q || q.mode !== 'mime' || pid !== q.actor) return;
    if (action.type === 'mime-start' && !q.started) {
      q.started = true;
      const my = this.token;
      this.s.deadlineAt = this.now() + CONFIG.TIMES.mime;
      this.later(() => { if (my === this.token && this.s.q === q) this.mimeFailed(); }, CONFIG.TIMES.mime);
      this.publish();
    } else if (action.type === 'mime-skip' && q.skipsLeft > 0) {
      // Cambiar de canción (una vez), antes o durante la mímica. Si ya había empezado,
      // el tiempo y los intentos vuelven a empezar.
      q.skipsLeft--;
      this.clearTimers();
      const my = ++this.token;
      q.id = my;
      q.changing = true;
      this.publish();
      this.prepare('mime').then((data) => {
        if (my !== this.token) return;
        q.changing = false;
        if (data) {
          this.secret = { song: data.song, info: data.info, answers: {}, hits: {}, correct: data.song.title, deltas: {} };
          q.secretFor = { [q.actor]: { title: data.song.title, artist: data.song.artist } };
          q.attempts = {}; q.out = {}; q.done = {}; q.lastWrong = null;
        }
        if (q.started) {
          this.s.deadlineAt = this.now() + CONFIG.TIMES.mime;
          this.later(() => { if (my === this.token && this.s.q === q) this.mimeFailed(); }, CONFIG.TIMES.mime);
        }
        this.publish();
      });
    }
  }

  mimeAnswer(pid, text) {
    const q = this.s.q;
    if (!q.started || q.changing || pid === q.actor) return;
    this.secret.answers[pid] = text;
    q.attempts[pid] = (q.attempts[pid] || 0) + 1;
    if (matchSongTitle(text, this.secret.song, this.catalog)) {
      q.done[pid] = true;
      this.secret.hits[pid] = true;
      this.award(pid, P.mimeGuessed);
      this.doReveal([pid], { guessed: true, actor: q.actor });
      return;
    }
    q.lastWrong = { ...(q.lastWrong || {}), [pid]: text.slice(0, 40) };
    if (q.attempts[pid] >= q.maxAttempts) { q.out[pid] = true; this.mimeFailed(); return; }
    this.publish();
  }

  mimeFailed() {
    const q = this.s.q;
    if (this.s.phase !== 'question' || q?.mode !== 'mime') return;
    if (this.other(q.actor)) this.award(q.actor, P.mimeFailed);
    this.doReveal([], { guessed: false, actor: q.actor });
  }

  // ---------- solución ----------
  doReveal(winners, extra = {}) {
    this.clearTimers();
    this.token++;
    const q = this.s.q;
    const { song, info } = this.secret;
    const answers = {};
    for (const [p, v] of Object.entries(this.secret.answers)) answers[p] = { text: v, ok: q.type === 'year' ? winners.includes(p) : !!this.secret.hits[p] };
    this.s.reveal = {
      correct: String(this.secret.correct),
      song: { title: song.title, artist: song.artist, year: song.year, genre: genreLabel(song), image: info?.image || null },
      winners,
      deltas: { ...this.secret.deltas },
      answers,
      cloze: q.type === 'lyrics' ? q.cloze.map((l) => l.replace('_____', `[${this.secret.correct}]`)) : null,
      ...extra,
    };
    this.s.phase = 'reveal';
    this.s.ready = {};
    this.s.deadlineAt = null; // se espera a que los dos pulsen "Siguiente"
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
  }

  finish() {
    this.clearTimers();
    this.token++;
    this.stopAudio();
    this.s.phase = 'final';
    this.s.q = null;
    this.s.reveal = null;
    this.s.ready = {};
    this.s.deadlineAt = null;
    const scores = this.s.order.map((p) => [p, this.s.players[p].score]);
    const max = Math.max(...scores.map(([, s]) => s));
    this.s.winners = scores.filter(([, s]) => s === max).map(([p]) => p);
    this.publish();
  }

  ready(pid) {
    if (this.s.phase !== 'reveal' && this.s.phase !== 'round-intro') return;
    if (!this.s.players[pid]) return;
    this.s.ready[pid] = true;
    if (this.allReady()) this.advance();
    else this.publish();
  }

  // ---------- entrada única de acciones ----------
  action(pid, a) {
    if (!a || typeof a !== 'object') return;
    const host = this.s.order[0];
    switch (a.type) {
      case 'answer': this.answer(pid, a.value, a.qid); break;
      case 'next': this.ready(pid); break;
      case 'mime-start': case 'mime-skip': this.mime(pid, a); break;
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
    if (v.q?.lastWrong) v.q.lastWrong = v.q.lastWrong[pid] || null; // solo tus fallos
    v.you = pid;
    v.remainingMs = v.deadlineAt ? Math.max(0, v.deadlineAt - this.now()) : null;
    delete v.deadlineAt;
    return v;
  }
}
