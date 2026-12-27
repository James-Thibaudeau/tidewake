// The ports' features built in Phases 14.2 and 14.3 (docs/feature-plan.md, "Phase 14:
// Port towns"): Saltmarsh's bell tower and Driftwood Landing's upturned hull for the
// home kit, Northwatch's fort and great light, Coralgate's gate and Frostharbor's
// longhall for the northern kit, and Lanternfall's chapel at the top of its lantern
// stair, Brightwater's bull ring and Windrest's windmills for the southern kit.
// Templates in town-styles.js's notation (see the top of that file), plus `light` where
// the feature is the port's lighthouse (where its lamp burns), `footing` ('shore': it
// may stand at the water's edge, its plinth down into the shallows; 'stilts': on piles
// over them), `plinth` and `sink` (how high its plinth may rise from the lowest ground under it,
// and how deep its back may go into the hill, where they aren't a house's), `level` (the
// ground within that far of its middle is levelled: its floor is no lower), `mill` (where a windmill's sails turn: sea-town.js turns them), `approach`
// (how you come to one on a terrace: the path to its foot and the stair along its front, below) and two
// more kinds of part:
//   ['hull', slot, length, beam, h, x, y, z]   an upturned hull, its keel along x (town-bits.js's hullHalf)
//   ['arena', slot, rOut, rIn, h, x, y, z, sides, gate, gateH]   a round arena: an arcaded outer wall in `slot`, a
//                                              tiled rim ('roof'), stands ('seats') down to a barrier ('barrier')
//                                              round a floor of sand ('sand'); its arches in 'arch'. Side number `gate`
//                                              is a way in: a passage `gateH` high under the rim, open between the stands
//   a box of 'fire' is a fire basket's flame: lit day and night, with a glow round it after dark.
// Pure data, no three.js.
import { WOOD, IRON, BRASS, lantern, hullHalf, hullTop } from './town-bits.js';

/**
 * Saltmarsh Harbor's bell tower: on the square at the head of the main street, a
 * whitewashed shaft with an open belfry, the bell hanging in it (and a lamp under
 * it after dark), and a slate spire. 25 m to the tip of its vane.
 */
export const bellTower = {
  size: [5.2, 5.2, 25.2],
  parts: [
    ['box', 'stone', 5.2, 0.5, 5.2, 0, 0, 0], ['box', 'stone', 4.4, 0.5, 4.4, 0, 0.5, 0],
    ['box', 'white', 3.6, 13.5, 3.6, 0, 1.0, 0],
    ['box', 'stone', 3.9, 0.3, 3.9, 0, 7.2, 0],
    ['quad', 'door', 1.1, 2.0, 'f', 0, 1.0, 1.83],
    ['box', 'stone', 4.2, 0.4, 4.2, 0, 14.5, 0],
    ['box', 'white', 0.7, 3.6, 0.7, -1.55, 14.9, -1.55], ['box', 'white', 0.7, 3.6, 0.7, 1.55, 14.9, -1.55],
    ['box', 'white', 0.7, 3.6, 0.7, -1.55, 14.9, 1.55], ['box', 'white', 0.7, 3.6, 0.7, 1.55, 14.9, 1.55],
    ['cyl', BRASS, 0.42, 1.3, 0.95, 0, 15.6, 0, 10], ['box', WOOD, 2.6, 0.3, 0.35, 0, 16.9, 0],
    ['box', 'glass', 0.3, 0.35, 0.3, 0, 15.0, 0],
    ['box', 'stone', 4.4, 0.4, 4.4, 0, 18.5, 0],
    ['hip', 'spire', 4.2, 5.6, 4.2, 0, 18.9, 0],
    ['box', IRON, 0.08, 0.9, 0.08, 0, 24.4, 0], ['box', BRASS, 0.7, 0.12, 0.05, 0.1, 25.0, 0],
    ...lantern(1.0, 2.0, 1.9),
  ],
  panes: [['f', 0, 4.5, 0.5, 1.1, 1.8], ['f', 0, 9.6, 0.5, 1.1, 1.8], ['l', 0, 9.6, 0.5, 1.1, 1.8], ['r', 0, 9.6, 0.5, 1.1, 1.8], ['b', 0, 4.5, 0.5, 1.1, 1.8]],
  block: null, smoke: [], door: 0,
};

