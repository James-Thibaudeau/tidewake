// Moonflowers along the shore of Moon Island's bowl (docs/shipped-plans.md, Phase 11):
// low green clumps with a closed bud by day; after dusk the blooms open, pale and
// faintly glowing, like the Elder Grove's fireflies.
//
//   moonflowerSpots(I, ground)       where they grow: [{ x, z, y, s, rot }] in island space
//   buildMoonflowers({ spots, glowMap })   → { group, update(time, night), dispose() }
import * as THREE from 'three';
import { mulberry32, smoothstep, TAU } from './util.js';
import { propMaterial, part, merge } from './props.js';
import { dress, paints } from './dress.js';

/**
 * Clumps of flowers just above the beach, all along the bowl's shore. `ground(x, z)`:
 * the island's height at a point in island space. Seeded by the island, so they are
 * the same every time.
 */
export function moonflowerSpots(I, ground) {
  const F = I.form, rng = mulberry32(I.seed * 13 + 5), spots = [];
  const L = I.coast;
  for (let k = 0; k < L.length; k++) {
    const [x, z] = L[k], N = L[(k + 1) % L.length];
    // the bowl's side of the coast lies on the edge of the disc that was cut out
    if (Math.abs(Math.hypot(x - F.x, z - F.z) - F.r) > F.r * 0.09) continue;
    const tx = N[0] - x, tz = N[1] - z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl; // inland
    for (let n = 0; n < 4; n++) {
      if (rng() < 0.3) continue;
      const d = 6 + rng() * 20, along = (rng() - 0.5) * tl * 1.6;
      const lx = x - I.x + nx * d + (tx / tl) * along, lz = z - I.z + nz * d + (tz / tl) * along, y = ground(lx, lz);
      if (y < 0.8 || y > 7) continue;
      spots.push({ x: lx, z: lz, y, s: 0.8 + rng() * 0.7, rot: rng() * TAU });
    }
  }
  return spots;
}

// leaves and stalks (dress.js); the buds, and the blooms that light up, are only their colour
const MADE = paints({ grass: ['#3f8f58', '#4fa568', '#4a8a52'], plain: ['#dfe9d2'] });

function clumpGeometry() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4;
    parts.push(part(new THREE.IcosahedronGeometry(0.42, 0), i % 2 ? '#3f8f58' : '#4fa568', { x: Math.cos(a) * 0.45, y: 0.22, z: Math.sin(a) * 0.45, sy: 0.55 }));
  }
  parts.push(part(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 5), '#4a8a52', { y: 0.55 }));
  parts.push(part(new THREE.ConeGeometry(0.12, 0.34, 6), '#dfe9d2', { y: 1.1 }));   // the bud
  return merge(dress(parts, MADE));
}
function bloomGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    parts.push(part(new THREE.IcosahedronGeometry(0.26, 0), '#f3f8ff', { x: Math.cos(a) * 0.27, y: 1.18, z: Math.sin(a) * 0.27, sy: 0.32 }));
  }
  parts.push(part(new THREE.IcosahedronGeometry(0.13, 0), '#fff3b8', { y: 1.24 }));
  return merge(parts);
}

export function buildMoonflowers({ spots, glowMap }) {
  const group = new THREE.Group();
  group.name = 'moonflowers';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const clumpGeo = clumpGeometry(), bloomGeo = bloomGeometry();
  const clumps = new THREE.InstancedMesh(clumpGeo, propMaterial, spots.length);
  spots.forEach((S, i) => { m.compose(v.set(S.x, S.y - 0.08, S.z), q.setFromAxisAngle(up, S.rot), sc.setScalar(S.s)); clumps.setMatrixAt(i, m); });
  clumps.computeBoundingSphere();
  // the open blooms: unlit, so they stay pale in the dark
  const bloomMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const blooms = new THREE.InstancedMesh(bloomGeo, bloomMat, spots.length);
  blooms.frustumCulled = false;
  const pts = new Float32Array(spots.length * 3);
  spots.forEach((S, i) => pts.set([S.x, S.y + 1.25 * S.s, S.z], i * 3));
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const glowMat = new THREE.PointsMaterial({ size: 8, map: glowMap, color: 0xcfe4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const glow = new THREE.Points(glowGeo, glowMat);
  glow.frustumCulled = false;
  clumps.userData.lod = 'detail'; blooms.userData.lod = 'detail';
  group.add(clumps, blooms, glow);

  let shown = -1;
  function update(time, night) {
    const open = smoothstep(0.3, 0.7, night);
    glow.visible = open > 0.01;
    glowMat.opacity = open * (0.42 + 0.08 * Math.sin(time * 0.9));
    bloomMat.color.setScalar(0.6 + 0.4 * open);
    if (Math.abs(open - shown) < 0.02 && !(open !== shown && (open === 0 || open === 1))) return;
    shown = open;
    blooms.visible = open > 0.01;
    spots.forEach((S, i) => {
      // each flower opens in its own time
      const o = smoothstep(0, 1, open * 1.4 - 0.4 * ((S.rot / TAU) % 1));
      m.compose(v.set(S.x, S.y - 0.08 + 1.2 * S.s * (1 - o) * 0.2, S.z), q.setFromAxisAngle(up, S.rot), sc.setScalar(S.s * Math.max(0.001, o)));
      blooms.setMatrixAt(i, m);
    });
    blooms.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  const dispose = () => { clumpGeo.dispose(); bloomGeo.dispose(); glowGeo.dispose(); bloomMat.dispose(); glowMat.dispose(); };
  return { group, update, dispose };
}
