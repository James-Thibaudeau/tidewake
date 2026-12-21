// How set pieces look (Phase 18.4; their rules are set-pieces.js): each kit
// in the props style, one merged vertex-coloured mesh and its ink line, built
// to the same numbers as the solids you bump into. Its +z is its front, and
// y = 0 is its foot: its footing goes FOOTING m on down into the ground, so it
// stands on a slope. What moves is a mesh of its own: the windmill's sails,
// the bell, a pennant, the hot spring's steam and the hermit's smoke.
//
// buildSetPiece(kind, { scale, seed }) → { group, update(dt, t), dispose() }:
// ashore at scale 1 (levelgen.js), at sea a small model on the island's high
// ground (world.js, scaled up so it reads from the deck), and in the gallery.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, jitter, propMaterial, thinOutline } from '../props.js';
import { TAU } from '../util.js';
import { SET_PIECES, FOOTING, ORGAN, RIBS, RIB_SPAN, RIM, FORT, LEGS, BED } from './set-pieces.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylG = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
const lump = (r, seed, amt = 0.12) => jitter(new THREE.IcosahedronGeometry(r, 1), r * amt, seed);

// Colours, in the props' palette.
const C = {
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
};

/** The footing: a skirt of rough stone from just under the ground down into it, `r` wide. */
function footing(r, P) {
  P.push(part(jitter(cylG(r, r * 1.08, FOOTING + 0.15, 12), 0.05, 3), C.footing, { y: -FOOTING / 2 + 0.05, c2: C.footing2, split: 0.6 }));
}

/** A beam from a to b ([x, y, z] each): square, `w` thick, or round where `r2` is given (`w` its radius at a, `r2` at b). */
const UP = new THREE.Vector3(0, 1, 0);
function beam(a, b, w, color, r2 = 0, t = {}) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), len = D.length();
  const g = r2 ? cylG(r2, w, len, t.n || 7) : box(w, len, w);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.normalize()));
  return part(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color, { c2: t.c2, split: t.split });
}

/** A rowboat's lines: a round shape of radius 1 drawn out to a bow and a stern (along x), its ends swept up. */
function boatLines(g, L, W, H) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.min(1, Math.abs(x));
    p.setXYZ(i, x * L, y * H + 0.3 * e * e * H, z * W * (1 - 0.3 * e * e));
  }
  g.computeVertexNormals();
  return g;
}

