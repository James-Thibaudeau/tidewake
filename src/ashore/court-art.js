// How the drowned court looks (Phase 23.7): what stands in it that is only
// there to be seen or walked round (level.court, court-layout.js), in the stone
// of the Sunken Temple above it (temple-art.js's colours), greened by the sea:
//   walls      masonry, ruined along the top, with rows of carved fish, every
//              one of them slightly disappointed
//   columns    fluted, whole or broken; the fallen one you hop over; the three
//              whose capitals you cross
//   statues    robed, with seaweed for beards, one lost to its waist with its
//              head on the sand; and the great seated one on its terrace
//   paving     worn slabs showing through the sand
// Every solid thing is drawn on its own collider. Parts are dive-kit.js's, so
// they take the water's light; dive-art.js merges them with the rest.
import * as THREE from 'three';
import { jitter } from '../props.js';
import { TAU } from '../util.js';
import { C } from './temple-art.js';
import { solid, soft, grassParts } from './dive-kit.js';
import { KIND } from './dive-water.js';

const STONE = '#c9c3a0', STONE2 = '#b7b28f', STONE3 = '#a3a081', SHADE = '#8a8a70', DARK = '#5f6656';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/**
 * A carved fish `s` m long or so on a wall: at (x, y, z), standing out of the
 * wall along yaw `ry`, swimming to its right (dir 1) or left (-1).
 */
export function carvedFish(x, y, z, ry, dir, s, low = false) {
  const cs = Math.cos(ry), sn = Math.sin(ry), at = (lx, ly, lz, t = {}) => ({ x: x + (lx * cs * dir + lz * sn) * s, y: y + ly * s, z: z + (-lx * sn * dir + lz * cs) * s, ry, ...t });
  return [
    solid(new THREE.IcosahedronGeometry(1, low ? 0 : 1), STONE, at(0.06, 0, 0, { sx: 0.46 * s, sy: 0.27 * s, sz: 0.1 * s })),
    solid(new THREE.ConeGeometry(0.26, 0.34, 4), STONE2, at(-0.52, 0, 0.01, { rz: dir * -Math.PI / 2, sx: s, sy: s, sz: 0.28 * s })),
    solid(box(0.08, 0.08, 0.05), DARK, at(0.3, 0.05, 0.085, { s })),
    // the brow turned down at its outer end, and the mouth, as the temple's (temple-art.js)
    solid(box(0.18, 0.035, 0.05), SHADE, at(0.3, 0.13, 0.08, { s, rz: dir * 0.35 })),
    solid(box(0.14, 0.03, 0.05), DARK, at(0.41, -0.09, 0.06, { s, rz: dir * -0.5 })),
  ];
}

/** A fluted column from y0 to y1 at (x, z), its top broken off or finished with a capital. */
function columnParts(x, z, r, y0, y1, broken, seed, slab = 0) {
  const P = [], cap = broken ? 0 : slab ? 0.95 : 0.9, h = y1 - cap - y0, g = new THREE.CylinderGeometry(r * 0.92, r, h, 20, Math.max(1, Math.round(h / 1.4))), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.055 * Math.cos(a * 10);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    if (broken && p.getY(i) > h / 2 - 0.01) p.setY(i, h / 2 - 0.12 - 0.28 * (0.5 + 0.5 * Math.sin(a * 3 + seed)));
  }
  g.computeVertexNormals();
  P.push(solid(g, STONE, { x, y: y0 + h / 2, z, c2: STONE3, split: 0.35, soft: 0.3 }, KIND.weedy));
  if (broken) return P;
  const top = y1 - (slab ? 0.42 : 0.36), half = slab || r * 1.35;
  P.push(solid(new THREE.CylinderGeometry(half * 0.95, r * 0.95, cap - (y1 - top), 16), STONE2, { x, y: (top + y1 - cap) / 2, z }, KIND.weedy));
  P.push(solid(box(half * 2, y1 - top, half * 2), STONE, { x, y: (top + y1) / 2, z }, KIND.block));
  return P;
}

