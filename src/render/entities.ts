// Dibujo de los personajes: héroes y enemigos como sprites 2.5D animados desde sus hojas,
// sombras, cuerpos que caen al morir, partículas por eventos y etiquetas P1–P4 en el DOM.
// Solo LEE el estado de la simulación: no cambia nada de la partida.
import * as THREE from 'three';
import { CHARACTER_ORDER } from '../config/characters';
import { GRAPHICS } from '../config/graphics';
import type { Simulation } from '../sim/simulation';
import type { Player, SimEvent } from '../sim/types';
import { atlasTextures } from './assets';
import { ATLAS } from './atlas.gen';
import { octant, sideOctant } from './directions';
import { ParticleSystem, Shockwaves } from './particles';
import { blankInstance, SpriteLayer } from './spriteLayer';
import type { Stage } from './stage';
import { radialTexture } from './world3d';

const ENEMY_CAPACITY = 320;
const GHOSTS = 48;
const GHOST_TIME = 0.75;
const ATTACK_ANIM = 0.5;

interface EnemyAnim {
  id: number;
  live: boolean;
  kind: 'slow' | 'medium';
  attack: number;
  ability: boolean;
  flip: boolean;
  px: number;
  py: number;
  phase: number;
  anim: string;
  frame: number;
}

interface Ghost {
  active: boolean;
  kind: 'slow' | 'medium';
  anim: string;
  frame: number;
  flip: boolean;
  x: number;
  z: number;
  t: number;
}

export class EntityRenderer {
  readonly group = new THREE.Group();
  private layers = new Map<string, SpriteLayer>();
  private shadows: THREE.InstancedMesh;
  private sparks = new ParticleSystem(700, true);
  private gore = new ParticleSystem(900, false);
  private waves = new Shockwaves(10);
  private enemyAnim: EnemyAnim[] = [];
  private ghosts: Ghost[] = [];
  private heroFlip: boolean[] = [];
  /** Distancia recorrida por cada héroe (casillas) y su última posición: marca el paso al andar. */
  private heroDist: number[] = [];
  private heroPrev: { x: number; y: number }[] = [];
  /** Anillo bajo cada héroe: de su color en pie (para encontrarlo en la horda) y rojo al caer. */
  private heroRings: THREE.Mesh[] = [];
  private heroColors: THREE.Color[] = [];
  private inst = blankInstance();
  private m4 = new THREE.Matrix4();
  private v3 = new THREE.Vector3();
  private scr = { x: 0, y: 0, visible: false };
  private overlay: HTMLDivElement;
  private tags: HTMLDivElement[] = [];
  private bars: HTMLDivElement[] = [];
  private time = 0;
  private T: number;

