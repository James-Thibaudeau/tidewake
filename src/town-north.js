// The northern kit (docs/feature-plan.md, "Phase 14: Port towns", the three styles):
// a British harbour town for the ports north of z -2,000. Grey and honey stone, brick
// and black-and-white half-timber, steep slate roofs with gables to the street and
// tall chimneys, tall sash windows and bay windows on the quay, stone warehouses, a
// pub with a hanging sign, a church with a square tower, a stone lighthouse with a
// black lantern room, and gas lamps on posts along the quay. Northwatch, Coralgate
// (in pink coral stone) and Frostharbor (snowbound: town-styles.js steepens its roofs)
// are built from it. Pure data in town-styles.js's notation, no three.js.
import { WOOD, DARKWOOD, IRON, BRASS, lantern, THINGS } from './town-bits.js';
import { fort, gate, longhall } from './town-features.js';

// a sash window's white surround, just behind its pane: [face, along, y, w, h, off]
const surround = (along, y, w, h, off) => ['quad', 'trim', w + 0.24, h + 0.26, 'f', along, y - 0.16, off + 0.005];

// (a chimney at a gable end stands a little inside its wall, never on the wall's own plane: the two would
// flicker through each other as you walk by; tools/checks/towns.mjs holds every kit to it)
// a stone cottage: two gable-end chimneys, a slate roof, the door between two windows
const cottage = {
  size: [5.2, 4.4, 5.4],
  parts: [
    ['box', 'wall', 5.2, 2.7, 4.4, 0, 0, 0],
    ['gable', 'roof', 5.5, 2.2, 5.0, 0, 2.7, 0, 'x', 'wall', 0.15],
    ['box', 'chimney', 0.8, 2.9, 0.7, -2.0, 2.5, 0], ['box', 'chimney', 0.8, 2.9, 0.7, 2.0, 2.5, 0],
    ['quad', 'trim', 1.15, 1.95, 'f', 0, 0, 2.205], ['quad', 'door', 0.9, 1.75, 'f', 0, 0, 2.21],
    surround(-1.55, 0.95, 0.7, 1.0, 2.2), surround(1.55, 0.95, 0.7, 1.0, 2.2),
  ],
  panes: [['f', -1.55, 0.95, 0.7, 1.0, 2.2], ['f', 1.55, 0.95, 0.7, 1.0, 2.2], ['l', 0, 3.2, 0.6, 0.7, 2.45], ['r', 0, 3.2, 0.6, 0.7, 2.45], ['b', 0.8, 0.95, 0.7, 0.9, 2.2]],
  block: [['box', 'wall', 5.2, 2.7, 4.4, 0, 0, 0], ['gable', 'roof', 5.5, 2.2, 5.0, 0, 2.7, 0, 'x', 'wall', 0.15]],
  smoke: [[-2.0, 5.6, 0], [2.0, 5.6, 0]], door: 0,
};

