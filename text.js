// Utilidades de texto: comparar respuestas sin importar tildes, mayúsculas ni signos.

export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// ¿La palabra escrita vale como la que falta? Admite 1 errata en palabras de 5+ letras.
export function wordMatches(guess, target) {
  const g = normalize(guess).replace(/\s/g, '');
  const t = normalize(target).replace(/\s/g, '');
  if (!g || !t) return false;
  if (g === t) return true;
  return t.length >= 5 && levenshtein(g, t) <= 1;
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}
