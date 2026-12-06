// The Yeti's island (Phase 20): where everything is. For now (20.1) only the
// plateau at the top, where the fight is: the low bank of snow round its rim,
// the gap in it where the path comes up, the lantern there (the checkpoint),
// him sitting in the middle, six stakes round him with a knot at the foot of
// each, the ropes from his shoulders down to the knots (as lines with heights,
// and the thin walls the controller bumps into), and three rocks for cover.
// The climb from the beach is a stub (20.2 lays it out, and the wreck, the
// ladder, the flower). yeti-rules.js is the fight on it.
//
// Angles are measured from the path: a point at angle a and r metres out is
// r × (sin(turn + a), cos(turn + a)) from the middle, so the path comes up at
// a = 0 and the stakes stand at YETI.stakes.first + k × 60°.
//
// Pure data (no three.js), so it runs in Node. Follows the level contract in
// shapes.js, plus `yeti` (the plateau, as below) and `climb` (a stub).
import { cyl, obox } from './shapes.js';
import { ASHORE, YETI } from '../config.js';

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Where (x, z) is on plateau T: `r` from the middle, `a` round from the path,
 * `along` the path's line and `across` it (positive round the way angles go).
 */
export function plateauLocal(T, x, z, out = {}) {
  const dx = x - T.c.x, dz = z - T.c.z, s = Math.sin(T.turn), c = Math.cos(T.turn);
  out.r = Math.hypot(dx, dz);
  out.a = wrap(Math.atan2(dx, dz) - T.turn);
  out.along = dx * s + dz * c;
  out.across = dx * c - dz * s;
  return out;
}

/** A rope's height over the plateau `d` m from his middle (it runs straight from his shoulder to the knot). */
export function ropeHeight(rope, d) {
  const k = (d - rope.r0) / (rope.r1 - rope.r0);
  return rope.h0 + (rope.h1 - rope.h0) * Math.max(0, Math.min(1, k));
}

/** Where a rope's height comes down to `h` (m from his middle). */
export const ropeAt = (rope, h) => rope.r0 + ((rope.h0 - h) / (rope.h0 - rope.h1)) * (rope.r1 - rope.r0);

/**
 * The thin walls a taut rope is to the controller: from his body out to where
 * it is low enough to step over (`stepUp`: ASHORE.stepUp), in pieces half a
 * metre long, each as tall as the rope at its inner end. Under a rope there is
 * no room to stand, so a wall from the snow up is the same thing to a capsule.
 * No piece is less than 0.12 m over `stepUp`: a wall only just taller than a
 * step is one a round foot can still get onto, and nobody should stand on a
 * rope. Each carries `rope` (its index), so the fight can take a slack one away.
 */
export function ropeBoxes(T, rope, stepUp = ASHORE.stepUp) {
  const out = [], half = rope.thick / 2, end = ropeAt(rope, stepUp), step = 0.5, rot = T.turn + rope.a - Math.PI / 2;
  const s = Math.sin(T.turn + rope.a), c = Math.cos(T.turn + rope.a);
  for (let d0 = T.yeti.r - 0.2; d0 < end - 1e-6; d0 += step) {
    const d1 = Math.min(end, d0 + step), mid = (d0 + d1) / 2, top = Math.max(ropeHeight(rope, d0) + half, stepUp + 0.12), y0 = T.c.y - 0.2;
    const box = obox(T.c.x + s * mid, (y0 + T.c.y + top) / 2, T.c.z + c * mid, (d1 - d0) / 2 + 0.01, (T.c.y + top - y0) / 2, half, rot, 'wood');
    box.rope = rope.i;
    out.push(box);
  }
  return out;
}

/**
 * The plateau, its middle at (x, y, z), its path coming up on the side
 * (sin turn, cos turn). Returns T:
 *   c, r, turn        the middle (y: the snow's height), the radius, the turn
 *   yeti              { x, y, z, r, h }: him, sitting, as you bump into him
 *   stakes            [{ i, a, x, y, z, r, h }]
 *   knots             [{ i, a, x, y, z, spots }]: at the foot of each stake; `spots`, where you
 *                     kneel to untie it, either side of its rope
 *   ropes             [{ i, a, r0, h0, r1, h1, thick, from, to }]: from his shoulders (r0 m out, h0 m up)
 *                     to the knot (r1, h1), heights over the snow
 *   rocks             [{ x, y, z, r, h }]
 *   lantern           { x, y, z, yaw, post }: where you come round (facing in), and its post
 *   ring              { inner, outer }: the radii of the two ways round (a hop at each rope, and none)
 *   gap               the half width of the gap in the bank where the path comes up
 */
