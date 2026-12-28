// What lives at a dive site, as you see it (Phase 23.5). Where each is put is
// dive-life.js (level.life), what it does dive-creatures.js, whose state is read
// here each frame (the game's, passed in; with none, as in the gallery, they
// keep their own company). Everything is drawn in the water's own materials
// (dive-water.js), so the fog and the net of light fall on it as on the site.
//   shoal      silver fish on rounds of their own, pushed aside round you
//   ray        flat on the sand; wings beating on its round
//   octopus    on its rock, the rock's colour, then red, then away head first
//   seahorses  in their weed, turning away as you come close
//   clam       its top shell on a hinge
//   turtle     under a ledge on two stones; one eye opens
//   seal       swims where the rules put it, rolling when it shows off
//   eye        down a crack: lids that open, a slit that follows you
//   jelly      a bell that beats, trailing arms
//   moray      a rock with a hole; out it comes, jaws open
//   overhead   a whale, dolphins or turtles as dark shapes under the sea's top
import * as THREE from 'three';
import { merge, thinOutline, jitter } from '../props.js';
import { TAU, clamp, mulberry32 } from '../util.js';
import { KIND } from './dive-water.js';
import { solid, soft, kelpParts } from './dive-kit.js';
import { made } from '../made.js';
import { DiveLife } from './dive-creatures.js';
import { buildWatcher } from './deep-art.js';

const lump = (r, seed, d = 1) => jitter(new THREE.IcosahedronGeometry(r, d), r * 0.16, seed);
const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
// a jellyfish's colours, by the site: [bell, arms]
const JELLY = { reef: ['#f7a8cf', '#ffd9ec'], kelp: ['#c9a8f0', '#e6d6ff'], wreck: ['#f3c58a', '#ffe9c8'], ice: ['#a8dff5', '#e6f8ff'] };
const ROCK = '#7d8288', OCTO = '#e0603f';