// panes cut low in an upturned hull's side, where it is still nearly upright: [face, along, y, w, h, off]
const HULL = { len: 22, beam: 9, h: 7.6 };
const hullPane = (face, x, y = 0.75, w = 0.8, h = 0.62) => { const t = x / (HULL.len / 2); return [face, x, y, w, h, (HULL.beam / 2) * hullHalf(t, y / (HULL.h * hullTop(t))) + 0.02]; };

/**
 * Driftwood Landing's upturned hull: an old ship hauled up keel-up on piles over the
 * shallows and made the town hall, a porch and a door let into her side, windows cut
 * low along her, a stove pipe through her bottom. 22 m long, her keel 7.6 m up.
 */
export const upturnedHull = {
  size: [23, 11, 7.8],
  footing: 'stilts',
  parts: [
    ['hull', 'hull', HULL.len, HULL.beam, HULL.h, 0, 0, 0],
    ['box', 'keel', 0.5, HULL.h * hullTop(1) + 0.9, 0.5, 11.1, 0, 0], ['box', 'keel', 0.5, HULL.h * hullTop(1) + 0.6, 0.5, -11.1, 0, 0],
    ['box', 'board', 3.4, 2.7, 1.8, 0, 0, 4.4], ['gable', 'roof', 3.9, 1.3, 2.2, 0, 2.7, 4.5, 'z', 'board', 0.2],
    ['quad', 'door', 1.1, 1.95, 'f', 0, 0, 5.31], ['quad', 'sign', 2.4, 0.5, 'f', 0, 2.15, 5.32],
    ['box', IRON, 0.5, 2.0, 0.5, -5, HULL.h * hullTop(5 / 11) - 0.6, 0],
    ...lantern(1.15, 1.75, 5.35), ...lantern(-1.15, 1.75, 5.35),
  ],
  panes: [
    hullPane('f', -7.6), hullPane('f', -4.6), hullPane('f', 4.6), hullPane('f', 7.6),
    hullPane('b', -6.0), hullPane('b', -2.0), hullPane('b', 2.0), hullPane('b', 6.0),
  ],
  block: [['hull', 'hull', HULL.len, HULL.beam, HULL.h, 0, 0, 0], ['box', 'board', 3.4, 2.7, 1.8, 0, 0, 4.4]],
  smoke: [[-5, HULL.h * hullTop(5 / 11) + 1.6, 0]], door: 0,
};

// a stone merlon a battlement is made of
const merlon = (slot, x, y, z, w = 1.1, d = 0.6, h = 1.2) => ['box', slot, w, h, d, x, y, z];
// the great light's tower: how wide it is at a height (it tapers from 2.5 m at the deck to 1.7 m at its gallery)
const LIGHT = { x: 6.5, z: -2.5, y0: 4.8, h: 19.5, r0: 2.5, r1: 1.7 };
const lightR = (y) => LIGHT.r0 + (LIGHT.r1 - LIGHT.r0) * (y - LIGHT.y0) / LIGHT.h;
const band = (y0, y1) => ['cyl', 'band', lightR(y1) + 0.04, y1 - y0, lightR(y0) + 0.04, LIGHT.x, y0, LIGHT.z, 12];

/**
 * Northwatch's fort and great light: a stone battery on the shore, four guns through
 * the embrasures of its sea wall, the keeper's house and a flag behind, and a banded
 * lighthouse on it twice the height of any other (its lamp at 25.6 m, `light`). It is
 * the port's lighthouse: world.js puts the lamp's glow and beam there.
 */
