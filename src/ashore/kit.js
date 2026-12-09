// What every plan for an island's level shares (ashore/plans/): how hard an
// island is (difficultyFor) and the limits that follow (LIMITS), a layout's
// lists and the helpers that fill them (startLayout: route nodes, pieces,
// coins, lanterns), the approach to a climb, the chest's lookout tree, the
// coin count, and the geometry the validator in modules.js shares. Pure data
// (no three.js) so it runs in Node.
import { clamp, TAU } from '../util.js';
import { ASHORE } from '../config.js';
import { cyl } from './shapes.js';
import { toWorld, discPiece, piecesColliders, trimBack, rr } from './stairs.js';

const D = ASHORE.design;
// Required moves stay comfortably inside the design limits; optional branches
// may use up to ~90% of what the controller can really do. These are the
// height (m) and time in the air (s) of the jump before it hung at the top and
// fell faster; the jump today goes a little higher and stays up a little longer
// (controller.js, jumpArc; `node tools/check.mjs climb` checks that it still
// does). Kept, so every generated island is laid out as it was: coins and
// caches are saved by id.
const REAL_UP = 1.536;
const AIR = 0.64;
export const LIMITS = {
  main: { up: D.jumpUp, gap: D.gapWalk, drop: D.safeDrop, minWidth: 1.2 },
  // islands near Port Haven: small hops between wide platforms, rests between
  easy: { up: 0.7, gap: 1.0, drop: 4, minWidth: 2.0, maxRun: 4, maxJumps: 12 },
  optional: { up: REAL_UP * 0.9, gap: ASHORE.walk * AIR * 0.9, drop: D.safeDrop + 1, minWidth: 1.0 },
};

/**
 * Difficulty comes from distance to Port Haven (the world origin; a far island counts
 * as `I.away` from it, world.js generateFar); size only lengthens the route. Landmarks
 * and far islands are at least medium.
 *   easy   < 1.5 km   mostly walking: stone stairs, wide steps, rails, a footbridge
 *   medium 1.5-3.5 km hops between platforms
 *   hard   > 3.5 km   up to the design limits
 * diff (0..1) grades within a tier: easy 0, medium 0..0.5, hard 0.5..1.
 * A biome that the story reaches early but whose islands lie far out counts
 * as closer than it is (BIOME_EASE), so its first islands aren't its hardest.
 */
export function difficultyFor(I, opts = {}) {
  const dist = Math.max(0, (I.away ?? Math.hypot(I.x || 0, I.z || 0)) - (BIOME_EASE[I.biome] || 0));
  let tier = opts.tier || (dist < 1500 ? 'easy' : dist < 3500 ? 'medium' : 'hard');
  if (!opts.tier && (I.landmark || I.away != null) && tier === 'easy') tier = 'medium';
  const diff = tier === 'easy' ? 0 : tier === 'medium' ? clamp((dist - 1500) / 2000, 0, 1) * 0.5 : 0.5 + clamp((dist - 3500) / 3000, 0, 1) * 0.5;
  return { tier, diff, dist };
}

// Rocky islands are the first biome after temperate (grandfather's anchor's
// first refit) but the nearest lie ~2.3 km out: count them 800 m closer.
// Tropical islands come after rocky ones in the story but sit near temperate
// in difficulty (rocky is the harder biome): a little ease, so the first few
// past 1.5 km are still gentle.
// Volcanic islands come third in the story, but all lie 3-8 km out: counted
// 1 km nearer, the nearer half are medium (Star Cay, Thistle Point, Puffin
// Heights, Sprat Islet, Amber Key, Orca Skerry, Willow Rest) and the rest hard.
// Cold islands come last and lie furthest out, 3.7-8.2 km: counted 2.5 km
// nearer, the first one you reach (Whisper Island) is easy, so ice and wind
// are met where they can't hurt; the four round Frostspire (Sprat Atoll,
// Brine Key, Juniper Key, Crab Cay) are medium and the rest hard.
const BIOME_EASE = { rocky: 800, tropical: 300, volcanic: 1000, cold: 2500 };

