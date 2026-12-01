// Deezer: API pública, gratis y sin cuenta. Da fragmentos de 30 s en MP3.
// La API no permite llamadas normales desde una web (CORS), así que usamos JSONP:
// se carga la respuesta como si fuera un <script>.

import { normalize } from './text.js';
import { mainArtist } from './songs.js';

const API = 'https://api.deezer.com';
let seq = 0;

export function jsonp(path, params = {}) {
  return new Promise((resolve, reject) => {
    const cb = `__dz${Date.now()}_${++seq}`;
    const q = new URLSearchParams({ ...params, output: 'jsonp', callback: cb });
    const s = document.createElement('script');
    const timer = setTimeout(() => { cleanup(); reject(new Error('Deezer no responde')); }, 10000);
    function cleanup() { clearTimeout(timer); delete window[cb]; s.remove(); }
    window[cb] = (data) => {
      cleanup();
      if (data?.error) reject(new Error(data.error.message || 'Error de Deezer'));
      else resolve(data);
    };
    s.onerror = () => { cleanup(); reject(new Error('No se puede conectar con Deezer')); };
    s.src = `${API}${path}?${q}`;
    document.head.appendChild(s);
  });
}

const INSTR = ['instrumental', 'karaoke', 'in the style of', 'originally performed', 'backing track', 'made famous'];
const BAD = ['live', 'en vivo', 'en directo', 'acoustic', 'acustica', 'remix', 'sped up', 'slowed', 'cover'];

function textOf(it) {
  return normalize(`${it.title} ${it.title_version || ''} ${it.artist?.name || ''} ${it.album?.title || ''}`);
}

function titleScore(it, song) {
  const nt = normalize(it.title_short || it.title);
  const target = normalize(song.title);
  if (nt === target) return 10;
  if (nt.startsWith(target) || target.startsWith(nt)) return 6;
  if (nt.includes(target)) return 3;
  return -1;
}

function scoreOriginal(it, song) {
  if (!it.preview) return -1;
  const main = normalize(mainArtist(song.artist));
  const a = normalize(it.artist?.name);
  if (!(a.includes(main) || main.includes(a))) return -1;
  let s = titleScore(it, song);
  if (s < 0) return -1;
  const all = textOf(it);
  for (const w of [...BAD, ...INSTR]) if (all.includes(w) && !normalize(song.title).includes(w)) s -= 5;
  return s;
}

function scoreInstrumental(it, song) {
  if (!it.preview) return -1;
  const all = textOf(it);
  if (!INSTR.some((w) => all.includes(w))) return -1;
  if (/\bvocal\b|with vocals|con voz|guide/.test(all) && !all.includes('instrumental')) return -1;
  let s = titleScore(it, song);
  if (s < 0) return -1;
  const main = normalize(mainArtist(song.artist));
  if (all.includes(main)) s += 3; // "in the style of <artista>"
  if (all.includes('instrumental')) s += 1;
  return s;
}

async function bestOf(queries, scorer, song) {
  for (const q of queries) {
    const res = await jsonp('/search', { q, limit: 25 });
    let best = null;
    let bestScore = -1;
    for (const it of res?.data || []) {
      const sc = scorer(it, song);
      if (sc > bestScore) { best = it; bestScore = sc; }
    }
    if (best) return best;
  }
  return null;
}

const LS = 'musijuego.deezer.v1';
function cache() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } }
function remember(key, id) {
  const c = cache();
  c[key] = id;
  try { localStorage.setItem(LS, JSON.stringify(c)); } catch { /* lleno */ }
}

function toTrack(it) {
  return {
    id: it.id,
    preview: it.preview,
    title: it.title,
    artist: it.artist?.name,
    album: it.album?.title,
    durationSec: it.duration,
    image: it.album?.cover_medium || it.album?.cover || null,
  };
}

// Las URL de los fragmentos caducan: guardamos solo el id y pedimos la pista al momento.
async function byId(id) {
  const it = await jsonp(`/track/${id}`);
  return it?.preview ? toTrack(it) : null;
}

export async function findOriginal(song) {
  const id = cache()[song.id];
  if (id) { const t = await byId(id).catch(() => null); if (t) return t; }
  const main = mainArtist(song.artist);
  const it = await bestOf([`artist:"${main}" track:"${song.title}"`, `${song.title} ${main}`], scoreOriginal, song);
  if (!it) throw new Error(`No encuentro «${song.title}» en Deezer`);
  remember(song.id, it.id);
  return toTrack(it);
}

// Versión karaoke / instrumental (para "Sin letra"). Devuelve null si no hay.
export async function findInstrumental(song) {
  const key = `${song.id}#instr`;
  const id = cache()[key];
  if (id === 0) return null;
  if (id) { const t = await byId(id).catch(() => null); if (t) return t; }
  const main = mainArtist(song.artist);
  const it = await bestOf([
    `${song.title} ${main} instrumental`,
    `${song.title} karaoke`,
    `${song.title} instrumental`,
  ], scoreInstrumental, song);
  remember(key, it ? it.id : 0);
  return it ? toTrack(it) : null;
}
