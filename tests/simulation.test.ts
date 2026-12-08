import { describe, expect, it } from 'vitest';
import { cloneConfig } from '../src/config';
import { Simulation } from '../src/sim/simulation';
import { emptyInput, type PlayerInput } from '../src/sim/types';

const DT = 1 / 60;

function run(sim: Simulation, seconds: number, inputs: (t: number) => PlayerInput[] = () => sim.players.map(emptyInput)) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) sim.step(DT, inputs(i));
}

function toCombat(sim: Simulation) {
  run(sim, sim.cfg.rounds.introDuration + 0.05);
  expect(sim.phase).toBe('combat');
}

describe('simulación', () => {
  it('empieza con cartel y pasa a la ronda 1', () => {
    const sim = new Simulation(cloneConfig(), ['nemty']);
    expect(sim.phase).toBe('intro');
    toCombat(sim);
    expect(sim.round).toBe(1);
    expect(sim.timeLeft).toBeLessThanOrEqual(30);
  });

  it('los enemigos aparecen y persiguen al jugador', () => {
    const cfg = cloneConfig();
    cfg.debug.godMode = true;
    const sim = new Simulation(cfg, ['codecs']);
    toCombat(sim);
    run(sim, 2);
    expect(sim.activeEnemies).toBeGreaterThan(0);
    const e = sim.enemies.find((x) => x.active)!;
    const p = sim.players[0];
    const d0 = Math.hypot(e.x - p.x, e.y - p.y);
    run(sim, 3);
    const d1 = Math.hypot(e.x - p.x, e.y - p.y);
    expect(d1).toBeLessThan(d0);
  });

  it('un golpe gasta estamina y daña al enemigo que está delante', () => {
    const sim = new Simulation(cloneConfig(), ['nemty']);
    toCombat(sim);
    const p = sim.players[0];
    sim.spawnNow('slow', 1);
    const e = sim.enemies.find((x) => x.active)!;
    e.x = p.x + 14;
    e.y = p.y;
    p.fx = 1;
    p.fy = 0;
    const hp0 = e.hp;
    sim.step(DT, [{ ...emptyInput(), attack: true }]);
    expect(p.stamina.value).toBeCloseTo(2, 1);
    run(sim, 0.2);
    expect(e.hp).toBeLessThan(hp0);
    expect(hp0 - e.hp).toBeCloseTo(27 * Math.pow(1.1, sim.round - 1), 0);
  });

  it('el combo alterna golpe 1 y golpe 2 y se agota la estamina', () => {
    const sim = new Simulation(cloneConfig(), ['nemty']);
    toCombat(sim);
    const p = sim.players[0];
    const steps: number[] = [];
    for (let i = 0; i < 4; i++) {
      sim.step(DT, [{ ...emptyInput(), attack: true }]);
      steps.push(p.action === 'attack' ? p.comboStep : 0);
      run(sim, 0.3);
    }
    expect(steps.slice(0, 3)).toEqual([1, 2, 1]);
    expect(p.stamina.value).toBeLessThan(1);
  });

  it('rodar da invulnerabilidad y tiene tiempo de espera', () => {
    const sim = new Simulation(cloneConfig(), ['pippo']);
    toCombat(sim);
    const p = sim.players[0];
    sim.step(DT, [{ ...emptyInput(), mx: 1, roll: true }]);
    expect(p.action).toBe('roll');
    expect(p.iframes).toBeGreaterThan(0);
    run(sim, 0.4);
    sim.step(DT, [{ ...emptyInput(), roll: true }]);
    expect(p.action).not.toBe('roll');
  });

  it('jugando solo hay una autorresurrección; la segunda caída pierde', () => {
    const sim = new Simulation(cloneConfig(), ['pippo']);
    toCombat(sim);
    const p = sim.players[0];
    p.hp = 0.5;
    p.status.bleed = 1;
    run(sim, 0.5);
    expect(p.state).toBe('downed');
    run(sim, sim.cfg.downed.autoReviveDelay + 0.1);
    expect(p.state).toBe('alive');
    expect(p.autoRevives).toBe(0);
    p.hp = 0.5;
    p.status.bleed = 1;
    run(sim, 0.5);
    expect(sim.phase).toBe('lost');
  });

  it('un compañero levanta al caído manteniendo pulsado', () => {
    const sim = new Simulation(cloneConfig(), ['nemty', 'pippo']);
    toCombat(sim);
    const [a, b] = sim.players;
    b.hp = 0.5;
    b.status.poison = 1;
    run(sim, 0.3);
    expect(b.state).toBe('downed');
    a.x = b.x + 10;
    a.y = b.y;
    run(sim, sim.cfg.downed.reviveTime + 0.1, () => [{ ...emptyInput(), revive: true }, emptyInput()]);
    expect(b.state).toBe('alive');
  });

  it('si caen todos se pierde', () => {
    const sim = new Simulation(cloneConfig(), ['nemty', 'codecs']);
    toCombat(sim);
    for (const p of sim.players) { p.hp = 0.1; p.status.bleed = 1; }
    run(sim, 0.3);
    expect(sim.phase).toBe('lost');
  });

  it('al acabar el tiempo hay pausa y luego la siguiente ronda; tras la 10 se gana', () => {
    const cfg = cloneConfig();
    cfg.debug.godMode = true;
    const sim = new Simulation(cfg, ['mordaz']);
    toCombat(sim);
    sim.skipRound();
    sim.step(DT, [emptyInput()]);
    expect(sim.phase).toBe('intermission');
    run(sim, cfg.rounds.intermission + 0.05);
    expect(sim.phase).toBe('combat');
    expect(sim.round).toBe(2);
    for (let n = 2; n <= 10; n++) {
      sim.skipRound();
      sim.step(DT, [emptyInput()]);
      if (n < 10) {
        sim.skipRound();
        sim.step(DT, [emptyInput()]);
      }
    }
    expect(sim.phase).toBe('won');
  });

  it('respeta el tope de enemigos vivos', () => {
    const cfg = cloneConfig();
    cfg.enemyAI.maxAlive = 20;
    cfg.debug.godMode = true;
    const sim = new Simulation(cfg, ['nemty']);
    toCombat(sim);
    sim.spawnNow('slow', 50);
    expect(sim.activeEnemies).toBe(20);
  });

  it('la bonificación de Nemty da +10 de vida a todos', () => {
    const sim = new Simulation(cloneConfig(), ['nemty', 'pippo']);
    const solo = new Simulation(cloneConfig(), ['pippo']);
    expect(sim.players[1].maxHp - solo.players[0].maxHp).toBe(10);
  });

  it('el contacto de un enemigo hace daño con intervalo e invulnerabilidad', () => {
    const sim = new Simulation(cloneConfig(), ['nemty']);
    toCombat(sim);
    const p = sim.players[0];
    sim.spawnNow('medium', 1);
    const e = sim.enemies.find((x) => x.active)!;
    const hp0 = p.hp;
    e.x = p.x + 4;
    e.y = p.y;
    sim.step(DT, [emptyInput()]);
    expect(p.hp).toBeLessThan(hp0);
    const hp1 = p.hp;
    run(sim, 0.3);
    expect(p.hp).toBeCloseTo(hp1, 0); // invulnerable y en espera
  });
});
