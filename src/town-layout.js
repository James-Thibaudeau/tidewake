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
import { AGROUND } from './config.js';
import { islandHeight, edgeFactor } from './island-forms.js';
import { clamp, hash2, headingOf, wrapAngle } from './util.js';
import { townSpec, TOWN_ARC, FEATURE_SITES } from './town-styles.js';
import { stairOf } from './town-stair.js';
import { gateOf } from './far-harbour.js';

/** What ground a building can stand on: `minGround` high at least, and no more than `maxStep` of fall under it. */
export const LOT = { minGround: 1.5, maxStep: 3.4, sink: 1.6, sill: 0.25, apart: 0.6, nose: 1.2 };
/** What stands at the water's edge (a fort, a gate on the quay): its floor no lower than the quay's, and never over water a boat can sail into (`AGROUND`). */
export const SHORE = { minGround: AGROUND };
/**
 * What stands on piles at the water's edge (Driftwood Landing): its floor at `deck` at the least, never over water a
 * boat can sail into (`deep`), its front at `front` (just past the waterline: d is up the beach) or a little higher,
 * and the boardwalk before it over the surf (`walk`, from-to in d).
 */
export const STILTS = { deck: 2.3, deep: AGROUND, front: -0.3, walk: [-1.25, -0.1] };
/** The slipway's lot at Port Haven (Phase 10.3 builds on it): along the shore, and from out in the water to up the beach. */
export const SLIPWAY = { s: [-31, -18], d: [-12, 16] };
/** Lanternfall's lantern stair: a string of paper lanterns across it every so many metres; a string across a lane is drawn this much smaller; its last flight begins this far inside the square; houses keep this far off its sides. */
export const STAIR = { every: 2.6, lane: 0.75, into: 2.5, clear: 1.0 };
/** The quay: its top, how far it runs inland, and how far down its wall goes. */
export const QUAY = { top: 1.7, d: [0.5, 11], foot: -2.4 };

/** How low the ground under a lot may go, by its footing ('ground', 'shore' or 'stilts'). */
export function lowestGround(footing) { return footing === 'shore' ? SHORE.minGround : footing === 'stilts' ? STILTS.deep : LOT.minGround; }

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

/**
 * A small thing's parts: its kit's, and where it has `legs` (a string of lanterns across a slope: how far each of its
 * two posts goes on down, left and right) those posts as long as that.
 */
export function thingParts(K, Th) {
  const parts = K.things[Th.kind];
  if (!parts || !Th.legs) return parts;
  return parts.map((p) => { const down = p[0] === 'box' && p[3] > 1 ? Math.max(0, Th.legs[p[5] < 0 ? 0 : 1]) : 0; return down ? ['box', p[1], p[2], p[3] + down, p[4], p[5], p[6] - down, p[7]] : p; });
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

/** A frozen pond (Frostharbor's): its bank is `lip` high round the ice, `edge` out from it, and `bank` wide in all, down to the snow. */
export const POND = { lip: 0.16, edge: 0.35, bank: 1.5 };
/** Pond P (layoutTown's `pond`) on `ground`: the level its ice lies at, over the highest ground under it. */
export function pondLevel(P, ground) {
  let y = -Infinity;
  for (const k of [0, 0.5, 1]) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; y = Math.max(y, ground(...lotPoint(P, Math.cos(a) * P.rx * k, Math.sin(a) * P.rz * k))); }
  return y + 0.05;
}
/** What of pond P is over (x, z): (x, z) => { y (-Infinity off it), ice }. */
export function pondTop(P, ground) {
  const y = pondLevel(P, ground), c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  return (x, z) => {
    const dx = x - P.x, dz = z - P.z, lx = dx * c - dz * s, lz = dx * s + dz * c, k = Math.hypot(lx / P.rx, lz / P.rz);
    if (k <= 1) return { y, ice: true };
    const off = Math.hypot(lx, lz) * (1 - 1 / k);   // (how far past the ice)
    if (off > POND.bank) return { y: -Infinity, ice: false };
    const top = y + POND.lip, u = (off - POND.edge) / (POND.bank - POND.edge);
    return { y: u < 0 ? y + POND.lip * (off / POND.edge) : top + (ground(x, z) - top) * u, ice: false };
  };
}

/**
 * How much of the camera's arm, from what it looks at (tx, ty, tz) out to where it would
 * be (x, y, z), is clear of the town's buildings, in the island's space: 1 when nothing
 * is in the way, else the share of the way to the first one it meets, `pad` m short of
 * it. A building the arm starts inside doesn't count. (game.js pulls the camera in.)
 */
