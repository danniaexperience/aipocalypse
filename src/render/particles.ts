// Partículas reutilizables: chispas (brillan, mezcla aditiva) y salpicaduras/polvo (mezcla normal).
// Un único búfer por sistema: nunca se crean ni destruyen objetos durante la partida.
import * as THREE from 'three';

const VERT = /* glsl */ `
attribute vec3 color;
attribute float size;
attribute float alpha;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = color;
  vAlpha = alpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * uScale / max(0.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
uniform float uSoft;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if (r > 1.0 || vAlpha <= 0.0) discard;
  float a = mix(1.0, 1.0 - r * r, uSoft) * vAlpha;
  gl_FragColor = vec4(vColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface Burst {
  x: number; y: number; z: number;
  count: number;
  color: THREE.ColorRepresentation;
  /** Variación de color (0..1). */
  jitter?: number;
  speed: number;
  /** Velocidad vertical extra. */
  up?: number;
  size: number;
  life: number;
  gravity?: number;
  /** Arrastre del aire (1/s). */
  drag?: number;
}

export class ParticleSystem {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private baseSize: Float32Array;
  private alpha: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private grav: Float32Array;
  private drag: Float32Array;
  private next = 0;
  private material: THREE.ShaderMaterial;
  private tmpColor = new THREE.Color();

  constructor(readonly capacity: number, additive: boolean) {
    this.pos = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.baseSize = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.grav = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uScale: { value: 400 }, uSoft: { value: additive ? 1 : 0.35 } },
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 3 : 2;
  }

  /** Escala de tamaño según la altura del lienzo en píxeles y el campo de visión. */
  setViewport(pixelHeight: number, fovDeg: number): void {
    this.material.uniforms.uScale.value = pixelHeight / (2 * Math.tan((fovDeg * Math.PI) / 360));
  }

  emit(b: Burst): void {
    const c = this.tmpColor.set(b.color);
    const j = b.jitter ?? 0.15;
    for (let k = 0; k < b.count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const a = Math.random() * Math.PI * 2;
      const sp = b.speed * (0.35 + Math.random() * 0.65);
      this.pos[i * 3] = b.x;
      this.pos[i * 3 + 1] = b.y;
      this.pos[i * 3 + 2] = b.z;
      this.vel[i * 3] = Math.cos(a) * sp;
      this.vel[i * 3 + 1] = (b.up ?? 0) * (0.5 + Math.random() * 0.8);
      this.vel[i * 3 + 2] = Math.sin(a) * sp;
      const v = 1 - j + Math.random() * j * 2;
      this.col[i * 3] = c.r * v;
      this.col[i * 3 + 1] = c.g * v;
      this.col[i * 3 + 2] = c.b * v;
      this.baseSize[i] = b.size * (0.6 + Math.random() * 0.7);
      this.life[i] = this.maxLife[i] = b.life * (0.6 + Math.random() * 0.6);
      this.grav[i] = b.gravity ?? 0;
      this.drag[i] = b.drag ?? 2;
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const t = Math.max(0, this.life[i] / this.maxLife[i]);
      const damp = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= damp;
      this.vel[i * 3 + 2] *= damp;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * damp - this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      // Rebote suave contra el suelo.
      if (this.pos[i * 3 + 1] < 0.02) {
        this.pos[i * 3 + 1] = 0.02;
        this.vel[i * 3 + 1] *= -0.25;
        this.vel[i * 3] *= 0.6;
        this.vel[i * 3 + 2] *= 0.6;
      }
      this.alpha[i] = Math.min(1, t * 2.2);
      this.size[i] = this.baseSize[i] * (0.4 + 0.6 * t);
    }
    const g = this.points.geometry;
    for (const name of ['position', 'color', 'size', 'alpha']) g.attributes[name].needsUpdate = true;
  }

  clear(): void {
    this.life.fill(0);
    this.alpha.fill(0);
  }
}

/** Ondas de choque en el suelo (golpe fuerte, caídas): anillos que se expanden. */
export class Shockwaves {
  readonly group = new THREE.Group();
  private rings: { mesh: THREE.Mesh; t: number; dur: number; size: number }[] = [];
  /** Anillo grueso para ondas pequeñas y fino para las grandes (si no, taparían media pantalla). */
  private thick = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
  private thin = new THREE.RingGeometry(0.965, 1, 96).rotateX(-Math.PI / 2);

  constructor(count: number) {
    const geo = this.thick;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      mesh.visible = false;
      mesh.renderOrder = 1;
      this.group.add(mesh);
      this.rings.push({ mesh, t: 1, dur: 1, size: 1 });
    }
  }

  spawn(x: number, z: number, size: number, color: THREE.ColorRepresentation, dur = 0.35): void {
    const r = this.rings.reduce((a, b) => (b.t / b.dur > a.t / a.dur ? b : a));
    r.t = 0;
    r.dur = dur;
    r.size = size;
    r.mesh.position.set(x, 0.05, z);
    r.mesh.geometry = size > 4 ? this.thin : this.thick;
    (r.mesh.material as THREE.MeshBasicMaterial).color.set(color);
    r.mesh.visible = true;
  }

  update(dt: number): void {
    for (const r of this.rings) {
      if (!r.mesh.visible) continue;
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) { r.mesh.visible = false; continue; }
      const e = 1 - (1 - k) ** 3;
      r.mesh.scale.setScalar(0.2 + e * r.size);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (r.size > 4 ? 0.6 : 0.9);
    }
  }
}
