// Extrae las animaciones de Nemty de referencias/nemty-hoja-sprites-ejemplo.png (fondo ya transparente)
// y las reduce a pixel art: una tira por animación en public/assets/ más un JSON con el tamaño de fotograma.
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const SRC = 'referencias/nemty-hoja-sprites-ejemplo.png';
const OUT = 'public/assets';
/** Altura del personaje quieto en el juego (px). */
const TARGET_H = 30;

// Bandas verticales de cada fila (sin los títulos) y número de fotogramas esperado.
const ROWS = [
  { name: 'idle', y0: 124, y1: 349, frames: 8 },
  { name: 'walk', y0: 406, y1: 627, frames: 8 },
  { name: 'attack1', y0: 683, y1: 905, frames: 6 },
  { name: 'attack2', y0: 967, y1: 1210, frames: 6 },
  { name: 'special', y0: 1261, y1: 1530, frames: 8 },
];

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const alpha = (x, y) => data[(y * W + x) * 4 + 3];

/** Separa una fila en fotogramas por los huecos transparentes entre columnas. */
function segments(y0, y1) {
  const segs = [];
  let start = -1;
  for (let x = 0; x <= W; x++) {
    let filled = false;
    if (x < W) for (let y = y0; y < y1 && !filled; y++) filled = alpha(x, y) > 160;
    if (filled && start < 0) start = x;
    if (!filled && start >= 0) { segs.push([start, x]); start = -1; }
  }
  const merged = [];
  for (const s of segs) {
    if (merged.length && s[0] - merged[merged.length - 1][1] < 25) merged[merged.length - 1][1] = s[1];
    else merged.push([...s]);
  }
  return merged;
}

/** Caja ajustada y ancla (centro de los pies) de un fotograma. */
function measure(x0, x1, y0, y1) {
  let bx0 = x1, bx1 = x0, by0 = y1, by1 = y0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (alpha(x, y) > 40) {
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
      }
    }
  }
  // Ancla horizontal: centro de los píxeles opacos del 20 % inferior (las piernas y los pies).
  const footTop = by1 - Math.round((by1 - by0) * 0.2);
  let sum = 0, n = 0;
  for (let y = footTop; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) if (alpha(x, y) > 160) { sum += x; n++; }
  }
  return { bx0, bx1, by0, by1, ax: n ? sum / n : (bx0 + bx1) / 2, ay: by1 };
}

const idleSegs = segments(ROWS[0].y0, ROWS[0].y1);
const idle0 = measure(idleSegs[0][0], idleSegs[0][1], ROWS[0].y0, ROWS[0].y1);
const scale = TARGET_H / (idle0.by1 - idle0.by0 + 1);

const meta = { scale, anims: {} };
for (const row of ROWS) {
  const segs = segments(row.y0, row.y1);
  if (segs.length !== row.frames) throw new Error(`${row.name}: ${segs.length} fotogramas, se esperaban ${row.frames}`);
  const frames = segs.map(([x0, x1]) => measure(x0, x1, row.y0, row.y1));
  // Tamaño común: el mayor alcance a cada lado del ancla, y la mayor altura sobre los pies.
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
    const w = Math.max(1, Math.round((f.bx1 - f.bx0 + 1) * scale));
    const h = Math.max(1, Math.round((f.by1 - f.by0 + 1) * scale));
    const raw = await sharp(SRC)
      .extract({ left: f.bx0, top: f.by0, width: f.bx1 - f.bx0 + 1, height: f.by1 - f.by0 + 1 })
      .resize(w, h, { kernel: 'lanczos3' })
      .ensureAlpha()
      .raw()
      .toBuffer();
    // Alfa binario: bordes nítidos de pixel art, sin halos.
    for (let k = 3; k < raw.length; k += 4) raw[k] = raw[k] >= 110 ? 255 : 0;
    const left = Math.round(fw / 2 - (f.ax - f.bx0) * scale) + i * fw;
    const top = fh - 1 - h;
    composites.push({ input: raw, raw: { width: w, height: h, channels: 4 }, left: Math.max(i * fw, left), top: Math.max(0, top) });
  }
  await sharp({ create: { width: fw * frames.length, height: fh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites)
    .png()
    .toFile(`${OUT}/nemty-${row.name}.png`);
  meta.anims[row.name] = { frames: frames.length, frameWidth: fw, frameHeight: fh };
}
// Módulo generado con los tamaños de fotograma (lo importa src/render/textures.ts).
writeFileSync('src/render/nemtySheet.gen.ts', `// Generado por scripts/build-nemty.mjs. No editar a mano.
export const NEMTY_SHEET = ${JSON.stringify(meta.anims, null, 2)} as const;
`);
console.log('Nemty:', JSON.stringify(meta.anims));
