// A cave of a generated level (ashore/caves.js) as the game's own camera shows
// it: somebody is walked along it by the real controller, with the camera on
// their heels, and stopped where the picture is taken (`at=` in subjects.js's
// `level`):
//   cavein     a little way in from where you come in
//   cavemid    half way
//   cavelast   with the way out in front
//   caveend    at the back of a blind one
import * as THREE from 'three';
import { FollowCamera } from '../ashore/camera.js';
import { CharacterController } from '../ashore/controller.js';
import { ASHORE } from '../config.js';

const STOPS = { cavein: 0.22, cavemid: 0.5, cavelast: 0.8, caveend: 0.97 };
export const CAVE_STOPS = Object.keys(STOPS);

/** Level `lv`'s cave number `n` seen from its stop `at`: { me: { x, y, z, yaw }, spot } (spot: a close-up for the `spot` view), or null where there is no cave. `tall`: on a phone held upright. */
export function caveShot(lv, at, n = 0, tall = false) {
  const c = lv.layout?.caves?.[n];
  if (!c) return null;
  const cam = new FollowCamera(new THREE.PerspectiveCamera(60, tall ? 0.46 : 1.6, 0.22, 500), lv), ctl = new CharacterController(lv, ASHORE);
  const from = c.pts[0], x = from.x - from.tx * 2, z = from.z - from.tz * 2, yaw = Math.atan2(from.tx, from.tz), still = { dx: 0, dy: 0, zoom: 0 };
  ctl.teleport(x, lv.groundAt(x, z, c.y + 0.5) + 0.05, z, yaw);
  cam.snap(ctl, yaw);
  const stop = c.pts[Math.round((c.pts.length - 1) * STOPS[at])];
  let k = 0;
  for (let i = 0; i < 60 * 40 && Math.hypot(ctl.pos.x - stop.x, ctl.pos.z - stop.z) > 0.5; i++) {
    while (k < c.pts.length - 1 && Math.hypot(ctl.pos.x - c.pts[k].x, ctl.pos.z - c.pts[k].z) < 0.9) k++;
    const dx = c.pts[k].x - ctl.pos.x, dz = c.pts[k].z - ctl.pos.z, l = Math.hypot(dx, dz) || 1;
    ctl.update(1 / 60, { wishX: dx / l, wishZ: dz / l, run: false });
    cam.update(1 / 60, ctl, still, true);
  }
  const p = cam.camera.position, v = cam.camera.getWorldDirection(new THREE.Vector3()), far = 5;
  return { me: { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, yaw: ctl.yaw }, eye: { x: p.x, y: p.y, z: p.z }, back: Math.hypot(p.x - ctl.pos.x, p.y - ctl.pos.y - 1.3, p.z - ctl.pos.z),
    spot: { x: p.x + v.x * far, y: p.y + v.y * far, z: p.z + v.z * far, span: 2 * far * Math.tan(Math.PI / 6), yaw: Math.atan2(-v.x, -v.z), pitch: Math.asin(-v.y), fov: 60, exact: true } };
}
