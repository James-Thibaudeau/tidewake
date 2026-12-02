// The ports' features built in Phase 14.3 (docs/feature-plan.md, "Phase 14: Port
// towns"): Saltmarsh's bell tower and Driftwood Landing's upturned hull for the home
// kit, Northwatch's fort and great light, Coralgate's gate and Frostharbor's longhall
// for the northern kit. Templates in town-styles.js's notation (see the top of that
// file), plus `light` where the feature is the port's lighthouse (where its lamp
// burns), `footing` ('shore': it may stand at the water's edge, its plinth down into
// the shallows; 'stilts': on piles over them) and two more kinds of part:
//   ['hull', slot, length, beam, h, x, y, z]   an upturned hull, its keel along x (town-bits.js's hullHalf)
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
    ...[-8, -4, 0, 4, 8].map((x) => merlon('stone', x, 4.8, 6.55, 2.6, 0.9, 1.3)),
    ['box', 'stone', 0.9, 1.3, 14, -9.55, 4.8, 0], ['box', 'stone', 0.9, 1.3, 14, 9.55, 4.8, 0], ['box', 'stone', 20, 0.9, 0.9, 0, 4.8, -6.55],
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
