# Musijuego 1v1

Juego musical para dos móviles. **No necesitas ninguna cuenta ni clave:** la música son fragmentos de 30 segundos de Deezer, que suenan en la propia web de cada móvil.

## Pruebas

| Prueba | Cómo funciona | Puntos |
|---|---|---|
| Sin letra | Suena una **versión instrumental o karaoke** de la canción, es decir, sin voz. Eliges el título entre 4. | **2** al primero que acierta (si fallas, quedas fuera de esa canción) |
| 1 · 2 · 5 segundos | Suena 1 s; si nadie acierta, 2 s; después, 5 s. | 3 / 2 / 1 |
| Adivina el cantante | Suena un fragmento. Eliges el artista entre 4. | 1 al primero que acierta |
| Adivina el año | Ves título y artista, y suena un fragmento. Eliges el año. | 2 si es exacto, 1 al más cercano (como mucho a 10 años) |
| Adivina el género | Ves el nombre de la canción y eliges su género entre 4. | 1 a cada uno que acierta |
| Completa la letra | Salen 2 o 3 versos con una palabra tapada y la escribes (se admiten tildes de menos y una errata). | 1 al primero que acierta (3 intentos) |
| Mímica | Uno ve el título y lo representa; el otro lo dice en voz alta. El que hace la mímica marca si se ha acertado. | +1 si lo adivina, −1 si no. Se turnan. |

**Marcador:** toca el marcador de arriba durante la partida para ver los puntos de cada uno en cada prueba y el resultado de cada canción. Al final aparece el desglose completo.

El anfitrión elige qué pruebas se juegan, cuántas canciones tiene cada una y el idioma (español, inglés o ambos). Todos los tiempos, puntos y fragmentos se pueden cambiar en `js/config.js`.

## Puesta en marcha (5 minutos, una sola vez)

1. Crea un repositorio en GitHub, por ejemplo `musijuego`, y sube todos estos archivos.
2. En el repositorio, ve a **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
3. En un minuto la web estará en `https://TU_USUARIO.github.io/musijuego/`. Pásale esa dirección a tu amigo.

(También sirven Netlify, Vercel o Cloudflare Pages.)

## Cómo jugar

1. Cada uno abre la dirección en su móvil (Safari o Chrome), sube el volumen, **quita el modo silencio** y pulsa **Probar sonido**.
2. Uno pulsa **Crear sala** y le pasa el código de 4 letras al otro, que lo escribe y pulsa **Unirme**.
3. El anfitrión elige las pruebas y pulsa **Empezar partida**.

Consejos:
- Mantened la web en primer plano; la pantalla no se apaga mientras jugáis.
- Si un móvil bloquea el sonido, aparece un aviso con el botón **Activar sonido**.
- **Probar solo (sin rival)**: sirve para revisar las pruebas sin tener a nadie conectado.
- Si los dos estáis en la misma wifi, los móviles se conectan directamente entre ellos.

## Cómo está hecho

- **Es una web app:** HTML, CSS y JavaScript, sin nada que compilar. Funciona en iPhone y Android.
- **Audio: API pública de Deezer.** Para cada canción se busca la pista y se reproduce su fragmento de 30 s. Para "Sin letra" se busca en Deezer una versión *instrumental*, *karaoke* o *in the style of* de esa canción. Si no la hay, el juego elige otra canción. Deezer no permite llamadas normales desde otra web, así que se usa JSONP. Los fragmentos caducan, por eso solo se guarda el id de cada pista y el fragmento se pide al momento.
- **Letras: [LRCLIB](https://lrclib.net)**, gratis y sin clave. Solo se piden en "Completa la letra"; no van guardadas en la app.
- **Catálogo propio** (`js/songs.js`): 281 canciones conocidas, 126 en español y 155 en inglés, con año original, género e idioma.
- **Salas: PeerJS (WebRTC).** El servidor público de PeerJS solo sirve para que los dos móviles se encuentren; después se comunican directamente entre ellos.
- **El anfitrión manda.** El motor del juego (`js/engine.js`) solo funciona en el móvil que crea la sala. Decide las canciones, los tiempos y los puntos, y al otro móvil le envía lo que debe ver, sin las respuestas.

## Límites (por usar fragmentos de 30 s)

- Deezer no dice de qué parte de la canción es el fragmento, aunque suele ser la más reconocible. Las pruebas de 1-2-5 s, cantante y año suenan desde el principio del fragmento; puedes cambiar ese punto en `CLIPS` de `js/config.js`.
- En "Sin letra", algunas versiones karaoke llevan coros de fondo. Y si una canción no tiene versión instrumental en Deezer, no sale en esa prueba.
- Los dos móviles no empiezan a sonar exactamente a la vez (puede haber unas décimas de diferencia), porque cada uno descarga su fragmento.
- Hace falta internet: Deezer, LRCLIB y el servidor que presenta a los dos móviles están en internet.

## Añadir canciones

En `js/songs.js` hay una línea por canción:

```
Título|Artista|Año|género|idioma
Vivir Mi Vida|Marc Anthony|2013|tropical|es
```

- **Géneros:** `pop rock indie metal urbano rap rnb electronica disco flamenco tropical balada`.
- **Idioma:** `es` o `en`.

## Archivos

```
index.html, styles.css, manifest.webmanifest, icon.svg
js/config.js    tiempos, fragmentos y puntos
js/songs.js     catálogo y géneros
js/engine.js    reglas del juego y marcador (solo en el anfitrión)
js/app.js       pantallas
js/deezer.js    búsqueda en Deezer (original e instrumental)
js/audio.js     reproductor de fragmentos
js/lyrics.js    letras (LRCLIB) y "completa la letra"
js/music.js     prepara cada canción
js/net.js       salas (PeerJS)
tests/          pruebas de la lógica: node tests/run-tests.mjs
```
