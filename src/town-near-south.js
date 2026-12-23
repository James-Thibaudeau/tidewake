// The southern towns up close (Phase 22.5, docs/shipped-plans.md, "The look, close up"): what
// Lanternfall, Brightwater and Windrest have that only shows on foot, as town-near.js's home
// kit is for the home towns. It is told as what differs from that one: white surrounds and
// tiled signs, benches of whitewashed masonry with a band of tiles, an orange tree in a tiled
// tub where a home town has its pump (there is a fountain on the plaza already), oil jars and
// baskets on the quay, and washing in the sun. Each palette has a look of its own (`looks`):
//   lanterns    Lanternfall: teal tiles, paper lanterns for sale at the rocket seller's
//   ochre       Brightwater: red tiles, baskets of peppers along the quay
//   whitewash   Windrest: blue tiles, sacks of flour down from the mills
// Pure data in town-styles.js's notation, no three.js; town-near.js lays it and draws it.
import { DARKWOOD, IRON, BRASS } from './town-bits.js';

const CLAY = '#b8643e', CLAY2 = '#a5573a', LEAF = '#3f8a3a', LEAF2 = '#4c9a42', ORANGE = '#f08a2a', RED = '#d8402f', LIME = '#8fbf4a', GOLD = '#f2c14e', WICKER = '#c79a5a', WICKER2 = '#b3854a', STRAW = '#ecd9a0', SACK = '#e6dabb';

// a keeper's sign: glazed tiles in a white frame, hung from an iron rod low enough to go under a balcony.
// The emblem is on both faces (0.1 thick through its 0.05), its middle at y 2.23, z 0.6
const tiles = (emblem) => [
  ['box', IRON, 0.05, 0.05, 1.05, 0, 2.66, 0.5], ['box', IRON, 0.05, 0.3, 0.05, 0, 2.38, 0.05],
  ['box', 'tile', 0.05, 0.7, 0.8, 0, 1.9, 0.6], ['box', 'white', 0.07, 0.56, 0.66, 0, 1.97, 0.6],
  ...emblem,
];
const ANCHOR = [
  ['box', 'ink', 0.1, 0.34, 0.05, 0, 2.05, 0.6], ['box', 'ink', 0.1, 0.04, 0.24, 0, 2.33, 0.6], ['box', 'ink', 0.1, 0.05, 0.32, 0, 2.05, 0.6],
  ['box', 'ink', 0.1, 0.1, 0.05, 0, 2.07, 0.45], ['box', 'ink', 0.1, 0.1, 0.05, 0, 2.07, 0.75], ['box', BRASS, 0.1, 0.07, 0.1, 0, 2.39, 0.6],
];
const PAINT_POT = [
  ['box', 'ink', 0.1, 0.22, 0.24, 0, 2.04, 0.64], ['box', RED, 0.1, 0.07, 0.25, 0, 2.24, 0.64], ['box', RED, 0.1, 0.08, 0.05, 0, 2.17, 0.56],
  ['box', DARKWOOD, 0.1, 0.24, 0.04, 0, 2.16, 0.42], ['box', GOLD, 0.1, 0.1, 0.08, 0, 2.06, 0.42],
];
const ROCKET = [
  ['box', RED, 0.1, 0.26, 0.09, 0, 2.08, 0.6], ['hip', GOLD, 0.1, 0.12, 0.09, 0, 2.34, 0.6], ['box', 'ink', 0.1, 0.1, 0.05, 0, 2.04, 0.52], ['box', 'ink', 0.1, 0.1, 0.05, 0, 2.04, 0.68],
  ['box', GOLD, 0.1, 0.06, 0.06, 0, 2.4, 0.8], ['box', RED, 0.1, 0.06, 0.06, 0, 2.34, 0.4],
];
const HAT = [['box', STRAW, 0.1, 0.05, 0.42, 0, 2.12, 0.6], ['box', STRAW, 0.1, 0.18, 0.2, 0, 2.17, 0.6], ['box', 'ink', 0.1, 0.05, 0.21, 0, 2.17, 0.6]];

// a big clay jar (oil, or water kept cool), a round basket with something heaped in it
const jar = (x, z, k = 1, c = CLAY) => [['cyl', c, 0.3 * k, 0.5 * k, 0.17 * k, x, 0, z, 7], ['cyl', c, 0.13 * k, 0.32 * k, 0.3 * k, x, 0.5 * k, z, 7], ['cyl', c, 0.18 * k, 0.07 * k, 0.16 * k, x, 0.82 * k, z, 5]];
const basket = (x, z, fill, c = WICKER) => [['cyl', c, 0.32, 0.34, 0.24, x, 0, z, 7], ['ball', fill, 0.28, 0.15, 0.28, x, 0.34, z]];
// a paper lantern on show (unlit: a plain box with dark ends; the ones over the street are the sea's, lit at dusk)
const shown = (c, x, y, z, s = 1) => [['box', c, 0.3 * s, 0.34 * s, 0.3 * s, x, y, z], ['box', DARKWOOD, 0.2 * s, 0.05, 0.2 * s, x, y + 0.34 * s, z]];

