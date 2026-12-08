// Capa de sprites 2.5D instanciados: todos los personajes de una misma hoja se dibujan en UNA llamada.
// Cada instancia es un plano que mira a la cámara, apoyado en sus pies, con su fotograma del atlas.
// Se descarta lo transparente en el sombreador, así el búfer de profundidad ordena solo (sin ordenar a mano).
import * as THREE from 'three';
import type { AnimMeta, AtlasMeta } from './atlas.gen';
import { sheetRow } from './directions';

export const MAX_LIGHTS = 6;

const VERT = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iSize;   // ancho (con signo: negativo = volteado), alto, giro en el plano (rad), desplazamiento vertical
attribute vec4 iUv;     // u0, v0, u1, v1
attribute vec4 iTint;   // rgb multiplicador, a = destello blanco
attribute float iAlpha;
varying vec2 vUv;
varying vec4 vTint;
varying float vAlpha;
varying float vFogDepth;
varying vec3 vWorld;
varying float vPlaneY;
void main() {
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  // Plano de -0,5..0,5 en x y 0..1 en y (pies abajo). El giro es alrededor del centro del sprite.
  vec2 q = vec2(position.x * abs(iSize.x), (position.y - 0.5) * iSize.y);
  float c = cos(iSize.z), s = sin(iSize.z);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  q.y += 0.5 * iSize.y + iSize.w;
  vec3 world = iPos + right * q.x + up * q.y;
  float u = iSize.x < 0.0 ? 1.0 - uv.x : uv.x;
  vUv = vec2(mix(iUv.x, iUv.z, u), mix(iUv.y, iUv.w, uv.y));
  vTint = iTint;
  vAlpha = iAlpha;
  vWorld = world;
  vec4 mv = viewMatrix * vec4(world, 1.0);
  vFogDepth = -mv.z;
  vec4 clipW = projectionMatrix * mv;
  // Profundidad: la del plano VERTICAL que pasa por los pies (mismo rayo de cámara).
  // El sprite se ve de frente, pero se ordena como un objeto de pie: no se mete en el muro
  // que tiene detrás y sí queda tapado por lo que tiene delante.
  vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 n = normalize(vec3(fwd.x, 0.0, fwd.z + 1e-5));
  vec3 rd = world - cameraPosition;
  float t = (dot(iPos - cameraPosition, n) - 0.06) / dot(rd, n);
  vec3 onPlane = cameraPosition + rd * t;
  vPlaneY = onPlane.y;
  vec4 clipP = projectionMatrix * viewMatrix * vec4(onPlane, 1.0);
  gl_Position = clipW;
  gl_Position.z = clipP.z / clipP.w * clipW.w;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uLight;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec4 uLights[${MAX_LIGHTS}];  // xyz posición, w intensidad
uniform vec3 uLightColor;
uniform vec3 uSilColor;
varying vec2 vUv;
varying vec4 vTint;
varying float vAlpha;
varying float vFogDepth;
varying vec3 vWorld;
varying float vPlaneY;
// Transparencia por tramado (parpadeo de invulnerable, desvanecer): no necesita ordenar.
float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));
  int i = x + y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i]) + 0.5) / 16.0;
}
void main() {
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.5) discard;
#ifdef SILHOUETTE
  // Silueta: solo donde algo tapa al personaje (prueba de profundidad invertida),
  // pero no la parte que queda bajo el suelo (figura tumbada).
  if (vPlaneY < 0.03) discard;
  gl_FragColor = vec4(uSilColor, 0.5 * step(0.5, vAlpha));
  #include <colorspace_fragment>
  return;
#endif
  if (vAlpha < 0.999 && vAlpha < bayer4(gl_FragCoord.xy)) discard;
  // Luz ambiente de la escena + fuegos cercanos (los sprites no usan las luces de Three.js).
  vec3 light = uLight;
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec3 d = uLights[i].xyz - vWorld;
    light += uLightColor * uLights[i].w / (1.0 + dot(d, d) * 0.35);
  }
  vec3 col = t.rgb * vTint.rgb * light;
  col = mix(col, vec3(1.0), vTint.a);
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
  col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface SpriteInstance {
  x: number; y: number; z: number;
  /** Animación y fotograma del atlas. */
  anim: string;
  frame: number;
  /** Volteo de las animaciones de una sola fila (vista lateral). */
  flip: boolean;
  /** Octante hacia el que mira (ver directions.ts): elige la fila y el volteo de las animaciones con 5 direcciones. */
  dir: number;
  rot: number;
  r: number; g: number; b: number;
  flash: number;
  alpha: number;
  /** Escala extra (1 = tamaño normal). */
  scale: number;
  /** Desplazamiento en la vertical de pantalla tras girar (casillas); sirve para apoyar en el suelo una figura tumbada. */
  lift: number;
}

export class SpriteLayer {
  readonly mesh: THREE.InstancedMesh;
  private pos: THREE.InstancedBufferAttribute;
  private size: THREE.InstancedBufferAttribute;
  private uvs: THREE.InstancedBufferAttribute;
  private tint: THREE.InstancedBufferAttribute;
  private alpha: THREE.InstancedBufferAttribute;
  private count = 0;
  readonly material: THREE.ShaderMaterial;
  /** Silueta visible a través de los bloques (solo héroes). */
  readonly xray: THREE.InstancedMesh | null = null;
  /** Casillas por píxel de la hoja antigua: fija el tamaño del personaje en el mundo. */
  private tilesPerPx: number;

