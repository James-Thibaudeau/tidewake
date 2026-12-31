// How the ground of a level that follows its island's coast is drawn (Phase
// 18: plans/coast-ground.js says where it is), and where its trees, rocks
// and tufts go. The low ground is one grid over the whole level; every hill
// is a patch of its own laid over it, with rows close together down its rock
// face, so rock meets grass at a crisp line. A ring round a hole (a
// sinkhole's rim) has a face inside too; a hill with a `look` is drawn as
// masonry in courses (a tower) or as a dry-stone wall with fields on its top
// (a terrace), with a row at every course so the joints are crisp. A pool
// sunk into a hill's top (T.dips) is cut out of it, and inland-art.js draws
// its bed. A cave's mouth is cut out of the face it opens in, and
// cave-art.js draws the inside.
// levelgen.js builds the rest of the level round these, as it does round
// Climb's rings.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';
import { noise2, TAU, clamp, lerp } from '../util.js';
import { GROUND } from './plans/coast-ground.js';
import { caveDist, hollowDist } from './caves.js';

const EDGE = 0.04; // m between the last row of rock and the first of grass
const SEG = 96;    // columns round a hill
const COURSE = 0.55; // m, a course of a tower's masonry or a terrace's wall
const FURROW = 1.1;  // m, a row of a terrace's field

