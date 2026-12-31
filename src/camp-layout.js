// Where New Saltmarsh stands (docs/shipped-plans.md, "The new town grows"): the camp on
// Saffron Reach's beach, and the town that goes up out of it as the refugees' quests are
// done. Saffron Reach is a long, steep island, so nothing here is placed by angle and
// radius: everything follows the shore the fishing jetty is on. `s` runs along that
// shore from the pier's own line and `d` inland from the pier's root; a row keeps to one
// height above the sea (a contour), found by walking in from the water.
//   stage 0   the camp: tents, cook fires, stacks of salvaged timber, and four posts
//             where the bell tower will stand, on the pier's own line
//   stage 1   gardens dug on the slope behind; the first house frames; the tower's
//             first stage, in scaffolding
//   stage 2   the first finished houses among the frames; a crane beside the pier; the
//             tower at its full height, scaffolded, its belfry empty
//   stage 3   the bell hung, the scaffolding still up; half the houses finished, the
//             rest frames, and a few tents still standing. It stays like this
// (townStage in eruption-rules.js says which stage a save is at.) A later stage only
// adds to an earlier one and takes tents away: nothing moves.
// And what walking it needs (Phase 26, docs/feature-plan.md; ashore/camp-level.js makes a level of it): the trodden
// paths (CAMP.paths), the same at every look and clear of whatever stands there at any of them; where each of the port
// screen's places is (campPlaces); the steps up to a finished house's door (doorSteps); and how high things are drawn.
// Pure: no three.js, and no draw from the world's rng() (its jitter is hash2 of the
// island's seed), so nothing else in the world moves and tools/check.mjs can run it.
// sea-camp.js draws what this lays out.
import { AGROUND } from './config.js';
import { islandHeight } from './island-forms.js';
import { hash2, headingOf } from './util.js';
import { trail } from './ashore/town-ways.js';

