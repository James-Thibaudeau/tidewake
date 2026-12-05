// The explorer picking a flower for the pressed-flower book (ashore/flower-play.js):
// down on one knee, the right hand reaching to the ground in front, a moment's
// tug, and up again with the flower held to the chest. Called by Explorer.update
// after the pose on foot while ctx.pick is set ({ k }: 0 → 1 through the pick);
// it lowers the hips over the standing pose, puts the legs into the kneel and
// bends the body over them, with the explorer's own joints and solvers.
import * as THREE from 'three';
import { clamp } from './util.js';
import { HIP_Y, ANKLE_Y } from './outfits.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();
const ease = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** ctx: { pick: { k } } */
export function posePick(ex, dt, t, ctx) {
  const k = ctx.pick.k;
  // down (0-0.3), reach and pick (0.3-0.6), up with it (0.6-1)
  const down = ease(k / 0.3) * (1 - ease((k - 0.68) / 0.32));
  const reach = ease((k - 0.22) / 0.18) * (1 - ease((k - 0.55) / 0.15));
  const hold = ease((k - 0.5) / 0.15);
  const tug = k > 0.42 && k < 0.55 ? Math.sin((k - 0.42) * 48) * 0.015 : 0;
  // the hips come down to a kneel
  const P = ex.pelvis;
  P.position.y = HIP_Y - 0.36 * down;
  P.position.x *= 1 - down;
  P.rotation.set(0, 0, P.rotation.z * (1 - down));
  // left foot planted forward, knee up; right knee on the ground, toes behind
  const L = ex.legs.left, R = ex.legs.right, sx = (s) => s.side * 0.1;
  ex.solveLeg(L, sx(L), ANKLE_Y, 0.04 + 0.24 * down, 0, L.side * 0.12);
  ex.solveLeg(R, sx(R), ANKLE_Y + 0.05 * down, 0.02 - 0.34 * down, 0.9 * down, R.side * 0.12);
  // the body leans over the knee to reach the ground, and straightens as it comes up
  ex.torso.rotation.x = 0.12 + 0.5 * down * (0.35 + 0.65 * reach);
  ex.torso.rotation.z *= 1 - down;
  ex.head.rotation.x = 0.35 * down;
  // the right hand: to the flower on the ground in front, then up to the chest with it
  ex.pelvis.updateMatrix();
  ex.torso.updateMatrix();
  _m.multiplyMatrices(ex.pelvis.matrix, ex.torso.matrix).invert();
  const A = ex.arms.right, s = A.side;
  const ground = _t.set(s * 0.12, 0.08 + tug, 0.42);                    // root space: the flower, in front of the knee
  const chest = new THREE.Vector3(s * 0.06, HIP_Y - 0.36 * down + 0.38, 0.2);
  _t.lerpVectors(ground, chest, hold).applyMatrix4(_m);
  ex.solveArm(A, _t, _pole.set(s, -0.4, -0.6), Math.max(reach, hold * (1 - ease((k - 0.9) / 0.1))));
}
