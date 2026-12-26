// The gallery's look at a dive site from the deck (sea-dive.js; Phase 23.6): a
// ship stopped beside the pale patch and its buoy, on the sea the page has.
// `kind` is the site's kind; `at` is where to look from: `helm` (as the game's
// camera has it, the site ahead), `off` (from in sight of it, 150 m out),
// `above`, `buoy` (close on the buoy) or `over` (the ship lying over it, where
// you go down). `seen=0` is a site not charted yet: no buoy. `ship=0` leaves the
// ship out. Look at it with `view=spot`.
import * as THREE from 'three';
import { Boat } from '../boat.js';
import { buildSiteAtSea } from '../sea-dive.js';
import { ringUniforms } from '../world.js';
import { KINDS } from '../dive-rules.js';
import { UPGRADES, upgradeValue } from '../config.js';

// (yaw 0 stands to the south, looking north; the ship is given as [x, z], her bow to the north)
const PLACES = {
  helm: { ship: [0, 34], x: 0, y: 6, z: 26, span: 34, yaw: 0, pitch: 0.3, fov: 55 },
  off: { ship: [0, 150], x: 0, y: 8, z: 142, span: 34, yaw: 0, pitch: 0.24, fov: 55 },
  above: { ship: [0, 34], x: 0, y: 0, z: 4, span: 62, yaw: 0, pitch: 1.2, fov: 40 },
  buoy: { ship: [0, 34], x: 0, y: 1.8, z: 0, span: 7, yaw: 0.5, pitch: 0.2, fov: 30 },
  over: { ship: [0, 0], x: 0, y: 3, z: 0, span: 40, yaw: 0.6, pitch: 0.5, fov: 40 },
};
export const SITE_PARAMS = ['kind', 'at', 'seen', 'ship'];
export const siteControls = () => [['kind', KINDS], ['at', Object.keys(PLACES)], ['seen', ['0']], ['ship', ['0']]];

export function siteView(q, stage) {
  const warnings = [], group = new THREE.Group();
  let kind = q.kind || 'wreck', at = q.at || 'helm';
  if (!KINDS.includes(kind)) { warnings.push(`kind=${kind} is not a dive site (${KINDS.join(', ')})`); kind = 'wreck'; }
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place (${Object.keys(PLACES).join(', ')})`); at = 'helm'; }
  stage.add(group);
  const S = buildSiteAtSea({ id: `gallery-${kind}`, kind, seed: 210 }), P = PLACES[at], spot = { ...P };
  S.buoy.visible = q.seen !== '0';
  if (at === 'buoy') { spot.x = S.buoy.position.x; spot.z = S.buoy.position.z; }
  group.add(S.group);
  let boat = null, values = null;
  if (q.ship !== '0') {
    boat = new Boat(group, { npc: true });
    const levels = Object.fromEntries(UPGRADES.map((U) => [U.key, 2]));
    values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
    boat.applyUpgrades(levels, values);
    boat.setAnchor('none');
    boat.place(P.ship[0], P.ship[1], Math.PI);
    boat.lookYaw = 0;
  }
  return {
    group, ground: 'sea', warnings, boat, look: { y: 3 }, spot,
    note: `${kind}, ${at}${q.seen === '0' ? ', not charted yet' : ''}`,
    update(dt, t, env) {
      S.ride(0, 0, t);
      ringUniforms.uLight.value.copy(env.light); // (as game.js does each frame for all that lies on the water)
      if (boat) { boat.relWind = 1.8; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, { angle: 0, strength: 0.5 }, 1, env.night, values); }
    },
    dispose() { ringUniforms.uLight.value.set(1, 1, 1); boat?.dispose(); S.group.removeFromParent(); }, // (its geometry and materials are shared with the game's)
  };
}
