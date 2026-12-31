// The frozen pond on an ordinary cold island: a patch of ice off the way up, to slide about on. Climb lays its
// own as it goes (plans/climb.js); on every other plan it goes in here, after everything else on the island and with
// no dice, as the set pieces do, so nothing that was there moves: no piece, no coin, no crab, and no island's `lv`.
// - placePond: where it goes (layout.ponds), called by modules.js last of all: on ground that is near enough level
//   already, clear of everything laid and with plain ground all round, so whoever slides off it comes to a stop on his feet; as
//   wide as there is room for, and of the places that wide the one nearest the way up, a plain walk from it. An island
//   with no fair room goes without.
// - the ground under it is plans/coast-ground.js's (setPond, BED): dead level under the ice and its rim, eased into the
//   ground round it, and ice underfoot; coast-art.js draws it by the same rule.
// It has no coins on it: they are saved by number, and an island whose coins you have all found would have more.
// cold-life.js draws it.
//
// Pure: no three.js and no DOM, so tools/check.mjs (`ponds`) runs it in Node.
import { clamp, lerp, TAU } from '../util.js';
import { colliderPlan, insidePoly, nearPlan } from './kit.js';
import { clearGround, crabClear, gullClear, onCrabLine } from './critters.js';
import { plainWalk } from './flowers.js';
import { walkable } from './set-pieces.js';
import { GROUND, BED, pondReach, bedLevel } from './plans/coast-ground.js';
import { ASHORE } from '../config.js';

// sizes: from its middle to its edge (m), the widest first (Climb's are 1.8 to 4 too). rough: the most the ground it
// takes, out to where that is as it was, may rise and fall. sunk: how far the ice lies below the middle of that. off:
// plain ground this far past its edge, all round. walk: the furthest it may be from the way up, and `way`: the longest
// walk to it round whatever is between. slope: the steepest the ground may run out from its level to as it was.
export const POND = { sizes: [4, 3.6, 3.2, 2.8, 2.4, 2.1, 1.8], rough: 0.7, sunk: 0.04, off: 2.6, walk: 30, way: 45, slope: 0.45 };

