// Interfaz. Conecta la pantalla con el motor (si eres anfitrión) o con la red (si eres invitado).

import { CONFIG } from './config.js';
import * as audio from './audio.js';
import { findOriginal } from './deezer.js';
import { createMusic } from './music.js';
import { GameEngine, ROUND_TYPES, defaultSettings } from './engine.js';
import { CATALOG } from './songs.js';
import { hostRoom, joinRoom } from './net.js';

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

const L = {
  screen: 'home', // home | room
  role: null, // host | guest
  name: localStorage.getItem('musijuego.name') || '',
  code: '',
  engine: null,
  room: null,
  view: null,
  connLost: false,
  deadlineLocal: null,
  timerTotal: null,
  timerKey: '',
  yearDraft: 1995,
  draftKey: '',
  deviceName: null,
};

// ---------- utilidades ----------
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const youId = () => (L.role === 'host' ? 'A' : 'B');
const nameOf = (v, pid) => v?.players?.[pid]?.name || (pid === 'A' ? 'Anfitrión' : 'Invitado');

let toastTimer = null;
function toast(msg, { action, label, ms = 5000 } = {}) {
  $toast.innerHTML = `<span>${h(msg)}</span>${action ? `<button class="btn small" data-toast="${h(action)}">${h(label)}</button>` : ''}`;
  $toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.add('hidden'), ms);
}
$toast.addEventListener('click', (e) => {
  const b = e.target.closest('[data-toast]');
  if (b?.dataset.toast === 'unlock') { audio.unlock(); replayLast(); }
  $toast.classList.add('hidden');
});

// ---------- audio (fragmentos de Deezer, suenan en la propia web) ----------
let lastCmd = null;
function audioError(e) {
  if (e?.name === 'NotAllowedError') {
    toast('El móvil ha bloqueado el sonido. Toca para activarlo.', { action: 'unlock', label: 'Activar sonido', ms: 9000 });
  } else {
    toast(e?.message || 'No se ha podido reproducir el fragmento');
  }
}

function doAudio(cmd) {
  if (cmd.op === 'play') { lastCmd = cmd; audio.playClip(cmd.uri, cmd.startMs, cmd.durMs).catch(audioError); }
  else if (cmd.op === 'stop') audio.stop();
}

function replayLast() { if (lastCmd) doAudio(lastCmd); }

// ---------- red y motor ----------
function setView(v) {
  L.view = v;
  const key = `${v.phase}-${v.q?.id}-${v.q?.stage}-${v.q?.started}-${v.roundIdx}`;
  if (v.remainingMs != null) {
    L.deadlineLocal = Date.now() + v.remainingMs;
    if (key !== L.timerKey) L.timerTotal = v.q?.answerMs || v.remainingMs;
  } else {
    L.deadlineLocal = null;
  }
  L.timerKey = key;
  const dk = `${v.q?.id}`;
  if (dk !== L.draftKey) { L.draftKey = dk; L.yearDraft = 1995; const g = document.getElementById('guess'); if (g) g.value = ''; }
  render();
}

function act(action) {
  if (L.role === 'host') L.engine.action('A', action);
  else L.room?.send({ t: 'action', action });
}

function createRoom() {
  if (!window.mqtt) { toast('No se ha podido cargar la conexión de salas. Revisa internet y recarga.'); return; }
  L.role = 'host';
  L.screen = 'room';
  L.connLost = false;
  const engine = new GameEngine({
    catalog: CATALOG,
    music: createMusic(),
    emit: (ev) => {
      if (ev.type === 'state') {
        setView(engine.viewFor('A'));
        if (engine.s.players.B) L.room?.send({ t: 'state', view: engine.viewFor('B') });
      } else if (ev.type === 'audio') {
        doAudio(ev.cmd);
        L.room?.send({ t: 'audio', cmd: ev.cmd });
      }
    },
  });
  L.engine = engine;
  L.room = hostRoom({
    onReady: (code) => { L.code = code; render(); },
    onJoin: () => {},
    onMessage: (m) => {
      if (m?.t === 'hello') { engine.addPlayer('B', String(m.name || 'Invitado').slice(0, 16)); toast(`${m.name || 'Tu rival'} se ha unido`); }
      else if (m?.t === 'action') engine.action('B', m.action);
    },
    onLeave: () => { engine.setConnected('B', false); toast('Tu rival se ha desconectado. Puede volver a entrar con el mismo código.'); },
    onError: (t) => toast(t),
  });
  engine.addPlayer('A', L.name || 'Anfitrión');
  keepAwake();
}