export function buildYetiPlateau({ x = 0, y = YETI.plateau.y, z = 0, turn = 0 } = {}, Y = YETI) {
  const P = Y.plateau, S = Y.stakes, R = Y.rocks;
  const at = (a, r, u = 0) => {
    const s = Math.sin(turn + a), c = Math.cos(turn + a);
    return { x: x + s * r + c * u, y, z: z + c * r - s * u };
  };
  const T = { c: { x, y, z }, r: P.r, turn, yeti: { x, y, z, r: Y.yeti.r, h: Y.yeti.h }, stakes: [], knots: [], ropes: [], rocks: [], ring: { ...Y.ring }, gap: P.gap / 2 };
  for (let i = 0; i < S.n; i++) {
    const a = wrap(S.first + (i * 2 * Math.PI) / S.n), r1 = S.at - S.in;
    T.stakes.push({ i, a, ...at(a, S.at), r: S.r, h: S.h });
    T.knots.push({ i, a, ...at(a, r1), y: y + S.knot, spots: [-1, 1].map((side) => at(a, r1 - 0.45, side * S.side)) });
    const from = at(a, S.sit), to = at(a, r1);
    T.ropes.push({ i, a, r0: S.sit, h0: S.shoulder, r1, h1: S.knot, thick: S.thick, from: { ...from, y: y + S.shoulder }, to: { ...to, y: y + S.knot } });
  }
  for (let i = 0; i < 3; i++) T.rocks.push({ ...at(wrap(R.first + (i * 2 * Math.PI) / 3), R.at), r: R.r, h: R.h });
  const spot = at(0, P.lantern), post = at(0, P.lantern, T.gap + 0.5);
  T.lantern = { ...spot, yaw: wrap(turn + Math.PI), post: { x: post.x, z: post.z, r: 0.12, h: 2.4 } };
  return T;
}

/**
 * The level (the plateau, for now: 20.1). The ground is flat snow out to the
 * rim, then the bank, then a fall; the path goes down out of the gap.
 * `level.movers` holds the taut ropes (yeti-rules.js keeps it so).
 */
export function buildYetiLayout(opts = {}, Y = YETI) {
  const T = buildYetiPlateau(opts, Y), P = Y.plateau, y0 = T.c.y, w = {};
  const groundAt = (x, z) => {
    const L = plateauLocal(T, x, z, w), R = P.r;
    // the rim: the bank, its crest, and the fall beyond
    let rim = y0;
    if (L.r > R) {
      const out = L.r - R - P.bankW - 0.5;
      rim = out < 0 ? y0 + P.bank * smooth((L.r - R) / P.bankW) : y0 + P.bank - (P.bank + P.drop) * smooth(out / 3);
    }
    if (L.along <= 0) return rim;
    // the path, down out of the gap
    const path = y0 - P.pathDrop * smooth((L.along - R) / P.pathLen);
    const k = smooth((Math.abs(L.across) - T.gap) / 0.6);
    return L.r <= R ? y0 : path * (1 - k) + rim * k;
  };
  const colliders = [
    cyl(T.yeti.x, T.yeti.z, T.yeti.r, y0 - 0.2, y0 + T.yeti.h, 'snow'),
    ...T.stakes.map((s) => cyl(s.x, s.z, s.r, y0 - 0.2, y0 + s.h, 'wood')),
    ...T.rocks.map((r) => cyl(r.x, r.z, r.r, y0 - 0.2, y0 + r.h, 'stone')),
    cyl(T.lantern.post.x, T.lantern.post.z, T.lantern.post.r, y0 - 0.2, y0 + T.lantern.post.h, 'wood'),
  ];
  const s = Math.sin(T.turn), c = Math.cos(T.turn), foot = P.r + P.pathLen + 1.5;
  const spawn = { x: T.c.x + s * foot, y: y0 - P.pathDrop, z: T.c.z + c * foot, yaw: T.lantern.yaw };
  return {
    yeti: T,
    climb: { stub: true, from: spawn, to: T.lantern },
    colliders,
    movers: T.ropes.flatMap((r) => ropeBoxes(T, r)),
    groundAt,
    groundTag: () => 'snow',
    waterY: 0,
    bounds: { r: Math.hypot(T.c.x, T.c.z) + P.r + 60 },
    spawn,
    exit: { x: spawn.x, y: spawn.y, z: spawn.z, r: 1.5 },
    checkpoints: [{ id: 'y-lantern', x: T.lantern.x, y: T.lantern.y, z: T.lantern.z }],
    coins: [], caches: [], chests: [],
    summit: { x: T.c.x, y: y0, z: T.c.z },
    vault: null,
  };
}
