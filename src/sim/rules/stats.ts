// Traducción de las estadísticas 1-10 del diseño a números de juego, y daño de los héroes.
import type { CharacterStats } from '../../config/characters';

export interface StatScale {
  speedMin: number;
  speedMax: number;
  hpMin: number;
  hpMax: number;
  damagePerStrength: number;
}

/** Interpola un valor 1-10 en el rango [min, max]. */
export function statToRange(value: number, min: number, max: number): number {
  const v = Math.min(10, Math.max(1, value));
  return min + ((v - 1) * (max - min)) / 9;
}

export function heroSpeed(c: CharacterStats, s: StatScale): number {
  return statToRange(c.speed, s.speedMin, s.speedMax);
}

export function heroMaxHp(c: CharacterStats, s: StatScale, bonusHp = 0): number {
  return Math.round(statToRange(c.hp, s.hpMin, s.hpMax) + bonusHp);
}

export type HitKind = 'light1' | 'light2' | 'heavy';

export function heroDamage(
  c: CharacterStats,
  s: StatScale,
  kind: HitKind,
  mults: { combo2Mult: number; heavyMult: number },
): number {
  const base = c.strength * s.damagePerStrength;
  if (kind === 'light2') return base * mults.combo2Mult;
  if (kind === 'heavy') return base * mults.heavyMult;
  return base;
}