/** The nearest distance from (x, z) to the line through `pts` ([x, z] each). */
function toLine(pts, x, z) {
  let best = pts.length ? Math.hypot(x - pts[0][0], z - pts[0][1]) : Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/**
 * Where a cold island's frozen pond goes on its laid-out level L: { x, y, z, r, on, way }, or null where there is no
 * room. y: the ice. on: the hill whose top it is on, or -1 on the low ground. way: the walk to its edge from a point of
 * the way up, [[x, z], …].
 */
export function placePond(L) {
  const T = L.T;
  if (!L.snow || !T.coast || L.ponds.length) return null; // (Climb lays its own as it goes, or has no room for one)
  const walks = L.walks.filter((w) => w.length > 1 && !w.y), F = L.flower;
  const ways = [...walks, ...(L.paths || []), ...(F?.from ? [[F.from, [F.x, F.z]]] : []), ...[L.piece, L.hisCairn].filter(Boolean).map((S) => S.way)];
  // what stands on the ground, which stays as it was under it: [x, z, how far it spreads]
  const things = [
    ...L.pieces.map((p) => [p.cx, p.cz, p.r || Math.hypot(p.hx, p.hz)]),
    ...[...L.route, ...L.branches.flatMap((b) => b.nodes)].filter((n) => Number.isFinite(n.x)).map((n) => [n.x, n.z, 0]),
    ...[...L.caches, ...L.checkpoints, ...L.chests, L.vault, F, L.summit].filter(Boolean).map((q) => [q.x, q.z, 0.3]),
    ...[L.piece, L.hisCairn].filter(Boolean).map((S) => [S.x, S.z, S.keep]),
    ...[...(L.pools || []), ...(L.inland?.pools || []), ...T.dips].filter((P) => P.r != null).map((P) => [P.x, P.z, P.r]),
    ...(L.cairn ? [[L.cairn.x, L.cairn.z, 1]] : []),
  ];
  // …and what only has to be clear of the ice (a coin hangs in the air: the ground under it may ease a little)
  const near = [...L.coins.map((c) => [c.x, c.z, 0.8]), ...L.keepOut, [L.spawn.x, L.spawn.z, 2], [L.exit.x, L.exit.z, L.exit.r], [L.rowboat.x, L.rowboat.z, 2.5]];
  const plans = [...L.colliders, ...(L.piece?.colliders || []), ...(L.hisCairn?.colliders || [])].map(colliderPlan);

  /** The pond `r` wide at (x, z), { x, y, z, r, on }, if one may lie there; or null. */
  const room = (x, z, r) => {
    const reach = pondReach(r), on = T.levelAt(x, z), H = T.hills[on];
    // (not on the beach, a tower's floor, a terraced field, the rim of a hole or a notch, none of which coast-art.js levels)
    if (H ? H.look || H.Rh || H.low || T.within(H, x, z) < reach : T.d(x, z) < GROUND.beach + 1 + r) return null;
    if (T.byFace(x, z, reach) || things.some(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) < tr + reach) || near.some(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) < tr + r + 1.2)) return null;
    if (ways.some((w) => toLine(w, x, z) < r + POND.off)) return null;
    // (a bump there is only safe while there is no ice in it)
    if (onCrabLine(L.critters, x, z, r + crabClear(ASHORE) + 0.2) || L.critters.gulls.some((g) => Math.hypot(g.x - x, g.z - z) < r + gullClear(ASHORE, g.r) + 0.2)) return null;
    let lo = Infinity, hi = -Infinity, sum = 0, n = 0;
    for (const f of [0, 0.35, 0.7, 1]) for (let i = 0; i < (f ? 16 : 1); i++) {
      const h = T.groundAt(x + Math.cos((i / 16) * TAU) * reach * f, z + Math.sin((i / 16) * TAU) * reach * f);
      if (!Number.isFinite(h)) return null;
      lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; n++;
    }
    if (hi - lo > POND.rough) return null;
    // nothing standing in it, down to its edge and a little past it
    for (const pl of plans) {
      if (pl.y1 < lo || pl.y0 > hi + 3 || pl.x0 > x + r + 1 || pl.x1 < x - r - 1 || pl.z0 > z + r + 1 || pl.z1 < z - r - 1) continue;
      if (toLine([...pl.foot, pl.foot[0]], x, z) < r + 1 || (nearPlan(pl, x, z) && insidePoly(pl.foot, x, z))) return null;
    }
    // plain ground all round it: no water, no drop, no gust, nothing you climb on (what makes a crab's bump safe)
    if (!clearGround(L, x, z, x, z, r + POND.off, lo)) return null;
    // a gentle edge to the level it lies in, all round
    const P = { x, y: sum / n - POND.sunk, z, r, on }, STEP = 0.25;
    for (let i = 0; i < 32; i++) {
      const c = Math.cos((i / 32) * TAU), s = Math.sin((i / 32) * TAU), h = (q) => bedLevel(P, x + c * q, z + s * q, T.groundAt(x + c * q, z + s * q));
      for (let q = r + BED.flat, last = P.y; q < reach; q += STEP) { const now = h(q + STEP); if (Math.abs(now - last) > POND.slope * STEP) return null; last = now; }
    }
    return P;
  };
  /** The walk to the edge of a pond at (x, z) from the way up, [[x, z], …]: straight from the nearest point of it that will do, or round what is between; or null. */
  let feet = null;
  const wayTo = (x, z, r, on) => {
    const starts = [];
    for (const w of walks) for (let i = 1; i < w.length; i++) for (const t of [0.25, 0.75]) {
      const px = lerp(w[i - 1][0], w[i][0], t), pz = lerp(w[i - 1][1], w[i][1], t), q = Math.hypot(px - x, pz - z);
      if (q < POND.walk && T.levelAt(px, pz) === on) starts.push([q, px, pz]);
    }
    starts.sort((a, b) => a[0] - b[0]);
    const edge = (q, px, pz) => [lerp(px, x, 1 - (r + BED.rim) / q), lerp(pz, z, 1 - (r + BED.rim) / q)];
    for (const [q, px, pz] of starts.slice(0, 12)) if (plainWalk(L, px, pz, ...edge(q, px, pz))) return [[px, pz], edge(q, px, pz)];
    if (!starts.length) return null;
    feet ||= walkable(L, plans, [...(L.pools || []), ...(L.inland?.pools || [])]);
    const way = feet.reach(...edge(...starts[0])), long = way ? way.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), 0) : Infinity;
    return long < POND.way ? way : null;
  };
  // every spot on a grid, the nearest to the way up first
  const spots = [];
  for (let x = -T.E; x <= T.E; x += 1) for (let z = -T.E; z <= T.E; z += 1) {
    if (T.d(x, z) < GROUND.beach + 1) continue;
    let near = Infinity;
    for (const w of walks) near = Math.min(near, toLine(w, x, z));
    if (near < POND.walk) spots.push([near, x, z]);
  }
  spots.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  for (const r of POND.sizes) for (const [, x, z] of spots) {
    const at = room(x, z, r), way = at && wayTo(x, z, r, at.on);
    if (way) return { ...at, way };
  }
  return null;
}
