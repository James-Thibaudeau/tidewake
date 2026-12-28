// How Tumbledown Key looks (tumbledown-layout.js says where everything is,
// tumbledown.js puts it together): the ground (the hill, coarse, and a fine
// ribbon along the gully with its gaps cut into it), the ruin's masonry
// (tiers with courses, a cornice and moss; parapets with fallen merlons; the
// shrine's wall and its pylons), the door the boulder waits in, the fig over
// the gorge with its bough, the fall of water at the gorge's head, the
// stone that shuts the gate, the small things lying about (shells, driftwood
// and stones on the sand, ferns and rubble on the ruin and along the gully)
// and the colours they share. The ground says what each bit of it is (`aKind`)
// and the fall where along it each bit lies (`uv`, `aFoam`), for the shaders
// that draw their detail (tumbledown-ground.js). The ladders, the boulder,
// the vines and the run are drawn by their own art, as on any level.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { noise2, TAU } from '../util.js';
import { TUMBLE, GORGE, tumbleGround, inland } from './tumbledown-layout.js';
import { KIND } from './tumbledown-ground.js';
import { dress, paints } from '../dress.js';

export const C = {
  sand: '#e6ce92', sand2: '#d3b97c', wet: '#cbb98a', earth: '#8d7f63', floor: '#b5a98c', jungle: '#4f9d45', jungle2: '#3f8a3c', bank: '#7f8f5a',
  stone: '#a39c8a', stone2: '#8f8876', pale: '#cbc4b0', cap: '#bdb6a0', course: '#7f7868', moss: '#6aa84f', moss2: '#4f8f45',
  dark: '#1d1a22', bark: '#6b4a2c', bark2: '#523820', leaf: '#3f9a45', leaf2: '#58b84f', water: '#bfe6f2', foam: '#eaf8fc', gold: '#f2c94c',
};

/** What each paint is (dress.js). The ruin's own stone and all the ground are `drawn`: their detail is in tumbledown-ground.js. Shells, starfish and dark doorways are only their colour. */
const STONES = [C.stone, C.stone2, C.pale, C.cap, C.course], DRIFTWOOD = ['#c9bda2', '#a89c84', '#b8ac92'];
export const RUIN = paints({ drawn: STONES, grass: [C.moss, C.moss2], brass: [C.gold], plain: [C.dark] });
/** The same ruin with no masonry drawn on it, as it is from the sea. */
export const SEA_RUIN = paints({ masonry: STONES, grass: [C.moss, C.moss2], plain: [C.dark] });
/** The small things lying about, and the fig (its crown is clumps of a thousand leaves: `leaf` is one). */
export const BITS = paints({ stone: STONES, leaf: [C.leaf, C.leaf2], grass: ['#9fb565', '#b7c77a'], bark: DRIFTWOOD, plain: ['#fff6e8', '#f3b3a6', '#e8743a'] });
export const FIG = paints({ bark: [C.bark, C.bark2], grass: [C.leaf, C.leaf2] });

const RIBBON = 12;   // how far each side of the gully's line the fine ground reaches (m)
const ACROSS = [-12, -9.5, -7.5, -6.2, -5.5, -4.9, -4.3, -3.8, -3.4, -3.02, -2.98, -1.5, 0, 1.5, 2.98, 3.02, 3.4, 3.8, 4.3, 4.9, 5.5, 6.2, 7.5, 9.5, 12];

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A number from 0 to 1 that is always the same for the same (a, b). */
const dice = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

