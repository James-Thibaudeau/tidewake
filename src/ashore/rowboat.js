// The rowboat on an ashore level's beach (rowboat-art.js draws it). The level lays it
// on the sand at the water's edge, where the swell comes and goes: when the sea comes up
// far enough to come aboard, the boat lifts off the sand instead, end by end (its transom
// floats first, its bow stays on the sand until the water reaches it too), and rights
// itself once it is wholly afloat. The painter's last stretch, from the stem head to where
// the rope meets the sand, goes with it; the rest of the rope and the stake are the level's.
// ashore.js builds it from `level.rowboat` (in level space) and runs it every frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, propMaterial, thinOutline } from '../props.js';
import { waveHeight } from '../waves.js';
import { smoothstep } from '../util.js';
import { rowboatBoatParts, PAINTER } from './rowboat-art.js';
import { calmK } from './still-water.js';

// where the boat asks the water, in its own space as it lies (bow -x, transom +x):
// the transom, the bow, both sides amidships and the middle
const ASK = [[1.5, 0], [-1.6, 0], [0, 0.62], [0, -0.62], [0, 0]];
const LONG = 1.5 + 1.6, ACROSS = 0.62 * 2;
// How high the sea may stand in the boat's own space before it lifts: its keel is at
// about 0.04 and the inside of its bottom at 0.12, so the water stays under the planking.
export const WATERLINE = 0.05;
const HEEL = 0.07; // rowboat-art.js lays it over this far onto its bilge; afloat, it rights

/**
 * Where the sea would lift the boat, from the water's height at each of ASK (`w`) and the
 * keel's height as it lies (`base`): { lift, pitch, roll } in its own space (pitch > 0
 * raises the transom, roll > 0 lowers its +z side), all 0 while the sea is below it.
 */
export function rowboatLift(w, base, out = {}) {
  const n = w.map((h) => Math.max(0, h - (base + WATERLINE)));
  out.lift = Math.max(n[4], (n[0] + n[1]) / 2, (n[2] + n[3]) / 2);
  out.pitch = Math.atan2(n[0] - n[1], LONG);
  out.roll = -Math.atan2(n[2] - n[3], ACROSS) - HEEL * smoothstep(0, 0.08, Math.min(n[0], n[1]));
  return out;
}

/**
 * b: { x, y, z, rot } in level space, as the level laid it (rowboatParts' b).
 * calm: the level's still water (its `calm`: still-water.js), if any.
 * Returns { group, update(), dispose() }.
 */
export function buildRowboat(b, calm = null) {
  const parts = rowboatBoatParts();
  if (b.dress) parts.forEach(b.dress); // (what it is made of: beach-surfaces.js)
  const geo = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  geo.computeBoundingSphere();
  const group = new THREE.Group(), boat = new THREE.Group();
  group.name = 'rowboat';
  group.position.set(b.x, b.y - 0.03, b.z);
  group.rotation.y = b.rot;
  boat.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
  group.add(boat);

  // the painter from the stem head down to the sand: a unit rope, stretched between them each frame
  const ropeGeo = part(new THREE.CylinderGeometry(PAINTER.r, PAINTER.r, 1, 6, 1, true).translate(0, 0.5, 0), PAINTER.color);
  b.dress?.(ropeGeo);
  const rope = new THREE.Group();
  rope.add(new THREE.Mesh(ropeGeo, propMaterial), new THREE.Mesh(ropeGeo, thinOutline));
  group.add(rope);

  const cs = Math.cos(b.rot), sn = Math.sin(b.rot), base = b.y - 0.03;
  const at = ASK.map(([x, z]) => [b.x + x * cs + z * sn, b.z - x * sn + z * cs]);
  const still = at.map(([x, z]) => calmK(calm, x, z));
  const w = new Array(ASK.length).fill(0), R = {}, head = new THREE.Vector3(), d = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

  function update() {
    for (let i = 0; i < ASK.length; i++) w[i] = waveHeight(at[i][0], at[i][1]) * still[i];
    rowboatLift(w, base, R);
    boat.position.y = R.lift;
    boat.rotation.set(R.roll, 0, R.pitch);
    boat.updateMatrix();
    head.copy(PAINTER.head).applyMatrix4(boat.matrix);
    d.subVectors(PAINTER.foot, head);
    const len = d.length();
    rope.position.copy(head);
    rope.quaternion.setFromUnitVectors(Y, d.divideScalar(len));
    rope.scale.set(1, len, 1);
  }
  update();
  return { group, update, dispose() { geo.dispose(); ropeGeo.dispose(); } };
}
