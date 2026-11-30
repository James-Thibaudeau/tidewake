// Port towns as data (docs/shipped-plans.md, "Port towns"): which port gets which
// style and feature, and each style's kit: its building templates, palettes, the
// small things that stand round them, how its rows climb the hill and its lights.
// Pure data, no three.js: town-layout.js places it, town-shapes.js turns it into
// triangles, sea-town.js draws them, and tools/check.mjs counts them in Node.
//
// A template is built in its own space: x along the street, +z the FRONT (the side
// that faces the sea), y up from the floor. `parts` are solid shapes:
//   ['box',   slot, w, h, d, x, y, z]            centre of its base at (x, y, z)
//   ['gable', slot, w, h, d, x, y, z, ridge, cap, over]   a pitched roof: ridge along 'x'
//                                                 or 'z', its end walls in `cap`'s colour,
//                                                 set back `over` under the eaves
//   ['hip',   slot, w, h, d, x, y, z]            a pyramid
//   ['cyl',   slot, rTop, h, rBase, x, y, z, sides]
//   ['ball',  slot, rx, ry, rz, x, y, z]         a rough ball: its centre at (x, y, z)
//   ['quad',  slot, w, h, face, x, y, z]         a flat panel on a wall: face 'f' | 'b' |
//                                                 'l' | 'r', the middle of its foot at (x, y, z)
// `slot` names a colour in the lot's palette (or is a colour itself: '#rrggbb').
// `panes` are windows, drawn apart so they can light up after dark:
//   [face, along, y, w, h, off, how]   `along` the wall and `off` out from the middle;
//                                       how: 's' shutters, 'early' lit first and all night,
//                                       'always' lit every night whatever the hour, 'dark'
//                                       never lit, 'church' coloured glass
// `block` is what is left of the building from far off and `smoke` the tops of
// chimneys that smoke. A box of 'glass' is a lantern: it lights at dusk with a glow round it.

/** A town's cost at full detail, by count: what tools/check.mjs holds every town to.
 * Set from today's Port Haven on Low (2026-11-30, 1280×720): a frame there is about
 * 150 draws and 470,000 triangles in 2.1 ms, of which the five huts were 10 draws and
 * 560 triangles. A town inside this budget adds under a tenth of the frame's
 * triangles, and most of that is paid back by the trees it stands in place of. */
export const TOWN_BUDGET = { calls: 16, triangles: 30000, low: { calls: 14, triangles: 24000 }, far: { calls: 5, triangles: 6000 } };

/** When the lights come on: `night` (sky.js) from `from` to `to`, one pane at a time; `lit` of them in the end. */
export const TOWN_NIGHT = { from: 0.25, to: 0.6, lit: 2 / 3, bed: 0.4 };

/** The town keeps to this far round the shore from its dock, either side (so the far shore stays wild). */
export const TOWN_ARC = (80 * Math.PI) / 180;

/** How far the weather dims a town's lights (weather.js's `p`): rain and fog soften them; they never go out. */
export function lampDim(p) { return Math.min(1, Math.max(0.5, 0.55 + 0.45 * p.fog - 0.2 * p.rain)); }

/** Style follows latitude: north is -z. */
export function styleFor(z) { return z < -2000 ? 'northern' : z > 2000 ? 'southern' : 'home'; }

/**
 * The nine ports: style, palette and the one feature nobody else has. `ready` marks
 * the towns that are built; the others keep today's huts until their kit and feature
 * are (14.2, 14.3). `quay` is its length, `rows` how many streets climb the hill.
 */
export const PORTS = {
  'Port Haven': { style: 'home', palette: 'haven', feature: 'clockTower', quay: [-12.5, 52], rows: 6, cottage: true, slipway: true, ready: true },
  'Saltmarsh Harbor': { style: 'home', palette: 'haven', feature: 'bellTower' },
  'Driftwood Landing': { style: 'home', palette: 'driftwood', feature: 'upturnedHull' },
  Northwatch: { style: 'northern', palette: 'stone', feature: 'fort' },
  Coralgate: { style: 'northern', palette: 'coral', feature: 'gate' },
  Frostharbor: { style: 'northern', palette: 'snow', feature: 'longhall' },
  Lanternfall: { style: 'southern', palette: 'stucco', feature: 'lanternStair' },
  Brightwater: { style: 'southern', palette: 'stucco', feature: 'bullRing' },
  Windrest: { style: 'southern', palette: 'stucco', feature: 'windmills' },
};

