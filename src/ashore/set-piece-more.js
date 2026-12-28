// How six more set pieces look (the rest are set-piece-art.js, whose KITS these
// join; the rules are set-pieces.js): a waterfall shrine, a smugglers' cave, a
// ship's figurehead in the ice, a lighthouse keeper's cottage, a turtle nesting
// beach and a shipwright's half-built hull. Each is built as those are: +z its
// front, y = 0 its foot, to the same numbers as its solids, and each has one
// thing that stands up out of the trees, so it can be told from the sea.
import * as THREE from 'three';
import { landPart as part, jitter, dress } from '../props.js';
import { TAU, clamp } from '../util.js';
import { C, box, cylG, lump, beam, strake, pitched } from './set-piece-bits.js';
import { FOOTING, SHRINE, POOL_RIM, CAVE, BOW, COTTAGE, BEACH, HULL } from './set-pieces.js';

/** A block of ice or a sharp rock: few faces, all of them flat. */
const shard = (r, seed, amt = 0.25) => jitter(new THREE.IcosahedronGeometry(r, 0), r * amt, seed);
/** A chain of beams through the points, each `w` thick (round where `n` is given). */
const chain = (pts, w, color, t = {}) => pts.slice(1).map((p, i) => beam(pts[i], p, w, color, t.n ? w : 0, t));

