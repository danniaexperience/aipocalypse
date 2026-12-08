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
npm run assets   # regenera public/assets a partir de referencias/ (atlas de animación, fichas, caras y portada)
```

## Tecnología

Three.js (3D con sprites 2.5D) · GSAP (interfaz) · Vite · TypeScript · lil-gui · Vitest · sharp (recorte de las hojas). Cada push a `main` se publica en GitHub Pages con GitHub Actions.

En desarrollo, `?play=nemty,pippo` entra directo a la partida (todos con el teclado) y `?touch=1` fuerza los controles táctiles.

## Estructura

```
src/
  config/   valores ajustables (se editan en vivo desde el panel)
  sim/      simulación pura sin Three.js: entidades, combate, rondas, IA y mapa aleatorio
  render/   dibujo 3D: escenario, sprites 2.5D, partículas, cámara y modo debug
  input/    teclado, mando y táctil
  ui/       portada, selección, HUD (DOM + GSAP) y panel de ajustes
  game.ts   bucle de partida (paso fijo de la simulación → dibujo, sonido y HUD)
tests/      tests de Vitest
docs/       diseño y decisiones
referencias/ arte de referencia (fuente de public/assets, ver npm run assets)
```