export const fort = {
  size: [21, 15, 29.8],
  footing: 'shore',
  light: { x: LIGHT.x, y: 25.6, z: LIGHT.z },
  parts: [
    ['box', 'stone2', 21, 1.2, 15, 0, 0, 0],
    ['box', 'stone', 20, 3.6, 14, 0, 1.2, 0],
    ...[-8, -4, 4, 8].map((x) => merlon('stone', x, 4.8, 6.55, 2.6, 0.9, 1.3)), merlon('stone', 0, 4.8, 6.55, 2.6, 0.9, 0.5),   // (low in the middle, to see out over from the bench)
    ['box', 'stone', 0.9, 1.3, 14, -9.55, 4.8, 0], ['box', 'stone', 0.9, 1.3, 14, 9.55, 4.8, 0],
    ['box', 'stone', 10.5, 0.9, 0.9, -4.75, 4.8, -6.55], ['box', 'stone', 8, 0.9, 0.9, 6, 4.8, -6.55],   // (the gap: the stair up from the town, town-ways.js's fortWay)
    ...[-6, -2, 2, 6].flatMap((x) => [['box', IRON, 0.45, 0.45, 2.2, x, 5.05, 6.3], ['box', WOOD, 1.0, 0.5, 1.4, x, 4.8, 5.0]]),
    ['box', 'wall', 6.0, 3.0, 4.0, -5.5, 4.8, -3.8], ['gable', 'roof', 6.5, 1.8, 4.6, -5.5, 7.8, -3.8, 'x', 'wall', 0.25],
    ['box', 'chimney', 0.6, 1.6, 0.6, -7.8, 8.2, -3.8], ['quad', 'door', 0.9, 1.8, 'f', -4.0, 4.8, -1.79],
    ['box', WOOD, 0.16, 8, 0.16, -9, 4.8, -6], ['quad', 'flag', 1.9, 1.15, 'f', -8.0, 11.5, -5.91],
    ['cyl', 'tower', LIGHT.r1, LIGHT.h, LIGHT.r0, LIGHT.x, LIGHT.y0, LIGHT.z, 12],
    band(8.6, 10.8), band(14.2, 16.4), band(19.8, 22.0),
    ['quad', 'door', 1.0, 2.0, 'f', LIGHT.x, LIGHT.y0, LIGHT.z + LIGHT.r0 * 0.966 + 0.02],
    ['cyl', IRON, 2.3, 0.3, 2.3, LIGHT.x, 24.3, LIGHT.z, 12],
    ['box', 'lamproom', 2.2, 2.1, 2.2, LIGHT.x, 24.6, LIGHT.z],
    ['cyl', 'lamproom', 0.18, 1.4, 1.5, LIGHT.x, 26.7, LIGHT.z, 10], ['ball', BRASS, 0.25, 0.25, 0.25, LIGHT.x, 28.3, LIGHT.z], ['box', IRON, 0.07, 1.4, 0.07, LIGHT.x, 28.4, LIGHT.z],
    ...lantern(-3.2, 6.4, -1.8),
  ],
  panes: [
    ['f', LIGHT.x, 24.9, 1.6, 1.5, LIGHT.z + 1.1, 'early'], ['b', LIGHT.x, 24.9, 1.6, 1.5, -LIGHT.z + 1.1, 'early'],
    ['r', LIGHT.z, 24.9, 1.6, 1.5, LIGHT.x + 1.1, 'early'], ['l', LIGHT.z, 24.9, 1.6, 1.5, -LIGHT.x + 1.1, 'early'],
    ['f', LIGHT.x, 11.5, 0.35, 0.9, LIGHT.z + lightR(11.5) * 0.966, 'dark'], ['f', LIGHT.x, 17.2, 0.35, 0.9, LIGHT.z + lightR(17.2) * 0.966, 'dark'],
    ['f', -6.9, 5.6, 0.7, 0.9, -1.8], ['f', -5.6, 5.6, 0.7, 0.9, -1.8], ['l', -3.8, 5.6, 0.7, 0.9, 8.5], ['b', -5.5, 5.6, 0.7, 0.9, 5.8],
  ],
  block: null, smoke: [[-7.8, 10.2, -3.8]], door: -4.0,
};

