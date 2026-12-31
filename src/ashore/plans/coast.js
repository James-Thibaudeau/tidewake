// What the plans that follow a coast share (Ring, Twin peaks, Islets, Spine,
// Horn, Cove): a level laid on the island's own shape (coast-ground.js). A plan
// starts one (startCoast), lands the rowboat where the ship lies (land), and
// then builds its walk a step at a time from where the last one ended: over
// the ground (walkTo), up a hill by a staircase round it (climb), to a hill
// set on top of that one (crown), and so to the summit (summit); with lanterns
// (lantern), the chest's tree (chest) and a second pile of gold (cache) off
// the way. The ways over water and from hilltop to hilltop are in
// coast-links.js. The plans for round islands (Gorge, Tower, Falls, Sinkhole,
// Terraces) are built on it too: a plain island is its own coast, a plan may
// cut water of its own into the ground (`cuts`), go down a face as well as up
// (descend), be thrown up one on a volcano by a steam vent (ventUp), go through
// a hill by a cave (coast-caves.js) and up a waterfall swimming (coast-swim.js). `finish` fits the coins and hands back the layout, in the
// shape plans/climb.js gives, so the validator, the test climber, the
// crabs and gulls and Sable all work on it.
//
// A step that finds no room throws NoRoom; `coastPlan` turns that into a
// layout that fails its checks, so modules.js rolls the island again.
// Pure data (no three.js).
import { mulberry32, clamp, lerp, TAU } from '../../util.js';
import { obox, cyl } from '../shapes.js';
import { piecesColliders, STAIRS, stair, vistaAfter, resetPieceIds, GUST } from '../stairs.js';
import { ASHORE } from '../../config.js';
import { LIMITS, difficultyFor, startLayout, approachPoint, rimFor, shuffle, notFirst, chestTree, fitCoins } from '../kit.js';
import { TIERS, SHAPE } from './climb-terrain.js';
import { POOLS } from './climb.js';
import { GROUND, shapedFor, coastGround, depthOf } from './coast-ground.js';

// The ledges a staircase that crumbles is made of, by biome (C.climb's `crumble`: a tower's old floors).
const FLOORS = { temperate: 'ledges', rocky: 'sheer', tropical: 'ledges', volcanic: 'slabs', cold: 'frost' };

/** Thrown by a step that has no room on this island as it is laid out this time. */
export class NoRoom extends Error {}

export const ext = (p) => p.r || Math.hypot(p.hx, p.hz);
/** Is (x, z) within `pad` of piece p: a quay (a long block: coast-boulders.js) by its rectangle (only those: the kit measures every other piece by a circle round its middle)? */
export function nearPiece(p, x, z, pad) {
  if (p.style !== 'quay') return Math.hypot(p.cx - x, p.cz - z) < ext(p) + pad;
  const dx = x - p.cx, dz = z - p.cz, c = Math.cos(p.rot), s = Math.sin(p.rot);
  return Math.abs(dx * c - dz * s) < p.hx + pad && Math.abs(dx * s + dz * c) < p.hz + pad;
}
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** A piece (and what it carries) moved by (dx, dz). */
export function shift(p, dx, dz) {
  p.cx += dx; p.cz += dz;
  p.foot = p.foot.map(([x, z]) => [x + dx, z + dz]);
  return p;
}
/** A collider moved by (dx, dz), as a copy. */
export function shifted(c, dx, dz) {
  if (c.type === 'cyl') return { ...c, x: c.x + dx, z: c.z + dz };
  if (c.type === 'obox') return { ...c, c: [c.c[0] + dx, c.c[1], c.c[2] + dz] };
  return { ...c, min: [c.min[0] + dx, c.min[1], c.min[2] + dz], max: [c.max[0] + dx, c.max[1], c.max[2] + dz] };
}

/**
 * Begin a level on island I0's coast. spec: { salt (the plan's own number,
 * for its dice), kinds (the shapes it suits), reach (how big the level is
 * beside Climb's), deep (the least the widest land may be from shore to
 * middle, m), sandy(I), extra(I, toLevel, k) → [{ x, z, r }], landOff(C, S):
 * true where the rowboat may not put in at shore point S, cuts(I, toLevel, k,
 * rng, opts) → water of the plan's own (coast-ground.js), volcanic: a volcano
 * keeps its own ground and styles (else it is laid as bare rock) }.
 */
