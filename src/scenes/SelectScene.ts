// Pantalla simple de selección de personaje. El jugador 1 usa teclado o táctil;
// los demás se unen pulsando A en un mando. No se puede repetir personaje.
import * as Phaser from 'phaser';
import { app } from '../app';
import { CHARACTER_ORDER, type CharacterId } from '../config/characters';
import { PAD } from '../input/gamepad';
import type { Slot } from '../input';

interface Seat {
  slot: Slot;
  cursor: number;
  confirmed: boolean;
  /** Para mover el cursor con el stick: solo al cruzar el umbral. */
  lastAxis: number;
}

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff' };
const CARD_W = 100;
const CARD_H = 124;

export class SelectScene extends Phaser.Scene {
  private seats: Seat[] = [];
  private g!: Phaser.GameObjects.Graphics;
  private tags: Phaser.GameObjects.Text[] = [];
  private help!: Phaser.GameObjects.Text;
  private startBtn!: Phaser.GameObjects.Text;

  constructor() {
    super('select');
  }

  create(): void {
    this.seats = [{ slot: { type: 'kbtouch' }, cursor: 0, confirmed: false, lastAxis: 0 }];
    app.input.touch.setVisible(false);
    this.cameras.main.setBackgroundColor('#14161a');
    this.add.text(240, 14, 'AIPOCALYPSE', { ...FONT, fontSize: '16px', color: '#ffe080' }).setOrigin(0.5, 0);
    this.add.text(240, 34, 'Elige personaje · blocking fase 2a', { ...FONT, color: '#9aa0aa' }).setOrigin(0.5, 0);
    this.g = this.add.graphics();

    CHARACTER_ORDER.forEach((id, i) => {
      const c = app.config.characters[id];
      const x = this.cardX(i);
      const y = 58;
      this.add.rectangle(x + CARD_W / 2, y + 62, 18, 30, c.color).setOrigin(0.5, 1);
      this.add.text(x + CARD_W / 2, y + 6, c.name.toUpperCase(), { ...FONT, color: '#ffffff' }).setOrigin(0.5, 0);
      const stats = [
        ['Fuerza', c.strength], ['Velocidad', c.speed], ['Vida', c.hp], ['Golpes', c.staminaMax],
      ] as const;
      stats.forEach(([label, v], k) => {
        this.add.text(x + 6, y + 70 + k * 12, label, { ...FONT, color: '#b0b6c0' });
        this.add.text(x + CARD_W - 6, y + 70 + k * 12, String(v), FONT).setOrigin(1, 0);
      });
      // Tocar o pulsar una ficha la elige para el jugador 1.
      const hit = this.add.zone(x, y, CARD_W, CARD_H).setOrigin(0, 0).setInteractive();
      hit.on('pointerdown', () => {
        const s = this.seats[0];
        s.cursor = i;
        if (!this.takenBy(i, s)) s.confirmed = true;
      });
    });

    for (let i = 0; i < 4; i++) this.tags.push(this.add.text(0, 0, `P${i + 1}`, { ...FONT, color: '#000000', backgroundColor: '#ffffff' }).setVisible(false));

    this.help = this.add.text(240, 192, '', { ...FONT, align: 'center', color: '#c0c6d0' }).setOrigin(0.5, 0);
    this.startBtn = this.add.text(240, 238, '  EMPEZAR  ', { ...FONT, fontSize: '16px', color: '#000000', backgroundColor: '#ffe080' })
      .setOrigin(0.5, 0).setInteractive().setVisible(false);
    this.startBtn.on('pointerdown', () => this.start());
  }

  private cardX(i: number): number {
    return 240 - (CARD_W * 4 + 12 * 3) / 2 + i * (CARD_W + 12);
  }

  private takenBy(index: number, except: Seat): Seat | undefined {
    return this.seats.find((s) => s !== except && s.confirmed && s.cursor === index);
  }

  private move(s: Seat, dir: number): void {
    if (s.confirmed || dir === 0) return;
    s.cursor = (s.cursor + dir + 4) % 4;
  }

