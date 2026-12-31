// A waterfall you swim up (ashore/swim.js) as the game's own camera shows it:
// somebody walks into it and swims, by the real rules and the real controller,
// with the camera on their heels, and is stopped where the picture is taken
// (`at=` in subjects.js's `level`):
//   swimfoot   at its foot, about to go in
//   swimup     half way up, between two strokes
//   swimleap   in a leap
//   swimsurge  thrown back by a surge
//   swimsink   let go of, carried down
//   swimtop    just out of it, on the ledge
import * as THREE from 'three';
import { FollowCamera } from '../ashore/camera.js';
import { CharacterController } from '../ashore/controller.js';
import { Swims, swimAt, swimFrame } from '../ashore/swim.js';
import { ASHORE } from '../config.js';

export const SWIM_STOPS = ['swimfoot', 'swimup', 'swimleap', 'swimsurge', 'swimsink', 'swimtop'];

/** Level `lv`'s first fall to swim up, from its stop `at`: { me, swim (ctl.swim, or null), swims (the rules, at that moment), spot }, or null where there is none. `tall`: on a phone held upright. */
export function swimShot(lv, at, tall = false, set = 0) {
  const l = lv.swims?.[0];
  if (!l) return null;
  const cam = new FollowCamera(new THREE.PerspectiveCamera(60, tall ? 0.46 : 1.6, 0.22, 500), lv), ctl = new CharacterController(lv, ASHORE), swims = new Swims(lv, ASHORE);
  const f = swimFrame(l), foot = swimAt(l, l.y0, 0, ASHORE), still = { dx: 0, dy: 0, zoom: 0 }, half = (l.y0 + l.y1) / 2;
  ctl.teleport(foot.x + f.nx * 0.7, l.y0 + 0.05, foot.z + f.nz * 0.7, f.yaw);
  cam.snap(ctl, f.yaw);
  let since = 0;
  // (set off at one point of a surge's round after another, till one meets you half way up)
  if (at === 'swimsurge') swims.t = (set / 12) * ASHORE.swim.surge.every;
  for (let i = 0; i < 60 * 30; i++) {
    const H = ctl.swim, mid = H?.mode === 'on' && H.y > half - 1;
    if (at === 'swimfoot' ? i > 60 : at === 'swimup' ? mid && H.y > half && (H.gait % 1) > 0.35 && !H.knock : at === 'swimleap' ? mid && H.leap > 0 && H.leap < 0.2 : at === 'swimsurge' ? mid && H.knock > 0 && H.knock < 0.2
      : at === 'swimsink' ? since > 0.5 : ctl.grounded && ctl.pos.y > l.y1 - 0.5 && (since += 1 / 60) > 0.4) break;
    const go = at !== 'swimfoot' && !(at === 'swimsink' && (since > 0 || (H && H.y > half + 0.6))) && !(at === 'swimtop' && since > 0);
    if (at === 'swimsink' && !go) since += 1 / 60;
    const input = go ? { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1, jumpPressed: at === 'swimleap' && !!mid } : {};
    if (!swims.update(1 / 60, ctl, input)) ctl.update(1 / 60, input);
    cam.update(1 / 60, ctl, still, true);
  }
  if (at === 'swimsurge' && !ctl.swim && set < 11) return swimShot(lv, at, tall, set + 1);
  const p = cam.camera.position, v = cam.camera.getWorldDirection(new THREE.Vector3()), far = 5;
  return { me: { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, yaw: ctl.yaw }, eye: { x: p.x, y: p.y, z: p.z }, swim: ctl.swim ? { ...ctl.swim } : null, swims,
    spot: { x: p.x + v.x * far, y: p.y + v.y * far, z: p.z + v.z * far, span: 2 * far * Math.tan(Math.PI / 6), yaw: Math.atan2(-v.x, -v.z), pitch: Math.asin(-v.y), fov: 60, exact: true } };
}
