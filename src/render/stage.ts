// Escenario de dibujo: renderizador WebGL, cámara en perspectiva inclinada, postproceso (bloom)
// y resolución adaptativa para mantener los 60 fps en móvil.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GRAPHICS } from '../config/graphics';

const DEG = Math.PI / 180;
const tmp = new THREE.Vector3();

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private host: HTMLElement;
  private width = 1;
  private height = 1;
  private ratio = 1;
  /** Resolución adaptativa: se baja si los fotogramas tardan demasiado. */
  private adaptScale = 1;
  private frameAvg = 16.7;
  private adaptClock = 0;
  private shadowsOn: boolean;
  /** Temblor de cámara (se suma a la posición). */
  private shake = 0;
  private shakeTime = 0;

  constructor(host: HTMLElement) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = GRAPHICS.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.shadowsOn = GRAPHICS.shadows;
    host.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(GRAPHICS.fov, 16 / 9, 0.5, 220);

    // Antialiasing por muestreo solo en pantallas poco densas (en móvil sobra y cuesta).
    const samples = (window.devicePixelRatio || 1) >= 1.25 ? 0 : 4;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), GRAPHICS.bloomStrength, 0.5, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  get aspect(): number {
    return this.width / this.height;
  }

  get pixelHeight(): number {
    return this.height * this.ratio;
  }

  resize(): void {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.width = w;
    this.height = h;
    this.ratio = Math.min(window.devicePixelRatio || 1, GRAPHICS.maxPixelRatio) * this.adaptScale;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(w, h);
    // El bloom se calcula a media resolución: cuesta la cuarta parte y apenas se nota.
    this.bloom.setSize(Math.round((w * this.ratio) / 2), Math.round((h * this.ratio) / 2));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Distancia de cámara para ver al menos `tilesW × tilesH` casillas alrededor del objetivo,
   * teniendo en cuenta la inclinación (el suelo se ve acortado).
   */
  distanceFor(tilesW: number, tilesH: number): number {
    const t = Math.tan((this.camera.fov * DEG) / 2);
    const dW = tilesW / (2 * t * this.aspect);
    const dH = (tilesH * Math.sin(GRAPHICS.pitch * DEG)) / (2 * t);
    return Math.max(dW, dH);
  }

  /** Coloca la cámara mirando a `focus` desde `distance`, con giro `yaw` (rad) alrededor del eje vertical. */
  aim(focus: THREE.Vector3, distance: number, pitchDeg = GRAPHICS.pitch, yaw = 0): void {
    const p = pitchDeg * DEG;
    const horiz = Math.cos(p) * distance;
    this.camera.position.set(focus.x + Math.sin(yaw) * horiz, focus.y + Math.sin(p) * distance, focus.z + Math.cos(yaw) * horiz);
    if (this.shake > 0) {
      const s = this.shake;
      this.camera.position.x += Math.sin(this.shakeTime * 91) * s;
      this.camera.position.y += Math.sin(this.shakeTime * 73 + 1) * s * 0.6;
      this.camera.position.z += Math.sin(this.shakeTime * 67 + 2) * s;
    }
    this.camera.lookAt(focus);
  }

  /** Sacudida de cámara (en casillas). */
  addShake(amount: number): void {
    this.shake = Math.min(0.6, this.shake + amount);
  }

  render(dtMs: number): void {
    // Ajustes en vivo del panel.
    if (this.camera.fov !== GRAPHICS.fov) {
      this.camera.fov = GRAPHICS.fov;
      this.camera.updateProjectionMatrix();
    }
    if (this.shadowsOn !== GRAPHICS.shadows) {
      this.shadowsOn = GRAPHICS.shadows;
      this.renderer.shadowMap.enabled = GRAPHICS.shadows;
      this.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => (x.needsUpdate = true));
      });
    }
    this.bloom.strength = GRAPHICS.bloomStrength;
    this.shakeTime += dtMs / 1000;
    this.shake = Math.max(0, this.shake - (dtMs / 1000) * 2.5);

    if (GRAPHICS.bloom) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.adapt(dtMs);
  }

  /** Calidad automática: baja resolución, luego bloom y sombras si el juego va lento. */
  private adapt(dtMs: number): void {
    if (!GRAPHICS.autoQuality || dtMs <= 0 || dtMs > 250) return;
    this.frameAvg += (dtMs - this.frameAvg) * 0.05;
    this.adaptClock += dtMs;
    if (this.adaptClock < 2500) return;
    this.adaptClock = 0;
    const base = Math.min(window.devicePixelRatio || 1, GRAPHICS.maxPixelRatio);
    if (this.frameAvg > 21) {
      if (base * this.adaptScale > 1.01) {
        this.adaptScale = Math.max(1 / base, this.adaptScale - 0.15);
        this.resize();
      } else if (GRAPHICS.bloom) {
        GRAPHICS.bloom = false;
        console.info('[calidad] bloom desactivado para mantener los fps');
      } else if (GRAPHICS.shadows) {
        GRAPHICS.shadows = false;
        console.info('[calidad] sombras desactivadas para mantener los fps');
      }
      this.frameAvg = 16.7;
    } else if (this.frameAvg < 15 && this.adaptScale < 1) {
      this.adaptScale = Math.min(1, this.adaptScale + 0.1);
      this.resize();
    }
  }

  /** Para depuración: densidad de píxeles actual. */
  get pixelRatio(): number {
    return this.ratio;
  }

  /** Proyecta un punto del mundo a coordenadas CSS del lienzo. */
  project(v: THREE.Vector3, out: { x: number; y: number; visible: boolean }): void {
    const p = tmp.copy(v).project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * this.width;
    out.y = (-p.y * 0.5 + 0.5) * this.height;
    out.visible = p.z < 1 && p.z > -1;
  }
}
