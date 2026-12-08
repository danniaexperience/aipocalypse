// Dibuja la simulación con formas planas (blocking). Solo lee el estado; nunca lo cambia.
// Los objetos de los enemigos se reutilizan (no se crean ni destruyen durante la partida).
import * as Phaser from 'phaser';
import { ENTRIES } from '../config/world';
import { footRect, hurtRect } from '../sim/geom';
import { diagonalsOpen } from '../sim/rules/rounds';
import type { Simulation } from '../sim/simulation';
import type { Enemy, Player } from '../sim/types';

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
  body: Phaser.GameObjects.Rectangle;
  eye: Phaser.GameObjects.Rectangle;
  tag: Phaser.GameObjects.Text;
}

interface EnemyView {
  body: Phaser.GameObjects.Rectangle;
}

export class WorldRenderer {
  private players: PlayerView[] = [];
  private enemies: EnemyView[] = [];
  private fx: Phaser.GameObjects.Graphics;
  private debug: Phaser.GameObjects.Graphics;
  private entryMarks: { id: string; g: Phaser.GameObjects.Triangle }[] = [];

  constructor(private scene: Phaser.Scene, private sim: Simulation) {
    const W = sim.cfg.world;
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
      const color = sim.cfg.characters[p.char].color;
      this.players.push({
        shadow: scene.add.ellipse(0, 0, 14, 5, COLORS.shadow, 0.35).setDepth(-10),
        body: scene.add.rectangle(0, 0, 12, 20, color).setOrigin(0.5, 1),
        eye: scene.add.rectangle(0, 0, 4, 3, 0xffffff),
        tag: scene.add.text(0, 0, `P${p.id + 1}`, { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' })
          .setOrigin(0.5, 1).setResolution(1),
      });
    });

    this.fx = scene.add.graphics().setDepth(100000);
    this.debug = scene.add.graphics().setDepth(100001);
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
      this.enemies.push({ body: this.scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0.5, 1).setVisible(false) });
    }
    for (let i = 0; i < this.enemies.length; i++) this.drawEnemy(this.enemies[i], sim.enemies[i]);

    // Héroes
    sim.players.forEach((p, i) => this.drawPlayer(this.players[i], p, t));

    // Efectos: caja de ataque activa, barras de reanimación y desangrado.
    const g = this.fx;
    g.clear();
    for (const p of sim.players) {
      if ((p.action === 'attack' || p.action === 'heavy') && p.state === 'alive') {
        const a = p.action === 'attack' ? sim.cfg.combat.attack : sim.cfg.combat.heavy;
        if (p.actionTime >= a.windup && p.actionTime < a.windup + a.active) {
          const b = sim.attackBoxOf(p);
          g.fillStyle(p.action === 'heavy' ? 0xffb040 : 0xffffff, 0.35).fillRect(b.x, b.y, b.w, b.h);
        } else if (p.actionTime < a.windup) {
          const b = sim.attackBoxOf(p);
          g.lineStyle(1, 0xffffff, 0.25).strokeRect(b.x, b.y, b.w, b.h);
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

  private drawEnemy(v: EnemyView, e: Enemy | undefined): void {
    if (!e || !e.active) {
      if (v.body.visible) v.body.setVisible(false);
      return;
    }
    const cfg = this.sim.cfg;
    const big = e.kind === 'slow';
    v.body.setVisible(true);
    const w = big ? 14 : 11;
    if (v.body.width !== w) v.body.setSize(w, big ? 17 : 15);
    v.body.setPosition(Math.round(e.x), Math.round(e.y));
    v.body.setFillStyle(e.flash > 0 ? 0xffffff : cfg.enemies[e.kind].color);
    v.body.setDepth(e.y);
  }

  private drawPlayer(v: PlayerView, p: Player, t: number): void {
    const cfg = this.sim.cfg;
    const color = cfg.characters[p.char].color;
    const visible = p.state !== 'dead';
    v.body.setVisible(visible);
    v.eye.setVisible(visible && p.state === 'alive');
    v.shadow.setVisible(visible);
    v.tag.setVisible(visible && this.sim.players.length > 1);
    if (!visible) return;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    v.shadow.setPosition(x, y);
    if (p.state === 'downed') {
      if (v.body.width !== 20) v.body.setSize(20, 8);
      v.body.setPosition(x, y + 2).setDepth(y);
      v.body.setFillStyle(color).setAlpha(0.6 + 0.3 * Math.sin(t * 6));
      v.tag.setPosition(x, y - 26).setDepth(y + 1);
      return;
    }
    const rolling = p.action === 'roll';
    const bw = rolling ? 14 : 12;
    if (v.body.width !== bw) v.body.setSize(bw, rolling ? 12 : 20);
    v.body.setPosition(x, y).setDepth(y);
    let fill = color;
    if (p.hurtTimer > 0) fill = 0xffffff;
    else if (p.status.poison > 0 && Math.floor(t * 4) % 2 === 0) fill = 0x7fe07f;
    else if (p.status.bleed > 0 && Math.floor(t * 4) % 2 === 0) fill = 0xff5a5a;
    v.body.setFillStyle(fill);
    // Parpadeo mientras es invulnerable.
    v.body.setAlpha(p.iframes > 0 && !rolling ? (Math.floor(t * 20) % 2 ? 0.45 : 1) : rolling ? 0.7 : 1);
    const h = rolling ? 12 : 20;
    v.eye.setPosition(x + p.fx * 5, y - h * 0.7 + p.fy * 3).setDepth(y + 0.5);
    v.tag.setPosition(x, y - h - 2).setDepth(y + 1);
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
