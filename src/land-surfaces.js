// What the land is made of (render/surfaces.js; Phase 25.6b; pure): every colour the shared props, the generated islands'
// pieces and the set pieces are painted in, and the surface it stands for. `landPart` in props.js is `part` with this table
// behind it: a shape says what it is made of by the paint it is given, at sea and ashore alike. A new colour in a file that uses it
// goes in here: the `render` check asks. The same paint on two things (gold on a chest, a yellow petal) is told apart where it
// is used, by `surf`. The ship has a table of its own (boat/made-of.js).
import { surfOf } from './render/surfaces.js';

export const LAND = {
  // ---- props.js, ashore/pieces.js and the biomes' pieces (tropical-, cold-, volcanic-art.js), rowboat, ladders, vines, boulders
  stone: [
    '#b3a996', '#8f8a84', '#4d4440', '#c9d3dc', '#8a8178', '#9a938a', '#8a837b', '#7f786f',                 // pebbles, rocks, stacks, arches, cairns
    '#8f877d', '#6f685f', '#b8b1a6', '#7d766d', '#6a625a', '#a8a094', '#8d8880', '#716b63', '#8a8277',
    '#c9a283', '#9a7a62', '#dcc3a4', '#8a6c55', '#6f5a48',                                                  // coral rock
    '#8d97a3', '#687482', '#a4adb8',                                                                        // under snow
    '#5a5254', '#3d3537', '#7b7072', '#6c6163', '#5f4a43', '#3d2c28', '#7a6158', '#9a918b', '#837a74',      // basalt, cinders, a vent's cone
    '#5f5759', '#3b3335', '#766b6d', '#6a5f61', '#4a4244', '#3a3234',
    '#8f8a80', '#aaa598', '#6f6b63', '#a3987f', '#c9c2ad', '#3f3c44', '#57535c', '#2c2a30', '#766a5c', '#8f867c', // boulders and their grooves' kerbs
    '#8e867a', '#9a958c', '#77726a', '#6f6a66', '#55504d', '#4d4648', '#3a3436', '#635a5c', '#8b867c', '#69645c', // the set pieces'
  ],
  masonry: ['#ddd3bc', '#cfc4aa', '#cfc6b4', '#ddd3bf', '#b4a88e', '#ebe2cf'],
  earth: ['#a39484', '#857766', '#75654c', '#4d443c', '#5a4230', '#e6cf52', '#b9a038'],                     // (the last two are a vent's sulphur)
  sand: ['#f0dcae', '#d9bd86'],
  // turf and moss; and foliage in clumps and cones: `leaf` has a shine, and on a ball the size of a tree's crown it lands as one pale disc
  grass: [
    '#6cc24a', '#7aa95c', '#86ab55', '#7fae5a', '#6fae55', '#8a9150', '#7ea35a',
    '#3a8f38', '#55b546', '#7fd35f', '#3f9a3a', '#5fbf4a', '#86d865', '#4caf50',
    '#b06a1c', '#dc9a2c', '#f4c64a', '#9a2a20', '#c9452c', '#ec7442',                                       // (in autumn)
    '#a3d860', '#6fb54a', '#b4e070', '#79bd50', '#94cf58', '#64a843', '#3f7d5a', '#2b5c44', '#2f8a4c', '#1f6a3a',
    '#5cbf50', '#3d9440', '#6fcd5a', '#45a044', '#4fae48', '#3a8a3a', '#4fae4a', '#347f37', '#5fbd52', '#3d8f3c',
    '#4fb44a', '#5fca55', '#3f9a3e', '#58c04f', '#62b548', '#3f7d33',
  ],
  leaf: ['#2c8a3c', '#72d35c', '#6cbf4a', '#3f8a35', '#86d35f', '#4f9a52', '#6fa64a', '#8fbf5c', '#5f9a4a', '#6fae4c', '#4c8a3c'], // single leaves, fronds and pads
  bark: [
    '#9b7650', '#87653f', '#5a3f26', '#6b4a2a', '#7d5a32', '#5e4030', '#80603d', '#efeae0', '#3b3633', '#6e4f33', '#7d6a5a', '#6d5b4c', '#3b2614',
    '#7a5233', '#5e3e26', '#553b25', '#4f7d3a', '#3d6330', '#7a6a3a', '#67503a', '#7a5d40', '#856846', '#715640', '#3d3328', '#6a4a32', '#6b4a3a',
    '#7a5a42', '#5a4030', '#d0a95a', '#a37c3a',                                                             // (the last two are thatch: straw, laid down the slope)
  ],
  wood: [
    '#a07040', '#a0703c', '#c29358', '#8b5a2b', '#9b6a33', '#6e4a24', '#b98a52', '#a8774a', '#d4ad74', '#c49a62', '#ad8350', '#b98a56', '#a87a48',
    '#c8945e', '#ddb177', '#c2a274', '#4e3b2a', '#8b6440', '#6a4a2e', '#a9784a', '#7d6552', '#574538', '#d9ab6a', '#b9874a', '#c8985a',
  ],
  spar: ['#5b3c22', '#6e4a2b', '#8a5a2b', '#6e4622', '#9a6a3c', '#6b4326', '#e6c891', '#7a5a3a', '#b9a78c', '#8f7d64'],
  planed: ['#5a3b25', '#b4553a', '#f2e7c9', '#3f8ea8', '#387f9a', '#6a4a30', '#c4513e', '#9a3a2c', '#c9473a', '#f0e6d0', '#3f6f9f'],
  rope: ['#d9c08a', '#b59a63', '#bfa468', '#c9ad72', '#cdb68a', '#b98a4e', '#8a6234', '#e3c474'],           // (and a basket, and a straw hat: woven)
  sailcloth: ['#e3d3ad', '#cdb98c', '#f3ead6'],
  cloth: ['#c8322b', '#d8433a', '#c8503f', '#a83c30', '#d65a45', '#f1e3c2', '#a8926a', '#5f7fa8', '#d2483a', '#2f62a0', '#f0c23c'],
  snow: ['#f4f8ff', '#cfdcec', '#b9cbe2', '#eef6fb', '#f4fbfe', '#d3ebf6', '#f0f8fc', '#ffffff', '#f3fbff'],
  ice: ['#c4e9f6', '#78b9d8', '#ecfaff', '#9ad1ea', '#a5d8ee', '#86c3de', '#cfeaf4', '#93c4dc'],
  plaster: ['#ead7b0', '#f4efe6', '#d64a3a', '#efe6d2', '#cdbfa2', '#e9e2d4', '#c9bfae', '#efe6cf', '#cdbf9d', '#e8cdd6', '#a77f95'], // whitewash; and bone and shell, as smooth
  tile: ['#c2573f', '#8a4a32', '#6a3826', '#6b5a4a', '#3f8f86', '#2f6f69', '#5b6673', '#444d58'],           // tiles, shingles and slates
  brass: ['#ffd54a', '#d9b44a', '#b8873a', '#8a5f22', '#e2b04a', '#b07f2c'],
  iron: ['#4b3a2a', '#3b3b4a', '#4b535d', '#3b3f48', '#43474f', '#2f3239'],
  glass: ['#7fc8ff', '#3a3a48', '#fbf3ee'],                                                                  // (the last is the clam's pearl)
  // what is lit by itself, water and foam (they have looks of their own), what is alive, and what is too small to be anything
  plain: [
    '#ffe9a8', '#ffd98a', '#ff8a2e', '#ffd25a', '#4fc6c4', '#9be8df', '#bff0ea', '#7fd3d6', '#5bb8c4', '#f2fbfb', '#a9e0e6', '#f4f6f8',
    '#f0884a', '#f27fa5', '#f4e6cf', '#6fbfb4', '#6f8f4a', '#4d6a34', '#a7b56e', '#fbf6ea', '#e9c9a6', '#5f8fb0', '#466f8d', '#c98a3c',
    '#e8473a', '#ff9a2e', '#d8344a', '#7a4fd0', '#ff6f91', '#b388ff', '#8a8a8a', '#f2d65a',
    '#4a3423', '#1b2233', '#1d1718', '#2a2c33', '#f08a3c', '#0f1013', '#5a4e40', '#2c2622', '#fbf3dc', '#e6d6ae',
  ],
};
const BY_COLOR = new Map(Object.entries(LAND).flatMap(([name, list]) => list.map((c) => [c, name])));

