// Ajustes del juego. No hace falta ninguna cuenta ni clave: todo funciona tal cual.
export const CONFIG = {
  // Prefijo de las salas en el servidor público de PeerJS (cámbialo si quieres "aislar" tus salas).
  PEER_PREFIX: 'musijuego-v1-',

  // Duraciones (ms)
  TIMES: {
    roundIntro: 4000,   // pantalla de presentación de cada prueba
    reveal: 9000,       // pantalla de solución (se puede saltar)
    revealClip: 9000,   // cuánto suena la canción en la solución
    intro: 25000,       // tiempo para responder "sin letra"
    flashStage: 10000,  // tiempo por fase en "1-2-5 segundos"
    artist: 20000,
    year: 25000,
    genre: 15000,
    lyrics: 40000,
    mime: 60000,
  },

  // Qué parte del fragmento de 30 s de Deezer suena en cada prueba (ms).
  CLIPS: {
    introStartMs: 0,      // versión instrumental, desde el principio del fragmento
    introMs: 12000,
    flashStartMs: 0,      // 1, 2 y 5 s desde aquí (los fragmentos de Deezer suelen caer en la parte más conocida)
    otherStartMs: 0,
    artistMs: 12000,
    yearMs: 15000,
    revealStartMs: 0,
  },

  // Puntos
  POINTS: {
    intro: 2,
    flash: [3, 2, 1],     // acertar con 1 s, 2 s o 5 s
    artist: 1,
    yearExact: 2,          // año exacto
    yearClosest: 1,        // el más cercano (si está a 10 años o menos)
    yearMaxDiff: 10,
    genre: 1,
    lyrics: 1,
    lyricsAttempts: 3,     // intentos por jugador en "completa la letra"
    mimeGuessed: 1,        // quien adivina la mímica
    mimeFailed: -1,        // quien NO la adivina pierde un punto
  },
};
