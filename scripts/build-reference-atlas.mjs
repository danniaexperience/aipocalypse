// Atlas de referencia de un personaje: todas sus hojas de referencias/animaciones/ en una sola imagen,
// al mismo tamaño y con los pies alineados, con el nombre de cada animación y de cada dirección.
// Sirve de índice para el equipo y de ejemplo para pedir a Nano Banana las hojas de otro personaje.
// No lo usa el juego (el atlas del juego lo monta scripts/build-assets.mjs).
//
// Uso: node scripts/build-reference-atlas.mjs pippo  →  referencias/atlas/pippo-atlas.png
//
// - Las hojas partidas en dos (-1: filas 1–3, -2: filas 4–5) se juntan; si falta una mitad, sus filas
//   salen como hueco con el nombre del archivo que falta.
// - Las variantes van detrás del nombre de la animación: `pippo-golpe1-fuego-1.webp` es la variante
//   «fuego» del golpe 1. El juego no las carga todavía.
// - Si una animación básica no tiene hoja nueva, se enseña la de la hoja maestra antigua (solo de perfil),
//   sacada del atlas actual del juego.
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { cutSheet } from './sheet-cutter.mjs';

const CHAR = (process.argv[2] ?? 'pippo').toLowerCase();
const DIR = 'referencias/animaciones';
const OUT_DIR = 'referencias/atlas';

/** Altura de pie del personaje en el atlas (px). */
const STAND = 150;
/** Margen alrededor de cada fotograma (px). */
const PAD = 10;
/** Columna de las etiquetas de fila, barra de título de cada bloque, separaciones (px). */
const GUTTER = 290, TITLE_H = 112, GAP = 72, MARGIN = 72, HEADER_H = 230;
const BG = '#FF00FF';

/** Fotogramas por fila de cada animación (los de docs/prompts-nano-banana.md). */
const FRAMES = { reposo: 8, andar: 8, golpe1: 6, golpe2: 6, fuerte: 8, esquiva: 6, dano: 3 };
/** Hoja de extras: una animación por fila, todas mirando abajo-derecha. */
const EXTRAS = { frames: [6, 4, 6, 6], labels: ['Caído', 'Levantarse', 'Con las manos', 'Hackear'], standRow: 3 };
const NAMES = {
  reposo: 'Reposo', andar: 'Andar', golpe1: 'Golpe 1', golpe2: 'Golpe 2', fuerte: 'Golpe fuerte',
  esquiva: 'Esquiva', dano: 'Daño', extras: 'Extras',
};
const VARIANTS = { fuego: 'fuego (pasiva)', rayo: 'rayo (pasiva)', larga: 'larga (pasiva)', b: 'toma B' };
const DIRS = ['Abajo', 'Abajo-derecha', 'Derecha', 'Arriba-derecha', 'Arriba'];
const ORDER = ['reposo', 'andar', 'golpe1', 'golpe2', 'fuerte', 'esquiva', 'dano', 'extras'];
/** Columna de cada animación en el atlas: movimiento · golpes · golpe fuerte y extras · esquivas. */
const COLUMN = { reposo: 0, andar: 0, dano: 0, golpe1: 1, golpe2: 1, fuerte: 2, extras: 2, esquiva: 3 };
/** Dentro de cada animación: la básica, luego las pasivas y al final las otras tomas. */
const variantRank = (b) => (b.name === b.base ? 0 : VARIANTS[b.name.slice(b.base.length + 1)]?.includes('pasiva') ? 1 : 2);
/** Animación del juego equivalente, para sacar la versión antigua si no hay hoja nueva. */
const GAME_ANIM = { reposo: 'idle', andar: 'walk', golpe1: 'attack1', golpe2: 'attack2', fuerte: 'special' };
/** Al rodar casi todo va agachado: la altura de pie se mide en el último fotograma. */
const STAND_FRAMES = { esquiva: [6] };

