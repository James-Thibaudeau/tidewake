// Low-poly prop library. Each prop is one merged, vertex-coloured geometry so
// it can be drawn with a single shared toon material (and instanced). They say
// what they are made of by their paint (`landPart`, land-surfaces.js); `part`
// itself, which nearly every art file builds with, says nothing about it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial, outlineMaterial } from './toon.js';
import { hash2 } from './util.js';
import { evenSurfaces, madeOf } from './render/surface-geo.js';
import { landSurface } from './land-surfaces.js';
import { treeParts, frondTeeth, scallop, FROND, FROND_PAINT } from './plant-shapes.js';
export { FROND };

export const propMaterial = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
export const propOutline = outlineMaterial(0.07);
export const thinOutline = outlineMaterial(0.035);

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

export function part(geo, color, t = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  let localY = null, minY = 0, maxY = 0;
  if (t.c2) {
    const pp = g.attributes.position;
    localY = new Float32Array(pp.count);
    minY = Infinity; maxY = -Infinity;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); localY[i] = y; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  _e.set(t.rx || 0, t.ry || 0, t.rz || 0);
  _q.setFromEuler(_e);
  _p.set(t.x || 0, t.y || 0, t.z || 0);
  _s.set(t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.s ?? 1);
  _m.compose(_p, _q, _s);
  g.applyMatrix4(_m);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  if (t.c2) {
    // Two-tone toon gradient: c2 on the underside, colour on top (by local height).
    const c2 = new THREE.Color(t.c2);
    const lo = t.split ?? 0.42, w = t.soft ?? 0.08;
    for (let i = 0; i < n; i++) {
      const k = THREE.MathUtils.smoothstep((localY[i] - minY) / Math.max(1e-6, maxY - minY), lo - w, lo + w);
      col[i * 3] = c2.r + (c.r - c2.r) * k; col[i * 3 + 1] = c2.g + (c.g - c2.g) * k; col[i * 3 + 2] = c2.b + (c.b - c2.b) * k;
    }
  } else {
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Say what `geo` is made of, by its paint (land-surfaces.js, which has `t.surf` and `t.along`). A colour nobody knows says nothing. */
export function dress(geo, color, t = {}) {
  const S = landSurface(color, t);
  return S ? madeOf(geo, ...S) : geo;
}
/** `part` for what stands on the land: it knows what it is made of by its paint. */
export const landPart = (geo, color, t = {}) => dress(part(geo, color, t), color, t);

export function merge(parts) {
  const g = mergeGeometries(evenSurfaces(parts));
  g.computeBoundingSphere();
  return g;
}

// Deterministic jitter so shared corners move together (keeps meshes closed).
export function jitter(geo, amt, seed = 1) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const hx = Math.round(x * 100), hy = Math.round(y * 100), hz = Math.round(z * 100);
    const r1 = hash2(hx + hz * 7, hy, seed) - 0.5;
    const r2 = hash2(hy + hx * 3, hz, seed + 1) - 0.5;
    const r3 = hash2(hz + hy * 5, hx, seed + 2) - 0.5;
    p.setXYZ(i, x + r1 * amt, y + r2 * amt, z + r3 * amt);
  }
  geo.computeVertexNormals();
  return geo;
}

