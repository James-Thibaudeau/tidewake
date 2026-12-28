// How ladders look (the rules are ladders.js). Each kind is its own: wooden
// rails and rungs; iron rungs bolted into the face, with a hoop to hold at
// the head (frosted on a cold island: `frost`); a rope ladder hung from two
// pegs, which sways a little until someone is on it (only the look: the
// climb is the same). Wood and iron are merged into one mesh for the whole
// level; each rope ladder is its own, so it can sway. A ladder with
// `art: false` is drawn by its level.
import * as THREE from 'three';
import { landPart as part, merge, propMaterial, thinOutline } from '../props.js';
import { ASHORE } from '../config.js';
import { LADDER_STAND } from './ladders.js';

const WOOD = '#8a5a2b', RAIL = '#6e4622', IRON = '#4b535d', ROPE = '#bfa468', FROST = '#eef6fb';

/**
 * A ladder's parts in its own space: the foot at the origin, x across it,
 * y up, z out from the wall. The rungs are where hands and feet go
 * (explorer-ladder.js): every ASHORE.ladder.rung up from the foot,
 * LADDER_STAND off the wall.
 */
export function ladderParts(l) {
  const H = l.y1 - l.y0, w = l.w, R = ASHORE.ladder.rung, S = LADDER_STAND, P = [];
  const bar = (len, r, colour, t) => part(new THREE.CylinderGeometry(r, r, len, 6), colour, t);
  const boxAt = (sx, sy, sz, colour, t) => part(new THREE.BoxGeometry(sx, sy, sz), colour, t);
  if (l.kind === 'iron') {
    for (let k = 1; k * R < H - 0.05; k++) {
      P.push(bar(w, 0.024, IRON, { y: k * R, z: S, rz: Math.PI / 2 }));
      for (const s of [-1, 1]) P.push(boxAt(0.04, 0.04, S + 0.03, IRON, { x: s * w / 2, y: k * R, z: S / 2 }));
      if (l.frost) P.push(boxAt(w * 0.86, 0.022, 0.06, FROST, { y: k * R + 0.026, z: S }));
    }
    // a hoop each side at the head: up from the face, over, and down onto the ledge
    for (const s of [-1, 1]) {
      P.push(boxAt(0.045, 1.2, 0.045, IRON, { x: s * w / 2, y: H + 0.3, z: S }));
      P.push(boxAt(0.045, 0.045, S + 0.4, IRON, { x: s * w / 2, y: H + 0.9, z: (S - 0.4) / 2 }));
      P.push(boxAt(0.045, 0.9, 0.045, IRON, { x: s * w / 2, y: H + 0.45, z: -0.4 }));
    }
  } else if (l.kind === 'rope') {
    for (let k = 1; k * R < H - 0.05; k++) P.push(bar(w + 0.14, 0.03, k % 2 ? WOOD : RAIL, { y: k * R, z: S, rz: Math.PI / 2 }));
    for (const s of [-1, 1]) {
      P.push(bar(H + 0.1, 0.022, ROPE, { x: s * w / 2, y: H / 2 + 0.05, z: S }));
      // over the edge to a peg on the ledge
      P.push(boxAt(0.04, 0.04, S + 0.3, ROPE, { x: s * w / 2, y: H + 0.04, z: (S - 0.3) / 2 }));
      P.push(bar(0.34, 0.035, RAIL, { x: s * w / 2, y: H + 0.15, z: -0.3 }));
    }
  } else {
    for (let k = 1; k * R < H + 0.7; k++) P.push(bar(w, 0.027, WOOD, { y: k * R, z: S, rz: Math.PI / 2 }));
    for (const s of [-1, 1]) {
      // the rails stand on above the head: something to hold as you step over
      P.push(boxAt(0.07, H + 1.0, 0.06, RAIL, { x: s * w / 2, y: (H + 1.0) / 2, z: S }));
      for (const y of [0.5, H - 0.12]) P.push(boxAt(0.05, 0.05, S + 0.03, RAIL, { x: s * w / 2, y, z: S / 2 }));
    }
  }
  return P;
}

/** One ladder as a single geometry in its own space (ladderParts, merged). `lift`: moved up by this much. */
export function ladderGeometry(l, lift = 0) {
  const parts = ladderParts(l), g = merge(parts);
  for (const p of parts) p.dispose();
  if (lift) g.translate(0, lift, 0);
  return g;
}

/**
 * Every ladder of a level, drawn: { group, update(dt, t, held), dispose() }.
 * `held`: the ladder someone is on (a rope ladder hangs still under them).
 */
export function buildLadders(list) {
  const group = new THREE.Group();
  group.name = 'ladders';
  const own = [], fixed = [], ropes = [];
  for (const l of list || []) {
    if (l.art === false) continue;
    if (l.kind === 'rope') {
      // hung from its head, so that is what it swings about
      const geo = ladderGeometry(l, l.y0 - l.y1), hang = new THREE.Group(), swing = new THREE.Group();
      own.push(geo);
      swing.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
      hang.position.set(l.x, l.y1, l.z);
      hang.rotation.y = l.rot;
      hang.add(swing);
      group.add(hang);
      ropes.push({ l, swing, calm: 1 });
    } else {
      const geo = ladderGeometry(l);
      geo.rotateY(l.rot);
      geo.translate(l.x, l.y0, l.z);
      fixed.push(geo);
    }
  }
  if (fixed.length) {
    const geo = merge(fixed);
    for (const g of fixed) g.dispose();
    own.push(geo);
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = 'ladders:fixed';
    group.add(mesh, new THREE.Mesh(geo, thinOutline));
  }
  return {
    group,
    update(dt, t, held = null) {
      for (const r of ropes) {
        r.calm += ((held === r.l ? 0 : 1) - r.calm) * (1 - Math.exp(-4 * dt));
        r.swing.rotation.z = Math.sin(t * 1.1 + r.l.x) * 0.012 * r.calm;
        r.swing.rotation.x = Math.sin(t * 0.8 + r.l.z) * 0.006 * r.calm;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
    },
  };
}
