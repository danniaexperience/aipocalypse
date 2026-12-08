// Tipos de la simulación. No dependen de Phaser: el anfitrión de red podrá simular
// y los demás solo dibujar este estado.
import type { CharacterId } from '../config/characters';
import type { EnemyKind } from '../config/enemies';
import type { Stamina } from './rules/stamina';
import type { StatusState } from './rules/status';

/** Entrada de un jugador en un paso. Los botones de acción son pulsaciones (flanco). */
export interface PlayerInput {
  mx: number;
  my: number;
  attack: boolean;
  heavy: boolean;
  roll: boolean;
  special: boolean;
  /** Levantar: se mantiene pulsado. */
  revive: boolean;
}

export function emptyInput(): PlayerInput {
  return { mx: 0, my: 0, attack: false, heavy: false, roll: false, special: false, revive: false };
}

export type HeroState = 'alive' | 'downed' | 'dead';
export type HeroAction = 'none' | 'attack' | 'heavy' | 'roll';

export interface Player {
  id: number;
  char: CharacterId;
  x: number;
  y: number;
  /** Dirección a la que mira (unitaria, 8 direcciones). */
  fx: number;
  fy: number;
  moving: boolean;
  hp: number;
  maxHp: number;
  stamina: Stamina;
  state: HeroState;
  /** Tiempo hasta desangrarse estando caído (s). */
  bleedout: number;
  action: HeroAction;
  actionTime: number;
  comboStep: 1 | 2;
  comboTimer: number;
  attackSerial: number;
  rollDx: number;
  rollDy: number;
  rollCd: number;
  iframes: number;
  /** Destello al recibir daño (s). */
  hurtTimer: number;
  status: StatusState;
  /** Progreso de reanimación mientras está caído (s). */
  reviveProgress: number;
  autoRevives: number;
  autoReviveTimer: number;
  buffer: HeroAction;
  bufferTime: number;
  /** Está manteniendo "levantar" junto a un caído. */
  reviving: boolean;
  /** Hay un compañero caído al alcance (para mostrar el botón táctil). */
  canRevive: boolean;
}

export interface Enemy {
  id: number;
  active: boolean;
  kind: EnemyKind;
  x: number;
  y: number;
  /** Velocidad de empuje recibida. */
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  damage: number;
  contactCd: number;
  hitstun: number;
  flash: number;
  /** Último golpe recibido de cada jugador (para no golpear dos veces con el mismo ataque). */
  lastHit: number[];
}

export type Phase = 'intro' | 'combat' | 'intermission' | 'won' | 'lost';

export type SimEvent =
  | { type: 'swing'; player: number; heavy: boolean }
  | { type: 'roll'; player: number }
  | { type: 'hit'; x: number; y: number; amount: number; heavy: boolean }
  | { type: 'kill'; x: number; y: number; kind: EnemyKind }
  | { type: 'heroHit'; player: number; enemy: number; amount: number; status: 'bleed' | 'poison' | null }
  | { type: 'down'; player: number }
  | { type: 'revive'; player: number; auto: boolean }
  | { type: 'dead'; player: number }
  | { type: 'roundStart'; round: number }
  | { type: 'roundEnd'; round: number };
