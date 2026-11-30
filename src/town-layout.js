// Where a port's town stands (docs/shipped-plans.md, "Port towns"): the quay, the
// main street, the square, the rows of houses up the hill, the feature's site, the
// ground held back (Port Haven's slipway) and the small things round them, all from
// what the island already is: its heights, its coast, its dock and its seed. Pure:
// no three.js, and no draw from the world's rng(), so nothing else in the world moves.
//
// A town is laid out in its own two measures, `s` and `d`: `d` is how far up the
// hill (a row of houses keeps to one `d`, which is a contour of the island: the
// coast's own line, drawn in), and `s` runs along that line from the pier's own
// line (positive on the side the boat lies). `at(s, d)` turns them into a place on
// the island, in the island's own space (x, z from its middle, as world.js's
// exclusions are). The square, the feature and the church square up to the pier
// instead, so they face the way you sail in.
import { islandHeight, edgeFactor } from './island-forms.js';
import { clamp, hash2, headingOf, wrapAngle } from './util.js';
import { townSpec, TOWN_ARC, FEATURE_SITES } from './town-styles.js';

/** What ground a building can stand on: `minGround` high at least, and no more than `maxStep` of fall under it. */
export const LOT = { minGround: 1.5, maxStep: 3.4, sink: 1.6, sill: 0.25, apart: 0.6 };
/** The slipway's lot at Port Haven (Phase 10.3 builds on it): along the shore, and from out in the water to up the beach. */
export const SLIPWAY = { s: [-31, -18], d: [-12, 16] };
/** The quay: its top, how far it runs inland, and how far down its wall goes. */
export const QUAY = { top: 1.7, d: [0.5, 11], foot: -2.4 };

/** Where the lighthouse stands: on the shore beside the pier, on the first side with ground for it (world.js's rule, as ever). */
export function lighthouseSpot(I) {
  for (const off of [0.22, -0.22, 0.4, -0.4]) {
    const la = I.dock.angle + off, lr = I.r * edgeFactor(I, la) * 0.86;
    const x = Math.cos(la) * lr, z = Math.sin(la) * lr;
    if (islandHeight(I, I.x + x, I.z + z) >= 1) return { x, z };
  }
  return null;
}

/** A point of a lot's own space (x along its front, +z out of its door) in the island's. */
export function lotPoint(L, lx, lz) {
  const c = Math.cos(L.yaw), s = Math.sin(L.yaw);
  return [L.x + lx * c + lz * s, L.z - lx * s + lz * c];
}

/** Do two lots (rectangles: x, z, yaw, hw, hd) come within `apart` of each other? */
export function lotsOverlap(A, B, apart = 0) {
  const ax = [[Math.cos(A.yaw), -Math.sin(A.yaw)], [Math.sin(A.yaw), Math.cos(A.yaw)]];
  const bx = [[Math.cos(B.yaw), -Math.sin(B.yaw)], [Math.sin(B.yaw), Math.cos(B.yaw)]];
  const dx = B.x - A.x, dz = B.z - A.z;
  for (const [ux, uz] of [...ax, ...bx]) {
    const ra = A.hw * Math.abs(ux * ax[0][0] + uz * ax[0][1]) + A.hd * Math.abs(ux * ax[1][0] + uz * ax[1][1]);
    const rb = B.hw * Math.abs(ux * bx[0][0] + uz * bx[0][1]) + B.hd * Math.abs(ux * bx[1][0] + uz * bx[1][1]);
    if (Math.abs(dx * ux + dz * uz) > ra + rb + apart) return false;
  }
  return true;
}

