// Tests del reparto de filas y fotogramas del cortador de hojas (scripts/sheet-cutter.mjs).
import { describe, expect, it } from 'vitest';
import { splitByGaps } from '../scripts/sheet-cutter.mjs';

/** Perfil de prueba: tramos [inicio, fin, valor] sobre un perfil de `len` posiciones vacías. */
function profile(len, spans) {
  const p = new Uint32Array(len);
  for (const [a, b, v = 10] of spans) for (let i = a; i <= b; i++) p[i] += v;
  return p;
}

describe('splitByGaps', () => {
  it('corta por los huecos más anchos y deja junto lo que flota cerca (un dron)', () => {
    // Tres figuras; la segunda con un dron separado por un hueco pequeño.
    const p = profile(100, [[0, 19], [30, 49], [52, 55], [70, 89]]);
    const r = splitByGaps(p, 3);
    expect(r.spans).toEqual([[0, 19], [30, 55], [70, 89]]);
    expect(r.forced).toBe(0);
  });

  it('separa dos fotogramas que se tocan por la línea más estrecha', () => {
    // Cuatro figuras de 20; la 2 y la 3 se tocan con un cuello de 1 px de alto en la columna 47.
    const p = profile(120, [[0, 19], [28, 46], [47, 47, 1], [48, 67], [90, 109]]);
    const r = splitByGaps(p, 4, { forceSplit: true });
    expect(r.forced).toBe(1);
    expect(r.spans).toHaveLength(4);
    expect(r.spans[1]).toEqual([28, 47]);
    expect(r.spans[2]).toEqual([48, 67]);
  });

  it('sin forceSplit, o si falta un fotograma de verdad, no inventa cortes', () => {
    const touching = profile(120, [[0, 19], [28, 67], [90, 109]]);
    expect(splitByGaps(touching, 4).spans).toBeNull();
    // Tres figuras del mismo ancho y se piden cuatro: no hay ningún tramo doble que partir.
    const short = profile(120, [[0, 19], [40, 59], [80, 99]]);
    expect(splitByGaps(short, 4, { forceSplit: true }).spans).toBeNull();
  });
});