// the haunches of a round arch 7 m wide springing at 5 m, in narrow steps filled up to the span over it at
// 8.2 m, with a band of white stone round the opening on both faces (the archivolt)
const ARCH = { half: 3.5, spring: 5.0, top: 8.2, step: 0.35 };
const haunches = [];
for (let x = -ARCH.half + ARCH.step / 2; x < ARCH.half; x += ARCH.step) {
  const y = ARCH.spring + Math.sqrt(Math.max(0, ARCH.half * ARCH.half - x * x));
  if (y < ARCH.top - 0.05) haunches.push(['box', 'stone', ARCH.step, ARCH.top - y, 6.5, x, y, 0]);
  haunches.push(['box', 'trim', ARCH.step + 0.01, 0.45, 6.8, x, y - 0.02, 0]);
}
// the white stone at a tower's corners, its cornice under the battlements and the string course at the arch's spring
const dressing = (x) => [
  ...[-1, 1].flatMap((cx) => [-1, 1].map((cz) => ['box', 'trim', 0.42, 12.6, 0.42, x + cx * 2.55, 0, cz * 3.1])),
  ['box', 'trim', 5.6, 0.35, 6.7, x, 4.65, 0],
];

/**
 * Coralgate's gate: two square towers and a round arch between them over the foot of
 * the pier, with a harbour wall running off either side along the quay. You walk into
 * town through it. It stands on the quay, at the water's edge (`footing`).
 */
export const gate = {
  size: [28, 6.5, 16.6],
  footing: 'shore',
  parts: [
    ...[-1, 1].flatMap((sx) => [
      ['box', 'stone', 5.4, 12.6, 6.5, sx * 6.2, 0, 0], ['box', 'trim', 5.9, 0.5, 7.0, sx * 6.2, 12.6, 0], ...dressing(sx * 6.2),
      ['box', 'trim', 5.3, 0.25, 3.1, sx * 11.4, 4.9, 1.75],
      ...[-2.2, 0, 2.2].flatMap((dx) => [merlon('stone', sx * 6.2 + dx, 13.1, 3.2), merlon('stone', sx * 6.2 + dx, 13.1, -3.2)]),
      ['box', 'stone', 5.0, 5.0, 3.0, sx * 11.4, 0, 1.75], merlon('stone', sx * 10.4, 5.0, 3.0, 1.0, 0.5, 0.9), merlon('stone', sx * 12.8, 5.0, 3.0, 1.0, 0.5, 0.9),
      ['box', WOOD, 0.12, 3.9, 0.12, sx * 6.2, 13.1, 0], ['quad', 'flag', 1.5, 0.95, 'f', sx * 6.2 + 0.75, 15.9, 0.07],
      ...lantern(sx * 4.0, 3.9, 3.3),
    ]),
    ['box', 'stone', 7.0, 4.4, 6.5, 0, ARCH.top, 0], ...haunches, ['box', 'trim', 7.0, 0.4, 6.8, 0, 12.2, 0],
    ['box', 'trim', 0.9, 1.2, 6.9, 0, 7.6, 0],
    merlon('stone', -2.2, 12.6, 3.2), merlon('stone', 0, 12.6, 3.2), merlon('stone', 2.2, 12.6, 3.2),
    merlon('stone', -2.2, 12.6, -3.2), merlon('stone', 0, 12.6, -3.2), merlon('stone', 2.2, 12.6, -3.2),
    ['quad', 'arms', 1.4, 1.6, 'f', 0, 9.6, 3.26],
  ],
  panes: [
    ['f', -6.2, 6.0, 0.6, 1.2, 3.25], ['f', 6.2, 6.0, 0.6, 1.2, 3.25], ['f', -6.2, 9.6, 0.6, 1.1, 3.25], ['f', 6.2, 9.6, 0.6, 1.1, 3.25],
    ['b', -6.2, 6.0, 0.6, 1.2, 3.25], ['b', 6.2, 6.0, 0.6, 1.2, 3.25], ['r', 0, 9.0, 0.6, 1.1, 8.9], ['l', 0, 9.0, 0.6, 1.1, 8.9],
  ],
  block: null, smoke: [], door: 0,
};

