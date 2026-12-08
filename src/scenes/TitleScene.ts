// Portada: primera pantalla del juego. Carga las imágenes, crea el pixel art
// y espera una tecla, un botón del mando o un toque (que además desbloquea el audio).
import * as Phaser from 'phaser';
import { app } from '../app';
import { sfx } from '../audio/sfx';
import { PAD } from '../input/gamepad';
import { createPixelTextures, loadImages } from '../render/textures';
import { HD, setupScreenCamera, TEXT_RES } from '../render/view';

const FONT = { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: TEXT_RES };

export class TitleScene extends Phaser.Scene {
  private prompt!: Phaser.GameObjects.Text;
  private leaving = false;

  constructor() {
    super('title');
  }

  preload(): void {
    setupScreenCamera(this);
    loadImages(this);
    const bar = this.add.rectangle(140, 135, 0, 4, 0xffe080).setOrigin(0, 0.5);
    this.load.on('progress', (v: number) => bar.setSize(200 * v, 4));
  }

  create(): void {
    createPixelTextures(this);
    this.leaving = false;
    app.input.touch.setVisible(false);
    this.add.image(240, 135, 'portada-fondo').setScale(HD);
    this.add.image(240, 135, 'portada').setScale(HD);
    // Texto lateral, fuera de la portada.
    const side = { ...FONT, color: '#c8c0b0', align: 'center' as const };
    this.add.text(75, 120, 'Experimento n.º 2\nvideojuegos con\ntecnologías visuales', side).setOrigin(0.5);
    this.add.text(405, 120, '1 a 4 jugadores\ncooperativo\n10 rondas', side).setOrigin(0.5);
    const touch = app.input.touch.enabled;
    this.add.rectangle(240, 258, 480, 20, 0x000000, 0.6);
    this.prompt = this.add.text(240, 258, touch ? 'TOCA PARA EMPEZAR' : 'PULSA UNA TECLA O A PARA EMPEZAR', {
      ...FONT, color: '#ffe080', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.tweens.add({ targets: this.prompt, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });
    this.input.on('pointerdown', () => this.go());
  }

  private go(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx.unlock();
    // El primer sonido puede no oírse mientras el contexto arranca; se programa un poco después.
    setTimeout(() => sfx.play('start'), 30);
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('select'));
  }

  update(): void {
    const input = app.input;
    input.poll();
    const k = input.keyboard;
    const anyKey = k.wasPressed('Enter', 'Space', 'KeyJ', 'KeyK', 'KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'NumpadEnter');
    const pad = input.pads.connected().some((i) => input.pads.wasPressed(i, PAD.A) || input.pads.wasPressed(i, PAD.START));
    input.clearPressed();
    if (anyKey || pad) this.go();
  }
}
