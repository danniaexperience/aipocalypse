// Genera las imágenes pixeladas del juego a partir de referencias/.
// Uso: npm run assets  (el resultado se guarda en public/assets/ y se sube al repositorio).
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'public/assets';
mkdirSync(OUT, { recursive: true });

const CHARS = ['nemty', 'pippo', 'codecs', 'mordaz'];
const SELECT = 'referencias/seleccion-de-personaje.jpg'; // 2576×1449, 4 fichas de 644 px
const PANEL_W = 644;
// Centro aproximado de la cara de cada ficha (para los iconos del HUD).
const FACES = [
  { x: 322, y: 292 },
  { x: 962, y: 340 },
  { x: 1612, y: 362 },
  { x: 2254, y: 345 },
];

// Las imágenes se generan al doble de las unidades lógicas (lienzo de 960×540) y el juego las dibuja a escala 0,5.
const S = 2;

// Tamaño de la ficha en el juego (unidades lógicas) y hueco interior del marco.
export const CARD = { w: 88, h: 150, inner: { x: 10, y: 16, w: 68, h: 117 } };

async function cover() {
  const src = 'referencias/portada-aipocalypse.jpg';
  // Portada a la altura de la pantalla (180×270 lógicos).
  await sharp(src).resize(180 * S, 270 * S, { kernel: 'lanczos3' }).png().toFile(`${OUT}/portada.png`);
  // Fondo para los lados: la misma portada ampliada, desenfocada y oscura.
  await sharp(src)
    .resize(480 * S, 270 * S, { fit: 'cover', position: 'centre' })
    .blur(6 * S)
    .modulate({ brightness: 0.35 })
    .png()
    .toFile(`${OUT}/portada-fondo.png`);
}

async function portraits() {
  for (let i = 0; i < CHARS.length; i++) {
    // Cuerpo entero sin la placa de estadísticas inferior.
    await sharp(SELECT)
      .extract({ left: i * PANEL_W + 20, top: 40, width: PANEL_W - 40, height: 1150 })
      .resize(CARD.inner.w * S, CARD.inner.h * S, { fit: 'cover', position: 'top', kernel: 'lanczos3' })
      .png()
      .toFile(`${OUT}/ficha-${CHARS[i]}.png`);
    const f = FACES[i];
    await sharp(SELECT)
      .extract({ left: f.x - 80, top: f.y - 80, width: 160, height: 160 })
      .resize(12 * S, 12 * S, { kernel: 'lanczos3' })
      .png()
      .toFile(`${OUT}/cara-${CHARS[i]}.png`);
  }
}

/** Marco: se recorta y se vuelve transparente el gris del fondo y el hueco interior. */
async function frame() {
  const bbox = { left: 146, top: 93, width: 1368, height: 2345 };
  const { data, info } = await sharp('referencias/marco-seleccion-personaje.png')
    .extract(bbox)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const ix0 = Math.round(w * 0.125);
  const ix1 = Math.round(w * 0.878);
  const iy0 = Math.round(h * 0.115);
  const iy1 = Math.round(h * 0.882);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const r = data[k];
      const g = data[k + 1];
      const b = data[k + 2];
      const inside = x > ix0 && x < ix1 && y > iy0 && y < iy1;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      // Gris claro y poco saturado = fondo de papel.
      if (inside || (sat < 40 && lum > 118)) data[k + 3] = 0;
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .resize(CARD.w * S, CARD.h * S, { kernel: 'lanczos3' })
    .png()
    .toFile(`${OUT}/marco.png`);
}

await Promise.all([cover(), portraits(), frame()]);
console.log('Imágenes generadas en', OUT);
