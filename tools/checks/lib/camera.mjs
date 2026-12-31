// The camera on foot, stood somewhere and looked at (townplay, festival): `eyes()` gives `look(L, Q, k, aspect, slow)`: whoever
// stands at Q ({ x, y, z, yaw }) on level L, turned k * 45° from its yaw, on a screen of that shape, once it has settled.
//   far      how far from you it is (what it looks at, past your shoulder and all)
//   inside   does it look out from inside something? (a wall, a counter: half a metre on from where it is)
//   turns    how often it went in and out in the second after it settled (it shouldn't hunt)
//   back     is it so near that it looks into your back, with nothing to the side of it?
import { load } from './source.mjs';

export async function eyes() {
  const { FollowCamera } = await load('ashore/camera.js'), { CharacterController } = await load('ashore/controller.js'), { ASHORE } = await load('config.js'), { inPlan, spanOf } = await load('ashore/town-ways.js');
  let of = null, boxes = [];
  return (L, Q, k, aspect, slow = false) => {
    if (of !== L) { of = L; boxes = L.colliders.filter((c) => c.type === 'obox' && c.tag !== 'air' && c.tag !== 'rail' && Math.max(c.h[0], c.h[2]) > 0.6); }
    const eye = { set(x, y, z) { Object.assign(this, { x, y, z }); } }, cam = new FollowCamera({ aspect, fov: 60, position: eye, lookAt() {} }, L), ctl = new CharacterController(L, ASHORE), yaw = Q.yaw + (k * Math.PI) / 4;
    ctl.teleport(Q.x, Q.y + 0.05, Q.z, yaw);
    cam.snap(ctl, yaw);
    let turns = 0, was = 0, from = cam.cur;
    for (let f = 0; f < (slow ? 180 : 60); f++) {
      ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false);
      if (f < (slow ? 60 : 20)) { from = cam.cur; continue; }   // (it settles first: in the bull ring's gateway, as narrow as it is, that takes it two seconds; then it is watched for four)
      const go = Math.abs(cam.cur - from) > 0.02 ? Math.sign(cam.cur - from) : 0;
      if (go) { if (was && go !== was) turns++; was = go; from = cam.cur; }
    }
    const P = cam.past, T = cam.target, d = [T.x + P.x - eye.x, T.y + P.y - eye.y, T.z + P.z - eye.z], far = Math.hypot(...d), [x, y, z] = ['x', 'y', 'z'].map((e, i) => eye[e] + (d[i] / far) * 0.5);
    return { far, turns, back: !(far > 1.5 || (far > 1 && (Math.abs(P.s) > 0.28 || (aspect < 1 && P.y > 0.35)))), inside: boxes.some((c) => inPlan(c, x, z, -0.02) && spanOf(c)[0] < y && spanOf(c)[1] > y) };
  };
}
