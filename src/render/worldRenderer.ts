// Dibuja la simulación con sprites pixelados. Solo lee el estado; nunca lo cambia.
// Los objetos de los enemigos se reutilizan (no se crean ni destruyen durante la partida).
import * as Phaser from 'phaser';
import { ENTRIES } from '../config/world';
import { footRect, hurtRect } from '../sim/geom';
import { diagonalsOpen } from '../sim/rules/rounds';
import { heroSpeed } from '../sim/rules/stats';
import type { Simulation } from '../sim/simulation';
import type { Enemy, Player, SimEvent } from '../sim/types';
import { type Sheet, sheetFor, walkFrame } from './textures';
import { HD, TEXT_RES } from './view';

/**
 * Reparto de los fotogramas de cada ataque de la hoja entre las fases de la simulación
 * (preparación y golpe activo; el resto es recuperación), para que el impacto dibujado coincida con la caja de ataque.
 */
const ATTACK_SPLIT: Record<string, [number, number]> = {
  attack1: [1 / 3, 1 / 3],
  attack2: [1 / 3, 1 / 3],
  heavy: [1 / 2, 1 / 4],
};

const COLORS = {
  ground: 0x22252b,
  grid: 0x2a2e35,
  screenLine: 0x30343c,
  obstacle: 0x3b3e48,
  obstacleTop: 0x4c505c,
  zone: 0xdfe6f0,
  shadow: 0x000000,
};

interface PlayerView {
  shadow: Phaser.GameObjects.Ellipse;
  body: Phaser.GameObjects.Image;
  weapon: Phaser.GameObjects.Image;
  shield: Phaser.GameObjects.Image | null;
  tag: Phaser.GameObjects.Text;
  side: number;
  /** Hoja de sprites ilustrada; si existe, sustituye al cuerpo y al arma procedurales. */
  sheet: Sheet | null;
}

interface EnemyView {
  body: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  lastX: number;
  side: number;
  kind: string;
}


export class WorldRenderer {
  private players: PlayerView[] = [];
  private enemies: EnemyView[] = [];
  private fx: Phaser.GameObjects.Graphics;
  private debug: Phaser.GameObjects.Graphics;
  private entryMarks: { id: string; g: Phaser.GameObjects.Triangle }[] = [];
  private gore: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private hitFx: Phaser.GameObjects.Particles.ParticleEmitter;
  private enemySheets: Record<string, Sheet | null>;

