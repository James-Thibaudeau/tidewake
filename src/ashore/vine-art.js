// How vines look (the rules are vines.js): a thick green creeper hung from
// whatever its level puts over the gap, a little crooked, with leaves down
// its upper half, a fat knot where you hang and a tuft below it. Each is a
// mesh of its own, turned about the place it hangs from as the rules say it
// swings; one that nobody is on stirs a little in the wind (`sway`: only the
// look). A vine with `art: false` is drawn by its level.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';

const STEM = '#4f7d3a', DARK = '#3d6330', LEAF = '#6fa64a', PALE = '#8fbf5c', KNOT = '#7a6a3a';

/**
 * A vine's parts in its own space: hung from the origin, down -y, swinging
 * along x. Nothing random: where its kinks and leaves go comes from its length.
 */
export function vineParts(v) {
  const P = [], n = Math.max(4, Math.round(v.len / 0.9)), seg = v.len / n;
  const kink = (i) => (i === 0 || i === n ? 0 : Math.sin(i * 2.4 + v.len) * 0.035);
  for (let i = 0; i < n; i++) {
    const x0 = kink(i), x1 = kink(i + 1), y0 = -i * seg, y1 = -(i + 1) * seg, r = 0.05 - 0.012 * (i / n);
    P.push(part(new THREE.CylinderGeometry(r, r * 0.92, Math.hypot(seg, x1 - x0) + 0.03, 6), i % 2 ? DARK : STEM, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rz: Math.atan2(x1 - x0, seg) }));
  }
  // leaves, in pairs, down to just above where hands go
  for (let y = 0.5, k = 0; y < v.grip - 0.7; y += 0.62, k++) {
    const s = k % 2 ? 1 : -1, x = kink(Math.round(y / seg));
    P.push(part(new THREE.SphereGeometry(0.13, 6, 4), k % 3 ? LEAF : PALE, { x: x + s * 0.02, y: -y, z: s * 0.13, sx: 0.55, sy: 0.16, sz: 1, rx: s * 0.5, ry: k * 0.9 }));
    P.push(part(new THREE.SphereGeometry(0.1, 6, 4), k % 3 ? PALE : LEAF, { x: x - s * 0.1, y: -y - 0.2, z: -s * 0.05, sx: 1, sy: 0.16, sz: 0.55, rz: -s * 0.5, ry: k * 0.9 }));
  }
  // the knot you hang from, and the tuft under it
  P.push(part(new THREE.SphereGeometry(0.1, 8, 6), KNOT, { y: -v.grip - 0.02, sy: 0.8 }));
  P.push(part(new THREE.ConeGeometry(0.07, 0.3, 6), LEAF, { y: -v.len - 0.1, rx: Math.PI }));
  return P;
}

/**
 * Every vine of a level, drawn: { group, update(dt, t, vines, held), dispose() }.
 * `vines`: the rules' own (a Vines), whose states say how far out each is;
 * `held`: ctl.vine, for the one someone is on (drawn between its steps).
 */
const POST = '#6e4622', BEAM = '#8a5a2b', _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _q = new THREE.Quaternion();

/**
 * The timber frames a generated level hangs its vines from (plans/coast-vines.js:
 * `level.frames`, each a timber { a: [x, y, z], b, t: half its thickness }): square
 * timbers from end to end, for the level's own mesh (levelgen.js). Posts darker, beams lighter.
 */
export function timberParts(list) {
  return (list || []).map(({ a, b, t }) => {
    _dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = _dir.length(), g = new THREE.BoxGeometry(2 * t, L, 2 * t);
    g.applyQuaternion(_q.setFromUnitVectors(_up, _dir.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return part(g, Math.abs(_dir.y) > 0.7 ? POST : BEAM);
  });
}

export function buildVines(list) {
  const group = new THREE.Group();
  group.name = 'vines';
  const own = [], hung = [];
  for (const v of list || []) {
    if (v.art === false) continue;
    const parts = vineParts(v), geo = merge(parts);
    for (const p of parts) p.dispose();
    own.push(geo);
    // (turned so its own x is the way it swings)
    const hang = new THREE.Group(), swing = new THREE.Group();
    hang.position.set(v.x, v.y, v.z);
    hang.rotation.y = Math.atan2(-v.dz, v.dx);
    swing.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
    hang.add(swing);
    group.add(hang);
    hung.push({ v, swing, calm: 1 });
  }
  return {
    group,
    update(dt, t, vines, held = null) {
      for (const h of hung) {
        const st = vines?.get(h.v.id), on = held?.v === h.v, still = !on && !(st?.a || st?.w);
        h.calm += ((still ? 1 : 0) - h.calm) * (1 - Math.exp(-3 * dt));
        const a = on ? held.a : st?.a || 0;
        h.swing.rotation.z = a + Math.sin(t * 0.9 + h.v.x * 0.7) * (h.v.sway || 0) * h.calm;
        h.swing.rotation.x = Math.sin(t * 0.7 + h.v.z) * (h.v.sway || 0) * 0.5 * h.calm;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
    },
  };
}
