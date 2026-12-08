// Geometría de cajas alineadas con los ejes.
import type { Rect } from '../config/world';
export type { Rect };

export interface Size { w: number; h: number }

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Caja de pies: centrada en (x, y), que es el punto de los pies. */
export function footRect(x: number, y: number, s: Size, out: Rect = { x: 0, y: 0, w: 0, h: 0 }): Rect {
  out.x = x - s.w / 2;
  out.y = y - s.h / 2;
  out.w = s.w;
  out.h = s.h;
  return out;
}

/** Caja de recibir golpes: huella sobre el suelo, centrada en (x, y) (en 3D el suelo es el plano x-z). */
export function hurtRect(x: number, y: number, s: Size, out: Rect = { x: 0, y: 0, w: 0, h: 0 }): Rect {
  out.x = x - s.w / 2;
  out.y = y - s.h / 2;
  out.w = s.w;
  out.h = s.h;
  return out;
}

/**
 * Caja de ataque: la de recibir golpes alargada un `reach` (0.5 = 50 %) hacia donde mira.
 * En diagonal se alarga en los dos ejes.
 */
export function attackRect(hurt: Rect, fx: number, fy: number, reach: number): Rect {
  const r = { ...hurt };
  const ex = hurt.w * reach;
  const ey = hurt.h * reach;
  if (fx > 0.01) r.w += ex;
  else if (fx < -0.01) { r.x -= ex; r.w += ex; }
  if (fy > 0.01) r.h += ey;
  else if (fy < -0.01) { r.y -= ey; r.h += ey; }
  return r;
}

/** Cuantiza una dirección a una de las 8 direcciones (vector unitario). */
export function quantize8(x: number, y: number): { x: number; y: number } {
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
  const qx = Math.round(Math.cos(a) * 1e6) / 1e6;
  const qy = Math.round(Math.sin(a) * 1e6) / 1e6;
  return { x: qx, y: qy };
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