// Icosphere with smooth (spherical) normals: reads as a soft round clump.
function blob(r, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position, n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

// Star-shaped cone: alternate base vertices pulled in for a scalloped skirt.
export function skirtCone(r, h, segs = 10) {
  const g = new THREE.ConeGeometry(r, h, segs, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    if (y > h / 2 - 1e-4 || (Math.abs(x) < 1e-5 && Math.abs(z) < 1e-5)) continue;
    const a = Math.atan2(z, x);
    const k = Math.round(a / (Math.PI * 2 / segs));
    const [f, up] = scallop(((k % 2) + 2) % 2);
    p.setX(i, x * f); p.setZ(i, z * f); p.setY(i, y + up);
  }
  g.computeVertexNormals();
  return g;
}

// A drooping, serrated palm frond (double-sided, vertex-coloured base→tip).
export function frond(len, droop, lift) {
  const pos = [], col = [];
  const [cb, ct] = FROND_PAINT.map((c) => new THREE.Color(c)), tmp = new THREE.Color();
  for (const { k, points: [a, b, c] } of frondTeeth(len, droop, lift)) {
    tmp.copy(cb).lerp(ct, k);
    for (const q of [a, b, c, a, c, b]) { pos.push(...q); col.push(tmp.r, tmp.g, tmp.b); } // (and its back)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function placed(geo, t) {
  _e.set(t.rx || 0, t.ry || 0, t.rz || 0);
  _q.setFromEuler(_e);
  _p.set(t.x || 0, t.y || 0, t.z || 0);
  _s.set(t.s ?? 1, t.s ?? 1, t.s ?? 1);
  _m.compose(_p, _q, _s);
  geo.applyMatrix4(_m);
  return geo;
}

const SOLID = {
  tube: (p) => new THREE.CylinderGeometry(p.top, p.bottom, p.h, p.sides, 1, !!p.open, p.from || 0, p.round || Math.PI * 2),
  blob: (p) => blob(p.r, p.detail),
  skirt: (p) => skirtCone(p.r, p.h, p.segs),
};
/** A tree as you stand under it (plant-shapes.js says what of). */
const tree = (kind) => merge(treeParts(kind).map((p) => (p.is === 'frond' ? dress(placed(frond(p.len, p.droop, p.lift), p.t), null, FROND) : landPart(SOLID[p.is](p), p.color, p.t))));

function deadTree() {
  return merge([
    landPart(new THREE.CylinderGeometry(0.12, 0.26, 3.6, 5), '#7d6a5a', { y: 1.8 }),
    landPart(new THREE.CylinderGeometry(0.06, 0.1, 1.6, 4), '#7d6a5a', { x: 0.5, y: 2.6, rz: -0.8 }),
    landPart(new THREE.CylinderGeometry(0.05, 0.09, 1.3, 4), '#7d6a5a', { x: -0.4, y: 2.1, rz: 0.9 }),
    landPart(new THREE.CylinderGeometry(0.04, 0.06, 0.8, 4), '#6d5b4c', { x: 0.1, y: 3.5, z: 0.25, rx: 0.6 }),
  ]);
}

function bush() {
  return merge([
    landPart(blob(1, 1), '#5cbf50', { y: 0.45, sx: 1.2, sy: 0.75, sz: 1.2, c2: '#3d9440' }),
    landPart(blob(0.72, 0), '#6fcd5a', { x: 0.75, y: 0.4, z: 0.3, c2: '#45a044' }),
    landPart(blob(0.6, 0), '#4fae48', { x: -0.6, y: 0.35, z: -0.45, c2: '#3a8a3a' }),
  ]);
}

function berryBush() {
  const parts = [
    landPart(blob(0.95, 1), '#4fae4a', { y: 0.45, sx: 1.15, sy: 0.8, sz: 1.15, c2: '#347f37' }),
    landPart(blob(0.65, 0), '#5fbd52', { x: 0.7, y: 0.45, z: -0.3, c2: '#3d8f3c' }),
  ];
  const b = [[0.6, 0.8, 0.5], [-0.5, 0.7, 0.6], [0.1, 1.1, -0.4], [-0.8, 0.5, -0.2], [0.9, 0.6, -0.6], [0.2, 0.9, 0.85]];
  b.forEach(([x, y, z], i) => parts.push(landPart(blob(0.13, 0), i % 2 ? '#d8344a' : '#7a4fd0', { x, y, z })));
  return merge(parts);
}

function grassTuft() {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.4;
    const h = 0.55 + (i % 3) * 0.18;
    // white→grey so per-instance colour can match each island's grass
    parts.push(landPart(new THREE.ConeGeometry(0.07, h, 3), '#ffffff', {
      x: Math.cos(a) * 0.12, y: h / 2, z: Math.sin(a) * 0.12, rx: Math.sin(a) * 0.45, rz: -Math.cos(a) * 0.45, c2: '#8a8a8a', split: 0.5, surf: 'grass',
    }));
  }
  return merge(parts);
}

function pebble() {
  const g = jitter(new THREE.DodecahedronGeometry(0.35, 0), 0.12, 21);
  return merge([landPart(g, '#b3a996', { y: 0.05, sy: 0.55 })]);
}

function flower() {
  const parts = [];
  const cols = ['#ff6f91', '#ffd54a', '#ffffff', '#b388ff'];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    parts.push(landPart(new THREE.IcosahedronGeometry(0.22, 0), cols[i % 4], { x: Math.cos(a) * 0.6, y: 0.25, z: Math.sin(a) * 0.6, surf: 'plain' }));
  }
  parts.push(landPart(new THREE.IcosahedronGeometry(0.5, 0), '#4caf50', { y: 0.1, sy: 0.5 }));
  return merge(parts);
}