/**
 * Where you walk up to the first piece of a climb: the nearest clear spot
 * behind it (along the ring, away from the wall) that's within 1.2 m of it,
 * reached by a clear straight line from the ring path (`via`).
 */
export function approachPoint(T, p0, dir, wallF, ringF, colliders, maxGap = 1.2, side = 1) {
  const plans = colliders.map(colliderPlan);
  const rb = Math.hypot(p0.cx, p0.cz);
  const clearAt = (x, z) => {
    const h = T.groundAt(x, z);
    return Number.isFinite(h) && !plans.some((pl) => pl.y0 < h + 0.4 && pl.y1 > h + ASHORE.stepUp + 0.05 && nearPlan(pl, x, z) && insidePoly(pl.foot, x, z));
  };
  const clearLine = (x0, z0, x1, z1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3);
    for (let i = 0; i <= n; i++) if (!clearAt(x0 + (x1 - x0) * (i / n), z0 + (z1 - z0) * (i / n))) return false;
    return true;
  };
  const node = { type: 'piece', piece: p0, x: p0.cx, z: p0.cz };
  let fallback = null;
  for (let d = 0.2; d < 4; d += 0.1) {
    const half = p0.r || p0.hx;
    const ab = p0.angle - dir * (half + d) / rb;
    for (const rr2 of side > 0 ? [rb, Math.max(rb, wallF(ab) + 1.0), rb + 0.6] : [rb, Math.min(rb, wallF(ab) - 1.0), rb - 0.6]) {
      if (side > 0 ? rr2 < wallF(ab) + 0.9 : rr2 > wallF(ab) - 0.9) continue; // stay off the foot of the rock face (outside it, or inside a hole's)
      const back = { x: Math.cos(ab) * rr2, z: Math.sin(ab) * rr2 };
      const via = T.at(ringF(ab), ab);
      if (!clearAt(back.x, back.z) || !clearLine(via.x, via.z, back.x, back.z)) continue;
      const gap = lineGap({ type: 'ground', x: back.x, z: back.z }, node);
      if (gap <= maxGap && p0.top - T.groundAt(back.x, back.z) <= maxGap * 0.82) return { back, via };
      fallback ||= { back, via };
    }
  }
  return fallback || { back: T.at(ringF(p0.angle), p0.angle), via: T.at(ringF(p0.angle), p0.angle) };
}

/** Where you land on the wall top from a piece: straight in from its inner edge. */
export function rimFor(T, p, Rf) {
  const pts = [...p.foot].sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]));
  const mx = (pts[0][0] + pts[1][0]) / 2, mz = (pts[0][1] + pts[1][1]) / 2;
  const a = Math.atan2(mz, mx);
  return T.at(Rf(a) - 0.3, a);
}

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Move `style` off the front of the list (swap it with the next other style).
 * Arches can't start a climb: the leg at the near end takes the spot you'd
 * walk up to, so the hop on from the ground comes out too long.
 */
export function notFirst(list, style) {
  const k = list.findIndex((s) => s !== style);
  if (list[0] === style && k > 0) [list[0], list[k]] = [list[k], list[0]];
  return list;
}

/**
 * Keep `style` out of the given places in the list, where another style can
 * take its place: the stretch after a rest that a gust blows across is never
 * ice.
 */
