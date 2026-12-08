// Simulación del juego: héroes, enemigos, combate y rondas. Sin dependencias de dibujo (Three.js).
// Lee la configuración en cada paso, así los cambios del panel se aplican en vivo.
import type { CharacterId } from '../config/characters';
import type { EnemyKind } from '../config/enemies';
import type { GameConfig } from '../config';
import type { EntryId, Rect } from '../config/world';
import { type Block, type GameMap, generateMap } from './rules/map';
import { moveWithCollision } from './collision';
import { FlowField, UNREACHABLE } from './flowfield';
import { attackRect, clamp, hurtRect, overlaps, quantize8 } from './geom';
import { Rng } from './rng';
import { type GroupBonuses, groupBonuses } from './rules/bonuses';
import {
  buildSpawnSchedule, enemyDamageMult, enemyHpMult, openEntries, roundDuration, type SpawnOrder,
} from './rules/rounds';
import { regen, spend } from './rules/stamina';
import { heroDamage, heroMaxHp, heroSpeed, type HitKind } from './rules/stats';
import { applyStatus, clearStatus, newStatus, tickStatus } from './rules/status';
import type { Enemy, Phase, Player, PlayerInput, SimEvent } from './types';

export interface SimOptions {
  seed?: number;
  /** Tamaño del encuadre al que se atan los jugadores locales (null = sin atar). */
  tether?: { w: number; h: number } | null;
}

const SEP_CELL = 16;

export class Simulation {
  readonly players: Player[];
  readonly enemies: Enemy[] = [];
  /** Escenario de esta partida (bloques al azar, zona central, entradas). */
  readonly map: GameMap;
  readonly obstacles: readonly Block[];
  readonly centerZone: Rect;
  readonly flow: FlowField;
  readonly rng: Rng;
  phase: Phase = 'intro';
  round = 1;
  /** Tiempo que queda de ronda o de cartel (s). */
  timeLeft = 0;
  time = 0;
  kills = 0;
  activeEnemies = 0;
  bonuses: GroupBonuses;
  events: SimEvent[] = [];
  /** Centro del encuadre de grupo (lo usa la cámara y el atado de jugadores). */
  groupCenter = { x: 0, y: 0 };
  tether: { w: number; h: number } | null;

  private schedule: SpawnOrder[] = [];
  private scheduleIndex = 0;
  private roundClock = 0;
  private flowTimer = 0;
  private nextEnemyId = 1;
  // Rejilla espacial para separar enemigos entre sí.
  private sepCols: number;
  private sepRows: number;
  private sepHead: Int32Array;
  private sepNext = new Int32Array(0);

  constructor(readonly cfg: GameConfig, chars: CharacterId[], opts: SimOptions = {}) {
    this.rng = new Rng(opts.seed ?? 12345);
    this.tether = opts.tether ?? null;
    const w = cfg.world;
    // El mapa usa su propio generador (derivado de la semilla) para no alterar el resto de sorteos.
    this.map = generateMap(new Rng(((opts.seed ?? 12345) ^ 0x5bd1e995) >>> 0), w, cfg.mapGen);
    this.obstacles = this.map.blocks;
    this.centerZone = this.map.centerZone;
    this.flow = new FlowField(w.width, w.height, w.flowCell, this.obstacles, cfg.boxes.slowFoot.w / 2);
    this.sepCols = Math.ceil(w.width / SEP_CELL);
    this.sepRows = Math.ceil(w.height / SEP_CELL);
    this.sepHead = new Int32Array(this.sepCols * this.sepRows);
    this.bonuses = groupBonuses(chars, cfg.groupBonus);
    this.players = chars.map((char, id) => this.makePlayer(id, char));
    this.updateGroupCenter();
    this.phase = 'intro';
    this.timeLeft = cfg.rounds.introDuration;
    this.flow.compute(this.players);
  }

  get solo(): boolean {
    return this.players.length === 1;
  }