function joinRoomByCode(code) {
  if (!window.mqtt) { toast('No se ha podido cargar la conexión de salas. Revisa internet y recarga.'); return; }
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) { toast('El código son 4 letras.'); return; }
  L.room?.close();
  L.role = 'guest';
  L.code = code;
  L.connLost = false;
  L.screen = 'room';
  L.view = null;
  render();
  L.room = joinRoom(code, {
    onOpen: () => L.room.send({ t: 'hello', name: L.name || 'Invitado' }),
    onMessage: (m) => {
      if (m?.t === 'state') { L.connLost = false; setView(m.view); }
      else if (m?.t === 'audio') doAudio(m.cmd);
      else if (m?.t === 'full') { toast('Esa sala ya tiene dos jugadores.'); leave(); }
    },
    onClose: () => { L.connLost = true; render(); },
    onError: (t) => { toast(t); if (!L.view) leave(); else { L.connLost = true; render(); } },
  });
  keepAwake();
}

function leave() {
  L.room?.close();
  L.room = null;
  L.engine = null;
  L.view = null;
  L.role = null;
  L.screen = 'home';
  audio.stop();
  render();
}

let wakeLock = null;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* no soportado */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && L.screen === 'room' && (!wakeLock || wakeLock.released)) keepAwake();
});

// ---------- acciones de la interfaz ----------
async function testAudio() {
  try {
    const song = CATALOG[Math.floor(Math.random() * CATALOG.length)];
    const t = await findOriginal(song);
    await audio.playClip(t.preview, 0, 5000);
    toast(`Suena: ${song.title} (${song.artist})`);
  } catch (e) { audioError(e); }
}

function readSettings() {
  const form = document.getElementById('settings');
  const d = defaultSettings();
  return {
    lang: form.querySelector('[name=lang]').value,
    rounds: d.rounds.map((r) => ({
      type: r.type,
      on: form.querySelector(`[name=on-${r.type}]`).checked,
      count: Number(form.querySelector(`[name=count-${r.type}]`).value),
    })),
  };
}

function handle(action, data) {
  switch (action) {
    case 'tracker': L.showTracker = !L.showTracker; render(); break;
    case 'test-audio': testAudio(); break;
    case 'create': createRoom(); render(); break;
    case 'join': joinRoomByCode(document.getElementById('code')?.value); break;
    case 'rejoin': joinRoomByCode(L.code); break;
    case 'leave': if (confirm('¿Salir de la partida?')) leave(); break;
    case 'start': act({ type: 'start' }); break;
    case 'to-lobby': act({ type: 'lobby' }); break;
    case 'next': act({ type: 'next' }); break;
    case 'year-step': L.yearDraft = Math.max(1950, Math.min(2026, L.yearDraft + Number(data.d))); render(); break;
    case 'year-send': act({ type: 'answer', value: L.yearDraft, qid: L.view.q.id }); break;
    case 'text-send': {
      const input = document.getElementById('guess');
      const val = input?.value.trim();
      if (!val) return;
      input.value = ''; // antes de enviar: al anfitrión la pantalla se redibuja al momento
      act({ type: 'answer', value: val, qid: L.view.q.id });
      break;
    }
    case 'replay': {
      const c = L.view?.q?.clip;
      if (c) doAudio({ op: 'play', ...c });
      break;
    }
    case 'mime-start': act({ type: 'mime-start' }); break;
    case 'mime-skip': act({ type: 'mime-skip' }); break;
    case 'mime-yes': act({ type: 'mime-result', guessed: true }); break;
    case 'mime-no': act({ type: 'mime-result', guessed: false }); break;
    default: break;
  }
}

