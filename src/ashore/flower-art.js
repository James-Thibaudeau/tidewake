// The pressed-flower book's flowers ashore (flowers.js says which grows where):
// twelve little low-poly plants, each built from its `look`, on the shared toon
// material with a thin ink outline. The blooms are a second mesh, unlit, so at
// night they keep their colour and glow faintly, like the moonflowers, with a
// soft halo over them: you find one with your lantern. By day it sways a little.
// buildFlower(kind) → { group, update(time, night), pluck(k), dispose() };
// pluck(k): 0 growing … 1 picked (the bloom lifts out of the ground and is gone).
import * as THREE from 'three';
import { landPart as part, merge, propMaterial } from '../props.js';
import { madeOf } from '../render/surface-geo.js';
import { outlineMaterial } from '../toon.js';
import { glowTexture } from '../world.js';
import { FLOWERS } from './flowers.js';
import { TAU, clamp } from '../util.js';

const ICO = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const CYL = (r0, r1, h, n = 5) => new THREE.CylinderGeometry(r0, r1, h, n);
const CONE = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n);
const SPH = (r) => new THREE.SphereGeometry(r, 7, 5);
// (the props' ink is 3.5 cm wide, more than a floret: a flower's is a fine line)
const INK = outlineMaterial(0.007);

/** A stem from the ground to (x, y, z), leaning that way. */
function stem(x, y, z, color, r = 0.012) {
  const len = Math.hypot(x, y, z), g = CYL(r * 0.8, r, len, 4);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize());
  g.applyQuaternion(q);
  return part(g, color);
}

/** A rosette of `n` leaves round the foot, `len` long. */
function leaves(F, n, len, o = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (o.turn || 0);
    out.push(part(SPH(0.5), F.leaf, { x: Math.cos(a) * len * 0.45, y: o.y ?? 0.03, z: Math.sin(a) * len * 0.45, sx: len * (o.thin ? 0.9 : 1), sy: 0.08, sz: len * (o.thin ? 0.12 : 0.36), ry: -a, rz: o.up ?? 0.25 }));
  }
  return out;
}

/** A flat star of `n` petals round (x, y, z), facing up (tilt: how far they cup upwards). */
function star(out, F, x, y, z, n, r, tilt = 0.2, color = F.petal) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    out.push(part(SPH(1), color, { x: x + Math.cos(a) * r * 0.55, y: y + r * 0.12 * tilt, z: z + Math.sin(a) * r * 0.55, sx: r * 0.6, sy: r * 0.08, sz: r * 0.3, ry: -a, rz: tilt }));
  }
}

