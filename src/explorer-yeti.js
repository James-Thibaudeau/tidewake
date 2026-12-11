// The explorer on the Yeti's plateau (Phase 20.3): kneeling at a knot and
// working it loose with both hands; the splat (a snowball full in the face,
// arms flung up, the snow stuck there a moment before it drops off); dazed
// (sat down in the snow with stars going round); and the snowball he drops on
// your head once he's free (a heap of snow on your hat, a squash, a blink, and
// a shake of the head that throws it off). Called by Explorer.update after the
// pose on foot while ctx.yeti is set; it uses the explorer's own joints and
// solvers, and hangs its snow and stars on the head.
//
// ctx.yeti (yeti.js, level.fight.pose; all optional):
//   kneel   0 → 1 how far the knot is worked, or null when not kneeling
//   splat   seconds since a hit, or null
//   dazed   seconds since being knocked out, or null
//   bonk    seconds since the snowball on the head, or null
import * as THREE from 'three';
import { part, merge, jitter, propMaterial, thinOutline } from './props.js';
import { HIP_Y, ANKLE_Y, HC, HEAD_SCALE } from './outfits.js';
import { clamp, damp } from './util.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const HEAD = HC * HEAD_SCALE, HEAD_R = 0.32 * HEAD_SCALE;   // the head's middle over its pivot, and its size
const SNOW = '#ffffff', SHADE = '#c9d6e8';

// the props, made once and shared by every explorer
let kit = null;
function makeKit() {
  if (kit) return kit;
  const face = merge([
    part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.1, 3), SNOW, { sx: 0.17, sy: 0.15, sz: 0.09, c2: SHADE, split: 0.35 }),
    ...[0.7, 2.2, 3.4, 4.8, 5.6].map((a, i) => part(new THREE.IcosahedronGeometry(0.05 + (i % 2) * 0.02, 0), SNOW, { x: Math.cos(a) * 0.15, y: Math.sin(a) * 0.13, z: 0.02, c2: SHADE, split: 0.4 })),
  ]);
  const heap = merge([
    part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.08, 5), SNOW, { sx: 0.19, sy: 0.12, sz: 0.19, c2: SHADE, split: 0.45 }),
    part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.08, 6), SNOW, { y: 0.09, sx: 0.11, sy: 0.08, sz: 0.11, c2: SHADE, split: 0.45 }),
    ...[0.4, 1.9, 3.3, 4.6].map((a) => part(new THREE.IcosahedronGeometry(0.05, 0), SNOW, { x: Math.cos(a) * 0.2, y: -0.06, z: Math.sin(a) * 0.2, sy: 1.6, c2: SHADE, split: 0.5 })),
  ]);
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const star = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15).scale(0.09, 0.09, 0.09);
  kit = { face, heap, star, starMat: new THREE.MeshBasicMaterial({ color: '#ffe36a' }) };
  return kit;
}

/** The explorer's snow and stars, hung on the head the first time they're needed. */
function props(ex) {
  if (ex._yeti) return ex._yeti;
  const K = makeKit(), inked = (geo) => { const m = new THREE.Mesh(geo, propMaterial); m.add(new THREE.Mesh(geo, thinOutline)); m.visible = false; ex.head.add(m); return m; };
  const face = inked(K.face), heap = inked(K.heap), stars = new THREE.Group();
  stars.name = 'yeti:stars';
  for (let i = 0; i < 5; i++) stars.add(new THREE.Mesh(K.star, K.starMat));
  stars.visible = false;
  ex.head.add(stars);
  return (ex._yeti = { face, heap, stars, kneel: 0 });
}

/** Hide the snow and stars (off the plateau, or nothing happening). */
export function restYeti(ex) {
  if (!ex._yeti) return;
  const Y = ex._yeti;
  Y.face.visible = Y.heap.visible = Y.stars.visible = false;
  Y.kneel = 0;
}

