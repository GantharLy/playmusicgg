// Ajustes del juego. No hace falta ninguna cuenta ni clave: todo funciona tal cual.
export const CONFIG = {
  // Tiempo para responder (ms). Entre canciones no hay tiempo: se espera a que los dos
  // pulsen "Siguiente".
  TIMES: {
    intro: 45000,       // "sin letra"
    flashStage: 20000,  // cada fase de "1-2-5 segundos"
    artist: 50000,
    year: 45000,
    genre: 40000,
    lyrics: 75000,
    mime: 90000,        // tiempo para hacer la mímica
    revealClip: 12000,  // cuánto suena la canción en la solución
  },

  // Qué parte del fragmento de 30 s de Deezer suena en cada prueba (ms).
  CLIPS: {
    introStartMs: 0,      // versión instrumental, desde el principio del fragmento
    introMs: 12000,
    flashStartMs: 0,      // 1, 2 y 5 s desde aquí (los fragmentos de Deezer suelen caer en la parte más conocida)
    flashHoldMs: 1500,    // margen de carga: el tiempo de respuesta empieza a contar tras el fragmento + esto
    otherStartMs: 0,
    artistMs: 12000,
    yearMs: 15000,
    genreMs: 15000,
    revealStartMs: 0,
  },

  // Puntos
  POINTS: {
    attempts: 3,           // intentos por jugador y pregunta (en "1-2-5", por fase)
    intro: 2,
    flash: [3, 2, 1],     // acertar con 1 s, 2 s o 5 s
    artist: 1,
    yearExact: 2,          // año exacto
    yearClosest: 1,        // el más cercano (si está a 10 años o menos)
    yearMaxDiff: 10,
    genre: 1,
    lyrics: 1,
    mimeGuessed: 1,        // el que adivina la mímica gana un punto
    mimeFailed: -1,        // si no la adivina, el que hace la mímica pierde un punto
  },
};