export const CAMP = {
  stages: 4,
  // the pier's root and the fishing jetty's racks and baskets: nothing of the camp's stands
  // within `s` of the pier's line this close (`d`) to its root, and the way up to the tower is kept open
  keep: { s: 15, d: 18, lane: 3.2 },
  tents: [10, 9, 6, 3],    // tents standing, by stage
  framed: [0, 4, 8, 9],    // lots with a frame or a house on them, by stage
  built: [0, 0, 3, 5],     // of those, finished houses (the first ones framed)
  beds: [0, 6, 6, 6],      // garden beds dug
  // (a house's floor is cut `sink` into the hill at its back, so its plinth in front is the fall under it less that)
  lot: { hw: 3.1, hd: 2.5, sink: 1.8, rows: [{ h: 4.4, s: [16, 71] }, { h: 8.8, s: [22, 55], hw: 2.8, hd: 2.1 }], every: 11, apart: 1.2 },
  tower: { half: 2.3, from: 21, to: 44, ground: 7, heights: [0, 5.5, 13, 13] },   // (heights: the top of its stonework above its foot, by stage)
  bed: { hw: 3.4, rows: 5, gap: 1.05, at: [{ h: 10.4, s: [64, 73, 82, 91] }, { h: 6.3, s: [86, 95, 104] }] },
  crane: { s: -5.6, d: 4.6, half: 1.9, deck: 1.55 },
  // the four posts' middles from the tower's, half of one, and how high they stand; and the scaffolding round the tower:
  // how far its stair is off the stone, its poles (outside the stair and the gallery), and the stair's first landing off the hill
  posts: { at: 3, half: 0.225, h: 4 }, scaffold: { clear: 0.4, poles: 2.5, start: 0.1 },
  // a house or a frame above its floor: its walls, the rise of its roof, how far the roof stands out past the walls (along the front, and before it);
  // its footing past its walls; its door (as a share of `hw`; `doorway` its width and height), the landing before a finished one's and the
  // steps down along the front from it; and its windows: along the front (shares of `hw`; one more in the gable end), their middle over the floor, their size
  house: { wall: 3, rise: 2, eave: [0.4, 0.45], footing: 0.2, door: -0.1, doorway: [1, 2], landing: { hw: 0.75, deep: 0.9 }, tread: 0.32, step: 0.3, windows: [-0.62, 0.55], sash: { y: 1.75, w: 0.85, h: 0.95 } },
  stack: { hw: 1.1, hd: 2.7 },   // a stack of timber, lying along its own z
  // where you stand at a place: this far out from what is before you (a tent's front, a landing, a stack's side), and at the board from the tower's middle
  stand: 0.9, board: 5.7,
  bench: { s: 5.2, d: 22 },      // the plank on two stones by the four posts, before there is anything to climb
  // the trodden paths, by [s, d]: dry (`dry` above the sea at the least: townsfolk go no lower), and round everything that stands
  // at any look. The `point` squeezes by between a tent and the water: room for you, none for the townsfolk. By the chandler's tent there are two ways, before it and behind it: whoever is at a place, one stays open
  dry: 1.2,
  paths: [
    { id: 'up', w: 2.2, at: [[0, 7.4], [0, 13], [0, 18.6]] },
    { id: 'foot', w: 1.4, at: [[0, 17.8], [-4.4, 18.9], [-6.5, 22], [-6.7, 26.5], [-6.3, 29.6], [-4.4, 31.4]] },
    { id: 'beach', w: 1.4, at: [[0, 12.6], [6, 12.9], [11.3, 12.2], [16, 11.3], [20.4, 11.9], [23.6, 14.2], [27.4, 16.4], [31.4, 16.2], [36, 15.2], [40.4, 16.4], [42.6, 19.4], [47, 20.2], [51, 20.4], [54, 22.9], [56.6, 23.8], [59.4, 23.2], [61.4, 21.2], [64, 19.8], [67.4, 19.6]] },
    { id: 'point', w: 1, at: [[67.4, 19.6], [70.4, 18.6], [73.4, 17.4], [76.2, 17.3], [78.6, 18.4], [81.2, 20.2], [85, 21.4], [90, 19.7], [94.4, 19.4], [98.6, 20.8]] },
    { id: 'behind', w: 1.4, at: [[0, 17.8], [7.5, 18.2], [12.6, 19.2], [17.6, 20.6], [21.8, 19.4], [24.6, 16.8], [27.4, 16.4]] },
    { id: 'west', w: 1.4, at: [[0, 12.6], [-5, 14], [-10, 14.9], [-14.6, 14.8], [-17.6, 16.8], [-23, 17.2], [-27.6, 16.9]] },
    { id: 'hill', w: 1.2, at: [[31.4, 16.2], [31.6, 19.6], [33.4, 23], [34.1, 26], [34.2, 28.2]] },
    { id: 'row', w: 1, at: [[42.6, 19.4], [43.3, 22], [43.35, 25], [43.5, 26.8], [43.9, 28.1], [44.5, 29.3], [45.7, 30], [47.6, 30.6], [49.2, 31], [51.6, 31.5]] },
    { id: 'beds', w: 1.6, at: [[81.2, 20.2], [81.4, 24.4], [80.8, 29], [79.4, 32.4], [76.4, 33.8], [70, 33.6], [64, 33.5]] },
    { id: 'lowBeds', w: 1.6, at: [[81.4, 24.4], [84.4, 26.4], [89, 26.8], [93.4, 28]] },
  ],
  // what ground each kind of thing takes: at least `min` above the sea under all of it, and no more than `step` of fall across it
  ground: {
    tent: { min: 0.8, step: 3 }, fire: { min: 0.6, step: 1.2 }, stack: { min: 0.6, step: 2.2 },
    lot: { min: 1.5, step: 4.2 }, tower: { min: 3, step: 5 }, bed: { min: 2, step: 6 }, crane: { min: AGROUND, step: 3 },
  },
};

/**
 * What stands ashore by the fishing jetty's pier (sea-saltmarsh.js draws it), in the pier's own space: x across it, z out
 * along it from where its planks begin. Racks of nets [x, z, yaw] and baskets [x, z, yaw]; none stands under `least` above the sea.
 */