export function armClear(T, tx, ty, tz, x, y, z, pad = 1.2) {
  const dx = x - tx, dy = y - ty, dz = z - tz;
  let best = 1;
  for (const K of T.lots) {
    // into the lot's own space, where it is a box
    const c = Math.cos(K.yaw), s = Math.sin(K.yaw), ox = tx - K.x, oz = tz - K.z;
    const o = [c * ox - s * oz, ty, s * ox + c * oz], d = [c * dx - s * dz, dy, s * dx + c * dz];
    const lo = [-K.hw - pad, K.base - 1, -K.hd - pad], hi = [K.hw + pad, K.floor + K.h + pad, K.hd + pad];
    let t0 = -Infinity, t1 = Infinity;
    for (let i = 0; i < 3 && t0 <= t1; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) t0 = Infinity; continue; }
      const a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i];
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 <= t1 && t0 > 0 && t0 < best) best = t0;
  }
  return best;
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
 *   lots       [{ kind, x, z, yaw, hw, hd, h, floor, base, mirror, seed, row, role, footing, steps, garden }]
 *              a building each: where it stands, which way its door faces, its floor's
 *              height and the lowest ground under it (its plinth goes down to that)
 *   feature    the lot that is the port's feature (also in lots), with its `top`; null where the port
 *              has none among its lots (the far harbour's stands out in the water)
 *   church, cottage, house   those lots, where the town has them (house: the one on the far harbour's hill)
 *   paving     [{ kind: 'quay' | 'main' | 'square' | 'lane' | 'path' | 'boardwalk', w, pts: [{ x, z, px, pz }] }]
 *              a ribbon each: the points down its middle, and the way across it at each
 *              (the quay's is the way to the sea: its wall stands on that edge)
 *   pond       { x, z, yaw, rx, rz } a frozen pond, where the port has one (pondLevel, pondTop: how it lies)
 *   things     [{ kind, x, z, yaw, k, keep }] the small things: `keep` ones are still drawn from mid distance
 *   berths     [{ x, z, yaw, ashore }] boats along the quay and pulled up the beach
 *   reserved   [{ name, x, z, yaw, hw, hd }] ground held back (Port Haven's slipway)
 *   lighthouse { x, z } | null
 *   light      { x, y, z } | null: the lighthouse's lamp, where the town draws the lighthouse
 *              itself (a kit's own, or a feature that is one); null = world.js's lighthouse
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
  let lighthouse = lighthouseSpot(I), light = null;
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
    const L = { kind, x, z, yaw, hw: w / 2, hd: dep / 2, h, s: o.s ?? 0, d: o.d ?? 0, mirror: !!o.mirror, seed: o.seed ?? 0, row: o.row ?? -1, role: o.role || 'street', footing: o.footing || T[kind].footing || 'ground' };
    // the ground under it: its floor is a doorstep above the ground at its front, and its back sinks into the hill
    // (closer for what stands at the water's edge or on piles, where the sea bed falls away under it)
    let lo = Infinity, hi = -Infinity, front = -Infinity;
    const grid = L.footing === 'ground' ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1];
    for (const fx of grid) for (const fz of grid) {
      const g = H(...lotPoint(L, fx * L.hw, fz * L.hd));
      lo = Math.min(lo, g); hi = Math.max(hi, g);
      if (fz === 1) front = Math.max(front, g);
    }
    L.floor = Math.max(front + LOT.sill, hi - (T[kind].sink || LOT.sink), L.footing === 'shore' ? QUAY.top : L.footing === 'stilts' ? STILTS.deck : -Infinity);
    L.base = lo;
    // (a bull ring's floor is level: no lower than the highest ground within `level` of its middle)
    const lv = T[kind].level;
    if (lv) for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (i * i + j * j <= 36) L.floor = Math.max(L.floor, H(...lotPoint(L, (i / 6) * lv, (j / 6) * lv)) + 0.08);
    const door = H(...lotPoint(L, (L.mirror ? -1 : 1) * (T[kind].door || 0), L.hd + 0.8));
    L.steps = L.footing === 'ground' ? clamp(Math.round((L.floor - door) / 0.5) - 1, 0, 2) : 0;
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
  // the main street, as a box: where the coast bends in, a row's lots turn toward it as they stand back from the shore
  // (Brightwater's cantina stood right across it), and one may put no more than its nose, `LOT.nose`, into the way
  const [mx, mz] = onAxis((QUAY.d[1] + sq.d[0]) / 2), mainStreet = { x: mx, z: mz, yaw: ahead, hw: K.street / 2, hd: (sq.d[0] - QUAY.d[1]) / 2 };
  const lowest = (L) => lowestGround(L.footing);
  /** Why a lot can't stand where it is (null = it can). */
  // (where the main street is a stair, all of it up the hill is kept clear, its lanterns' posts included, whichever way the hill turns the houses)
  const [swx, swz] = onAxis(QUAY.d[1] + 50), stairWay = { x: swx, z: swz, yaw: ahead, hw: K.street / 2 + STAIR.clear, hd: 50 };
  const refuse = (L, own = null) => {
    if (L.base < lowest(L)) return 'water';
    if (L.footing === 'ground' && L.floor - L.base > (T[L.kind].plinth || LOT.maxStep)) return 'steep';   // (a chapel may stand on a terrace)
    if (L.footing === 'stilts' && L.floor > STILTS.deck + LOT.sink) return 'steep';
    for (const fx of [-1, 1]) for (const fz of [-1, 1]) {
      const [x, z] = lotPoint(L, fx * L.hw, fz * L.hd);
      if (Math.abs(wrapAngle(Math.atan2(z, x) - D.angle)) > TOWN_ARC) return 'arc';
    }
    if (own !== 'pierFoot' && lotsOverlap(L, pier, 0.6)) return 'pier';
    if (lighthouse && own !== 'lighthouse' && Math.hypot(L.x - lighthouse.x, L.z - lighthouse.z) < Math.max(L.hw, L.hd) + 4.5) return 'lighthouse';
    for (const R of reserved) if (lotsOverlap(L, R, 1)) return R.name;
    if (own !== 'square' && lotsOverlap(L, square, 0.8)) return 'square';
    if (L.row >= 0 && lotsOverlap(L, mainStreet, -LOT.nose)) return 'street';
    if (L.row >= 0 && FEATURE_SITES[spec.feature] === 'line' && lotsOverlap(L, stairWay)) return 'stair';
    for (const O of lots) if (lotsOverlap(L, O, LOT.apart)) return 'lot';
    return null;
  };
  const stand = (L, own) => { const why = refuse(L, own); if (why) return null; lots.push(L); return L; };

  const rows = K.rows.slice(0, spec.rows ?? K.rows.length);
  const widths = Object.fromEntries(Object.keys(T).map((k) => [k, T[k].size[0]]));

  // ---- the lighthouse: where the kit has one of its own, it is a lot like any other (and its lamp is
  // where world.js puts the glow and the beam); where the feature is the lighthouse, it stands in its place
  const lamp = (L) => { const l = T[L.kind].light, [x, z] = lotPoint(L, (L.mirror ? -1 : 1) * l.x, l.z); return { x, y: L.floor + l.y, z }; };
  const fk = spec.feature, site = FEATURE_SITES[fk];
  if (T[fk]?.light) lighthouse = null;
  else if (T.lighthouse && lighthouse) {
    const L = lot('lighthouse', lighthouse.x, lighthouse.z, headingOf(lighthouse.x, lighthouse.z), { role: 'lighthouse', seed: 4, footing: 'shore' });
    lots.push(L);
    light = lamp(L);
  }

  // ---- the feature, on its site: the square at the head of the main street, the shore beyond the
  // quay (a headland), astride the foot of the pier, the hilltop above the town, or the shallows
  const FEAT = { role: 'feature', seed: 1 };
  let feature = null;
  if (!fk || site === 'water') feature = null;   // (a gate in the water is no lot: it is put with the small things, below)
  else if (site === 'square') feature = stand(lotOn(fk, 0, square.hd - 1.4, FEAT), 'square');
  else if (site === 'pierFoot') {
    // at the back of the quay's edge, or a little further up where the water before it is too deep
    for (const up of [0, 0.5, 1, 1.5, 2, 3]) {
      const d = QUAY.d[0] + up + T[fk].size[1] / 2, [x, z] = onAxis(d);
      if ((feature = stand(lot(fk, x, z, ahead, { ...FEAT, d }), 'pierFoot'))) break;
    }
  } else if (site === 'headland' || site === 'shallows' || site === 'shore') {
    // along the shore past either end of the quay, the nearest first
    const w = T[fk].size[0] / 2, reach = site !== 'shallows' ? [6, 10, 14, 18, 24, 30, 36] : [0, 6, -6, 12, 18, 24];
    const fronts = site !== 'shallows' ? [2.5, 5, 8] : [STILTS.front, STILTS.front + 0.6, STILTS.front + 1.2];
    search: for (const r of reach) for (const side of [1, -1]) for (const df of fronts) {
      if ((feature = stand(lotAt(fk, side > 0 ? spec.quay[1] + r + w : spec.quay[0] - r - w, df, FEAT), site))) break search;
    }
  } else if (site === 'hilltop' || site === 'line') {
    // (the line's is the chapel at the top of the stair: the stair itself is laid with the streets, below)
    // (a big one may stand to one side of the main street's line, where the ground there takes it better)
    const sides = T[fk].level ? [0, -8, 8, -14, 14] : [0];
    search: for (const dd of [7, 11, 15, 4, 19]) for (const ds of sides) if ((feature = stand(lotAt(fk, ds, rows[rows.length - 1].d + dd, FEAT), site))) break search;
  } else if (site === 'ridge') {
    // a line of them along the hill above the town, on one contour, the middle one the feature; each may
    // shift a little along it to find its ground, and if one can't, the whole line tries higher or lower
    const n = T[fk].ridge || 1, gap = T[fk].size[0] + 3.5, order = [0];   // (apart enough that their backs clear on a curving contour)
    for (let k = 1; order.length < n; k++) order.push(k, -k);
    search: for (const dd of [6, 9, 3, 12, 15]) {
      const d = rows[rows.length - 1].d + dd, from = lots.length;
      for (const k of order.slice(0, n)) {
        let L = null;
        for (const ds of [0, 1.5, -1.5, 3, -3]) if ((L = stand(lotAt(fk, k * gap + ds, d, k ? { role: 'mill', seed: 5 + Math.abs(k) * 2 + (k > 0) } : FEAT), site))) break;
        if (!L) { lots.splice(from); feature = null; continue search; }
        if (!k) feature = L;
      }
      break;
    }
  } else throw new Error(`town-layout.js: no site "${site}" yet (${fk})`);
  if (fk && !feature && site !== 'water') throw new Error(`town-layout.js: ${I.name} has no ground for its ${fk}`);
  if (feature) feature.top = feature.floor + T[fk].size[2];
  if (T[fk]?.light) { light = lamp(feature); lighthouse = { x: light.x, z: light.z }; }

  // ---- the church: behind the square to one side (the other side, or nearer its middle, where the ground won't
  // take it), or on a hill too steep for that, beside the square with its length along the hill and its door to the street
  let church = null;
  for (const [lx, lz] of [[1, 3.2], [-1, 3.2], [1, 5.6], [-1, 5.6], [0.55, 3.2], [-0.55, 3.2]]) {
    if ((church = stand(lotOn('church', lx * (sq.half - 4.6), -square.hd + lz, { role: 'church', seed: 2 }), 'square'))) break;
  }
  for (const [side, ds] of [[1, 9.5], [-1, 9.5], [1, 13], [-1, 13]]) {
    if (church) break;
    const P = at(side * (sq.half + ds), (sq.d[0] + sq.d[1]) / 2 + 1);
    church = stand(lot('church', P.x, P.z, headingOf(-side * P.tx, -side * P.tz), { role: 'church', seed: 2, s: side * (sq.half + ds), d: (sq.d[0] + sq.d[1]) / 2 + 1 }));
  }
  // … or lower down, beside the main street below the square, where the hill is gentler
  for (const [side, ds] of [[1, 6], [-1, 6], [1, 12], [-1, 12]]) {
    if (church) break;
    church = stand(lotAt('church', side * (K.street / 2 + ds + T.church.size[0] / 2), sq.d[0] - T.church.size[1] + 1, { role: 'church', seed: 2 }));
  }

  // ---- the rows up the hill, either side of the main street
  rows.forEach((R, k) => {
    const dFront = R.d - 2.4, bySquare = dFront < sq.d[1] + 1 && R.d + 3 > sq.d[0] - 1;
    for (const side of [1, -1]) {
      const end = Math.min(R.half[side > 0 ? 1 : 0], spec.wide ?? Infinity);
      // (where the main street is a stair hung with lanterns, its posts stand either side of it: the rows keep back)
      let s = bySquare ? sq.half + 1.4 : Math.max(K.street / 2 + (site === 'line' ? 1.8 : 0.9), 3.4), first = side > 0 ? R.first : null;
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
        if (!L) { s += site === 'line' ? 0.5 : 1.5; continue; }   // (as near a stair as it may stand)
        if (L.kind === first) first = null;
        L.garden = L.kind === 'cottage' && k >= 3;
        s += L.hw * 2 + R.gap + wob * 0.9; n++;
      }
    }
  });
  // ---- Driftwood Landing: net lofts and cottages on piles at the water's edge, along the beach past either end of the quay
  if (spec.stilts) {
    const k = rows.length, mix = { cottage: 3, warehouse: 2 };
    for (const side of [1, -1]) {
      const s0 = (side > 0 ? spec.quay[1] : -spec.quay[0]) + 1.5;
      for (let s = s0, n = 0, tries = 0; s < s0 + 44 && tries < 40; tries++) {
        const kind = pick(mix, hash2(k * 4 + side, n * 31 + tries, seed)), mirror = hash2(n, k * 2 + side, seed + 7) < 0.5;
        let L = null;
        for (const df of [STILTS.front, STILTS.front + 0.6, STILTS.front + 1.2]) if ((L = stand(lotAt(kind, side * (s + widths[kind] / 2), df, { row: k, role: 'stilts', footing: 'stilts', mirror, seed: 10 + lots.length })))) break;
        if (!L) { s += 1.5; continue; }
        s += L.hw * 2 + 2.2 + hash2(n, 5 + side, seed) * 1.6; n++;
      }
    }
  }
  const last = Math.max(...lots.filter((L) => L.row >= 0 && L.role !== 'stilts').map((L) => L.d + L.hd));

  // ---- Grandma's cottage: alone on the hill above the town, on the far side from the church, looking out to where you sail in
  let cottage = null;
  if (spec.cottage) {
    search: for (const dd of [30, 26, 34, 22, 38]) for (const ss of [-20, -26, -14, -32, -8]) {
      const P = at(ss, rows[rows.length - 1].d + dd);
      if ((cottage = stand(lot('cottage', P.x, P.z, ahead, { role: 'cottage', seed: 3, s: ss, d: rows[rows.length - 1].d + dd })))) break search;
    }
    if (cottage) cottage.garden = true;
  }
  // ---- the far harbour's house on the hill: alone above the town, looking down the pier's line at the gate, as far as it is mended
  let house = null;
  if (spec.hill) {
    const kind = `hill${clamp(I.house | 0, 0, 3)}`;
    search: for (const dd of [22, 26, 18, 30, 34]) for (const ss of [-12, -8, -16, -4, 0, 8, 12]) {
      const P = at(ss, rows[rows.length - 1].d + dd);
      if ((house = stand(lot(kind, P.x, P.z, ahead, { role: 'hill', seed: 3, s: ss, d: rows[rows.length - 1].d + dd })))) break search;
    }
    if (!house) throw new Error(`town-layout.js: ${I.name} has no ground for the house on the hill`);
  }
  const alone = cottage || house;

  // ---- what is paved: the quay, the main street to the square, a lane before each row, the path up the hill
  // (nothing is paved on ground that is held back: a ribbon stops short of it)
  const ribbon = (kind, w, all, o = {}) => {
    const run = [];
    for (const P of [...all, null]) {
      if (P && !reserved.some((R) => inside(R, P.x, P.z, w / 2 + 0.3))) { run.push(P); continue; }
      if (run.length > 1) paving.push({ kind, w, pts: run.splice(0), ...o });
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
  // … and one that bends the once, from a to c, turning toward b on its way (each point's own way across it, so its edges stay whole)
  const bent = (a, b, c) => {
    const n = Math.max(2, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 1.4));
    return Array.from({ length: n + 1 }, (_, j) => {
      const t = j / n, [x, z] = [0, 1].map((k) => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]), [dx, dz] = [0, 1].map((k) => (1 - t) * (b[k] - a[k]) + t * (c[k] - b[k])), l = Math.hypot(dx, dz) || 1;
      return { x, z, px: dz / l, pz: -dx / l };
    });
  };
  const q = spec.quay;
  ribbon('quay', QUAY.d[1] - QUAY.d[0], along(q[0], q[1], (QUAY.d[0] + QUAY.d[1]) / 2));
  ribbon('main', K.street, through([onAxis(site === 'pierFoot' ? QUAY.d[0] + 0.3 : QUAY.d[1] - 0.5), onAxis(sq.d[0] + 0.5)]), { steps: site === 'line' });   // (through the gate, where there is one)
  // Lanternfall's lantern stair: the main street is a stair, and it goes on up from the square to the chapel,
  // its last flight climbing from inside the square to the chapel's terrace (`top`): town-stair.js lays both step by step
  const stairTop = site === 'line' ? feature.d - feature.hd - 0.3 : 0;
  if (site === 'line') ribbon('main', K.street, through([onAxis(sq.d[1] - STAIR.into), onAxis(stairTop)]), { steps: true, top: feature.floor });
  if (site === 'line') feature.steps = 0;   // (the stair is the way up to its door: none of its own on top of that)
  // and a feature on a terrace may have a stair along the terrace's front to its gate, built up as the chapel's is (Brightwater's bull ring)
  const gate = feature && T[feature.kind].approach;
  if (gate) { ribbon('path', gate.w, through(gate.stair.map(([x, z]) => lotPoint(feature, x, z))), { steps: true, top: feature.floor, landing: gate.landing }); feature.steps = 0; }
  const flights = paving.filter((P) => P.steps).map((P) => stairOf(P, H)), onStair = (x, z) => Math.max(-Infinity, ...flights.map((F) => F.at(x, z)));
  // the boardwalk over the surf before the houses on piles, on each side from the quay's end to the last of them
  const walks = [];
  for (const side of [1, -1]) {
    const piles = lots.filter((L) => L.footing === 'stilts' && Math.sign(L.s) === side);
    if (!piles.length) continue;
    const end = side > 0 ? spec.quay[1] : spec.quay[0], far = side > 0 ? Math.max(...piles.map((L) => L.s + L.hw)) + 1.5 : Math.min(...piles.map((L) => L.s - L.hw)) - 1.5;
    ribbon('boardwalk', STILTS.walk[1] - STILTS.walk[0], along(end, far, (STILTS.walk[0] + STILTS.walk[1]) / 2));
    walks.push([end, far]);
  }
  ribbon('square', square.hd * 2, through([lotPoint(square, -square.hw, 0), lotPoint(square, square.hw, 0)]));
  const lanes = [];
  for (let k = 1; k < rows.length; k++) {
    const row = lots.filter((L) => L.row === k);
    if (!row.length) continue;
    // (a lane stops at the square, and at anything that stands on it)
    const d = rows[k].d - 2.4 - K.lane / 2 - 0.9, run = [];   // (each run is kept in `lanes` too, for the lanterns strung across it)
    for (const P of [...along(Math.min(...row.map((L) => L.s - L.hw)) - 1.5, Math.max(...row.map((L) => L.s + L.hw)) + 1.5, d), null]) {
      if (P && !inside(square, P.x, P.z, 0.2) && !lots.some((L) => L.row < 0 && inside(L, P.x, P.z, K.lane / 2))) { run.push(P); continue; }
      if (run.length > 1) lanes.push({ k, d, pts: run.slice() });
      ribbon('lane', K.lane, run.splice(0));
    }
  }
  const up = site === 'line' ? [] : [onAxis(sq.d[1] - 0.5), onAxis(site === 'hilltop' || site === 'ridge' ? feature.d - feature.hd - 0.8 : last + 2.5)];
  if (alone) { const P = at(alone.s * 0.4, (last + alone.d) / 2); up.push([P.x, P.z], lotPoint(alone, 0, alone.hd + (house ? 1.2 : 3.4))); }
  if (gate) ribbon('path', 1.7, bent(up[0], lotPoint(feature, ...gate.bend), lotPoint(feature, gate.foot[0], gate.foot[1] - gate.under)));
  else if (up.length) ribbon('path', 1.7, through(up));

  // ---- the small things
  const put = (kind, x, z, yaw, o = {}) => things.push({ kind, x, z, yaw: yaw + (o.turn || 0), k: o.k || 1, keep: !!o.keep, y: o.y, legs: o.legs, far: !!o.far });
  const thing = (kind, s, d, o) => { const P = at(s, d); put(kind, P.x, P.z, headingOf(P.nx, P.nz), o); };
  const near = (L, kind, lx, lz, o) => put(kind, ...lotPoint(L, lx, lz), L.yaw, o);
  const free = (x, z, r) => !lots.some((L) => Math.hypot(L.x - x, L.z - z) < Math.max(L.hw, L.hd) + r);
  // on the quay: bollards along its edge, a lantern on a post every so often, barrels and crates by the net lofts
  for (let s = q[0] + 2; s < q[1] - 1; s += 6.5) if (Math.abs(s) > 4) thing('bollard', s, QUAY.d[0] + 0.9, { y: QUAY.top });
  for (let s = q[0] + 5; s < q[1] - 2; s += K.lamp.post) thing('lampPost', Math.abs(s) < 5 ? s + 6 : s, QUAY.d[0] + 2.2, { y: QUAY.top, keep: true });
  // … and along the boardwalk, on its landward edge
  for (const [end, far] of walks) for (let k = 1; k * K.lamp.post < Math.abs(far - end) - 2; k++) thing('lampPost', end + Math.sign(far - end) * k * K.lamp.post, STILTS.walk[1] - 0.3, { y: STILTS.deck - 0.1, keep: true });
  // … and up the path to the hall, by turns on either side of it (Frostharbor: "follow the lamps")
  if (spec.pathLamps) for (const P of paving.filter((R) => R.kind === 'path')) for (let i = 1, n = 0; i < P.pts.length - 1; i += spec.pathLamps, n++) {
    const p = P.pts[i], e = (n % 2 ? -1 : 1) * (P.w / 2 + 0.45);
    put('pathLamp', p.x + p.px * e, p.z + p.pz * e, ahead, { keep: true });
  }
  for (const L of lots) {
    if (L.kind === 'warehouse') {
      // (a loft on piles has its barrels out on the boardwalk)
      const r = hash2(L.seed, 5, seed), side = L.mirror ? -1 : 1, y = L.footing === 'stilts' ? STILTS.deck - 0.1 : undefined;
      near(L, 'barrel', side * 2.6, L.hd + 1.0, { y }); near(L, 'barrel', side * 3.5, L.hd + 1.3, { y });
      if (r < 0.7) near(L, 'crate', -side * 2.8, L.hd + 1.0, { turn: r * 2, y });
      if (r > 0.3 && !y) near(L, 'crate', -side * 2.2, L.hd + 2.0, { turn: r * 5, k: 0.8 });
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
        if (flights.some((F) => inside({ ...F.point(F.length / 2, 0), yaw: ahead, hw: F.half, hd: F.length / 2 }, x, z, 1.6))) continue;   // (none on the stair)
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
  // the southern kit's: palms in tubs along the back of the quay and at the square's corners, two market stalls
  // on the quay by the foot of the pier, and paper lanterns strung across the streets
  if (K.things.palm) {
    for (let s = q[0] + 4; s < q[1] - 2; s += 10) if (Math.abs(s) > 6) thing('palm', s, QUAY.d[1] - 1.1, { y: QUAY.top, keep: true });
    for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('palm', ...lotPoint(square, fx * (square.hw - 1.2), fz * (square.hd - 1.2)), ahead, { keep: true });
    for (const s of [-9, 9]) thing('stall', s, QUAY.d[1] - 3.6, { y: QUAY.top, turn: s > 0 ? 0.15 : -0.15 });
  }
  if (K.things.lanterns) {
    // up the stair and across the plaza, one string every few metres, at the height of the step it stands on, each of
    // its posts down to the ground at its own side (`legs`). Their lanterns show from any distance; posts and cords, close by
    const string = (x, z, yaw, y, k = 1) => put('lanterns', x, z, yaw, { y: y - 0.05, k, legs: [-1, 1].map((e) => (y - 0.05 - H(...lotPoint({ x, z, yaw }, e * 3 * k, 0)) + 0.3) / k) });
    if (site === 'line') for (let d = QUAY.d[1] + 1.2; d <= stairTop - 0.8; d += STAIR.every) {
      const [x, z] = onAxis(d);
      string(x, z, ahead, Math.max(H(x, z), onStair(x, z)));
    }
    // across a lane, in the gaps between the houses above it, every other gap, both posts clear of everything
    const clear = (x, z) => !lots.some((L) => inside(L, x, z, 0.25)) && !inside(square, x, z, 0.5);
    for (const Ln of lanes) {
      const row = lots.filter((L) => L.row === Ln.k).sort((a, b) => a.s - b.s);
      let strung = 0;
      for (let i = 1; i < row.length && strung < 3; i += 2) {
        const s = (row[i - 1].s + row[i - 1].hw + row[i].s - row[i].hw) / 2, P = at(s, Ln.d), r = 3.0 * STAIR.lane;
        if (Math.abs(s) < K.street / 2 + 2 || !clear(P.x + P.nx * r, P.z + P.nz * r) || !clear(P.x - P.nx * r, P.z - P.nz * r)) continue;
        string(P.x, P.z, headingOf(P.nx, P.nz) + Math.PI / 2, H(P.x, P.z), STAIR.lane);
        strung++;
      }
    }
  }
  // the eastern kit's: stone lanterns at the square's corners and by turns up the main street, racks of nets and fish and
  // small boats drawn up on the shingle past either end of the quay, and a low wall with a pine over it beside some houses
  if (K.things.stoneLantern) {
    for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put('stoneLantern', ...lotPoint(square, fx * (square.hw - 0.9), fz * (square.hd - 0.9)), ahead, { keep: true });
    for (let d = QUAY.d[1] + 2.5, n = 0; d < sq.d[0] - 1; d += 5, n++) { const [x, z] = onAxis(d), e = (n % 2 ? -1 : 1) * (K.street / 2 + 0.5); put('stoneLantern', x + Math.cos(ahead) * e, z - Math.sin(ahead) * e, ahead, { keep: true }); }
    const beach = (kind, s, d, r, o) => { const P = at(s, d), h = H(P.x, P.z); if (h > 0.45 && h < 3.2 && free(P.x, P.z, r) && !(lighthouse && Math.hypot(P.x - lighthouse.x, P.z - lighthouse.z) < r + 3.5)) thing(kind, s, d, o); };
    for (const side of [1, -1]) {
      const s0 = side > 0 ? q[1] : q[0];
      for (const [r, d, turn] of [[4.5, 4.9, 0.25], [9.5, 5.3, -0.2], [21, 5.0, 0.12]]) beach('skiff', s0 + side * r, d, 0.5, { turn: side * turn, keep: true });
      for (const [r, d, kind, turn] of [[6, 8.6, 'netRack', 0.2], [12.5, 9.0, 'fishRack', -0.15], [18.5, 8.6, 'netRack', -0.25], [14.8, 6.4, 'barrel', 0]]) beach(kind, s0 + side * r, d, 0.5, { turn });
    }
    for (const L of lots) {
      if (L.row < 1 || hash2(L.seed, 21, seed) > 0.6) continue;
      const e = hash2(L.seed, 22, seed) < 0.5 ? -1 : 1, [wx, wz] = lotPoint(L, e * (L.hw + 3.0), L.hd - 0.6), W = { x: wx, z: wz, yaw: L.yaw, hw: 2.4, hd: 0.9 };
      if (lots.some((O) => lotsOverlap(W, O, 0.2)) || lotsOverlap(W, square, 0.5) || lotsOverlap(W, mainStreet, 0.8) || things.some((B) => B.kind === 'pineWall' && Math.hypot(B.x - wx, B.z - wz) < 6)) continue;
      put('pineWall', wx, wz, L.yaw, { keep: true });
    }
  }
  // the hot springs' small pools, along the beach past either end of the quay, where it is level enough to hold one
  if (K.things.hotPool) for (const side of [1, -1]) for (const [r, d, k] of [[3.2, 7.2, 0.9], [15.8, 6.6, 1.15], [24, 7.4, 1], [28.5, 6.0, 0.8], [33, 7.6, 1.1]]) {
    const s = (side > 0 ? q[1] : q[0]) + side * r, P = at(s, d), g = [[0, 0], [1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]].map(([a, b]) => H(P.x + a * k, P.z + b * k)), lo = Math.min(...g), hi = Math.max(...g);
    if (lo < 0.6 || hi > 4 || hi - lo > 1.1 || !free(P.x, P.z, 1.6) || things.some((B) => Math.hypot(B.x - P.x, B.z - P.z) < 3.4) || (lighthouse && Math.hypot(P.x - lighthouse.x, P.z - lighthouse.z) < 6)) continue;
    thing('hotPool', s, d, { k, y: hi - 0.22, keep: true, turn: side * 0.3 });
  }
  // the far harbour's gate, standing in the water off its piers, drawn from any distance; and by the house on the hill, once
  // its garden is planted, a maple, a stone lantern and a bench that looks down on it all
  if (site === 'water') { const G = gateOf(I); put(fk, G.x, G.z, G.yaw, { y: 0, keep: true, far: true }); }
  if (house?.kind === 'hill3') {
    put('fruitTree', ...lotPoint(house, 6.0, 4.0), 0.6, { k: 1.35, keep: true, y: house.floor });
    put('stoneLantern', ...lotPoint(house, -6.1, 4.3), house.yaw, { keep: true, y: house.floor });
    put('bench', ...lotPoint(house, 0.2, 2.4), house.yaw, { y: house.floor });
  }
  // a crane on the quay before the first two warehouses, where the kit has one
  if (K.things.crane) lots.filter((L) => L.kind === 'warehouse' && L.row === 0).slice(0, 2).forEach((L) => near(L, 'crane', 0, L.hd + 4.6, { y: QUAY.top, keep: true }));
  // salt pans on the beach flats past either end of the quay, two deep, where the flats are level
  if (spec.pans) {
    for (const side of [1, -1]) for (let r = 7; r < 62; r += 7.2) for (const d of [3.4, 7.8]) {
      const s = side > 0 ? q[1] + r : q[0] - r, P = at(s, d), M = { x: P.x, z: P.z, yaw: headingOf(P.nx, P.nz), hw: 3.3, hd: 2.2 };
      const g = [[-3.1, -2], [3.1, -2], [-3.1, 2], [3.1, 2], [0, 0]].map(([lx, lz]) => H(...lotPoint(M, lx, lz))), lo = Math.min(...g), hi = Math.max(...g);
      if (lo < 0.35 || hi > 3.2 || hi - lo > 0.9 || !free(P.x, P.z, 4.2) || lotsOverlap(M, pier, 1.5)) continue;
      if (lighthouse && Math.hypot(P.x - lighthouse.x, P.z - lighthouse.z) < 9) continue;
      put('saltPan', P.x, P.z, M.yaw, { y: lo - 0.04, keep: true });
    }
  }
  // on the square: the market cross and its stalls, on the side away from the church
  put('cross', ...lotPoint(square, -plus * sq.half * 0.52, -1), ahead, { keep: true });
  for (const [lx, lz, turn] of [[-8.6, 3.9, 0.2], [-3.4, -4.7, -0.3], [6.4, 2.9, -0.15]]) if (site !== 'line' || Math.abs(lx) > 5) put('stall', ...lotPoint(square, plus * lx, lz), ahead, { turn });   // (none under the lantern stair)
  // on the beach beyond the slipway: racks of fish and nets drying, boats pulled up
  if (spec.slipway) {
    const s0 = SLIPWAY.s[0];
    for (const [ds, d, kind, turn] of [[-6, 8.5, 'netRack', 0.25], [-12.5, 9.5, 'fishRack', -0.2], [-19, 8.2, 'netRack', -0.35], [-9, 5.8, 'barrel', 0]]) { const P = at(s0 + ds, d); if (H(P.x, P.z) > 0.8) thing(kind, s0 + ds, d, { turn }); }
    for (const [ds, d, turn] of [[-4.5, 3.2, 0.3], [-15.5, 3.4, -0.4]]) { const P = at(s0 + ds, d); berths.push({ x: P.x, z: P.z, yaw: headingOf(P.nx, P.nz) + turn, ashore: true }); }
  }
  // boats along the quay wall, clear of the pier and of the berth at its end
  // (the far harbour's one lies between its first two piers, clear of where you do)
  for (const s of site === 'water' ? [-12] : [q[0] + 6, 14, 27, q[1] - 9]) {
    if (Math.abs(s) < 8) continue;
    const P = at(s, -8);   // (out past the surf)
    if (H(P.x, P.z) < -0.6) berths.push({ x: P.x, z: P.z, yaw: headingOf(P.tx, P.tz) + (hash2(s | 0, 3, seed) < 0.5 ? Math.PI : 0), ashore: false });
  }

  // (nothing small stands on ground that is held back, or in a building: a gate on the quay, say)
  for (let i = things.length - 1; i >= 0; i--) if (reserved.some((R) => inside(R, things[i].x, things[i].z, 0.6)) || lots.some((L) => (L !== house || things[i].y == null) && inside(L, things[i].x, things[i].z, 0.3))) things.splice(i, 1);

  // ---- where the island's own trees keep out: every lot, everything paved, the slipway, the gardens
  const exclusions = [];
  for (const L of lots) exclusions.push([L.x, L.z, Math.max(L.hw, L.hd) + (L.garden ? 4.5 : 2.4)]);
  if (cottage) exclusions.push([cottage.x, cottage.z, 10]);
  for (const P of paving) {
    const r = P.w / 2 + 1.6, every = Math.max(1, Math.floor(r / 2.2));
    P.pts.forEach((p, i) => { if (i % every === 0 || i === P.pts.length - 1) exclusions.push([p.x, p.z, r]); });
  }
  // (and a way up that is only there on foot: Warmwell's, past its springs)
  const past = feature && T[feature.kind];
  for (const way of [past?.walk, past?.spur]) if (way) for (const p of through(way.map(([x, z]) => lotPoint(feature, x, z)))) exclusions.push([p.x, p.z, 2.6]);
  for (const R of reserved) for (let j = -2; j <= 2; j++) exclusions.push([...lotPoint(R, 0, j * R.hd / 2.5), R.hw + 1.5]);
  for (const B of things) if (B.kind === 'netRack' || B.kind === 'fishRack' || B.kind === 'stall' || B.kind === 'saltPan' || B.kind === 'hotPool') exclusions.push([B.x, B.z, B.kind === 'saltPan' ? 4.4 : 3.2]);

  // ---- Frostharbor's frozen pond, on the level ground by the end of a lane, and no tree in it
  let pond = null;
  if (spec.pond) {
    const P = at(spec.pond.s, spec.pond.d);
    pond = { x: P.x, z: P.z, yaw: headingOf(P.nx, P.nz), rx: spec.pond.rx, rz: spec.pond.rz };
    exclusions.push([pond.x, pond.z, Math.max(pond.rx, pond.rz) + POND.bank + 1]);
  }

  const mid = onAxis(sq.d[0]), far = Math.max(...lots.map((L) => Math.hypot(L.x - mid[0], L.z - mid[1])));
  return {
    port: I.name, style: spec.style, spec, at, ahead, dock: { x: P0.x, z: P0.z, nx: dir[0], nz: dir[1] },
    lots, feature, church, cottage, house, paving, pond, things, berths, reserved, lighthouse, light, square, pier, exclusions,
    centre: { x: mid[0], y: H(mid[0], mid[1]) + 6, z: mid[1], r: far },
  };
}