  constructor(
    texture: THREE.Texture, readonly meta: AtlasMeta, readonly capacity: number, tilesPerPx: number,
    silhouette?: THREE.ColorRepresentation,
  ) {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.uvs = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
    for (const a of [this.pos, this.size, this.uvs, this.tint, this.alpha]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iPos', this.pos);
    geo.setAttribute('iSize', this.size);
    geo.setAttribute('iUv', this.uvs);
    geo.setAttribute('iTint', this.tint);
    geo.setAttribute('iAlpha', this.alpha);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uMap: { value: texture },
        uLight: { value: new THREE.Color(1, 1, 1) },
        uFogColor: { value: new THREE.Color(0, 0, 0) },
        uFogDensity: { value: 0 },
        uLights: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, -100, 0, 0)) },
        uLightColor: { value: new THREE.Color(1, 0.45, 0.15) },
        uSilColor: { value: new THREE.Color(1, 1, 1) },
      },
    });
    this.mesh = new THREE.InstancedMesh(geo, this.material, capacity);
    this.mesh.frustumCulled = false; // las posiciones van en atributos propios
    this.mesh.count = 0;
    if (silhouette !== undefined) {
      const mat = this.material.clone();
      mat.uniforms = this.material.uniforms; // comparten textura, luces y niebla
      mat.uniforms.uSilColor = { value: new THREE.Color(silhouette) };
      mat.defines = { SILHOUETTE: '' };
      mat.depthFunc = THREE.GreaterDepth;
      mat.depthWrite = false;
      // Mezcla propia en la lista de opacos: se dibuja tras bloques y héroes (orden 1) pero ANTES que
      // los enemigos (orden 2), que la tapan si están delante. Así solo se ve a través de los bloques.
      mat.transparent = false;
      mat.blending = THREE.CustomBlending;
      mat.blendSrc = THREE.SrcAlphaFactor;
      mat.blendDst = THREE.OneMinusSrcAlphaFactor;
      const x = new THREE.InstancedMesh(geo, mat, capacity);
      x.frustumCulled = false;
      x.count = 0;
      x.renderOrder = 1;
      (this as { xray: THREE.InstancedMesh | null }).xray = x;
    }
    this.tilesPerPx = tilesPerPx;
  }

  setScale(tilesPerPx: number): void {
    this.tilesPerPx = tilesPerPx;
  }

  private animMeta(anim: string): AnimMeta {
    const a = this.meta.anims;
    return a[anim] ?? a.idle ?? Object.values(a)[0];
  }

  /** Alto de la celda de una animación en el mundo (casillas). */
  height(anim: string): number {
    const a = this.animMeta(anim);
    return a.cellH * this.tilesPerPx * a.scale;
  }

  begin(): void {
    this.count = 0;
  }

  /** La animación viene de una hoja nueva, con 5 direcciones. */
  directional(anim: string): boolean {
    return this.meta.anims[anim]?.dirs === 5;
  }

  frames(anim: string): number {
    return this.meta.anims[anim]?.frames ?? 1;
  }

  push(s: SpriteInstance): void {
    if (this.count >= this.capacity) return;
    const i = this.count++;
    const a = this.animMeta(s.anim);
    const f = ((s.frame % a.frames) + a.frames) % a.frames;
    let row = 0, flip = s.flip;
    if (a.dirs === 5) ({ row, flip } = sheetRow(s.dir));
    // Medio texel hacia dentro para no sangrar a la celda vecina.
    const W = this.meta.width, H = this.meta.height;
    const px = a.x + f * a.cellW, py = a.y + row * a.cellH;
    const u0 = (px + 0.5) / W, u1 = (px + a.cellW - 0.5) / W;
    const v1 = 1 - (py + 0.5) / H, v0 = 1 - (py + a.cellH - 0.5) / H;
    const k = this.tilesPerPx * a.scale * s.scale;
    this.pos.setXYZ(i, s.x, s.y, s.z);
    // Se baja la celda lo que hay bajo los pies, para que estos toquen el suelo.
    this.size.setXYZW(i, (flip ? -1 : 1) * a.cellW * k, a.cellH * k, s.rot, s.lift - a.foot * k);
    this.uvs.setXYZW(i, u0, v0, u1, v1);
    this.tint.setXYZW(i, s.r, s.g, s.b, s.flash);
    this.alpha.setX(i, s.alpha);
  }

  end(): void {
    this.mesh.count = this.count;
    if (this.xray) this.xray.count = this.count;
    for (const a of [this.pos, this.size, this.uvs, this.tint, this.alpha]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }

  /** Luz y niebla de la escena (los sprites no usan las luces de Three.js). */
  setEnvironment(light: THREE.Color, fogColor: THREE.Color, fogDensity: number): void {
    this.material.uniforms.uLight.value.copy(light);
    this.material.uniforms.uFogColor.value.copy(fogColor);
    this.material.uniforms.uFogDensity.value = fogDensity;
  }

  /** Fuegos cercanos que iluminan a los personajes (posición e intensidad). */
  setLights(lights: readonly THREE.Vector4[]): void {
    const u = this.material.uniforms.uLights.value as THREE.Vector4[];
    for (let i = 0; i < MAX_LIGHTS; i++) {
      if (i < lights.length) u[i].copy(lights[i]);
      else u[i].set(0, -100, 0, 0);
    }
  }
}

/** Instancia por defecto, para reutilizar sin crear objetos en cada fotograma. */
export function blankInstance(): SpriteInstance {
  return { x: 0, y: 0, z: 0, anim: 'idle', frame: 0, flip: false, dir: 2, rot: 0, r: 1, g: 1, b: 1, flash: 0, alpha: 1, scale: 1, lift: 0 };
}