// --------------------------------------------------------------------- kits
// Each returns { body: [geometry], moving: [{ parts: [geometry], pivot: [x, y, z], spin|sway|wave }],
// steam: [[x, y, z]] and puff: what is not as PUFF has it }.
const KITS = {
  windmill() {
    const P = [], sails = [];
    footing(1.6, P);
    P.push(part(cylG(1.05, 1.45, 5.5, 12), C.wash, { y: 0.1 + 2.75, c2: C.wash2, split: 0.18 }));
    P.push(part(new THREE.ConeGeometry(1.4, 1.7, 12), C.roof, { y: 5.6 + 0.85, c2: C.roof2, split: 0.3 }));
    P.push(part(box(0.75, 1.35, 0.14), C.door, { y: 0.78, z: 1.4 }));
    P.push(part(box(0.5, 0.6, 0.12), C.glass, { y: 3.3, z: 1.2 }));
    P.push(part(box(0.45, 0.5, 0.12), C.glass, { y: 2.3, x: 1.25, ry: Math.PI / 2 }));
    P.push(part(box(0.9, 0.5, 0.9), C.roof2, { y: 5.15, z: 0.95 }));   // (the head the sails turn on)
    // the sails, round their hub at (0, 5.3, 1.45): four arms, a cloth on each
    sails.push(part(cylG(0.22, 0.22, 0.5, 8), C.spar, { rx: Math.PI / 2 }));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4, cx = Math.cos(a), cy = Math.sin(a);
      sails.push(part(box(0.14, 3.25, 0.12), C.spar, { x: cx * 1.62, y: cy * 1.62, rz: a - Math.PI / 2, z: 0.1 }));
      sails.push(part(box(0.72, 2.35, 0.05), C.sail, { x: cx * 1.95 - cy * 0.4, y: cy * 1.95 + cx * 0.4, rz: a - Math.PI / 2, z: 0.16 }));
    }
    return { body: P, moving: [{ parts: sails, pivot: [0, 5.3, 1.55], spin: 0.55 }] };
  },

  lighthouse() {
    const P = [];
    footing(1.75, P);
    P.push(part(cylG(1.32, 1.52, 2.6, 12), C.tower, { y: 0.1 + 1.3, c2: C.tower2, split: 0.2 }));
    P.push(part(cylG(1.22, 1.32, 1.3, 12), C.band, { y: 2.7 + 0.65, c2: C.band2, split: 0.3 }));
    P.push(part(cylG(1.12, 1.22, 1.9, 12), C.tower, { y: 4.0 + 0.95, c2: C.tower2, split: 0.3 }));
    // the broken top: teeth of wall round the rim, ragged
    const teeth = [0.9, 0.35, 1.25, 0.6, 0.15, 1.5, 0.8, 0.4];
    teeth.forEach((h, k) => {
      const a = (k / teeth.length) * TAU;
      P.push(part(box(0.78, h, 0.32), k % 3 ? C.tower : C.tower2, { x: Math.cos(a) * 1.0, z: Math.sin(a) * 1.0, y: 5.9 + h / 2, ry: -a + Math.PI / 2 }));
    });
    P.push(part(box(0.72, 1.45, 0.16), C.glass, { y: 0.85, z: 1.47 }));
    for (const [y, a] of [[2.0, 0.9], [4.4, -0.6], [5.3, 2.4]]) P.push(part(box(0.24, 0.55, 0.1), C.glass, { y, x: Math.sin(a) * 1.2, z: Math.cos(a) * 1.2, ry: a }));
    // ivy up one side, and fallen stones at its foot
    for (let k = 0; k < 6; k++) P.push(part(lump(0.32 + (k % 3) * 0.08, 40 + k), C.ivy, { x: -1.15 - (k % 2) * 0.05, y: 0.6 + k * 0.62, z: -0.5 + Math.sin(k) * 0.3, sx: 0.5 }));
    for (const [x, z, s, k] of [[1.55, -0.4, 0.38, 1], [1.25, -1.0, 0.3, 2], [-0.9, 1.35, 0.26, 3]]) P.push(part(jitter(box(s * 2, s * 1.4, s * 1.6), 0.05, k), C.rubble, { x, z, y: s * 0.6, ry: k }));
    return { body: P, moving: [] };
  },

  stones() {
    const P = [], S = SET_PIECES.stones.solids;
    S.slice(0, -1).forEach((s, k) => {
      const [x, z, hx, hz, h, turn] = s.box;
      P.push(part(jitter(box(hx * 2, h + FOOTING, hz * 2), 0.06, 10 + k), C.stone, { x, z, y: (h - FOOTING) / 2, ry: turn, c2: C.stone2, split: 0.35 }));
      P.push(part(lump(0.3, 20 + k, 0.2), C.moss, { x, z, y: h - 0.05, sy: 0.35, sx: hx * 3, sz: hz * 2.2, ry: turn }));
    });
    // the altar
    P.push(part(jitter(box(1.5, 0.42 + FOOTING, 0.9), 0.04, 32), C.slab, { y: (0.42 - FOOTING) / 2, c2: C.stone2, split: 0.5 }));
    return { body: P, moving: [] };
  },

  bones() {
    const P = [];
    // the spine, tail to head along +x, half sunk in the ground
    for (let x = -2.1; x <= 1.45; x += 0.32) { const s = 0.16 + 0.1 * Math.min(1, (x + 2.1) / 2); P.push(part(lump(s, Math.round(x * 10) + 60), C.bone, { x, y: s * 0.3, c2: C.bone2, split: 0.4 })); }
    // the skull, its jaw lying open in front
    P.push(part(jitter(box(1.0, 0.85, 0.9), 0.08, 71), C.bone, { x: 1.95, y: 0.3, c2: C.bone2, split: 0.35 }));
    P.push(part(box(0.22, 0.2, 0.05), C.socket, { x: 2.2, y: 0.5, z: 0.46 }));
    P.push(part(box(0.22, 0.2, 0.05), C.socket, { x: 2.2, y: 0.5, z: -0.46 }));
    P.push(part(box(1.2, 0.14, 0.16), C.bone2, { x: 2.85, y: 0.08, z: 0.32, ry: -0.35 }));
    P.push(part(box(1.2, 0.14, 0.16), C.bone2, { x: 2.85, y: 0.08, z: -0.32, ry: 0.35 }));
    // the ribs, arching over it, shorter towards the tail
    RIBS.forEach((x, k) => {
      const tall = 1.25 + k * 0.18;
      P.push(part(new THREE.TorusGeometry(RIB_SPAN, 0.11, 6, 14, Math.PI), C.bone, { x, ry: Math.PI / 2, sy: tall / RIB_SPAN, c2: C.bone2, split: 0.2 }));
      P.push(part(cylG(0.15, 0.17, FOOTING, 6), C.bone2, { x, z: RIB_SPAN, y: -FOOTING / 2 }));
      P.push(part(cylG(0.15, 0.17, FOOTING, 6), C.bone2, { x, z: -RIB_SPAN, y: -FOOTING / 2 }));
    });
    return { body: P, moving: [] };
  },

  bell() {
    const P = [], bell = [];
    P.push(part(jitter(box(2.8, 0.12 + FOOTING, 1.0), 0.03, 81), C.slab, { y: (0.12 - FOOTING) / 2, c2: C.stone2, split: 0.6 }));
    for (const s of [-1, 1]) {
      P.push(part(box(0.24, 2.95, 0.24), C.timber, { x: s * 1.05, y: 0.12 + 1.45, c2: C.timber2, split: 0.3 }));
      P.push(part(box(0.14, 1.1, 0.14), C.timber2, { x: s * 0.72, y: 2.45, rz: s * 0.7 }));   // (the braces)
      P.push(part(box(0.16, 0.9, 0.5), C.timber2, { x: s * 1.05, y: 0.45, z: 0 }));
    }
    P.push(part(box(2.7, 0.26, 0.3), C.timber, { y: 3.12, c2: C.timber2, split: 0.4 }));
    for (const s of [-1, 1]) P.push(part(box(3.0, 0.08, 0.62), C.shingle, { y: 3.42, z: s * 0.24, rx: s * 0.42 }));
    // the bell on its yoke, and its rope
    const prof = [[0.05, 0], [0.5, 0.02], [0.46, 0.12], [0.36, 0.38], [0.3, 0.62], [0.24, 0.76], [0.08, 0.82], [0.0, 0.82]].map(([r, y]) => new THREE.Vector2(r, y));
    bell.push(part(new THREE.LatheGeometry(prof, 12), C.bronze, { y: -0.95, c2: C.bronze2, split: 0.3 }));
    bell.push(part(box(0.5, 0.14, 0.14), C.timber2, { y: -0.08 }));
    bell.push(part(new THREE.SphereGeometry(0.1, 6, 4), C.bronze2, { y: -0.95 }));
    bell.push(part(cylG(0.025, 0.025, 1.0, 4), C.rope, { y: -1.45, z: 0.05 }));
    return { body: P, moving: [{ parts: bell, pivot: [0, 3.0, 0], sway: 0.08 }] };
  },

  spring() {
    const P = [], steam = [];
    RIM.h.forEach((h, k) => {
      const a = (k / RIM.n) * TAU;
      P.push(part(lump(RIM.rock, 90 + k, 0.18), k % 2 ? C.rock : C.rock2, { x: Math.cos(a) * RIM.r, z: Math.sin(a) * RIM.r, y: h * 0.5 - 0.1, sy: (h + 0.3) / (RIM.rock * 2), c2: C.rock2, split: 0.4 }));
    });
    P.push(part(cylG(RIM.r - 0.15, RIM.r - 0.3, 0.2, 18), C.water, { y: 0.1, c2: C.water2, split: 0.6 }));
    P.push(part(cylG(RIM.r + 0.3, RIM.r + 0.3, FOOTING, 14), C.rock2, { y: -FOOTING / 2 - 0.05 }));
    for (let k = 0; k < 6; k++) { const a = k * 2.4; steam.push([Math.cos(a) * 0.55, 0.3, Math.sin(a) * 0.55]); }
    return { body: P, moving: [], steam };
  },

  organ() {
    const P = [];
    ORGAN.forEach(([x, z, r, h], k) => {
      P.push(part(cylG(r, r * 1.04, h + FOOTING, 6), C.basalt, { x, z, y: (h - FOOTING) / 2, ry: k * 0.37, c2: C.basalt2, split: 0.3 }));
      P.push(part(cylG(r * 0.98, r * 0.98, 0.08, 6), C.cap, { x, z, y: h + 0.02, ry: k * 0.37, rx: (k % 3 - 1) * 0.06 }));
    });
    // broken stubs in front, and a fallen one
    for (const [x, z, r, h, k] of [[-0.9, 1.0, 0.3, 0.45, 1], [0.55, 1.15, 0.28, 0.3, 2], [1.5, 0.85, 0.26, 0.55, 3]]) P.push(part(cylG(r, r, h, 6), C.basalt2, { x, z, y: h / 2 - 0.05, ry: k }));
    P.push(part(cylG(0.3, 0.3, 1.6, 6), C.basalt2, { x: -1.7, z: 0.8, y: 0.25, rz: Math.PI / 2, ry: 0.5 }));
    return { body: P, moving: [] };
  },

  clam() {
    const P = [];
    // the lower valve, a ridged bowl in the sand, and the upper standing open at the back
    P.push(part(new THREE.SphereGeometry(1.32, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2), C.shell, { y: 0.62, sy: 0.5, z: 0.15, c2: C.shell2, split: 0.5 }));
    P.push(part(cylG(1.28, 1.28, 0.1, 14), C.mantle, { y: 0.56, z: 0.15 }));
    P.push(part(new THREE.SphereGeometry(1.3, 14, 6, 0, TAU, 0, Math.PI / 2), C.shell, { y: 0.62, z: -0.95, sy: 0.5, rx: -1.25, c2: C.shell2, split: 0.3 }));
    for (let k = -3; k <= 3; k++) P.push(part(box(0.08, 0.1, 2.5), C.shell2, { x: k * 0.34, y: 0.55 + 0.02 * Math.abs(k), z: 0.15, ry: k * 0.04, sx: 1 }));
    P.push(part(new THREE.SphereGeometry(0.3, 10, 8), C.pearl, { y: 0.88, z: 0.25 }));
    P.push(part(cylG(1.4, 1.5, FOOTING, 12), C.shell2, { y: -FOOTING / 2 + 0.25 }));
    return { body: P, moving: [] };
  },

  watchtower() {
    const P = [], flag = [], { foot, head, top } = LEGS, side = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    const at = (k, y) => { const w = foot + (head - foot) * (y / top); return [side[k % 4][0] * w, y, side[k % 4][1] * w]; };
    for (let k = 0; k < 4; k++) {
      const [x, , z] = at(k, 0);
      P.push(part(jitter(cylG(0.24, 0.3, FOOTING + 0.18, 7), 0.05, 100 + k), C.footing, { x, z, y: 0.09 - FOOTING / 2, c2: C.footing2, split: 0.6 }));
      P.push(beam(at(k, 0.05), at(k, top), 0.22, C.timber, 0, { c2: C.timber2, split: 0.3 }));
      // (the braces start over your head: you can walk through under it)
      P.push(beam(at(k, 2.15), at(k + 1, 2.15), 0.14, C.timber2));
      P.push(beam(at(k, 2.2), at(k + 1, 3.75), 0.1, C.timber2), beam(at(k + 1, 2.2), at(k, 3.75), 0.1, C.timber2));
    }
    // the platform, its rail and its roof
    P.push(part(box(2.3, 0.16, 2.3), C.timber, { y: top + 0.08, c2: C.timber2, split: 0.5 }));
    for (let k = 0; k < 4; k++) {
      const [sx, sz] = side[k], [tx, tz] = side[(k + 1) % 4], w = 1.05;
      P.push(beam([sx * w, top + 0.1, sz * w], [sx * w, top + 2.0, sz * w], 0.14, C.timber));
      for (const y of [0.45, 0.82]) P.push(beam([sx * w, top + 0.16 + y, sz * w], [tx * w, top + 0.16 + y, tz * w], 0.1, C.timber2));
    }
    P.push(part(new THREE.ConeGeometry(1.75, 1.0, 4), C.shingle, { y: top + 2.45, ry: Math.PI / 4, c2: C.timber2, split: 0.25 }));
    // what's left of its ladder, hanging from the platform out of reach
    for (const s of [-1, 1]) P.push(beam([s * 0.24, top, 1.2], [s * 0.24, 2.75 + s * 0.15, 1.26], 0.08, C.timber2));
    for (const y of [3.7, 3.35, 3.0]) P.push(part(box(0.5, 0.07, 0.07), C.timber, { y, z: 1.23, rz: y < 3.1 ? 0.3 : 0 }));
    // the pennant on its pole
    P.push(beam([0, top + 2.8, 0], [0, top + 3.75, 0], 0.08, C.spar));
    const f = new THREE.ConeGeometry(0.3, 1.15, 3);
    flag.push(part(f, C.band, { rz: -Math.PI / 2, x: 0.6, sz: 0.12, c2: C.band2, split: 0.3 }));
    return { body: P, moving: [{ parts: flag, pivot: [0, top + 3.45, 0], wave: 0.35 }] };
  },

  balloon() {
    const P = [], silk = [], lean = -1.1;
    // the silk, still holding some air: eight gores from its mouth to its crown, lying over to the side
    const prof = [[0.26, 0], [0.42, 0.35], [0.98, 1.0], [1.36, 1.7], [1.42, 2.25], [1.16, 2.8], [0.62, 3.15], [0.001, 3.25]].map(([r, y]) => new THREE.Vector2(r, y));
    for (let k = 0; k < 8; k++) silk.push(part(new THREE.LatheGeometry(prof, 2, (k / 8) * TAU, TAU / 8), k % 2 ? C.silk2 : C.silk, { rz: lean }));
    silk.push(part(cylG(0.32, 0.32, 0.2, 10), C.band2, { rz: lean }));
    silk.push(part(cylG(0.4, 0.46, 0.1, 10), C.band2, { rz: lean, x: Math.sin(-lean) * 3.2, y: Math.cos(lean) * 3.2 }));
    // the basket on its side, its ropes slack to the mouth, its sandbags spilt
    const B = [-1.75, 0.42, 0.1];
    P.push(part(cylG(0.46, 0.38, 0.72, 10), C.wicker, { x: B[0], y: B[1], z: B[2], rz: -1.25, c2: C.wicker2, split: 0.35 }));
    P.push(part(cylG(0.5, 0.5, 0.1, 10), C.wicker2, { x: B[0] + 0.33, y: B[1] + 0.11, z: B[2], rz: -1.25 }));
    P.push(part(cylG(0.4, 0.4, 0.04, 10), C.socket, { x: B[0] + 0.38, y: B[1] + 0.13, z: B[2], rz: -1.25 }));
    P.push(part(cylG(0.45, 0.45, 0.08, 10), C.wicker2, { x: B[0] - 0.04, y: B[1] - 0.01, z: B[2], rz: -1.25 }));
    for (const [y, z] of [[0.95, 0.1], [0.55, 0.5], [0.55, -0.3], [0.2, 0.1]]) P.push(beam([-1.4, y, z], [-0.92, 0.55 + (y - 0.5) * 0.5, z * 0.5], 0.04, C.rope));
    for (const [x, z, k] of [[-1.35, 0.95, 1], [-1.0, 1.15, 2], [-1.6, -0.75, 3]]) P.push(part(lump(0.2, 110 + k), C.sack, { x, z, y: 0.13, sy: 0.8 }));
    // a line from its crown to a peg, holding it down
    P.push(beam([1.95, 1.95, 0.25], [2.15, 0.2, 0.75], 0.03, C.rope), beam([2.13, -0.3, 0.68], [2.16, 0.28, 0.8], 0.1, C.timber2));
    return { body: P, moving: [{ parts: silk, pivot: [-0.95, 0.55, 0], sway: 0.025 }] };
  },

  hut() {
    const P = [], H = { x: -0.85, z: -0.45 };
    // the hut: round, rough stone, under a shaggy thatch
    P.push(part(jitter(cylG(1.05, 1.1, 1.75 + FOOTING, 12), 0.05, 120), C.rubble, { ...H, y: (1.75 - FOOTING) / 2, c2: C.stone, split: 0.5 }));
    P.push(part(jitter(new THREE.ConeGeometry(1.5, 0.95, 12), 0.08, 121), C.thatch, { ...H, y: 2.05, c2: C.thatch2, split: 0.2 }));
    P.push(part(jitter(new THREE.ConeGeometry(1.0, 1.05, 12), 0.06, 122), C.thatch, { ...H, y: 2.72, c2: C.thatch2, split: 0.2 }));
    P.push(part(box(0.66, 1.3, 0.14), C.door, { x: H.x, y: 0.67, z: H.z + 1.05 }), part(box(0.86, 0.12, 0.2), C.timber2, { x: H.x, y: 1.38, z: H.z + 1.06 }));
    P.push(part(box(0.12, 0.38, 0.38), C.glass, { x: H.x + 0.95, y: 1.05, z: H.z + 0.45, ry: -0.45 }));
    P.push(part(cylG(0.13, 0.15, 1.0, 7), C.iron, { x: H.x + 0.5, y: 2.9, z: H.z - 0.45 }), part(cylG(0.2, 0.2, 0.08, 7), C.iron2, { x: H.x + 0.5, y: 3.42, z: H.z - 0.45 }));
    // the water butt by the door
    P.push(part(cylG(0.24, 0.22, 0.62, 9), C.timber, { x: -1.75, z: 0.8, y: 0.31, c2: C.timber2, split: 0.4 }), part(cylG(0.2, 0.2, 0.03, 9), C.water2, { x: -1.75, z: 0.8, y: 0.62 }));
    // the garden: a raised bed with rows of greens, and somebody to mind the birds
    P.push(part(box(BED.hx * 2, BED.h + FOOTING, BED.hz * 2), C.timber, { x: BED.x, z: BED.z, y: (BED.h - FOOTING) / 2, c2: C.timber2, split: 0.6 }));
    P.push(part(box(BED.hx * 2 - 0.2, 0.05, BED.hz * 2 - 0.2), C.soil, { x: BED.x, z: BED.z, y: BED.h + 0.01 }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      if (i === 1 && j === 1) continue;
      P.push(part(jitter(new THREE.IcosahedronGeometry(0.17, 0), 0.04, 130 + i * 4 + j), (i + j) % 3 ? C.leaf : C.leaf2, { x: BED.x + (i - 1) * 0.46, z: BED.z - 0.8 + j * 0.53, y: BED.h + 0.12, ry: i + j }));
    }
    const S = { x: BED.x, z: -0.45 };
    P.push(part(box(0.1, 1.5, 0.1), C.timber2, { ...S, y: 0.85 }), part(box(1.15, 0.09, 0.09), C.timber2, { ...S, y: 1.25 }));
    P.push(part(box(0.44, 0.55, 0.24), C.cloth, { ...S, y: 1.06 }), part(box(0.95, 0.2, 0.18), C.cloth, { ...S, y: 1.26 }));
    P.push(part(lump(0.18, 140), C.sack, { ...S, y: 1.56 }), part(cylG(0.32, 0.34, 0.05, 9), C.straw, { ...S, y: 1.68 }), part(new THREE.ConeGeometry(0.18, 0.24, 8), C.straw, { ...S, y: 1.8 }));
    return { body: P, moving: [], steam: [0, 1, 2, 3].map(() => [H.x + 0.5, 3.45, H.z - 0.45]), puff: { size: 0.2, rise: 1.8, grow: 1.6 } };
  },

  fort() {
    const P = [], T = FORT.turret, G = FORT.gun;
    // the corner turret, its teeth all but one still standing
    P.push(part(jitter(cylG(T.r * 0.93, T.r, T.h + FOOTING, 12), 0.05, 150), C.rubble, { x: T.x, z: T.z, y: (T.h - FOOTING) / 2, c2: C.stone, split: 0.45 }));
    P.push(part(cylG(T.r * 1.06, T.r * 1.0, 0.2, 12), C.stone, { x: T.x, z: T.z, y: T.h - 0.3 }));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5; P.push(part(box(0.42, k === 1 ? 0.2 : 0.55, 0.26), C.rubble, { x: T.x + Math.cos(a) * 0.68, z: T.z + Math.sin(a) * 0.68, y: T.h + (k === 1 ? 0.08 : 0.25), ry: -a + Math.PI / 2, c2: C.stone, split: 0.3 })); }
    P.push(part(box(0.14, 0.6, 0.1), C.socket, { x: T.x + 0.12, y: 1.75, z: T.z + T.r - 0.02 }));
    // the wall, broken down towards its end
    FORT.wall.forEach(([x, hx, h], k) => {
      P.push(part(jitter(box(hx * 2, h + FOOTING, FORT.hz * 2), 0.05, 160 + k), C.rubble, { x, z: FORT.z, y: (h - FOOTING) / 2, c2: C.stone, split: 0.45 }));
    });
    for (const x of [-0.12, 0.62]) P.push(part(box(0.42, 0.5, 0.6), C.rubble, { x, z: FORT.z, y: 2.5, c2: C.stone, split: 0.3 }));
    for (const [x, y, w] of [[-0.35, 1.5, 0.34], [0.35, 0.9, 0.4], [0.85, 1.7, 0.3], [-0.2, 0.5, 0.36]]) P.push(part(box(w, 0.18, 0.06), C.stone2, { x, y, z: FORT.z + FORT.hz }));
    for (const [x, y, z, s] of [[1.45, 1.25, FORT.z, 0.3], [0.95, 2.3, FORT.z, 0.24], [T.x - 0.3, 0.3, T.z + 0.85, 0.3]]) P.push(part(lump(s, 170 + Math.round(s * 100)), C.ivy, { x, y, z, sy: 0.55 }));
    // the cannon on its carriage, still pointing out to sea, and its shot
    const c = Math.cos(G.turn), s = Math.sin(G.turn), at = (x, y, z) => ({ x: G.x + x * c + z * s, y, z: G.z - x * s + z * c, ry: G.turn });
    const bore = [[0.001, 0], [0.1, 0.02], [0.12, 0.1], [0.24, 0.16], [0.24, 0.6], [0.2, 0.66], [0.17, 1.45], [0.23, 1.5], [0.23, 1.62], [0.12, 1.62], [0.1, 1.5], [0.001, 1.5]].map(([r, y]) => new THREE.Vector2(r, y));
    P.push(part(new THREE.LatheGeometry(bore, 10).rotateX(Math.PI / 2 - 0.1).translate(0, 0.72, -0.75), C.iron, { ...at(0, 0, 0), c2: C.iron2, split: 0.4 }));
    P.push(part(cylG(0.12, 0.12, 0.02, 10).rotateX(Math.PI / 2 - 0.1).translate(0, 0.88, 0.872), C.bore, at(0, 0, 0)));
    for (const x of [-0.24, 0.24]) P.push(part(box(0.12, 0.42, 1.25), C.timber, { ...at(x, 0.45, -0.12), c2: C.timber2, split: 0.4 }));
    P.push(part(box(0.5, 0.14, 1.1), C.timber2, at(0, 0.32, -0.12)));
    for (const z of [-0.55, 0.32]) for (const x of [-0.34, 0.34]) P.push(part(cylG(0.2, 0.2, 0.1, 9).rotateZ(Math.PI / 2), C.timber2, at(x, 0.2, z)));
    for (const [x, y, z] of [[-0.89, 0.13, 0.67], [-0.61, 0.13, 0.67], [-0.75, 0.13, 0.91], [-0.75, 0.35, 0.75]]) P.push(part(new THREE.IcosahedronGeometry(0.15, 1), C.iron, { x, y, z }));
    return { body: P, moving: [] };
  },

  face() {
    const P = [];
    // the head: one tall block, narrower at the chin and the crown, sunk to its neck
    const g = new THREE.BoxGeometry(2.1, 3.4 + FOOTING, 1.5, 2, 5, 2), p = g.attributes.position, half = (3.4 + FOOTING) / 2;
    for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + half) / (half * 2), k = v > 0.85 ? 0.86 : v < 0.35 ? 0.88 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (v > 0.85 ? 0.85 : 1)); }
    P.push(part(jitter(g, 0.1, 180), C.stone, { y: (3.4 - FOOTING) / 2, c2: C.stone2, split: 0.42 }));
    // the brow over deep eyes, a long nose, a mouth that nearly smiles, a chin
    P.push(part(jitter(box(1.95, 0.4, 0.5), 0.06, 181), C.slab, { y: 2.72, z: 0.72, c2: C.stone2, split: 0.35 }));
    for (const s of [-1, 1]) {
      P.push(part(box(0.58, 0.36, 0.14), C.socket, { x: s * 0.52, y: 2.36, z: 0.72 }));
      P.push(part(box(0.5, 0.12, 0.2), C.stone, { x: s * 0.52, y: 2.24, z: 0.74 }));
      P.push(part(box(0.46, 0.09, 0.14), C.socket, { x: s * 0.22, y: 1.1, z: 0.8, rz: s * 0.16 }));
      P.push(part(jitter(box(0.24, 1.15, 0.5), 0.05, 183 + s), C.slab, { x: s * 1.08, y: 2.0, z: 0.02, c2: C.stone2, split: 0.4 }));
      P.push(part(jitter(box(0.42, 0.42, 0.3), 0.05, 186 + s), C.stone, { x: s * 0.62, y: 1.62, z: 0.68 }));   // (the cheeks)
    }
    P.push(part(jitter(cylG(0.17, 0.32, 1.15, 4), 0.03, 188), C.slab, { y: 2.05, z: 0.86, ry: Math.PI / 4, c2: C.stone2, split: 0.2 }));
    P.push(part(box(0.78, 0.14, 0.22), C.slab, { y: 0.93, z: 0.76 }), part(jitter(box(0.95, 0.45, 0.3), 0.06, 189), C.stone, { y: 0.45, z: 0.74, c2: C.stone2, split: 0.4 }));
    // moss on its crown, hanging down one side, and stones at its foot
    P.push(part(lump(0.8, 190, 0.2), C.moss, { y: 3.38, sy: 0.24, sz: 0.8, x: -0.1 }));
    for (const [x, y, z, r] of [[-0.98, 3.05, 0.2, 0.3], [-1.08, 2.7, 0.25, 0.2], [0.85, 0.12, 0.8, 0.26]]) P.push(part(lump(r, 191 + Math.round(y * 10)), C.moss, { x, y, z, sx: 0.6 }));
    for (const [x, z, r, k] of [[-1.15, 0.85, 0.24, 1], [1.2, -0.55, 0.3, 2]]) P.push(part(lump(r, 195 + k, 0.2), C.stone2, { x, z, y: r * 0.4 }));
    return { body: P, moving: [] };
  },

  rowboat() {
    const P = [], hook = [], tilt = 0.2, at = [0.1, 3.45, 0.1];
    // the tree: a thick trunk, two arms under the boat, and two that go on up behind it
    P.push(beam([0, -FOOTING, 0], [0, 2.75, -0.05], 0.54, C.bark, 0.3, { c2: C.bark2, split: 0.4, n: 9 }));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.4; P.push(beam([Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3], [Math.cos(a) * 0.85, -0.25, Math.sin(a) * 0.85], 0.17, C.bark2, 0.08, { n: 6 })); }
    P.push(beam([0, 2.5, 0], [-0.75, 3.7, 0.85], 0.2, C.bark, 0.1), beam([0, 2.5, 0], [0.85, 3.9, 0.8], 0.18, C.bark, 0.09));
    P.push(beam([0, 2.5, -0.05], [-0.95, 4.7, -0.7], 0.25, C.bark, 0.12), beam([0, 2.5, -0.05], [0.8, 4.9, -0.75], 0.23, C.bark, 0.1));
    for (const [x, y, z, r, k] of [[-1.2, 5.05, -0.75, 0.68, 1], [1.0, 5.25, -0.8, 0.78, 2], [-0.1, 5.65, -0.85, 0.7, 3], [-0.85, 3.95, 1.0, 0.3, 4], [0.98, 4.15, 0.95, 0.32, 5]]) P.push(part(lump(r, 200 + k, 0.14), C.leaf, { x, y, z, sy: 0.72, c2: C.leaf2, split: 0.3 }));
    // the boat, lodged across the fork with its bow up
    const L = 1.9, W = 0.74, H = 0.78, put = (g, color, t = {}) => P.push(part(g, color, { x: at[0], y: at[1], z: at[2], rz: tilt, ...t }));
    put(boatLines(new THREE.SphereGeometry(1, 14, 5, 0, TAU, Math.PI / 2, Math.PI / 2), L, W, H), C.hull2, { c2: C.hull, split: 0.66 });
    put(boatLines(new THREE.TorusGeometry(1, 0.06, 5, 18).rotateX(Math.PI / 2), L, W, H), C.timber2);
    put(boatLines(cylG(0.94, 0.94, 0.06, 14), L, W, H).translate(0, -0.12, 0), C.plank);
    for (const x of [-0.75, 0.45]) put(box(0.26, 0.06, 1.2).translate(x, 0, 0), C.timber);
    put(box(2.1, 0.07, 0.07).rotateY(0.25).translate(-0.1, 0.12, 0.2), C.spar);
    // the anchor still hanging from her bow
    const bow = [at[0] + Math.cos(tilt) * L * 0.98, at[1] + Math.sin(tilt) * L + 0.12, at[2]];
    hook.push(beam([0, 0, 0], [0, -0.95, 0], 0.045, C.rope), beam([0, -0.9, 0], [0, -1.5, 0], 0.08, C.iron), part(box(0.07, 0.07, 0.42), C.iron, { y: -1.02 }));
    hook.push(part(new THREE.TorusGeometry(0.26, 0.05, 5, 8, Math.PI), C.iron, { y: -1.26, rz: Math.PI }));
    return { body: P, moving: [{ parts: hook, pivot: bow, sway: 0.12 }] };
  },
};

