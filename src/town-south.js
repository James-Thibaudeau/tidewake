// The southern kit (docs/feature-plan.md, "Phase 14: Port towns", the three styles):
// a Spanish Caribbean port for the ports south of z 2,000. Whitewash and pastel stucco
// (ochre, coral, sky blue), low terracotta roofs and flat roofs behind parapets with a
// terrace on top, tall shuttered windows and iron balconies, arcades along the quay, a
// white mission church with a bell gable, a fountain on the plaza, palms in tubs and
// market stalls on the quay, a square white lighthouse with a tiled dome, and paper
// lanterns strung across the streets. Lanternfall, Brightwater (in ochre) and Windrest
// (all whitewash and blue) are built from it. Pure data in town-styles.js's notation,
// no three.js.
//
// A box of 'paper' (or 'paper2', 'paper3': another pick from the palette's paper) is a
// paper lantern: in its own colour by day, lit after dusk with a glow round it.
import { WOOD, IRON, BRASS, THINGS } from './town-bits.js';
import { lanternStair, bullRing, windmills } from './town-features.js';

// an iron balcony before an upper window: its floor in the trim's colour, a railing along its front
const balcony = (x, y, w, off) => [['box', 'trim', w + 0.5, 0.14, 0.75, x, y - 0.14, off + 0.37], ['quad', IRON, w + 0.5, 0.8, 'f', x, y, off + 0.745]];
// a flat roof: the wall carried up as a parapet over a white cornice, and the roof terrace inside it
const flatTop = (slot, w, d, y, x = 0, z = 0) => [
  ['quad', 'trim', w, 0.24, 'f', x, y - 0.12, z + d / 2 + 0.005], ['box', slot, w, 0.62, d, x, y, z], ['quad', 'terrace', w - 0.5, d - 0.5, 'u', x, y + 0.625, z],
];
// a door's lantern: its glass, and a strip of iron above it on the wall for its bracket
const lamp = (x, y, z) => [['quad', IRON, 0.06, 0.4, 'f', x, y + 0.28, z - 0.095], ['box', 'glass', 0.24, 0.3, 0.24, x, y, z + 0.03]];
// a lantern hung from an iron rod (under an arcade)
const hanging = (x, y, z) => [['box', IRON, 0.05, 0.45, 0.05, x, y + 0.32, z], ['box', 'glass', 0.26, 0.32, 0.26, x, y, z]];

// a one-storey house under a low tile roof
const cottage = {
  size: [5.0, 4.4, 4.6],
  parts: [
    ['box', 'wall', 5.0, 3.1, 4.4, 0, 0, 0],
    ['gable', 'roof', 5.6, 1.2, 5.0, 0, 3.1, 0, 'x', 'wall', 0.3],
    ['box', 'chimney', 0.6, 1.3, 0.6, 1.7, 3.3, -0.9],
    ['quad', 'trim', 1.3, 2.15, 'f', -0.3, 0, 2.203], ['quad', 'door', 1.0, 2.0, 'f', -0.3, 0, 2.21],
    ...lamp(0.55, 1.75, 2.3),
  ],
  panes: [['f', 1.5, 1.0, 0.75, 1.1, 2.2, 's'], ['f', -1.75, 1.0, 0.6, 1.1, 2.2, 's'], ['l', 0, 1.1, 0.6, 0.9, 2.5], ['r', -0.6, 1.1, 0.6, 0.9, 2.5], ['b', 0.8, 1.1, 0.6, 0.9, 2.2]],
  block: [['box', 'wall', 5.0, 3.1, 4.4, 0, 0, 0], ['gable', 'roof', 5.6, 1.2, 5.0, 0, 3.1, 0, 'x', 'wall', 0.3]],
  smoke: [[1.7, 4.7, -0.9]], door: -0.3,
};

