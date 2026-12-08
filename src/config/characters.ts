// Estadísticas de los héroes. La tabla del diseño (escala 1-10) se traduce a números en sim/rules/stats.ts.

export type CharacterId = 'nemty' | 'pippo' | 'codecs' | 'mordaz';

export const CHARACTER_ORDER: CharacterId[] = ['nemty', 'pippo', 'codecs', 'mordaz'];

export interface CharacterStats {
  name: string;
  color: number;
  /** Fuerza 1-10: se traduce a daño. */
  strength: number;
  /** Velocidad 1-10: se traduce a px/s. */
  speed: number;
  /** Vida 1-10: se traduce a HP. */
  hp: number;
  /** Golpes seguidos (estamina máxima). */
  staminaMax: number;
  /** Unidades de estamina recuperadas por segundo. */
  staminaRegen: number;
  /** Tiempo de espera de rodar (s). */
  rollCooldown: number;
}

export const CHARACTERS: Record<CharacterId, CharacterStats> = {
  nemty: { name: 'Nemty', color: 0x3d7dff, strength: 9, speed: 3, hp: 9, staminaMax: 3, staminaRegen: 1.2, rollCooldown: 1.0 },
  pippo: { name: 'Pippo', color: 0xffd23d, strength: 5, speed: 9, hp: 4, staminaMax: 5, staminaRegen: 2.5, rollCooldown: 0.9 },
  codecs: { name: 'Codecs', color: 0x3ddc6a, strength: 6, speed: 6, hp: 6, staminaMax: 4, staminaRegen: 2.0, rollCooldown: 0.6 },
  mordaz: { name: 'Mordaz', color: 0xff8a2a, strength: 9, speed: 3, hp: 6, staminaMax: 3, staminaRegen: 2.0, rollCooldown: 1.0 },
};

/** Traducción de la escala 1-10 a números de juego. */
export const STAT_SCALE = {
  speedMin: 60,
  speedMax: 140,
  hpMin: 60,
  hpMax: 140,
  /** Daño por punto de fuerza. */
  damagePerStrength: 3,
};
