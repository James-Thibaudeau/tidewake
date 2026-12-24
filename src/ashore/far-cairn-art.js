// His last cairn's look (Phase 24.5; where it stands and its measures are far-cairn.js): a stack of flat beach
// stones, a folded page showing white under the top one, and beside it a pole of driftwood with his red
// pennant, bleached by all the years, still flying. In the props' style, as the set pieces are.
//
// buildFarCairn({ scale }) → { group, lift(k, from), update(dt, t), dispose() }: ashore at scale 1 (levelgen.js), at
// sea a small model on the island's beach (world.js, CAIRN_AT_SEA), and in the gallery. lift(k, from): the top
// stone, 0 where he left it … 1 held clear of the page, tipped back into the hands of whoever stands at the angle
// `from` round it (0: in front; cairn-play.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, jitter, propMaterial, thinOutline } from '../props.js';
import { C, box, footing, beam } from './set-piece-bits.js';
import { STONES, PAGE_Y, POLE, LIFTED } from './far-cairn.js';
import { TAU } from '../util.js';

const TILT = new THREE.Vector3();
const PAPER = '#fbf3dc', PAPER2 = '#e6d6ae', RED = '#c8503f', RED2 = '#a83c30';
const GREYS = [['#9a938a', '#7f786f'], ['#8d8880', '#716b63'], ['#a8a094', '#8a8277']];

/** One flat stone of the stack, its foot at y = 0: worn round, never quite level or square to the one under it. */
function stone([r, h], k) {
  const [a, b] = GREYS[k % GREYS.length];
  const g = jitter(new THREE.SphereGeometry(r, 9, 6), r * 0.05, 300 + k);
  // (squashed flat, and its top and bottom flatter still, so one lies on another)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) / r; p.setY(i, Math.sign(v) * Math.min(1, Math.abs(v) * 1.55) * (h / 2 + 0.015)); }
  g.computeVertexNormals();
  return part(g, a, { y: h / 2, x: Math.sin(k * 2.3) * r * 0.07, z: Math.cos(k * 1.7) * r * 0.07, ry: k * 1.1, sz: 0.86 + (k % 3) * 0.05, c2: b, split: 0.4 });
}

export function buildFarCairn({ scale = 1 } = {}) {
  const own = [], group = new THREE.Group(), inner = new THREE.Group();
  group.name = 'his-last-cairn';
  inner.scale.setScalar(scale);
  group.add(inner);
  /** Parts as one mesh and its ink line. */
  const add = (parts, to = inner) => {
    const geo = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    geo.computeBoundingSphere();
    own.push(geo);
    const ink = new THREE.Mesh(geo, thinOutline), g = new THREE.Group();
    ink.userData.lod = 'outline';
    g.add(new THREE.Mesh(geo, propMaterial), ink);
    to.add(g);
    return g;
  };

  // the stack but for its top stone, on its footing; two stones that never made it, and the page on top
  const P = [];
  footing(0.6, P);
  let y = 0;
  STONES.slice(0, -1).forEach((s, k) => { P.push(stone(s, k).translate(0, y, 0)); y += s[1]; });
  for (const [x, z, r, k] of [[-0.72, 0.5, 0.17, 7], [-0.5, 0.78, 0.11, 8]]) P.push(stone([r, r * 0.9], k).translate(x, -0.02, z));
  // (folded once, a corner out at the front from under the stone, where you see it as you come up)
  P.push(part(box(0.3, 0.022, 0.42), PAPER, { y: PAGE_Y + 0.012, z: 0.13, ry: 0.3, c2: PAPER2, split: 0.3 }));
  // the pole, a bough the sea had bleached, leaning a little, wedged at its foot
  P.push(beam([POLE.x, -0.7, POLE.z], [POLE.x + 0.1, POLE.top, POLE.z - 0.06], 0.065, C.drift, 0.04, { c2: C.drift2, split: 0.35, n: 6 }));
  P.push(beam([POLE.x + 0.05, 1.5, POLE.z], [POLE.x + 0.3, 1.78, POLE.z + 0.1], 0.035, C.drift2, 0.02, { n: 5 }));
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.5; P.push(stone([0.15, 0.13], 10 + k).translate(POLE.x + Math.cos(a) * 0.17, -0.03, POLE.z + Math.sin(a) * 0.17)); }
  add(P);

  // the top stone, on its own so it can be lifted
  const lid = add([stone(STONES[STONES.length - 1], STONES.length - 1)]);
  lid.position.y = PAGE_Y + 0.02;

  // his pennant: a long tapering strip in three lengths, each hinged on the one before, so it ripples
  const flag = new THREE.Group();
  flag.position.set(POLE.x + 0.09, POLE.top - 0.28, POLE.z - 0.05);
  inner.add(flag);
  const joints = [], W = [0.46, 0.34, 0.22, 0.07], LEN = 0.42;
  let on = flag;
  for (let k = 0; k < 3; k++) {
    const j = new THREE.Group();
    j.position.x = k ? LEN : 0;
    on.add(j);
    const g = box(LEN, 1, 0.03, 1, 1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const e = p.getX(i) > 0 ? W[k + 1] : W[k]; p.setY(i, p.getY(i) * e); }
    g.computeVertexNormals();
    add([part(g, k % 2 ? RED2 : RED, { x: LEN / 2 })], j);
    joints.push(j);
    on = j;
  }

  return {
    group, lid,
    lift(k, from = 0) {
      const e = k * k * (3 - 2 * k), c = Math.cos(from), s = Math.sin(from);
      lid.position.set(s * LIFTED.out * e, PAGE_Y + 0.02 + LIFTED.up * e, c * LIFTED.out * e);
      // (the edge in your hands up, so you see the page: a turn about the line across the way you face)
      lid.quaternion.setFromAxisAngle(TILT.set(c, 0, -s), -LIFTED.tip * e);
    },
    update(dt, t) { joints.forEach((j, k) => { j.rotation.y = Math.sin(t * 3.4 - k * 1.1) * (0.1 + k * 0.1); j.rotation.z = -0.05 - k * 0.03 + Math.sin(t * 2.1 - k) * 0.03; }); },
    dispose() { for (const g of own) g.dispose(); },
  };
}