// two storeys under a flat roof, a stair hut on it, a balcony before the upper door
const house = {
  size: [5.4, 6.2, 7.8],
  parts: [
    ['box', 'wall', 5.4, 5.8, 5.0, 0, 0, 0],
    ...flatTop('wall', 5.4, 5.0, 5.8),
    ['box', 'wall', 1.5, 1.2, 1.5, -1.6, 6.4, -1.3], ['box', 'chimney', 0.5, 1.4, 0.5, 2.0, 6.4, -1.8],
    ['quad', 'trim', 1.3, 2.25, 'f', -1.4, 0, 2.503], ['quad', 'door', 1.0, 2.1, 'f', -1.4, 0, 2.51],
    ...balcony(1.1, 3.0, 1.9, 2.5),
    ...lamp(-0.5, 1.8, 2.6),
  ],
  panes: [
    ['f', 1.1, 0.9, 0.85, 1.25, 2.5, 's'], ['f', -1.4, 3.1, 0.75, 1.3, 2.5, 's'], ['f', 1.1, 3.0, 0.95, 1.85, 2.5, 's'],
    ['l', 0.6, 3.2, 0.7, 1.1, 2.7], ['r', -0.8, 1.0, 0.7, 1.1, 2.7], ['r', 0.9, 3.2, 0.7, 1.1, 2.7], ['b', 0, 3.2, 0.7, 1.1, 2.5],
  ],
  block: [['box', 'wall', 5.4, 6.4, 5.0, 0, 0, 0]],
  smoke: [[2.0, 7.9, -1.8]], door: -1.4,
};

// three storeys under a low hipped roof: a shop with an awning below, one long balcony across the first floor
const tall = {
  size: [4.6, 6.8, 7.9],
  parts: [
    ['box', 'wall', 4.6, 6.6, 5.2, 0, 0, 0],
    ['box', 'trim', 4.84, 0.22, 5.44, 0, 6.5, 0], ['hip', 'roof', 5.0, 1.2, 5.6, 0, 6.72, 0],
    ['box', 'chimney', 0.5, 1.1, 0.5, 1.5, 6.8, -1.6],
    ['quad', 'trim', 1.2, 2.25, 'f', -1.3, 0, 2.603], ['quad', 'door', 0.95, 2.1, 'f', -1.3, 0, 2.61],
    ['box', 'awning', 2.2, 0.12, 0.9, 0.85, 2.35, 3.05],
    ...balcony(0, 2.9, 3.6, 2.6),
    ...lamp(-0.45, 1.8, 2.7),
  ],
  panes: [
    ['f', 0.85, 0.7, 1.6, 1.4, 2.6], ['f', -1.0, 2.95, 0.8, 1.8, 2.6, 's'], ['f', 1.0, 2.95, 0.8, 1.8, 2.6, 's'],
    ['f', -1.0, 5.0, 0.7, 1.0, 2.6, 's'], ['f', 1.0, 5.0, 0.7, 1.0, 2.6, 's'],
    ['l', 0, 3.1, 0.7, 1.1, 2.3], ['r', 0.6, 5.0, 0.7, 1.0, 2.3], ['b', 0, 3.1, 0.7, 1.1, 2.6], ['b', 0.8, 5.0, 0.7, 1.0, 2.6],
  ],
  block: [['box', 'wall', 4.6, 6.6, 5.2, 0, 0, 0], ['hip', 'roof', 5.0, 1.2, 5.6, 0, 6.72, 0]],
  smoke: [[1.5, 8.0, -1.6]], door: -1.3,
};

// a row of three, each its own colour and its parapet at its own height, the middle one with a balcony
const terraced = (x, slot, h, withBalcony) => ({
  parts: [
    ['box', slot, 4.4, h, 5.0, x, 0, 0], ...flatTop(slot, 4.4, 5.0, h, x),
    ['quad', 'trim', 1.2, 2.2, 'f', x - 1.15, 0, 2.503], ['quad', 'door', 0.95, 2.05, 'f', x - 1.15, 0, 2.51],
    ...(withBalcony ? [...balcony(x + 0.95, 3.0, 0.7, 2.5), ['box', 'chimney', 0.5, 1.0, 0.5, x + 1.5, h + 0.6, -1.6]] : []),
    ...lamp(x - 0.3, 1.75, 2.6),
  ],
  panes: [['f', x + 0.95, 0.9, 0.85, 1.2, 2.5, 's'], ['f', x - 1.0, 3.0, 0.7, 1.25, 2.5, 's'], ['f', x + 0.95, 3.0, 0.7, 1.25, 2.5, 's'], ['b', x, 3.0, 0.7, 1.1, 2.5]],
  block: [['box', slot, 4.4, h + 0.6, 5.0, x, 0, 0]],
});
const TERRACE = [terraced(-4.4, 'wall', 5.2, false), terraced(0, 'wall2', 5.8, true), terraced(4.4, 'wall3', 4.9, false)];
const row = {
  size: [13.2, 5.6, 7.4],
  parts: TERRACE.flatMap((h) => h.parts),
  panes: [...TERRACE.flatMap((h) => h.panes), ['l', 0, 3.0, 0.7, 1.1, 6.6], ['r', 0, 3.0, 0.7, 1.1, 6.6]],
  block: TERRACE.flatMap((h) => h.block),
  smoke: [[1.5, 7.5, -1.6]], door: -1.15,
};