/** Strands of weed hanging from (x, y, z), spread `wide` across the way it faces (yaw a): { a statue's beard }. */
function beard(x, y, z, a, wide, len, n, rng) {
  const P = [];
  for (let k = 0; k < n; k++) {
    const u = (k / (n - 1) - 0.5) * wide, l = len * (0.65 + rng() * 0.45) * (1 - 0.5 * Math.abs(u / wide)), g = new THREE.ConeGeometry(0.085 * (len / 1.1), l, 4, 3).rotateX(Math.PI).translate(0, -l / 2, 0);
    P.push(soft(g, k % 2 ? C.weed : C.weed2, { x: x + Math.cos(a) * u, y, z: z - Math.sin(a) * u, ry: a, sz: 0.6 }, { foot: y, tall: -l, amp: 0.09 }));
  }
  return P;
}

/** A robed statue 3.4 m tall (times k) on the sand at y, facing yaw a. { solid, soft } */
function statue(S, y, rng, seed) {
  const k = S.k * 1.55, a = S.a, fx = Math.sin(a), fz = Math.cos(a), hard = [], sway = [];
  const at = (f, u, s = 0, t = {}) => ({ x: S.x + (fx * f + fz * s) * k, y: y + u * k, z: S.z + (fz * f - fx * s) * k, ry: a, ...t });
  hard.push(solid(box(0.92 * k, 0.24 * k, 0.92 * k), STONE3, at(0, 0.04), KIND.block, a));
  const folds = (r0, r1, h) => { const g = new THREE.CylinderGeometry(r0, r1, h, 18, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.atan2(p.getZ(i), p.getX(i)), m = 1 + 0.07 * Math.cos(q * 9); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); } g.computeVertexNormals(); return g; };
  if (S.broken) {
    // broken off at the waist: its head lies beside it, looking up
    hard.push(solid(folds(0.31 * k, 0.42 * k, 0.62 * k), STONE, at(0, 0.45), KIND.weedy));
    hard.push(solid(jitter(new THREE.IcosahedronGeometry(0.3 * k, 1), 0.03, seed), STONE2, at(0.95, 0.08, 0.35), KIND.weedy));
    hard.push(solid(box(0.1 * k, 0.12 * k, 0.16 * k), STONE, at(0.95, 0.36, 0.35)));
    for (const s of [-1, 1]) hard.push(solid(box(0.11 * k, 0.04 * k, 0.07 * k), DARK, at(1.04, 0.32, 0.35 + s * 0.12)));
    sway.push(...grassParts(...Object.values(at(0.7, 0.05, 0.45)).slice(0, 3), 0.7, rng, C.weed));
    return { solid: hard, soft: sway };
  }
  hard.push(solid(folds(0.28 * k, 0.42 * k, 1.35 * k), STONE, at(0, 0.82), KIND.weedy));
  hard.push(solid(new THREE.CylinderGeometry(0.22 * k, 0.35 * k, 0.32 * k, 12), STONE2, at(0, 1.58), KIND.weedy));
  // hands folded in front, and the head: brows, nose, two dark eyes
  for (const s of [-1, 1]) hard.push(solid(new THREE.CylinderGeometry(0.09 * k, 0.11 * k, 0.62 * k, 8), STONE2, at(0.2, 1.22, s * 0.21, { rz: 0, rx: 0.7 }), KIND.weedy));
  hard.push(solid(jitter(new THREE.IcosahedronGeometry(0.27 * k, 2), 0.02, seed), STONE, at(0.03, 1.93), KIND.weedy));
  hard.push(solid(box(0.09 * k, 0.17 * k, 0.12 * k), STONE2, at(0.29, 1.9)), solid(box(0.4 * k, 0.055 * k, 0.1 * k), STONE2, at(0.25, 2.03)));
  for (const s of [-1, 1]) hard.push(solid(box(0.085 * k, 0.045 * k, 0.05 * k), DARK, at(0.262, 1.965, s * 0.105)));
  sway.push(...beard(S.x + fx * 0.27 * k, y + 1.82 * k, S.z + fz * 0.27 * k, a, 0.42 * k, 0.85 * k, 7, rng));
  sway.push(...grassParts(S.x, y + 2.15 * k, S.z, 0.4, rng, C.weed2));
  return { solid: hard, soft: sway };
}

