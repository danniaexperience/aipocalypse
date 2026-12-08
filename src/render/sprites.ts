// Pixel art original del juego, definido como mapas de caracteres (sin Phaser).
// Cada letra es un color de la paleta; '.' es transparente. La fila de abajo son los pies.
import type { CharacterId } from '../config/characters';

export interface PixelSprite {
  rows: string[];
  palette: Record<string, string>;
}

// ───────────────────────────── Héroes (16×24) ─────────────────────────────

const HEAD: Record<CharacterId, string[]> = {
  // Pelo corto y gafas oscuras
  nemty: [
    '................',
    '......OOOO......',
    '.....OHHHHO.....',
    '....OHHHHHHO....',
    '....OHSSSSHO....',
    '....OEEEEEEO....',
    '....OSSSSSSO....',
    '.....OSSSSO.....',
  ],
  // Capucha azul
  pippo: [
    '......OOOO......',
    '.....OHHHHO.....',
    '....OHHHHHHO....',
    '...OHHSSSSHHO...',
    '...OHSESSESHO...',
    '...OHSSSSSSHO...',
    '....OHSSSSHO....',
    '.....OHHHHO.....',
  ],
  // Pelo corto y barba
  codecs: [
    '................',
    '......OOOO......',
    '.....OHHHHO.....',
    '....OHHHHHHO....',
    '....OHSSSSHO....',
    '....OSESSESO....',
    '....OSHHHHSO....',
    '.....OHHHHO.....',
  ],
  // Moño y barba
  mordaz: [
    '.......OO.......',
    '......OHHO......',
    '.....OHHHHO.....',
    '....OHHHHHHO....',
    '....OSSSSSSO....',
    '....OSESSESO....',
    '....OSHHHHSO....',
    '.....OHHHHO.....',
  ],
};

const TORSO = [
  '...OOBBBBBBOO...',
  '..OBBBBbbBBBBO..',
  '..OBbBBBBBBbBO..',
  '..OBbBBBBBBbBO..',
  '..OSOBBBBBBOSO..',
  '..OSOAAAAAAOSO..',
];

const LEGS = [
  '...OOLLLLLLOO...',
  '....OLLOOLLO....',
  '....OLLOOLLO....',
  '....OLLOOLLO....',
  '....OLLOOLLO....',
  '....OLLOOLLO....',
  '....OKKOOKKO....',
  '...OKKKOOKKKO...',
  '...OOOOOOOOOO...',
  '................',
];

const SKIN = '#d9a07a';
const SKIN_DARK = '#c08a64';

export const HERO_PALETTES: Record<CharacterId, Record<string, string>> = {
  nemty: { O: '#15161c', H: '#3a2a20', S: SKIN, E: '#0c0c10', B: '#808892', b: '#4c525c', A: '#39d0ff', L: '#3a3f48', K: '#24242a' },
  pippo: { O: '#121522', H: '#2c4088', S: SKIN, E: '#141414', B: '#262c44', b: '#46568e', A: '#7a4a2a', L: '#22263a', K: '#3a2a20' },
  codecs: { O: '#120f0d', H: '#1c1410', S: SKIN_DARK, E: '#121212', B: '#2c2624', b: '#4c3c36', A: '#b02a2a', L: '#2a2624', K: '#3a2a20' },
  mordaz: { O: '#15120f', H: '#1c1410', S: SKIN_DARK, E: '#121212', B: '#d8c8a6', b: '#8a7a5e', A: '#6a4a2a', L: '#2a2a30', K: '#4a3020' },
};

export function heroIdle(id: CharacterId): string[] {
  return [...HEAD[id], ...TORSO, ...LEGS];
}

/** Las columnas de cada pierna (con su contorno) y la fila donde empiezan. */
const HERO_LEGS = { left: [3, 7], right: [8, 12], fromRow: 15 };

/**
 * Fotograma de andar: levanta una pierna un píxel (sube sus píxeles desde `fromRow`).
 * Así se generan los pasos sin dibujar cada fotograma a mano.
 */
export function liftLeg(rows: string[], cols: [number, number] | number[], fromRow: number): string[] {
  const out = rows.map((r) => r.split(''));
  const [c0, c1] = cols;
  for (let y = fromRow; y < out.length; y++) {
    for (let x = c0; x <= c1; x++) {
      out[y - 1][x] = out[y][x];
      out[y][x] = '.';
    }
  }
  return out.map((r) => r.join(''));
}

export function heroFrames(id: CharacterId): { idle: string[]; walk1: string[]; walk2: string[] } {
  const idle = heroIdle(id);
  return {
    idle,
    walk1: liftLeg(idle, HERO_LEGS.left, HERO_LEGS.fromRow),
    walk2: liftLeg(idle, HERO_LEGS.right, HERO_LEGS.fromRow),
  };
}