export const JETTY = { racks: [[-8, -3, 0.5], [8.5, -5, -0.4], [-13, -9, 1.2]], baskets: [[-4.5, -1.5, 0], [-5.6, -2.4, 1], [4.6, -2.5, 2]], least: 0.6 };

/** The floor of a lot, and the foot of the tower's stonework, on the ground `G` ({ lo, hi }) under each: cut into the hill at the back. */
export const lotFloor = (G) => Math.max(G.lo + 0.3, G.hi - CAMP.lot.sink);
export const towerFoot = (G) => Math.max(G.lo + 0.3, G.hi - 1);

/** A point of a piece's own space (x along its front, z out of its door) in the island's. */
const within = (P, lx, lz) => ({ x: P.x + lx * Math.cos(P.yaw) + lz * Math.sin(P.yaw), z: P.z - lx * Math.sin(P.yaw) + lz * Math.cos(P.yaw) });

/** The camp's own measures on an island with a dock: at(s, d) and back, the island's height, and the yaw that faces the sea. */
export function campFrame(I) {
  const D = I.dock, ox = Math.cos(D.angle), oz = Math.sin(D.angle), tx = -oz, tz = ox, root = D.coastR;
  return {
    root, sea: headingOf(ox, oz),
    at: (s, d) => ({ x: ox * (root - d) + tx * s, z: oz * (root - d) + tz * s }),
    sd: (x, z) => ({ s: x * tx + z * tz, d: root - (x * ox + z * oz) }),
    h: (x, z) => islandHeight(I, I.x + x, I.z + z),
  };
}

/** The lowest and highest ground under a rectangle (x, z, yaw, hw, hd): its corners, the middles of its sides and its middle. */
export function groundUnder(F, P) {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  let lo = Infinity, hi = -Infinity;
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
    const h = F.h(P.x + u * P.hw * c + v * P.hd * s, P.z - u * P.hw * s + v * P.hd * c);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  return { lo, hi };
}

/** Is (x, z) on the pier's own ground: by its root among the jetty's racks, or on the way from the pier up to the tower? */
export function onPier(F, x, z, pad = 0, tower = null) {
  const { s, d } = F.sd(x, z), K = CAMP.keep;
  if (Math.abs(s) < K.s + pad && d < K.d + pad) return true;
  return !!tower && Math.abs(s) < K.lane + pad && d < F.sd(tower.x, tower.z).d;
}

// how far inland along `s` the ground first stands `H` above the sea (walking in from the water), or null
function contour(F, s, H) {
  let last = F.h(...xz(F.at(s, -6)));
  for (let d = -5.5; d <= 80; d += 0.5) {
    const h = F.h(...xz(F.at(s, d)));
    if (h >= H) return d - 0.5 * (h - H) / Math.max(1e-6, h - last);
    last = h;
  }
  return null;
}
const xz = (p) => [p.x, p.z];

// the yaw that faces downhill at (x, z): towards the water; the dock's own way on flat ground
function downhill(F, x, z) {
  const gx = F.h(x + 3, z) - F.h(x - 3, z), gz = F.h(x, z + 3) - F.h(x, z - 3);
  return Math.hypot(gx, gz) < 0.25 ? F.sea : headingOf(-gx, -gz);
}

// a rectangle whose front is on the contour `H` at `s`, facing the water, `hd` deep behind it
function onContour(F, s, H, hw, hd) {
  const d = contour(F, s, H);
  if (d == null) return null;
  const front = F.at(s, d), yaw = downhill(F, front.x, front.z);
  const P = { x: front.x - Math.sin(yaw) * hd, z: front.z - Math.cos(yaw) * hd, yaw, hw, hd };
  return { ...P, ...groundUnder(F, P) };
}

const takes = (kind, P) => P && P.lo >= CAMP.ground[kind].min && P.hi - P.lo <= CAMP.ground[kind].step;
const apart = (A, B) => Math.hypot(A.x - B.x, A.z - B.z);