// the town's two measures: the coast either side of the dock, smoothed, and the same line drawn in up the hill
function townFrame(I) {
  const a0 = I.dock.angle, STEP = 0.005, N = Math.ceil((TOWN_ARC + 0.12) / STEP), PAD = 18;
  const raw = [];
  for (let i = -N - PAD; i <= N + PAD; i++) raw.push(I.r * edgeFactor(I, a0 + i * STEP));
  const coast = new Float64Array(2 * N + 1);
  for (let i = 0; i <= 2 * N; i++) { let sum = 0; for (let k = -PAD; k <= PAD; k++) sum += raw[i + PAD + k]; coast[i] = sum / (2 * PAD + 1); }
  const curves = new Map();
  const curve = (d) => {
    const key = Math.round(d * 20);
    let C = curves.get(key);
    if (C) return C;
    const x = new Float64Array(2 * N + 1), z = new Float64Array(2 * N + 1), s = new Float64Array(2 * N + 1);
    for (let i = 0; i <= 2 * N; i++) { const a = a0 + (i - N) * STEP, r = coast[i] * (1 - d / coast[N]); x[i] = Math.cos(a) * r; z[i] = Math.sin(a) * r; }
    for (let i = N + 1; i <= 2 * N; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    for (let i = N - 1; i >= 0; i--) s[i] = s[i + 1] - Math.hypot(x[i] - x[i + 1], z[i] - z[i + 1]);
    curves.set(key, (C = { x, z, s }));
    return C;
  };
  /** The place `s` along the hill and `d` up it: { x, z }, the way downhill to the sea there (nx, nz) and along the hill (tx, tz). */
  const at = (s, d) => {
    const C = curve(d);
    let lo = 0, hi = 2 * N;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (C.s[mid] <= s) lo = mid; else hi = mid; }
    const k = clamp((s - C.s[lo]) / Math.max(1e-6, C.s[hi] - C.s[lo]), 0, 1);
    const x = C.x[lo] + (C.x[hi] - C.x[lo]) * k, z = C.z[lo] + (C.z[hi] - C.z[lo]) * k;
    const i0 = Math.max(0, lo - 4), i1 = Math.min(2 * N, hi + 4);
    let tx = C.x[i1] - C.x[i0], tz = C.z[i1] - C.z[i0];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    let nx = tz, nz = -tx;
    if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
    return { x, z, nx, nz, tx, tz };
  };
  return { at, shore: coast[N] };
}

const pick = (mix, roll) => {
  const total = Object.values(mix).reduce((a, b) => a + b, 0);
  let r = roll * total;
  for (const [k, w] of Object.entries(mix)) { r -= w; if (r <= 0) return k; }
  return Object.keys(mix)[0];
};

/**
 * Lay out island I's town. `spec`: what it is built from (town-styles.js's townSpec;
 * null = the port has no town yet, and so has the layout).
 * Returns {
 *   port, style, at(s, d), dock: { x, z, nx, nz },
 *   lots       [{ kind, x, z, yaw, hw, hd, h, floor, base, mirror, seed, row, role, steps, garden }]
 *              a building each: where it stands, which way its door faces, its floor's
 *              height and the lowest ground under it (its plinth goes down to that)
 *   feature    the lot that is the port's feature (also in lots), with its `top`
 *   church, cottage   those lots, where the town has them
 *   paving     [{ kind: 'quay' | 'main' | 'square' | 'lane' | 'path', w, pts: [{ x, z, px, pz }] }]
 *              a ribbon each: the points down its middle, and the way across it at each
 *              (the quay's is the way to the sea: its wall stands on that edge)
 *   things     [{ kind, x, z, yaw, k, keep }] the small things: `keep` ones are still drawn from mid distance
 *   berths     [{ x, z, yaw, ashore }] boats along the quay and pulled up the beach
 *   reserved   [{ name, x, z, yaw, hw, hd }] ground held back (Port Haven's slipway)
 *   lighthouse { x, z } | null
 *   exclusions [[x, z, r], …] where the island's own trees keep out
 *   centre     { x, y, z, r } the middle of it all, for its glow from far off
 * }
 */
