// Escenario 3D: suelo de losas, bloques en ruinas con sombras, luces, fuegos, ascuas,
// zona central y entradas. Las texturas se pintan en código (canvas): no hay archivos de terceros.
import * as THREE from 'three';
import type { EntryId } from '../config/world';
import type { Block } from '../sim/rules/map';
import type { Simulation } from '../sim/simulation';

const rand = (() => {
  let s = 1234567;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
})();

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Losas de piedra agrietadas, 4×4 casillas por textura. */
function groundTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, (g, s) => {
    g.fillStyle = '#3a3532';
    g.fillRect(0, 0, s, s);
    const cell = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = 48 + rand() * 22;
        g.fillStyle = `rgb(${v + 6},${v},${v - 6})`;
        g.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
        // Manchas y desgaste.
        for (let k = 0; k < 26; k++) {
          const a = rand() * 0.16;
          g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(140,120,100,${a * 0.6})`;
          g.beginPath();
          g.arc(x * cell + rand() * cell, y * cell + rand() * cell, 4 + rand() * 26, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // Grietas.
    g.strokeStyle = 'rgba(10,8,8,0.75)';
    for (let k = 0; k < 14; k++) {
      g.lineWidth = 1 + rand() * 2;
      g.beginPath();
      let x = rand() * s, y = rand() * s;
      g.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += (rand() - 0.5) * 90; y += (rand() - 0.5) * 90; g.lineTo(x, y); }
      g.stroke();
    }
    // Juntas de las casillas.
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cell); g.lineTo(s, i * cell); g.stroke();
    }
  });
}

function brickTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#2a2422';
    g.fillRect(0, 0, s, s);
    const bh = s / 8, bw = s / 4;
    for (let r = 0; r < 8; r++) {
      for (let c = -1; c < 5; c++) {
        const v = 70 + rand() * 40;
        g.fillStyle = `rgb(${v + 20},${v * 0.75},${v * 0.6})`;
        g.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgba(0,0,0,${rand() * 0.35})`;
      g.fillRect(rand() * s, rand() * s, 6 + rand() * 30, 4 + rand() * 20);
    }
  });
}

function concreteTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#5c5a56';
    g.fillRect(0, 0, s, s);
    for (let k = 0; k < 400; k++) {
      g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${rand() * 0.08})`;
      g.fillRect(rand() * s, rand() * s, 2 + rand() * 8, 2 + rand() * 8);
    }
    // Franjas de peligro arriba.
    for (let i = -2; i < 10; i++) {
      g.fillStyle = i % 2 ? '#c89a1c' : '#1b1a18';
      g.beginPath();
      g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 8, 40); g.lineTo(i * 32 - 24, 40);
      g.fill();
    }
  });
}

function crateTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (g, s) => {
    g.fillStyle = '#4a3420';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(0,0,0,${0.15 + rand() * 0.2})`;
      g.fillRect(0, i * (s / 6), s, 2);
    }
    g.strokeStyle = '#2a1c10';
    g.lineWidth = 10;
    g.strokeRect(5, 5, s - 10, s - 10);
    g.beginPath(); g.moveTo(8, 8); g.lineTo(s - 8, s - 8); g.stroke();
  });
}

/** Ventanas: unas apagadas y otras con un brillo de fuego (mapa emisivo de los edificios). */
function windowsTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, s, s);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (rand() < 0.3) continue;
        const lit = rand() < 0.35;
        g.fillStyle = lit ? `rgb(255,${110 + rand() * 60},40)` : '#060404';
        g.fillRect(c * 64 + 20, r * 64 + 16, 24, 32);
      }
    }
  });
}

