// Generado por scripts/build-assets.mjs. No editar a mano.
// Atlas de animaciones por personaje y enemigo: celdas iguales, una fila por animación, pies abajo en el centro.
export interface AtlasMeta {
  cellW: number;
  cellH: number;
  cols: number;
  rows: number;
  anims: Record<string, { row: number; frames: number }>;
}
export const ATLAS: Record<string, AtlasMeta> = {
  "nemty": {
    "cellW": 172,
    "cellH": 106,
    "cols": 8,
    "rows": 5,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 8
      },
      "walk": {
        "row": 1,
        "frames": 8
      },
      "attack1": {
        "row": 2,
        "frames": 6
      },
      "attack2": {
        "row": 3,
        "frames": 6
      },
      "special": {
        "row": 4,
        "frames": 8
      }
    }
  },
  "pippo": {
    "cellW": 234,
    "cellH": 112,
    "cols": 8,
    "rows": 5,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 8
      },
      "walk": {
        "row": 1,
        "frames": 8
      },
      "attack1": {
        "row": 2,
        "frames": 6
      },
      "attack2": {
        "row": 3,
        "frames": 6
      },
      "special": {
        "row": 4,
        "frames": 8
      }
    }
  },
  "codecs": {
    "cellW": 226,
    "cellH": 115,
    "cols": 8,
    "rows": 5,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 8
      },
      "walk": {
        "row": 1,
        "frames": 8
      },
      "attack1": {
        "row": 2,
        "frames": 6
      },
      "attack2": {
        "row": 3,
        "frames": 6
      },
      "special": {
        "row": 4,
        "frames": 8
      }
    }
  },
  "mordaz": {
    "cellW": 226,
    "cellH": 110,
    "cols": 7,
    "rows": 5,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 7
      },
      "walk": {
        "row": 1,
        "frames": 7
      },
      "attack1": {
        "row": 2,
        "frames": 6
      },
      "attack2": {
        "row": 3,
        "frames": 6
      },
      "special": {
        "row": 4,
        "frames": 7
      }
    }
  },
  "slow": {
    "cellW": 146,
    "cellH": 114,
    "cols": 6,
    "rows": 4,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 6
      },
      "walk": {
        "row": 1,
        "frames": 6
      },
      "attack": {
        "row": 2,
        "frames": 6
      },
      "ability": {
        "row": 3,
        "frames": 6
      }
    }
  },
  "medium": {
    "cellW": 150,
    "cellH": 110,
    "cols": 6,
    "rows": 4,
    "anims": {
      "idle": {
        "row": 0,
        "frames": 6
      },
      "walk": {
        "row": 1,
        "frames": 6
      },
      "attack": {
        "row": 2,
        "frames": 6
      },
      "ability": {
        "row": 3,
        "frames": 6
      }
    }
  }
};
