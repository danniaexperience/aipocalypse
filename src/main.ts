// Punto de entrada: crea el juego (lienzo de 960×540, unidades lógicas de 480×270) con escalado entero y nítido.
import * as Phaser from 'phaser';
import { app, initApp } from './app';
import { GameScene } from './scenes/GameScene';
import { SelectScene } from './scenes/SelectScene';
import { TitleScene } from './scenes/TitleScene';
import { sfx } from './audio/sfx';
import { HudScene } from './ui/HudScene';
import { SettingsPanel } from './ui/panel';
import { VIEW } from './render/view';
import './style.css';

const BASE_W = VIEW.w * VIEW.scale;
const BASE_H = VIEW.h * VIEW.scale;

initApp();
const panel = new SettingsPanel();

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: BASE_W,
  height: BASE_H,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
  input: { gamepad: false },
  fps: { target: 60 },
  scene: [TitleScene, SelectScene, GameScene, HudScene],
});

/**
 * Escalado entero en píxeles reales del dispositivo: el lienzo ocupa
 * BASE × n píxeles físicos (n entero). El resto queda en bandas negras.
 */
function fit(): void {
  const host = document.getElementById('game')!;
  const dpr = window.devicePixelRatio || 1;
  const w = host.clientWidth * dpr;
  const h = host.clientHeight * dpr;
  const ratio = Math.min(w / BASE_W, h / BASE_H);
  // Pantallas con menos de 960×540 píxeles físicos (raras: móviles con densidad 1): se reduce sin entero.
  const n = ratio >= 1 ? Math.floor(ratio) : ratio;
  game.scale.setZoom(n / dpr);
}
window.addEventListener('resize', fit);
window.visualViewport?.addEventListener('resize', fit);
game.events.once('ready', fit);
setTimeout(fit, 0);

// Atajos globales: F1 = modo debug, P = panel de ajustes.
window.addEventListener('keydown', (e) => {
  if (e.code === 'F1') {
    e.preventDefault();
    app.config.debug.showBoxes = !app.config.debug.showBoxes;
  } else if (e.code === 'KeyM' && !(e.target instanceof HTMLInputElement)) {
    updateMute(sfx.toggleMute());
  } else if (e.code === 'KeyP' && !(e.target instanceof HTMLInputElement)) {
    panel.toggle();
  }
});

// Botones de esquina (visibles también en móvil): debug y panel.
const corner = document.createElement('div');
corner.id = 'corner';
corner.innerHTML = '<button id="btn-debug" title="Modo debug (F1)">DBG</button><button id="btn-mute" title="Sonido (M)"></button><button id="btn-panel" title="Ajustes (P)">⚙</button>';
document.body.appendChild(corner);
document.getElementById('btn-debug')!.addEventListener('click', () => {
  app.config.debug.showBoxes = !app.config.debug.showBoxes;
});
document.getElementById('btn-panel')!.addEventListener('click', () => panel.toggle());

// Solo en desarrollo: acceso desde la consola para pruebas automáticas.
if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__aip = { game, app, panel, sfx };

// Sonido: botón de silencio (también tecla M). Cualquier gesto desbloquea el audio.
const muteBtn = document.getElementById('btn-mute')!;
function updateMute(muted: boolean): void {
  muteBtn.textContent = muted ? '🔇' : '🔊';
}
updateMute(sfx.muted);
muteBtn.addEventListener('click', () => {
  sfx.unlock();
  updateMute(sfx.toggleMute());
});
window.addEventListener('pointerdown', () => sfx.unlock());
window.addEventListener('keydown', () => sfx.unlock());