// two storeys, its gable to the street, a stone band between the floors
const house = {
  size: [5.4, 6.0, 8.0],
  parts: [
    ['box', 'wall', 5.4, 4.6, 6.0, 0, 0, 0],
    ['gable', 'roof', 5.8, 3.0, 6.4, 0, 4.6, 0, 'z', 'wall', 0.2],
    ['box', 'chimney', 0.7, 3.4, 0.8, 1.6, 4.6, -1.8],
    ['quad', 'stone', 5.4, 0.22, 'f', 0, 2.3, 3.005],
    ['quad', 'trim', 1.2, 2.1, 'f', -1.4, 0, 3.005], ['quad', 'door', 0.95, 1.9, 'f', -1.4, 0, 3.01],
    surround(1.2, 0.75, 0.8, 1.25, 3.0), surround(-1.3, 2.85, 0.75, 1.15, 3.0), surround(1.2, 2.85, 0.75, 1.15, 3.0),
    ...lantern(-0.6, 1.6, 3.1),
  ],
  timber: [
    ['quad', 'timber', 5.4, 0.18, 'f', 0, 4.4, 3.012], ['quad', 'timber', 0.18, 2.1, 'f', -2.6, 2.5, 3.012], ['quad', 'timber', 0.18, 2.1, 'f', 2.6, 2.5, 3.012],
    ['quad', 'timber', 0.16, 2.1, 'f', -0.05, 2.5, 3.012],
  ],
  panes: [
    ['f', 1.2, 0.75, 0.8, 1.25, 3.0], ['f', -1.3, 2.85, 0.75, 1.15, 3.0], ['f', 1.2, 2.85, 0.75, 1.15, 3.0], ['f', 0, 5.2, 0.6, 0.8, 3.0],
    ['l', 0.6, 2.9, 0.7, 1.0, 2.7], ['r', -0.6, 0.9, 0.7, 1.0, 2.7], ['r', 0.8, 2.9, 0.7, 1.0, 2.7], ['b', 0, 2.9, 0.7, 1.0, 3.0],
  ],
  block: [['box', 'wall', 5.4, 4.6, 6.0, 0, 0, 0], ['gable', 'roof', 5.8, 3.0, 6.4, 0, 4.6, 0, 'z', 'wall', 0.2]],
  smoke: [[1.6, 8.3, -1.8]], door: -1.4,
};

// three storeys, a bay window to the street, chimney stacks on both party walls
const tall = {
  size: [4.6, 5.6, 7.9],
  parts: [
    ['box', 'wall', 4.6, 6.3, 5.4, 0, 0, 0],
    ['gable', 'roof', 5.0, 1.6, 5.8, 0, 6.3, 0, 'x', 'wall', 0.2],
    ['box', 'chimney', 0.6, 2.2, 1.4, -1.8, 6.0, 0], ['box', 'chimney', 0.6, 2.2, 1.4, 1.8, 6.0, 0],
    ['box', 'wall', 2.4, 2.3, 0.8, 0.9, 0.3, 3.1], ['box', 'roof', 2.6, 0.22, 1.0, 0.9, 2.6, 3.1],
    ['quad', 'stone', 4.6, 0.2, 'f', 0, 3.05, 2.705], ['quad', 'stone', 4.6, 0.2, 'f', 0, 5.0, 2.705],
    ['quad', 'trim', 1.1, 2.1, 'f', -1.35, 0, 2.705], ['quad', 'door', 0.85, 1.9, 'f', -1.35, 0, 2.71],
    surround(-1.0, 3.45, 0.7, 1.2, 2.7), surround(1.0, 3.45, 0.7, 1.2, 2.7), surround(-1.0, 5.3, 0.65, 0.8, 2.7), surround(1.0, 5.3, 0.65, 0.8, 2.7),
    ...lantern(-0.65, 1.6, 2.8),
  ],
  panes: [
    ['f', 0.9, 0.85, 1.7, 1.25, 3.5], ['l', 3.1, 0.85, 0.5, 1.25, 0.3], ['r', 3.1, 0.85, 0.5, 1.25, 2.1],
    ['f', -1.0, 3.45, 0.7, 1.2, 2.7], ['f', 1.0, 3.45, 0.7, 1.2, 2.7], ['f', -1.0, 5.3, 0.65, 0.8, 2.7], ['f', 1.0, 5.3, 0.65, 0.8, 2.7],
    ['b', -1.0, 3.4, 0.7, 1.1, 2.7], ['b', 1.0, 5.2, 0.65, 0.8, 2.7],
  ],
  block: [['box', 'wall', 4.6, 6.3, 5.4, 0, 0, 0], ['gable', 'roof', 5.0, 1.6, 5.8, 0, 6.3, 0, 'x', 'wall', 0.2]],
  smoke: [[-1.8, 8.5, 0], [1.8, 8.5, 0]], door: -1.35, stand: 0.5,   // (you stand clear of the bay window)
};

