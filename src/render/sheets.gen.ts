// Generado por scripts/build-sheets.mjs. No editar a mano.
// Para cada personaje o enemigo con hoja: animaciones, fotogramas y tamaño de fotograma (píxeles de lienzo).
export interface SheetMeta { frames: number; frameWidth: number; frameHeight: number }
export const SHEETS: Record<string, Record<string, SheetMeta>> = {
  "nemty": {
    "idle": {
      "frames": 8,
      "frameWidth": 82,
      "frameHeight": 64
    },
    "walk": {
      "frames": 8,
      "frameWidth": 76,
      "frameHeight": 63
    },
    "attack1": {
      "frames": 6,
      "frameWidth": 106,
      "frameHeight": 63
    },
    "attack2": {
      "frames": 6,
      "frameWidth": 84,
      "frameHeight": 69
    },
    "heavy": {
      "frames": 8,
      "frameWidth": 102,
      "frameHeight": 70
    }
  }
};