/** The terrain of coast ground T, in palette `pal`: one mesh. `kinds`: what each of its paints is made of (land-surfaces.js). */
export function buildCoastTerrain(T, pal, seed, kinds) {
  const W = GROUND.face, E = T.E, C = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, new THREE.Color(v)]));
  const pos = [], col = [], surf = [], idx = [], tmp = new THREE.Color();
  let made = 0; // what the point is made of, by the paint it is given (`as` where it stands for something else: a wall)
  const paint = (name, as = name) => { made = kinds[as]; return tmp.copy(C[name]); };
  const push = (x, h, z) => {
    pos.push(x, h, z);
    const v = 1 + noise2(x * 0.4, z * 0.4, 9) * 0.035;
    col.push(tmp.r * v, tmp.g * v, tmp.b * v);
    surf.push(made);
  };
  const grass = (x, z, top) => {
    const n = noise2(x * 0.11, z * 0.11, seed + 5);
    if (top && C.snow) paint(n < -0.25 ? 'snowShade' : n > 0.15 ? 'snow2' : 'snow');
    else if (C.scree && n < -0.12) paint('scree');
    else if (C.patch && n > 0.7) paint('patch');
    else paint(n > 0.1 ? 'grass2' : 'grass');
  };
  // ---- the low ground: seabed, beach and plain
  const n = Math.round((2 * E) / 1) + 1, hs = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -E + i, z = -E + j, h = Math.max(T.levelled(x, z, T.base(x, z), -1), -7);
    hs[j * n + i] = h;
    if (h < -0.4) paint('seabed');
    else if (h < 0.35) paint('wet');
    else if (T.sandy || T.d(x, z) < GROUND.beach + 1) paint('sand');
    else grass(x, z, false);
    push(x, h, z);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    if (hs[a] < -5 && hs[b] < -5 && hs[c] < -5 && hs[d] < -5) continue;
    // (nor under a cave's own floor: cave-art.js)
    if (T.caves?.length && [a, b, c, d].every((k) => T.caves.some((q) => caveDist(q, pos[k * 3], pos[k * 3 + 2]) < 0 && T.within(T.hills[q.hill], pos[k * 3], pos[k * 3 + 2]) > 0.3 - W))) continue;
    idx.push(a, c, b, b, c, d);
  }
  // ---- every hill: its top, its rock face, and a skirt run in under the ground at its foot
  const from = []; // (where each hill's triangles begin)
  T.hills.forEach((H, hi) => {
    from.push(idx.length);
    if (H.look || H.Rh) { lookedHill(H, hi); return; }
    const rows = [];
    const inner = Math.max(2, Math.round((H.Rmax - W) / 1.2));
    for (let m = 0; m < inner; m++) rows.push((R) => 0.4 + (R - W - 0.6 - 0.4) * (m / inner));
    rows.push((R) => R - W - 0.6, (R) => R - W - EDGE, (R) => R - W, (R) => R - W * 0.8, (R) => R - W * 0.6, (R) => R - W * 0.4, (R) => R - W * 0.2, (R) => R, (R) => R + 0.35);
    const base0 = pos.length / 3, cols = SEG + 1, last = rows.length - 1;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < cols; j++) {
      const a = (j / SEG) * TAU, R = H.Rf(a), r = rows[i](R), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r;
      // (a saddle's ends run in under the hills it joins)
      const under = H.low ? T.base(x, z) : T.heightUnder(x, z, hi);
      const h = i === last ? under - 0.5 : r <= R - W ? H.top + H.crown * (1 - r / (R - W)) : under + (H.top - under) * smooth((R - r) / W);
      if (r >= R - W - 1e-4) { const k = noise2(x * 0.11, z * 0.11, seed + 5); paint('rock').lerp(C.rock2, 0.5 + 0.5 * Math.sin(h * 1.7 + k * 2)); } // strata
      else grass(x, z, true);
      push(x, r <= R - W ? T.levelled(x, z, h, hi) : h, z);
    }
    const mid = pos.length / 3;
    grass(H.x, H.z, true);
    push(H.x, T.levelled(H.x, H.z, H.top + H.crown, hi), H.z);
    for (let j = 0; j < SEG; j++) idx.push(mid, base0 + j + 1, base0 + j);
    strip(base0, last);
  });
  /**
   * A hill with a look, or a ring round a hole: its rows are `[r(R, Rh), h]`
   * pairs (the height worked out from where the row falls), with a row on each
   * side of every course's joint down a face, and no fan in the middle of a ring.
   */
  function lookedHill(H, hi) {
    const face = (from, to) => {
      // rows down a face from its top edge (`from`) to its foot (`to`), a pair at each course's joint
      const out = [], tall = Math.max(1, Math.abs(H.top - Math.max(0, H.foot))), n = H.look ? Math.max(2, Math.round(tall / COURSE)) : 4;
      for (let c = 0; c <= n; c++) {
        const t = c / n, u = 0.5 - Math.sin(Math.asin(1 - 2 * t) / 3); // (where smooth() is t: the face's height falls evenly)
        for (const e of H.look && c > 0 && c < n ? [-0.012, 0.012] : [0]) out.push((R, Rh) => lerp(from(R, Rh), to(R, Rh), clamp(u + e, 0, 1)));
      }
      return out;
    };
    const rows = [];
    if (H.Rh) rows.push((R, Rh) => Rh - 0.35, ...face((R, Rh) => Rh + W, (R, Rh) => Rh).reverse(), (R, Rh) => Rh + W + EDGE);
    const r0 = H.Rh ? (R, Rh) => Rh + W + 0.6 : () => 0.4, inner = Math.max(2, Math.round((H.Rmax - W - (H.Rh ? H.hole : 0)) / 1.2));
    for (let m = 0; m < inner; m++) rows.push((R, Rh) => r0(R, Rh) + (R - W - 0.6 - r0(R, Rh)) * (m / inner));
    rows.push((R) => R - W - 0.6, (R) => R - W - EDGE, ...face((R) => R - W, (R) => R), (R) => R + 0.35);
    const base0 = pos.length / 3, cols = SEG + 1, last = rows.length - 1;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < cols; j++) {
      const a = (j / SEG) * TAU, R = H.Rf(a), Rh = H.Rh ? H.Rhf(a) : 0, r = rows[i](R, Rh), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r;
      const under = T.heightUnder(x, z, hi);
      const skirt = i === last || (H.Rh && i === 0);
      let h, rock = false;
      if (skirt) h = under - 0.5;
      else if (H.Rh && r < Rh + W - 1e-4) { h = under + (H.top - under) * smooth((r - Rh) / W); rock = true; }
      else if (r <= R - W) h = H.top + H.crown * (1 - r / (R - W));
      else { h = under + (H.top - under) * smooth((R - r) / W); rock = true; }
      if (rock || (H.Rh && r < Rh + W + 1e-4) || r >= R - W - 1e-4) wallColour(H, x, h, z, j);
      else if (H.look === 'masonry') { const k = noise2(x * 0.7, z * 0.7, seed + 8); paint('rock', 'wall').lerp(C.rock2, 0.25 + 0.2 * k); }
      else if (H.look === 'terrace' && !C.snow) { grass(x, z, true); if (Math.floor((R - W - r) / FURROW) % 2) tmp.lerp(C.grass2, 0.55); }
      else grass(x, z, true);
      push(x, h, z);
    }
    if (!H.Rh) {
      const mid = pos.length / 3;
      if (H.look === 'masonry') paint('rock', 'wall'); else grass(H.x, H.z, true);
      push(H.x, H.top + H.crown, H.z);
      for (let j = 0; j < SEG; j++) idx.push(mid, base0 + j + 1, base0 + j);
    }
    strip(base0, last);
  }
  /** The colour of a face at height h: strata, or courses of stone (a tower's darker, a terrace wall's warmer). */
  function wallColour(H, x, h, z, j) {
    const k = noise2(x * 0.11, z * 0.11, seed + 5);
    if (!H.look) { paint('rock').lerp(C.rock2, 0.5 + 0.5 * Math.sin(h * 1.7 + k * 2)); return; }
    const course = Math.floor((h - (H.foot ?? 0)) / COURSE), block = Math.floor(j / 3 + (course % 2) * 0.5);
    const v = 0.5 + 0.5 * Math.sin(course * 2.3 + block * 1.7 + k * 3);
    paint(H.look === 'masonry' ? 'rock' : 'rock2', 'wall').lerp(H.look === 'masonry' ? C.rock2 : C.rock, 0.2 + 0.5 * v);
    if (H.look === 'terrace') tmp.lerp(C.sand, 0.18);
  }
  function strip(base0, last) {
    const cols = SEG + 1;
    for (let i = 0; i < last; i++) for (let j = 0; j < SEG; j++) {
      const a = base0 + i * cols + j, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // (the pools and the caves' mouths cut out first: that adds vertices)
  let whole = idx;
  if (T.caves?.length) {
    from.push(idx.length);
    whole = idx.slice(0, from[0]);
    T.hills.forEach((H, hi) => {
      let part = idx.slice(from[hi], from[hi + 1]);
      for (const c of T.caves) if (c.hill === hi) part = cutMouths(pos, col, surf, part, c);
      for (const i of part) whole.push(i);
    });
  }
  const tris = T.dips?.length ? cutDips(pos, col, surf, whole, T.dips) : whole;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSurf', new THREE.Float32BufferAttribute(surf, 1));
  g.setIndex(tris);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false }));
  m.name = 'terrain';
  return m;
}

