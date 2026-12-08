// Panel de ajustes en vivo (lil-gui). Edita CONFIG directamente: la simulación lo lee en cada paso.
import GUI from 'lil-gui';
import { app } from '../app';
import { CONFIG, cloneConfig, type GameConfig } from '../config';

const LABELS: Record<string, string> = {
  characters: 'Personajes', statScale: 'Escala 1-10 → números', combat: 'Combate', boxes: 'Cajas de colisión',
  enemies: 'Enemigos', enemyAI: 'IA y tope', status: 'Sangrado y veneno', rounds: 'Rondas y escalado',
  downed: 'Caídas y reanimación', groupBonus: 'Bonos de grupo', camera: 'Cámara (atado de grupo)',
  graphics: 'Gráficos 3D', mapGen: 'Escenario (próxima partida)', world: 'Mundo',
};

/** Claves que no se exponen (colores, textos). */
const SKIP = new Set(['color', 'name', 'effect', 'width', 'height', 'flowCell', 'tile', 'tiles']);

function stepFor(v: number): number {
  if (Number.isInteger(v) && Math.abs(v) >= 2) return 1;
  if (Math.abs(v) < 0.1) return 0.001;
  if (Math.abs(v) < 1) return 0.01;
  return 0.05;
}

function addObject(gui: GUI, obj: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(obj)) {
    if (SKIP.has(key)) continue;
    if (typeof value === 'number') {
      const max = value === 0 ? 10 : Math.abs(value) < 0.1 ? 0.1 : Math.abs(value) < 1 ? 1 : Math.max(10, Math.ceil(Math.abs(value) * 4));
      gui.add(obj, key, 0, max, stepFor(value));
    } else if (typeof value === 'boolean') {
      gui.add(obj, key);
    } else if (value && typeof value === 'object') {
      const sub = gui.addFolder(LABELS[key] ?? key);
      sub.close();
      addObject(sub, value as Record<string, unknown>);
    }
  }
}

function deepAssign(target: Record<string, unknown>, src: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) deepAssign(target[k] as Record<string, unknown>, v as Record<string, unknown>);
    else target[k] = v;
  }
}

export class SettingsPanel {
  private gui: GUI;
  private defaults: GameConfig = cloneConfig(CONFIG);
  visible = false;

  constructor() {
    this.gui = new GUI({ title: 'Ajustes en vivo (P)', width: 280 });
    this.gui.domElement.classList.add('settings-panel');
    // lil-gui se coloca solo arriba a la derecha; lo bajamos para no tapar los botones de esquina.
    Object.assign(this.gui.domElement.style, { top: 'calc(env(safe-area-inset-top) + 36px)', right: 'calc(env(safe-area-inset-right) + 6px)' });

    const dbg = this.gui.addFolder('Depuración y acciones');
    dbg.add(CONFIG.debug, 'showBoxes').name('Modo debug (F1)').listen();
    dbg.add(CONFIG.debug, 'showFlowField').name('Ver campo de flujo');
    dbg.add(CONFIG.debug, 'godMode').name('Invulnerable');
    const actions = {
      skip: () => app.sim?.skipRound(),
      slow: () => app.sim?.spawnNow('slow', 10),
      medium: () => app.sim?.spawnNow('medium', 3),
      exportJson: () => this.exportJson(),
      reset: () => this.reset(),
    };
    dbg.add(actions, 'skip').name('Saltar ronda');
    dbg.add(actions, 'slow').name('Generar 10 lentos');
    dbg.add(actions, 'medium').name('Generar 3 medios');
    dbg.add(actions, 'exportJson').name('Exportar valores a JSON');
    dbg.add(actions, 'reset').name('Restaurar valores por defecto');

    for (const key of Object.keys(LABELS)) {
      if (key === 'world') continue;
      const f = this.gui.addFolder(LABELS[key]);
      f.close();
      addObject(f, (CONFIG as unknown as Record<string, Record<string, unknown>>)[key]);
    }
    this.setVisible(false);
  }

  toggle(): void {
    this.setVisible(!this.visible);
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.gui.domElement.style.display = v ? '' : 'none';
  }

  private exportJson(): void {
    const json = JSON.stringify(CONFIG, null, 2);
    navigator.clipboard?.writeText(json).catch(() => undefined);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'aipocalypse-ajustes.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  private reset(): void {
    deepAssign(CONFIG as unknown as Record<string, unknown>, cloneConfig(this.defaults) as unknown as Record<string, unknown>);
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }
}
