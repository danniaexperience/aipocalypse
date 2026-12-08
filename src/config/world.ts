// Mundo: escenario cuadrado de 60×60 casillas. Cada personaje ocupa 1×1 casilla.
// La simulación trabaja en unidades (u): 1 casilla = 16 u, así que el mundo mide 960×960 u.
// Los bloques se reparten al azar en cada partida (ver src/sim/rules/map.ts).

export interface Rect { x: number; y: number; w: number; h: number }

export type EntryId = 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';

export const WORLD = {
  /** Lado de una casilla (u). */
  tile: 16,
  /** Casillas por lado. */
  tiles: 60,
  width: 960,
  height: 960,
  /** Lado de las celdas del campo de flujo (u). */
  flowCell: 16,
  /** Cada cuánto se recalcula el campo de flujo (s). */
  flowRecalc: 0.2,
};

/** Reparto aleatorio de bloques (en casillas). */
export const MAP_GEN = {
  /** Intentos de colocar bloques; los que no caben se descartan. */
  attempts: 260,
  /** Bloques como máximo. */
  maxBlocks: 70,
  /** Lado de la zona central despejada. */
  centerSize: 12,
  /** Ancho de las avenidas despejadas desde cada entrada hasta el centro. */
  laneWidth: 4,
  /** Hueco mínimo entre bloques (casillas). */
  gap: 2,
  /** Margen libre junto al borde del mapa. */
  border: 2,
  /** Proporción de tipos: edificios grandes, muros largos y cajas sueltas. */
  buildingShare: 0.4,
  wallShare: 0.35,
};
