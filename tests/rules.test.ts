import { describe, expect, it } from 'vitest';
import { cloneConfig } from '../src/config';
import { moveWithCollision } from '../src/sim/collision';
import { FlowField, UNREACHABLE } from '../src/sim/flowfield';
import { attackRect, hurtRect, overlaps, quantize8 } from '../src/sim/geom';
import { Rng } from '../src/sim/rng';
import { groupBonuses } from '../src/sim/rules/bonuses';
import { allConnected, generateMap } from '../src/sim/rules/map';
import {
  buildSpawnSchedule, diagonalsOpen, enemyDamageMult, ownSlowCount, roundDuration, roundEnemyCounts,
} from '../src/sim/rules/rounds';
import { canSpend, regen, spend } from '../src/sim/rules/stamina';
import { heroDamage, heroMaxHp, heroSpeed, statToRange } from '../src/sim/rules/stats';
import { applyStatus, newStatus, tickStatus } from '../src/sim/rules/status';

const cfg = cloneConfig();

describe('rondas', () => {
  it('la ronda n dura 30 + 10·(n−1) s y en total 12,5 minutos', () => {
    expect(roundDuration(1, cfg.rounds)).toBe(30);
    expect(roundDuration(10, cfg.rounds)).toBe(120);
    let total = 0;
    for (let n = 1; n <= 10; n++) total += roundDuration(n, cfg.rounds);
    expect(total).toBe(750);
  });

  it('cada ronda incluye los enemigos de las anteriores más los propios', () => {
    const r1 = roundEnemyCounts(1, 1, cfg.rounds);
    const r2 = roundEnemyCounts(2, 1, cfg.rounds);
    expect(r1.slow).toBe(8);
    expect(r2.slow).toBe(Math.round(8 + 8 * 1.3));
    expect(ownSlowCount(3, 1, cfg.rounds)).toBeCloseTo(8 * 1.3 * 1.3);
  });

  it('hay 1 medio por cada 4 lentos', () => {
    const c = roundEnemyCounts(5, 1, cfg.rounds);
    expect(c.medium).toBe(Math.round(c.slow / 4));
  });

  it('escala con el número de jugadores y la oleada final multiplica', () => {
    expect(roundEnemyCounts(1, 3, cfg.rounds).slow).toBe(16);
    const r9 = roundEnemyCounts(9, 1, cfg.rounds).slow;
    const r10 = roundEnemyCounts(10, 1, cfg.rounds).slow;
    expect(r10).toBeGreaterThan(r9 * 1.5);
  });

  it('la fuerza sube un 10 % por ronda', () => {
    expect(enemyDamageMult(1, cfg.rounds)).toBe(1);
    expect(enemyDamageMult(3, cfg.rounds)).toBeCloseTo(1.21);
  });

  it('las diagonales se abren cada 2 rondas y en la final', () => {
    const open = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => diagonalsOpen(n, cfg.rounds));
    expect(open).toEqual([2, 4, 6, 8, 10]);
  });

  it('el calendario contiene todos los enemigos en grupos y dentro de la ronda', () => {
    const rng = new Rng(7);
    const sched = buildSpawnSchedule(4, 2, cfg.rounds, rng);
    const counts = roundEnemyCounts(4, 2, cfg.rounds);
    expect(sched.filter((o) => o.kind === 'slow').length).toBe(counts.slow);
    expect(sched.filter((o) => o.kind === 'medium').length).toBe(counts.medium);
    for (const o of sched) expect(o.t).toBeLessThanOrEqual(roundDuration(4, cfg.rounds));
    // Ronda 4: con diagonales; ronda 3: solo cardinales.
    const s3 = buildSpawnSchedule(3, 1, cfg.rounds, new Rng(1));
    expect(s3.every((o) => ['N', 'S', 'E', 'W'].includes(o.entry))).toBe(true);
  });
});

describe('estadísticas', () => {
  it('traduce la escala 1-10 a 60-140', () => {
    expect(statToRange(1, 60, 140)).toBe(60);
    expect(statToRange(10, 60, 140)).toBe(140);
    expect(heroSpeed(cfg.characters.pippo, cfg.statScale)).toBeCloseTo(60 + (8 * 80) / 9);
    expect(heroMaxHp(cfg.characters.nemty, cfg.statScale)).toBe(131);
    expect(heroMaxHp(cfg.characters.nemty, cfg.statScale, 10)).toBe(141);
  });

  it('el daño sale de la fuerza; golpe 2 y fuerte multiplican', () => {
    const m = { combo2Mult: 1.25, heavyMult: 2.2 };
    expect(heroDamage(cfg.characters.nemty, cfg.statScale, 'light1', m)).toBe(27);
    expect(heroDamage(cfg.characters.pippo, cfg.statScale, 'light2', m)).toBeCloseTo(18.75);
    expect(heroDamage(cfg.characters.codecs, cfg.statScale, 'heavy', m)).toBeCloseTo(39.6);
  });
});

