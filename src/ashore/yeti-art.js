// The Yeti himself (Phase 20.3): a big shaggy white lump with a blue-grey face,
// round eyes under fur brows, and huge hands and feet, built in the props style
// (vertex-coloured toon parts, faceted and inked) on a skeleton of joint groups
// and posed by hand each frame, as the explorer is. Funny, never scary: he
// sulks, scowls, sticks his tongue out to aim and beams when he's free.
//
// buildYeti() → { group, hand, leaveNet(parent), takeNet(), update(dt, t, act), dispose() }. `act` says what
// he is doing:
//   pose   sit (tangled, sulking and tugging) | scoop (snow from beside him) |
//          throw (k 0 → 0.7 the arm back, 0.7 → 1 let go) | roll (k 0 → 0.8 the
//          great snowball pushed together, 0.8 → 1 shoved off) | roar | stand |
//          wave | lope
//   k      how far through it (0 → 1)
//   mood   -1 cross … 0 … +1 glad (the brows and the mouth)
//   ball   a snowball in his right hand
//   net    0 the cargo net on him → 1 slid off and lying in a heap behind him
//   snap   true: straight to the pose, no easing (the gallery)
// `hand` is the group of his right hand (a snowball leaves from it). yeti.js
// says which pose the fight wants; the net is his, the ropes are yeti-ropes.js.
import * as THREE from 'three';
import { part as plainPart, merge, jitter, propMaterial, thinOutline } from '../props.js';
import { made, making } from '../made.js';
import { toonMaterial, toonGradient } from '../toon.js';
import { mulberry32, clamp, TAU } from '../util.js';

const part = making(plainPart);
const C = {
  fur: '#f3f5f9', fur2: '#c5d3e6', face: '#93a8bf', face2: '#6f8399', palm: '#7f93aa', palm2: '#62758c',
  eye: '#ffffff', pupil: '#1d2232', nose: made('hide', '#3b4a5e'), mouth: '#3a2840', tongue: '#ee8fa0', tooth: '#fffdf4',
  net: made('rope', '#8a7350'), net2: made('rope', '#5f4e36'),
};
// the skeleton (metres): sitting, his hips are SIT up; standing, STAND
const SIT = 0.5, STAND = 1.2;
const ARM = [0.75, 0.68], LEG = [0.55, 0.5];
/** Where a snowball sits in his right hand (its middle, in the hand's space): yeti-snow.js throws it from there. */
export const HELD = [0, -0.56, 0.1];
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();

// ------------------------------------------------------------------ the look
/** A shaggy lump: a faceted blob of fur at `at` with tufts sticking out of it, drooping. */
function shag(rx, ry, rz, { at = [0, 0, 0], seed = 1, tufts = 10, len = 0.24, c = C.fur, c2 = C.fur2, split = 0.38, droop = 0.55, detail = 1, below = -0.6 } = {}) {
  const P = [part(jitter(new THREE.IcosahedronGeometry(1, detail), 0.1, seed), c, { x: at[0], y: at[1], z: at[2], sx: rx, sy: ry, sz: rz, c2, split })];
  const rnd = mulberry32(seed * 7 + 3);
  for (let i = 0; i < tufts; i++) {
    const u = below + rnd() * (1 - below), th = rnd() * TAU, s = Math.sqrt(1 - u * u);
    const nx = s * Math.cos(th), ny = u, nz = s * Math.sin(th);
    _d.set(nx * ry * rz, (ny - droop) * rx * rz, nz * rx * ry).normalize();
    _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d));
    const l = len * (0.55 + rnd() * 0.5);
    P.push(part(new THREE.ConeGeometry(0.09 + rnd() * 0.07, l, 5), c, {
      x: at[0] + nx * rx * 0.9 + _d.x * l * 0.35, y: at[1] + ny * ry * 0.9 + _d.y * l * 0.35, z: at[2] + nz * rz * 0.9 + _d.z * l * 0.35,
      rx: _e.x, ry: _e.y, rz: _e.z, c2, split: 0.2,
    }));
  }
  return P;
}

