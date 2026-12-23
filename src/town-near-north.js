// The northern towns up close (Phase 22.5, docs/shipped-plans.md, "The look, close up"): what town-near.js's
// home kit is to Port Haven, for Northwatch, Coralgate and Frostharbor. Told as what differs from the home
// kit (town-near.js puts it over that one): white sash sills and door cases, iron-bound signs, granite setts
// and flags underfoot, coal, wool, oil and kegs by the doors, an iron pump, clipped box in tubs.
// Each palette has a look of its own over it (`looks`):
//   stone   Northwatch: the kit as it is, shot and a rammer by the fort's guns
//   coral   Coralgate: coral stone kerbs, coral and shells by the doors, chains and a lantern at the gate
//   snow    Frostharbor: the streets swept and the lanes trodden snow between low banks, no flowers, firewood,
//           a sled, little firs in tubs, snow on whatever stands out, shields and skis at the longhall
// Besides the home kit's fields it uses `body`, `reach`, `kerb` and `features` (see NEAR_KITS in town-near.js).
// Pure data in town-styles.js's notation, no three.js.
import { WOOD, DARKWOOD, IRON, BRASS, THINGS } from './town-bits.js';

const RED = '#b23a34', CREAM = '#f2efe6', SNOW = '#eef3f8', ROPE = '#c2ad84', WOOL = ['#e6ddca', '#8a9aa8', '#a8483e'];

// ------------------------------------------------------------------ the signs: a round-headed board on a scrolled bracket
// (each in its own space: out from the wall along +z, the board's middle at y 2.3, z 0.6)
const signBoard = (emblem) => [
  ['box', IRON, 0.05, 0.06, 1.1, 0, 2.86, 0.52], ['box', IRON, 0.05, 0.42, 0.05, 0, 2.5, 0.05],
  ['box', IRON, 0.02, 0.14, 0.02, 0, 2.73, 0.6],
  ['box', 'sign', 0.06, 0.6, 0.8, 0, 2.0, 0.6], ['box', 'sign', 0.06, 0.13, 0.48, 0, 2.6, 0.6], ['box', 'frame', 0.08, 0.05, 0.84, 0, 1.96, 0.6],
  ...emblem,
];
const ANCHOR = [
  ['box', BRASS, 0.1, 0.38, 0.06, 0, 2.12, 0.6], ['box', BRASS, 0.1, 0.05, 0.28, 0, 2.42, 0.6], ['box', BRASS, 0.1, 0.06, 0.36, 0, 2.12, 0.6],
  ['box', BRASS, 0.1, 0.12, 0.06, 0, 2.16, 0.43], ['box', BRASS, 0.1, 0.12, 0.06, 0, 2.16, 0.77],
];
const PAINT_POT = [
  ['box', '#d9d6cf', 0.1, 0.22, 0.26, 0, 2.08, 0.64], ['box', RED, 0.1, 0.07, 0.27, 0, 2.28, 0.64], ['box', RED, 0.1, 0.1, 0.05, 0, 2.19, 0.55],
  ['box', '#e6d2a4', 0.1, 0.3, 0.04, 0, 2.24, 0.38], ['box', '#3d6a8a', 0.1, 0.1, 0.08, 0, 2.5, 0.38],
];
const ROCKET = [
  ['box', RED, 0.1, 0.32, 0.1, 0, 2.14, 0.6], ['hip', '#f4d35e', 0.1, 0.13, 0.1, 0, 2.46, 0.6], ['box', '#7fa8c4', 0.1, 0.1, 0.05, 0, 2.12, 0.51],
  ['box', '#7fa8c4', 0.1, 0.1, 0.05, 0, 2.12, 0.69], ['box', '#f4d35e', 0.1, 0.05, 0.05, 0, 2.48, 0.8], ['box', '#f4d35e', 0.1, 0.05, 0.05, 0, 2.42, 0.4],
];
const HAT = [['box', CREAM, 0.1, 0.05, 0.42, 0, 2.15, 0.6], ['box', CREAM, 0.1, 0.22, 0.24, 0, 2.2, 0.6], ['box', RED, 0.1, 0.05, 0.25, 0, 2.23, 0.6]];