/**
 * Frostharbor's longhall: on the hilltop above the town, a long hall of tarred
 * timber under a steep roof, its gables carved and a dragon's head on each ridge
 * end, a porch to the sea, smoke from the ridge, and a fire basket burning at each
 * end, day and night.
 */
export const longhall = {
  size: [29, 12, 12.4],
  parts: [
    ['box', 'stone', 24.6, 0.6, 9.6, 0, 0, 0],
    ['box', 'timber', 24, 3.4, 9, 0, 0.6, 0],
    ['gable', 'roof', 25.4, 6.4, 10.6, 0, 4.0, 0, 'x', 'timber', 0.45],
    ...[-1, 1].flatMap((sx) => [
      ['box', 'carve', 0.35, 2.6, 0.35, sx * 12.35, 9.0, 0], ['hip', 'carve', 0.9, 0.9, 0.6, sx * 12.6, 11.5, 0],
      ['quad', 'carve', 6.0, 0.35, sx > 0 ? 'r' : 'l', sx * 12.28, 4.4, 0], ['quad', 'carve', 3.8, 0.35, sx > 0 ? 'r' : 'l', sx * 12.28, 6.2, 0],
      ['quad', 'carve', 1.8, 0.35, sx > 0 ? 'r' : 'l', sx * 12.28, 8.0, 0],
      ['box', 'timber', 1.0, 1.2, 1.2, sx * 6, 9.4, 0],
      ['box', IRON, 0.22, 3.4, 0.22, sx * 14.0, 0, 3.5], ['cyl', IRON, 0.75, 0.6, 0.4, sx * 14.0, 3.4, 3.5, 8], ['box', 'fire', 0.8, 0.9, 0.8, sx * 14.0, 3.75, 3.5],
    ]),
    ['box', 'timber', 4.4, 3.2, 2.6, 0, 0.6, 5.8], ['gable', 'roof', 5.0, 2.4, 3.4, 0, 3.8, 5.8, 'z', 'carve', 0.25],
    ['quad', 'door', 1.6, 2.4, 'f', 0, 0.6, 7.11],
    ...lantern(1.5, 2.3, 7.15), ...lantern(-1.5, 2.3, 7.15),
  ],
  panes: [
    ...[-10.4, -7.2, -3.6, 3.6, 7.2, 10.4].map((x) => ['f', x, 1.6, 0.7, 0.9, 4.5, Math.abs(x) < 4 ? 'early' : undefined]),
    ...[-8, -3, 3, 8].map((x) => ['b', x, 1.6, 0.7, 0.9, 4.5]),
    ['r', 0, 5.0, 0.7, 0.9, 12.25], ['l', 0, 5.0, 0.7, 0.9, 12.25],
  ],
  block: null, smoke: [[-6, 11.2, 0], [6, 11.2, 0]], door: 0,
};

// ------------------------------------------------------------------ the southern features

// a paper lantern hung from a cord: its glass is paper, in one of the palette's colours, and lit after dusk
const paper = (x, y, z, i) => ['box', ['paper', 'paper2', 'paper3'][i % 3], 0.3, 0.38, 0.3, x, y, z];

/**
 * Lanternfall's chapel, at the top of the lantern stair (town-layout.js lays the stair
 * itself down the pier's line to the quay, and hangs it with paper lanterns): a
 * whitewashed chapel with a blue-tiled dome and a bell gable over its door, on a terrace
 * with a balustrade and more lanterns strung along it.
 */
