import * as Phaser from 'phaser';

// Fase 0: arranque mínimo para comprobar el pipeline de publicación.
new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 480,
  height: 270,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#14161a',
  scale: { mode: Phaser.Scale.NONE, zoom: Phaser.Scale.MAX_ZOOM },
  scene: {
    create(this: Phaser.Scene) {
      this.add.text(240, 135, 'AIPOCALYPSE\nfase 0', { fontFamily: 'monospace', fontSize: '16px', align: 'center' }).setOrigin(0.5);
    },
  },
});