/**
 * New Saltmarsh at `stage` (0-3) on island `I` (Saffron Reach, in its own space: x, z
 * from its middle). Returns
 *   { stage, frame, tents, fires, stacks, tower, lots, beds, crane, exclusions, paths, places }
 * where every piece is { x, z, yaw, hw, hd, lo, hi } (the lowest and highest ground
 * under it) and, besides: a tent has `w`, `len` and `cloth`; a lot `state` ('frame' |
 * 'house'), `n` (the order it was built in), `row` and `hand`; the tower `height` (of its
 * stonework: 0 = only the four posts) and `bell`; a bed `rows`. `exclusions` are
 * [x, z, r], for the island's trees (not asked for the paths: they go round the trees there are). `paths` are ribbons
 * as a town's paving is ({ id, kind: 'path', w, pts: [{ x, z, px, pz }] }), and `places` campPlaces'.
 */
export function layoutCamp(I, stage = 0) {
  stage = Math.max(0, Math.min(CAMP.stages - 1, stage | 0));
  const F = campFrame(I), seed = I.seed | 0, T = CAMP.tower;

  // ---- the tower: on the pier's own line, on the first ground high enough behind the beach
  let tower = null;
  for (let d = T.from; d <= T.to && !tower; d += 1) {
    const p = F.at(0, d), P = { x: p.x, z: p.z, yaw: F.sea, hw: T.half, hd: T.half };
    const G = groundUnder(F, P);
    if (G.lo >= T.ground && G.hi - G.lo <= CAMP.ground.tower.step) tower = { ...P, ...G, height: T.heights[stage], bell: stage >= 3 };
  }

  // ---- the lots: a row above the beach and a row above that, built here and there along both (never one end first)
  const found = [];
  const rows = CAMP.lot.rows.map((R, row) => {
    const out = [];
    for (let s = R.s[0]; s <= R.s[1] + 0.01; s += CAMP.lot.every) {
      const P = onContour(F, s + (hash2(s, row, seed) - 0.5) * 2.4, R.h, R.hw || CAMP.lot.hw, R.hd || CAMP.lot.hd);
      if (!takes('lot', P) || onPier(F, P.x, P.z, 4, tower) || (tower && apart(P, tower) < 9)) continue;
      out.push({ ...P, row });
    }
    return out;
  });
  for (let k = 0; rows.some((R) => R[k]); k++) for (const R of rows) {
    const P = R[k];
    if (P && !found.some((Q) => apart(P, Q) < 2 * Math.hypot(P.hw, P.hd) + CAMP.lot.apart - 2.2)) found.push(P);
  }
  const along = found.map((P) => ({ P, s: F.sd(P.x, P.z).s })).sort((a, b) => a.s - b.s);
  const all = along.map((A, i) => ({ P: A.P, k: (i * 0.618) % 1 })).sort((a, b) => a.k - b.k).map((A) => A.P);
  // (`hand`: which end of its front the steps up to its door come from, 1 its own +x: the one farther from any neighbour it will ever have)
  const gapAt = (P, m) => { const e = within(P, m * P.hw, P.hd + 1); return Math.min(...all.filter((Q) => Q !== P).map((Q) => apart(e, Q))); };
  const lots = all.slice(0, CAMP.framed[stage]).map((P, n) => ({ ...P, n, state: n < CAMP.built[stage] ? 'house' : 'frame', hand: gapAt(P, 1) >= gapAt(P, -1) ? 1 : -1 }));

  // ---- the gardens: beds of furrows along the slope behind the camp's far end
  const beds = [];
  for (const R of CAMP.bed.at) for (const s of R.s) {
    const hd = (CAMP.bed.rows - 1) * CAMP.bed.gap / 2 + 0.5, P = onContour(F, s, R.h, CAMP.bed.hw, hd);
    if (!takes('bed', P) || all.some((Q) => apart(P, Q) < 7.5) || beds.some((Q) => apart(P, Q) < 7)) continue;
    beds.push({ ...P, rows: CAMP.bed.rows });
  }
  beds.length = Math.min(beds.length, CAMP.beds[stage]);

  // ---- the camp on the beach: tents in two rows along it and two on the pier's other side, fires before them, timber
  const clear = (P, r) => !onPier(F, P.x, P.z, 1.5, tower) && (!tower || apart(P, tower) > r + 5);
  const tentAt = [];
  for (let k = 0; k < 9; k++) tentAt.push([18 + k * 9.5, k % 2 ? 3.1 : 1.7]);
  tentAt.push([-29, 2.2], [-41, 2.4], [23, 4.8], [42, 4.8], [61, 4.8], [80, 4.8]);
  const pitched = [];
  for (const [i, [s, H]] of tentAt.entries()) {
    const w = 3.2 + hash2(i, 1, seed) * 1.6, len = 4 + hash2(i, 2, seed) * 2.2;
    let P = onContour(F, s + (hash2(i, 3, seed) - 0.5) * 3, H, w * 0.5, len * 0.5);
    if (P) { P.yaw += (hash2(i, 4, seed) - 0.5) * 0.7; P = { ...P, ...groundUnder(F, P) }; }
    if (!takes('tent', P) || !clear(P, 3) || pitched.some((Q) => apart(P, Q) < 7)) continue;
    pitched.push({ ...P, w, len, cloth: i, s });
  }
  // the tents that have made way: any a lot or a bed now stands on, then from the pier's end of the beach on
  const standing = pitched.filter((P) => !lots.some((Q) => apart(P, Q) < 7) && !beds.some((Q) => apart(P, Q) < 6))
    .sort((a, b) => b.s - a.s).slice(0, CAMP.tents[stage]);

  const spot = (kind, s, H, half, yawOff = 0) => {
    const P = onContour(F, s, H, half, half);
    if (!takes(kind, P) || !clear(P, 2) || standing.some((Q) => apart(P, Q) < 4.5) || lots.some((Q) => apart(P, Q) < 6)) return null;
    return { ...P, yaw: P.yaw + yawOff };
  };
  const fires = [[27.5, 1.2], [65.5, 1.2], [84.5, 1.2]].map(([s, H]) => spot('fire', s, H, 1)).filter(Boolean);
  const stacks = [[-21, 1.5, 0.3], [47, 1.1, 1.5], [104, 1.6, -0.4]].map(([s, H, r]) => spot('stack', s, H, 1.6, r)).filter(Boolean);

  // ---- the crane: on a staging beside the pier's root, from the third look on
  let crane = null;
  if (stage >= 2) {
    const C = CAMP.crane, p = F.at(C.s, C.d), P = { x: p.x, z: p.z, yaw: F.sea, hw: C.half, hd: C.half };
    crane = { ...P, ...groundUnder(F, P), deck: C.deck };
  }

  const exclusions = [
    ...standing.map((P) => [P.x, P.z, P.len * 0.6 + 2]), ...fires.map((P) => [P.x, P.z, 4]), ...stacks.map((P) => [P.x, P.z, 4]),
    ...lots.map((P) => [P.x, P.z, 7]), ...beds.map((P) => [P.x, P.z, 6]), ...(tower ? [[tower.x, tower.z, 9]] : []),
  ];
  // ---- on foot: the paths, and the places (three of them in the first houses finished, once there are any)
  const O = F.at(0, 0), sea = { ...O, yaw: F.sea };
  const paths = CAMP.paths.map((P) => ({ id: P.id, ...trail(sea, P.at.map(([s, d]) => [-s, -d]), P.w) }));
  const homes = CAMP.built[stage] ? lots.slice(0, CAMP.built.find((n) => n > 0)) : null;
  const places = campPlaces({ frame: F, tents: standing, stacks, tower, homes });
  return { stage, frame: F, tents: standing, fires, stacks, tower, lots, beds, crane, exclusions, paths, places };
}

