// The explorer pushing a boulder (ashore/boulders.js): leaning in, both hands
// flat on it, with the short steps the boulder's pace gives the walk. Called
// by Explorer.update after the pose on foot while ctx.push is set: the legs
// are the walk's own, and this bends the body over them and puts the hands
// where the rock is. It uses the explorer's own joints and its arm solver.
import * as THREE from 'three';
import { clamp, damp } from './util.js';
import { ASHORE } from './config.js';

const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _pole = new THREE.Vector3();

/** ctx: { push: ctl.push { b } } (b.top: the boulder's; or b.hands, how high the hands go: the cairn's stone, ashore/cairn-play.js) */
export function posePush(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const b = ctx.push.b;
  // 0 walking → 1 pushing: eased in, so the hands come up to it
  const k = ex.pushing = damp(ex.pushing || 0, 1, 12, dt);
  const heave = Math.sin(t * 7) * 0.015;
  ex.torso.rotation.x += (0.3 + heave) * k;
  ex.head.rotation.x -= 0.2 * k;
  // the hands: root space into the torso's, where the arm solver works
  ex.pelvis.updateMatrix();
  ex.torso.updateMatrix();
  _m.multiplyMatrices(ex.pelvis.matrix, ex.torso.matrix).invert();
  const y = b.hands ?? clamp(b.top - 0.12, 0.6, 1.1), z = ASHORE.radius + 0.1;
  for (const arm of Object.values(ex.arms)) {
    const s = arm.side;
    _t.set(s * 0.19, y + heave, z).applyMatrix4(_m);
    ex.solveArm(arm, _t, _pole.set(s, -0.5, -0.45), k);
  }
}