export function keepFrom(list, style, places) {
  for (const i of places) {
    if (list[i] !== style) continue;
    const j = list.findIndex((st, k) => st !== style && !places.includes(k));
    if (j >= 0) [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** The widest angular gap between the given angles: { mid, width }. */
export function largestGap(angles) {
  const a = angles.map((x) => ((x % TAU) + TAU) % TAU).sort((p, q) => p - q);
  let best = { mid: 0, width: 0 };
  for (let i = 0; i < a.length; i++) {
    const lo = a[i], hi = i === a.length - 1 ? a[0] + TAU : a[i + 1];
    if (hi - lo > best.width) best = { mid: (lo + hi) / 2, width: hi - lo };
  }
  return best;
}

/** Could (x, z) be inside collider plan `pl`'s footprint? (false only where it is clear of the box round it) */
export const nearPlan = (pl, x, z) => x >= pl.x0 && x <= pl.x1 && z >= pl.z0 && z <= pl.z1;
export function insidePoly(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const footOf = (n) => (n.type === 'piece' ? n.piece.foot : null);
/** Horizontal gap along the straight line between two nodes' centres (edge to edge). */
export function lineGap(A, B) {
  const ax = A.x, az = A.z, bx = B.x, bz = B.z;
  const L = Math.hypot(bx - ax, bz - az);
  if (L < 1e-6) return 0;
  const fa = footOf(A), fb = footOf(B);
  let tExit = 0, tEnter = 1;
  const N = Math.ceil(L / 0.05);
  if (fa) for (let i = 0; i <= N; i++) { const t = i / N; if (insidePoly(fa, ax + (bx - ax) * t, az + (bz - az) * t)) tExit = t; }
  if (fb) for (let i = N; i >= 0; i--) { const t = i / N; if (insidePoly(fb, ax + (bx - ax) * t, az + (bz - az) * t)) tEnter = t; }
  return Math.max(0, (tEnter - tExit) * L);
}

/** Vertical extent of a collider (y0, y1) and its plan footprint polygon. */
export function colliderPlan(c) {
  if (c.type === 'box') return boxed({ y0: c.min[1], y1: c.max[1], foot: [[c.min[0], c.min[2]], [c.max[0], c.min[2]], [c.max[0], c.max[2]], [c.min[0], c.max[2]]] });
  if (c.type === 'obox') {
    const [hx, , hz] = c.h;
    const foot = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([x, z]) => { const [wx, wz] = toWorld(x, z, c.rot); return [c.c[0] + wx, c.c[2] + wz]; });
    return boxed({ y0: c.c[1] - c.h[1], y1: c.c[1] + c.h[1], foot });
  }
  const foot = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; foot.push([c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r]); }
  return boxed({ y0: c.y0, y1: c.y1, foot });
}
/** A plan with the box round its footprint (x0..x1, z0..z1), a hair wider, so nearPlan can pass most of them over. */
function boxed(pl) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of pl.foot) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return Object.assign(pl, { x0: x0 - 1e-6, x1: x1 + 1e-6, z0: z0 - 1e-6, z1: z1 + 1e-6 });
}
// ------------------------------------------------------------- a layout's lists
/**
 * The empty lists a plan fills on the ground `T` (anything with groundAt),
 * and the helpers that add to them: route nodes, pieces with their
 * colliders, coins (numbered once the count is fitted: fitCoins), lanterns
 * (checkpoints). Everything added is kept clear of with `keepOut`.
 */
export function startLayout(T) {
  const { groundAt } = T;
  const B = { pieces: [], colliders: [], route: [], branches: [], walks: [], modules: [], coins: [], caches: [], chests: [], checkpoints: [], keepOut: [] };
  const { pieces, colliders, coins, checkpoints, keepOut, walks } = B;
  B.groundNode = (x, z, edge = 'walk', extra = {}) => ({ type: 'ground', x, z, y: groundAt(x, z), edge, ...extra });
  B.pieceNode = (p, edge = 'jump') => ({ type: 'piece', piece: p, x: p.cx, z: p.cz, y: p.top, edge });
  B.addPieces = (list) => { for (const p of list) { trimBack(p, pieces); pieces.push(p); colliders.push(...piecesColliders(p)); keepOut.push([p.cx, p.cz, (p.r || Math.max(p.hx, p.hz)) + 1.6]); } };
  B.coinAt = (x, y, z, value) => coins.push({ id: '', x, y, z, value });
  B.cp = (x, y, z, extra = {}) => { checkpoints.push({ id: 'cp' + checkpoints.length, x, y, z, ...extra }); keepOut.push([x, z, 2]); };
  B.lastWalkPoint = () => walks[walks.length - 1].slice(-1)[0];
  return B;
}

