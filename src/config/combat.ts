// Combate de los héroes: golpes, golpe fuerte, rodar, estamina y cajas de colisión.

export const COMBAT = {
  attack: {
    /** Preparación, golpe activo y recuperación (s). */
    windup: 0.06,
    active: 0.1,
    recovery: 0.12,
    /** Tiempo para encadenar el golpe 2 tras el golpe 1 (s). */
    comboWindow: 0.4,
    /** Multiplicador de daño del golpe 2. */
    combo2Mult: 1.25,
    staminaCost: 1,
    /** Empuje al enemigo (px/s) y aturdimiento (s). */
    knockback: 110,
    hitstun: 0.15,
  },
  heavy: {
    windup: 0.22,
    active: 0.12,
    recovery: 0.25,
    damageMult: 2.2,
    staminaCost: 2,
    knockback: 240,
    hitstun: 0.35,
  },
  stamina: {
    /** Pausa tras gastar estamina antes de empezar a recuperarla (s). */
    regenDelay: 0.5,
  },
  roll: {
    /** Velocidad al rodar respecto a la de andar. */
    speedMult: 2.4,
    duration: 0.28,
    /** Invulnerabilidad desde el inicio del rodar (s). */
    iframes: 0.24,
  },
  /** La caja de ataque es la de recibir golpes con este alcance extra hacia donde mira (0.5 = +50 %). */
  attackReach: 0.5,
  /** Fracción de velocidad mientras golpea. */
  moveWhileAttacking: 0.25,
  /** Invulnerabilidad del héroe tras recibir un golpe (s). */
  heroIframes: 0.4,
  /** Pulsaciones guardadas mientras se está ocupado (s). */
  inputBuffer: 0.18,
};

/** Cajas de colisión (px). La posición de una entidad es el centro de sus pies. */
export const BOXES = {
  heroFoot: { w: 12, h: 12 },
  heroHurt: { w: 16, h: 16 },
  slowFoot: { w: 12, h: 12 },
  slowHurt: { w: 16, h: 16 },
  mediumFoot: { w: 11, h: 11 },
  mediumHurt: { w: 15, h: 15 },
};
