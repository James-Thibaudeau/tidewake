// Set pieces (Phase 18.4): the one thing you remember an island by. Each
// ordinary island has one (a windmill, a ruined lighthouse, a ring of standing
// stones…), standing where its plan puts the top, or down in the ravine or the
// hole on a Gorge or a Sinkhole. It is seen from the sea as a small model on
// the island (world.js, set-piece-art.js), and once you've been ashore the
// chart's card for the island says what it is (set-piece-text.js).
//
// Here are the rules, pure (no three.js) so tools/check.mjs runs them in Node:
// - SET_PIECES: each kit, the biomes and plans it fits, how much ground it
//   takes (`r`, and `keep`: what grows keeps this far off), and what you bump
//   into (`solids`, in its own space: +z is its front, which faces the way you
//   come up). set-piece-art.js and set-piece-more.js draw each one to these numbers.
// - assignPieces: which kit each ordinary island of a sea has (`I.piece`), with
//   no dice: island by island, always the one with the fewest kits still open to
//   it, each taking a kit no island within APART has, the one its biome has least
//   of (then the one its neighbours will miss least, then by its seed). world.js
//   calls it once the world is made.
// - placePiece: where on a laid-out level it stands (layout.piece), called by
//   modules.js last of all, after the crabs, the gulls and the flower, and with
//   no dice: nothing else on the island moves, so no island needs a new `lv`.
//   It stands on level, dry ground near the top (or the floor), clear of the
//   way, the lanterns, the coins, the gold, the vault, the chest, the flower,
//   the crabs' lines and the gulls' patches, and a plain walk from the way
//   (`stand` and `from`: where you stand to look at it, and the point of the
//   way you walk there from).
import { TAU, clamp, lerp } from '../util.js';
import { cyl, obox } from './shapes.js';
import { toWorld } from './stairs.js';
import { colliderPlan, insidePoly, nearPlan } from './kit.js';
import { onCrabLine, clearGround } from './critters.js';
import { planFor } from './plans.js';
import { ordinaryIsland } from './island-moves.js';

// Every plan, for the kits that fit all of them.
const ALL = ['climb', 'ring', 'twin', 'islets', 'spine', 'horn', 'cove', 'tower', 'terraces', 'gorge', 'sinkhole', 'falls'];
const BUT = (...not) => ALL.filter((p) => !not.includes(p));
// Plans whose set piece stands halfway, down on the floor (in the ravine, in the hole), where there's room.
export const LOW = ['gorge', 'sinkhole'];

// A solid, in a kit's own space: cyl [x, z, r, h], or box [x, z, hx, hz, h, turn] (turn about y, radians); `tag` its surface, stone if none.
const c = (x, z, r, h, tag) => ({ cyl: [x, z, r, h], tag });
const b = (x, z, hx, hz, h, turn = 0) => ({ box: [x, z, hx, hz, h, turn] });

// The standing stones: five round a flat altar, the front left open.
const STONES = [0, 1, 2, 3, 4].map((i) => ({ a: Math.PI / 2 + ((i + 0.5) / 5.5) * TAU + 0.3, h: [2.2, 1.9, 2.5, 1.85, 2.05][i] }));
export const STONE_RING = 2.2;
// The basalt organ: columns in two rows across the back, tallest in the middle (x, z, r, h).
export const ORGAN = [
  [-1.6, -0.3, 0.36, 1.9], [-1.0, -0.55, 0.42, 2.7], [-0.35, -0.7, 0.45, 3.9], [0.3, -0.7, 0.45, 4.6], [0.95, -0.55, 0.42, 3.4], [1.55, -0.3, 0.38, 2.3],
  [-1.25, 0.25, 0.34, 1.95], [-0.6, 0.05, 0.4, 2.4], [0.05, 0.0, 0.4, 3.0], [0.7, 0.05, 0.38, 2.6], [1.3, 0.3, 0.34, 2.0],
];
// The whale's bones: rib pairs along the spine (x), their feet out to either side (z).
export const RIBS = [-1.35, -0.6, 0.15, 0.9];
export const RIB_SPAN = 1.15;
// The hot spring's rim: rocks round a pool.
export const RIM = { n: 9, r: 1.75, rock: 0.42, h: [0.55, 0.62, 0.5, 0.6, 0.66, 0.52, 0.58, 0.64, 0.5] };

