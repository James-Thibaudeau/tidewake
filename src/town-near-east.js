// The eastern towns up close (Phase 24.6b, docs/feature-plan.md, "The eastern ports"): what the far
// sea's three ports will have that only shows on foot, as town-near.js's home kit is for the home
// towns. Told as what differs from that one: dark timber door cases and sills on the stone step every
// house stands on, benches spread with red felt, a tree or a basin on the square where a home town has
// its pump (the well is there already), casks bound in rope, straw bales, clay pots for octopus on the
// quay, dwarf pines by the doors. Each palette has a look of its own (`looks`):
//   vermilion   the harbour: a red maple in a ring of stone, persimmons drying under the cottages' eaves
//   snow        the northern village: swept stone and trodden snow between low banks, firewood, a
//               basin fed by a bamboo pipe, snow on whatever stands out
//   redTile     the southern village: coral stone underfoot, big jars, fruit, a tree in red flower
// NO WRITING ANYWHERE: a keeper's sign has no board to write on. It is the thing itself, carved and hung
// under the eaves (a little boat, a brush, a rocket, a sedge hat), and the sheets on the notice board are bare.
// Nothing here is thin dark strokes on something pale, which from far off looks like writing.
// Pure data in town-styles.js's notation, no three.js; town-near.js lays it and draws it. Besides the home
// kit's fields it uses `step` (how high its doors stand over a lot's floor), `body`, `instead`, `reach`,
// `kerb` and `features` (see `over` in town-near.js).
import { DARKWOOD, IRON, BRASS } from './town-bits.js';

const RED = '#c93a28', GOLD = '#e8b23a', INDIGO = '#2f4a78', CREAM = '#f2ead8', STRAW = '#dcc07a', STRAW2 = '#c7a862', ROPE = '#a88a55', PERSIMMON = '#e2762e';
const BAMBOO = '#9fae5a', BAMBOO2 = '#8a9a4c', CASK = '#d2ae74', CLAY = '#b0673f', CLAY2 = '#9a5836', SNOW = '#eef3f8', WATER = '#7fa9b0';

/** A round thing lying down, `len` long along x and `r` thick, its foot at y: a bale, a log (six-sided, `ends` closed or not). */
function roll(slot, r, len, x, y, z, ends = true) {
  const at = (i, e) => { const a = ((i + 0.5) / 6) * Math.PI * 2; return [x + (e * len) / 2, y + r * 0.87 + Math.sin(a) * r, z + Math.cos(a) * r]; }, out = [];
  for (let i = 0; i < 6; i++) if (i !== 4) out.push(['face', slot, at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)]);   // (not its underside)
  if (ends) for (const [e, order] of [[1, [5, 4, 3, 2, 1, 0]], [-1, [0, 1, 2, 3, 4, 5]]]) { const p = order.map((i) => at(i, e)); out.push(['face', slot, p[0], p[1], p[2], p[3]], ['face', slot, p[0], p[3], p[4], p[5]]); }
  return out;
}
// a bale of straw, bound twice
const bale = (x, y, z, c = STRAW) => [...roll(c, 0.27, 0.95, x, y, z), ...[-0.26, 0.26].flatMap((e) => roll(ROPE, 0.295, 0.07, x + e, y - 0.015, z, false))];
const cask = (x, y, z, k = 1) => [['cyl', CASK, 0.42 * k, 0.85 * k, 0.38 * k, x, y, z, 7], ['cyl', ROPE, 0.45 * k, 0.12 * k, 0.44 * k, x, y + 0.14 * k, z, 7], ['cyl', ROPE, 0.46 * k, 0.12 * k, 0.45 * k, x, y + 0.56 * k, z, 7]];
const jar = (x, z, k, c) => [['cyl', c, 0.34 * k, 0.55 * k, 0.2 * k, x, 0, z, 7], ['cyl', c, 0.16 * k, 0.24 * k, 0.34 * k, x, 0.55 * k, z, 7], ['cyl', '#6f3f28', 0.2 * k, 0.07 * k, 0.2 * k, x, 0.79 * k, z, 6]];
const cap = (w, d, y, x = 0, z = 0) => ['box', SNOW, w, 0.08, d, x, y, z];