/** Where each kind of feature stands (town-layout.js knows how to find each site). */
export const FEATURE_SITES = {
  clockTower: 'square', bellTower: 'square', upturnedHull: 'shallows', fort: 'headland', gate: 'pierFoot',
  longhall: 'hilltop', lanternStair: 'line', bullRing: 'hilltop', windmills: 'ridge',
};

// ------------------------------------------------------------------ the home kit
const WOOD = '#6e4f33', DARKWOOD = '#4c3a2a', IRON = '#3b3b4a', BRASS = '#c9a24a';

// a door's lantern: a bracket and a little glass box (the glass is lit by the lamps' own batch)
const lantern = (x, y, z) => [['box', IRON, 0.08, 0.08, 0.34, x, y + 0.3, z - 0.1], ['box', 'glass', 0.24, 0.3, 0.24, x, y, z + 0.05]];

const cottage = {
  size: [4.6, 4.2, 4.6],
  parts: [
    ['box', 'wall', 4.6, 2.3, 4.2, 0, 0, 0],
    ['gable', 'thatch', 5.3, 2.3, 5.0, 0, 2.3, 0, 'x', 'wall', 0.35],
    ['box', 'chimney', 0.7, 2.3, 0.7, 1.75, 2.9, 0],
    ['quad', 'door', 0.9, 1.55, 'f', 0, 0, 2.13],
    ...lantern(0.8, 1.45, 2.2),
  ],
  panes: [['f', 1.45, 0.85, 0.7, 0.7, 2.1, 's'], ['f', -1.45, 0.85, 0.7, 0.7, 2.1, 's'], ['l', 0, 0.9, 0.6, 0.6, 2.3], ['r', -0.6, 0.9, 0.6, 0.6, 2.3], ['b', 1.0, 0.9, 0.6, 0.6, 2.1]],
  block: [['box', 'wall', 4.6, 2.3, 4.2, 0, 0, 0], ['gable', 'thatch', 5.3, 2.3, 5.0, 0, 2.3, 0, 'x', 'wall', 0.35]],
  smoke: [[1.75, 5.3, 0]], door: 0,
};

const house = {
  size: [5.0, 4.6, 6.7],
  parts: [
    ['box', 'wall', 5.0, 4.3, 4.6, 0, 0, 0],
    ['gable', 'roof', 5.7, 2.4, 5.4, 0, 4.3, 0, 'x', 'wall', 0.35],
    ['box', 'chimney', 0.7, 2.6, 0.7, -1.9, 4.7, 0],
    ['quad', 'door', 0.95, 1.6, 'f', -1.3, 0, 2.33],
    ...lantern(-0.5, 1.5, 2.4),
  ],
  // some houses are timber-framed: beams over the upper storey
  timber: [
    ['quad', 'timber', 5.0, 0.2, 'f', 0, 2.1, 2.325], ['quad', 'timber', 5.0, 0.18, 'f', 0, 4.1, 2.325],
    ['quad', 'timber', 0.18, 2.0, 'f', -2.4, 2.2, 2.325], ['quad', 'timber', 0.18, 2.0, 'f', 2.4, 2.2, 2.325],
    ['quad', 'timber', 0.16, 2.0, 'f', -0.15, 2.2, 2.325],
  ],
  panes: [
    ['f', 1.05, 0.8, 0.8, 0.9, 2.3, 's'], ['f', -1.3, 2.75, 0.75, 0.85, 2.3, 's'], ['f', 1.05, 2.75, 0.75, 0.85, 2.3, 's'],
    ['l', 0, 2.8, 0.7, 0.8, 2.5], ['r', 0, 0.9, 0.7, 0.8, 2.5], ['r', 0, 2.8, 0.7, 0.8, 2.5], ['b', 0, 2.8, 0.7, 0.8, 2.3],
  ],
  block: [['box', 'wall', 5.0, 4.3, 4.6, 0, 0, 0], ['gable', 'roof', 5.7, 2.4, 5.4, 0, 4.3, 0, 'x', 'wall', 0.35]],
  smoke: [[-1.9, 7.4, 0]], door: -1.3,
};

