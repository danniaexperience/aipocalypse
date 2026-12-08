// Campo de flujo sobre una rejilla: Dijkstra multi-origen desde todos los jugadores en pie.
// Cada celda guarda la dirección hacia el jugador más cercano rodeando obstáculos.
// Un único cálculo sirve para todos los enemigos (no hay búsqueda de camino por enemigo).
import type { Rect } from './geom';
import { overlaps } from './geom';

const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
const COST = [10, 10, 10, 10, 14, 14, 14, 14];
export const UNREACHABLE = 0xffff;

export class FlowField {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
  readonly dist: Uint16Array;
  /** Dirección unitaria por celda (x, y intercalados). */
  readonly dir: Float32Array;
  private heap: Int32Array;
  private heapKey: Uint32Array;
  private heapSize = 0;

  constructor(
    readonly width: number,
    readonly height: number,
    readonly cell: number,
    obstacles: readonly Rect[],
    /** Margen con el que se engordan los obstáculos (medio ancho de la caja de pies). */
    inflate: number,
  ) {
    this.cols = Math.ceil(width / cell);
    this.rows = Math.ceil(height / cell);
    const n = this.cols * this.rows;
    this.blocked = new Uint8Array(n);
    this.dist = new Uint16Array(n).fill(UNREACHABLE);
    this.dir = new Float32Array(n * 2);
    this.heap = new Int32Array(n * 8);
    this.heapKey = new Uint32Array(n * 8);
    const probe: Rect = { x: 0, y: 0, w: 0, h: 0 };
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        // Una celda está bloqueada si su centro, engordado con el margen, toca un obstáculo.
        probe.x = cx * cell + cell / 2 - inflate;
        probe.y = cy * cell + cell / 2 - inflate;
        probe.w = inflate * 2;
        probe.h = inflate * 2;
        for (const o of obstacles) {
          if (overlaps(probe, o)) { this.blocked[cy * this.cols + cx] = 1; break; }
        }
      }
    }
  }

  cellIndex(x: number, y: number): number {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell)));
    return cy * this.cols + cx;
  }

  /** Recalcula el campo desde los objetivos dados. */
  compute(targets: readonly { x: number; y: number }[]): void {
    const { cols, rows, dist, blocked } = this;
    dist.fill(UNREACHABLE);
    this.heapSize = 0;
    for (const t of targets) {
      const i = this.cellIndex(t.x, t.y);
      dist[i] = 0;
      this.push(i, 0);
    }
    while (this.heapSize > 0) {
      const key = this.heapKey[0];
      const i = this.pop();
      if (key > dist[i]) continue;
      const cx = i % cols;
      const cy = (i / cols) | 0;
      for (let d = 0; d < 8; d++) {
        const nx = cx + DX[d];
        const ny = cy + DY[d];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const ni = ny * cols + nx;
        if (blocked[ni]) continue;
        // En diagonal no se cortan esquinas de obstáculos.
        if (d >= 4 && (blocked[cy * cols + nx] || blocked[ny * cols + cx])) continue;
        const nd = dist[i] + COST[d];
        if (nd < dist[ni]) {
          dist[ni] = nd;
          this.push(ni, nd);
        }
      }
    }
    this.buildDirections();
  }

  /** Distancia (en unidades de coste) desde un punto del mundo al objetivo más cercano. */
  distanceAt(x: number, y: number): number {
    return this.dist[this.cellIndex(x, y)];
  }

  private buildDirections(): void {
    const { cols, rows, dist, blocked, dir } = this;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const i = cy * cols + cx;
        let best = dist[i];
        let bx = 0;
        let by = 0;
        for (let d = 0; d < 8; d++) {
          const nx = cx + DX[d];
          const ny = cy + DY[d];
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const ni = ny * cols + nx;
          if (blocked[ni]) continue;
          if (d >= 4 && (blocked[cy * cols + nx] || blocked[ny * cols + cx])) continue;
          if (dist[ni] < best) { best = dist[ni]; bx = DX[d]; by = DY[d]; }
        }
        const len = Math.hypot(bx, by) || 1;
        dir[i * 2] = bx / len;
        dir[i * 2 + 1] = by / len;
      }
    }
  }

  // Montículo binario mínimo (índice de celda + clave).
  private push(i: number, key: number): void {
    let k = this.heapSize++;
    const h = this.heap;
    const hk = this.heapKey;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (hk[p] <= key) break;
      h[k] = h[p];
      hk[k] = hk[p];
      k = p;
    }
    h[k] = i;
    hk[k] = key;
  }

  private pop(): number {
    const h = this.heap;
    const hk = this.heapKey;
    const top = h[0];
    const n = --this.heapSize;
    const li = h[n];
    const lk = hk[n];
    let k = 0;
    for (;;) {
      let c = 2 * k + 1;
      if (c >= n) break;
      if (c + 1 < n && hk[c + 1] < hk[c]) c++;
      if (hk[c] >= lk) break;
      h[k] = h[c];
      hk[k] = hk[c];
      k = c;
    }
    h[k] = li;
    hk[k] = lk;
    return top;
  }
}
