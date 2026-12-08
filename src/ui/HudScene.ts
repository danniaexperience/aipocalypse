// HUD a 480×270 con su propia cámara (no le afecta el zoom del mundo).
import * as Phaser from 'phaser';
import type { Simulation } from '../sim/simulation';
import { HD, setupScreenCamera, TEXT_RES } from '../render/view';

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: TEXT_RES };
const PANEL_W = 76;

export interface HudData {
  sim: Simulation;
  isDebug: () => boolean;
  touch: boolean;
}

export class HudScene extends Phaser.Scene {
  private sim!: Simulation;
  private isDebug!: () => boolean;
  private touch = false;
  private g!: Phaser.GameObjects.Graphics;
  private names: Phaser.GameObjects.Text[] = [];
  private states: Phaser.GameObjects.Text[] = [];
  private roundText!: Phaser.GameObjects.Text;
  private enemiesText!: Phaser.GameObjects.Text;
  private fpsText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private sub!: Phaser.GameObjects.Text;
  private textCache = new Map<Phaser.GameObjects.Text, string>();

  constructor() {
    super('hud');
  }

  init(data: HudData): void {
    this.sim = data.sim;
    this.isDebug = data.isDebug;
    this.touch = data.touch;
    this.names = [];
    this.states = [];
    this.textCache.clear();
  }

  create(): void {
    setupScreenCamera(this);
    this.g = this.add.graphics();
    this.sim.players.forEach((p, i) => {
      const x = 4 + i * (PANEL_W + 2);
      this.add.image(x, 3, `cara-${p.char}`).setOrigin(0, 0).setScale(HD);
      this.names.push(this.add.text(x + 15, 2, this.sim.cfg.characters[p.char].name, FONT));
      this.states.push(this.add.text(x + 9, 21, '', { ...FONT, color: '#ff8080' }));
    });
    this.roundText = this.add.text(476, 3, '', FONT).setOrigin(1, 0);
    this.enemiesText = this.add.text(476, 13, '', { ...FONT, color: '#c8b8e8' }).setOrigin(1, 0);
    this.fpsText = this.add.text(4, 260, '', { ...FONT, color: '#80ff80' }).setOrigin(0, 1);
    this.banner = this.add.text(240, 62, '', { ...FONT, fontSize: '16px', align: 'center', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(0.5);
    this.sub = this.add.text(240, 76, '', { ...FONT, align: 'center', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 0);
  }

  /** Cambia un texto solo si su contenido es distinto (evita regenerar texturas). */
  private set(t: Phaser.GameObjects.Text, s: string): void {
    if (this.textCache.get(t) === s) return;
    this.textCache.set(t, s);
    t.setText(s);
  }

  update(): void {
    const sim = this.sim;
    const cfg = sim.cfg;
    const g = this.g;
    g.clear();

    sim.players.forEach((p, i) => {
      const x = 4 + i * (PANEL_W + 2);
      const c = cfg.characters[p.char];
      g.fillStyle(0x000000, 0.45).fillRect(x - 1, 2, PANEL_W, 27);
      g.fillStyle(c.color).fillRect(x, 15, 12, 1);
      // Vida
      const hpW = PANEL_W - 18;
      g.fillStyle(0x3a1418).fillRect(x + 15, 11, hpW, 3);
      g.fillStyle(p.state === 'alive' ? 0xe04050 : 0x803038).fillRect(x + 15, 11, Math.round((hpW * Math.max(0, p.hp)) / p.maxHp), 3);
      // Estamina: una pastilla por golpe
      const pips = c.staminaMax;
      const pw = Math.min(10, Math.floor((hpW - (pips - 1) * 2) / pips));
      for (let k = 0; k < pips; k++) {
        const fill = Math.max(0, Math.min(1, p.stamina.value - k));
        g.fillStyle(0x2a3a20).fillRect(x + 15 + k * (pw + 2), 16, pw, 2);
        if (fill > 0) g.fillStyle(fill >= 1 ? 0xd8f060 : 0x809040).fillRect(x + 15 + k * (pw + 2), 16, Math.round(pw * fill), 2);
      }
      let st = '';
      if (p.state === 'downed') st = sim.solo && p.autoRevives > 0 ? 'CAÍDO' : `CAÍDO ${Math.ceil(p.bleedout)}s`;
      else if (p.state === 'dead') st = 'FUERA';
      else {
        const parts: string[] = [];
        if (p.status.bleed > 0) parts.push(`SANG ${Math.ceil(p.status.bleed)}`);
        if (p.status.poison > 0) parts.push(`VEN ${Math.ceil(p.status.poison)}`);
        st = parts.join(' ');
      }
      this.set(this.states[i], st);
      this.states[i].setColor(p.status.poison > 0 && p.status.bleed <= 0 ? '#90f090' : '#ff8080');
      this.states[i].setX(x + 1).setY(18);
    });

    // Ronda, tiempo y enemigos
    const secs = Math.max(0, Math.ceil(sim.timeLeft));
    const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const final = sim.round >= cfg.rounds.count ? ' FINAL' : '';
    this.set(this.roundText, sim.phase === 'combat' ? `RONDA ${sim.round}/${cfg.rounds.count}${final}  ${clock}` : `RONDA ${sim.round}/${cfg.rounds.count}`);
    this.set(this.enemiesText, `Enemigos ${sim.activeEnemies}`);

    const debug = this.isDebug();
    this.fpsText.setVisible(debug);
    if (debug) this.set(this.fpsText, `FPS ${Math.round(this.game.loop.actualFps)}  pool ${sim.enemies.length}`);

    // Carteles
    let banner = '';
    let sub = '';
    const restart = this.touch ? 'Toca la pantalla para volver' : 'Pulsa Enter o A para volver';
    if (sim.phase === 'intro') {
      banner = 'RONDA 1';
      sub = `¡Defended el centro!\n${this.bonusLine()}\nEmpieza en ${Math.ceil(sim.timeLeft)}`;
    } else if (sim.phase === 'intermission') {
      banner = `RONDA ${sim.round} SUPERADA`;
      const next = sim.round + 1 >= cfg.rounds.count ? 'OLEADA FINAL' : `Ronda ${sim.round + 1}`;
      sub = `${next} en ${Math.ceil(sim.timeLeft)}\n(la tienda llegará en la fase 2c)`;
    } else if (sim.phase === 'won') {
      banner = '¡VICTORIA!';
      sub = `Sobrevivisteis a las ${cfg.rounds.count} rondas · ${sim.kills} enemigos\n${restart}`;
    } else if (sim.phase === 'lost') {
      banner = 'DERROTA';
      sub = `Caísteis en la ronda ${sim.round} · ${sim.kills} enemigos\n${restart}`;
    }
    this.set(this.banner, banner);
    this.set(this.sub, sub);
    if (banner) g.fillStyle(0x000000, 0.45).fillRect(0, 50, 480, 64);
  }

  private bonusLine(): string {
    const b = this.sim.bonuses;
    const parts: string[] = [];
    if (b.bonusHp) parts.push(`+${b.bonusHp} vida`);
    if (b.goldMult > 1) parts.push(`+${Math.round((b.goldMult - 1) * 100)}% oro`);
    if (b.energyMult > 1) parts.push(`+${Math.round((b.energyMult - 1) * 100)}% energía`);
    if (b.extraRoundHeal) parts.push(`+${Math.round(b.extraRoundHeal * 100)}% cura entre rondas`);
    return parts.length ? `Bonos de grupo: ${parts.join(' · ')}` : '';
  }
}