/** Llama: gota alargada con núcleo claro (se anima con varias capas). */
function flameTexture(): THREE.CanvasTexture {
  const t = canvasTexture(128, (g, s) => {
    g.filter = 'blur(5px)';
    const grd = g.createRadialGradient(s / 2, s * 0.78, 2, s / 2, s * 0.7, s * 0.5);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(s / 2, s * 0.06);
    g.bezierCurveTo(s * 0.66, s * 0.38, s * 0.9, s * 0.6, s * 0.78, s * 0.84);
    g.bezierCurveTo(s * 0.7, s * 0.98, s * 0.3, s * 0.98, s * 0.22, s * 0.84);
    g.bezierCurveTo(s * 0.1, s * 0.6, s * 0.34, s * 0.38, s / 2, s * 0.06);
    g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Azotea: hormigón oscuro con pretil, manchas y algún respiradero. */
function roofTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#2c2624';
    g.fillRect(0, 0, s, s);
    for (let k = 0; k < 160; k++) {
      g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '120,100,90'},${rand() * 0.18})`;
      g.fillRect(rand() * s, rand() * s, 3 + rand() * 18, 3 + rand() * 18);
    }
    g.strokeStyle = '#4a403c';
    g.lineWidth = 14;
    g.strokeRect(7, 7, s - 14, s - 14);
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 3;
    g.strokeRect(15, 15, s - 30, s - 30);
    for (let k = 0; k < 3; k++) {
      const x = 40 + rand() * (s - 100), y = 40 + rand() * (s - 100);
      g.fillStyle = '#3c3532';
      g.fillRect(x, y, 26, 26);
      g.fillStyle = '#171312';
      g.fillRect(x + 5, y + 5, 16, 16);
    }
  });
}

/** Brillo radial (sombras, fuegos, ascuas). */
export function radialTexture(inner: string, outer: string): THREE.CanvasTexture {
  return canvasTexture(128, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(1, outer);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  });
}

/** Firma del mapa: si coincide, el escenario 3D ya construido sirve para otra simulación. */
export function mapSignature(sim: Simulation): string {
  return sim.obstacles.map((b) => `${b.x},${b.y},${b.w},${b.h},${b.kind}`).join(';');
}

export class World3D {
  readonly group = new THREE.Group();
  readonly signature: string;
  readonly sun: THREE.DirectionalLight;
  readonly fogColor = new THREE.Color('#2a1512');
  readonly fogDensity = 0.016;
  /** Luz con la que se tiñen los sprites (cálida, como el resto de la escena). */
  readonly spriteLight = new THREE.Color(1.15, 1.0, 0.92);
  private fires: { light: THREE.PointLight; flames: THREE.Sprite[]; base: number; phase: number }[] = [];
  /** Fuegos para iluminar a los sprites (xyz, intensidad). */
  readonly fireLights: THREE.Vector4[] = [];
  private embers: THREE.Points;
  private emberVel: Float32Array;
  private entryMarks = new Map<EntryId, THREE.Mesh>();
  private zoneRing: THREE.LineSegments;
  private size: number;

  constructor(private scene: THREE.Scene, sim: Simulation, emberCount: number) {
    const T = sim.cfg.world.tile;
    const N = sim.cfg.world.tiles;
    this.size = N;
    this.signature = mapSignature(sim);
    scene.add(this.group);
    scene.fog = new THREE.FogExp2(this.fogColor, this.fogDensity);
    scene.background = this.fogColor;

    // Luces: cielo rojizo, rebote oscuro y una luz principal con sombras.
    this.group.add(new THREE.HemisphereLight('#ff9a6a', '#1a1018', 1.1));
    this.sun = new THREE.DirectionalLight('#ffd0a0', 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 120;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.group.add(this.sun, this.sun.target);

    // Suelo del mapa y alrededores (más oscuros, fuera de juego).
    const gtex = groundTexture();
    gtex.repeat.set(N / 4, N / 4);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(N, N),
      new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.95, metalness: 0.05 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(N / 2, 0, N / 2);
    ground.receiveShadow = true;
    this.group.add(ground);
    const outTex = groundTexture();
    outTex.repeat.set((N * 3) / 4, (N * 3) / 4);
    // Alrededores: un marco con hueco en el centro (no se pinta dos veces el suelo del mapa).
    // La figura se dibuja en (x, -z) y se tumba con un giro de -90° (la cara mira hacia arriba).
    const ring = new THREE.Shape([
      new THREE.Vector2(-N, -2 * N), new THREE.Vector2(2 * N, -2 * N), new THREE.Vector2(2 * N, N), new THREE.Vector2(-N, N),
    ]);
    ring.holes.push(new THREE.Path([
      new THREE.Vector2(0, -N), new THREE.Vector2(0, 0), new THREE.Vector2(N, 0), new THREE.Vector2(N, -N),
    ]));
    const outGeo = new THREE.ShapeGeometry(ring);
    // UV en casillas / 4 para que la textura case con la del mapa.
    const uv = outGeo.attributes.uv as THREE.BufferAttribute;
    const p = outGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 4, p.getY(i) / 4);
    outTex.repeat.set(1, 1);
    const outside = new THREE.Mesh(outGeo, new THREE.MeshStandardMaterial({ map: outTex, color: '#4a3a36', roughness: 1 }));
    outside.rotation.x = -Math.PI / 2;
    outside.position.set(0, -0.01, 0);
    this.group.add(outside);

    this.buildBlocks(sim.obstacles, T);
    this.buildBorder(N);
    this.buildDecor(sim.obstacles, T, N);

    // Zona central: contorno cian que pulsa.
    const z = sim.centerZone;
    const zx = z.x / T, zy = z.y / T, zw = z.w / T, zh = z.h / T;
    const pts = [zx, zy, zx + zw, zy, zx + zw, zy, zx + zw, zy + zh, zx + zw, zy + zh, zx, zy + zh, zx, zy + zh, zx, zy];
    const zg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
      pts.flatMap((v, i) => (i % 2 === 0 ? [v] : [0.03, v])), 3));
    this.zoneRing = new THREE.LineSegments(zg, new THREE.LineBasicMaterial({ color: '#5ff0ff', transparent: true, opacity: 0.7 }));
    this.group.add(this.zoneRing);

    // Entradas: flechas brillantes en el suelo apuntando al centro.
    const arrow = new THREE.Shape();
    arrow.moveTo(0, 0.9); arrow.lineTo(0.7, -0.4); arrow.lineTo(0.2, -0.2); arrow.lineTo(0.2, -0.9);
    arrow.lineTo(-0.2, -0.9); arrow.lineTo(-0.2, -0.2); arrow.lineTo(-0.7, -0.4); arrow.closePath();
    const ageo = new THREE.ShapeGeometry(arrow);
    for (const [id, e] of Object.entries(sim.map.entries) as [EntryId, { x: number; y: number }][]) {
      const m = new THREE.Mesh(ageo, new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.8, toneMapped: false }));
      m.rotation.x = -Math.PI / 2;
      const ex = e.x / T, ey = e.y / T;
      m.position.set(ex, 0.04, ey);
      // La flecha apunta al centro del mapa.
      m.rotation.z = Math.atan2(N / 2 - ex, N / 2 - ey) + Math.PI;
      m.scale.setScalar(1.2);
      this.entryMarks.set(id, m);
      this.group.add(m);
    }

    // Ascuas: puntos que suben y se reciclan.
    const pos = new Float32Array(emberCount * 3);
    this.emberVel = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      pos[i * 3] = rand() * N; pos[i * 3 + 1] = rand() * 8; pos[i * 3 + 2] = rand() * N;
      this.emberVel[i] = 0.4 + rand() * 0.9;
    }
    const eg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.embers = new THREE.Points(eg, new THREE.PointsMaterial({
      size: 0.22, map: radialTexture('rgba(255,200,120,1)', 'rgba(255,80,20,0)'), transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb070', toneMapped: false,
    }));
    this.embers.frustumCulled = false;
    this.group.add(this.embers);
  }

  private buildBlocks(blocks: readonly Block[], T: number): void {
    const brick = brickTexture();
    const concrete = concreteTexture();
    const crate = crateTexture();
    const windows = windowsTexture();
    const roof = roofTexture();
    const flameTex = flameTexture();
    let fireCount = 0;
    for (const b of blocks) {
      const w = b.w / T, d = b.h / T, h = b.height;
      let mat: THREE.Material | THREE.Material[];
      if (b.kind === 'building') {
        const side = brick.clone();
        side.repeat.set(Math.max(w, d) / 2, h / 2);
        const em = windows.clone();
        em.repeat.set(Math.max(w, d) / 2, h / 2);
        const sideMat = new THREE.MeshStandardMaterial({ map: side, emissiveMap: em, emissive: '#ff7a30', emissiveIntensity: 1.4, roughness: 0.9 });
        const top = new THREE.MeshStandardMaterial({ map: roof, roughness: 1 });
        mat = [sideMat, sideMat, top, top, sideMat, sideMat];
      } else if (b.kind === 'wall') {
        const t = concrete.clone();
        t.repeat.set(Math.max(w, d) / 2, 1);
        mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
      } else {
        mat = new THREE.MeshStandardMaterial({ map: crate, roughness: 0.8 });
      }
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(b.x / T + w / 2, h / 2, b.y / T + d / 2);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      // Algunos edificios arden: llama brillante y una luz que parpadea (pocas, por rendimiento).
      if (b.kind === 'building' && fireCount < 5 && rand() < 0.35) {
        fireCount++;
        const light = new THREE.PointLight('#ff7a2a', 18, 9, 1.6);
        light.position.set(m.position.x, h + 0.8, m.position.z);
        // Tres capas de llama (exterior rojiza, media naranja, núcleo claro) apoyadas en el tejado.
        const flames = ([['#ff4a12', 1], ['#ff9a3a', 0.7], ['#fff0b0', 0.38]] as const).map(([color, k]) => {
          const f = new THREE.Sprite(new THREE.SpriteMaterial({
            map: flameTex, color, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
          }));
          f.center.set(0.5, 0.05);
          f.position.set(m.position.x + (rand() - 0.5) * 0.6, h - 0.1, m.position.z + (rand() - 0.5) * 0.6);
          f.userData.k = k;
          this.group.add(f);
          return f;
        });
        this.group.add(light);
        this.fires.push({ light, flames, base: 18, phase: rand() * 10 });
        this.fireLights.push(new THREE.Vector4(light.position.x, light.position.y, light.position.z, 0));
      }
    }
  }

  /** Detalles sin colisión: escombros y manchas de quemado o sangre (instanciados). */
  private buildDecor(blocks: readonly Block[], T: number, N: number): void {
    const free = (x: number, z: number): boolean =>
      !blocks.some((b) => x > b.x / T - 0.3 && x < (b.x + b.w) / T + 0.3 && z > b.y / T - 0.3 && z < (b.y + b.h) / T + 0.3);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();

    const rubble = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({ color: '#5a4c44', roughness: 1, flatShading: true }),
      420,
    );
    let n = 0;
    for (let i = 0; i < 2000 && n < rubble.count; i++) {
      const x = rand() * N, z = rand() * N;
      if (!free(x, z)) continue;
      // Montoncitos: varias piedras juntas.
      const pile = 1 + Math.floor(rand() * 4);
      for (let k = 0; k < pile && n < rubble.count; k++) {
        const s = 0.07 + rand() * 0.2;
        v.set(x + (rand() - 0.5) * 0.7, s * 0.25, z + (rand() - 0.5) * 0.7);
        q.setFromEuler(e.set(rand() * 3, rand() * 3, rand() * 3));
        sc.set(s * (0.8 + rand() * 0.6), s * (0.5 + rand() * 0.4), s * (0.8 + rand() * 0.6));
        rubble.setMatrixAt(n++, m4.compose(v, q, sc));
      }
    }
    rubble.count = n;
    rubble.receiveShadow = true;
    this.group.add(rubble);

    const decals = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: radialTexture('rgba(255,255,255,0.85)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      }),
      60,
    );
    const col = new THREE.Color();
    for (let i = 0; i < decals.count; i++) {
      const blood = i % 3 === 0;
      const s = blood ? 0.8 + rand() * 1.4 : 2 + rand() * 4;
      v.set(rand() * N, 0.012, rand() * N);
      q.setFromEuler(e.set(0, rand() * 6, 0));
      sc.set(s, 1, s * (0.6 + rand() * 0.5));
      decals.setMatrixAt(i, m4.compose(v, q, sc));
      decals.setColorAt(i, blood ? col.set('#3a0606') : col.set('#000000'));
    }
    decals.renderOrder = 0;
    this.group.add(decals);
  }

  /** Borde del mapa: muro bajo de escombros alrededor. */
  private buildBorder(N: number): void {
    const mat = new THREE.MeshStandardMaterial({ color: '#2b2422', roughness: 1 });
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const parts: [number, number, number, number][] = [
      [N / 2, -0.5, N + 1, 1], [N / 2, N + 0.5, N + 1, 1], [-0.5, N / 2, 1, N + 1], [N + 0.5, N / 2, 1, N + 1],
    ];
    for (const [x, z, w, d] of parts) {
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(w, 0.7, d);
      m.position.set(x, 0.35, z);
      m.receiveShadow = true;
      m.castShadow = true;
      this.group.add(m);
    }
  }

  /** Animación del escenario y luz de sombras que sigue a la cámara. */
  update(dt: number, time: number, focus: THREE.Vector3, diagonalsOpen: boolean): void {
    for (let i = 0; i < this.fires.length; i++) {
      const f = this.fires[i];
      const k = 0.75 + 0.25 * Math.sin(time * 13 + f.phase) * Math.sin(time * 7.3 + f.phase * 2);
      f.light.intensity = f.base * k;
      this.fireLights[i].w = 1.6 * k;
      for (let j = 0; j < f.flames.length; j++) {
        const fl = f.flames[j];
        const s = fl.userData.k as number;
        const w = Math.sin(time * (9 + j * 3) + f.phase + j) * 0.5 + 0.5;
        fl.scale.set((1.5 + w * 0.3) * s * 1.6, (2.6 + k * 1.2 + w * 0.6) * s * 1.6, 1);
        fl.material.rotation = Math.sin(time * 3.1 + f.phase + j) * 0.12;
      }
    }
    const p = this.embers.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) + this.emberVel[i] * dt;
      let x = p.getX(i) + Math.sin(time * 0.9 + i) * dt * 0.4;
      if (y > 9) { y = 0; x = focus.x + (rand() - 0.5) * 40; p.setZ(i, focus.z + (rand() - 0.5) * 30); }
      p.setXY(i, x, y);
    }
    p.needsUpdate = true;
    (this.zoneRing.material as THREE.LineBasicMaterial).opacity = 0.45 + 0.3 * Math.sin(time * 2.4);
    for (const [id, m] of this.entryMarks) {
      const diag = id.length === 2;
      (m.material as THREE.MeshBasicMaterial).opacity = diag && !diagonalsOpen ? 0.12 : 0.55 + 0.3 * Math.sin(time * 4);
    }
    // Sombras solo alrededor de lo que se ve.
    this.sun.position.set(focus.x - 14, 30, focus.z + 10);
    this.sun.target.position.copy(focus);
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
          m.dispose();
        }
      }
    });
    this.scene.remove(this.group);
  }

  get tiles(): number {
    return this.size;
  }
}
