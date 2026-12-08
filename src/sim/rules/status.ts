// Estados alterados: sangrado y veneno. Hacen daño continuo; reaplicarlos renueva la duración.
import type { StatusKind } from '../../config/enemies';

export interface StatusRule { dps: number; duration: number }
export type StatusRules = Record<StatusKind, StatusRule>;

/** Tiempo restante de cada estado (0 = no activo). */
export interface StatusState { bleed: number; poison: number }

export function newStatus(): StatusState {
  return { bleed: 0, poison: 0 };
}

export function applyStatus(s: StatusState, kind: StatusKind, rules: StatusRules): void {
  s[kind] = Math.max(s[kind], rules[kind].duration);
}

/** Avanza los estados y devuelve el daño causado en este paso. */
export function tickStatus(s: StatusState, dt: number, rules: StatusRules): number {
  let dmg = 0;
  for (const k of ['bleed', 'poison'] as const) {
    if (s[k] <= 0) continue;
    const t = Math.min(dt, s[k]);
    dmg += rules[k].dps * t;
    s[k] = Math.max(0, s[k] - dt);
  }
  return dmg;
}

export function clearStatus(s: StatusState): void {
  s.bleed = 0;
  s.poison = 0;
}