export function layoutTown(I, spec = townSpec(I.name)) {
  if (!spec) return null;
  const K = spec.kit, T = K.templates, seed = I.seed, F = townFrame(I), at = F.at;
  const H = (x, z) => islandHeight(I, I.x + x, I.z + z);
  const lots = [], things = [], reserved = [], paving = [], berths = [];

  // ---- what is already there, or promised: the pier, the lighthouse, the slipway
  const D = I.dock, dir = [Math.cos(D.angle), Math.sin(D.angle)], ahead = headingOf(dir[0], dir[1]);
  const onAxis = (d) => [dir[0] * (F.shore - d), dir[1] * (F.shore - d)];      // a place on the pier's own line, d up the hill
  const pierMid = (D.coastR * 0.9 + D.endR) / 2;
  const pier = { x: dir[0] * pierMid, z: dir[1] * pierMid, yaw: ahead, hw: 2.7, hd: (D.endR - D.coastR * 0.9) / 2 + 1 };
  const lighthouse = lighthouseSpot(I);
  if (spec.slipway) {
    const P = at((SLIPWAY.s[0] + SLIPWAY.s[1]) / 2, (SLIPWAY.d[0] + SLIPWAY.d[1]) / 2);
    reserved.push({ name: 'slipway', x: P.x, z: P.z, yaw: headingOf(P.nx, P.nz), hw: (SLIPWAY.s[1] - SLIPWAY.s[0]) / 2, hd: (SLIPWAY.d[1] - SLIPWAY.d[0]) / 2 });
  }
  // the square squares up to the pier: its own x runs along the shore, its +z down to the sea
  const sq = K.square, [sqx, sqz] = onAxis((sq.d[0] + sq.d[1]) / 2);
  const square = { x: sqx, z: sqz, yaw: ahead, hw: sq.half, hd: (sq.d[1] - sq.d[0]) / 2 };
  const P0 = at(0, 0), plus = Math.cos(ahead) * P0.tx - Math.sin(ahead) * P0.tz > 0 ? 1 : -1;   // which way along it is +s
  const inside = (R, x, z, grow = 0) => {
    const dx = x - R.x, dz = z - R.z, c = Math.cos(R.yaw), s = Math.sin(R.yaw);
    return Math.abs(dx * c - dz * s) < R.hw + grow && Math.abs(dx * s + dz * c) < R.hd + grow;
  };

  // ---- a lot: a template stood at (x, z), its door the way `yaw` faces
  const lot = (kind, x, z, yaw, o = {}) => {
    const [w, dep, h] = T[kind].size;
    const L = { kind, x, z, yaw, hw: w / 2, hd: dep / 2, h, s: o.s ?? 0, d: o.d ?? 0, mirror: !!o.mirror, seed: o.seed ?? 0, row: o.row ?? -1, role: o.role || 'street' };
    // the ground under it: its floor is a doorstep above the ground at its front, and its back sinks into the hill
    let lo = Infinity, hi = -Infinity, front = -Infinity;
    for (const fx of [-1, 0, 1]) for (const fz of [-1, 0, 1]) {
      const g = H(...lotPoint(L, fx * L.hw, fz * L.hd));
      lo = Math.min(lo, g); hi = Math.max(hi, g);
      if (fz === 1) front = Math.max(front, g);
    }
    L.floor = Math.max(front + LOT.sill, hi - LOT.sink);
    L.base = lo;
    const door = H(...lotPoint(L, (L.mirror ? -1 : 1) * (T[kind].door || 0), L.hd + 0.8));
    L.steps = clamp(Math.round((L.floor - door) / 0.5) - 1, 0, 2);
    return L;
  };
  // … with the middle of its front at (s, dFront) on the hill, facing downhill
  const lotAt = (kind, s, dFront, o = {}) => {
    const dep = T[kind].size[1], P = at(s, dFront);
    return lot(kind, P.x - P.nx * dep / 2, P.z - P.nz * dep / 2, headingOf(P.nx, P.nz), { ...o, s, d: dFront + dep / 2 });
  };
  // … on the square, in the square's own measure (lx towards +s, its front at lz from the square's middle), facing the pier
  const lotOn = (kind, lx, lz, o = {}) => {
    const dep = T[kind].size[1], [x, z] = lotPoint(square, lx * plus, lz - dep / 2);
    return lot(kind, x, z, ahead, { ...o, s: lx, d: (sq.d[0] + sq.d[1]) / 2 - lz + dep / 2 });
  };
  /** Why a lot can't stand where it is (null = it can). */
  const refuse = (L, own = null) => {
    if (L.base < LOT.minGround) return 'water';
    if (L.floor - L.base > LOT.maxStep) return 'steep';
    for (const fx of [-1, 1]) for (const fz of [-1, 1]) {
      const [x, z] = lotPoint(L, fx * L.hw, fz * L.hd);
      if (Math.abs(wrapAngle(Math.atan2(z, x) - D.angle)) > TOWN_ARC) return 'arc';
    }
    if (lotsOverlap(L, pier, 0.6)) return 'pier';
    if (lighthouse && Math.hypot(L.x - lighthouse.x, L.z - lighthouse.z) < Math.max(L.hw, L.hd) + 4.5) return 'lighthouse';
    for (const R of reserved) if (lotsOverlap(L, R, 1)) return R.name;
    if (own !== 'square' && lotsOverlap(L, square, 0.8)) return 'square';
    for (const O of lots) if (lotsOverlap(L, O, LOT.apart)) return 'lot';
    return null;
  };
  const stand = (L, own) => { const why = refuse(L, own); if (why) return null; lots.push(L); return L; };

  // ---- the square: the feature at the head of the main street, the church behind it to one side
  const site = FEATURE_SITES[spec.feature];
  if (site !== 'square') throw new Error(`town-layout.js: no site "${site}" yet (${spec.feature})`);
  const fk = spec.feature, feature = stand(lotOn(fk, 0, square.hd - 1.4, { role: 'feature', seed: 1 }), 'square');
  if (!feature) throw new Error(`town-layout.js: ${I.name} has no ground for its ${fk}`);
  feature.top = feature.floor + T[fk].size[2];
  const church = stand(lotOn('church', sq.half - 4.6, -square.hd + 3.2, { role: 'church', seed: 2 }), 'square');

  // ---- the rows up the hill, either side of the main street
  const widths = Object.fromEntries(Object.keys(T).map((k) => [k, T[k].size[0]]));
  const rows = K.rows.slice(0, spec.rows ?? K.rows.length);
  rows.forEach((R, k) => {
    const dFront = R.d - 2.4, bySquare = dFront < sq.d[1] + 1 && R.d + 3 > sq.d[0] - 1;
    for (const side of [1, -1]) {
      const end = R.half[side > 0 ? 1 : 0];
      let s = bySquare ? sq.half + 1.4 : Math.max(K.street / 2 + 0.9, 3.4), first = side > 0 ? R.first : null;
      for (let n = 0, tries = 0; s < end && tries < 90; tries++) {
        const roll = hash2(k * 4 + side, n * 31 + tries, seed);
        let kind = first || pick(R.mix, roll);
        if (s + widths[kind] > end + 1.5) {                       // too wide for what is left of the row: the widest kind that still fits
          kind = Object.keys(R.mix).filter((q) => s + widths[q] <= end + 1.5).sort((a, b) => widths[b] - widths[a])[0];
          if (!kind) break;
        }
        // where that kind can't stand, a narrower one may (beside the slipway, round the lighthouse)
        const wob = hash2(k * 4 + side, n * 17 + 5, seed + 3), mirror = hash2(n, k * 2 + side, seed + 7) < 0.5;
        let L = null;
        for (const q of [kind, ...Object.keys(R.mix).filter((o) => widths[o] < widths[kind]).sort((a, b) => widths[b] - widths[a])]) {
          L = stand(lotAt(q, side * (s + widths[q] / 2), dFront + (k > 1 ? (wob - 0.5) * 0.9 : 0), { row: k, role: k === 0 ? 'quay' : 'street', mirror, seed: 10 + lots.length }));
          if (L || q === first) break;
        }
        if (!L) { s += 1.5; continue; }
        if (L.kind === first) first = null;
        L.garden = L.kind === 'cottage' && k >= 3;
        s += L.hw * 2 + R.gap + wob * 0.9; n++;
      }
    }
  });
  const last = Math.max(...lots.filter((L) => L.row >= 0).map((L) => L.d + L.hd));

  // ---- Grandma's cottage: alone on the hill above the town, on the far side from the church, looking out to where you sail in
  let cottage = null;
  if (spec.cottage) {
    search: for (const dd of [30, 26, 34, 22, 38]) for (const ss of [-20, -26, -14, -32, -8]) {
      const P = at(ss, rows[rows.length - 1].d + dd);
      if ((cottage = stand(lot('cottage', P.x, P.z, ahead, { role: 'cottage', seed: 3, s: ss, d: rows[rows.length - 1].d + dd })))) break search;
    }
    if (cottage) cottage.garden = true;
  }

  // ---- what is paved: the quay, the main street to the square, a lane before each row, the path up the hill
  // (nothing is paved on ground that is held back: a ribbon stops short of it)
  const ribbon = (kind, w, all) => {
    const run = [];
    for (const P of [...all, null]) {
      if (P && !reserved.some((R) => inside(R, P.x, P.z, w / 2 + 0.3))) { run.push(P); continue; }
      if (run.length > 1) paving.push({ kind, w, pts: run.splice(0) });
      run.length = 0;
    }
  };
  // a ribbon along the hill at one height, and one straight from place to place: a point every couple of metres
  const along = (s0, s1, d) => {
    const out = [], n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 2.2));
    for (let j = 0; j <= n; j++) { const P = at(s0 + (s1 - s0) * j / n, d); out.push({ x: P.x, z: P.z, px: P.nx, pz: P.nz }); }
    return out;
  };
  const through = (places) => {
    const out = [];
    for (let i = 1; i < places.length; i++) {
      const [x0, z0] = places[i - 1], [x1, z1] = places[i], l = Math.hypot(x1 - x0, z1 - z0) || 1, n = Math.max(1, Math.ceil(l / 2.2));
      for (let j = i === 1 ? 0 : 1; j <= n; j++) out.push({ x: x0 + (x1 - x0) * j / n, z: z0 + (z1 - z0) * j / n, px: (z1 - z0) / l, pz: -(x1 - x0) / l });
    }
    return out;
  };
  const q = spec.quay;
  ribbon('quay', QUAY.d[1] - QUAY.d[0], along(q[0], q[1], (QUAY.d[0] + QUAY.d[1]) / 2));
  ribbon('main', K.street, through([onAxis(QUAY.d[1] - 0.5), onAxis(sq.d[0] + 0.5)]));
  ribbon('square', square.hd * 2, through([lotPoint(square, -square.hw, 0), lotPoint(square, square.hw, 0)]));
  for (let k = 1; k < rows.length; k++) {
    const row = lots.filter((L) => L.row === k);
    if (!row.length) continue;
    // (a lane stops at the square, and at anything that stands on it)
    const d = rows[k].d - 2.4 - K.lane / 2 - 0.9, run = [];
    for (const P of [...along(Math.min(...row.map((L) => L.s - L.hw)) - 1.5, Math.max(...row.map((L) => L.s + L.hw)) + 1.5, d), null]) {
      if (P && !inside(square, P.x, P.z, 0.2) && !lots.some((L) => L.row < 0 && inside(L, P.x, P.z, K.lane / 2))) { run.push(P); continue; }
      ribbon('lane', K.lane, run.splice(0));
    }
  }
  const up = [onAxis(sq.d[1] - 0.5), onAxis(last + 2.5)];
  if (cottage) { const P = at(cottage.s * 0.4, (last + cottage.d) / 2); up.push([P.x, P.z], lotPoint(cottage, 0, cottage.hd + 3.4)); }
  ribbon('path', 1.7, through(up));

  // ---- the small things
  const put = (kind, x, z, yaw, o = {}) => things.push({ kind, x, z, yaw: yaw + (o.turn || 0), k: o.k || 1, keep: !!o.keep, y: o.y });
  const thing = (kind, s, d, o) => { const P = at(s, d); put(kind, P.x, P.z, headingOf(P.nx, P.nz), o); };
  const near = (L, kind, lx, lz, o) => put(kind, ...lotPoint(L, lx, lz), L.yaw, o);
  const free = (x, z, r) => !lots.some((L) => Math.hypot(L.x - x, L.z - z) < Math.max(L.hw, L.hd) + r);
  // on the quay: bollards along its edge, a lantern on a post every so often, barrels and crates by the net lofts
  for (let s = q[0] + 2; s < q[1] - 1; s += 6.5) if (Math.abs(s) > 4) thing('bollard', s, QUAY.d[0] + 0.9, { y: QUAY.top });
  for (let s = q[0] + 5; s < q[1] - 2; s += K.lamp.post) thing('lampPost', Math.abs(s) < 5 ? s + 6 : s, QUAY.d[0] + 2.2, { y: QUAY.top, keep: true });
  for (const L of lots) {
    if (L.kind === 'warehouse') {
      const r = hash2(L.seed, 5, seed), side = L.mirror ? -1 : 1;
      near(L, 'barrel', side * 2.6, L.hd + 1.0); near(L, 'barrel', side * 3.5, L.hd + 1.3);
      if (r < 0.7) near(L, 'crate', -side * 2.8, L.hd + 1.0, { turn: r * 2 });
      if (r > 0.3) near(L, 'crate', -side * 2.2, L.hd + 2.0, { turn: r * 5, k: 0.8 });
    }
    if (L.kind === 'tavern') { near(L, 'barrel', 1.6, L.hd + 0.8); near(L, 'bench', -3.6, L.hd + 0.7, { turn: Math.PI }); }
    if (L.garden) {
      // a fence before the door with a gap for the gate, flowers under the windows, a fruit tree where there is room
      const m = L.mirror ? -1 : 1, all = L === cottage;
      for (const fx of [-1.65, 1.65]) near(L, 'fence', fx, L.hd + 2.0);
      near(L, 'flowers', 1.45, L.hd + 0.6); near(L, 'flowers', -1.45, L.hd + 0.6);
      for (const [tx, tz] of [[m * (L.hw + 2.4), 0.5], [-m * (L.hw + 2.6), -1]]) {
        const [x, z] = lotPoint(L, tx, tz);
        if (!all && !free(x, z, 1.6)) continue;
        put('fruitTree', x, z, tx, { k: 0.9 + hash2(L.seed, 9, seed) * 0.35, keep: true });
        if (!all) break;
      }
      if (all) {
        // Grandma's garden goes all the way round, with a washing line and a bench that looks out to sea
        for (const fz of [0.9, -1.2, -3.3]) for (const fx of [-1, 1]) near(L, 'fence', fx * (L.hw + 4.4), fz, { turn: Math.PI / 2 });
        for (const fx of [-3.75, 3.75, -5.85, 5.85]) near(L, 'fence', fx, L.hd + 2.0);
        near(L, 'washing', -m * 1.0, -L.hd - 2.6); near(L, 'bench', m * 3.6, L.hd + 1.0, { turn: Math.PI }); near(L, 'flowers', m * 3.9, L.hd + 2.8, { turn: 0.3 });
      } else if (hash2(L.seed, 4, seed) < 0.6) near(L, 'washing', 0, -L.hd - 2.2);
    }
  }
  // on the square: the market cross and its stalls, on the side away from the church
  put('cross', ...lotPoint(square, -plus * sq.half * 0.52, -1), ahead, { keep: true });
  for (const [lx, lz, turn] of [[-8.6, 3.9, 0.2], [-3.4, -4.7, -0.3], [6.4, 2.9, -0.15]]) put('stall', ...lotPoint(square, plus * lx, lz), ahead, { turn });
  // on the beach beyond the slipway: racks of fish and nets drying, boats pulled up
  if (spec.slipway) {
    const s0 = SLIPWAY.s[0];
    for (const [ds, d, kind, turn] of [[-6, 8.5, 'netRack', 0.25], [-12.5, 9.5, 'fishRack', -0.2], [-19, 8.2, 'netRack', -0.35], [-9, 5.8, 'barrel', 0]]) { const P = at(s0 + ds, d); if (H(P.x, P.z) > 0.8) thing(kind, s0 + ds, d, { turn }); }
    for (const [ds, d, turn] of [[-4.5, 3.2, 0.3], [-15.5, 3.4, -0.4]]) { const P = at(s0 + ds, d); berths.push({ x: P.x, z: P.z, yaw: headingOf(P.nx, P.nz) + turn, ashore: true }); }
  }
  // boats along the quay wall, clear of the pier and of the berth at its end
  for (const s of [q[0] + 6, 14, 27, q[1] - 9]) {
    if (Math.abs(s) < 8) continue;
    const P = at(s, -8);   // (out past the surf)
    if (H(P.x, P.z) < -0.6) berths.push({ x: P.x, z: P.z, yaw: headingOf(P.tx, P.tz) + (hash2(s | 0, 3, seed) < 0.5 ? Math.PI : 0), ashore: false });
  }

  // (nothing small stands on ground that is held back)
  for (let i = things.length - 1; i >= 0; i--) if (reserved.some((R) => inside(R, things[i].x, things[i].z, 0.6))) things.splice(i, 1);

  // ---- where the island's own trees keep out: every lot, everything paved, the slipway, the gardens
  const exclusions = [];
  for (const L of lots) exclusions.push([L.x, L.z, Math.max(L.hw, L.hd) + (L.garden ? 4.5 : 2.4)]);
  if (cottage) exclusions.push([cottage.x, cottage.z, 10]);
  for (const P of paving) {
    const r = P.w / 2 + 1.6, every = Math.max(1, Math.floor(r / 2.2));
    P.pts.forEach((p, i) => { if (i % every === 0 || i === P.pts.length - 1) exclusions.push([p.x, p.z, r]); });
  }
  for (const R of reserved) for (let j = -2; j <= 2; j++) exclusions.push([...lotPoint(R, 0, j * R.hd / 2.5), R.hw + 1.5]);
  for (const B of things) if (B.kind === 'netRack' || B.kind === 'fishRack' || B.kind === 'stall') exclusions.push([B.x, B.z, 3.2]);

  const mid = onAxis(sq.d[0]), far = Math.max(...lots.map((L) => Math.hypot(L.x - mid[0], L.z - mid[1])));
  return {
    port: I.name, style: spec.style, spec, at, ahead, dock: { x: P0.x, z: P0.z, nx: dir[0], nz: dir[1] },
    lots, feature, church, cottage, paving, things, berths, reserved, lighthouse, square, pier, exclusions,
    centre: { x: mid[0], y: H(mid[0], mid[1]) + 6, z: mid[1], r: far },
  };
}
