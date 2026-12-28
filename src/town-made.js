// What a town is made of (docs/rendering-plan.md, 25.6c): for every style and palette, which surface (render/surfaces.js)
// each of its colours is, and which way that surface's grain runs on each face of a part. town-shapes.js and town-near.js
// ask it as they lay their triangles; how it is drawn is town-material.js's and render/toon-light.js's.
//
//   makings(spec)                      (slot, hex, kind) => what that is made of: null for plain, undefined for something nobody has said
//   madeColor(c, made)                 a colour that knows what it is made of (`.made`), for whoever lays it
//   surfFor(made, nx, ny, nz, long, wide)   the number a corner carries (`aSurf`)
//
// An entry is a surface's name and, after a colon, how its grain runs where that isn't its usual way:
//   level   its courses lie level: along a wall, along the eaves of a roof (tiles, masonry, weatherboards)
//   up      up and down a wall (boards on end, a door, a barrel's staves)
//   down    down the slope of a roof (thatch)
//   long    along the part's longest side (a beam, a post, a plank)
// A slot whose colours aren't all one thing has an object: by colour, by the kind of part (`quad`, `hip`), `else` the rest.
// Whatever glows is plain: panes, lamps, paper lanterns, screens.
// The `towns` and `townnear` checks see that every slot and colour a kit draws with is here.
//
// Pure: no three.js, no DOM.
import { AXIS, surfOf } from './render/surfaces.js';

/** A roof at just 45° is as much a top as a side: the shader is told tops count for this much more, so it is always a top. */
export const TILT = 1.02;

// how each surface's grain usually runs
const GRAIN = {
  wood: 'long', boards: 'long', planed: 'long', spar: 'long', rope: 'level', masonry: 'level', brick: 'level', stone: 'level', tile: 'level', roof: 'level', thatch: 'down', plaster: 'level', earth: 'level', grass: 'level',
  leaf: 'long', bark: 'up', snow: 'level', ice: 'level', iron: 'long', brass: 'long', glass: 'level', cloth: 'level', sailcloth: 'level',
};
const known = new Map();
/** An entry as what emit() and surfFor use: { name, grain, n }, one object each; null for plain. */
export function made(entry) {
  if (entry === 'plain') return null;
  let m = known.get(entry);
  if (!m) {
    const [name, grain = GRAIN[name]] = entry.split(':');
    if (!grain) throw new Error(`town-made.js: which way does "${name}" run?`);
    known.set(entry, (m = { entry, name, grain, n: surfOf(name, 0), colors: new Map() }));
  }
  return m;
}
/** Colour `c` (a shared array: town-shapes.js's hexColor) as one that is made of `m`; the same array for the same two every time. */
export function madeColor(c, m) {
  if (!m) return c;
  let p = m.colors.get(c);
  if (!p) { p = [c[0], c[1], c[2]]; p.made = m; m.colors.set(c, p); }
  return p;
}
/** …and one a shade darker or lighter, of the same stuff. */
export function shadeOf(c, k) { const p = [c[0] * k, c[1] * k, c[2] * k]; p.made = c.made; return p; }

/**
 * The number a corner carries: `m`'s surface, its grain along the axis of the part's own space that suits a face with
 * normal (nx, ny, nz). `long`: the axis the part is longest along; `wide`: the same, of x and z. (The shader lays the marks
 * on whichever side the face is nearest to, and turns a grain that points straight out of it along the next axis round:
 * so z will do for both kinds of upright face.)
 */
export function surfFor(m, nx, ny, nz, long = 0, wide = 0) {
  if (!m) return 0;
  const ax = Math.abs(nx), ay = Math.abs(ny) * TILT, az = Math.abs(nz), top = ay >= ax && ay >= az, sloped = ax > 0.05 || az > 0.05;
  const axis = m.grain === 'up' ? 1 : m.grain === 'long' ? long : m.grain === 'down' ? (top ? (ax > az ? 0 : 2) : 1) : !top ? 2 : !sloped ? wide : ax > az ? 2 : 0;
  return m.n + axis * AXIS;
}

