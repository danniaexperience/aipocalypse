// Carga de las hojas de animación (atlas) como texturas de Three.js.
import * as THREE from 'three';
import { ATLAS } from './atlas.gen';

export const ASSET_BASE = `${import.meta.env.BASE_URL}assets/`;

export type AtlasId = keyof typeof ATLAS & string;

const textures = new Map<string, THREE.Texture>();

/** Carga todos los atlas. `onProgress` recibe la fracción cargada (0..1). */
export async function loadAtlases(onProgress?: (f: number) => void): Promise<void> {
  const loader = new THREE.TextureLoader();
  const ids = Object.keys(ATLAS);
  let done = 0;
  await Promise.all(ids.map(async (id) => {
    const t = await loader.loadAsync(`${ASSET_BASE}sprites/${id}.png`);
    t.colorSpace = THREE.SRGBColorSpace;
    // Sin mipmaps: las celdas están pegadas y se mezclarían al alejarse.
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 1;
    textures.set(id, t);
    onProgress?.(++done / ids.length);
  }));
}

export function atlasTexture(id: string): THREE.Texture {
  const t = textures.get(id);
  if (!t) throw new Error(`Atlas sin cargar: ${id}`);
  return t;
}