  constructor(private scene: Phaser.Scene, private sim: Simulation) {
    const W = sim.cfg.world;
    this.enemySheets = { slow: sheetFor(scene, 'slow'), medium: sheetFor(scene, 'medium') };
    const floor = scene.add.graphics().setDepth(-100);
    floor.fillStyle(COLORS.ground).fillRect(0, 0, W.width, W.height);
    floor.lineStyle(1, COLORS.grid, 1);
    for (let x = 0; x <= W.width; x += 30) floor.lineBetween(x, 0, x, W.height);
    for (let y = 0; y <= W.height; y += 30) floor.lineBetween(0, y, W.width, y);
    floor.lineStyle(1, COLORS.screenLine, 1);
    for (let x = 480; x < W.width; x += 480) floor.lineBetween(x, 0, x, W.height);
    for (let y = 270; y < W.height; y += 270) floor.lineBetween(0, y, W.width, y);
    const z = sim.centerZone;
    floor.lineStyle(1, COLORS.zone, 0.8).strokeRect(z.x + 0.5, z.y + 0.5, z.w - 1, z.h - 1);

    for (const o of sim.obstacles) {
      // Bloques: huella oscura con un borde superior más claro (sugerencia de altura en 3/4).
      scene.add.rectangle(o.x, o.y, o.w, o.h, COLORS.obstacle).setOrigin(0, 0).setDepth(o.y + o.h);
      scene.add.rectangle(o.x, o.y, o.w, 4, COLORS.obstacleTop).setOrigin(0, 0).setDepth(o.y + o.h);
    }

    // Marcas de entrada de enemigos.
    for (const [id, e] of Object.entries(ENTRIES)) {
      const ang = Math.atan2(405 - e.y, 720 - e.x);
      const g = scene.add.triangle(e.x, e.y, 0, -4, 0, 4, 8, 0, 0xffffff, 0.5).setRotation(ang).setDepth(-50);
      this.entryMarks.push({ id, g });
    }

    sim.players.forEach((p) => {
      this.players.push({
        // Anillo del color del personaje bajo los pies: así se encuentra uno mismo dentro de la horda.
        shadow: scene.add.ellipse(0, 0, 16, 6, COLORS.shadow, 0.35).setStrokeStyle(1, sim.cfg.characters[p.char].color, 1).setDepth(-10),
        body: scene.add.image(0, 0, `hero-${p.char}-idle`).setOrigin(0.5, 1),
        weapon: scene.add.image(0, 0, `weapon-${p.char}`).setOrigin(0.5, 1),
        shield: p.char === 'mordaz' ? scene.add.image(0, 0, 'shield') : null,
        tag: scene.add.text(0, 0, `P${p.id + 1}`, { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: TEXT_RES })
          .setOrigin(0.5, 1),
        side: 1,
        sheet: sheetFor(scene, p.char),
      });
    });

    // Partículas: restos de zombi, chispas de robot y destellos de golpe.
    const base = { lifespan: { min: 220, max: 520 }, scale: { start: 1, end: 0 }, emitting: false };
    this.gore = scene.add.particles(0, 0, 'px', {
      ...base, speed: { min: 25, max: 90 }, angle: { min: 180, max: 360 }, gravityY: 260,
      tint: [0x5a7048, 0x7f9a6a, 0x8a1c1c, 0x5a4a3a],
    }).setDepth(99000);
    this.sparks = scene.add.particles(0, 0, 'px', {
      ...base, speed: { min: 40, max: 130 }, angle: { min: 0, max: 360 }, gravityY: 160,
      tint: [0xffe080, 0xffffff, 0x9aa2ae, 0xff6a2a],
    }).setDepth(99000);
    this.hitFx = scene.add.particles(0, 0, 'px', {
      lifespan: 140, speed: { min: 30, max: 70 }, scale: { start: 0.5, end: 0 }, emitting: false, tint: 0xffffff,
    }).setDepth(99001);

    this.fx = scene.add.graphics().setDepth(100000);
    this.debug = scene.add.graphics().setDepth(100001);
  }

  /** Efectos visuales de los eventos de la simulación. */
  onEvent(ev: SimEvent): void {
    if (ev.type === 'kill') {
      if (ev.kind === 'slow') this.gore.explode(12, ev.x, ev.y - 8);
      else this.sparks.explode(14, ev.x, ev.y - 8);
    } else if (ev.type === 'hit') {
      this.hitFx.explode(ev.heavy ? 8 : 4, ev.x, ev.y);
    }
  }

  draw(showDebug: boolean): void {
    const sim = this.sim;
    const t = sim.time;

    // Entradas: las diagonales solo se ven abiertas cuando toca.
    const diag = diagonalsOpen(sim.round, sim.cfg.rounds);
    for (const m of this.entryMarks) {
      const isDiag = ENTRIES[m.id as keyof typeof ENTRIES].diagonal;
      m.g.setAlpha(isDiag ? (diag ? 0.6 : 0.12) : 0.6);
    }

    // Enemigos (objetos reutilizados)
    while (this.enemies.length < sim.enemies.length) {
      this.enemies.push({
        body: this.scene.add.image(0, 0, 'slow-idle').setOrigin(0.5, 1).setVisible(false),
        shadow: this.scene.add.ellipse(0, 0, 12, 4, COLORS.shadow, 0.3).setDepth(-10).setVisible(false),
        lastX: 0,
        side: 1,
        kind: '',
      });
    }
    for (let i = 0; i < this.enemies.length; i++) this.drawEnemy(this.enemies[i], sim.enemies[i], t);

    // Héroes
    sim.players.forEach((p, i) => this.drawPlayer(this.players[i], p, t));

    // Efectos: destello de la caja de ataque activa y barras de reanimación y desangrado.
    const g = this.fx;
    g.clear();
    for (const p of sim.players) {
      if ((p.action === 'attack' || p.action === 'heavy') && p.state === 'alive') {
        const a = p.action === 'attack' ? sim.cfg.combat.attack : sim.cfg.combat.heavy;
        if (p.actionTime >= a.windup && p.actionTime < a.windup + a.active) {
          const b = sim.attackBoxOf(p);
          g.fillStyle(p.action === 'heavy' ? 0xffb040 : 0xffffff, 0.16).fillRect(b.x, b.y, b.w, b.h);
        }
      }
      if (p.state === 'downed') {
        const bw = 20;
        const x = Math.round(p.x - bw / 2);
        const y = Math.round(p.y - 22);
        const frac = sim.solo ? 1 - p.autoReviveTimer / sim.cfg.downed.autoReviveDelay : p.bleedout / sim.cfg.downed.bleedout;
        g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, bw + 2, 4);
        g.fillStyle(0xc0303a, 1).fillRect(x, y, Math.max(0, bw * frac), 2);
        if (p.reviveProgress > 0) {
          g.fillStyle(0x80ff9a, 1).fillRect(x, y + 3, bw * Math.min(1, p.reviveProgress / sim.cfg.downed.reviveTime), 2);
        }
      }
    }

