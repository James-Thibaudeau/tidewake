// The gallery's look at the northern lights (sea-aurora.js; the curtains are
// the sky dome's shader, sky.js, and the green on the water is ocean.js): a
// ship stopped on a night sea, bow to the north, under lights held at one
// brightness. `at` is where to look from: `north` (from astern, as the game's
// camera has it), `wide` (more of the sky), `side` (the east end of the display,
// where it thins out) or `south` (away from it: only what the sea takes of it).
// `k` is how bright, 0-1 (1 unless said: the swell is 0 to 1 over half a
// minute); `low=1` is the sky as Low quality draws it; `ship=0` leaves the
// ship out. Look at it with `view=spot` and `light=night`.
import * as THREE from 'three';
import { Boat } from '../boat.js';
import { UPGRADES, upgradeValue } from '../config.js';
import { clamp } from '../util.js';

// (yaw 0 looks north: the camera stands to the south of the ship)
const PLACES = {
  north: { x: 0, y: 17, z: -40, span: 73, yaw: 0, pitch: -0.15, fov: 55 },
  wide: { x: 0, y: 34, z: -60, span: 190, yaw: 0, pitch: -0.24, fov: 75 },
  side: { x: 40, y: 17, z: -24, span: 73, yaw: -1.0, pitch: -0.15, fov: 55 },
  south: { x: 0, y: 13, z: 40, span: 73, yaw: Math.PI, pitch: -0.1, fov: 55 },
};
export const AURORA_PLACES = Object.keys(PLACES);

export function auroraView(q, stage) {
  const warnings = [];
  let at = q.at || 'north';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place (${AURORA_PLACES.join(', ')})`); at = 'north'; }
  const k = clamp(Number.isFinite(parseFloat(q.k)) ? parseFloat(q.k) : 1, 0, 1);
  const group = new THREE.Group();
  stage.add(group);
  let boat = null, values = null;
  if (q.ship !== '0') {
    boat = new Boat(group, { npc: true });
    const levels = Object.fromEntries(UPGRADES.map((U) => [U.key, 2]));
    values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
    boat.applyUpgrades(levels, values);
    boat.setAnchor('none');
    boat.place(0, 0, Math.PI); // bow to the north
    boat.lookYaw = 0;
    boat.sailLevel = 1; boat.sailVis = 0.4;
  }
  return {
    group, ground: 'sea', warnings, boat, look: { y: 3.5 }, spot: PLACES[at],
    sky: { aurora: k, low: q.low === '1' },
    note: `${at}, ${Math.round(k * 100)}% bright${q.low === '1' ? ', Low' : ''}`,
    update(dt, t, env) {
      if (boat) { boat.relWind = 1.8; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, { angle: 0, strength: 0.5 }, 1, env.night, values); }
    },
    dispose() { boat?.dispose(); },
  };
}