const median = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// 1. Hojas del personaje, agrupadas por animación y variante.
const rank = { png: 3, webp: 2, jpg: 1, jpeg: 1 };
const groups = new Map();
for (const f of readdirSync(DIR)) {
  const m = new RegExp(`^${CHAR}-(.+?)(?:-([12]))?\\.(png|webp|jpe?g)$`, 'i').exec(f);
  if (!m) continue;
  const name = m[1].toLowerCase(), slot = m[2] ?? 'whole', ext = m[3].toLowerCase();
  const g = groups.get(name) ?? {};
  if (!g[slot] || rank[ext] > rank[g[slot].ext]) g[slot] = { file: `${DIR}/${f}`, ext };
  groups.set(name, g);
}
const baseOf = (name) => name.split('-')[0];
const names = [...groups.keys()].sort((a, b) => {
  const d = ORDER.indexOf(baseOf(a)) - ORDER.indexOf(baseOf(b));
  return d || (a.length - b.length) || a.localeCompare(b);
});

/** Fotograma listo para pegar: RGBA escalado y su ancla (centro de los pies). */
async function frame(rgba, W, H, box, k, ax, ay) {
  const [x0, y0, w, h] = box;
  const tw = Math.max(1, Math.round(w * k)), th = Math.max(1, Math.round(h * k));
  const buf = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: x0, top: y0, width: w, height: h }).resize(tw, th).raw().toBuffer();
  return { buf, w: tw, h: th, ax: ax * k, ay: ay * k };
}

// 2. Bloques: uno por animación o variante, con 5 filas (4 en extras).
const blocks = [];
for (const name of names) {
  const g = groups.get(name), base = baseOf(name);
  const variant = name.slice(base.length + 1);
  const extras = base === 'extras';
  const nRows = extras ? 4 : 5;
  const frames = extras ? EXTRAS.frames : FRAMES[base];
  if (!frames) { console.warn(`  ${name}: animación desconocida, se salta`); continue; }
  const title = `${NAMES[base] ?? base}${variant ? ` · ${VARIANTS[variant] ?? variant}` : ''}`;
  const parts = g.whole ? [{ ...g.whole, row0: 0, rows: nRows }]
    : [g[1] && { ...g[1], row0: 0, rows: 3 }, g[2] && { ...g[2], row0: 3, rows: 2 }].filter(Boolean);
  const rows = new Array(nRows).fill(null);
  const missing = [];
  if (!g.whole) {
    if (!g[1]) missing.push({ rows: [0, 1, 2], file: `${CHAR}-${name}-1` });
    if (!g[2]) missing.push({ rows: [3, 4], file: `${CHAR}-${name}-2` });
  }
  const errors = [];
  for (const p of parts) {
    let cut;
    try {
      cut = await cutSheet(p.file, { rows: p.rows, frames, standFrames: STAND_FRAMES[base] });
    } catch (e) {
      errors.push(e.message);
      missing.push({ rows: [...Array(p.rows).keys()].map((i) => p.row0 + i), file: `${p.file.split('/').pop()} (no se pudo cortar)` });
      continue;
    }
    const standH = extras ? median(cut.rows[EXTRAS.standRow].map((c) => c.bodyH)) : cut.standH;
    const k = STAND / standH;
    for (let r = 0; r < p.rows; r++) {
      rows[p.row0 + r] = await Promise.all(cut.rows[r].map((c) => frame(cut.rgba, cut.W, cut.H,
        [c.x0, c.y0, c.x1 - c.x0 + 1, c.y1 - c.y0 + 1], k, c.ax - c.x0, c.ground - c.y0)));
    }
    for (const w of cut.warnings) console.warn(`  ${p.file}: ${w}`);
  }
  for (const e of errors) console.warn(`  ${e}`);
  const files = g.whole ? g.whole.file : [g[1], g[2]].filter(Boolean).map((x) => x.file);
  blocks.push({ name, base, title, frames, rows, missing, extras, files: [files].flat().map((f) => f.split('/').pop()) });
}

