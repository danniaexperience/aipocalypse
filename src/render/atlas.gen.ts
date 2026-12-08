// Generado por scripts/build-assets.mjs. No editar a mano.
// Atlas de animaciones por personaje y enemigo. Cada animación ocupa un bloque de celdas iguales con
// los pies abajo en el centro: una fila (vista lateral, dirs = 1) o cinco (dirs = 5: abajo, abajo-derecha,
// derecha, arriba-derecha y arriba; las otras tres se dibujan volteadas).
export interface AnimMeta {
  /** Esquina del bloque en el atlas (px). */
  x: number;
  y: number;
  cellW: number;
  cellH: number;
  /** Píxeles desde el borde inferior de la celda hasta la línea de los pies. */
  foot: number;
  frames: number;
  dirs: 1 | 5;
  /** Tamaño de un píxel de esta animación respecto a uno de la hoja antigua (escala del personaje). */
  scale: number;
}
export interface AtlasMeta {
  width: number;
  height: number;
  anims: Record<string, AnimMeta>;
}
export const ATLAS: Record<string, AtlasMeta> = {
  "nemty": {
    "width": 1716,
    "height": 5237,
    "anims": {
      "special": {
        "x": 0,
        "y": 0,
        "cellW": 166,
        "cellH": 97,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 97,
        "cellW": 206,
        "cellH": 250,
        "foot": 7,
        "frames": 8,
        "dirs": 5,
        "scale": 0.47
      },
      "attack1": {
        "x": 0,
        "y": 1347,
        "cellW": 268,
        "cellH": 276,
        "foot": 11,
        "frames": 6,
        "dirs": 5,
        "scale": 0.47
      },
      "attack2": {
        "x": 0,
        "y": 2727,
        "cellW": 286,
        "cellH": 252,
        "foot": 8,
        "frames": 6,
        "dirs": 5,
        "scale": 0.47
      },
      "idle": {
        "x": 0,
        "y": 3987,
        "cellW": 208,
        "cellH": 250,
        "foot": 8,
        "frames": 8,
        "dirs": 5,
        "scale": 0.47
      }
    }
  },
  "pippo": {
    "width": 1872,
    "height": 560,
    "anims": {
      "idle": {
        "x": 0,
        "y": 0,
        "cellW": 234,
        "cellH": 112,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 112,
        "cellW": 234,
        "cellH": 112,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "attack1": {
        "x": 0,
        "y": 224,
        "cellW": 234,
        "cellH": 112,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack2": {
        "x": 0,
        "y": 336,
        "cellW": 234,
        "cellH": 112,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "special": {
        "x": 0,
        "y": 448,
        "cellW": 234,
        "cellH": 112,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      }
    }
  },
  "codecs": {
    "width": 1808,
    "height": 575,
    "anims": {
      "idle": {
        "x": 0,
        "y": 0,
        "cellW": 226,
        "cellH": 115,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 115,
        "cellW": 226,
        "cellH": 115,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "attack1": {
        "x": 0,
        "y": 230,
        "cellW": 226,
        "cellH": 115,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack2": {
        "x": 0,
        "y": 345,
        "cellW": 226,
        "cellH": 115,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "special": {
        "x": 0,
        "y": 460,
        "cellW": 226,
        "cellH": 115,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      }
    }
  },
  "mordaz": {
    "width": 1582,
    "height": 550,
    "anims": {
      "idle": {
        "x": 0,
        "y": 0,
        "cellW": 226,
        "cellH": 110,
        "foot": 2,
        "frames": 7,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 110,
        "cellW": 226,
        "cellH": 110,
        "foot": 2,
        "frames": 7,
        "dirs": 1,
        "scale": 1
      },
      "attack1": {
        "x": 0,
        "y": 220,
        "cellW": 226,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack2": {
        "x": 0,
        "y": 330,
        "cellW": 226,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "special": {
        "x": 0,
        "y": 440,
        "cellW": 226,
        "cellH": 110,
        "foot": 2,
        "frames": 7,
        "dirs": 1,
        "scale": 1
      }
    }
  },
  "slow": {
    "width": 876,
    "height": 456,
    "anims": {
      "idle": {
        "x": 0,
        "y": 0,
        "cellW": 146,
        "cellH": 114,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 114,
        "cellW": 146,
        "cellH": 114,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack": {
        "x": 0,
        "y": 228,
        "cellW": 146,
        "cellH": 114,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "ability": {
        "x": 0,
        "y": 342,
        "cellW": 146,
        "cellH": 114,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      }
    }
  },
  "medium": {
    "width": 900,
    "height": 440,
    "anims": {
      "idle": {
        "x": 0,
        "y": 0,
        "cellW": 150,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "x": 0,
        "y": 110,
        "cellW": 150,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack": {
        "x": 0,
        "y": 220,
        "cellW": 150,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "ability": {
        "x": 0,
        "y": 330,
        "cellW": 150,
        "cellH": 110,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      }
    }
  }
};