/** The great seated one: a king or a harbourmaster, nobody knows. */
function seated(S, y, rng) {
  const hard = [], sway = [], at = (f, u, s = 0, t = {}) => ({ x: S.x + s, y: y + u, z: S.z + f, ...t });
  hard.push(solid(box(3.1, 1.4, 1.9), STONE3, at(-0.3, 0.7), KIND.block), solid(box(3.1, 3.1, 0.5), STONE2, at(-1.05, 2.0), KIND.block));
  hard.push(solid(new THREE.CylinderGeometry(0.8, 1.0, 2.1, 14), STONE, at(-0.25, 2.35, 0, { sz: 0.75 }), KIND.weedy));
  for (const s of [-1, 1]) {
    hard.push(solid(box(0.72, 0.62, 1.5), STONE, at(0.4, 1.7, s * 0.52), KIND.weedy), solid(box(0.66, 1.4, 0.6), STONE2, at(0.95, 0.72, s * 0.52), KIND.weedy), solid(box(0.7, 0.26, 0.85), STONE, at(1.0, 0.13, s * 0.52)));
    hard.push(solid(new THREE.CylinderGeometry(0.2, 0.25, 1.2, 9), STONE2, at(0.05, 2.75, s * 0.95, { rx: 0.55, rz: s * 0.2 }), KIND.weedy), solid(box(0.42, 0.24, 0.55), STONE, at(0.75, 2.1, s * 0.62)));
  }
  hard.push(solid(jitter(new THREE.IcosahedronGeometry(0.62, 2), 0.03, 77), STONE, at(-0.1, 3.95), KIND.weedy));
  hard.push(solid(box(0.2, 0.4, 0.26), STONE2, at(0.5, 3.88)), solid(box(0.95, 0.12, 0.22), STONE2, at(0.42, 4.18)));
  for (const s of [-1, 1]) hard.push(solid(box(0.2, 0.1, 0.1), DARK, at(0.48, 4.04, s * 0.25)));
  hard.push(solid(new THREE.CylinderGeometry(0.66, 0.6, 0.3, 10, 1), STONE3, at(-0.12, 4.42), KIND.weedy));
  sway.push(...beard(S.x, y + 3.72, S.z + 0.45, 0, 1.0, 1.75, 11, rng));
  for (const s of [-1, 1]) sway.push(...grassParts(S.x + s * 1.3, y + 3.5, S.z - 1.0, 0.6, rng, C.weed, true));
  return { solid: hard, soft: sway };
}

