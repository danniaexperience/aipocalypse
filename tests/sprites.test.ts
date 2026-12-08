import { describe, expect, it } from 'vitest';
import { CHARACTER_ORDER } from '../src/config/characters';
import {
  enemyFrames, HERO_PALETTES, heroFrames, ROBOT, ROBOT_LEGS, SHIELD, WEAPONS, ZOMBIE, ZOMBIE_LEGS, type PixelSprite,
} from '../src/render/sprites';

function check(rows: string[], palette: Record<string, string>, w: number, h: number) {
  expect(rows.length).toBe(h);
  rows.forEach((r) => {
    expect(r.length, r).toBe(w);
    for (const c of r) if (c !== '.') expect(palette[c], `color '${c}'`).toBeDefined();
  });
}

const sprite = (s: PixelSprite) => check(s.rows, s.palette, s.rows[0].length, s.rows.length);

describe('pixel art', () => {
  it('los héroes miden 16×24 en todos sus fotogramas', () => {
    for (const id of CHARACTER_ORDER) {
      const f = heroFrames(id);
      for (const rows of [f.idle, f.walk1, f.walk2]) check(rows, HERO_PALETTES[id], 16, 24);
      expect(f.walk1).not.toEqual(f.idle);
      expect(f.walk2).not.toEqual(f.walk1);
    }
  });

  it('armas y escudo son rectangulares', () => {
    for (const id of CHARACTER_ORDER) sprite(WEAPONS[id]);
    sprite(SHIELD);
  });

  it('zombi 14×20 y robot 12×18 con pasos', () => {
    for (const rows of Object.values(enemyFrames(ZOMBIE, ZOMBIE_LEGS))) check(rows, ZOMBIE.palette, 14, 20);
    for (const rows of Object.values(enemyFrames(ROBOT, ROBOT_LEGS))) check(rows, ROBOT.palette, 12, 18);
  });
});
