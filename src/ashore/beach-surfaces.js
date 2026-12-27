// What one beach is made of: Thorn Cove's, the slice of 25.5 (docs/rendering-plan.md), so the surfaces can be judged on
// a finished place before every level gets them (25.6). Its level's shapes are told here what they are, by their paint
// (render/surfaces.js); every other island's say nothing and are drawn as they were. Nothing of the layout is read or moved.
import * as THREE from 'three';
import { surfOf } from '../render/surfaces.js';
import { longest, madeOf, nearestPaint, paintTable } from '../render/surface-geo.js';
import { PROPS } from '../props.js';

/** The islands whose level is dressed, by name. */
export const DRESSED = ['Thorn Cove'];

// the platforms, the stair, the stake and the rowboat, by the colours in pieces.js, tropical-art.js and rowboat-art.js
const PIECES = paintTable({
  stone: ['#8f877d', '#6f685f', '#9a938a', '#b8b1a6', '#8a8178', '#6a625a', '#a8a094', '#b39377', '#957659'],
  masonry: ['#ddd3bf', '#b4a88e', '#ebe2cf'],
  earth: ['#a39484', '#857766'],
  grass: ['#6cc24a', '#86ab55', '#78cf55', '#5fbd48'],
  leaf: ['#62b548', '#3f7d33', '#2c8a3c', '#72d35c'],
  bark: ['#9b7650', '#87653f', '#5e3e26'],
  wood: ['#b98a52', '#a8774a', '#c8945e', '#ddb177', '#d4ad74'],
  spar: ['#6e4a2b', '#7a5233', '#9a6a3c', '#6b4326', '#e6c891'],
  planed: ['#b4553a', '#3f8ea8', '#387f9a', '#f2e7c9'],
  rope: ['#d9c08a'],
  iron: ['#3b3f48'],
});
/** Say what a part is made of, by its first point's colour (a part is one paint, or two of one thing). */
export function dressPart(g) {
  const c = g.attributes.color;
  return madeOf(g, nearestPaint(PIECES, c.getX(0), c.getY(0), c.getZ(0)), longest(g));
}

// props: the paints of each thing on them, and the way the grain runs (0 x, 1 y, 2 z)
const THINGS = {
  palm: [{ bark: ['#9b7650', '#87653f', '#5a3f26', '#6b4a2a', '#7d5a32'], leaf: ['#2c8a3c', '#72d35c', '#48ac49'] }, 1],
  barrel: [{ wood: ['#a0703c'], iron: ['#4b3a2a'] }, 1],
  crate: [{ wood: ['#c29358', '#7a5a3a'] }, 0],
  rock: [{ stone: ['#8f8a84'] }, 0], pebble: [{ stone: ['#b3a996'] }, 0], darkRock: [{ stone: ['#4d4440'] }, 0],
  bush: [{ leaf: ['#5cbf50'] }, 0], berryBush: [{ leaf: ['#4fae4a', '#347f37', '#5fbd52'], plain: ['#d8344a', '#7a4fd0'] }, 0],
  fruitTree: [{ bark: ['#80603d'], leaf: ['#3f9a3a', '#5fbf4a', '#86d865'], plain: ['#e8473a', '#ff9a2e'] }, 1],
};
const dressed = {};
/** A prop's shape, told what it is made of (a copy, shared by the levels that ask). */
export function dressedProp(type) {
  if (!THINGS[type]) return PROPS[type];
  return dressed[type] ||= byPaint(PROPS[type].clone(), paintTable(THINGS[type][0]), THINGS[type][1]);
}

/** Every point of `geo` by its own colour. */
function byPaint(geo, table, axis) {
  const c = geo.attributes.color, out = new Float32Array(c.count);
  for (let i = 0; i < c.count; i++) out[i] = surfOf(nearestPaint(table, c.getX(i), c.getY(i), c.getZ(i)), axis);
  geo.setAttribute('aSurf', new THREE.BufferAttribute(out, 1));
  return geo;
}
/** The ground, by its palette (levelgen.js). Sand by the water is wet sand: the shader does that, along a line of its own. */
export const dressGround = (geo, pal) => byPaint(geo, paintTable({ sand: [pal.sand, pal.wet, pal.seabed], grass: [pal.grass, pal.grass2], stone: [pal.rock, pal.rock2] }), 0);