/** ctx: { yeti: { kneel, splat, dazed, bonk } } */
export function poseYeti(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const Y = props(ex), S = ctx.yeti;
  const kneel = Y.kneel = damp(Y.kneel, S.kneel != null && S.dazed == null ? 1 : 0, 10, dt);
  const toTorso = () => { ex.pelvis.updateMatrix(); ex.torso.updateMatrix(); _m.multiplyMatrices(ex.pelvis.matrix, ex.torso.matrix).invert(); };

  // ---- kneeling at a knot: down on one knee, bent over it, both hands tugging at it in turn
  if (kneel > 0.01) {
    const P = ex.pelvis, L = ex.legs.left, R = ex.legs.right, w = S.kneel ?? 1;
    P.position.y = HIP_Y - 0.4 * kneel;
    P.position.x *= 1 - kneel;
    P.rotation.set(0, 0, P.rotation.z * (1 - kneel));
    ex.solveLeg(L, L.side * 0.1, ANKLE_Y, 0.05 + 0.26 * kneel, 0, L.side * 0.12);
    ex.solveLeg(R, R.side * 0.11, ANKLE_Y + 0.05 * kneel, 0.02 - 0.36 * kneel, 0.9 * kneel, R.side * 0.15);
    ex.torso.rotation.x = 0.12 + 0.45 * kneel + Math.sin(t * 7) * 0.03 * kneel;
    ex.torso.rotation.z *= 1 - kneel;
    ex.head.rotation.x = 0.45 * kneel;
    toTorso();
    for (const A of Object.values(ex.arms)) {
      const s = A.side, pull = Math.sin(t * 13 + (s > 0 ? 0 : Math.PI)) * (0.035 + 0.02 * w);
      _t.set(s * 0.07, 0.14 + pull, 0.4 - pull * 0.6).applyMatrix4(_m);
      ex.solveArm(A, _t, _pole.set(s, -0.5, -0.5), kneel);
    }
  }

  // ---- dazed: sat down hard in the snow, wobbling, hands flat behind, stars going round
  if (S.dazed != null) {
    const d = ease(S.dazed / 0.3), wob = Math.min(1, S.dazed / 0.6), a = t * 3.2;
    const P = ex.pelvis;
    P.position.set(0, HIP_Y - (HIP_Y - 0.2) * d, -0.05 * d);
    P.rotation.set(0, 0, 0);
    for (const L of Object.values(ex.legs)) ex.solveLeg(L, L.side * 0.16, ANKLE_Y, 0.55 * d, -0.5 * d, L.side * 0.35 * d);
    ex.torso.rotation.set(-0.2 * d + Math.sin(a) * 0.14 * wob, 0, Math.cos(a) * 0.14 * wob);
    ex.head.rotation.set(Math.sin(a + 0.8) * 0.25 * wob, Math.sin(t * 1.3) * 0.2 * wob, Math.cos(a + 0.8) * 0.3 * wob, 'YXZ');
    ex.root.rotation.z = 0;
    toTorso();
    for (const A of Object.values(ex.arms)) {
      _t.set(A.side * 0.3, 0.04, -0.12).applyMatrix4(_m);
      ex.solveArm(A, _t, _pole.set(A.side, 0.2, -0.8), d);
    }
  }
  Y.stars.visible = S.dazed != null && S.dazed > 0.2;
  if (Y.stars.visible) {
    Y.stars.position.set(0, HEAD + HEAD_R + 0.2, 0);
    Y.stars.children.forEach((s, i) => {
      const a = t * 3.6 + i * 1.2566;
      s.position.set(Math.cos(a) * 0.34, Math.sin(t * 5 + i * 2) * 0.04, Math.sin(a) * 0.3);
      s.rotation.set(0, -a, Math.sin(t * 4 + i) * 0.4);
      s.scale.setScalar(ease((S.dazed - 0.2) / 0.3));
    });
  }

  // ---- the splat: snow full in the face, arms flung up; it hangs there a moment, then drops off
  const sp = S.splat;
  if (sp != null && S.dazed == null && sp < 0.7) {
    const k = ease(sp / 0.06) * (1 - ease((sp - 0.35) / 0.35));
    ex.torso.rotation.x -= 0.3 * k;
    ex.head.rotation.x -= 0.4 * k;
    for (const A of Object.values(ex.arms)) {
      A.shoulder.rotation.x = A.shoulder.rotation.x * (1 - k) - 2.3 * k;
      A.shoulder.rotation.z = A.shoulder.rotation.z * (1 - k) + A.side * 0.9 * k;
      A.elbow.rotation.x = A.elbow.rotation.x * (1 - k) - 0.6 * k;
    }
  }
  Y.face.visible = sp != null && sp < 1.6;
  if (Y.face.visible) {
    const drop = ease((sp - 1.1) / 0.5);
    Y.face.position.set(0, HEAD - 0.02 - drop * 0.35, HEAD_R + 0.02 + drop * 0.05);
    Y.face.rotation.set(drop * 0.8, 0, 0);
    Y.face.scale.setScalar((0.6 + 0.4 * ease(sp / 0.05)) * (1 - drop * 0.6));
  }

  // ---- the snowball on the head: a heap on top, a squash, then a shake that throws it off
  const b = S.bonk;
  Y.heap.visible = b != null && b < 1.35;
  if (b != null && b < 1.8) {
    const squash = Math.max(0, 1 - b / 0.3) * Math.cos(b * 20) * 0.14, shake = ease((b - 0.8) / 0.1) * (1 - ease((b - 1.5) / 0.25));
    const base = ex.root.userData.baseScale ?? ex.root.scale.x;
    ex.root.scale.set(base * (1 + squash * 0.5), base * (1 - squash), base * (1 + squash * 0.5));
    ex.head.rotation.y += Math.sin(b * 34) * 0.45 * shake;
    ex.head.rotation.z += Math.sin(b * 34 + 1) * 0.12 * shake;
    for (const A of Object.values(ex.arms)) A.shoulder.rotation.z += A.side * 0.25 * Math.max(0, 1 - b / 0.6);
    if (Y.heap.visible) {
      const off = ease((b - 1.05) / 0.3);
      Y.heap.position.set(off * 0.35, HEAD + HEAD_R + 0.2 + off * 0.25, 0);
      Y.heap.rotation.set(0, 0, -off * 1.2);
      Y.heap.scale.setScalar(ease(b / 0.05) * (1 - off * 0.5));
    }
  }
}
