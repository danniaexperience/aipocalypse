// Resolución de dibujo. La lógica y los diseños de pantalla trabajan en unidades de 480×270
// (las del mundo y la simulación). El lienzo es 960×540: cada cámara amplía ×2, así que las
// imágenes en alta definición (hojas de sprites, portada, fichas) se dibujan a escala 0,5 sin perder detalle.
import type * as Phaser from 'phaser';

export const VIEW = {
  /** Ancho y alto lógicos (unidades del juego). */
  w: 480,
  h: 270,
  /** Píxeles de lienzo por unidad lógica. */
  scale: 2,
};

/** Escala a la que se dibuja una imagen generada en alta definición. */
export const HD = 1 / VIEW.scale;

/** Texto nítido a la resolución del lienzo. */
export const TEXT_RES = VIEW.scale;

/** Cámara de pantalla fija (portada, selección, HUD): unidades lógicas desde la esquina superior izquierda. */
export function setupScreenCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setOrigin(0, 0).setZoom(VIEW.scale);
}