// Animaciones básicas sin ninguna hoja nueva: la versión antigua (perfil) del atlas del juego, en la fila «Derecha».
const gen = readFileSync('src/render/atlas.gen.ts', 'utf8');
const ATLAS = JSON.parse(gen.slice(gen.indexOf('= {') + 2, gen.lastIndexOf('}') + 1));
for (const base of Object.keys(GAME_ANIM)) {
  if (groups.has(base)) continue;
  const meta = ATLAS[CHAR]?.anims[GAME_ANIM[base]];
  const page = `public/assets/sprites/${CHAR}-${meta?.page ?? 0}.png`;
  if (!meta || meta.dirs !== 1 || !existsSync(page)) continue;
  const { data, info } = await sharp(page).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Altura de pie: mediana de la caja de cada fotograma.
  const heights = [];
  for (let f = 0; f < meta.frames; f++) {
    let top = meta.cellH;
    for (let y = 0; y < meta.cellH && top === meta.cellH; y++) {
      for (let x = 0; x < meta.cellW; x++) {
        if (data[((meta.y + y) * info.width + meta.x + f * meta.cellW + x) * 4 + 3] > 128) { top = y; break; }
      }
    }
    heights.push(meta.cellH - meta.foot - top);
  }
  const k = STAND / median(heights);
  const row = [];
  for (let f = 0; f < meta.frames; f++) {
    // Caja real del dibujo dentro de la celda (la celda antigua deja mucho aire a los lados).
    const cx = meta.x + f * meta.cellW;
    let x0 = meta.cellW, x1 = -1, y0 = meta.cellH;
    for (let y = 0; y < meta.cellH; y++) for (let x = 0; x < meta.cellW; x++) {
      if (data[((meta.y + y) * info.width + cx + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
    }
    const y1 = meta.cellH - meta.foot;
    row.push(await frame(data, info.width, info.height, [cx + x0, meta.y + y0, x1 - x0 + 1, y1 - y0],
      k, meta.cellW / 2 - x0, y1 - y0));
  }
  blocks.push({
    name: base, base, title: `${NAMES[base]} · hoja maestra antigua (solo perfil)`, frames: meta.frames,
    rows: [null, null, row, null, null], old: true,
    missing: [{ rows: [0, 1, 3, 4], file: `${CHAR}-${base}-1 y -2` }], files: [`hoja-${CHAR}.jpg (hoja maestra antigua)`],
  });
}
// Orden: por animación y, dentro de cada una, la básica antes que sus variantes.
blocks.sort((a, b) => ORDER.indexOf(a.base) - ORDER.indexOf(b.base) || variantRank(a) - variantRank(b) || a.name.localeCompare(b.name));

// 3. Celda de cada bloque: todos a la misma escala; la celda se ajusta a lo que ocupa ese bloque (tumbado
//    o con el arma estirada ocupa más). Los pies van en la misma línea en todas las filas del bloque.
for (const b of blocks) {
  let L = 0, R = 0, U = 0, D = 0;
  for (const row of b.rows) for (const f of row ?? []) {
    L = Math.max(L, f.ax); R = Math.max(R, f.w - f.ax); U = Math.max(U, f.ay); D = Math.max(D, f.h - f.ay);
  }
  b.cellW = Math.ceil(Math.max(L, R)) * 2 + PAD * 2;
  b.footY = PAD + Math.ceil(U);
  b.cellH = b.footY + Math.ceil(D) + PAD;
  b.cols = Math.max(...[b.frames].flat());
  b.w = GUTTER + b.cols * b.cellW;
  b.h = TITLE_H + b.rows.length * b.cellH;
}

// 4. Columnas por tipo de animación (COLUMN); lo que no esté en la tabla va a la columna más baja.
const cols = Array.from({ length: Math.max(...Object.values(COLUMN)) + 1 }, () => ({ h: 0, w: 0, items: [] }));
for (const b of blocks) {
  const c = cols[COLUMN[b.base]] ?? cols.reduce((m, c) => (c.h < m.h ? c : m));
  c.items.push(b); c.h += (c.items.length > 1 ? GAP : 0) + b.h; c.w = Math.max(c.w, b.w);
}
const W = MARGIN * 2 + cols.reduce((s, c) => s + c.w, 0) + GAP * (cols.length - 1);
const H = HEADER_H + MARGIN + Math.max(...cols.map((c) => c.h)) + MARGIN;

// 5. Pintar: fotogramas sobre magenta y, encima, todas las etiquetas en un SVG.
const items = [];
const svg = [];
const font = `font-family="Segoe UI, Arial, sans-serif"`;
svg.push(`<text x="${MARGIN}" y="${MARGIN + 80}" ${font} font-size="88" font-weight="700" fill="#fff">${esc(CHAR.toUpperCase())} · ATLAS DE ANIMACIONES</text>`);
svg.push(`<text x="${MARGIN}" y="${MARGIN + 132}" ${font} font-size="34" fill="#fff">Fondo magenta #FF00FF · 5 direcciones por animación: abajo, abajo-derecha, derecha, arriba-derecha y arriba (las otras 3 las voltea el juego) · pies en la misma línea en cada fila</text>`);
svg.push(`<text x="${MARGIN}" y="${MARGIN + 178}" ${font} font-size="34" fill="#fff">Todo a la misma escala (de pie, ${STAND} px). Hueco discontinuo = hoja que falta. Hoja maestra antigua = solo perfil, pendiente de pedir.</text>`);
let x = MARGIN;
for (const c of cols) {
  let y = HEADER_H + MARGIN;
  for (const b of c.items) {
    svg.push(`<rect x="${x}" y="${y}" width="${b.w}" height="${TITLE_H - 12}" rx="14" fill="#1d1426"/>`);
    const info = `${[b.frames].flat().join('/')} fotogramas · ${b.files.join(' + ')}`;
    svg.push(`<text x="${x + 22}" y="${y + 48}" ${font} font-size="42" font-weight="700" fill="#fff">${esc(b.title)}</text><text x="${x + 22}" y="${y + 86}" ${font} font-size="26" fill="#d9c9e6">${esc(info)}</text>`);
    b.rows.forEach((row, ri) => {
      const ry = y + TITLE_H + ri * b.cellH;
      const label = b.extras ? EXTRAS.labels[ri] : `${ri + 1} · ${DIRS[ri]}`;
      svg.push(`<rect x="${x}" y="${ry + b.cellH / 2 - 28}" width="${GUTTER - 16}" height="56" rx="28" fill="#1d1426" fill-opacity="0.85"/>`);
      svg.push(`<text x="${x + (GUTTER - 16) / 2}" y="${ry + b.cellH / 2 + 10}" ${font} font-size="28" text-anchor="middle" fill="#fff">${esc(label)}</text>`);
      if (row) {
        row.forEach((f, fi) => items.push({
          input: f.buf, raw: { width: f.w, height: f.h, channels: 4 },
          left: Math.round(x + GUTTER + fi * b.cellW + b.cellW / 2 - f.ax), top: Math.round(ry + b.footY - f.ay),
        }));
      } else {
        const miss = b.missing.find((m) => m.rows.includes(ri));
        const n = b.extras ? EXTRAS.frames[ri] : b.cols;
        svg.push(`<rect x="${x + GUTTER + 6}" y="${ry + 10}" width="${n * b.cellW - 12}" height="${b.cellH - 20}" rx="14" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/>`);
        svg.push(`<text x="${x + GUTTER + (n * b.cellW) / 2}" y="${ry + b.cellH / 2 + 12}" ${font} font-size="34" text-anchor="middle" fill="#fff">Falta: ${esc(miss?.file ?? '')}</text>`);
      }
    });
    y += b.h + GAP;
  }
  x += c.w + GAP;
}
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg.join('')}</svg>`);
mkdirSync(OUT_DIR, { recursive: true });
const out = `${OUT_DIR}/${CHAR}-atlas.png`;
await sharp({ create: { width: W, height: H, channels: 3, background: BG } })
  .composite([...items, { input: overlay, left: 0, top: 0 }])
  .png({ compressionLevel: 9 }).toFile(out);
console.log(`${out}: ${W}×${H} · ${blocks.length} bloques en ${cols.length} columnas`);
for (const b of blocks) {
  const done = b.rows.filter(Boolean).length;
  console.log(`  ${b.title}: ${done}/${b.rows.length} filas · celda ${b.cellW}×${b.cellH}${b.missing.length ? ` · falta ${b.missing.map((m) => m.file).join(', ')}` : ''}`);
}
