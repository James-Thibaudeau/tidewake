// Boat part: a ship lying at a pier, seen from the shore (towns.js, while you walk). Her fittings are some twenty things of a few
// materials, each hanging and turning by itself: moored, they are drawn as three, as they stand and still moving as they move
// (joined.js). moor(true) as the town borrows her, moor(false) as it gives her back; painted or fitted out meanwhile, she is joined
// afresh (`remoor`, at the end of whatever changes her look).
//
// What stays as it is: what has a picture on it (deck, sails), what bends (sails, flags), what glows or is see-through, the hull's ink.
// What is joined isn't taken away or hidden: it is put in no layer, so that no camera draws it, and everything else goes on treating it as shown.
// Methods are mixed into Boat (see ../boat.js), so `this` is the boat.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';
import { Joined, joinedInk, JOINS } from '../joined.js';
import { thinInk } from './parts.js';

const painted = (side) => toonMaterial({ vertexColors: true, gradientMap: toonGradient(), side }, JOINS);
/** One of each for every ship: a part's own colour goes in its points. */
const KINDS = { one: painted(THREE.FrontSide), both: painted(THREE.DoubleSide), ink: joinedInk(thinInk.userData.width, thinInk.color) };

/**
 * Where a part goes in the shape. What is drawn is one run of it (joined.js), so what is likely to be out of a picture goes at its ends: from the pier that is
 * what stands at the bow and at the masthead, and in the sea's picture of her what hangs under the keel. What is always drawn comes together, before the rest.
 */
function place(o, model) {
  const { center, radius } = o.geometry.boundingSphere, at = model.worldToLocal(_v.copy(center).applyMatrix4(o.matrixWorld));
  if (!o.frustumCulled) return -1;
  return radius * o.matrixWorld.getMaxScaleOnAxis() > 2 ? 0 : at.y < -1 ? -2 : at.y > 5 ? 2 : at.z > 2.5 ? 1 : 0;
}
const _v = new THREE.Vector3();

export class BoatMoored {
  /** Draw her as she lies at a pier, or as she sails. */
  moor(on) {
    if (this.moored) {
      for (const m of this.moored.drawn) m.dispose();
      for (const o of this.moored.apart) o.layers.set(0);
      this.moored = null;
    }
    if (!on) return;
    const kinds = { one: [], both: [], ink: [] }, bends = new Set([this.sail, this.jib, this.topsail, ...this.flags.map((f) => f.mesh)]), drawn = [], apart = [];
    this.model.updateWorldMatrix(true, true);
    this.model.traverseVisible((o) => {
      const m = o.material, k = !o.isMesh || bends.has(o) ? null : m === thinInk ? 'ink' : m.isMeshToonMaterial && !m.transparent && !m.map ? (m.side === THREE.DoubleSide ? 'both' : 'one') : null;
      if (k && o.matrixWorld.determinant() > 0) kinds[k].push(o);
    });
    for (const [k, list] of Object.entries(kinds)) {
      if (list.length < 2) continue;
      for (const o of list) if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const at = new Map(list.map((o) => [o, place(o, this.model)]));
      list.sort((a, b) => at.get(a) - at.get(b));
      const M = new Joined(this.model, list.map((o) => ({ node: o, geo: o.geometry, color: o.material.color, still: !o.frustumCulled })), KINDS[k], k === 'ink');
      M.castShadow = list.some((o) => o.castShadow); M.receiveShadow = list.some((o) => o.receiveShadow); // (or she would throw none until fx.js next looks round)
      drawn.push(M);
      for (const o of list) { o.layers.disableAll(); apart.push(o); }
    }
    this.moored = { drawn, apart };
  }

  /** Her look has changed: if she is joined, join her as she is now. */
  remoor() { if (this.moored) this.moor(true); }
}