// a terrace of three, each front its own brick or stone, one slate roof over them
const terraced = (x, slot) => ({
  parts: [
    ['box', slot, 4.4, 4.8, 5.0, x, 0, 0],
    ['quad', 'trim', 1.1, 2.05, 'f', x - 1.2, 0, 2.505], ['quad', 'door', 0.85, 1.85, 'f', x - 1.2, 0, 2.51],
    surround(x + 0.9, 0.75, 0.9, 1.2, 2.5), surround(x - 1.1, 2.85, 0.7, 1.15, 2.5), surround(x + 0.9, 2.85, 0.7, 1.15, 2.5),
    ...lantern(x - 0.45, 1.55, 2.6),
  ],
  panes: [['f', x + 0.9, 0.75, 0.9, 1.2, 2.5], ['f', x - 1.1, 2.85, 0.7, 1.15, 2.5], ['f', x + 0.9, 2.85, 0.7, 1.15, 2.5], ['b', x, 2.8, 0.7, 1.0, 2.5]],
  block: [['box', slot, 4.4, 4.8, 5.0, x, 0, 0]],
});
const TERRACE = [terraced(-4.4, 'wall'), terraced(0, 'wall2'), terraced(4.4, 'wall3')];
const row = {
  size: [13.2, 5.0, 7.6],
  parts: [
    ...TERRACE.flatMap((h) => h.parts),
    ['gable', 'roof', 13.6, 2.0, 5.4, 0, 4.8, 0, 'x', 'wall', 0.2],
    ...[-6.05, -2.2, 2.2, 6.05].map((x) => ['box', 'chimney', 0.7, 2.8, 1.2, x, 4.8, 0]),
  ],
  panes: [...TERRACE.flatMap((h) => h.panes), ['l', 0, 2.9, 0.7, 1.0, 6.6], ['r', 0, 2.9, 0.7, 1.0, 6.6]],
  block: [...TERRACE.flatMap((h) => h.block), ['gable', 'roof', 13.6, 2.0, 5.4, 0, 4.8, 0, 'x', 'wall', 0.2]],
  smoke: [[-6.05, 7.9, 0], [-2.2, 7.9, 0], [2.2, 7.9, 0], [6.05, 7.9, 0]], door: -1.2,
};

// a stone warehouse on the quay: three floors, loading doors one over another, a hoist beam in its gable
const warehouse = {
  size: [8.0, 7.4, 9.8],
  parts: [
    ['box', 'stone', 8.0, 7.2, 7.4, 0, 0, 0],
    ['gable', 'roof', 8.4, 2.6, 7.8, 0, 7.2, 0, 'z', 'stone', 0.2],
    ['quad', 'door', 1.8, 2.5, 'f', 0, 0, 3.705], ['quad', 'door', 1.4, 1.9, 'f', 0, 2.9, 3.705], ['quad', 'door', 1.4, 1.7, 'f', 0, 5.2, 3.705],
    ['quad', 'trim', 8.0, 0.2, 'f', 0, 2.6, 3.705], ['quad', 'trim', 8.0, 0.2, 'f', 0, 4.95, 3.705],
    ['box', WOOD, 0.25, 0.25, 1.5, 0, 8.5, 4.3], ['box', IRON, 0.06, 1.4, 0.06, 0, 7.2, 4.95], ['box', WOOD, 0.5, 0.3, 0.5, 0, 6.9, 4.95],
    ...lantern(1.6, 2.3, 3.8),
  ],
  panes: [
    ['f', -2.7, 0.9, 0.8, 1.1, 3.7], ['f', 2.7, 0.9, 0.8, 1.1, 3.7], ['f', -2.7, 3.2, 0.8, 1.1, 3.7], ['f', 2.7, 3.2, 0.8, 1.1, 3.7],
    ['f', -2.7, 5.5, 0.8, 1.0, 3.7], ['f', 2.7, 5.5, 0.8, 1.0, 3.7], ['l', 0, 3.2, 0.8, 1.1, 4.0], ['r', 0, 3.2, 0.8, 1.1, 4.0], ['b', 0, 3.2, 0.8, 1.1, 3.7],
  ],
  block: [['box', 'stone', 8.0, 7.2, 7.4, 0, 0, 0], ['gable', 'roof', 8.4, 2.6, 7.8, 0, 7.2, 0, 'z', 'stone', 0.2]],
  smoke: [], door: 0,
};