function smooth(t) { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); }

/**
 * The triangles `idx` of the hill cave c runs under (over `pos`, `col` and
 * `surf`, which it adds to) with the cave's mouths cut out: those near one are
 * split along their longest edge until they are small, and each that is left
 * across its edge is cut along it. Returns the new list.
 */
function cutMouths(pos, col, surf, idx, c) {
  const out = [], mids = new Map(), cuts = new Map(), dist = new Map(), SMALL = 0.35;
  const f = (i) => { let v = dist.get(i); if (v === undefined) dist.set(i, (v = hollowDist(c, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]))); return v; };
  /** The point a share t of the way from vertex a to b, as a new vertex. */
  const between = (a, b, t) => {
    for (let k = 0; k < 3; k++) { pos.push(lerp(pos[a * 3 + k], pos[b * 3 + k], t)); col.push(lerp(col[a * 3 + k], col[b * 3 + k], t)); }
    surf.push(surf[a]);
    return pos.length / 3 - 1;
  };
  const shared = (map, a, b, make) => { const key = a < b ? a + ',' + b : b + ',' + a; let m = map.get(key); if (m === undefined) map.set(key, (m = make(Math.min(a, b), Math.max(a, b)))); return m; };
  const mid = (a, b) => shared(mids, a, b, (p, q) => between(p, q, 0.5));
  /** Where the edge from a to b (one in the mouth, one not) crosses the mouth's edge. */
  const cross = (a, b) => shared(cuts, a, b, (p, q) => {
    const at = (t) => hollowDist(c, ...[0, 1, 2].map((k) => lerp(pos[p * 3 + k], pos[q * 3 + k], t))), sign = f(p) < 0;
    let lo = 0, hi = 1;
    for (let n = 0; n < 10; n++) { const m = (lo + hi) / 2; if (at(m) < 0 === sign) lo = m; else hi = m; }
    return between(p, q, (lo + hi) / 2);
  });
  const long = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  const cut = (v) => {
    const e = [long(v[0], v[1]), long(v[1], v[2]), long(v[2], v[0])], most = Math.max(...e), d = v.map(f);
    if (Math.min(...d) > most * 1.7) { out.push(...v); return; }
    if (most > SMALL) {
      const k = e.indexOf(most), a = v[k], b = v[(k + 1) % 3], o = v[(k + 2) % 3], m = mid(a, b);
      cut([a, m, o]); cut([m, b, o]);
      return;
    }
    const inside = d.map((q) => q < 0), n = inside.filter(Boolean).length;
    if (n === 0) out.push(...v);
    else if (n < 3) {
      // (the corner that is by itself, first)
      const k = inside.indexOf(n === 1), a = v[k], b = v[(k + 1) % 3], o = v[(k + 2) % 3], ab = cross(a, b), ao = cross(a, o);
      if (n === 1) out.push(ab, b, o, ab, o, ao); else out.push(a, ab, ao);
    }
  };
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]], ys = v.map((i) => pos[i * 3 + 1]);
    if (Math.min(...ys) > c.top + 0.2) out.push(...v); else cut(v);
  }
  return out;
}

