// A town up close (Phase 22.3, docs/shipped-plans.md, "The look, close up"): what a port's
// town has that only shows on foot, as data per style in town-styles.js's notation, and
// where it goes in a town laid out by town-layout.js and walked as ashore/town-level.js's
// level. On top of the same buildings the sea draws (town-shapes.js), nothing modelled twice:
//   doors        a frame, a handle and a threshold at every door a template has
//   windows      a sill under every window, and a box of flowers under some upstairs
//   the places   a hanging sign at each keeper's door (an anchor, a paint pot, a rocket, a
//                hat), what each sells stood along its wall, and a notice board by the board
//   the streets  kerbs along the main street and the lanes, a coping on the quay's edge,
//                benches on the quay and the square, a pump, nets and pots, barrels and
//                crates, flower pots by doors, washing on lines across the lanes
//   the ground   what each kind of paving is drawn as (`ground`: ashore/town-ground.js
//                draws flagstones, cobbles, packed earth, boards and masonry over it)
// Pure, no three.js: ashore/town-art.js draws it, tools/check.mjs counts it and holds it to
// the town (nothing in a place, on the pier or in the way up; washing over every head;
// the furniture's solids leave every place walkable).
//   nearTown(level, { low })         every piece: { items, cords, kerbs, solids, style, kit }
//   meshNear(level, { low, parcel })  its triangles: { things (the way up among them: town-near-way.js), ground (kerbs and the quay's
//                                    coping, tagged as town-shapes.js's ground is), solids }
//   walkNear(level, near)            the level with the kit in it, to walk: its furniture, its kerbs underfoot
//   nearCost(near, sea, { low })     a town on foot by count: the sea's town up close and
//                                    the near kit (its ink not on Low)
import { WOOD, DARKWOOD, IRON, BRASS, THINGS } from './town-bits.js';
import { lotPoint, lotsOverlap, QUAY } from './town-layout.js';
import { batch, emit, hexColor, townCost, laidTop, stood, GROUND_TAGS } from './town-shapes.js';
import { hash2, headingOf } from './util.js';
import { obox } from './ashore/shapes.js';
import { inPlan, spanOf } from './ashore/town-ways.js';
import { NORTH_NEAR, NORTH_LOOKS } from './town-near-north.js';
import { SOUTH_NEAR } from './town-near-south.js';
import { EAST_NEAR, EAST_LOOKS } from './town-near-east.js';
import { wayItems, parcelItem } from './town-near-way.js';
import { made, madeColor, makings, surfFor } from './town-made.js';

/**
 * A town on foot, by count: the sea's town as drawn up close, its ground textured, and the near
 * kit and its ink, its people (22.4) and, on its night, its festival (Phase 28). Raised from 18 and 72,000 (Low 14 and
 * 40,000) by what a festival takes and no more, once the whole frame had come down by more than that (Phase 27,
 * docs/feature-plan.md, "27.4 as built"). So a street without its festival has to leave room for one: the `festival` check.
 * `low` is a phone's.
 */
export const NEAR_BUDGET = { calls: 20, triangles: 75000, low: { calls: 16, triangles: 42000 } };

/** Washing: the cord's height over the lane at its lowest, how far it may span and sag, how many lines a town has,
 * how long what hangs from it, and the room it always leaves over the ground (nothing hangs in your face). */
export const WASHING = { clear: 2.8, span: 9, sag: 0.22, most: 8, cloth: [0.35, 0.75], headroom: 2.0 };

/** On Low, a box smaller than this (its longest side, and its second shortest) isn't drawn. */
const TINY = { long: 0.2, wide: 0.05 };

/** How high a kerb's top, or the coping's, stands over the paving beside it. */
const KERB = 0.07;
/** How high the way up's own path is laid over the ground (as town-shapes.js lays a path). */
const PATH = 0.17;

const SAIL = '#efe6d2', RED = '#c9453a', TEAL = '#2f6f7a', CREAM = '#f4e9d2', ROPE = '#c9b48a', NET = '#5f7f6a', TERRACOTTA = '#b8643e';

// ------------------------------------------------------------------ the home kit up close
// (each in its own space as the kits' templates are: x along, +z its front, y up from where it stands)
const signBoard = (emblem) => [
  ['box', IRON, 0.06, 0.06, 1.05, 0, 2.75, 0.5], ['box', IRON, 0.05, 0.4, 0.05, 0, 2.38, 0.06],
  ['box', IRON, 0.02, 0.13, 0.02, 0, 2.62, 0.3], ['box', IRON, 0.02, 0.13, 0.02, 0, 2.62, 0.9],
  ['box', 'sign', 0.05, 0.62, 0.82, 0, 2.0, 0.6], ['box', 'frame', 0.07, 0.05, 0.86, 0, 2.6, 0.6], ['box', 'frame', 0.07, 0.05, 0.86, 0, 1.97, 0.6],
  ...emblem,
];
// the emblems: on both faces of the board (0.1 thick through its 0.05), middle at y 2.31, z 0.6
const ANCHOR = [
  ['box', BRASS, 0.1, 0.34, 0.05, 0, 2.13, 0.6], ['box', BRASS, 0.1, 0.04, 0.26, 0, 2.42, 0.6], ['box', BRASS, 0.1, 0.05, 0.32, 0, 2.13, 0.6],
  ['box', BRASS, 0.1, 0.1, 0.05, 0, 2.15, 0.45], ['box', BRASS, 0.1, 0.1, 0.05, 0, 2.15, 0.75], ['box', BRASS, 0.1, 0.06, 0.1, 0, 2.47, 0.6],
];
const PAINT_POT = [
  ['box', '#d9d6cf', 0.1, 0.2, 0.22, 0, 2.08, 0.62], ['box', RED, 0.1, 0.06, 0.23, 0, 2.26, 0.62], ['box', RED, 0.1, 0.08, 0.04, 0, 2.2, 0.54],
  ['box', '#e8b23a', 0.1, 0.12, 0.04, 0, 2.14, 0.68], ['box', DARKWOOD, 0.1, 0.24, 0.03, 0, 2.3, 0.44], ['box', '#3d6a8a', 0.1, 0.07, 0.07, 0, 2.48, 0.44],
];
const ROCKET = [
  ['box', RED, 0.1, 0.3, 0.08, 0, 2.12, 0.6], ['hip', '#f4d35e', 0.1, 0.12, 0.08, 0, 2.42, 0.6], ['box', '#3d6a8a', 0.1, 0.09, 0.05, 0, 2.1, 0.52],
  ['box', '#3d6a8a', 0.1, 0.09, 0.05, 0, 2.1, 0.68], ['box', '#f4d35e', 0.1, 0.05, 0.05, 0, 2.5, 0.78], ['box', '#f4d35e', 0.1, 0.05, 0.05, 0, 2.44, 0.4],
];
const HAT = [['box', CREAM, 0.1, 0.05, 0.36, 0, 2.17, 0.6], ['box', CREAM, 0.1, 0.2, 0.2, 0, 2.22, 0.6], ['box', RED, 0.1, 0.05, 0.21, 0, 2.25, 0.6]];