  get roundDurationNow(): number {
    return roundDuration(this.round, this.cfg.rounds);
  }

  private makePlayer(id: number, char: CharacterId): Player {
    const c = this.cfg.characters[char];
    const start = this.map.starts[id % this.map.starts.length];
    const maxHp = heroMaxHp(c, this.cfg.statScale, this.bonuses.bonusHp);
    return {
      id, char, x: start.x, y: start.y, fx: 0, fy: 1, moving: false,
      hp: maxHp, maxHp,
      stamina: { value: c.staminaMax, delay: 0 },
      state: 'alive', bleedout: 0,
      action: 'none', actionTime: 0, comboStep: 1, comboTimer: 0, attackSerial: 0,
      rollDx: 0, rollDy: 0, rollCd: 0, iframes: 0, hurtTimer: 0,
      status: newStatus(),
      reviveProgress: 0,
      autoRevives: this.cfg.downed.soloAutoRevives,
      autoReviveTimer: 0,
      buffer: 'none', bufferTime: 0, reviving: false, canRevive: false,
    };
  }

  // ───────────────────────────── Paso principal ─────────────────────────────

  step(dt: number, inputs: readonly PlayerInput[]): void {
    this.time += dt;
    this.bonuses = groupBonuses(this.players.map((p) => p.char), this.cfg.groupBonus);
    this.refreshDerived();

    if (this.phase === 'won' || this.phase === 'lost') return;

    const combat = this.phase === 'combat';
    if (!combat) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) this.startRound(this.phase === 'intro' ? 1 : this.round + 1);
    }

    this.updateRevive(inputs, dt, combat);
    const prevCenter = { ...this.groupCenter };
    for (const p of this.players) this.updatePlayer(p, inputs[p.id], dt, combat);
    this.applyTether(prevCenter);
    this.updateGroupCenter();

    if (combat) {
      this.roundClock += dt;
      this.timeLeft -= dt;
      this.runSpawns();
      this.flowTimer -= dt;
      if (this.flowTimer <= 0) {
        this.flowTimer = this.cfg.world.flowRecalc;
        const targets = this.players.filter((p) => p.state === 'alive');
        this.flow.compute(targets.length ? targets : this.players);
      }
      this.updateEnemies(dt);
      this.checkLoss();
      if (this.phase === 'combat' && this.timeLeft <= 0) this.endRound();
    }
  }

  /** Recalcula valores derivados de la configuración (vida máxima). */
  private refreshDerived(): void {
    for (const p of this.players) {
      const c = this.cfg.characters[p.char];
      const max = heroMaxHp(c, this.cfg.statScale, this.bonuses.bonusHp);
      if (max !== p.maxHp) {
        // Si la vida máxima cambia, la vida actual sube o baja en proporción.
        p.hp = p.state === 'alive' ? Math.max(1, (p.hp / p.maxHp) * max) : 0;
        p.maxHp = max;
      }
      p.stamina.value = Math.min(p.stamina.value, c.staminaMax);
    }
  }

  // ───────────────────────────── Rondas ─────────────────────────────

  private startRound(n: number): void {
    this.round = n;
    this.phase = 'combat';
    this.timeLeft = roundDuration(n, this.cfg.rounds);
    this.roundClock = 0;
    this.schedule = buildSpawnSchedule(n, this.players.length, this.cfg.rounds, this.rng);
    this.scheduleIndex = 0;
    this.flowTimer = 0;
    this.events.push({ type: 'roundStart', round: n });
  }

  private endRound(): void {
    this.events.push({ type: 'roundEnd', round: this.round });
    if (this.round >= this.cfg.rounds.count) {
      this.phase = 'won';
      return;
    }
    const heal = this.cfg.rounds.roundEndHeal + this.bonuses.extraRoundHeal;
    for (const p of this.players) {
      if (p.state === 'alive') {
        p.hp = Math.min(p.maxHp, p.hp + heal * p.maxHp);
      } else {
        this.revive(p, this.cfg.downed.roundReturnHp, false);
      }
    }
    this.phase = 'intermission';
    this.timeLeft = this.cfg.rounds.intermission;
  }

  /** Termina la ronda actual (o el cartel) de inmediato. Para el panel de depuración. */
  skipRound(): void {
    if (this.phase === 'combat') this.timeLeft = 0;
    else if (this.phase === 'intro' || this.phase === 'intermission') this.timeLeft = 0;
  }

  private checkLoss(): void {
    if (this.players.some((p) => p.state === 'alive')) return;
    const autoPending = this.solo && this.players[0].state === 'downed' && this.players[0].autoRevives > 0;
    if (!autoPending) this.phase = 'lost';
  }

  // ───────────────────────────── Aparición ─────────────────────────────

  private runSpawns(): void {
    while (this.scheduleIndex < this.schedule.length && this.schedule[this.scheduleIndex].t <= this.roundClock) {
      if (this.activeEnemies >= this.cfg.enemyAI.maxAlive) return; // tope: esperan en cola
      const o = this.schedule[this.scheduleIndex++];
      this.spawnEnemy(o.kind, o.entry);
    }
  }

  /** Genera enemigos al momento por entradas abiertas. Para el panel de depuración. */
  spawnNow(kind: EnemyKind, count: number): void {
    const entries = openEntries(this.round, this.cfg.rounds);
    for (let i = 0; i < count; i++) {
      if (this.activeEnemies >= this.cfg.enemyAI.maxAlive) return;
      this.spawnEnemy(kind, this.rng.pick(entries));
    }
  }

  private spawnEnemy(kind: EnemyKind, entry: EntryId): Enemy {
    let e = this.enemies.find((x) => !x.active);
    if (!e) {
      // El grupo crece solo cuando hace falta; luego los enemigos se reutilizan.
      e = {
        id: 0, active: false, kind, x: 0, y: 0, kx: 0, ky: 0, hp: 0, maxHp: 0, damage: 0,
        contactCd: 0, hitstun: 0, flash: 0, lastHit: [-1, -1, -1, -1],
      };
      this.enemies.push(e);
    }
    const s = this.cfg.enemies[kind];
    const ent = this.map.entries[entry];
    const hpMult = enemyHpMult(this.round, this.players.length, this.cfg.rounds);
    e.id = this.nextEnemyId++;
    e.active = true;
    e.kind = kind;
    e.x = clamp(ent.x + this.rng.range(-16, 16), 8, this.cfg.world.width - 8);
    e.y = clamp(ent.y + this.rng.range(-16, 16), 8, this.cfg.world.height - 8);
    e.kx = 0;
    e.ky = 0;
    e.maxHp = e.hp = s.hp * hpMult;
    e.damage = s.damage * enemyDamageMult(this.round, this.cfg.rounds);
    e.contactCd = 0;
    e.hitstun = 0;
    e.flash = 0;
    e.lastHit.fill(-1);
    this.activeEnemies++;
    return e;
  }

  private killEnemy(e: Enemy): void {
    e.active = false;
    this.activeEnemies--;
    this.kills++;
    this.events.push({ type: 'kill', x: e.x, y: e.y, kind: e.kind });
  }

  // ───────────────────────────── Héroes ─────────────────────────────

  private updatePlayer(p: Player, inp: PlayerInput | undefined, dt: number, combat: boolean): void {
    const cfg = this.cfg;
    const c = cfg.characters[p.char];
    const cb = cfg.combat;
    inp = inp ?? { mx: 0, my: 0, attack: false, heavy: false, roll: false, special: false, revive: false };

    if (p.state === 'dead') return;
    if (p.state === 'downed') {
      if (!combat) return;
      if (this.solo && p.autoRevives > 0) {
        p.autoReviveTimer += dt;
        if (p.autoReviveTimer >= cfg.downed.autoReviveDelay) {
          p.autoRevives--;
          this.revive(p, cfg.downed.autoReviveHp, true);
        }
        return;
      }
      p.bleedout -= dt;
      if (p.bleedout <= 0) {
        p.state = 'dead';
        this.events.push({ type: 'dead', player: p.id });
      }
      return;
    }

    // Temporizadores
    p.iframes = Math.max(0, p.iframes - dt);
    p.rollCd = Math.max(0, p.rollCd - dt);
    p.comboTimer = Math.max(0, p.comboTimer - dt);
    p.bufferTime = Math.max(0, p.bufferTime - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    regen(p.stamina, dt, c.staminaRegen, c.staminaMax);

    if (combat) {
      const dot = tickStatus(p.status, dt, cfg.status);
      if (dot > 0) this.damageHero(p, dot);
      if (p.state !== 'alive') return;
    }

    // Pulsaciones guardadas: se ejecutan en cuanto el héroe queda libre.
    if (inp.roll) { p.buffer = 'roll'; p.bufferTime = cb.inputBuffer; }
    else if (inp.heavy) { p.buffer = 'heavy'; p.bufferTime = cb.inputBuffer; }
    else if (inp.attack) { p.buffer = 'attack'; p.bufferTime = cb.inputBuffer; }
    if (p.bufferTime <= 0) p.buffer = 'none';

    // Entrada analógica normalizada
    let mx = inp.mx;
    let my = inp.my;
    const mlen = Math.hypot(mx, my);
    if (mlen > 1) { mx /= mlen; my /= mlen; }
    const hasMove = mlen > 0.2;

    // Avance de la acción en curso
    if (p.action === 'attack' || p.action === 'heavy') {
      const a = p.action === 'attack' ? cb.attack : cb.heavy;
      p.actionTime += dt;
      if (p.actionTime >= a.windup && p.actionTime < a.windup + a.active) this.resolveHits(p);
      if (p.actionTime >= a.windup + a.active + a.recovery) p.action = 'none';
    } else if (p.action === 'roll') {
      p.actionTime += dt;
      if (p.actionTime >= cb.roll.duration) p.action = 'none';
    }

    // Empezar una acción nueva
    if (p.buffer !== 'none' && combat) {
      const inRecovery =
        (p.action === 'attack' && p.actionTime >= cb.attack.windup + cb.attack.active) ||
        (p.action === 'heavy' && p.actionTime >= cb.heavy.windup + cb.heavy.active);
      const free = p.action === 'none' || inRecovery;
      if (free) {
        if (hasMove && p.buffer !== 'roll') {
          const q = quantize8(mx, my);
          p.fx = q.x; p.fy = q.y;
        }
        if (p.buffer === 'roll' && p.rollCd <= 0) {
          const d = hasMove ? quantize8(mx, my) : { x: p.fx, y: p.fy };
          p.rollDx = d.x; p.rollDy = d.y;
          p.fx = d.x; p.fy = d.y;
          p.action = 'roll';
          p.actionTime = 0;
          p.rollCd = c.rollCooldown;
          p.iframes = Math.max(p.iframes, cb.roll.iframes);
          this.events.push({ type: 'roll', player: p.id });
          p.buffer = 'none';
        } else if (p.buffer === 'attack' && spend(p.stamina, cb.attack.staminaCost, cb.stamina.regenDelay)) {
          p.comboStep = p.comboTimer > 0 && p.comboStep === 1 ? 2 : 1;
          p.comboTimer = cb.attack.windup + cb.attack.active + cb.attack.recovery + cb.attack.comboWindow;
          this.beginAttack(p, 'attack');
        } else if (p.buffer === 'heavy' && spend(p.stamina, cb.heavy.staminaCost, cb.stamina.regenDelay)) {
          p.comboStep = 1;
          p.comboTimer = 0;
          this.beginAttack(p, 'heavy');
        }
      }
    }

    // Movimiento
    const speed = heroSpeed(c, cfg.statScale);
    let vx = 0;
    let vy = 0;
    if (p.action === 'roll') {
      vx = p.rollDx * speed * cb.roll.speedMult;
      vy = p.rollDy * speed * cb.roll.speedMult;
    } else if (p.reviving) {
      vx = vy = 0;
    } else if (p.action === 'attack' || p.action === 'heavy') {
      vx = mx * speed * cb.moveWhileAttacking;
      vy = my * speed * cb.moveWhileAttacking;
    } else {
      vx = mx * speed;
      vy = my * speed;
      if (hasMove) {
        const q = quantize8(mx, my);
        p.fx = q.x; p.fy = q.y;
      }
    }
    p.moving = vx !== 0 || vy !== 0;
    moveWithCollision(p, vx * dt, vy * dt, cfg.boxes.heroFoot, this.obstacles, cfg.world.width, cfg.world.height);
  }

  private beginAttack(p: Player, kind: 'attack' | 'heavy'): void {
    p.action = kind;
    p.actionTime = 0;
    p.attackSerial++;
    this.events.push({ type: 'swing', player: p.id, heavy: kind === 'heavy' });
    p.buffer = 'none';
  }

  /** Caja de ataque actual de un héroe (también la usa el modo debug). */
  attackBoxOf(p: Player): Rect {
    return attackRect(hurtRect(p.x, p.y, this.cfg.boxes.heroHurt), p.fx, p.fy, this.cfg.combat.attackReach);
  }

  private resolveHits(p: Player): void {
    const cfg = this.cfg;
    const box = this.attackBoxOf(p);
    const heavy = p.action === 'heavy';
    const a = heavy ? cfg.combat.heavy : cfg.combat.attack;
    const kind: HitKind = heavy ? 'heavy' : p.comboStep === 2 ? 'light2' : 'light1';
    const dmg = heroDamage(cfg.characters[p.char], cfg.statScale, kind, {
      combo2Mult: cfg.combat.attack.combo2Mult,
      heavyMult: cfg.combat.heavy.damageMult,
    });
    const tmp: Rect = { x: 0, y: 0, w: 0, h: 0 };
    for (const e of this.enemies) {
      if (!e.active || e.lastHit[p.id] === p.attackSerial) continue;
      if (!overlaps(box, hurtRect(e.x, e.y, this.hurtSize(e.kind), tmp))) continue;
      e.lastHit[p.id] = p.attackSerial;
      e.hp -= dmg;
      e.flash = 0.1;
      e.hitstun = a.hitstun;
      // Empuje: hacia donde mira el héroe, mezclado con la dirección héroe→enemigo.
      let dx = e.x - p.x;
      let dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      dx = dx / d + p.fx;
      dy = dy / d + p.fy;
      const dl = Math.hypot(dx, dy) || 1;
      e.kx = (dx / dl) * a.knockback;
      e.ky = (dy / dl) * a.knockback;
      this.events.push({ type: 'hit', x: e.x, y: e.y, amount: dmg, heavy });
      if (e.hp <= 0) this.killEnemy(e);
    }
  }

  private damageHero(p: Player, amount: number): void {
    if (this.cfg.debug.godMode || p.state !== 'alive') return;
    p.hp -= amount;
    p.hurtTimer = 0.15;
    if (p.hp <= 0) this.downHero(p);
  }

  private downHero(p: Player): void {
    p.state = 'downed';
    p.hp = 0;
    p.bleedout = this.cfg.downed.bleedout;
    p.action = 'none';
    p.buffer = 'none';
    p.reviveProgress = 0;
    p.autoReviveTimer = 0;
    clearStatus(p.status);
    this.events.push({ type: 'down', player: p.id });
  }

  private revive(p: Player, hpFrac: number, auto: boolean): void {
    p.state = 'alive';
    p.hp = Math.max(1, Math.round(p.maxHp * hpFrac));
    p.reviveProgress = 0;
    p.iframes = this.cfg.downed.reviveIframes;
    p.action = 'none';
    this.events.push({ type: 'revive', player: p.id, auto });
  }

  /** Levantar compañeros: hay que mantener pulsado junto al caído. */
  private updateRevive(inputs: readonly PlayerInput[], dt: number, combat: boolean): void {
    const r = this.cfg.downed;
    for (const p of this.players) { p.reviving = false; p.canRevive = false; }
    for (const d of this.players) {
      if (d.state !== 'downed') continue;
      let helped = false;
      for (const h of this.players) {
        if (h.state !== 'alive' || h === d) continue;
        if (Math.hypot(h.x - d.x, h.y - d.y) > r.reviveRadius) continue;
        h.canRevive = true;
        if (combat && inputs[h.id]?.revive) {
          h.reviving = true;
          helped = true;
        }
      }
      if (helped) {
        d.reviveProgress += dt;
        if (d.reviveProgress >= r.reviveTime) this.revive(d, r.reviveHp, false);
      } else {
        d.reviveProgress = 0;
      }
    }
  }

  /** Mantiene a los jugadores locales dentro del encuadre común. */
  private applyTether(center: { x: number; y: number }): void {
    if (!this.tether || this.players.length < 2) return;
    const m = this.cfg.camera.tetherMargin;
    const hw = this.tether.w / 2 - m;
    const hh = this.tether.h / 2 - m;
    for (const p of this.players) {
      if (p.state !== 'alive') continue;
      p.x = clamp(p.x, center.x - hw, center.x + hw);
      p.y = clamp(p.y, center.y - hh, center.y + hh);
    }
  }

  private updateGroupCenter(): void {
    const ps = this.players.filter((p) => p.state !== 'dead');
    const list = ps.length ? ps : this.players;
    let x = 0;
    let y = 0;
    for (const p of list) { x += p.x; y += p.y; }
    x /= list.length;
    y /= list.length;
    if (this.tether) {
      const W = this.cfg.world;
      x = clamp(x, this.tether.w / 2, W.width - this.tether.w / 2);
      y = clamp(y, this.tether.h / 2, W.height - this.tether.h / 2);
    }
    this.groupCenter.x = x;
    this.groupCenter.y = y;
  }

  // ───────────────────────────── Enemigos ─────────────────────────────

  hurtSize(kind: EnemyKind) {
    return kind === 'slow' ? this.cfg.boxes.slowHurt : this.cfg.boxes.mediumHurt;
  }

  footSize(kind: EnemyKind) {
    return kind === 'slow' ? this.cfg.boxes.slowFoot : this.cfg.boxes.mediumFoot;
  }

  private buildSeparationGrid(): void {
    if (this.sepNext.length < this.enemies.length) this.sepNext = new Int32Array(this.enemies.length * 2);
    this.sepHead.fill(-1);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      const cx = clamp(Math.floor(e.x / SEP_CELL), 0, this.sepCols - 1);
      const cy = clamp(Math.floor(e.y / SEP_CELL), 0, this.sepRows - 1);
      const c = cy * this.sepCols + cx;
      this.sepNext[i] = this.sepHead[c];
      this.sepHead[c] = i;
    }
  }

  private updateEnemies(dt: number): void {
    const cfg = this.cfg;
    const ai = cfg.enemyAI;
    const W = cfg.world;
    const alive = this.players.filter((p) => p.state === 'alive');
    this.buildSeparationGrid();
    const R = ai.separationRadius;
    const eh: Rect = { x: 0, y: 0, w: 0, h: 0 };
    const hh: Rect = { x: 0, y: 0, w: 0, h: 0 };

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.active) continue;
      const s = cfg.enemies[e.kind];
      e.flash = Math.max(0, e.flash - dt);
      e.contactCd = Math.max(0, e.contactCd - dt);
      let vx = 0;
      let vy = 0;

      // ¿Está tocando a algún héroe?
      hurtRect(e.x, e.y, this.hurtSize(e.kind), eh);
      let touching: Player | null = null;
      for (const p of alive) {
        if (overlaps(eh, hurtRect(p.x, p.y, cfg.boxes.heroHurt, hh))) { touching = p; break; }
      }

      if (e.hitstun > 0) {
        e.hitstun -= dt;
        vx = e.kx;
        vy = e.ky;
        const damp = Math.exp(-ai.knockbackDamping * dt);
        e.kx *= damp;
        e.ky *= damp;
      } else {
        // Héroe más cercano: si ya está a distancia de golpe, el enemigo se planta (y no se le sube encima).
        let near: Player | null = null;
        let nearD = Infinity;
        for (const p of alive) {
          const dd = Math.hypot(p.x - e.x, p.y - e.y);
          if (dd < nearD) { nearD = dd; near = p; }
        }
        if (near && nearD < ai.stopDistance) {
          const push = ((ai.stopDistance - nearD) / ai.stopDistance) * s.speed * 2;
          const l = nearD || 1;
          vx += ((e.x - near.x) / l) * push;
          vy += ((e.y - near.y) / l) * push;
        } else if (alive.length) {
          // Dirección del campo de flujo; cerca del objetivo, directo al héroe más cercano.
          const ci = this.flow.cellIndex(e.x, e.y);
          const d = this.flow.dist[ci];
          let dx = this.flow.dir[ci * 2];
          let dy = this.flow.dir[ci * 2 + 1];
          if (d === UNREACHABLE || d <= 28 || (dx === 0 && dy === 0)) {
            let best = Infinity;
            for (const p of alive) {
              const dd = (p.x - e.x) ** 2 + (p.y - e.y) ** 2;
              if (dd < best) { best = dd; dx = p.x - e.x; dy = p.y - e.y; }
            }
            const l = Math.hypot(dx, dy) || 1;
            dx /= l; dy /= l;
          }
          vx = dx * s.speed;
          vy = dy * s.speed;
        }
        // Separación entre enemigos
        let sx = 0;
        let sy = 0;
        const gx = clamp(Math.floor(e.x / SEP_CELL), 0, this.sepCols - 1);
        const gy = clamp(Math.floor(e.y / SEP_CELL), 0, this.sepRows - 1);
        for (let oy = -1; oy <= 1; oy++) {
          const yy = gy + oy;
          if (yy < 0 || yy >= this.sepRows) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const xx = gx + ox;
            if (xx < 0 || xx >= this.sepCols) continue;
            for (let j = this.sepHead[yy * this.sepCols + xx]; j !== -1; j = this.sepNext[j]) {
              if (j === i) continue;
              const o = this.enemies[j];
              let ddx = e.x - o.x;
              let ddy = e.y - o.y;
              let dist = Math.hypot(ddx, ddy);
              if (dist >= R) continue;
              if (dist < 0.01) { ddx = ((e.id * 7) % 3) - 1 || 1; ddy = ((e.id * 13) % 3) - 1; dist = Math.hypot(ddx, ddy); }
              const f = (R - dist) / R;
              sx += (ddx / dist) * f;
              sy += (ddy / dist) * f;
            }
          }
        }
        vx += sx * ai.separationStrength;
        vy += sy * ai.separationStrength;
      }

      moveWithCollision(e, vx * dt, vy * dt, this.footSize(e.kind), this.obstacles, W.width, W.height);

      // Daño por contacto
      if (touching && e.contactCd <= 0 && e.hitstun <= 0 && touching.iframes <= 0 && touching.state === 'alive') {
        e.contactCd = s.contactInterval;
        if (!cfg.debug.godMode) {
          touching.iframes = cfg.combat.heroIframes;
          let st: 'bleed' | 'poison' | null = null;
          if (this.rng.chance(s.effectChance)) {
            applyStatus(touching.status, s.effect, cfg.status);
            st = s.effect;
          }
          this.events.push({ type: 'heroHit', player: touching.id, enemy: e.id, amount: e.damage, status: st });
          this.damageHero(touching, e.damage);
        }
      }
    }
  }
}
