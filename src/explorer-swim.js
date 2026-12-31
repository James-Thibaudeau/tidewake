// The explorer swimming up a waterfall (ashore/swim.js): a crawl straight up
// it, one arm reaching over while the other pulls down through the water, a
// flutter of the legs and the shoulders rolling with each stroke; both arms
// together and the body straight in a leap; thrown back with the arms out by a
// surge; and treading water, arms spread, as the fall carries you down.
// Called by Explorer.update in place of the pose on foot while ctx.swim is
// set; it uses the explorer's own joints and its leg and arm solvers.
import * as THREE from 'three';
import { clamp, damp, lerp, TAU } from './util.js';
import { HIP_Y, TORSO_Y } from './outfits.js';
import { ASHORE } from './config.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();
const smooth = (u) => u * u * (3 - 2 * u);

/** ctx: { swim: ctl.swim { l, y, v, mode, leap, knock, gait }, windStrength } */
export function poseSwim(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const H = ctx.swim, P = ASHORE.swim, s = (ex.swimming ||= { leap: 0, knock: 0, up: 0 });
  // how far into a leap, a surge's shove, and swimming up at all (else treading water)
  s.leap = damp(s.leap, H.leap > 0 || H.mode === 'over' ? 1 : 0, H.leap > 0 ? 22 : 9, dt);
  s.knock = damp(s.knock, H.knock > 0 ? 1 : 0, 16, dt);
  s.up = damp(s.up, H.v > 0.4 ? 1 : 0, 9, dt);
  const idle = (1 - s.up) * (1 - s.leap), beat = Math.sin(t * lerp(5, 13, s.up)), roll = Math.sin(Math.PI * H.gait) * 0.26 * s.up * (1 - s.leap) * (1 - s.knock);
  const pel = ex.pelvis;
  pel.position.set(0, HIP_Y + 0.03 * Math.sin(TAU * H.gait) * s.up, lerp(0.03, -0.1, s.knock));
  pel.rotation.set(lerp(-0.1, 0, s.leap) - 0.3 * s.knock, roll * 0.5, 0);

  // the legs: a flutter, straight out behind (below), together in a leap, bent up in front when you are thrown back
  for (const L of Object.values(ex.legs)) {
    const f = L.side * beat, bend = 0.16 * idle + 0.3 * s.knock;
    ex.solveLeg(L,
      L.side * lerp(0.1 + 0.07 * idle, 0.05, s.leap),
      0.1 + bend + 0.05 * f * (1 - s.leap),
      0.2 + 0.17 * f * (1 - s.leap) + 0.1 * s.knock - 0.05 * s.leap,
      0.95, L.side * 0.1);
  }

  const lean = lerp(0.1, 0, s.leap) - 0.25 * s.knock;
  ex.torso.position.y = TORSO_Y - HIP_Y;
  ex.torso.scale.set(1, 1 + 0.02 * s.leap, 1);
  ex.torso.rotation.set(lean, roll, 0);
  // looking up the fall, down as you are carried down it
  ex.headPitch = damp(ex.headPitch, s.knock > 0.5 ? -0.1 : H.v < -P.sink * 1.4 ? -0.45 : lerp(0.2, 0.6, s.up), 7, dt);
  ex.headYaw = damp(ex.headYaw, 0, 8, dt);
  ex.twist = damp(ex.twist, 0, 8, dt);
  ex.head.rotation.set(-ex.headPitch - lean * 0.6, -roll * 0.6, 0, 'YXZ');

  // the arms: root space into the torso's, where the arm solver works
  pel.updateMatrix();
  ex.torso.updateMatrix();
  _m.multiplyMatrices(pel.matrix, ex.torso.matrix).invert();
  const ka = 1 - Math.exp(-26 * dt);
  for (const arm of Object.values(ex.arms)) {
    const side = arm.side, q = (((H.gait / 2 + (side > 0 ? 0 : 0.5)) % 1) + 1) % 1;
    // the first half of its round it pulls down in front of you, the second it comes up and over, out to the side
    const pull = q < 0.5, u = smooth(pull ? q * 2 : q * 2 - 1);
    let x = side * (pull ? lerp(0.16, 0.24, u) : 0.24 + 0.22 * Math.sin(Math.PI * u)), y = pull ? lerp(1.98, 0.92, u) : lerp(0.92, 1.98, u), z = pull ? 0.12 + 0.24 * Math.sin(Math.PI * u) : -0.04 + 0.1 * u;
    // treading water: out to the sides, sculling
    const tread = idle * (1 - s.knock);
    x = lerp(x, side * (0.5 + 0.06 * Math.sin(t * 4)), tread); y = lerp(y, 1.2 + 0.07 * Math.sin(t * 4 + 1.2), tread); z = lerp(z, 0.2, tread);
    // a leap: both straight up; a surge: flung wide
    x = lerp(x, side * 0.09, s.leap); y = lerp(y, 2.04, s.leap); z = lerp(z, 0.1, s.leap);
    x = lerp(x, side * 0.6, s.knock); y = lerp(y, 1.62, s.knock); z = lerp(z, 0.12, s.knock);
    _t.set(x, y, z).applyMatrix4(_m);
    ex.solveArm(arm, _t, _pole.set(side, lerp(-0.4, 0.2, s.leap), -0.45), ka);
  }

  // held by the water, not falling: nothing of a jump or a stride is left over when you climb out
  ex.lean = damp(ex.lean, 0, 5, dt);
  ex.root.rotation.z = ex.lean;
  ex.root.rotation.x = 0;
  const base = ex.root.userData.baseScale ?? (ex.root.userData.baseScale = ex.root.scale.x);
  ex.root.scale.setScalar(base);
  ex._grounded = true; ex._vy = 0; ex._speed = 0;
  ex.air = 0; ex.rise = 0; ex.move = 0; ex.stride = 0; ex.stretch = 0; ex.push = 0;
  ex.aimTail(dt, t, clamp(0.5 + Math.abs(H.v) * 0.2, 0, 2), Math.PI);
}