const HOME_NEAR = {
  // what each kind of the ground batch's paving is drawn as (GROUND_TAGS → ashore/town-ground.js's kinds)
  ground: { quay: 'flags', main: 'cobbles', square: 'cobbles', lane: 'earth', path: 'path', boardwalk: 'boards', stair: 'setts', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry' },
  // colours of its own, before the palette's
  colors: { frame: 'timber', sill: 'stone', kerb: '#b8ae9b', coping: '#c9c0ac', cloth: [SAIL, '#e8736a', '#7fb2d9', '#f4f1ea', '#e8c25a', '#9bc48f', '#d9a0c0'] },
  kerbs: ['main', 'lane'],   // the ribbons with a kerb along each side (the quay has its coping)
  door: { jamb: 0.13, lintel: 0.15, depth: 0.12, sill: 0.34 },
  boxes: 0.3,                // the share of upstairs front windows with a box of flowers
  signs: { shipwright: signBoard(ANCHOR), paint: signBoard(PAINT_POT), chandler: signBoard(ROCKET), tailor: signBoard(HAT) },
  board: [
    ['box', DARKWOOD, 0.12, 2.15, 0.12, -0.8, 0, 0], ['box', DARKWOOD, 0.12, 2.15, 0.12, 0.8, 0, 0],
    ['box', 'sign', 1.72, 1.05, 0.08, 0, 0.95, 0], ['gable', 'roof', 1.95, 0.32, 0.42, 0, 2.05, 0, 'x', DARKWOOD, 0.05],
    ['quad', '#f4f1ea', 0.34, 0.4, 'f', -0.55, 1.45, 0.045], ['quad', '#efe2c4', 0.3, 0.36, 'f', -0.1, 1.5, 0.045], ['quad', '#f4f1ea', 0.36, 0.3, 'f', 0.4, 1.6, 0.045],
    ['quad', '#f8ecd0', 0.32, 0.34, 'f', 0.25, 1.1, 0.045], ['quad', '#f4f1ea', 0.3, 0.3, 'f', -0.45, 1.05, 0.045], ['quad', RED, 0.06, 0.06, 'f', 0.4, 1.78, 0.05],
  ],
  // what each keeper has out along the front of their place (the first that fits goes nearest the door)
  goods: { shipwright: ['planks', 'rope', 'oars', 'planks'], paint: ['pots', 'pots', 'barrel', 'pots'], chandler: ['rockets', 'crate', 'barrel', 'sack'], tailor: ['flowerPot', 'bench', 'flowerPot'] },
  things: {
    ...THINGS,
    planks: [['box', '#9a7a52', 2.0, 0.12, 0.32, 0, 0, 0], ['box', '#8a6b45', 1.9, 0.12, 0.3, 0.06, 0.12, 0.01], ['box', '#a3845a', 1.95, 0.12, 0.3, -0.04, 0.24, -0.01], ['box', DARKWOOD, 0.12, 0.08, 0.36, -0.7, -0.06, 0], ['box', DARKWOOD, 0.12, 0.08, 0.36, 0.7, -0.06, 0]],
    rope: [['cyl', ROPE, 0.34, 0.14, 0.36, 0, 0, 0, 9], ['cyl', '#b9a37a', 0.26, 0.12, 0.3, 0, 0.14, 0, 9], ['cyl', '#6e5d44', 0.1, 0.03, 0.1, 0, 0.26, 0, 6]],
    oars: [['box', '#b98a56', 0.06, 1.9, 0.06, -0.18, 0, 0], ['box', '#b98a56', 0.18, 0.55, 0.03, -0.18, 1.6, 0.02], ['box', '#a87b4a', 0.06, 1.9, 0.06, 0.18, 0, 0.04], ['box', '#a87b4a', 0.18, 0.55, 0.03, 0.18, 1.6, 0.06]],
    pots: [
      ['cyl', RED, 0.15, 0.28, 0.15, -0.3, 0, 0, 8], ['cyl', '#3d6a8a', 0.15, 0.28, 0.15, 0.05, 0, 0.12, 8], ['cyl', '#e8b23a', 0.15, 0.28, 0.15, 0.36, 0, -0.04, 8],
      ['cyl', '#4f7a4a', 0.13, 0.24, 0.13, -0.1, 0.28, 0.02, 8], ['cyl', '#f1ece0', 0.15, 0.28, 0.15, 0.25, 0, -0.3, 8],
    ],
    rockets: [
      ['box', DARKWOOD, 0.08, 1.0, 0.08, -0.6, 0, 0], ['box', DARKWOOD, 0.08, 1.0, 0.08, 0.6, 0, 0], ['box', WOOD, 1.3, 0.08, 0.3, 0, 0.9, 0], ['box', WOOD, 1.3, 0.08, 0.3, 0, 0.35, 0],
      ['box', RED, 0.07, 0.6, 0.07, -0.4, 0.4, 0], ['hip', '#f4d35e', 0.09, 0.14, 0.09, -0.4, 1.0, 0], ['box', '#3d6a8a', 0.07, 0.66, 0.07, -0.13, 0.4, 0], ['hip', CREAM, 0.09, 0.14, 0.09, -0.13, 1.06, 0],
      ['box', '#e8b23a', 0.07, 0.56, 0.07, 0.13, 0.4, 0], ['hip', RED, 0.09, 0.14, 0.09, 0.13, 0.96, 0], ['box', '#4f7a4a', 0.07, 0.62, 0.07, 0.4, 0.4, 0], ['hip', '#f4d35e', 0.09, 0.14, 0.09, 0.4, 1.02, 0],
    ],
    sack: [['ball', '#c9b48a', 0.3, 0.26, 0.26, 0, 0.26, 0], ['ball', '#bba57b', 0.26, 0.22, 0.24, 0.32, 0.2, 0.18]],
    flowerPot: [['cyl', TERRACOTTA, 0.22, 0.32, 0.17, 0, 0, 0, 8], ['ball', '#4f9a3c', 0.26, 0.2, 0.26, 0, 0.42, 0], ['hip', '#e8413a', 0.12, 0.12, 0.12, 0.08, 0.52, 0.1], ['hip', '#f4d35e', 0.12, 0.12, 0.12, -0.1, 0.5, -0.04]],
    pump: [
      ['box', 'stone', 0.7, 0.25, 0.7, 0, 0, 0], ['box', '#3f6b5a', 0.24, 1.25, 0.24, 0, 0.25, 0], ['box', '#3f6b5a', 0.34, 0.12, 0.34, 0, 1.5, 0], ['hip', '#3f6b5a', 0.36, 0.18, 0.36, 0, 1.62, 0],
      ['box', '#3f6b5a', 0.08, 0.08, 0.36, 0, 1.0, 0.28], ['box', IRON, 0.06, 0.06, 0.7, 0, 1.38, -0.42], ['box', IRON, 0.05, 0.3, 0.05, 0, 1.1, -0.74],
      ['box', 'stone', 1.25, 0.42, 0.62, 0, 0, 0.72], ['quad', '#7fb5c4', 1.05, 0.44, 'u', 0, 0.4, 0.72],
    ],
    lobsterPots: [['box', '#6a5a45', 0.62, 0.42, 0.46, 0, 0, 0], ['box', NET, 0.56, 0.36, 0.48, 0, 0.03, 0], ['box', '#6a5a45', 0.62, 0.42, 0.46, 0.08, 0.42, 0.02], ['box', NET, 0.56, 0.36, 0.48, 0.08, 0.45, 0.02], ['box', '#6a5a45', 0.62, 0.42, 0.46, 0.7, 0, -0.05]],
    nets: [['ball', NET, 0.8, 0.24, 0.62, 0, 0.12, 0], ['ball', '#6f8f7a', 0.5, 0.2, 0.42, 0.3, 0.28, -0.1], ['ball', RED, 0.1, 0.1, 0.1, -0.3, 0.32, 0.2], ['ball', '#f4d35e', 0.1, 0.1, 0.1, 0.1, 0.4, 0.28], ['ball', RED, 0.1, 0.1, 0.1, 0.5, 0.36, -0.3]],
    barrels: [...THINGS.barrel, ...THINGS.barrel.map((p) => [...p.slice(0, 5), p[5] + 0.9, p[6], p[7] + 0.1, ...p.slice(8)]), ['box', '#b98a56', 0.7, 0.6, 0.7, 0.45, 0, -0.75]],
  },
};

/**
 * A near kit told as what differs from the home one (its colours, signs and things over the home kit's). Besides the
 * home kit's fields it may have: `body` (by template: { front, back, top }, its walls where they stand in from the
 * lot's edge and how high they go, and `sign: [x, z]`, where its keeper's sign hangs), `balcony` (how
 * far apart the bars of its balconies' railings are), `instead` (what stands where the home kit has something else:
 * { pump: 'orangeTree' }), `reach` (how far its own things reach), `rail` (how the way up's rails are drawn:
 * town-near-way.js), `step` (how high its doors stand over a lot's floor, on a stone step), `kerb` ({ high, tag }: a kerb higher than most, drawn as another kind of ground), `door.cased`
 * (its templates draw a door's case flat already, which does for Low: true for its sides, 'all' for its lintel too)
 * and `features` (by feature: parts of its own up close, in the feature lot's space, nothing to walk into).
 */
const over = (K, base = HOME_NEAR) => ({
  ...base, ...K, colors: { ...base.colors, ...K.colors }, signs: { ...base.signs, ...K.signs }, goods: { ...base.goods, ...K.goods }, things: { ...base.things, ...K.things },
  reach: { ...base.reach, ...K.reach }, features: { ...base.features, ...K.features },
});
const NORTHERN = over(NORTH_NEAR);
const SOUTHERN = over(SOUTH_NEAR);
const EASTERN = over(EAST_NEAR);

/** The near kit of each style. A kit may have `looks`: a kit of its own for a palette that needs one (`{ [palette]: kit }`). */
export const NEAR_KITS = {
  home: HOME_NEAR,
  northern: { ...NORTHERN, looks: Object.fromEntries(Object.entries(NORTH_LOOKS).map(([k, look]) => [k, over(look, NORTHERN)])) },
  southern: { ...SOUTHERN, looks: Object.fromEntries(Object.entries(SOUTH_NEAR.looks).map(([k, look]) => [k, over(look, SOUTHERN)])) },
  eastern: { ...EASTERN, looks: Object.fromEntries(Object.entries(EAST_LOOKS).map(([k, look]) => [k, over(look, EASTERN)])) },
};

/** A town's near kit (its palette's own, where it has one), or null where its style has none yet. */
export const nearKit = (T) => NEAR_KITS[T.style]?.looks?.[T.spec.palette] || NEAR_KITS[T.style] || null;

// ------------------------------------------------------------------ placing it
// how far from what each kind keeps: its own reach, and the room left at a place, the way up's foot and the pier;
// and how far the ground under it may fall away
const KEEP = { place: 1.6, foot: 1.6, pier: 1.0, tilt: 0.3 };
const REACH = { post: 0.15, bench: 0.9, pump: 1.1, board: 1.0, nets: 0.9, lobsterPots: 0.8, barrels: 1.0, crate: 0.5, flowerPot: 0.3, planks: 1.0, rope: 0.4, oars: 0.3, pots: 0.5, rockets: 0.7, sack: 0.5, barrel: 0.45 };

/**
 * Every piece of a town's near kit, in the island's space. `level`: ashore/town-level.js's
 * buildTownLevel (its town, ground, places, way and colliders). Returns null for a style with
 * no near kit yet. Else { style, kit, items: [{ kind, parts, M, seed, solid }], cords: [{ a, b,
 * sag, cloths }], kerbs: [{ pts, from, to, high, tag, color }] (each a run along one edge), solids
 * (the furniture you'd walk into, as colliders: none are in the level by themselves) }.
 */
export function nearTown(level, { low = false } = {}) {
  const T = level.town, K = nearKit(T);
  if (!K) return null;
  const tk = T.spec.kit.templates, seed = 2203 + T.lots.length, items = [], cords = [], kerbs = [];
  const rnd = (a, b) => hash2(a, b, seed);
  const groundAt = level.groundAt, sill = (K.step ?? 0) + 0.05, reachOf = (kind) => K.reach?.[kind] ?? REACH[kind] ?? 0.6;

  // ---- what stands where: nothing in a place, at the way up's foot, on the pier, in anything the level has, or in another
  const spots = [...level.places, ...(level.way?.foot ? [{ ...level.way.foot, id: 'foot' }] : [])];
  // (`rc`: how far it keeps from the level's colliders, less than its reach for what stands against a wall; `over`:
  // how high something of the level may be and still be stood beside, as a kerb, but not a step; and never on ground
  // that falls away more than `KEEP.tilt` across its reach)
  const free = (x, z, r, own = null, rc = r, over = 0.2) => {
    if (spots.some((Q) => Q !== own && Math.hypot(Q.x - x, Q.z - z) < r + (Q.id === 'foot' ? KEEP.foot : KEEP.place))) return false;
    if (lotsOverlap({ x, z, yaw: 0, hw: r, hd: r }, T.pier, KEEP.pier)) return false;
    const y = groundAt(x, z), w = Math.min(Math.max(r, 0.3), 0.7);
    if ([[w, 0], [-w, 0], [0, w], [0, -w]].some(([dx, dz]) => Math.abs(groundAt(x + dx, z + dz) - y) > KEEP.tilt)) return false;
    for (const c of level.colliders) {
      const [b, t] = spanOf(c);
      if (t > y + over && b < y + 2.2 && inPlan(c, x, z, rc)) return false;
    }
    return !items.some((I) => I.solid && Math.hypot(I.M.x - x, I.M.z - z) < Math.min(r, 0.3) + I.reach);
  };
  const put = (kind, x, z, yaw, o = {}) => {
    const I = { kind, parts: o.parts || K.things[kind], M: { x, y: o.y ?? groundAt(x, z) - 0.02, z, yaw, mirror: !!o.mirror }, seed: o.seed ?? items.length, solid: o.solid ?? true, reach: reachOf(kind) };
    items.push(I);
    return I;
  };
  /** The first of `cands` ([x, z, yaw]) that is free for a `kind`, put there (`o.rc`: as `free`'s). */
  const first = (what, cands, o) => { const kind = K.instead?.[what] || what; for (const [x, z, yaw] of cands) if (free(x, z, reachOf(kind), o?.own, o?.rc)) return put(kind, x, z, yaw, o); return null; };

  // ---- doors, windows: a frame, a handle and a threshold at every door; a sill under every window, a box of flowers under some
  // (none so low over the door you stand at that the camera, your back to the wall, has no room under it)
  const D = K.door, lowOver = ([x, y, z]) => level.places.some((Q) => Math.hypot(Q.x - x, Q.z - z) < 1.6 && y - Q.y < 2.9);
  T.lots.forEach((L, li) => {
    const tpl = tk[L.kind], parts = [];
    for (const p of tpl.parts) {
      if (p[0] !== 'quad' || p[1] !== 'door' || p[4] !== 'f') continue;
      const [, , w, h, , x, y, z] = p, ground = y < sill;
      if (!low || !D.cased) parts.push(['box', 'frame', D.jamb, h + D.lintel, D.depth, x - w / 2 - D.jamb / 2, y, z, 'bu'], ['box', 'frame', D.jamb, h + D.lintel, D.depth, x + w / 2 + D.jamb / 2, y, z, 'bu']);   // (what is against the wall isn't drawn)
      if (!low || D.cased !== 'all') parts.push(['box', 'frame', w + D.jamb * 2 + 0.12, D.lintel, D.depth + 0.06, x, y + h, z, 'b']);
      if (ground) parts.push(['box', 'sill', w + D.jamb * 2 + 0.1, 0.08, D.sill, x, y - 0.06, z + D.sill / 2 - 0.04, 'bu']);
      if (!low && h >= 1.4 && w <= 1.3) parts.push(['box', BRASS, 0.07, 0.07, 0.07, x + w * 0.32, y + 0.92, z + 0.03, 'b']);
    }
    // (a balcony's railing is one dark panel from the sea: up close, the light between its bars)
    if (K.balcony) for (const p of tpl.parts) {
      if (p[0] !== 'quad' || p[1] !== IRON || p[4] !== 'f' || p[2] < 0.9) continue;
      const [, , w, h, , x, y, z] = p, n = Math.round((w - 0.1) / K.balcony), step = (w - 0.1) / n;
      for (let i = 0; i < n; i++) parts.push(['quad', 'between', step - 0.1, h - 0.2, 'f', x - w / 2 + 0.05 + step * (i + 0.5), y + 0.08, z + 0.012]);
    }
    if (!low) tpl.panes.forEach((P, pi) => {
      const [face, along, y, w, , off, how] = P;
      if (how === 'dark' || how === 'church' || overBalcony(tpl, P)) return;
      const o = off + 0.06, at = face === 'f' ? [along, o] : face === 'b' ? [along, -o] : face === 'r' ? [o, along] : [-o, along], wide = face === 'f' || face === 'b';
      parts.push(['box', 'sill', wide ? w + 0.16 : 0.13, 0.07, wide ? 0.13 : w + 0.16, at[0], y - 0.07, at[1], { f: 'b', b: 'f', r: 'l', l: 'r' }[face]]);
      if (face === 'f' && y > 2 && how === 's' && rnd(li * 7 + pi, 13) < K.boxes) {
        const bz = o + 0.1, box = ['box', TERRACOTTA, w + 0.08, 0.2, 0.22, along, y - 0.3, bz, 'bt'];
        if (lowOver(partBox(box, { x: L.x, y: L.floor, z: L.z, yaw: L.yaw, mirror: L.mirror }).c)) return;
        parts.push(box, ['ball', '#4f9a3c', w / 2, 0.1, 0.1, along, y - 0.08, bz]);
        for (let k = 0; k < 3; k++) parts.push(['hip', ['#e8413a', '#f4d35e', '#e88ac0', '#f4f1ea'][Math.floor(rnd(li * 11 + pi, k) * 4)], 0.13, 0.13, 0.13, along + (k - 1) * w * 0.32, y - 0.06, bz + 0.02]);
      }
    });
    if (K.features?.[L.kind]) parts.push(...K.features[L.kind]);
    if (parts.length) items.push({ kind: 'facade', parts, M: { x: L.x, y: L.floor, z: L.z, yaw: L.yaw, mirror: L.mirror }, seed: L.seed, solid: false, reach: 0 });
  });

  // ---- the places: a sign at each keeper's door, what they sell along its front, a notice board by the board
  // (what a keeper sells stands along the front of their lot outwards from the door, then round the corner along its
  // sides: never before a door, nor where it would stand in a place or in anything else the town has there)
  const lay = (L, Q, kinds, gap) => {
    const tpl = tk[L.kind], m = L.mirror ? -1 : 1, door = m * (tpl.door || 0);
    const doors = tpl.parts.filter((p) => p[0] === 'quad' && p[1] === 'door' && p[4] === 'f' && p[6] < sill).map((p) => [m * p[5], p[2] / 2]);
    const slots = [];
    for (let u = gap; u < L.hw * 2; u += 0.3) for (const side of [1, -1]) slots.push([door + side * u, L.hd + 0.62, 0, side]);
    for (let u = 0.45; u < L.hd * 1.4; u += 0.3) for (const side of [1, -1]) slots.push([side * (L.hw + 0.62), L.hd - u, side * Math.PI / 2, 0]);
    const laid = [];
    kinds.forEach((kind, n) => {
      const r = reachOf(kind);
      for (const [x, z, turn, front] of slots) {
        if (front ? Math.abs(x) + r > L.hw - 0.15 || doors.some(([dx, half]) => Math.abs(dx - x) < half + r + 0.9) : z - r < -L.hd + 0.3 || z + r > L.hd + 0.4) continue;
        if (laid.some(([lx, lz, lr]) => Math.hypot(lx - x, lz - z) < lr + r + 0.1)) continue;
        const [gx, gz] = lotPoint(L, x, z);
        if (!free(gx, gz, 0.3, Q, 0.05) || !spots.every((P) => Math.hypot(P.x - gx, P.z - gz) > 1.2 + Math.min(r, 0.5))) continue;
        put(kind, gx, gz, L.yaw + turn + (kind === 'bench' || kind === 'oars' || kind === 'planks' ? 0 : (rnd(n, 3) - 0.5) * 0.4));
        laid.push([x, z, r]);
        break;
      }
    });
  };
  for (const Q of level.places) {
    const L = Q.lot;
    if (Q.id === 'board') {
      // beside the feature's door where the board is the feature's, else just past where you stand to read it
      const fwd = [Math.sin(Q.yaw), Math.cos(Q.yaw)], side = [fwd[1], -fwd[0]];
      const cands = L ? [0.2, 1.4].flatMap((f) => [3.4, -3.4, 4.4, -4.4].map((s) => [Q.x + side[0] * s + fwd[0] * f, Q.z + side[1] * s + fwd[1] * f, Q.yaw + Math.PI]))
        : [[Q.x + fwd[0] * 1.7, Q.z + fwd[1] * 1.7, Q.yaw + Math.PI], ...[2.4, -2.4].map((s) => [Q.x + fwd[0] * 1.4 + side[0] * s, Q.z + fwd[1] * 1.4 + side[1] * s, Q.yaw + Math.PI])];
      first('board', cands, { parts: K.board, own: Q, rc: 0.3 });
      continue;
    }
    if (!L || !K.signs[Q.id]) continue;
    // the sign: out from the wall beside the door, on the side with the wall to hang it from
    const tpl = tk[L.kind], m = L.mirror ? -1 : 1, dw = tpl.parts.find((p) => p[0] === 'quad' && p[1] === 'door' && p[6] < sill)?.[2] || 1;
    const door = m * (tpl.door || 0), hung = K.body?.[L.kind]?.sign, sx = door + (door > 0 ? -1 : 1) * (dw / 2 + 0.55), [x, z] = hung ? lotPoint(L, m * hung[0], hung[1]) : lotPoint(L, sx, L.hd);
    items.push({ kind: 'sign', parts: K.signs[Q.id], M: { x, y: L.floor, z, yaw: L.yaw }, seed: L.seed, solid: false, reach: 0 });
    // what they sell, along the wall (none in front of a door, a step or a window you'd want to see)
    lay(L, Q, K.goods[Q.id] || [], dw / 2 + 0.9);
  }

  // ---- the quay: benches at its back looking out to sea, nets and lobster pots by its edge, barrels and crates
  const q = T.spec.quay, sea = (s, d) => { const P = T.at(s, d); return [P.x, P.z, headingOf(P.nx, P.nz)]; };
  let k = 0;
  for (let s = q[0] + 4.5; s < q[1] - 3; s += 7.5, k++) {
    if (Math.abs(s) < 7) continue;
    const r = rnd(k, 21);
    if (k % 2 === 0) first('bench', [sea(s, QUAY.d[1] - 1.0), sea(s + 2, QUAY.d[1] - 1.0)]);
    else first(r < 0.5 ? 'barrels' : 'crate', [sea(s, QUAY.d[1] - 1.1), sea(s - 2, QUAY.d[1] - 1.1)]);
    first(r < 0.45 ? 'nets' : 'lobsterPots', [sea(s + 3.25, QUAY.d[0] + 2.0), sea(s + 1.5, QUAY.d[0] + 2.0)].map(([x, z, yaw]) => [x, z, yaw + r * 2]));
  }

  // ---- the square: a pump, two benches looking down to the sea (in the square's own measure: its x along the shore, +z to the sea)
  const S = T.square, onSq = (lx, lz, turn = 0) => { const [x, z] = lotPoint(S, lx, lz); return [x, z, S.yaw + turn]; };
  first('pump', [[7, -2.5], [-7, -2.5], [9.5, 2], [-9.5, 2], [5, 4.5], [-5, 4.5], [10.5, -5], [-10.5, -5]].map(([x, z]) => onSq(x, z, rnd(x, z) * 0.6)));
  for (let b = 0; b < 2; b++) first('bench', [[3.2, -S.hd + 1.0], [-3.2, -S.hd + 1.0], [11.6, 0, -Math.PI / 2], [-11.6, 0, Math.PI / 2], [5.5, -S.hd + 1.0], [-5.5, -S.hd + 1.0], [11.6, 4, -Math.PI / 2], [-11.6, 4, Math.PI / 2]].map(([x, z, t]) => onSq(x, z, t)));

  // ---- by the doors up the hill: a flower pot beside the step of one in three
  T.lots.forEach((L, li) => {
    if (L.row < 1 || L.role !== 'street' || rnd(li, 5) > 0.34) return;
    const tpl = tk[L.kind], m = L.mirror ? -1 : 1, door = m * (tpl.door || 0), side = rnd(li, 6) < 0.5 ? 1 : -1;
    const [x, z] = lotPoint(L, door + side * 1.1, L.hd + 0.42);
    if (free(x, z, 0.3, null, 0.02, 0.02)) put('flowerPot', x, z, L.yaw, { seed: li });
  });

  // ---- washing on lines across the lanes, from the front of a house above to the back of the one below
  const homes = new Set(['house', 'tall', 'row', 'warehouse']), inside = (L, x, z) => {
    const c = Math.cos(L.yaw), s = Math.sin(L.yaw), dx = x - L.x, dz = z - L.z;
    const B = K.body?.[L.kind], out = dx * s + dz * c;
    return Math.abs(dx * c - dz * s) < L.hw && out < (B?.front ?? L.hd) && out > -(B?.back ?? L.hd);
  };
  const hit = (x, z, ux, uz) => { for (let t = 1.0; t < WASHING.span; t += 0.2) { const L = T.lots.find((O) => inside(O, x + ux * t, z + uz * t)); if (L) return { L, t: t - 0.2 }; } return null; };
  const wall = { house: 4.3, tall: 5.6, row: 3.7, warehouse: 3.8, ...Object.fromEntries(Object.entries(K.body || {}).filter(([, B]) => B.top).map(([k, B]) => [k, B.top])) };
  for (const P of T.paving.filter((R) => R.kind === 'lane')) {
    let last = -Infinity;
    P.pts.forEach((p, i) => {
      if (cords.length >= WASHING.most || i - last < 4 || rnd(i, P.pts.length) > 0.4) return;
      const up = hit(p.x, p.z, -p.px, -p.pz), y = groundAt(p.x, p.z) + WASHING.clear + WASHING.sag;
      const fits = (H) => H && homes.has(H.L.kind) && y <= H.L.floor + wall[H.L.kind] - 0.25 && y >= H.L.floor + 1.6;
      if (!fits(up) || up.t > WASHING.span - 2) return;
      // the other end: the back of the house below where it is high enough, else a post on the lane's low edge
      let down = hit(p.x, p.z, p.px, p.pz);
      if (!fits(down) || up.t + down.t > WASHING.span) {
        const t = P.w / 2 + 0.3, px = p.x + p.px * t, pz = p.z + p.pz * t, g = groundAt(px, pz);
        if (!free(px, pz, 0.3, null, 0.1) || y - g > 4.2) return;
        put('post', px, pz, 0, { parts: [['box', DARKWOOD, 0.12, y - g + 0.25, 0.12, 0, 0, 0], ['box', DARKWOOD, 0.3, 0.08, 0.08, 0, y - g + 0.05, 0]], y: g - 0.05, seed: i });
        down = { t };
      }
      const a = [p.x - p.px * up.t, y, p.z - p.pz * up.t], b = [p.x + p.px * down.t, y, p.z + p.pz * down.t], len = up.t + down.t, cloths = [];
      for (let u = 0.12; u < 0.9; u += 0.11 + rnd(i, u * 100) * 0.12) {
        // (never lower than `headroom` over the ground under it, so nothing hangs in your face)
        const w = 0.35 + rnd(i, u * 31) * 0.45, at = [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u];
        const top = y - WASHING.sag * 4 * u * (1 - u), [h0, h1] = WASHING.cloth;
        const h = Math.min(h0 + rnd(i, u * 57) * (h1 - h0), top - groundAt(at[0], at[1]) - WASHING.headroom - 0.02);
        if ((u * len) + w / 2 > len - 0.3) break;
        if (h < 0.25) continue;
        cloths.push({ u, w: w / len, h, c: Math.floor(rnd(i, u * 77) * K.colors.cloth.length) });
      }
      cords.push({ a, b, sag: WASHING.sag, cloths });
      last = i;
    });
  }

  // ---- kerbs: a low stone edge along each side of the main street and the lanes, where nothing wider is laid over it;
  // and the quay's coping along its edge to the sea
  const wider = (x, z, kind) => T.paving.some((R) => R.kind !== kind && (R.kind === 'quay' || R.kind === 'square' || (R.kind === 'main' && kind !== 'main')) && R.pts.some((p, j) => j && nearSeg(x, z, R.pts[j - 1], p) < R.w / 2 + 0.05));
  // (a kerb stops at anything standing on it: a plinth, a door's steps, a lamp, the slipway's fence; and at the pier's foot)
  const blocked = (x, z, y, coping) => (coping && inside({ ...T.pier, hw: T.pier.hw + 0.3, hd: T.pier.hd + 0.3 }, x, z)) || level.colliders.some((c) => { const [b, t] = spanOf(c); return t > y + 0.1 && b < y + 1 && inPlan(c, x, z, 0.2); });
  for (const P of T.paving) {
    const coping = P.kind === 'quay';
    if (P.steps || (!coping && !K.kerbs.includes(P.kind))) continue;
    for (const e of coping ? [1] : [-1, 1]) {
      let run = [];
      // (a kerb stands on the ground just outside the paving's edge; the coping on the quay's wall, just inside its edge)
      const end = () => { if (run.length > 1) kerbs.push({ pts: run, from: coping ? -0.36 : -0.06, to: coping ? 0.06 : 0.26, tag: (!coping && K.kerb?.tag) || 'plinth', high: (!coping && K.kerb?.high) || KERB, color: coping ? 'coping' : 'kerb' }); run = []; };
      P.pts.forEach((p) => {
        const x = p.x + p.px * e * (P.w / 2), z = p.z + p.pz * e * (P.w / 2), y = groundAt(x - p.px * e * 0.15, z - p.pz * e * 0.15);
        if (blocked(x, z, y, coping) || (!coping && wider(x, z, P.kind))) { end(); return; }
        run.push({ x, z, px: p.px * e, pz: p.pz * e, y, lo: Math.min(y - 0.5, groundAt(x + p.px * e * 0.45, z + p.pz * e * 0.45) - 0.1) });
      });
      end();
    }
  }

  // (a pot or a crate whose foot comes down on a kerb stands on it)
  for (const I of items) {
    if (!I.solid) continue;
    for (const R of kerbs) for (let j = 1; j < R.pts.length; j++) {
      const p = R.pts[j - 1], n = R.pts[j], dx = n.x - p.x, dz = n.z - p.z, u = ((I.M.x - p.x) * dx + (I.M.z - p.z) * dz) / (dx * dx + dz * dz || 1e-9);
      const off = (I.M.x - p.x - dx * u) * p.px + (I.M.z - p.z - dz * u) * p.pz;
      if (u >= 0 && u <= 1 && off >= R.from && off <= R.to) I.M.y = Math.max(I.M.y, p.y + (n.y - p.y) * u + R.high - 0.02);
    }
  }

  // ---- the furniture you'd walk into, as colliders (the level hasn't them: ashore/town.js adds them when it draws the kit)
  const solids = items.filter((I) => I.solid).map((I) => solidOf(I)).filter(Boolean);
  return { style: T.style, kit: K, items, cords, kerbs, solids };
}

// does pane P open onto a balcony (a floor reaching out from the wall at its foot)? Then it has no sill
function overBalcony(tpl, [face, along, y, w, , off]) {
  return face === 'f' && tpl.parts.some((p) => p[0] === 'box' && Math.abs(p[5] - along) < (p[2] + w) / 2 - 0.1 && p[7] + p[4] / 2 > off + 0.4 && p[7] - p[4] / 2 < off + 0.1 && p[6] < y && p[6] + p[3] > y - 0.1);
}

// how far (x, z) is from the segment a-b
function nearSeg(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

/** One box of a piece's parts as a collider. */
export function partBox([, , w, h, d, x, y, z], M) {
  const [cx, cz] = lotPoint(M, M.mirror ? -x : x, z);
  return obox(cx, M.y + y + h / 2, cz, w / 2, h / 2, d / 2, M.yaw, 'wood');
}

/** A piece of furniture as a box collider round its parts (null if it is too low to walk into). */
export function solidOf(I) {
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of I.parts) {
    if (p[0] === 'quad' || (p[0] === 'ball' && p[6] - p[3] > 1.85) || ((p[0] === 'hip' || p[0] === 'cyl') && p[6] > 1.85)) continue;   // (a tree's crown is over your head, and a parasol)
    let w, d, h, x, y, z;
    if (p[0] === 'face') { for (const v of p.slice(2)) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2]); } continue; }
    if (p[0] === 'cyl') { const r = Math.max(p[2], p[4]); [w, h, d, x, y, z] = [r * 2, p[3], r * 2, p[5], p[6], p[7]]; }
    else if (p[0] === 'ball') { [w, h, d, x, y, z] = [p[2] * 2, p[3] * 2, p[4] * 2, p[5], p[6] - p[3], p[7]]; }
    else [, , w, h, d, x, y, z] = p;
    x0 = Math.min(x0, x - w / 2); x1 = Math.max(x1, x + w / 2); z0 = Math.min(z0, z - d / 2); z1 = Math.max(z1, z + d / 2); y1 = Math.max(y1, y + h);
  }
  if (!(y1 > 0.3)) return null;
  const M = I.M, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, [x, z] = lotPoint({ x: M.x, z: M.z, yaw: M.yaw }, cx, cz);
  return obox(x, M.y + y1 / 2, z, (x1 - x0) / 2, y1 / 2, (z1 - z0) / 2, M.yaw, 'wood');
}