$app.addEventListener('click', (e) => {
  audio.unlock(); // el primer toque habilita el sonido en el móvil
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  handle(el.dataset.action, el.dataset);
});
$app.addEventListener('change', (e) => {
  if (e.target.closest('#settings') && L.role === 'host') act({ type: 'settings', settings: readSettings() });
});
$app.addEventListener('input', (e) => {
  if (e.target.id === 'name') { L.name = e.target.value.slice(0, 16); localStorage.setItem('musijuego.name', L.name); }
  if (e.target.id === 'year-range') {
    L.yearDraft = Number(e.target.value);
    const out = document.getElementById('year-out');
    if (out) out.textContent = L.yearDraft;
  }
  if (e.target.id === 'code') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
});
$app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'guess') handle('text-send', {});
  if (e.target.id === 'code') handle('join', {});
});

// ---------- pantallas ----------
function render() {
  const active = document.activeElement;
  const keep = active?.id && ['guess', 'code', 'name'].includes(active.id) ? { id: active.id, value: active.value, pos: active.selectionStart } : null;
  const guess = document.getElementById('guess')?.value;

  $app.innerHTML = L.screen === 'home' ? homeHTML() : roomHTML();

  if (guess) { const g = document.getElementById('guess'); if (g) g.value = guess; }
  if (keep) {
    const el = document.getElementById(keep.id);
    if (el) { el.value = keep.value; el.focus(); try { el.setSelectionRange(keep.pos, keep.pos); } catch { /* nada */ } }
  }
  tick();
}

function homeHTML() {
  return `
    <header class="brand"><span class="logo">♪</span> Musicart <small>1v1</small></header>
    <section class="card"><h2>1 · Sonido</h2>
      <p class="muted">La música suena en este móvil (fragmentos de Deezer). Sube el volumen y quita el modo silencio.</p>
      <button class="btn" data-action="test-audio">Probar sonido</button></section>
    <section class="card"><h2>2 · Tu nombre</h2>
      <input id="name" class="input" maxlength="16" placeholder="Cómo te llamas" value="${h(L.name)}" autocomplete="off"></section>
    <section class="card"><h2>3 · Jugar</h2>
      <button class="btn primary big" data-action="create">Crear sala</button>
      <p class="muted center">o únete a la de tu amigo</p>
      <div class="row"><input id="code" class="input code-input" maxlength="4" placeholder="CÓDIGO" autocapitalize="characters" autocomplete="off">
      <button class="btn" data-action="join">Unirme</button></div>
    </section>
    <p class="muted tiny center">${CATALOG.length} canciones · Audio de Deezer · Letras de LRCLIB · Salas por MQTT (EMQX)</p>`;
}

function scoreboard(v) {
  const cells = v.order.map((p) => {
    const pl = v.players[p];
    return `<div class="score ${p === v.you ? 'me' : ''} ${pl.connected ? '' : 'off'}">
      <span class="pname">${h(pl.name)}${p === v.you ? ' (tú)' : ''}</span><span class="pts">${pl.score}</span></div>`;
  }).join('');
  return `<button class="scores" data-action="tracker" aria-label="Ver marcador">${cells}
    <span class="tracker-btn">${L.showTracker ? '▲' : '📊'}</span></button>
    ${L.showTracker ? trackerHTML(v, true) : ''}`;
}