/** One piece of him: merged parts on `bone`, inked, casting a shadow. */
function piece(bone, parts, own) {
  const geo = merge(parts);
  for (const g of parts) g.dispose();
  own.push(geo);
  const m = new THREE.Mesh(geo, propMaterial);
  m.castShadow = true;
  bone.add(m, new THREE.Mesh(geo, thinOutline));
  return m;
}

/** An empty joint at (x, y, z) under `parent`. */
function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** The cargo net over his shoulders: a diamond mesh of tarred rope on a shell round his chest, open for his head. */
function netParts(seed = 5) {
  const P = [], rnd = mulberry32(seed);
  // the shell: an egg a little bigger than his chest, from his middle to his collar
  const at = (u, v) => {
    const a = u * TAU, h = 0.15 + v * 1.25, k = (h - 0.65) / 0.95, w = Math.sqrt(Math.max(0.05, 1 - k * k));
    return new THREE.Vector3(Math.sin(a) * 1.2 * w, h + (v > 0.85 ? (v - 0.85) * 0.2 : 0), Math.cos(a) * 1.0 * w);
  };
  const strand = (pts) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      _d.subVectors(b, a);
      const l = _d.length();
      _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d.normalize()));
      P.push(part(new THREE.CylinderGeometry(0.028, 0.028, l + 0.03, 4), C.net, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, rx: _e.x, ry: _e.y, rz: _e.z }));
    }
  };
  // two sets of strands winding round opposite ways make the diamonds
  const N = 11, S = 9;
  for (const way of [1, -1]) {
    for (let i = 0; i < N; i++) {
      const pts = [];
      for (let j = 0; j <= S; j++) { const v = j / S; pts.push(at(i / N + way * v * 0.32 + (rnd() - 0.5) * 0.004, v)); }
      strand(pts);
    }
  }
  // a knot where the strands cross (strand i one way meets strand i + m the other way m / (0.64 N) of the way up)
  for (let i = 0; i < N; i++) for (let m = 1; m / (0.64 * N) < 0.95; m++) {
    const v = m / (0.64 * N), p = at(i / N + 0.32 * v, v);
    P.push(part(new THREE.IcosahedronGeometry(0.05, 0), C.net2, { x: p.x, y: p.y, z: p.z }));
  }
  const hem = [];
  for (let i = 0; i <= 24; i++) hem.push(at(i / 24, 0.02));
  strand(hem);
  return P;
}

/** The net once it's off: a flat heap of mesh on the snow, with loops of it. */
function heapParts() {
  const P = [part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.08, 61), C.net, { sx: 1.1, sy: 0.18, sz: 0.75, c2: C.net2, split: 0.5 })];
  for (let i = 0; i < 5; i++) P.push(part(new THREE.TorusGeometry(0.35 + i * 0.06, 0.03, 4, 12), C.net2, { x: Math.sin(i * 2.1) * 0.6, y: 0.12, z: Math.cos(i * 2.1) * 0.35, rx: Math.PI / 2 + Math.sin(i) * 0.3 }));
  return P;
}

