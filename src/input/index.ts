// Gestor de entrada: convierte teclado, táctil y mandos en PlayerInput por jugador.
// El jugador 1 usa teclado o táctil; los demás, un mando cada uno.
import { emptyInput, type PlayerInput } from '../sim/types';
import { GamepadInput, PAD } from './gamepad';
import { KeyboardInput } from './keyboard';
import { TouchControls } from './touch';

export type Slot = { type: 'kbtouch' } | { type: 'pad'; index: number };

export class InputManager {
  readonly keyboard = new KeyboardInput();
  readonly pads = new GamepadInput();
  readonly touch = new TouchControls();

  /** Llamar al principio de cada fotograma. */
  poll(): void {
    this.pads.poll();
  }

  /** Limpia las pulsaciones ya consumidas por la simulación. */
  clearPressed(): void {
    this.keyboard.clearPressed();
    this.pads.clearPressed();
    this.touch.clearPressed();
  }

  read(slot: Slot): PlayerInput {
    const inp = emptyInput();
    if (slot.type === 'kbtouch') {
      const k = this.keyboard;
      const t = this.touch;
      const ka = k.axis();
      const ta = t.axis();
      inp.mx = ka.x || ta.x;
      inp.my = ka.y || ta.y;
      inp.attack = k.wasPressed('KeyJ') || t.wasPressed('attack');
      inp.heavy = k.wasPressed('KeyK') || t.wasPressed('heavy');
      inp.roll = k.wasPressed('Space') || t.wasPressed('roll');
      inp.special = k.wasPressed('KeyL') || t.wasPressed('special');
      inp.revive = k.isDown('KeyE') || t.isDown('revive');
    } else {
      const p = this.pads;
      const a = p.axis(slot.index);
      inp.mx = a.x;
      inp.my = a.y;
      inp.attack = p.wasPressed(slot.index, PAD.A);
      inp.heavy = p.wasPressed(slot.index, PAD.X);
      inp.roll = p.wasPressed(slot.index, PAD.B);
      inp.special = p.wasPressed(slot.index, PAD.Y);
      inp.revive = p.isDown(slot.index, PAD.RB);
    }
    return inp;
  }

  /** ¿El jugador 1 confirma? (Enter, J, Espacio). */
  p1Confirm(): boolean {
    return this.keyboard.wasPressed('Enter', 'KeyJ', 'NumpadEnter');
  }
}
