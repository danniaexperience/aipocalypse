// Recorte de las hojas de animación nuevas (Nano Banana): fondo magenta liso, una fila por dirección
// y los fotogramas en rejilla. Ver docs/prompts-nano-banana.md.
//
// Pasos:
// 1. Fondo fuera. Dos casos, que se detectan solos:
//    - Imagen con transparencia (más del 20 % transparente): es figura lo que tiene alfa ≥ 50 %.
//      El borde semitransparente, que suele traer un halo claro, se descarta.
//    - Fondo magenta: es fondo si el rojo y el azul superan con mucho al verde. Los bordes conservan
//      un reborde rosado: se le quita (despill).
// 2. Filas y columnas por los huecos vacíos: se proyecta la figura en vertical y en horizontal y se
//    corta por los N-1 huecos más anchos. Así un dron u orbe que flota suelto se queda en su fotograma.
// 3. Ancla de cada fotograma:
//    - Vertical: la línea de los pies de la fila (mediana de los pies del cuerpo).
//    - Horizontal: centro de los pies del cuerpo, ajustado a una recta a lo largo de la fila. Los
//      fotogramas van equiespaciados, así que la recta quita el temblor de medir cada uno por separado.
import sharp from 'sharp';

/** Umbral de "magenta": min(r, b) - g. El fondo da ~245; la figura, 0 o menos. */
const KEY = 90;
/** Manchas sueltas menores que esto (px) son ruido de compresión. */
const SPECK = 40;

/**
 * Divide un perfil (píxeles de figura por línea) en `n` tramos cortando por los n-1 huecos más anchos.
 * Con `forceSplit`, si dos fotogramas se tocan (hay menos tramos que `n`), parte el tramo más ancho por
 * su línea más estrecha cerca del centro. Solo lo hace si ese tramo mide al menos 1,6 veces la mediana de
 * los demás: así una hoja con un fotograma de menos sigue dando error en vez de partir un personaje.
 * `forced` dice cuántos cortes se han forzado.
 */
export function splitByGaps(profile, n, { forceSplit = false } = {}) {
  const runs = [];
  let s = -1;
  for (let i = 0; i <= profile.length; i++) {
    const on = i < profile.length && profile[i] > 0;
    if (on && s < 0) s = i;
    if (!on && s >= 0) { runs.push([s, i - 1]); s = -1; }
  }
  let forced = 0;
  while (forceSplit && runs.length < n && runs.length > 1) {
    const width = (r) => r[1] - r[0] + 1;
    let wi = 0;
    runs.forEach((r, i) => { if (width(r) > width(runs[wi])) wi = i; });
    const others = runs.filter((_, i) => i !== wi).map(width).sort((p, q) => p - q);
    const [a, b] = runs[wi], w = width(runs[wi]);
    if (w < others[others.length >> 1] * 1.6) break;
    let at = -1, low = Infinity;
    for (let x = a + Math.floor(w * 0.3); x <= a + Math.ceil(w * 0.7); x++) if (profile[x] < low) { low = profile[x]; at = x; }
    runs.splice(wi, 1, [a, at], [at + 1, b]);
    forced++;
  }
  if (runs.length < n) return { spans: null, found: runs.length, minGap: 0, forced };
  const gaps = runs.slice(1).map((r, i) => ({ i, w: r[0] - runs[i][1] - 1 }));
  const cut = gaps.sort((a, b) => b.w - a.w).slice(0, n - 1);
  const minGap = cut.length ? Math.min(...cut.map((g) => g.w)) : Infinity;
  const at = new Set(cut.map((g) => g.i));
  const spans = [];
  let start = runs[0][0];
  for (let i = 0; i < runs.length - 1; i++) {
    if (at.has(i)) { spans.push([start, runs[i][1]]); start = runs[i + 1][0]; }
  }
  spans.push([start, runs[runs.length - 1][1]]);
  return { spans, found: runs.length - forced, minGap, forced };
}

/** Componentes conexas (4 vecinos) de la máscara dentro de un rectángulo. Devuelve listas de índices. */
function components(mask, W, x0, y0, x1, y1) {
  const seen = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1));
  const cw = x1 - x0 + 1;
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const li = (y - y0) * cw + (x - x0);
    if (!mask[y * W + x] || seen[li]) continue;
    const pix = [];
    const stack = [[x, y]];
    seen[li] = 1;
    while (stack.length) {
      const [cx, cy] = stack.pop();
      pix.push(cy * W + cx);
      for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) {
        if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
        const nl = (ny - y0) * cw + (nx - x0);
        if (seen[nl] || !mask[ny * W + nx]) continue;
        seen[nl] = 1;
        stack.push([nx, ny]);
      }
    }
    out.push(pix);
  }
  return out;
}