// ------------------------------------------------------------------ the skeleton
/** Build him. Returns { group, hand, leaveNet(parent), takeNet(), update(dt, t, act), dispose() }. */
export function buildYeti() {
  const own = [], group = new THREE.Group();
  group.name = 'yeti:him';
  const hips = joint(group, 0, SIT, 0);
  // his seat and the bottom of his belly
  piece(hips, shag(1.0, 0.55, 0.88, { at: [0, 0.08, -0.05], seed: 11, tufts: 14, len: 0.3, below: -0.3 }), own);
  const chest = joint(hips, 0, 0.25, 0);
  piece(chest, [
    ...shag(1.1, 0.88, 0.92, { at: [0, 0.66, 0], seed: 12, tufts: 26, len: 0.34, detail: 2 }),
    // a ruff of longer fur over the shoulders, and a paler belly
    ...shag(1.0, 0.32, 0.8, { at: [0, 1.22, -0.05], seed: 13, tufts: 16, len: 0.36, below: -0.2, droop: 0.9 }),
    part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.05, 14), '#fbfcff', { y: 0.5, z: 0.52, sx: 0.72, sy: 0.6, sz: 0.42 }),
  ], own);

  // ---- the head: a fur dome, the blue-grey face, round eyes, fur brows, a nose and a big mouth
  const head = joint(chest, 0, 1.42, 0.16);
  piece(head, [
    ...shag(0.62, 0.58, 0.58, { at: [0, 0.25, -0.04], seed: 21, tufts: 14, len: 0.22, below: -0.1 }),
    // the cowlick, sticking up
    ...[-0.12, 0.05, 0.16].map((x, i) => part(new THREE.ConeGeometry(0.08, 0.36, 4), C.fur, { x, y: 0.85, z: 0.02, rz: -x * 2.4, rx: -0.2 - i * 0.1, c2: C.fur2, split: 0.1 })),
    // cheeks of fur round the face, and little ears
    ...shag(0.2, 0.22, 0.16, { at: [0.43, 0.12, 0.3], seed: 22, tufts: 3, len: 0.14 }),
    ...shag(0.2, 0.22, 0.16, { at: [-0.43, 0.12, 0.3], seed: 23, tufts: 3, len: 0.14 }),
    part(new THREE.IcosahedronGeometry(0.13, 1), C.face2, { x: 0.6, y: 0.33, z: -0.05, sz: 0.6 }),
    part(new THREE.IcosahedronGeometry(0.13, 1), C.face2, { x: -0.6, y: 0.33, z: -0.05, sz: 0.6 }),
    // the face: a broad mask, its muzzle pushed forward
    part(new THREE.SphereGeometry(0.46, 14, 10), C.face, { y: 0.2, z: 0.3, sx: 1, sy: 0.86, sz: 0.62, c2: C.face2, split: 0.3 }),
    part(new THREE.SphereGeometry(0.26, 12, 8), C.face, { y: 0.06, z: 0.52, sx: 1.15, sy: 0.75, sz: 0.7, c2: C.face2, split: 0.3 }),
    part(new THREE.SphereGeometry(0.085, 10, 7), C.nose, { y: 0.2, z: 0.73, sx: 1.4, sy: 0.85 }),
  ], own);
  const eyes = [1, -1].map((s) => {
    const e = joint(head, s * 0.17, 0.34, 0.6);
    // (lit like the rest of him, a touch bright, so they read at night without glowing)
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 9), toonMaterial({ color: C.eye, emissive: '#5a6070', gradientMap: toonGradient() }));
    white.scale.z = 0.6;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 7), toonMaterial({ color: C.pupil, gradientMap: toonGradient() }));
    pupil.position.set(-s * 0.012, -0.012, 0.06);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), toonMaterial({ color: C.eye, emissive: '#8a90a0', gradientMap: toonGradient() }));
    glint.position.set(s * 0.02 - s * 0.012, 0.012, 0.105);
    e.add(white, pupil, glint, new THREE.Mesh(white.geometry, thinOutline));
    e.children[3].scale.z = 0.6;
    own.push(white.geometry, pupil.geometry, glint.geometry, white.material, pupil.material, glint.material);
    return e;
  });
  const brows = [1, -1].map((s) => {
    const b = joint(head, s * 0.19, 0.5, 0.6);
    piece(b, [part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.06, 25 + s), C.fur, { sx: 0.17, sy: 0.075, sz: 0.09, c2: C.fur2, split: 0.3 })], own);
    return b;
  });
  const mouth = joint(head, 0, -0.02, 0.66);
  piece(mouth, [
    part(new THREE.SphereGeometry(0.19, 12, 8), C.mouth, { sx: 1, sy: 0.55, sz: 0.3 }),
    part(new THREE.SphereGeometry(0.1, 10, 6), C.tongue, { y: -0.05, z: 0.02, sx: 1, sy: 0.45, sz: 0.5 }),
    part(new THREE.BoxGeometry(0.07, 0.06, 0.03), C.tooth, { x: -0.045, y: 0.07, z: 0.05 }),
    part(new THREE.BoxGeometry(0.07, 0.06, 0.03), C.tooth, { x: 0.045, y: 0.07, z: 0.05 }),
  ], own);
  // the tongue stuck out of the corner of his mouth while he aims
  const tongue = joint(mouth, -0.1, -0.03, 0.04);
  piece(tongue, [part(new THREE.SphereGeometry(0.07, 8, 6), C.tongue, { y: -0.04, z: 0.03, sx: 0.9, sy: 1.3, sz: 0.6 })], own);

  // ---- arms: shoulder → elbow → a big hand, blue-grey palm and fingers, white fur on the back
  const arms = [1, -1].map((s) => {
    const sh = joint(chest, s * 0.98, 1.12, 0.04);
    piece(sh, shag(0.28, ARM[0] / 2 + 0.12, 0.28, { at: [0, -ARM[0] / 2, 0], seed: 31 + s, tufts: 9, len: 0.24 }), own);
    const el = joint(sh, 0, -ARM[0], 0);
    piece(el, shag(0.26, ARM[1] / 2 + 0.1, 0.26, { at: [0, -ARM[1] / 2, 0], seed: 33 + s, tufts: 10, len: 0.28, droop: 0.9 }), own);
    const hand = joint(el, 0, -ARM[1], 0);
    piece(hand, [
      part(new THREE.SphereGeometry(0.27, 12, 9), C.palm, { y: -0.2, x: -s * 0.02, sx: 0.7, sy: 1, sz: 0.95, c2: C.palm2, split: 0.4 }),
      ...shag(0.16, 0.24, 0.24, { at: [s * 0.08, -0.14, 0], seed: 35 + s, tufts: 4, len: 0.14 }),
      // three fat fingers and a thumb, curled a little
      ...[-1, 0, 1].map((f) => part(new THREE.CapsuleGeometry(0.075, 0.16, 3, 6), C.palm, { x: -s * 0.03, y: -0.47 + Math.abs(f) * 0.03, z: f * 0.13, rx: f * 0.15, rz: s * 0.25 })),
      part(new THREE.CapsuleGeometry(0.075, 0.14, 3, 6), C.palm, { x: -s * 0.16, y: -0.2, z: 0.17, rx: 0.9, rz: -s * 0.5 }),
    ], own);
    return { sh, el, hand, side: s };
  });
  const hand = arms[1].hand;   // his right
  const held = new THREE.Mesh(merge([part(jitter(new THREE.IcosahedronGeometry(0.22, 1), 0.03, 71), '#ffffff', { c2: C.fur2, split: 0.3 })]), propMaterial);
  own.push(held.geometry);
  held.position.set(...HELD);
  held.castShadow = true;
  hand.add(held, new THREE.Mesh(held.geometry, thinOutline));
  const heldInk = hand.children[hand.children.length - 1];
  heldInk.position.copy(held.position);

  // ---- legs: hip → knee → a great flat foot with a blue-grey sole and three toes
  const legs = [1, -1].map((s) => {
    const th = joint(hips, s * 0.5, -0.05, 0.1);
    piece(th, shag(0.34, LEG[0] / 2 + 0.12, 0.34, { at: [0, -LEG[0] / 2, 0], seed: 41 + s, tufts: 9, len: 0.24 }), own);
    const kn = joint(th, 0, -LEG[0], 0);
    piece(kn, shag(0.3, LEG[1] / 2 + 0.1, 0.3, { at: [0, -LEG[1] / 2, 0], seed: 43 + s, tufts: 10, len: 0.28, droop: 0.9 }), own);
    const ft = joint(kn, 0, -LEG[1], 0);
    piece(ft, [
      part(new THREE.SphereGeometry(0.3, 12, 8), C.palm, { y: -0.06, z: 0.2, sx: 0.85, sy: 0.32, sz: 1.45, c2: C.palm2, split: 0.6 }),
      ...shag(0.25, 0.16, 0.36, { at: [0, 0.04, 0.12], seed: 45 + s, tufts: 5, len: 0.16, below: -0.2 }),
      ...[-1, 0, 1].map((f) => part(new THREE.SphereGeometry(0.1, 8, 6), C.palm, { x: f * 0.15, y: -0.05, z: 0.6 - Math.abs(f) * 0.05, sz: 1.2, c2: C.palm2, split: 0.5 })),
    ], own);
    return { th, kn, ft, side: s };
  });

  // ---- the cargo net on his shoulders, and the heap it makes once it's off
  const net = joint(chest, 0, 0, 0);
  piece(net, netParts(), own);
  const heap = joint(group, 0.3, 0, -1.9);
  piece(heap, heapParts(), own);

  // ------------------------------------------------------------------ posing
  const J = {
    hipY: SIT, hipX: 0, chest: [0, 0, 0], head: [0, 0, 0],
    shL: [0, 0, 0], elL: [0, 0, 0], hdL: [0, 0, 0], shR: [0, 0, 0], elR: [0, 0, 0], hdR: [0, 0, 0],
    thL: [0, 0, 0], knL: [0, 0, 0], ftL: [0, 0, 0], thR: [0, 0, 0], knR: [0, 0, 0], ftR: [0, 0, 0],
    mouth: 0.2, brow: 0, tongue: 0, squash: 0,
  };
  const cur = JSON.parse(JSON.stringify(J));
  let blink = 2.5, blinkT = 0;

  return {
    group, hand,
    /** The net, once it's off, left lying where it fell (yeti.js: as he lopes away it stays behind). */
    leaveNet(parent) { if (heap.parent !== parent) parent.attach(heap); },
    takeNet() { if (heap.parent !== group) { group.add(heap); heap.position.set(0.3, 0, -1.9); heap.rotation.set(0, 0, 0); heap.scale.set(1, 1, 1); } },
    update(dt, t, act = {}) {
      const want = poseOf(act.pose || 'sit', clamp(act.k ?? 0, 0, 1), t, act.mood ?? 0);
      const r = act.snap ? 1 : 1 - Math.exp(-(want.rate || 10) * dt);
      for (const key of Object.keys(J)) {
        if (Array.isArray(J[key])) for (let i = 0; i < 3; i++) cur[key][i] += ((want[key]?.[i] ?? 0) - cur[key][i]) * r;
        else cur[key] += ((want[key] ?? J[key]) - cur[key]) * r;
      }
      hips.position.set(cur.hipX, cur.hipY, 0);
      chest.rotation.set(cur.chest[0], cur.chest[1], cur.chest[2]);
      head.rotation.set(cur.head[0], cur.head[1], cur.head[2]);
      const sq = cur.squash;
      chest.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      const put = (g, a, side = 1) => g.rotation.set(a[0], a[1] * side, a[2] * side);
      for (const A of arms) {
        const L = A.side > 0;
        put(A.sh, L ? cur.shL : cur.shR, A.side); put(A.el, L ? cur.elL : cur.elR, A.side); put(A.hand, L ? cur.hdL : cur.hdR, A.side);
      }
      for (const G of legs) {
        const L = G.side > 0;
        put(G.th, L ? cur.thL : cur.thR, G.side); put(G.kn, L ? cur.knL : cur.knR, G.side); put(G.ft, L ? cur.ftL : cur.ftR, G.side);
      }
      // the face: brows down when he's cross and up when he's glad, a blink now and then
      for (const b of brows) {
        const s = Math.sign(b.position.x);
        b.rotation.z = s * cur.brow * 0.45;
        b.position.y = 0.5 + Math.max(0, -cur.brow) * -0.04 + Math.max(0, cur.brow) * 0.05;
      }
      mouth.scale.set(1 + cur.mouth * 0.25, 0.2 + cur.mouth * 1.2, 1);
      tongue.scale.setScalar(clamp(cur.tongue, 0.01, 1));
      tongue.visible = cur.tongue > 0.05;
      if ((blink -= dt) < 0) { blinkT = 0.13; blink = 2 + ((t * 7.3) % 3); }
      blinkT = Math.max(0, blinkT - dt);
      for (const e of eyes) e.scale.y = blinkT > 0 ? 0.15 : 1;
      held.visible = heldInk.visible = !!act.ball;
      // the net: on his shoulders, sliding down and off, then lying in a heap behind him
      const n = clamp(act.net ?? 0, 0, 1);
      net.visible = n < 0.85;
      net.position.set(0, -n * 1.6, -n * 0.9);
      net.rotation.x = -n * 0.6;
      heap.visible = n >= 0.85;
      heap.scale.setScalar(0.6 + (n - 0.85) * 2.7);
    },
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
    },
  };
}