/**
 * Where each of the port screen's places is: [{ id, lot, x, z, yaw }], a spot on the ground facing what it is at, as a
 * town's are (ashore/town-level.js placesFor).
 *   board                    before the tower, and before the four posts it goes up in: the same spot at every look
 *   shipwright               by the stack of timber nearest the pier, on its side toward it
 *   chandler, tailor, paint  while there are only tents, the one nearest the pier, the next along the same side, and the
 *                            nearest on the pier's other side; then the houses finished first (`homes`: the three of
 *                            the look that has any, so that nobody moves again), the nearest the pier first
 */
export function campPlaces({ frame: F, tents, stacks, tower, homes = null }) {
  const from = (P) => F.sd(P.x, P.z).s, near = (list) => [...list].sort((a, b) => Math.abs(from(a)) - Math.abs(from(b))), H = CAMP.house;
  const front = (id, P, lx, out) => ({ id, lot: P, ...within(P, lx, P.hd + out), yaw: P.yaw + Math.PI });
  const stack = near(stacks)[0], side = [1, -1].map((e) => within(stack, e * (CAMP.stack.hw + CAMP.stand), 0)), k = Math.abs(from(side[0])) < Math.abs(from(side[1])) ? 0 : 1;
  const out = [
    { id: 'board', lot: tower, ...within(tower, 0, CAMP.board), yaw: tower.yaw + Math.PI },
    { id: 'shipwright', lot: { ...stack, ...CAMP.stack }, ...side[k], yaw: stack.yaw + (k ? 1 : -1) * Math.PI / 2 },
  ];
  const first = near(tents)[0], mine = (P) => Math.sign(from(P)) === Math.sign(from(first)), shops = homes ? near(homes) : [first, near(tents.filter(mine))[1], near(tents.filter((P) => !mine(P)))[0]];
  for (const [i, id] of ['chandler', 'tailor', 'paint'].entries()) out.push(homes ? front(id, shops[i], H.door * shops[i].hw, H.footing + H.landing.deep + CAMP.stand) : front(id, shops[i], 0, CAMP.stand));
  return out;
}