export const lanternStair = {
  size: [16, 10.4, 11.6],
  plinth: 6,                // (its terrace is built up out of the hilltop: a plinth that much higher than a house's)
  parts: [
    ['box', 'white', 6.6, 5.4, 7.6, 0, 0, -1.2],
    ['gable', 'roof', 7.0, 1.4, 8.0, 0, 5.4, -1.2, 'z', 'white', 0.2],
    ['cyl', 'white', 2.2, 1.8, 2.3, 0, 5.6, -2.0, 10], ['ball', 'dome', 2.25, 2.0, 2.25, 0, 7.4, -2.0],
    ['cyl', 'white', 0.45, 0.8, 0.5, 0, 9.2, -2.0, 8], ['ball', 'dome', 0.5, 0.45, 0.5, 0, 10.0, -2.0],
    ['box', IRON, 0.1, 0.9, 0.1, 0, 10.3, -2.0], ['box', IRON, 0.5, 0.1, 0.1, 0, 10.85, -2.0],
    // the façade, its bell gable open round the bell, a pediment and a cross
    ['box', 'white', 7.4, 6.8, 0.8, 0, 0, 3.0], ['box', 'stone', 7.7, 0.25, 1.0, 0, 6.6, 3.0],
    ['box', 'white', 2.8, 0.5, 0.8, 0, 6.85, 3.0], ['box', 'white', 0.7, 1.6, 0.8, -1.05, 7.35, 3.0], ['box', 'white', 0.7, 1.6, 0.8, 1.05, 7.35, 3.0],
    ['box', 'white', 2.8, 0.5, 0.8, 0, 8.95, 3.0], ['gable', 'white', 2.8, 0.9, 0.8, 0, 9.45, 3.0, 'x', 'white', 0],
    ['cyl', BRASS, 0.2, 0.7, 0.42, 0, 7.75, 3.0, 8], ['box', IRON, 0.12, 1.0, 0.12, 0, 10.35, 3.0], ['box', IRON, 0.55, 0.12, 0.12, 0, 10.9, 3.0],
    ['quad', 'stone', 1.9, 3.0, 'f', 0, 0, 3.405], ['quad', 'door', 1.4, 2.6, 'f', 0, 0, 3.41],
    // the terrace before it: a balustrade either side of the steps, a post at each end, lanterns strung between
    ...[-1, 1].flatMap((sx) => [
      ['box', 'white', 4.6, 0.9, 0.35, sx * 5.4, 0, 5.0], ['box', 'white', 0.35, 0.9, 7.4, sx * 7.8, 0, 1.5],
      ['box', 'white', 0.4, 2.7, 0.4, sx * 3.1, 0, 5.0], ['box', 'white', 0.4, 2.7, 0.4, sx * 7.8, 0, 5.0],
      ['box', IRON, 4.7, 0.04, 0.04, sx * 5.45, 2.55, 5.0],
      ...[0, 1, 2, 3].map((i) => paper(sx * (3.9 + i * 1.1), 2.05 + (i === 1 || i === 2 ? -0.08 : 0), 5.0, i + (sx > 0 ? 1 : 0))),
    ]),
    ...lantern(1.15, 2.2, 3.5), ...lantern(-1.15, 2.2, 3.5),
  ],
  panes: [
    ['f', 0, 3.5, 0.9, 0.9, 3.4, 'church'],
    ['l', -3.4, 1.8, 0.6, 1.6, 3.3, 'church'], ['l', 0.4, 1.8, 0.6, 1.6, 3.3, 'church'], ['r', -3.4, 1.8, 0.6, 1.6, 3.3, 'church'], ['r', 0.4, 1.8, 0.6, 1.6, 3.3, 'church'],
  ],
  block: null, smoke: [], door: 0,
};

/**
 * Brightwater's bull ring: on the hilltop above the town, a round arena with two tiers
 * of arches round its white wall, tiled along its rim, a floor of sand inside and flags all
 * round. A tall gate faces the sea, the ring's name over it and its doors standing open: you
 * walk in under it, between the stands, onto the sand (a bull and a matador are at home there:
 * town-people.js). `gate`: half its opening's width and how high it is.
 */