// a warehouse on the quay: stucco under a low tile roof, an arcade along its front, lanterns hung under it
const warehouse = {
  size: [8.4, 8.4, 6.8],
  parts: [
    ['box', 'wall2', 8.0, 5.0, 7.0, 0, 0, -0.7],
    ['gable', 'roof', 8.6, 1.7, 7.6, 0, 5.0, -0.7, 'x', 'wall2', 0.3],
    ...[-3.7, -1.25, 1.25, 3.7].map((x) => ['box', 'trim', 0.55, 3.0, 0.55, x, 0, 3.75]),
    ['box', 'wall2', 8.0, 0.9, 1.4, 0, 3.0, 3.5], ['box', 'roof', 8.4, 0.18, 1.7, 0, 3.9, 3.5],
    ['quad', 'door', 1.8, 2.6, 'f', 0, 0, 2.81], ['quad', 'door', 1.2, 2.0, 'f', -2.5, 0, 2.81], ['quad', 'door', 1.2, 2.0, 'f', 2.5, 0, 2.81],
    ...hanging(-2.5, 2.45, 3.5), ...hanging(2.5, 2.45, 3.5),
  ],
  panes: [['f', -2.5, 4.2, 0.7, 0.6, 2.8], ['f', 0, 4.2, 0.7, 0.6, 2.8], ['f', 2.5, 4.2, 0.7, 0.6, 2.8], ['l', -0.7, 2.2, 0.7, 0.8, 4.0], ['r', -0.7, 2.2, 0.7, 0.8, 4.0], ['b', 0, 2.4, 0.7, 0.8, 4.2]],
  block: [['box', 'wall2', 8.0, 5.0, 7.0, 0, 0, -0.7], ['gable', 'roof', 8.6, 1.7, 7.6, 0, 5.0, -0.7, 'x', 'wall2', 0.3], ['box', 'wall2', 8.0, 3.9, 1.4, 0, 0, 3.5]],
  smoke: [], door: 0,
};

// the cantina: two storeys under a flat roof, an arcade along the street with its sign and lanterns, lit before anything else
const tavern = {
  size: [9.4, 8.0, 7.6],
  parts: [
    ['box', 'pub', 9.0, 5.6, 6.0, 0, 0, -0.9], ...flatTop('pub', 9.0, 6.0, 5.6, 0, -0.9),
    ['box', 'chimney', 0.7, 1.4, 0.7, -3.6, 6.2, -2.6],
    ...[-4.2, -1.4, 1.4, 4.2].map((x) => ['box', 'trim', 0.6, 2.9, 0.6, x, 0, 3.3]),
    ['box', 'trim', 9.0, 0.8, 1.6, 0, 2.9, 2.9], ['box', 'roof', 9.4, 0.18, 1.9, 0, 3.7, 2.9],
    ['quad', 'door', 1.3, 2.3, 'f', 0, 0, 2.11],
    ['box', IRON, 0.05, 0.3, 0.05, 2.8, 2.6, 3.55], ['box', 'sign', 1.1, 0.6, 0.08, 2.8, 2.0, 3.55],
    ...hanging(-2.8, 2.3, 3.0), ...hanging(0.7, 2.3, 3.0),
  ],
  panes: [
    ['f', -2.8, 0.7, 1.5, 1.3, 2.1, 'early'], ['f', 2.8, 0.7, 1.5, 1.3, 2.1, 'early'],
    ['f', -3.0, 4.0, 0.8, 1.2, 2.1, 's'], ['f', -1.0, 4.0, 0.8, 1.2, 2.1, 's'], ['f', 1.0, 4.0, 0.8, 1.2, 2.1, 's'], ['f', 3.0, 4.0, 0.8, 1.2, 2.1, 's'],
    ['l', -0.9, 1.0, 1.0, 1.1, 4.5, 'early'], ['r', -0.9, 4.0, 0.8, 1.1, 4.5], ['b', 0, 4.0, 0.8, 1.1, 3.9],
  ],
  block: [['box', 'pub', 9.0, 6.2, 6.0, 0, 0, -0.9], ['box', 'trim', 9.0, 3.7, 1.6, 0, 0, 2.9]],
  smoke: [[-3.6, 7.7, -2.6]], door: 0,
};