// ---- what each slot of a palette is, wherever a style or a palette doesn't say otherwise
const SLOTS = {
  wall: 'plaster', white: 'plaster', trim: 'plaster', roof: 'roof', thatch: 'thatch', spire: 'roof', chimney: 'brick', stone: 'masonry', plinth: 'masonry', timber: 'boards', board: 'boards:up',
  door: 'planed:up', shutter: 'planed:up', sign: 'planed', pub: 'boards:up', clock: 'boards:up', awning: 'sailcloth', flag: 'cloth', lamproom: 'iron', hull: 'boards', keel: 'boards',
  glass: 'plain', fire: 'plain', paper: 'plain', water: 'glass',
  // the near kits' own (one that is another slot by name is made of what that is)
  frame: 'planed', sill: 'masonry', kerb: 'masonry', coping: 'masonry', cloth: 'cloth',
};
const BY_LOOK = {
  // Port Haven's cottages are thatched, but for the odd one tiled
  'home.haven': { thatch: { '#c2573f': 'roof', else: 'thatch' } },
  // everything at Driftwood Landing is boards the sea brought: walls, roofs, the church and all
  'home.driftwood': { wall: 'boards:level', white: 'boards:level', roof: 'boards:level', spire: 'boards:level' },
  // stone towns: walls of dressed blocks, slate roofs; a harled inn, a painted light, the longhall's carving, a gilded coat of arms
  northern: { wall: 'masonry', tower: 'plaster', band: 'plaster', carve: 'planed', arms: 'brass', clock: 'plain' },
  // …and Frostharbor's tarred boards, with the snow lying on them
  'northern.snow': { wall: 'boards:level', trim: 'planed', roof: 'snow', chimney: 'masonry', sill: 'snow', kerb: 'snow' },
  // whitewash and tiles, down to the floor of a terrace and the slab of a bench; the mills' caps are straw
  southern: {
    terrace: 'tile', chimney: 'plaster', pub: 'plaster', dome: 'tile', canvas: 'sailcloth', cap: 'thatch', arch: 'plain', sand: 'earth', seats: 'masonry', barrier: 'planed:up', tub: 'plaster',
    tile: 'tile', ink: 'plain', between: 'plain',
  },
  // plaster between dark posts (and boards, where the wall is dark), grey tiles with a rib down every other one, lacquer
  eastern: {
    wall: { '#6a4f3e': 'boards:up', '#5b4436': 'boards:up', '#8a6244': 'boards:up', '#9a6e4c': 'boards:up', '#7d583e': 'boards:up', else: 'plaster' }, hall: 'plaster', store: 'plaster', gable: 'plaster',
    footing: 'masonry', eave: 'boards', rib: 'roof', ridge: 'roof', lacquer: 'planed', cask: 'wood:up', rope: 'rope', reed: 'thatch', bark: 'bark', hull: 'boards', cloth: 'cloth',
    clay: 'plaster', snow: 'snow', spring: 'glass', springFall: 'plain', stoneCap: 'stone', yard: 'masonry', yardTop: 'roof',
    leaf: 'grass', pine: 'grass', pineTop: 'grass', bush: 'grass', bloom: 'plain',
  },
  // Warmwell: boards under deep thatch, and snow on whatever is out in it
  'eastern.snow': {
    wall: { '#d9d2c4': 'plaster', else: 'boards:up' }, hall: 'boards:up', store: 'boards:up', gable: 'boards:up', roof: 'thatch', eave: 'thatch', rib: 'thatch', ridge: 'snow', frame: 'planed', sill: 'snow', kerb: 'snow',
    leaf: 'snow', pineTop: 'snow', stoneCap: 'snow', yardTop: 'snow',
  },
  // Lionhead: red tiles bedded in white mortar
  'eastern.redTile': { rib: 'plaster', ridge: 'plaster', eave: 'roof' },
};

