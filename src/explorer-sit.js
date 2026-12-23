// The explorer sitting on a bench (Phase 22.6): the seat at the top of a town's way up (ashore/town-bench.js).
// Down onto it, hands on the knees, looking out: slow breaths, a glance round, one foot swinging now and then; and up again.
// Called by Explorer.update after the pose on foot while ctx.sit is set; it uses the explorer's own joints and solvers.
//   ctx.sit = { k, back, high }   k: 0 standing → 1 sat; back: how far behind you the seat's middle is (m); high: the seat's top
import * as THREE from 'three';
import { clamp } from './util.js';
import { HIP_Y, ANKLE_Y } from './outfits.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/** ctx: { sit: { k, back, high } } */
export function poseSit(ex, dt, t, ctx) {
  const S = ctx.sit, k = ease(S.k), P = ex.pelvis, lean = Math.sin(Math.PI * clamp(S.k, 0, 1));
  // back and down onto the seat, bending forward on the way
  const y = HIP_Y + (S.high + 0.1 - HIP_Y) * k, z = -(S.back - 0.06) * k, breath = Math.sin(t * 1.4) * 0.012 * k;
  P.position.set(P.position.x * (1 - k), y, z);
  P.rotation.set(0, 0, P.rotation.z * (1 - k));
  // feet on the ground before the seat, one of them swinging a little every so often
  const swing = k * Math.max(0, Math.sin(t * 0.37)) ** 3 * Math.sin(t * 3.1);
  for (const L of Object.values(ex.legs)) {
    const kick = L.side > 0 ? swing : 0;
    ex.solveLeg(L, L.side * (0.085 + 0.03 * k), ANKLE_Y + 0.05 * Math.abs(kick), z + 0.4 * k + 0.12 * kick, -0.25 * kick, L.side * (0.12 + 0.1 * k));
  }
  ex.torso.rotation.set(0.45 * lean - 0.05 * k + breath, 0, ex.torso.rotation.z * (1 - k));
  // looking out, and round now and then
  ex.head.rotation.set(-0.3 * lean + 0.03 * k - breath, k * (Math.sin(t * 0.31) * 0.28 + Math.sin(t * 0.83) * 0.08), k * Math.sin(t * 0.52) * 0.05, 'YXZ');
  P.updateMatrix(); ex.torso.updateMatrix();
  _m.multiplyMatrices(P.matrix, ex.torso.matrix).invert();
  for (const A of Object.values(ex.arms)) {
    _t.set(A.side * 0.13, S.high + 0.24, z + 0.3).applyMatrix4(_m);
    ex.solveArm(A, _t, _pole.set(A.side, -0.2, -0.7), k);
  }
}