/** A flat fin through `pts` ([y, z] each, in the fish's own middle plane), seen from both sides. */
function fin(pts) {
  const g = new THREE.BufferGeometry(), v = [];
  for (let i = 1; i + 1 < pts.length; i++) for (const tri of [[pts[0], pts[i], pts[i + 1]], [pts[0], pts[i + 1], pts[i]]]) for (const [y, z] of tri) v.push(0, y, z);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** One silver fish 0.34 m long, its nose to +z: deep and narrow, dark along the back, tapering to a forked tail, an eye each side. */
function fishParts(low) {
  const body = new THREE.SphereGeometry(1, low ? 6 : 8, low ? 4 : 5).rotateX(Math.PI / 2), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = 1 - 0.5 * Math.max(0, -z) - 0.12 * Math.max(0, z); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  body.computeVertexNormals();
  // (silver throws back the light from above: its sides are lit as if they leaned up to it)
  const n = body.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.y += 0.75; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const back = made('hide', '#5b8ba8'), silver = '#ffffff', web = '#b4cddb';
  return [
    solid(body, back, { sx: 0.034, sy: 0.066, sz: 0.135, c2: silver, split: 0.78, soft: 0.1 }),
    solid(fin([[0, -0.11], [0.082, -0.205], [0.012, -0.165]]), web), solid(fin([[0, -0.11], [-0.012, -0.165], [-0.082, -0.205]]), web), solid(fin([[0, -0.11], [0.012, -0.165], [-0.012, -0.165]]), web),
    solid(fin([[0.055, 0.045], [0.1, -0.03], [0.045, -0.055]]), back), solid(fin([[-0.05, -0.005], [-0.085, -0.055], [-0.036, -0.07]]), web),
    ...[1, -1].map((s) => solid(new THREE.CircleGeometry(0.013, 6), '#10161f', { x: s * 0.0285, y: 0.012, z: 0.078, ry: s * (Math.PI / 2 - 0.22) })),
  ];
}

/**
 * Site L's creatures (L.life), drawn in `water`'s materials. opts: { low }.
 * Returns { group, update(dt, t, life, ctx), life, counts, dispose() }: `life`
 * is the site's own DiveLife, stepped when the game gives none.
 */
export function buildDiveLife(L, water, opts = {}) {
  const low = !!opts.low, life = L.life || { list: [], jellies: [], morays: [], solids: [] };
  const group = new THREE.Group(), own = [], mats = [];
  group.name = 'dive:life';
  const rng = mulberry32(((L.site.seed >>> 0) ^ 0x1f3a9) >>> 0);
  const solidMat = water.solid(), softMat = water.soft();
  const keep = (g) => { own.push(g); return g; };
  const mat = (m) => { mats.push(m); return m; };
  const geo = (parts) => { const g = keep(merge(parts)); for (const q of parts) q.dispose(); return g; };
  /** A group holding `parts` as one inked mesh (in `m`, or the water's solid look). */
  const inked = (parts, m = solidMat, ink = true) => {
    const g = geo(parts), o = new THREE.Group();
    o.add(new THREE.Mesh(g, m));
    if (ink) o.add(new THREE.Mesh(g, thinOutline));
    return o;
  };
  const put = (o, parent = group) => { parent.add(o); return o; };
  const still = [], sway = []; // what never moves: one mesh of each

  // ------------------------------------------------------------------ the eight
  const cards = {};
  for (const c of life.list) {
    const K = (cards[c.kind] = { c });
    if (c.kind === 'shoal') {
      const n = low ? 34 : 70;
      K.mesh = put(new THREE.InstancedMesh(geo(fishParts(low)), solidMat, n));
      K.mesh.frustumCulled = false;
      K.mesh.userData.noCast = true;
      K.fish = Array.from({ length: n }, (_, i) => ({ a: rng() * TAU, r: 0.25 + Math.sqrt(rng()) * 0.75, h: (rng() - 0.5) * 1.5, w: (0.5 + rng() * 0.5) * (i % 5 ? 1 : -1), ph: rng() * TAU }));
    } else if (c.kind === 'ray') {
      const top = made('hide', '#9a8763'), under = '#e8dfc8';
      K.root = put(new THREE.Group());
      K.root.add(inked([
        solid(ball(0.5, 10, 6), top, { sx: 0.62, sy: 0.13, sz: 1, c2: under, split: 0.4 }),
        solid(new THREE.CylinderGeometry(0.012, 0.035, 1.1, 5), '#6b5b44', { z: -0.95, rx: Math.PI / 2 }),
        solid(ball(0.035, 6, 4), '#141c28', { x: 0.13, y: 0.06, z: 0.3 }), solid(ball(0.035, 6, 4), '#141c28', { x: -0.13, y: 0.06, z: 0.3 }),
      ]));
      // (a wing: a flat triangle out from the shoulder, its tip swept back)
      K.wings = [1, -1].map((s) => {
        const w = put(inked([solid(new THREE.ConeGeometry(0.42, 0.8, 4), top, { x: s * 0.4, rz: -s * Math.PI / 2 })]), K.root);
        w.children.forEach((m) => m.scale.set(1, 0.1, 1));
        w.position.set(s * 0.22, 0, 0.05);
        return w;
      });
    } else if (c.kind === 'octopus') {
      still.push(solid(lump(0.62, 11), ROCK, { x: c.x, y: c.gy + 0.12, z: c.z, sy: 0.8 }, KIND.rock));
      // (its own material: its colour is the rock's until it isn't)
      K.mat = water.solid();
      K.root = put(new THREE.Group());
      const body = [solid(ball(0.24, 9, 7), '#ffffff', { y: 0.2, sy: 1.25, z: -0.05 })];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; body.push(solid(new THREE.CylinderGeometry(0.07, 0.015, 0.62, 5).translate(0, -0.31, 0), '#f4f4f4', { x: Math.cos(a) * 0.14, y: 0.08, z: Math.sin(a) * 0.14, rx: -Math.sin(a) * 1.15, rz: Math.cos(a) * 1.15 })); }
      K.body = put(inked(body, K.mat), K.root);
      K.root.add(inked([solid(ball(0.05, 6, 4), '#fff8e7', { x: 0.11, y: 0.22, z: 0.16 }), solid(ball(0.05, 6, 4), '#fff8e7', { x: -0.11, y: 0.22, z: 0.16 }),
        solid(new THREE.BoxGeometry(0.07, 0.025, 0.03), '#141c28', { x: 0.11, y: 0.22, z: 0.2 }), solid(new THREE.BoxGeometry(0.07, 0.025, 0.03), '#141c28', { x: -0.11, y: 0.22, z: 0.2 })], solidMat, false));
    } else if (c.kind === 'seahorses') {
      for (let i = 0; i < 3; i++) sway.push(...kelpParts(c.x + (i - 1) * 0.3, c.gy, c.z + ((i * 7) % 3 - 1) * 0.2, 1.5 + i * 0.25, rng));
      K.horses = [['#f2b83a', -0.28, 0.75, 0.3], ['#f08a5d', 0.26, 1.0, -0.4], ['#f6d36a', 0.02, 1.3, 0.9]].map(([col, off, h, turn], i) => {
        const o = put(inked([
          solid(ball(0.075, 7, 5), col, { y: 0.2, z: 0.03 }), solid(new THREE.ConeGeometry(0.03, 0.13, 5), col, { y: 0.19, z: 0.13, rx: Math.PI / 2 }),
          solid(ball(0.09, 7, 6), col, { y: 0.04, sy: 1.5, sz: 0.85 }), solid(new THREE.TorusGeometry(0.06, 0.025, 5, 8, Math.PI * 1.5), col, { y: -0.14, z: 0.02, ry: Math.PI / 2 }),
          solid(new THREE.BoxGeometry(0.012, 0.12, 0.07), '#fff3c8', { y: 0.06, z: -0.09 }), solid(ball(0.016, 5, 4), '#141c28', { x: 0.06, y: 0.22, z: 0.06 }), solid(ball(0.016, 5, 4), '#141c28', { x: -0.06, y: 0.22, z: 0.06 }),
        ]));
        o.scale.setScalar(1.25);
        o.position.set(c.x + off, c.gy + h, c.z + 0.12 * (i - 1));
        return { o, turn, y: c.gy + h, ph: i * 2.1 };
      });
    } else if (c.kind === 'clam') {
      const shell = made('shell', '#e9dcc0'), lip = '#cdbd9c';
      const half = (flip) => [solid(new THREE.SphereGeometry(0.72, 12, 5, 0, TAU, flip > 0 ? Math.PI / 2 : 0, Math.PI / 2), shell, { sy: 0.62, c2: lip, split: 0.5 }, KIND.dead),
        ...Array.from({ length: 6 }, (_, i) => solid(new THREE.BoxGeometry(0.2, 0.09, 0.16), shell, { x: Math.cos((i - 2.5) * 0.5) * 0.66, y: -0.03 * flip, z: Math.sin((i - 2.5) * 0.5) * 0.66, ry: -(i - 2.5) * 0.5 }, KIND.dead))];
      K.root = put(new THREE.Group());
      K.root.position.set(c.x, c.gy + 0.36, c.z);
      K.root.rotation.y = c.yaw - Math.PI / 2; // (the gape, at local +x, turned to the way)
      K.root.add(inked(half(1)));
      K.root.add(inked([solid(new THREE.CylinderGeometry(0.6, 0.62, 0.1, 12), '#2c8fd0', { y: -0.03 }, KIND.coral), ...Array.from({ length: 7 }, (_, i) => solid(ball(0.05, 5, 4), '#7fe0d0', { x: Math.cos((i - 3) * 0.42) * 0.5, y: 0.03, z: Math.sin((i - 3) * 0.42) * 0.5 }))], solidMat, false));
      // (the top shell on its hinge, at the back)
      K.lid = put(new THREE.Group(), K.root);
      K.lid.position.set(-0.7, 0, 0);
      const top = put(inked(half(-1)), K.lid);
      top.position.set(0.7, 0, 0);
    } else if (c.kind === 'turtleAsleep') {
      // a ledge: a slab on two stones, open to the way; the turtle wedged under it, head out
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), at = (f, s, y, t = {}) => ({ x: c.x + fx * f + fz * s, y: c.gy + y, z: c.z + fz * f - fx * s, ...t });
      still.push(solid(lump(0.36, 5), ROCK, at(-0.1, 0.56, 0.3, { sy: 1.25 }), KIND.rock), solid(lump(0.36, 8), '#727980', at(-0.1, -0.56, 0.3, { sy: 1.25 }), KIND.rock),
        solid(lump(0.36, 13), '#6c7379', at(-0.55, 0, 0.3, { sy: 1.25 }), KIND.rock),
        solid(jitter(new THREE.BoxGeometry(1.6, 0.26, 1.45, 3, 1, 3), 0.05, 4), '#8d9399', at(-0.05, 0, 0.82, { ry: c.yaw, rz: 0.04 }), KIND.rock));
      K.root = put(new THREE.Group());
      K.root.position.set(c.x + fx * 0.05, c.gy + 0.04, c.z + fz * 0.05);
      K.root.rotation.y = c.yaw;
      K.shell = put(inked([
        solid(ball(0.4, 10, 6), made('shell', '#5d7a4a'), { y: 0.2, sx: 0.95, sy: 0.5, sz: 1.15, c2: '#c9cf98', split: 0.3 }),
        solid(ball(0.13, 8, 6), made('hide', '#b9c48a'), { y: 0.16, z: 0.5, sz: 1.2 }),
        solid(ball(0.16, 6, 4), made('hide', '#a9b47a'), { x: 0.4, y: 0.08, z: 0.22, sy: 0.25, sx: 1.4, ry: -0.5 }), solid(ball(0.16, 6, 4), made('hide', '#a9b47a'), { x: -0.4, y: 0.08, z: 0.22, sy: 0.25, sx: 1.4, ry: 0.5 }),
        solid(new THREE.BoxGeometry(0.02, 0.02, 0.5), '#4a6339', { y: 0.4, z: 0 }), solid(new THREE.BoxGeometry(0.5, 0.02, 0.02), '#4a6339', { y: 0.39, z: 0.05 }),
      ]), K.root);
      K.eye = put(new THREE.Mesh(keep(ball(0.03, 6, 4)), mat(new THREE.MeshBasicMaterial({ color: '#10161f' }))), K.root);
      K.eye.position.set(0.1, 0.2, 0.6);
    } else if (c.kind === 'seal') {
      const fur = made('hide', '#8f9aa6'), belly = made('hide', '#d7dde2'), dark = made('hide', '#6f7a86');
      K.root = put(new THREE.Group());
      K.root.add(inked([
        solid(ball(0.34, 10, 8), fur, { sx: 0.9, sy: 0.85, sz: 2.3, c2: belly, split: 0.35 }),
        solid(ball(0.24, 9, 7), fur, { z: 0.82, y: 0.06 }), solid(ball(0.12, 7, 5), belly, { z: 1.03, y: 0.0, sy: 0.8 }),
        solid(ball(0.035, 5, 4), '#2a2430', { z: 1.15, y: 0.02 }),
        solid(ball(0.045, 6, 5), '#10161f', { x: 0.11, y: 0.13, z: 0.98 }), solid(ball(0.045, 6, 5), '#10161f', { x: -0.11, y: 0.13, z: 0.98 }),
        solid(ball(0.2, 6, 4), dark, { x: 0.34, y: -0.14, z: 0.3, sy: 0.18, sz: 1.5, rz: -0.6 }), solid(ball(0.2, 6, 4), dark, { x: -0.34, y: -0.14, z: 0.3, sy: 0.18, sz: 1.5, rz: 0.6 }),
      ]));
      K.tail = put(inked([solid(ball(0.2, 6, 4), dark, { x: 0.12, z: -0.22, sy: 0.2, sz: 1.6, ry: 0.35 }), solid(ball(0.2, 6, 4), dark, { x: -0.12, z: -0.22, sy: 0.2, sz: 1.6, ry: -0.35 })]), K.root);
      K.tail.position.set(0, 0, -0.74);
    } else if (c.kind === 'eye' && c.deep) {
      // far below the lip of the Deep: the whole of it (deep-art.js)
      K.watcher = buildWatcher(c);
      group.add(K.watcher.root);
    } else if (c.kind === 'eye') {
      // down the dark: it glows by itself (no light reaches it), long along the crack
      K.root = put(new THREE.Group());
      K.root.position.set(c.x, c.y, c.z);
      K.root.rotation.y = c.yaw;
      const disc = (r, col, y, sx = 1, sz = 1) => { const m = new THREE.Mesh(keep(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2)), mat(new THREE.MeshBasicMaterial({ color: col }))); m.position.y = y; m.scale.set(sx, 1, sz); m.userData.noCast = true; return m; };
      K.lids = put(new THREE.Group(), K.root);
      K.lids.add(disc(1, '#d9c23a', 0, 2.3, c.w / 1), disc(1, '#7fa02c', 0.02, c.w * 0.95, c.w * 0.95));
      K.pupil = put(disc(1, '#020812', 0.04, c.w * 0.22, c.w * 0.9), K.lids);
      K.glint = put(disc(0.12, '#fff8c8', 0.06), K.lids);
    }
  }

  // ----------------------------------------------------------------- jellyfish
  const [bellCol, armCol] = JELLY[L.kind] || JELLY.reef;
  const bellMat = mat(new THREE.MeshBasicMaterial({ color: bellCol, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide }));
  const innerMat = mat(new THREE.MeshBasicMaterial({ color: armCol }));
  const bellGeo = keep(new THREE.SphereGeometry(0.34, 12, 6, 0, TAU, 0, Math.PI * 0.55));
  const innerGeo = keep(new THREE.SphereGeometry(0.13, 8, 5).scale(1, 0.7, 1));
  const arms = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, len = 0.7 + ((i * 5) % 3) * 0.14; arms.push(soft(new THREE.PlaneGeometry(0.05, len, 1, 4).translate(0, -len / 2, 0), armCol, { x: Math.cos(a) * 0.2, z: Math.sin(a) * 0.2, ry: a }, { foot: 0, tall: -len, amp: 0.1 })); }
  const armGeo = geo(arms);
  const nJelly = life.jellies.reduce((n, l) => n + (l.n || 1), 0);
  const jellies = Array.from({ length: nJelly }, () => {
    const o = put(new THREE.Group()), bell = new THREE.Mesh(bellGeo, bellMat), a = new THREE.Mesh(armGeo, softMat);
    bell.renderOrder = 2;
    for (const m of [bell, a]) m.userData.noCast = true;
    o.add(bell, new THREE.Mesh(innerGeo, innerMat), a);
    return { o, bell };
  });

  // ---------------------------------------------------------------- the moray
  const morays = life.morays.map((m) => {
    const yaw = Math.atan2(m.fx, m.fz);
    still.push(solid(lump(0.6, 21), '#69727a', { x: m.x, y: m.y + 0.12, z: m.z, sy: 0.85 }, KIND.rock),
      solid(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 10).rotateX(Math.PI / 2 - 0.25), '#0b1016', { x: m.x + m.fx * 0.47, y: m.y + 0.3, z: m.z + m.fz * 0.47, ry: yaw }));
    const root = put(new THREE.Group()), skin = made('hide', '#8a9a3c'), dark = made('hide', '#5d6b2a');
    root.position.set(m.x + m.fx * 0.44, m.y + 0.3, m.z + m.fz * 0.44);
    root.rotation.y = yaw;
    const neck = put(inked([
      solid(new THREE.CylinderGeometry(0.12, 0.14, 0.8, 8), skin, { z: -0.4, rx: Math.PI / 2, c2: '#d8d58a', split: 0.35 }),
      solid(ball(0.15, 8, 6), skin, { z: 0.08, sz: 1.35, sy: 0.9 }),
      solid(new THREE.BoxGeometry(0.02, 0.07, 0.7), dark, { y: 0.14, z: -0.35 }),
      solid(ball(0.03, 5, 4), '#fff8c8', { x: 0.08, y: 0.07, z: 0.15 }), solid(ball(0.03, 5, 4), '#fff8c8', { x: -0.08, y: 0.07, z: 0.15 }),
      solid(ball(0.014, 4, 3), '#10161f', { x: 0.095, y: 0.075, z: 0.17 }), solid(ball(0.014, 4, 3), '#10161f', { x: -0.095, y: 0.075, z: 0.17 }),
    ]), root);
    const jaw = put(inked([solid(new THREE.BoxGeometry(0.2, 0.05, 0.3), made('hide', '#d8d58a'), { z: 0.15, y: -0.02 }), solid(new THREE.BoxGeometry(0.16, 0.03, 0.24), '#b0403a', { z: 0.15, y: 0.015 })]), neck);
    jaw.position.set(0, -0.07, 0.03);
    return { root, neck, jaw };
  });

  // ------------------------------------- the living sea's, overhead: dark shapes under the sea's top
  const shade = mat(new THREE.MeshBasicMaterial({ color: '#12303f' }));
  const flat = (parts) => { const m = new THREE.Mesh(geo(parts), shade); m.userData.noCast = true; return m; };
  const dark = (g, t) => solid(g, '#12303f', t);
  const OVER = {
    whale: () => [{ o: flat([dark(ball(1, 10, 7), { sx: 1.5, sy: 1.25, sz: 6.5 }), dark(new THREE.ConeGeometry(1.5, 1.6, 4), { z: -6.9, rx: Math.PI / 2, sx: 1.6, sz: 0.2 }), dark(ball(1, 6, 4), { x: 1.9, y: -0.5, z: 2.2, sx: 1.3, sy: 0.15, sz: 0.5, ry: 0.5 }), dark(ball(1, 6, 4), { x: -1.9, y: -0.5, z: 2.2, sx: 1.3, sy: 0.15, sz: 0.5, ry: -0.5 })]), x: 0, z: 0, ph: 0, wave: 0.35, rate: 0.5 }],
    dolphins: () => [[0, 0], [1.6, -2.2], [-1.4, -3.4]].map(([x, z], i) => ({ o: flat([dark(ball(0.3, 8, 6), { sx: 0.85, sz: 3.6 }), dark(new THREE.ConeGeometry(0.2, 0.5, 4), { y: 0.36, z: -0.1, rx: -0.5, sx: 0.3 }), dark(new THREE.ConeGeometry(0.45, 0.4, 4), { z: -1.2, rx: Math.PI / 2, sz: 0.2 })]), x, z, ph: i * 1.7, wave: 0.9, rate: 2.2 })),
    turtles: () => [[0, 0], [1.8, -1.6], [-1.5, -2.6], [0.6, -4.2]].map(([x, z], i) => ({ o: flat([dark(ball(0.5, 8, 5), { sy: 0.35, sz: 1.2 }), dark(ball(0.14, 6, 4), { z: 0.68 }), dark(ball(0.3, 6, 4), { x: 0.55, z: 0.3, sy: 0.15, sx: 1.4, ry: -0.5 }), dark(ball(0.3, 6, 4), { x: -0.55, z: 0.3, sy: 0.15, sx: 1.4, ry: 0.5 })]), x, z, ph: i * 2.3, wave: 0.25, rate: 1.2 })),
  };
  const over = { kind: null, group: put(new THREE.Group()), list: [] };
  over.group.visible = false;
  const showOver = (kind) => {
    if (over.kind === kind) return;
    over.group.clear();
    over.kind = kind;
    over.list = kind && OVER[kind] ? OVER[kind]() : [];
    for (const q of over.list) over.group.add(q.o);
  };

  // what never moves, as one mesh of each
  if (still.length) { const g = geo(still); group.add(new THREE.Mesh(g, solidMat), new THREE.Mesh(g, thinOutline)); }
  if (sway.length) { const m = new THREE.Mesh(geo(sway), softMat); m.userData.noCast = true; m.frustumCulled = false; group.add(m); }

  const mine = new DiveLife(L), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const rockCol = new THREE.Color(ROCK), octoCol = new THREE.Color(OCTO);

  const counts = { tris: 0, draws: 0 };
  group.traverse((o) => { if (o.isMesh) { const g = o.geometry; counts.tris += Math.round(((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1)); counts.draws++; } });

  return {
    group, life: mine, counts,
    /** life: the game's DiveLife (or none: its own, keeping its own company). ctx: { pos: the diver } */
    update(dt, t, given, ctx = {}) {
      const live = given || mine, p = ctx.pos || null;
      if (!given) mine.update(dt, null, { overhead: ctx.overhead || null });
      for (const c of live.cards) {
        const K = cards[c.kind];
        if (!K) continue;
        if (c.kind === 'shoal') {
          // each fish on a round of its own inside the shoal; whoever stands in it pushes them out to arm's length
          K.fish.forEach((f, i) => {
            const a = f.a + t * 0.55 * f.w, r = c.r * f.r;
            let x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r * 0.8;
            const y = c.y + f.h * 0.6 + Math.sin(t * 1.3 + f.ph) * 0.12;
            if (p && c.k > 0.01) {
              const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-3, out = 1.15;
              if (d < out && Math.abs(y - p.y - 1) < 1.6) { const k = ((out - d) / d) * c.k; x += dx * k; z += dz * k; }
            }
            // nose along its round and up or down as it rises and sinks, the whole of it wagging with the tail
            e3.set(-0.25 * Math.cos(t * 1.3 + f.ph), Math.atan2(-Math.sin(a) * f.w, Math.cos(a) * 0.8 * f.w) + Math.sin(t * 9 + f.ph) * 0.13, 0, 'YXZ');
            m4.compose(v3.set(x, y, z), q4.setFromEuler(e3), s3.setScalar(0.8 + (i % 4) * 0.12));
            K.mesh.setMatrixAt(i, m4);
          });
          K.mesh.instanceMatrix.needsUpdate = true;
        } else if (c.kind === 'ray') {
          K.root.position.set(c.px, c.py, c.pz);
          K.root.rotation.set(0, c.face, 0);
          const beat = Math.sin(t * 4.5) * 0.3 * c.k;
          K.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (beat + 0.06 * c.k); });
        } else if (c.kind === 'octopus') {
          const gone = c.state === 'gone', jet = c.state === 'jet' ? clamp(c.u * 5, 0, 1) : 0;
          K.root.visible = !gone;
          K.root.position.set(c.px, c.py, c.pz);
          K.root.rotation.set(0, 0, 0);
          K.root.rotateY(c.face);
          K.root.rotateX(jet * 1.45);
          // (jetting, its arms trail together behind it; at the end it is a speck)
          const far = c.state === 'jet' ? clamp((c.u - 0.75) * 4, 0, 1) : 0;
          K.root.scale.set((1 - 0.45 * jet) * (1 - far), (1 + 0.5 * jet) * (1 - far), (1 - 0.45 * jet) * (1 - far));
          K.mat.color.copy(rockCol).lerp(octoCol, c.k);
          K.body.position.y = Math.sin(t * 1.4) * 0.015;
        } else if (c.kind === 'seahorses') {
          for (const h of K.horses) { h.o.position.y = h.y + Math.sin(t * 1.2 + h.ph) * 0.05; h.o.rotation.y = c.yaw + h.turn + c.k * 2.2; }
        } else if (c.kind === 'clam') {
          K.lid.rotation.z = (1 - c.k) * 0.62;
        } else if (c.kind === 'turtleAsleep') {
          const br = Math.sin(t * 0.9);
          K.shell.scale.set(1 + br * 0.015, 1 + br * 0.04, 1);
          K.eye.scale.setScalar(Math.max(0.01, c.k));
        } else if (c.kind === 'seal') {
          K.root.position.set(c.px, c.py, c.pz);
          K.root.rotation.set(0, 0, 0);
          K.root.rotateY(c.face);
          K.root.rotateZ(c.roll || 0);
          K.root.rotateX(c.state === 'look' ? -0.15 + Math.sin(t * 2) * 0.06 : 0);
          K.tail.rotation.y = Math.sin(t * (c.state === 'look' ? 2 : 7)) * (c.state === 'look' ? 0.15 : 0.4);
        } else if (c.kind === 'eye' && c.deep) {
          K.watcher.update(c, p, t);
        } else if (c.kind === 'eye') {
          // the lids: the eye's width across the crack is how far it has opened; the slit turns after you
          K.root.position.y = c.py;
          K.lids.scale.set(1, 1, Math.max(0.001, c.k));
          K.lids.visible = c.k > 0.01;
          const look = p ? clamp(((p.x - c.x) * Math.cos(c.yaw) - (p.z - c.z) * Math.sin(c.yaw)) / 4, -1, 1) : 0;
          K.pupil.position.x = look * 0.5;
          K.glint.position.set(look * 0.5 + 0.25, 0.06, -0.2 * c.w);
        }
      }
      live.jellies.forEach((j, i) => {
        const J = jellies[i];
        if (!J) return;
        const beat = Math.sin(t * 2.3 + i * 1.9), puff = j.puff || 0;
        J.o.position.set(j.x, j.y + 0.25 + beat * 0.07, j.z);
        J.bell.scale.set(1 - beat * 0.1 + puff * 0.35, 1 + beat * 0.14 - puff * 0.2, 1 - beat * 0.1 + puff * 0.35);
        J.o.rotation.y = t * 0.2 + i;
      });
      live.morays.forEach((m, i) => {
        const M = morays[i];
        if (!M) return;
        // (at rest only its face shows in the hole; out it slides, most of a metre)
        M.neck.scale.z = 0.5 + 0.5 * m.k;
        M.neck.position.z = -0.12 + 0.82 * m.k;
        M.jaw.rotation.x = (m.state === 'rear' ? 0.45 : m.state === 'snap' ? 0.1 + 0.6 * (1 - m.k) : 0.06 + Math.max(0, Math.sin(t * 1.1 + i)) * 0.08);
        M.neck.rotation.y = m.state === 'rear' ? Math.sin(t * 9) * 0.06 : 0;
      });
      // overhead: across the site, a little off its middle
      const O = live.over;
      showOver(O ? O.kind : null);
      over.group.visible = !!O;
      if (O) {
        const dx = Math.sin(O.a), dz = Math.cos(O.a), s = (O.u * 2 - 1) * 46, deep = O.kind === 'whale' ? clamp(L.depth * 0.35, 2.6, 6) : 1.3;
        over.group.position.set(L.line.x + dx * s + dz * O.off * 4, -deep, L.line.z + dz * s - dx * O.off * 4);
        over.group.rotation.y = O.a;
        for (const q of over.list) { q.o.position.set(q.x, Math.sin(t * q.rate + q.ph) * q.wave, q.z); q.o.rotation.x = -Math.cos(t * q.rate + q.ph) * q.wave * 0.25; }
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
      for (const m of mats) m.dispose();
      for (const K of Object.values(cards)) { K.mesh?.dispose(); K.watcher?.dispose(); }
    },
  };
}
