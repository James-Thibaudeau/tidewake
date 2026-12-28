// How boulders look (the rules are boulders.js). The groove is drawn where
// the boulder can be pushed: a worn strip with a kerb each side, so you can
// see where it will go before you touch it. Its end is marked: a ring of
// flags at the foot of the wall a step serves, a pair of kerb stones where a
// groove runs off the edge of a gap. Each kind is its own: a lumpy grey stone
// with a flat top; a six-sided block of basalt, which glows for a few seconds
// after it settles in lava; a block of ice with a cap of frost, on a pale
// groove. Each boulder is its own mesh (it moves); every groove of a level is
// one. A boulder rocks a little as it is pushed. One with `art: false` is
// drawn by its level.
import * as THREE from 'three';
import { landPart as part, merge, jitter, propMaterial, thinOutline } from '../props.js';
import { grooveAt, pushEnd } from './boulders.js';

const LOOK = {
  stone: { rock: '#8f8a80', cap: '#aaa598', root: '#6f6b63', groove: '#75654c', kerb: '#a3987f', seat: '#c9c2ad' },
  basalt: { rock: '#3f3c44', cap: '#57535c', root: '#2c2a30', groove: '#4d443c', kerb: '#766a5c', seat: '#8f867c' },
  ice: { rock: '#a5d8ee', cap: '#f4fbfe', root: '#86c3de', groove: '#d3ebf6', kerb: '#f0f8fc', seat: '#ffffff' },
};
const ROOT = 1.6; // how far below its foot a boulder is drawn: in the ground until it sinks into a gap

/**
 * One boulder in its own space: its foot's middle at the origin, y up. It
 * fills the cylinder the rules give it (radius b.r, b.top tall), near enough.
 */
export function boulderGeometry(b) {
  const C = LOOK[b.kind] || LOOK.stone, r = b.r, top = b.top, P = [];
  if (b.kind === 'basalt') {
    P.push(part(new THREE.CylinderGeometry(r * 0.97, r, top, 6), C.rock, { y: top / 2 }));
    P.push(part(new THREE.CylinderGeometry(r * 0.8, r * 0.86, 0.05, 6), C.cap, { y: top + 0.012 }));
  } else if (b.kind === 'ice') {
    P.push(part(new THREE.CylinderGeometry(r * 0.94, r, top, 8), C.rock, { y: top / 2, ry: Math.PI / 8 }));
    P.push(part(new THREE.CylinderGeometry(r * 0.86, r * 0.97, 0.09, 8), C.cap, { y: top + 0.02, ry: Math.PI / 8 }));
  } else {
    // a ball of rock, squashed: flat on top and underneath, lumpy in between
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = Math.max(0, Math.min(1, p.getY(i) * 0.68 + 0.5)), k = r * (0.9 + 0.12 * Math.sin(y * Math.PI));
      p.setXYZ(i, p.getX(i) * k, y * top, p.getZ(i) * k);
    }
    P.push(part(jitter(g, r * 0.07, 3 + b.r * 10), C.rock));
    P.push(part(new THREE.CylinderGeometry(r * 0.6, r * 0.7, 0.05, 9), C.cap, { y: top + 0.01 }));
  }
  P.push(part(new THREE.CylinderGeometry(r * 0.86, r * 0.7, ROOT, 7), C.root, { y: -ROOT / 2 }));
  const geo = merge(P);
  for (const g of P) g.dispose();
  return geo;
}

/** A boulder's groove and the mark at its end, as parts in level space. */
export function grooveParts(b, G) {
  const C = LOOK[b.kind] || LOOK.stone, P = [], w = b.r * 1.3, end = pushEnd(b, G), y = b.y, c = {};
  const disc = (s, rad, colour, h) => { grooveAt(G, s, c); P.push(part(new THREE.CylinderGeometry(rad, rad, h, 14), colour, { x: c.x, y: y + h / 2, z: c.z })); };
  for (const g of G.segs) {
    const len = Math.min(g.len, end - g.from);
    if (len <= 0) continue;
    const mx = g.x + g.dx * len / 2, mz = g.z + g.dz * len / 2, ry = -Math.atan2(g.dz, g.dx);
    P.push(part(new THREE.BoxGeometry(len, 0.03, w), C.groove, { x: mx, y: y + 0.015, z: mz, ry }));
    for (const s of [-1, 1]) P.push(part(new THREE.BoxGeometry(len, 0.07, 0.09), C.kerb, { x: mx - g.dz * s * (w / 2 + 0.045), y: y + 0.035, z: mz + g.dx * s * (w / 2 + 0.045), ry }));
    disc(g.from, w / 2 + 0.09, C.kerb, 0.07);
    disc(g.from, w / 2, C.groove, 0.075);
  }
  if (b.edge != null) {
    // a kerb stone each side of where it goes over
    const g = G.segs[G.segs.length - 1];
    grooveAt(G, end - 0.2, c);
    for (const s of [-1, 1]) P.push(part(new THREE.BoxGeometry(0.42, 0.34, 0.3), C.seat, { x: c.x - g.dz * s * (w / 2 + 0.24), y: y + 0.17, z: c.z + g.dx * s * (w / 2 + 0.24), ry: -Math.atan2(g.dz, g.dx) }));
  } else {
    // the seat: a ring of flags it fits
    disc(G.len, b.r + 0.16, C.seat, 0.05);
    disc(G.len, b.r * 0.72, C.groove, 0.056);
  }
  return P;
}

/**
 * Every boulder of a level, drawn: { group, update(dt, t), dispose() }.
 * `boulders`: the level's Boulders (boulders.js), whose state it follows.
 */
export function buildBoulders(boulders) {
  const group = new THREE.Group();
  group.name = 'boulders';
  const own = [], mats = [], rocks = [], grooves = [];
  for (const st of boulders.list) {
    const b = st.b;
    if (b.art === false) continue;
    grooves.push(...grooveParts(b, st.G));
    const geo = boulderGeometry(b), body = new THREE.Group();
    own.push(geo);
    body.name = 'boulder:' + b.id;
    body.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
    let glow = null;
    if (b.kind === 'basalt') {
      // the heat it comes out of the lava with: a skin that fades
      const mat = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0, depthWrite: false });
      const skin = new THREE.CylinderGeometry(b.r * 0.99, b.r * 1.02, b.top * 0.8, 6);
      skin.translate(0, b.top * 0.4, 0);
      own.push(skin); mats.push(mat);
      glow = new THREE.Mesh(skin, mat);
      glow.visible = false;
      body.add(glow);
    }
    group.add(body);
    rocks.push({ st, body, glow, wob: 0, axis: new THREE.Vector3(1, 0, 0) });
  }
  if (grooves.length) {
    const geo = merge(grooves);
    for (const g of grooves) g.dispose();
    own.push(geo);
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = 'boulders:grooves';
    group.add(mesh);
  }
  const place = (R, dt) => {
    const st = R.st;
    R.body.position.set(st.x, st.y, st.z);
    // rocking from side to side as it grinds along, still when it stops
    R.wob += ((st.moved > 0 ? 1 : 0) - R.wob) * (1 - Math.exp(-10 * dt));
    R.axis.set(st.dz, 0, -st.dx);
    R.body.quaternion.setFromAxisAngle(R.axis, Math.sin(st.roll * 5) * 0.045 * R.wob);
    if (R.glow) { R.glow.visible = st.heat > 0.01; R.glow.material.opacity = 0.75 * st.heat * st.heat; }
  };
  for (const R of rocks) place(R, 1);
  return {
    group,
    update(dt) { for (const R of rocks) place(R, dt); },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
