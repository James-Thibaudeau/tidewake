// How set pieces look (Phase 18.4; their rules are set-pieces.js): each kit
// in the props style, one merged vertex-coloured mesh and its ink line, built
// to the same numbers as the solids you bump into. Its +z is its front, and
// y = 0 is its foot: its footing goes FOOTING m on down into the ground, so it
// stands on a slope. What moves is a mesh of its own: the windmill's sails,
// the bell, the hot spring's steam.
//
// buildSetPiece(kind, { scale, seed }) → { group, update(dt, t), dispose() }:
// ashore at scale 1 (levelgen.js), at sea a small model on the island's high
// ground (world.js, scaled up so it reads from the deck), and in the gallery.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, jitter, propMaterial, thinOutline } from '../props.js';
import { TAU } from '../util.js';
import { SET_PIECES, FOOTING, ORGAN, RIBS, RIB_SPAN, RIM } from './set-pieces.js';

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
};

/** The footing: a skirt of rough stone from just under the ground down into it, `r` wide. */
function footing(r, P) {
  P.push(part(jitter(cylG(r, r * 1.08, FOOTING + 0.15, 12), 0.05, 3), C.footing, { y: -FOOTING / 2 + 0.05, c2: C.footing2, split: 0.6 }));
}

// --------------------------------------------------------------------- kits
// Each returns { body: [geometry], moving: [{ parts: [geometry], pivot: [x, y, z], spin|sway|rise }] }.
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
function steamPuffs(spots, group, own) {
  const geo = new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshLambertMaterial({ color: C.steam, transparent: true, opacity: 0.42, depthWrite: false });
  own.push(geo, mat);
  const puffs = spots.map(([x, y, z], k) => {
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 2;
    group.add(m);
    return { m, x, y, z, off: (k / spots.length) * PUFF.life };
  });
  return {
    update(t) {
      for (const p of puffs) {
        const k = ((t + p.off) % PUFF.life) / PUFF.life, swell = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.6);
        p.m.position.set(p.x + Math.sin(k * 3 + p.off) * PUFF.drift * k, p.y + k * PUFF.rise, p.z + k * PUFF.drift * 0.5);
        p.m.scale.setScalar(Math.max(0.001, PUFF.size * (1 + k * PUFF.grow) * swell));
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
  const { body, moving, steam = [] } = K(), own = [], group = new THREE.Group();
  group.name = `piece:${kind}`;
  group.add(meshOf(body, own));
  const movers = moving.map((m) => {
    const pivot = new THREE.Group();
    pivot.position.set(...m.pivot);
    pivot.add(meshOf(m.parts, own));
    group.add(pivot);
    return { ...m, pivot };
  });
  const puffs = steam.length ? steamPuffs(steam, group, own) : null;
  group.scale.setScalar(opts.scale || 1);
  const phase = ((opts.seed | 0) % 97) * 0.13;
  return {
    group,
    update(dt, t) {
      for (const m of movers) {
        if (m.spin) m.pivot.rotation.z = -(t + phase) * m.spin;
        if (m.sway) m.pivot.rotation.x = Math.sin((t + phase) * 1.3) * m.sway;
      }
      puffs?.update(t + phase);
    },
    dispose() { group.removeFromParent(); for (const g of own) g.dispose(); },
  };
}
