// Movimiento con colisión de la caja de pies contra obstáculos estáticos y los bordes del mundo.
// Se resuelve eje por eje para poder deslizarse por las paredes.
import { type Rect, type Size, footRect, overlaps } from './geom';

const tmp: Rect = { x: 0, y: 0, w: 0, h: 0 };

export function moveWithCollision(
  pos: { x: number; y: number },
  dx: number,
  dy: number,
  foot: Size,
  obstacles: readonly Rect[],
  worldW: number,
  worldH: number,
): void {
  const hw = foot.w / 2;
  const hh = foot.h / 2;
  if (dx !== 0) {
    pos.x += dx;
    footRect(pos.x, pos.y, foot, tmp);
    for (const o of obstacles) {
      if (overlaps(tmp, o)) {
        pos.x = dx > 0 ? o.x - hw - 0.001 : o.x + o.w + hw + 0.001;
        footRect(pos.x, pos.y, foot, tmp);
      }
    }
    pos.x = Math.min(Math.max(pos.x, hw), worldW - hw);
  }
  if (dy !== 0) {
    pos.y += dy;
    footRect(pos.x, pos.y, foot, tmp);
    for (const o of obstacles) {
      if (overlaps(tmp, o)) {
        pos.y = dy > 0 ? o.y - hh - 0.001 : o.y + o.h + hh + 0.001;
        footRect(pos.x, pos.y, foot, tmp);
      }
    }
    pos.y = Math.min(Math.max(pos.y, hh), worldH - hh);
  }
}
