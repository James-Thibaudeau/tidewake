// Tumbledown Key from the sea (docs/shipped-plans.md, "Tumbledown Key"): a
// stepped ruin on the hilltop with a great round stone in its doorway, and a
// stone gate on the beach, shut. They are what tell this island from any other
// tropical one, and they tell its story: once the idol has been carried out
// (`env.tumbled`, from game.js: the run's record), the doorway on the hill is
// empty and the stone lies jammed in the gate on the beach.
//
// Authored in island space: the ruin on the island's middle (I.landmarkAt), the
// gate on its dry sand (I.gateAt), both placed by world.js with no dice.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, jitter, propMaterial, thinOutline } from './props.js';
import { C, SEA_RUIN } from './ashore/tumbledown-art.js';
import { dress } from './dress.js';
import { TUMBLEDOWN } from './config.js';
import { TAU } from './util.js';

/** The ruin's steps (m): each one's side as a share of the base, and how tall a step is. The stone's radius. */
export const TUMBLE_SEA = { steps: [1, 0.76, 0.54, 0.34], rise: 3.4, stone: 3.6, gate: 9 };
const S = TUMBLE_SEA;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

function solid(parts, name) {
  const geo = mergeGeometries(dress(parts, SEA_RUIN));
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  const group = new THREE.Group();
  group.name = name;
  const mesh = new THREE.Mesh(geo, propMaterial), ink = new THREE.Mesh(geo, thinOutline);
  ink.userData.lod = 'outline';
  group.add(mesh, ink);
  return { group, geo };
}

/** The great stone: a lumpy ball of radius r, resting on y = 0. */
function stoneParts(r) {
  return dress([part(jitter(new THREE.IcosahedronGeometry(r, 1), r * 0.06, 17), C.stone2, { y: r * 0.94, c2: C.course, split: 0.3, soft: 0.4 })], 'stone');
}

/**
 * The ruin and the gate. `ruin` and `gate` are { x, z, rot } in island space
 * (rot: the way each faces, toward (sin, cos)); `ground(x, z)` is the island as
 * drawn, so the ruin's foot goes into the hill and the gate's into the sand.
 */