// ───────────────────────────── Armas ─────────────────────────────
// Se dibujan apuntando hacia arriba; el agarre está en la fila de abajo (origen del giro).

export const WEAPONS: Record<CharacterId, PixelSprite> = {
  // Martillo con núcleo azul
  nemty: {
    rows: [
      'OOOOOOO',
      'OMMMMMO',
      'OMCCCMO',
      'OMMMMMO',
      'OOOWOOO',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
    ],
    palette: { O: '#15161c', M: '#a8b0ba', C: '#39d0ff', W: '#6a4426' },
  },
  // Daga con filo luminoso
  pippo: {
    rows: ['.C.', 'CBC', 'CBC', 'CBC', 'CBC', 'OGO', '.W.', '.W.'],
    palette: { C: '#8ff0ff', B: '#d8f8ff', O: '#3a2a20', G: '#8a6a3a', W: '#5a3a22' },
  },
  // Guante con teclado luminoso
  codecs: {
    rows: ['OOOOO', 'OKCKO', 'OCKCO', 'OKCKO', 'OOOOO', '.RRR.', '.RRR.'],
    palette: { O: '#101014', K: '#2a2e3a', C: '#5ee8ff', R: '#b02a2a' },
  },
  // Hacha de doble filo
  mordaz: {
    rows: [
      '..OOO..',
      '.OMMMO.',
      'OMMWMMO',
      'OMCWCMO',
      'OMMWMMO',
      '.OOWOO.',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
      '...W...',
    ],
    palette: { O: '#15120f', M: '#b8c0c8', C: '#5ee8ff', W: '#6a4426' },
  },
};

/** Escudo de Mordaz (lo lleva en el brazo contrario). */
export const SHIELD: PixelSprite = {
  rows: ['.OOOO.', 'OCMMCO', 'OMCCMO', 'OMCCMO', 'OCMMCO', '.OOOO.'],
  palette: { O: '#15120f', M: '#8a929c', C: '#5ee8ff' },
};

// ───────────────────────────── Enemigos ─────────────────────────────

/** Zombi (lento): piel verdosa, camisa rota, brazos hacia delante, ojos rojos. 14×20. */
export const ZOMBIE: PixelSprite = {
  rows: [
    '..............',
    '.....OOOO.....',
    '....OZZZZO....',
    '...OZZZZZzO...',
    '...OZRZZRzO...',
    '...OZZZZZzO...',
    '...OZMMMZzO...',
    '....OZZZzO....',
    '.OOOTTTTTTOOO.',
    'OZZTTTtTTTTZZO',
    'OzOTTTTtTTTOzO',
    '.O.OTtTTTTtO.O',
    '...OTTTtTTTO..',
    '...OPPPPPPPO..',
    '...OPPPOPPPO..',
    '...OPPO.OPPO..',
    '...OZZO.OPPO..',
    '...OZzO.OPPO..',
    '...OZZO.OZZO..',
    '...OOOO.OOOO..',
  ],
  palette: {
    O: '#121812', Z: '#7f9a6a', z: '#5a7048', R: '#ff3030', M: '#2a1010',
    T: '#5a4a3a', t: '#3a3028', P: '#3a3f4a',
  },
};
export const ZOMBIE_LEGS = { left: [3, 6], right: [8, 11], fromRow: 15 };

/** Robot (rápido): esqueleto metálico con visor rojo. 12×18. */
export const ROBOT: PixelSprite = {
  rows: [
    '....OOOO....',
    '...OMMMMO...',
    '..OMmMMmMO..',
    '..OMRRRRMO..',
    '..OmMMMMmO..',
    '...OmDDmO...',
    '.OOMMDDMMOO.',
    'OMmOMDDMOmMO',
    'OM.OmDDmO.MO',
    'Om.ODMMDO.mO',
    'OO..OmmO..OO',
    '...OMDDMO...',
    '...OMO.OMO..',
    '...OmO.OmO..',
    '...OMO.OMO..',
    '...OMO.OMO..',
    '..OMMO.OMMO.',
    '..OOOO.OOOO.',
  ],
  palette: { O: '#0e1016', M: '#9aa2ae', m: '#5a626e', R: '#ff2a2a', D: '#2a2e36' },
};
export const ROBOT_LEGS = { left: [2, 5], right: [7, 10], fromRow: 12 };

export function enemyFrames(s: PixelSprite, legs: { left: number[]; right: number[]; fromRow: number }) {
  return {
    idle: s.rows,
    walk1: liftLeg(s.rows, legs.left, legs.fromRow),
    walk2: liftLeg(s.rows, legs.right, legs.fromRow),
  };
}