const THINGS_NEAR = {
  // whitewashed masonry with a band of tiles, warm from the sun
  bench: [['box', 'white', 1.7, 0.4, 0.46, 0, 0, 0.02], ['box', 'tile', 1.78, 0.06, 0.52, 0, 0.4, 0.02], ['box', 'white', 1.7, 0.92, 0.14, 0, 0, -0.26], ['quad', 'tile', 1.5, 0.2, 'f', 0, 0.58, -0.185], ['quad', 'tile', 1.5, 0.2, 'b', 0, 0.58, -0.335]],
  // an orange tree in a tiled tub
  orangeTree: [
    ['box', 'white', 1.0, 0.9, 1.0, 0, -0.35, 0], ['box', 'tile', 1.1, 0.09, 1.1, 0, 0.5, 0], ['quad', '#6b4a32', 0.85, 0.85, 'u', 0, 0.6, 0],   // (set into the ground: the plaza slopes)
    ['cyl', '#7a5636', 0.09, 1.6, 0.13, 0, 0.55, 0, 5], ['ball', LEAF, 0.95, 0.8, 0.95, 0, 2.7, 0], ['ball', LEAF2, 0.65, 0.55, 0.65, 0.35, 3.1, 0.25],
    ...[[0.62, 2.35, 0.62], [-0.5, 2.5, 0.72], [0.05, 2.15, 0.78], [0.82, 2.7, -0.2], [-0.86, 2.4, -0.1], [-0.3, 2.3, -0.8], [0.45, 2.6, -0.78]].map(([x, y, z]) => ['hip', ORANGE, 0.18, 0.18, 0.18, x, y, z]),
  ],
  jars: [...jar(-0.35, 0, 1.05), ...jar(0.36, 0.08, 0.85, CLAY2)],
  fruit: [
    ['box', '#b98a56', 0.8, 0.36, 0.6, 0, 0, 0], ['box', ORANGE, 0.7, 0.1, 0.5, 0, 0.32, 0], ['box', '#a87b4a', 0.8, 0.36, 0.6, 0.08, 0.42, -0.02], ['box', LIME, 0.7, 0.1, 0.5, 0.08, 0.74, -0.02],
    ['hip', ORANGE, 0.16, 0.16, 0.16, 0.15, 0.42, 0.24], ['hip', LIME, 0.16, 0.15, 0.16, -0.05, 0.83, 0.05], ['hip', LIME, 0.16, 0.15, 0.16, 0.25, 0.83, -0.12],
  ],
  peppers: [...basket(-0.34, 0, RED), ...basket(0.34, 0.08, LIME, WICKER2), ...basket(0.02, 0.6, GOLD)],
  sacks: [['ball', SACK, 0.34, 0.34, 0.28, -0.3, 0.32, 0], ['ball', '#d9caa6', 0.32, 0.32, 0.28, 0.32, 0.3, 0.06], ['ball', SACK, 0.34, 0.24, 0.28, 0.02, 0.76, 0.02], ['box', RED, 0.2, 0.16, 0.02, -0.3, 0.24, 0.275]],
  // three straw hats on a stand
  hats: [
    ['cyl', DARKWOOD, 0.03, 1.5, 0.03, 0, 0, 0, 5], ['box', DARKWOOD, 0.44, 0.05, 0.44, 0, 0, 0],
    ...[[0, 1.5, 0, STRAW], [0.2, 1.1, 0.1, GOLD], [-0.2, 0.75, 0.08, '#f4f1ea']].flatMap(([x, y, z, c]) => [['cyl', c, 0.27, 0.03, 0.27, x, y, z, 8], ['cyl', c, 0.12, 0.13, 0.14, x, y + 0.03, z, 7]]),
  ],
  // bolts of cloth stood in a basket
  cloths: [['cyl', WICKER, 0.34, 0.4, 0.28, 0, 0, 0, 8], ['box', '#4f9ac0', 0.14, 0.95, 0.14, -0.12, 0.1, 0.05], ['box', RED, 0.14, 1.05, 0.14, 0.1, 0.1, -0.06], ['box', GOLD, 0.13, 0.88, 0.13, 0.08, 0.1, 0.14]],
  // paper lanterns for sale, on a rail
  lanternStand: [
    ['box', DARKWOOD, 0.07, 1.75, 0.07, -0.7, 0, 0], ['box', DARKWOOD, 0.07, 1.75, 0.07, 0.7, 0, 0], ['box', DARKWOOD, 1.6, 0.06, 0.06, 0, 1.7, 0], ['box', DARKWOOD, 0.08, 0.06, 0.5, -0.7, 0, 0], ['box', DARKWOOD, 0.08, 0.06, 0.5, 0.7, 0, 0],
    ...shown('#e8413a', -0.42, 1.2, 0), ...shown('#f4d35e', 0, 1.12, 0), ...shown('#e86a8a', 0.42, 1.2, 0), ...shown('#f2a03a', -0.2, 0.3, 0.02, 0.9), ...shown('#6fc0c9', 0.24, 0.3, 0.02, 0.9),
  ],
};

