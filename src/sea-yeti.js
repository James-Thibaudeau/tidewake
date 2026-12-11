// The Yeti from the sea (Phase 20.5): once he's free (`env.yeti`, from game.js:
// yeti.js seaEnv), a big white figure sitting on the rim of his plateau on
// Whaler's Fell, watching the sea; now and then he waves, and now and then he
// throws a snowball at nothing. Before, there is nothing on the island but the
// whaler's wreck on its beach (the island's own decor). He is the same Yeti as
// ashore (ashore/yeti-art.js), drawn YETI.sea.scale times his size so he reads
// from the water. Authored in island space: his spot is the plateau's rim
// (YETI.rim) carried out to sea (yetiToSea), on the island as drawn.
import * as THREE from 'three';
import { YETI } from './config.js';
import { buildYeti } from './ashore/yeti-art.js';
import { buildYetiPlateau, yetiToSea } from './ashore/yeti-layout.js';

/** Where he sits at sea, in island space: { x, z, yaw }. */
export function seaYetiSpot(I) {
  const T = buildYetiPlateau(), r = T.rim, p = yetiToSea(I, r.x, r.z);
  return { x: p.x - I.x, z: p.z - I.z, yaw: r.yaw + I.yeti.turn };
}

/** Him on the rim of island I. `ground(x, z)`: the island as drawn, in island space. */
export function buildYetiSea(I, ground) {
  const spot = seaYetiSpot(I), him = buildYeti();
  him.group.name = 'sea:yeti';
  him.group.position.set(spot.x, ground(spot.x, spot.z) - 0.2, spot.z);
  him.group.rotation.y = spot.yaw;
  him.group.scale.setScalar(YETI.sea.scale);
  him.group.visible = false;
  // (the net was left in a heap where he sat: none here)
  him.leaveNet(new THREE.Group());
  him.update(0, 0, { pose: 'sit', net: 1, mood: 1, snap: true });
  const act = { pose: 'sit', k: 0, mood: 1, ball: false, net: 1 };
  let last = 0;
  return {
    group: him.group,
    update(time, night, boat, env) {
      const on = !!env?.yeti;
      him.group.visible = on;
      if (!on) return;
      // only near enough to see him move: a wave every so often, and now and then a throw at nothing
      const dt = Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (boat) {
        const p = him.group.getWorldPosition(_v);
        if (Math.hypot(p.x - boat.x, p.z - boat.z) > 600) return;
      }
      const c = time % 17;
      if (c < 2.6) { act.pose = 'wave'; act.k = 0; act.ball = false; }
      else if (c > 12 && c < 13.4) { const q = (c - 12) / 1.4; act.pose = q < 0.6 ? 'scoop' : 'throw'; act.k = q < 0.6 ? q / 0.6 : ((q - 0.6) / 0.4) * 0.9; act.ball = q > 0.35 && q < 0.9; }
      else { act.pose = 'sit'; act.k = 0; act.ball = false; }
      him.update(dt, time, act);
    },
    dispose() { him.dispose(); },
  };
}
const _v = new THREE.Vector3();