// ------------------------------------------------------------------ the signs
// (each in its own space: out from the wall along +z, hung on two cords from under the eaves; the lowest eave, the
// thatch's, comes down to y 2.2, and nothing hangs lower than 1.72)
const hung = (thing) => [['box', 'timber', 0.08, 0.08, 0.95, 0, 2.42, 0.47], ['box', ROPE, 0.03, 0.26, 0.03, 0, 2.18, 0.6], ...thing];
// (her square sail set across her: a boat from the street, and a sail from the door)
const BOAT = [
  ['box', '#b07a48', 0.26, 0.15, 0.6, 0, 1.74, 0.62], ['box', '#b07a48', 0.18, 0.22, 0.18, 0, 1.8, 1.0], ['box', RED, 0.29, 0.05, 0.64, 0, 1.87, 0.62],
  ['box', CREAM, 0.56, 0.36, 0.05, 0, 1.96, 0.62],
];
const BRUSH = [['cyl', '#b98a56', 0.07, 0.24, 0.07, 0, 2.1, 0.6, 5], ['cyl', GOLD, 0.13, 0.08, 0.18, 0, 2.03, 0.6, 7], ['cyl', RED, 0.19, 0.34, 0.02, 0, 1.69, 0.6, 7]];
const ROCKET = [['cyl', RED, 0.13, 0.28, 0.13, 0, 1.84, 0.6, 6], ['cyl', GOLD, 0.14, 0.07, 0.14, 0, 1.92, 0.6, 6], ['cyl', GOLD, 0, 0.18, 0.18, 0, 2.12, 0.6, 6], ['box', '#b98a56', 0.05, 0.16, 0.05, 0, 1.7, 0.6]];
const HAT = [['cyl', STRAW, 0.03, 0.27, 0.42, 0, 1.8, 0.6, 9], ['cyl', RED, 0.17, 0.05, 0.22, 0, 1.94, 0.6, 9]];

// ------------------------------------------------------------------ the things
// a dwarf pine in a shallow dish: its trunk leans, its needles lie flat
const dwarfPine = (dish, more = []) => [
  ['box', dish, 0.52, 0.16, 0.36, 0, 0, 0], ['box', '#5d4634', 0.07, 0.3, 0.07, -0.06, 0.16, 0],
  ['ball', 'pine', 0.24, 0.1, 0.18, 0.06, 0.48, 0], ['ball', 'pineTop', 0.15, 0.08, 0.13, -0.12, 0.62, 0.02], ...more,
];
const planks = (a, b, c) => [['box', a, 2.0, 0.12, 0.34, 0, 0, 0], ['box', b, 1.9, 0.12, 0.32, 0.06, 0.12, 0.01], ['box', c, 1.95, 0.12, 0.3, -0.04, 0.24, -0.01]];
const bench = (cloth) => [['box', 'timber', 1.7, 0.08, 0.56, 0, 0.36, 0], ['box', cloth, 1.2, 0.05, 0.6, 0, 0.43, 0], ['box', cloth, 1.2, 0.2, 0.03, 0, 0.26, 0.3], ['box', 'timber', 0.1, 0.36, 0.48, -0.66, 0, 0], ['box', 'timber', 0.1, 0.36, 0.48, 0.66, 0, 0]];
// a tree in a ring of stone, its crown in flat layers over your head
const tree = (a, b) => [
  ['cyl', 'stone', 0.95, 0.75, 1.0, 0, -0.35, 0, 8], ['cyl', '#5b4a36', 0.8, 0.03, 0.8, 0, 0.4, 0, 8],   // (set into the ground: the square slopes)
  ['cyl', 'bark', 0.1, 1.7, 0.17, 0, 0.4, 0, 6], ['box', 'bark', 0.09, 0.9, 0.09, 0.3, 1.75, 0.1],
  ['ball', a, 1.25, 0.42, 1.1, -0.15, 2.45, 0.05], ['ball', b, 1.0, 0.38, 0.95, 0.5, 2.95, -0.1], ['ball', a, 0.75, 0.32, 0.75, -0.35, 3.3, 0.1],
];
// a rough stone basin, a bamboo pipe running into it, a dipper laid across
const basin = (water) => [
  ['cyl', 'stone', 0.62, 0.9, 0.7, 0, -0.3, 0, 7], ['cyl', water, 0.47, 0.02, 0.47, 0, 0.6, 0, 7],
  ['box', BAMBOO2, 0.12, 1.25, 0.12, 0, 0, -0.85], ['box', BAMBOO, 0.1, 0.1, 0.85, 0, 1.02, -0.5], ['box', '#b98a56', 0.9, 0.05, 0.05, 0.1, 0.63, 0.22], ['box', '#b98a56', 0.15, 0.13, 0.15, -0.3, 0.63, 0.22],
];
// split logs in a rick
const firewood = [['box', '#8a6a4a', 1.5, 0.3, 0.42, 0, 0, 0], ['box', '#a5825a', 1.44, 0.28, 0.4, 0.02, 0.3, 0], ['box', '#7a5c40', 1.5, 0.26, 0.42, 0, 0.58, 0]];
const basket = (x, z, fill) => [['cyl', '#b3854a', 0.32, 0.32, 0.24, x, 0, z, 7], ['ball', fill, 0.28, 0.16, 0.28, x, 0.33, z]];
// clay pots for octopus, heaped with their rope
const octopusPots = [
  ...[[-0.45, 0, 0.1, CLAY], [0, 0, -0.12, CLAY2], [0.42, 0, 0.12, CLAY], [-0.2, 0.36, 0, CLAY2], [0.22, 0.36, 0.02, CLAY]].map(([x, y, z, c]) => ['cyl', c, 0.13, 0.36, 0.2, x, y, z, 6]),
  ['cyl', ROPE, 0.27, 0.16, 0.3, 0.86, 0, -0.08, 7],
];

