// Enemigos del prototipo: lento y medio.

export type EnemyKind = 'slow' | 'medium';
export type StatusKind = 'bleed' | 'poison';

export interface EnemyStats {
  color: number;
  speed: number;
  hp: number;
  /** Daño por contacto en la ronda 1. */
  damage: number;
  /** Intervalo entre golpes de un mismo enemigo (s). */
  contactInterval: number;
  /** Probabilidad de aplicar su estado al tocar. */
  effectChance: number;
  effect: StatusKind;
}

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  slow: { color: 0x8a7fa8, speed: 30, hp: 60, damage: 8, contactInterval: 0.8, effectChance: 1 / 8, effect: 'poison' },
  medium: { color: 0xd93b3b, speed: 55, hp: 35, damage: 6, contactInterval: 0.8, effectChance: 1 / 5, effect: 'bleed' },
};

export const ENEMY_AI = {
  /** Tope de enemigos vivos a la vez. */
  maxAlive: 120,
  /** Distancia (entre pies) a la que se plantan frente al héroe (px). */
  stopDistance: 12,
  /** Radio y fuerza con la que se separan entre sí. */
  separationRadius: 11,
  separationStrength: 60,
  /** Frenado del empuje recibido (por segundo). */
  knockbackDamping: 9,
};
