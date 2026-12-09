// Generado por scripts/build-assets.mjs. No editar a mano.
// Atlas de animaciones por personaje y enemigo. Cada animación ocupa un bloque de celdas iguales con
// los pies abajo en el centro: una fila (vista lateral, dirs = 1) o cinco (dirs = 5: abajo, abajo-derecha,
// derecha, arriba-derecha y arriba; las otras tres se dibujan volteadas).
export interface AnimMeta {
  /** Página del atlas (textura) donde está el bloque. */
  page: number;
  /** Esquina del bloque en la página (px, a resolución completa). */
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
  /** Medidas de cada página a resolución completa (<id>-<n>.png). La de móvil (<id>-<n>-m.png) mide la mitad. */
  pages: { width: number; height: number }[];
  anims: Record<string, AnimMeta>;
}
export const ATLAS: Record<string, AtlasMeta> = {
  "nemty": {
    "pages": [
      {
        "width": 3384,
        "height": 3952
      }
    ],
    "anims": {
      "walk": {
        "page": 0,
        "x": 0,
        "y": 2700,
        "cellW": 206,
        "cellH": 250,
        "foot": 7,
        "frames": 8,
        "dirs": 5,
        "scale": 0.47
      },
      "roll": {
        "page": 0,
        "x": 0,
        "y": 1410,
        "cellW": 224,
        "cellH": 258,
        "foot": 14,
        "frames": 6,
        "dirs": 5,
        "scale": 0.47
      },
      "special": {
        "page": 0,
        "x": 0,
        "y": 0,
        "cellW": 222,
        "cellH": 282,
        "foot": 9,
        "frames": 8,
        "dirs": 5,
        "scale": 0.47
      },
      "attack1": {
        "page": 0,
        "x": 1776,
        "y": 0,
        "cellW": 268,
        "cellH": 276,
        "foot": 11,
        "frames": 6,
        "dirs": 5,
        "scale": 0.47
      },
      "attack2": {
        "page": 0,
        "x": 1344,
        "y": 1410,
        "cellW": 286,
        "cellH": 252,
        "foot": 8,
        "frames": 6,
        "dirs": 5,
        "scale": 0.47
      },
      "idle": {
        "page": 0,
        "x": 1648,
        "y": 2700,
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
    "pages": [
      {
        "width": 3968,
        "height": 1728
      }
    ],
    "anims": {
      "idle": {
        "page": 0,
        "x": 0,
        "y": 1280,
        "cellW": 180,
        "cellH": 112,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "page": 0,
        "x": 0,
        "y": 1392,
        "cellW": 180,
        "cellH": 112,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "attack1": {
        "page": 0,
        "x": 0,
        "y": 1504,
        "cellW": 180,
        "cellH": 112,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack2": {
        "page": 0,
        "x": 0,
        "y": 1616,
        "cellW": 180,
        "cellH": 112,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "hurt": {
        "page": 0,
        "x": 3288,
        "y": 0,
        "cellW": 226,
        "cellH": 226,
        "foot": 9,
        "frames": 3,
        "dirs": 5,
        "scale": 0.43
      },
      "roll": {
        "page": 0,
        "x": 0,
        "y": 0,
        "cellW": 276,
        "cellH": 256,
        "foot": 19,
        "frames": 6,
        "dirs": 5,
        "scale": 0.43
      },
      "special": {
        "page": 0,
        "x": 1656,
        "y": 0,
        "cellW": 204,
        "cellH": 230,
        "foot": 10,
        "frames": 8,
        "dirs": 5,
        "scale": 0.43
      }
    }
  },
  "codecs": {
    "pages": [
      {
        "width": 1808,
        "height": 580
      }
    ],
    "anims": {
      "idle": {
        "page": 0,
        "x": 0,
        "y": 0,
        "cellW": 226,
        "cellH": 116,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "walk": {
        "page": 0,
        "x": 0,
        "y": 116,
        "cellW": 226,
        "cellH": 116,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      },
      "attack1": {
        "page": 0,
        "x": 0,
        "y": 232,
        "cellW": 226,
        "cellH": 116,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "attack2": {
        "page": 0,
        "x": 0,
        "y": 348,
        "cellW": 226,
        "cellH": 116,
        "foot": 2,
        "frames": 6,
        "dirs": 1,
        "scale": 1
      },
      "special": {
        "page": 0,
        "x": 0,
        "y": 464,
        "cellW": 226,
        "cellH": 116,
        "foot": 2,
        "frames": 8,
        "dirs": 1,
        "scale": 1
      }
    }
  },
  "mordaz": {
    "pages": [
      {
        "width": 1584,
        "height": 552
      }
    ],
    "anims": {
      "idle": {
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
    "pages": [
      {
        "width": 876,
        "height": 456
      }
    ],
    "anims": {
      "idle": {
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
    "pages": [
      {
        "width": 900,
        "height": 440
      }
    ],
    "anims": {
      "idle": {
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
        "page": 0,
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