/** Every kit has a look. */
export const PIECE_LOOKS = Object.keys(KITS);

function meshOf(parts, own) {
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  own.push(geo);
  const g = new THREE.Group(), mesh = new THREE.Mesh(geo, propMaterial), ink = new THREE.Mesh(geo, thinOutline);
  ink.userData.lod = 'outline';
  g.add(mesh, ink);
  return g;
}

// Steam: soft puffs, see-through and with no ink, each rising from its spot over the water,
// swelling, drifting and shrinking away on a beat of its own, so the spring always smokes.
const PUFF = { life: 3.2, rise: 2.6, size: 0.42, grow: 2.2, drift: 0.35 };
function steamPuffs(spots, group, own, how = PUFF) {
  const geo = new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshLambertMaterial({ color: C.steam, transparent: true, opacity: 0.42, depthWrite: false });
  own.push(geo, mat);
  const puffs = spots.map(([x, y, z], k) => {
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 2;
    group.add(m);
    return { m, x, y, z, off: (k / spots.length) * how.life };
  });
  return {
    update(t) {
      for (const p of puffs) {
        const k = ((t + p.off) % how.life) / how.life, swell = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.6);
        p.m.position.set(p.x + Math.sin(k * 3 + p.off) * how.drift * k, p.y + k * how.rise, p.z + k * how.drift * 0.5);
        p.m.scale.setScalar(Math.max(0.001, how.size * (1 + k * how.grow) * swell));
      }
    },
  };
}