// ------------------------------------------------------------------ triangles
const TAG = Object.fromEntries(GROUND_TAGS.map((k, i) => [k, i]));

/** A slot's colour in near kit K over a palette's `colors`: one of a list by the piece's seed `s`. `of`: what the town is made of (town-made.js's makings). */
export const nearPaint = (K, colors, s, seed = 0, of = () => null) => (slot, kind) => {
  if (slot[0] === '#') return madeColor(hexColor(slot), of(slot, slot, kind));
  let c = K.colors[slot] ?? colors[slot] ?? colors[slot.replace(/\d$/, '')], name = slot;
  if (typeof c === 'string' && c[0] !== '#') { name = c; c = colors[c]; }          // (a near colour that is one of the palette's)
  if (!c) throw new Error(`town-near.js: neither the near kit nor the palette has "${slot}"`);
  const hex = typeof c === 'string' ? c : c[Math.floor(hash2(s, slot.length * 7 + slot.charCodeAt(0), seed) * c.length) % c.length];
  return madeColor(hexColor(hex), of(name, hex, kind));
};
/** Is part p drawn on Low? (What is too small to make out from where a phone's camera stands is left out: wires, knobs, a sign's fine print.) */
export const seenOnLow = (p) => p[0] !== 'box' || (Math.max(p[2], p[3], p[4]) >= TINY.long && [p[2], p[3], p[4]].sort((a, b) => a - b)[1] >= TINY.wide);