const tall = {
  size: [4.2, 4.8, 7.7],
  parts: [
    ['box', 'wall', 4.2, 5.6, 4.8, 0, 0, 0],
    ['gable', 'roof', 4.9, 2.1, 5.5, 0, 5.6, 0, 'z', 'wall', 0.35],
    ['box', 'chimney', 0.6, 2.0, 0.6, 1.25, 6.0, -1.3],
    ['quad', 'door', 0.9, 1.6, 'f', -0.95, 0, 2.43],
    ['quad', 'timber', 4.2, 0.16, 'f', 0, 2.2, 2.425], ['quad', 'timber', 4.2, 0.16, 'f', 0, 3.95, 2.425],
    ...lantern(-0.2, 1.5, 2.5),
  ],
  panes: [
    ['f', 0.95, 0.8, 0.8, 0.9, 2.4, 's'], ['f', -0.95, 2.6, 0.7, 0.9, 2.4, 's'], ['f', 0.95, 2.6, 0.7, 0.9, 2.4, 's'],
    ['f', -0.95, 4.3, 0.7, 0.8, 2.4, 's'], ['f', 0.95, 4.3, 0.7, 0.8, 2.4, 's'], ['f', 0, 6.0, 0.5, 0.5, 2.4],
    ['l', 0, 2.7, 0.7, 0.8, 2.1], ['r', 0.5, 4.3, 0.7, 0.8, 2.1], ['b', 0, 2.7, 0.7, 0.8, 2.4],
  ],
  block: [['box', 'wall', 4.2, 5.6, 4.8, 0, 0, 0], ['gable', 'roof', 4.9, 2.1, 5.5, 0, 5.6, 0, 'z', 'wall', 0.35]],
  smoke: [[1.25, 8.1, -1.3]], door: -0.95,
};

// a row of three: one roof, three fronts, each its own colour
const rowHouse = (x, slot) => ({
  parts: [['box', slot, 4.2, 3.7, 4.4, x, 0, 0], ['quad', 'door', 0.9, 1.55, 'f', x - 1.05, 0, 2.23], ...lantern(x - 0.3, 1.45, 2.3)],
  panes: [['f', x + 0.95, 0.8, 0.75, 0.85, 2.2, 's'], ['f', x - 1.0, 2.35, 0.7, 0.8, 2.2, 's'], ['f', x + 0.95, 2.35, 0.7, 0.8, 2.2, 's'], ['b', x, 2.3, 0.7, 0.8, 2.2]],
  block: [['box', slot, 4.2, 3.7, 4.4, x, 0, 0]],
});
const ROW3 = [rowHouse(-4.2, 'wall'), rowHouse(0, 'wall2'), rowHouse(4.2, 'wall3')];
const row = {
  size: [12.6, 4.4, 5.9],
  parts: [
    ...ROW3.flatMap((h) => h.parts),
    ['gable', 'roof', 13.3, 2.2, 5.2, 0, 3.7, 0, 'x', 'wall', 0.35],
    ['box', 'chimney', 0.8, 2.2, 0.7, -2.1, 4.3, 0], ['box', 'chimney', 0.8, 2.2, 0.7, 2.1, 4.3, 0],
  ],
  panes: [...ROW3.flatMap((h) => h.panes), ['l', 0, 2.4, 0.7, 0.8, 6.3], ['r', 0, 2.4, 0.7, 0.8, 6.3]],
  block: [...ROW3.flatMap((h) => h.block), ['gable', 'roof', 13.3, 2.2, 5.2, 0, 3.7, 0, 'x', 'wall', 0.35]],
  smoke: [[-2.1, 6.6, 0], [2.1, 6.6, 0]], door: -1.05,
};

