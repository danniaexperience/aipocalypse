// Generación del escenario: bloques al azar sobre la rejilla de casillas, con la zona central
// y las avenidas de entrada despejadas, y todo el suelo libre conectado con el centro.
import type { EntryId, Rect } from '../../config/world';
import type { Rng } from '../rng';

export type BlockKind = 'building' | 'wall' | 'crate';

export interface Block extends Rect {
  kind: BlockKind;
  /** Altura visual en casillas (solo la usa el dibujo). */
  height: number;
}

export interface MapGenRules {
  attempts: number;
  maxBlocks: number;
  centerSize: number;
  laneWidth: number;
  gap: number;
  border: number;
  buildingShare: number;
  wallShare: number;
}

export interface WorldRules {
  tile: number;
  tiles: number;
}

export interface GameMap {
  blocks: Block[];
  centerZone: Rect;
  entries: Record<EntryId, { x: number; y: number; diagonal: boolean }>;
  starts: { x: number; y: number }[];
}

interface TileRect { x: number; y: number; w: number; h: number }

const overlapsT = (a: TileRect, b: TileRect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Puntos de entrada (centro de la casilla del borde) y zona central, en unidades. */
export function mapLayout(w: WorldRules, g: MapGenRules): Pick<GameMap, 'centerZone' | 'entries' | 'starts'> {
  const T = w.tile, N = w.tiles, size = N * T, mid = size / 2;
  const c = g.centerSize * T;
  const e = T / 2;
  return {
    centerZone: { x: mid - c / 2, y: mid - c / 2, w: c, h: c },
    entries: {
      N: { x: mid, y: e, diagonal: false },
      S: { x: mid, y: size - e, diagonal: false },
      W: { x: e, y: mid, diagonal: false },
      E: { x: size - e, y: mid, diagonal: false },
      NW: { x: T, y: T, diagonal: true },
      NE: { x: size - T, y: T, diagonal: true },
      SW: { x: T, y: size - T, diagonal: true },
      SE: { x: size - T, y: size - T, diagonal: true },
    },
    starts: [
      { x: mid - T, y: mid - T },
      { x: mid + T, y: mid - T },
      { x: mid - T, y: mid + T },
      { x: mid + T, y: mid + T },
    ],
  };
}

/** Zonas que deben quedar libres (en casillas): centro, avenidas rectas y diagonales. */
function reserved(w: WorldRules, g: MapGenRules): TileRect[] {
  const N = w.tiles, half = N / 2, lw = g.laneWidth;
  const c0 = half - g.centerSize / 2;
  const out: TileRect[] = [
    { x: c0, y: c0, w: g.centerSize, h: g.centerSize },
    { x: half - lw / 2, y: 0, w: lw, h: N }, // avenida norte-sur
    { x: 0, y: half - lw / 2, w: N, h: lw }, // avenida este-oeste
  ];
  // Diagonales: una escalera de cuadrados de 3×3 desde cada esquina hasta el centro.
  for (let t = 0; t < half; t += 2) {
    out.push({ x: t, y: t, w: 3, h: 3 }, { x: N - 3 - t, y: t, w: 3, h: 3 });
    out.push({ x: t, y: N - 3 - t, w: 3, h: 3 }, { x: N - 3 - t, y: N - 3 - t, w: 3, h: 3 });
  }
  return out;
}

/** ¿Todo el suelo libre está conectado con el centro? (búsqueda en anchura sobre casillas). */
export function allConnected(blocked: Uint8Array, n: number): boolean {
  const start = (n >> 1) * n + (n >> 1);
  if (blocked[start]) return false;
  const seen = new Uint8Array(n * n);
  const queue = new Int32Array(n * n);
  let head = 0, tail = 0, reached = 0;
  queue[tail++] = start;
  seen[start] = 1;
  while (head < tail) {
    const i = queue[head++];
    reached++;
    const x = i % n, y = (i / n) | 0;
    if (x > 0 && !blocked[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; queue[tail++] = i - 1; }
    if (x < n - 1 && !blocked[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; queue[tail++] = i + 1; }
    if (y > 0 && !blocked[i - n] && !seen[i - n]) { seen[i - n] = 1; queue[tail++] = i - n; }
    if (y < n - 1 && !blocked[i + n] && !seen[i + n]) { seen[i + n] = 1; queue[tail++] = i + n; }
  }
  let free = 0;
  for (let i = 0; i < n * n; i++) if (!blocked[i]) free++;
  return reached === free;
}

/** Genera el escenario de una partida. Mismo generador aleatorio = mismo mapa (útil para la red). */
export function generateMap(rng: Rng, w: WorldRules, g: MapGenRules): GameMap {
  const N = w.tiles, T = w.tile;
  const keepFree = reserved(w, g);
  const placed: (TileRect & { kind: BlockKind })[] = [];
  const blocked = new Uint8Array(N * N);
  const mark = (r: TileRect, v: number): void => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) blocked[y * N + x] = v;
  };

  for (let a = 0; a < g.attempts && placed.length < g.maxBlocks; a++) {
    const roll = rng.next();
    let kind: BlockKind, bw: number, bh: number;
    if (roll < g.buildingShare) {
      kind = 'building'; bw = rng.int(2, 5); bh = rng.int(2, 5);
    } else if (roll < g.buildingShare + g.wallShare) {
      kind = 'wall';
      const len = rng.int(3, 7);
      if (rng.next() < 0.5) { bw = len; bh = 1; } else { bw = 1; bh = len; }
    } else {
      kind = 'crate'; bw = 1; bh = 1;
    }
    const r = { x: rng.int(g.border, N - g.border - bw), y: rng.int(g.border, N - g.border - bh), w: bw, h: bh };
    if (keepFree.some((k) => overlapsT(r, k))) continue;
    const padded = { x: r.x - g.gap, y: r.y - g.gap, w: r.w + g.gap * 2, h: r.h + g.gap * 2 };
    if (placed.some((p) => overlapsT(padded, p))) continue;
    mark(r, 1);
    if (!allConnected(blocked, N)) { mark(r, 0); continue; }
    placed.push({ ...r, kind });
  }

  const blocks: Block[] = placed.map((p) => ({
    x: p.x * T, y: p.y * T, w: p.w * T, h: p.h * T, kind: p.kind,
    height: p.kind === 'building' ? 2 + rng.int(0, 3) : p.kind === 'wall' ? 1.2 : 0.9,
  }));
  return { blocks, ...mapLayout(w, g) };
}