/**
 * The near kit as triangles (pure arrays, as town-shapes.js's batches): `things` (every piece
 * and the washing), `ground` (kerbs and coping, tagged as the town's ground batch is, so they
 * are drawn with it), and the near kit itself (`near`: nearTown's). Null for a style with none.
 */
export function meshNear(level, { low = false, parcel = null } = {}) {
  const N = nearTown(level, { low });
  if (!N) return null;
  const T = level.town, K = N.kit, colors = T.spec.colors, seed = 2203 + T.lots.length;
  const of = makings(T.spec), paintFor = (s) => nearPaint(K, colors, s, seed, of), cloth = (hex) => madeColor(hexColor(hex), made('cloth'));
  const B = batch(), G = batch(false, true);
  const seen = (p) => !low || seenOnLow(p);
  // (what is on a building you go up inside waits till after the rest, a storey at a time, so it can be left off with the walls it is on:
  // its sills and door frames, its open doorways, and at the top its gallery. Nobody sees the top storey's sills: they are left out)
  const up = level.inside, storeys = up ? up.storeys.map(() => []) : [], storeyOf = (y) => up.storeys.findLastIndex((S) => y > S.y - 0.35);
  const put = (I, parts) => {
    if (!up || (I.kind !== 'way' && I.kind !== 'facade') || Math.hypot(I.M.x - up.frame.x, I.M.z - up.frame.z) > up.storeys[0].w) { emit(B, I.M, parts, paintFor(I.seed)); return; }
    for (const p of parts) { const k = storeyOf(I.M.y - up.frame.floor + (typeof p[6] === 'number' ? p[6] : 0)); if (k < 0) emit(B, I.M, [p], paintFor(I.seed)); else if (I.kind === 'way' || k < storeys.length - 1) storeys[k].push([I, p]); }
  };
  for (const I of N.items) put(I, (I.solid ? I.parts.map(stood) : I.parts).filter(seen));
  for (const I of wayItems(level, K, { low })) put(I, I.parts);
  hangWashing(B, N.cords, (k) => cloth(K.colors.cloth[k]));
  // the way up's own paving, which the sea never draws (Windrest's path along the ridge)
  for (const P of level.way?.paving || []) {
    const c = paintFor(0)('street');
    for (let j = 1; j < P.pts.length; j++) {
      const p = P.pts[j - 1], n = P.pts[j], ux = n.x - p.x, uz = n.z - p.z, l = Math.hypot(ux, uz) || 1;
      G.mark(TAG[P.kind], ux / l, uz / l);
      // (over the ground as it is drawn, in short lengths, so none of the hill comes up through it)
      const S = Math.ceil(l / 0.7), at = (k, e) => { const x = p.x + (ux * k) / S + p.px * e, z = p.z + (uz * k) / S + p.pz * e; return [x, level.groundAt(x, z) + PATH, z]; };
      for (let k = 0; k < S; k++) for (const [e0, e1] of [[-P.w / 2, 0], [0, P.w / 2]]) face(G, at(k, e0), at(k + 1, e0), at(k + 1, e1), at(k, e1), [0, 1, 0], c);
    }
  }
  // kerbs and the coping: a top and a face down to the ground outside it, and a lip on the paving's side
  for (const R of N.kerbs) {
    const col = paintFor(0)(R.color), side = col.map((v) => v * 0.82);
    for (let j = 1; j < R.pts.length; j++) {
      const p = R.pts[j - 1], n = R.pts[j], ux = n.x - p.x, uz = n.z - p.z, l = Math.hypot(ux, uz) || 1;
      G.mark(TAG[R.tag], ux / l, uz / l);
      const inner = (P) => [P.x + P.px * R.from, P.y + R.high, P.z + P.pz * R.from], outer = (P) => [P.x + P.px * R.to, P.y + R.high, P.z + P.pz * R.to];
      const low = (P) => [P.x + P.px * R.to, P.lo, P.z + P.pz * R.to], foot = (P) => [P.x + P.px * R.from, P.y - 0.02, P.z + P.pz * R.from];
      face(G, inner(p), inner(n), outer(n), outer(p), [0, 1, 0], col);
      face(G, outer(p), outer(n), low(n), low(p), [p.px, 0, p.pz], side);
      face(G, foot(p), foot(n), inner(n), inner(p), [-p.px, 0, -p.pz], side);
    }
  }
  const cuts = up ? storeys.map((S) => { const from = B.triangles * 3; for (const [I, p] of S) emit(B, I.M, [p], paintFor(I.seed)); return from; }) : null;
  // (last in the batch, so it can be left off the end once it's yours: ashore/town-art.js)
  const before = B.triangles;
  if (parcel) { const I = parcelItem(level, parcel); emit(B, I.M, I.parts, cloth); }
  return { things: B.done(), ground: G.done(), near: N, solids: N.solids, before, cuts };
}