// a net loft: stone below, boards above, its gable and its great doors to the water
const warehouse = {
  size: [7.4, 6.2, 6.4],
  parts: [
    ['box', 'stone', 7.4, 1.7, 6.2, 0, 0, 0],
    ['box', 'board', 7.4, 2.1, 6.2, 0, 1.7, 0],
    ['gable', 'roof', 8.1, 2.6, 6.9, 0, 3.8, 0, 'z', 'board', 0.35],
    ['quad', 'door', 2.4, 2.3, 'f', 0, 0, 3.13], ['quad', DARKWOOD, 0.1, 2.3, 'f', 0, 0, 3.14],
    ['quad', 'door', 1.2, 1.3, 'f', 0, 3.0, 3.13],
    ['box', WOOD, 0.2, 0.2, 1.5, 0, 5.3, 3.4], ['box', IRON, 0.1, 0.7, 0.1, 0, 4.6, 4.05],
    ...lantern(1.6, 2.3, 3.2),
  ],
  panes: [['f', 2.5, 0.7, 0.7, 0.7, 3.1], ['f', -2.5, 0.7, 0.7, 0.7, 3.1], ['f', 2.4, 2.4, 0.6, 0.6, 3.1], ['f', -2.4, 2.4, 0.6, 0.6, 3.1],
    ['l', 1.2, 2.4, 0.6, 0.6, 3.7], ['r', -1.2, 2.4, 0.6, 0.6, 3.7], ['b', 0, 2.4, 0.6, 0.6, 3.1]],
  block: [['box', 'board', 7.4, 3.8, 6.2, 0, 0, 0], ['gable', 'roof', 8.1, 2.6, 6.9, 0, 3.8, 0, 'z', 'board', 0.35]],
  smoke: [], door: 0,
};

// the tavern: two storeys and a low wing, a hanging sign, lit before anything else
const tavern = {
  size: [9.0, 5.6, 7.0],
  parts: [
    ['box', 'wall', 6.0, 4.4, 5.6, -1.5, 0, 0],
    ['gable', 'roof', 6.7, 2.6, 6.4, -1.5, 4.4, 0, 'x', 'wall', 0.35],
    ['box', 'wall2', 3.0, 2.6, 4.6, 3.0, 0, -0.4],
    ['gable', 'roof', 3.5, 1.7, 5.3, 3.05, 2.6, -0.4, 'x', 'wall2', 0.3],
    ['box', 'chimney', 0.8, 2.8, 0.8, -3.9, 4.8, 0], ['box', 'chimney', 0.6, 1.9, 0.6, 4.1, 2.9, -0.4],
    ['quad', 'door', 1.1, 1.7, 'f', -1.5, 0, 2.83],
    ['quad', 'timber', 6.0, 0.2, 'f', -1.5, 2.2, 2.825],
    ['box', IRON, 0.08, 0.08, 1.0, 0.1, 3.05, 3.3], ['box', 'sign', 0.9, 0.7, 0.08, 0.1, 2.25, 3.6],
    ...lantern(-2.3, 1.55, 2.9), ...lantern(-0.7, 1.55, 2.9),
  ],
  panes: [
    ['f', -3.4, 0.7, 1.1, 1.0, 2.8, 'early'], ['f', 0.35, 0.7, 1.1, 1.0, 2.8, 'early'],
    ['f', -3.4, 2.9, 0.75, 0.85, 2.8, 's'], ['f', -1.5, 2.9, 0.75, 0.85, 2.8, 's'], ['f', 0.4, 2.9, 0.75, 0.85, 2.8, 's'],
    ['f', 3.0, 0.8, 0.8, 0.8, 1.9, 's'], ['l', 0, 0.8, 0.9, 0.9, 4.5, 'early'], ['l', 0, 2.9, 0.7, 0.8, 4.5], ['r', -0.4, 0.8, 0.7, 0.7, 4.5], ['b', -1.5, 2.9, 0.7, 0.8, 2.8],
  ],
  block: [['box', 'wall', 6.0, 4.4, 5.6, -1.5, 0, 0], ['gable', 'roof', 6.7, 2.6, 6.4, -1.5, 4.4, 0, 'x', 'wall', 0.35], ['box', 'wall2', 3.0, 2.6, 4.6, 3.0, 0, -0.4], ['gable', 'roof', 3.5, 1.7, 5.3, 3.05, 2.6, -0.4, 'x', 'wall2', 0.3]],
  smoke: [[-3.9, 7.7, 0], [4.1, 4.9, -0.4]], door: -1.5,
};

