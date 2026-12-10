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
- `docs/AUDITORIA-ANIMACIONES.md`: inventario de las hojas de animación (qué hay, qué falta, dónde va y cómo se llama). `docs/prompt-antigravity.md`: prompts para que Antigravity genere las que faltan.
- `referencias/`: única fuente del arte del juego: portada, imagen de selección de personaje, hojas maestras de Codecs, Mordaz, Nemty y Pippo, y hoja de enemigos (zombi y robot); y en `referencias/animaciones/`, las hojas de animación nuevas de Nano Banana (magenta o transparentes, 5 direcciones; ver `docs/prompts-nano-banana.md`); y en `referencias/pasivas/`, muestras de las mejoras (no se recortan como animación). Las variantes de una animación llevan sufijo (`pippo-golpe1-fuego-1.webp`) y el juego aún no las carga. `npm run atlas:ref -- <personaje>` junta todas sus hojas en `referencias/atlas/<personaje>-atlas.png`, un índice para el equipo y para Nano Banana que el juego no usa. `npm run assets` (`scripts/build-assets.mjs`) recorta de ahí los atlas de animación (en páginas de 4096 px como mucho, con copia a mitad de resolución para móvil), las fichas, las caras del HUD y la portada en `public/assets/`.

## Tecnología
- **Motor:** Three.js (WebGL) para el dibujo 3D, con los personajes como sprites 2.5D animados desde sus hojas. Las colisiones son de caja y las resuelve la simulación propia (no hay motor de física). GSAP anima la interfaz (portada, selección, HUD y transiciones), que va en el DOM.
- **Herramientas:** Vite y TypeScript.
- **Panel de ajustes:** Tweakpane o lil-gui, el que pese menos.
- **Red (fase 3):** WebRTC P2P con un anfitrión que manda. Para emparejar, Trystero o PeerJS, sin servidor propio. En producción se usaría un servidor autoritativo con WebSockets (Colyseus).
- **Publicación:** sitio estático en GitHub Pages, con GitHub Actions.

## Reglas técnicas
- **Resolución:** el lienzo 3D ocupa toda la pantalla a la densidad del dispositivo (máximo ×2). Si el juego baja de ~48 fps, la calidad automática reduce la resolución, luego apaga el bloom y por último las sombras (`src/render/stage.ts`). La cámara en perspectiva enseña como mínimo 30×17 casillas alrededor del grupo (`src/config/graphics.ts`).
- **Pantalla:** horizontal, respetando las zonas seguras (`env(safe-area-inset-*)`).
- **Mundo:** escenario cuadrado de 60×60 casillas; cada personaje ocupa 1×1. La simulación trabaja en unidades (1 casilla = 16 u, mundo de 960×960 u) y Three.js en casillas (x = u/16, z = u/16). Los bloques se reparten al azar con semilla (`src/sim/rules/map.ts`), dejando libres el centro y las avenidas de entrada, y con todo el suelo conectado.
- **Profundidad:** la resuelve el búfer de profundidad. Los sprites miran a la cámara pero se ordenan como un plano vertical que pasa por sus pies (no se meten en el muro que tienen detrás). Los héroes tapados por un bloque se ven como silueta de su color.
- **Colisiones:** cada entidad tiene una caja en los pies para el escenario y otra para recibir golpes. Ambas se ven en modo debug, que se activa con F1 o con un botón en móvil.
- **Datos separados:** todos los números de juego van en `src/config/*.ts` y se pueden ajustar en vivo desde el panel. El panel permite exportar los valores a JSON para copiarlos a `docs/DECISIONES.md`.
- **Lógica pura:** la de rondas, escalado, daño, estamina, probabilidades y generación del mapa va en módulos sin Three.js y con tests (Vitest).
- **Rendimiento:** 60 fps en un móvil de gama media.
  - Reutiliza enemigos y efectos en lugar de crearlos y destruirlos.
  - Mantén el tope de enemigos vivos.
  - Para la persecución, usa un campo de flujo calculado sobre una rejilla, no búsqueda de camino por enemigo.
- **Arquitectura preparada para la red:** la simulación (entidades, combate y rondas) va separada del dibujo y de la entrada de controles. Así el anfitrión podrá simular y los demás solo dibujar.

## Controles
- **Móvil:** joystick virtual a la izquierda. Botones a la derecha: golpe, golpe fuerte, rodar, especial y levantar compañero (este solo aparece si hay alguien caído cerca).
- **Teclado:** WASD o flechas para moverse, J golpe, K golpe fuerte, Espacio rodar, L especial y E levantar.
- **Mando:** stick izquierdo, A golpe, X golpe fuerte, B rodar, Y especial y RB levantar.
