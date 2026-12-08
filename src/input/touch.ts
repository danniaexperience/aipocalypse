// Controles táctiles en el DOM: joystick virtual a la izquierda y botones a la derecha.
// Solo se muestran en pantallas táctiles. Van fuera del lienzo para verse nítidos.

export type TouchButton = 'attack' | 'heavy' | 'roll' | 'special' | 'revive';

const LABELS: Record<TouchButton, string> = {
  attack: 'Golpe',
  heavy: 'Fuerte',
  roll: 'Rodar',
  special: 'Esp.',
  revive: 'Levantar',
};

export function isTouchDevice(): boolean {
  // ?touch=1 fuerza los controles táctiles (útil para probar en escritorio).
  if (new URLSearchParams(location.search).has('touch')) return true;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export class TouchControls {
  readonly enabled = isTouchDevice();
  private root: HTMLDivElement;
  private base: HTMLDivElement;
  private knob: HTMLDivElement;
  private stickId: number | null = null;
  private origin = { x: 0, y: 0 };
  private vec = { x: 0, y: 0 };
  private held = new Set<TouchButton>();
  private pressed = new Set<TouchButton>();
  private buttons = new Map<TouchButton, HTMLDivElement>();
  private readonly radius = 46;

  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = '<div class="t-stick-zone"></div><div class="t-buttons"></div>';
    document.body.appendChild(this.root);
    this.base = document.createElement('div');
    this.base.className = 't-base';
    this.knob = document.createElement('div');
    this.knob.className = 't-knob';
    this.base.appendChild(this.knob);
    this.root.appendChild(this.base);

    const zone = this.root.querySelector('.t-stick-zone') as HTMLDivElement;
    zone.addEventListener('pointerdown', (e) => this.stickStart(e));
    window.addEventListener('pointermove', (e) => this.stickMove(e));
    window.addEventListener('pointerup', (e) => this.stickEnd(e));
    window.addEventListener('pointercancel', (e) => this.stickEnd(e));

    const box = this.root.querySelector('.t-buttons') as HTMLDivElement;
    for (const b of ['revive', 'special', 'roll', 'heavy', 'attack'] as TouchButton[]) {
      const el = document.createElement('div');
      el.className = `t-btn t-${b}`;
      el.textContent = LABELS[b];
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        this.held.add(b);
        this.pressed.add(b);
        el.classList.add('on');
      });
      const up = () => { this.held.delete(b); el.classList.remove('on'); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      box.appendChild(el);
      this.buttons.set(b, el);
    }
    this.setReviveVisible(false);
    this.setVisible(false);
  }

  setVisible(v: boolean): void {
    this.root.style.display = v && this.enabled ? 'block' : 'none';
    if (!v) { this.held.clear(); this.vec = { x: 0, y: 0 }; this.stickId = null; this.base.style.display = 'none'; }
  }

  setReviveVisible(v: boolean): void {
    const el = this.buttons.get('revive')!;
    el.style.visibility = v ? 'visible' : 'hidden';
    if (!v) this.held.delete('revive');
  }

  axis(): { x: number; y: number } {
    return this.vec;
  }

  isDown(b: TouchButton): boolean {
    return this.held.has(b);
  }

  wasPressed(b: TouchButton): boolean {
    return this.pressed.has(b);
  }

  clearPressed(): void {
    this.pressed.clear();
  }

  private stickStart(e: PointerEvent): void {
    if (this.stickId !== null) return;
    e.preventDefault();
    this.stickId = e.pointerId;
    this.origin = { x: e.clientX, y: e.clientY };
    this.base.style.display = 'block';
    this.base.style.left = `${e.clientX}px`;
    this.base.style.top = `${e.clientY}px`;
    this.knob.style.transform = 'translate(-50%, -50%)';
    this.vec = { x: 0, y: 0 };
  }

  private stickMove(e: PointerEvent): void {
    if (e.pointerId !== this.stickId) return;
    let dx = e.clientX - this.origin.x;
    let dy = e.clientY - this.origin.y;
    const d = Math.hypot(dx, dy);
    if (d > this.radius) { dx = (dx / d) * this.radius; dy = (dy / d) * this.radius; }
    this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const n = Math.min(1, d / this.radius);
    this.vec = d < 6 ? { x: 0, y: 0 } : { x: (dx / Math.hypot(dx, dy)) * n, y: (dy / Math.hypot(dx, dy)) * n };
  }

  private stickEnd(e: PointerEvent): void {
    if (e.pointerId !== this.stickId) return;
    this.stickId = null;
    this.vec = { x: 0, y: 0 };
    this.base.style.display = 'none';
  }
}