/**
 * The triangles `idx` (over `pos`, `col` and `surf`, which it adds to) with a round hole
 * where each pool in `dips` is sunk into the ground ({ x, z, r, y }: only the
 * ground near its height, so no face of rock is cut): a triangle across a
 * pool's edge is split in four, and again, and what is left of it inside is
 * drawn in onto the edge. Returns the new list.
 */
function cutDips(pos, col, surf, idx, dips) {
  const out = [], mids = new Map(), onEdge = new Map(), DEPTH = 4;
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const add = (x, y, z, c, s) => { pos.push(x, y, z); col.push(...c); surf.push(s); return pos.length / 3 - 1; };
  const colour = (i) => [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]];
  const mid = (a, b) => {
    const key = a < b ? a + ',' + b : b + ',' + a;
    let m = mids.get(key);
    if (m === undefined) {
      const A = P(a), B = P(b), ca = colour(a), cb = colour(b);
      mids.set(key, (m = add((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, ca.map((v, k) => (v + cb[k]) / 2), surf[a])));
    }
    return m;
  };
  /** Vertex i, or a copy of it drawn out onto pool D's edge if it is inside. */
  const out1 = (i, D) => {
    const [x, y, z] = P(i), q = Math.hypot(x - D.x, z - D.z);
    if (q >= D.r) return i;
    const key = i + ':' + dips.indexOf(D);
    let j = onEdge.get(key);
    if (j === undefined) { const k = D.r / Math.max(q, 1e-4); onEdge.set(key, (j = add(D.x + (x - D.x) * k, y, D.z + (z - D.z) * k, colour(i), surf[i]))); }
    return j;
  };
  /** How triangle a, b, c meets pool D: 'out' (clear of it), 'in' (inside it) or 'edge'. */
  const meets = (a, b, c, D) => {
    const v = [P(a), P(b), P(c)], q = v.map(([x, , z]) => Math.hypot(x - D.x, z - D.z));
    if (Math.max(...q) <= D.r) return 'in';
    // (the nearest any of its edges comes to the middle, or 0 with the middle inside it)
    let near = Infinity, sign = 0;
    for (let k = 0; k < 3; k++) {
      const [ax, , az] = v[k], [bx, , bz] = v[(k + 1) % 3], ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz || 1;
      const t = clamp(((D.x - ax) * ux + (D.z - az) * uz) / L2, 0, 1);
      near = Math.min(near, Math.hypot(D.x - ax - ux * t, D.z - az - uz * t));
      sign += Math.sign(ux * (D.z - az) - uz * (D.x - ax));
    }
    return Math.abs(sign) === 3 || near < D.r ? 'edge' : 'out';
  };
  const cut = (a, b, c, D, depth) => {
    const how = meets(a, b, c, D);
    if (how === 'out') { out.push(a, b, c); return; }
    if (how === 'in') return;
    if (depth === 0) { out.push(out1(a, D), out1(b, D), out1(c, D)); return; }
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    for (const [p, q, r] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) cut(p, q, r, D, depth - 1);
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2], ys = [pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]];
    const D = dips.find((D) => ys.every((y) => y > D.y - 0.3 && y < D.y + 0.6) && meets(a, b, c, D) !== 'out');
    if (D) cut(a, b, c, D, DEPTH); else out.push(a, b, c);
  }
  return out;
}

