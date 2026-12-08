// Mandos con la API Gamepad del navegador (distribución estándar).

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;

const DEADZONE = 0.25;

export class GamepadInput {
  private prev = new Map<number, boolean[]>();
  private latched = new Map<number, Set<number>>();
  private axes = new Map<number, { x: number; y: number }>();
  private held = new Map<number, boolean[]>();

  /** Lee los mandos y guarda los botones recién pulsados. Llamar una vez por fotograma. */
  poll(): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const now = pad.buttons.map((b) => b.pressed || b.value > 0.5);
      const before = this.prev.get(pad.index) ?? [];
      let latch = this.latched.get(pad.index);
      if (!latch) { latch = new Set(); this.latched.set(pad.index, latch); }
      now.forEach((v, i) => { if (v && !before[i]) latch!.add(i); });
      this.prev.set(pad.index, now);
      this.held.set(pad.index, now);
      let x = pad.axes[0] ?? 0;
      let y = pad.axes[1] ?? 0;
      if (Math.hypot(x, y) < DEADZONE) { x = 0; y = 0; }
      if (now[PAD.LEFT]) x = -1;
      if (now[PAD.RIGHT]) x = 1;
      if (now[PAD.UP]) y = -1;
      if (now[PAD.DOWN]) y = 1;
      this.axes.set(pad.index, { x, y });
    }
  }

  connected(): number[] {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    return pads.filter((p): p is Gamepad => !!p && p.connected).map((p) => p.index);
  }

  axis(index: number): { x: number; y: number } {
    return this.axes.get(index) ?? { x: 0, y: 0 };
  }

  isDown(index: number, button: number): boolean {
    return !!this.held.get(index)?.[button];
  }

  wasPressed(index: number, button: number): boolean {
    return !!this.latched.get(index)?.has(button);
  }

  clearPressed(): void {
    for (const s of this.latched.values()) s.clear();
  }
}