/**
 * Kit `kind`, ready to stand: { group, update(dt, t), dispose() }. opts:
 * scale (1 ashore), seed (sets the moving parts' phase).
 */
export function buildSetPiece(kind, opts = {}) {
  const K = KITS[kind];
  if (!K) throw new Error(`no set piece called "${kind}"`);
  const { body, moving, steam = [], puff } = K(), own = [], group = new THREE.Group();
  group.name = `piece:${kind}`;
  group.add(meshOf(body, own));
  const movers = moving.map((m) => {
    const pivot = new THREE.Group();
    pivot.position.set(...m.pivot);
    pivot.add(meshOf(m.parts, own));
    group.add(pivot);
    return { ...m, pivot };
  });
  const puffs = steam.length ? steamPuffs(steam, group, own, { ...PUFF, ...puff }) : null;
  group.scale.setScalar(opts.scale || 1);
  const phase = ((opts.seed | 0) % 97) * 0.13;
  return {
    group,
    update(dt, t) {
      for (const m of movers) {
        if (m.spin) m.pivot.rotation.z = -(t + phase) * m.spin;
        if (m.sway) m.pivot.rotation.x = Math.sin((t + phase) * 1.3) * m.sway;
        if (m.wave) m.pivot.rotation.y = Math.sin((t + phase) * 1.7) * m.wave;
      }
      puffs?.update(t + phase);
    },
    dispose() { group.removeFromParent(); for (const g of own) g.dispose(); },
  };
}
