// Convierte las hojas de sprites ilustradas (referencias/) en tiras listas para el juego.
// Uso: npm run assets. Las hojas que aún no existen se saltan.
//
// Cada hoja se procesa así:
// 1. Si no tiene transparencia, se quita el fondo liso (croma magenta, ver docs/instrucciones-hojas-nano-banana.md).
// 2. Se buscan las filas (bandas con contenido separadas por huecos) y, dentro de cada fila, los fotogramas.
// 3. Todos los fotogramas de un archivo se reducen con la misma escala: el primer fotograma (pose de reposo)
//    queda con la altura indicada en píxeles de lienzo (960×540; el juego los dibuja a escala 0,5).
// 4. Se alinean por los pies, se deja el alfa binario y se guarda una tira por animación en public/assets/sheets/.
// 5. Los tamaños se escriben en src/render/sheets.gen.ts.
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'public/assets/sheets';
const HOJAS = 'referencias/hojas';

/** Filas de las tres hojas de cada héroe, en orden, con los fotogramas que se piden. */
const HERO_FILES = [
  { suffix: '1-movimiento', rows: [['idle', 8], ['walk', 8], ['roll', 6], ['hurt', 3], ['downed', 4]] },
  { suffix: '2-ataques', rows: [['attack1', 6], ['attack2', 6], ['heavy', 8]] },
  { suffix: '3-especiales', rows: [['special1', 8], ['special2', 8]] },
];
const ENEMY_ROWS = [['walk', 8], ['attack', 6], ['hurt', 3], ['death', 6]];

const heroFiles = (id) => HERO_FILES.map((f) => ({ src: `${HOJAS}/${id}-${f.suffix}.png`, rows: f.rows }));

/** Altura de la pose de reposo en píxeles de lienzo (la mitad en unidades del juego). */
const SHEETS = [
  {
    id: 'nemty',
    height: 60,
    // Hoja de ejemplo original: fondo transparente, filas con título. Bandas medidas a mano.
    // Si existen las hojas nuevas (referencias/hojas/nemty-*.png), tienen prioridad.
    legacy: {
      src: 'referencias/nemty-hoja-sprites-ejemplo.png',
      rows: [
        ['idle', 8, 124, 349], ['walk', 8, 406, 627], ['attack1', 6, 683, 905],
        ['attack2', 6, 967, 1210], ['heavy', 8, 1261, 1530],
      ],
    },
    files: heroFiles('nemty'),
  },
  { id: 'pippo', height: 50, files: heroFiles('pippo') },
  { id: 'codecs', height: 54, files: heroFiles('codecs') },
  { id: 'mordaz', height: 58, files: heroFiles('mordaz') },
  { id: 'slow', height: 42, files: [{ src: `${HOJAS}/zombi.png`, rows: ENEMY_ROWS }] },
  { id: 'medium', height: 38, files: [{ src: `${HOJAS}/robot.png`, rows: ENEMY_ROWS }] },
];

// ---------------------------------------------------------------------------

async function loadRgba(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/**
 * Quita un fondo liso de croma (el color de la esquina, magenta en las instrucciones).
 * Como el magenta está reservado al fondo, se borra en toda la imagen: también en los huecos
 * cerrados (entre las piernas, dentro de los efectos) y en las mezclas rosadas de los efectos translúcidos.
 */
function removeBackground(img) {
  const { data, w, h } = img;
  if (data[3] < 128) return; // ya es transparente
  const kr = data[0], kg = data[1], kb = data[2];
  const isMagenta = kr > 160 && kb > 160 && kg < 100;
  const dist = (k) => Math.abs(data[k] - kr) + Math.abs(data[k + 1] - kg) + Math.abs(data[k + 2] - kb);
  /** Mezcla rosada: rojo y azul claramente por encima del verde. */
  const pinkish = (k) => {
    const m = Math.min(data[k], data[k + 2]);
    return m > 120 && data[k + 1] < m * 0.62;
  };
  for (let k = 0; k < data.length; k += 4) {
    if (dist(k) < 110 || (isMagenta && pinkish(k))) data[k + 3] = 0;
  }
  // Halo: píxeles del borde que aún tiran al color de croma se borran o se neutralizan.
  for (let pass = 0; pass < 2; pass++) {
    const clear = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const k = i * 4;
        if (data[k + 3] === 0) continue;
        const edge = data[k - 4 + 3] === 0 || data[k + 4 + 3] === 0 || data[k - w * 4 + 3] === 0 || data[k + w * 4 + 3] === 0;
        if (!edge) continue;
        if (dist(k) < 200) clear.push(i);
        else if (isMagenta) {
          const m = Math.min(data[k], data[k + 2]);
          if (m > data[k + 1] + 25) { data[k] -= (m - data[k + 1]) * 0.6; data[k + 2] -= (m - data[k + 1]) * 0.6; }
        }
      }
    }
    for (const i of clear) data[i * 4 + 3] = 0;
  }
}

/** Intervalos [a, b) donde fill(i) es cierto, uniendo huecos menores que gap y descartando los más cortos que min. */
function runs(n, fill, gap, min) {
  const out = [];
  let start = -1;
  for (let i = 0; i <= n; i++) {
    const f = i < n && fill(i);
    if (f && start < 0) start = i;
    if (!f && start >= 0) { out.push([start, i]); start = -1; }
  }
  const merged = [];
  for (const r of out) {
    if (merged.length && r[0] - merged[merged.length - 1][1] < gap) merged[merged.length - 1][1] = r[1];
    else merged.push([...r]);
  }
  return merged.filter((r) => r[1] - r[0] >= min);
}

function makeAlpha(img) {
  return (x, y) => img.data[(y * img.w + x) * 4 + 3];
}