// The fort: its broken wall along the back, a block at a time (x, half its width, height), and the wall's middle and half its thickness (z).
export const FORT = { z: -1.0, hz: 0.34, wall: [[-0.3, 0.55, 2.3], [0.7, 0.45, 2.3], [1.45, 0.3, 1.25], [1.86, 0.16, 0.6]], turret: { x: -1.35, z: -0.8, r: 0.88, h: 3.0 }, gun: { x: 0.55, z: 0.75, turn: 0.5 } };
// The watchtower's legs: this far out at the ground, and at the platform they carry.
export const LEGS = { foot: 1.0, head: 0.82, top: 4.0 };
// The hermit's garden: a raised bed beside the hut, low enough to walk over.
export const BED = { x: 1.35, z: 0.2, hx: 0.75, hz: 1.1, h: 0.46 };
// The waterfall shrine: the rock the water comes over (its middle, half sizes and height), the fall down its face (from y), the pool under it and the shrine beside.
export const SHRINE = { rock: { x: 0, z: -1.0, hx: 1.6, hz: 0.65, h: 3.3 }, fall: { x: -0.5, y: 3.0, z: -0.22, wide: 0.8 }, pool: { x: -0.5, z: 0.6, r: 1.1, h: 0.42 }, house: { x: 1.2, z: 0.45 } };
// (its rim: stones round the front of the pool, from the rock on one side to the shrine on the other; the water inside is a paddle deep)
export const POOL_RIM = Array.from({ length: 10 }, (_, k) => { const a = -0.45 + (k / 9) * (Math.PI + 0.9); return [SHRINE.pool.x + Math.cos(a) * SHRINE.pool.r, SHRINE.pool.z + Math.sin(a) * SHRINE.pool.r, 0.2 + (k % 3) * 0.035]; });
// The smugglers' cave: its hump of rock, its mouth (half as wide, as high), and the boom over it that swings the goods in.
export const CAVE = { hx: 1.95, z: -0.55, hz: 1.05, h: 2.7, mouth: 0.78, high: 1.7, boom: { x: 0.75, z: -0.45, top: 4.7 } };
// The ship in the ice: her bow, broken off aft (z from, to), half as wide and as high there, tipped up by `rake`.
export const BOW = { aft: -1.75, stem: 0.75, half: 1.15, high: 3.0, rake: 0.32 };
// The keeper's cottage: its walls (middle, half sizes, height of the eaves and of the ridge) and its signal mast.
export const COTTAGE = { x: -0.45, z: -0.45, hx: 1.3, hz: 0.88, eaves: 1.7, ridge: 2.75, mast: { x: 1.55, z: 0.45, top: 6.3 } };
// The turtles' beach: the sand they come up on (you walk on it), and the carved post that says to mind them.
export const BEACH = { r: 2.2, h: 0.24, post: { x: 1.15, z: -1.15, top: 3.7 }, turtle: { x: -0.75, z: 0.05, turn: 0.5 } };
// The half-built hull: half her length, half her beam, her keel's height on the blocks and her sheer's, and the sheerlegs over her.
export const HULL = { half: 2.15, beam: 0.92, keel: 0.5, sheer: 1.95, legs: { x: -0.35, foot: 1.75, top: 5.4 } };

/**
 * The kits. biomes, plans: what it fits. r: the ground it takes (a circle round
 * its middle, level and clear); keep: what grows stays outside this; tall: how
 * high it stands (m, ashore), for the camera and the gallery. solids: what you
 * bump into, in its own space (+z its front). level: how far the ground under it
 * may rise and fall, for one that lies low on it (SLOPE for the rest). shore: it
 * belongs on the sand by the way up from the landing, not at the top, where there's room;
 * it is a bank of sand itself, and lies on the highest ground under it, not the lowest.
 * body: how high the part to see is, without its mast, boom, legs or rock, for how much of a hill at sea may stand over its foot.
 */
