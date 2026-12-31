// What a cave looks like inside (caves.js says where one is; coast-art.js cuts
// its mouths out of the rock face). Its rock is one mesh, drawn from the
// inside: rough walls that stand upright and arch over to a roof, starting at
// the hill's own face at each mouth, a floor of earth (ash on a volcano), and
// rough stones set round each mouth. It is painted darker the further in you
// are, since the light from the sky doesn't know there is a hill over you, and
// lit again round the lantern and the clumps of crystal that glow along its
// walls (a second mesh, bright enough for the bloom).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { surfOf } from '../render/surfaces.js';
import { mulberry32, noise2, clamp, lerp, smoothstep, TAU } from '../util.js';
import { archAt } from './caves.js';

// step: m between the sections its walls are drawn in; round: points round each from floor to floor; rough: how far the
// rock stands back from the walls you bump into (m); dark: how much of its colour is left deep inside, and how far in that
// is (m); lip: how far the lining stands out of the face at a mouth, and cuff: how far it is turned back
// behind the face there, out and in, so no crack shows and no sun comes through one (m)
const LOOK = { step: 0.7, round: 17, rough: 0.42, dark: 0.3, deep: 8, lip: 0.07, cuff: [0.45, 0.3] };
// The crystals by the island's look: two paints, and the light they throw on the rock
const CRYSTALS = {
  volcanic: ['#ff8a2e', '#ffd25a', '#ff9a4a'],
  cold: ['#7fc8ff', '#bff0ea', '#8fd0ff'],
  other: ['#4fc6c4', '#9be8df', '#6fe0d4'],
};
const LAMP = '#ffc46a';
const GLOW = { every: 5.5, reach: 2.6, lamp: 4.2 }; // m of wall to a clump, and how far a clump's light and the lantern's go

/** The caves of level L, in palette `pal`; `kinds`: what its paints are made of (land-surfaces.js). { group, dispose() }. */
export function buildCaves(L, pal, kinds, quality = 'high') {
  const T = L.T, group = new THREE.Group(), rock = [], glow = [], glows = CRYSTALS[L.look] || CRYSTALS[L.biome] || CRYSTALS.other;
  group.name = 'caves';
  for (const c of L.caves) {
    const rng = mulberry32(Math.round(c.x * 53 + c.z * 97) + 5), lights = [];
    for (const k of L.checkpoints || []) if (k.cave === c.id) lights.push({ x: k.x, y: k.y + 1, z: k.z, reach: GLOW.lamp, color: new THREE.Color(LAMP), k: 0.75 });
    crystals(T, c, rng, glows, lights, glow);
    rock.push(lining(T, c, pal, kinds, lights, quality === 'low'), floor(T, c, pal, L, lights), ...mouthStones(T, c, pal, kinds, rng));
  }
  const g = mergeGeometries(rock), m = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const g2 = mergeGeometries(glow), m2 = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const p of [...rock, ...glow]) p.dispose();
  group.add(new THREE.Mesh(g, m), new THREE.Mesh(g2, m2));
  group.children[1].userData.noCast = true;
  return { group, dispose() { group.removeFromParent(); for (const o of [g, m, g2, m2]) o.dispose(); } };
}

/** How high the rock of the hill over cave c stands at (x, z), as coast-art.js draws its faces; the ground outside it. */
function faceAt(T, c, x, z) {
  const H = T.hills[c.hill], w = T.within(H, x, z), under = T.heightUnder(x, z, c.hill);
  return w >= 0 ? H.top : w <= -T.W ? under : under + (H.top - under) * smoothstep(-T.W, 0, w);
}

/** The middle of cave c `s` m along its line (between its points): { x, z, w, tx, tz }. */
function along(c, s) {
  const f = clamp(s / c.len, 0, 1) * (c.pts.length - 1), i = Math.min(c.pts.length - 2, Math.floor(f)), t = f - i, A = c.pts[i], B = c.pts[i + 1];
  return { x: lerp(A.x, B.x, t), z: lerp(A.z, B.z, t), w: lerp(A.w, B.w, t), tx: lerp(A.tx, B.tx, t), tz: lerp(A.tz, B.tz, t) };
}

