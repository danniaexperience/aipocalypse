// Reglas de rondas: duración, cantidad de enemigos, escalado y calendario de aparición.
import type { EnemyKind } from '../../config/enemies';
import type { EntryId } from '../../config/world';
import type { Rng } from '../rng';

export interface RoundRules {
  count: number;
  baseDuration: number;
  durationStep: number;
  slowBase: number;
  countGrowth: number;
  statGrowth: number;
  perExtraPlayer: number;
  hpPerExtraPlayer: number;
  finalWaveMult: number;
  mediumPerSlow: number;
  groupMin: number;
  groupMax: number;
  spawnSpread: number;
  diagonalEvery: number;
}

/** La ronda n dura 30 + 10·(n−1) segundos (con los valores por defecto). */
export function roundDuration(n: number, r: RoundRules): number {
  return r.baseDuration + r.durationStep * (n - 1);
}

/** Multiplicador de cantidad por número de jugadores. */
export function playerCountMult(players: number, r: RoundRules): number {
  return 1 + r.perExtraPlayer * Math.max(0, players - 1);
}

/** Lentos propios de la ronda k (sin contar los que repiten de rondas anteriores). */
export function ownSlowCount(k: number, players: number, r: RoundRules): number {
  return r.slowBase * Math.pow(1 + r.countGrowth, k - 1) * playerCountMult(players, r);
}

/**
 * En la ronda n aparecen los enemigos de todas las rondas anteriores más los propios.
 * La ronda final multiplica el total.
 */
export function roundEnemyCounts(n: number, players: number, r: RoundRules): { slow: number; medium: number } {
  let slow = 0;
  for (let k = 1; k <= n; k++) slow += ownSlowCount(k, players, r);
  if (n >= r.count) slow *= r.finalWaveMult;
  const slowInt = Math.max(1, Math.round(slow));
  return { slow: slowInt, medium: Math.round(slowInt * r.mediumPerSlow) };
}

/** Vida de los enemigos que aparecen en la ronda n (multiplicador). */
export function enemyHpMult(n: number, players: number, r: RoundRules): number {
  return Math.pow(1 + r.statGrowth, n - 1) * (1 + r.hpPerExtraPlayer * Math.max(0, players - 1));
}

/** Daño de los enemigos que aparecen en la ronda n (multiplicador). */
export function enemyDamageMult(n: number, r: RoundRules): number {
  return Math.pow(1 + r.statGrowth, n - 1);
}

/** Las diagonales se abren cada `diagonalEvery` rondas y en la ronda final. */
export function diagonalsOpen(n: number, r: RoundRules): boolean {
  return n >= r.count || (r.diagonalEvery > 0 && n % r.diagonalEvery === 0);
}

export function openEntries(n: number, r: RoundRules): EntryId[] {
  const base: EntryId[] = ['N', 'S', 'E', 'W'];
  return diagonalsOpen(n, r) ? [...base, 'NE', 'NW', 'SE', 'SW'] : base;
}

export interface SpawnOrder {
  /** Segundo de la ronda en que aparece. */
  t: number;
  kind: EnemyKind;
  entry: EntryId;
}

/**
 * Calendario de aparición: los lentos llegan en grupos grandes por una entrada,
 * y cada grupo lleva 1 medio por cada 4 lentos.
 */
export function buildSpawnSchedule(n: number, players: number, r: RoundRules, rng: Rng): SpawnOrder[] {
  const { slow, medium } = roundEnemyCounts(n, players, r);
  const entries = openEntries(n, r);
  const groups: number[] = [];
  let left = slow;
  const gmin = Math.max(1, Math.round(r.groupMin));
  const gmax = Math.max(gmin, Math.round(r.groupMax));
  while (left > 0) {
    const g = Math.min(left, rng.int(gmin, gmax));
    groups.push(g);
    left -= g;
  }
  const window = roundDuration(n, r) * r.spawnSpread;
  const orders: SpawnOrder[] = [];
  let mediumLeft = medium;
  let slowSoFar = 0;
  groups.forEach((size, gi) => {
    const entry = rng.pick(entries);
    // Los grupos se reparten por la ventana de aparición con algo de variación.
    const base = groups.length > 1 ? (gi / (groups.length - 1)) * window : 0;
    const t0 = Math.max(0, Math.min(window, base + rng.range(-1, 1)));
    for (let i = 0; i < size; i++) orders.push({ t: t0 + i * 0.25, kind: 'slow', entry });
    slowSoFar += size;
    // Medios proporcionales a los lentos repartidos hasta ahora.
    const owed = Math.min(mediumLeft, Math.round(slowSoFar * r.mediumPerSlow) - (medium - mediumLeft));
    for (let i = 0; i < owed; i++) orders.push({ t: t0 + size * 0.25 + i * 0.3, kind: 'medium', entry });
    mediumLeft -= Math.max(0, owed);
  });
  // Si quedan medios por redondeo, salen con el último grupo.
  for (let i = 0; i < mediumLeft; i++) orders.push({ t: window, kind: 'medium', entry: rng.pick(entries) });
  orders.sort((a, b) => a.t - b.t);
  return orders;
}