export const RING = { ro: 10, rr: 7.8, ri: 5.4, h: 7.8, z: -0.6, sides: 18, side: 13, gate: { hw: 1.15, h: 3.6 } };
const GATE = RING.ro + 0.6, GW = RING.gate.hw, GH = RING.gate.h, SLANT = 0.7;   // (SLANT: how far its top corners are cut off, as an arch's are)
// a flat face of the gate's right side, or (sx -1) the same one on its left, turned to look the same way
const face = (slot, sx, at) => { const P = at.map(([x, y, z]) => [x * sx, y, z]); return ['face', slot, ...(sx < 0 ? P.reverse() : P)]; };
const FLAGS = [];
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 + Math.PI / 12, x = Math.cos(a) * (RING.ro - 0.7), z = RING.z - Math.sin(a) * (RING.ro - 0.7);
  if (z > RING.ro - 3) continue;            // (none over the gate: it has its own)
  FLAGS.push(['box', WOOD, 0.1, 3.0, 0.1, x, RING.h, z], ['box', i % 2 ? 'flag2' : 'flag', 1.2, 0.75, 0.04, x + 0.65, RING.h + 2.15, z]);
}
export const bullRing = {
  size: [20.6, 21.4, 13.0],
  level: RING.ri + 0.6,     // the ground under its sand is levelled: its floor is no lower than the highest of it …
  plinth: 6, sink: 4,       // … so it stands on a terrace built out of the hill, dug into it at the back
  // the path from the square comes round to the terrace's front corner (`bend`, `foot`; it runs on `under` the first steps), where two stairs start: one along
  // its front to a landing before the gate (`stair`: from, to, how wide, and how long the landing is), and the way up to the rim (ashore/town-ways.js)
  approach: { bend: [10.9, 17.6], foot: [11.2, 10.6], under: 0.7, stair: [[10.5, 11.95], [1.65, 11.95]], w: 2.2, landing: 3.3 },
  parts: [
    ['arena', 'white', RING.ro, RING.ri, RING.h, 0, 0, RING.z, RING.sides, RING.side, GH],
    // the gate: a pier each side of the way in, and the rest of its tower over them
    ...[-1, 1].flatMap((sx) => [
      ['box', 'white', 2.6 - GW, GH, 1.6, (sx * (2.6 + GW)) / 2, 0, GATE - 0.8, 'tu'],
      ['box', 'stone', 0.34, GH + 0.34, 0.12, sx * (GW + 0.17), 0, GATE + 0.05, 'bu'],
      // (the opening's top corner, cut off on the slant: its front, its back and the slope between)
      face('white', sx, [[GW, GH - SLANT, GATE + 0.02], [GW, GH, GATE + 0.02], [GW - SLANT, GH, GATE + 0.02]]),
      face('white', -sx, [[-GW, GH - SLANT, GATE - 1.6], [-GW, GH, GATE - 1.6], [SLANT - GW, GH, GATE - 1.6]]),
      face('white', sx, [[GW, GH - SLANT, GATE + 0.02], [GW - SLANT, GH, GATE + 0.02], [GW - SLANT, GH, GATE - 1.6], [GW, GH - SLANT, GATE - 1.6]]),
      // its door on that side, swung in against the passage's wall
      ['box', 'door', 0.09, 2.85, 1.08, sx * (GW + 0.06), 0, GATE - 1.6 - 0.56, 'u'],
    ]),
    ['box', 'white', 5.2, 9.6 - GH, 1.6, 0, GH, GATE - 0.8, 't'], ['box', 'stone', GW * 2 + 0.68, 0.34, 0.12, 0, GH, GATE + 0.05, 'b'], ['gable', 'white', 5.2, 1.4, 1.6, 0, 9.6, GATE - 0.8, 'x', 'white', 0],
    ['box', 'stone', 5.5, 0.3, 1.8, 0, 9.3, GATE - 0.8],
    ['quad', 'sign', 3.0, 0.7, 'f', 0, 5.4, GATE + 0.01],
    ['box', WOOD, 0.12, 2.4, 0.12, 0, 10.6, GATE - 0.8], ['box', 'flag', 1.5, 0.95, 0.04, 0.75, 12.0, GATE - 0.8],
    ...lantern(-1.85, 3.4, GATE + 0.05), ...lantern(1.85, 3.4, GATE + 0.05),
    ...FLAGS,
  ],
  panes: [['f', -1.4, 6.8, 0.6, 1.0, GATE, 'early'], ['f', 1.4, 6.8, 0.6, 1.0, GATE, 'early']],
  block: null, smoke: [], door: 0,
};