// Each look: [plant parts (lit, outlined), bloom parts (unlit, glowing)], about 0.5 m tall, its foot at the origin.
const LOOKS = {
  // sea thrift: round pink heads on bare stalks over a cushion of grass-thin leaves
  pompom(F) {
    const P = leaves(F, 9, 0.2, { thin: true, up: 0.5 }), B = [];
    for (const [x, y, z] of [[0, 0.42, 0], [0.09, 0.36, 0.05], [-0.07, 0.33, -0.07], [-0.03, 0.38, 0.09]]) {
      P.push(stem(x, y, z, F.leaf));
      B.push(part(ICO(0.065, 1), F.petal, { x, y: y + 0.03, z }));
      B.push(part(ICO(0.022), F.heart, { x: x + 0.03, y: y + 0.07, z: z + 0.02 }));
    }
    return [P, B];
  },
  // sea campion: white five-petalled flowers nodding over swollen pinkish cups
  star(F) {
    const P = leaves(F, 6, 0.16), B = [];
    for (const [x, y, z] of [[0, 0.38, 0], [0.12, 0.3, 0.04], [-0.1, 0.27, -0.06]]) {
      P.push(stem(x, y - 0.06, z, F.leaf));
      P.push(part(SPH(0.04), F.calyx, { x, y: y - 0.04, z, sy: 1.4 }));
      star(B, F, x, y, z, 5, 0.12, 0.15);
      B.push(part(ICO(0.02), F.heart, { x, y: y + 0.015, z }));
    }
    return [P, B];
  },
  // hibiscus: one big red trumpet with a yellow stamen, on a little leafy bush
  trumpet(F) {
    const P = [...leaves(F, 7, 0.26, { up: 0.5, y: 0.12 }), ...leaves(F, 5, 0.2, { up: 0.7, y: 0.22, turn: 0.5 })], B = [];
    P.push(stem(0.02, 0.3, 0.02, F.leaf, 0.018));
    const y = 0.34;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      B.push(part(SPH(1), F.petal, { x: Math.cos(a) * 0.08, y: y + 0.05, z: Math.sin(a) * 0.08, sx: 0.11, sy: 0.025, sz: 0.085, ry: -a, rz: 0.75 }));
    }
    B.push(part(CYL(0.008, 0.01, 0.16, 4), F.heart, { y: y + 0.12, rz: 0.25 }));
    B.push(part(ICO(0.022), F.heart, { x: 0.02, y: y + 0.2 }));
    return [P, B];
  },
  // fireweed: a tall stalk, magenta flowers up its top, buds at the tip
  spike(F) {
    const P = [stem(0.02, 0.62, 0, F.leaf, 0.016)], B = [];
    for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 0.1 + i * 0.07; P.push(part(SPH(1), F.leaf, { x: Math.cos(a) * 0.06, y, z: Math.sin(a) * 0.06, sx: 0.1, sy: 0.012, sz: 0.025, ry: -a, rz: 0.4 })); }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.2, y = 0.4 + i * 0.03, r = 0.06 * (1 - i / 11);
      B.push(part(ICO(i > 6 ? 0.018 : 0.03), i > 6 ? F.heart : F.petal, { x: 0.02 + Math.cos(a) * r, y, z: Math.sin(a) * r }));
    }
    return [P, B];
  },
  // arctic poppy: yellow cups on hairy stalks, turned up to the sun
  cup(F) {
    const P = leaves(F, 6, 0.14, { up: 0.4 }), B = [];
    for (const [x, y, z] of [[0, 0.34, 0], [0.08, 0.27, -0.05], [-0.08, 0.24, 0.05]]) {
      P.push(stem(x, y, z, F.leaf));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + x;
        B.push(part(SPH(1), F.petal, { x: x + Math.cos(a) * 0.035, y: y + 0.03, z: z + Math.sin(a) * 0.035, sx: 0.055, sy: 0.012, sz: 0.05, ry: -a, rz: 1.0 }));
      }
      B.push(part(ICO(0.018), F.heart, { x, y: y + 0.02, z }));
    }
    return [P, B];
  },
  // forget-me-nots: a spray of tiny blue flowers with yellow eyes
  spray(F) {
    const P = leaves(F, 7, 0.14, { up: 0.3 }), B = [];
    const tops = [[0, 0.3, 0], [0.09, 0.25, 0.06], [-0.08, 0.27, -0.04], [0.04, 0.22, -0.1], [-0.05, 0.2, 0.1]];
    for (const [x, y, z] of tops) {
      P.push(stem(x, y, z, F.leaf, 0.009));
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + x * 9, fx = x + Math.cos(a) * 0.04, fz = z + Math.sin(a) * 0.04, fy = y + 0.01 * k;
        star(B, F, fx, fy, fz, 5, 0.04, 0.1);
        B.push(part(ICO(0.008), F.heart, { x: fx, y: fy + 0.006, z: fz }));
      }
    }
    return [P, B];
  },
  // rock samphire: fleshy blue-green fingers, flat heads of tiny yellow-green flowers
  umbel(F) {
    const P = [], B = [];
    for (let i = 0; i < 8; i++) { const a = i * 0.8, l = 0.14 + (i % 3) * 0.04; P.push(part(CYL(0.012, 0.014, l, 4), F.leaf, { x: Math.cos(a) * 0.05, y: l / 2, z: Math.sin(a) * 0.05, rx: Math.sin(a) * 0.6, rz: -Math.cos(a) * 0.6 })); }
    for (const [x, y, z] of [[0, 0.32, 0], [0.08, 0.26, 0.06]]) {
      P.push(stem(x, y, z, F.leaf));
      for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.02 + (k % 3) * 0.025; B.push(part(ICO(0.016), k % 2 ? F.petal : F.heart, { x: x + Math.cos(a) * r, y: y + 0.01, z: z + Math.sin(a) * r })); }
    }
    return [P, B];
  },
  // a water lily: a round pad with a notch, a pointed pale-pink star with a gold heart
  lily(F) {
    const P = [part(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 12, 1, false, 0.3, TAU - 0.3), F.leaf, { y: 0.01 }), part(CYL(0.13, 0.13, 0.015, 10), F.leaf, { x: -0.3, y: 0.008, z: 0.12 })], B = [];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + ring * 0.4;
      B.push(part(SPH(1), F.petal, { x: Math.cos(a) * (0.06 - ring * 0.02), y: 0.06 + ring * 0.02, z: Math.sin(a) * (0.06 - ring * 0.02), sx: 0.08, sy: 0.018, sz: 0.035, ry: -a, rz: 0.5 + ring * 0.4 }));
    }
    B.push(part(ICO(0.03, 1), F.heart, { y: 0.08 }));
    return [P, B];
  },
  // mountain heather: a low woody shrub hung with little mauve bells
  bells(F) {
    const P = [], B = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12, y = 0.22 + (i % 3) * 0.05;
      P.push(stem(x, y, z, '#6a4a32', 0.01));
      P.push(part(SPH(1), F.leaf, { x: x * 0.4, y: y * 0.4, z: z * 0.4, sx: 0.045, sy: 0.08, sz: 0.045 }));
      // (the bells hang from the upper half of the stem, clear of the leaves)
      for (let k = 0; k < 5; k++) { const t = 0.56 + k * 0.11; B.push(part(CONE(0.022, 0.034, 6), k % 2 ? F.petal : F.heart, { x: x * t, y: y * t - 0.018, z: z * t, rx: Math.PI })); }
    }
    return [P, B];
  },
  // purple saxifrage: a tight cushion on the rock, starred all over with purple
  cushion(F) {
    const P = [part(ICO(0.16, 1), F.leaf, { y: 0.02, sy: 0.45 }), part(ICO(0.1, 1), F.leaf, { x: 0.13, y: 0.01, z: 0.06, sy: 0.45 })], B = [];
    for (let i = 0; i < 12; i++) {
      // (on the big cushion, or the small one beside it: each star sits on the surface over where it is)
      const small = i > 8, R = small ? 0.1 : 0.16, a = i * 2.4, r = small ? 0.02 + (i % 3) * 0.025 : 0.03 + (i % 4) * 0.035;
      const x = Math.cos(a) * r + (small ? 0.13 : 0), z = Math.sin(a) * r + (small ? 0.06 : 0);
      const y = (small ? 0.01 : 0.02) + R * 0.45 * Math.sqrt(Math.max(0, 1 - (r / R) ** 2)) + 0.006;
      star(B, F, x, y, z, 5, 0.045, 0.15);
      B.push(part(ICO(0.01), F.heart, { x, y: y + 0.006, z }));
    }
    return [P, B];
  },
  // rowan blossom, the russet isles': a sapling of three woody shoots, each with a flat head of small cream-white
  // flowers over leaves gone russet, their leaflets in pairs down the stalk and one at the tip
  rowan(F) {
    const P = [], B = [], wood = '#6b4a3a';
    const heads = [[0.01, 0.46, 0, 0.1], [0.16, 0.34, 0.07, 0.08], [-0.13, 0.37, -0.08, 0.085]];
    P.push(stem(0.01, 0.42, 0, wood, 0.017));
    for (const [x, y, z, r] of heads) {
      if (r < 0.1) { const s = stem(x, y - 0.16, z, wood, 0.011); s.translate(0.004, 0.13, 0); P.push(s); }
      // the head: round white flowers packed close in a low dome, a cream eye in every other one
      for (let k = 0; k < 13; k++) {
        const ring = k ? (k < 6 ? 1 : 2) : 0, a = k * (ring === 1 ? TAU / 5 : TAU / 7) + x * 7, d = r * [0, 0.5, 0.95][ring];
        const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, fy = y + r * [0.34, 0.24, 0][ring];
        B.push(part(ICO(r * 0.31, 1), F.petal, { x: fx, y: fy, z: fz, sy: 0.75 }));
        if (k % 2 === 0) B.push(part(ICO(r * 0.1), F.heart, { x: fx + Math.cos(a) * r * 0.1, y: fy + r * 0.2, z: fz + Math.sin(a) * r * 0.1 }));
      }
    }
    // the leaves: a stalk out and a little up, four pairs of leaflets along it and one at its end
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + 0.5, y = 0.12 + i * 0.035, len = 0.25 - i * 0.012, c = Math.cos(a), s = Math.sin(a);
      const at = (t) => [c * len * t, y + len * (0.42 * t - 0.3 * t * t), s * len * t];
      for (let k = 1; k <= 4; k++) for (const side of [-1, 1]) {
        const [lx, ly, lz] = at(0.2 + k * 0.17), w = 0.036;
        P.push(part(SPH(1), F.leaf, { x: lx - s * side * w, y: ly - 0.004, z: lz + c * side * w, sx: 0.016, sy: 0.007, sz: 0.038, ry: -a, rx: side * 0.3 }));
      }
      const [tx, ty, tz] = at(1);
      P.push(part(SPH(1), F.leaf, { x: tx, y: ty, z: tz, sx: 0.036, sy: 0.005, sz: 0.013, ry: -a }));
      const [mx, my, mz] = at(0.9), st = stem(mx, my - y, mz, F.leaf, 0.005);
      st.translate(0, y, 0);
      P.push(st);
    }
    return [P, B];
  },
  // a moonflower: a white trumpet opening to the sky
  moon(F) {
    const P = [...leaves(F, 5, 0.22, { up: 0.4, y: 0.06 }), stem(0.04, 0.3, 0, F.leaf, 0.014)], B = [];
    B.push(part(CONE(0.11, 0.14, 10), F.petal, { x: 0.04, y: 0.36, rx: Math.PI }));
    B.push(part(CYL(0.11, 0.11, 0.008, 10), F.heart, { x: 0.04, y: 0.43 }));
    return [P, B];
  },
};
export const FLOWER_LOOKS = Object.keys(LOOKS);