// Marcador detallado: puntos por prueba y resultado de cada canción.
function trackerHTML(v, withList) {
  const hist = v.history || [];
  const types = [...new Set([...(v.plan || []).map((r) => r.type), ...hist.map((x) => x.round)])];
  const sum = (type, p) => hist.filter((x) => x.round === type).reduce((a, x) => a + (x.deltas[p] || 0), 0);
  const fmt = (n) => (n > 0 ? `+${n}` : `${n}`);
  const head = `<tr><th>Prueba</th>${v.order.map((p) => `<th>${h(v.players[p].name)}</th>`).join('')}</tr>`;
  const rows = types.map((t) => {
    const played = hist.some((x) => x.round === t);
    return `<tr class="${played ? '' : 'pending'}"><td>${h(ROUND_TYPES[t].name)}</td>${v.order.map((p) => `<td>${played ? fmt(sum(t, p)) : '·'}</td>`).join('')}</tr>`;
  }).join('');
  const total = `<tr class="total"><td>Total</td>${v.order.map((p) => `<td>${v.players[p].score}</td>`).join('')}</tr>`;
  let list = '';
  if (withList && hist.length) {
    list = `<ol class="hist" reversed>${hist.slice().reverse().map((x) => {
      const d = Object.entries(x.deltas).filter(([, n]) => n).map(([p, n]) => `<span class="delta ${n > 0 ? 'up' : 'down'}">${h(nameOf(v, p))} ${fmt(n)}</span>`).join(' ');
      return `<li><div><b>${h(x.title)}</b> <span class="muted">· ${h(x.artist)}</span></div>
        <div class="tiny"><span class="muted">${h(ROUND_TYPES[x.round].name)}</span> ${d || '<span class="muted">· nadie puntúa</span>'}</div></li>`;
    }).join('')}</ol>`;
  }
  return `<section class="card tracker"><table>${head}${rows}${total}</table>${list}</section>`;
}

function timerHTML() {
  return L.deadlineLocal ? `<div class="timer"><div class="fill"></div></div><div class="timer-num"></div>` : '';
}

function roomHTML() {
  const v = L.view;
  const banner = [];
  if (L.connLost) banner.push(`<div class="banner">Se ha perdido la conexión con la sala. <button class="btn small" data-action="rejoin">Reconectar</button></div>`);
  if (v && L.role === 'host' && v.players.B && !v.players.B.connected) banner.push(`<div class="banner">Tu rival está desconectado (código <b>${h(L.code)}</b>).</div>`);
  if (v?.notice) banner.push(`<div class="banner info">${h(v.notice)}</div>`);
  const top = `<div class="topbar"><button class="btn ghost small" data-action="leave">✕ Salir</button><span class="room">Sala <b>${h(L.code || '····')}</b></span></div>`;

  if (!v) return `${top}${banner.join('')}<div class="center pad"><div class="spinner"></div><p class="muted">Conectando con la sala ${h(L.code)}…</p></div>`;
  if (v.phase === 'lobby') return top + banner.join('') + lobbyHTML(v);
  return top + banner.join('') + (v.phase === 'final' ? '' : scoreboard(v)) + gameHTML(v);
}

function lobbyHTML(v) {
  const isHost = L.role === 'host';
  const hasGuest = v.players.B?.connected;
  const players = v.order.map((p) => `<li>${v.players[p].connected ? '🟢' : '⚪'} ${h(v.players[p].name)}${p === 'A' ? ' · anfitrión' : ''}</li>`).join('');
  const s = v.settings;
  const rows = s.rounds.map((r) => {
    const info = ROUND_TYPES[r.type];
    const counts = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => `<option value="${n}" ${n === r.count ? 'selected' : ''}>${n}</option>`).join('');
    return `<label class="setting ${r.on ? '' : 'disabled'}">
      <input type="checkbox" name="on-${r.type}" ${r.on ? 'checked' : ''} ${isHost ? '' : 'disabled'}>
      <span class="sname">${h(info.name)}</span>
      <select name="count-${r.type}" ${isHost ? '' : 'disabled'}>${counts}</select>
      <span class="muted tiny">${r.type === 'mime' ? 'por jugador' : 'canciones'}</span></label>`;
  }).join('');
  return `
    <section class="card center">
      ${isHost ? `<p class="muted">Pásale este código a tu amigo</p><div class="bigcode">${h(L.code || '····')}</div>` : `<p>Estás en la sala de <b>${h(nameOf(v, 'A'))}</b></p>`}
      <ul class="plist">${players}</ul>
      ${isHost && !hasGuest ? '<p class="muted tiny">Esperando a tu rival…</p>' : ''}
    </section>
    <section class="card"><h2>Pruebas</h2>
      <form id="settings" onsubmit="return false">
        ${rows}
        <label class="setting"><span class="sname">Canciones</span>
          <select name="lang" ${isHost ? '' : 'disabled'}>
            <option value="mix" ${s.lang === 'mix' ? 'selected' : ''}>Español e inglés</option>
            <option value="es" ${s.lang === 'es' ? 'selected' : ''}>Solo en español</option>
            <option value="en" ${s.lang === 'en' ? 'selected' : ''}>Solo en inglés</option>
          </select></label>
      </form>
    </section>
    ${isHost
      ? `<button class="btn primary big" data-action="start">${hasGuest ? 'Empezar partida' : 'Probar solo (sin rival)'}</button>`
      : '<p class="center muted">El anfitrión elige las pruebas y empieza la partida.</p>'}`;
}