// What is laid in level rows, or lies flat, goes by the world and not by the shape: along z the rows are level on every upright
// side (the shader turns to x where z points out of it) and blades stand up, and leaves hang. Everything else runs the way its shape is longest.
const LAID = { masonry: 2, tile: 2, grass: 2, leaf: 1, sand: 0, earth: 0, ash: 0, snow: 0 };

/** What a shape painted `color` is made of, as [surface, the way its grain runs (none: the way it is longest)], or null for a colour nobody knows. `t.surf` names the surface where the paint says the wrong one, `t.along` the way. */
export function landSurface(color, t = {}) {
  const name = t.surf || BY_COLOR.get(color);
  return name ? [name, t.along ?? LAID[name]] : null;
}

// A level's ground, by the names its palette gives its paints (levelgen.js). The same name can be another thing on another
// biome: a volcano's "grass" is cinders, as its sand is, the cold's "scree" drifts of snow.
const GROUND = {
  sand: 'sand', wet: 'sand', seabed: 'sand', grass: 'grass', grass2: 'grass', patch: 'grass', scree: 'earth', ember: 'ash',
  rock: 'cliff', rock2: 'cliff', wall: 'masonry', snow: 'snow', snow2: 'snow', snowShade: 'snow',
};
const GROUND_BY_LOOK = { volcanic: { sand: 'ash', wet: 'ash', seabed: 'ash', grass: 'ash', grass2: 'ash', patch: 'ash', scree: 'ash' }, cold: { scree: 'snow' } };
const numberOf = (name) => surfOf(name, name === 'masonry' ? LAID.masonry : 0);
/** What each paint of the ground is made of on an island that looks like `look`, as the number a point carries. (Sand by the sea is wet sand: the shader does that, along a line of its own.) */
export const groundKinds = (look) => Object.fromEntries(Object.entries({ ...GROUND, ...GROUND_BY_LOOK[look] }).map(([paint, name]) => [paint, numberOf(name)]));
/** The same for an island at sea, by the number world.js gives each kind of ground (`aMat`: sand, grass, rock, snow, lava). `volcanic`: its sand is black; `ashen`: under the mountain's ash. */
export const seaGroundKinds = ({ volcanic, ashen } = {}) => [volcanic ? 'ash' : 'sand', ashen ? 'ash' : 'grass', 'cliff', 'snow', 'plain'].map(numberOf);