// the pub: painted below, black-and-white half-timber above, its sign hung out over the door
const tavern = {
  size: [9.0, 6.0, 8.6],
  parts: [
    ['box', 'pub', 9.0, 2.7, 6.0, 0, 0, 0],
    ['box', 'white', 9.0, 2.4, 6.0, 0, 2.7, 0],
    ['gable', 'roof', 9.6, 2.8, 6.6, 0, 5.1, 0, 'x', 'white', 0.25],
    ['box', 'chimney', 0.8, 3.3, 0.8, -3.9, 5.3, 0], ['box', 'chimney', 0.8, 3.3, 0.8, 3.9, 5.3, 0],
    ...[-4.42, -2.2, 0, 2.2, 4.42].map((x) => ['quad', 'timber', 0.2, 2.4, 'f', x, 2.7, 3.01]),
    ['quad', 'timber', 9.0, 0.22, 'f', 0, 2.62, 3.01], ['quad', 'timber', 9.0, 0.2, 'f', 0, 4.95, 3.01],
    ['quad', 'trim', 9.0, 0.35, 'f', 0, 2.2, 3.008], ['quad', 'door', 1.1, 2.0, 'f', 0, 0, 3.01],
    ['box', IRON, 0.08, 0.08, 1.1, 1.0, 3.2, 3.5], ['box', 'sign', 0.95, 0.75, 0.08, 1.0, 2.35, 3.95],
    ...lantern(-0.95, 1.7, 3.1), ...lantern(0.95, 1.7, 3.1),
  ],
  panes: [
    ['f', -2.8, 0.75, 1.6, 1.2, 3.0, 'early'], ['f', 2.8, 0.75, 1.6, 1.2, 3.0, 'early'],
    ['f', -3.3, 3.2, 0.8, 1.0, 3.0], ['f', -1.1, 3.2, 0.8, 1.0, 3.0], ['f', 1.1, 3.2, 0.8, 1.0, 3.0], ['f', 3.3, 3.2, 0.8, 1.0, 3.0],
    ['l', 0, 0.9, 1.0, 1.1, 4.5, 'early'], ['r', 0, 3.2, 0.8, 1.0, 4.5], ['b', 0, 3.2, 0.8, 1.0, 3.0],
  ],
  block: [['box', 'pub', 9.0, 2.7, 6.0, 0, 0, 0], ['box', 'white', 9.0, 2.4, 6.0, 0, 2.7, 0], ['gable', 'roof', 9.6, 2.8, 6.6, 0, 5.1, 0, 'x', 'white', 0.25]],
  smoke: [[-3.9, 8.9, 0], [3.9, 8.9, 0]], door: 0,
};

