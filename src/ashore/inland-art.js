// Draws what the plans for round islands add to their ground (Phase 18.3,
// `L.inland` from plans/inland.js): the battlements round a tower's top, the
// pools on a hill's ledges and the spring at its top, and the waterfalls down
// its faces, the water running down them. A pool sunk into its ledge (`deep`,
// plans/falls.js) has a bed of stones under its water, where coast-art.js has
// cut the ground away. In the cold the falls and the pools are ice and still.
// Everything is one mesh of stone and one of water.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { madeOf } from '../render/surface-geo.js';
import { TAU } from '../util.js';

const WATER = { temperate: '#5fbfd0', rocky: '#5aa6b8', tropical: '#5fd3cf', volcanic: '#62aeb0', cold: '#cfe9f4' };
const FOAM = '#f4fbff';
const STONE = { temperate: '#a29a8c', rocky: '#948b80', tropical: '#b39a84', volcanic: '#5e5754', cold: '#a8adb3' };
// a sunk pool's bed, under the water
const BED = { temperate: '#6f7a62', rocky: '#68706a', tropical: '#c9b98e', volcanic: '#4a4643', cold: '#8d969c' };

/** The battlements, pools and falls of level L (or null where it has none): { group, update(dt, t), dispose() }. */
export function buildInlandArt(L, quality = 'high') {
  const I = L.inland;
  if (!I || !(I.merlons.length + I.pools.length + I.falls.length)) return null;
  const frozen = L.biome === 'cold', group = new THREE.Group(), own = [];
  group.name = 'inland';
  const add = (parts, material) => {
    if (!parts.length) return null;
    const g = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    const mesh = new THREE.Mesh(g, material);
    group.add(mesh);
    own.push(g, material);
    return mesh;
  };
  // ---- stone: merlons, and a kerb of stones round each pool
  const stone = [];
  for (const m of I.merlons) {
    const g = new THREE.BoxGeometry(m.hx * 2, m.hy * 2, m.hz * 2);
    g.rotateY(m.rot);
    g.translate(m.x, m.y + m.hy, m.z);
    stone.push(madeOf(colour(g, STONE[L.biome] || STONE.temperate, 0.05, m.x * 3 + m.z), 'masonry', 2)); // (its courses level: land-surfaces.js)
  }
  for (const P of I.pools) {
    if (P.sea) continue;
    if (P.deep) stone.push(madeOf(bed(L.T, P, BED[L.biome] || BED.temperate), L.biome === 'tropical' ? 'sand' : 'stone', 0));
    const n = Math.max(7, Math.round((TAU * P.r) / 0.55));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, s = 0.22 + 0.06 * Math.sin(i * 2.7 + P.x);
      const g = new THREE.DodecahedronGeometry(s, 0);
      g.scale(1, 0.6, 1);
      g.translate(P.x + Math.cos(a) * (P.r + 0.1), P.y + s * 0.25, P.z + Math.sin(a) * (P.r + 0.1));
      stone.push(madeOf(colour(g, STONE[L.biome] || STONE.temperate, 0.08, i + P.z), 'stone', 0));
    }
  }
  add(stone, toonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
  // ---- water: the pools' surfaces, the falls, and foam where each one lands
  const water = [];
  for (const P of I.pools) {
    if (P.sea) continue;
    const g = new THREE.CircleGeometry(P.r, 24);
    g.rotateX(-Math.PI / 2);
    g.translate(P.x, P.water ?? P.y + 0.06, P.z);
    water.push(withV(g, 0));
  }
  for (const F of I.falls) water.push(fallStrip(F, quality === 'low' ? 6 : 12));
  const foam = [];
  if (!frozen) for (const F of I.falls) {
    const cx = F.x + Math.cos(F.a) * (L.T.W + 0.5), cz = F.z + Math.sin(F.a) * (L.T.W + 0.5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + F.a, r = F.w * (0.35 + 0.12 * (i % 2));
      const g = new THREE.SphereGeometry(0.32 + 0.08 * (i % 3), 6, 4);
      g.scale(1, 0.45, 1);
      g.translate(cx + Math.cos(a) * r, (F.into ?? Math.max(F.bottom, 0)) + 0.08, cz + Math.sin(a) * r);
      foam.push(colour(g, FOAM, 0.02, i));
    }
  }
  const tex = stripes(frozen);
  const wMat = toonMaterial({ color: WATER[L.biome] || WATER.temperate, map: tex, gradientMap: toonGradient(), transparent: !frozen, opacity: frozen ? 1 : 0.88, side: THREE.DoubleSide });
  own.push(tex);
  const wMesh = add(water, wMat);
  if (wMesh) wMesh.userData.noCast = true;
  add(foam, toonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
  return {
    group,
    // (the water runs down the falls and ripples on the pools; ice stands still)
    update: frozen ? () => {} : (dt, t) => { tex.offset.y = -(t * 0.9) % 1; },
    dispose() { group.removeFromParent(); for (const o of own) o.dispose(); },
  };
}

/** A fall as a strip over the lip and down the face to the foot, `n` rows; uv.v runs down it (m / 2). */
function fallStrip(F, n) {
  const W = 0.8, c = Math.cos(F.a), s = Math.sin(F.a), tx = -s, tz = c, pos = [], uv = [], idx = [];
  // (back from the lip on the top, over it, and down the face to a little way out from its foot)
  const pts = [[-0.6, F.top + 0.05], [0, F.top + 0.04]];
  const end = F.into ?? Math.max(F.bottom, 0);
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push([W * t * t + 0.15 * t, F.top + (end - F.top) * t + 0.04]); }
  let v = 0;
  pts.forEach(([r, y], i) => {
    if (i) v += Math.hypot(r - pts[i - 1][0], y - pts[i - 1][1]) / 2;
    const w = F.w * (1 + 0.25 * (i / pts.length));
    for (const k of [-1, 1]) { pos.push(F.x + c * r + tx * w * k * 0.5, y, F.z + s * r + tz * w * k * 0.5); uv.push((k + 1) / 2, v); }
    if (i) { const b = (i - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The bed of pool P sunk into ground T: rings out to its rim, on the ground as T.heightAt has it (the bowl), coloured `hex`. */
function bed(T, P, hex) {
  const rings = 7, segs = Math.max(20, Math.round((TAU * P.r) / 0.25)), pos = [P.x, T.heightAt(P.x, P.z), P.z], idx = [];
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const a = (j / segs) * TAU, q = (P.r * i) / rings, x = P.x + Math.cos(a) * q, z = P.z + Math.sin(a) * q;
    pos.push(x, T.heightAt(x, z), z);
  }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) {
    const a = 1 + i * segs + j, b = 1 + i * segs + ((j + 1) % segs), c = a + segs, d = b + segs;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); // (as the stones have, to merge)
  g.setIndex(idx);
  g.computeVertexNormals();
  return colour(g, hex, 0.12, P.x + P.z);
}

/** A flat geometry given uvs that sample the stripes' calm middle (a pool's surface). */
function withV(g, v) {
  const n = g.attributes.position.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = g.attributes.uv.getX(i); uv[i * 2 + 1] = v + g.attributes.position.getX(i) * 0.05; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Vertex colours: `hex`, each vertex a little lighter or darker by `vary`. */
function colour(g, hex, vary, seed) {
  const base = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const k = 1 + vary * Math.sin(seed * 12.9898 + i * 78.233);
    c.copy(base).multiplyScalar(k);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (g.index) return g.toNonIndexed();
  return g;
}

/** Streaks of white down the water (or cracks in the ice): a small repeating texture. */
function stripes(frozen) {
  const w = 16, h = 32, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const streak = Math.sin(x * 1.7 + Math.sin(y * 0.4 + x) * 1.3) > (frozen ? 0.93 : 0.72) && ((y + x * 5) % 11) < 7;
    const v = streak ? 255 : 228, i = (y * w + x) * 4;
    data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}
