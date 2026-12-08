// Selección de personaje con las fichas pixeladas dentro del marco.
// El jugador 1 usa teclado o táctil; los demás se unen pulsando A en un mando. No se repite personaje.
import * as Phaser from 'phaser';
import { app } from '../app';
import { sfx } from '../audio/sfx';
import { CHARACTER_ORDER, type CharacterId } from '../config/characters';
import { PAD } from '../input/gamepad';
import type { Slot } from '../input';
import { HD, setupScreenCamera, TEXT_RES } from '../render/view';

interface Seat {
  slot: Slot;
  cursor: number;
  confirmed: boolean;
  /** Para mover el cursor con el stick: solo al cruzar el umbral. */
  lastAxis: number;
}

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: TEXT_RES };
const CARD_W = 88;
const CARD_H = 150;
const CARD_Y = 22;
const GAP = 16;
/** Hueco interior del marco donde va el retrato (igual que en scripts/build-assets.mjs). */
const INNER = { x: 10, y: 16 };

export class SelectScene extends Phaser.Scene {
  private seats: Seat[] = [];
  private g!: Phaser.GameObjects.Graphics;
  private portraits: Phaser.GameObjects.Image[] = [];
  private tags: Phaser.GameObjects.Text[] = [];
  private help!: Phaser.GameObjects.Text;
  private startBtn!: Phaser.GameObjects.Text;

  constructor() {
    super('select');
  }

  create(): void {
    this.seats = [{ slot: { type: 'kbtouch' }, cursor: 0, confirmed: false, lastAxis: 0 }];
    this.portraits = [];
    this.tags = [];
    app.input.touch.setVisible(false);
    setupScreenCamera(this);
    this.cameras.main.fadeIn(250);
    this.add.image(240, 135, 'portada-fondo').setScale(HD).setAlpha(0.6);
    this.add.text(240, 4, 'ELIGE PERSONAJE', { ...FONT, fontSize: '16px', color: '#ffe080', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(0.5, 0);
    this.g = this.add.graphics();

    CHARACTER_ORDER.forEach((id, i) => {
      const c = app.config.characters[id];
      const x = this.cardX(i);
      this.portraits.push(this.add.image(x + INNER.x, CARD_Y + INNER.y, `ficha-${id}`).setOrigin(0, 0).setScale(HD));
      this.add.image(x, CARD_Y, 'marco').setOrigin(0, 0).setScale(HD);
      this.add.text(x + CARD_W / 2, CARD_Y + CARD_H + 1, c.name.toUpperCase(), {
        ...FONT, color: '#ffe8b0', stroke: '#000000', strokeThickness: 2,
      }).setOrigin(0.5, 0);
      this.add.text(x + CARD_W / 2, CARD_Y + CARD_H + 11, `F${c.strength} V${c.speed} PV${c.hp} G${c.staminaMax}`, {
        ...FONT, color: '#b0b6c0', stroke: '#000000', strokeThickness: 2,
      }).setOrigin(0.5, 0);
      // Tocar o pulsar una ficha la elige para el jugador 1.
      const hit = this.add.zone(x, CARD_Y, CARD_W, CARD_H).setOrigin(0, 0).setInteractive();
      hit.on('pointerdown', () => {
        const s = this.seats[0];
        s.cursor = i;
        if (!this.takenBy(i, s) && !s.confirmed) { s.confirmed = true; sfx.play('confirm'); }
      });
    });

    for (let i = 0; i < 4; i++) {
      this.tags.push(this.add.text(0, 0, `P${i + 1}`, { ...FONT, color: '#000000', backgroundColor: '#ffe080' }).setVisible(false));
    }

    this.help = this.add.text(240, 198, '', { ...FONT, align: 'center', color: '#d0d6e0', stroke: '#000000', strokeThickness: 2 })
      .setOrigin(0.5, 0);
    this.startBtn = this.add.text(240, 238, '  EMPEZAR  ', { ...FONT, fontSize: '16px', color: '#000000', backgroundColor: '#ffe080' })
      .setOrigin(0.5, 0).setInteractive().setVisible(false);
    this.startBtn.on('pointerdown', () => this.start());
  }

  private cardX(i: number): number {
    return 240 - (CARD_W * 4 + GAP * 3) / 2 + i * (CARD_W + GAP);
  }

  private takenBy(index: number, except: Seat): Seat | undefined {
    return this.seats.find((s) => s !== except && s.confirmed && s.cursor === index);
  }

  private move(s: Seat, dir: number): void {
    if (s.confirmed || dir === 0) return;
    s.cursor = (s.cursor + dir + 4) % 4;
    sfx.play('select');
  }

  private confirm(s: Seat): void {
    if (!s.confirmed && !this.takenBy(s.cursor, s)) {
      s.confirmed = true;
      sfx.play('confirm');
    }
  }

  private allReady(): boolean {
    return this.seats.every((s) => s.confirmed);
  }

  private start(): void {
    if (!this.allReady()) return;
    sfx.play('roundStart');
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
      const seat = this.seats.find((s) => s.slot.type === 'pad' && s.slot.index === idx);
      if (!seat) {
        if (input.pads.wasPressed(idx, PAD.A) && this.seats.length < 4) {
          const free = [0, 1, 2, 3].find((i) => !this.seats.some((s) => s.cursor === i)) ?? 0;
          this.seats.push({ slot: { type: 'pad', index: idx }, cursor: free, confirmed: false, lastAxis: 0 });
          sfx.play('confirm');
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
      const hovered = this.seats.some((s) => !s.confirmed && s.cursor === i);
      // Elegida: brillo de su color. Bajo un cursor: borde claro. Resto: algo apagada.
      if (taken) g.lineStyle(2, app.config.characters[id].color, 1).strokeRect(x - 1, CARD_Y - 1, CARD_W + 2, CARD_H + 2);
      else if (hovered) g.lineStyle(1, 0xffffff, 0.8).strokeRect(x - 0.5, CARD_Y - 0.5, CARD_W + 1, CARD_H + 1);
      this.portraits[i].setAlpha(taken || hovered ? 1 : 0.55);
    });
    this.tags.forEach((t) => t.setVisible(false));
    this.seats.forEach((s, n) => {
      const sameBefore = this.seats.slice(0, n).filter((o) => o.cursor === s.cursor).length;
      const t = this.tags[n];
      t.setVisible(true).setText(s.confirmed ? `P${n + 1}✓` : `P${n + 1}`);
      t.setPosition(this.cardX(s.cursor) + 12 + sameBefore * 22, CARD_Y + 18);
    });
    const ready = this.allReady();
    const touch = app.input.touch.enabled;
    const lines = [
      touch ? 'Toca una ficha para elegir' : 'P1: A/D o flechas · J o Enter para elegir · K para cambiar',
      'Mando: A para unirte · B para cancelar o salir',
      ready ? (touch ? '' : 'Todo listo: Enter o Start para empezar') : `Faltan por elegir: ${this.seats.filter((s) => !s.confirmed).length}`,
    ];
    this.help.setText(lines.filter(Boolean).join('\n'));
    this.startBtn.setVisible(ready);
  }
}
