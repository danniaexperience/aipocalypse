// Partida: une entrada → simulación (paso fijo de 1/60 s) → dibujo 3D, sonido, cámara y HUD.
// La simulación no sabe nada de Three.js: aquí solo se lee su estado y sus eventos.
import * as THREE from 'three';
import { app } from './app';
import { sfx } from './audio/sfx';
import { GRAPHICS } from './config/graphics';
import type { Slot } from './input';
import { PAD } from './input/gamepad';
import { DebugDraw } from './render/debug3d';
import { EntityRenderer } from './render/entities';
import type { Stage } from './render/stage';
import type { World3D } from './render/world3d';
import { diagonalsOpen } from './sim/rules/rounds';
import type { Simulation } from './sim/simulation';
import type { Phase } from './sim/types';
import { Hud } from './ui/hud';

const STEP = 1 / 60;

export class Game {
  private entities: EntityRenderer;
  private debug = new DebugDraw();
  private hud: Hud;
  private acc = 0;
  private time = 0;
  private endTimer = 0;
  private lastPhase: Phase = 'intro';
  private focus = new THREE.Vector3();
  private focusTarget = new THREE.Vector3();
  private dist = 0;
  private exiting = false;

  constructor(
    private stage: Stage,
    readonly sim: Simulation,
    private world: World3D,
    private slots: Slot[],
    uiHost: HTMLElement,
    private onExit: () => void,
  ) {
    this.entities = new EntityRenderer(sim, stage, stage.canvas.parentElement!);
    stage.scene.add(this.entities.group, this.debug.lines);
    this.hud = new Hud(uiHost, sim, app.input.touch.enabled, () => this.exit());
    app.input.touch.setVisible(true);
    app.sim = sim;
    this.targetFocus();
    this.focus.copy(this.focusTarget);
    this.dist = this.baseDistance() * (sim.solo ? GRAPHICS.soloZoom : 1);
  }

  private exit(): void {
    if (this.exiting || (this.sim.phase !== 'won' && this.sim.phase !== 'lost') || this.endTimer < 1) return;
    this.exiting = true;
    this.onExit();
  }

  update(dt: number): void {
    const input = app.input;
    const sim = this.sim;
    this.time += dt;

    // Fin de partida: volver a la selección (se mira antes de consumir las pulsaciones).
    if (sim.phase === 'won' || sim.phase === 'lost') {
      this.endTimer += dt;
      const pads = input.pads.connected().some((i) => input.pads.wasPressed(i, PAD.A) || input.pads.wasPressed(i, PAD.START));
      if (this.endTimer > 1 && (input.p1Confirm() || pads)) this.exit();
    }

    this.acc += Math.min(dt, 0.1);
    let first = true;
    while (this.acc >= STEP) {
      const inputs = this.slots.map((s) => input.read(s));
      sim.step(STEP, inputs);
      // Las pulsaciones se consumen en el primer paso del fotograma.
      if (first) { input.clearPressed(); first = false; }
      this.acc -= STEP;
    }
    input.touch.setReviveVisible(sim.players[0].canRevive);

    // Eventos de la simulación → sonido, partículas y temblor de cámara.
    for (const ev of sim.events) {
      this.entities.onEvent(ev);
      switch (ev.type) {
        case 'swing': sfx.play(ev.heavy ? 'heavySwing' : 'swing'); break;
        case 'roll': sfx.play('roll'); break;
        case 'hit': sfx.play(ev.heavy ? 'heavyHit' : 'hit'); break;
        case 'kill': sfx.play(ev.kind === 'slow' ? 'zombieDie' : 'robotDie'); break;
        case 'heroHit': sfx.play(ev.status === 'poison' ? 'poison' : ev.status === 'bleed' ? 'bleed' : 'heroHurt'); break;
        case 'down': sfx.play('down'); break;
        case 'revive': sfx.play('revive'); break;
        case 'roundStart': sfx.play('roundStart'); break;
        case 'roundEnd': if (sim.phase !== 'won') sfx.play('roundEnd'); break;
        default: break;
      }
    }
    sim.events.length = 0;

    // Gemidos de zombi de fondo, más frecuentes cuantos más zombis hay.
    if (sim.phase === 'combat') {
      let zombies = 0;
      for (const e of sim.enemies) if (e.active && e.kind === 'slow') zombies++;
      if (Math.random() < dt * 0.06 * Math.min(30, zombies)) sfx.play('groan');
    }
    if (sim.phase !== this.lastPhase) {
      if (sim.phase === 'won') sfx.play('victory');
      if (sim.phase === 'lost') sfx.play('defeat');
      this.lastPhase = sim.phase;
    }

    this.updateCamera(dt);
    const cfg = sim.cfg;
    const nextRound = sim.phase === 'combat' ? sim.round : Math.min(cfg.rounds.count, sim.phase === 'intro' ? 1 : sim.round + 1);
    this.world.update(dt, this.time, this.focus, diagonalsOpen(nextRound, cfg.rounds));
    this.entities.setEnvironment(this.world.spriteLight, this.world.fogColor, this.world.fogDensity, this.world.fireLights);
    this.entities.update(dt, cfg.debug.showBoxes);
    this.debug.update(sim, cfg.debug.showBoxes, cfg.debug.showFlowField);
    const info = `enemigos ${sim.activeEnemies}/${sim.enemies.length} · píxeles ×${this.stage.pixelRatio.toFixed(2)}`;
    this.hud.update(dt, cfg.debug.showBoxes, info);
  }

  /** Distancia de cámara para ver el encuadre de grupo (algo de margen por la perspectiva). */
  private baseDistance(): number {
    return this.stage.distanceFor(GRAPHICS.viewTilesW, GRAPHICS.viewTilesH) * 1.06;
  }

  private targetFocus(): void {
    const sim = this.sim;
    const T = sim.cfg.world.tile;
    const c = sim.solo ? sim.players[0] : sim.groupCenter;
    this.focusTarget.set(c.x / T, 0.6, c.y / T);
  }

  /** Solo: sigue al jugador 1. En grupo: centro del grupo, acercando si están juntos. */
  private updateCamera(dt: number): void {
    const sim = this.sim;
    const T = sim.cfg.world.tile;
    this.targetFocus();
    this.focus.lerp(this.focusTarget, 1 - Math.exp(-GRAPHICS.followLerp * dt));
    const base = this.baseDistance();
    let want = base * GRAPHICS.soloZoom;
    if (!sim.solo) {
      const ps = sim.players.filter((p) => p.state !== 'dead');
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      const need = this.stage.distanceFor((x1 - x0) / T + 10, (y1 - y0) / T + 7);
      want = Math.min(base, Math.max(base * GRAPHICS.groupCloseZoom, need));
    }
    this.dist += (want - this.dist) * (1 - Math.exp(-3 * dt));
    this.stage.aim(this.focus, this.dist);
  }

  dispose(): void {
    this.entities.dispose();
    this.debug.lines.removeFromParent();
    this.debug.lines.geometry.dispose();
    this.hud.dispose();
    app.input.touch.setVisible(false);
    app.sim = null;
  }
}
