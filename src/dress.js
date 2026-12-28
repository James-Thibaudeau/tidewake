// Tells painted shapes what they are made of (render/surfaces.js; docs/rendering-plan.md, 25.6d): the hand-built levels
// and the landmarks at sea. `dress` goes over a place's parts just before they are merged, by one of three rules:
//   a table   which of the place's colours are which surface, kept next to the colours: paints({ stone: [C.rock], … }).
//             A colour mixed of two, or lighter or darker by a little, goes by the nearest in the table
//   a name    the one surface all of it is
//   a rule    (i, x, y, z) => a surface's name, for a ground whose colours don't say what it is
// A part that says already what it is made of is left as it is, so one paint can be two things: madeOf(part(…), 'brass').
// One with a table of its own to go by carries it along (`userData.made`): shaded bark is no plank, however pale.
// Only the number is added: no shape or colour changes.
import * as THREE from 'three';
import { surfOf } from './render/surfaces.js';
import { longest, nearestPaint, paintTable } from './render/surface-geo.js';

/** A place's table: { surface: [its colours] }. */
export const paints = (rows) => ({ rows: paintTable(rows), known: new Map() });
/** The same table for the big faces of a place's rock: `cliff` where it says `stone`, whose cracks come round every few metres in a row. */
export const onCliffs = ({ rows }) => ({ rows: rows.map(([name, colors]) => [name === 'stone' ? 'cliff' : name, colors]), known: new Map() });

// courses of stones and rows of tiles lie level, and leaves hang, however the shape stands
const LEVEL = { masonry: 2, tile: 2, roof: 2, leaf: 1 };
const byte = (v) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255);
/** The surface whose paint is nearest to point i's, remembered by colour. */
function byPaint({ rows, known }, c, i) {
  const r = c.getX(i), g = c.getY(i), b = c.getZ(i), key = (byte(r) << 16) | (byte(g) << 8) | byte(b);
  let name = known.get(key);
  if (!name) known.set(key, (name = nearestPaint(rows, r, g, b)));
  return name;
}

/** Every point of every part says what it is made of. The grain runs the way a part is longest, or along `axis` (0 x, 1 y, 2 z). Gives the parts back, all alike, ready to merge. */
export function dress(parts, made, axis = null) {
  for (const g of parts) {
    if (g.attributes.aSurf) continue;
    const by = g.userData.made || made;
    const { position: p, color } = g.attributes, out = new Float32Array(p.count), along = axis ?? longest(g);
    for (let i = 0; i < p.count; i++) {
      const name = typeof by === 'string' ? by : typeof by === 'function' ? by(i, p.getX(i), p.getY(i), p.getZ(i)) : byPaint(by, color, i);
      out[i] = surfOf(name, LEVEL[name] ?? along);
    }
    g.setAttribute('aSurf', new THREE.BufferAttribute(out, 1));
  }
  return parts;
}