export const SET_PIECES = {
  windmill: { biomes: ['temperate', 'rocky'], plans: BUT('gorge', 'sinkhole'), r: 1.7, keep: 3.8, tall: 7.4,
    solids: [c(0, 0, 1.45, 5.7)] },
  lighthouse: { biomes: ['temperate', 'rocky', 'cold', 'tropical'], plans: BUT('gorge', 'sinkhole'), r: 1.9, keep: 2.8, tall: 6.6,
    solids: [c(0, 0, 1.5, 6.4)] },
  stones: { biomes: ['temperate', 'rocky', 'cold', 'volcanic'], plans: ALL, r: 2.75, keep: 3.2, tall: 2.5,
    solids: [...STONES.map((s) => b(Math.cos(s.a) * STONE_RING, Math.sin(s.a) * STONE_RING, 0.26, 0.4, s.h, -s.a)), b(0, 0, 0.75, 0.45, 0.42)] },
  bones: { biomes: ['tropical', 'cold', 'rocky', 'temperate'], plans: BUT('tower'), r: 2.6, keep: 3.1, tall: 2.6,
    solids: [b(1.95, 0, 0.5, 0.45, 0.85), ...RIBS.flatMap((x) => [c(x, RIB_SPAN, 0.17, 2.2), c(x, -RIB_SPAN, 0.17, 2.2)])] },
  bell: { biomes: ['temperate', 'tropical', 'rocky', 'cold'], plans: BUT('sinkhole'), r: 1.45, keep: 2.2, tall: 3.1,
    solids: [c(-1.05, 0, 0.17, 2.9), c(1.05, 0, 0.17, 2.9)] },
  spring: { biomes: ['volcanic', 'cold'], plans: ALL, r: 2.3, keep: 2.8, tall: 0.7,
    solids: RIM.h.map((h, i) => c(Math.cos((i / RIM.n) * TAU) * RIM.r, Math.sin((i / RIM.n) * TAU) * RIM.r, RIM.rock, h)) },
  organ: { biomes: ['volcanic', 'rocky', 'cold'], plans: ALL, r: 2.2, keep: 2.8, tall: 4.6,
    solids: ORGAN.map(([x, z, r, h]) => c(x, z, r, h)) },
  clam: { biomes: ['tropical'], plans: BUT('tower'), r: 1.8, keep: 2.4, tall: 1.6,
    solids: [c(0, 0.15, 1.3, 0.6), b(0, -0.95, 1.2, 0.28, 1.55)] },
  watchtower: { biomes: ['temperate', 'rocky', 'tropical', 'volcanic'], plans: BUT('gorge', 'sinkhole'), r: 1.75, keep: 2.6, tall: 7.4,
    solids: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => c(x * 0.95, z * 0.95, 0.17, LEGS.top)) },
  balloon: { biomes: ['temperate', 'tropical', 'rocky', 'cold'], plans: ALL, r: 2.45, keep: 3.1, tall: 3.4,
    solids: [c(0.75, 0, 1.4, 2.9), b(-0.65, 0, 0.45, 0.45, 1.3), c(-1.75, 0.1, 0.5, 0.85)] },
  hut: { biomes: ['temperate', 'tropical'], plans: ALL, r: 2.5, keep: 3.0, tall: 3.4,
    solids: [c(-0.85, -0.45, 1.1, 2.2), b(BED.x, BED.z, BED.hx, BED.hz, BED.h), c(BED.x, -0.45, 0.12, 1.75), c(-1.75, 0.8, 0.26, 0.62)] },
  fort: { biomes: ['tropical', 'temperate', 'rocky', 'volcanic'], plans: BUT('gorge', 'sinkhole'), r: 2.45, keep: 3.0, tall: 3.7,
    solids: [c(FORT.turret.x, FORT.turret.z, FORT.turret.r, FORT.turret.h), ...FORT.wall.map(([x, hx, h]) => b(x, FORT.z, hx, FORT.hz, h)),
      b(FORT.gun.x, FORT.gun.z, 0.36, 0.85, 0.95, FORT.gun.turn), c(-0.75, 0.75, 0.32, 0.42)] },
  face: { biomes: ['volcanic', 'tropical', 'rocky'], plans: ALL, r: 1.75, keep: 2.8, tall: 3.7,
    solids: [b(0, 0.05, 1.2, 0.95, 3.4)] },
  rowboat: { biomes: ['tropical', 'temperate'], plans: ALL, r: 1.6, keep: 3.2, tall: 6.2,
    solids: [c(0, 0, 0.5, 3.0)] },
  shrine: { biomes: ['temperate', 'tropical', 'rocky', 'volcanic'], plans: ALL, r: 2.45, keep: 3.0, tall: 3.8, body: 2.2,
    solids: [b(SHRINE.rock.x, SHRINE.rock.z, SHRINE.rock.hx, SHRINE.rock.hz, SHRINE.rock.h), c(SHRINE.pool.x, SHRINE.pool.z, SHRINE.pool.r - 0.1, 0.2, 'water'), ...POOL_RIM.map(([x, z, r]) => c(x, z, r, 0.55)), c(SHRINE.house.x, SHRINE.house.z, 0.5, 1.9)] },
  cave: { biomes: ['rocky', 'cold', 'volcanic', 'tropical'], plans: ALL, r: 2.55, keep: 3.0, tall: 4.8, body: CAVE.h,
    solids: [b(0, CAVE.z, CAVE.hx, CAVE.hz, CAVE.h), b(0, 0.7, 0.75, 0.3, 1.0), c(1.45, 0.95, 0.3, 0.8)] },
  figurehead: { biomes: ['cold'], plans: ALL, r: 2.3, keep: 3.0, tall: 5.2,
    solids: [b(0, -0.75, 1.15, 0.95, 3.0), c(0, 0.45, 0.85, 1.6), c(-1.45, 0.35, 0.6, 0.9), c(1.45, 0.1, 0.65, 1.2)] },
  cottage: { biomes: ['temperate', 'rocky', 'cold', 'volcanic'], plans: BUT('gorge', 'sinkhole'), r: 2.35, keep: 3.0, tall: 6.4, body: COTTAGE.ridge,
    solids: [b(COTTAGE.x, COTTAGE.z, COTTAGE.hx, COTTAGE.hz, 2.3), c(COTTAGE.mast.x, COTTAGE.mast.z, 0.2, 5.5)] },
  turtles: { biomes: ['tropical'], plans: ['ring', 'islets', 'horn'], r: 2.3, keep: 2.9, tall: 3.8, level: 0.44, shore: true,
    solids: [c(0, 0, BEACH.r + 0.08, -0.14, 'sand'), c(0, 0, BEACH.r - 0.1, 0.06, 'sand'), c(0, 0, BEACH.r - 0.3, BEACH.h, 'sand'), c(BEACH.post.x, BEACH.post.z, 0.2, 3.3), c(BEACH.turtle.x, BEACH.turtle.z, 0.68, 0.75)] },
  hull: { biomes: ['temperate', 'tropical', 'rocky', 'cold'], plans: BUT('tower', 'gorge', 'sinkhole'), r: 2.6, keep: 3.1, tall: 5.5, body: 2.2,
    solids: [b(0, 0, HULL.half, HULL.beam, 2.1), ...[-1, 1].map((s) => c(HULL.legs.x, s * HULL.legs.foot, 0.16, 2.2)), b(1.35, 1.7, 0.42, 0.2, 0.75)] },
};
export const PIECE_KINDS = Object.keys(SET_PIECES);