  private confirm(s: Seat): void {
    if (!s.confirmed && !this.takenBy(s.cursor, s)) s.confirmed = true;
  }

  private allReady(): boolean {
    return this.seats.every((s) => s.confirmed);
  }

  private start(): void {
    if (!this.allReady()) return;
    const chars: CharacterId[] = this.seats.map((s) => CHARACTER_ORDER[s.cursor]);
    const slots = this.seats.map((s) => s.slot);
    this.scene.start('game', { chars, slots });
  }

  update(): void {
    const input = app.input;
    input.poll();
    const k = input.keyboard;

    // Jugador 1: teclado
    const p1 = this.seats[0];
    if (k.wasPressed('KeyA', 'ArrowLeft')) this.move(p1, -1);
    if (k.wasPressed('KeyD', 'ArrowRight')) this.move(p1, 1);
    if (k.wasPressed('KeyK', 'Escape', 'Backspace')) p1.confirmed = false;
    if (input.p1Confirm()) {
      if (p1.confirmed && this.allReady()) this.start();
      else this.confirm(p1);
    }

    // Mandos: A para unirse y confirmar, B para cancelar o salir, Start para empezar.
    for (const idx of input.pads.connected()) {
      let seat = this.seats.find((s) => s.slot.type === 'pad' && s.slot.index === idx);
      if (!seat) {
        if (input.pads.wasPressed(idx, PAD.A) && this.seats.length < 4) {
          const free = [0, 1, 2, 3].find((i) => !this.seats.some((s) => s.cursor === i)) ?? 0;
          this.seats.push({ slot: { type: 'pad', index: idx }, cursor: free, confirmed: false, lastAxis: 0 });
        }
        continue;
      }
      const ax = input.pads.axis(idx).x;
      const dir = ax > 0.5 ? 1 : ax < -0.5 ? -1 : 0;
      if (dir !== seat.lastAxis) this.move(seat, dir);
      seat.lastAxis = dir;
      if (input.pads.wasPressed(idx, PAD.A)) this.confirm(seat);
      if (input.pads.wasPressed(idx, PAD.B)) {
        if (seat.confirmed) seat.confirmed = false;
        else this.seats = this.seats.filter((s) => s !== seat);
      }
      if (input.pads.wasPressed(idx, PAD.START) && this.allReady()) this.start();
    }
    input.clearPressed();
    this.drawState();
  }

  private drawState(): void {
    const g = this.g;
    g.clear();
    CHARACTER_ORDER.forEach((id, i) => {
      const x = this.cardX(i);
      const taken = this.seats.find((s) => s.confirmed && s.cursor === i);
      g.fillStyle(0x23262d, 1).fillRect(x, 58, CARD_W, CARD_H);
      g.lineStyle(1, taken ? app.config.characters[id].color : 0x3a3e48, 1).strokeRect(x + 0.5, 58.5, CARD_W - 1, CARD_H - 1);
      if (taken) g.lineStyle(1, 0xffffff, 0.5).strokeRect(x + 2.5, 60.5, CARD_W - 5, CARD_H - 5);
    });
    this.tags.forEach((t) => t.setVisible(false));
    this.seats.forEach((s, n) => {
      const sameBefore = this.seats.slice(0, n).filter((o) => o.cursor === s.cursor).length;
      const t = this.tags[n];
      t.setVisible(true).setText(s.confirmed ? `P${n + 1}✓` : `P${n + 1}`);
      t.setPosition(this.cardX(s.cursor) + 4 + sameBefore * 24, 46);
    });
    const ready = this.allReady();
    const touch = app.input.touch.enabled;
    const lines = [
      touch ? 'Toca una ficha para elegir' : 'P1: A/D o flechas para mover · J o Enter para elegir · K para cambiar',
      'Mando: pulsa A para unirte · B para cancelar o salir',
      ready ? (touch ? '' : 'Todo listo: Enter o Start para empezar') : `Faltan por elegir: ${this.seats.filter((s) => !s.confirmed).length}`,
    ];
    this.help.setText(lines.filter(Boolean).join('\n'));
    this.startBtn.setVisible(ready);
  }
}