/** Filas de una hoja: bandas con contenido; las bajas (texto, polvo suelto) se descartan. */
function detectRows(img) {
  const a = makeAlpha(img);
  const counts = new Uint32Array(img.h);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (a(x, y) > 160) counts[y]++;
  const bands = runs(img.h, (y) => counts[y] > 1, Math.round(img.h * 0.012), 1);
  const tallest = Math.max(...bands.map((b) => b[1] - b[0]));
  return bands.filter((b) => b[1] - b[0] >= tallest * 0.35);
}

function detectFrames(img, y0, y1) {
  const a = makeAlpha(img);
  const bh = y1 - y0;
  const filled = (x) => { for (let y = y0; y < y1; y++) if (a(x, y) > 160) return true; return false; };
  return runs(img.w, filled, Math.round(bh * 0.08), Math.round(bh * 0.06));
}

/** Caja ajustada y ancla (centro de las piernas, en el 20 % inferior). */
function measure(img, x0, x1, y0, y1) {
  const a = makeAlpha(img);
  let bx0 = x1, bx1 = x0, by0 = y1, by1 = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (a(x, y) > 40) {
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
  }
  const footTop = by1 - Math.round((by1 - by0) * 0.2);
  let sum = 0, n = 0;
  for (let y = footTop; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (a(x, y) > 160) { sum += x; n++; }
  return { bx0, bx1, by0, by1, ax: n ? sum / n : (bx0 + bx1) / 2, ay: by1 };
}

async function writeStrip(img, frames, scale, file) {
  let half = 0, height = 0;
  for (const f of frames) {
    half = Math.max(half, (f.ax - f.bx0) * scale, (f.bx1 - f.ax) * scale);
    height = Math.max(height, (f.ay - f.by0) * scale);
  }
  const fw = Math.ceil(half) * 2 + 2;
  const fh = Math.ceil(height) + 2;
  const composites = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const cw = f.bx1 - f.bx0 + 1, ch = f.by1 - f.by0 + 1;
    const w = Math.max(1, Math.round(cw * scale));
    const h = Math.max(1, Math.round(ch * scale));
    // Recorte en bruto del fotograma (con el fondo ya quitado).
    const crop = Buffer.alloc(cw * ch * 4);
    for (let y = 0; y < ch; y++) img.data.copy(crop, y * cw * 4, ((f.by0 + y) * img.w + f.bx0) * 4, ((f.by0 + y) * img.w + f.bx1 + 1) * 4);
    const raw = await sharp(crop, { raw: { width: cw, height: ch, channels: 4 } })
      .resize(w, h, { kernel: 'lanczos3' }).raw().toBuffer();
    for (let k = 3; k < raw.length; k += 4) raw[k] = raw[k] >= 110 ? 255 : 0; // bordes nítidos
    const left = Math.round(fw / 2 - (f.ax - f.bx0) * scale) + i * fw;
    composites.push({ input: raw, raw: { width: w, height: h, channels: 4 }, left: Math.max(i * fw, left), top: Math.max(0, fh - 1 - h) });
  }
  await sharp({ create: { width: fw * frames.length, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).png().toFile(file);
  return { frames: frames.length, frameWidth: fw, frameHeight: fh };
}

/** Procesa un archivo de hoja. rows: [anim, fotogramas esperados, y0?, y1?]. */
async function processFile(sheet, file, meta) {
  const img = await loadRgba(file.src);
  removeBackground(img);
  const explicit = file.rows.every((r) => r.length === 4);
  const bands = explicit ? file.rows.map((r) => [r[2], r[3]]) : detectRows(img);
  if (bands.length !== file.rows.length) {
    throw new Error(`${file.src}: se encontraron ${bands.length} filas y se esperaban ${file.rows.length} (${file.rows.map((r) => r[0]).join(', ')}). Deja más espacio entre filas.`);
  }
  let scale = 0;
  for (let r = 0; r < file.rows.length; r++) {
    const [anim, expected] = file.rows[r];
    const [y0, y1] = bands[r];
    const segs = detectFrames(img, y0, y1);
    if (segs.length !== expected) console.warn(`  aviso: ${sheet.id}/${anim} tiene ${segs.length} fotogramas (se pedían ${expected}); se usan los que hay.`);
    const frames = segs.map(([x0, x1]) => measure(img, x0, x1, y0, y1));
    // Escala del archivo: el primer fotograma de la primera fila mide sheet.height.
    if (!scale) scale = sheet.height / (frames[0].by1 - frames[0].by0 + 1);
    meta[anim] = await writeStrip(img, frames, scale, `${OUT}/${sheet.id}-${anim}.png`);
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const all = {};
for (const sheet of SHEETS) {
  const files = sheet.files.filter((f) => existsSync(f.src));
  const useLegacy = files.length === 0 && sheet.legacy && existsSync(sheet.legacy.src);
  if (!files.length && !useLegacy) continue;
  const meta = {};
  for (const file of useLegacy ? [sheet.legacy] : files) await processFile(sheet, file, meta);
  all[sheet.id] = meta;
  console.log(`${sheet.id}: ${Object.entries(meta).map(([k, m]) => `${k} ${m.frames}`).join(' · ')}`);
}
const pending = existsSync(HOJAS) ? readdirSync(HOJAS) : [];
if (!pending.length) console.log('(sin hojas nuevas en referencias/hojas/)');

writeFileSync('src/render/sheets.gen.ts', `// Generado por scripts/build-sheets.mjs. No editar a mano.
// Para cada personaje o enemigo con hoja: animaciones, fotogramas y tamaño de fotograma (píxeles de lienzo).
export interface SheetMeta { frames: number; frameWidth: number; frameHeight: number }
export const SHEETS: Record<string, Record<string, SheetMeta>> = ${JSON.stringify(all, null, 2)};
`);