/**
 * The steps up to the door of a finished house `P` (its floor stands as much as 2.5 m over the ground before it): a landing at the
 * door and a flight down along the house's front, on the side `m` (1: its own +x). In the house's own space, over its floor:
 * [{ lx, lz, hw, hd, top }], the landing first, each built up from the ground. `ground(x, z)`: the island's height.
 */
export function doorSteps(P, floor, ground, m = 1) {
  const H = CAMP.house, L = H.landing, lx = H.door * P.hw, lz = P.hd + H.footing + L.deep / 2, out = [{ lx, lz, hw: L.hw, hd: L.deep / 2, top: 0 }];
  for (let k = 0; k < 12; k++) {
    const x = lx + m * (L.hw + H.tread * (k + 0.5)), top = -H.step * (k + 1), p = within(P, x, lz);
    if (floor + top <= ground(p.x, p.z) + 0.05) break;
    out.push({ lx: x, lz, hw: H.tread / 2, hd: L.deep / 2, top });
  }
  return out;
}

/**
 * What is wrong with a camp's layout at one stage, as a list of sentences (empty = it
 * stands): everything on ground that takes it (CAMP.ground), clear of the pier's root
 * and of the way up to the tower, nothing on top of anything else, the paths dry and under
 * nothing, and the counts the stage asks for.
 */
