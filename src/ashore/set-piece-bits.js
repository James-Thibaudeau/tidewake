// What the set pieces' looks are built from (set-piece-art.js, set-piece-more.js):
// their colours, the stone footing a kit stands on, beams and spars, a boat's
// lines, planks bent round a hull and a pitched roof. Each returns a part in the
// props style (props.js), ready to be merged into its kit.
import * as THREE from 'three';
import { landPart as part, jitter } from '../props.js';
import { FOOTING } from './set-pieces.js';

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cylG = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
export const lump = (r, seed, amt = 0.12) => jitter(new THREE.IcosahedronGeometry(r, 1), r * amt, seed);

// Colours, in the props' palette.
export const C = {
  footing: '#8e867a', footing2: '#6f685f',
  wash: '#efe6d2', wash2: '#cdbfa2', roof: '#8a4a32', roof2: '#6a3826', door: '#6a4a30', glass: '#3a3a48', sail: '#f3ead6', spar: '#7a5a3a',
  tower: '#e9e2d4', tower2: '#c9bfae', band: '#c4513e', band2: '#9a3a2c', rubble: '#cfc6b4', ivy: '#5f9a4a',
  stone: '#9a958c', stone2: '#77726a', moss: '#7ea35a', slab: '#8f8a80',
  bone: '#efe6cf', bone2: '#cdbf9d', socket: '#5a4e40',
  timber: '#8b6440', timber2: '#6a4a2e', shingle: '#6b5a4a', bronze: '#b8873a', bronze2: '#8a5f22', rope: '#cdb68a',
  rock: '#6f6a66', rock2: '#55504d', water: '#7fd3d6', water2: '#5bb8c4', steam: '#f4f6f8',
  basalt: '#4d4648', basalt2: '#3a3436', cap: '#635a5c',
  shell: '#e8cdd6', shell2: '#a77f95', mantle: '#6fbfb4', pearl: '#fbf3ee',
  silk: '#d65a45', silk2: '#f1e3c2', wicker: '#b98a4e', wicker2: '#8a6234', sack: '#a8926a',
  thatch: '#d0a95a', thatch2: '#a37c3a', soil: '#5a4230', leaf: '#6fae4c', leaf2: '#4c8a3c', cloth: '#5f7fa8', straw: '#e3c474',
  iron: '#43474f', iron2: '#2f3239', bore: '#0f1013',
  bark: '#7a5a42', bark2: '#5a4030', hull: '#c9473a', hull2: '#f0e6d0', plank: '#a9784a',
  cliff: '#8b867c', cliff2: '#69645c', foam: '#f2fbfb', fall: '#a9e0e6', shrineRoof: '#3f8f86', shrineRoof2: '#2f6f69', gilt: '#e2b04a', gilt2: '#b07f2c', flame: '#ffd98a',
  ice: '#cfeaf4', ice2: '#93c4dc', frost: '#f3fbff', wreck: '#7d6552', wreck2: '#574538', skin: '#e9c9a6', gown: '#5f8fb0', gown2: '#466f8d', hair: '#c98a3c',
  slate: '#5b6673', slate2: '#444d58', blue: '#3f6f9f', lamp: '#ffe9a8', flagRed: '#d2483a', flagBlue: '#2f62a0', flagYellow: '#f0c23c',
  sand: '#f0dcae', sand2: '#d9bd86', egg: '#fbf6ea', turtle: '#6f8f4a', turtle2: '#4d6a34', turtleSkin: '#a7b56e', drift: '#b9a78c', drift2: '#8f7d64',
  fresh: '#d9ab6a', fresh2: '#b9874a', fresh3: '#c8985a', tar: '#2c2622',
};

/** The footing: a skirt of rough stone from just under the ground down into it, `r` wide. */
export function footing(r, P) {
  P.push(part(jitter(cylG(r, r * 1.08, FOOTING + 0.15, 12), 0.05, 3), C.footing, { y: -FOOTING / 2 + 0.05, c2: C.footing2, split: 0.6 }));
}

/** A beam from a to b ([x, y, z] each): square, `w` thick, or round where `r2` is given (`w` its radius at a, `r2` at b). */
const UP = new THREE.Vector3(0, 1, 0);
export function beam(a, b, w, color, r2 = 0, t = {}) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), len = D.length();
  const g = r2 ? cylG(r2, w, len, t.n || 7) : box(w, len, w);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.normalize()));
  return part(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color, { c2: t.c2, split: t.split, surf: t.surf, along: t.along });
}

/** A rowboat's lines: a round shape of radius 1 drawn out to a bow and a stern (along x), its ends swept up. */
export function boatLines(g, L, W, H) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.min(1, Math.abs(x));
    p.setXYZ(i, x * L, y * H + 0.3 * e * e * H, z * W * (1 - 0.3 * e * e));
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A plank bent along a surface: `at(u, v)` → [x, y, z] is the surface, the plank runs from u0 to u1 (n steps) between
 * v0 and v1, and is `th` thick towards `into` ([x, y, z]: a middle line to be thick towards, or a function of u).
 */
export function strake(at, u0, u1, v0, v1, n, th, into, color, t = {}) {
  const rings = [], V = (a) => new THREE.Vector3(...a);
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n, lo = V(at(u, v0)), hi = V(at(u, v1)), mid = V(into(u));
    const back = (p) => p.clone().add(mid.clone().sub(p).setY(0).clampLength(0, th));
    rings.push([lo, hi, back(hi), back(lo)]);
  }
  const pos = [], tri = (a, b, c) => pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const A = rings[i], B = rings[i + 1], m = (k + 1) % 4; if (t.flip) quad(A[k], A[m], B[m], B[k]); else quad(A[k], B[k], B[m], A[m]); }
  const [E, F] = [rings[0], rings[n]];
  if (t.flip) { quad(E[3], E[2], E[1], E[0]); quad(...F); } else { quad(...E); quad(F[3], F[2], F[1], F[0]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return part(g, color, t);
}

/** A pitched roof's solid: w long (its ridge along x), h high, d deep, its foot at y = 0. */
export function pitched(w, h, d) {
  const g = box(w, h, d).translate(0, h / 2, 0).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setZ(i, 0);
  g.computeVertexNormals();
  return g;
}