/** Washing into batch B: each a cord sagging between its two ends, and what hangs from it (both faces, so it shows from either side), `cloth(c)` the colour of a cloth's `c`. */
export function hangWashing(B, cords, cloth) {
  const rope = madeColor(hexColor(ROPE), made('rope'));
  for (const C of cords) {
    const pt = (u) => [C.a[0] + (C.b[0] - C.a[0]) * u, C.a[1] + (C.b[1] - C.a[1]) * u - C.sag * 4 * u * (1 - u), C.a[2] + (C.b[2] - C.a[2]) * u];
    for (let j = 0; j < 8; j++) tube(B, pt(j / 8), pt((j + 1) / 8), 0.018, rope);
    const len = Math.hypot(C.b[0] - C.a[0], C.b[2] - C.a[2]), ux = (C.b[0] - C.a[0]) / len, uz = (C.b[2] - C.a[2]) / len;
    for (const W of C.cloths) {
      const top = pt(W.u), half = (W.w * len) / 2, c = cloth(W.c);
      const a = [top[0] - ux * half, top[1] - 0.02, top[2] - uz * half], b = [top[0] + ux * half, top[1] - 0.02, top[2] + uz * half];
      const lo = (p) => [p[0], p[1] - W.h, p[2]];
      sheet(B, a, b, lo(b), lo(a), c);
    }
  }
}

