// The explorer on a vine (ashore/vines.js): hanging by both hands from its
// knot, the body a little behind the hands and the legs trailing the swing,
// tucking up as it tops out. Called by Explorer.update in place of the pose
// on foot while ctx.vine is set; it uses the explorer's own joints and its
// leg and arm solvers.
import * as THREE from 'three';
import { clamp, damp } from './util.js';
import { HIP_Y, ANKLE_Y, TORSO_Y } from './outfits.js';
import { ASHORE } from './config.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();

/** ctx: { vine: ctl.vine { v, a, w, dir }, windStrength } */
export function poseVine(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const H = ctx.vine, A = ASHORE.vine;
  // the swing as the explorer feels it: forward is the way they face
  const sp = clamp(H.w * H.v.grip * H.dir / 8, -1, 1), out = clamp(H.a * H.dir / A.max, -1, 1);
  // legs lag behind the hands on the way through, and tuck at each end
  const trail = ex.vineTrail = damp(ex.vineTrail ?? 0, -sp * 0.42, 9, dt);
  const tuck = ex.vineTuck = damp(ex.vineTuck ?? 0, Math.abs(out) * (1 - Math.abs(sp)), 6, dt);
  const breath = Math.sin(t * 2.3);
  const P = ex.pelvis;
  P.position.set(0, HIP_Y + 0.02 + breath * 0.003, trail * 0.35);
  P.rotation.set(-trail * 0.9, 0, 0);
  for (const L of Object.values(ex.legs)) {
    const s = L.side;
    ex.solveLeg(L, s * 0.1, ANKLE_Y + 0.1 + tuck * 0.22 + (s > 0 ? 0.03 : 0), trail * 1.05 + s * 0.05 - tuck * 0.12, 0.7 - trail, s * 0.1);
  }
  ex.torso.position.y = TORSO_Y - HIP_Y + breath * 0.004;
  ex.torso.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.008);
  ex.torso.rotation.set(trail * 0.5, 0, 0);
  // looking where the swing is going
  ex.headPitch = damp(ex.headPitch, 0.1 + 0.25 * out, 6, dt);
  ex.headYaw = damp(ex.headYaw, 0, 8, dt);
  ex.twist = damp(ex.twist, 0, 8, dt);
  ex.head.rotation.set(-ex.headPitch, ex.headYaw, 0, 'YXZ');

  // the hands, one over the other on the knot: root space into the torso's, where the arm solver works
  P.updateMatrix();
  ex.torso.updateMatrix();
  _m.multiplyMatrices(P.matrix, ex.torso.matrix).invert();
  const ka = 1 - Math.exp(-28 * dt);
  for (const arm of Object.values(ex.arms)) {
    const s = arm.side;
    _t.set(s * 0.035, A.hang + (s > 0 ? 0.05 : -0.05), 0.02).applyMatrix4(_m);
    ex.solveArm(arm, _t, _pole.set(s, -0.2, 0.6), ka);
  }

  // held, not falling: nothing of a jump or a stride is left over when you let go
  ex.lean = damp(ex.lean, 0, 5, dt);
  ex.root.rotation.z = ex.lean;
  ex.root.rotation.x = 0;
  const base = ex.root.userData.baseScale ?? (ex.root.userData.baseScale = ex.root.scale.x);
  ex.root.scale.setScalar(base);
  ex._grounded = true; ex._vy = 0; ex._speed = 0;
  ex.air = 0; ex.rise = 0; ex.move = 0; ex.stride = 0; ex.stretch = 0; ex.push = 0;
  ex.aimTail(dt, t, clamp((ctx.windStrength ?? 0.3) + Math.abs(sp) * 1.2, 0, 2), sp >= 0 ? Math.PI : 0);
}