export function startCoast(I0, opts, spec) {
  const attempt = opts.attempt || 0;
  resetPieceIds();
  const I = shapedFor(I0, spec.kinds);
  const rng = mulberry32((((I.seed | 0) * 2654435761) ^ spec.salt ^ (attempt * 0x9e3779b1)) >>> 0);
  const size = clamp(((I0.r || 100) - 45) / 210, 0, 1);
  const { tier, diff } = difficultyFor(I0, opts);
  const cfg = TIERS[tier], lim = tier === 'easy' ? LIMITS.easy : LIMITS.main;
  // (a volcano's vents and lava are Climb's: tried on one, a plan that follows a coast lays bare rock)
  const biome = I0.biome === 'volcanic' && !spec.volcanic ? 'rocky' : POOLS[I0.biome] ? I0.biome : 'temperate';
  const pool = POOLS[biome][tier], look = POOLS[biome], shape = SHAPE[biome];
  const k = Math.max((lerp(cfg.rt[0], cfg.rt[1], size) * (spec.reach || 1)) / I.r, (spec.deep || 16) / depthOf(I));
  const toLevel = (wx, wz) => ({ x: (wx - I.x) * k, z: (wz - I.z) * k });
  const T = coastGround(I, k, { seed: I.seed, snow: !!look.snow, sandy: !!spec.sandy?.(I), extra: spec.extra ? spec.extra(I, toLevel, k, rng) : [], cuts: spec.cuts ? spec.cuts(I, toLevel, k, rng, opts) : [], snug: !!spec.snug });
  const B = startLayout(T);
  const { pieces, colliders, route, walks, modules, caches, checkpoints, keepOut, groundNode, pieceNode, addPieces, coinAt, cp } = B;
  const { groundAt } = T, W = GROUND.face;
  const dir = rng() < 0.5 ? 1 : -1;
  const solids = []; // [x, z, r] a walk goes round: the rowboat, the chest's tree
  const paths = [];  // ways off the main one (to the chest, to the second gold): nothing grows on them
  const surfaces = []; // the surface each walk is on (-1: the low ground)
  const C = { I, I0, T, B, rng, tier, diff, size, cfg, lim, biome, pool, look, shape, k, dir, toLevel, attempt, pos: null, on: -1, hopStairs: 0, paths, a0: 0,
    spawn: null, exit: null, rowboat: null, summitAt: null, vault: null, cairn: null, gusts: [], ladders: [], vines: [], frames: [], boulders: [], caves: [], swims: [], calm: null, vents: [], inland: null,
    moves: opts.moves || [], notch: opts.notch || null };
  /** Is this island about move `m` (island-moves.js: 'ladder', 'vine', 'boulder'), as its own move or one of its others? */
  C.about = (m) => C.moves.includes(m);
  /** Is move `m` the island's own (the first of its moves): the one met first, which a level must lay? */
  C.own = (m) => C.moves[0] === m;
  /**
   * May a plan lay move `m` here and now? Only on an island about it; its own move at any time, and another
   * only once its own is laid, so the island's own is the first you meet (18.5c).
   */
  C.has = (m) => C.moves.includes(m) && (C.moves[0] === m || modules.some((q) => q.type === C.moves[0]));

  /** Is (x, z) within reach of a hill's wall (coast-ground.js, `snug`) that stands above `top`? */
  const underWall = (x, z, top) => colliders.some((c) => {
    if (!c.hill || c.c[1] + c.h[1] < top + 0.3 || Math.abs(c.c[0] - x) > c.h[0] + 2 || Math.abs(c.c[2] - z) > c.h[0] + 2) return false;
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = x - c.c[0], dz = z - c.c[2], lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    return Math.hypot(Math.max(Math.abs(lx) - c.h[0], 0), Math.max(Math.abs(lz) - c.h[2], 0)) < ASHORE.radius + 0.12;
  });
  /** Is (x, z) in the way of a walk: a piece, the rowboat, a tree's trunk? */
  // (a piece further off than its reach along either axis is passed over before the distance is taken)
  const blocked = (x, z) => pieces.some((p) => { if (p.style === 'quay') return nearPiece(p, x, z, 0.55); const e = ext(p) + 0.55; return Math.abs(p.cx - x) < e && Math.abs(p.cz - z) < e && Math.hypot(p.cx - x, p.cz - z) < e; }) || solids.some(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) < sr);
  C.blocked = blocked;
  C.solids = solids;
  C.surfaces = surfaces;
  /** Hill number `h`, its height above what it stands on. */
  C.hill = (h) => T.hills[h];
  /** A hill at `at`, `rise` m above the ground it stands on (addHill's opts; -1 if there is no room). */
  C.addHill = (at, Rnom, rise, o = {}) => {
    const foot = o.on >= 0 ? T.hills[o.on].top : GROUND.plainHi;
    const h = T.addHill(at.x, at.z, Rnom, foot + rise, o);
    if (h >= 0) colliders.push(...T.hillWalls(T.hills[h]));
    return h;
  };

  // ------------------------------------------------------------- landing
  /**
   * The rowboat, drawn up on the shore that faces the ship (angle a0 from the
   * island's middle; a little to one side where that shore is too thin to
   * land on), and where you stand beside it. Where the island's middle is
   * water (a horn's bay) and the line in from the ship misses the land, it
   * is aimed at the deepest ground instead, so the boat still puts in on the
   * side the ship lies.
   */
  let deepest = null;
  const shoreFrom = (a) => {
    let r = T.E * 1.4;
    while (r > 0 && T.d(Math.cos(a) * r, Math.sin(a) * r) < 0) r -= 0.4;
    if (r > 0) return { x: Math.cos(a) * r, z: Math.sin(a) * r };
    if (!deepest) { deepest = { x: 0, z: 0, d: -Infinity }; for (let x = -T.E; x <= T.E; x += 2) for (let z = -T.E; z <= T.E; z += 2) { const dd = T.d(x, z); if (dd > deepest.d) deepest = { x, z, d: dd }; } }
    for (r = T.E * 2; r > 0; r -= 0.4) { const x = deepest.x + Math.cos(a) * r, z = deepest.z + Math.sin(a) * r; if (T.d(x, z) >= 0) return { x, z }; }
    return null;
  };
  C.land = (a0) => {
    for (let j = 0; j < 40; j++) {
      const a = a0 + (j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.11 : 0);
      const S = shoreFrom(a);
      if (!S || spec.landOff?.(C, S)) continue;
      const n = T.inland(S.x, S.z), t = { x: -n.z * dir, z: n.x * dir };
      const sp = { x: S.x + n.x * 4.4 + t.x * 2.2, z: S.z + n.z * 4.4 + t.z * 2.2 };
      if (T.d(S.x + n.x * 8, S.z + n.z * 8) < 5 || T.d(sp.x, sp.z) < 3 || T.d(S.x + n.x * 4.4 - t.x * 2.2, S.z + n.z * 4.4 - t.z * 2.2) < 3) continue;
      const bp = { x: S.x + n.x * 1.1, z: S.z + n.z * 1.1 };
      const rowboat = { x: bp.x, z: bp.z, y: Math.max(0, groundAt(bp.x, bp.z)), rot: -Math.atan2(-n.z, -n.x) };
      colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));
      Object.assign(C, { a0: a, rowboat, shoreIn: n,
        spawn: { x: sp.x, y: groundAt(sp.x, sp.z), z: sp.z, yaw: Math.atan2(n.x, n.z) }, exit: { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 } });
      keepOut.push([rowboat.x, rowboat.z, 5], [sp.x, sp.z, 3]);
      solids.push([rowboat.x, rowboat.z, 2.3]);
      route.push(groundNode(sp.x, sp.z));
      C.pos = { x: sp.x, z: sp.z };
      return;
    }
    throw new NoRoom('nowhere to land');
  };

  // --------------------------------------------------------------- walking
  /** Walk from where you are to `to` (over the surface you are on); coins along the way. */
  C.walkTo = (to, { coins = true } = {}) => {
    if (Math.hypot(to.x - C.pos.x, to.z - C.pos.z) < 0.3) return;
    const p = T.path(C.pos, to, { on: C.on, blocked });
    if (!p) throw new NoRoom('no way on foot');
    walks.push(p); surfaces.push(C.on);
    C.walked = p;
    route.push(groundNode(to.x, to.z));
    if (coins) p.forEach(([x, z], i) => { if (i > 1 && i % 3 === 0 && i < p.length - 1) coinAt(x, groundAt(x, z), z, 1); });
    C.pos = { x: to.x, z: to.z };
  };
  /** A lantern beside where you are (or beside `at`), clear of the way. */
  C.lantern = (at = C.pos, extra = {}) => {
    if (checkpoints.length >= 5) return;
    const on = T.levelAt(at.x, at.z);
    for (const r of [1.9, 2.6, 1.4]) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + C.rng() * 0.3, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
      if (!T.walkable(x, z, on) || blocked(x, z) || T.byFace(x, z, 1.2) || (on < 0 && T.d(x, z) < 3.2)) continue;
      if (walks.some((w) => w.some(([wx, wz]) => Math.hypot(wx - x, wz - z) < 1.3)) || checkpoints.some((c) => Math.hypot(c.x - x, c.z - z) < 8)) continue;
      cp(x, groundAt(x, z), z, extra);
      solids.push([x, z, 0.6]);
      return;
    }
  };

  // -------------------------------------------------------------- climbing
  // near home the climb is mostly a walk: one staircase of hops at most (plans/climb.js)
  const walkOr = C.walkOr = (style, styles) => {
    if (tier !== 'easy' || STAIRS[style].joined || C.hopStairs++ < 1) return style;
    return styles.find((s) => STAIRS[s].joined) || style;
  };
  /**
   * Up hill `h` from the ground (or the hilltop) you are on, by a staircase
   * round its face in `parts` stretches with a rest between them, starting on
   * the side you come from where there is room. `avoid`: bearings from the
   * hill's middle to keep the staircase away from (where a bridge will leave).
   * `wall`: 'cliff' or 'mesa', which of the biome's styles to climb by.
   */
  C.climb = (h, { parts = 1, wall = 'cliff', avoid = [], coin = 2, lantern = false, keep = null, crumble = false } = {}) => {
    const H = T.hills[h], easy = tier === 'easy';
    const TL = { at: T.at, heightAt: (x, z) => T.heightAt(x + H.x, z + H.z), groundAt: (x, z) => T.groundAt(x + H.x, z + H.z) };
    const ac = Math.atan2(C.pos.z - H.z, C.pos.x - H.x);
    const styles = notFirst(shuffle(rng, pool[wall]), 'arches');
    // (`crumble`: ledges out of the wall, the stubs of old floors, in the biome's own stone)
    if (crumble && !easy) styles.splice(0, styles.length, FLOORS[biome] || 'ledges');
    const hops0 = C.hopStairs;
    let tryNo = 0;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) for (const d of [dir, -dir]) {
      C.hopStairs = hops0;
      const r2 = mulberry32(((I.seed | 0) * 7919 + h * 131 + attempt * 977 + tryNo++ * 31337) >>> 0);
      const aStart = ac + off - d * 0.25;
      const g = [-0.6, 0, 0.6].map((s) => { const a = aStart - d * s / H.Rf(aStart), p = T.at(H.Rf(a) + 1.6, a); return TL.groundAt(p.x, p.z); });
      if (!g.every(Number.isFinite)) continue;
      let aNow = aStart, yNow = Math.min(...g), lastHalf = 0;
      const all = [], mods = [];
      for (let q = 0; q < parts; q++) {
        const style = walkOr(styles[q % styles.length], styles);
        const yTo = q === parts - 1 ? H.top : yNow + (H.top - yNow) / (parts - q) + 0.6;
        const { pieces: list, aEnd, lastHalf: lh } = stair(TL, { Rw: H.Rf, aStart: aNow, dir: d, yFrom: yNow, yTo, style, rng: r2, diff, route: 'main', groundAt: TL.groundAt, prevHalf: lastHalf,
          lim, restEvery: cfg.restEvery, rails: wall === 'mesa' && cfg.rails, wallTop: H.top });
        all.push(...list);
        mods.push({ type: 'stair:' + style, wall, pieces: list.length });
        aNow = aEnd; yNow = list[list.length - 1].top; lastHalf = lh;
        if (q < parts - 1) {
          const v = vistaAfter(TL, { Rw: H.Rf, a: aNow, dir: d, prevHalf: lastHalf, top: yNow + (easy ? 0 : 0.2), route: 'main', gap: easy ? 0.04 : 0.9, wide: easy });
          if (easy) { v.joined = true; v.rail = wall === 'mesa' && cfg.rails; list[list.length - 1].joined = true; }
          if (look.snow) { v.style = 'frost'; v.tag = 'snow'; }
          if (look.basalt) v.style = 'slabs'; // (a rest of basalt, not a grassy ledge)
          v.rest = true;
          all.push(v);
          mods.push({ type: 'vista' });
          aNow = v.angle; yNow = v.top; lastHalf = v.hx;
        }
      }
      // it has to fit: less than a turn round the hill, clear of where a bridge leaves, on dry ground of its own
      if (Math.abs(aNow - aStart) > TAU * 0.86) continue;
      const fits = all.every((p) => {
        if (avoid.some((b) => angDiff(Math.atan2(p.cz, p.cx), b) < (ext(p) + 3.4) / Math.hypot(p.cx, p.cz))) return false;
        const x = p.cx + H.x, z = p.cz + H.z, e = ext(p);
        if (Math.hypot(C.spawn.x - x, C.spawn.z - z) < e + 3.5 || pieces.some((q) => (q.style === 'quay' ? nearPiece(q, x, z, e + 0.5) : Math.hypot(q.cx - x, q.cz - z) < e + ext(q) + 0.5)) || solids.some(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) < e + sr)) return false;
        // (`keep`: a way already walked that it must stand clear of)
        if (keep && keep.some(([kx, kz]) => Math.hypot(kx - x, kz - z) < e + 0.9)) return false;
        // (on the plans for round islands, room to stand on its middle clear of any hill's wall: a face that runs
        // slantwise to its hill's middle brings the wall nearer than the staircase measures)
        if (spec.snug && underWall(x, z, p.top)) return false;
        return [[x, z], ...p.foot.map(([fx, fz]) => [fx + H.x, fz + H.z])].every(([fx, fz]) => T.levelAt(fx, fz) === H.on && (H.on >= 0 || T.d(fx, fz) >= 1.4));
      });
      if (!fits) continue;
      const near = colliders.filter((c) => { const x = c.type === 'cyl' ? c.x : c.type === 'obox' ? c.c[0] : (c.min[0] + c.max[0]) / 2, z = c.type === 'cyl' ? c.z : c.type === 'obox' ? c.c[2] : (c.min[2] + c.max[2]) / 2; return Math.hypot(x - H.x, z - H.z) < H.Rmax + 9; })
        .map((c) => shifted(c, -H.x, -H.z));
      const ap = approachPoint(TL, all[0], d, H.Rf, (a) => H.Rf(a) + 3.1, [...near, ...all.flatMap(piecesColliders)], cfg.approachGap);
      const back = { x: ap.back.x + H.x, z: ap.back.z + H.z }, via = { x: ap.via.x + H.x, z: ap.via.z + H.z };
      if (!Number.isFinite(groundAt(back.x, back.z)) || T.levelAt(back.x, back.z) !== H.on || T.levelAt(via.x, via.z) !== H.on || (H.on < 0 && Math.min(T.d(back.x, back.z), T.d(via.x, via.z)) < 1.6)) continue;
      const last = all[all.length - 1], rimL = rimFor(TL, last, H.Rf);
      for (const p of all) shift(p, H.x, H.z);
      const way = T.path(C.pos, via, { on: C.on, blocked: (x, z) => blocked(x, z) || all.some((p) => Math.hypot(p.cx - x, p.cz - z) < ext(p) + 0.55) });
      if (!way) { for (const p of all) shift(p, -H.x, -H.z); continue; }
      // ---- it fits: lay it
      way.push([back.x, back.z]);
      walks.push(way); surfaces.push(C.on);
      way.forEach(([x, z], i) => { if (i > 1 && i % 3 === 0 && i < way.length - 2) coinAt(x, groundAt(x, z), z, 1); });
      route.push(groundNode(back.x, back.z));
      // (`crumble`: every other step gives way a moment after you land on it (hazards.js): never the first or the
      // last of a flight, a rest, a landing or a lantern's footing, and never near home)
      if (crumble && !easy) all.forEach((p, i) => { if (i % 2 === 1 && i < all.length - 1 && !p.rest && !p.landing && !all[i - 1].rest && !all[i + 1].rest && p.kind !== 'vista') p.crumble = true; });
      addPieces(all);
      let n = 0, lit = !lantern;
      for (const p of all) {
        route.push(pieceNode(p));
        if (p.rest) { if (!lit && checkpoints.length < 4) { lit = true; cp(p.cx, p.top, p.cz, { onPiece: p.id }); } continue; }
        if (n++ % 2 === 1) coinAt(p.cx, p.top, p.cz, coin);
      }
      modules.push(...mods);
      route.push({ type: 'ground', x: rimL.x + H.x, z: rimL.z + H.z, y: H.top, edge: 'jump', rim: true });
      const inner = T.at(H.Rf(aNow) - W - 1.1, aNow);
      C.pos = { x: inner.x + H.x, z: inner.z + H.z };
      C.on = h;
      return { aStart, aEnd: aNow, dir: d };
    }
    C.hopStairs = hops0;
    throw new NoRoom('no room for a staircase');
  };
  /**
   * A second hill on top of hill `h`, `rise` higher, and the climb up it:
   * the island's crown. Returns its number, or -1 where the top has no room
   * (then the top of `h` is as high as the island goes).
   */
  C.crown = (h, rise, { parts = 1, avoid = [] } = {}) => {
    const P = T.hills[h];
    if (P.Rmin < 9.6) return -1;
    const n0 = T.hills.length, c0 = colliders.length;
    const top = C.addHill({ x: P.x, z: P.z }, Math.max(4, P.Rmin - W - 5.6), rise, { on: h, room: 5.4, least: 3.4, wobble: 0.05 });
    if (top < 0) return -1;
    const H = T.hills[top], lap = 1.15 * (H.Rmin + 1.7);
    if (rise > lap) { H.top = P.top + lap; colliders.splice(c0); colliders.push(...T.hillWalls(H)); }
    try { C.climb(top, { parts, wall: 'mesa', avoid, coin: 3, lantern: parts > 1 }); }
    catch (e) { if (!(e instanceof NoRoom)) throw e; T.hills.length = n0; colliders.splice(c0); return -1; }
    return top;
  };

  // ----------------------------------------------------------- the summit
  /** The top, on the hill you stand on: the gold, a lantern, coins round it, the vault across from where you arrive. */
  C.summit = () => {
    const H = C.on >= 0 ? T.hills[C.on] : null, c = H ? { x: H.x, z: H.z } : { ...C.pos };
    const summit = { x: c.x, y: groundAt(c.x, c.z), z: c.z };
    const aTop = Math.atan2(C.pos.z - c.z, C.pos.x - c.x), R = H ? H.Rmin - W : 4;
    modules.push({ type: 'summit' });
    caches.push({ id: 'g0', x: summit.x, y: summit.y, z: summit.z, value: Math.round(40 + diff * 30 + size * 10 + rng() * 10) });
    keepOut.push([summit.x, summit.z, 2.5]);
    const at = (r, a) => ({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r });
    { const p = at(Math.min(3.2, R * 0.5), aTop + 0.9); cp(p.x, groundAt(p.x, p.z), p.z); }
    for (let i = 0; i < 4; i++) { const p = at(Math.min(R * 0.6, 3.4), aTop + (i / 4) * TAU + 0.4); coinAt(p.x, groundAt(p.x, p.z), p.z, 2); }
    const vp = at(Math.min(2.2, R * 0.4), aTop + 0.4 + Math.PI * 0.75);
    C.vault = { x: vp.x, y: groundAt(vp.x, vp.z), z: vp.z };
    keepOut.push([C.vault.x, C.vault.z, 1.6]);
    if (look.snow) {
      const q = -1.75 / (Math.hypot(C.vault.x - summit.x, C.vault.z - summit.z) || 1), x = summit.x + (C.vault.x - summit.x) * q, z = summit.z + (C.vault.z - summit.z) * q;
      C.cairn = { x, y: groundAt(x, z), z };
      colliders.push(cyl(x, z, 0.42, C.cairn.y - 0.4, C.cairn.y + 0.85, 'stone'));
      keepOut.push([x, z, 1.2]);
    }
    C.summitAt = summit;
    T.summit = summit.y;
    // (the last walk is the way to the summit itself: tools/check.mjs and Sable end on it)
    C.lastWalk = [[C.pos.x, C.pos.z], [summit.x + 0.01, summit.z]];
  };

  // ------------------------------------------------- off the main way
  /** The nearest point of the main way's walks on surface `on`. */
  const nearestOnWay = (p, on) => {
    let best = null, bd = Infinity;
    walks.forEach((w, i) => { if (surfaces[i] !== on) return; for (const [x, z] of w) { const dd = Math.hypot(x - p.x, z - p.z); if (dd < bd) { bd = dd; best = { x, z }; } } });
    return best && { ...best, d: bd };
  };
  /** A way from the main way to `to`, kept clear of what grows; null if you can't get there on foot. */
  const sidePath = (to, on) => {
    const from = nearestOnWay(to, on);
    if (!from) return null;
    return T.path(from, to, { on, blocked });
  };
  /**
   * The chest, in the crown of a lookout tree (kit.js) at the first of the
   * places `spots` with room for it and a way to it, off the main way; where
   * none of them has, at the first of any open low ground nearer the shore or
   * any hilltop that has (so the plan has room for it from any landing).
   */
  C.chest = (spots) => {
    if (chestAt(spots) || chestAt([...C.spare(6), ...T.hills.flatMap((H, h) => (H.low ? [] : C.onTop(h)))], true)) return true;
    throw new NoRoom('nowhere for the chest');
  };
  const chestAt = (spots, loose = false) => {
    const TC = cfg.tree, need = TC.orbit + TC.top + 1.2;
    for (const c of spots) {
      if (!c) continue;
      const on = T.levelAt(c.x, c.z), g0 = groundAt(c.x, c.z);
      if (!Number.isFinite(g0) || Math.hypot(c.x - C.spawn.x, c.z - C.spawn.z) < need + 4) continue;
      let ok = true;
      for (let i = 0; i < 12 && ok; i++) { const a = (i / 12) * TAU, x = c.x + Math.cos(a) * need, z = c.z + Math.sin(a) * need; ok = T.walkable(x, z, on) && Math.abs(groundAt(x, z) - g0) < (loose ? 0.9 : 0.45) && (on >= 0 || T.d(x, z) >= (loose ? GROUND.shore : 3.4)); }
      if (!ok || pieces.some((p) => (p.style === 'quay' ? nearPiece(p, c.x, c.z, need) : Math.hypot(p.cx - c.x, p.cz - c.z) < need + ext(p))) || checkpoints.some((k2) => Math.hypot(k2.x - c.x, k2.z - c.z) < need + 1)) continue;
      if ([...walks, C.lastWalk || []].some((w) => w.some(([x, z]) => Math.hypot(x - c.x, z - c.z) < need + 0.8))) continue;
      if (C.summitAt && Math.hypot(C.summitAt.x - c.x, C.summitAt.z - c.z) < need + 3) continue;
      const from = nearestOnWay(c, on);
      if (!from) continue;
      const a = Math.atan2(c.z - from.z, c.x - from.x);
      const foot = { x: c.x + Math.cos(a + Math.PI) * (TC.orbit + 1.6), z: c.z + Math.sin(a + Math.PI) * (TC.orbit + 1.6) };
      if (!(groundAt(foot.x, foot.z) >= g0 - 0.15)) continue; // (level ground to step up from)
      const way = T.path(from, foot, { on, blocked });
      if (!way) continue;
      chestTree(B, T, c, a, { tree: TC, n: TC.n(size), look, rng, dir });
      solids.push([c.x, c.z, 1.3]);
      paths.push(way);
      return true;
    }
    return false;
  };
  /** A second pile of gold at the first of `spots` you can walk to, well off the main way. */
  C.cache = (spots) => {
    for (const c of spots) {
      if (!c) continue;
      const on = T.levelAt(c.x, c.z);
      if (!T.walkable(c.x, c.z, on) || blocked(c.x, c.z) || keepOut.some(([x, z, r]) => Math.hypot(x - c.x, z - c.z) < r + 1)) continue;
      const from = nearestOnWay(c, on);
      if (!from || from.d < 7) continue;
      const way = sidePath(c, on);
      if (!way) continue;
      caches.push({ id: 'g1', x: c.x, y: groundAt(c.x, c.z), z: c.z, value: Math.round(20 + rng() * 25 + diff * 15) });
      keepOut.push([c.x, c.z, 1.8]);
      way.forEach(([x, z], i) => { if (i > 2 && i % 4 === 0 && i < way.length - 2) coinAt(x, groundAt(x, z), z, 1); });
      paths.push(way);
      modules.push({ type: 'cache' });
      return true;
    }
    return false;
  };

  // ------------------------------------------------------- reading the land
  /**
   * Places along the island as you walk it from the rowboat: the low ground
   * in `n` bands by how far each is on foot, and the point furthest from the
   * shore in each. [{ x, z, deep, far }], nearest first; `far` is 0..1.
   * `at`: walked from there instead (once you have crossed to another piece of land).
   */
  C.sites = (n, from = 0.1, at = C.spawn) => {
    const geo = T.geodesic(at), out = Array.from({ length: n }, () => null);
    let most = 0, end = null;
    for (let j = 0; j < geo.m; j += 2) for (let i = 0; i < geo.m; i += 2) { const v = geo.dist[j * geo.m + i]; if (v < Infinity && v > most) { most = v; end = { x: geo.cx(i), z: geo.cx(j) }; } }
    if (!end) return [];
    // (only what lies on the way to the far end: landed in the middle of a long island, you walk one way)
    const back = T.geodesic(end);
    for (let j = 0; j < geo.m; j += 2) for (let i = 0; i < geo.m; i += 2) {
      const v = geo.dist[j * geo.m + i];
      if (!(v < Infinity) || v < most * from || v + back.dist[j * geo.m + i] > most * 1.3) continue;
      const b = Math.min(n - 1, Math.floor(((v / most - from) / (1 - from)) * n)), x = geo.cx(i), z = geo.cx(j), deep = T.d(x, z);
      if (!out[b] || deep > out[b].deep) out[b] = { x, z, deep, far: v / most };
    }
    C.farthest = most;
    return out.filter(Boolean);
  };
  /** The point of the low ground furthest on foot from the rowboat that is at least `deep` from the shore. */
  C.farEnd = (deep = 4) => {
    const geo = T.geodesic(C.spawn);
    let best = null, most = -1;
    for (let j = 0; j < geo.m; j += 2) for (let i = 0; i < geo.m; i += 2) {
      const v = geo.dist[j * geo.m + i], x = geo.cx(i), z = geo.cx(j);
      if (v < Infinity && v > most && T.d(x, z) >= deep) { most = v; best = { x, z }; }
    }
    return best;
  };

  /**
   * Open low ground with room for the chest's tree, the places furthest from
   * the main way first (so call it once the way is laid): [{ x, z }].
   */
  C.spare = (deep = 9) => {
    const r3 = mulberry32(((I.seed | 0) * 131 + 71 + attempt) >>> 0), out = [];
    for (let i = 0; i < 700 && out.length < 40; i++) {
      const x = (r3() * 2 - 1) * T.E, z = (r3() * 2 - 1) * T.E;
      if (T.levelAt(x, z) >= 0 || T.d(x, z) < deep || T.byFace(x, z, 6.2)) continue;
      const w = nearestOnWay({ x, z }, -1);
      if (w) out.push({ x, z, off: w.d });
    }
    return out.sort((a, b) => b.off - a.off);
  };
  /** Room on the top of hill `h` for the chest's tree, away from the way across it: [{ x, z }]. */
  C.onTop = (h) => {
    const H = T.hills[h], out = [];
    for (const f of [0.5, 0.62, 0.38]) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; out.push({ x: H.x + Math.cos(a) * H.Rmin * f, z: H.z + Math.sin(a) * H.Rmin * f }); }
    return out;
  };
  /** The `n` places furthest from any shore, each well apart from the others (the tops of an island's hills): [{ x, z, deep }]. */
  C.peaks = (n) => {
    const all = [], out = [];
    for (let x = -T.E; x <= T.E; x += 2) for (let z = -T.E; z <= T.E; z += 2) { const deep = T.d(x, z); if (deep >= GROUND.room + 4.6) all.push({ x, z, deep }); }
    all.sort((a, b) => b.deep - a.deep);
    for (const p of all) { if (out.length >= n) break; if (out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > (q.deep + p.deep) * 0.8)) out.push(p); }
    return out;
  };
  /** How tall the first rock face is on this island: by its tier, its biome and the dice (climb-terrain.js). */
  C.faceHeight = () => lerp(cfg.H1[0], cfg.H1[1], 0.5 * rng() + 0.5 * (diff % 0.5) * 2) * shape.H1;

  // -------------------------------------------------------------- the end
  /** A gust of wind across a stretch of walk (a cold island's; hazards.js): never across a hop. */
  const walkGust = () => {
    for (let wi = walks.length - 1; wi >= 0; wi--) {
      const w = walks[wi];
      if (w.length < 7) continue;
      for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const i = Math.max(1, Math.min(w.length - 2, Math.round((w.length - 1) * f)));
        const [x, z] = w[i], [x0, z0] = w[i - 1], [x1, z1] = w[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1;
        const g = { id: 'w' + C.gusts.length, x, y: groundAt(x, z), z, dx: (x0 - x1) / l, dz: (z0 - z1) / l, along: 2.2, across: 2.6, up: GUST.up, walk: true, hops: 0, phase: 1 };
        if (pieces.some((p) => (p.style === 'quay' ? nearPiece(p, x, z, Math.hypot(g.along, g.across) + 0.4) : Math.hypot(p.cx - x, p.cz - z) < Math.hypot(g.along, g.across) + 0.4 + ext(p))) || checkpoints.some((c) => Math.hypot(c.x - x, c.z - z) < 4.5)) continue;
        C.gusts.push(g);
        modules.push({ type: 'gust', hops: 0 });
        return;
      }
    }
  };
  /** Where crabs and gulls may go (critters.js looks each place over before it uses one). */
  const spots = () => {
    const along = (w, f) => {
      const i = clamp(Math.round((w.length - 1) * f), 1, w.length - 1), [x0, z0] = w[i - 1], [x1, z1] = w[i], l = Math.hypot(x1 - x0, z1 - z0) || 1;
      return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, nx: -(z1 - z0) / l, nz: (x1 - x0) / l };
    };
    const low = walks.filter((w, i) => surfaces[i] < 0 && w.length > 4), high = walks.filter((w, i) => surfaces[i] >= 0 && !T.hills[surfaces[i]]?.low && w.length > 3);
    const fr = [0.5, 0.35, 0.65, 0.22, 0.78];
    const beach = low.slice(0, 1).flatMap((w) => fr.map((f) => along(w, f)));
    const n = C.shoreIn, s = C.spawn;
    for (const m of [9, -9, 13, -13, 18, -18]) beach.push({ x: s.x - n.z * m, z: s.z + n.x * m, nx: -n.z, nz: n.x });
    const meadow = [...low.slice(1), ...paths].flatMap((w) => fr.map((f) => along(w, f)));
    // …and the widest ground anywhere, where the walks have no room
    const r3 = mulberry32(((I.seed | 0) * 31 + 5) >>> 0), wide = [];
    for (let i = 0; i < 400 && wide.length < 14; i++) {
      const x = (r3() * 2 - 1) * T.E, z = (r3() * 2 - 1) * T.E;
      if (T.levelAt(x, z) < 0 && T.d(x, z) >= 7.5 && !T.byFace(x, z, 4.5) && wide.every((q) => Math.hypot(q.x - x, q.z - z) > 6)) { const a = r3() * TAU; wide.push({ x, z, nx: Math.cos(a), nz: Math.sin(a) }); }
    }
    // …and failing that, any ground with a few metres round it, low or on a hilltop
    const more = [];
    for (let i = 0; i < 600 && more.length < 16; i++) {
      const x = (r3() * 2 - 1) * T.E, z = (r3() * 2 - 1) * T.E, on = T.levelAt(x, z);
      if ((on < 0 ? T.d(x, z) >= 4.5 : T.within(T.hills[on], x, z) >= 3) && !T.byFace(x, z, 2.6) && [...wide, ...more].every((q) => Math.hypot(q.x - x, q.z - z) > 5)) { const a = r3() * TAU; more.push({ x, z, nx: Math.cos(a), nz: Math.sin(a) }); }
    }
    wide.push(...more);
    const terrace = [...high.flatMap((w) => fr.map((f) => along(w, f))), ...T.hills.map((H, i) => ({ x: H.x + 0.1 * i, z: H.z, nx: 1, nz: 0 })).filter((p, i) => !T.hills[i].low)];
    // (on the plans for round islands, none at the foot of a rock face or on the edge of one: a test walker beside
    // a crab there would stand on the cliff above it; critters.js only looks for ground that drops away)
    const off = (list) => (spec.snug ? list.filter((q) => !T.byFace(q.x, q.z, 4.2)) : list);
    return { beach: off(beach), meadow: off([...meadow, ...wide]), terrace: off([...terrace, ...wide.slice().reverse()]) };
  };
  /**
   * The layout, finished: the last lanterns, the coins fitted to 25..50, and
   * everything levelgen.js, the validator and the climber read.
   */
  C.finish = () => {
    if (!C.summitAt) throw new NoRoom('no summit');
    for (let wi = 0; checkpoints.length < 3 && wi < walks.length; wi++) { const w = walks[wi]; if (w.length > 5) { const [x, z] = w[w.length >> 1]; C.lantern({ x, z }); } }
    if (look.snow) walkGust();
    walks.push(C.lastWalk);
    const low = walks.filter((w, i) => surfaces[i] < 0), all = (low.length ? low : walks).flat();
    fitCoins(B, T, rng, (i) => { const [x, z] = all[(i * 7 + 3) % all.length], a = i * 2.4; return { x: x + Math.cos(a) * 2.1, z: z + Math.sin(a) * 2.1 }; });
    for (const c of B.coins) if (!Number.isFinite(c.y)) c.y = 0.4;
    const main = walks.slice(0, -1).filter((w) => !w.y).flat(), at = (f) => { const p = main[Math.round((main.length - 1) * f)]; return p ? { x: p[0], z: p[1] } : null; };
    const off = paths[0]?.[paths[0].length >> 1];
    return { biome, tier, size, diff, dir, a0: C.a0, T, pieces, colliders, route, branches: B.branches, walks, modules, coins: B.coins, caches, chests: B.chests, checkpoints,
      keepOut, spawn: C.spawn, exit: C.exit, rowboat: C.rowboat, summit: C.summitAt, vault: C.vault, arches: [], vents: C.vents,
      // (what gives way under you, by piece: hazards.js)
      crumbles: pieces.filter((p) => p.crumble).map((p) => ({ id: p.id, x: p.cx, y: p.top, z: p.cz })), pools: [], lava: false, ...(C.inland && { inland: C.inland }),
      gusts: C.gusts, ponds: [], cairn: C.cairn, frozen: false, snow: !!look.snow, ladders: C.ladders, vines: C.vines, frames: C.frames, boulders: C.boulders, caves: C.caves, swims: C.swims, paths, calm: C.calm, spots: spots(),
      relics: [at(0.25), at(0.5), at(0.75), C.vault ? { x: C.vault.x, z: C.vault.z } : null, off ? { x: off[0], z: off[1] } : at(0.1)] };
  };
  return C;
}