/** Does kit `k` fit an island of this biome on this plan? */
export const fits = (k, biome, plan) => !!SET_PIECES[k] && SET_PIECES[k].biomes.includes(biome) && SET_PIECES[k].plans.includes(plan);

// ------------------------------------------------------------- who has what
// No two islands within this many metres have the same set piece.
export const APART = 3000;
const hashOf = (I) => Math.imul((I.seed | 0) ^ 0x2c1b3c6d, 2246822519) >>> 0;

/** The kits that fit island I (by its biome and its plan). */
export function piecesFor(I, plan = planFor(I).plan) {
  return PIECE_KINDS.filter((k) => fits(k, I.biome, plan));
}

/**
 * Every ordinary island's set piece, as `I.piece` (null on any other island).
 * `planOf(I)` is its plan's name. Changes the islands in place; draws no dice.
 */
export function assignPieces(islands, planOf = (I) => planFor(I).plan) {
  const list = islands.filter((I) => { I.piece = null; return ordinaryIsland(I); });
  const ways = new Map(list.map((I) => [I, piecesFor(I, planOf(I))])), left = new Map(list.map((I) => [I, new Set(ways.get(I))]));
  const apart = (I, J) => Math.hypot(J.x - I.x, J.z - I.z), used = {}, todo = new Set(list.filter((I) => ways.get(I).length));
  while (todo.size) {
    // the island with the fewest kits still open to it goes next, before a neighbour takes its last
    const I = [...todo].reduce((a, b) => (left.get(b).size - left.get(a).size || ways.get(b).length - ways.get(a).length || b.id - a.id) < 0 ? b : a);
    todo.delete(I);
    let free = [...left.get(I)];
    // (none open: the one whose nearest twin is furthest off; tools/check.mjs says so)
    if (!free.length) {
      const gap = (k) => Math.min(...list.filter((J) => J.piece === k).map((J) => apart(I, J)));
      free = [ways.get(I).reduce((a, k) => (gap(k) > gap(a) ? k : a))];
    }
    const near = [...todo].filter((J) => apart(I, J) < APART);
    // of those, the one its biome has least of; then the one its neighbours still to come will miss least; then by its seed
    const count = (k) => used[I.biome + ':' + k] || 0, missed = (k) => near.reduce((n, J) => n + (left.get(J).has(k) ? 1 / left.get(J).size : 0), 0);
    const least = Math.min(...free.map(count)), few = free.filter((k) => count(k) === least), cost = Math.min(...few.map(missed)), tied = few.filter((k) => missed(k) < cost + 1e-9);
    I.piece = tied[hashOf(I) % tied.length];
    used[I.biome + ':' + I.piece] = count(I.piece) + 1;
    for (const J of near) left.get(J).delete(I.piece);
  }
  return islands;
}

/** Island I's set piece: the world's (I.piece), or for a made-up island one that fits, by its seed. */
export function pieceOf(I, plan = planFor(I).plan) {
  if (I.piece !== undefined) return I.piece;
  const ways = piecesFor(I, plan);
  return ways.length ? ways[hashOf(I) % ways.length] : null;
}

// ------------------------------------------------------------- where it stands
/** Kit k's solids at (x, y, z), turned by rot (its +z towards (sin rot, cos rot)), as colliders. */
export const pieceSolids = (k, x, y, z, rot) => solidsAt(SET_PIECES[k].solids, x, y, z, rot);
/** The same for any kit's list of solids (his last cairn's is not a set piece: far-cairn.js). */
function solidsAt(solids, x, y, z, rot) {
  return solids.map((s) => {
    const tag = s.tag || 'stone';
    if (s.cyl) { const [lx, lz, r, h] = s.cyl, [wx, wz] = toWorld(lx, lz, rot); return cyl(x + wx, z + wz, r, y - FOOTING, y + h, tag); }
    const [lx, lz, hx, hz, h, turn] = s.box, [wx, wz] = toWorld(lx, lz, rot);
    return obox(x + wx, y + (h - FOOTING) / 2, z + wz, hx, (h + FOOTING) / 2, hz, rot + turn, tag);
  });
}

// How far a kit's footing goes down into the ground (it stands on the lowest ground under it, so the ground under its
// highest side may stand this much over its foot), and how far the ground under it may rise and fall.
export const FOOTING = 1;
const SLOPE = 0.8;
// Walking to it: the grid the walk is looked for on (m), and the most a cell's step of it may rise or fall.
const CELL = 1, STEP = 0.5;

