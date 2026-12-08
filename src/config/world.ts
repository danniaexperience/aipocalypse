// Mapa: 3×3 pantallas de 480×270. Una pequeña ciudad con avenidas que llegan al centro
// desde los 4 puntos cardinales y las 4 diagonales.

export interface Rect { x: number; y: number; w: number; h: number }

export type EntryId = 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';

export const WORLD = {
  width: 1440,
  height: 810,
  /** Lado de las celdas del campo de flujo (px). */
  flowCell: 16,
  /** Cada cuánto se recalcula el campo de flujo (s). */
  flowRecalc: 0.2,
};

/** Bloques del cuadrante noroeste. Los otros tres cuadrantes son su reflejo. */
const QUADRANT_NW: Rect[] = [
  { x: 300, y: 20, w: 160, h: 80 },   // encima de la diagonal, junto al borde norte
  { x: 500, y: 30, w: 160, h: 190 },  // junto a la avenida norte
  { x: 30, y: 200, w: 170, h: 150 },  // debajo de la diagonal, junto al borde oeste
  { x: 250, y: 320, w: 220, h: 45 },  // barra junto a la avenida oeste
];

function mirror(rects: Rect[], mx: boolean, my: boolean): Rect[] {
  return rects.map((r) => ({
    x: mx ? WORLD.width - r.x - r.w : r.x,
    y: my ? WORLD.height - r.y - r.h : r.y,
    w: r.w,
    h: r.h,
  }));
}

/** 16 obstáculos rectangulares. */
export const OBSTACLES: Rect[] = [
  ...QUADRANT_NW,
  ...mirror(QUADRANT_NW, true, false),
  ...mirror(QUADRANT_NW, false, true),
  ...mirror(QUADRANT_NW, true, true),
];

/** Zona central controlada (solo se dibuja su contorno). */
export const CENTER_ZONE: Rect = { x: 592, y: 321, w: 256, h: 168 };

/** Puntos de entrada de los enemigos, en el borde del mapa. */
export const ENTRIES: Record<EntryId, { x: number; y: number; diagonal: boolean }> = {
  N: { x: 720, y: 8, diagonal: false },
  S: { x: 720, y: 802, diagonal: false },
  W: { x: 8, y: 405, diagonal: false },
  E: { x: 1432, y: 405, diagonal: false },
  NW: { x: 14, y: 10, diagonal: true },
  NE: { x: 1426, y: 10, diagonal: true },
  SW: { x: 14, y: 800, diagonal: true },
  SE: { x: 1426, y: 800, diagonal: true },
};

/** Dónde empiezan los jugadores (alrededor del centro). */
export const PLAYER_STARTS = [
  { x: 700, y: 395 },
  { x: 740, y: 395 },
  { x: 700, y: 425 },
  { x: 740, y: 425 },
];