// the chapel: a nave behind a tower with a short spire, its door to the sea
const church = {
  size: [6.6, 11.6, 13.6],
  parts: [
    ['box', 'white', 6.0, 4.2, 8.0, 0, 0, -1.6],
    ['gable', 'roof', 6.7, 3.0, 8.5, 0, 4.2, -1.6, 'z', 'white', 0.3],
    ['box', 'white', 3.2, 8.4, 3.2, 0, 0, 4.0],
    ['box', 'stone', 3.5, 0.3, 3.5, 0, 8.4, 4.0],
    ['hip', 'spire', 3.5, 4.0, 3.5, 0, 8.7, 4.0],
    ['box', BRASS, 0.12, 1.0, 0.12, 0, 12.6, 4.0], ['box', BRASS, 0.55, 0.12, 0.12, 0, 13.15, 4.0],
    ['quad', 'door', 1.2, 2.0, 'f', 0, 0, 5.63],
    ...lantern(1.0, 1.9, 5.7),
  ],
  panes: [
    ['f', 0, 3.3, 0.6, 1.2, 5.6, 'church'], ['f', 0, 6.3, 0.7, 1.2, 5.6, 'dark'], ['l', 4.0, 6.3, 0.7, 1.2, 1.6, 'dark'], ['r', -4.0, 6.3, 0.7, 1.2, 1.6, 'dark'],
    ['l', -3.9, 1.2, 0.6, 1.9, 3.0, 'church'], ['l', -1.6, 1.2, 0.6, 1.9, 3.0, 'church'], ['l', 0.7, 1.2, 0.6, 1.9, 3.0, 'church'],
    ['r', 3.9, 1.2, 0.6, 1.9, 3.0, 'church'], ['r', 1.6, 1.2, 0.6, 1.9, 3.0, 'church'], ['r', -0.7, 1.2, 0.6, 1.9, 3.0, 'church'],
  ],
  block: [['box', 'white', 6.0, 4.2, 8.0, 0, 0, -1.6], ['gable', 'roof', 6.7, 3.0, 8.5, 0, 4.2, -1.6, 'z', 'white', 0.3], ['box', 'white', 3.2, 8.4, 3.2, 0, 0, 4.0], ['hip', 'spire', 3.5, 4.0, 3.5, 0, 8.7, 4.0]],
  smoke: [], door: 0,
};

/**
 * Port Haven's clock tower: on the square at the head of the main street, 23 m to
 * the tip of its vane. Its four faces are lit after dark, and their hands tell the
 * game's own hour (sea-town.js turns them; `clock` says where the faces are).
 */