describe('estamina', () => {
  it('cada golpe gasta 1 y el fuerte 2', () => {
    const s = { value: 3, delay: 0 };
    expect(spend(s, 1, 0.5)).toBe(true);
    expect(spend(s, 2, 0.5)).toBe(true);
    expect(spend(s, 1, 0.5)).toBe(false);
    expect(canSpend({ value: 1.5, delay: 0 }, 2)).toBe(false);
  });

  it('se recupera tras la pausa y no pasa del máximo', () => {
    const s = { value: 0, delay: 0.5 };
    regen(s, 0.4, 2, 3);
    expect(s.value).toBe(0);
    regen(s, 0.6, 2, 3); // 0,1 s de pausa restante + 0,5 s recuperando
    expect(s.value).toBeCloseTo(1);
    regen(s, 10, 2, 3);
    expect(s.value).toBe(3);
  });

  it('Mordaz recupera más rápido que Nemty', () => {
    expect(cfg.characters.mordaz.staminaRegen).toBeGreaterThan(cfg.characters.nemty.staminaRegen);
  });
});

describe('estados', () => {
  it('sangrado: 3/s durante 4 s; veneno: 2/s durante 6 s', () => {
    const s = newStatus();
    applyStatus(s, 'bleed', cfg.status);
    applyStatus(s, 'poison', cfg.status);
    let total = 0;
    for (let i = 0; i < 600; i++) total += tickStatus(s, 1 / 60, cfg.status);
    expect(total).toBeCloseTo(3 * 4 + 2 * 6, 3);
    expect(s.bleed).toBe(0);
  });

  it('reaplicar renueva la duración sin acumular', () => {
    const s = newStatus();
    applyStatus(s, 'bleed', cfg.status);
    tickStatus(s, 3, cfg.status);
    applyStatus(s, 'bleed', cfg.status);
    expect(s.bleed).toBe(4);
  });

  it('la probabilidad 1/8 se cumple aproximadamente', () => {
    const rng = new Rng(99);
    let hits = 0;
    for (let i = 0; i < 80000; i++) if (rng.chance(1 / 8)) hits++;
    expect(hits / 80000).toBeCloseTo(1 / 8, 2);
  });
});

describe('bonificaciones de grupo', () => {
  it('cada personaje presente aporta la suya', () => {
    const b = groupBonuses(['nemty', 'pippo', 'codecs', 'mordaz'], cfg.groupBonus);
    expect(b).toEqual({ bonusHp: 10, goldMult: 1.2, energyMult: 1.25, extraRoundHeal: 0.15 });
    const solo = groupBonuses(['codecs'], cfg.groupBonus);
    expect(solo).toEqual({ bonusHp: 0, goldMult: 1, energyMult: 1.25, extraRoundHeal: 0 });
  });
});

describe('geometría y colisiones', () => {
  it('la caja de ataque es la de recibir golpes con +50 % hacia donde mira', () => {
    const h = hurtRect(100, 100, { w: 14, h: 20 });
    expect(attackRect(h, 1, 0, 0.5)).toEqual({ x: 93, y: 90, w: 21, h: 20 });
    expect(attackRect(h, -1, 0, 0.5)).toEqual({ x: 86, y: 90, w: 21, h: 20 });
    const q = quantize8(1, 1);
    const diag = attackRect(h, q.x, q.y, 0.5);
    expect(diag.w).toBe(21);
    expect(diag.h).toBe(30);
  });

  it('cuantiza a 8 direcciones', () => {
    expect(quantize8(1, 0.1)).toEqual({ x: 1, y: 0 });
    const d = quantize8(0.9, 1);
    expect(d.x).toBeCloseTo(Math.SQRT1_2);
  });

  it('la caja de pies no atraviesa obstáculos y se desliza', () => {
    const wall = [{ x: 50, y: 0, w: 20, h: 100 }];
    const p = { x: 40, y: 50 };
    moveWithCollision(p, 20, 5, { w: 10, h: 6 }, wall, 500, 500);
    expect(p.x).toBeLessThanOrEqual(45);
    expect(p.y).toBe(55);
    expect(overlaps({ x: p.x - 5, y: p.y - 3, w: 10, h: 6 }, wall[0])).toBe(false);
  });

});