export function buildTumbledownSea(ruin, gate, ground) {
  const B = TUMBLEDOWN.base, own = [];
  // the ruin: on the lowest of the ground round its foot, and down into the rest
  let y = Infinity;
  for (let k = 0; k < 8; k++) y = Math.min(y, ground(ruin.x + Math.cos((k / 8) * TAU) * B * 0.71, ruin.z + Math.sin((k / 8) * TAU) * B * 0.71));
  y = Math.max(y, 0.6);
  const skirt = Math.max(1, ground(ruin.x, ruin.z) - y) + 2, P = [];
  S.steps.forEach((k, n) => {
    const w = B * k, y0 = n ? n * S.rise : -skirt, h = (n + 1) * S.rise - y0;
    P.push(part(box(w, h, w), n % 2 ? C.stone2 : C.stone, { y: y0 + h / 2, c2: C.course, split: 0.12, soft: 0.1 }));
    P.push(part(box(w + 0.7, 0.5, w + 0.7), C.cap, { y: (n + 1) * S.rise - 0.25 }));
    // moss hanging over each step's edge, and a broken corner
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * TAU + n, sx = Math.round(Math.cos(a)), sz = Math.round(Math.sin(a)), along = ((n * 37 + j * 53) % 60) / 100 - 0.3;
      P.push(part(box(sx ? 0.3 : w * 0.3, S.rise * 0.6, sz ? 0.3 : w * 0.3), j % 2 ? C.moss : C.moss2, { x: sx * (w / 2 + 0.2) + (sz ? along * w : 0), y: (n + 1) * S.rise - S.rise * 0.3, z: sz * (w / 2 + 0.2) + (sx ? along * w : 0) }));
    }
  });
  // the stair up the front, and the doorway on top
  const top = S.steps.length * S.rise, tw = B * S.steps[S.steps.length - 1];
  for (let n = 0; n < S.steps.length; n++) {
    const z0 = (B * S.steps[n]) / 2, z1 = n + 1 < S.steps.length ? (B * S.steps[n + 1]) / 2 : z0 - 2;
    for (let j = 0; j < 4; j++) P.push(part(box(4.4, S.rise * (1 - j / 4), (z0 - z1) / 4 + 0.05), C.pale, { y: n * S.rise + (S.rise * (1 - j / 4)) / 2, z: z1 + (z0 - z1) * ((3.5 - j) / 4) + (z0 - z1) / 4 }));
  }
  for (const s of [-1, 1]) P.push(part(box(2, 6.4, 3), C.stone, { x: s * (tw / 2 - 1), y: top + 3.2, c2: C.course, split: 0.1, soft: 0.1 }));
  P.push(part(box(tw + 1.2, 1.5, 3.6), C.cap, { y: top + 7.1 }));
  P.push(part(box(tw * 0.62, 1.1, 2.8), C.stone, { y: top + 8.4 }));
  P.push(part(box(tw - 3.6, 6.4, 0.4), C.dark, { y: top + 3.2, z: -1 }));
  const R = solid(P, 'sea:tumbledown-ruin');
  R.group.position.set(ruin.x, y, ruin.z);
  R.group.rotation.y = ruin.rot;
  own.push(R.geo);
  // the stone in the doorway, until it is gone
  const up = solid(stoneParts(S.stone), 'sea:tumbledown-stone');
  up.group.position.set(0, top, 0.6);
  R.group.add(up.group);
  own.push(up.geo);

  // the gate on the beach: two posts and a lintel, shut by a slab with a face on it
  const gy = ground(gate.x, gate.z), w = S.gate, G = [];
  for (const s of [-1, 1]) {
    G.push(part(box(3, 9.5, 3.4), C.stone, { x: s * (w / 2 + 1.5), y: 4.75 - 2, c2: C.course, split: 0.1, soft: 0.1 }));
    G.push(part(box(0.5, 4, 0.3), s > 0 ? C.moss : C.moss2, { x: s * (w / 2 + 2.2), y: 5.2, z: 1.75 }));
  }
  G.push(part(box(w + 7.4, 1.8, 3.8), C.cap, { y: 8.4 }));
  G.push(part(box(w + 2.6, 1.2, 3), C.stone, { y: 9.9 }));
  G.push(part(box(w - 3, 1, 2.4), C.cap, { y: 11 }));
  const gateway = solid(G, 'sea:tumbledown-gate');
  gateway.group.position.set(gate.x, gy, gate.z);
  gateway.group.rotation.y = gate.rot;
  own.push(gateway.geo);
  const slab = solid([
    part(box(w + 0.2, 9.5, 0.8), C.stone2, { y: 2.75, c2: C.course, split: 0.12, soft: 0.1 }),
    part(box(w * 0.5, w * 0.5, 0.2), C.pale, { y: 4.4, z: 0.45 }),
    part(box(0.8, 0.8, 0.2), C.dark, { x: -1.1, y: 5, z: 0.5 }),
    part(box(0.8, 0.8, 0.2), C.dark, { x: 1.1, y: 5, z: 0.5 }),
    part(box(2.4, 0.4, 0.2), C.dark, { y: 3.4, z: 0.5 }),
  ], 'sea:tumbledown-slab');
  gateway.group.add(slab.group);
  own.push(slab.geo);
  // afterwards: the slab flat on the sand before the gate, and the great stone jammed between the posts
  const fallen = solid([part(box(w + 0.2, 0.8, 9.5), C.stone2, { y: 0.1, z: 6.6, c2: C.course, split: 0.4, soft: 0.2 }), ...stoneParts(w / 2 + 0.4)], 'sea:tumbledown-fallen');
  gateway.group.add(fallen.group);
  own.push(fallen.geo);
  fallen.group.visible = false;

  const group = new THREE.Group();
  group.name = 'sea:tumbledown';
  group.add(R.group, gateway.group);
  return {
    group,
    /** `env.tumbled`: the idol has been carried out, so the stone has come down (game.js). */
    update(time, night, boat, env) {
      const done = !!env?.tumbled;
      up.group.visible = slab.group.visible = !done;
      fallen.group.visible = done;
    },
    dispose() { for (const g of own) g.dispose(); },
  };
}
