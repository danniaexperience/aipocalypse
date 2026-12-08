// Modo debug (F1): cajas de pies (amarillo), de recibir golpes (rojo), de ataque (blanco),
// obstáculos (cian) y, opcionalmente, el campo de flujo. Todo en un único búfer de líneas.
import * as THREE from 'three';
import type { Rect } from '../config/world';
import { UNREACHABLE } from '../sim/flowfield';
import { footRect, hurtRect } from '../sim/geom';
import type { Simulation } from '../sim/simulation';

const MAX_VERTS = 20000;

export class DebugDraw {
  readonly lines: THREE.LineSegments;
  private pos = new Float32Array(MAX_VERTS * 3);
  private col = new Float32Array(MAX_VERTS * 3);
  private n = 0;
  private r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private c = new THREE.Color();

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, toneMapped: false }));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 10;
    this.lines.visible = false;
  }

  private seg(x0: number, z0: number, x1: number, z1: number, y: number): void {
    if (this.n + 2 > MAX_VERTS) return;
    const i = this.n * 3;
    this.pos[i] = x0; this.pos[i + 1] = y; this.pos[i + 2] = z0;
    this.pos[i + 3] = x1; this.pos[i + 4] = y; this.pos[i + 5] = z1;
    this.col[i] = this.col[i + 3] = this.c.r;
    this.col[i + 1] = this.col[i + 4] = this.c.g;
    this.col[i + 2] = this.col[i + 5] = this.c.b;
    this.n += 2;
  }

  /** Rectángulo de la simulación (u) dibujado en el suelo (casillas). */
  private rect(r: Rect, T: number, y = 0.06): void {
    const x0 = r.x / T, z0 = r.y / T, x1 = (r.x + r.w) / T, z1 = (r.y + r.h) / T;
    this.seg(x0, z0, x1, z0, y);
    this.seg(x1, z0, x1, z1, y);
    this.seg(x1, z1, x0, z1, y);
    this.seg(x0, z1, x0, z0, y);
  }

  update(sim: Simulation, show: boolean, showFlow: boolean): void {
    this.lines.visible = show;
    if (!show) return;
    this.n = 0;
    const T = sim.cfg.world.tile;
    const b = sim.cfg.boxes;
    this.c.set('#38e0ff');
    for (const o of sim.obstacles) this.rect(o, T, 0.04);
    if (showFlow) {
      const f = sim.flow;
      this.c.set('#5a6cff');
      for (let cy = 0; cy < f.rows; cy++) {
        for (let cx = 0; cx < f.cols; cx++) {
          const i = cy * f.cols + cx;
          if (f.blocked[i] || f.dist[i] === UNREACHABLE) continue;
          const x = ((cx + 0.5) * f.cell) / T, z = ((cy + 0.5) * f.cell) / T;
          const s = (f.cell / T) * 0.4;
          this.seg(x, z, x + f.dir[i * 2] * s, z + f.dir[i * 2 + 1] * s, 0.05);
        }
      }
    }
    for (const p of sim.players) {
      if (p.state === 'dead') continue;
      this.c.set('#ffe040');
      this.rect(footRect(p.x, p.y, b.heroFoot, this.r), T, 0.08);
      this.c.set('#ff4050');
      this.rect(hurtRect(p.x, p.y, b.heroHurt, this.r), T, 0.1);
      if (p.action === 'attack' || p.action === 'heavy') {
        this.c.set('#ffffff');
        this.rect(sim.attackBoxOf(p), T, 0.12);
      }
    }
    for (const e of sim.enemies) {
      if (!e.active) continue;
      this.c.set('#ffe040');
      this.rect(footRect(e.x, e.y, sim.footSize(e.kind), this.r), T, 0.08);
      this.c.set('#ff4050');
      this.rect(hurtRect(e.x, e.y, sim.hurtSize(e.kind), this.r), T, 0.1);
    }
    const g = this.lines.geometry;
    g.setDrawRange(0, this.n);
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  }
}
