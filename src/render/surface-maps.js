// The surfaces' painted marks on the graphics card: one texture, a layer to each surface (surface-paint.js paints them,
// at load). One texture slot, whatever a shape is made of.
import * as THREE from 'three';
import { SIZE, paintAll } from './surface-paint.js';
import { SURFACE_NAMES } from './surfaces.js';

let maps = null;
export function surfaceMaps(renderer) {
  if (maps) return maps;
  maps = new THREE.DataArrayTexture(paintAll(), SIZE, SIZE, SURFACE_NAMES.length);
  Object.assign(maps, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()), needsUpdate: true });
  maps.name = 'surfaces';
  return maps;
}