const THINGS_NEAR = {
  barrel: cask(0, 0, 0),
  barrels: [...cask(-0.42, 0, 0), ...cask(0.46, 0, 0.05), ...cask(0.02, 0.85, 0.02, 0.92)],
  crate: [...bale(0, 0, 0.27), ...bale(0.05, 0, -0.27, STRAW2), ...bale(-0.03, 0.44, 0)],
  planks: planks('#b08a5e', '#9c784f', '#bd9869'),
  rope: [['cyl', ROPE, 0.34, 0.26, 0.38, 0, 0, 0, 8], ['cyl', '#6e5d44', 0.13, 0.02, 0.13, 0, 0.26, 0, 6]],
  oars: [['box', '#a9835a', 0.07, 2.0, 0.06, -0.2, 0, 0], ['box', '#a9835a', 0.2, 0.7, 0.03, -0.2, 1.6, 0.02], ['box', BAMBOO, 0.06, 2.4, 0.06, 0.08, 0, 0.03], ['box', BAMBOO2, 0.06, 2.25, 0.06, 0.26, 0, 0]],
  // dye, or lacquer, in tubs, a paddle stood in the biggest
  vat: [['cyl', CASK, 0.42, 0.5, 0.36, -0.2, 0, 0, 7], ['cyl', INDIGO, 0.35, 0.02, 0.35, -0.2, 0.5, 0, 7], ['cyl', CASK, 0.26, 0.32, 0.22, 0.42, 0, 0.1, 7], ['cyl', RED, 0.2, 0.02, 0.2, 0.42, 0.32, 0.1, 7], ['box', '#8a6a4a', 0.06, 0.9, 0.06, -0.3, 0.3, -0.1]],
  pots: [['cyl', RED, 0.15, 0.26, 0.13, -0.3, 0, 0, 6], ['cyl', INDIGO, 0.15, 0.26, 0.13, 0.05, 0, 0.12, 6], ['cyl', GOLD, 0.15, 0.26, 0.13, 0.36, 0, -0.04, 6], ['cyl', '#3f7048', 0.13, 0.22, 0.12, -0.1, 0.26, 0.04, 6]],
  // rockets stood in a stepped rack
  rockets: [
    ['box', DARKWOOD, 1.2, 0.42, 0.36, 0, 0, 0], ['box', RED, 0.1, 0.5, 0.1, -0.4, 0.38, 0], ['hip', GOLD, 0.14, 0.15, 0.14, -0.4, 0.88, 0],
    ['box', INDIGO, 0.1, 0.58, 0.1, 0, 0.38, 0], ['hip', CREAM, 0.14, 0.15, 0.14, 0, 0.96, 0], ['box', GOLD, 0.1, 0.46, 0.1, 0.4, 0.38, 0], ['hip', RED, 0.14, 0.15, 0.14, 0.4, 0.84, 0],
  ],
  sack: [...bale(0, 0, 0), ['ball', CREAM, 0.24, 0.2, 0.22, 0.72, 0.2, 0.05]],
  // three sedge hats on a stand
  hats: [
    ['box', DARKWOOD, 0.06, 1.5, 0.06, 0, 0, 0], ['box', DARKWOOD, 0.46, 0.05, 0.46, 0, 0, 0],
    ...[[0, 1.42, 0, STRAW], [0.17, 1.05, 0.1, STRAW2], [-0.17, 0.7, 0.08, STRAW]].map(([x, y, z, c]) => ['cyl', c, 0.03, 0.2, 0.31, x, y, z, 8]),
  ],
  // bolts of cloth on a low shelf, their ends to the street
  cloths: [['box', 'timber', 1.1, 0.4, 0.42, 0, 0, 0], ...[[INDIGO, -0.38], [CREAM, -0.13], [PERSIMMON, 0.13], ['#5d7a4a', 0.38]].map(([c, x]) => ['box', c, 0.2, 0.2, 0.46, x, 0.4, 0]), ['box', RED, 0.2, 0.18, 0.44, -0.24, 0.6, 0], ['box', '#7fa0b8', 0.2, 0.18, 0.44, 0.02, 0.6, 0]],
  // an oiled paper parasol up on its pole, and two folded in a tub
  parasol: [['cyl', CASK, 0.24, 0.36, 0.2, 0, 0, 0, 7], ['box', DARKWOOD, 0.05, 2.15, 0.05, 0, 0.2, 0], ['cyl', RED, 0, 0.36, 0.95, 0, 2.02, 0, 10], ['cyl', DARKWOOD, 0.04, 0.1, 0.06, 0, 2.36, 0, 5], ['cyl', INDIGO, 0.02, 0.75, 0.07, 0.12, 0.3, 0.06, 5], ['cyl', PERSIMMON, 0.02, 0.7, 0.07, -0.11, 0.3, 0.08, 5]],
  flowerPot: dwarfPine('#5a6f8a'),
  bench: bench(RED),
  maple: tree('leaf', 'leaf2'),
  basin: basin(WATER),
  octopusPots,
  nets: [['ball', '#4f6272', 0.8, 0.24, 0.62, 0, 0.12, 0], ['ball', '#5d7182', 0.5, 0.2, 0.42, 0.3, 0.28, -0.1], ['ball', '#cfe0dc', 0.13, 0.13, 0.13, -0.25, 0.36, 0.2], ['ball', '#8fc4b8', 0.13, 0.13, 0.13, 0.1, 0.42, 0.24]],
  jars: [...jar(-0.4, 0, 1.1, CLAY), ...jar(0.36, 0.08, 0.9, CLAY2)],
  firewood,
  fruit: [...basket(-0.34, 0, GOLD), ...basket(0.34, 0.06, '#6fa84a'), ...basket(0.02, 0.58, PERSIMMON)],
};