// the mission church: a whitewashed nave under a low roof, its façade carried up into a bell gable,
// two bells hanging in its open arches, a cross over it
const church = {
  size: [7.6, 11.4, 13.1],
  parts: [
    ['box', 'white', 6.4, 5.6, 9.6, 0, 0, -0.9],
    ['gable', 'roof', 6.9, 1.6, 10.0, 0, 5.6, -0.9, 'z', 'white', 0.25],
    ['box', 'white', 7.6, 7.2, 0.9, 0, 0, 4.35], ['box', 'stone', 7.9, 0.25, 1.1, 0, 7.0, 4.35],
    ['box', 'white', 5.2, 1.2, 0.9, 0, 7.25, 4.35], ['box', 'stone', 5.5, 0.22, 1.1, 0, 8.4, 4.35],
    ['box', 'white', 0.7, 1.6, 0.9, -1.45, 8.62, 4.35], ['box', 'white', 0.6, 1.6, 0.9, 0, 8.62, 4.35], ['box', 'white', 0.7, 1.6, 0.9, 1.45, 8.62, 4.35],
    ['box', 'white', 3.6, 0.6, 0.9, 0, 10.22, 4.35], ['gable', 'white', 3.6, 1.0, 0.9, 0, 10.82, 4.35, 'x', 'white', 0],
    ['cyl', BRASS, 0.16, 0.6, 0.34, -0.7, 9.4, 4.35, 8], ['cyl', BRASS, 0.16, 0.6, 0.34, 0.7, 9.4, 4.35, 8],
    ['box', IRON, 0.12, 1.1, 0.12, 0, 11.8, 4.35], ['box', IRON, 0.6, 0.12, 0.12, 0, 12.45, 4.35],
    ['quad', 'stone', 2.0, 3.3, 'f', 0, 0, 4.805], ['quad', 'door', 1.5, 2.9, 'f', 0, 0, 4.81],
    ...lamp(1.4, 2.3, 4.9),
  ],
  panes: [
    ['f', 0, 4.6, 0.9, 0.9, 4.8, 'church'],
    ['l', -3.6, 2.0, 0.6, 1.8, 3.2, 'church'], ['l', -0.9, 2.0, 0.6, 1.8, 3.2, 'church'], ['l', 1.8, 2.0, 0.6, 1.8, 3.2, 'church'],
    ['r', -3.6, 2.0, 0.6, 1.8, 3.2, 'church'], ['r', -0.9, 2.0, 0.6, 1.8, 3.2, 'church'], ['r', 1.8, 2.0, 0.6, 1.8, 3.2, 'church'],
  ],
  block: [['box', 'white', 6.4, 5.6, 9.6, 0, 0, -0.9], ['gable', 'roof', 6.9, 1.6, 10.0, 0, 5.6, -0.9, 'z', 'white', 0.25], ['box', 'white', 7.6, 8.4, 0.9, 0, 0, 4.35], ['box', 'white', 3.6, 3.4, 0.9, 0, 8.4, 4.35]],
  smoke: [], door: 0,
};

/**
 * The lighthouse: a square white tower, a stone cornice, a dark lantern room and a
 * tiled dome over it, standing where every port's lighthouse stands. Its lamp is at
 * `light`, where world.js puts the glow and the beam.
 */
