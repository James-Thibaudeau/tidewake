// How a waterfall you swim up looks (the rules are swim.js): a thick sheet of
// water that comes over the lip from the pool on the ledge and hangs just out
// from the rock, bowed so that its edges lie back against the face, with
// streaks of white running down it; the surges, a bar of white water that
// gathers on the ledge, comes over and runs down at the pace the rules say;
// foam where it lands; and the wash over a swimmer's shoulders. The calmer
// falls further up a hill are inland-art.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial, outlineMaterial } from '../toon.js';
import { smoothstep, lerp, noise2, TAU } from '../util.js';
import { ASHORE } from '../config.js';
import { swimFrame, surgeAt } from './swim.js';

const FOAM = '#f4fbff';
// out: how far off the rock the sheet hangs at
// the lip and at the foot; cols, rows: how finely it is drawn; streaks: how much further out the white on it is; bar: how
// many lumps of foam a surge is, and how many lie at the foot and round a swimmer
const LOOK = { out: [0.44, 0.56], cols: 10, rows: 16, streaks: 0.035, bar: 11, foot: 9, wash: 6 };

/** The sheet of fall `l`, `off` m further out than the water itself: over the ledge, over the lip and down. uv.y runs down it (m / 4), uv.x across (m / 2). */
function sheet(T, l, off, low) {
  const f = swimFrame(l), W = T.W, cols = low ? 6 : LOOK.cols, rows = low ? 9 : LOOK.rows, pos = [], uv = [], idx = [], line = [];
  // (from the pool over the ledge as a shallow stream, narrower than the fall)
  for (const q of [0, 0.35, 0.7, 1]) line.push([lerp(-l.back, -W - 0.3, q), l.y1 + lerp(0, 0.05, Math.min(1, q * 3)), 0, lerp(0.55, 0.92, q)]);
  line.push([-W * 0.6, l.y1 + 0.04, 0.05, 0.96], [-W * 0.15, l.y1 - 0.05, 0.3, 1]);
  for (let i = 0; i <= rows; i++) { const t = i / rows; line.push([lerp(...LOOK.out, t), lerp(l.y1 - 0.3, l.y0 - 0.12, t), 1, 1 + 0.1 * t]); }
  let v = 0;
  line.forEach(([r, y, bow, wide], i) => {
    if (i) v += Math.hypot(r - line[i - 1][0], y - line[i - 1][1]) / 2;
    // (where the rock is behind it at this height, for its edges to lie against)
    const rock = bow ? -W * smoothstep(0, 1, (y - l.y0) / (l.y1 - l.y0)) : r, half = (l.w / 2) * wide;
    for (let j = 0; j <= cols; j++) {
      const u = (j / cols) * 2 - 1, edge = Math.abs(u) ** 5, q = lerp(r + 0.05 * bow * Math.sin(u * 7 + y * 0.8), Math.max(rock + 0.03, r - 0.75), edge * bow) + off, a = u * half;
      const x = l.x + f.nx * q + f.rx * a, z = l.z + f.nz * q + f.rz * a;
      pos.push(x, y + off, z); uv.push(a / 2, v / 2);
      if (i && j) { const b = i * (cols + 1) + j, c = b - cols - 1; idx.push(c - 1, b - 1, c, c, b - 1, b); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Long streaks of white, ragged at their ends, on nothing: a texture that repeats every 2 m across a fall and 4 m down it, `n` of them. */
export function streaks(n, seed) {
  const w = 128, h = 256, data = new Uint8Array(w * h * 4).fill(255);
  for (let i = 0; i < w * h; i++) data[i * 4 + 3] = 0;
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) {
    const x0 = ((k + 0.15 + rnd() * 0.7) / n) * w, y0 = rnd() * h, len = 36 + rnd() * 110, wide = 1.6 + rnd() * 4, wob = rnd() * TAU;
    for (let y = 0; y < len; y++) {
      // (a long tail above, a blunt end below)
      const e = y / len, half = wide * Math.min(1, e * 2.2) * Math.min(1, (1 - e) * 9) ** 0.5, xm = x0 + Math.sin(y * 0.05 + wob) * 2.4, row = Math.floor(y0 + y) % h;
      for (let x = Math.floor(xm - half) - 1; x <= xm + half + 1; x++) {
        // (its edge over a texel, so that it is drawn smooth)
        const i = (row * w + (((x % w) + w) % w)) * 4 + 3, a = Math.max(0, Math.min(1, half - Math.abs(x - xm) + 0.5)) * 255;
        if (a > data[i]) data[i] = a;
      }
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** The rib of rock beside fall `l`: a row of rough boulders (coast-swim.js), each from under the water to its top, painted as the cliff is. */
function rib(l, pal, kinds) {
  const A = new THREE.Color(pal.rock), B = new THREE.Color(pal.rock2);
  return (l.rib || []).map((k, i) => {
    const lo = -1.3, mid = (k.top + lo) / 2, g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v), f = 1 + 0.2 * noise2(x * 2.3 + i * 3.7, y * 2.1 + z * 2.6, 11);
      // (squarer than an egg: full to its shoulders)
      const w = k.r * 1.42 * f * Math.sqrt(1 / Math.max(0.35, Math.hypot(x, z)));
      p.setXYZ(v, x * w, y * (k.top + 0.12 - mid) * (1 + 0.05 * noise2(x * 3, z * 3 + i, 4)), z * w);
    }
    g.rotateY(i * 1.9);
    g.translate(k.x, mid, k.z);
    g.computeVertexNormals();
    const tone = A.clone().lerp(B, 0.25 + 0.5 * (i % 2)).multiplyScalar(0.82 + 0.06 * (i % 3)), n = p.count, col = new Float32Array(n * 3);
    // (darker where the water reaches)
    for (let v = 0; v < n; v++) { const wet = lerp(0.6, 1, smoothstep(0.1, 0.5, p.getY(v))); col.set([tone.r * wet, tone.g * wet, tone.b * wet], v * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(n).fill(kinds.rock), 1));
    g.deleteAttribute('uv');
    return g;
  });
}

/** The falls you swim up on level L, their water `color`, the rock beside them in palette `pal` made of `kinds` (land-surfaces.js): { group, update(dt, t, ctx: { swims, swim }), dispose() }. */
export function buildSwims(L, color, pal, kinds, quality = 'high') {
  const list = L.swims, low = quality === 'low', group = new THREE.Group(), own = [];
  group.name = 'swims';
  const merge = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return g; };
  const water = merge(list.map((l) => sheet(L.T, l, 0, low))), white = merge(list.map((l) => sheet(L.T, l, LOOK.streaks, low)));
  const tex = streaks(15, 77);
  const wMat = toonMaterial({ color, gradientMap: toonGradient(), transparent: true, opacity: 0.86, side: THREE.DoubleSide });
  const sMat = toonMaterial({ color: FOAM, map: tex, gradientMap: toonGradient(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  const fMat = toonMaterial({ color: FOAM, gradientMap: toonGradient() }), lump = new THREE.IcosahedronGeometry(1, 1);
  own.push(water, white, tex, wMat, sMat, fMat, lump);
  const each = LOOK.bar + LOOK.foot, foam = new THREE.InstancedMesh(lump, fMat, list.length * each + LOOK.wash);
  foam.frustumCulled = false;
  const body = new THREE.Mesh(water, wMat), lines = new THREE.Mesh(white, sMat);
  lines.renderOrder = 1;
  for (const m of [body, lines, foam]) { m.userData.noCast = true; group.add(m); }
  const stones = list.flatMap((l) => rib(l, pal, kinds));
  if (stones.length) {
    const g = merge(stones), m = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }), mesh = new THREE.Mesh(g, m), ink = new THREE.Mesh(g, outlineMaterial(0.03));
    ink.userData.noCast = true;
    group.add(mesh, ink);
    own.push(g, m, ink.material);
  }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), tall = (l) => l.y1 - l.y0;
  const put = (i, l, f, out, u, y, s, sy = s) => { P.set(l.x + f.nx * out + f.rx * u, y, l.z + f.nz * out + f.rz * u); S.set(s, sy, s); foam.setMatrixAt(i, M.compose(P, Q, S)); };
  const fs = list.map((l) => swimFrame(l));
  return {
    group,
    update(dt, t, ctx = {}) {
      tex.offset.y = -(t * 0.62) % 1;
      const clock = ctx.swims ? ctx.swims.t : t, H = ctx.swim;
      list.forEach((l, k) => {
        const f = fs[k], y = surgeAt(l, clock, ASHORE), n0 = k * each, over = y - l.y1;
        // the surge: a ragged bar right across it, gathering on the ledge, then down the sheet
        const shown = y > l.y0 - 0.2 ? Math.min(1, smoothstep(ASHORE.swim.surge.from, 0.7, over) + (over < 0 ? 1 : 0)) : 0;
        for (let i = 0; i < LOOK.bar; i++) {
          const u = ((i + 0.5) / LOOK.bar - 0.5) * l.w * 0.94, wob = Math.sin(i * 2.4 + t * 9) * 0.07, yy = Math.min(l.y1 + 0.1, y + Math.sin(i * 1.7) * 0.12 + wob);
          const out = over > 0 ? -L.T.W - over * 0.9 : lerp(-0.2, lerp(...LOOK.out, Math.min(1, -over / tall(l))), smoothstep(0, 0.4, -over)), s = (0.2 + 0.06 * Math.sin(i * 3.1)) * shown;
          put(n0 + i, l, f, out + 0.04, u, yy, s || 1e-4, (s || 1e-4) * (over > 0 ? 0.7 : 1.25));
        }
        // where it lands
        for (let i = 0; i < LOOK.foot; i++) {
          const a = (i / (LOOK.foot - 1) - 0.5) * 2, s = 0.24 + 0.07 * Math.sin(i * 2.1 + t * 6.3) + 0.03 * Math.sin(t * 11 + i * 4);
          put(n0 + LOOK.bar + i, l, f, 0.62 + 0.18 * Math.sin(i * 2.7) - 0.25 * a * a, a * l.w * 0.58, Math.max(l.y0, -0.05) + 0.06, s, s * 0.55);
        }
      });
      // the water breaking over a swimmer's shoulders, thrown further by a leap
      for (let i = 0; i < LOOK.wash; i++) {
        const n = list.length * each + i;
        if (!H || H.mode === 'over') { foam.setMatrixAt(n, M.makeScale(1e-4, 1e-4, 1e-4)); continue; }
        const f = fs[list.indexOf(H.l)] || swimFrame(H.l), a = (i / (LOOK.wash - 1)) * 2 - 1, q = (t * 2.6 + i * 0.37) % 1;
        put(n, H.l, f, ASHORE.swim.hold - 0.12, H.u + a * (0.26 + 0.16 * q), H.y + 1.5 - 0.35 * Math.abs(a) - q * 0.5, (H.leap > 0 ? 0.15 : 0.11) * (1 - 0.6 * q));
      }
      foam.instanceMatrix.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); foam.dispose(); for (const o of own) o.dispose(); },
  };
}
