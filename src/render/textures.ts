// Convierte los mapas de píxeles en texturas de Phaser y carga las imágenes de public/assets.
import * as Phaser from 'phaser';
import { CHARACTER_ORDER } from '../config/characters';
import {
  enemyFrames, HERO_PALETTES, heroFrames, ROBOT, ROBOT_LEGS, SHIELD, WEAPONS, ZOMBIE, ZOMBIE_LEGS,
} from './sprites';
import { SHEETS, type SheetMeta } from './sheets.gen';

const BASE = `${import.meta.env.BASE_URL}assets/`;

/** Carga la portada, las fichas, el marco y las caras (llamar en preload). */
export function loadImages(scene: Phaser.Scene): void {
  scene.load.image('portada', `${BASE}portada.png`);
  scene.load.image('portada-fondo', `${BASE}portada-fondo.png`);
  scene.load.image('marco', `${BASE}marco.png`);
  for (const id of CHARACTER_ORDER) {
    scene.load.image(`ficha-${id}`, `${BASE}ficha-${id}.png`);
    scene.load.image(`cara-${id}`, `${BASE}cara-${id}.png`);
  }
  // Hojas de sprites ilustradas: una tira por animación (scripts/build-sheets.mjs).
  for (const [id, anims] of Object.entries(SHEETS)) {
    for (const [anim, m] of Object.entries(anims)) {
      scene.load.spritesheet(sheetKey(id, anim), `${BASE}sheets/${id}-${anim}.png`, { frameWidth: m.frameWidth, frameHeight: m.frameHeight });
    }
  }
}

export const sheetKey = (id: string, anim: string): string => `sheet-${id}-${anim}`;

/** Una hoja cargada: sus animaciones disponibles. Sustituye al sprite procedural del personaje o enemigo. */
export class Sheet {
  constructor(readonly id: string, private anims: Record<string, SheetMeta>) {}

  has(anim: string): boolean {
    return anim in this.anims;
  }

  frames(anim: string): number {
    return this.anims[anim]?.frames ?? 1;
  }

  /** Pone el fotograma (en bucle si se pasa del final) con los pies en el origen. */
  apply(img: Phaser.GameObjects.Image, anim: string, frame: number): void {
    const m = this.anims[anim];
    img.setTexture(sheetKey(this.id, anim), Math.max(0, frame) % m.frames).setOrigin(0.5, (m.frameHeight - 1) / m.frameHeight);
  }
}

/** Hoja de un personaje o enemigo, si existe y está cargada (necesita al menos andar). */
export function sheetFor(scene: Phaser.Scene, id: string): Sheet | null {
  const anims = SHEETS[id];
  if (!anims || !anims.walk || !scene.textures.exists(sheetKey(id, 'walk'))) return null;
  return new Sheet(id, anims);
}

function makeTexture(scene: Phaser.Scene, key: string, rows: string[], palette: Record<string, string>): void {
  if (scene.textures.exists(key)) return;
  const w = rows[0].length;
  const h = rows.length;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const c = row[x];
      if (c === '.') continue;
      ctx.fillStyle = palette[c];
      ctx.fillRect(x, y, 1, 1);
    }
  });
  tex.refresh();
}

/** Crea todas las texturas de pixel art (llamar una vez, en create). */
export function createPixelTextures(scene: Phaser.Scene): void {
  for (const id of CHARACTER_ORDER) {
    const f = heroFrames(id);
    makeTexture(scene, `hero-${id}-idle`, f.idle, HERO_PALETTES[id]);
    makeTexture(scene, `hero-${id}-walk1`, f.walk1, HERO_PALETTES[id]);
    makeTexture(scene, `hero-${id}-walk2`, f.walk2, HERO_PALETTES[id]);
    makeTexture(scene, `weapon-${id}`, WEAPONS[id].rows, WEAPONS[id].palette);
  }
  makeTexture(scene, 'shield', SHIELD.rows, SHIELD.palette);
  const z = enemyFrames(ZOMBIE, ZOMBIE_LEGS);
  const r = enemyFrames(ROBOT, ROBOT_LEGS);
  for (const k of ['idle', 'walk1', 'walk2'] as const) {
    makeTexture(scene, `slow-${k}`, z[k], ZOMBIE.palette);
    makeTexture(scene, `medium-${k}`, r[k], ROBOT.palette);
  }
  makeTexture(scene, 'px', ['WW', 'WW'], { W: '#ffffff' });
}

/** Fotograma de andar según el tiempo: idle, paso 1, idle, paso 2. */
export function walkFrame(t: number, fps: number): 'idle' | 'walk1' | 'walk2' {
  const i = Math.floor(t * fps) % 4;
  return i === 0 ? 'walk1' : i === 2 ? 'walk2' : 'idle';
}