function rock(color = '#8f8a84', seed = 3) {
  const g = jitter(new THREE.DodecahedronGeometry(1, 0), 0.45, seed);
  return merge([landPart(g, color, { y: 0.25 })]);
}

// A natural rock arch for Climb's meadows (plans/climb.js, meadowArch): ten rough
// boulders round a half-ellipse 6 m to each side and 7 m tall at scale 1, each
// radius 2.1, where the layout puts its colliders (a little inside them). Local x
// runs across the path.
function arch() {
  const parts = [];
  for (let i = 0; i <= 9; i++) {
    const a = (i / 9) * Math.PI, g = jitter(new THREE.DodecahedronGeometry(1, 0), 0.35, i + 20);
    parts.push(landPart(g, i % 2 ? '#9a938a' : '#8a837b', { x: Math.cos(a) * 6, y: Math.sin(a) * 7, s: 2.1, ry: i * 1.3 }));
  }
  // a little turf on the crown
  parts.push(landPart(new THREE.SphereGeometry(1.1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), '#6fae55', { y: 8.7, sy: 0.35 }));
  return merge(parts);
}

function seaStack() {
  const body = jitter(new THREE.CylinderGeometry(0.7, 1.0, 1, 7, 3).toNonIndexed(), 0.12, 9);
  const top = jitter(new THREE.CylinderGeometry(0.78, 0.7, 0.07, 7, 1).toNonIndexed(), 0.04, 4);
  return merge([landPart(body, '#8a8178', { y: 0.5 }), landPart(top, '#6fae55', { y: 1.0 })]);
}

// One of grandfather's old beach camps: a weathered tent, a stone cairn and a
// tall pole with his red pennant, so it can be spotted from the water.
function camp() {
  const CANVAS = '#e3d3ad', CANVAS2 = '#cdb98c', POLE = '#5b3c22', RED = '#c8322b', STONE = '#9a938a', STONE2 = '#7f786f';
  const P = [];
  // A-frame tent: a 3-sided prism lying along z
  P.push(landPart(new THREE.CylinderGeometry(1.6, 1.6, 3.4, 3, 1), CANVAS, { rx: -Math.PI / 2, y: 0.8 })); // ridge up: the corner at +z turns to +y
  P.push(landPart(new THREE.BoxGeometry(0.9, 1.2, 0.05), '#4a3423', { y: 0.6, z: 1.72 }));        // dark doorway
  P.push(landPart(new THREE.BoxGeometry(0.1, 2.3, 0.1), POLE, { y: 1.15, z: 1.75 }));
  P.push(landPart(new THREE.BoxGeometry(0.1, 2.3, 0.1), POLE, { y: 1.15, z: -1.75 }));
  P.push(landPart(new THREE.BoxGeometry(2.6, 0.06, 0.9), CANVAS2, { x: 0.2, y: 0.03, z: 2.6, ry: 0.2 })); // flap on the sand
  // cairn of stacked stones
  const cairn = [[0.9, 0.45], [0.75, 0.42], [0.6, 0.38], [0.45, 0.32], [0.3, 0.26]];
  let y = 0;
  cairn.forEach(([r, h], i) => {
    P.push(landPart(new THREE.DodecahedronGeometry(r, 0), i % 2 ? STONE2 : STONE, { x: 3.2, y: y + h * 0.5, z: 0.6, sy: h / r, ry: i * 0.7 }));
    y += h * 0.85;
  });
  // flag pole with the red pennant (tall enough to see from the sea)
  P.push(landPart(new THREE.CylinderGeometry(0.09, 0.12, 7.5, 6), POLE, { x: -2.6, y: 3.75, z: -0.6 }));
  P.push(landPart(new THREE.BoxGeometry(0.05, 1.1, 2.0), RED, { x: -2.6, y: 6.8, z: 0.45 }));
  P.push(landPart(new THREE.SphereGeometry(0.16, 6, 4), '#d9b44a', { x: -2.6, y: 7.55, z: -0.6 }));
  // a crate and a cold campfire ring
  P.push(landPart(new THREE.BoxGeometry(0.9, 0.9, 0.9), '#a07040', { x: 1.9, y: 0.45, z: -2.3, ry: 0.5 }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    P.push(landPart(new THREE.DodecahedronGeometry(0.22, 0), STONE2, { x: -0.4 + Math.cos(a) * 0.65, y: 0.12, z: 3.9 + Math.sin(a) * 0.65 }));
  }
  P.push(landPart(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 5), '#3b2614', { x: -0.4, y: 0.12, z: 3.9, rz: Math.PI / 2, ry: 0.6 }));
  return merge(P);
}

