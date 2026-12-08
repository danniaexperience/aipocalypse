# Aipocalypse

Prototipo de videojuego cooperativo para navegador (1 a 4 jugadores). **Experimento n.º 2 de creación de videojuegos con tecnologías visuales.**

- Juego publicado: https://danniaexperience.github.io/aipocalypse/
- Diseño: [`docs/diseno-del-juego.md`](docs/diseno-del-juego.md)
- Decisiones y valores ajustados: [`docs/DECISIONES.md`](docs/DECISIONES.md)

## Arrancar en local

Necesitas Node 22.12 o superior.

```bash
npm install
npm run dev      # servidor local (también accesible desde el móvil en la misma red)
npm test         # tests de la lógica pura (Vitest)
npm run build    # compila a dist/
npm run assets   # regenera public/assets a partir de referencias/ (portada, fichas y hojas de sprites)
```

## Tecnología

Phaser 4 · Vite · TypeScript · lil-gui · Vitest. Cada push a `main` se publica en GitHub Pages con GitHub Actions.

## Estructura

```
src/
  config/   valores ajustables (se editan en vivo desde el panel)
  sim/      simulación pura sin Phaser: entidades, combate, rondas, IA
  scenes/   escenas de Phaser
  render/   dibujo de la simulación
  input/    teclado, mando y táctil
  ui/       HUD y panel de ajustes
tests/      tests de Vitest
docs/       diseño y decisiones
referencias/ arte de referencia (fuente de public/assets, ver npm run assets)
```