// Botón "Siguiente": hace falta que lo pulsen los dos jugadores.
function nextButton(v, label = 'Siguiente') {
  const me = v.you;
  const waiting = v.order.filter((p) => v.players[p].connected && !v.ready?.[p]);
  if (v.ready?.[me]) {
    const names = waiting.map((p) => h(nameOf(v, p))).join(' y ');
    return `<button class="btn primary" disabled>✓ Listo</button><p class="muted tiny">Esperando a ${names || 'tu rival'}…</p>`;
  }
  const others = v.order.filter((p) => p !== me && v.ready?.[p]);
  return `<button class="btn primary big" data-action="next">${label}</button>
    ${others.length ? `<p class="muted tiny">${others.map((p) => h(nameOf(v, p))).join(' y ')} ya está listo</p>` : ''}`;
}

function gameHTML(v) {
  switch (v.phase) {
    case 'round-intro': return `
      <section class="card center intro">
        <p class="muted">Prueba ${v.round.index + 1} de ${v.round.count}</p>
        <h1>${h(v.round.name)}</h1>
        <p>${h(v.round.desc)}</p>
        ${nextButton(v, '¡Vamos!')}
      </section>`;
    case 'loading': return `<div class="center pad"><div class="spinner"></div><p class="muted">Preparando canción…</p></div>`;
    case 'question': return questionHTML(v);
    case 'reveal': return revealHTML(v);
    case 'final': return finalHTML(v);
    default: return '';
  }
}

function questionHTML(v) {
  const q = v.q;
  const me = v.you;
  const rival = v.order.find((p) => p !== me && v.players[p].connected);
  const head = `<div class="qhead"><span class="tag">${h(v.round.name)}</span><span class="muted">${q.num}/${q.total}</span></div>`;

  if (q.mode === 'mime') return head + mimeHTML(v, q, me);

  const stage = q.type === 'flash'
    ? `<div class="stages">${['1 s', '2 s', '5 s'].map((s, i) => `<span class="${i === q.stage ? 'on' : i < q.stage ? 'past' : ''}">${s}</span>`).join('')}</div>` : '';
  const song = q.song ? `<div class="songcard">${q.song.title ? `<div class="stitle">${h(q.song.title)}</div>` : ''}<div class="sartist">${q.type === 'lyrics' ? 'de ' : ''}${h(q.song.artist)}</div></div>` : '';
  const cloze = q.cloze ? `<div class="cloze">${q.cloze.map((l) => `<p>${h(l).replace('_____', '<span class="blank">_____</span>')}</p>`).join('')}</div>` : '';
  const done = !!q.done?.[me];
  const out = !!q.out?.[me];

  let input = '';
  if (q.input === 'year') {
    input = done ? '' : `<div class="year">
      <div id="year-out" class="year-out">${L.yearDraft}</div>
      <input id="year-range" type="range" min="1950" max="2026" value="${L.yearDraft}">
      <div class="row">${[-10, -1, 1, 10].map((d) => `<button class="btn small" data-action="year-step" data-d="${d}">${d > 0 ? '+' : ''}${d}</button>`).join('')}</div>
      <button class="btn primary" data-action="year-send">Enviar año</button></div>`;
  } else if (!done && !out) {
    const left = q.maxAttempts - (q.attempts?.[me] || 0);
    input = `<div class="row"><input id="guess" class="input" placeholder="${h(q.placeholder || 'Tu respuesta')}" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send">
      <button class="btn primary" data-action="text-send">Responder</button></div>
      ${q.hint ? `<p class="muted tiny center">Por ejemplo: ${h(q.hint)}</p>` : ''}
      <p class="muted tiny center">Te quedan ${left} intento${left === 1 ? '' : 's'}${q.type === 'flash' ? ' en esta fase' : ''}</p>`;
  }

  const status = [];
  if (q.lastWrong && !done) status.push(`«${h(q.lastWrong)}» no es.`);
  if (done) status.push(q.type === 'year' ? 'Respuesta enviada.' : '✓ ¡Correcto!');
  if (out) status.push(q.type === 'flash' && q.stage < 2 ? 'Sin intentos en esta fase. En la siguiente podrás volver a probar.' : 'Te has quedado sin intentos.');
  if ((done || out) && rival && !(q.done?.[rival] || q.out?.[rival])) status.push(`Esperando a ${h(nameOf(v, rival))}…`);
  if (rival && q.done?.[rival] && !done) status.push(q.type === 'year' ? `${h(nameOf(v, rival))} ya ha respondido.` : `${h(nameOf(v, rival))} ya ha acertado.`);
  const replay = q.clip && q.allowReplay ? '<button class="btn ghost small" data-action="replay">↻ Repetir fragmento</button>' : '';

  return `${head}
    <section class="card">
      <h2 class="prompt">${h(q.prompt)}</h2>
      ${stage}${song}${cloze}${timerHTML()}
      ${input}
      ${status.length ? `<p class="status">${status.join('<br>')}</p>` : ''}
      <div class="center">${replay}</div>
    </section>`;
}