const planks = (a, b, c) => [['box', a, 2.0, 0.12, 0.34, 0, 0, 0], ['box', b, 1.9, 0.12, 0.32, 0.06, 0.12, 0.01], ['box', c, 1.95, 0.12, 0.3, -0.04, 0.24, -0.01]];
const bench = (top) => [
  ['box', top, 1.7, 0.09, 0.44, 0, 0.42, 0], ['box', top, 1.7, 0.26, 0.06, 0, 0.72, -0.2],
  ['box', IRON, 0.08, 1.0, 0.08, -0.72, 0, -0.2], ['box', IRON, 0.08, 1.0, 0.08, 0.72, 0, -0.2], ['box', IRON, 0.08, 0.42, 0.08, -0.72, 0, 0.16], ['box', IRON, 0.08, 0.42, 0.08, 0.72, 0, 0.16],
];
const pump = (iron, water) => [
  ['box', 'stone', 0.8, 0.22, 0.8, 0, 0, 0], ['cyl', iron, 0.13, 1.35, 0.17, 0, 0.22, 0, 6], ['cyl', iron, 0.05, 0.22, 0.2, 0, 1.57, 0, 6],
  ['box', iron, 0.08, 0.08, 0.36, 0, 1.0, 0.28], ['box', iron, 0.06, 0.06, 0.7, 0, 1.4, -0.42], ['box', iron, 0.05, 0.3, 0.05, 0, 1.12, -0.74],
  ['box', 'stone', 1.25, 0.42, 0.62, 0, 0, 0.72], ['quad', water, 1.05, 0.44, 'u', 0, 0.43, 0.72],
];
// a clipped box bush in a half barrel
const tub = (green, more = []) => [['cyl', WOOD, 0.24, 0.32, 0.2, 0, 0, 0, 7], ['ball', green, 0.25, 0.25, 0.25, 0, 0.5, 0], ...more];

