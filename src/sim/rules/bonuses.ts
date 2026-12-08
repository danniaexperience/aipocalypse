// Bonificaciones de grupo: cada personaje presente da su bonificación a todos.
import type { CharacterId } from '../../config/characters';

export interface GroupBonusRules {
  nemtyHp: number;
  pippoGold: number;
  codecsEnergy: number;
  mordazHeal: number;
}

export interface GroupBonuses {
  /** Vida máxima extra (HP). */
  bonusHp: number;
  /** Multiplicador de oro (fase 2c). */
  goldMult: number;
  /** Multiplicador de recuperación de energía (fase 2b). */
  energyMult: number;
  /** Curación extra al final de la ronda (fracción de la vida máxima). */
  extraRoundHeal: number;
}

export function groupBonuses(present: readonly CharacterId[], r: GroupBonusRules): GroupBonuses {
  const has = (c: CharacterId) => present.includes(c);
  return {
    bonusHp: has('nemty') ? r.nemtyHp : 0,
    goldMult: 1 + (has('pippo') ? r.pippoGold : 0),
    energyMult: 1 + (has('codecs') ? r.codecsEnergy : 0),
    extraRoundHeal: has('mordaz') ? r.mordazHeal : 0,
  };
}
