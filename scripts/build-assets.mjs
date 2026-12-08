// Genera los recursos del juego a partir de referencias/ (las hojas maestras, la selección y la portada).
// Uso: npm run assets. El resultado va a public/assets/ y src/render/atlas.gen.ts.
//
// Animaciones: cada fila de las hojas está dentro de una caja con un rótulo (arriba o a la izquierda)
// sobre un fondo oscuro liso. Por cada caja:
// 1. Se borra el rótulo.
// 2. Se separa la figura del fondo: píxeles distintos del color de fondo y, después, se rellenan
//    los huecos interiores (todo lo que no se alcanza desde el borde de la caja es figura).
// 3. Se cortan los fotogramas por los huecos verticales entre figuras.
// 4. Se alinean por los pies en un atlas por personaje (una fila por animación).
import sharp from 'sharp';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'public/assets';
const REF = 'referencias';

/** Cajas de las filas de animación (coordenadas de la imagen original de 1500×2000). */
const X0 = 66, X1 = 1434;
const hero = (bands, label = 'top', counts = [8, 8, 6, 6, 8], x0 = X0) =>
  bands.map(([y0, y1], i) => ({ anim: HERO_ANIMS[i], box: [x0, y0, X1, y1], label, expected: counts[i] }));
const HERO_ANIMS = ['idle', 'walk', 'attack1', 'attack2', 'special'];
const MID = 749;
const SHEETS = {
  nemty: hero([[1295, 1417], [1428, 1550], [1561, 1684], [1695, 1817], [1827, 1944]]),
  pippo: hero([[1291, 1412], [1423, 1543], [1553, 1674], [1684, 1805], [1815, 1935]]),
  codecs: hero([[1302, 1425], [1434, 1556], [1565, 1687], [1697, 1819], [1828, 1950]]),
  mordaz: hero([[1298, 1414], [1429, 1545], [1559, 1675], [1689, 1806], [1820, 1936]], 'none', [7, 7, 6, 6, 7], 292),
  slow: [
    { anim: 'idle', box: [X0, 1305, MID - 4, 1461], label: 'top', expected: 6, slots: 6 },
    { anim: 'walk', box: [MID + 4, 1305, X1, 1461], label: 'top', expected: 6, slots: 6 },
    { anim: 'attack', box: [X0, 1468, MID - 4, 1619], label: 'top', expected: 6, slots: 6 },
    { anim: 'ability', box: [MID + 4, 1468, X1, 1619], label: 'top', expected: 6, slots: 6 },
  ],
  medium: [
    { anim: 'idle', box: [X0, 1626, MID - 4, 1777], label: 'top', expected: 6, slots: 6 },
    { anim: 'walk', box: [MID + 4, 1626, X1, 1777], label: 'top', expected: 6, slots: 6 },
    { anim: 'attack', box: [X0, 1784, MID - 4, 1935], label: 'top', expected: 6, slots: 6 },
    { anim: 'ability', box: [MID + 4, 1784, X1, 1935], label: 'top', expected: 6, slots: 6 },
  ],
};
const SOURCES = { nemty: 'hoja-nemty', pippo: 'hoja-pippo', codecs: 'hoja-codecs', mordaz: 'hoja-mordaz', slow: 'hoja-enemigos', medium: 'hoja-enemigos' };

/** Retrato "relajado" de cada hoja, para el HUD (x, y, lado). */
const FACES = {
  nemty: [70, 306, 116],
  pippo: [70, 254, 124],
  codecs: [68, 276, 130],
  mordaz: [68, 258, 116],
};

// ---------------------------------------------------------------------------