describe('escenario aleatorio', () => {
  const cfg = cloneConfig();
  const T = cfg.world.tile;

  it('es cuadrado: 60×60 casillas de 16 u', () => {
    expect(cfg.world.tiles * T).toBe(cfg.world.width);
    expect(cfg.world.width).toBe(cfg.world.height);
  });

  it('reparte bloques distintos con cada semilla, alineados a las casillas', () => {
    const a = generateMap(new Rng(1), cfg.world, cfg.mapGen);
    const b = generateMap(new Rng(2), cfg.world, cfg.mapGen);
    expect(a.blocks.length).toBeGreaterThan(25);
    expect(JSON.stringify(a.blocks)).not.toBe(JSON.stringify(b.blocks));
    for (const k of a.blocks) for (const v of [k.x, k.y, k.w, k.h]) expect(v % T).toBe(0);
  });

  it('la misma semilla da el mismo mapa', () => {
    const a = generateMap(new Rng(7), cfg.world, cfg.mapGen);
    const b = generateMap(new Rng(7), cfg.world, cfg.mapGen);
    expect(a).toEqual(b);
  });

  it('deja libres la zona central y las entradas, sin bloques solapados', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const m = generateMap(new Rng(seed), cfg.world, cfg.mapGen);
      for (const k of m.blocks) {
        expect(overlaps(k, m.centerZone)).toBe(false);
        for (const e of Object.values(m.entries)) expect(overlaps(k, { x: e.x - 1, y: e.y - 1, w: 2, h: 2 })).toBe(false);
      }
      for (let i = 0; i < m.blocks.length; i++) for (let j = i + 1; j < m.blocks.length; j++) {
        expect(overlaps(m.blocks[i], m.blocks[j])).toBe(false);
      }
    }
  });

  it('todo el suelo libre queda conectado con el centro', () => {
    const n = cfg.world.tiles;
    for (let seed = 1; seed <= 20; seed++) {
      const m = generateMap(new Rng(seed), cfg.world, cfg.mapGen);
      const blocked = new Uint8Array(n * n);
      for (const k of m.blocks) {
        for (let y = k.y / T; y < (k.y + k.h) / T; y++) for (let x = k.x / T; x < (k.x + k.w) / T; x++) blocked[y * n + x] = 1;
      }
      expect(allConnected(blocked, n)).toBe(true);
    }
  });

  it('detecta un bolsillo aislado', () => {
    const n = 5;
    const blocked = new Uint8Array(n * n);
    // Anillo alrededor de la esquina (0,0): esa casilla queda aislada.
    blocked[1] = 1; blocked[n] = 1; blocked[n + 1] = 1;
    expect(allConnected(blocked, n)).toBe(false);
  });
});

describe('campo de flujo', () => {
  it('rodea un muro para llegar al objetivo', () => {
    // Muro vertical con hueco abajo.
    const wall = [{ x: 96, y: 0, w: 16, h: 160 }];
    const f = new FlowField(320, 192, 16, wall, 4);
    f.compute([{ x: 200, y: 40 }]);
    const start = f.cellIndex(40, 40);
    expect(f.dist[start]).not.toBe(UNREACHABLE);
    // Sigue el campo y comprueba que llega sin cruzar el muro.
    let x = 40;
    let y = 40;
    for (let i = 0; i < 400; i++) {
      const c = f.cellIndex(x, y);
      if (f.dist[c] === 0) break;
      x += f.dir[c * 2] * 4;
      y += f.dir[c * 2 + 1] * 4;
      expect(x > 96 && x < 112 && y < 160).toBe(false);
    }
    expect(f.dist[f.cellIndex(x, y)]).toBe(0);
  });

  it('todas las entradas del mapa llegan al centro', () => {
    const cfg = cloneConfig();
    for (let seed = 1; seed <= 10; seed++) {
      const m = generateMap(new Rng(seed), cfg.world, cfg.mapGen);
      const f = new FlowField(cfg.world.width, cfg.world.height, 16, m.blocks, 6);
      f.compute([{ x: cfg.world.width / 2, y: cfg.world.height / 2 }]);
      for (const e of Object.values(m.entries)) expect(f.distanceAt(e.x, e.y)).not.toBe(UNREACHABLE);
    }
  });
});
