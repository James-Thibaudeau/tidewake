// The explorer on a ladder (ashore/ladders.js): hand over hand up it, a foot
// and the other hand moving together, each from one rung to the next but one
// as the height climbed says (so a hand is always on a rung, and going down
// is the same film backwards); and sliding down it, hands and boots on the
// rails. Called by Explorer.update in place of the pose on foot while
// ctx.ladder is set; it uses the explorer's own joints and its leg and arm
// solvers.
import * as THREE from 'three';
import { clamp, damp, lerp, TAU } from './util.js';
import { HIP_Y, ANKLE_Y, TORSO_Y } from './outfits.js';
import { ASHORE } from './config.js';
import { LADDER_STAND } from './ashore/ladders.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();
const _at = { y: 0, lift: 0 };

/**
 * Where a hand or a foot is, `h` m up the ladder: on its rung (`c` above the
 * feet's level at most), then up to the next but one over half of each reach
 * of `S` m. `o` (0 or 0.5) is which half. Fills _at { y: above the root,
 * lift: 0-1, how far through its move }.
 */
function reach(h, S, o, c) {
  const q = h / S + o, fl = Math.floor(q), u = clamp(2 * (q - fl) - 1, 0, 1);
  _at.y = (fl + u * u * (3 - 2 * u) - o) * S - h + c;
  _at.lift = Math.sin(Math.PI * u);
  return _at;
}

/**
 * ctx: { ladder: ctl.ladder { l, h, v, sliding }, sway: a lean to one side
 * (radians: a gust), windStrength }
 */
export function poseLadder(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const H = ctx.ladder, A = ASHORE.ladder, S = 2 * A.rung, w = H.l.w, plane = A.hold - LADDER_STAND;
  // 0 climbing → 1 sliding
  const k = ex.ladderSlide = damp(ex.ladderSlide || 0, H.sliding ? 1 : 0, 12, dt);
  const breath = Math.sin(t * 2.3);
  // the hips shift over the foot that is planted
  const shift = Math.sin(TAU * H.h / S) * 0.022 * (1 - k);
  const P = ex.pelvis;
  P.position.set(shift, HIP_Y - lerp(0.07, 0.2, k) + breath * 0.003, lerp(-0.13, -0.22, k));
  P.rotation.set(lerp(0, -0.18, k), 0, shift * 1.4);

  for (const L of Object.values(ex.legs)) {
    const s = L.side, f = reach(H.h, S, s > 0 ? 0 : 0.5, A.rung);
    // climbing: the ball of the foot on a rung, the knee out to the side; sliding: a boot outside each rail
    ex.solveLeg(L,
      lerp(s * 0.115, s * (w / 2 + 0.015), k),
      lerp(f.y + ANKLE_Y + 0.02, 0.16, k),
      lerp(plane - 0.11 - 0.06 * f.lift, plane - 0.05, k),
      lerp(0.3, -0.25, k), s * lerp(0.42, 0.12, k));
  }

  const lean = lerp(0.13, 0.04, k);
  ex.torso.position.y = TORSO_Y - HIP_Y + breath * 0.004;
  ex.torso.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.008);
  ex.torso.rotation.set(lean, 0, -shift * 1.2);
  // looking up the ladder on the way up, down it on the way down
  ex.headPitch = damp(ex.headPitch, H.sliding ? -0.4 : H.v > 0.2 ? 0.38 : 0.12, 6, dt);
  ex.headYaw = damp(ex.headYaw, 0, 8, dt);
  ex.twist = damp(ex.twist, 0, 8, dt);
  ex.head.rotation.set(-ex.headPitch - lean * 0.6, ex.headYaw, 0, 'YXZ');

  // the hands: root space into the torso's, where the arm solver works
  P.updateMatrix();
  ex.torso.updateMatrix();
  _m.multiplyMatrices(P.matrix, ex.torso.matrix).invert();
  const ka = 1 - Math.exp(-28 * dt);
  for (const arm of Object.values(ex.arms)) {
    const s = arm.side, f = reach(H.h, S, s > 0 ? 0.5 : 0, 5 * A.rung);
    _t.set(lerp(s * 0.17, s * w / 2, k), lerp(f.y, 1.4, k), lerp(plane - 0.03 - 0.05 * f.lift, plane - 0.02, k)).applyMatrix4(_m);
    ex.solveArm(arm, _t, _pole.set(s, -0.55, -0.4), ka);
  }

  // held, not falling: nothing of a jump or a stride is left over when you step off
  ex.lean = damp(ex.lean, ctx.sway || 0, 5, dt);
  ex.root.rotation.z = ex.lean;
  ex.root.rotation.x = 0;
  const base = ex.root.userData.baseScale ?? (ex.root.userData.baseScale = ex.root.scale.x);
  ex.root.scale.setScalar(base);
  ex._grounded = true; ex._vy = 0; ex._speed = 0;
  ex.air = 0; ex.rise = 0; ex.move = 0; ex.stride = 0; ex.stretch = 0; ex.push = 0;
  ex.aimTail(dt, t, clamp((ctx.windStrength ?? 0.3) + k * 0.9, 0, 2), Math.PI);
}
