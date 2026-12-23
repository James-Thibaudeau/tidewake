// The gallery's `near` subject (Phase 24.6b): what a town's near kit has that stands about, side by side on a
// plain floor, close enough to look at: `set=signs` the keepers' signs on a wall and the notice board,
// `set=goods` what each keeper has out along their front, `set=street` what stands on the quay, on the square
// and by the doors. `port` is a port, or a palette no port has yet (town-styles.js's TRIALS); `low=1` is Low.
import * as THREE from 'three';
import { propMaterial, thinOutline, initProps } from '../props.js';
import { TRIALS, specOf, townSpec } from '../town-styles.js';
import { batch, emit, stood } from '../town-shapes.js';
import { nearKit, nearPaint, seenOnLow } from '../town-near.js';
import { KIT_PORTS } from './town-kit.js';

const SETS = ['signs', 'goods', 'street'], STREET = ['bench', 'pump', 'nets', 'lobsterPots', 'barrels', 'crate', 'flowerPot'];
export const NEAR_PARAMS = ['port', 'set', 'low'];
export const nearControls = () => [['port', KIT_PORTS], ['set', SETS], ['low', ['1']]];

export function nearView(q, stage) {
  initProps();
  const warnings = [], low = q.low === '1';
  let name = KIT_PORTS.find((k) => k.toLowerCase() === (q.port || 'Port Haven').toLowerCase()), set = q.set || 'signs';
  if (!name) { warnings.push(`port=${q.port} has no near kit (${KIT_PORTS.join(', ')})`); name = 'Port Haven'; }
  if (!SETS.includes(set)) { warnings.push(`set=${set} is not one of ${SETS.join(', ')}`); set = 'signs'; }
  const spec = townSpec(name) || specOf(name, TRIALS[name]), K = nearKit({ style: spec.style, spec }), B = batch();
  const put = (parts, x, z = 0, yaw = 0) => emit(B, { x, y: 0, z, yaw }, parts.map(stood).filter((p) => !low || seenOnLow(p)), nearPaint(K, spec.colors, 7));
  let width;
  if (set === 'signs') {
    const ids = Object.keys(K.signs), gap = 1.6;
    width = ids.length * gap + 3.2;
    put([['box', 'wall', ids.length * gap, 3.0, 0.2, 0, 0, -0.1]], -1.6);
    ids.forEach((id, i) => put(K.signs[id], -1.6 + (i - (ids.length - 1) / 2) * gap));
    put(K.board, width / 2 - 1.3, 0.3);
  } else {
    // (each once, two rows deep where there are many)
    const kinds = [...new Set(set === 'goods' ? Object.values(K.goods).flat() : STREET.map((k) => K.instead?.[k] || k))], per = Math.ceil(kinds.length / 2), gap = 2.5;
    width = per * gap;
    kinds.forEach((k, i) => put(K.things[k], ((i % per) - (per - 1) / 2) * gap, i < per ? -1.6 : 1.2));
  }
  const A = B.done(), g = new THREE.BufferGeometry(), root = new THREE.Group();
  g.setAttribute('position', new THREE.BufferAttribute(A.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(A.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(A.color, 3));
  const mesh = new THREE.Mesh(g, propMaterial);
  mesh.castShadow = true; mesh.receiveShadow = true;
  root.add(mesh);
  if (!low) root.add(new THREE.Mesh(g, thinOutline));
  stage.add(root);
  return {
    group: root, ground: 'floor', warnings, spot: { x: 0, y: set === 'signs' ? 1.6 : 0.9, z: 0, span: width * 0.72, yaw: set === 'signs' ? 0.6 : 0.25, pitch: set === 'signs' ? 0.05 : 0.35 },
    note: `${name}'s near kit (${spec.style}, ${spec.palette}), ${set}: ${A.triangles} triangles`,
    dispose() { g.dispose(); },
  };
}
