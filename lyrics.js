// Letras desde LRCLIB (https://lrclib.net, gratuita y sin clave).
// La letra no se guarda en la app: se pide en el momento de jugar.
// Con la letra sincronizada sabemos cuándo empieza la voz y dónde está el estribillo.

import { normalize, shuffle } from './text.js';

const BASE = 'https://lrclib.net/api';

// "[01:23.45] texto" -> [{ t: 83450, text }]
export function parseLrc(lrc) {
  const out = [];
  for (const raw of String(lrc || '').split(/\r?\n/)) {
    const tags = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    if (!tags.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, '').trim();
    if (!text) continue;
    for (const m of tags) {
      const sec = parseFloat(m[2].replace(':', '.'));
      out.push({ t: Math.round((Number(m[1]) * 60 + sec) * 1000), text });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export function plainToLines(plain) {
  return String(plain || '').split(/\r?\n/).map((s) => s.trim())
    .filter((s) => s && !/^\[.*\]$/.test(s))
    .map((text) => ({ t: null, text }));
}

// Inicio aproximado del estribillo (ms): primera aparición de la frase que más se repite,
// retrocediendo hasta el principio de su bloque.
export function findChorus(lines) {
  const synced = (lines || []).filter((l) => l.t != null);
  if (synced.length < 4) return null;
  const key = (l) => normalize(l.text);
  const counts = new Map();
  for (const l of synced) {
    const k = key(l);
    if (k.length < 8) continue;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  let best = null;
  let bestCount = 1;
  for (const [k, c] of counts) if (c > bestCount) { best = k; bestCount = c; }
  if (!best) return null;
  let idx = synced.findIndex((l) => key(l) === best && l.t >= 10000);
  if (idx < 0) idx = synced.findIndex((l) => key(l) === best);
  let i = idx;
  for (let steps = 0; steps < 4 && i > 0; steps++) {
    const prev = synced[i - 1];
    const c = counts.get(key(prev)) || 0;
    if (c >= 2 && synced[i].t - prev.t < 8000) i--; else break;
  }
  return Math.max(0, synced[i].t - 250);
}

export function firstVocal(lines) {
  const synced = (lines || []).filter((l) => l.t != null);
  return synced.length ? synced[0].t : null;
}

const STOP = new Set(`
the and that this with your you are was were have from they what when where there their them then than
just like into onto over only some will would could should been being does done dont cant wont aint
about baby yeah ooh oh uh na la da
para pero como cuando porque donde quien todo toda todos todas esta este esto estas estos eres esos esas
tiene tengo tienes hace hacer cada solo sola nada algo mucho mucha muy mas menos sobre entre desde hasta
ella ellos nosotros vosotros usted ustedes mismo misma otra otro otros otras siempre nunca yeah eh ay
`.split(/\s+/).filter(Boolean));

function cleanToken(tok) {
  return tok.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');
}

// Elige 2-3 versos seguidos y quita una palabra del central (o del último).
// Devuelve { shown: [..con "_____"..], answer, startMs } o null.
export function pickCloze(lines, rng = Math.random) {
  if (!lines || lines.length < 4) return null;
  const options = [];
  for (let i = 1; i < lines.length; i++) {
    const tokens = lines[i].text.split(/\s+/);
    const context = [lines[i - 1].text, lines[i + 1]?.text || ''].map(normalize).join(' ');
    if (normalize(lines[i].text) === normalize(lines[i - 1].text)) continue;
    tokens.forEach((tok, j) => {
      const w = cleanToken(tok);
      const n = normalize(w);
      if (n.length < 4 || STOP.has(n) || /\d/.test(n)) return;
      if (context.split(' ').includes(n)) return; // la respuesta no puede verse en los otros versos
      options.push({ i, j, w });
    });
  }
  if (!options.length) return null;
  const pick = shuffle(options, rng)[0];
  const tokens = lines[pick.i].text.split(/\s+/);
  tokens[pick.j] = tokens[pick.j].replace(pick.w, '_____');
  const shown = [lines[pick.i - 1].text, tokens.join(' ')];
  if (lines[pick.i + 1]) shown.push(lines[pick.i + 1].text);
  return { shown, answer: pick.w, startMs: lines[pick.i - 1].t };
}

const memo = new Map();

// Devuelve { synced, plain } (texto LRC / texto plano) o null.
export async function fetchLyrics({ title, artist, album, durationSec }) {
  const key = `${title}|${artist}`;
  if (memo.has(key)) return memo.get(key);
  let result = null;
  try {
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    if (album) q.set('album_name', album);
    if (durationSec) q.set('duration', String(Math.round(durationSec)));
    const r = await fetch(`${BASE}/get?${q}`);
    if (r.ok) {
      const j = await r.json();
      if (j.syncedLyrics || j.plainLyrics) result = { synced: j.syncedLyrics, plain: j.plainLyrics };
    }
  } catch { /* probamos con la búsqueda */ }
  if (!result?.synced) {
    try {
      const q = new URLSearchParams({ track_name: title, artist_name: artist });
      const r = await fetch(`${BASE}/search?${q}`);
      if (r.ok) {
        const list = (await r.json()).filter((x) => !x.instrumental && (x.syncedLyrics || x.plainLyrics));
        const score = (x) => (x.syncedLyrics ? 0 : 1000) + (durationSec ? Math.abs((x.duration || 0) - durationSec) : 0);
        list.sort((a, b) => score(a) - score(b));
        const best = list[0];
        if (best && (!durationSec || Math.abs((best.duration || 0) - durationSec) < 15 || !result)) {
          result = { synced: best.syncedLyrics, plain: best.plainLyrics };
        }
      }
    } catch { /* sin letra */ }
  }
  memo.set(key, result);
  return result;
}