function hut() {
  return merge([
    landPart(new THREE.BoxGeometry(3, 2.2, 3), '#ead7b0', { y: 1.1 }),
    landPart(new THREE.ConeGeometry(2.7, 1.9, 4), '#c2573f', { y: 3.15, ry: Math.PI / 4 }),
    landPart(new THREE.BoxGeometry(0.8, 1.3, 0.1), '#5a3b25', { y: 0.65, z: 1.52 }),
    landPart(new THREE.BoxGeometry(0.6, 0.6, 0.1), '#7fc8ff', { x: 0.9, y: 1.4, z: 1.52 }),
    landPart(new THREE.BoxGeometry(3.2, 0.25, 3.2), '#9b7650', { y: 0.12, surf: 'wood' }),
  ]);
}

function lighthouse() {
  return merge([
    landPart(new THREE.CylinderGeometry(2.3, 2.7, 2, 10), '#cfc6b4', { y: 1 }),
    landPart(new THREE.CylinderGeometry(1.5, 2.0, 3, 10), '#f4efe6', { y: 3.5 }),
    landPart(new THREE.CylinderGeometry(1.25, 1.5, 3, 10), '#d64a3a', { y: 6.5 }),
    landPart(new THREE.CylinderGeometry(1.05, 1.25, 3, 10), '#f4efe6', { y: 9.5 }),
    landPart(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 10), '#3b3b4a', { y: 11.15 }),
    landPart(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 8), '#ffe9a8', { y: 12.05 }),
    landPart(new THREE.ConeGeometry(1.25, 1.3, 10), '#d64a3a', { y: 13.45 }),
  ]);
}

function pillar() {
  return merge([
    landPart(new THREE.CylinderGeometry(0.8, 0.9, 7, 8), '#ddd3bc', { y: 3.5 }),
    landPart(new THREE.BoxGeometry(2.1, 0.5, 2.1), '#cfc4aa', { y: 7.2 }),
    landPart(new THREE.BoxGeometry(2.1, 0.5, 2.1), '#cfc4aa', { y: 0.25 }),
  ]);
}

function barrel() {
  return merge([
    landPart(new THREE.CylinderGeometry(0.62, 0.62, 1.4, 10), '#a0703c'),
    landPart(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 10), '#4b3a2a', { y: 0.45 }),
    landPart(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 10), '#4b3a2a', { y: -0.45 }),
  ]);
}

function crate() {
  return merge([
    landPart(new THREE.BoxGeometry(1.4, 1.4, 1.4), '#c29358', { along: 0 }),
    landPart(new THREE.BoxGeometry(1.46, 0.2, 1.46), '#7a5a3a', { y: 0.55, surf: 'wood' }),
    landPart(new THREE.BoxGeometry(1.46, 0.2, 1.46), '#7a5a3a', { y: -0.55, surf: 'wood' }),
  ]);
}

