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
//
// Hojas nuevas (referencias/animaciones/<personaje>-<animación>.png, de Nano Banana): fondo magenta y
// 5 filas de direcciones. Las corta scripts/sheet-cutter.mjs y SUSTITUYEN a la animación antigua del
// mismo nombre. En el atlas, cada animación lleva su propia celda: las nuevas tienen más resolución.
// El atlas se reparte en páginas de 4096 px como mucho (<id>-<n>.png), cada una con su copia a mitad de
// resolución para móvil (<id>-<n>-m.png).
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cutSheet } from './sheet-cutter.mjs';

const OUT = 'public/assets';
const REF = 'referencias';
const NEW_DIR = `${REF}/animaciones`;

/** Nombres de archivo de las hojas nuevas → identificadores del juego. */
const FILE_CHARS = { nemty: 'nemty', pippo: 'pippo', codecs: 'codecs', mordaz: 'mordaz', zombi: 'slow', robot: 'medium' };
const FILE_ANIMS = {
  reposo: 'idle', andar: 'walk', golpe1: 'attack1', golpe2: 'attack2', fuerte: 'special',
  esquiva: 'roll', dano: 'hurt', ataque: 'attack', habilidad: 'ability',
};
/** Fotogramas por fila de cada animación nueva (los de docs/prompts-nano-banana.md). */
const HERO_FRAMES = { idle: 8, walk: 8, attack1: 6, attack2: 6, special: 8, roll: 6, hurt: 3 };
const ENEMY_FRAMES = { idle: 6, walk: 8, attack: 6, ability: 6, hurt: 3 };
/**
 * Animaciones en las que casi todos los fotogramas están agachados: la altura de pie (que fija la escala)
 * se mide solo en estos fotogramas (1 = el primero). Al rodar, el 6 es "de vuelta en guardia".
 */
const STAND_FRAMES = { roll: [6] };
/** Altura máxima de pie en las hojas nuevas (px): más grande se reduce; más pequeño se deja igual. */
const TARGET_H = 200;
/** Margen transparente alrededor de cada fotograma nuevo (px). */
const PAD = 6;
/** Lado máximo de una página del atlas (px). 4096 lo admite cualquier GPU con WebGL 2; más no en muchos móviles. */
const PAGE_MAX = 4096;
const even = (n) => n + (n & 1);
/**
 * Arreglos de fotogramas de las hojas nuevas, para no tener que pedirlas otra vez.
 * Por archivo (sin extensión) y fila de ESA imagen (1 = la de arriba): qué fotogramas usar y en qué
 * orden (1 = el primero). Solo sirve en movimientos que se pueden ir y volver (reposo); no en andar ni golpes.
 */
const FRAME_FIXES = {
  // Fila 2 (abajo-derecha): los fotogramas 5–8 llevan un núcleo en el pecho que no está en los 1–4.
  // Se usan los 1–4 de ida y vuelta.
  'nemty-reposo-1': { 2: [1, 2, 3, 4, 4, 3, 2, 1] },
};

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

const median = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];

/**
 * Hojas nuevas de referencias/animaciones/ de este personaje: [{ anim, parts }].
 * Una animación viene en una imagen de 5 filas (`nemty-reposo.png`) o partida en dos:
 * filas 1–3 (`nemty-reposo-1.png`) y filas 4–5 (`nemty-reposo-2.png`). Si están las dos mitades, ganan.
 */
function newSheets(id) {
  if (!existsSync(NEW_DIR)) return [];
  // Si hay varios formatos del mismo archivo, gana el PNG (sin pérdida), luego WebP y luego JPG.
  const rank = { png: 3, webp: 2, jpg: 1, jpeg: 1 };
  const found = new Map();
  for (const name of readdirSync(NEW_DIR)) {
    const m = /^([a-z]+)-([a-z0-9]+?)(?:-([12]))?\.(png|webp|jpe?g)$/i.exec(name);
    if (!m || FILE_CHARS[m[1].toLowerCase()] !== id) continue;
    const anim = FILE_ANIMS[m[2].toLowerCase()];
    if (!anim) { console.warn(`  ${name}: animación desconocida`); continue; }
    const slot = m[3] ?? 'whole', ext = m[4].toLowerCase();
    const e = found.get(anim) ?? {};
    if (!e[slot] || rank[ext] > rank[e[slot].ext]) e[slot] = { file: `${NEW_DIR}/${name}`, ext };
    found.set(anim, e);
  }
  const out = [];
  for (const [anim, e] of found) {
    if (e[1] && e[2]) out.push({ anim, parts: [{ file: e[1].file, rows: 3 }, { file: e[2].file, rows: 2 }] });
    else if (e.whole) out.push({ anim, parts: [{ file: e.whole.file, rows: 5 }] });
    else console.warn(`  ${id} ${anim}: falta la otra mitad de la hoja (-1 o -2)`);
  }
  return out;
}

