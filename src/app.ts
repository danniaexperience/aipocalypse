// Objetos compartidos entre escenas: entrada, panel y estado de depuración.
import { CONFIG } from './config';
import { InputManager } from './input';
import type { Simulation } from './sim/simulation';

export const app = {
  input: null as unknown as InputManager,
  /** Simulación en curso (la usa el panel para sus botones). */
  sim: null as Simulation | null,
  config: CONFIG,
};

export function initApp(): void {
  app.input = new InputManager();
}
