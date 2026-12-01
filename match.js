// Comparar lo que escribe el jugador con la respuesta correcta.
// Da por buena la respuesta aunque cambien unas pocas letras: cuantas más letras tiene
// la respuesta, más fallos se perdonan (como mucho 3).

import { normalize, levenshtein } from './text.js';
import { mainArtist } from './songs.js';

// Letras que se pueden equivocar según la longitud de la respuesta (sin espacios).
export function tolerance(len) {
  if (len <= 4) return 0;
  if (len <= 6) return 1;
  if (len <= 9) return 2;
  return 3;
}

const squash = (s) => normalize(s).replace(/\s/g, '');

function close(guess, target) {
  const g = squash(guess);
  const t = squash(target);
  if (!g || !t) return false;
  return levenshtein(g, t) <= tolerance(t.length);
}

// Distancia mínima entre lo escrito y cualquiera de las formas válidas.
function distance(guess, variants) {
  const gs = [squash(guess), squash(normalize(guess).replace(ARTICLES, ''))].filter(Boolean);
  let best = Infinity;
  for (const v of variants) for (const g of gs) best = Math.min(best, levenshtein(g, squash(v)));
  return best;
}

// true si lo escrito se parece más a otra respuesta posible que a la correcta
// (p. ej. escribir "Hello" cuando la canción es "Yellow").
function closerToOther(guess, own, others, variantsOf) {
  if (!others?.length) return false;
  const d = distance(guess, variantsOf(own));
  return others.some((o) => o !== own && distance(guess, variantsOf(o)) < d);
}

const ARTICLES = /^(the|los|las|el|la|les)\s+/;

// Formas válidas de un título: entero, sin lo que va entre paréntesis, sin "..." inicial,
// la parte antes de ":" o " - ".
export function titleVariants(title) {
  const v = new Set([title]);
  const noParens = title.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim();
  v.add(noParens);
  v.add(noParens.replace(/^\.+/, ''));
  for (const sep of [':', ' - ']) if (noParens.includes(sep)) v.add(noParens.split(sep)[0]);
  for (const x of [...v]) { const n = normalize(x); if (ARTICLES.test(n)) v.add(n.replace(ARTICLES, '')); }
  return [...v].filter((x) => squash(x));
}

// others: el resto de títulos del catálogo (opcional), para no confundir canciones parecidas.
export function matchTitle(guess, title, others) {
  const g = normalize(guess).replace(ARTICLES, '');
  if (!titleVariants(title).some((t) => close(guess, t) || close(g, t))) return false;
  return !closerToOther(guess, title, others, titleVariants);
}

export function artistVariants(artist) {
  const v = new Set([artist, mainArtist(artist)]);
  for (const part of artist.split(/\s+(?:ft\.|feat\.|&|y|x|con)\s+|,\s*/i)) v.add(part);
  for (const x of [...v]) { const n = normalize(x); if (ARTICLES.test(n)) v.add(n.replace(ARTICLES, '')); }
  return [...v].filter((x) => squash(x));
}

export function matchArtist(guess, artist, others) {
  const g = normalize(guess).replace(ARTICLES, '');
  if (!artistVariants(artist).some((a) => close(guess, a) || close(g, a))) return false;
  return !closerToOther(guess, artist, others, artistVariants);
}

// Nombres que se aceptan para cada género.
export const GENRE_ALIASES = {
  pop: ['pop', 'pop latino', 'synth pop', 'dance pop', 'europop'],
  rock: ['rock', 'pop rock', 'hard rock', 'rock and roll', 'rock n roll', 'rock en español', 'soft rock', 'punk', 'punk rock', 'grunge'],
  indie: ['indie', 'indie rock', 'indie pop', 'alternativo', 'alternative', 'rock alternativo', 'britpop'],
  metal: ['metal', 'heavy', 'heavy metal', 'nu metal', 'thrash metal'],
  urbano: ['reggaeton', 'reguetón', 'regueton', 'reggaetón', 'urbano', 'urbano latino', 'música urbana', 'trap latino', 'dembow', 'perreo', 'latin trap'],
  rap: ['rap', 'hip hop', 'hiphop', 'trap'],
  rnb: ['r&b', 'rnb', 'rhythm and blues', 'soul', 'neo soul'],
  electronica: ['electrónica', 'electronica', 'electronic', 'edm', 'dance', 'house', 'techno', 'electro', 'eurodance'],
  disco: ['disco', 'funk', 'funky'],
  flamenco: ['flamenco', 'rumba', 'rumba flamenca', 'flamenco pop', 'nuevo flamenco'],
  tropical: ['salsa', 'bachata', 'merengue', 'cumbia', 'tropical', 'vallenato'],
  balada: ['balada', 'baladas', 'ballad', 'cantautor', 'canción de autor', 'romántica', 'balada romántica', 'copla'],
};

export function matchGenre(guess, genre) {
  const g = squash(guess);
  if (!g) return false;
  return (GENRE_ALIASES[genre] || [genre]).some((a) => {
    const t = squash(a);
    return levenshtein(g, t) <= Math.min(2, tolerance(t.length));
  });
}

// Una palabra de la letra: misma regla de tolerancia.
export function matchWord(guess, word) {
  return close(guess, word);
}
