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