// four corners into a batch, turned to face `n`
function face(B, a, b, d, e, n, col) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const order = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d];
  B.of(surfFor(col.made, 0, 0, 1, 0), Math.atan2(n[0], n[2]));   // (its own way round: what is laid with it is a cloth or a cord)
  for (const v of order) B.put(v[0], v[1], v[2], n[0], n[1], n[2], col);
}
// a flat sheet seen from both sides
function sheet(B, a, b, d, e, col) {
  const ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz) || 1, n = [uz / l, 0, -ux / l];
  face(B, a, b, d, e, n, col);
  face(B, a, b, d, e, [-n[0], 0, -n[2]], col);
}
// a thin square tube from a to b (a cord)
function tube(B, a, b, r, col) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = (dz / l) * r, sz = (-dx / l) * r;
  const at = (p, u, v) => [p[0] + sx * u, p[1] + r * v, p[2] + sz * u];
  for (const [u0, v0, u1, v1, n] of [[-1, 1, 1, 1, [0, 1, 0]], [1, 1, 1, -1, [sx / r, 0, sz / r]], [1, -1, -1, -1, [0, -1, 0]], [-1, -1, -1, 1, [-sx / r, 0, -sz / r]]]) face(B, at(a, u0, v0), at(b, u0, v0), at(b, u1, v1), at(a, u1, v1), n, col);
}