/**
 * The chest's lookout tree round a trunk at `c` (a spire of rock, a palm, a
 * pine or a stack of basalt, as the biome's `look` says): `n` platforms
 * spiralling up from the ground on the side away from angle `a`, the
 * cosmetic chest on the top one, coins on the way. `tree` is the tier's
 * spiral (orbit, dphi, r, top, first, rise).
 */
export function chestTree(B, T, c, a, { tree: TC, n, look, rng, dir }) {
  const orbit = TC.orbit, g0 = T.groundAt(c.x, c.z);
  const list = [];
  let phi = a + Math.PI, y = g0;
  for (let i = 0; i < n; i++) {
    y += i === 0 ? TC.first : Math.min(rr(rng, TC.rise), LIMITS.optional.up - 0.08);
    const r = i === n - 1 ? TC.top : TC.r;
    list.push(discPiece('disc', c.x + Math.cos(phi) * orbit, c.z + Math.sin(phi) * orbit, y, r, { tag: look.spire ? 'stone' : look.pine ? 'snow' : 'leaf', base: g0, route: 'chest', trunk: 0, branch: true, hub: [c.x, c.z], palm: !!look.palm, ...(look.basalt ? { basalt: true } : {}), ...(look.pine ? { pine: true } : {}) }));
    phi += TC.dphi * dir;
  }
  const trunkTop = y + 1.4;
  B.addPieces(list);
  B.colliders.push(look.spire ? cyl(c.x, c.z, 1.15, g0 - 0.5, trunkTop, 'stone') : cyl(c.x, c.z, 0.85, g0 - 0.5, trunkTop, 'wood'));
  B.keepOut.push([c.x, c.z, orbit + 3]);
  const f = list[0];
  const sx = f.cx + ((f.cx - c.x) / orbit) * 1.6, sz = f.cz + ((f.cz - c.z) / orbit) * 1.6;
  const nodes = [B.groundNode(sx, sz), ...list.map((p) => B.pieceNode(p))];
  B.branches.push({ name: 'chest', nodes, tree: { x: c.x, z: c.z, base: g0, top: trunkTop, orbit, spire: !!look.spire, palm: !!look.palm, ...(look.basalt ? { basalt: true } : {}), ...(look.pine ? { pine: true } : {}) } });
  const top = list[list.length - 1];
  B.chests.push({ id: 'chest', x: top.cx, y: top.top, z: top.cz, yaw: Math.atan2(c.x - top.cx, c.z - top.cz) });
  list.forEach((p, i) => { if (i % 2 === 1 && i < n - 1) B.coinAt(p.cx, p.top, p.cz, 3); });
  B.modules.push({ type: look.basalt ? 'branch:lookoutBasalt' : look.spire ? 'branch:lookoutSpire' : look.palm ? 'branch:lookoutPalm' : look.pine ? 'branch:lookoutPine' : 'branch:lookoutTree', pieces: list.length });
  return list;
}

/**
 * Bring the coins to 25..50: drop some at random while there are too many,
 * add single coins at `spot(i)` (i = 0, 1, …, up to 80 tries) while there are
 * too few, skipping any spot close to something kept clear; then number them.
 * Coins are saved by id, so a plan that changes how many it lays changes the
 * island's level (plans.js, lv).
 */
export function fitCoins(B, T, rng, spot) {
  const { coins, keepOut } = B;
  while (coins.length > 50) coins.splice(Math.floor(rng() * coins.length), 1);
  for (let i = 0; coins.length < 25 && i < 80; i++) {
    const p = spot(i);
    if (keepOut.some(([x, z, r]) => Math.hypot(x - p.x, z - p.z) < r * 0.6)) continue;
    B.coinAt(p.x, T.groundAt(p.x, p.z), p.z, 1);
  }
  coins.forEach((c, i) => { c.id = 'c' + i; });
}
