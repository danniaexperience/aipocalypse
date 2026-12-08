// Estamina: cada golpe gasta unidades y se recupera con el tiempo tras una breve pausa.

export interface Stamina {
  value: number;
  /** Tiempo que falta para empezar a recuperar (s). */
  delay: number;
}

export function canSpend(s: Stamina, cost: number): boolean {
  return s.value >= cost - 1e-6;
}

export function spend(s: Stamina, cost: number, regenDelay: number): boolean {
  if (!canSpend(s, cost)) return false;
  s.value = Math.max(0, s.value - cost);
  s.delay = regenDelay;
  return true;
}

export function regen(s: Stamina, dt: number, rate: number, max: number): void {
  if (s.delay > 0) {
    s.delay -= dt;
    if (s.delay > 0) return;
    dt = -s.delay;
    s.delay = 0;
  }
  s.value = Math.min(max, s.value + rate * dt);
}
