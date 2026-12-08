# Prompt de arranque para Claude Code

Copia el texto de abajo como primer mensaje en Claude Code, abierto en la carpeta donde hayas descomprimido este paquete.

---

Vamos a empezar **Aipocalypse**, un prototipo de videojuego cooperativo para navegador. Es el **experimento número 2 de creación de videojuegos con tecnologías visuales**.

En esta carpeta tienes:
- `CLAUDE.md`: reglas permanentes del proyecto (tecnología, resolución, controles y forma de trabajar). Síguelas siempre.
- `docs/diseno-del-juego.md`: diseño completo del juego. Es la fuente de verdad. Los puntos marcados con 🟡 son valores por defecto que puedes usar.
- `referencias/`: portada, fichas de los 4 personajes, marco de selección y hoja de sprites de ejemplo de Nemty. Míralas para entender la ambientación, pero **no las uses en el blocking**.

## Antes de escribir código

1. Lee `CLAUDE.md` y `docs/diseno-del-juego.md` completos.
2. Pregúntame **en qué repositorio de GitHub** montamos el proyecto. Puede ser un repositorio de experimentos con la carpeta `02-aipocalypse` o un repositorio propio. No crees ni modifiques ningún repositorio hasta que te conteste.
3. Si algo del diseño te parece contradictorio o te falta información que cambie el resultado de la fase 2a, pregúntamelo todo junto en un solo mensaje. Las decisiones técnicas menores tómalas tú y anúncialas.

## Fase 0: preparación

- Proyecto con Vite, TypeScript y Phaser 4. Comprueba antes la última versión estable.
- Estructura recomendada:

  ```
  src/
    config/      valores ajustables
    sim/         simulación pura: entidades, combate, rondas, IA
    scenes/      escenas de Phaser
    render/      dibujo de la simulación
    input/       teclado, mando y táctil
    ui/          HUD y panel de ajustes
  tests/
  docs/
  referencias/
  ```

- Copia `docs/` y `referencias/` al repositorio. Crea `docs/DECISIONES.md` y un `README.md` breve con cómo arrancar el proyecto.
- Configura una GitHub Action que publique en GitHub Pages en cada push a `main`.
- Haz el commit `fase-0: preparación`.

## Fase 2a: blocking jugable

Todo con formas simples sin textura: rectángulos y círculos de colores planos.

| Elemento | Color |
|---|---|
| Nemty | Azul |
| Pippo | Amarillo |
| Codex | Verde |
| Mordaz | Naranja |
| Enemigo lento | Gris violáceo |
| Enemigo medio | Rojo |
| Obstáculos | Gris oscuro |
| Zona central | Contorno claro |

**Mapa**
- Mapa de 1440×810 px, con una zona central controlada.
- Entre 12 y 20 obstáculos rectangulares que formen una pequeña ciudad: calles que llevan al centro desde el norte, el sur, el este, el oeste y las 4 diagonales.

**Jugadores**
- Juego local de 1 a 4 jugadores. El jugador 1 usa teclado o táctil. Los demás entran pulsando A en un mando. Cada jugador elige personaje en una pantalla simple.
- La cámara sigue al jugador 1. Si hay más jugadores en local, encuadra el centro del grupo con un zoom entero.

**Movimiento y combate**
- Movimiento en 8 direcciones, con colisiones de pies contra los obstáculos.
- Golpe básico 1 y 2 en combo. Cada golpe gasta 1 de estamina:
  - Nemty y Mordaz pueden dar 3 golpes seguidos. La estamina de Mordaz se recarga más rápido que la de Nemty.
  - Pippo puede dar 5.
  - Codex puede dar 4.
- Golpe fuerte, que gasta 2 de estamina.
- Rodar, con un breve tiempo de invulnerabilidad y un tiempo de espera propio.
- La caja de ataque es la de recibir golpes con un 50 % más de alcance hacia donde mira el personaje.
- Las estadísticas de fuerza, velocidad y vida de la tabla del diseño se traducen a números según la propuesta del documento.

**Enemigos**
- **Lento:** llega en grupos grandes. Con probabilidad 1/8 envenena al tocar.
- **Medio:** aparece 1 por cada 4 lentos. Con probabilidad 1/5 causa sangrado al tocar.
- Persiguen al jugador más cercano con un campo de flujo, rodeando los obstáculos.
- Hacen daño por contacto, con un intervalo entre golpes y un breve tiempo de invulnerabilidad del héroe.
- Entran por los bordes, desde el norte, el sur, el este y el oeste. Las diagonales se abren según la regla del diseño.

**Rondas**
- 10 rondas. La ronda *n* dura 30 + 10·(n−1) segundos.
- En cada ronda aparecen los enemigos de las anteriores más los propios, y sube su cantidad y su fuerza.
- La ronda 10 es la oleada final.
- Tope de enemigos vivos a la vez.
- Entre rondas hay una pausa con un cartel. La tienda llega en la fase 2c.

**Caídas y bonificaciones**
- Un jugador caído se desangra. Un compañero lo levanta manteniendo pulsado.
- Jugando solo hay una autorresurrección por partida.
- La partida se pierde si caen todos y se gana al sobrevivir a la ronda 10.
- Bonificaciones de grupo según los personajes presentes: Nemty da +1 de vida, Pippo +20 % de oro (déjalo preparado aunque el oro llegue en la fase 2c), Codex da más energía y Mordaz más curación al final de cada ronda.

**HUD a 480×270**
- Vida, estamina y estados (sangrado y veneno) de cada jugador.
- Número de ronda y tiempo restante.
- Número de enemigos vivos.
- FPS en modo debug.

**Panel de ajustes en vivo**
- Velocidades, estamina y su recarga, daño, alcance, rodar, tamaños de las cajas, ritmo de aparición, escalado por ronda y jugadores, probabilidades y duración de sangrado y veneno, y tope de enemigos.
- Botones para saltar de ronda, generar enemigos y hacerse invulnerable.
- Botón para exportar los valores a JSON.

**Controles:** los de `CLAUDE.md`, con controles táctiles visibles solo en pantallas táctiles.

## Al terminar la fase 2a

1. Pasa los tests y haz el build.
2. Prueba en tamaño de móvil horizontal y en escritorio. Haz capturas de pantalla.
3. Anota en `docs/DECISIONES.md` lo que hayas decidido y los valores iniciales.
4. Haz el commit `fase-2a: blocking jugable`, súbelo y comprueba que GitHub Pages lo publica.
5. Dame el enlace jugable, un resumen corto y una lista de los valores que crees que debemos ajustar jugando.

Lo siguiente serán las fases 2b (especiales, energía y niveles), 2c (oro, tienda y drones) y 3 (red). No las empieces sin que te lo pida.