/** The nearest distance from (x, z) to the line from a to b. */
function toSeg(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
const toLine = (w, x, z) => { let d = Infinity; for (let i = 1; i < w.length; i++) d = Math.min(d, toSeg(x, z, w[i - 1][0], w[i - 1][1], w[i][0], w[i][1])); return w.length === 1 ? Math.hypot(x - w[0][0], z - w[0][1]) : d; };

/**
 * Where on the floor a Gorge's or a Sinkhole's set piece is wanted: the way's
 * lowest point after it has climbed (the ravine), or where a cave comes out (the
 * hole, walked into under its ring: caves.js), or null.
 */
export function floorOf(L) {
  const c = L.caves?.find((q) => !q.blind), e = c?.pts[c.pts.length - 1];
  if (c) return { x: e.x + e.tx * 2, y: c.y, z: e.z + e.tz * 2 };
  let top = -Infinity, best = null, deep = 2;
  for (const n of L.route) {
    if (!Number.isFinite(n.y)) continue;
    top = Math.max(top, n.y);
    if (n.type === 'ground' && top - n.y > deep) { deep = top - n.y; best = { x: n.x, y: n.y, z: n.z }; }
  }
  return best;
}

/**
 * The ground you can walk to from the way: a grid of CELL m over the whole
 * level, flooded from every point of its walks, a step at a time on dry open
 * ground that rises or falls no more than STEP a cell, never beside water or a
 * drop, nor in anything standing. `reach(x, z)` is the way there, [[x, z], …]
 * from a point of the walks to (x, z) (pulled straight where it can be), or null.
 */
export function walkable(L, plans, pools) {
  const T = L.T, half = (T.Rt || 120) * 1.05, n = Math.ceil((2 * half) / CELL) + 1, x0 = -half, z0 = -half;
  const at = (i, j) => [x0 + i * CELL, z0 + j * CELL];
  const H = new Float32Array(n * n), ok = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [x, z] = at(i, j); H[j * n + i] = T.groundAt(x, z); }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i, h = H[k];
    if (!(h >= 0.6)) continue;
    // (nothing beside it lower than a step, or water)
    let edge = false;
    for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) if (!(H[k + d] >= h - 1)) edge = true;
    if (!edge) ok[k] = 1;
  }
  // anything standing over a cell (a wall, a trunk, a rock), with room for you round it
  const cellOf = (x, z) => { const i = Math.round((x - x0) / CELL), j = Math.round((z - z0) / CELL); return i > 0 && j > 0 && i < n - 1 && j < n - 1 ? j * n + i : -1; };
  const pad = 0.6;
  for (const pl of plans) {
    for (let i = Math.max(1, Math.floor((pl.x0 - pad - x0) / CELL)); i <= Math.min(n - 2, Math.ceil((pl.x1 + pad - x0) / CELL)); i++) {
      for (let j = Math.max(1, Math.floor((pl.z0 - pad - z0) / CELL)); j <= Math.min(n - 2, Math.ceil((pl.z1 + pad - z0) / CELL)); j++) {
        const k = j * n + i, h = H[k], [x, z] = at(i, j);
        if (!ok[k] || pl.y1 <= h + 0.15 || pl.y0 >= h + 1.7) continue;
        if ([[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]].some(([a, b]) => insidePoly(pl.foot, x + a, z + b))) ok[k] = 0;
      }
    }
  }
  for (let k = 0; k < n * n; k++) {
    if (!ok[k]) continue;
    const [x, z] = at(k % n, Math.floor(k / n));
    if ((L.snow && T.groundTag(x, z) === 'ice') || pools.some((P) => (P.r != null ? Math.hypot(P.x - x, P.z - z) < P.r + 0.6 : x > P.x0 - 0.6 && x < P.x1 + 0.6 && z > P.z0 - 0.6 && z < P.z1 + 0.6))) ok[k] = 0;
  }
  // flood from the walks
  const from = new Int32Array(n * n).fill(-1), seed = new Map(), queue = [];
  for (const w of L.walks || []) for (let s = 1; s < w.length && !w.y; s++) { // (not from a walk through a cave: caves.js)
    const len = Math.hypot(w[s][0] - w[s - 1][0], w[s][1] - w[s - 1][1]), m = Math.max(1, Math.ceil(len / (CELL * 0.5)));
    for (let t = 0; t <= m; t++) {
      const x = lerp(w[s - 1][0], w[s][0], t / m), z = lerp(w[s - 1][1], w[s][1], t / m), k = cellOf(x, z);
      if (k < 0 || !ok[k] || from[k] >= 0 || Math.abs(T.groundAt(x, z) - H[k]) > 0.3) continue;
      from[k] = k; seed.set(k, [x, z]); queue.push(k);
    }
  }
  // (no ledge inside a step: the ground between two cells, a little at a time, never rises more than a stair's step)
  const gentle = (k, m) => {
    const [ax, az] = at(k % n, Math.floor(k / n)), [bx, bz] = at(m % n, Math.floor(m / n));
    let last = H[k];
    for (let t = 1; t <= 4; t++) { const h = T.groundAt(lerp(ax, bx, t / 4), lerp(az, bz, t / 4)); if (!(Math.abs(h - last) <= 0.3)) return false; last = h; }
    return true;
  };
  const STEPS = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [1, 1, 1.42]];
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    for (const [di, dj, len] of STEPS) {
      const m = k + di + dj * n;
      if (!ok[m] || from[m] >= 0 || Math.abs(H[m] - H[k]) > STEP * len || !gentle(k, m)) continue;
      if (di && dj && (!ok[k + di] || !ok[k + dj * n])) continue; // (a corner cut only between two open cells)
      from[m] = k; queue.push(m);
    }
  }
  const clear = (x, z, avoid) => !avoid || Math.hypot(x - avoid.x, z - avoid.z) > avoid.r + 0.45;
  /** A straight line between two points, a little at a time on ground you walk to and round `avoid`: you can walk it. */
  const straight = (a, b, avoid) => {
    const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * 0.4)));
    let last = T.groundAt(a[0], a[1]);
    for (let t = 1; t <= m; t++) {
      const x = lerp(a[0], b[0], t / m), z = lerp(a[1], b[1], t / m), k = cellOf(x, z), h = T.groundAt(x, z);
      if (k < 0 || from[k] < 0 || !clear(x, z, avoid) || !(Math.abs(h - last) <= 0.25)) return false;
      last = h;
    }
    return true;
  };
  return {
    /**
     * The way on foot from the walks to (x, z), round the circle `avoid` ({ x, z, r }: the set piece, which isn't
     * there yet as the ground is flooded): back from there to the nearest point of the walks, then pulled straight.
     */
    reach(x, z, avoid = null) {
      const end = cellOf(x, z);
      if (end < 0 || from[end] < 0) return null;
      const back = new Map([[end, end]]), queue = [end];
      let hit = -1;
      for (let q = 0; q < queue.length && hit < 0; q++) {
        const k = queue[q];
        if (seed.has(k)) { hit = k; break; }
        for (const [di, dj, len] of STEPS) {
          const m = k + di + dj * n;
          if (from[m] < 0 || back.has(m) || Math.abs(H[m] - H[k]) > STEP * len || !gentle(m, k)) continue;
          const [mx, mz] = at(m % n, Math.floor(m / n));
          if (!clear(mx, mz, avoid) || (di && dj && (!ok[k + di] || !ok[k + dj * n]))) continue;
          back.set(m, k); queue.push(m);
        }
      }
      if (hit < 0) return null;
      const cells = [seed.get(hit)];
      for (let k = back.get(hit); k !== end; k = back.get(k)) cells.push(at(k % n, Math.floor(k / n)));
      cells.push([x, z]);
      const way = [cells[0]];
      for (let i = 0; i < cells.length - 1;) {
        let j = cells.length - 1;
        while (j > i + 1 && !straight(cells[i], cells[j], avoid)) j--;
        way.push(cells[j]); i = j;
      }
      return way;
    },
  };
}