/** The kit all three share: the harbour's, as it is. */
export const EAST_NEAR = {
  // fitted flags on the quay and the square, setts up the main street, earth along the lanes
  ground: { quay: 'flags', main: 'setts', square: 'flags', lane: 'earth', path: 'path', boardwalk: 'boards', stair: 'setts', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry', ice: 'ice', bank: 'snow' },
  colors: { frame: 'timber', sill: 'timber', kerb: '#8f8d86', coping: '#b7b4aa', cloth: ['#2f4a78', '#f2ead8', '#5f7fa0', '#f2ead8', '#c8683a', '#8a9a7a'] },
  step: 0.3,                                                        // (town-east.js's STEP)
  door: { jamb: 0.11, lintel: 0.13, depth: 0.1, sill: 0.3, cased: 'all' },   // (the templates draw a dark case already, which does for Low)
  boxes: 0,
  // the walls stand in from a lot's edge, under the eaves; a line of washing goes no higher than what hangs over the door
  body: {
    cottage: { front: 2.0, back: 2.0, top: 2.7, sign: [2.14, 2.0] }, house: { front: 2.4, back: 2.4, top: 2.9, sign: [-2.2, 2.4] }, tall: { front: 2.6, back: 2.6, top: 2.95, sign: [-1.94, 2.6] },
    row: { front: 2.3, back: 2.3, top: 2.75, sign: [-2.02, 2.3] }, warehouse: { front: 3.2, back: 3.2, top: 3.7, sign: [-1.8, 3.2] },
  },
  signs: { shipwright: hung(BOAT), paint: hung(BRUSH), chandler: hung(ROCKET), tailor: hung(HAT) },
  // the notice board: a little roof on two lacquered posts, bare sheets on bare boards
  board: [
    ['box', 'lacquer', 0.13, 2.1, 0.13, -0.86, 0, 0], ['box', 'lacquer', 0.13, 2.1, 0.13, 0.86, 0, 0], ['box', 'lacquer', 2.05, 0.12, 0.12, 0, 1.98, 0],
    ['box', '#9c784f', 1.6, 1.0, 0.08, 0, 0.85, 0], ['gable', 'roof', 2.15, 0.36, 0.68, 0, 2.1, 0, 'x', 'timber', 0.06],
    ['quad', '#f4ecd8', 0.36, 0.5, 'f', -0.52, 1.18, 0.045], ['quad', '#ead9b4', 0.44, 0.36, 'f', 0.02, 1.3, 0.045], ['quad', '#f4ecd8', 0.34, 0.46, 'f', 0.52, 1.12, 0.045],
  ],
  goods: { shipwright: ['planks', 'oars', 'rope', 'barrel'], paint: ['vat', 'pots', 'barrel', 'pots'], chandler: ['rockets', 'sack', 'barrel'], tailor: ['parasol', 'cloths', 'hats'] },
  instead: { pump: 'maple', lobsterPots: 'octopusPots' },
  reach: { maple: 1.1, basin: 0.95, octopusPots: 0.8, crate: 0.75, sack: 0.7, vat: 0.7, hats: 0.35, cloths: 0.6, parasol: 0.35, jars: 0.8, fruit: 0.7, firewood: 0.85 },
  things: THINGS_NEAR,
  features: {
    // persimmons drying on strings under the eaves (thick strings, close together: orange, not strokes)
    cottage: [['box', BAMBOO2, 1.9, 0.05, 0.05, -0.9, 2.3, 2.62], ...[-1.6, -1.25, -0.9, -0.55, -0.2].map((x) => ['box', PERSIMMON, 0.13, 0.5, 0.13, x, 1.78, 2.62])],
    // iron straps and a lock on the storehouse's doors
    warehouse: [...[-0.6, 0.6].flatMap((x) => [['box', IRON, 1.0, 0.1, 0.04, x, 0.75, 3.33, 'b'], ['box', IRON, 1.0, 0.1, 0.04, x, 2.1, 3.33, 'b']]), ['box', BRASS, 0.2, 0.24, 0.1, 0, 1.35, 3.36, 'b']],
    // a bronze bell under the hall's eaves, and its cord
    church: [['cyl', '#5f7a62', 0.2, 0.5, 0.27, 0, 3.05, 3.0, 8], ['box', RED, 0.09, 1.2, 0.09, 0, 1.9, 3.0]],
  },
};

/** The northern village, over it: swept stone and trodden snow, banks along every way, nothing green but the pines. */
const SNOWED = {
  ground: { quay: 'swept', main: 'swept', square: 'swept', lane: 'snow', path: 'snow', boardwalk: 'boards', stair: 'swept', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry', ice: 'ice', bank: 'snow' },
  colors: { frame: '#6b5240', sill: SNOW, kerb: SNOW, coping: '#d5dade', cloth: ['#2f4a78', '#d9d2c4', '#8a3a30', '#5d6b74', '#c48a3a'] },
  kerbs: ['main', 'lane', 'path'], kerb: { high: 0.14, tag: 'bank' },
  goods: { shipwright: ['planks', 'firewood', 'rope'], paint: ['vat', 'firewood', 'pots'], chandler: ['rockets', 'sack', 'firewood'], tailor: ['parasol', 'cloths', 'hats'] },
  instead: { pump: 'basin', lobsterPots: 'octopusPots', crate: 'firewood' },
  things: {
    flowerPot: dwarfPine('#4a3a30', [cap(0.3, 0.2, 0.56, 0.08)]),
    basin: [...basin('#a8d4d8'), cap(0.12, 0.7, 1.12, 0, -0.55)],
    firewood: [...firewood, cap(1.56, 0.48, 0.84)],
    bench: bench('#8a3a30'),
    octopusPots: [...octopusPots, cap(0.5, 0.3, 0.7)],
    barrels: [...cask(-0.42, 0, 0), ...cask(0.46, 0, 0.05), ...cask(0.02, 0.85, 0.02, 0.92), ['cyl', SNOW, 0.36, 0.08, 0.41, 0.02, 1.63, 0.02, 7]],
  },
  features: {
    // white radishes drying in a row, and icicles nowhere: the thatch is too thick to drip
    cottage: [['box', BAMBOO2, 1.9, 0.05, 0.05, -0.9, 2.08, 2.62], ...[-1.6, -1.25, -0.9, -0.55, -0.2].map((x) => ['box', '#f1ead6', 0.14, 0.48, 0.14, x, 1.58, 2.62])],
  },
};

/** The southern village, over it: coral stone, jars and fruit by the doors, a tree in red flower. */
const CORAL = {
  colors: { frame: 'timber', kerb: '#cbbd9f', coping: '#e6dcc4', cloth: ['#2f8f9a', '#f4ecd8', '#e2a33a', '#f4ecd8', '#c8402c', '#7fb8b0'] },
  ground: { quay: 'flags', main: 'flags', square: 'flags', lane: 'earth', path: 'path', boardwalk: 'boards', stair: 'setts', plinth: 'masonry', deck: 'boards', pile: 'timber', wall: 'masonry' },
  goods: { shipwright: ['planks', 'oars', 'rope', 'jars'], paint: ['vat', 'pots', 'jars'], chandler: ['rockets', 'fruit', 'sack'], tailor: ['parasol', 'cloths', 'hats'] },
  instead: { pump: 'flameTree', lobsterPots: 'octopusPots', crate: 'fruit', barrels: 'jars' },
  reach: { flameTree: 1.1 },
  things: {
    flameTree: tree('#d8402f', '#e8683a'),
    // a red hibiscus in a jar
    flowerPot: [['cyl', CLAY, 0.24, 0.34, 0.16, 0, 0, 0, 6], ['ball', 'bush', 0.27, 0.24, 0.27, 0, 0.5, 0], ['hip', '#e8413a', 0.15, 0.13, 0.15, 0.1, 0.62, 0.12], ['hip', '#f2c14e', 0.14, 0.12, 0.14, -0.12, 0.6, 0.08]],
    bench: bench('#2f8f9a'),
    parasol: [['cyl', CLAY, 0.24, 0.36, 0.2, 0, 0, 0, 7], ['box', DARKWOOD, 0.05, 2.15, 0.05, 0, 0.2, 0], ['cyl', '#e2a33a', 0, 0.36, 0.95, 0, 2.02, 0, 10], ['cyl', DARKWOOD, 0.04, 0.1, 0.06, 0, 2.36, 0, 5], ['cyl', '#2f8f9a', 0.02, 0.75, 0.07, 0.12, 0.3, 0.06, 5], ['cyl', RED, 0.02, 0.7, 0.07, -0.11, 0.3, 0.08, 5]],
  },
  features: {
    // gourds hung under the eaves
    cottage: [['box', BAMBOO2, 1.9, 0.05, 0.05, -0.9, 2.3, 2.62], ...[-1.55, -0.9, -0.25].flatMap((x) => [['cyl', '#8fb04a', 0.05, 0.2, 0.09, x, 2.08, 2.62, 5], ['cyl', '#8fb04a', 0.1, 0.24, 0.13, x, 1.84, 2.62, 5]])],
  },
};

/** The looks over it, by palette (the harbour's is the kit itself). */
export const EAST_LOOKS = { snow: SNOWED, redTile: CORAL };