const clockTower = {
  size: [5.4, 5.4, 23.5],
  parts: [
    ['box', 'stone', 5.4, 0.5, 5.4, 0, 0, 0], ['box', 'stone', 4.6, 0.5, 4.6, 0, 0.5, 0],
    ['box', 'white', 3.6, 11.5, 3.6, 0, 1.0, 0],
    ['box', 'stone', 3.9, 0.3, 3.9, 0, 6.6, 0],
    ['quad', 'door', 1.0, 1.9, 'f', 0, 1.0, 1.83],
    ['box', 'stone', 4.7, 0.35, 4.7, 0, 12.3, 0],
    ['box', 'clock', 4.2, 4.0, 4.2, 0, 12.65, 0],
    ['box', 'stone', 4.7, 0.35, 4.7, 0, 16.65, 0],
    ['box', 'stone', 0.5, 2.1, 0.5, -1.65, 17.0, -1.65], ['box', 'stone', 0.5, 2.1, 0.5, 1.65, 17.0, -1.65],
    ['box', 'stone', 0.5, 2.1, 0.5, -1.65, 17.0, 1.65], ['box', 'stone', 0.5, 2.1, 0.5, 1.65, 17.0, 1.65],
    ['cyl', BRASS, 0.25, 1.0, 0.75, 0, 17.6, 0, 8],
    ['box', 'stone', 4.4, 0.3, 4.4, 0, 19.1, 0],
    ['hip', 'roof', 4.9, 3.0, 4.9, 0, 19.4, 0],
    ['box', IRON, 0.08, 1.3, 0.08, 0, 22.2, 0], ['box', BRASS, 0.9, 0.14, 0.05, 0.1, 23.3, 0],
  ],
  panes: [['f', 0, 4.2, 0.5, 1.0, 1.8], ['f', 0, 8.6, 0.5, 1.0, 1.8], ['l', 0, 8.6, 0.5, 1.0, 1.8], ['r', 0, 8.6, 0.5, 1.0, 1.8], ['b', 0, 4.2, 0.5, 1.0, 1.8]],
  block: null,                                   // the feature is drawn whole at any distance
  clock: { y: 14.65, r: 1.55, off: 2.1 },        // the middle of each face, its radius, how far out from the tower's middle
  smoke: [], door: 0,
};