    this.drawDebug(showDebug);
  }

  private drawEnemy(v: EnemyView, e: Enemy | undefined, t: number): void {
    if (!e || !e.active) {
      if (v.body.visible) { v.body.setVisible(false); v.shadow.setVisible(false); }
      return;
    }
    const x = Math.round(e.x);
    const y = Math.round(e.y);
    if (!v.body.visible) v.lastX = e.x;
    v.body.setVisible(true);
    v.shadow.setVisible(true).setPosition(x, y);
    // Mira hacia donde avanza (con un pequeño margen para no parpadear).
    if (e.x - v.lastX > 0.05) v.side = 1;
    else if (e.x - v.lastX < -0.05) v.side = -1;
    v.lastX = e.x;
    const sheet = this.enemySheets[e.kind];
    if (sheet) {
      const anim = e.hitstun > 0 && sheet.has('hurt') ? 'hurt' : 'walk';
      const fps = anim === 'hurt' ? 14 : e.kind === 'slow' ? 7 : 12;
      sheet.apply(v.body, anim, Math.floor((t + e.id * 0.37) * fps));
      if (v.kind !== e.kind) { v.body.setScale(HD); v.kind = e.kind; }
    } else {
      const fps = e.kind === 'slow' ? 5 : 11;
      const frame = e.hitstun > 0 ? 'idle' : walkFrame(t + e.id * 0.37, fps);
      v.body.setTexture(`${e.kind}-${frame}`).setOrigin(0.5, 1);
      if (v.kind !== e.kind) { v.body.setScale(1); v.kind = e.kind; }
    }
    v.body.setFlipX(v.side < 0);
    v.body.setPosition(x, y).setDepth(e.y);
    if (e.flash > 0) v.body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else v.body.clearTint();
  }

  private drawPlayer(v: PlayerView, p: Player, t: number): void {
    const cfg = this.sim.cfg;
    const visible = p.state !== 'dead';
    v.body.setVisible(visible);
    v.shadow.setVisible(visible);
    v.tag.setVisible(visible && this.sim.players.length > 1);
    const armed = visible && p.state === 'alive' && p.action !== 'roll' && !v.sheet;
    v.weapon.setVisible(armed);
    v.shield?.setVisible(armed);
    if (!visible) return;

    const x = Math.round(p.x);
    const y = Math.round(p.y);
    v.shadow.setPosition(x, y);
    if (p.fx > 0.01) v.side = 1;
    else if (p.fx < -0.01) v.side = -1;
    const side = v.side;
    v.body.setFlipX(side < 0);

    const sheet = v.sheet;
    v.body.setScale(sheet ? HD : 1);
    const blink = p.iframes > 0 ? (Math.floor(t * 20) % 2 ? 0.45 : 1) : 1;

    if (p.state === 'downed') {
      if (sheet?.has('downed')) {
        // Animación de caer que se queda en el último fotograma (tumbado).
        sheet.apply(v.body, 'downed', sheet.frames('downed') - 1);
        v.body.setAngle(0).setPosition(x, y);
      } else {
        // Sin animación propia: el sprite de reposo, girado.
        this.setIdleTexture(v, p);
        v.body.setOrigin(0.5, 0.5).setAngle(90 * side).setPosition(x, y - 4);
      }
      v.body.setDepth(y).setAlpha(0.6 + 0.3 * Math.sin(t * 6)).clearTint();
      v.tag.setPosition(x, y - 14).setDepth(y + 1);
      return;
    }

    if (p.action === 'roll' && sheet?.has('roll')) {
      const k = p.actionTime / cfg.combat.roll.duration;
      sheet.apply(v.body, 'roll', Math.min(sheet.frames('roll') - 1, Math.floor(k * sheet.frames('roll'))));
      v.body.setAngle(0).setPosition(x, y).setAlpha(1);
    } else if (p.action === 'roll') {
      // Voltereta: el sprite gira sobre su centro.
      const k = p.actionTime / cfg.combat.roll.duration;
      this.setIdleTexture(v, p);
      v.body.setOrigin(0.5, 0.5).setAngle(k * 360 * side);
      v.body.setPosition(x, y - 9).setAlpha(0.85);
    } else if (sheet) {
      this.drawSheetBody(sheet, v, p, t);
      v.body.setPosition(x, y).setAngle(0).setAlpha(blink);
    } else {
      const fps = 4 + heroSpeed(cfg.characters[p.char], cfg.statScale) / 16;
      const frame = p.moving ? walkFrame(t, fps) : 'idle';
      v.body.setTexture(`hero-${p.char}-${frame}`).setOrigin(0.5, 1).setAngle(0);
      v.body.setPosition(x, y);
      // Parpadeo mientras es invulnerable.
      v.body.setAlpha(blink);
    }
    v.body.setDepth(y);

    // Color: blanco al recibir daño (si no hay animación propia), verde con veneno, rojo con sangrado.
    if (p.hurtTimer > 0 && !sheet?.has('hurt')) v.body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (p.status.poison > 0) v.body.setTint(0x9cff9c).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (p.status.bleed > 0) v.body.setTint(0xff9c9c).setTintMode(Phaser.TintModes.MULTIPLY);
    else v.body.clearTint();

    // Arma: en la mano delantera; gira hacia atrás al preparar y barre al golpear.
    const behind = p.fy < -0.01 && Math.abs(p.fx) < 0.01;
    let ang = 30;
    if (p.action === 'attack' || p.action === 'heavy') {
      const a = p.action === 'attack' ? cfg.combat.attack : cfg.combat.heavy;
      const back = p.action === 'heavy' ? -110 : p.comboStep === 2 ? 150 : -60;
      const end = p.action === 'heavy' ? 160 : p.comboStep === 2 ? -30 : 125;
      if (p.actionTime < a.windup) ang = Phaser.Math.Linear(30, back, p.actionTime / a.windup);
      else if (p.actionTime < a.windup + a.active) ang = Phaser.Math.Linear(back, end, (p.actionTime - a.windup) / a.active);
      else ang = Phaser.Math.Linear(end, 30, Math.min(1, (p.actionTime - a.windup - a.active) / a.recovery));
    }
    v.weapon.setPosition(x + side * 5, y - 9).setAngle(ang * side).setFlipX(side < 0);
    v.weapon.setDepth(behind ? y - 0.5 : y + 0.5);
    if (v.shield) v.shield.setPosition(x - side * 5, y - 10).setDepth(behind ? y + 0.5 : y + 0.4);
    v.tag.setPosition(x, y - (sheet ? 34 : 25)).setDepth(y + 1);
  }

  private setIdleTexture(v: PlayerView, p: Player): void {
    if (v.sheet) v.sheet.apply(v.body, 'idle', 0);
    else v.body.setTexture(`hero-${p.char}-idle`);
  }

  /** Fotograma de la hoja según la acción: ataques ligados al tiempo de la acción; reposo y andar en bucle. */
  private drawSheetBody(sheet: Sheet, v: PlayerView, p: Player, t: number): void {
    const cfg = this.sim.cfg;
    if (p.action === 'attack' || p.action === 'heavy') {
      const a = p.action === 'heavy' ? cfg.combat.heavy : cfg.combat.attack;
      let anim = p.action === 'heavy' ? 'heavy' : p.comboStep === 2 ? 'attack2' : 'attack1';
      if (!sheet.has(anim)) anim = sheet.has('attack1') ? 'attack1' : 'idle';
      const n = sheet.frames(anim);
      const [fw, fa] = ATTACK_SPLIT[anim] ?? [1 / 3, 1 / 3];
      const nw = Math.max(1, Math.round(n * fw));
      const na = Math.max(1, Math.round(n * fa));
      const nr = Math.max(1, n - nw - na);
      const at = p.actionTime;
      let frame: number;
      if (at < a.windup) frame = Math.floor((at / a.windup) * nw);
      else if (at < a.windup + a.active) frame = nw + Math.floor(((at - a.windup) / a.active) * na);
      else frame = nw + na + Math.floor(Math.min(0.999, (at - a.windup - a.active) / a.recovery) * nr);
      sheet.apply(v.body, anim, Math.min(n - 1, frame));
    } else if (p.hurtTimer > 0 && sheet.has('hurt')) {
      const n = sheet.frames('hurt');
      sheet.apply(v.body, 'hurt', Math.min(n - 1, Math.floor((1 - p.hurtTimer / 0.15) * n)));
    } else if (p.moving) {
      sheet.apply(v.body, 'walk', Math.floor(t * (4 + heroSpeed(cfg.characters[p.char], cfg.statScale) / 12)));
    } else {
      sheet.apply(v.body, 'idle', Math.floor(t * 7));
    }
  }

  private drawDebug(show: boolean): void {
    const g = this.debug;
    g.clear();
    if (!show) return;
    const sim = this.sim;
    const cfg = sim.cfg;
    if (cfg.debug.showFlowField) {
      const f = sim.flow;
      g.lineStyle(1, 0x4060ff, 0.35);
      for (let cy = 0; cy < f.rows; cy++) {
        for (let cx = 0; cx < f.cols; cx++) {
          const i = cy * f.cols + cx;
          const x = cx * f.cell + f.cell / 2;
          const y = cy * f.cell + f.cell / 2;
          if (f.blocked[i]) { g.fillStyle(0xff0000, 0.15).fillRect(cx * f.cell, cy * f.cell, f.cell, f.cell); continue; }
          g.lineBetween(x, y, x + f.dir[i * 2] * 6, y + f.dir[i * 2 + 1] * 6);
        }
      }
    }
    // Cajas de pies (cian) y de recibir golpes (magenta); ataque activo (amarillo).
    for (const p of sim.players) {
      if (p.state === 'dead') continue;
      const fr = footRect(p.x, p.y, cfg.boxes.heroFoot);
      const hr = hurtRect(p.x, p.y, cfg.boxes.heroHurt);
      g.lineStyle(1, 0x00ffff, 1).strokeRect(fr.x, fr.y, fr.w, fr.h);
      g.lineStyle(1, 0xff00ff, 1).strokeRect(hr.x, hr.y, hr.w, hr.h);
      if (p.action === 'attack' || p.action === 'heavy') {
        const b = sim.attackBoxOf(p);
        g.lineStyle(1, 0xffff00, 1).strokeRect(b.x, b.y, b.w, b.h);
      }
      g.lineStyle(1, 0x80ff9a, 0.5).strokeCircle(p.x, p.y, cfg.downed.reviveRadius);
    }
    for (const e of sim.enemies) {
      if (!e.active) continue;
      const fr = footRect(e.x, e.y, sim.footSize(e.kind));
      const hr = hurtRect(e.x, e.y, sim.hurtSize(e.kind));
      g.lineStyle(1, 0x00ffff, 0.8).strokeRect(fr.x, fr.y, fr.w, fr.h);
      g.lineStyle(1, 0xff00ff, 0.6).strokeRect(hr.x, hr.y, hr.w, hr.h);
    }
    g.lineStyle(1, 0x00ffff, 0.5);
    for (const o of sim.obstacles) g.strokeRect(o.x, o.y, o.w, o.h);
  }
}
