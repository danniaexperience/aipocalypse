// Carga de las hojas de animación (atlas) como texturas de Three.js.
// Cada atlas tiene una o varias páginas (<id>-<n>.png). En móvil se cargan las copias a mitad de
// resolución (<id>-<n>-m.png): el personaje se ve a ~110 px de alto y ocupan la cuarta parte de memoria.
import * as THREE from 'three';
import { ATLAS } from './atlas.gen';

export const ASSET_BASE = `${import.meta.env.BASE_URL}assets/`;

export type AtlasId = keyof typeof ATLAS & string;

const textures = new Map<string, THREE.Texture[]>();

/**
 * ¿Se usan las páginas a mitad de resolución? Sí en pantallas táctiles. `?sprites=full` o `?sprites=half`
 * en la dirección lo fuerza (para comparar).
 */
export function halfResSprites(): boolean {
  const force = new URLSearchParams(location.search).get('sprites');
  if (force === 'full' || force === 'half') return force === 'half';
  return matchMedia('(pointer: coarse)').matches;
}

/** Carga todos los atlas. `onProgress` recibe la fracción cargada (0..1). */
export async function loadAtlases(onProgress?: (f: number) => void): Promise<void> {
  const loader = new THREE.TextureLoader();
  const suffix = halfResSprites() ? '-m' : '';
  const jobs = Object.entries(ATLAS).flatMap(([id, meta]) => meta.pages.map((_, page) => ({ id, page })));
  for (const [id, meta] of Object.entries(ATLAS)) textures.set(id, new Array(meta.pages.length));
  let done = 0;
  await Promise.all(jobs.map(async ({ id, page }) => {
    const t = await loader.loadAsync(`${ASSET_BASE}sprites/${id}-${page}${suffix}.png`);
    t.colorSpace = THREE.SRGBColorSpace;
    // Sin mipmaps: las celdas están pegadas y se mezclarían al alejarse.
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 1;
    textures.get(id)![page] = t;
    onProgress?.(++done / jobs.length);
  }));
}

/** Las texturas de las páginas de un atlas, en orden. */
export function atlasTextures(id: string): THREE.Texture[] {
  const t = textures.get(id);
  if (!t || t.some((p) => !p)) throw new Error(`Atlas sin cargar: ${id}`);
  return t;
}