/** The small things that stand round a town (the same notation; `s` scales the whole thing). */
const THINGS = {
  barrel: [['cyl', '#9a6b3f', 0.42, 0.95, 0.42, 0, 0, 0, 7], ['cyl', IRON, 0.44, 0.1, 0.44, 0, 0.62, 0, 7]],
  crate: [['box', '#b98a56', 0.9, 0.8, 0.9, 0, 0, 0]],
  bollard: [['cyl', IRON, 0.16, 0.6, 0.22, 0, 0, 0, 6], ['cyl', IRON, 0.26, 0.12, 0.26, 0, 0.6, 0, 6]],
  lampPost: [['cyl', DARKWOOD, 0.07, 3.3, 0.1, 0, 0, 0, 5], ['box', DARKWOOD, 0.08, 0.08, 0.8, 0, 3.2, 0.35], ['box', 'glass', 0.3, 0.36, 0.3, 0, 2.75, 0.7], ['hip', IRON, 0.44, 0.2, 0.44, 0, 3.11, 0.7]],
  fishRack: [
    ['box', DARKWOOD, 0.14, 2.3, 0.14, -1.8, 0, 0], ['box', DARKWOOD, 0.14, 2.3, 0.14, 1.8, 0, 0], ['box', WOOD, 3.9, 0.1, 0.1, 0, 2.2, 0],
    ['quad', '#c9d4d8', 0.26, 0.8, 'f', -1.2, 1.35, 0.06], ['quad', '#b9c7cc', 0.26, 0.8, 'f', -0.6, 1.3, 0.06], ['quad', '#c9d4d8', 0.26, 0.8, 'f', 0, 1.35, 0.06],
    ['quad', '#b9c7cc', 0.26, 0.8, 'f', 0.6, 1.3, 0.06], ['quad', '#c9d4d8', 0.26, 0.8, 'f', 1.2, 1.35, 0.06],
  ],
  netRack: [
    ['box', DARKWOOD, 0.14, 2.4, 0.14, -2.2, 0, 0], ['box', DARKWOOD, 0.14, 2.4, 0.14, 2.2, 0, 0], ['box', WOOD, 4.7, 0.1, 0.1, 0, 2.35, 0],
    ['box', '#a9cfc4', 4.2, 1.7, 0.06, 0, 0.6, 0.12], ['hip', '#e8b23a', 0.32, 0.32, 0.32, -1.4, 0.34, 0.3], ['hip', '#e8413a', 0.32, 0.32, 0.32, 0.9, 0.34, 0.3],
  ],
  stall: [
    ['box', WOOD, 0.1, 2.2, 0.1, -1.2, 0, -0.8], ['box', WOOD, 0.1, 2.2, 0.1, 1.2, 0, -0.8], ['box', WOOD, 0.1, 1.9, 0.1, -1.2, 0, 0.8], ['box', WOOD, 0.1, 1.9, 0.1, 1.2, 0, 0.8],
    ['box', '#b98a56', 2.5, 0.1, 1.4, 0, 0.9, 0], ['box', 'awning', 2.9, 0.1, 2.2, 0, 2.1, 0],
    ['hip', '#e8413a', 0.4, 0.3, 0.4, -0.7, 1.0, 0.1], ['hip', '#e8b23a', 0.4, 0.34, 0.4, -0.2, 1.0, -0.2], ['hip', '#7fb24a', 0.4, 0.3, 0.4, 0.4, 1.0, 0.2],
  ],
  cross: [                                        // the market cross
    ['cyl', 'stone', 1.5, 0.3, 1.6, 0, 0, 0, 8], ['cyl', 'stone', 1.05, 0.3, 1.1, 0, 0.3, 0, 8], ['cyl', 'stone', 0.6, 0.3, 0.65, 0, 0.6, 0, 8],
    ['cyl', 'stone', 0.16, 2.6, 0.22, 0, 0.9, 0, 6], ['box', 'stone', 0.9, 0.2, 0.2, 0, 3.0, 0], ['box', 'stone', 0.2, 0.9, 0.2, 0, 3.3, 0],
  ],
  fence: [['box', '#efe8d8', 0.12, 0.8, 0.12, -1.0, 0, 0], ['box', '#efe8d8', 0.12, 0.8, 0.12, 1.0, 0, 0], ['box', '#efe8d8', 2.1, 0.09, 0.07, 0, 0.6, 0], ['box', '#efe8d8', 2.1, 0.09, 0.07, 0, 0.3, 0]],
  washing: [
    ['box', DARKWOOD, 0.1, 2.1, 0.1, -2.0, 0, 0], ['box', DARKWOOD, 0.1, 2.1, 0.1, 2.0, 0, 0], ['box', '#d9c79a', 4.0, 0.04, 0.04, 0, 2.0, 0],
    ['quad', '#f4f1ea', 0.8, 0.9, 'f', -1.2, 1.1, 0.03], ['quad', '#e8736a', 0.55, 0.7, 'f', -0.3, 1.3, 0.03], ['quad', '#7fb2d9', 0.7, 0.8, 'f', 0.5, 1.2, 0.03], ['quad', '#f4f1ea', 0.5, 0.6, 'f', 1.3, 1.4, 0.03],
  ],
  bench: [['box', WOOD, 1.6, 0.1, 0.45, 0, 0.42, 0], ['box', WOOD, 1.6, 0.5, 0.08, 0, 0.5, -0.2], ['box', DARKWOOD, 0.1, 0.42, 0.4, -0.65, 0, 0], ['box', DARKWOOD, 0.1, 0.42, 0.4, 0.65, 0, 0]],
  flowers: [
    ['box', '#6b4a32', 1.8, 0.2, 0.7, 0, 0, 0], ['hip', '#e8413a', 0.36, 0.36, 0.36, -0.6, 0.2, 0], ['hip', '#f4d35e', 0.36, 0.4, 0.36, -0.15, 0.2, 0.1],
    ['hip', '#e88ac0', 0.36, 0.36, 0.36, 0.3, 0.2, -0.1], ['hip', '#f4f1ea', 0.36, 0.4, 0.36, 0.7, 0.2, 0.05],
  ],
  fruitTree: [
    ['cyl', '#7a5636', 0.16, 1.7, 0.24, 0, 0, 0, 5], ['ball', '#4f9a3c', 1.25, 1.05, 1.25, 0, 2.3, 0], ['ball', '#5fae46', 0.9, 0.8, 0.9, 0.7, 2.75, 0.3], ['ball', '#448a35', 0.85, 0.75, 0.85, -0.65, 2.6, -0.35],
    ['hip', '#e8413a', 0.24, 0.24, 0.24, 0.5, 1.9, 0.95], ['hip', '#e8413a', 0.24, 0.24, 0.24, -0.7, 2.1, 0.75], ['hip', '#e8413a', 0.24, 0.24, 0.24, 0.1, 2.8, 1.0],
  ],
  steps: [['box', 'stone', 1.5, 0.5, 0.6, 0, -0.5, 0.3], ['box', 'stone', 1.5, 0.5, 0.6, 0, -1.0, 0.9]],
};