// the church: a stone nave behind a square tower with battlements and a pinnacle at each corner
const church = {
  size: [7.0, 15.4, 15.8],
  parts: [
    ['box', 'stone', 6.4, 5.0, 9.4, 0, 0, -2.6],
    ['gable', 'roof', 7.0, 3.2, 10.0, 0, 5.0, -2.6, 'z', 'stone', 0.2],
    ['box', 'stone', 4.4, 13.0, 4.4, 0, 0, 4.4], ['box', 'stone', 4.8, 0.45, 4.8, 0, 13.0, 4.4],
    ...[-1.7, 0, 1.7].flatMap((d) => [['box', 'stone', 0.75, 0.9, 0.5, d, 13.45, 6.55], ['box', 'stone', 0.75, 0.9, 0.5, d, 13.45, 2.25], ['box', 'stone', 0.5, 0.9, 0.75, 2.15, 13.45, 4.4 + d], ['box', 'stone', 0.5, 0.9, 0.75, -2.15, 13.45, 4.4 + d]]),
    ...[[-2.05, 2.35], [2.05, 2.35], [-2.05, 6.45], [2.05, 6.45]].map(([x, z]) => ['hip', 'stone', 0.6, 2.0, 0.6, x, 13.45, z]),
    ['quad', 'door', 1.3, 2.4, 'f', 0, 0, 6.61], ['quad', 'clock', 1.6, 1.6, 'f', 0, 9.6, 6.61],
    ...lantern(1.15, 2.2, 6.7),
  ],
  panes: [
    ['f', 0, 3.6, 0.7, 1.8, 6.6, 'church'], ['f', 0, 7.0, 0.5, 1.2, 6.6, 'dark'], ['l', 4.4, 11.0, 0.6, 1.3, 2.2, 'dark'], ['r', 4.4, 11.0, 0.6, 1.3, 2.2, 'dark'], ['b', 0, 11.0, 0.6, 1.3, -2.2, 'dark'],
    ['l', -5.2, 1.4, 0.7, 2.2, 3.2, 'church'], ['l', -2.6, 1.4, 0.7, 2.2, 3.2, 'church'], ['l', 0, 1.4, 0.7, 2.2, 3.2, 'church'],
    ['r', -5.2, 1.4, 0.7, 2.2, 3.2, 'church'], ['r', -2.6, 1.4, 0.7, 2.2, 3.2, 'church'], ['r', 0, 1.4, 0.7, 2.2, 3.2, 'church'],
  ],
  block: [['box', 'stone', 6.4, 5.0, 9.4, 0, 0, -2.6], ['gable', 'roof', 7.0, 3.2, 10.0, 0, 5.0, -2.6, 'z', 'stone', 0.2], ['box', 'stone', 4.4, 13.9, 4.4, 0, 0, 4.4]],
  smoke: [], door: 0,
};

/**
 * The lighthouse: a stone tower with a black lantern room and an iron gallery,
 * standing where every port's lighthouse stands (town-layout.js's lighthouseSpot).
 * Its lamp is at `light`, where world.js puts the glow and the beam.
 */
const lighthouse = {
  size: [4.8, 4.8, 15.0],
  light: { x: 0, y: 12.6, z: 0 },
  parts: [
    ['cyl', 'stone', 1.5, 11.0, 2.2, 0, 0, 0, 10],
    ['cyl', 'stone', 2.1, 0.35, 1.6, 0, 11.0, 0, 10], ['cyl', IRON, 2.15, 0.12, 2.15, 0, 11.35, 0, 10],
    ['box', 'lamproom', 2.0, 1.9, 2.0, 0, 11.47, 0],
    ['cyl', 'lamproom', 0.15, 1.3, 1.35, 0, 13.37, 0, 10], ['ball', BRASS, 0.22, 0.22, 0.22, 0, 14.75, 0], ['box', IRON, 0.06, 0.8, 0.06, 0, 14.8, 0],
    ['quad', 'door', 0.9, 1.9, 'f', 0, 0, 2.1],
  ],
  panes: [
    ['f', 0, 11.65, 1.5, 1.4, 1.0, 'early'], ['b', 0, 11.65, 1.5, 1.4, 1.0, 'early'], ['l', 0, 11.65, 1.5, 1.4, 1.0, 'early'], ['r', 0, 11.65, 1.5, 1.4, 1.0, 'early'],
    ['f', 0, 4.5, 0.4, 0.8, 1.81, 'dark'], ['f', 0, 8.0, 0.4, 0.8, 1.59, 'dark'],
  ],
  block: null, smoke: [], door: 0,
};