/**
 * A town's level with its near kit `N` (meshNear's) in it, to walk: the furniture among the colliders, and the
 * kerbs and the quay's coping underfoot where they stand proud of the paving; `screens` is what
 * stands out from the walls above your head (signs, sills, flower boxes): nothing to walk into, but in the way of a
 * camera close to the wall. `level` itself is left as it was.
 */
export function walkNear(level, N) {
  const kerb = laidTop(N.ground, { all: true });
  // (on the walls of a building you go up inside, they go when those are cut open: camera.js)
  const screens = [...(level.screens || [])], F = level.inside?.frame, on = (M) => !!F && Math.hypot(M.x - F.x, M.z - F.z) < 0.5;
  for (const { kind, parts, M } of N.near.items) {
    if (kind === 'sign') screens.push(partBox(['box', '', 0.24, 0.9, 1.1, 0, 1.93, 0.53], M));
    if (kind === 'facade') for (const p of parts) if (p[0] === 'box' && p[6] > 2 && Math.max(p[2], p[4]) > 0.5) screens.push(on(M) ? { ...partBox(p, M), tag: 'shell' } : partBox(p, M));
  }
  // (a door you stand at on a kerb is that much higher)
  const places = level.places.map((Q) => ({ ...Q, y: Math.max(Q.y, kerb(Q.x, Q.z)) }));
  return { ...level, places, screens, colliders: [...level.colliders, ...N.solids], groundAt: (x, z) => Math.max(level.groundAt(x, z), kerb(x, z)) };
}

/**
 * A town on foot by count: the sea's town up close (town-shapes.js's townCost, its ground drawn
 * textured in the same draw) and the near kit: its things, and not on Low their ink, in the same draws as the town's own
 * small things; its kerbs are in the ground's draw. (On Low the mills' sails go without their ink on foot: ashore/town-art.js.) `sea`: meshTown's arrays, `near`: meshNear's.
 */
export function nearCost(near, sea, { low = sea.low, inside = 0 } = {}) {
  const C = townCost(sea, { low }).near, sails = low && sea.sails ? { calls: 1, triangles: sea.mills.length * sea.sails.triangles } : { calls: 0, triangles: 0 };
  return { calls: C.calls + (inside ? 1 : 0) - sails.calls, triangles: C.triangles - sails.triangles + inside + near.things.triangles * (low ? 1 : 2) + near.ground.triangles };
}