/**
 * The home kit: a fishing village, today's hut grown up. Cream and whitewash, some
 * timber frames, steep red tile and thatch, small square windows with shutters, a
 * lamp in the window and a lantern at each door.
 */
const HOME = {
  templates: { cottage, house, tall, row, warehouse, tavern, church, clockTower },
  things: THINGS,
  // one palette a port: a list is a choice made lot by lot, a string is the same everywhere
  palettes: {
    haven: {
      wall: ['#f6efe0', '#f1e3bf', '#ead7b0', '#f4e9d2', '#eedcc0', '#f3e6d6'],
      roof: ['#c2573f', '#b84a36', '#cf6a4a', '#aa4631', '#c2573f'],
      thatch: ['#c9a55a', '#bb9548', '#c2573f', '#d1ae66'],
      door: ['#5a3b25', '#2f6f7a', '#a33d2e', '#3d5a80', '#4f7a4a'],
      shutter: ['#2f6f7a', '#a33d2e', '#3d5a80', '#4f7a4a', '#5a3b25'],
      board: ['#8a6b4a', '#6f5a48', '#7d7263', '#4f6d70'],
      awning: ['#d9534a', '#e8b23a', '#2f8f9a'],
      sign: ['#2f6f7a'],
      white: '#f8f4ea', stone: '#b9b1a2', timber: '#5e4530', chimney: '#b0705a', spire: '#5f7f86',
      plinth: '#b5ad9e', quay: '#d9d0bb', quayWall: '#b0a794', street: '#d8caa6', cobble: '#cfc3a8', glass: '#6b5a3a', clock: '#3f6f82',
    },
  },
  // the hill, row by row: how far in from the shore, how far along it either side of
  // the main street, and what stands there (a weight each). `gap` is the space between
  // neighbours, `lit` what a pane shows.
  rows: [
    { d: 15.2, half: [50, 58], mix: { warehouse: 5, tall: 2, house: 1 }, gap: 1.4, first: 'tavern' },
    { d: 28.5, half: [44, 50], mix: { row: 3, house: 3, tall: 3 }, gap: 1.0 },
    { d: 40.5, half: [40, 44], mix: { row: 2, house: 4, tall: 2, cottage: 1 }, gap: 1.3 },
    { d: 53.0, half: [36, 38], mix: { house: 4, tall: 1, cottage: 2, row: 1 }, gap: 1.8 },
    { d: 65.5, half: [30, 30], mix: { house: 2, cottage: 4 }, gap: 3.0 },
    { d: 78.0, half: [20, 22], mix: { cottage: 1 }, gap: 5.5 },
  ],
  square: { d: [45.5, 60.5], half: 13 },          // where the square lies, and half its width
  street: 4.4, lane: 3.0,                         // how wide the main street and the side streets are
  lamp: { color: '#ffd98a', size: 4.2, post: 15 },    // lantern light; a lamp post on the quay every so many metres
  windows: { glass: '#7fc8ff', warm: ['#ffd27a', '#ffbe5c', '#ffe3a6'], church: ['#ff9a4a', '#7fd0ff', '#ffd27a', '#e86a8a'], face: '#fff3cf', frame: '#4c3a2a' },
  smoke: 0.34,                                    // how much of it: 1 is every chimney
};

export const KITS = { home: HOME };

/** What a town is built from: its port's entry, kit and palette (null if the port's town isn't built yet). */
export function townSpec(name) {
  const P = PORTS[name], K = P && KITS[P.style];
  if (!P || !P.ready || !K) return null;
  return { name, ...P, kit: K, colors: K.palettes[P.palette] };
}