/** The northern town's small things: gas lamps on posts, a crane on the quay, and a stone memorial on the square in place of the market cross. */
const THINGS_NORTH = {
  ...THINGS,
  lampPost: [
    ['cyl', IRON, 0.08, 3.4, 0.13, 0, 0, 0, 6], ['cyl', IRON, 0.18, 0.35, 0.2, 0, 0, 0, 6], ['box', IRON, 0.5, 0.06, 0.06, 0, 3.15, 0],
    ['box', 'glass', 0.34, 0.46, 0.34, 0, 3.4, 0], ['hip', IRON, 0.5, 0.3, 0.5, 0, 3.86, 0],
  ],
  // (a shorter one, up the path to the longhall)
  pathLamp: [['cyl', IRON, 0.07, 2.3, 0.11, 0, 0, 0, 5], ['box', 'glass', 0.32, 0.42, 0.32, 0, 2.3, 0], ['hip', IRON, 0.46, 0.26, 0.46, 0, 2.72, 0]],
  cross: [
    ['box', 'stone', 2.4, 0.4, 2.4, 0, 0, 0], ['box', 'stone', 1.6, 0.4, 1.6, 0, 0.4, 0], ['box', 'stone', 0.9, 2.6, 0.9, 0, 0.8, 0],
    ['hip', 'stone', 1.0, 0.8, 1.0, 0, 3.4, 0], ['box', BRASS, 0.6, 0.4, 0.05, 0, 1.6, 0.46],
  ],
  crane: [
    ['box', DARKWOOD, 1.4, 0.4, 1.4, 0, 0, 0], ['box', WOOD, 0.35, 4.6, 0.35, 0, 0.4, 0], ['box', WOOD, 0.3, 0.3, 4.2, 0, 4.4, 1.6],
    ['box', WOOD, 0.2, 0.2, 2.2, 0, 3.4, 0.8], ['box', IRON, 0.05, 2.2, 0.05, 0, 2.3, 3.55], ['box', '#b98a56', 0.8, 0.6, 0.8, 0, 1.7, 3.55],
  ],
  steps: [['box', 'plinth', 1.5, 0.5, 0.6, 0, -0.5, 0.3], ['box', 'plinth', 1.5, 0.5, 0.6, 0, -1.0, 0.9]],
};

/** Frostharbor's in their place: a fir with snow on it for a fruit tree, split logs under the snow for a bed of flowers. */
const THINGS_SNOW = {
  fruitTree: [['cyl', '#5a4030', 0.14, 0.7, 0.2, 0, 0, 0, 5], ['cyl', '#2f5a44', 0.1, 1.5, 1.15, 0, 0.6, 0, 7], ['cyl', '#eef3f8', 0.1, 0.9, 0.72, 0, 1.5, 0, 7], ['cyl', '#356650', 0, 1.5, 0.75, 0, 1.75, 0, 7], ['cyl', '#f4f7fa', 0, 0.7, 0.36, 0, 2.6, 0, 7]],
  flowers: [['box', '#8a6a4a', 1.8, 0.28, 0.5, 0, 0, 0], ['box', '#a5825a', 1.6, 0.22, 0.46, 0.04, 0.28, 0], ['box', '#eef3f8', 1.7, 0.08, 0.54, 0.04, 0.5, 0]],
};

// the palettes' shared colours: the stone of the plinths and the quay, slate, sash windows' white
const SHARED = {
  door: ['#1f3b4d', '#6b1f24', '#203a2a', '#2a2a30', '#3d5a80', '#7a5a2f'],
  shutter: ['#1f3b4d'], trim: '#f2efe6', timber: '#26211d', white: '#f3efe4', sign: ['#6b1f24', '#203a2a', '#1f3b4d'],
  pub: ['#203a2a', '#6b1f24', '#1f3b4d'], awning: ['#2f5f7a', '#8a2f2a', '#3f6a3a'], board: ['#5e5a54'],
  lamproom: '#24262c', band: '#c23a30', tower: '#f3efe4', flag: '#1f3b8a', arms: '#d8b24a', clock: '#2a2f3a', carve: '#a9824e',
  quay: '#c9c4b8', quayWall: '#9c968a', street: '#b9b2a2', cobble: '#aaa497', plinth: '#8f8a80', glass: '#4a4a42', spire: '#565c66',
};

