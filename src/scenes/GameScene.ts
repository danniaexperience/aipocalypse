// Escena de partida: une entrada → simulación (paso fijo de 1/60 s) → dibujo y cámara.
import * as Phaser from 'phaser';
import { app } from '../app';
import type { CharacterId } from '../config/characters';
import type { Slot } from '../input';
import { PAD } from '../input/gamepad';
import { WorldRenderer } from '../render/worldRenderer';
import { Simulation } from '../sim/simulation';
import type { Phase } from '../sim/types';
import { sfx } from '../audio/sfx';
import { VIEW } from '../render/view';

const STEP = 1 / 60;
const VIEW_W = VIEW.w;
const VIEW_H = VIEW.h;

export interface GameData {
  chars: CharacterId[];
  slots: Slot[];
}

export class GameScene extends Phaser.Scene {
  private sim!: Simulation;
  private slots: Slot[] = [];
  private view!: WorldRenderer;
  private acc = 0;
  private zoom = 1;
  private endTimer = 0;
  private lastPhase: Phase = 'intro';

  constructor() {
    super('game');
  }

  init(data: GameData): void {
    this.slots = data.slots;
    this.acc = 0;
    this.endTimer = 0;
    this.lastPhase = 'intro';
    this.sim = new Simulation(app.config, data.chars, {
      seed: (Date.now() & 0xffffff) | 1,
      tether: data.chars.length > 1 ? { w: VIEW_W, h: VIEW_H } : null,
    });
    app.sim = this.sim;
  }

  create(): void {
    const W = this.sim.cfg.world;
    this.view = new WorldRenderer(this, this.sim);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W.width, W.height);
    cam.setRoundPixels(true);
    cam.setBackgroundColor('#000000');
    this.zoom = 1;
    cam.setZoom(VIEW.scale);
    this.updateCamera();
    app.input.touch.setVisible(true);
    this.scene.launch('hud', { sim: this.sim, isDebug: () => app.config.debug.showBoxes, touch: app.input.touch.enabled });
    // Tocar la pantalla al terminar vuelve a la selección.
    this.input.on('pointerdown', () => {
      if ((this.sim.phase === 'won' || this.sim.phase === 'lost') && this.endTimer > 1) this.backToSelect();
    });
    this.events.once('shutdown', () => {
      app.sim = null;
      app.input.touch.setVisible(false);
    });
  }

  private backToSelect(): void {
    this.scene.stop('hud');
    this.scene.start('select');
  }

  update(_time: number, deltaMs: number): void {
    const input = app.input;
    input.poll();
    this.acc += Math.min(deltaMs, 100) / 1000;
    let first = true;
    while (this.acc >= STEP) {
      const inputs = this.slots.map((s) => input.read(s));
      this.sim.step(STEP, inputs);
      // Las pulsaciones se consumen en el primer paso del fotograma.
      if (first) { input.clearPressed(); first = false; }
      this.acc -= STEP;
    }

    const p1 = this.sim.players[0];
    input.touch.setReviveVisible(p1.canRevive);

    // Eventos de la simulación → sonido, partículas y temblor de cámara.
    for (const ev of this.sim.events) {
      this.view.onEvent(ev);
      switch (ev.type) {
        case 'swing': sfx.play(ev.heavy ? 'heavySwing' : 'swing'); break;
        case 'roll': sfx.play('roll'); break;
        case 'hit': sfx.play(ev.heavy ? 'heavyHit' : 'hit'); break;
        case 'kill': sfx.play(ev.kind === 'slow' ? 'zombieDie' : 'robotDie'); break;
        case 'heroHit':
          this.cameras.main.shake(80, 0.004);
          sfx.play(ev.status === 'poison' ? 'poison' : ev.status === 'bleed' ? 'bleed' : 'heroHurt');
          break;
        case 'down': sfx.play('down'); break;
        case 'revive': sfx.play('revive'); break;
        case 'roundStart': sfx.play('roundStart'); break;
        case 'roundEnd': if (this.sim.phase !== 'won') sfx.play('roundEnd'); break;
        default: break;
      }
    }
    this.sim.events.length = 0;

    // Gemidos de zombi de fondo, más frecuentes cuantos más zombis hay.
    if (this.sim.phase === 'combat') {
      const zombies = Math.min(30, this.sim.enemies.reduce((n, e) => n + (e.active && e.kind === 'slow' ? 1 : 0), 0));
      if (Math.random() < (deltaMs / 1000) * 0.06 * zombies) sfx.play('groan');
    }

    if (this.sim.phase !== this.lastPhase) {
      if (this.sim.phase === 'won') sfx.play('victory');
      if (this.sim.phase === 'lost') sfx.play('defeat');
      this.lastPhase = this.sim.phase;
    }

    if (this.sim.phase === 'won' || this.sim.phase === 'lost') {
      this.endTimer += deltaMs / 1000;
      const pads = input.pads.connected().some((i) => input.pads.wasPressed(i, PAD.A) || input.pads.wasPressed(i, PAD.START));
      if (this.endTimer > 1 && (input.p1Confirm() || pads)) this.backToSelect();
    }

    this.updateCamera();
    this.view.draw(app.config.debug.showBoxes);
  }

  /** Solo: sigue al jugador 1. En local: centro del grupo con zoom entero (1 o 2). */
  private updateCamera(): void {
    const cam = this.cameras.main;
    const sim = this.sim;
    if (sim.players.length === 1) {
      if (cam.zoom !== VIEW.scale) cam.setZoom(VIEW.scale);
      cam.centerOn(Math.round(sim.players[0].x), Math.round(sim.players[0].y - 10));
      return;
    }
    const ps = sim.players.filter((p) => p.state !== 'dead');
    const xs = ps.map((p) => p.x);
    const ys = ps.map((p) => p.y);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const c = sim.cfg.camera;
    // Histéresis para no alternar de zoom constantemente.
    if (this.zoom === 1 && spanX < c.zoom2MaxSpanX * 0.8 && spanY < c.zoom2MaxSpanY * 0.8) this.zoom = 2;
    else if (this.zoom === 2 && (spanX > c.zoom2MaxSpanX || spanY > c.zoom2MaxSpanY)) this.zoom = 1;
    if (cam.zoom !== this.zoom * VIEW.scale) cam.setZoom(this.zoom * VIEW.scale);
    cam.centerOn(Math.round(sim.groupCenter.x), Math.round(sim.groupCenter.y));
  }
}