/** Everything of site L's court: { solid, soft }. `low`: fewer fish and slabs. */
export function courtParts(L, rng, low = false) {
  const K = L.court, F = K.floor, hard = [], sway = [];
  const take = (P) => { hard.push(...P.solid); sway.push(...P.soft); };
  K.walls.forEach((w, i) => {
    const lx = w.x1 - w.x0, lz = w.z1 - w.z0, long = Math.max(lx, lz), along = lx >= lz, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
    hard.push(solid(box(lx, w.top + 0.8, lz), i % 2 ? STONE : STONE2, { x: cx, y: F + (w.top - 0.8) / 2, z: cz }, KIND.block));
    // a course along the foot, and what is left of one along the top
    hard.push(solid(box(lx + 0.16, 0.5, lz + 0.16), STONE3, { x: cx, y: F + 0.1, z: cz }, KIND.block));
    for (let u = -long / 2 + 0.7; u < long / 2 - 0.4; u += 1.35) {
      if (rng() < w.ruin) continue;
      const h = 0.3 + (w.ruin && rng() < 0.3 ? 0.35 : 0);
      hard.push(solid(box(along ? 1.3 : lx + 0.24, h, along ? lz + 0.24 : 1.3), rng() < 0.5 ? STONE : STONE3, { x: cx + (along ? u : 0), y: F + w.top + h / 2 - 0.06, z: cz + (along ? 0 : u) }, KIND.block));
      if (rng() < 0.3) sway.push(...grassParts(cx + (along ? u : 0), F + w.top + h - 0.08, cz + (along ? 0 : u), 0.35 + rng() * 0.4, rng, C.weed));
    }
    if (!w.fish) return;
    const s = w.fish[1] === '+' ? 1 : -1, onX = w.fish[0] === 'x', ry = onX ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI, gap = low ? 2.5 : 1.75;
    let row = 0;
    for (let y = 1.15; y < w.top - 0.45; y += 1.05, row++) for (let u = -long / 2 + 1 + (row % 2) * gap * 0.5; u < long / 2 - 0.7; u += gap) {
      if (rng() < w.ruin * 0.4) continue; // (worn away)
      hard.push(...carvedFish(onX ? (s > 0 ? w.x1 : w.x0) : cx + u, F + y, onX ? cz + u : (s > 0 ? w.z1 : w.z0), ry, row % 2 ? 1 : -1, 1.15, low));
    }
  });
  for (const b of K.beams) hard.push(solid(box(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), STONE, { x: (b.x0 + b.x1) / 2, y: F + (b.y0 + b.y1) / 2, z: (b.z0 + b.z1) / 2 }, KIND.block));
  for (const b of K.beams) for (let k = 0; k < 5; k++) sway.push(...grassParts(b.x0 + rng() * (b.x1 - b.x0), F + b.y0 + 0.1, b.z0 + 0.4 + rng() * (b.z1 - b.z0 - 0.8), 0.7 + rng() * 0.6, rng, k % 2 ? C.weed : C.weed2, true));
  K.columns.forEach((c, i) => hard.push(...columnParts(c.x, c.z, c.r, F - 0.6, F + c.top, c.broken, i)));
  K.statues.forEach((s, i) => take(statue(s, L.groundAt(s.x, s.z), rng, 60 + i)));
  take(seated(K.seat, F + K.seat.y, rng));
  for (const p of L.pieces) {
    if (p.look === 'capital') hard.push(...columnParts(p.cx, p.cz, 0.68, F - 0.6, p.top, false, 3, p.hx));
    if (p.look !== 'column') continue;
    // the fallen column: its drums, a hand's width apart, half sunk (flat along the top, where you stand)
    const r = p.hz, n = 6, w = (2 * p.hx) / n;
    for (let k = 0; k < n; k++) {
      const g = new THREE.CylinderGeometry(r, r, w - 0.1, 20, 1), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), m = 1 + 0.05 * Math.cos(a * 10); q.setX(i, q.getX(i) * m); q.setZ(i, q.getZ(i) * m); }
      g.computeVertexNormals();
      hard.push(solid(g.rotateZ(Math.PI / 2), k % 2 ? STONE : STONE2, { x: p.cx - p.hx + w * (k + 0.5), y: p.top - r - 0.02 * (k % 3), z: p.cz + (k % 2 ? 0.02 : -0.02) }, KIND.weedy));
    }
  }
  // paving, where the sand hasn't covered it
  const pave = (x0, z0, x1, z1, keep) => {
    for (let x = x0 + 0.8; x < x1 - 0.4; x += 1.6) for (let z = z0 + 0.8; z < z1 - 0.4; z += 1.6) {
      if (rng() > keep) continue;
      hard.push(solid(box(1.5, 0.16, 1.5), rng() < 0.5 ? '#bdb794' : '#aca785', { x, y: L.groundAt(x, z) - 0.055, z, ry: (rng() - 0.5) * 0.06, rx: (rng() - 0.5) * 0.02, rz: (rng() - 0.5) * 0.02 }));
    }
  };
  const k = low ? 0.55 : 1;
  pave(-1.6, 3.5, 1.6, 19, 0.75 * k); pave(-13, 19.6, 13, 38, 0.4 * k); pave(13.8, 27.4, 31, 32.6, 0.7 * k); pave(-22, 26.2, -13.8, 30.8, 0.6 * k);
  // blocks fallen from the walls
  for (let i = 0; i < (low ? 8 : 18); i++) {
    const w = K.walls[Math.floor(rng() * 8)], side = rng() < 0.5 ? -1 : 1, along = w.x1 - w.x0 >= w.z1 - w.z0, u = rng();
    const x = along ? w.x0 + (w.x1 - w.x0) * u : (side < 0 ? w.x0 : w.x1) + side * 0.45, z = along ? (side < 0 ? w.z0 : w.z1) + side * 0.45 : w.z0 + (w.z1 - w.z0) * u, s = 0.3 + rng() * 0.3, y = L.groundAt(x, z);
    if (Math.abs(x) < 2.6 && z < 20.5 || Math.abs(z - 30) < 2 || Math.abs(z - 28.5) < 2) continue;
    hard.push(solid(jitter(box(s * 1.5, s, s), 0.05, i), STONE2, { x, y: y + s * 0.3, z, ry: rng() * TAU, rz: (rng() - 0.5) * 0.4 }, KIND.block));
  }
  return { solid: hard, soft: sway };
}