function geometry(pos, col, idx, kind) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (kind) g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(idx);
  dress([g], 'drawn', 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/**
 * Ground the ruin stands on is drawn no higher than just under the blocks round it: the ground's grid is coarse,
 * and a slope from the floor under one block to the floor under the next would cut across the gap between them
 * (and the ladder in it). Ground that lies on top of a block (the bank against the shrine) is left alone.
 */
function tucked(L, x, z, y, reach) {
  let inside = false, low = Infinity;
  for (const b of L.blocks) {
    if (x >= b.x0 - 0.01 && x <= b.x1 + 0.01 && z >= b.z0 - 0.01 && z <= b.z1 + 0.01 && y <= b.top + 0.05) inside = true;
    if (x > b.x0 - reach && x < b.x1 + reach && z > b.z0 - reach && z < b.z1 + reach) low = Math.min(low, b.top - 1);
  }
  return inside ? Math.min(y, low) : y;
}

/** A colour for the hill at (x, z), `y` high, where the ground rises `slope` in one. Returns what kind of ground it is. */
function hillTint(c, x, z, y, slope) {
  const d = inland(x, z), n = noise2(x * 0.11, z * 0.11, 3);
  if (y < 0.25) { c.set(C.wet); return KIND.sand; }
  // the beach: paler and warmer up by the trees, a shade deeper down by the water
  if (d < TUMBLE.sand + 0.5) { c.set(C.sand2).lerp(_c2.set(C.sand), Math.min(1, d / (TUMBLE.sand * 0.7))).multiplyScalar(1 + n * 0.04); return KIND.sand; }
  if (slope > 0.9) { c.set(y > TUMBLE.beach + TUMBLE.cliff + 1 ? C.bank : C.earth); return y > TUMBLE.beach + TUMBLE.cliff + 1 ? KIND.jungle : KIND.earth; }
  c.set(n > 0.08 ? C.jungle2 : C.jungle).multiplyScalar(1 + noise2(x * 0.4, z * 0.4, 9) * 0.05);
  return KIND.jungle;
}
const _c2 = new THREE.Color();

/** The gully and its banks: rows across its line, close together, so the floor, the banks and the gaps' edges are crisp. */
export function ribbonGeometry(L) {
  const pts = L.gully.path.pts, pos = [], col = [], idx = [], kind = [], c = new THREE.Color(), at = new Set();
  for (let n = 0; n < pts.length; n += 3) at.add(n);
  at.add(pts.length - 1);
  for (const o of L.run.obstacles) if (o.kind === 'gap') for (const s of [o.s - 0.4, o.s, o.s + 0.4, o.s + o.len - 0.4, o.s + o.len, o.s + o.len + 0.4]) at.add(Math.round(s / L.gully.path.step));
  const rows = [...at].sort((a, b) => a - b);
  for (const n of rows) {
    const p = pts[n], f = Math.hypot(p.tx, p.tz) || 1, rx = -p.tz / f, rz = p.tx / f;
    ACROSS.forEach((u, i) => {
      const x = p.x + rx * u, z = p.z + rz * u, edge = i === 0 || i === ACROSS.length - 1, e = Math.abs(u) - TUMBLE.half;
      // (its outer edge dips under the coarse ground, which carries on from there)
      const y = tucked(L, x, z, tumbleGround(x, z), 2.6) - (edge ? 0.7 : 0);
      pos.push(x, y, z);
      let k = KIND.jungle;
      if (p.s > L.gully.gate + 1.5) { c.set(y < 0.25 ? C.wet : C.sand); k = KIND.sand; }
      else if (e <= 0.02) { c.set(C.floor).multiplyScalar(1 + noise2(x * 0.5, z * 0.5, 4) * 0.04); k = KIND.floor; }
      else if (e < TUMBLE.bank + TUMBLE.crest * 0.4) { c.set(C.earth); k = KIND.earth; }
      else c.set(C.bank);
      col.push(c.r, c.g, c.b);
      kind.push(k);
    });
  }
  const W = ACROSS.length;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  return geometry(pos, col, idx, kind);
}

/** The hill under and round it: a coarse grid, sunk a little where the ribbon lies over it. */
export function hillGeometry(L) {
  const M = TUMBLE, step = 2.5, x0 = M.cx - M.hx - 14, x1 = M.cx + M.hx + 14, z0 = M.cz - M.hz - 14, z1 = M.cz + M.hz + 14;
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, pts = L.gully.path.pts;
  const pos = [], col = [], idx = [], kind = [], c = new THREE.Color(), hs = new Float32Array(nx * nz);
  const far = (x, z) => { let d = Infinity; for (let n = 0; n < pts.length; n += 4) d = Math.min(d, Math.hypot(pts[n].x - x, pts[n].z - z)); return d; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, g = tumbleGround(x, z);
    hs[j * nx + i] = tucked(L, x, z, Number.isFinite(g) ? g : M.bed, step + 0.1) - (far(x, z) < RIBBON - 3.2 ? 2.4 : 0);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, y = hs[j * nx + i];
    const sx = hs[j * nx + Math.min(nx - 1, i + 1)] - hs[j * nx + Math.max(0, i - 1)], sz = hs[Math.min(nz - 1, j + 1) * nx + i] - hs[Math.max(0, j - 1) * nx + i];
    pos.push(x, y, z);
    kind.push(hillTint(c, x, z, y, Math.hypot(sx, sz) / (2 * step)));
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  return geometry(pos, col, idx, kind);
}

/** One block of the ruin, as parts: courses of stone, a cornice, a paler top (its moss is drawn by the stone's shader); a wall has fallen merlons. */
export function blockParts(b, n = 0) {
  const P = [], sx = b.x1 - b.x0, sz = b.z1 - b.z0, h = b.top - b.y0, wall = !b.tier, side = wall ? C.stone2 : C.stone;
  P.push(part(box(sx, h - 0.1, sz), side, { x: b.cx, y: b.y0 + (h - 0.1) / 2, z: b.cz, c2: C.course, split: 0.1, soft: 0.1 }));
  P.push(part(box(sx + 0.16, 0.1, sz + 0.16), wall ? C.cap : C.pale, { x: b.cx, y: b.top - 0.05, z: b.cz }));
  // a cornice under the top, and courses down the faces: thin bands that stand a little proud
  P.push(part(box(sx + 0.3, 0.32, sz + 0.3), C.cap, { x: b.cx, y: b.top - 0.45, z: b.cz }));
  for (let y = b.top - 2.4; y > Math.max(b.y0, 0) + 0.8; y -= 2.2) P.push(part(box(sx + 0.08, 0.1, sz + 0.08), C.course, { x: b.cx, y, z: b.cz }));
  if (b.tier && b.look !== 'ledge') {
    // carved squares along the south face, under the cornice
    for (let x = b.x0 + 1.5; x < b.x1 - 1; x += 3) P.push(part(box(0.9, 0.9, 0.12), dice(x, n) > 0.5 ? C.pale : C.course, { x, y: b.top - 1.35, z: b.z1 + 0.03 }));
    // creepers hanging over the south face, and a carved face or two looking out from it
    for (let k = 0; k < Math.round(sx / 6); k++) {
      const x = b.x0 + 1.2 + dice(k + 2, n + 5) * (sx - 2.4), drop = 1.2 + dice(n + 1, k) * Math.min(3.2, h - 1.6), w = 0.5 + dice(k, 13) * 0.7;
      P.push(part(box(w, drop, 0.08), k % 2 ? C.moss : C.moss2, { x, y: b.top - drop / 2 + 0.06, z: b.z1 + 0.1 }));
      P.push(part(box(w * 0.5, drop * 0.5, 0.09), k % 2 ? C.moss2 : C.moss, { x: x + w * 0.35, y: b.top - drop * 0.25 - drop * 0.5, z: b.z1 + 0.11 }));
    }
    if (h > 5) for (const fx of [b.x0 + sx * 0.2, b.x0 + sx * 0.8]) P.push(...faceParts(fx, b.top - 3.2, b.z1 + 0.04, 1.7));
  } else if (b.look === 'head') {
    // the spout the river leaves by: a dark mouth in the east face and a stone trough standing out under it
    const zc = b.cz, y = b.top - SPOUT.down;
    P.push(part(box(0.3, 1.3, SPOUT.w + 0.5), C.dark, { x: b.x1 + 0.02, y: y + 0.6, z: zc }));
    P.push(part(box(SPOUT.out, 0.35, SPOUT.w + 0.9), C.cap, { x: b.x1 + SPOUT.out / 2, y: y - 0.2, z: zc }));
    for (const e of [-1, 1]) {
      P.push(part(box(SPOUT.out, 0.5, 0.4), C.stone, { x: b.x1 + SPOUT.out / 2, y: y + 0.2, z: zc + e * (SPOUT.w / 2 + 0.25) }));
      P.push(part(box(0.5, 2.1, 0.6), C.stone2, { x: b.x1 + 0.2, y: y + 0.75, z: zc + e * (SPOUT.w / 2 + 0.55) }));
    }
    P.push(part(box(0.6, 0.55, SPOUT.w + 1.9), C.cap, { x: b.x1 + 0.22, y: y + 2.05, z: zc }));
    for (let k = 0; k < 5; k++) P.push(part(box(0.08, 1.4 + dice(k, 4) * 2.6, 0.5 + dice(k, 2) * 0.5), k % 2 ? C.moss : C.moss2, { x: b.x1 + 0.06, y: y - 1.2 - dice(k, 4) * 1.3, z: zc + (k - 2) * 1.6 + (k > 1 ? 0.9 : -0.9) }));
  } else if (b.look === 'wall') {
    // a parapet: merlons along it, some of them gone
    const long = sx > sz, len = long ? sx : sz, m = Math.floor(len / 1.6);
    for (let k = 0; k < m; k++) {
      if (dice(k, n + 11) < 0.34) continue;
      const u = -len / 2 + (k + 0.5) * (len / m), hh = 0.5 + dice(k, n) * 0.25;
      P.push(part(box(long ? 0.9 : sx, hh, long ? sz : 0.9), dice(k + 1, n) > 0.5 ? C.stone2 : C.stone, { x: b.cx + (long ? u : 0), y: b.top + hh / 2, z: b.cz + (long ? 0 : u) }));
    }
    // creepers down its inner face
    for (let k = 0; k < Math.round(len / 5); k++) {
      const u = -len / 2 + 1 + dice(k, n + 3) * (len - 2), drop = 1 + dice(n, k) * 1.6, w = 0.5 + dice(k, 9) * 0.5;
      if (long) P.push(part(box(w, drop, 0.07), k % 2 ? C.moss2 : C.moss, { x: b.cx + u, y: b.top - drop / 2 + 0.05, z: b.z1 + 0.05 }));
      else P.push(part(box(0.07, drop, w), k % 2 ? C.moss2 : C.moss, { x: b.cx + (b.cx < 20 ? sx / 2 + 0.05 : -sx / 2 - 0.05), y: b.top - drop / 2 + 0.05, z: b.cz + u }));
    }
  } else if (b.look === 'pylon') {
    // a capstone, and a carved face looking into the court
    P.push(part(box(sx + 0.5, 0.5, sz + 0.5), C.pale, { x: b.cx, y: b.top + 0.25, z: b.cz }));
    P.push(part(box(0.14, 1.3, sz * 0.7), C.course, { x: b.x0 - 0.04, y: b.top - 2.2, z: b.cz }));
    for (const s of [-1, 1]) P.push(part(box(0.16, 0.24, 0.24), C.gold, { x: b.x0 - 0.08, y: b.top - 1.9, z: b.cz + s * 0.3 }));
  }
  return P;
}

/** A face carved in relief on a wall that looks to +z: a pale square with eyes, a mouth and a brow. */
function faceParts(x, y, z, w) {
  const P = [part(box(w, w, 0.14), C.pale, { x, y, z: z + 0.05 }), part(box(w * 0.9, 0.16, 0.2), C.cap, { x, y: y + w * 0.36, z: z + 0.08 })];
  for (const e of [-1, 1]) P.push(part(box(w * 0.2, w * 0.2, 0.1), C.dark, { x: x + e * w * 0.22, y: y + w * 0.12, z: z + 0.13 }));
  P.push(part(box(w * 0.5, w * 0.1, 0.1), C.dark, { x, y: y - w * 0.22, z: z + 0.13 }));
  return P;
}

/** The door at the head of the court, which the boulder waits in: local z is the way the gully runs. */
export function doorParts() {
  const h = 6.2, w = 5.2, P = [];
  for (const s of [-1, 1]) {
    P.push(part(box(2.6, h, 2.2), C.stone, { x: s * (w / 2 + 1.3), y: h / 2, z: 2.6, c2: C.course, split: 0.1, soft: 0.1 }));
    P.push(part(box(0.5, 1.6, 0.2), C.course, { x: s * (w / 2 + 1.3), y: h - 1.6, z: 3.75 }));
    for (const e of [-1, 1]) P.push(part(box(0.22, 0.22, 0.12), C.gold, { x: s * (w / 2 + 1.3) + e * 0.5, y: h - 1.1, z: 3.75 }));
  }
  P.push(part(box(w + 5.6, 1.5, 2.4), C.cap, { y: h + 0.75, z: 2.6 }));
  P.push(part(box(w + 6.2, 0.22, 2.8), C.pale, { y: h + 1.6, z: 2.6 }));
  // a stepped crown over the lintel
  P.push(part(box(w + 2, 1, 1.8), C.stone, { y: h + 2.2, z: 2.6 }));
  P.push(part(box(w - 1.4, 0.9, 1.4), C.cap, { y: h + 3.15, z: 2.6 }));
  P.push(part(box(w + 0.4, h, 0.3), C.dark, { y: h / 2, z: 0.4 }));
  for (const s of [-1, 1]) P.push(part(box(0.6, h * 0.55, 0.08), s > 0 ? C.moss : C.moss2, { x: s * (w / 2 + 1.9), y: h - h * 0.275 + 0.7, z: 3.74 }));
  return P;
}

/** The fig at the gorge's head: a trunk of twisted stems, a bough out over the gorge for each vine, its crown. */
export function treeParts(T) {
  const P = [], h = T.y1 - T.y0;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU, r = T.r * 0.55;
    P.push(part(new THREE.CylinderGeometry(T.r * 0.34, T.r * 0.62, h, 7), k % 2 ? C.bark : C.bark2, { x: T.x + Math.cos(a) * r, y: T.y0 + h / 2, z: T.z + Math.sin(a) * r, ry: a }));
  }
  P.push(part(new THREE.CylinderGeometry(T.r * 0.7, T.r * 0.9, h, 9), C.bark2, { x: T.x, y: T.y0 + h / 2, z: T.z }));
  // roots down over the masonry it stands on
  for (let k = 0; k < 7; k++) {
    const a = -1.1 + k * 0.37, len = 5 + dice(k, 2) * 6;
    P.push(part(new THREE.CylinderGeometry(0.16, 0.3, len, 5), k % 2 ? C.bark : C.bark2, { x: T.x + 3.82, y: T.y0 - len / 2 + 0.3, z: T.z + Math.sin(a) * 4.6, rz: 0.02 }));
  }
  for (const b of T.boughs) {
    const len = b.x1 - T.x, y = b.y + 0.42;
    P.push(part(new THREE.CylinderGeometry(0.34, 0.62, len, 8), C.bark, { x: T.x + len / 2, y, z: b.z, rz: Math.PI / 2 }));
    // from the trunk out to the bough's own line
    const dz = b.z - T.z;
    P.push(part(new THREE.CylinderGeometry(0.55, 0.7, Math.abs(dz) + 1, 7), C.bark2, { x: T.x + 0.4, y: y - 0.1, z: T.z + dz / 2, rx: Math.PI / 2 }));
    for (let k = 0; k < 5; k++) P.push(part(jitter(new THREE.IcosahedronGeometry(1.5 + dice(k, b.z) * 0.9, 1), 0.2, 3 + k), k % 2 ? C.leaf : C.leaf2, { x: T.x + 3 + k * (len - 3) / 4.4, y: y + 1.1 + dice(k, 4) * 0.7, z: b.z + (dice(b.z, k) - 0.5) * 2.2, sy: 0.6 }));
  }
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, r = 1.5 + dice(k, 8) * 4;
    P.push(part(jitter(new THREE.IcosahedronGeometry(3 + dice(k, 1) * 1.6, 1), 0.3, 11 + k), k % 3 ? C.leaf : C.leaf2, { x: T.x + Math.cos(a) * r, y: T.y1 + 0.6 + dice(k, 6) * 2.4, z: T.z + Math.sin(a) * r, sy: 0.62 }));
  }
  return P;
}

