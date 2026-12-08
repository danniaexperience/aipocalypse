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

/** Una página del atlas: su textura y sus mallas instanciadas (la normal y la silueta). */
interface Page {
  mesh: THREE.InstancedMesh;
  xray: THREE.InstancedMesh | null;
  pos: THREE.InstancedBufferAttribute;
  size: THREE.InstancedBufferAttribute;
  uvs: THREE.InstancedBufferAttribute;
  tint: THREE.InstancedBufferAttribute;
  alpha: THREE.InstancedBufferAttribute;
  count: number;
  width: number;
  height: number;
}

export interface SpriteLayerOptions {
  /** Color de la silueta que se ve a través de los bloques (solo héroes). */
  silhouette?: THREE.ColorRepresentation;
  /** Orden de dibujo de las mallas normales (los enemigos van en 2, después de las siluetas). */
  renderOrder?: number;
}

export class SpriteLayer {
  /** Todas las mallas de la capa: una por página del atlas, más sus siluetas. */
  readonly group = new THREE.Group();
  private pages: Page[] = [];
  /** Uniformes comunes a todas las páginas (luz, niebla y fuegos). */
  private shared = {
    uLight: { value: new THREE.Color(1, 1, 1) },
    uFogColor: { value: new THREE.Color(0, 0, 0) },
    uFogDensity: { value: 0 },
    uLights: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, -100, 0, 0)) },
    uLightColor: { value: new THREE.Color(1, 0.45, 0.15) },
  };
  /** Casillas por píxel de la hoja antigua: fija el tamaño del personaje en el mundo. */
  private tilesPerPx: number;

  constructor(
    textures: THREE.Texture[], readonly meta: AtlasMeta, readonly capacity: number, tilesPerPx: number,
    opts: SpriteLayerOptions = {},
  ) {
    textures.forEach((texture, i) => this.pages.push(this.makePage(texture, meta.pages[i], opts)));
    this.tilesPerPx = tilesPerPx;
  }

  private makePage(texture: THREE.Texture, dims: { width: number; height: number }, opts: SpriteLayerOptions): Page {
    const { capacity } = this;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const attr = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(capacity * n), n).setUsage(THREE.DynamicDrawUsage);
    const pos = attr(3), size = attr(4), uvs = attr(4), tint = attr(4), alpha = attr(1);
    geo.setAttribute('iPos', pos);
    geo.setAttribute('iSize', size);
    geo.setAttribute('iUv', uvs);
    geo.setAttribute('iTint', tint);
    geo.setAttribute('iAlpha', alpha);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...this.shared, uMap: { value: texture }, uSilColor: { value: new THREE.Color(1, 1, 1) } },
    });
    const mesh = new THREE.InstancedMesh(geo, material, capacity);
    mesh.frustumCulled = false; // las posiciones van en atributos propios
    mesh.count = 0;
    mesh.renderOrder = opts.renderOrder ?? 0;
    this.group.add(mesh);
    let xray: THREE.InstancedMesh | null = null;
    if (opts.silhouette !== undefined) {
      const mat = material.clone();
      mat.uniforms = { ...material.uniforms, uSilColor: { value: new THREE.Color(opts.silhouette) } };
      mat.defines = { SILHOUETTE: '' };
      mat.depthFunc = THREE.GreaterDepth;
      mat.depthWrite = false;
      // Mezcla propia en la lista de opacos: se dibuja tras bloques y héroes (orden 1) pero ANTES que
      // los enemigos (orden 2), que la tapan si están delante. Así solo se ve a través de los bloques.
      mat.transparent = false;
      mat.blending = THREE.CustomBlending;
      mat.blendSrc = THREE.SrcAlphaFactor;
      mat.blendDst = THREE.OneMinusSrcAlphaFactor;
      xray = new THREE.InstancedMesh(geo, mat, capacity);
      xray.frustumCulled = false;
      xray.count = 0;
      xray.renderOrder = 1;
      this.group.add(xray);
    }
    return { mesh, xray, pos, size, uvs, tint, alpha, count: 0, width: dims.width, height: dims.height };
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
    for (const p of this.pages) p.count = 0;
  }

  /** La animación viene de una hoja nueva, con 5 direcciones. */
  directional(anim: string): boolean {
    return this.meta.anims[anim]?.dirs === 5;
  }

  frames(anim: string): number {
    return this.meta.anims[anim]?.frames ?? 1;
  }

  push(s: SpriteInstance): void {
    const a = this.animMeta(s.anim);
    const P = this.pages[a.page];
    if (P.count >= this.capacity) return;
    const i = P.count++;
    const f = ((s.frame % a.frames) + a.frames) % a.frames;
    let row = 0, flip = s.flip;
    if (a.dirs === 5) ({ row, flip } = sheetRow(s.dir));
    // 1 px hacia dentro (medio texel en la página de móvil) para no sangrar a la celda vecina.
    const W = P.width, H = P.height;
    const px = a.x + f * a.cellW, py = a.y + row * a.cellH;
    const u0 = (px + 1) / W, u1 = (px + a.cellW - 1) / W;
    const v1 = 1 - (py + 1) / H, v0 = 1 - (py + a.cellH - 1) / H;
    const k = this.tilesPerPx * a.scale * s.scale;
    P.pos.setXYZ(i, s.x, s.y, s.z);
    // Se baja la celda lo que hay bajo los pies, para que estos toquen el suelo.
    P.size.setXYZW(i, (flip ? -1 : 1) * a.cellW * k, a.cellH * k, s.rot, s.lift - a.foot * k);
    P.uvs.setXYZW(i, u0, v0, u1, v1);
    P.tint.setXYZW(i, s.r, s.g, s.b, s.flash);
    P.alpha.setX(i, s.alpha);
  }

  end(): void {
    for (const P of this.pages) {
      P.mesh.count = P.count;
      if (P.xray) P.xray.count = P.count;
      for (const a of [P.pos, P.size, P.uvs, P.tint, P.alpha]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, P.count * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }

  /** Luz y niebla de la escena (los sprites no usan las luces de Three.js). */
  setEnvironment(light: THREE.Color, fogColor: THREE.Color, fogDensity: number): void {
    this.shared.uLight.value.copy(light);
    this.shared.uFogColor.value.copy(fogColor);
    this.shared.uFogDensity.value = fogDensity;
  }

  /** Fuegos cercanos que iluminan a los personajes (posición e intensidad). */
  setLights(lights: readonly THREE.Vector4[]): void {
    const u = this.shared.uLights.value;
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