/**
 * Where island I's set piece stands on its laid-out level L: { kind, x, y, z,
 * rot, place ('top' | 'low' | 'way' | 'shore'), stand: { x, y, z } (where you look at it
 * from), way: [[x, z], …] (from a point of the way on foot to `stand`), r, keep,
 * colliders }, or null where it can't (tools/check.mjs finds none in the world).
 */
export function placePiece(L, kind) {
  return SET_PIECES[kind] ? placeKit(L, kind, SET_PIECES[kind]) : null;
}

/**
 * placePiece for a kit that needn't be a set piece (his last cairn: far-cairn.js), the ground it takes and its solids
 * told as theirs are. One laid after the level's set piece keeps clear of it and of the way to it.
 */
export function placeKit(L, kind, K) {
  const T = L.T, R = K.r;
  const walks = (L.walks || []).filter((w) => w.length);
  const nodes = [...L.route, ...L.branches.flatMap((br) => br.nodes)].filter((n) => Number.isFinite(n.x));
  const plans = L.colliders.map(colliderPlan);
  const F = L.flower, way = F ? (F.from ? [F.from, [F.x, F.z]] : [[F.x, F.z]]) : null;
  const pools = [...(L.pools || []), ...(L.inland?.pools || [])];
  // is a circle of the kit's at (x, z) on dry, open ground, near enough level, clear of everything on the island? Its foot's height, or null
  const room = (x, z) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 12) * TAU, rr = i === 24 ? 0 : i < 12 ? R : R * 0.55, h = T.groundAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr);
      if (!Number.isFinite(h)) return null;
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    if (lo < 0.9 || hi - lo > (K.level ?? SLOPE)) return null;
    if (walks.some((w) => toLine(w, x, z) < R + 0.9)) return null;
    if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < R + 1 + (n.piece?.r || 0))) return null;
    if (L.pieces.some((p) => Math.hypot(p.cx - x, p.cz - z) < R + 0.6 + (p.r || Math.hypot(p.hx, p.hz)))) return null;
    if (L.keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + R)) return null;
    if (L.coins.some((q) => Math.hypot(q.x - x, q.z - z) < R + 0.7)) return null;
    if ([...L.caches, ...L.checkpoints, ...L.chests].some((q) => Math.hypot(q.x - x, q.z - z) < R + 1.2)) return null;
    if (L.vault && Math.hypot(L.vault.x - x, L.vault.z - z) < R + 1.2) return null;
    if (Math.hypot(L.spawn.x - x, L.spawn.z - z) < R + 5 || Math.hypot(L.exit.x - x, L.exit.z - z) < L.exit.r + R + 2) return null;
    if (way && toLine(way, x, z) < R + 1.2) return null;
    if (L.piece && (Math.hypot(L.piece.x - x, L.piece.z - z) < R + L.piece.keep + 0.6 || toLine(L.piece.way, x, z) < R + 1.2)) return null;
    if (onCrabLine(L.critters, x, z, R + 2.6) || L.critters?.gulls.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + R + 0.6)) return null;
    if (pools.some((P) => (P.r != null ? Math.hypot(P.x - x, P.z - z) < P.r + R + 0.8 : x > P.x0 - R - 0.8 && x < P.x1 + R + 0.8 && z > P.z0 - R - 0.8 && z < P.z1 + R + 0.8))) return null;
    for (const l of L.ladders || []) if (Math.hypot(l.x - x, l.z - z) < R + 2) return null;
    for (const v of L.vines || []) if ([v, v.from, v.to].some((q) => q && Math.hypot(q.x - x, q.z - z) < R + 2.5)) return null;
    for (const bo of L.boulders || []) if (bo.track.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < R + bo.r + 1)) return null;
    // nothing standing there: a wall, a trunk, a rock
    for (const pl of plans) {
      if (pl.y1 < lo - FOOTING || pl.y0 > hi + 3) continue;
      // (its sides, down to the kit's footing: a wall flush with the ground is still in the way of that)
      const by = pl.x0 < x + R && pl.x1 > x - R && pl.z0 < z + R && pl.z1 > z - R;
      if (by && pl.foot.some(([ax, az], i) => toSeg(x, z, ax, az, ...pl.foot[(i + 1) % pl.foot.length]) < R)) return null;
      if (pl.y1 < lo + 0.1) continue;
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * TAU, rr = i === 12 ? 0 : R + 0.2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
        if (nearPlan(pl, px, pz) && insidePoly(pl.foot, px, pz)) return null;
      }
    }
    // nothing round it to fall off or into, no ice and no gust (what makes a crab's bump safe: critters.js)
    if (!clearGround(L, x, z, x, z, R + 0.3, lo)) return null;
    return K.shore && !K.stones ? hi : lo; // (a bank of sand on the highest ground under it, stones on the lowest)
  };
  // where you stand to look at it, in front of it facing `to`, on the ground you walk to from the way
  const settle = (x, z, y, to, place, foot) => {
    const d = Math.hypot(to.x - x, to.z - z) || 1, ux = (to.x - x) / d, uz = (to.z - z) / d;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const cx = Math.cos(turn) * ux - Math.sin(turn) * uz, cz = Math.sin(turn) * ux + Math.cos(turn) * uz;
      const s = { x: x + cx * (R + 0.9), z: z + cz * (R + 0.9) }, w = foot.reach(s.x, s.z, { x, z, r: R });
      if (!w) continue;
      const rot = Math.atan2(s.x - x, s.z - z);
      return { kind, x, y, z, rot, place, stand: { x: s.x, y: T.groundAt(s.x, s.z), z: s.z }, way: w, r: R, keep: K.keep, colliders: solidsAt(K.solids, x, y, z, rot) };
    }
    return null;
  };
  // round a point, nearest first: rings out to `far`, starting on the side away from where you land
  let flood = null;
  const foot = () => (flood ||= walkable(L, plans, pools));
  const around = (A, place, near, far, ok = null) => {
    const a0 = Math.atan2(A.z - L.spawn.z, A.x - L.spawn.x);
    for (let d = near; d <= far; d += 0.75) {
      const n = Math.max(12, Math.round((TAU * d) / 1.4));
      for (let k = 0; k < n; k++) {
        const a = a0 + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * TAU) / n, x = A.x + Math.cos(a) * d, z = A.z + Math.sin(a) * d;
        if (ok && !ok(x, z)) continue;
        const y = room(x, z);
        if (y == null) continue;
        const got = settle(x, z, y, A, place, foot());
        if (got) return got;
      }
    }
    return null;
  };
  // open ground beside the way, `offs` to either side of it, nearest to A first
  const beside = (A, place, offs) => {
    const spots = [];
    for (const w of walks) for (let i = 1; i < w.length; i++) for (const t of [0.5, 1]) {
      const x = lerp(w[i - 1][0], w[i][0], t), z = lerp(w[i - 1][1], w[i][1], t), dx = w[i][0] - w[i - 1][0], dz = w[i][1] - w[i - 1][1], l = Math.hypot(dx, dz) || 1;
      for (const s of [1, -1]) for (const off of offs) {
        const p = { x: x - (dz / l) * off * s, z: z + (dx / l) * off * s, on: { x, z } };
        p.d = Math.hypot(p.x - A.x, p.z - A.z);
        spots.push(p);
      }
    }
    spots.sort((p, q) => p.d - q.d);
    for (const p of spots) {
      const y = room(p.x, p.z), at = y == null ? null : settle(p.x, p.z, y, p.on, place, foot());
      if (at) return at;
    }
    return null;
  };
  if (K.shore) {
    const sandy = around(L.spawn, 'shore', R + 5, R + 45, (x, z) => T.groundTag(x, z) === 'sand');
    if (sandy) return sandy;
  }
  const top = L.summit, low = LOW.includes(L.plan) ? floorOf(L) : null;
  // (down on it, that is, and not up on the bank it runs under)
  const down = L.caves?.length ? (x, z) => T.groundAt(x, z) < low.y + 1.5 : null;
  const got = (low && around(low, 'low', R + 1.5, R + (down ? 20 : 10), down)) || (top && around(top, 'top', R + 2.4, R + 16));
  if (got) return got;
  // no room up there (a ridge's crown is narrow): the open ground beside the way nearest the top (or the floor)
  return beside(low || top || L.spawn, 'way', [R + 1.6, R + 2.6, R + 4]);
}