const BLUE = '#2f6fb0', TEAL = '#2f8f9a', TILE_RED = '#b8452f';

export const SOUTH_NEAR = {
  ground: { quay: 'flags', main: 'cobbles', square: 'flags', lane: 'earth', path: 'path', boardwalk: 'boards', stair: 'setts', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry' },
  // (`tile`: the band on a bench, a tub, a sign; `ink`: what is painted on a sign)
  colors: { frame: 'trim', sill: 'trim', kerb: 'plinth', coping: 'stone', tile: TEAL, ink: '#24506e', between: '#e2dac8', cloth: ['#fbf8f1', '#f2c14e', '#7fb2d9', '#fbf8f1', '#e8736a', '#8fcab8'] },
  kerbs: ['main', 'lane'],
  door: { jamb: 0.15, lintel: 0.16, depth: 0.1, sill: 0.34, cased: 'all' },   // (`cased`: the templates draw a white surround already, which does for Low)
  boxes: 0.3,
  balcony: 0.4,
  rail: 'wall',              // the way up's rails: low whitewashed walls
  // the walls stand in from a lot's edge, behind the balconies and the arcades (town-south.js's templates)
  body: {
    house: { front: 2.5, back: 2.5, top: 5.8, sign: [-2.4, 2.5] }, tall: { front: 2.6, back: 2.6, top: 6.5, sign: [-2.0, 2.6] }, row: { front: 2.5, back: 2.5, top: 4.9, sign: [-2.1, 2.5] },
    warehouse: { front: 4.2, back: 4.2, top: 5.0, sign: [1.25, 4.02] }, cottage: { front: 2.2, back: 2.2, top: 3.1, sign: [-1.25, 2.2] },
  },
  signs: { shipwright: tiles(ANCHOR), paint: tiles(PAINT_POT), chandler: tiles(ROCKET), tailor: tiles(HAT) },
  // a whitewashed frame under a little tiled roof
  board: [
    ['box', 'white', 0.2, 2.05, 0.2, -0.9, 0, 0], ['box', 'white', 0.2, 2.05, 0.2, 0.9, 0, 0], ['box', 'white', 1.6, 0.7, 0.16, 0, 0, 0],
    ['box', 'sign', 1.6, 1.15, 0.08, 0, 0.8, 0], ['quad', 'tile', 1.5, 0.22, 'f', 0, 0.36, 0.085], ['gable', 'roof', 2.3, 0.36, 0.6, 0, 2.0, 0, 'x', 'white', 0.08],
    ['quad', '#f4f1ea', 0.34, 0.4, 'f', -0.52, 1.4, 0.045], ['quad', '#efe2c4', 0.3, 0.36, 'f', -0.08, 1.45, 0.045], ['quad', '#f4f1ea', 0.36, 0.3, 'f', 0.42, 1.52, 0.045],
    ['quad', '#f8ecd0', 0.32, 0.34, 'f', 0.25, 0.95, 0.045], ['quad', '#f4f1ea', 0.3, 0.3, 'f', -0.42, 0.95, 0.045], ['quad', RED, 0.06, 0.06, 'f', 0.42, 1.72, 0.05],
  ],
  goods: { shipwright: ['planks', 'rope', 'oars'], paint: ['pots', 'jars', 'pots'], chandler: ['rockets', 'fruit', 'sacks'], tailor: ['hats', 'cloths', 'flowerPot'] },
  instead: { pump: 'orangeTree', lobsterPots: 'jars', crate: 'fruit' },
  reach: { orangeTree: 1.0, jars: 0.8, fruit: 0.6, peppers: 0.8, sacks: 0.7, hats: 0.4, cloths: 0.4, lanternStand: 0.85, bench: 0.95 },
  things: THINGS_NEAR,
  looks: {
    lanterns: { boxes: 0.2, goods: { chandler: ['lanternStand', 'rockets', 'fruit'] } },
    ochre: { colors: { tile: TILE_RED, ink: '#7a2f22' }, instead: { pump: 'orangeTree', lobsterPots: 'peppers', crate: 'fruit' } },
    whitewash: { colors: { tile: BLUE, ink: '#24508a' }, instead: { pump: 'orangeTree', lobsterPots: 'jars', crate: 'sacks', barrels: 'sacks' } },
  },
};
