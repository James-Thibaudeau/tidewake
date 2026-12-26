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
//                                                 'l' | 'r', the middle of its foot at (x, y, z);
//                                                 or 'u', lying flat face up, its middle there
//   ['face',  slot, a, b, c, d]                  a flat face of three or four corners, each [x, y, z],
//                                                 counter-clockwise from outside (the eastern roofs)
// `slot` names a colour in the lot's palette (or is a colour itself: '#rrggbb').
// `panes` are windows, drawn apart so they can light up after dark:
//   [face, along, y, w, h, off, how, when]   `along` the wall and `off` out from the middle;
//                                       how: 's' shutters, 'early' lit first and all night,
//                                       'always' lit every night whatever the hour, 'dark'
//                                       never lit (nor is a `when` of 'never'), 'church' coloured glass, 'paper' a paper screen,
//                                       lit softly through the whole sheet (`when`: 'early', as above)
// `block` is what is left of the building from far off and `smoke` the tops of
// chimneys that smoke. A box of 'glass' is a lantern: it lights at dusk with a glow round it
// (and one of 'paper' a paper lantern: town-south.js; with a ninth entry, seen from every side).
// A feature may also say where its lamp is if it is the port's lighthouse (`light`), and
// that it stands on the quay or on piles over the shallows (`footing`): town-features.js.
// The shared pieces (lantern, the small things) are in town-bits.js, the northern kit
// in town-north.js, the southern in town-south.js, the eastern (the far sea's) in town-east.js
// (the harbour's house on the hill and gate in town-east-hill.js, the villages' springs and pagoda in
// town-east-villages.js).
import { WOOD, DARKWOOD, IRON, BRASS, lantern, THINGS } from './town-bits.js';
import { bellTower, upturnedHull } from './town-features.js';
import { NORTH } from './town-north.js';
import { SOUTH } from './town-south.js';
import { EAST } from './town-east.js';
import { HILL_HOUSE, GREAT_GATE, GREAT_GATE_BLOCK } from './town-east-hill.js';
import { HOT_SPRINGS, HOT_POOL, HOT_POOL_STEAM, PAGODA } from './town-east-villages.js';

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
 * The home sea's nine ports and the far sea's (`sea: 'far'`): style, palette and the one feature nobody else has. `ready` marks
 * the towns that are built; the others keep today's huts until their kit and feature
 * are. `quay` is its length (from the pier's line, + the side the boat lies),
 * `rows` how many streets climb the hill, and `wide` how far they may run to either side (a village's; else as the kit has it). And for one port each: `cottage` (Grandma's),
 * `slipway` (Phase 10.3's lot), `pans` (salt pans on the beach flats), `stilts` (a row
 * of net lofts on piles over the shallows, a boardwalk before them), `steep` (roofs that
 * much steeper, for the snow), `smoke` (how many chimneys smoke, over the kit's), `snowed` (snow lies over the grass from this height up), `pathLamps` (a lamp
 * every so many points of the path up the hill), `hill` (the house on the hill, as far as `I.house` of its shares are paid), `pond` (a frozen one: its middle in s and d, its half-sizes).
 */
export const PORTS = {
  'Port Haven': { style: 'home', palette: 'haven', feature: 'clockTower', quay: [-12.5, 52], rows: 6, cottage: true, slipway: true, ready: true },
  'Saltmarsh Harbor': { style: 'home', palette: 'saltmarsh', feature: 'bellTower', quay: [-34, 34], rows: 6, pans: true, ready: true },
  'Driftwood Landing': { style: 'home', palette: 'driftwood', feature: 'upturnedHull', quay: [-16, 16], rows: 5, stilts: true, smoke: 0.5, ready: true },
  Northwatch: { style: 'northern', palette: 'stone', feature: 'fort', quay: [-34, 34], rows: 6, ready: true },
  Coralgate: { style: 'northern', palette: 'coral', feature: 'gate', quay: [-34, 34], rows: 6, ready: true },
  Frostharbor: { style: 'northern', palette: 'snow', feature: 'longhall', quay: [-34, 34], rows: 6, steep: 1.4, smoke: 0.85, snowed: 1.5, pathLamps: 3, pond: { s: -45, d: 45, rx: 4.8, rz: 3.2 }, ready: true },
  Lanternfall: { style: 'southern', palette: 'lanterns', feature: 'lanternStair', quay: [-34, 34], rows: 5, ready: true },
  Brightwater: { style: 'southern', palette: 'ochre', feature: 'bullRing', quay: [-34, 34], rows: 5, ready: true },
  Windrest: { style: 'southern', palette: 'whitewash', feature: 'windmills', quay: [-34, 34], rows: 5, ready: true },
  // the far sea's (Phase 24.6b): Sable's harbour, a small town, its feature out in the water and the house on the hill above it
  Rowanmouth: { style: 'eastern', palette: 'vermilion', feature: 'greatGate', quay: [-26, 26], rows: 4, pathLamps: 3, hill: true, sea: 'far', ready: true },
  // … and its two fishing villages (Phase 24.7): one in the north's snow, one in the south under red tile
  Warmwell: { style: 'eastern', palette: 'snow', feature: 'hotSprings', quay: [-20, 24], rows: 4, pathLamps: 3, smoke: 0.7, snowed: 1.5, sea: 'far', ready: true },
  Lionhead: { style: 'eastern', palette: 'redTile', feature: 'pagoda', quay: [-20, 26], rows: 4, wide: 27.5, pathLamps: 3, sea: 'far', ready: true },
};

/** The ports of one sea ('home' or 'far'), by name: the home sea's nine, unless asked. */
export const portsOf = (sea = 'home') => Object.keys(PORTS).filter((k) => (PORTS[k].sea || 'home') === sea);

/** Where each kind of feature stands (town-layout.js knows how to find each site). */
export const FEATURE_SITES = {
  clockTower: 'square', bellTower: 'square', upturnedHull: 'shallows', fort: 'headland', gate: 'pierFoot',
  longhall: 'hilltop', lanternStair: 'line', bullRing: 'hilltop', windmills: 'ridge',
  hotSprings: 'shore', pagoda: 'headland',
  greatGate: 'water',   // (off the piers: no lot of the town's, but a thing of its own, far-harbour.js)
};

// ------------------------------------------------------------------ the home kit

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

/**
 * The home kit: a fishing village, today's hut grown up. Cream and whitewash, some
 * timber frames, steep red tile and thatch, small square windows with shutters, a
 * lamp in the window and a lantern at each door.
 */
const HOME = {
  templates: { cottage, house, tall, row, warehouse, tavern, church, clockTower, bellTower, upturnedHull },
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
      hull: '#5b4a3a', keel: '#3e3228',
    },
    // Saltmarsh Harbor: salt-white walls, thatch and brown tile, sea-green and blue doors
    saltmarsh: {
      wall: ['#fbf8f0', '#f4f1e6', '#eef0ea', '#f6efe0', '#e8ece6', '#f8f2e4'],
      roof: ['#9a5a3e', '#8a5038', '#a8684a', '#7d4a36'],
      thatch: ['#bfa262', '#b3954f', '#c9ad6c', '#a88d4c'],
      door: ['#2f7a6e', '#3d6a8a', '#2a5a6a', '#6f8f4a', '#3a3f6a'],
      shutter: ['#2f7a6e', '#3d6a8a', '#6f8f4a', '#2a5a6a'],
      board: ['#7d7263', '#6f665a', '#8a7d68'],
      awning: ['#2f8f9a', '#e8b23a', '#3d6a8a'],
      sign: ['#2f7a6e'],
      white: '#fbf8f0', stone: '#b4ad9f', timber: '#4e4136', chimney: '#a2846a', spire: '#5a6670',
      plinth: '#aaa395', quay: '#d6d2c4', quayWall: '#aaa498', street: '#d2c9b0', cobble: '#c8c0ab', glass: '#5e5a48', clock: '#3f6f82',
      hull: '#5b4a3a', keel: '#3e3228',
    },
    // Driftwood Landing: grey, unpainted timber, weathered shingles, a tarred hull for a town hall
    driftwood: {
      wall: ['#a8a399', '#9b958a', '#b3ada2', '#8f8a80', '#bab4a8', '#a19b8f'],
      roof: ['#5f5b55', '#6b665e', '#55524d', '#736d64'],
      thatch: ['#8f8466', '#9a8e6e', '#837a5e'],
      door: ['#4f6d70', '#6b4a3a', '#5a5a5a', '#3f5a6a'],
      shutter: ['#4f6d70', '#6b6358', '#5a6a6a'],
      board: ['#7d776c', '#6f6a60', '#8a8478'],
      awning: ['#8a8478', '#b8794a', '#4f6d70'],
      sign: ['#c9b48a'],
      white: '#c9c3b6', stone: '#8f8a80', timber: '#4a443c', chimney: '#7a6a5a', spire: '#5a5f62',
      plinth: '#77726a', quay: '#9a9286', quayWall: '#6f685e', street: '#b3a88e', cobble: '#a89f8a', glass: '#4f4a40', clock: '#3f6f82',
      hull: '#6b5644', keel: '#3a2e25',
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

export const KITS = { home: HOME, northern: NORTH, southern: SOUTH, eastern: EAST };

/**
 * A kit with its roofs `k` times steeper (Frostharbor's, for the snow): every gable on
 * every building but the feature is that much taller, and whatever stood on the roof
 * (chimneys, their smoke) is lifted with it.
 */
function steepen(K, k, feature) {
  const templates = {};
  for (const [name, T] of Object.entries(K.templates)) {
    if (name === feature) { templates[name] = T; continue; }
    // how much a gable rises at the height it starts from: anything standing on it rises too
    const rise = [];
    for (const p of T.parts) if (p[0] === 'gable') rise.push([p[6], p[3] * (k - 1)]);
    const lift = (y) => rise.reduce((m, [y0, dy]) => (y >= y0 - 0.45 ? Math.max(m, dy) : m), 0);
    const up = (parts) => parts && parts.map((p) => (p[0] === 'gable' ? [...p.slice(0, 3), p[3] * k, ...p.slice(4)] : p[0] === 'box' && p[6] >= Math.min(...rise.map((r) => r[0])) - 0.45 && p[1] === 'chimney' ? [...p.slice(0, 6), p[6] + lift(p[6]), ...p.slice(7)] : p));
    const parts = up(T.parts), top = Math.max(T.size[2], ...parts.filter((p) => p[0] === 'gable' || p[1] === 'chimney').map((p) => p[6] + p[3]));
    templates[name] = { ...T, parts, block: up(T.block), size: [T.size[0], T.size[1], top], smoke: (T.smoke || []).map(([x, y, z]) => [x, y + Math.max(0, ...rise.map((r) => r[1])), z]) };
  }
  return { ...K, templates };
}
const steeper = new Map();

/** What a town is built from: its port's entry, kit and palette (null if the port's town isn't built yet). */
export function townSpec(name) {
  const P = PORTS[name];
  return P?.ready && KITS[P.style] ? specOf(name, P) : null;
}

/** … and of any entry written as PORTS' are. */
export function specOf(name, P) {
  let K = KITS[P.style];
  // (a palette may have buildings of its own: the far villages' thatch and red tile)
  if (K.templatesFor?.[P.palette]) K = { ...K, templates: { ...K.templates, ...K.templatesFor[P.palette] } };
  if (P.steep) { if (!steeper.has(name)) steeper.set(name, steepen(K, P.steep, P.feature)); K = steeper.get(name); }
  // (… or small things of its own: Frostharbor's firs and firewood)
  if (K.thingsFor?.[P.palette] || P.smoke) K = { ...K, things: { ...K.things, ...K.thingsFor?.[P.palette] }, smoke: P.smoke ?? K.smoke };
  // (… and what the far harbour alone has: its gate, the house on its hill)
  if (P.hill) K = { ...K, templates: { ...K.templates, ...HILL_HOUSE } };
  if (P.feature === 'greatGate') K = { ...K, things: { ...K.things, greatGate: GREAT_GATE }, blocks: { greatGate: GREAT_GATE_BLOCK } };
  // (… and each village: the springs with their small pools along the beach, the pagoda)
  if (P.feature === 'hotSprings') K = { ...K, templates: { ...K.templates, hotSprings: HOT_SPRINGS }, things: { ...K.things, hotPool: HOT_POOL }, steam: { hotPool: HOT_POOL_STEAM } };
  if (P.feature === 'pagoda') K = { ...K, templates: { ...K.templates, pagoda: PAGODA } };
  return { name, ...P, kit: K, colors: K.palettes[P.palette] };
}
