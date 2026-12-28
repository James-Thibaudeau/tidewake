// What every wearable is built with: vertex-coloured primitives, ways to merge
// and turn them, and the few numbers the head's files share (outfits.js for the
// clothes, outfit-head.js the skull, outfit-hair.js, outfit-hats.js, outfit-face.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { evenSurfaces, madeOf } from './render/surface-geo.js';
import { made } from './made.js';

export { made };

export const PI = Math.PI, TAU = Math.PI * 2;

// --------------------------------------------------------- geometry helpers
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

function matrixOf(t) {
  _e.set(t.rx || 0, t.ry || 0, t.rz || 0, t.order || 'XYZ');
  _q.setFromEuler(_e);
  _p.set(t.x || 0, t.y || 0, t.z || 0);
  _s.set(t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.s ?? 1);
  return _m.compose(_p, _q, _s);
}

/**
 * Bake a primitive into a vertex-coloured, non-indexed part. `col`: a colour, or one that says what it is `made` of
 * (made.js): metal, leather, glass, shell and wood do; skin, hair and cloth say nothing, and are drawn as they always were.
 */
export function part(geo, col, t = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(matrixOf(t));
  const { hex = col, surf } = col, c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return surf ? madeOf(g, surf, t.along) : g;
}

export function mergeParts(parts) {
  const g = mergeGeometries(evenSurfaces(parts));
  g.computeBoundingSphere();
  return g;
}

/** Turn a part inside out (reverse winding, flip normals), e.g. for a lining. */
export function inward(g) {
  const pos = g.attributes.position.array, nor = g.attributes.normal.array;
  for (let i = 0; i < pos.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t;
      const u = nor[i + 3 + k]; nor[i + 3 + k] = nor[i + 6 + k]; nor[i + 6 + k] = u;
    }
  }
  for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
  return g;
}

/** Merge already-coloured parts and move the result as one piece. */
export function group(parts, t) {
  const g = mergeGeometries(evenSurfaces(parts));
  for (const p of parts) p.dispose();
  g.applyMatrix4(matrixOf(t));
  return g;
}

/** Mark a part as lying flat on what is under it (a stripe, a pocket, a button): thinner than the ink line, so it gets none of its own. */
export const flat = (g) => { g.userData.flat = true; return g; };

/** A cylinder; one as wide as a body gets rows enough to follow its shape (one row of faces would cut straight across the curve, and what lies on it would sink in). */
export const cyl = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, seg, Math.max(rt, rb) > 0.15 ? Math.max(1, Math.ceil(h / 0.06)) : 1, open, ts, tl);
export const sph = (r, w = 12, h = 8, ps = 0, pl = TAU, ts = 0, tl = PI) => new THREE.SphereGeometry(r, w, h, ps, pl, ts, tl);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const tor = (r, t, rs = 5, ts = 12) => new THREE.TorusGeometry(r, t, rs, ts);
export const cone = (r, h, seg = 5) => new THREE.ConeGeometry(r, h, seg);

export const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// The head (skull, hair, hats, face) is modelled around a 0.32 sphere whose
// centre is HC above the head pivot, then drawn at HEAD_SCALE.
export const HC = 0.33, HEAD_SCALE = 0.66;
export const GOLD = made('brass', '#f2c84b');