// ---- colours a part names outright, the same in every town
const list = (entry, text) => Object.fromEntries(text.split(' ').map((hex) => [hex, entry]));
const FLOWER = { ball: 'plain', hip: 'plain', else: 'planed' };   // (a flower or a fruit; else something painted that colour)
const HEXES = {
  ...list('iron', '#3b3b4a #4a4a56 #33333d #2f4a42 #3f6b5a #3a5a66 #7a2f2a'),   // (the pumps are cast iron, painted)
  ...list('brass', '#c9a24a'),
  ...list({ quad: 'boards:up', else: 'spar' }, '#4c3a2a'),                    // dark posts and frames (and a warehouse's hatch)
  ...list('spar', '#a88a62 #9a7c56 #5a4a3a #3a2c20 #5a4636 #3b3428 #4a3a30 #5d4634'),
  ...list('wood', '#6e4f33 #b98a56 #a87b4a #8c7d62 #6e5d44 #9a7a52 #8a6b45 #a3845a #a38a66 #8a7353 #6b5a48 #8f7a5c #7d6a4e #9b8666 #8a6a50 #6a5a45 #5a4c3c #7a4a32 #8a6a4a #a5825a #b3854a #c79a5a #b08a5e #9c784f #bd9869 #a9835a #b07a48'),
  ...list({ quad: 'earth', else: 'wood' }, '#6b4a32'),                        // a flower box, and the soil in a tub
  ...list('wood:up', '#9a6b3f #d2ae74'),                                      // staves
  ...list('bark', '#7a5636 #5a4030 #5b4a36 #7a5c40'),                         // trunks, and firewood
  ...list('grass', '#4f9a3c #5fae46 #448a35 #47703f #4f8a4a #6fa84a #5d7a3e #6b8745 #6f8a4a #2f5a44 #356650'),   // leaves by the handful, weeds and moss
  ...list({ ball: 'grass', else: 'leaf' }, '#3f8a3a #4c9a42 #8a9a4c #9fae5a #8fb04a #5f7a62'),         // palm fronds, bamboo
  ...list({ ball: 'cloth', else: 'rope' }, '#c9b48a'),                        // a coil, and a sack
  ...list('rope', '#b9a37a #c2ad84 #a88a55'),
  ...list('thatch', '#dcc07a #c7a862 #ecd9a0'),                       // straw
  ...list('cloth', '#d9c79a #e8736a #7fb2d9 #bba57b #b9ab8c #a99b7c #e6dabb #d9caa6 #f2ead8 #4f9ac0 #5d7a4a #7fa0b8 #f4ead2 #7a5a42 #e6e0d4 #9a8878 #e6ddca #8a9aa8 #a8483e'),
  ...list({ hip: 'plain', else: 'cloth' }, '#f4f1ea'),                        // washing, and a white flower
  ...list('cloth', '#a9cfc4 #5f7f6a #6f8f7a #6f7f78 #5a6a62 #4f6272 #5d7182 #cfe0dc #8fc4b8'),   // nets
  ...list('plaster', '#b8643e #a5573a #b0673f #9a5836 #6f3f28 #f3ecdd #d3c8b0 #ddd6c4 #c3baa4'),   // fired clay; the hill house's walls
  ...list('roof', '#77765e #55564c #5d5c4b'),                                 // …and its old roof
  ...list('snow', '#eef3f8 #f4f7fa'),
  ...list('glass', '#7fb5c4 #7fa9b8 #8fc4c8 #bfe0ec #7fa9b0 #a8d4d8 #bcd9de'),   // water in a trough, a basin, a salt pan
  ...list('stone', '#e8dccb #e0604e #ea7a66 #7d766a'),                        // coral
  ...list('plain', '#c9d4d8 #b9c7cc #f7f6f0 #eeece4 #efe2c4 #f8ecd0 #f4ecd8 #ead9b4 #3a322b #4a2f22 #2c3a40 #3b2a20 #e88ac0 #e88a86 #f08a2a #8fbf4a #e6d2a4 #7fb24a #d9843a #f1ead6'),   // fish, salt, notices, holes, fruit and flowers
  ...list(FLOWER, '#e8b23a #e8413a #f4d35e #f2c14e #d8402f #e2762e #e8683a #f2a03a #6fc0c9 #e86a8a'),
  // New Saltmarsh's own (camp-things.js): sawn boards and old ones, the tents' cloths, dressed stone and rough
  ...list('wood', '#c79b62 #a17a4e #d2b07a'), ...list('spar', '#5a4636'), ...list('sailcloth', '#ebe4d2 #d9cba9 #cdb68e #e3d6b8 #bca582'), ...list('masonry', '#b7ae9f #a89f8f'), ...list('stone', '#7c7670'), ...list('planed', '#8a5a3e'),
  // paint: pots of it, what is on a sign, rockets, a bench
  ...list({ box: 'cloth', else: 'planed' }, '#c93a28 #8a3a30 #2f8f9a'),         // the felt on a bench, and paint
  ...list('planed', '#efe8d8 #c9453a #3d6a8a #4f7a4a #f1ece0 #f4e9d2 #d9d6cf #f2efe6 #8a8f94 #b23a34 #7fa8c4 #8a2f2a #2f5f7a #c48a3a #3f6a3a #2f4a78 #3f7048 #5a6f8a #e2a33a'),
};

const tables = new Map();
/** For a town's style and palette: (slot, hex, kind) => what it is made of (`hex`: the colour picked for it; `kind`: the kind of part). */
export function makings({ style, palette }) {
  const key = `${style}.${palette}`;
  let of = tables.get(key);
  if (of) return of;
  const table = { ...SLOTS, ...BY_LOOK[style], ...BY_LOOK[key] };
  tables.set(key, (of = (slot, hex, kind) => {
    let e = slot[0] === '#' ? HEXES[slot] : table[slot] ?? table[slot.replace(/\d$/, '')];
    if (e && typeof e === 'object') e = e[hex] ?? e[kind] ?? e.else;
    return e === undefined ? undefined : made(e);
  }));
  return of;
}

// ---- the ground as it is drawn from the sea (on foot it has a texture of its own: ashore/town-ground.js), by GROUND_TAGS
const GROUND = { quay: 'masonry', main: 'brick', square: 'brick', lane: 'earth', path: 'earth', boardwalk: 'wood', stair: 'brick', plinth: 'masonry', deck: 'wood', pile: 'spar:up', wall: 'masonry', ice: 'ice', bank: 'snow' };
const SNOWED = { lane: 'snow', path: 'snow' };
/** What a town's ground is made of, by its tag. */
export const groundMade = ({ palette }, tag) => made((palette === 'snow' && SNOWED[tag]) || GROUND[tag]);
/** On foot the ground's own shader draws it, all but how it takes the rain and, on a pond, the light: by its tag again. */
export const underfoot = (tag) => surfOf(tag === 'ice' ? 'glass' : 'drawn');