async function buildAtlas(id) {
  const img = await load(SOURCES[id]);
  const fresh = newSheets(id);
  const replaced = new Set(fresh.map((s) => s.anim));
  const oldRows = SHEETS[id].map((r) => ({ anim: r.anim, frames: extractRow(img, r) }));
  // Altura de pie en la hoja antigua: fija la escala de las hojas nuevas para que el personaje mida lo mismo.
  const oldStandH = median(oldRows.find((r) => r.anim === 'idle').frames.map((f) => f.h));
  const kept = oldRows.filter((r) => !replaced.has(r.anim));
  // Cada bloque se monta con coordenadas propias y luego se coloca en una página (packPages).
  // Todas las medidas son pares: así la página a mitad de resolución tiene las celdas en el mismo sitio.
  const blocks = [];

  // Bloque antiguo (vista lateral): celda común, una fila por animación.
  if (kept.length) {
    let half = 0, cellH = 0, maxFrames = 0;
    for (const r of kept) {
      maxFrames = Math.max(maxFrames, r.frames.length);
      for (const f of r.frames) { half = Math.max(half, f.ax, f.w - f.ax); cellH = Math.max(cellH, f.h); }
    }
    const cellW = Math.ceil(half) * 2 + 4;
    cellH = even(cellH + 4);
    const block = { w: cellW * maxFrames, h: cellH * kept.length, anims: {}, items: [] };
    kept.forEach((r, ri) => {
      block.anims[r.anim] = { x: 0, y: ri * cellH, cellW, cellH, foot: 2, frames: r.frames.length, dirs: 1, scale: 1 };
      r.frames.forEach((f, fi) => {
        block.items.push({
          input: f.rgba, raw: { width: f.w, height: f.h, channels: 4 },
          left: fi * cellW + Math.round(cellW / 2 - f.ax), top: ri * cellH + cellH - 2 - f.h,
        });
      });
    });
    blocks.push(block);
  }

  // Bloques nuevos: 5 filas de direcciones por animación, cada una con su celda.
  for (const { anim, parts } of fresh) {
    const frames = (id === 'slow' || id === 'medium' ? ENEMY_FRAMES : HERO_FRAMES)[anim];
    const cuts = [];
    for (const p of parts) {
      const cut = await cutSheet(p.file, { rows: p.rows, frames, standFrames: STAND_FRAMES[anim] });
      for (const w of cut.warnings) console.warn(`  ${p.file}: ${w}`);
      const base = p.file.split('/').pop().replace(/.[^.]+$/, '');
      for (const [row, order] of Object.entries(FRAME_FIXES[base] ?? {})) {
        const cells = cut.rows[row - 1];
        if (!cells || order.length !== frames || order.some((i) => !cells[i - 1])) {
          console.warn(`  ${base}: arreglo de la fila ${row} no válido (${order.join(',')})`);
          continue;
        }
        cut.rows[row - 1] = order.map((i) => cells[i - 1]);
        console.log(`  ${base}: fila ${row} con los fotogramas ${order.join('-')}`);
      }
      console.log(`  ${p.file}: fondo ${cut.mode} · de pie ${cut.standH} px · huecos mínimos: filas ${cut.rowGap} px, fotogramas ${cut.colGap} px`);
      cuts.push(cut);
    }
    // Todas las partes a la misma altura de pie (la menor, sin pasar de TARGET_H): pueden venir de
    // generaciones distintas con el personaje a otro tamaño.
    const standH = Math.min(TARGET_H, ...cuts.map((c) => c.standH));
    const rows = cuts.flatMap((cut) => cut.rows.map((cells) => ({ cut, cells, k: standH / cut.standH })));
    let left = 0, right = 0, up = 0, down = 0;
    for (const { cells, k } of rows) for (const c of cells) {
      left = Math.max(left, (c.ax - c.x0) * k);
      right = Math.max(right, (c.x1 + 1 - c.ax) * k);
      up = Math.max(up, (c.ground - c.y0) * k);
      down = Math.max(down, (c.y1 + 1 - c.ground) * k);
    }
    const half = Math.ceil(Math.max(left, right));
    const cellW = half * 2 + PAD * 2;
    const footY = PAD + Math.ceil(up); // línea de los pies dentro de la celda
    const cellH = even(footY + Math.ceil(down) + PAD);
    const block = { w: cellW * frames, h: cellH * 5, anims: {}, items: [] };
    block.anims[anim] = { x: 0, y: 0, cellW, cellH, foot: cellH - footY, frames, dirs: 5, scale: +(oldStandH / standH).toFixed(4) };
    blocks.push(block);
    for (let ri = 0; ri < 5; ri++) {
      const { cut, cells, k } = rows[ri];
      for (let fi = 0; fi < frames; fi++) {
        const c = cells[fi];
        const w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1;
        const tw = Math.max(1, Math.round(w * k)), th = Math.max(1, Math.round(h * k));
        let buf = await sharp(cut.rgba, { raw: { width: cut.W, height: cut.H, channels: 4 } })
          .extract({ left: c.x0, top: c.y0, width: w, height: h }).raw().toBuffer();
        if (k < 1) buf = await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).resize(tw, th).raw().toBuffer();
        block.items.push({
          input: buf, raw: { width: tw, height: th, channels: 4 },
          left: fi * cellW + half + PAD - Math.round((c.ax - c.x0) * k),
          top: ri * cellH + footY - Math.round((c.ground - c.y0) * k),
        });
      }
    }
    console.log(`  ${anim} (hoja nueva${parts.length > 1 ? ', en 2 partes' : ''}): de pie → ${standH} px · celda ${cellW}×${cellH} · ${frames} fotogramas × 5 direcciones`);
  }

  // Páginas: a resolución completa (escritorio) y a la mitad (móvil, -m). Las coordenadas de los datos
  // son las de la completa; como todo es par, en la mitad caen en el mismo sitio relativo.
  const pages = packPages(blocks);
  const anims = {};
  for (const b of blocks) {
    for (const [name, m] of Object.entries(b.anims)) anims[name] = { page: b.page, ...m, x: m.x + b.x, y: m.y + b.y };
  }
  let bytes = 0;
  for (const [pi, pg] of pages.entries()) {
    const items = blocks.filter((b) => b.page === pi).flatMap((b) => b.items.map((it) => ({ ...it, left: it.left + b.x, top: it.top + b.y })));
    const png = await sharp({ create: { width: pg.width, height: pg.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(items).png().toBuffer();
    writeFileSync(`${OUT}/sprites/${id}-${pi}.png`, png);
    await sharp(png).resize(pg.width / 2, pg.height / 2).png().toFile(`${OUT}/sprites/${id}-${pi}-m.png`);
    bytes += pg.width * pg.height * 4;
  }
  const mb = (n) => (n / 2 ** 20).toFixed(1).replace('.', ',');
  console.log(`${id}: ${pages.length} página(s) ${pages.map((p) => `${p.width}×${p.height}`).join(' + ')} · ${mb(bytes)} MB en vídeo (móvil ${mb(bytes / 4)} MB) · ${Object.entries(anims).map(([a, m]) => `${a} ${m.frames}${m.dirs > 1 ? '×5' : ''}`).join(' · ')}`);
  return { pages, anims };
}

/**
 * Coloca los bloques en páginas de PAGE_MAX como mucho, por estantes: los más altos primero, de izquierda
 * a derecha, y un estante nuevo debajo cuando no caben. Escribe x, y y page en cada bloque.
 */
function packPages(blocks) {
  const pages = [];
  const place = (pg, b) => {
    const shelf = pg.shelves.find((s) => s.x + b.w <= PAGE_MAX && b.h <= s.h);
    if (shelf) {
      Object.assign(b, { x: shelf.x, y: shelf.y });
      shelf.x += b.w;
    } else {
      const y = pg.shelves.reduce((t, s) => t + s.h, 0);
      if (y + b.h > PAGE_MAX) return false;
      pg.shelves.push({ y, h: b.h, x: b.w });
      Object.assign(b, { x: 0, y });
    }
    b.page = pg.index;
    pg.width = Math.max(pg.width, b.x + b.w);
    pg.height = Math.max(pg.height, b.y + b.h);
    return true;
  };
  for (const b of [...blocks].sort((p, q) => q.h - p.h)) {
    if (b.w > PAGE_MAX || b.h > PAGE_MAX) throw new Error(`Bloque de ${b.w}×${b.h} px: no cabe en una página de ${PAGE_MAX}`);
    if (!pages.some((pg) => place(pg, b))) {
      const pg = { index: pages.length, shelves: [], width: 0, height: 0 };
      pages.push(pg);
      place(pg, b);
    }
  }
  // Múltiplo de 4: la página de móvil (mitad) sigue teniendo medidas pares.
  return pages.map((pg) => ({ width: Math.ceil(pg.width / 4) * 4, height: Math.ceil(pg.height / 4) * 4 }));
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
// Atlas de animaciones por personaje y enemigo. Cada animación ocupa un bloque de celdas iguales con
// los pies abajo en el centro: una fila (vista lateral, dirs = 1) o cinco (dirs = 5: abajo, abajo-derecha,
// derecha, arriba-derecha y arriba; las otras tres se dibujan volteadas).
export interface AnimMeta {
  /** Página del atlas (textura) donde está el bloque. */
  page: number;
  /** Esquina del bloque en la página (px, a resolución completa). */
  x: number;
  y: number;
  cellW: number;
  cellH: number;
  /** Píxeles desde el borde inferior de la celda hasta la línea de los pies. */
  foot: number;
  frames: number;
  dirs: 1 | 5;
  /** Tamaño de un píxel de esta animación respecto a uno de la hoja antigua (escala del personaje). */
  scale: number;
}
export interface AtlasMeta {
  /** Medidas de cada página a resolución completa (<id>-<n>.png). La de móvil (<id>-<n>-m.png) mide la mitad. */
  pages: { width: number; height: number }[];
  anims: Record<string, AnimMeta>;
}
export const ATLAS: Record<string, AtlasMeta> = ${JSON.stringify(atlas, null, 2)};
`);