/** The kit all three share: Northwatch's, as it is. */
export const NORTH_NEAR = {
  // granite setts up the main street, flags on the quay and the square, cobbles along the lanes
  ground: { quay: 'flags', main: 'setts', square: 'flags', lane: 'cobbles', path: 'path', boardwalk: 'boards', stair: 'setts', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry', ice: 'ice', bank: 'snow' },
  colors: { frame: 'trim', sill: 'trim', kerb: '#a29c90', coping: '#d3cec2', cloth: ['#e6ddca', '#8a9aa8', '#a8483e', '#4f6a8a', '#c9b48a', '#5f7f6a'] },
  door: { jamb: 0.12, lintel: 0.2, depth: 0.14, sill: 0.4, cased: true },
  boxes: 0,
  body: { tall: { sign: [-2.05, 2.7] } },   // (on the door's other side from its bay window)
  signs: { shipwright: signBoard(ANCHOR), paint: signBoard(PAINT_POT), chandler: signBoard(ROCKET), tailor: signBoard(HAT) },
  board: [
    ['box', IRON, 0.1, 2.2, 0.1, -0.85, 0, 0], ['box', IRON, 0.1, 2.2, 0.1, 0.85, 0, 0],
    ['box', 'sign', 1.7, 1.1, 0.08, 0, 0.92, 0], ['gable', 'roof', 2.05, 0.4, 0.5, 0, 2.08, 0, 'x', DARKWOOD, 0.05],
    ['quad', '#f4f1ea', 0.34, 0.42, 'f', -0.55, 1.42, 0.045], ['quad', '#efe2c4', 0.3, 0.36, 'f', -0.08, 1.5, 0.045], ['quad', '#f4f1ea', 0.38, 0.3, 'f', 0.45, 1.55, 0.045],
    ['quad', '#f8ecd0', 0.32, 0.34, 'f', 0.2, 1.05, 0.045], ['quad', '#f4f1ea', 0.3, 0.3, 'f', -0.42, 1.04, 0.045],
  ],
  goods: { shipwright: ['planks', 'rope', 'oars', 'chain'], paint: ['pots', 'pots', 'barrel'], chandler: ['oil', 'rockets', 'crate', 'sack'], tailor: ['wool', 'flowerPot', 'bench'] },
  reach: { chain: 0.5, oil: 0.75, wool: 0.6 },
  things: {
    barrel: THINGS.barrel,
    planks: planks('#8f7a5c', '#7d6a4e', '#9b8666'),
    rope: [['cyl', ROPE, 0.32, 0.28, 0.36, 0, 0, 0, 8], ['cyl', '#6e5d44', 0.12, 0.02, 0.12, 0, 0.28, 0, 6]],
    oars: [['box', '#a88a62', 0.06, 2.0, 0.06, -0.18, 0, 0], ['box', CREAM, 0.17, 0.5, 0.03, -0.18, 1.7, 0.02], ['box', '#9a7c56', 0.06, 2.0, 0.06, 0.18, 0, 0.04], ['box', CREAM, 0.17, 0.5, 0.03, 0.18, 1.7, 0.06]],
    chain: [['ball', IRON, 0.42, 0.18, 0.36, 0, 0.1, 0], ['box', '#4a4a56', 0.08, 1.15, 0.08, 0.1, 0.05, -0.2], ['box', '#4a4a56', 0.6, 0.09, 0.09, 0.1, 0.95, -0.2]],
    pots: [['cyl', '#8a8f94', 0.15, 0.28, 0.15, -0.3, 0, 0, 7], ['cyl', RED, 0.15, 0.28, 0.15, 0.05, 0, 0.12, 7], ['cyl', '#e8b23a', 0.15, 0.28, 0.15, 0.36, 0, -0.04, 7], ['cyl', '#3d6a8a', 0.13, 0.24, 0.13, -0.1, 0.28, 0.02, 7]],
    rockets: [
      ['box', DARKWOOD, 1.2, 0.5, 0.34, 0, 0, 0], ['box', RED, 0.09, 0.5, 0.09, -0.4, 0.45, 0], ['hip', '#f4d35e', 0.12, 0.14, 0.12, -0.4, 0.95, 0],
      ['box', '#3d6a8a', 0.09, 0.56, 0.09, 0, 0.45, 0], ['hip', CREAM, 0.12, 0.14, 0.12, 0, 1.01, 0], ['box', '#e8b23a', 0.09, 0.46, 0.09, 0.4, 0.45, 0], ['hip', RED, 0.12, 0.14, 0.12, 0.4, 0.91, 0],
    ],
    // lamp oil by the barrel, one on its side with a tap
    oil: [['cyl', '#5a4a3a', 0.36, 0.9, 0.36, -0.36, 0, 0, 7], ['cyl', '#5a4a3a', 0.36, 0.9, 0.36, 0.38, 0, -0.04, 7], ['cyl', BRASS, 0.2, 0.3, 0.24, -0.36, 0.9, 0, 6], ['box', '#7fa8c4', 0.3, 0.3, 0.02, 0.38, 0.32, 0.34]],
    sack: [['ball', '#b9ab8c', 0.3, 0.26, 0.26, 0, 0.26, 0], ['ball', '#a99b7c', 0.26, 0.22, 0.24, 0.32, 0.2, 0.18]],
    wool: [['box', DARKWOOD, 1.0, 0.36, 0.5, 0, 0, 0], ['ball', WOOL[0], 0.22, 0.2, 0.2, -0.28, 0.42, 0], ['ball', WOOL[1], 0.2, 0.19, 0.2, 0.05, 0.42, 0.04], ['ball', WOOL[2], 0.2, 0.18, 0.2, 0.33, 0.4, -0.02]],
    flowerPot: tub('#47703f'),
    pump: pump('#2f4a42', '#7fa9b8'),
    bench: bench('#6b5a48'),
    crate: [['box', '#a38a66', 0.9, 0.75, 0.9, 0, 0, 0], ['box', '#8a7353', 0.96, 0.09, 0.96, 0, 0.55, 0]],
    // lobster creels: a slatted base and a net hood
    lobsterPots: [['gable', '#6f7f78', 0.8, 0.45, 0.52, 0, 0.06, 0, 'x', '#5a6a62', 0], ['box', '#6a5a45', 0.84, 0.07, 0.56, 0, 0, 0], ['gable', '#6f7f78', 0.8, 0.45, 0.52, 0.86, 0.06, 0.1, 'x', '#5a6a62', 0], ['box', '#6a5a45', 0.84, 0.07, 0.56, 0.86, 0, 0.1]],
    nets: [['ball', '#4f6272', 0.8, 0.24, 0.62, 0, 0.12, 0], ['ball', '#5d7182', 0.5, 0.2, 0.42, 0.3, 0.28, -0.1], ['ball', '#d9843a', 0.12, 0.12, 0.12, -0.2, 0.34, 0.24]],
    barrels: [...THINGS.barrel, ...THINGS.barrel.map((p) => [...p.slice(0, 5), p[5] + 0.9, p[6], p[7] + 0.1, ...p.slice(8)])],
  },
  features: {
    // shot stacked by the guns, a rammer against the wall and a bucket (each clear of the bench at the parapet)
    fort: [
      ...[-4, 4].flatMap((x) => [['ball', '#33333d', 0.2, 0.2, 0.2, x - 0.2, 5.0, 5.55], ['ball', '#33333d', 0.2, 0.2, 0.2, x + 0.2, 5.0, 5.55], ['ball', '#33333d', 0.2, 0.2, 0.2, x, 5.32, 5.55]]),
      ...[-6, -2, 2, 6].flatMap((x) => [['cyl', '#3a2c20', 0.28, 0.12, 0.28, x - 0.62, 4.82, 5.4, 6], ['cyl', '#3a2c20', 0.28, 0.12, 0.28, x + 0.62, 4.82, 5.4, 6]]),
    ],
  },
};

/** Coralgate, over that: its kerbs coral, pink in the wash, shells and coral by the doors, and its gate. */
const CORAL = {
  colors: { kerb: '#cf9f8f', coping: '#efd3c6', cloth: ['#f4ece0', '#e8a08e', '#7fb0b8', '#d9c08a', '#f4ece0', '#b8606a'] },
  goods: { tailor: ['coral', 'wool', 'bench'], chandler: ['rockets', 'crate', 'sack'] },
  reach: { coral: 0.5 },
  things: {
    flowerPot: tub('#4f8a4a', [['ball', '#e88a86', 0.1, 0.1, 0.1, 0.14, 0.64, 0.12]]),
    // a branch of coral in a tub
    coral: [['cyl', '#e8dccb', 0.3, 0.36, 0.26, 0, 0, 0, 7], ['box', '#e0604e', 0.1, 0.55, 0.1, 0, 0.34, 0], ['box', '#e0604e', 0.09, 0.4, 0.09, -0.16, 0.5, 0.02], ['box', '#ea7a66', 0.09, 0.32, 0.09, 0.17, 0.46, -0.03], ['box', '#e0604e', 0.4, 0.08, 0.08, 0, 0.5, 0]],
    pump: pump('#3a5a66', '#8fc4c8'),
    bench: bench('#8a6a50'),
  },
  features: {
    // under the arch: a ring and a chain on either side, the keeper's stool and lamp shelf, and the gate itself folded back
    // against each side of the way (forty years open)
    gate: [
      ...[-1, 1].flatMap((sx) => [
        ['box', '#5a4636', 0.14, 4.4, 2.9, sx * 3.42, 0.15, -1.1], ['box', IRON, 0.17, 0.14, 2.9, sx * 3.42, 0.9, -1.1], ['box', IRON, 0.17, 0.14, 2.9, sx * 3.42, 3.5, -1.1], ['box', BRASS, 0.2, 0.2, 0.2, sx * 3.4, 2.1, 0.1],
      ]),
    ],
  },
};

const cap = (w, d, y, x = 0, z = 0) => ['box', SNOW, w, 0.08, d, x, y, z];

/** Frostharbor, over it: swept stone and trodden snow, banks along every way, nothing green but the firs. */
const FROST = {
  ground: { quay: 'swept', main: 'swept', square: 'swept', lane: 'snow', path: 'snow', boardwalk: 'boards', stair: 'swept', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry', ice: 'ice', bank: 'snow' },
  colors: { frame: '#d9d2c4', sill: SNOW, kerb: SNOW, coping: '#d5dade', cloth: ['#8a2f2a', '#e6ddca', '#2f5f7a', '#6a5a4a', '#c48a3a'] },
  kerbs: ['main', 'lane', 'path'], kerb: { high: 0.14, tag: 'bank' },
  goods: { shipwright: ['sled', 'planks', 'rope'], paint: ['pots', 'firewood', 'barrel'], chandler: ['oil', 'firewood', 'rockets', 'crate'], tailor: ['furs', 'firewood'] },
  reach: { sled: 0.85, firewood: 0.85, furs: 0.7 },
  things: {
    // split logs in a rick, snow on the top
    firewood: [['box', '#8a6a4a', 1.5, 0.3, 0.42, 0, 0, 0], ['box', '#a5825a', 1.44, 0.28, 0.4, 0.02, 0.3, 0], ['box', '#7a5c40', 1.5, 0.26, 0.42, 0, 0.58, 0], cap(1.56, 0.48, 0.84)],
    sled: [['box', '#7a4a32', 0.07, 0.09, 1.5, -0.3, 0, 0], ['box', '#7a4a32', 0.07, 0.09, 1.5, 0.3, 0, 0], ['box', '#a5825a', 0.76, 0.06, 1.2, 0, 0.28, -0.05], ['box', DARKWOOD, 0.66, 0.2, 0.08, 0, 0.09, 0.4], ['box', DARKWOOD, 0.66, 0.2, 0.08, 0, 0.09, -0.45], ['ball', '#b9ab8c', 0.28, 0.2, 0.3, 0, 0.5, -0.2]],
    // furs over a rail
    furs: [['box', DARKWOOD, 0.08, 1.3, 0.08, -0.6, 0, 0], ['box', DARKWOOD, 0.08, 1.3, 0.08, 0.6, 0, 0], ['box', WOOD, 1.36, 0.07, 0.07, 0, 1.25, 0], ['box', '#7a5a42', 0.36, 0.85, 0.14, -0.33, 0.46, 0], ['box', '#e6e0d4', 0.32, 0.75, 0.16, 0.05, 0.56, 0], ['box', '#9a8878', 0.32, 0.8, 0.14, 0.4, 0.5, 0]],
    // a little fir in a tub
    flowerPot: [['cyl', WOOD, 0.22, 0.3, 0.19, 0, 0, 0, 7], ['cyl', '#2f5a44', 0, 0.55, 0.32, 0, 0.3, 0, 7], ['cyl', SNOW, 0, 0.3, 0.17, 0, 0.62, 0, 7]],
    pump: [...pump('#7a2f2a', '#bfe0ec'), cap(0.42, 0.42, 1.7)],
    bench: [...bench('#6b5a48'), cap(1.6, 0.1, 0.98, 0, -0.2)],
    crate: [['box', '#a38a66', 0.9, 0.75, 0.9, 0, 0, 0], cap(0.96, 0.96, 0.75)],
    lobsterPots: [['box', '#5a4c3c', 0.8, 0.42, 0.5, 0, 0, 0], cap(0.84, 0.54, 0.42), ['box', '#5a4c3c', 0.8, 0.42, 0.5, 0.86, 0, 0.1], cap(0.84, 0.54, 0.42, 0.86, 0.1)],
    barrels: [...THINGS.barrel, ...THINGS.barrel.map((p) => [...p.slice(0, 5), p[5] + 0.9, p[6], p[7] + 0.1, ...p.slice(8)])],
  },
  features: {
    // a row of shields along the front under the eaves, skis stood by the porch, firewood along the wall
    longhall: [
      ...[-8.8, -5.4, 5.4, 8.8].flatMap((x, i) => [['box', ['#8a2f2a', '#2f5f7a', '#c48a3a', '#3f6a3a'][i], 0.9, 0.9, 0.09, x, 2.65, 4.56], ['ball', BRASS, 0.16, 0.16, 0.1, x, 3.1, 4.64]]),
      ...[2.75, 3.0].map((x) => ['box', '#a5825a', 0.11, 2.3, 0.05, x, 0.6, 4.62]),
      ['box', '#8a6a4a', 2.6, 0.55, 0.45, -9, 0.6, 4.75], ['box', '#a5825a', 2.5, 0.4, 0.42, -9, 1.15, 4.74], ['box', SNOW, 2.7, 0.1, 0.5, -9, 1.55, 4.75],
    ],
  },
};

/** The looks over it, by palette (Northwatch's is the kit itself). */
export const NORTH_LOOKS = { coral: CORAL, snow: FROST };
