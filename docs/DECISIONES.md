# Decisiones del proyecto

Registro de lo decidido en cada fase y de los valores ajustados.

## Fase 0 · Preparación (8 de diciembre de 2026)

- **Repositorio:** `danniaexperience/aipocalypse`, propio y público (GitHub Pages gratuito exige repositorio público).
- **Publicación:** GitHub Actions (`.github/workflows/pages.yml`) ejecuta tests y build y publica `dist/` en cada push a `main`.
- **Versiones:** Phaser 4.2.1 (última estable, etiqueta `latest` en npm), Vite 8, TypeScript 7, Vitest 5.
- **Panel de ajustes:** lil-gui (≈30 KB) en lugar de Tweakpane (más pesado).
- **Referencias:** se suben al repositorio. Según el equipo, los personajes se generaron con IA a partir de una referencia y forman parte de la ficción.
- **Cámara en local multijugador:** el grupo queda atado al encuadre (como un beat'em up cooperativo); nadie puede salir de la pantalla.
