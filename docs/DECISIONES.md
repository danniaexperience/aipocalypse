# Decisiones del proyecto

Registro de lo decidido en cada fase y de los valores ajustados.

## Fase 0 · Preparación (8 de diciembre de 2026)

- **Repositorio:** `danniaexperience/aipocalypse`, propio y público (GitHub Pages gratuito exige repositorio público).
- **Publicación:** GitHub Actions (`.github/workflows/pages.yml`) ejecuta tests y build y publica `dist/` en cada push a `main`.
- **Versiones:** Phaser 4.2.1 (última estable, etiqueta `latest` en npm), Vite 8, TypeScript 7, Vitest 5.
- **Panel de ajustes:** lil-gui (≈30 KB) en lugar de Tweakpane (más pesado).
- **Referencias:** se suben al repositorio. Según el equipo, los personajes se generaron con IA a partir de una referencia y forman parte de la ficción.
- **Cámara en local multijugador:** el grupo queda atado al encuadre (como un beat'em up cooperativo); nadie puede salir de la pantalla.

## Fase 2a · Blocking jugable (8 de diciembre de 2026)

### Arquitectura
- **Simulación sin Phaser** (`src/sim/`): héroes, enemigos, combate, rondas e IA en TypeScript puro, con paso fijo de 1/60 s y aleatoriedad con semilla (`Rng`). Phaser solo dibuja (`src/render/`) y lee la entrada (`src/input/`). Así el anfitrión podrá simular en la fase 3.
- **Colisiones propias de cajas (AABB)** dentro de la simulación, en lugar de la física Arcade de Phaser: son el mismo modelo (cajas alineadas), pero Arcade vive dentro de una escena y la simulación debe poder correr sin dibujo. Se resuelve eje por eje para deslizarse por las paredes.
- **Configuración viva:** `src/config/*.ts` forma un único objeto `CONFIG`; la simulación lo lee en cada paso y el panel (lil-gui, tecla P o botón ⚙) lo edita en vivo y lo exporta a JSON.
- **Escalado entero en píxeles físicos:** el lienzo de 480×270 se amplía n veces en píxeles reales del dispositivo (teniendo en cuenta `devicePixelRatio`), con bandas negras. En un móvil de 844×390 a DPR 3 se ve a ×4 físico (640×360 CSS).
- **Controles táctiles en el DOM** (fuera del lienzo, nítidos y en la zona segura). Joystick flotante: aparece donde se toca en el 45 % izquierdo. `?touch=1` los fuerza en escritorio.
- **Campo de flujo:** rejilla de 16 px (90×51), Dijkstra multi-origen desde todos los héroes en pie, recalculado cada 0,2 s. Sin cortar esquinas. A menos de ~2 celdas, el enemigo va directo al héroe más cercano.
- **Reutilización:** los enemigos y sus rectángulos se reciclan; la reserva solo crece si se sube el tope.

### Interpretaciones del diseño
- **"Los enemigos de las rondas anteriores más los propios":** la ronda *n* genera la suma de los lentos propios de las rondas 1..*n*, con los propios creciendo un 30 % por ronda. Los vivos al acabar la ronda pasan a la siguiente.
- **Grupos:** los lentos salen en grupos de 4 a 8 por una misma entrada; cada grupo lleva 1 medio por cada 4 lentos. Los grupos se reparten durante el 80 % inicial de la ronda.
- **Diagonales:** abiertas en las rondas pares (2, 4, 6, 8) y en la 10.
- **Escalado por jugadores:** +50 % de enemigos y +15 % de vida enemiga por cada jugador adicional.
- **Oleada final (ronda 10):** ×1,5 enemigos sobre la suma acumulada.
- **Entre rondas:** cartel de 5 s; los enemigos se congelan y los héroes pueden moverse pero no atacar. Al acabar cada ronda: +20 % de vida (+15 % más si está Mordaz), y los caídos y muertos vuelven con el 25 % de vida.
- **Caídas:** un caído se desangra en 15 s; un compañero a menos de 26 px lo levanta manteniendo E/RB/botón «Levantar» 2 s (vuelve con el 35 % y 1,5 s de invulnerabilidad). Quien se desangra queda fuera hasta el final de la ronda.
- **Autorresurrección (solo):** automática a los 2 s de caer, con el 50 % de vida. Solo una por partida.
- **Caja de ataque:** la de recibir golpes (14×20) alargada un 50 % hacia donde se mira (en diagonal, en los dos ejes). Incluye el cuerpo del héroe, como dice el diseño.
- **Estados:** reaplicar renueva la duración, no acumula. El daño de estado ignora la invulnerabilidad tras golpe.
- **Enemigos y héroe no chocan:** los enemigos se plantan a 12 px (pies a pies) y los héroes pueden atravesar la horda rodando.
- **Cámara:** solo sigue al jugador 1. En local, centro del grupo atado a un encuadre de 480×270 (nadie sale de pantalla) y zoom 2 si el grupo cabe en 180×95 px.
- **Bonos de Pippo (oro) y Codecs (energía)** se calculan y se muestran en el cartel inicial, pero no tienen efecto hasta las fases 2b y 2c.
- **Especial (L / Y / botón Esp.)** se lee pero no hace nada hasta la fase 2b.
- **No se repite personaje** en la selección (ya confirmado por otro jugador = bloqueado).

### Valores iniciales
| Grupo | Valor |
|---|---|
| Velocidad (1-10 → px/s) | 60 → 140 · Nemty 78, Pippo 131, Codecs 104, Mordaz 78 |
| Vida (1-10 → HP) | 60 → 140 · Nemty 131, Pippo 87, Codecs 104, Mordaz 104 (+10 con Nemty en el grupo) |
| Daño | fuerza × 3 · golpe 2 ×1,25 · fuerte ×2,2 |
| Estamina máx. / recarga por s | Nemty 3 / 1,2 · Pippo 5 / 2,5 · Codecs 4 / 2,0 · Mordaz 3 / 2,0 · pausa antes de recargar 0,5 s |
| Golpe | 0,06 s preparación · 0,10 activo · 0,12 recuperación · combo si se encadena en 0,4 s · empuje 110 · aturdido 0,15 s |
| Golpe fuerte | 2 de estamina · 0,22 / 0,12 / 0,25 s · empuje 240 · aturdido 0,35 s |
| Rodar | ×2,4 velocidad · 0,28 s · 0,24 s invulnerable · espera 1,0 s (Pippo 0,9, Codecs 0,6) |
| Cajas | héroe: pies 10×6, golpes 14×20 · lento: 10×6 y 14×18 · medio: 8×6 y 12×16 |
| Lento | 30 px/s · 60 HP · 8 daño · veneno 1/8 |
| Medio | 55 px/s · 35 HP · 6 daño · sangrado 1/5 |
| Contacto | un golpe cada 0,8 s por enemigo · héroe 0,4 s invulnerable |
| Sangrado / veneno | 3/s durante 4 s · 2/s durante 6 s |
| Rondas | 8 lentos propios en la ronda 1 · +30 % cantidad y +10 % vida y daño por ronda · tope 120 vivos |
| Mapa | 16 bloques · zona central 256×168 en el centro del mundo |

### Rendimiento medido
Escritorio, 120 enemigos vivos persiguiendo: 0,24 ms de simulación y 0,7 ms por fotograma completo. No medido aún en un móvil real.

## Fase 2a.1 · Portada, arte pixelado y sonidos (8 de diciembre de 2026)

Por petición del equipo, se adelanta parte del arte al blocking.

- **Nombre:** el personaje es **Codecs**, no Codex. Se ha cambiado en el código, los documentos y el diseño.
- **Portada:** primera escena del juego. La portada se reduce a 180×270 (pixelada a la altura de la pantalla), con un fondo desenfocado de la misma imagen en los lados. El primer toque o tecla desbloquea el audio, como exige el navegador.
- **Imágenes de `referencias/`:** se usan en la portada, en las fichas de selección (retrato pixelado de 68×117 dentro del marco, recortado a 88×150 con el fondo gris vuelto transparente) y en el HUD (cara de 12×12 por jugador). Se generan con `npm run assets` (`scripts/build-assets.mjs`, con sharp) y se guardan en `public/assets/`.
- **Sprites en partida:** las ilustraciones tienen fondo pintado y la hoja de Nemty solo mira a un lado, así que no se pueden recortar limpias. Se han dibujado sprites originales de 16×24 para cada héroe (colores, pelo y arma de su ficha), como mapas de caracteres en `src/render/sprites.ts`. Tienen 3 fotogramas (quieto y dos pasos, generados levantando una pierna), voltereta al rodar y tumbados al caer. El arma es un sprite aparte que gira al preparar y al golpear (combo 1, combo 2 y golpe fuerte con arcos distintos). Mordaz lleva además escudo.
- **Enemigos:** el **lento es un zombi** (14×20, verde, ojos rojos, ropa rota) y el **medio es un robot** (12×18, esqueleto metálico con visor rojo). Esto resuelve la pregunta abierta n.º 3. Ambos tienen animación de andar y destello blanco al recibir golpes.
- **Partículas:** restos verdes y rojos al morir un zombi, chispas al morir un robot y destellos al golpear. Usan los emisores de Phaser, que reutilizan las partículas.
- **Anillo del personaje:** bajo los pies de cada héroe, de su color, para encontrarlo dentro de la horda. La separación entre enemigos sube de 11 a 13 px.
- **Sonidos:** sintetizados con Web Audio en `src/audio/sfx.ts`, sin archivos ni licencias: golpe al aire, impacto, golpe fuerte, muerte de zombi y de robot, daño al héroe, veneno, sangrado, rodar, caer, levantarse, inicio y fin de ronda, victoria, derrota, menús y gemidos de zombi de fondo (más frecuentes cuantos más zombis hay). Botón 🔊 en la esquina y tecla M para silenciar; la preferencia se guarda en el navegador.
- **Pruebas en desarrollo:** `vite.config.ts` añade, solo en `npm run dev`, un `POST /__snap` que guarda una foto exacta del lienzo de 480×270 en `screenshots-tmp/` (ignorada por git).

## Fase 2a.2 · Nemty con su hoja de sprites (8 de diciembre de 2026)

Prueba pedida: usar `referencias/nemty-hoja-sprites-ejemplo.png` para el sprite de Nemty en partida.

- **Corrección de la fase 2a.1:** la hoja **sí tiene fondo transparente**; el gris era solo el visor. Se puede recortar limpia.
- **Extracción:** `scripts/build-nemty.mjs` (incluido en `npm run assets`) separa cada fila en fotogramas por los huecos transparentes (8 quieto, 8 andar, 6 ataque 1, 6 ataque 2 y 8 especial). Los reduce todos con la misma escala, de modo que Nemty quieto mide **30 px**. Los alinea por los pies (centro de las piernas) y deja el alfa binario para tener bordes nítidos. El resultado es una tira por animación en `public/assets/nemty-*.png` y los tamaños en `src/render/nemtySheet.gen.ts`.
- **En partida:** Nemty usa la hoja en lugar del cuerpo y el martillo procedurales. Quieto va a 7 fps; andar va según su velocidad (unos 10 fps). El golpe 1 usa *Attack 1*, el golpe 2 del combo usa *Attack 2* y el **golpe fuerte usa la fila *Special*** (Hydraulic Smash). Los fotogramas de cada ataque se reparten entre las fases de la simulación (preparación / activo / recuperación: 2/2/2 en los ataques y 4/2/2 en el especial), así que el impacto dibujado coincide con la caja de ataque. Se mantienen la voltereta, el tumbado al caer, los tintes de daño y estado, el volteo al mirar a la izquierda y el anillo de color.
- **Limitaciones:**
  - La hoja solo tiene vista lateral, así que mirando arriba o abajo se ve de lado.
  - No hay fotogramas propios de rodar, caer ni recibir daño.
  - Con 30 px, Nemty es más alto que el resto de héroes (24 px), aunque su caja de golpes sigue siendo de 14×20. Si se adopta este estilo, habrá que hacer hojas iguales para los demás y revisar las cajas.

## Fase 2a.3 · Dibujo a 960×540 y hojas de sprites generales (8 de diciembre de 2026)

Decisión del equipo: subir la definición para aprovechar las hojas ilustradas, y redibujar todos los personajes al estilo de Hades con Nano Banana.

- **Resolución:** el lienzo pasa de 480×270 a **960×540**, con el mismo escalado entero y nítido. Para no tocar la jugabilidad, la simulación, el mundo (1440×810), las cajas, las velocidades y los diseños de pantalla siguen en unidades de 480×270. Cada cámara amplía ×2 (`src/render/view.ts`) y la cámara de grupo usa zoom 2 o 4. Se ha actualizado la regla de `CLAUDE.md`.
- **Imágenes al doble:** la portada (360×540), el fondo (960×540), las fichas (136×234), el marco (176×300) y las caras del HUD (24×24) se generan al doble y se dibujan a escala 0,5. Los textos se dibujan a resolución 2 y se ven nítidos.
- **Pipeline de hojas general:** `scripts/build-sheets.mjs` sustituye a `build-nemty.mjs`.
  - **Fondo:** quita el croma magenta en toda la imagen, también en los huecos cerrados y en las mezclas rosadas de los efectos.
  - **Recorte:** detecta las filas y los fotogramas solo.
  - **Escala:** escala cada archivo para que la pose de reposo mida la altura fijada: Nemty 60 px, Mordaz 58, Codecs 54, Pippo 50, zombi 42 y robot 38 (en píxeles de lienzo).
  - **Salida:** genera `src/render/sheets.gen.ts`.
  - **Formato de entrada:** 3 imágenes por héroe (movimiento, ataques, especiales) y 1 por enemigo, descritas en `docs/instrucciones-hojas-nano-banana.md`.
  - **Mientras no existan:** Nemty usa su hoja de ejemplo y el resto, los sprites procedurales.
  - **Prueba:** comprobado con hojas de prueba sobre fondo magenta (montadas con la hoja de Nemty). El recorte y el escalado salen bien y los fotogramas se cuentan correctamente.
- **Renderizador general:** cualquier héroe con hoja usa las siguientes animaciones:
  - Reposo y andar.
  - Golpe 1, golpe 2 y golpe fuerte, repartidos entre preparación, golpe activo y recuperación (un tercio cada fase en los golpes; mitad, cuarto y cuarto en el fuerte).
  - Rodar, recibir daño y caer (si no hay fila de caer, se tumba el sprite de reposo).

  Los enemigos con hoja usan andar y recibir daño. Las filas de especiales, ataque y muerte de enemigo se guardan para la fase 2b.
- **Limitaciones:**
  - En el modo de grupo con zoom 4, los sprites se amplían ×2 y se ven más gruesos.
  - Las cajas de golpe (14×20) no han cambiado aunque los sprites ilustrados sean algo más altos. Se revisarán cuando lleguen las hojas definitivas.
  - Pantallas con menos de 960×540 píxeles físicos (móviles de densidad 1, raros) se reducen sin escala entera.
  - Rendimiento: el lienzo tiene 4 veces más píxeles. En escritorio va sobrado; falta medirlo en un móvil real.

## Fase 2a.4 · Versión 3D con Three.js y escenario aleatorio (8 de diciembre de 2026)

Petición del equipo: quitar todo el arte anterior, usar **solo** las referencias nuevas (portada, selección de personaje, hojas maestras de los cuatro héroes y hoja de enemigos) y rehacer el juego en Three.js, con un escenario cuadrado donde cada personaje ocupa 1×1 y bloques repartidos al azar, manteniendo la lógica del juego.

Decisiones confirmadas: **sprites 2.5D** (los personajes salen de las hojas y se dibujan dentro de una escena 3D real), **60×60 casillas** y **sustituir Phaser** del todo.

### Librerías
- **Three.js 0.187** para todo el dibujo. Se usan sus módulos de ejemplo `EffectComposer`, `UnrealBloomPass` y `OutputPass` para el postproceso.
- **GSAP 3.15** solo para la interfaz (portada, selección, HUD, carteles y transiciones). Es ligera y los tiempos de la interfaz no afectan a la simulación.
- **No se añade motor de física** (cannon, Rapier…): las colisiones son cajas alineadas que ya resuelve la simulación y deben seguir siendo deterministas para la red.
- **No se añade la librería `postprocessing`**: el bloom de Three.js a media resolución cuesta ~2 ms y basta.
- Phaser desinstalado. Siguen lil-gui (panel), Vitest (tests) y sharp (recorte de hojas).

### Arte: solo las referencias nuevas
- Borrado: portada, fichas, marco, caras y hojas anteriores, los sprites procedurales, `scripts/build-sheets.mjs` y las instrucciones de Nano Banana.
- `referencias/` contiene ahora: `portada.jpg`, `seleccion.jpg`, `hoja-codecs.jpg`, `hoja-mordaz.jpg`, `hoja-nemty.jpg`, `hoja-pippo.jpg` y `hoja-enemigos.jpg`.
- `npm run assets` (`scripts/build-assets.mjs`) recorta las filas de animación de cada hoja. Por cada fila:
  1. Quita el fondo por distancia al color mediano de la caja.
  2. Borra la etiqueta de texto.
  3. Cierra huecos con dilatar, rellenar y erosionar.
  4. Separa los fotogramas por columnas vacías y, si no salen los que debe haber, por la rejilla fija de la hoja.
  5. Alinea los pies y genera un atlas por personaje (una fila por animación) y `src/render/atlas.gen.ts`.

| Atlas | Celda (px) | Animaciones (fotogramas) |
|---|---|---|
| Nemty | 172×106 | reposo 8 · andar 8 · ataque 1: 6 · ataque 2: 6 · especial 8 |
| Pippo | 234×112 | 8 · 8 · 6 · 6 · 8 |
| Codecs | 226×115 | 8 · 8 · 6 · 6 · 8 |
| Mordaz | 226×110 | 7 · 7 · 6 · 6 · 7 |
| Zombi (lento) | 146×114 | reposo 6 · andar 6 · ataque 6 · habilidad 6 |
| Robot (medio) | 150×110 | 6 · 6 · 6 · 6 |

- Fichas de selección (500×1125, recortadas de `seleccion.jpg` con nombre y estadísticas ya dibujados), caras de 96×96 para el HUD y portada a 1600 px de alto. Todo junto pesa unos 3,3 MB.

### Escenario
- **60×60 casillas**, 1 casilla = 16 u, mundo de 960×960 u. Three.js trabaja en casillas (x = u/16, z = u/16).
- **Generación con semilla** (`src/sim/rules/map.ts`, con tests): la misma semilla da el mismo mapa, lo que sirve para la red.
- **Zonas libres:** el centro (12×12), las avenidas norte-sur y este-oeste (4 de ancho) y una escalera de diagonales desde cada esquina.
- **Tipos de bloque:** edificios de 2–5 × 2–5 (altura visual de 2 a 5), muros de 3–7 × 1 y cajas de 1×1.
- **Reglas:** 2 casillas de hueco mínimo entre bloques y 2 de margen con el borde. Antes de aceptar cada bloque se comprueba con una búsqueda en anchura que todo el suelo libre sigue conectado con el centro.
- **Entradas** en el centro de cada lado y en las esquinas; los jugadores empiezan alrededor del centro.
- **Cajas en unidades:** héroe 12×12 (pies) y 16×16 (golpes), lento 12×12 / 16×16, medio 11×11 / 15×15. La caja de golpes ahora va centrada en los pies (es una huella en el suelo). La separación entre enemigos sube a 16.

| Parámetro (`MAP_GEN`) | Valor |
|---|---|
| Intentos / bloques máx. | 260 / 70 |
| Centro / ancho de avenida | 12 / 4 casillas |
| Hueco / margen de borde | 2 / 2 casillas |
| Reparto | 40 % edificios · 35 % muros · resto cajas |

### Dibujo 3D
- **Cámara** en perspectiva (36° de campo, 58° de inclinación) que ve como mínimo 30×17 casillas: es el encuadre al que se atan los jugadores locales. Jugando solo se acerca (×0,68); en grupo se acerca hasta ×0,7 si están juntos. Tiene temblor en golpes fuertes, daño y caídas.
- **Sprites 2.5D instanciados:** una sola llamada de dibujo por atlas con un sombreador propio. Cada sprite:
  - mira a la cámara y se apoya en sus pies;
  - su profundidad es la de un plano **vertical** que pasa por los pies, así no se mete en el muro de detrás y sí lo tapa lo que tiene delante;
  - lo iluminan la luz ambiente y los fuegos cercanos, y le afecta la niebla;
  - el parpadeo de invulnerable y el desvanecer se hacen por tramado, sin ordenar transparencias.
- **Silueta:** los héroes tapados por un bloque se ven como silueta de su color. Los enemigos que tienen delante sí los tapan: la silueta solo aparece detrás de bloques, para no formar manchas en las aglomeraciones.
- **Anillo de color:** cada héroe lleva debajo un anillo de su color, para encontrarlo entre la multitud.
- **Animaciones:**
  - Héroes: reposo, andar y golpe 1, golpe 2 y golpe fuerte (fila *especial*), repartidos según el avance de cada acción.
  - Rodar gira el sprite. Al caer se tumba con un anillo rojo pulsante debajo.
  - Al mirar a la izquierda el sprite se voltea; el daño lo marca un destello blanco y el veneno o el sangrado tiñen el sprite.
  - Enemigos: andar o reposo según se muevan. Usan la fila *ataque* al golpear y *habilidad* cuando el golpe aplica veneno o sangrado.
  - Al morir, el enemigo cae hacia atrás, se hunde y se desvanece.
- **Escenario:**
  - Suelo de losas de 1×1 y texturas pintadas en código (ladrillo, hormigón con franjas de peligro, cajas, azoteas y ventanas encendidas como mapa emisivo).
  - Sol con sombras que siguen a la cámara y hasta 5 edificios en llamas con llama de tres capas y luz parpadeante.
  - Ascuas flotando, escombros y manchas instanciados, zona central cian que pulsa y flechas en las entradas (las diagonales se apagan mientras están cerradas).
- **Efectos reutilizables:** chispas y salpicaduras en búferes fijos (700 + 900 partículas) y ondas de choque en el suelo (golpe fuerte, muertes, caídas, reanimación, inicio de ronda).
- **Postproceso:** bloom a media resolución y tonos ACES.

| Valor (`GRAPHICS`) | Por defecto |
|---|---|
| Campo de visión / inclinación | 36° / 58° |
| Encuadre mínimo | 30×17 casillas |
| Acercamiento solo / grupo junto | 0,68 / 0,7 |
| Escala de sprites (casillas por píxel) | héroes 0,019 · zombi 0,018 · robot 0,017 |
| Bloom | sí, fuerza 0,6 |
| Sombras | sí (mapa de 2048) |
| Densidad máxima de píxeles | 2 |
| Calidad automática | sí |
| Ascuas | 140 |

### Interfaz (DOM + GSAP)
- **Portada:** la ilustración con un fondo desenfocado y el mapa 3D de la próxima partida girando detrás.
- **Selección:** las cuatro fichas tal cual, con el mismo sistema de asientos que antes (P1 con teclado o táctil, mandos con A para unirse, sin repetir personaje) y el botón EMPEZAR.
- **HUD:** cara, nombre, vida con barra «fantasma» que baja despacio, estamina en pastillas, estados, y ronda, tiempo y enemigos.
- **Carteles y transiciones** animados. Al terminar, el botón VOLVER (o Enter / A) lleva a la selección.
- Etiquetas P1–P4 y barra de reanimación sobre los personajes.
- Se mantienen los controles táctiles, los botones de esquina (DBG, sonido, ⚙), F1, M, P y el panel, que añade las carpetas *Gráficos 3D* y *Escenario*.

### Rendimiento medido
GPU integrada Intel UHD (portátil), escena de la ronda 1, coste completo por fotograma forzando a la GPU a terminar:

| Resolución | Todo | Sin bloom | Sin bloom ni sombras |
|---|---|---|---|
| 1024×768 | 14,4 ms (antes de optimizar) | 7,6 ms | 5,6 ms |
| 1536×1152 | 15,5 ms | 12,8 ms | 11,3 ms |

- **Bloom:** costaba 13,5 ms con antialiasing por muestreo; ahora se calcula a media resolución y sin ese antialiasing en pantallas densas, y cuesta ~2–3 ms.
- **Suelo exterior:** ya no se pinta debajo del mapa.
- **Llamadas de dibujo:** unas 36 en la vista de partida.
- **Calidad automática:** si el juego baja de ~48 fps, baja la resolución por pasos y luego apaga el bloom y las sombras.
- **Sin medir:** falta medirlo en un móvil real.

### Limitaciones
- **Vista solo lateral:** las hojas solo tienen vista lateral, así que el personaje mira a izquierda o derecha (se voltea) aunque vaya hacia arriba o abajo.
- **Filas que faltan:** no hay filas de rodar, recibir daño, caer ni morir, así que se simulan girando o tiñendo el sprite.
- **Tamaño de los fotogramas:** miden unos 100–115 px de alto. Se ven bien a esta distancia, pero se emborronarían con una cámara mucho más cerca.
- **Licencias:** el arte de referencia está generado con IA; hay que revisar sus licencias antes de publicarlo fuera del experimento.
- **Botón especial:** el botón especial (L / Y) sigue sin efecto: se diseñará en la fase 2b.
- **Franja de sombra:** se vio dos veces una franja oscura de sombra transitoria al mover la cámara de golpe. No se ha podido reproducir; hay que vigilarla.

## Fase 2a.5 · Primera hoja de Nano Banana y 8 direcciones (8 de diciembre de 2026)

Prueba de la primera hoja nueva, `referencias/animaciones/nemty-reposo.png`: 5 filas de direcciones × 8 fotogramas sobre magenta, pedida con `docs/prompts-nano-banana.md`. Sustituye al reposo antiguo de Nemty; el resto de animaciones siguen siendo las de la hoja maestra (vista lateral).

### Revisión de la hoja

| Requisito | Resultado |
|---|---|
| Fondo magenta liso | Sí: media `rgb(251,3,249)` |
| 5 filas × 8 fotogramas, sin texto ni estelas | Sí |
| Pies a la misma altura en la fila | Exacto |
| Hueco entre fotogramas (≥ 1/4 del ancho) | 60–90 px: sí |
| Hueco entre filas (≥ 1/3 de la altura) | **24–37 px**: se puede cortar, pero en los golpes el arma cruzaría de fila |
| Altura de pie (≥ 300 px) | **187 px** en la copia recibida (2000×1125, JPG del chat) |
| Fila «derecha» de perfil | **No**: sale de 3/4, casi igual que abajo-derecha |

El documento de prompts se corrigió con lo que faltaba: perfil puro en la fila 3, hueco entre filas y margen con el borde, regla para el dron y el orbe flotantes, y el aspecto real de Codecs (vendas, teclado en el muslo, orbe) y del robot (sierra dentada).

### Recorte de las hojas nuevas (`scripts/sheet-cutter.mjs`)
`npm run assets` busca `referencias/animaciones/<personaje>-<animación>.png` y la corta así:
1. **Fondo fuera por tono:** es fondo si `min(r, b) − g ≥ 90`. Al resto se le resta ese exceso de rojo y azul, así no queda reborde rosa. Las manchas de menos de 40 px se tiran (ruido del JPG).
2. **Filas y fotogramas por los huecos vacíos:** se proyecta la figura y se corta por los N−1 huecos más anchos. El dron de Nemty, aunque flota suelto, se queda con su fotograma. Avisa si un hueco entre filas mide menos de 12 px o uno entre fotogramas menos de 8 px.
3. **Ancla:** los pies de la fila (mediana del borde inferior del cuerpo, que es la pieza más grande) y, en horizontal, el centro de los pies ajustado a una recta a lo largo de la fila. Como los fotogramas van equiespaciados, la recta quita el temblor de medir cada uno por separado.
4. **Escala:** si la figura de pie mide más de 200 px se reduce a 200; si mide menos se deja igual.

| Valor | Por defecto |
|---|---|
| Umbral de magenta (`KEY`) | 90 |
| Mancha mínima (`SPECK`) | 40 px |
| Altura máxima de pie (`TARGET_H`) | 200 px |
| Margen por fotograma (`PAD`) | 6 px |

Nombres de archivo: `nemty`, `pippo`, `codecs`, `mordaz`, `zombi`, `robot` y `reposo`, `andar`, `golpe1`, `golpe2`, `fuerte`, `esquiva`, `dano`, `ataque`, `habilidad`. Si hay PNG y JPG de la misma animación, gana el PNG.

### Atlas y dibujo
- **Cada animación lleva su propia celda** en el atlas (`AnimMeta`: posición, tamaño de celda, pies, fotogramas, direcciones y escala). Así conviven en un mismo atlas las filas antiguas (172×106 en Nemty) y las nuevas (236×208).
- **Escala de las nuevas:** se ajusta para que el personaje mida en el mundo lo mismo que con la hoja antigua (Nemty: 0,5027 respecto a `heroScale`).
- **Direcciones** (`src/render/directions.ts`, con tests): el octante sale de hacia dónde mira el personaje. Abajo, abajo-derecha, derecha, arriba-derecha y arriba usan su fila; las tres de la izquierda, la de la derecha volteada. Las figuras tumbadas y los enemigos usan la fila de perfil.
- **Pies en el suelo:** la celda se baja lo que queda bajo los pies (`foot`).

### Comprobado
- Las 8 direcciones a 1920×1080 (`docs/capturas/nemty-8-direcciones.png`): Nemty mide unos 150 px de alto y se ve más nítido que con la hoja antigua.
- El tamaño encaja con las animaciones antiguas al pasar de reposo a andar.
- Móvil 844×390: funciona. A densidad ×1 se reduce unas 3,5 veces y se nota algo de grano.
- `tsc`, los 43 tests (4 nuevos de direcciones) y `vite build` pasan.

### Pendiente
- **Hoja original:** la de `referencias/animaciones/` es la copia JPG del chat pasada a PNG. Hay que sustituirla por el PNG original de Gemini.
- **Repetir la hoja:** con la fila «derecha» de perfil, más hueco entre filas y más resolución.
- **Mezcla de vistas:** mientras falten `andar` y los golpes, Nemty pasa de la vista nueva (quieto) a la lateral antigua (moviéndose).
- **Móvil:** el atlas de Nemty pasa a 1888×1464 (unos 11 MB en memoria de vídeo). Con todas las hojas hará falta comprimir (KTX2) y mipmaps con margen entre celdas, que también quitarían el grano.

## Fase 2a.6 · Reposo de Nemty corregido, en dos imágenes (8 de diciembre de 2026)

Nano Banana repitió el reposo con las correcciones, partido en dos imágenes de 2000×1125: filas 1–3 y filas 4–5. Se guardan como `referencias/animaciones/nemty-reposo-1.png` y `-2.png` (copias del chat en WebP pasadas a PNG) y sustituyen a la hoja de la fase 2a.5.

### Revisión

| | Filas 1–3 | Filas 4–5 |
|---|---|---|
| Fondo | **Transparente de verdad** (alfa); en el chat se ve blanco | Magenta |
| Altura de pie | 275 px | 270 px |
| Hueco mínimo entre filas | 44 px | 239 px |
| Hueco mínimo entre fotogramas | 9 px (se corta bien, pero va justo) | 29 px |
| Fila «derecha» | De perfil: corregida | — |
| Coherencia | **Fallo:** en la fila 2 (abajo-derecha) los fotogramas 5–8 llevan un núcleo azul en el pecho que no está en los 1–4: parpadea en bucle. Arreglado sin pedir otra hoja (ver abajo) | Bien |

Entre las dos imágenes cambia un poco el tono de la armadura y cómo se sujeta el martillo según la dirección; al girar se nota poco.

### Cambios en el recorte
- **Fondo transparente:** si más del 20 % de la imagen es transparente, la figura es lo que tiene alfa ≥ 50 %. El borde semitransparente (con un halo claro de luminancia ~91) se descarta; lo que queda es el contorno oscuro.
- **Animaciones en dos imágenes:** `<personaje>-<animación>-1` (filas 1–3) y `-2` (filas 4–5). Si están las dos mitades, ganan a una hoja entera. Cada mitad se escala para que el personaje mida lo mismo: la menor de sus alturas de pie, sin pasar de 200 px.
- **Formatos:** PNG, WebP o JPG; si hay varios del mismo archivo, gana el PNG.
- El recorte informa del fondo detectado, la altura de pie y los huecos mínimos de cada imagen.
- **Arreglos de fotogramas** (`FRAME_FIXES` en `scripts/build-assets.mjs`): por archivo y fila, qué fotogramas usar y en qué orden. La fila 2 de `nemty-reposo-1` usa `1-2-3-4-4-3-2-1`: los cuatro buenos de ida y vuelta, con una breve pausa arriba y abajo de la respiración.
  - Funciona porque en el reposo cada fotograma cambia respecto al anterior más o menos lo mismo que cualquier otro (son redibujos, no una curva de respiración), así que ir y volver se ve igual de fluido.
  - Solo vale para movimientos que se pueden ir y volver (reposo). En andar y en los golpes, al revés se nota: ahí la coherencia tiene que venir de Nano Banana.
  - Si se recibe la hoja corregida, se borra la regla.

| Valor | Por defecto |
|---|---|
| Transparente si lo es más del | 20 % de la imagen |
| Figura si alfa ≥ | 128 |

### Resultado
- Reposo de Nemty: de pie a 200 px, celda 208×250, escala 0,47 respecto a `heroScale`. Mide en el mundo lo mismo que antes.
- Atlas de Nemty: 1664×1674 (unos 11 MB en memoria de vídeo).
- Probado a 1920×1080 en las 8 direcciones (`docs/capturas/nemty-8-direcciones.png`) y a 844×390, sin errores. Tests (43) y `vite build` pasan.

### Prompts
Se añadió a `docs/prompts-nano-banana.md`:
- La regla de coherencia: mismas piezas en todos los fotogramas y en las dos imágenes.
- Los nombres `-1` y `-2` y la frase para pedir la segunda mitad.
- Que un PNG transparente también vale.

## Fase 2a.7 · Andar de Nemty y paso según la distancia (8 de diciembre de 2026)

Nano Banana entregó `nemty-andar` en dos imágenes con fondo transparente (`referencias/animaciones/nemty-andar-1.png` y `-2.png`, copias WebP del chat pasadas a PNG). Ya solo quedan en vista lateral antigua los golpes de Nemty.

### Revisión

| | Filas 1–3 | Filas 4–5 |
|---|---|---|
| Altura de pie | 275 px | 272 px |
| Hueco mínimo entre filas / fotogramas | 46 / 8 px | 236 / 28 px |
| Coherencia (piezas que aparecen y desaparecen) | Bien | Bien |

Las piernas por dirección:
- **Abajo-derecha y derecha:** buenos pasos.
- **Abajo y arriba:** pasos cortos, casi en el sitio; de frente y de espaldas se nota poco.
- **Arriba-derecha:** solo da un paso (fotogramas 3–6, una pierna) y en el resto está quieto. Puede parecer que cojea; si molesta, se pide de nuevo solo esa imagen.

### Paso según la distancia
- Antes el fotograma de andar iba a 11 por segundo fijos. Nemty avanza 77,8 u/s (4,9 casillas/s), así que en cada ciclo de pasos recorría unas 3,5 casillas y los pies patinaban.
- Ahora, en las hojas nuevas, el fotograma sale de la distancia recorrida: `GRAPHICS.walkStride` = casillas por ciclo completo (dos pasos). Con 2,4, Nemty anda a unos 16 fotogramas por segundo y se para justo cuando se para.
- No es un ajuste exacto: con un paso realista (~1,4 casillas por ciclo para su tamaño) las piernas irían a 28 fotogramas por segundo y parecería que corre. 2,4 es el término medio; se ajusta desde el panel (*Gráficos 3D*).
- Las hojas antiguas (vista lateral) siguen a 11 fotogramas por segundo.

| Valor | Por defecto |
|---|---|
| `walkStride` (casillas por ciclo de andar) | 2,4 |

### Comprobado
- Andando en las 8 direcciones a 1280×720 (`docs/capturas/nemty-andar.gif`, a la velocidad real) y a 844×390, sin errores.
- Tests (43) y `vite build` pasan.

## Fase 2a.8 · Golpes de Nemty (combo de dos golpes) (8 de diciembre de 2026)

Nano Banana entregó `nemty-golpe1` y `nemty-golpe2`, cada uno en dos imágenes con fondo transparente (`referencias/animaciones/nemty-golpe1-1.png`, `-2.png`, `nemty-golpe2-1.png` y `-2.png`, copias WebP del chat pasadas a PNG). Las cuatro llegaron sin nombre; se asignaron por el orden de siempre (primero la mitad de espaldas y luego la de frente):
- **golpe1:** golpe de arriba abajo, con el martillo alzado sobre la cabeza.
- **golpe2:** barrido lateral.

El encadenado confirma el orden: golpe1 termina con el martillo en horizontal, que es la postura con la que empieza golpe2. De la vista lateral antigua solo queda el golpe fuerte (`special`).

### Revisión

| | golpe1 filas 1–3 | golpe1 filas 4–5 | golpe2 filas 1–3 | golpe2 filas 4–5 |
|---|---|---|---|---|
| Altura de pie | 275 px | 270 px | 275 px | 271 px |
| Hueco mínimo entre filas / fotogramas | 21 / 65 px | 376 / 56 px | 44 / 63 px | 237 / 42 px |
| Coherencia | Bien | Bien | Bien | Bien |

- **golpe1:** se lee bien en las 8 direcciones. El impacto (martillo abajo) cae en los fotogramas 2–4, justo en la ventana activa del golpe ligero (0,06–0,16 s de 0,28 s).
- **golpe2:** de espaldas y de perfil se lee. De frente y abajo-derecha (y sus espejos) el martillo apenas se mueve: en el juego parece un empujón pequeño. Si se quiere más fuerza, se pide de nuevo solo `nemty-golpe2-1` (prompt en el mensaje de la sesión y regla nueva en `docs/prompts-nano-banana.md`).
- En el combo, el segundo golpe corta la recuperación del primero (fotogramas 5–6 de golpe1), como ya hacía la simulación.

### Resultado
- Celdas: golpe1 268×276, golpe2 286×252, de pie a 200 px y escala 0,47 (como reposo y andar).
- No hizo falta reordenar fotogramas ni tocar el código: la simulación ya elegía `attack1` / `attack2` según `comboStep`.

### Límite: tamaño del atlas
- El atlas de Nemty mide ya 1716×5237: unos 36 MB en memoria de vídeo.
- Con `fuerte`, `esquiva` y `dano` pasará de 8192 px de alto, el máximo de textura de muchos Android; algunos móviles antiguos solo admiten 4096.
- Hay que repartirlo antes de cerrar Nemty: un atlas por animación (ninguno pasa de ~2400×1400) y una versión a menor resolución para móvil, donde el personaje se ve a unos 110 px de alto y 200 px de origen sobran.

### Comprobado
- Combo en las 8 direcciones a 844×390 (`docs/capturas/nemty-combo.gif`, a cámara lenta ×2,7) y en escritorio, sin errores en consola.

## Fase 2a.9 · Golpe fuerte y esquiva de Nemty; atlas en páginas y versión para móvil (9 de diciembre de 2026)

Nano Banana entregó `nemty-fuerte` y `nemty-esquiva`, cada una en dos imágenes con fondo transparente (`referencias/animaciones/nemty-fuerte-1.png`, `-2.png`, `nemty-esquiva-1.png` y `-2.png`). La esquiva es nueva: Nemty se encoge y rueda como una bola de placas de acero. Con esto, Nemty ya no usa nada de la vista lateral antigua.

También llegó una hoja de muestra de las pasivas de la esquiva (base, Barrera Cinética, Rueda Trituradora y Reactor Sobrecargado, una fila cada una y una sola dirección). Se guarda en `referencias/pasivas/nemty-esquiva-pasivas.png`, fuera de `animaciones/` para que el script no la recorte como animación. Su diseño de juego y su pantalla están pendientes de acordar.

### Revisión

| | fuerte filas 1–3 | fuerte filas 4–5 | esquiva filas 1–3 | esquiva filas 4–5 |
|---|---|---|---|---|
| Altura de pie | 275 px | 272 px | 276 px | 264 px |
| Hueco mínimo entre filas / fotogramas | 15 / 10 px | 195 / 18 px | 45 / 76 px | 238 / 87 px |

- **Golpe fuerte:** se lee bien en las 8 direcciones. La preparación (martillo arriba) cae en los fotogramas 1–3 y el impacto en el 4–5, que coincide con la ventana activa (0,22–0,34 s de 0,59 s). Único fallo: en la fila de frente, el fotograma 3 pinta la cabeza del martillo naranja con brillo cian, un diseño distinto durante unos 0,07 s. Puede pasar por un destello de carga; si molesta, se reordena o se pide de nuevo.
- **Esquiva:** agacharse, bola (fotogramas 2–4), levantarse y guardia. Se lee bien en todas las direcciones; el polvo del rodar ya lo pone el juego.

### Cambios en el recorte
- Al rodar casi todos los fotogramas están agachados o en bola, y la altura de pie medida salía en 224 px: Nemty habría salido un 23 % más grande. Ahora `STAND_FRAMES` (en `scripts/build-assets.mjs`) dice en qué fotogramas está de pie: al rodar, el 6 («vuelve a la guardia»). Con eso mide 276 px, como el resto.

### Atlas en páginas y versión para móvil
- **Antes:** un atlas por personaje, en una sola textura. El de Nemty iba a pasar de 8192 px de alto, el máximo de muchos Android.
- **Ahora:** cada animación es un bloque. Los bloques se colocan en páginas de 4096 px como mucho, por estantes y los más altos primero (`packPages`). Cada página es un `<id>-<n>.png`.
- Cada página tiene una copia a mitad de resolución (`<id>-<n>-m.png`). Todas las medidas son pares, así que en la mitad las celdas caen en el mismo sitio relativo: no hacen falta datos aparte.
- **Qué se carga:**
  - Pantallas táctiles: la mitad.
  - El resto: la completa.
  - `?sprites=full` o `?sprites=half` lo fuerza, para comparar.
- **Dibujo:** cada página es una malla instanciada. Todas comparten luz, niebla y fuegos, y los héroes llevan además su silueta. Es una llamada de dibujo más por página.

| Nemty | Antes (fase 2a.8) | Ahora |
|---|---|---|
| Atlas | 1716×5237, sin fuerte ni esquiva | 1 página de 3384×3952 con todo |
| Memoria de vídeo en escritorio | 36 MB | 51 MB |
| Memoria de vídeo en móvil | 36 MB | 12,8 MB |

- En el juego, la mitad de resolución apenas se distingue de la completa (el personaje se ve a ~110 px).
- Coste por fotograma, simulación y dibujo: 3,6 ms en escritorio.

### Dibujo de la esquiva
Si el personaje tiene hoja de esquiva (`roll` con 5 direcciones), se reparten sus 6 fotogramas a lo largo del rodar (0,28 s). Si no la tiene, sigue como antes: el andar dando una vuelta entera.

### Comprobado
- Golpe fuerte y esquiva en las 8 direcciones a 844×390 (`docs/capturas/nemty-fuerte-esquiva.gif`, a cámara lenta ×2,7). Además, a mitad de resolución y en escritorio.
- Sin errores en consola. Tests (43), `tsc` y `vite build` pasan.

## Fase 2a.10 · Hojas de Pippo y atlas de referencia (9 de diciembre de 2026)

Llegó el lote de Pippo de Nano Banana: 19 imágenes WebP con fondo transparente, sin nombre. Se identificaron por su contenido y se renombraron con la nomenclatura de Nemty. Las variantes llevan un sufijo detrás de la animación (`-fuego`, `-rayo`, `-b`). `npm run assets` todavía no las carga: su nombre no encaja con el de una animación del juego.

| Imagen | Qué es | Archivo |
|---|---|---|
| 39 | Andar, filas 1–3 | `pippo-andar-1.webp` (falta `-2`) |
| 40 | Golpe 1 con las dagas cian, filas 4–5 | `pippo-golpe1-2.webp` (falta `-1`) |
| 23 + 22 | Golpe 1 con dagas de fuego | `pippo-golpe1-fuego-1` y `-2` |
| 25 + 24 | Golpe 2 con dagas de fuego | `pippo-golpe2-fuego-1` y `-2` |
| 37 + 36 | Golpe fuerte: tajo en X con las dos dagas (8 fotogramas) | `pippo-fuerte-1` y `-2` |
| 38 | Otro golpe de 8 fotogramas (ráfaga de cuchilladas), filas 1–3 | `pippo-fuerte-b-1.webp` (falta `-2`) |
| 29 + 28 | Esquiva | `pippo-esquiva-1` y `-2` |
| 27 + 26 | Esquiva con rayos (mismas poses que la 29 + 28) | `pippo-esquiva-rayo-1` y `-2` |
| 35 + 34 | Otra toma de la esquiva | `pippo-esquiva-b-1` y `-2` |
| 33 + 32 | Daño | `pippo-dano-1` y `-2` |
| 31 | Extras: caído, levantarse, con las manos y hackear | `pippo-extras.webp` |
| 30 | Muestra de pasivas: esquiva, esquiva con rayos y los dos golpes de fuego | `referencias/pasivas/pippo-pasivas.webp` |

Lectura provisional, pendiente de que la confirme el director: el fuego y el rayo son pasivas, porque la hoja de muestra 30 los junta con la esquiva base. La 38 y la 35 + 34 son otras tomas.

### En el juego
- **Pippo usa ya** la esquiva, el golpe fuerte y el daño en 5 direcciones. El daño queda en el atlas, pero el juego todavía no lo dibuja: sigue con el destello blanco.
- **Siguen con la hoja maestra antigua (solo perfil):**
  - Reposo y golpe 2: no hay hoja.
  - Andar y golpe 1: falta una de las dos mitades.

| Pippo | Antes | Ahora |
|---|---|---|
| Atlas | 1872×560 | 3968×1728 |
| Memoria de vídeo en escritorio | 4 MB | 26 MB |
| Memoria de vídeo en móvil | 4 MB | 6,5 MB |

### Revisión de las hojas
- **Golpe fuerte (37 + 36):** las filas 4 y 5 son casi iguales, las dos de 3/4 de espaldas. Hacia arriba se ve bien, pero no es de espaldas pura.
- **Golpes de fuego (23, 25) y esquiva con rayos (27):** la fila 1 no es de frente; repite la vista 3/4 de la fila 2.
- **Esquiva con rayos (27):** en la fila 3, los fotogramas 3 y 4 pierden los rayos.
- **Golpe 1 (40 y 22):** en la fila 4, el fotograma 1 mira de frente.
- **Fotogramas que se tocan:** la 25 (filas 2 y 3) y la 38 (fila 2).

### Cambios en el recorte (`scripts/sheet-cutter.mjs`)
- **Fotogramas distintos por fila:** `frames` puede ser una lista, como en la hoja de extras (6, 4, 6, 6).
- **Fotogramas que se tocan:** si dos se tocan, se parten por la columna más estrecha cerca del centro del tramo, con un aviso.
  - Solo se hace si el tramo mide al menos 1,6 veces la mediana de los demás.
  - Así, una hoja a la que le falta un fotograma sigue dando error en vez de partir a un personaje.
  - Tiene tests en `tests/sheet-cutter.test.mjs`. Vitest ahora también carga los `.mjs` de `tests/`.

### Atlas de referencia (`npm run atlas:ref -- pippo`)
- `scripts/build-reference-atlas.mjs` junta todas las hojas de un personaje en `referencias/atlas/<personaje>-atlas.png`. El juego no lo usa.
- **Formato:**
  - Fondo magenta.
  - Misma escala para todo (de pie, 150 px) y pies alineados.
  - Un bloque por animación o variante, con su nombre, sus fotogramas y sus archivos.
  - Las 5 direcciones etiquetadas.
  - Columnas: movimiento · golpes · golpe fuerte y extras · esquivas.
- **Lo que falta:**
  - Una mitad que no existe sale como hueco discontinuo, con el nombre del archivo que hay que pedir.
  - Una animación básica sin hoja nueva se enseña con la versión antigua de perfil, en la fila «Derecha».
- **Uso:** es un índice para el equipo y una referencia para Nano Banana.
  - Como plantilla de las hojas de otro personaje no sustituye a una imagen por animación.
  - Al reducirla para la entrada de Nano Banana, cada figura queda en unos 30–40 px.

### Comprobado
- Esquiva y golpe fuerte de Pippo en 8 direcciones, en escritorio (1280×720) y a 844×390 con el atlas a mitad de resolución.
- Sin errores en consola. Tests (46), `tsc` y `vite build` pasan.

## Fase 2a.11 · Pasivas de Pippo confirmadas y auditoría de animaciones (10 de diciembre de 2026)

- **Pasivas de Pippo, confirmadas por el director:**
  - **Fuego:** evoluciona el ataque básico.
  - **Rayo:** evoluciona el rodar.
  - **Rodar extendido:** otra pasiva del rodar.
- **Renombrado:** la esquiva del salto largo (imágenes 29 + 28) es el rodar extendido y pasa a `pippo-esquiva-larga-1/-2`. La que estaba como `pippo-esquiva-b` (35 + 34) es la esquiva básica y pasa a `pippo-esquiva-1/-2`: el juego usa ahora esta.
- **Atlas de referencia:** `larga` cuenta como pasiva.
- **Auditoría:** `docs/AUDITORIA-ANIMACIONES.md` hace el inventario de hojas (qué hay, qué falta, dónde va y cómo se llama). `docs/prompt-antigravity.md` tiene los prompts para que Antigravity genere las que faltan.
