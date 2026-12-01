// Prepara una canción para una pregunta: fragmento de Deezer (y versión instrumental
// para "Sin letra") y, si hace falta, la letra.

import { findOriginal, findInstrumental } from './deezer.js';
import { fetchLyrics, parseLrc, plainToLines } from './lyrics.js';
import { mainArtist } from './songs.js';

export function createMusic() {
  return {
    async prepare(song, { instrumental = false, lyrics = false } = {}) {
      const track = await findOriginal(song);
      const info = { uri: track.preview, revealUri: track.preview, image: track.image, lines: null };
      if (instrumental) {
        const inst = await findInstrumental(song);
        info.uri = inst ? inst.preview : null; // sin versión instrumental -> el motor elige otra canción
      }
      if (lyrics) {
        const lyr = await fetchLyrics({
          title: song.title,
          artist: mainArtist(song.artist),
          album: track.album,
          durationSec: track.durationSec,
        }).catch(() => null);
        if (lyr?.synced) info.lines = parseLrc(lyr.synced);
        else if (lyr?.plain) info.lines = plainToLines(lyr.plain);
      }
      return info;
    },
  };
}