function mimeHTML(v, q, me) {
  const actorName = nameOf(v, q.actor);
  if (q.actor === me) {
    const sec = q.secret;
    const guesser = v.order.find((p) => p !== me && v.players[p].connected);
    const used = guesser ? (q.attempts?.[guesser] || 0) : 0;
    return `<section class="card center">
      <p class="muted">Te toca hacer mímica. Que no vea tu pantalla.</p>
      <div class="mime-title">${q.changing ? 'Cambiando…' : sec ? h(sec.title) : '…'}</div>
      <div class="sartist">${sec ? h(sec.artist) : ''}</div>
      ${q.started ? timerHTML() : ''}
      ${!q.started
        ? `<button class="btn primary big" data-action="mime-start">Empezar (${Math.round(CONFIG.TIMES.mime / 1000)} s)</button>
           ${q.skipsLeft > 0 ? `<button class="btn ghost" data-action="mime-skip">No la conozco: otra canción (${q.skipsLeft})</button>` : ''}`
        : `<p>${h(nameOf(v, guesser))} está escribiendo el título…</p>
           <p class="muted tiny">Intentos usados: ${used} de ${q.maxAttempts}. Si no la adivina, pierdes 1 punto.</p>
           ${q.skipsLeft > 0 ? '<button class="btn ghost" data-action="mime-skip">Cambiar de canción (1) · el tiempo vuelve a empezar</button>' : ''}`}
    </section>`;
  }
  if (!q.started) {
    return `<section class="card center">
      <div class="mime-icon">🤫</div>
      <h2>${h(actorName)} va a hacer mímica</h2>
      <p class="muted">Esperando a que ${h(actorName)} empiece…</p>
    </section>`;
  }
  if (q.changing) {
    return `<section class="card center"><div class="mime-icon">🔄</div>
      <h2>${h(actorName)} está cambiando de canción…</h2></section>`;
  }
  const left = q.maxAttempts - (q.attempts?.[me] || 0);
  return `<section class="card center">
    <div class="mime-icon">🤫</div>
    <h2>${h(actorName)} está haciendo mímica</h2>
    ${timerHTML()}
    <div class="row"><input id="guess" class="input" placeholder="${h(q.placeholder)}" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send">
      <button class="btn primary" data-action="text-send">Responder</button></div>
    <p class="muted tiny">Te quedan ${left} intento${left === 1 ? '' : 's'}</p>
    ${q.lastWrong ? `<p class="status">«${h(q.lastWrong)}» no es.</p>` : ''}
  </section>`;
}