  constructor(private sim: Simulation, private stage: Stage, overlayHost: HTMLElement) {
    this.T = sim.cfg.world.tile;
    for (const id of CHARACTER_ORDER) {
      const color = new THREE.Color(sim.cfg.characters[id].color);
      const layer = new SpriteLayer(atlasTextures(id), ATLAS[id], 4, GRAPHICS.heroScale, { silhouette: color });
      this.layers.set(id, layer);
      this.group.add(layer.group);
    }
    for (const id of ['slow', 'medium'] as const) {
      const layer = new SpriteLayer(atlasTextures(id), ATLAS[id], ENEMY_CAPACITY, GRAPHICS[`${id}Scale`], { renderOrder: 2 });
      this.layers.set(id, layer);
      this.group.add(layer.group);
    }
    const sgeo = new THREE.PlaneGeometry(1, 1);
    sgeo.rotateX(-Math.PI / 2);
    this.shadows = new THREE.InstancedMesh(sgeo, new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }), ENEMY_CAPACITY + GHOSTS + 8);
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadows.frustumCulled = false;
    this.shadows.count = 0;
    this.shadows.renderOrder = 1;
    this.group.add(this.shadows, this.gore.points, this.sparks.points, this.waves.group);
    for (let i = 0; i < GHOSTS; i++) this.ghosts.push({ active: false, kind: 'slow', anim: 'idle', frame: 0, flip: false, x: 0, z: 0, t: 0 });

    // Etiquetas de jugador y barras de reanimación (DOM, nítidas a cualquier resolución).
    this.overlay = document.createElement('div');
    this.overlay.className = 'world-overlay';
    overlayHost.appendChild(this.overlay);
    sim.players.forEach((p) => {
      const tag = document.createElement('div');
      tag.className = 'ptag';
      tag.textContent = `P${p.id + 1}`;
      tag.style.setProperty('--c', `#${sim.cfg.characters[p.char].color.toString(16).padStart(6, '0')}`);
      const bar = document.createElement('div');
      bar.className = 'pbar';
      bar.innerHTML = '<i></i><span></span>';
      this.overlay.append(tag, bar);
      this.tags.push(tag);
      this.bars.push(bar);
      this.heroFlip.push(false);
      this.heroDist.push(0);
      this.heroPrev.push({ x: p.x, y: p.y });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.8, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      );
      ring.visible = false;
      ring.renderOrder = 3;
      this.heroRings.push(ring);
      this.heroColors.push(new THREE.Color(sim.cfg.characters[p.char].color));
      this.group.add(ring);
    });
  }

  /** Reacción visual a un evento de la simulación. */
  onEvent(ev: SimEvent): void {
    const T = this.T;
    switch (ev.type) {
      case 'hit': {
        const x = ev.x / T, z = ev.y / T;
        this.sparks.emit({ x, y: 0.9, z, count: ev.heavy ? 22 : 12, color: '#ffd27a', speed: ev.heavy ? 8 : 5, up: 3, size: 0.18, life: 0.32, gravity: 7 });
        this.gore.emit({ x, y: 0.8, z, count: ev.heavy ? 14 : 7, color: '#7a1014', speed: 3.2, up: 3.5, size: 0.26, life: 0.7, gravity: 14 });
        if (ev.heavy) {
          this.waves.spawn(x, z, 2.2, '#ffcf8a');
          this.stage.addShake(0.14);
        }
        break;
      }
      case 'kill': {
        const x = ev.x / T, z = ev.y / T;
        if (ev.kind === 'slow') {
          this.gore.emit({ x, y: 0.7, z, count: 26, color: '#5a0d10', speed: 4, up: 4, size: 0.3, life: 0.9, gravity: 14 });
          this.gore.emit({ x, y: 0.7, z, count: 10, color: '#4f7a24', speed: 3, up: 3, size: 0.26, life: 0.8, gravity: 12 });
        } else {
          this.sparks.emit({ x, y: 0.9, z, count: 26, color: '#7ad8ff', speed: 7, up: 4, size: 0.16, life: 0.45, gravity: 9 });
          this.sparks.emit({ x, y: 0.9, z, count: 12, color: '#ffb050', speed: 5, up: 3, size: 0.2, life: 0.35, gravity: 8 });
          this.gore.emit({ x, y: 0.8, z, count: 14, color: '#2a2a2e', speed: 1.2, up: 1.8, size: 0.55, life: 1.1, gravity: -0.6, drag: 3 });
        }
        this.waves.spawn(x, z, 1.4, ev.kind === 'slow' ? '#ff6040' : '#60d0ff', 0.3);
        break;
      }
      case 'heroHit': {
        const p = this.sim.players[ev.player];
        const x = p.x / T, z = p.y / T;
        this.sparks.emit({ x, y: 1, z, count: 12, color: '#ff4a3a', speed: 4, up: 2.5, size: 0.18, life: 0.3, gravity: 6 });
        if (ev.status === 'poison') this.gore.emit({ x, y: 0.9, z, count: 14, color: '#6cff6c', speed: 1.5, up: 2, size: 0.25, life: 0.8, gravity: -1, drag: 3 });
        if (ev.status === 'bleed') this.gore.emit({ x, y: 0.9, z, count: 14, color: '#c01818', speed: 2.5, up: 3, size: 0.24, life: 0.7, gravity: 12 });
        this.stage.addShake(0.12);
        const i = this.sim.enemies.findIndex((e) => e.id === ev.enemy);
        const a = this.enemyAnim[i];
        if (a) {
          a.attack = ATTACK_ANIM;
          a.ability = ev.status !== null;
          a.flip = p.x < this.sim.enemies[i].x;
        }
        break;
      }
      case 'roll': {
        const p = this.sim.players[ev.player];
        this.gore.emit({ x: p.x / T, y: 0.15, z: p.y / T, count: 8, color: '#8a7a6a', speed: 1.6, up: 0.8, size: 0.4, life: 0.45, gravity: 0.5, drag: 4 });
        break;
      }
      case 'swing': {
        if (!ev.heavy) break;
        const p = this.sim.players[ev.player];
        this.gore.emit({ x: p.x / T, y: 0.1, z: p.y / T, count: 6, color: '#8a7a6a', speed: 2, up: 0.5, size: 0.4, life: 0.4, gravity: 0.5, drag: 4 });
        break;
      }
      case 'down': {
        const p = this.sim.players[ev.player];
        this.waves.spawn(p.x / T, p.y / T, 2.6, '#ff5040', 0.5);
        this.gore.emit({ x: p.x / T, y: 0.2, z: p.y / T, count: 16, color: '#8a7a6a', speed: 2.5, up: 1, size: 0.45, life: 0.6, gravity: 1, drag: 4 });
        this.stage.addShake(0.25);
        break;
      }
      case 'revive': {
        const p = this.sim.players[ev.player];
        this.sparks.emit({ x: p.x / T, y: 0.3, z: p.y / T, count: 34, color: '#7affc8', speed: 1.8, up: 5, size: 0.2, life: 0.9, gravity: -1, drag: 2 });
        this.waves.spawn(p.x / T, p.y / T, 2.4, '#5ff0ff', 0.6);
        break;
      }
      case 'roundStart': {
        const z = this.sim.centerZone;
        this.waves.spawn((z.x + z.w / 2) / T, (z.y + z.h / 2) / T, z.w / T, '#5ff0ff', 0.9);
        this.stage.addShake(0.1);
        break;
      }
      default:
        break;
    }
  }

  update(dt: number, debugBoxes: boolean): void {
    this.time += dt;
    const sim = this.sim;
    const T = this.T;
    const t = this.time;
    for (const l of this.layers.values()) l.begin();
    this.layers.get('slow')!.setScale(GRAPHICS.slowScale);
    this.layers.get('medium')!.setScale(GRAPHICS.mediumScale);
    let nShadow = 0;
    const shadow = (x: number, z: number, s: number): void => {
      this.m4.makeScale(s, 1, s * 0.62).setPosition(x, 0.02, z);
      this.shadows.setMatrixAt(nShadow++, this.m4);
    };

    // ── Héroes ──
    for (const p of sim.players) {
      const L = this.layers.get(p.char)!;
      L.setScale(GRAPHICS.heroScale);
      const s = this.inst;
      const x = p.x / T, z = p.y / T;
      const prev = this.heroPrev[p.id];
      this.heroDist[p.id] += Math.min(1, Math.hypot(p.x - prev.x, p.y - prev.y) / T);
      prev.x = p.x; prev.y = p.y;
      Object.assign(s, { x, y: 0, z, rot: 0, r: 1, g: 1, b: 1, flash: 0, alpha: 1, scale: 1, lift: 0 });
      if (p.fx > 0.1) this.heroFlip[p.id] = false;
      else if (p.fx < -0.1) this.heroFlip[p.id] = true;
      s.flip = this.heroFlip[p.id];
      s.dir = octant(p.fx, p.fy);
      this.heroAnim(p, L, s);
      if (p.state !== 'dead') shadow(x, z, 1.25);
      // Silueta del héroe a través de los bloques: la dibuja la capa (xray).
      L.push(s);
      this.placeOverlay(p, x, z, L.height('idle'));
      const ring = this.heroRings[p.id];
      const rmat = ring.material as THREE.MeshBasicMaterial;
      ring.visible = p.state !== 'dead';
      ring.position.set(x, 0.03, z);
      if (p.state === 'downed') {
        const k = (t * 1.6) % 1;
        ring.scale.setScalar(0.8 + k * 0.7);
        rmat.color.set('#ff3030');
        rmat.opacity = 0.9 * (1 - k);
      } else {
        ring.scale.set(0.95, 1, 0.75);
        rmat.color.copy(this.heroColors[p.id]);
        rmat.opacity = 0.55;
      }
    }

    // ── Enemigos ──
    for (let i = 0; i < sim.enemies.length; i++) {
      const e = sim.enemies[i];
      let a = this.enemyAnim[i];
      if (!a) {
        a = { id: -1, live: false, kind: e.kind, attack: 0, ability: false, flip: false, px: e.x, py: e.y, phase: Math.random() * 10, anim: 'idle', frame: 0 };
        this.enemyAnim[i] = a;
      }
      // Murió (o su hueco se reutilizó en este mismo paso): deja un cuerpo que cae.
      if (a.live && (!e.active || a.id !== e.id)) this.spawnGhost(a);
      if (!e.active) { a.live = false; continue; }
      if (a.id !== e.id) {
        Object.assign(a, { id: e.id, kind: e.kind, attack: 0, ability: false, px: e.x, py: e.y, phase: Math.random() * 10, flip: e.x > sim.cfg.world.width / 2 });
      }
      a.live = true;
      const dx = e.x - a.px, dy = e.y - a.py;
      a.px = e.x; a.py = e.y;
      const moving = dt > 0 && Math.hypot(dx, dy) / dt > 6;
      if (a.attack <= 0 && Math.abs(dx) > 0.15) a.flip = dx < 0;
      a.attack = Math.max(0, a.attack - dt);
      const L = this.layers.get(e.kind)!;
      if (a.attack > 0) {
        a.anim = a.ability ? 'ability' : 'attack';
        a.frame = Math.min(L.frames(a.anim) - 1, Math.floor((1 - a.attack / ATTACK_ANIM) * L.frames(a.anim)));
      } else if (moving) {
        a.anim = 'walk';
        a.frame = Math.floor(t * (e.kind === 'slow' ? 7 : 11) + a.phase);
      } else {
        a.anim = 'idle';
        a.frame = Math.floor(t * 7 + a.phase);
      }
      const s = this.inst;
      const x = e.x / T, z = e.y / T;
      const stun = e.hitstun > 0 ? Math.sin(t * 90) * 0.04 : 0;
      Object.assign(s, { x: x + stun, y: 0, z, anim: a.anim, frame: a.frame, flip: a.flip, dir: sideOctant(a.flip), rot: 0, r: 1, g: 1, b: 1, flash: e.flash > 0 ? 0.6 : 0, alpha: 1, scale: 1, lift: 0 });
      L.push(s);
      shadow(x, z, 1.15);
    }

    // ── Cuerpos que caen ──
    for (const g of this.ghosts) {
      if (!g.active) continue;
      g.t += dt;
      const k = g.t / GHOST_TIME;
      if (k >= 1) { g.active = false; continue; }
      const fall = Math.min(1, g.t / 0.3);
      const s = this.inst;
      Object.assign(s, {
        x: g.x, y: -Math.max(0, g.t - 0.3) * 1.6, z: g.z, anim: g.anim, frame: g.frame, flip: g.flip, dir: sideOctant(g.flip),
        rot: (g.flip ? -1 : 1) * fall * 1.35, r: 0.75, g: 0.55, b: 0.55, flash: g.t < 0.07 ? 1 : 0, alpha: 1 - k * k, scale: 1, lift: 0,
      });
      this.layers.get(g.kind)!.push(s);
      shadow(g.x, g.z, 1.15 * (1 - k));
    }

    for (const l of this.layers.values()) l.end();
    this.shadows.count = nShadow;
    this.shadows.instanceMatrix.needsUpdate = true;
    this.sparks.update(dt);
    this.gore.update(dt);
    this.waves.update(dt);
    this.sparks.setViewport(this.stage.pixelHeight, this.stage.camera.fov);
    this.gore.setViewport(this.stage.pixelHeight, this.stage.camera.fov);
    this.overlay.classList.toggle('debug', debugBoxes);
  }

  /** Luz y niebla de la escena para los sprites. */
  setEnvironment(light: THREE.Color, fog: THREE.Color, density: number, fires: readonly THREE.Vector4[]): void {
    for (const l of this.layers.values()) {
      l.setEnvironment(light, fog, density);
      l.setLights(fires);
    }
  }

  private heroAnim(p: Player, L: SpriteLayer, s: ReturnType<typeof blankInstance>): void {
    const cb = this.sim.cfg.combat;
    const t = this.time;
    // Tumbado: la figura gira 90° (la cabeza hacia atrás) y se baja hasta apoyarse en el suelo.
    if (p.state === 'dead' || p.state === 'downed') {
      s.anim = 'idle'; s.frame = 0;
      s.dir = sideOctant(s.flip);
      s.rot = s.flip ? -Math.PI / 2 : Math.PI / 2;
      s.lift = -(L.height('idle') * 0.5 - 0.45);
      if (p.state === 'dead') {
        s.r = s.g = s.b = 0.5;
        s.alpha = 0.55;
      } else {
        const k = 0.5 + 0.5 * Math.sin(t * 6);
        s.r = 1.25; s.g = 0.8 + k * 0.15; s.b = 0.8 + k * 0.15;
        s.flash = k * 0.18;
      }
      return;
    }
    if (p.action === 'attack' || p.action === 'heavy') {
      const a = p.action === 'attack' ? cb.attack : cb.heavy;
      const anim = p.action === 'heavy' ? 'special' : p.comboStep === 2 ? 'attack2' : 'attack1';
      const n = L.frames(anim);
      s.anim = anim;
      s.frame = Math.min(n - 1, Math.floor((p.actionTime / (a.windup + a.active + a.recovery)) * n));
    } else if (p.action === 'roll') {
      if (L.directional('roll')) {
        // Hoja de esquiva: se agacha, se hace bola y se levanta, repartido a lo largo del rodar.
        const n = L.frames('roll');
        s.anim = 'roll';
        s.frame = Math.min(n - 1, Math.floor((p.actionTime / cb.roll.duration) * n));
      } else {
        // Sin hoja de esquiva: el andar dando una vuelta entera.
        s.anim = 'walk';
        s.frame = Math.floor(t * 16);
        s.rot = (s.flip ? 1 : -1) * Math.min(1, p.actionTime / cb.roll.duration) * Math.PI * 2;
        s.scale = 0.88;
      }
    } else if (p.moving) {
      s.anim = 'walk';
      // Hojas nuevas: el paso sigue a la distancia recorrida, así los pies patinan menos.
      // Las antiguas (vista lateral) siguen a ritmo fijo.
      s.frame = L.directional('walk')
        ? Math.floor((this.heroDist[p.id] / GRAPHICS.walkStride) * L.frames('walk'))
        : Math.floor(t * 11 + p.id * 2);
    } else {
      s.anim = 'idle';
      s.frame = Math.floor(t * 8 + p.id * 3);
    }
    if (p.hurtTimer > 0) s.flash = 0.85;
    if (p.status.poison > 0) { s.r *= 0.75; s.b *= 0.75; s.g *= 1.1; }
    if (p.status.bleed > 0) { s.g *= 0.7; s.b *= 0.7; s.r *= 1.15; }
    if (p.iframes > 0 && p.action !== 'roll') s.alpha = Math.sin(t * 40) > 0 ? 1 : 0.4;
  }

  private spawnGhost(a: EnemyAnim): void {
    const g = this.ghosts.find((x) => !x.active) ?? this.ghosts.reduce((m, x) => (x.t > m.t ? x : m));
    Object.assign(g, { active: true, kind: a.kind, anim: a.anim, frame: a.frame, flip: a.flip, x: a.px / this.T, z: a.py / this.T, t: 0 });
    a.live = false;
  }

  /** Etiqueta P1–P4 sobre la cabeza y barra de reanimación/desangrado. */
  private placeOverlay(p: Player, x: number, z: number, h: number): void {
    const tag = this.tags[p.id];
    const bar = this.bars[p.id];
    this.v3.set(x, p.state === 'alive' ? h * 0.92 : 1.2, z);
    this.stage.project(this.v3, this.scr);
    const show = this.scr.visible && p.state !== 'dead';
    tag.style.display = show && this.sim.players.length > 1 ? '' : 'none';
    tag.style.transform = `translate(${this.scr.x.toFixed(1)}px, ${this.scr.y.toFixed(1)}px) translate(-50%, -100%)`;
    const downed = p.state === 'downed';
    bar.style.display = show && downed ? '' : 'none';
    if (downed) {
      const d = this.sim.cfg.downed;
      const auto = this.sim.solo && p.autoRevives > 0;
      const reviving = p.reviveProgress > 0;
      const frac = reviving ? p.reviveProgress / d.reviveTime : auto ? 1 : p.bleedout / d.bleedout;
      bar.classList.toggle('reviving', reviving);
      (bar.firstChild as HTMLElement).style.width = `${Math.round(frac * 100)}%`;
      (bar.lastChild as HTMLElement).textContent = reviving ? 'LEVANTANDO' : auto ? '…' : `${Math.ceil(p.bleedout)}s`;
      bar.style.transform = `translate(${this.scr.x.toFixed(1)}px, ${(this.scr.y - 26).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  dispose(): void {
    this.overlay.remove();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      for (const mat of mats) mat.dispose();
    });
    this.group.removeFromParent();
  }
}
