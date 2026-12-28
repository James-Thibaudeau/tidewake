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

// How wide a part's ink line is, 1 the usual: `flat` has none, `thin` a share of it. Once parts of several widths
// are one shape it is a number a point, `aInk`, which toon.js (outlineNormals) multiplies the line by.
const inkOf = (g) => (g.userData.flat ? 0 : g.userData.ink ?? 1);
function evenInk(parts) {
  if (parts.some((g) => g.attributes.aInk || inkOf(g) !== 1)) for (const g of parts) {
    if (!g.attributes.aInk) g.setAttribute('aInk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(inkOf(g)), 1));
  }
  return parts;
}

export function mergeParts(parts) {
  const g = mergeGeometries(evenSurfaces(evenInk(parts)));
  g.computeBoundingSphere();
  return g;
}

/** The shape the ink of `parts` is drawn from: those with a line at all. The same as what is drawn if every one has the usual line. */
export function inkShape(parts, drawn) {
  const lined = parts.filter((g) => !g.userData.flat);
  return lined.length < parts.length ? mergeParts(lined) : drawn;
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
  const g = mergeGeometries(evenSurfaces(evenInk(parts)));
  for (const p of parts) p.dispose();
  g.applyMatrix4(matrixOf(t));
  return g;
}

/** Mark a part as lying flat on what is under it (a stripe, a pocket, a button): thinner than the ink line, so it gets none of its own. */
export const flat = (g) => { g.userData.flat = true; return g; };
/** Mark a part as small: its line is only `k` of the usual, which is as wide as a bead and would drown one. */
export const thin = (g, k = 0.4) => { g.userData.ink = k; return g; };

/** A cylinder; one as wide as a body gets rows enough to follow its shape (one row of faces would cut straight across the curve, and what lies on it would sink in). */
export const cyl = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, seg, Math.max(rt, rb) > 0.15 ? Math.max(1, Math.ceil(h / 0.06)) : 1, open, ts, tl);
export const sph = (r, w = 12, h = 8, ps = 0, pl = TAU, ts = 0, tl = PI) => new THREE.SphereGeometry(r, w, h, ps, pl, ts, tl);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const tor = (r, t, rs = 5, ts = 12) => new THREE.TorusGeometry(r, t, rs, ts);
export const cone = (r, h, seg = 5) => new THREE.ConeGeometry(r, h, seg);

/**
 * A cap's peak: a crescent `th` thick that comes out of the band (its inside at `r0`) at `half` to either side of the
 * front and reaches `r1` in the middle, its edge closed all the way (a slice of a cylinder is open at its two cuts,
 * and its line comes out of them in splinters).
 */
export function peak(r0, r1, th, half = 1.15, n = 20) {
  const pos = [], nor = [], idx = [], rim = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n * 2 - 1) * half, r = r0 + (r1 - r0) * Math.sqrt(Math.max(0, 1 - (a / half) ** 4)) + 0.002, s = Math.sin(a), c = Math.cos(a);
    rim.push([s * r, c * r]);
    for (const [q, y, up] of [[r0, th / 2, 1], [r, th / 2, 1], [r0, -th / 2, -1], [r, -th / 2, -1]]) { pos.push(s * q, y, c * q); nor.push(0, up, 0); }
  }
  for (let i = 0; i < n; i++) { const k = i * 4, m = k + 4; idx.push(k, k + 1, m, m, k + 1, m + 1, k + 2, m + 2, k + 3, m + 2, m + 3, k + 3); }
  const from = pos.length / 3;
  rim.forEach(([x, z], i) => {
    const [ax, az] = rim[Math.max(0, i - 1)], [bx, bz] = rim[Math.min(n, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1;
    for (const y of [th / 2, -th / 2]) { pos.push(x, y, z); nor.push(-(bz - az) / l, 0, (bx - ax) / l); }
    if (i < n) { const k = from + i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// The head (skull, hair, hats, face) is modelled around a 0.32 sphere whose
// centre is HC above the head pivot, then drawn at HEAD_SCALE.
export const HC = 0.33, HEAD_SCALE = 0.66;
export const GOLD = made('brass', '#f2c84b');
