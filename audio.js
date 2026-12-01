// Reproductor dentro de la propia web (sin apps externas).
// Los móviles solo dejan sonar audio después de un toque del usuario: unlock() se llama
// en el primer toque y a partir de ahí se reutiliza el mismo elemento <audio>.

const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const el = new Audio();
el.preload = 'auto';
el.playsInline = true;
let unlocked = false;
let seq = 0;
let stopTimer = null;

export function unlock() {
  if (unlocked) return;
  unlocked = true;
  el.src = SILENCE;
  el.play().catch(() => { unlocked = false; });
}

export function isUnlocked() { return unlocked; }

function waitFor(event, my) {
  return new Promise((resolve, reject) => {
    const ok = () => { off(); resolve(); };
    const ko = () => { off(); reject(new Error('No se ha podido cargar el audio')); };
    function off() { el.removeEventListener(event, ok); el.removeEventListener('error', ko); }
    el.addEventListener(event, ok, { once: true });
    el.addEventListener('error', ko, { once: true });
    if (my !== seq) { off(); resolve(); }
  });
}

// Suena [startMs, startMs + durMs] del fragmento. El tiempo se mide desde que de verdad
// empieza a sonar, así que el clip de 1 s dura 1 s aunque la red sea lenta.
export async function playClip(url, startMs = 0, durMs = 0) {
  const my = ++seq;
  clearTimeout(stopTimer);
  el.pause();
  el.src = url;
  el.load();
  await waitFor('loadedmetadata', my);
  if (my !== seq) return;
  el.currentTime = (startMs || 0) / 1000;
  const playing = waitFor('playing', my);
  await el.play();
  await playing;
  if (my !== seq || !durMs) return;
  stopTimer = setTimeout(() => { if (my === seq) el.pause(); }, durMs);
}

export function stop() {
  seq++;
  clearTimeout(stopTimer);
  el.pause();
}
