// Convierte los mapas de píxeles en texturas de Phaser y carga las imágenes de public/assets.
import * as Phaser from 'phaser';
import { CHARACTER_ORDER } from '../config/characters';
import {
  enemyFrames, HERO_PALETTES, heroFrames, ROBOT, ROBOT_LEGS, SHIELD, WEAPONS, ZOMBIE, ZOMBIE_LEGS,
} from './sprites';
import { NEMTY_SHEET } from './nemtySheet.gen';

export type SheetAnim = keyof typeof NEMTY_SHEET;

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
  // Hoja de sprites de Nemty: una tira por animación (scripts/build-nemty.mjs).
  for (const [anim, m] of Object.entries(NEMTY_SHEET)) {
    scene.load.spritesheet(`nemty-${anim}`, `${BASE}nemty-${anim}.png`, { frameWidth: m.frameWidth, frameHeight: m.frameHeight });
  }
}

/** Personajes con hoja de sprites propia (sustituye al cuerpo y al arma procedurales). */
export function hasSheet(scene: Phaser.Scene, char: string): boolean {
  return char === 'nemty' && scene.textures.exists('nemty-idle');
}

/** Datos de una animación de la hoja: fotogramas y origen vertical (los pies están en la penúltima fila). */
export function sheetAnim(anim: SheetAnim): { frames: number; originY: number } {
  const m = NEMTY_SHEET[anim];
  return { frames: m.frames, originY: (m.frameHeight - 1) / m.frameHeight };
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
