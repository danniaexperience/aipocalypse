// Rondas, aparición de enemigos y escalado.

export const ROUNDS = {
  count: 10,
  /** La ronda n dura baseDuration + durationStep·(n−1) segundos. */
  baseDuration: 30,
  durationStep: 10,
  /** Pausa con cartel entre rondas (s). En la fase 2c será la tienda. */
  intermission: 5,
  /** Cartel inicial antes de la ronda 1 (s). */
  introDuration: 3,
  /** Lentos propios de la ronda 1, con 1 jugador. */
  slowBase: 8,
  /** Crecimiento de cantidad por ronda (+30 %). */
  countGrowth: 0.3,
  /** Crecimiento de vida y daño por ronda (+10 %). */
  statGrowth: 0.1,
  /** Cantidad extra por cada jugador adicional (+50 %). */
  perExtraPlayer: 0.5,
  /** Vida extra de los enemigos por cada jugador adicional (+15 %). */
  hpPerExtraPlayer: 0.15,
  /** Multiplicador de cantidad de la oleada final. */
  finalWaveMult: 1.5,
  /** 1 medio por cada 4 lentos. */
  mediumPerSlow: 0.25,
  /** Tamaño de los grupos de lentos. */
  groupMin: 4,
  groupMax: 8,
  /** Los grupos aparecen durante esta fracción inicial de la ronda. */
  spawnSpread: 0.8,
  /** Las diagonales se abren cada N rondas y en la ronda final. */
  diagonalEvery: 2,
  /** Curación al final de cada ronda (fracción de la vida máxima). */
  roundEndHeal: 0.2,
};