export function validateCamp(L) {
  const errors = [], F = L.frame, st = L.stage, say = (m) => errors.push(`stage ${st}: ${m}`);
  const groups = { tent: L.tents, fire: L.fires, stack: L.stacks, lot: L.lots, bed: L.beds, tower: L.tower ? [L.tower] : [], crane: L.crane ? [L.crane] : [] };
  for (const [kind, list] of Object.entries(groups)) for (const [i, P] of list.entries()) {
    const G = groundUnder(F, P), need = CAMP.ground[kind], at = `${kind} ${i} at ${P.x.toFixed(0)}, ${P.z.toFixed(0)}`;
    if (G.lo < need.min) say(`${at} stands on ground ${G.lo.toFixed(1)} m above the sea (it needs ${need.min})`);
    if (G.hi - G.lo > need.step) say(`${at} has ${(G.hi - G.lo).toFixed(1)} m of fall under it (${need.step} at the most)`);
    if (kind !== 'crane' && kind !== 'tower' && onPier(F, P.x, P.z, 0, L.tower)) say(`${at} is on the pier's ground or in the way up to the tower`);
  }
  if (!L.tower) say('there is nowhere for the bell tower on the pier\'s line');
  else if (Math.abs(F.sd(L.tower.x, L.tower.z).s) > 0.5 || F.sd(L.tower.x, L.tower.z).d < CAMP.keep.d) say('the bell tower should stand on the pier\'s own line, behind its root');
  if (L.crane) {
    const { s, d } = F.sd(L.crane.x, L.crane.z);
    if (Math.abs(s) < 2.1 + L.crane.hw || Math.abs(s) > 9 || d > 8) say('the crane should stand beside the pier at its root, not on it');
  }
  const solid = [...L.lots.map((P) => ({ ...P, r: Math.hypot(P.hw, P.hd), what: 'a lot' })), ...L.beds.map((P) => ({ ...P, r: 3, what: 'a garden bed' })),
    ...(L.tower ? [{ ...L.tower, r: L.tower.hw + 2, what: 'the tower' }] : []), ...L.tents.map((P) => ({ ...P, r: 1.6, what: 'a tent' })), ...L.fires.map((P) => ({ ...P, r: 1, what: 'a fire' }))];
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const A = solid[i], B = solid[j], gap = apart(A, B) - (A.r + B.r) * 0.72;
    if (gap < 0) say(`${A.what} and ${B.what} stand on each other at ${A.x.toFixed(0)}, ${A.z.toFixed(0)}`);
  }
  // (the paths: the middle and both edges, every step of the way)
  const H = CAMP.house, over = [...L.tents.map((P) => ['a tent', P, 0]), ...L.lots.map((P) => [`a ${P.state}`, P, H.footing]), ...L.beds.map((P) => ['a garden bed', P, 0]), ...L.fires.map((P) => ['a fire', P, 0]),
    ...L.stacks.map((P) => ['the timber', { ...P, ...CAMP.stack }, 0]), ...(L.tower ? [['the tower', L.tower, CAMP.scaffold.poles]] : []), ...(L.crane ? [['the crane', L.crane, 0]] : [])];
  for (const R of L.paths) {
    const bad = new Set();
    for (const p of R.pts) for (const e of [-1, 0, 1]) {
      const x = p.x + p.px * e * R.w / 2, z = p.z + p.pz * e * R.w / 2;
      for (const [what, P, grow] of over) { const dx = x - P.x, dz = z - P.z, c = Math.cos(P.yaw), s = Math.sin(P.yaw); if (Math.abs(dx * c - dz * s) < P.hw + grow && Math.abs(dx * s + dz * c) < P.hd + grow) bad.add(`runs under ${what}`); }
      if (!e && R.id !== 'up' && F.h(x, z) < CAMP.dry) bad.add('goes down where it is wet');
    }
    for (const b of bad) say(`the path '${R.id}' ${b}`);
  }
  const houses = L.lots.filter((P) => P.state === 'house').length;
  if (L.tents.length !== CAMP.tents[st]) say(`${L.tents.length} tents (${CAMP.tents[st]} wanted)`);
  if (L.lots.length !== CAMP.framed[st] || houses !== CAMP.built[st]) say(`${L.lots.length} lots with ${houses} houses (${CAMP.framed[st]} with ${CAMP.built[st]} wanted)`);
  if (L.beds.length !== CAMP.beds[st]) say(`${L.beds.length} garden beds (${CAMP.beds[st]} wanted)`);
  if (L.fires.length < 2 || L.stacks.length < 2) say(`${L.fires.length} fires and ${L.stacks.length} stacks of timber (two of each at the least)`);
  if (!!L.crane !== st >= 2) say('the crane comes with the third look, and stays');
  return errors;
}