// ------------------------------------------------------------- at sea
// At sea a set piece is a small model on the island (world.js), this many times its size ashore so it reads from the deck.
export const SEA_SCALE = 2.6;
// Below this an island is drawn as sand at sea (world.js: grass starts from 1.9 to 2.6 m up).
const SAND_TOP = 2;

/**
 * Where kit `kind` stands on island I at sea, in island space: { x, y, z, rot }
 * on the flattest of its high ground (`ground(lx, lz)`: the island as drawn),
 * on the lowest ground under it (its footing and a little of it go into the
 * rest), facing Port Haven; one that belongs on the shore, on the beach
 * (beachSpot). Null where nothing is high and flat enough.
 */
export function seaSpot(I, kind, ground) {
  const K = SET_PIECES[kind];
  if (!K) return null;
  if (K.shore) return beachSpot(I, K, ground);
  const r = K.r * SEA_SCALE, step = Math.max(3, I.r / 24), high = (K.body || K.tall) * SEA_SCALE;
  let best = null, flattest = null;
  for (let x = -I.r; x <= I.r; x += step) for (let z = -I.r; z <= I.r; z += step) {
    const h = ground(x, z);
    if (!(h > 2.5)) continue;
    let lo = h, hi = h;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, g = ground(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    if (lo < 1) continue;
    if (!flattest || hi - lo < flattest.spread) flattest = { x, z, y: lo, spread: hi - lo };
    // (on the lowest ground under it: the ground on its high side may stand over its foot, by its footing and a third of it,
    // and never by more than half of it: a hot spring is no taller than its rocks, and a cottage's mast says nothing of the cottage)
    if (hi - lo > Math.min(FOOTING * SEA_SCALE + high * 0.3, high * 0.5)) continue;
    const score = h - 3 * (hi - lo);
    if (!best || score > best.score) best = { x, z, y: lo, score };
  }
  // (an island all steep slopes: the flattest of it, up on its footing so the slope doesn't bury it)
  if (!best && flattest) best = { ...flattest, y: flattest.y + Math.min(FOOTING * SEA_SCALE, flattest.spread / 2) };
  if (!best) return null;
  const wx = I.x + best.x, wz = I.z + best.z;
  return { x: best.x, y: best.y, z: best.z, rot: Math.atan2(-wx, -wz) };
}

/** Where a kit that belongs on the shore stands at sea: on the flattest of the dry sand, rather on the side facing home, its front down the beach to the water. */
function beachSpot(I, K, ground) {
  const r = K.r * SEA_SCALE, step = Math.max(2, I.r / 60), far = I.r * 1.1, d = Math.hypot(I.x, I.z) || 1;
  let best = null;
  for (let x = -far; x <= far; x += step) for (let z = -far; z <= far; z += step) {
    const h = ground(x, z);
    if (!(h > 1.2 && h < SAND_TOP)) continue;
    let lo = h, hi = h, dx = 0, dz = 0;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, g = ground(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, g); hi = Math.max(hi, g); dx -= g * Math.cos(a); dz -= g * Math.sin(a); }
    if (lo < 0) continue;
    const score = (-3 * (x * I.x + z * I.z)) / (d * I.r) - (hi - lo);
    // (at the sand's own height in the middle: its bank goes down into the low side, and the beach comes up over its back)
    if (!best || score > best.score) best = { x, y: (lo + hi) / 2, z, rot: Math.atan2(dx, dz), score };
  }
  return best && { x: best.x, y: best.y, z: best.z, rot: best.rot };
}
