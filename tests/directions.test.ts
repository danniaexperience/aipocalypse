import { describe, expect, it } from 'vitest';
import { octant, sheetRow } from '../src/render/directions';

describe('direcciones de los sprites', () => {
  const S = Math.SQRT1_2;
  it('cada una de las 8 direcciones cae en su octante', () => {
    expect(octant(1, 0)).toBe(0);
    expect(octant(S, S)).toBe(1);
    expect(octant(0, 1)).toBe(2);
    expect(octant(-S, S)).toBe(3);
    expect(octant(-1, 0)).toBe(4);
    expect(octant(-S, -S)).toBe(5);
    expect(octant(0, -1)).toBe(6);
    expect(octant(S, -S)).toBe(7);
  });

  it('sin dirección mira hacia abajo', () => {
    expect(octant(0, 0)).toBe(2);
  });

  it('la izquierda usa las filas de la derecha volteadas', () => {
    expect(sheetRow(0)).toEqual({ row: 2, flip: false });
    expect(sheetRow(4)).toEqual({ row: 2, flip: true });
    expect(sheetRow(1)).toEqual({ row: 1, flip: false });
    expect(sheetRow(3)).toEqual({ row: 1, flip: true });
    expect(sheetRow(7)).toEqual({ row: 3, flip: false });
    expect(sheetRow(5)).toEqual({ row: 3, flip: true });
  });

  it('abajo y arriba no se voltean', () => {
    expect(sheetRow(2)).toEqual({ row: 0, flip: false });
    expect(sheetRow(6)).toEqual({ row: 4, flip: false });
  });
});
