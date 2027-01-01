// A town up close, drawn (Phase 22.3): the near kit (town-near.js) and the town's ground with
// its texture (town-ground.js), on top of the same buildings the sea draws (sea-town.js). No more
// draws than from the sea, because what it adds is drawn together with what was there:
//   the ground   the sea town's own ground batch (quay, streets, square, plinths, piles, the
//                quay's wall), every triangle drawn as what it is, with the kerbs and the
//                quay's coping: it takes the place of the sea town's flat ground
//   the things   the sea town's small things (barrels, stalls, fences), the way up (its stair, rails and bench:
//                town-near-way.js), doors' frames, sills, window boxes, signs, goods, benches, the pump, nets, pots,
//                flower pots, washing and its posts, in one batch, and its ink (not on Low). The sea's own draw of
//                its small things is left out meanwhile
//   the inside   of a building you go up (town-inside.js: Lionhead's pagoda), one draw more while you are in it
// The town on foot (ashore/town.js, and the gallery's street view) builds it from its level, laid on the
// ground and the paving as they are drawn (drawnHeight in island-forms.js, laidTop in town-shapes.js):
//   const near = buildTownNear({ level, sea });   // sea: buildSeaTown's town (sea-town.js)
//   group.add(near.group); near.show(true);       // in the level's own (the island's) space; hides the sea town's flat ground
//   walk on near.level                            // the level with the furniture to walk round and the kerbs underfoot
//   … near.dispose();                             // back aboard: the sea town's flat ground shows again
import * as THREE from 'three';
import { thinOutline } from '../props.js';
import { townGeometry, townMaterial } from '../town-material.js';
import { underfoot } from '../town-made.js';
import { meshNear, nearCost, walkNear } from '../town-near.js';
import { GROUND_TAGS, together } from '../town-shapes.js';
import { buildInside } from './town-inside.js';
import { townGroundMaterial, GROUND_LOOKS } from './town-ground.js';

let groundMat = null;
const PAVED = new Set(['quay', 'main', 'square', 'lane', 'path', 'boardwalk']);

/** The town's ground as drawn on foot: the sea town's ground and the kerbs in one geometry, with `aKind` and `aDir` (and, for the rain on it, `aSurf`). */
export function groundGeometry(parts, looks) {
  const n = parts.reduce((s, A) => s + A.position.length / 3, 0);
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n), dir = new Float32Array(n * 2), surf = new Float32Array(n), made = GROUND_TAGS.map(underfoot);
  const look = GROUND_TAGS.map((t) => Math.max(0, GROUND_LOOKS.indexOf(looks[t] || 'masonry')));
  // (from the sea each stretch of paving is its own shade, so the streets don't look flat; underfoot those shades
  // would show as patches with straight edges, so each kind of paving is its own colour, and the stones vary instead)
  const sum = GROUND_TAGS.map(() => [0, 0, 0, 0]);
  for (const A of parts) for (let i = 0; i < A.position.length / 3; i++) { const t = sum[A.tags[i * 3]]; t[0] += A.color[i * 3]; t[1] += A.color[i * 3 + 1]; t[2] += A.color[i * 3 + 2]; t[3]++; }
  let o = 0;
  for (const A of parts) {
    pos.set(A.position, o * 3); nrm.set(A.normal, o * 3); col.set(A.color, o * 3);
    for (let i = 0; i < A.position.length / 3; i++) {
      const tag = A.tags[i * 3], t = sum[tag];
      kind[o + i] = look[tag]; surf[o + i] = made[tag]; dir[(o + i) * 2] = A.tags[i * 3 + 1]; dir[(o + i) * 2 + 1] = A.tags[i * 3 + 2];
      if (PAVED.has(GROUND_TAGS[tag])) col.set([t[0] / t[3], t[1] / t[3], t[2] / t[3]], (o + i) * 3);
    }
    o += A.position.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 2));
  g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 1));
  g.computeBoundingSphere();
  return g;
}

/** What the sea's drawing of a town (or the camp) draws from these points: the thing, and its ink. */
export const drawnFrom = (sea, points) => sea.group.children.filter((o) => o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position.array === points);
/** Draw those no more, while what is in them is drawn with the near kit. (By their layer: whether they are `visible` goes by how near you are, and is the streamer's to say.) */
export const leaveOut = (list, on) => { for (const o of list) if (on) o.layers.disableAll(); else o.layers.set(0); };

/** What it is drawn with, the one for every town. */
export const groundMaterial = () => (groundMat ||= townGroundMaterial());

/**
 * Build a town's near kit, in its island's own space. `level`: ashore/town-level.js's level;
 * `sea`: the sea town drawn for the same island (sea-town.js's buildSeaTown, with its `mesh`);
 * `low`: the Low quality town. Returns null where the town's style has no near kit yet. Else {
 * group, ground, things, level (`level` with the furniture and the kerbs in it: walkNear), solids (colliders
 * for the furniture), low (as built), near (town-near.js's pieces),
 * cost ({ calls, triangles }: the whole town on foot), show(on) (the textured ground in place of
 * the sea town's flat one), takeParcel() (the keepsake by the bench is yours: `parcel`, its cloth's colour, drew it), inside (town-inside.js's, or null: `update` it as you walk), dispose() }.
 */
export function buildTownNear({ level, sea, low = sea?.mesh?.low ?? false, parcel = null }) {
  const N = meshNear(level, { low, parcel });
  if (!N || !sea?.mesh) return null;
  const M = sea.mesh, group = new THREE.Group();
  group.name = 'town-near';
  const ground = new THREE.Mesh(groundGeometry([M.ground, N.ground], N.near.kit.ground), groundMaterial());
  ground.receiveShadow = true;
  group.add(ground);
  // (the sea's small things first: what may be left off the end, the parcel and the upper storeys, is the near kit's)
  const g = townGeometry(together([M.small, N.things])), from = M.small.triangles, things = new THREE.Mesh(g, townMaterial());
  things.castShadow = true;
  group.add(things);
  const ink = low ? null : new THREE.Mesh(g, thinOutline);
  if (ink) group.add(ink);
  // the inside of a building you go up (Lionhead's pagoda): only there while you are in it
  const inside = buildInside({ level, sea, low, things: g, cuts: N.cuts?.map((n) => from * 3 + n) });
  if (inside) group.add(inside.mesh);
  // the sea town's own flat ground and small things, with their ink: the same triangles, not drawn while these are shown
  const flat = drawnFrom(sea, M.ground.position)[0] || null, small = drawnFrom(sea, M.small.position);
  // (on foot on Low the mills' sails go without their ink, a draw more than a phone has to spare: nearCost counts it so)
  const sails = low ? sea.sailInk : null, mills = sails?.count;
  const show = (on) => { group.visible = on; if (flat) flat.visible = !on; leaveOut(small, on); if (sails) sails.count = on ? 0 : mills; };
  return {
    group, ground, things, low, level: walkNear(level, N), solids: N.solids, near: N.near, cost: nearCost(N, M, { low, inside: inside?.triangles }),
    show, inside,
    // (it is the last of the batch; the ink's copy goes by the same range: toon.js)
    takeParcel() { const n = (from + N.before) * 3; g.setDrawRange(0, n); if (inside) inside.whole = n; },
    dispose() { inside?.dispose(); show(false); ground.geometry.dispose(); g.dispose(); ink?.geometry.dispose(); },   // (the ink has a copy of its own once drawn: toon.js)
  };
}
