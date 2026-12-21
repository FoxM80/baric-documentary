# baric-documentary
Animated documentary about Barič

- `film.json` – scene order and durations
- `src/scenes/` – one file per scene; `src/lib/` – shared 3D sets and news graphics
- `script/` – narration, subtitles, fact log
- `node render.mjs` – render missing scenes and join them into `build/baric-uzorak.mp4`
- `node render.mjs 02-mapa` – re-render only that scene, then join
- `node render.mjs --still 02-mapa 4` – one test frame

Third-party: three.js (MIT, `vendor/three`), map data © OpenStreetMap contributors (ODbL) and Natural Earth (public domain).