// A treasure chest on a dark plinth: a half-round lid, gold bands over body and
// lid, a gold rim at the seam, corner caps, ring handles, plank lines and a
// lock with a keyhole. The front (lock) faces +z.
function chest() {
  const wood = '#8b5a2b', lid = '#9b6a33', trim = '#6e4a24', gold = '#ffd54a', ink = '#1b2233';
  const parts = [
    landPart(new THREE.BoxGeometry(1.84, 0.16, 1.24), trim, { y: 0.08 }),
    landPart(new THREE.BoxGeometry(1.7, 0.8, 1.1), wood, { y: 0.5 }),
    landPart(new THREE.CylinderGeometry(0.58, 0.58, 1.74, 8, 1, false, 0, Math.PI), lid, { y: 0.9, rz: Math.PI / 2 }),
    landPart(new THREE.BoxGeometry(1.8, 0.1, 1.2), gold, { y: 0.9 }),
    landPart(new THREE.BoxGeometry(0.36, 0.42, 0.2), gold, { y: 0.84, z: 0.57 }),
    landPart(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8), ink, { y: 0.88, z: 0.675, rx: Math.PI / 2 }),
    landPart(new THREE.BoxGeometry(0.04, 0.12, 0.02), ink, { y: 0.8, z: 0.675 }),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      landPart(new THREE.BoxGeometry(0.2, 0.82, 1.18), gold, { x: s * 0.55, y: 0.5 }),
      landPart(new THREE.CylinderGeometry(0.66, 0.66, 0.2, 8, 1, false, 0, Math.PI), gold, { x: s * 0.55, y: 0.9, rz: Math.PI / 2 }),
      landPart(new THREE.BoxGeometry(0.06, 0.1, 0.16), gold, { x: s * 0.87, y: 0.66 }),
      landPart(new THREE.TorusGeometry(0.13, 0.035, 6, 10), gold, { x: s * 0.91, y: 0.56, ry: Math.PI / 2 }),
      landPart(new THREE.BoxGeometry(1.6, 0.035, 0.02), trim, { y: 0.42, z: s * 0.555 }),
      landPart(new THREE.BoxGeometry(1.6, 0.035, 0.02), trim, { y: 0.66, z: s * 0.555 }),
    );
    for (const t of [-1, 1]) parts.push(landPart(new THREE.BoxGeometry(0.2, 0.22, 0.2), gold, { x: s * 0.84, y: 0.2, z: t * 0.54 }));
  }
  return merge(parts);
}

function bigTree() {
  return merge([
    landPart(new THREE.CylinderGeometry(0.5, 1.0, 5, 8), '#6e4f33', { y: 2.5 }),
    landPart(new THREE.CylinderGeometry(0.18, 0.35, 3, 5), '#6e4f33', { x: 1.0, y: 4.6, rz: -0.7 }),
    landPart(new THREE.CylinderGeometry(0.18, 0.35, 3, 5), '#6e4f33', { x: -0.9, y: 4.4, rz: 0.8 }),
    landPart(new THREE.IcosahedronGeometry(2.6, 1), '#4fb44a', { y: 6.8 }),
    landPart(new THREE.IcosahedronGeometry(1.9, 1), '#5fca55', { x: 2.2, y: 6.0, z: 0.5 }),
    landPart(new THREE.IcosahedronGeometry(1.9, 1), '#3f9a3e', { x: -2.0, y: 6.2, z: -0.6 }),
    landPart(new THREE.IcosahedronGeometry(1.7, 1), '#58c04f', { x: 0.3, y: 8.4, z: 1.0 }),
  ]);
}

export const PROPS = {};
export function initProps() {
  if (PROPS.palm) return PROPS;
  Object.assign(PROPS, {
    palm: tree('palm'), roundTree: tree('roundTree'), pine: tree('pine'), snowPine: tree('snowPine'),
    deadTree: deadTree(), bush: bush(), flower: flower(), birch: tree('birch'), fruitTree: tree('fruitTree'), maple: tree('maple'), goldMaple: tree('goldMaple'),
    berryBush: berryBush(), grassTuft: grassTuft(), pebble: pebble(), rock: rock(), darkRock: rock('#4d4440', 7),
    snowRock: rock('#c9d3dc', 11), seaStack: seaStack(), hut: hut(), lighthouse: lighthouse(),
    pillar: pillar(), barrel: barrel(), crate: crate(), chest: chest(), bigTree: bigTree(),
    camp: camp(), arch: arch(),
  });
  return PROPS;
}

export function propMesh(name, outline = true) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(PROPS[name], propMaterial);
  g.add(m);
  if (outline) g.add(new THREE.Mesh(PROPS[name], thinOutline));
  return g;
}