/**
 * What grows and lies about on coast layout L. `D`: the biome's decor
 * (levelgen.js); `rng`: the level's dice; `free(x, z, pad)`: clear of the
 * ways and of what the layout keeps clear; `put(type, x, z, size)`,
 * `boulder(x, z, size)` and `stack(x, z)` stand one thing each.
 */
export function coastDecor(L, { D, rng, free, put, boulder, stack, low, tall }) {
  const T = L.T, E = T.E, G = GROUND, k = low ? 0.5 : 1;
  // (nothing grows in a pool, or between a tower's merlons)
  const wet = L.inland?.pools.filter((P) => !P.sea) || [];
  if (wet.length) { const free0 = free; free = (x, z, pad) => free0(x, z, pad) && wet.every((P) => Math.hypot(P.x - x, P.z - z) > P.r + pad + 0.3); }
  const highest = T.hills.reduce((b, H, i) => (b < 0 || H.top > T.hills[b].top ? i : b), -1);
  const roll = (table) => {
    let r = rng() * table.reduce((a, [, w]) => a + w, 0);
    for (const [t, w] of table) { r -= w; if (r <= 0) return t; }
    return table[0][0];
  };
  /** `count` things from `table` where `fits(x, z)`, by throwing at the whole level. */
  const scatter = (count, fits, table, scale, pad) => {
    let placed = 0;
    for (let n = 0; n < count * 40 && placed < count; n++) {
      const x = (rng() * 2 - 1) * E, z = (rng() * 2 - 1) * E;
      if (!fits(x, z)) continue;
      const type = roll(table), big = tall.has(type);
      if (!free(x, z, big ? pad + 2.2 : pad)) continue;
      const sz = type === 'flower' ? 0.45 + rng() * 0.2 : type.includes('ush') ? 0.55 + rng() * 0.25 : scale * (0.8 + rng() * 0.35);
      if (put(type, x, z, sz)) placed++;
    }
  };
  // how much there is of each kind of ground, from a coarse look at it
  let plainArea = 0, topArea = 0;
  for (let x = -E; x <= E; x += 3) for (let z = -E; z <= E; z += 3) {
    const on = T.levelAt(x, z);
    if (on >= 0) topArea += 9; else if (T.d(x, z) > G.beach + 1.5) plainArea += 9;
  }
  const plain = (x, z) => T.levelAt(x, z) < 0 && T.d(x, z) > G.beach + 1.5 && !T.byFace(x, z, 1.6);
  const top = (x, z) => { const on = T.levelAt(x, z); return on >= 0 && on !== highest && !T.hills[on].low && T.within(T.hills[on], x, z) > 2.2 && !T.byFace(x, z, 1.6); };
  const crown = (x, z) => T.levelAt(x, z) === highest && T.within(T.hills[highest], x, z) > 1.2;
  const beach = (x, z) => { const d = T.d(x, z); return d > 1.5 && d < G.beach + 0.5 && T.levelAt(x, z) < 0; };
  // (a sand bar grows little: what its beach has, and a palm or a pine here and there)
  const trees = T.sandy ? [...(D.beach || [['rock', 0.6], ['bush', 0.4]]), [D.trees[0][0], 0.5]] : D.trees;
  scatter(Math.round(clamp(plainArea / 45, 8, 90) * k * D.density * (T.sandy ? 0.5 : 1)), plain, trees, 0.85, 0.4);
  scatter(Math.round(clamp(topArea / 60, 4, 50) * k * D.density), top, D.trees, 0.78, 0.4);
  if (highest >= 0) scatter(Math.round(8 * k), crown, D.summit || [['flower', 0.6], ['bush', 0.25], ['rock', 0.15]], 0.5, 0.2);
  scatter(Math.round(12 * k), beach, D.beach || [['rock', 0.6], ['bush', 0.4]], 0.6, 0.3);
  scatter(Math.round(10 * k * D.flowers), (x, z) => { const d = T.d(x, z); return d > G.beach && d < G.beach + 2.5 && T.levelAt(x, z) < 0; }, [['flower', 1]], 0.5, 0.2);
  if (D.beachPalms) scatter(Math.round(D.beachPalms * k), (x, z) => { const d = T.d(x, z); return d > 3 && d < G.beach + 1.5 && T.levelAt(x, z) < 0; }, [['palm', 1]], 0.8, 0.6);
  if (!low) {
    scatter(40, (x, z) => { const d = T.d(x, z); return d > 0.6 && d < 3; }, [['pebble', 1]], 1, 0.1);
    scatter(Math.round(clamp(plainArea / 28, 20, 130) * D.tufts * (T.sandy ? 0.4 : 1)), (x, z) => T.levelAt(x, z) < 0 && T.d(x, z) > G.beach + 0.5 && !T.byFace(x, z, 0.8), [['grassTuft', 1]], 1, 0.1);
    scatter(Math.round(clamp(topArea / 14, 10, 90) * D.tufts), (x, z) => { const on = T.levelAt(x, z); return on >= 0 && T.within(T.hills[on], x, z) > 0.6 && !T.byFace(x, z, 0.6); }, [['grassTuft', 1]], 1, 0.1);
  }
  // boulders tumbled against the foot of each rock face
  // (none against a saddle: a boulder there would be a step up into the notch)
  const byNotch = (x, z, pad) => T.hills.some((K) => K.low && T.within(K, x, z) > -GROUND.face - pad);
  T.hills.forEach((H, hi) => {
    if (H.low) return;
    const every = D.boulders[H.on >= 0 ? 1 : 0], n = Math.round((TAU * H.Rmax) / every);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (rng() - 0.5) * 0.04, s = (H.on >= 0 ? 0.9 : 1.3) + rng() * (H.on >= 0 ? 0.8 : 1.4), r = H.Rf(a) + 0.5 + s * 0.35;
      const x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r;
      if (rng() < 0.35 || !free(x, z, 0.6 + s * 0.6) || byNotch(x, z, 1.4 + s)) continue;
      if (T.levelAt(x, z) !== H.on || T.byFace(x, z, -0.1) && T.hills.some((K, ki) => ki !== hi && T.within(K, x, z) > -GROUND.face - 0.3 && T.within(K, x, z) < 0.3)) continue;
      if (H.on < 0 ? T.d(x, z) < 2.5 : T.within(T.hills[H.on], x, z) < 1.6) continue;
      boulder(x, z, s);
    }
  });
  // sea stacks standing off the shore, in water too deep to wade
  const stacks = Math.round(D.seaStacks * k);
  for (let n = 0, placed = 0; n < stacks * 30 && placed < stacks; n++) {
    const x = (rng() * 2 - 1) * (E - 2), z = (rng() * 2 - 1) * (E - 2), d = T.d(x, z);
    if (d > -7 || d < -34 || !free(x, z, 3)) continue;
    stack(x, z);
    placed++;
  }
}