// The spout in the gorge's head: how far under the wall's top its floor is, how far it stands out, how wide (m).
const SPOUT = { down: 2.2, out: 1.3, w: 2.6 };

/**
 * The river's fall at the gorge's head: the water in the trough, the fall itself (an arc out and down, two sheets
 * one over the other) and the pool it lands in. `uv`: across (-1 to 1) and metres along the flow; `aFoam`: 0 at
 * the lip to 1 at the foot, and -1 for the pool, whose uv is metres from where the fall lands.
 * Returns { geometry, foot: { x, y, z } }.
 */
export function fallGeometry(headTop) {
  const zc = (GORGE.z0 + GORGE.z1) / 2, x0 = GORGE.x0, y0 = headTop - SPOUT.down + 0.12, lip = x0 + SPOUT.out, reach = 2.1, N = 18;
  const pos = [], uv = [], foam = [], idx = [];
  const strip = (rows) => {
    const k = pos.length / 3;
    rows.forEach((r) => { for (const e of [-1, 1]) { pos.push(r.x, r.y, zc + e * r.w / 2); uv.push(e, r.v); foam.push(r.f); } });
    for (let n = 0; n < rows.length - 1; n++) { const a = k + n * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  for (const [off, shift] of [[0, 0], [0.14, 7.3]]) {
    const rows = [{ x: x0 - 0.3, y: y0, w: SPOUT.w, v: shift - 1.6, f: 0 }, { x: lip + off * 0.3, y: y0, w: SPOUT.w, v: shift, f: 0 }];
    // (thrown clear of the lip: level at first, then steeper all the way down)
    for (let n = 1; n <= N; n++) { const t = n / N; rows.push({ x: lip + off + reach * t, y: y0 - (y0 - 0.05) * t * t, w: SPOUT.w + (off ? -0.5 : 0.2) + 1.1 * t, v: shift + (y0 - 0.05) * t * t + reach * t, f: t }); }
    strip(rows);
  }
  const fx = lip + reach, k = pos.length / 3, R = 6.5;
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { pos.push(fx + 1.2 + dx * R, 0.09, zc + dz * R * 0.78); uv.push(1.2 + dx * R, dz * R * 0.78); foam.push(-1); }
  idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aFoam', new THREE.Float32BufferAttribute(foam, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return { geometry: g, foot: { x: fx, y: 0.1, z: zc } };
}

/** The stone that shuts the gate: a slab with a face carved on it. Its foot's middle at the origin, standing along x, its face to +z. */
export function gateStoneParts(S) {
  const P = [part(box(S.w, S.h, 0.5), C.stone, { y: S.h / 2, c2: C.course, split: 0.12, soft: 0.1 })];
  P.push(part(box(S.w * 0.62, S.w * 0.62, 0.1), C.pale, { y: S.h * 0.62, z: 0.27 }));
  for (const s of [-1, 1]) P.push(part(box(0.3, 0.3, 0.1), C.dark, { x: s * 0.4, y: S.h * 0.68, z: 0.31 }));
  P.push(part(box(0.9, 0.16, 0.1), C.dark, { y: S.h * 0.5, z: 0.31 }));
  P.push(part(box(S.w * 0.5, 0.5, 0.06), C.moss, { x: -S.w * 0.2, y: 0.3, z: 0.27 }));
  return P;
}

/** A fern: a few fronds leaning out from one root. */
function fernParts(x, y, z, r, n) {
  const P = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + dice(n, k) * 0.8, lean = 0.75 + dice(k, n) * 0.4;
    P.push(part(new THREE.ConeGeometry(r * 0.22, r, 4), k % 2 ? C.leaf : C.leaf2, { x: x + Math.sin(a) * r * 0.32, y: y + r * 0.28, z: z + Math.cos(a) * r * 0.32, rx: Math.cos(a) * lean, rz: -Math.sin(a) * lean, sz: 0.4 }));
  }
  return P;
}

/**
 * The small things lying about, none of them in the way (nothing here has a collider, so all of it is low or out
 * of reach): shells, starfish, stones and driftwood on the sand; ferns and rubble at the foot of the ruin's
 * parapets; ferns and stones along the gully's banks. The same every time.
 */
export function detailParts(L) {
  const P = [], M = TUMBLE, pts = L.gully.path.pts;
  const keep = [[L.spawn.x, L.spawn.z, 4], [L.rowboat.x, L.rowboat.z, 5], [L.gateStone.x, L.gateStone.z + 6, 9], [25, 99, 9]];
  // the beach
  for (let k = 0, done = 0; k < 2400 && done < 380; k++) {
    const x = M.cx + (dice(k, 1) * 2 - 1) * (M.hx + 4), z = M.cz + (dice(k, 2) * 2 - 1) * (M.hz + 4), d = inland(x, z), y = tumbleGround(x, z);
    if (d < 2.5 || d > M.sand - 1 || y < 0.45 || keep.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r)) continue;
    done++;
    const roll = dice(k, 3), a = dice(k, 4) * TAU;
    if (roll < 0.34) {
      // a shell: a little cone on its side, white or pink
      P.push(part(new THREE.ConeGeometry(0.14, 0.32, 6), dice(k, 5) > 0.5 ? '#fff6e8' : '#f3b3a6', { x, y: y + 0.07, z, rz: Math.PI / 2, ry: a, sy: 1 }));
    } else if (roll < 0.46) {
      // a starfish: five short arms, flat on the sand
      for (let j = 0; j < 5; j++) { const b = a + (j / 5) * TAU; P.push(part(new THREE.ConeGeometry(0.09, 0.36, 4), '#e8743a', { x: x + Math.sin(b) * 0.16, y: y + 0.05, z: z + Math.cos(b) * 0.16, rx: Math.PI / 2, ry: b, sz: 0.5 })); }
    } else if (roll < 0.8) {
      // a stone or two, low and half sunk
      const r = 0.16 + dice(k, 6) * 0.3;
      P.push(part(jitter(new THREE.IcosahedronGeometry(r, 0), r * 0.18, k), dice(k, 7) > 0.5 ? C.stone : C.stone2, { x, y: y + r * 0.2, z, sy: 0.6, ry: a }));
      if (dice(k, 8) > 0.5) P.push(part(jitter(new THREE.IcosahedronGeometry(r * 0.5, 0), r * 0.1, k + 1), C.course, { x: x + r * 1.3, y: y + r * 0.1, z: z + r * 0.4, sy: 0.6 }));
    } else if (roll < 0.9) {
      // driftwood: a bleached log lying where the sea left it, with the stub of a branch
      const len = 1.4 + dice(k, 9) * 1.8;
      P.push(part(new THREE.CylinderGeometry(0.09, 0.13, len, 6), '#c9bda2', { x, y: y + 0.09, z, rz: Math.PI / 2, ry: a, c2: '#a89c84', split: 0.5, soft: 0.3 }));
      P.push(part(new THREE.CylinderGeometry(0.04, 0.06, 0.45, 5), '#b8ac92', { x: x + Math.cos(a) * len * 0.2, y: y + 0.22, z: z - Math.sin(a) * len * 0.2, rx: 0.9, ry: a }));
    } else {
      // a tuft of beach grass
      for (let j = 0; j < 5; j++) P.push(part(new THREE.ConeGeometry(0.035, 0.55 + dice(k, j) * 0.3, 3), j % 2 ? '#9fb565' : '#b7c77a', { x: x + (dice(j, k) - 0.5) * 0.3, y: y + 0.26, z: z + (dice(k + j, 3) - 0.5) * 0.3, rx: (dice(j, 7) - 0.5) * 0.7, rz: (dice(j, 9) - 0.5) * 0.7 }));
    }
  }
  // the ruin: at the foot of each parapet, ferns and bits fallen off it
  L.blocks.forEach((b, n) => {
    if (b.look !== 'wall') return;
    const sx = b.x1 - b.x0, sz = b.z1 - b.z0, long = sx > sz, len = long ? sx : sz, inner = long ? 1 : (b.cx < 20 ? 1 : -1);
    for (let k = 0; k < Math.round(len / 3.2); k++) {
      const u = -len / 2 + 0.8 + dice(k, n + 21) * (len - 1.6), off = (long ? sz : sx) / 2 + 0.3 + dice(n, k + 4) * 0.35;
      const x = b.cx + (long ? u : inner * off), z = b.cz + (long ? inner * off : u);
      const tier = L.blocks.find((t) => t.tier && x > t.x0 + 0.2 && x < t.x1 - 0.2 && z > t.z0 + 0.2 && z < t.z1 - 0.2 && t.top < b.top);
      if (!tier) continue;
      if (dice(k, n) < 0.5) P.push(...fernParts(x, tier.top, z, 0.7 + dice(k, n + 2) * 0.5, n * 31 + k));
      else for (let j = 0; j < 3; j++) { const w = 0.14 + dice(j, k + n) * 0.2; P.push(part(box(w * 1.5, w, w), j % 2 ? C.stone : C.stone2, { x: x + (dice(j, n) - 0.5) * 0.8, y: tier.top + w / 2, z: z + (dice(k, j) - 0.5) * 0.5, ry: dice(j, k) * TAU })); }
    }
  });
  // the gully: ferns and stones on its banks, above the floor and out of the way
  for (let n = 6; n < pts.length - 30; n += 9) {
    const p = pts[n], f = Math.hypot(p.tx, p.tz) || 1, rx = -p.tz / f, rz = p.tx / f;
    for (const side of [-1, 1]) {
      if (dice(n, side + 2) < 0.3) continue;
      const u = side * (M.half + M.bank * (0.55 + dice(n, side + 5) * 0.9)), x = p.x + rx * u, z = p.z + rz * u, y = tumbleGround(x, z);
      if (L.blocks.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
      if (dice(n, side + 9) < 0.6) P.push(...fernParts(x, y - 0.05, z, 0.8 + dice(n, side) * 0.6, n + side));
      else { const r = 0.3 + dice(n, side + 4) * 0.4; P.push(part(jitter(new THREE.IcosahedronGeometry(r, 0), r * 0.18, n), C.stone2, { x, y: y + r * 0.2, z, sy: 0.7 })); }
    }
  }
  return P;
}
