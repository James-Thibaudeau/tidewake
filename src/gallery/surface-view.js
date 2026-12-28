// The gallery's look at what things are made of (Phase 25.5: render/surfaces.js): every surface on a ball and on a
// block, in a row or alone. `kind` is which (`all`: the lot); under any light and weather, as anything else.
// The sheets are `surfaces`, `surfaces-ship`, `surfaces-beach` and `surfaces-islands`.
import * as THREE from 'three';
import { SURFACE_NAMES } from '../render/surfaces.js';
import { madeOf } from '../render/surface-geo.js';
import { toon } from '../toon.js';

export const SURFACE_CHOICES = [...SURFACE_NAMES, 'all'];
// a colour each, about what the game paints such a thing
const PAINT = { plain: '#c9c2b4', wood: '#9a6a3c', planed: '#b8322a', spar: '#7a4a24', sailcloth: '#f2ead6', rope: '#b08d57', stone: '#8d8f94', masonry: '#a9a295', sand: '#ecd9a0', wetSand: '#b89f70', earth: '#8a6242', grass: '#5fae3c', leaf: '#3f8f3a', bark: '#6d4a2c', snow: '#f3f8ff', ice: '#a9d8ee', plaster: '#efe4cc', tile: '#c2502e', brass: '#e2ab35', iron: '#4a5260', glass: '#7fb8d8', skin: '#e8b48c', cloth: '#3f6fb0', cliff: '#8f8478', ash: '#3b3638', leather: '#5a3820', hide: '#4a6f8c', shell: '#d9643c', thatch: '#c9a55a', brick: '#b0705a', roof: '#4f6272', boards: '#7a3a34', drawn: '#cfc3a8' };
const ROW = 6, GAP = 2.6;

export function surfaceView(q, stage) {
  const warnings = [];
  let kind = q.kind || 'all';
  if (!SURFACE_CHOICES.includes(kind)) { warnings.push(`kind=${kind} is not a surface (${SURFACE_CHOICES.join(', ')})`); kind = 'all'; }
  const group = new THREE.Group(), made = [], names = kind === 'all' ? SURFACE_NAMES : [kind];
  stage.add(group);
  const across = Math.min(names.length, ROW) - 1, deep = Math.ceil(names.length / ROW) - 1;
  names.forEach((name, i) => {
    const mat = toon(PAINT[name]), x = ((i % ROW) - across / 2) * GAP, z = (Math.floor(i / ROW) - deep / 2) * GAP;
    const ball = new THREE.Mesh(madeOf(new THREE.SphereGeometry(0.62, 40, 28), name, 1), mat), block = new THREE.Mesh(madeOf(new THREE.BoxGeometry(1, 0.9, 1), name, 0), mat);
    ball.position.set(x - 0.55, 0.62, z + 0.5); block.position.set(x + 0.55, 0.45, z - 0.35);
    for (const m of [ball, block]) { m.castShadow = m.receiveShadow = true; group.add(m); }
    made.push(mat, ball.geometry, block.geometry);
  });
  return {
    group, ground: 'floor', warnings, note: kind === 'all' ? SURFACE_NAMES.join(', ') : kind,
    spot: { x: 0, y: 0.5, z: 0, span: kind === 'all' ? 14.5 : 2.6, yaw: kind === 'all' ? 0.1 : 0.35, pitch: kind === 'all' ? 0.75 : 0.35 },
    dispose() { for (const m of made) m.dispose(); },
  };
}
