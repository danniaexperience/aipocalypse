// Direcciones de los sprites: de hacia dónde mira un personaje a la fila de su hoja.
// Las hojas nuevas dibujan 5 direcciones (abajo, abajo-derecha, derecha, arriba-derecha y arriba);
// las otras 3 son las de la derecha volteadas.

/**
 * Octante de una dirección en el suelo (x a la derecha, y hacia la cámara, que en pantalla es abajo):
 * 0 derecha, 1 abajo-derecha, 2 abajo, 3 abajo-izquierda, 4 izquierda, 5 arriba-izquierda, 6 arriba,
 * 7 arriba-derecha.
 */
export function octant(fx: number, fy: number): number {
  if (fx === 0 && fy === 0) return 2;
  return ((Math.round(Math.atan2(fy, fx) / (Math.PI / 4)) % 8) + 8) % 8;
}

/** Fila de la hoja (0 abajo … 4 arriba) y volteo para cada octante. */
const ROWS: readonly (readonly [number, boolean])[] = [
  [2, false], // derecha
  [1, false], // abajo-derecha
  [0, false], // abajo
  [1, true], // abajo-izquierda
  [2, true], // izquierda
  [3, true], // arriba-izquierda
  [4, false], // arriba
  [3, false], // arriba-derecha
];

export function sheetRow(oct: number): { row: number; flip: boolean } {
  const [row, flip] = ROWS[((oct % 8) + 8) % 8];
  return { row, flip };
}

/** Octante de perfil (derecha o izquierda), para las figuras tumbadas y los enemigos. */
export const sideOctant = (flip: boolean): number => (flip ? 4 : 0);