// ------------------------------------------------------------------ the poses
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
/** Blend two poses (b over a by k). */
function blend(a, b, k) {
  const out = { ...a };
  for (const key of Object.keys(b)) out[key] = key in a ? mix(a[key], b[key], k) : b[key];
  return out;
}

/**
 * The pose `name` at `k`, at time t, in `mood`: the angle of every joint. Arms and legs are given for his left
 * side and mirrored for his right (y and z turned round); x swings a limb forward (−) and back (+), z out from him.
 */
export function poseOf(name, k, t, mood = 0) {
  // sitting in the net, legs out in front with his feet up, hands on his knees; he rocks, sulks and tugs
  const tug = Math.max(0, Math.sin(t * 1.7)) ** 6, rock = Math.sin(t * 1.1) * 0.05;
  const sit = {
    hipY: SIT, hipX: 0, chest: [0.04 + tug * 0.08, 0, rock], head: [0.06 - tug * 0.1, 0, -rock * 1.4],
    shL: [-0.5 - tug * 0.3, 0, 0.45 + tug * 0.15], elL: [-0.75 + tug * 0.4, 0, 0], hdL: [0, 0, -0.2],
    shR: [-0.55, 0, 0.42], elR: [-0.8, 0, 0], hdR: [0, 0, -0.2],
    thL: [-1.45, 0, 0.38], knL: [0.55, 0, 0], ftL: [-0.6, 0, -0.15], thR: [-1.42, 0, 0.42], knR: [0.5, 0, 0], ftR: [-0.65, 0, -0.15],
    mouth: 0.15 + tug * 0.3, brow: mood < 0 ? mood : mood * 0.6 - 0.2, tongue: 0, squash: tug * 0.03, rate: 8,
  };
  if (name === 'sit') return sit;
  if (name === 'scoop') {
    // he leans over to his right and rakes up snow, then packs it in both hands
    const reach = ease(k / 0.5), pack = ease((k - 0.5) / 0.5), pat = Math.sin(k * 40) * 0.08 * pack;
    return blend(sit, {
      chest: [0.5 - pack * 0.25, -0.35 + pack * 0.35, -0.25 * reach * (1 - pack)], head: [0.25, 0.1, 0.1],
      shR: mix([-1.0, 0.3, 0.7], [-1.2, 0.4, 0.05], pack), elR: mix([-0.15, 0, 0], [-1.1 + pat, 0, 0], pack), hdR: [0, 0, 0],
      shL: mix(sit.shL, [-1.25, 0.4, 0.1], pack), elL: mix(sit.elL, [-1.1 - pat, 0, 0], pack),
      mouth: 0.15, brow: -0.7, tongue: 0.4 * pack, rate: 14,
    }, Math.max(reach, pack));
  }
  if (name === 'throw') {
    // the arm back over his head, the other one pointing; then it comes over and lets go
    const back = ease(k / 0.7), go = ease((k - 0.7) / 0.18), after = ease((k - 0.9) / 0.1);
    const cocked = {
      chest: [-0.22, -0.4, 0.12], head: [0.05, 0.35, -0.08],
      shR: [-2.75, 0, 0.35], elR: [-1.5, 0, 0], hdR: [0.4, 0, 0],
      shL: [-1.25, 0, 0.75], elL: [-0.35, 0, 0], hdL: [0, 0, 0],
      mouth: 0.25, brow: -0.9, tongue: 1, squash: -0.03,
    };
    const thrown = {
      chest: [0.42, 0.4, -0.08], head: [0.1, -0.3, 0.05],
      shR: [-1.0, 0, 0.15], elR: [-0.15, 0, 0], hdR: [-0.3, 0, 0],
      shL: [0.35, 0, 0.5], elL: [-0.4, 0, 0],
      mouth: 0.7, brow: -0.6, tongue: 0, squash: 0.05,
    };
    const p = blend(blend(sit, cocked, back), thrown, go);
    p.rate = 22;
    return after ? blend(p, { mouth: 0.4, brow: -0.4 }, after) : p;
  }
  if (name === 'roll') {
    // both hands down in front, pushing a great snowball together, then a shove
    const push = ease(k / 0.8), shove = ease((k - 0.8) / 0.2), roll = Math.sin(k * 30) * 0.12 * (1 - shove);
    return blend(sit, {
      chest: [0.55 + shove * 0.25, 0, 0], head: [-0.25, 0, 0],
      shL: [-1.05 - shove * 0.4 + roll, 0, 0.35], elL: [-0.3 + shove * 0.25, 0, 0], hdL: [0.3, 0, -0.1],
      shR: [-1.05 - shove * 0.4 - roll, 0, 0.35], elR: [-0.3 + shove * 0.25, 0, 0], hdR: [0.3, 0, -0.1],
      mouth: 0.3 + shove * 0.6, brow: -1, tongue: 0.8 * (1 - shove), squash: shove * 0.06, rate: 14,
    }, Math.max(push, shove));
  }
  if (name === 'roar') {
    // arms up and wide, head back, mouth as wide as it goes, bouncing on his seat
    const b = Math.abs(Math.sin(t * 9)) * 0.06;
    return blend(sit, {
      chest: [-0.28, 0, Math.sin(t * 5) * 0.06], head: [-0.4, 0, 0],
      shL: [-2.55, 0, 0.75], elL: [-0.5, 0, 0], hdL: [0, 0, 0.3], shR: [-2.55, 0, 0.75], elR: [-0.5, 0, 0], hdR: [0, 0, 0.3],
      mouth: 1, brow: -1, squash: -0.04 + b, hipY: SIT + b, rate: 12,
    }, ease(k / 0.15));
  }
  // on his feet: arms hanging long, a slouch, a grin
  const breath = Math.sin(t * 1.6) * 0.02;
  const stand = {
    hipY: STAND + breath * 0.5, hipX: 0, chest: [0.12 + breath, 0, 0], head: [-0.08, 0, 0],
    shL: [-0.1, 0, 0.2], elL: [-0.25, 0, 0], hdL: [0, 0, -0.1], shR: [-0.1, 0, 0.2], elR: [-0.25, 0, 0], hdR: [0, 0, -0.1],
    thL: [-0.08, 0, 0.1], knL: [0.12, 0, 0], ftL: [-0.04, 0, -0.1], thR: [-0.08, 0, 0.1], knR: [0.12, 0, 0], ftR: [-0.04, 0, -0.1],
    mouth: 0.45, brow: Math.max(0.6, mood), tongue: 0, squash: 0, rate: 6,
  };
  if (name === 'stand') return stand;
  if (name === 'wave') {
    // one arm high, swinging from the elbow; the other on his belly
    const w = Math.sin(t * 7);
    return blend(stand, {
      chest: [0.05, 0.1, -0.08], head: [-0.1, 0.1, 0.12 + w * 0.04],
      shR: [-2.6, 0, 0.45 + w * 0.2], elR: [-0.35, 0, 0.15 + w * 0.45], hdR: [0, 0, w * 0.2],
      shL: [-0.55, 0, 0.35], elL: [-1.2, 0, 0],
      mouth: 0.75, brow: 1, rate: 10,
    }, 1);
  }
  if (name === 'lope') {
    // a loping run, bent forward, his long arms swinging and his feet slapping down
    const p = (k + t * 1.5) * TAU, s = Math.sin(p), c = Math.cos(p), bob = Math.abs(Math.cos(p)) * 0.12;
    return {
      ...stand,
      hipY: STAND - 0.1 + bob, chest: [0.5, s * 0.12, s * 0.06], head: [-0.4, -s * 0.1, 0],
      thL: [-0.25 - s * 0.6, 0, 0.1], knL: [0.25 + Math.max(0, c) * 0.9, 0, 0], ftL: [-0.1 + s * 0.2, 0, 0],
      thR: [-0.25 + s * 0.6, 0, 0.1], knR: [0.25 + Math.max(0, -c) * 0.9, 0, 0], ftR: [-0.1 - s * 0.2, 0, 0],
      shL: [s * 0.9 - 0.4, 0, 0.3], elL: [-0.4, 0, 0], shR: [-s * 0.9 - 0.4, 0, 0.3], elR: [-0.4, 0, 0],
      mouth: 0.8, brow: 1, tongue: 0.6, rate: 14,
    };
  }
  return sit;
}

/** His poses, for the gallery. */
export const YETI_POSES = ['sit', 'scoop', 'throw', 'roll', 'roar', 'stand', 'wave', 'lope'];
