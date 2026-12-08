// Configuración completa del juego. Es un objeto mutable: el panel lo edita en vivo
// y la simulación lo lee en cada paso.

import { CHARACTERS, STAT_SCALE } from './characters';
import { BOXES, COMBAT } from './combat';
import { DEBUG } from './debug';
import { GRAPHICS } from './graphics';
import { ENEMIES, ENEMY_AI } from './enemies';
import { CAMERA, DOWNED, GROUP_BONUS } from './players';
import { ROUNDS } from './rounds';
import { STATUS } from './status';
import { MAP_GEN, WORLD } from './world';

export const CONFIG = {
  characters: CHARACTERS,
  statScale: STAT_SCALE,
  combat: COMBAT,
  boxes: BOXES,
  enemies: ENEMIES,
  enemyAI: ENEMY_AI,
  status: STATUS,
  rounds: ROUNDS,
  downed: DOWNED,
  groupBonus: GROUP_BONUS,
  camera: CAMERA,
  world: WORLD,
  mapGen: MAP_GEN,
  graphics: GRAPHICS,
  debug: DEBUG,
};

export type GameConfig = typeof CONFIG;

/** Copia profunda de los valores por defecto (útil para tests y para restaurar). */
export function cloneConfig(cfg: GameConfig = CONFIG): GameConfig {
  return JSON.parse(JSON.stringify(cfg)) as GameConfig;
}