const cache = {};
/** The geometry of one kind: { plant, bloom, top } (made once; top: where its glow hangs). */
function geometryOf(kind) {
  if (cache[kind]) return cache[kind];
  const F = FLOWERS[kind], [P, B] = LOOKS[F.look](F);
  for (const g of P) if (!g.attributes.aSurf) madeOf(g, 'leaf', 1); // (its wood says so itself; the blooms are lit by themselves)
  const plant = merge(P), bloom = merge(B);
  bloom.computeBoundingBox();
  return (cache[kind] = { plant, bloom, top: bloom.boundingBox.max.y });
}

/**
 * One flower, to stand on an island's level. Its group's origin is the ground
 * at its foot; it is drawn a little larger than life (scale), so you can spot it.
 */
export function buildFlower(kind, { scale = 1.25, glowMap = glowTexture() } = {}) {
  const G = geometryOf(kind);
  const group = new THREE.Group();
  group.name = `flower:${kind}`;
  const sway = new THREE.Group();
  sway.scale.setScalar(scale);
  group.add(sway);
  const plant = new THREE.Mesh(G.plant, propMaterial), ink = new THREE.Mesh(G.plant, INK);
  const bloomMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const bloom = new THREE.Mesh(G.bloom, bloomMat), bloomInk = new THREE.Mesh(G.bloom, INK);
  for (const m of [plant, ink, bloom, bloomInk]) m.userData.shared = true;   // (the geometry is kept for the next island)
  sway.add(plant, ink, bloom, bloomInk);
  // a soft halo over the blooms, after dusk (and a hint of one in the shade of the day)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: new THREE.Color(FLOWERS[kind].petal).lerp(new THREE.Color('#ffffff'), 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = G.top * scale * 0.9;
  halo.scale.setScalar(1.6 * scale);
  group.add(halo);
  const phase = (kind.length * 1.7) % TAU;
  let picked = 0;

  function update(time, night) {
    const n = clamp((night - 0.25) / 0.5, 0, 1);
    sway.rotation.z = Math.sin(time * 1.3 + phase) * 0.05;
    sway.rotation.x = Math.sin(time * 0.9 + phase * 2) * 0.035;
    // unlit blooms: their own colour by day as by night, and a little brighter after dark
    bloomMat.color.setScalar(0.92 + 0.25 * n);
    halo.material.opacity = (0.06 + 0.5 * n) * (0.85 + 0.15 * Math.sin(time * 1.1 + phase)) * (1 - picked);
    halo.visible = halo.material.opacity > 0.01;
  }
  /** k: 0 growing … 1 gone. The bloom comes up out of the plant with the hand, then the plant is gone too. */
  function pluck(k) {
    picked = clamp(k, 0, 1);
    bloom.position.y = bloomInk.position.y = picked * 0.12;
    group.visible = picked < 1;
  }
  update(0, 0);
  return { group, update, pluck, dispose() { bloomMat.dispose(); halo.material.dispose(); } };
}