// a windmill's tower tapers from r0 at the ground to r1 at the cap: where its front (or back) face is at a height
const MILL = { r0: 2.6, r1: 2.0, h: 8.6, z: -0.4, hub: { y: 9.6, z: 3.1 }, reach: 6.0 };
const millFace = (y, side = 1) => MILL.z * side + 0.951 * (MILL.r0 + ((MILL.r1 - MILL.r0) * y) / MILL.h) + 0.02;

/**
 * A windmill's four sails round (cx, cy, cz), in the plane of its face: two long arms
 * across each other, and on each arm a canvas to its trailing side, so they turn like
 * a pinwheel. sea-town.js turns a set of them with the wind; from far off they are
 * part of the mill's block, standing still.
 */
export function millSails(cx = 0, cy = 0, cz = 0) {
  const R = MILL.reach, out = [['box', WOOD, R * 2, 0.22, 0.14, cx, cy - 0.11, cz], ['box', WOOD, 0.22, R * 2, 0.14, cx, cy - R, cz]];
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const ox = dy, oy = -dx, mid = R * 0.6, w = dx ? R * 0.72 : 1.3, h = dx ? 1.3 : R * 0.72;
    out.push(['box', 'canvas', w, h, 0.06, cx + dx * mid + ox * 0.78, cy + dy * mid + oy * 0.78 - h / 2, cz + 0.06]);
  }
  return out;
}

/**
 * Windrest's windmills: five white mills along the ridge above the town (town-layout.js
 * stands them; the middle one is the feature), each a tapering tower under a wooden
 * cap, its door and lantern to the sea, and its sails turning with the wind (`mill`:
 * the middle of the sails and how far they reach; `ridge`: how many stand there).
 */
export const windmills = {
  size: [12.6, 6.0, 15.8],
  mill: { y: MILL.hub.y, z: MILL.hub.z, r: MILL.reach },
  ridge: 5,
  parts: [
    ['cyl', 'white', MILL.r1, MILL.h, MILL.r0, 0, 0, MILL.z, 10],
    ['cyl', 'cap', 0, 2.4, MILL.r1 + 0.35, 0, MILL.h, MILL.z, 10],
    ['box', WOOD, 0.45, 0.45, 3.0, 0, MILL.hub.y - 0.22, 1.4], ['box', WOOD, 0.7, 0.7, 0.3, 0, MILL.hub.y - 0.35, 2.95],
    ['quad', 'door', 1.0, 1.9, 'f', 0, 0, millFace(0)],
    ...lantern(0.95, 1.8, millFace(1.8) + 0.05),
  ],
  panes: [['f', 0, 3.6, 0.6, 0.8, millFace(3.6)], ['f', 0, 6.1, 0.55, 0.7, millFace(6.1)], ['b', 0, 4.6, 0.6, 0.8, millFace(4.6, -1)]],
  block: [['cyl', 'white', MILL.r1, MILL.h, MILL.r0, 0, 0, MILL.z, 10], ['cyl', 'cap', 0, 2.4, MILL.r1 + 0.35, 0, MILL.h, MILL.z, 10], ...millSails(0, MILL.hub.y, MILL.hub.z)],
  smoke: [], door: 0,
};