const lighthouse = {
  size: [3.4, 3.4, 13.0],
  light: { x: 0, y: 11.4, z: 0 },
  parts: [
    ['box', 'stone', 3.4, 0.6, 3.4, 0, 0, 0], ['box', 'white', 2.7, 9.8, 2.7, 0, 0.6, 0],
    ['box', 'stone', 3.3, 0.3, 3.3, 0, 10.4, 0], ['box', 'lamproom', 1.9, 1.4, 1.9, 0, 10.7, 0],
    ['ball', 'dome', 0.95, 0.85, 0.95, 0, 12.1, 0], ['box', BRASS, 0.08, 0.6, 0.08, 0, 12.85, 0],
    ['quad', 'door', 0.9, 1.9, 'f', 0, 0.6, 1.36],
  ],
  panes: [
    ['f', 0, 10.85, 1.4, 1.1, 0.95, 'early'], ['b', 0, 10.85, 1.4, 1.1, 0.95, 'early'], ['l', 0, 10.85, 1.4, 1.1, 0.95, 'early'], ['r', 0, 10.85, 1.4, 1.1, 0.95, 'early'],
    ['f', 0, 4.5, 0.4, 0.8, 1.35, 'dark'], ['f', 0, 7.6, 0.4, 0.8, 1.35, 'dark'],
  ],
  block: null, smoke: [], door: 0,
};

/**
 * The southern town's small things: iron lamps on whitewashed posts along the quay, a
 * fountain on the plaza in place of the market cross, palms in tubs, and a string of
 * eight paper lanterns between two posts (6 m apart; scaled down across a narrow street).
 */
const THINGS_SOUTH = {
  ...THINGS,
  lampPost: [
    ['box', 'white', 0.24, 2.9, 0.24, 0, 0, 0], ['box', IRON, 0.07, 0.07, 0.75, 0, 2.8, 0.35], ['box', IRON, 0.05, 0.3, 0.05, 0, 2.5, 0.68],
    ['box', 'glass', 0.3, 0.4, 0.3, 0, 2.12, 0.7], ['hip', IRON, 0.42, 0.22, 0.42, 0, 2.52, 0.7],
  ],
  cross: [
    ['cyl', 'stone', 2.0, 0.55, 2.1, 0, 0, 0, 10], ['cyl', 'water', 1.75, 0.05, 1.75, 0, 0.55, 0, 10],
    ['cyl', 'stone', 0.22, 1.7, 0.3, 0, 0.55, 0, 6], ['cyl', 'stone', 0.85, 0.28, 0.35, 0, 2.0, 0, 8], ['cyl', 'water', 0.7, 0.04, 0.7, 0, 2.28, 0, 8],
    ['ball', 'stone', 0.18, 0.3, 0.18, 0, 2.6, 0], ['ball', 'water', 0.12, 0.35, 0.12, 0, 2.95, 0],
  ],
  palm: [
    ['cyl', 'tub', 0.55, 0.7, 0.42, 0, 0, 0, 6], ['cyl', WOOD, 0.11, 2.8, 0.16, 0, 0.7, 0, 5],
    ['gable', '#3f8a3a', 3.6, 0.5, 0.8, 0, 3.4, 0, 'x', '#3f8a3a', 0], ['gable', '#4c9a42', 0.8, 0.6, 3.6, 0, 3.4, 0, 'z', '#4c9a42', 0],
  ],
  lanterns: [
    ['box', IRON, 0.1, 3.7, 0.1, -3.0, 0, 0], ['box', IRON, 0.1, 3.7, 0.1, 3.0, 0, 0], ['box', '#3b3428', 6.0, 0.04, 0.04, 0, 3.55, 0],
    ...[-2.45, -1.75, -1.05, -0.35, 0.35, 1.05, 1.75, 2.45].map((x, i) => ['box', ['paper', 'paper2', 'paper3'][i % 3], 0.3, 0.38, 0.3, x, 3.12 - 0.12 * (1 - Math.abs(x) / 2.8), 0]),
  ],
  steps: [['box', 'plinth', 1.5, 0.5, 0.6, 0, -0.5, 0.3], ['box', 'plinth', 1.5, 0.5, 0.6, 0, -1.0, 0.9]],
};

