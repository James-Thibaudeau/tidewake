// Telling a shape what it is made of: `aSurf`, a number a point (surfaces.js), on a geometry.
import * as THREE from 'three';
import { surfOf } from './surfaces.js';

const _box = new THREE.Box3(), _v = new THREE.Vector3();
/** The way a shape is longest, 0 x, 1 y, 2 z: the way its grain runs, unless it is told otherwise. */
export function longest(geo) {
  _box.setFromBufferAttribute(geo.attributes.position).getSize(_v);
  return _v.y >= _v.x && _v.y >= _v.z ? 1 : _v.z > _v.x ? 2 : 0;
}

/** All of `geo` is made of `name`, its grain along `axis`. Gives it back. */
export function madeOf(geo, name, axis = longest(geo)) {
  geo.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(surfOf(name, axis)), 1));
  return geo;
}

/** Before parts are merged: if any of them says what it is made of, the rest say they are plain (a merge wants the same of every part). */
export function evenSurfaces(parts) {
  if (parts.some((g) => g.attributes.aSurf)) for (const g of parts) if (!g.attributes.aSurf) madeOf(g, 'plain', 0);
  return parts;
}

/** The name in `table` ([name, …colours]) whose colour is nearest to (r, g, b), linear. For shapes that say what they are only by their paint. */
export function nearestPaint(table, r, g, b) {
  let best = 'plain', d = Infinity;
  for (const [name, colors] of table) for (const c of colors) {
    const e = (Math.sqrt(c.r) - Math.sqrt(r)) ** 2 + (Math.sqrt(c.g) - Math.sqrt(g)) ** 2 + (Math.sqrt(c.b) - Math.sqrt(b)) ** 2;
    if (e < d) { d = e; best = name; }
  }
  return best;
}
export const paintTable = (rows) => Object.entries(rows).map(([name, hexes]) => [name, hexes.map((h) => new THREE.Color(h))]);