function revealHTML(v) {
  const r = v.reveal;
  const q = v.q;
  let result;
  if (q.type === 'mime') {
    const guesser = v.order.find((p) => p !== r.actor);
    result = guesser
      ? (r.guessed ? `¡${h(nameOf(v, guesser))} la ha adivinado!` : `${h(nameOf(v, guesser))} no la ha adivinado: ${h(nameOf(v, r.actor))} pierde un punto`)
      : '';
  } else if (r.winners.length) {
    result = r.winners.map((p) => `¡Punto para ${h(nameOf(v, p))}!`).join(' ');
  } else result = 'Nadie ha acertado';
  const deltas = Object.entries(r.deltas).map(([p, d]) => `<span class="delta ${d > 0 ? 'up' : 'down'}">${h(nameOf(v, p))} ${d > 0 ? '+' : ''}${d}</span>`).join(' ');
  const answers = Object.keys(r.answers).length
    ? `<div class="answers">${v.order.filter((p) => r.answers[p]).map((p) => `<p>${h(nameOf(v, p))}: <b>${h(r.answers[p].text)}</b> ${r.answers[p].ok ? '✓' : '✗'}</p>`).join('')}</div>` : '';
  const label = { intro: 'Era', flash: 'Era', artist: 'Canta', year: 'Salió en', genre: 'Género', lyrics: 'Faltaba', mime: 'Era' }[q.type];
  return `<section class="card center reveal">
    <p class="muted">${label}</p>
    <div class="answer">${h(r.correct)}</div>
    ${r.cloze ? `<div class="cloze small">${r.cloze.map((l) => `<p>${h(l).replace(/\[([^\]]+)\]/, '<b>$1</b>')}</p>`).join('')}</div>` : ''}
    <div class="songcard row-card">
      ${r.song.image ? `<img src="${h(r.song.image)}" alt="">` : ''}
      <div><div class="stitle">${h(r.song.title)}</div><div class="sartist">${h(r.song.artist)}</div>
      <div class="muted tiny">${r.song.year} · ${h(r.song.genre)}</div></div>
    </div>
    <h2>${result}</h2>
    <div>${deltas}</div>
    ${answers}
    ${nextButton(v)}
  </section>`;
}

function finalHTML(v) {
  const w = v.winners || [];
  const title = w.length > 1 ? '¡Empate!' : `¡Gana ${h(nameOf(v, w[0]))}!`;
  const isHost = L.role === 'host';
  return `<section class="card center">
    <div class="trophy">🏆</div>
    <h1>${title}</h1>
    ${v.order.map((p) => `<p class="final-line">${h(v.players[p].name)}: <b>${v.players[p].score}</b></p>`).join('')}
    ${trackerHTML(v, false)}
    ${isHost
      ? `<button class="btn primary big" data-action="start">Revancha</button>
         <button class="btn ghost" data-action="to-lobby">Cambiar pruebas</button>`
      : '<p class="muted">El anfitrión puede empezar la revancha.</p>'}
  </section>`;
}

// ---------- temporizador ----------
function tick() {
  const fill = document.querySelector('.timer .fill');
  const num = document.querySelector('.timer-num');
  if (!fill || !L.deadlineLocal) return;
  // Si hay espera previa (fragmento sonando), la cuenta se queda arriba hasta que empieza.
  const rem = Math.min(Math.max(0, L.deadlineLocal - Date.now()), L.timerTotal || Infinity);
  const pct = L.timerTotal ? (rem / L.timerTotal) * 100 : 0;
  fill.style.width = `${Math.min(100, pct)}%`;
  fill.classList.toggle('low', rem < 5000);
  if (num) num.textContent = `${Math.ceil(rem / 1000)} s`;
}
setInterval(tick, 200);

// ---------- arranque ----------
(async () => {
  render();
})();