// How far round the shore from the ship the rowboat lands, by the try (four tries each).
const ALONG = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4, 2];

/**
 * A plan from its `build(C)`: `layout(I, opts)` starts the level, lands the
 * rowboat, runs the plan's steps and finishes. An island it has no room on
 * this time comes back as a bare layout that fails its checks (modules.js
 * then rolls it again with the next attempt).
 */
export function coastPlan(spec, build) {
  // (spec rides along on the layout, so tools/check.mjs can put a rowboat in from every bearing without building)
  return Object.assign((I, opts) => {
    let C = null;
    try {
      C = startCoast(I, opts, spec);
      // (after a few tries from where the ship lies, the rowboat puts in a little along the shore instead)
      C.land((Number.isFinite(opts.landingAngle) ? opts.landingAngle : C.rng() * TAU) + ALONG[Math.min(ALONG.length - 1, (opts.attempt || 0) >> 2)]);
      build(C);
      return C.finish();
    } catch (e) {
      if (!(e instanceof NoRoom) || !C) throw e;
      const p = C.spawn || { x: 0, y: 0, z: 0, yaw: 0 }, B = C.B, T = C.T;
      B.route.length = 0; B.route.push({ type: 'ground', x: p.x, z: p.z, y: p.y, edge: 'walk' });
      return { biome: C.biome, tier: C.tier, size: C.size, diff: C.diff, dir: C.dir, a0: C.a0, T, pieces: [], colliders: [], route: B.route, branches: [], walks: [[[p.x, p.z], [p.x + 0.01, p.z]]], modules: [],
        coins: [], caches: [], chests: [], checkpoints: [], keepOut: [], spawn: p, exit: C.exit || { x: p.x, y: p.y, z: p.z, r: 2.8 }, rowboat: C.rowboat || { x: p.x, y: 0, z: p.z, rot: 0 }, summit: { x: p.x, y: p.y, z: p.z }, vault: null,
        arches: [], vents: [], crumbles: [], pools: [], lava: false, gusts: [], ponds: [], cairn: null, frozen: false, snow: false, ladders: [], vines: [], frames: [], boulders: [], caves: [], swims: [], paths: [], calm: null, spots: { beach: [], meadow: [], terrace: [] }, relics: [], noRoom: e.message };
    }
  }, { spec });
}
