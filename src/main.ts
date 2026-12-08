// Punto de entrada: escenario 3D (Three.js) a pantalla completa con las pantallas en el DOM.
// Portada y selección muestran el mapa de la próxima partida con la cámara girando;
// al empezar, la partida reutiliza ese mismo escenario (misma semilla = mismo mapa).
import { gsap } from 'gsap';
import * as THREE from 'three';
import { app, initApp } from './app';
import { sfx } from './audio/sfx';
import { CONFIG } from './config';
import type { CharacterId } from './config/characters';
import { GRAPHICS } from './config/graphics';
import { Game } from './game';
import type { Slot } from './input';
import { loadAtlases } from './render/assets';
import { Stage } from './render/stage';
import { mapSignature, World3D } from './render/world3d';
import { Simulation } from './sim/simulation';
import { SettingsPanel } from './ui/panel';
import { SelectScreen, TitleScreen, type Screen } from './ui/screens';
import './style.css';

initApp();
const panel = new SettingsPanel();
const stage = new Stage(document.getElementById('game')!);
const uiHost = document.getElementById('ui')!;
const fade = document.getElementById('fade')!;

let seed = newSeed();
let world: World3D | null = null;
let screen: (Screen & { dispose(): void }) | null = null;
let game: Game | null = null;
let time = 0;
let orbitYaw = 0.6;
const center = new THREE.Vector3();

function newSeed(): number {
  return ((Math.random() * 0xffffff) | 0) | 1;
}

/** Construye el escenario 3D de una simulación (o reutiliza el actual si el mapa es el mismo). */
function useWorld(sim: Simulation): World3D {
  if (world && world.signature === mapSignature(sim)) return world;
  world?.dispose();
  world = new World3D(stage.scene, sim, GRAPHICS.embers);
  const T = sim.cfg.world.tile;
  center.set(sim.cfg.world.width / T / 2, 0, sim.cfg.world.height / T / 2);
  return world;
}

/** Mapa de la próxima partida, para verlo de fondo en los menús. */
function prepareBackdrop(): void {
  useWorld(new Simulation(CONFIG, ['nemty'], { seed }));
}

function transition(action: () => void): void {
  gsap.to(fade, {
    opacity: 1, duration: 0.25, ease: 'power1.in',
    onComplete: () => {
      action();
      gsap.to(fade, { opacity: 0, duration: 0.45, ease: 'power1.out' });
    },
  });
}

function showTitle(): void {
  screen?.dispose();
  screen = new TitleScreen(uiHost, () => transition(showSelect));
}

function showSelect(): void {
  screen?.dispose();
  screen = new SelectScreen(uiHost, (chars, slots) => transition(() => startGame(chars, slots)));
}

function startGame(chars: CharacterId[], slots: Slot[]): void {
  screen?.dispose();
  screen = null;
  const T = CONFIG.world.tile;
  const sim = new Simulation(CONFIG, chars, {
    seed,
    tether: chars.length > 1 ? { w: GRAPHICS.viewTilesW * T, h: GRAPHICS.viewTilesH * T } : null,
  });
  game = new Game(stage, sim, useWorld(sim), slots, uiHost, () => transition(backToSelect));
}

function backToSelect(): void {
  game?.dispose();
  game = null;
  seed = newSeed();
  prepareBackdrop();
  showSelect();
}

/** Un fotograma: entrada → lógica de la pantalla actual → dibujo. */
function step(dt: number): void {
  time += dt;
  app.input.poll();
  if (game) {
    game.update(dt);
  } else {
    screen?.update(dt);
    app.input.clearPressed();
    // Menús: la cámara gira despacio alrededor del centro del mapa.
    orbitYaw += dt * 0.06;
    if (world) {
      world.update(dt, time, center, false);
      stage.aim(center, 34, 36, orbitYaw);
    }
  }
  stage.render(dt * 1000);
}

let last = performance.now();
let manual = false;
function frame(now: number): void {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (!manual) step(dt);
  requestAnimationFrame(frame);
}

async function boot(): Promise<void> {
  const bar = document.querySelector<HTMLElement>('#loading i');
  await loadAtlases((f) => bar && (bar.style.width = `${Math.round(f * 100)}%`));
  prepareBackdrop();
  const loading = document.getElementById('loading')!;
  gsap.to(loading, { opacity: 0, duration: 0.4, onComplete: () => loading.remove() });
  // Solo en desarrollo: ?play=nemty,pippo entra directo a la partida (todos con el teclado).
  const play = import.meta.env.DEV ? new URLSearchParams(location.search).get('play') : null;
  if (play) startGame(play.split(',') as CharacterId[], play.split(',').map(() => ({ type: 'kbtouch' as const })));
  else showTitle();
  requestAnimationFrame(frame);
}
boot().catch((e) => {
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `No se pudo cargar el juego: ${String(e)}`;
  throw e;
});

// ── Atajos globales: F1 = modo debug, M = sonido, P = panel de ajustes ──
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'F1') {
    e.preventDefault();
    app.config.debug.showBoxes = !app.config.debug.showBoxes;
  } else if (e.code === 'KeyM') {
    updateMute(sfx.toggleMute());
  } else if (e.code === 'KeyP') {
    panel.toggle();
  }
});

// Botones de esquina (visibles también en móvil): debug, sonido y panel.
const corner = document.createElement('div');
corner.id = 'corner';
corner.innerHTML = '<button id="btn-debug" title="Modo debug (F1)">DBG</button><button id="btn-mute" title="Sonido (M)"></button><button id="btn-panel" title="Ajustes (P)">⚙</button>';
document.body.appendChild(corner);
document.getElementById('btn-debug')!.addEventListener('click', () => {
  app.config.debug.showBoxes = !app.config.debug.showBoxes;
});
document.getElementById('btn-panel')!.addEventListener('click', () => panel.toggle());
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

// Solo en desarrollo: acceso desde la consola para pruebas automáticas.
// tick(ms, n) avanza n fotogramas a mano (el panel oculto del navegador frena requestAnimationFrame);
// snap(nombre) guarda el lienzo en screenshots-tmp/.
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__aip = {
    app, stage, panel, sfx, gsap,
    get game() { return game; },
    get world() { return world; },
    manual(on: boolean) { manual = on; },
    tick(ms = 16.7, n = 1) {
      for (let i = 0; i < n; i++) { gsap.ticker.tick(); step(ms / 1000); }
    },
    async snap(name = 'snap') {
      step(1 / 60);
      const data = stage.canvas.toDataURL('image/png');
      await fetch(`/__snap?name=${encodeURIComponent(name)}`, { method: 'POST', body: data });
      return name;
    },
  };
}
