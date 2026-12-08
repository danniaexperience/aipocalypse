// Caídas, reanimación y bonificaciones de grupo.

export const DOWNED = {
  /** Tiempo hasta morir desangrado (s). */
  bleedout: 15,
  /** Tiempo manteniendo pulsado para levantar a un compañero (s). */
  reviveTime: 2,
  /** Distancia máxima para levantar (px). */
  reviveRadius: 26,
  /** Vida al ser levantado (fracción). */
  reviveHp: 0.35,
  /** Autorresurrecciones por partida jugando solo. */
  soloAutoRevives: 1,
  /** Espera antes de la autorresurrección (s). */
  autoReviveDelay: 2,
  autoReviveHp: 0.5,
  /** Los caídos y muertos vuelven al terminar la ronda con esta vida. */
  roundReturnHp: 0.25,
  /** Invulnerabilidad al levantarse (s). */
  reviveIframes: 1.5,
};

export const GROUP_BONUS = {
  /** Nemty: vida extra para todos (HP). */
  nemtyHp: 10,
  /** Pippo: oro extra (fase 2c). */
  pippoGold: 0.2,
  /** Codecs: recuperación de energía extra (fase 2b). */
  codecsEnergy: 0.25,
  /** Mordaz: curación extra al final de cada ronda (fracción de la vida máxima). */
  mordazHeal: 0.15,
};

export const CAMERA = {
  /** Margen con el borde del encuadre al atar a los jugadores locales (px). */
  tetherMargin: 14,
  /** Con varios jugadores, se usa zoom 2 si caben en este ancho y alto de mundo. */
  zoom2MaxSpanX: 180,
  zoom2MaxSpanY: 95,
};