/** How far into the dark a point `s` m along cave c is: 1 at a mouth, LOOK.dark deep inside. */
const light = (c, s) => lerp(1, LOOK.dark, smoothstep(-0.5, LOOK.deep, c.blind ? s : Math.min(s, c.len - s)));

/** Paint `out` (r, g, b) at (x, y, z), `s` along cave c: darkened, then lit by what glows near it. */
function shade(c, s, x, y, z, lights, out) {
  out.multiplyScalar(light(c, s));
  for (const l of lights) {
    const k = 1 - Math.hypot(l.x - x, l.y - y, l.z - z) / l.reach;
    if (k > 0) { const b = k * k * l.k; out.r += l.color.r * b; out.g += l.color.g * b; out.b += l.color.b * b; }
  }
  return out;
}

/** A geometry of `pos` and `col` in triangles `idx`, made of surface `made` all over. */
function shape(pos, col, idx, made) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSurf', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(made), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The walls and the roof of cave c, seen from inside. */
function lining(T, c, pal, kinds, lights, low) {
  const R = low ? 11 : LOOK.round, n = Math.max(6, Math.round(c.len / (low ? 1.2 : LOOK.step))), caps = c.blind ? 5 : 0, pos = [], col = [], idx = [];
  const A = new THREE.Color(pal.rock), B = new THREE.Color(pal.rock2), tmp = new THREE.Color();
  // round a section, wall to wall: a share u (-1 to 1) across, and how high (0 at the floor, 1 on the arch)
  const ring = Array.from({ length: R }, (_, j) => {
    const q = j / (R - 1), side = q < 0.5 ? -1 : 1, e = Math.min(q, 1 - q) / 0.5; // (0 at a wall's foot, 1 at the top of the arch)
    return e < 0.36 ? { u: side, up: e / 0.36 } : { u: side * Math.cos(((e - 0.36) / 0.64) * (Math.PI / 2)), up: 1 };
  });
  // the height of a point of the ring over the floor
  const tall = (r) => archAt(c, Math.abs(r.u)) * r.up;
  /** Where the line of ring point r comes out of the rock, from the mouth at s = `from` going `way`. */
  const mouth = (r, from, way) => {
    const y = c.y + tall(r), out = (s) => { const p = along(c, s); return faceAt(T, c, p.x - p.tz * p.w * r.u, p.z + p.tx * p.w * r.u) < Math.max(y, c.y + 0.25); };
    let lo = 0, hi = 0;
    while (hi < 6 && out(from + way * hi)) { lo = hi; hi += 0.15; }
    for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (out(from + way * m)) lo = m; else hi = m; }
    return from + way * Math.max(0, lo - LOOK.lip);
  };
  const s0 = ring.map((r) => mouth(r, 0, 1)), s1 = ring.map((r) => (c.blind ? c.len : mouth(r, c.len, -1)));
  // (the first section is the cuff behind the first mouth, and the last the one behind the second)
  const first = -1, last = n + (c.blind ? caps : 1);
  for (let i = first; i <= last; i++) for (let j = 0; j < R; j++) {
    const cuff = i < 0 ? 1 : i > n && !c.blind ? -1 : 0, r = ring[j], s = cuff ? (cuff > 0 ? s0[j] : s1[j]) + cuff * LOOK.cuff[1] : lerp(s0[j], s1[j], Math.min(1, i / n)), p = along(c, s), end = c.blind ? Math.max(0, i - n) / caps : 0;
    // (past the end of a blind one, round to a point: a half dome)
    const shut = Math.sqrt(Math.max(0, 1 - end * end)), on = end * p.w;
    const h = tall(r) * lerp(1, shut, 0.75), x0 = p.x + p.tx * on, z0 = p.z + p.tz * on;
    // rough, always outwards from the walls you bump into, and flush with the face at a mouth
    const inside = smoothstep(0, 2.2, Math.min(s - s0[j], c.blind ? Infinity : s1[j] - s));
    const k = (0.5 + 0.5 * noise2(s * 0.75 + j * 0.05, j * 0.62 + c.x, 31)) * 0.7 + (0.5 + 0.5 * noise2(s * 2.1, j * 1.3 + c.z, 17)) * 0.3, push = cuff ? LOOK.cuff[0] : LOOK.rough * k * inside * shut; // (none where the end comes to a point, or its halves stand apart)
    const v = p.w * r.u * shut, ox = -p.tz * v, oz = p.tx * v, over = r.up < 1 ? 0 : Math.sqrt(1 - r.u * r.u);
    const side = Math.sign(r.u) * Math.min(1, Math.abs(r.u) * 1.4), x = x0 + ox - p.tz * side * push, z = z0 + oz + p.tx * side * push;
    // (the foot of a wall goes in under the floor; the roof is never so high that it comes out of the hill's top)
    const y = r.up === 0 ? T.heightUnder(x, z, c.hill) - 0.35 : Math.min(c.y + h + over * push * 0.7, T.hills[c.hill].top - 0.12);
    pos.push(x, y, z);
    const strata = 0.5 + 0.5 * Math.sin(y * 1.7 + noise2(x * 0.11, z * 0.11, 5) * 2);
    tmp.copy(A).lerp(B, strata).multiplyScalar(1 + noise2(x * 0.9, z * 0.9 + y, 9) * 0.07);
    shade(c, s, x, y, z, lights, tmp);
    col.push(tmp.r, tmp.g, tmp.b);
  }
  for (let i = 0; i < last - first; i++) for (let j = 0; j < R - 1; j++) {
    const a = i * R + j, b = a + 1, d = a + R, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  return shape(pos, col, idx, kinds.rock);
}

