# Aipocalypse — Instrucciones permanentes para Claude Code

Este archivo va en la carpeta raíz del juego. Claude Code lo lee al empezar cada sesión.

## Idioma y forma de trabajar
- Responde siempre en español. El código y los nombres de archivos van en inglés; los comentarios y la documentación, en español.
- Entrega siempre algo jugable: un servidor local o un enlace, no solo descripciones.
- Antes de construir, confirma el concepto si falta información que cambie el resultado. Las decisiones técnicas menores las tomas tú y las anuncias.
- Anota las decisiones de cada fase y los valores ajustados del blocking en `docs/DECISIONES.md`.
- Señala con claridad las limitaciones de red, rendimiento y licencias de assets.
- Haz un commit al cerrar cada fase o subfase (por ejemplo, `fase-2a: combate y rondas`).
- Antes de dar algo por terminado, pruébalo en tamaño de móvil horizontal (por ejemplo, 844×390) y en escritorio.

## Documentos de referencia
- `docs/diseno-del-juego.md`: diseño completo del juego. Es la fuente de verdad.
- `referencias/`: portada, fichas de selección, marco de selección y hoja de sprites de ejemplo. Se convierten con `npm run assets` para la portada, la selección y el HUD. Las hojas de sprites ilustradas van en `referencias/hojas/` (formato en `docs/instrucciones-hojas-nano-banana.md`).

## Tecnología
- **Motor:** Phaser 4 con física Arcade (colisiones de caja). Antes de instalar, comprueba cuál es la última versión estable; si Phaser 4 no es estable, avisa y propón la alternativa.
- **Herramientas:** Vite y TypeScript.
- **Panel de ajustes:** Tweakpane o lil-gui, el que pese menos.
- **Red (fase 3):** WebRTC P2P con un anfitrión que manda. Para emparejar, Trystero o PeerJS, sin servidor propio. En producción se usaría un servidor autoritativo con WebSockets (Colyseus).
- **Publicación:** sitio estático en GitHub Pages, con GitHub Actions.

## Reglas técnicas
- **Resolución:** lienzo de 960×540 con escalado entero y nítido (`pixelArt: true`, `roundPixels`). El resto se rellena con bandas, nunca se estira. La lógica y los diseños de pantalla siguen en unidades de 480×270: cada cámara amplía ×2 (`src/render/view.ts`) y las imágenes en alta definición se dibujan a escala 0,5.
- **Pantalla:** horizontal, respetando las zonas seguras (`env(safe-area-inset-*)`).
- **Mundo:** 1440×810 px, es decir, 3×3 pantallas.
- **Profundidad:** la de cada objeto es la Y de sus pies.
- **Colisiones:** cada entidad tiene una caja en los pies para el escenario y otra para recibir golpes. Ambas se ven en modo debug, que se activa con F1 o con un botón en móvil.
- **Datos separados:** todos los números de juego van en `src/config/*.ts` y se pueden ajustar en vivo desde el panel. El panel permite exportar los valores a JSON para copiarlos a `docs/DECISIONES.md`.
- **Lógica pura:** la de rondas, escalado, daño, estamina y probabilidades va en módulos sin Phaser y con tests (Vitest).
- **Rendimiento:** 60 fps en un móvil de gama media.
  - Reutiliza enemigos y efectos en lugar de crearlos y destruirlos.
  - Mantén el tope de enemigos vivos.
  - Para la persecución, usa un campo de flujo calculado sobre una rejilla, no búsqueda de camino por enemigo.
- **Arquitectura preparada para la red:** la simulación (entidades, combate y rondas) va separada del dibujo y de la entrada de controles. Así el anfitrión podrá simular y los demás solo dibujar.

## Controles
- **Móvil:** joystick virtual a la izquierda. Botones a la derecha: golpe, golpe fuerte, rodar, especial y levantar compañero (este solo aparece si hay alguien caído cerca).
- **Teclado:** WASD o flechas para moverse, J golpe, K golpe fuerte, Espacio rodar, L especial y E levantar.
- **Mando:** stick izquierdo, A golpe, X golpe fuerte, B rodar, Y especial y RB levantar.