export const MORE_KITS = {
  shrine() {
    const P = [], water = [], R = SHRINE.rock, F = SHRINE.fall, Q = SHRINE.pool, H = SHRINE.house;
    // the rock: a tall shoulder either side of the cleft the water comes down, and the stone it comes out from under
    const block = (x, z, w, h, d, k, color = C.cliff) => P.push(part(jitter(new THREE.BoxGeometry(w, h + FOOTING, d, 2, 3, 2), 0.24, 300 + k), color, { x, z, y: (h - FOOTING) / 2, c2: C.cliff2, split: 0.4 }));
    block(-1.28, R.z + 0.05, 0.75, 2.75, 1.25, 1);
    block(0.45, R.z, 1.05, R.h, 1.25, 2);
    block(1.25, R.z - 0.05, 0.75, 2.1, 1.1, 3);
    block(F.x, R.z - 0.2, 1.1, R.h, 0.9, 4, C.cliff2);
    P.push(part(jitter(new THREE.BoxGeometry(1.35, 0.72, 0.95, 2, 1, 2), 0.1, 305), C.cliff, { x: F.x, y: F.y + 0.34, z: F.z - 0.25, c2: C.cliff2, split: 0.3 }));
    for (const [x, y, z, r, k] of [[F.x - 0.1, 3.72, -0.55, 0.62, 1], [0.6, 3.32, -1.0, 0.6, 2], [-1.35, 2.78, -0.95, 0.42, 3], [1.3, 2.12, -1.0, 0.45, 4], [0.98, 0.9, -0.42, 0.26, 5], [-1.2, 1.5, -0.32, 0.24, 6]]) P.push(part(lump(r, 310 + k, 0.2), C.moss, { x, y, z, sy: 0.34, c2: C.ivy, split: 0.4 }));
    for (const [x, y, z, l] of [[0.05, 3.1, -0.25, 0.8], [0.22, 3.05, -0.3, 0.5], [-1.02, 2.9, -0.28, 0.65]]) P.push(part(box(0.09, l, 0.06), C.ivy, { x, y: y - l / 2, z }));
    // (and round the back, where few look: a creeper and a stone or two come down)
    for (const [x, y, l, w] of [[0.3, 3.2, 1.5, 0.3], [0.62, 3.15, 0.9, 0.24], [-0.6, 3.1, 0.7, 0.26], [1.2, 2.0, 0.8, 0.28]]) P.push(part(jitter(new THREE.BoxGeometry(w, l, 0.12, 1, 3, 1), 0.08, 350 + Math.round(x * 10)), C.ivy, { x, y: y - l / 2, z: R.z - 0.66, c2: C.moss, split: 0.6 }));
    for (const [x, z, r] of [[-0.9, -1.75, 0.26], [0.75, -1.8, 0.2]]) P.push(part(lump(r, 356, 0.2), C.cliff, { x, z, y: r * 0.4, c2: C.cliff2, split: 0.4 }));
    // the fall: a pale sheet, and foam running down the front of it into the pool
    P.push(part(box(F.wide, F.y - 0.2, 0.1), C.fall, { x: F.x, y: (F.y + 0.2) / 2, z: F.z - 0.08, c2: C.water, split: 0.35 }));
    const gap = 0.6;
    for (let k = -1; k < 5; k++) for (const [x, w, l, off] of [[-0.28, 0.1, 0.42, 0], [-0.08, 0.07, 0.3, 0.22], [0.1, 0.12, 0.46, 0.1], [0.3, 0.07, 0.34, 0.36]]) water.push(part(box(w, l, 0.05), C.foam, { x, y: -k * gap - off - l / 2, z: 0 }));
    // the pool, its rim of stones, and the white water at the fall's foot
    P.push(part(cylG(Q.r - 0.06, Q.r - 0.14, Q.h - 0.08 + FOOTING, 16), C.water, { x: Q.x, z: Q.z, y: (Q.h - 0.08 - FOOTING) / 2, c2: C.cliff2, split: 0.9, soft: 0.02 }));
    POOL_RIM.forEach(([x, z, r], k) => P.push(part(lump(r * 1.15, 320 + k, 0.2), k % 2 ? C.cliff : C.stone, { x, z, y: 0.24, sy: 1.35, c2: C.cliff2, split: 0.35 })));
    for (const [x, z, r] of [[-0.3, 0.12, 0.2], [0, 0.2, 0.24], [0.28, 0.12, 0.18]]) P.push(part(lump(r, 335 + Math.round(x * 10)), C.foam, { x: Q.x + x, z: z - 0.05, y: Q.h - 0.08, sy: 0.45 }));
    // the shrine: a stone table under a little upturned roof on four posts, a gilt bell-shape in it and a light before it
    P.push(part(jitter(box(1.0, 0.34 + FOOTING, 0.9), 0.03, 340), C.slab, { ...H, y: (0.34 - FOOTING) / 2, c2: C.stone2, split: 0.6 }));
    P.push(part(box(0.72, 0.3, 0.6), C.stone, { ...H, y: 0.48, c2: C.stone2, split: 0.3 }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(part(box(0.09, 1.05, 0.09), C.band, { x: H.x + sx * 0.3, z: H.z + sz * 0.24, y: 1.1, c2: C.band2, split: 0.2 }));
    P.push(part(box(0.86, 0.09, 0.74), C.band2, { ...H, y: 1.62 }));
    P.push(part(new THREE.ConeGeometry(0.86, 0.42, 4).rotateY(Math.PI / 4), C.shrineRoof, { ...H, y: 1.86, sz: 0.88, c2: C.shrineRoof2, split: 0.3 }));
    P.push(part(new THREE.ConeGeometry(0.4, 0.34, 4).rotateY(Math.PI / 4), C.shrineRoof, { ...H, y: 2.12, c2: C.shrineRoof2, split: 0.3 }), part(new THREE.SphereGeometry(0.09, 8, 6), C.gilt, { ...H, y: 2.33 }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(part(box(0.1, 0.16, 0.1), C.gilt2, { x: H.x + sx * 0.56, z: H.z + sz * 0.5, y: 1.74, rz: -sx * 0.4 }));
    P.push(part(cylG(0.05, 0.17, 0.42, 9), C.gilt, { ...H, y: 0.86, c2: C.gilt2, split: 0.35 }), part(new THREE.SphereGeometry(0.1, 8, 6), C.gilt, { ...H, y: 1.12 }));
    P.push(part(cylG(0.13, 0.08, 0.1, 9), C.wash, { x: H.x - 0.05, z: H.z + 0.3, y: 0.68 }));
    const glow = [part(new THREE.ConeGeometry(0.055, 0.17, 6), C.flame, { x: H.x - 0.05, z: H.z + 0.3, y: 0.82 })];
    // stepping stones up to it
    for (const [x, z, r] of [[1.05, 1.35, 0.3], [0.85, 1.95, 0.26]]) P.push(part(jitter(cylG(r, r * 1.05, 0.12 + FOOTING, 8), 0.03, 345), C.slab, { x, z, y: (0.12 - FOOTING) / 2 }));
    return { body: P, glow, moving: [{ parts: water, pivot: [F.x, F.y, F.z], fall: { gap, speed: 1.9 } }],
      steam: [[F.x - 0.3, 0.45, 0.15], [F.x, 0.45, 0.2], [F.x + 0.3, 0.45, 0.15]], puff: { life: 1.8, rise: 0.7, size: 0.24, grow: 1.2, drift: 0.2 } };
  },

  cave() {
    const P = [], load = [], M = CAVE.mouth, B = CAVE.boom;
    // the rock: a shoulder either side, a brow over the mouth, and the dark behind
    const rock = (x, y, z, r, k, sx = 1, sy = 1, sz = 1) => P.push(part(jitter(new THREE.IcosahedronGeometry(r, 1), r * 0.24, 400 + k), k % 2 ? C.rock : C.cliff2, { x, y, z, sx, sy, sz, c2: C.rock2, split: 0.42 }));
    rock(-1.42, 0.75, -0.5, 0.9, 1, 0.85, 1.75, 1.25);
    rock(1.42, 0.65, -0.55, 0.9, 2, 0.8, 1.5, 1.2);
    rock(-0.35, 2.15, -0.62, 1.05, 3, 1.35, 0.72, 1.0);
    rock(0.75, 2.05, -0.75, 0.85, 4, 1.25, 0.75, 0.95);
    rock(-1.0, 0.25, 0.42, 0.42, 5, 1.0, 1.3, 1.0);
    rock(0, 0.9, -1.35, 1.0, 6, 1.7, 1.5, 0.55);
    P.push(part(box(M * 2 + 0.5, CAVE.high + 0.2, 0.1), C.bore, { y: CAVE.high / 2 - 0.05, z: -0.42 }));
    P.push(part(cylG(1.9, 2.0, FOOTING, 12), C.rock2, { y: -FOOTING / 2 + 0.03, z: -0.3, sz: 0.85 }));
    // green in its hollows, and round the back the rope ladder they come and go by
    for (const [x, y, z, r2, k] of [[-0.9, 2.62, -0.7, 0.55, 1], [1.25, 2.5, -0.95, 0.42, 2], [-1.75, 1.6, -0.75, 0.32, 3], [1.95, 1.15, -0.4, 0.3, 4], [-0.9, 1.7, -1.6, 0.36, 5]]) P.push(part(lump(r2, 430 + k, 0.22), C.moss, { x, y, z, sy: 0.4, c2: C.ivy, split: 0.4 }));
    for (const s of [0.2, 0.62]) P.push(beam([s, 2.65, -1.2], [s, 1.7, -1.88], 0.04, C.rope), beam([s, 1.7, -1.88], [s, 0.1, -2.02], 0.04, C.rope));
    for (let k = 0; k < 6; k++) P.push(part(box(0.52, 0.06, 0.07), C.timber, { x: 0.41, y: 0.35 + k * 0.32, z: -1.99 + Math.max(0, k * 0.32 - 1.3) * 0.5 }));
    // the props that hold the brow up
    for (const s of [-1, 1]) P.push(beam([s * (M + 0.02), -0.3, 0.32], [s * (M - 0.06), 1.62, 0.3], 0.17, C.timber, 0, { c2: C.timber2, split: 0.3 }));
    P.push(part(box(M * 2 + 0.55, 0.2, 0.24), C.timber, { y: 1.68, z: 0.3, rz: 0.04, c2: C.timber2, split: 0.4 }));
    // what they've stacked in it: crates, a chest with its lid up, barrels
    const crate = (x, y, z, s, ry) => { P.push(part(box(s, s, s), C.plank, { x, y: y + s / 2, z, ry, c2: C.timber2, split: 0.12 })); for (const e of [0.08, 0.92]) P.push(part(box(s * 1.06, s * 0.13, s * 1.06), C.timber2, { x, y: y + s * e, z, ry })); };
    crate(-0.4, 0, 0.62, 0.58, 0.15); crate(-0.35, 0.58, 0.56, 0.44, -0.3);
    P.push(part(box(0.62, 0.34, 0.42), C.timber, { x: 0.36, y: 0.17, z: 0.72, ry: -0.2, c2: C.timber2, split: 0.3 }), part(box(0.64, 0.07, 0.44), C.gilt2, { x: 0.36, y: 0.3, z: 0.72, ry: -0.2 }));
    P.push(part(cylG(0.23, 0.23, 0.62, 9, 1, false).rotateZ(Math.PI / 2), C.timber, { x: 0.32, y: 0.52, z: 0.46, ry: -0.2, sy: 0.75, c2: C.timber2, split: 0.4 }));
    for (const [x, y, z, k] of [[0.22, 0.37, 0.78, 1], [0.42, 0.38, 0.72, 2], [0.52, 0.36, 0.62, 3], [0.36, 0.41, 0.66, 4]]) P.push(part(lump(0.11, 420 + k), C.gilt, { x, y, z, sy: 0.6 }));
    const barrel = (x, y, z, list, r = 0.27, h = 0.72) => { list.push(part(cylG(r * 0.84, r, h / 2, 10), C.timber, { x, y: y + h * 0.75, z }), part(cylG(r, r * 0.84, h / 2, 10), C.timber, { x, y: y + h * 0.25, z, c2: C.timber2, split: 0.3 })); for (const e of [0.2, 0.8]) list.push(part(cylG(r * 0.97, r * 0.97, h * 0.09, 10), C.iron, { x, y: y + h * e, z })); };
    barrel(1.45, 0, 0.95, P); barrel(1.12, 0, 1.3, P, 0.22, 0.56);
    P.push(part(new THREE.TorusGeometry(0.24, 0.06, 5, 12).rotateX(Math.PI / 2), C.rope, { x: -1.2, y: 0.07, z: 1.2 }), part(new THREE.TorusGeometry(0.2, 0.06, 5, 12).rotateX(Math.PI / 2), C.rope, { x: -1.2, y: 0.17, z: 1.2 }));
    // the lantern hung from the beam
    P.push(beam([0.05, 1.6, 0.34], [0.05, 1.42, 0.34], 0.03, C.iron), part(cylG(0.13, 0.13, 0.05, 6), C.iron, { x: 0.05, y: 1.41, z: 0.34 }), part(cylG(0.13, 0.13, 0.05, 6), C.iron, { x: 0.05, y: 1.14, z: 0.34 }));
    const glow = [part(cylG(0.1, 0.1, 0.23, 6), C.lamp, { x: 0.05, y: 1.275, z: 0.34 })];
    // the boom on the rock over it, a barrel swinging on its tackle
    const tip = [-0.75, 4.3, 1.15];
    P.push(beam([B.x, 1.9, B.z], [B.x - 0.04, B.top, B.z], 0.13, C.timber, 0.09, { c2: C.timber2, split: 0.3 }));
    P.push(beam([B.x, 2.95, B.z + 0.05], tip, 0.09, C.timber, 0.06), beam([B.x - 0.04, B.top - 0.1, B.z], tip, 0.025, C.rope), beam([B.x, B.top - 0.15, B.z], [1.2, 2.25, -1.0], 0.025, C.rope));
    load.push(beam([0, 0, 0], [0, -0.95, 0], 0.03, C.rope), part(box(0.14, 0.2, 0.1), C.timber2, { y: -0.12 }));
    for (const s of [-1, 1]) load.push(beam([0, -0.9, 0], [s * 0.2, -1.2, 0], 0.03, C.rope));
    barrel(0, -1.85, 0, load, 0.25, 0.66);
    // a black rag of a flag on the boom's post
    const flag = [part(box(0.72, 0.42, 0.03), C.iron2, { x: 0.38, y: -0.2 }), part(box(0.2, 0.2, 0.05), C.wash, { x: 0.36, y: -0.18 })];
    return { body: P, glow, moving: [{ parts: load, pivot: tip, sway: 0.1 }, { parts: flag, pivot: [B.x - 0.04, B.top - 0.05, B.z], wave: 0.4 }] };
  },

  figurehead() {
    const P = [], rag = [], W = BOW, tip = (g) => g.translate(0, 0, -W.aft).rotateX(-W.rake).translate(0, -0.35, W.aft);
    const S = [], stemZ = (v) => W.stem + 0.62 * v * v;
    // her bow, plank by plank, broken off short of the mast
    const at = (s) => (u, v) => [s * (0.05 + W.half * Math.pow(1 - Math.pow(u, 2.2), 0.75) * (0.3 + 0.7 * Math.pow(v, 0.6))), v * W.high + 0.3 * u * u * v, W.aft + (stemZ(v) - W.aft) * u];
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
      const u0 = [0.1, 0.0, 0.16, 0.05, 0.2, 0.02, 0.12, 0.06][(k + (s > 0 ? 3 : 0)) % 8];
      if (s > 0 && k === 5) { S.push(strake(at(s), 0.5, 1, k / 8, (k + 1) / 8, 5, 0.09, () => [0, 0, W.aft], C.wreck, { flip: true })); continue; } // (one stove in)
      S.push(strake(at(s), u0, 1, k / 8 + 0.004, (k + 1) / 8, 7, 0.09, (u) => [0, 0, W.aft + (stemZ(0.5) - W.aft) * u * 0.8], k === 6 ? C.gown2 : k % 2 ? C.wreck : C.wreck2, { flip: s > 0, surf: 'wood' }));
    }
    // her stem, her rail, the ribs showing where she broke
    S.push(...chain([0, 0.25, 0.5, 0.75, 1, 1.12].map((v) => [0, v * W.high + 0.3 * v, stemZ(v) + 0.04]), 0.2, C.wreck2));
    for (const s of [-1, 1]) {
      S.push(...chain([0.04, 0.3, 0.55, 0.8, 1].map((u) => { const [x, y, z] = at(s)(u, 1); return [x, y + 0.05, z]; }), 0.13, C.gilt2));
      for (const u of [0.05, 0.28]) S.push(...chain([0.05, 0.3, 0.6, 0.9, u < 0.1 ? 1.05 : 1.2].map((v) => { const [x, y, z] = at(s)(u, v); return [x * 0.9, y, z]; }), 0.13, C.wreck2));
    }
    S.push(part(box(W.half * 1.7, 0.08, 1.5), C.plank, { y: 2.45, z: -0.95 }));
    // the bowsprit, broken at the end, with icicles all along it
    const b0 = [0, 2.95, 0.5], b1 = [0, 3.75, 2.35], on = (k) => b0.map((v, i) => v + (b1[i] - v) * k);
    S.push(beam(b0, b1, 0.15, C.wreck, 0.1, { c2: C.wreck2, split: 0.3 }), beam(on(0.98), [0.05, 3.95, 2.52], 0.06, C.wreck, 0.01));
    // the figurehead under it: a woman leaning out over the sea, one arm out before her with a gilt star
    const her = [];
    her.push(beam([0, 0.95, 0.88], [0, 1.95, 1.32], 0.13, C.gown, 0.27, { c2: C.gown2, split: 0.4, n: 9 }), part(new THREE.TorusGeometry(0.25, 0.05, 5, 10), C.gilt, { y: 1.98, z: 1.34, rx: 1.15 }));
    her.push(beam([0, 1.95, 1.32], [0, 2.45, 1.56], 0.21, C.gown, 0.27, { n: 9 }), beam([0, 2.42, 1.54], [0, 2.62, 1.64], 0.1, C.skin, 0.09));
    her.push(part(new THREE.SphereGeometry(0.2, 10, 8), C.skin, { y: 2.76, z: 1.72, sy: 1.12 }));
    her.push(part(lump(0.24, 451, 0.1), C.hair, { y: 2.85, z: 1.6, sy: 1.05 }), beam([0, 2.8, 1.52], [0, 2.1, 1.12], 0.2, C.hair, 0.1, { n: 7 }), part(new THREE.TorusGeometry(0.2, 0.035, 5, 10), C.gilt, { y: 2.95, z: 1.66, rx: 1.2 }));
    for (const s of [-1, 1]) her.push(part(new THREE.SphereGeometry(0.13, 8, 6), C.gown, { x: s * 0.27, y: 2.4, z: 1.52 }), part(box(0.075, 0.02, 0.03), C.socket, { x: s * 0.08, y: 2.775, z: 1.9, rz: s * 0.25 }));
    her.push(part(new THREE.ConeGeometry(0.035, 0.1, 4), C.skin, { y: 2.74, z: 1.925 }), part(box(0.07, 0.022, 0.03), C.band, { y: 2.655, z: 1.89, surf: 'plain' }));
    // (one arm back along the bow, the other bent across her to a gilt star at her breast)
    her.push(beam([-0.29, 2.38, 1.5], [-0.42, 1.85, 1.08], 0.08, C.skin, 0.06), beam([0.3, 2.38, 1.52], [0.4, 2.02, 1.6], 0.08, C.skin, 0.07), beam([0.4, 2.04, 1.6], [0.08, 2.16, 1.86], 0.07, C.skin, 0.055));
    for (const a of [0, 1, 2]) her.push(part(box(0.07, 0.3, 0.05), C.gilt, { y: 2.24, z: 1.84, rx: -0.4, rz: (a / 3) * Math.PI }));
    S.push(...her.map((g) => g.translate(0, -1.5, -1.05).scale(1.25, 1.25, 1.25).translate(0, 1.4, 1.02)));
    // the frost on her: her shoulders, her hair, the spar, the rail
    for (const [x, y, z, r, k] of [[0, 3.33, 1.68, 0.19, 1], [-0.34, 2.68, 1.58, 0.15, 2], [0.34, 2.68, 1.58, 0.15, 3], [...on(0.35), 0.2, 4], [...on(0.7), 0.17, 5], [0.55, 3.2, -0.4, 0.3, 6], [-0.75, 3.14, -0.9, 0.36, 7]]) S.push(part(lump(r, 460 + k, 0.2), C.frost, { x, y: y + (k > 3 && k < 6 ? 0.12 : 0), z, sy: 0.45 }));
    P.push(...S.map(tip));
    // (icicles hang straight down whichever way she lies)
    const hang = (p, l, k) => { const q = new THREE.Vector3(...p).add(new THREE.Vector3(0, 0, -W.aft)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -W.rake).add(new THREE.Vector3(0, -0.35, W.aft)); P.push(part(new THREE.ConeGeometry(0.055 + l * 0.04, l, 5).rotateX(Math.PI), k % 2 ? C.ice : C.frost, { x: q.x, y: q.y - l / 2, z: q.z })); };
    [[0.3, 0.3], [0.48, 0.5], [0.62, 0.34], [0.76, 0.62], [0.9, 0.42]].forEach(([k, l], i) => { const [x, y, z] = on(k); hang([x + (i % 2 ? 0.05 : -0.05), y - 0.06, z], l, i); });
    for (const s of [-1, 1]) for (const [u, l] of [[0.35, 0.45], [0.55, 0.7], [0.75, 0.4]]) { const [x, y, z] = at(s)(u, 1); hang([x * 1.06 + s * 0.05, y, z], l, u > 0.5 ? 1 : 0); }
    // the ice that has her: slabs heaved up round her forefoot and her sides
    for (const [x, y, z, r, sy, k] of [[0, 0.35, 0.55, 0.85, 1.25, 1], [-0.75, 0.3, 0.85, 0.55, 1.0, 2], [0.8, 0.35, 0.75, 0.6, 1.15, 3], [-1.45, 0.3, 0.25, 0.65, 1.2, 4], [1.45, 0.4, 0.05, 0.7, 1.5, 5], [-1.4, 0.35, -0.85, 0.65, 1.7, 6], [1.3, 0.3, -1.1, 0.7, 1.2, 7], [0, 0.4, -1.7, 0.65, 1.6, 8], [-0.1, 0.15, 1.45, 0.45, 0.8, 9]]) P.push(part(shard(r, 470 + k), k % 3 ? C.ice : C.frost, { x, y, z, sy, ry: k, rz: (k % 3 - 1) * 0.2, c2: C.ice2, split: 0.4 }));
    P.push(part(cylG(1.75, 1.95, FOOTING + 0.12, 10), C.ice2, { y: 0.06 - FOOTING / 2, z: -0.25 }));
    // what is left of her forestay, blowing
    rag.push(part(box(0.62, 0.5, 0.03), C.sail, { x: 0.32, y: -0.28 }), part(box(0.3, 0.3, 0.03), C.sail, { x: 0.56, y: -0.6, rz: 0.5 }));
    P.push(beam([0.6, 2.4, -1.1], [0.55, 4.9, -1.25], 0.11, C.wreck, 0.06, { c2: C.wreck2, split: 0.3 }));
    return { body: P, moving: [{ parts: rag, pivot: [0.55, 4.8, -1.25], wave: 0.45 }] };
  },

  cottage() {
    const P = [], flags = [], K = COTTAGE, M = K.mast, front = K.z + K.hz;
    // the house: whitewashed, low, its slates weighed down with a ridge of stone
    P.push(part(jitter(box(K.hx * 2 + 0.16, 0.24 + FOOTING, K.hz * 2 + 0.16), 0.04, 500), C.footing, { x: K.x, z: K.z, y: (0.24 - FOOTING) / 2, c2: C.footing2, split: 0.6 }));
    P.push(part(box(K.hx * 2, K.eaves - 0.2, K.hz * 2), C.wash, { x: K.x, z: K.z, y: 0.2 + (K.eaves - 0.2) / 2, c2: C.wash2, split: 0.12 }));
    P.push(part(pitched(K.hx * 2, K.ridge - K.eaves - 0.1, K.hz * 2), C.wash, { x: K.x, z: K.z, y: K.eaves }));
    const rise = K.ridge - K.eaves, slope = Math.atan2(rise, K.hz), len = Math.hypot(rise, K.hz) + 0.28;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const d = (k + 0.5) / 4 * len; P.push(part(box(K.hx * 2 + 0.24, 0.09, len / 4 + 0.06), k % 2 ? C.slate : C.slate2, { x: K.x, y: K.ridge + 0.05 - Math.sin(slope) * d + 0.02 * k, z: K.z + s * Math.cos(slope) * d, rx: s * slope })); }
    P.push(part(box(K.hx * 2 + 0.28, 0.13, 0.22), C.stone, { x: K.x, y: K.ridge + 0.08, z: K.z }));
    P.push(part(box(0.46, 1.0, 0.46), C.wash, { x: K.x - 0.95, y: K.ridge + 0.1, z: K.z, c2: C.wash2, split: 0.2 }), part(box(0.56, 0.12, 0.56), C.stone2, { x: K.x - 0.95, y: K.ridge + 0.62, z: K.z }), part(cylG(0.1, 0.12, 0.26, 7), C.roof, { x: K.x - 0.95, y: K.ridge + 0.8, z: K.z }));
    // the door and two windows, blue, with a light in them; a lifebuoy on the wall
    P.push(part(box(0.62, 1.2, 0.1), C.blue, { x: K.x + 0.1, y: 0.82, z: front + 0.02 }), part(box(0.78, 0.1, 0.14), C.stone, { x: K.x + 0.1, y: 1.46, z: front + 0.03 }), part(box(0.8, 0.2, 0.4), C.slab, { x: K.x + 0.1, y: 0.1, z: front + 0.22 }));
    P.push(part(new THREE.SphereGeometry(0.04, 6, 5), C.gilt, { x: K.x + 0.32, y: 0.8, z: front + 0.09 }));
    const glow = [];
    const pane = (x, z, ry) => {
      const c = Math.cos(ry), s = Math.sin(ry), put = (g, color, lx, y, lz, list = P) => list.push(part(g, color, { x: x + lx * c + lz * s, y, z: z - lx * s + lz * c, ry }));
      put(box(0.5, 0.56, 0.06), C.lamp, 0, 1.05, 0, glow);
      put(box(0.05, 0.56, 0.05), C.wash, 0, 1.05, 0.03); put(box(0.5, 0.05, 0.05), C.wash, 0, 1.07, 0.03);
      put(box(0.64, 0.08, 0.16), C.stone, 0, 0.73, 0.05); put(box(0.6, 0.07, 0.09), C.blue, 0, 1.36, 0.02);
      for (const e of [-1, 1]) put(box(0.17, 0.6, 0.06), C.blue, e * 0.36, 1.05, 0.03);
    };
    pane(K.x - 0.78, front, 0); pane(K.x + K.hx, K.z - 0.05, Math.PI / 2);
    P.push(part(new THREE.TorusGeometry(0.2, 0.065, 6, 14), C.wash, { x: K.x + 0.88, y: 1.12, z: front + 0.06 }));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; P.push(part(box(0.15, 0.15, 0.15), C.band, { x: K.x + 0.88 + Math.cos(a) * 0.2, y: 1.12 + Math.sin(a) * 0.2, z: front + 0.06, rz: a })); }
    // a bench by the door, a water butt at the corner, lobster pots
    P.push(part(box(0.75, 0.07, 0.28), C.drift, { x: K.x - 0.78, y: 0.42, z: front + 0.3 }));
    for (const s of [-1, 1]) P.push(part(box(0.08, 0.42, 0.24), C.drift2, { x: K.x - 0.78 + s * 0.28, y: 0.2, z: front + 0.3 }));
    P.push(part(cylG(0.21, 0.19, 0.6, 9), C.timber, { x: 1.08, y: 0.3, z: -1.0, c2: C.timber2, split: 0.4 }), part(cylG(0.17, 0.17, 0.03, 9), C.water2, { x: 1.08, y: 0.6, z: -1.0 }));
    // the signal mast: a yard, stays, his spare lamp at the head and a hoist of flags
    P.push(part(jitter(cylG(0.34, 0.42, FOOTING + 0.3, 8), 0.04, 510), C.footing, { x: M.x, z: M.z, y: 0.15 - FOOTING / 2, c2: C.footing2, split: 0.6 }));
    P.push(beam([M.x, 0.2, M.z], [M.x, M.top - 0.75, M.z], 0.12, C.wash, 0.08, { c2: C.wash2, split: 0.1 }), beam([M.x - 0.95, M.top - 1.5, M.z], [M.x + 0.95, M.top - 1.5, M.z], 0.07, C.wash, 0.06));
    for (const s of [-1, 1]) P.push(beam([M.x, M.top - 0.85, M.z], [M.x + s * 0.92, M.top - 1.48, M.z], 0.02, C.rope));
    P.push(part(cylG(0.27, 0.2, 0.1, 8), C.iron, { x: M.x, y: M.top - 0.7, z: M.z }), part(new THREE.ConeGeometry(0.34, 0.28, 8), C.band, { x: M.x, y: M.top - 0.08, z: M.z, c2: C.band2, split: 0.3 }));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; P.push(part(box(0.035, 0.45, 0.035), C.iron, { x: M.x + Math.cos(a) * 0.23, z: M.z + Math.sin(a) * 0.23, y: M.top - 0.44 })); }
    glow.push(part(cylG(0.17, 0.17, 0.42, 8), C.lamp, { x: M.x, y: M.top - 0.44, z: M.z }));
    const hoist = [M.x - 0.88, M.top - 1.5, M.z];
    P.push(beam(hoist, [M.x - 0.2, 1.0, M.z], 0.02, C.rope));
    [[C.flagRed, C.wash], [C.flagYellow, C.flagBlue], [C.flagBlue, C.wash]].forEach(([a, b], k) => { const y = -0.32 - k * 0.52, x = 0.1 + k * 0.08; flags.push(part(box(0.56, 0.4, 0.03), a, { x: x - 0.3, y }), part(k === 1 ? box(0.28, 0.4, 0.045) : box(0.24, 0.17, 0.045), b, { x: x - (k === 1 ? 0.44 : 0.3), y })); });
    const lum = K.x - 0.95;
    return { body: P, glow, moving: [{ parts: flags, pivot: hoist, wave: 0.22 }], steam: [0, 1, 2, 3].map(() => [lum, K.ridge + 0.95, K.z]), puff: { size: 0.2, rise: 1.7, grow: 1.6 } };
  },

  turtles() {
    const P = [], T = BEACH.turtle, Q = BEACH.post, top = BEACH.h, moving = [];
    // the sand, banked up a little: flat where you walk on it, sloping off all round to an uneven edge (and on down, for the beach at sea, which falls away under it)
    const bank = new THREE.LatheGeometry([[BEACH.r + 1.5, -FOOTING], [BEACH.r + 0.85, -0.45], [BEACH.r + 0.36, -0.08], [BEACH.r + 0.12, 0.09], [BEACH.r - 0.12, top - 0.04], [BEACH.r - 0.4, top], [0.001, top + 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 26), bp = bank.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), a = Math.atan2(z, x), k = Math.hypot(x, z) > 1.9 ? 0.97 + 0.045 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7) : 1; bp.setX(i, x * k); bp.setZ(i, z * k); }
    bank.computeVertexNormals();
    P.push(part(bank, C.sand, { c2: C.sand2, split: 0.35, soft: 0.3 }));
    /** A turtle, `s` long in the shell's half, heading +z: her shell and its plates (none on a little one, `k`, and fewer sides), head and flippers. */
    const turtle = (s, put, k = 0, [shell, plate, skin] = [C.turtle, C.turtle2, C.turtleSkin]) => {
      put(part(new THREE.SphereGeometry(1, k ? 7 : 10, k ? 3 : 6, 0, TAU, 0, Math.PI / 2), shell, { sx: s * 0.82, sy: s * 0.62, sz: s, y: s * 0.18, c2: plate, split: 0.3 }));
      put(part(cylG(1, 0.86, 0.24, k ? 7 : 10), skin, { sx: s * 0.86, sy: s, sz: s * 1.04, y: s * 0.14 }));
      if (!k) for (const [x, z, r, lift] of [[0, 0, 0.3, 0.8], [0, 0.55, 0.23, 0.69], [0, -0.55, 0.23, 0.69], [0.46, 0.25, 0.22, 0.65], [-0.46, 0.25, 0.22, 0.65], [0.44, -0.3, 0.22, 0.65], [-0.44, -0.3, 0.22, 0.65]]) put(part(cylG(r * 0.75, r, 0.08, 6), plate, { x: x * s, z: z * s, y: lift * s, sx: s, sz: s, rx: z * 0.75, rz: -x * 0.95 }));
      put(part(new THREE.SphereGeometry(s * 0.25, k ? 5 : 8, k ? 4 : 6), skin, { y: s * 0.32, z: s * 1.26, sz: 1.2 }), beam([0, s * 0.2, s * 0.8], [0, s * 0.3, s * 1.2], s * 0.16, skin, s * 0.14));
      if (!k) for (const e of [-1, 1]) put(part(new THREE.SphereGeometry(s * 0.045, 5, 4), C.bore, { x: e * s * 0.19, y: s * 0.4, z: s * 1.4 }));
      for (const e of [-1, 1]) {
        put(part(new THREE.SphereGeometry(1, k ? 5 : 8, k ? 3 : 5), skin, { x: e * s * 1.02, y: s * 0.12, z: s * 0.42, sx: s * 0.52, sy: s * 0.07, sz: s * 0.2, ry: e * 0.6, rz: -e * 0.12 }));
        put(part(new THREE.SphereGeometry(1, k ? 4 : 6, k ? 3 : 4), skin, { x: e * s * 0.68, y: s * 0.09, z: -s * 0.82, sx: s * 0.28, sy: s * 0.07, sz: s * 0.16, ry: -e * 0.6 }));
      }
    };
    // her, on her way back down, and the track she has left behind her
    const turned = (x, y, z, ry) => (g) => P.push(g.rotateY(ry).translate(x, y, z));
    turtle(0.62, turned(T.x, top - 0.02, T.z, T.turn));
    const back = [-Math.sin(T.turn), -Math.cos(T.turn)], side = [Math.cos(T.turn), -Math.sin(T.turn)];
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const d = 0.75 + k * 0.24, x = T.x + back[0] * d + side[0] * e * 0.42, z = T.z + back[1] * d + side[1] * e * 0.42; if (Math.hypot(x, z) < BEACH.r - 0.25) P.push(part(box(0.32, 0.035, 0.09), C.sand2, { x, z, y: top + 0.012, ry: T.turn + e * 0.5 })); }
    // three nests: a bank of dug sand round a hollow of eggs, one of them hatching
    [[0.75, 0.3, 0.44], [0.1, -1.25, 0.38], [0.35, 1.45, 0.34]].forEach(([x, z, r], n) => {
      P.push(part(new THREE.TorusGeometry(r, r * 0.34, 6, 14).rotateX(Math.PI / 2), C.sand, { x, z, y: top + 0.02, sy: 0.85, c2: C.sand2, split: 0.45 }), part(cylG(r * 0.85, r * 0.85, 0.04, 12), C.sand2, { x, z, y: top + 0.02 }));
      for (let k = 0; k < 7; k++) { const a = k * 2.4 + n, d = k ? r * 0.44 : 0; P.push(part(new THREE.SphereGeometry(r * 0.27, 6, 4), C.egg, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: top + r * (k ? 0.2 : 0.42), sy: 1.1 })); }
    });
    // the hatchlings, all making for the water (two of them wriggling)
    [[0.72, 1.0, 0.1], [1.15, 1.15, 0.3], [0.95, 1.5, -0.15], [-0.35, 1.25, -0.25], [-0.75, 1.55, 0.1], [1.45, 0.65, 0.5]].forEach(([x, z, ry], k) => {
      if (k % 3) { turtle(0.15, turned(x, top, z, ry), 1); return; }
      const parts = [];
      turtle(0.15, (g) => parts.push(g.rotateY(ry)), 1);
      moving.push({ parts, pivot: [x, top, z], wave: 0.3 });
    });
    // the post: driftwood, a carved turtle on its head, painted, and rags tied under it
    P.push(beam([Q.x, -FOOTING, Q.z], [Q.x + 0.06, Q.top - 0.4, Q.z], 0.17, C.drift, 0.12, { c2: C.drift2, split: 0.35, n: 7 }));
    for (const [y, color] of [[1.1, C.flagRed], [1.32, C.gilt], [2.3, C.shrineRoof], [2.52, C.flagRed]]) P.push(part(cylG(0.17, 0.175, 0.15, 7), color, { x: Q.x + 0.03, z: Q.z, y, surf: 'spar', along: 1 }));
    turtle(0.52, (g) => P.push(dress(g, null, { surf: 'planed' }).rotateX(-1.2).rotateY(Math.PI).translate(Q.x + 0.05, Q.top - 0.66, Q.z + 0.08)), 0, [C.shrineRoof, C.gilt, C.flagYellow]);
    const rags = [[C.flagRed, 0.6], [C.flagYellow, 0.45], [C.flagBlue, 0.52]].map(([color, l], k) => part(box(l, 0.13, 0.03), color, { x: l / 2 + 0.1, y: -0.17 * k, rz: -0.25 - k * 0.12 }));
    moving.push({ parts: rags, pivot: [Q.x + 0.04, Q.top - 0.95, Q.z], wave: 0.5 });
    // a rail of driftwood round the back, and tufts of beach grass
    for (const [a, l] of [[3.55, 0.75], [4.05, 0.9], [4.62, 0.7]]) { const x = Math.cos(a) * 1.95, z = Math.sin(a) * 1.95; P.push(beam([x, -0.4, z], [x * 1.02, l, z * 1.02], 0.08, C.drift, 0.05, { n: 6 })); }
    P.push(...chain([3.55, 4.05, 4.62].map((a, k) => [Math.cos(a) * 1.95, 0.55 + (k % 2) * 0.1, Math.sin(a) * 1.95]), 0.05, C.drift2, { n: 6 }));
    for (const [x, z, k] of [[-1.75, -0.75, 1], [-1.95, 0.35, 2], [1.85, -0.45, 3], [-0.7, -1.8, 4]]) for (let i = 0; i < 5; i++) { const a = i * 1.26 + k; P.push(part(new THREE.ConeGeometry(0.045, 0.5, 4), i % 2 ? C.leaf : C.moss, { x: x + Math.cos(a) * 0.09, z: z + Math.sin(a) * 0.09, y: top + 0.2, rx: Math.sin(a) * 0.4, rz: -Math.cos(a) * 0.4 })); }
    return { body: P, moving };
  },

  hull() {
    const P = [], H = HULL, G = H.legs, hoist = [];
    // her lines: u from her transom to her stem, v from her keel to her sheer
    const sheer = (u) => H.sheer + 0.5 * Math.pow(clamp(u * 1.9 - 0.9, -1, 1), 2);
    const wide = (u) => H.beam * Math.pow(Math.sin(Math.PI * clamp(0.27 + 0.73 * u, 0, 1)), 0.7);
    const at = (s) => (u, v) => [-H.half + 2 * H.half * u + 0.26 * v * (u * u * u) - 0.12 * v * (1 - u) ** 3, H.keel + 0.1 + (sheer(u) - H.keel - 0.1) * v, s * (0.045 + wide(u) * Math.pow(v, 0.62))];
    // the blocks, the keel along them, her stem and her sternpost
    for (const x of [-1.5, 0, 1.5]) for (let k = 0; k < 2; k++) P.push(part(box(k ? 0.34 : 0.5, 0.25 + (k ? 0 : FOOTING), k ? 0.8 : 1.0), k ? C.timber : C.timber2, { x, y: k ? 0.375 : (0.25 - FOOTING) / 2 }));
    P.push(part(box(H.half * 2 + 0.1, 0.2, 0.17), C.fresh2, { y: H.keel + 0.08 }));
    P.push(...chain([0, 0.35, 0.7, 1, 1.18].map((v) => { const [x, y] = at(1)(1, v); return [x, y, 0]; }), 0.17, C.fresh2), ...chain([0, 0.5, 1, 1.1].map((v) => { const [x, y] = at(1)(0, v); return [x, y, 0]; }), 0.17, C.fresh2));
    // the ribs, both sides, standing up bare over the planking
    for (let k = 0; k < 9; k++) { const u = 0.04 + k * 0.107; for (const s of [-1, 1]) P.push(...chain([0, 0.12, 0.35, 0.65, 1.02].map((v) => { const [x, y, z] = at(s)(u, v); return [x, y, Math.sign(z) * Math.max(0.02, Math.abs(z) - 0.13)]; }), 0.1, C.fresh)); }
    // the planks so far: up to her bilge on this side, nearly to the rail on the other
    for (const s of [-1, 1]) for (let k = 0; k < (s > 0 ? 4 : 7); k++) {
      const [u0, u1] = s > 0 && k === 3 ? [0, 0.52] : s < 0 && k === 6 ? [0.42, 1] : [0, 1];
      P.push(strake(at(s), u0, u1, k / 9 + 0.004, (k + 1) / 9, 12, 0.06, (u) => [at(s)(u, 0.5)[0], 0, 0], [C.fresh3, C.fresh2, C.fresh][(k + (s > 0 ? 0 : 1)) % 3], { flip: s < 0 }));
    }
    // her transom, three boards of it, and a thwart or two across her
    for (let k = 0; k < 3; k++) { const v = 0.4 + k * 0.2, [x, y, z] = at(1)(0, v); P.push(part(box(0.07, 0.24, z * 2), k % 2 ? C.fresh2 : C.fresh3, { x: x - 0.04, y })); }
    for (const u of [0.35, 0.68]) { const [x, y, z] = at(1)(u, 0.86); P.push(part(box(0.2, 0.06, z * 1.85), C.fresh3, { x, y })); }
    // the shores that hold her upright
    for (const s of [-1, 1]) for (const u of [0.2, 0.52, 0.82]) { const [x, y, z] = at(s)(u, s > 0 ? 0.42 : 0.6); P.push(beam([x + 0.05, -0.3, s * (1.55 - Math.abs(u - 0.5) * 0.5)], [x, y, z + s * 0.03], 0.1, C.timber, 0, { c2: C.timber2, split: 0.3 })); }
    // the sheerlegs over her, and a frame going up on their tackle
    const head = [G.x, G.top - 0.3, 0];
    for (const s of [-1, 1]) P.push(beam([G.x, -FOOTING * 0.6, s * (G.foot + 0.1)], [G.x, G.top, -s * 0.12], 0.13, C.spar, 0.08, { c2: C.timber2, split: 0.25 }));
    P.push(part(cylG(0.13, 0.13, 0.26, 8).rotateX(Math.PI / 2), C.rope, { x: G.x, y: G.top - 0.32 }), beam([G.x, G.top - 0.25, 0], [2.44, H.sheer + 0.77, 0], 0.025, C.rope), beam([G.x, G.top - 0.25, 0], [-2.4, 0.1, -0.7], 0.025, C.rope));
    hoist.push(beam([0, 0, 0], [0, -1.35, 0], 0.03, C.rope), part(box(0.16, 0.26, 0.12), C.timber2, { y: -0.3 }), part(box(0.14, 0.2, 0.1), C.timber2, { y: -1.2 }));
    hoist.push(beam([0, -1.35, 0], [-0.55, -1.7, 0], 0.025, C.rope), beam([0, -1.35, 0], [0.55, -1.7, 0], 0.025, C.rope), part(box(1.7, 0.13, 0.2), C.fresh, { y: -1.74, c2: C.fresh2, split: 0.4 }));
    // a sawhorse with a plank on it and the saw left in the cut, sawn boards, a pot of tar, shavings
    const Z = { x: 1.35, z: 1.7 };
    for (const s of [-1, 1]) for (const e of [-1, 1]) P.push(beam([Z.x + s * 0.3, -0.1, Z.z + e * 0.2], [Z.x + s * 0.27, 0.62, Z.z + e * 0.03], 0.07, C.timber2));
    P.push(part(box(0.74, 0.1, 0.1), C.timber, { ...Z, y: 0.62 }), part(box(1.15, 0.05, 0.24), C.fresh, { x: Z.x - 0.12, z: Z.z, y: 0.7 }));
    P.push(part(box(0.5, 0.17, 0.02), C.stone, { x: Z.x + 0.12, z: Z.z + 0.1, y: 0.78, rz: 0.5, ry: 1.2 }), part(box(0.14, 0.18, 0.05), C.band, { x: Z.x + 0.2, z: Z.z - 0.12, y: 0.92, rz: 0.5, ry: 1.2 }));
    for (let k = 0; k < 4; k++) P.push(part(box(1.5 - k * 0.12, 0.07, 0.24), k % 2 ? C.fresh2 : C.fresh3, { x: -1.0 + k * 0.05, z: 1.95 - (k % 2) * 0.05, y: 0.05 + k * 0.075, ry: 0.08 - k * 0.04 }));
    P.push(part(cylG(0.2, 0.15, 0.28, 9), C.iron, { x: 0.35, z: 1.9, y: 0.14 }), part(cylG(0.17, 0.17, 0.02, 9), C.tar, { x: 0.35, z: 1.9, y: 0.285 }), beam([0.35, 0.25, 1.9], [0.5, 0.72, 1.85], 0.035, C.timber));
    for (const [x, z, k] of [[0.85, 1.5, 1], [1.75, 1.35, 2], [0.95, 2.0, 3]]) P.push(part(lump(0.13, 700 + k, 0.4), C.fresh, { x, z, y: 0.02, sy: 0.35 }));
    return { body: P, moving: [{ parts: hoist, pivot: head, sway: 0.07 }] };
  },
};