/** Its floor, wall to wall, and a little way out at its mouths. */
function floor(T, c, pal, L, lights) {
  const n = Math.max(4, Math.round(c.len / 0.8)), across = 7, pos = [], col = [], idx = [], base = new THREE.Color(pal.rock).lerp(new THREE.Color(pal.scree || pal.wet), 0.45), tmp = new THREE.Color();
  for (let i = 0; i <= n; i++) for (let j = 0; j < across; j++) {
    const s = (i / n) * c.len, p = along(c, s), last = c.blind && i === n ? p.w : 0, u = (j / (across - 1)) * 2 - 1, v = (p.w + 0.5 * smoothstep(0.6, 2.5, c.blind ? s : Math.min(s, c.len - s))) * u * (last ? 0.6 : 1);
    const x = p.x - p.tz * v + p.tx * last, z = p.z + p.tx * v + p.tz * last;
    // (outside the rock it goes down into the ground, so it has no edge there)
    const y = T.heightUnder(x, z, c.hill) + (T.within(T.hills[c.hill], x, z) > -T.W + 0.15 ? 0.035 : -0.12);
    pos.push(x, y, z);
    tmp.copy(base).multiplyScalar(0.92 + 0.12 * noise2(x * 0.7, z * 0.7, 3));
    shade(c, s, x, y, z, lights, tmp);
    col.push(tmp.r, tmp.g, tmp.b);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < across - 1; j++) {
    const a = i * across + j, b = a + 1, d = a + across, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  return shape(pos, col, idx, surfOf(L.look === 'volcanic' ? 'ash' : 'earth', 0));
}

/** Rough stones round each mouth, set in the face just outside the opening. */
function mouthStones(T, c, pal, kinds, rng) {
  const out = [], A = new THREE.Color(pal.rock), B = new THREE.Color(pal.rock2);
  for (const [s, way] of c.blind ? [[0, 1]] : [[0, 1], [c.len, -1]]) {
    // (big ones at its feet, and up each side and over the top of it all sizes, half in the rock)
    const n = 15;
    for (let i = 0; i < n; i++) {
      const q = clamp((i / (n - 1)) * 2 - 1 + (rng() - 0.5) * 0.06, -1, 1), e = Math.abs(q), foot = e > 0.55, u = foot ? Math.sign(q) : q / 0.55 * 0.94;
      if (c.blind && !foot) continue; // (none over the mouth of one behind a waterfall: the water comes down there)
      const size = i === 0 || i === n - 1 ? 0.62 + rng() * 0.25 : 0.2 + rng() ** 1.5 * 0.42;
      const p0 = along(c, s), up = foot ? archAt(c, 1) * (1 - (e - 0.55) / 0.45) : archAt(c, Math.abs(u)), y = c.y + up + (foot ? 0 : size * 0.6);
      const v = (Math.abs(u) * p0.w + (foot ? size * 0.72 : size * 0.3)) * Math.sign(u || 1);
      // (in the face at its height)
      let t = 0;
      while (t < 5) { const p = along(c, s + way * t); if (faceAt(T, c, p.x - p.tz * v, p.z + p.tx * v) >= y - 0.05) break; t += 0.08; }
      const p = along(c, s + way * t), x = p.x - p.tz * v, z = p.z + p.tx * v, g = new THREE.IcosahedronGeometry(size, 1), P = g.attributes.position;
      if (t >= 5) { g.dispose(); continue; }
      for (let k = 0; k < P.count; k++) { const f = 1 + 0.16 * noise2(P.getX(k) * 4 + i, P.getY(k) * 4 + P.getZ(k) * 3, 7); P.setXYZ(k, P.getX(k) * f * 1.15, P.getY(k) * f * 0.8, P.getZ(k) * f * 0.9); }
      g.rotateY(rng() * TAU); g.translate(x, y, z); g.computeVertexNormals();
      const tone = A.clone().lerp(B, rng()).multiplyScalar(0.86 + rng() * 0.2), m = P.count, col = new Float32Array(m * 3);
      for (let k = 0; k < m; k++) col.set([tone.r, tone.g, tone.b], k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('aSurf', new THREE.BufferAttribute(new Float32Array(m).fill(kinds.rock), 1));
      g.deleteAttribute('uv');
      g.setIndex(Array.from({ length: m }, (_, k) => k));
      out.push(g);
    }
  }
  return out;
}

/** Clumps of glowing crystal along cave c's walls, first one side and then the other; each adds to `lights` and its shapes to `out`. */
function crystals(T, c, rng, [low, high, cast], lights, out) {
  const n = Math.max(2, Math.round((c.len - 3) / GLOW.every)), A = new THREE.Color(low), B = new THREE.Color(high), tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const s = 2.4 + ((c.len - (c.blind ? 2.4 : 4.8)) * (i + 0.5)) / n, side = i % 2 ? 1 : -1, p = along(c, s), high = i % 3 === 2, y = high ? c.y + 1.5 + rng() * 0.4 : T.heightUnder(p.x, p.z, c.hill);
    // (out of the wall, into the cave)
    const ix = p.tz * side, iz = -p.tx * side, x = p.x - ix * (p.w + 0.12), z = p.z - iz * (p.w + 0.12), many = 3 + Math.floor(rng() * 3);
    for (let k = 0; k < many; k++) {
      const h = 0.28 + rng() * 0.42, r = 0.055 + rng() * 0.05, g = new THREE.CylinderGeometry(r * 0.75, r, h, 6, 1).toNonIndexed(), tip = new THREE.ConeGeometry(r * 0.75, r * 1.7, 6, 1).toNonIndexed();
      tip.translate(0, h / 2 + r * 0.85, 0);
      const one = mergeGeometries([g, tip]); g.dispose(); tip.dispose();
      one.translate(0, h / 2, 0);
      one.rotateX((high ? 1.15 : 0.45) + (rng() - 0.5) * 0.7);
      one.rotateY(Math.atan2(ix, iz) + (rng() - 0.5) * 1.3);
      const a = (rng() - 0.5) * 0.7;
      one.translate(x + p.tx * a, y + (high ? (rng() - 0.5) * 0.3 : -0.04), z + p.tz * a);
      const P = one.attributes.position, col = new Float32Array(P.count * 3);
      // (brighter to the tip, past where the bloom starts)
      for (let v = 0; v < P.count; v++) { const t = clamp(Math.hypot(P.getX(v) - x, P.getY(v) - y, P.getZ(v) - z) / 0.7, 0, 1); tmp.copy(A).lerp(B, t).multiplyScalar(0.9 + 0.65 * t); col.set([tmp.r, tmp.g, tmp.b], v * 3); }
      one.setAttribute('color', new THREE.BufferAttribute(col, 3));
      one.deleteAttribute('uv');
      out.push(one);
    }
    lights.push({ x: x + ix * 0.3, y: y + 0.4, z: z + iz * 0.3, reach: GLOW.reach, color: new THREE.Color(cast), k: 0.55 });
  }
}