// the palettes' shared colours: terracotta, white cornices, blue tile, green and blue shutters
const SHARED = {
  roof: ['#c4623f', '#b8573a', '#cf7048', '#a94f34', '#c86a44'], terrace: '#c98a62', trim: '#fbf8f1', white: '#fbf9f3',
  door: ['#2f6f8a', '#7a3b2a', '#2f7a5a', '#8a5a2a', '#3a4f8a', '#a8432f'], shutter: ['#2f8f9a', '#3f7fbf', '#3a8a5a', '#c76a3a', '#2f6f8a'],
  chimney: '#ece5d6', pub: ['#d9a441', '#c75a45', '#4f8fa8'], sign: ['#2f6f8a', '#a8432f', '#3a7a4a'], awning: ['#e0533f', '#f2c14e', '#2f9fb0', '#f4f1ea', '#3f8f5a'],
  board: ['#8a6b4a'], stone: '#d8cbb0', plinth: '#c9bba0', quay: '#dccfb5', quayWall: '#b5a78e', street: '#d9c7a4', cobble: '#cdbb98', glass: '#4a4a42',
  lamproom: '#2a2c30', dome: '#3d7fae', paper: ['#e8413a', '#f2a03a', '#f4d35e', '#e86a8a'], canvas: '#f3ead6', cap: '#7a5a3a',
  flag: '#c8322f', flag2: '#f2c43a', arch: '#5a4636', sand: '#e6c98f', seats: '#d8cbb0', barrier: '#a8322f', tub: '#b8643f', water: '#5fb6d0', spire: '#3d7fae',
};

/** The southern kit. */
export const SOUTH = {
  templates: { cottage, house, tall, row, warehouse, tavern, church, lighthouse, lanternStair, bullRing, windmills },
  things: THINGS_SOUTH,
  palettes: {
    // Lanternfall: whitewash among pastels, coral, ochre, sky blue and mint
    lanterns: { ...SHARED, wall: ['#fbf6ea', '#f3d9a6', '#f2c1ae', '#bfdbe8', '#f6efe0', '#e9d7b8', '#cfe3c8', '#f4cfc0'] },
    // Brightwater: warm ochre and sand, its roofs a darker terracotta
    ochre: {
      ...SHARED, wall: ['#e9c47a', '#f0d39a', '#e3a66f', '#f6e6c4', '#d9b36a', '#f3d7b0', '#fbf3e2'], roof: ['#a94f34', '#9c4630', '#b85a3a', '#8f4029'],
      stone: '#cdb48a', plinth: '#c2a77c', quay: '#d9c39c', street: '#d6bd90', cobble: '#c9ad80',
    },
    // Windrest: all whitewash, blue doors and shutters, blue domes
    whitewash: {
      ...SHARED, wall: ['#fbfaf6', '#f6f4ee', '#fdfbf5', '#cfe4f0', '#f4f1ea', '#e3eef4'], pub: ['#2f6fb0', '#fbfaf6'],
      door: ['#2f6fb0', '#3f8fcf', '#2a5a9a', '#3a7aa8'], shutter: ['#2f6fb0', '#3f8fcf', '#2a5a9a'], awning: ['#2f6fb0', '#f4f1ea', '#3f8fcf'],
      dome: '#2f6fb0', flag: '#2f6fb0', flag2: '#f4f1ea',
    },
  },
  rows: [
    { d: 15.2, half: [48, 54], mix: { warehouse: 4, tall: 3, row: 1 }, gap: 1.2, first: 'tavern' },
    { d: 28.5, half: [44, 50], mix: { row: 3, tall: 3, house: 3 }, gap: 1.0 },
    { d: 41.0, half: [40, 44], mix: { row: 2, house: 4, tall: 2, cottage: 1 }, gap: 1.2 },
    { d: 53.5, half: [36, 38], mix: { house: 4, cottage: 2, row: 1 }, gap: 1.6 },
    { d: 66.0, half: [30, 30], mix: { house: 2, cottage: 4 }, gap: 2.6 },
    { d: 78.5, half: [20, 22], mix: { cottage: 1 }, gap: 5.0 },
  ],
  square: { d: [45.5, 60.5], half: 13 },
  street: 4.4, lane: 3.0,
  lamp: { color: '#ffd27a', size: 4.0, post: 14 },
  windows: { glass: '#8fc4dc', warm: ['#ffd27a', '#ffbf6a', '#ffe0a0'], church: ['#ffb04a', '#7fd0ff', '#ffd27a', '#ff7a6a'], face: '#fff3cf', frame: '#5a4a3a' },
  smoke: 0.3,
};