/** The northern kit. */
export const NORTH = {
  templates: { cottage, house, tall, row, warehouse, tavern, church, lighthouse, fort, gate, longhall },
  things: THINGS_NORTH, thingsFor: { snow: THINGS_SNOW },
  palettes: {
    // Northwatch: grey and honey stone, red brick terraces, some black-and-white half-timber
    stone: {
      ...SHARED,
      wall: ['#c9c2b3', '#d8c79a', '#bdb6a8', '#cdb88a', '#e0d6c0', '#a8a196'],
      roof: ['#4f5560', '#5a5f69', '#474c56', '#5f5a58'],
      stone: '#b9b2a2', stone2: '#9f998d', chimney: ['#9a5a45', '#8a7a68', '#a36a52'],
    },
    // Coralgate: pink coral stone and lime-washed brick, its slates a little warmer
    coral: {
      ...SHARED,
      wall: ['#e7b8a8', '#efc9b8', '#dba595', '#f2d7c6', '#e0ae9c', '#f4e3d4'],
      roof: ['#5d5660', '#655b62', '#55525e'],
      stone: '#e2aa98', stone2: '#c98f7e', chimney: ['#c98f7e', '#b8806e'], quay: '#e4c4b6', quayWall: '#c79e8f', cobble: '#d2b2a4', street: '#d9bdb0', plinth: '#c49484',
      band: '#f4f1ea', tower: '#e2aa98', flag: '#b8323a',
    },
    // Frostharbor: dark tarred timber in place of stone, snow on every roof
    snow: {
      ...SHARED,
      wall: ['#3a3430', '#4a3d33', '#2f2c2a', '#54453a', '#463a34'],
      roof: ['#eef3f8', '#e6edf4', '#f4f7fa', '#dde6ee'],
      stone: '#8d8a86', stone2: '#77736e', chimney: ['#6f6a66', '#7d746b'], timber: '#1f1b18',
      quay: '#c3c5c6', quayWall: '#8c8e8f', cobble: '#b3b4b3', street: '#c9ccce', plinth: '#7f7c78', door: ['#8a2f2a', '#2f5f7a', '#a87a2a', '#3f6a3a'],
      pub: ['#8a2f2a', '#2f5f7a'], white: '#e9e2d2', carve: '#c48a3a', flag: '#8a2f2a',
    },
  },
  rows: [
    { d: 15.2, half: [48, 54], mix: { warehouse: 5, tall: 3, row: 1 }, gap: 1.2, first: 'tavern' },
    { d: 28.5, half: [44, 50], mix: { row: 4, tall: 3, house: 2 }, gap: 1.0 },
    { d: 41.0, half: [40, 44], mix: { row: 3, house: 3, tall: 2 }, gap: 1.2 },
    { d: 53.5, half: [36, 38], mix: { house: 4, row: 2, cottage: 2 }, gap: 1.6 },
    { d: 66.0, half: [30, 30], mix: { house: 2, cottage: 4 }, gap: 2.8 },
    { d: 78.5, half: [20, 22], mix: { cottage: 1 }, gap: 5.0 },
  ],
  square: { d: [45.5, 60.5], half: 13 },
  street: 4.4, lane: 3.0,
  lamp: { color: '#ffe6ad', size: 4.0, post: 13 },
  windows: { glass: '#8fb8d8', warm: ['#ffd98f', '#ffc874', '#ffe7b5'], church: ['#ff9a4a', '#7fb0ff', '#ffd27a', '#c86aa8'], face: '#fff3cf', frame: '#f2efe6' },
  smoke: 0.45,
};