async function load(name) {
  const { data, info } = await sharp(`${REF}/${name}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

const lum = (d, k) => (d[k] * 3 + d[k + 1] * 6 + d[k + 2]) / 10;

/** Extrae los fotogramas de una caja. Devuelve recortes RGBA con su ancla en los pies. */
/** Dilatación (grow > 0) o erosión (grow < 0) cuadrada de radio |grow| de una máscara binaria. */
function morph(mask, W, H, grow) {
  const r = Math.abs(grow), want = grow > 0 ? 1 : 0;
  const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 1 - want;
    for (let d = -r; d <= r && v !== want; d++) { const xx = x + d; if (xx >= 0 && xx < W && mask[y * W + xx] === want) v = want; }
    tmp[y * W + x] = v;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 1 - want;
    for (let d = -r; d <= r && v !== want; d++) { const yy = y + d; if (yy >= 0 && yy < H && tmp[yy * W + x] === want) v = want; }
    out[y * W + x] = v;
  }
  return out;
}

/** Quita las piezas conectadas pequeñas (< 150 px) o planas (< 7 px de alto). */
function removeSmallComponents(mask, W, H) {
  const seen = new Uint8Array(W * H);
  const stack = [], pix = [];
  for (let i0 = 0; i0 < W * H; i0++) {
    if (!mask[i0] || seen[i0]) continue;
    stack.push(i0); seen[i0] = 1; pix.length = 0;
    let ymin = H, ymax = 0;
    while (stack.length) {
      const i = stack.pop(); pix.push(i);
      const x = i % W, y = (i / W) | 0;
      if (y < ymin) ymin = y; if (y > ymax) ymax = y;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (j >= 0 && mask[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    if (pix.length < 150 || ymax - ymin < 7) for (const i of pix) mask[i] = 0;
  }
}

function extractRow(img, { box: rawBox, label, expected, slots = 8 }) {
  // Se encoge la caja para dejar fuera sus bordes.
  const box = [rawBox[0] + 5, rawBox[1] + 4, rawBox[2] - 5, rawBox[3] - 5];
  const [bx0, by0, bx1, by1] = box;
  const W = bx1 - bx0, H = by1 - by0;
  const px = (x, y) => ((by0 + y) * img.w + bx0 + x) * 3;
  // Color de fondo: mediana por canal de una muestra de la caja.
  const samples = [[], [], []];
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { const k = px(x, y); for (let c = 0; c < 3; c++) samples[c].push(img.data[k + c]); }
  const bg = samples.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
  const dist = (k) => Math.abs(img.data[k] - bg[0]) + Math.abs(img.data[k + 1] - bg[1]) + Math.abs(img.data[k + 2] - bg[2]);

  const fg = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fg[y * W + x] = dist(px(x, y)) > 34 ? 1 : 0;

  // Rótulo arriba a la izquierda: texto claro en la franja superior; se borra hasta donde acaba.
  if (label === 'top') {
    const strip = 34;
    let end = 0, empty = 0;
    for (let x = 0; x < W && empty < 40; x++) {
      let text = false;
      for (let y = 2; y < strip && !text; y++) text = lum(img.data, px(x, y)) > 120;
      if (text) { end = x; empty = 0; } else if (end) empty++;
    }
    for (let y = 0; y < strip; y++) for (let x = 0; x <= Math.min(W - 1, end + 6); x++) fg[y * W + x] = 0;
  }

  // Tramos horizontales muy largos (restos de bordes o franjas del fondo): fuera.
  for (let y = 0; y < H; y++) {
    let run = 0;
    for (let x = 0; x <= W; x++) {
      if (x < W && fg[y * W + x]) { run++; continue; }
      if (run > 150) for (let k = x - run; k < x; k++) fg[y * W + k] = 0;
      run = 0;
    }
  }
  // Cierre: se engorda la figura 2 px para tapar huecos pequeños; al final se adelgaza otra vez.
  const fgGrown = morph(fg, W, H, 2);
  // Huecos interiores: lo que no se alcanza desde el borde sin cruzar figura también es figura.
  const outside = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (outside[i] || fgGrown[i]) continue;
    outside[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  let solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) solid[i] = outside[i] ? 0 : 1;
  solid = morph(solid, W, H, -2);
  // Bordes de la caja: fuera.
  for (let x = 0; x < W; x++) { solid[x] = 0; solid[(H - 1) * W + x] = 0; }

  // Piezas pequeñas o muy planas (restos de bordes, chispas sueltas): fuera.
  removeSmallComponents(solid, W, H);

  // Columnas con figura → fotogramas (uniendo huecos pequeños; fuera manchas sueltas).
  const colCount = new Uint16Array(W);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) colCount[x] += solid[y * W + x];
  const runs = [];
  let start = -1;
  for (let x = 0; x <= W; x++) {
    const f = x < W && colCount[x] > 1;
    if (f && start < 0) start = x;
    if (!f && start >= 0) { runs.push([start, x]); start = -1; }
  }
  let merged = [];
  for (const r of runs) {
    if (merged.length && r[0] - merged[merged.length - 1][1] < 14) merged[merged.length - 1][1] = r[1];
    else merged.push([...r]);
  }
  merged = merged.filter(([a, b]) => {
    let area = 0;
    for (let y = 0; y < H; y++) for (let x = a; x < b; x++) area += solid[y * W + x];
    return area >= 400;
  });
  // Si los efectos unen fotogramas (o el número no cuadra), se corta por posiciones equiespaciadas:
  // los fotogramas de cada fila están a la misma distancia entre sí.
  if (expected && merged.length !== expected && merged.length >= 2) {
    // Rejilla de la hoja: "slots" huecos iguales a lo ancho de la caja.
    const pitch = W / slots;
    const sliced = [];
    for (let i = 0; i < expected; i++) {
      const c = (i + 0.5) * pitch;
      sliced.push([Math.max(0, Math.round(c - pitch / 2)), Math.min(W, Math.round(c + pitch / 2))]);
    }
    console.warn(`  corte por rejilla: ${merged.length} piezas → ${expected} fotogramas`);
    merged = sliced;
  }
  const frames = [];
  for (const [x0, x1] of merged) {
    let y0 = H, y1 = 0, area = 0;
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) if (solid[y * W + x]) { area++; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (area < 400 || y1 - y0 < H * 0.3) continue; // manchas, chispas sueltas
    // Ancla: centro de los píxeles del 15 % inferior (los pies).
    const footTop = y1 - Math.round((y1 - y0) * 0.15);
    let sx = 0, n = 0;
    for (let y = footTop; y <= y1; y++) for (let x = x0; x < x1; x++) if (solid[y * W + x]) { sx += x; n++; }
    const w = x1 - x0, h = y1 - y0 + 1;
    const rgba = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y0 + y) * W + x0 + x;
        const k = px(x0 + x, y0 + y);
        const o = (y * w + x) * 4;
        rgba[o] = img.data[k]; rgba[o + 1] = img.data[k + 1]; rgba[o + 2] = img.data[k + 2];
        rgba[o + 3] = solid[i] ? 255 : 0;
      }
    }
    frames.push({ rgba, w, h, ax: sx / n - x0 });
  }
  return frames;
}

async function buildAtlas(id) {
  const img = await load(SOURCES[id]);
  const rows = SHEETS[id].map((r) => ({ anim: r.anim, frames: extractRow(img, r) }));
  // Celda común: el mayor alcance a cada lado del ancla y la mayor altura.
  let half = 0, cellH = 0, maxFrames = 0;
  for (const r of rows) {
    maxFrames = Math.max(maxFrames, r.frames.length);
    for (const f of r.frames) { half = Math.max(half, f.ax, f.w - f.ax); cellH = Math.max(cellH, f.h); }
  }
  const cellW = Math.ceil(half) * 2 + 4;
  cellH += 4;
  const composites = [];
  const anims = {};
  rows.forEach((r, ri) => {
    anims[r.anim] = { row: ri, frames: r.frames.length };
    r.frames.forEach((f, fi) => {
      composites.push({
        input: f.rgba, raw: { width: f.w, height: f.h, channels: 4 },
        left: fi * cellW + Math.round(cellW / 2 - f.ax), top: ri * cellH + cellH - 2 - f.h,
      });
    });
  });
  await sharp({ create: { width: cellW * maxFrames, height: cellH * rows.length, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).png().toFile(`${OUT}/sprites/${id}.png`);
  console.log(`${id}: celda ${cellW}×${cellH} · ${rows.map((r) => `${r.anim} ${r.frames.length}`).join(' · ')}`);
  return { cellW, cellH, cols: maxFrames, rows: rows.length, anims };
}

async function ui() {
  // Portada (lado largo 1600) y selección: 4 paneles de 500×1125 en la imagen de 2000×1125.
  await sharp(`${REF}/portada.jpg`).resize({ height: 1600 }).jpeg({ quality: 86 }).toFile(`${OUT}/ui/portada.jpg`);
  const ids = ['nemty', 'pippo', 'codecs', 'mordaz'];
  for (let i = 0; i < 4; i++) {
    await sharp(`${REF}/seleccion.jpg`).extract({ left: i * 500, top: 0, width: 500, height: 1125 })
      .jpeg({ quality: 86 }).toFile(`${OUT}/ui/ficha-${ids[i]}.jpg`);
    const [x, y, s] = FACES[ids[i]];
    await sharp(`${REF}/hoja-${ids[i]}.jpg`).extract({ left: x, top: y, width: s, height: s })
      .resize(96, 96).jpeg({ quality: 88 }).toFile(`${OUT}/ui/cara-${ids[i]}.jpg`);
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/sprites`, { recursive: true });
mkdirSync(`${OUT}/ui`, { recursive: true });
const atlas = {};
for (const id of Object.keys(SHEETS)) atlas[id] = await buildAtlas(id);
await ui();
writeFileSync('src/render/atlas.gen.ts', `// Generado por scripts/build-assets.mjs. No editar a mano.
// Atlas de animaciones por personaje y enemigo: celdas iguales, una fila por animación, pies abajo en el centro.
export interface AtlasMeta {
  cellW: number;
  cellH: number;
  cols: number;
  rows: number;
  anims: Record<string, { row: number; frames: number }>;
}
export const ATLAS: Record<string, AtlasMeta> = ${JSON.stringify(atlas, null, 2)};
`);