/** Recta por mínimos cuadrados (y = a + b·i), descartando una vez los puntos que se alejan más de `tol`. */
function fitLine(values, tol = 8) {
  const fit = (pts) => {
    const n = pts.length;
    if (n === 1) return { a: pts[0][1], b: 0 };
    let si = 0, sv = 0, sii = 0, siv = 0;
    for (const [i, v] of pts) { si += i; sv += v; sii += i * i; siv += i * v; }
    const b = (n * siv - si * sv) / (n * sii - si * si);
    return { a: (sv - b * si) / n, b };
  };
  let pts = values.map((v, i) => [i, v]);
  let f = fit(pts);
  const kept = pts.filter(([i, v]) => Math.abs(f.a + f.b * i - v) <= tol);
  if (kept.length >= 2 && kept.length < pts.length) f = fit(kept);
  return values.map((_, i) => f.a + f.b * i);
}

const median = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];

/**
 * Corta una hoja (PNG, WebP o JPG): `rows` filas × `frames` fotogramas (un número, o una lista con los
 * fotogramas de cada fila, como en la hoja de extras).
 * Devuelve la imagen RGBA sin fondo y, por fila, los fotogramas con su rectángulo y su ancla.
 * `standFrames` (1 = el primero): fotogramas de la fila 1 en los que el personaje está de pie, para medir
 * su altura (por defecto, todos). Hace falta cuando casi todos están agachados, como al rodar.
 */
export async function cutSheet(file, { rows, frames, standFrames }) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const warnings = [];

  // 1. Máscara y color sin reborde rosado.
  let clear = 0;
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] < 16) clear++;
  const mode = clear > W * H * 0.2 ? 'transparente' : 'magenta';
  const mask = new Uint8Array(W * H);
  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    let r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (mode === 'transparente') {
      if (data[i * 4 + 3] < 128) continue;
    } else {
      const m = Math.min(r, b) - g;
      if (m >= KEY) continue;
      if (m > 0) { r -= m; b -= m; }
    }
    mask[i] = 1;
    rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = 255;
  }
  for (const pix of components(mask, W, 0, 0, W - 1, H - 1)) {
    if (pix.length < SPECK) for (const i of pix) { mask[i] = 0; rgba[i * 4 + 3] = 0; }
  }

  // 2. Filas.
  const rowProfile = new Uint32Array(H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rowProfile[y] += mask[y * W + x];
  const R = splitByGaps(rowProfile, rows);
  if (!R.spans) throw new Error(`${file}: se esperaban ${rows} filas y hay ${R.found} bandas`);
  if (R.minGap < 12) warnings.push(`hueco entre filas de solo ${R.minGap} px`);

  const out = [];
  let standH = 0, colGap = Infinity;
  R.spans.forEach(([y0, y1], ri) => {
    const colProfile = new Uint32Array(W);
    for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) colProfile[x] += mask[y * W + x];
    const n = Array.isArray(frames) ? frames[ri] : frames;
    const C = splitByGaps(colProfile, n, { forceSplit: true });
    if (!C.spans) throw new Error(`${file}: fila ${ri + 1}: se esperaban ${n} fotogramas y hay ${C.found} piezas`);
    colGap = Math.min(colGap, C.minGap);
    if (C.forced) warnings.push(`fila ${ri + 1}: ${C.forced === 1 ? 'dos fotogramas se tocan' : `${C.forced} pares de fotogramas se tocan`}; cortados por la línea más estrecha`);
    else if (C.minGap < 8) warnings.push(`fila ${ri + 1}: hueco entre fotogramas de solo ${C.minGap} px`);
    const cells = C.spans.map(([x0, x1]) => {
      // Caja real de la figura y cuerpo (la pieza más grande: deja fuera el dron o el orbe).
      let top = y1, bot = y0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mask[y * W + x]) { if (y < top) top = y; if (y > bot) bot = y; }
      const body = components(mask, W, x0, top, x1, bot).sort((a, b) => b.length - a.length)[0];
      let bTop = H, bBot = 0;
      for (const i of body) { const y = (i / W) | 0; if (y < bTop) bTop = y; if (y > bBot) bBot = y; }
      const footTop = bBot - Math.round((bBot - bTop) * 0.12);
      let sx = 0, n = 0;
      for (const i of body) if (((i / W) | 0) >= footTop) { sx += i % W; n++; }
      return { x0, x1, y0: top, y1: bot, foot: sx / n, bodyBottom: bBot, bodyH: bBot - bTop + 1 };
    });
    const ground = median(cells.map((c) => c.bodyBottom));
    const ax = fitLine(cells.map((c) => c.foot));
    cells.forEach((c, i) => { c.ax = ax[i]; c.ground = ground; });
    if (ri === 0) standH = median((standFrames ? standFrames.map((i) => cells[i - 1]) : cells).map((c) => c.bodyH));
    out.push(cells);
  });
  return { rgba, W, H, rows: out, standH, warnings, mode, rowGap: R.minGap, colGap };
}
