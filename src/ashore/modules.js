// Ashore levels for ordinary islands: the island's plan (plans.js) lays it
// out (ashore/plans/), the layout is held to its limits here (validateLayout)
// and a rare failure re-rolled, and its crabs and gulls go in last, then its
// flower for the pressed-flower book (flowers.js), and its set piece
// (set-pieces.js), and on a cold island its frozen pond (frozen-pond.js).
// Also the route's numbers (routeStats) and what counts as a walk (walkableEdge), for
// any plan. Pure data (no three.js) so it can be generated and checked in
// Node; the geometry is built from it in levelgen.js. Follows the contract in
// shapes.js. What plans share is in kit.js.
import { TAU } from '../util.js';
import { topOf } from './shapes.js';
import { ASHORE } from '../config.js';
import { SOLID, polysOverlap } from './stairs.js';
import { inGust } from './hazards.js';
import { placeCritters } from './critters.js';
import { placeFlower } from './flowers.js';
import { validateLadders } from './ladders.js';
import { validateVines } from './vines.js';
import { validateBoulders } from './boulders.js';
import { validateCaves } from './caves.js';
import { validateSwims } from './swim.js';
import { LIMITS, insidePoly, nearPlan, lineGap, colliderPlan } from './kit.js';
import { PLANS, planFor, madeUpMoves, BUILT } from './plans.js';
import { placePiece, pieceOf } from './set-pieces.js';
import { placeCairn } from './far-cairn.js';
import { placePond } from './frozen-pond.js';

const D = ASHORE.design;
const HEADROOM = ASHORE.height + 0.2;
// Every kind of module any plan lays (layout.modules[].type).
export const MODULE_TYPES = [...new Set(Object.values(PLANS).flatMap((p) => p.modules))];

// ------------------------------------------------------------------- layout
/**
 * Build the whole level layout for an island, by its plan (planFor, or
 * opts.plan by name). Deterministic from I.seed.
 * opts: { landingAngle (atan2(z, x) towards where the ship is anchored), tier, plan, moves, pond (false: none, for the `ponds` check) }
 * `moves`: the island's (planFor, island-moves.js) unless given, its own first.
 * A layout that lays none of the island's own move, one its plan can lay, is
 * rolled again like one that fails its checks.
 * Each layout is validated; a rare failure (tight little islands) is re-rolled
 * with the next attempt number, so the result is still reproducible. Up to
 * forty tries: there were ten, and an island that passed in ten lays out as it
 * did (Sprat Islet, landed on from about 160°, took eleven: a vent's shelf
 * where the cliff bulges turned a corner into the vent).
 */
export function layoutLevel(I, opts = {}) {
  const name = opts.plan || planFor(I).plan, plan = PLANS[name];
  if (!plan) throw new Error(`no plan called "${name}"`);
  // (the island's own move, the first of its moves, is the one a level must lay; the others are laid where they fit: 18.5c.
  // One the plan has learnt since, `too` or `late`, is owed only on an island of the world's, each of which is known to have room for it)
  const moves = opts.moves || I.moves || madeUpMoves(I, plan), owed = moves.slice(0, 1).filter((m) => BUILT.includes(m) && ((plan.can || []).includes(m) || (!!I.moves && [...(plan.too || []), ...(plan.late || [])].includes(m))));
  let L = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    L = plan.layout(I, { ...opts, moves, attempt });
    const v = validateLayout(L), missing = owed.filter((m) => !L.modules.some((q) => q.type === m));
    if (missing.length && !L.noRoom) { v.ok = false; v.errors.push(`no ${missing.join(' or ')}: the island is about ${missing.length > 1 ? 'them' : 'it'}`); }
    L.attempt = attempt;
    L.validation = v;
    L.moves = moves;
    if (v.ok) break;
  }
  // a plan that found no room on this island from this side in forty tries hands it to another (plans/coast.js)
  if (!L.validation.ok && plan.fallback) return { ...layoutLevel(I, { ...opts, plan: plan.fallback }), wanted: name };
  // the crabs and gulls go in last, with dice of their own: the island is as it was without them
  L.critters = placeCritters(L, I.seed);
  // …and its flower for the pressed-flower book after them, the same way (flowers.js)
  L.flower = placeFlower(L, I.seed);
  L.plan = name;
  // …and its set piece last of all, with no dice, so nothing else moves (set-pieces.js)
  L.piece = placePiece(L, opts.piece || pieceOf(I, name));
  // (and on the one far island that has it, his last cairn, the same way: far-cairn.js)
  if (I.hisCairn) L.hisCairn = placeCairn(L);
  // …and a cold island's frozen pond after all of it, with no dice, clear of everything above (frozen-pond.js; Climb has laid its own)
  const pond = opts.pond === false ? null : placePond(L);
  if (pond) { L.ponds = [pond]; L.T.setPond(pond); }
  return L;
}

// --------------------------------------------------------------- route stats
// Ways that carry you, and are no jump: each is checked by its own rules.
const HELD = new Set(['ladder', 'vine', 'push', 'swim']);
/** An edge you can just walk: tiny gap, at most a step up, a short step down. */
export function walkableEdge(A, B) {
  if (B.edge === 'walk' && A.type === 'ground' && B.type === 'ground') return true;
  const dy = B.y - A.y;
  return lineGap(A, B) <= 0.2 && dy <= ASHORE.stepUp + 1e-6 && -dy <= 0.8;
}

/** Numbers for comparing difficulty: route length, jumps, launches from vents, hops onto ice, hops a gust blows across, worst gap/rise, summit height. */
export function routeStats(L) {
  let length = 0, jumps = 0, launches = 0, maxGap = 0, maxRise = 0, run = 0, maxRun = 0, ice = 0;
  const R = L.route;
  for (let i = 1; i < R.length; i++) {
    const A = R[i - 1], B = R[i];
    length += Math.hypot(B.x - A.x, B.z - A.z);
    if (B.edge === 'launch') { launches++; run = 0; continue; }
    if (HELD.has(B.edge) || walkableEdge(A, B)) { run = 0; continue; }
    jumps++; run++; maxRun = Math.max(maxRun, run);
    if (B.piece?.tag === 'ice') ice++;
    maxGap = Math.max(maxGap, lineGap(A, B));
    maxRise = Math.max(maxRise, B.y - A.y);
  }
  // walked polylines add their own length
  for (const w of L.walks) for (let i = 1; i < w.length; i++) length += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
  return { tier: L.tier, length: Math.round(length), jumps, launches, ice, gusts: (L.gusts || []).length, gustHops: (L.gusts || []).reduce((n, g) => n + g.hops, 0), maxConsecutiveJumps: maxRun, maxGap: +maxGap.toFixed(2), maxRise: +maxRise.toFixed(2),
    summitAboveMeadow: +(L.T.summit - L.T.meadowLo).toFixed(1), modules: L.modules.map((m) => m.type).join(', ') };
}

// Kinds that are a thin top over open air (what's under them may pass beneath).
const THIN = new Set(['disc', 'ledge', 'plank', 'vista', 'palm', 'rope', 'pine']);
/**
 * Check that every required move is within ASHORE.design (and optional
 * branches within ~90% of the real limits), that platforms are wide enough,
 * have headroom, aren't buried, don't overlap, and that walked ground is
 * dry and gentle. Returns { ok, errors: [string], stats }.
 */
export function validateLayout(L) {
  const errors = [];
  const { T } = L;
  if (L.noRoom) errors.push(`no room: ${L.noRoom}`);
  const slopeTan = Math.tan(ASHORE.slopeMax);
  const plans = L.colliders.map(colliderPlan);
  const check = (nodes, lim, label) => {
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i];
      if (B.edge === 'walk' && A.type === 'ground' && B.type === 'ground') continue; // checked with the walk polylines
      if (B.edge === 'ladder') continue; // checked with the ladders (ladders.js)
      if (B.edge === 'vine') continue; // checked with the vines (vines.js)
      if (B.edge === 'swim') continue; // checked with the falls you swim up (swim.js)
      if (B.boulder != null) continue; // pushing a boulder, and the hops onto it and off: checked with the boulders (boulders.js)
      const dy = B.y - A.y;
      const gap = lineGap(A, B);
      const where = `${label}[${i}] ${A.piece?.kind || 'ground'}→${B.piece?.kind || 'ground'}`;
      if (B.edge === 'launch') { checkLaunch(A.piece, B, where); continue; }
      if (dy > lim.up + 1e-6) errors.push(`${where}: jump up ${dy.toFixed(2)} > ${lim.up.toFixed(2)}`);
      if (-dy > lim.drop) errors.push(`${where}: drop ${(-dy).toFixed(2)} > ${lim.drop}`);
      if (gap > lim.gap + 1e-6) errors.push(`${where}: gap ${gap.toFixed(2)} > ${lim.gap.toFixed(2)}`);
    }
    for (const n of nodes) {
      if (n.type !== 'piece') continue;
      const p = n.piece;
      if (p.minWidth < lim.minWidth - 1e-6 && p.kind !== 'vent') errors.push(`${label} ${p.id} ${p.kind}: width ${p.minWidth.toFixed(2)} < ${lim.minWidth}`);
    }
  };
  /**
   * A steam vent throws you to B: no higher than design.launchUp, B within
   * design.launchReach of the vent's middle, high enough to step across at
   * the top, and nothing overhead in the column you rise through.
   */
  const checkLaunch = (V, B, where) => {
    if (V?.kind !== 'vent') { errors.push(`${where}: a launch starts at a vent`); return; }
    const dy = B.y - V.top, reach = lineGap({ type: 'ground', x: V.cx, z: V.cz }, B);
    if (dy > D.launchUp + 1e-6) errors.push(`${where}: launch up ${dy.toFixed(2)} > ${D.launchUp}`);
    if (reach > D.launchReach + 1e-6) errors.push(`${where}: launch reach ${reach.toFixed(2)} > ${D.launchReach}`);
    if (!(V.lift >= dy + ASHORE.vent.over - 1e-6)) errors.push(`${where}: the vent lifts ${V.lift} m, not ${ASHORE.vent.over} m over its ledge`);
    const column = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; column.push([V.cx + Math.cos(a) * (ASHORE.radius + 0.3), V.cz + Math.sin(a) * (ASHORE.radius + 0.3)]); }
    const lo = V.top + 0.3, hi = V.top + V.lift + ASHORE.height;
    const bi = plans.findIndex((pl) => pl.y1 > lo && pl.y0 < hi && polysOverlap(column, pl.foot));
    if (bi >= 0) errors.push(`${where}: something overhead in the vent's column (${L.colliders[bi].type}/${L.colliders[bi].tag} at ${plans[bi].y0.toFixed(1)} m)`);
  };
  const mainLim = L.tier === 'easy' ? LIMITS.easy : LIMITS.main;
  check(L.route, mainLim, 'main');
  // crumbling basalt: never a rest, a lantern's footing, or near home
  const cpOn = new Set(L.checkpoints.map((c) => c.onPiece).filter(Boolean));
  for (const p of L.pieces) {
    if (!p.crumble) continue;
    if (p.landing || p.kind === 'vista' || cpOn.has(p.id) || L.tier === 'easy') errors.push(`${p.id} ${p.kind}: crumbles, but is a ${L.tier === 'easy' ? 'piece near home' : 'rest'}`);
  }
  // ice slides: wide, and never a long hop onto or off it; near home never a hop at all
  const icy = (n) => n.type === 'piece' && n.piece.tag === 'ice';
  const hop = (i) => L.route[i].edge !== 'launch' && !HELD.has(L.route[i].edge) && !walkableEdge(L.route[i - 1], L.route[i]);
  for (let i = 1; i < L.route.length; i++) {
    const A = L.route[i - 1], B = L.route[i];
    if (!hop(i) || (!icy(A) && !icy(B))) continue;
    const gap = lineGap(A, B);
    if (gap > D.iceGap + 1e-6) errors.push(`main[${i}]: a hop of ${gap.toFixed(2)} m onto or off ice (at most ${D.iceGap})`);
    if (L.tier === 'easy') errors.push(`main[${i}]: a hop onto or off ice on an island near home`);
  }
  for (const p of L.pieces) if (p.tag === 'ice' && p.route === 'main' && p.minWidth < D.iceWidth - 1e-6) errors.push(`${p.id} ${p.kind}: ice only ${p.minWidth.toFixed(2)} m wide (at least ${D.iceWidth})`);
  // a gust: never over ice, a crumbling piece or a lantern; over a hop only
  // after a rest to wait on, at most design.gustHops of them, and never near home
  for (const g of L.gusts || []) {
    let hops = 0;
    for (let i = 1; i < L.route.length; i++) {
      const A = L.route[i - 1], B = L.route[i];
      if (hop(i) && inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2)) hops++;
    }
    if (hops !== g.hops) errors.push(`gust ${g.id}: blows across ${hops} hops, laid out for ${g.hops}`);
    if (hops > D.gustHops) errors.push(`gust ${g.id}: blows across ${hops} hops (at most ${D.gustHops})`);
    if (hops && L.tier === 'easy') errors.push(`gust ${g.id}: blows across a hop on an island near home`);
    if (hops && L.pieces.find((p) => p.id === g.from)?.kind !== 'vista') errors.push(`gust ${g.id}: no rest to wait on before it`);
    const box = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [g.x + g.dx * g.along * u + g.dz * g.across * v, g.z + g.dz * g.along * u - g.dx * g.across * v]);
    for (const p of L.pieces) {
      if (!(p.tag === 'ice' || p.crumble) || p.top < g.y - 0.5 || p.top > g.y + g.up || !polysOverlap(box, p.foot)) continue;
      errors.push(`gust ${g.id}: blows over ${p.id} ${p.kind}, which ${p.crumble ? 'crumbles' : 'is ice'}`);
    }
    if (L.checkpoints.some((c) => inGust(g, c.x, c.y + 0.5, c.z))) errors.push(`gust ${g.id}: blows over a lantern`);
  }
  for (const b of L.branches) check(b.nodes, LIMITS.optional, b.name);
  // ladders: within their limits, and every one on the way up (ladders.js)
  if (L.ladders?.length) {
    errors.push(...validateLadders({ colliders: L.colliders, ladders: L.ladders, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE).errors);
    if (L.tier === 'easy') errors.push('a ladder on an island near home');
  }
  // vines: within their limits and fair, by the real controller (vines.js)
  if (L.vines?.length) errors.push(...validateVines({ colliders: L.colliders, vines: L.vines, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE).errors);
  // boulders: within their limits and real puzzles, by the real controller (boulders.js)
  if (L.boulders?.length) errors.push(...validateBoulders({ colliders: L.colliders, boulders: L.boulders, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0, pools: L.pools }, ASHORE).errors);
  // waterfalls to swim up: within their limits, and up them by the real controller (swim.js)
  if (L.swims?.length) {
    errors.push(...validateSwims({ colliders: L.colliders, swims: L.swims, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE).errors);
    if (L.tier === 'easy') errors.push('a waterfall to swim up on an island near home');
  }
  // caves: room to walk through, and rock over them (caves.js)
  if (L.caves?.length) errors.push(...validateCaves(L));
  // gentle islands: never more than a few jumps without a walkable rest
  if (mainLim.maxRun) {
    let run = 0;
    for (let i = 1; i < L.route.length; i++) {
      if (L.route[i].edge === 'launch' || HELD.has(L.route[i].edge) || walkableEdge(L.route[i - 1], L.route[i])) run = 0;
      else if (++run > mainLim.maxRun) { errors.push(`main[${i}]: ${run} jumps in a row (max ${mainLim.maxRun})`); break; }
    }
  }
  // and not many in all: mostly a walk
  if (mainLim.maxJumps) {
    const { jumps } = routeStats(L);
    if (jumps > mainLim.maxJumps) errors.push(`main: ${jumps} jumps in all (max ${mainLim.maxJumps})`);
  }
  // the lookout tree: leaf platforms that overlap from above need room for the camera
  for (const b of L.branches.filter((x) => x.name === 'chest')) {
    const discs = b.nodes.filter((n) => n.type === 'piece').map((n) => n.piece);
    for (let i = 0; i < discs.length; i++) for (let j = i + 1; j < discs.length; j++) {
      const A = discs[i], B = discs[j];
      if (Math.hypot(A.cx - B.cx, A.cz - B.cz) < A.r + B.r - 0.05 && Math.abs(B.top - A.top) < 3.4) errors.push(`chest tree ${A.id}/${B.id}: only ${Math.abs(B.top - A.top).toFixed(2)} m between stacked platforms`);
    }
  }

  // walked ground: dry, gentle, unobstructed (`line.y`: how high you are in a cave, whose floor has a hill over it)
  for (const [wi, line] of L.walks.entries()) {
    for (let i = 1; i < line.length; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i];
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(len / 0.4));
      let prev = T.groundAt(x0, z0, line.y);
      for (let k = 1; k <= n; k++) {
        const x = x0 + (x1 - x0) * (k / n), z = z0 + (z1 - z0) * (k / n);
        const h = T.groundAt(x, z, line.y);
        if (!Number.isFinite(h)) { errors.push(`walk ${wi}: water at ${x.toFixed(1)},${z.toFixed(1)}`); break; }
        if (Math.abs(h - prev) > slopeTan * (len / n) + 0.05) { errors.push(`walk ${wi}: too steep at ${x.toFixed(1)},${z.toFixed(1)}`); break; }
        prev = h;
        const bi = plans.findIndex((pl) => pl.y0 < h + 0.4 && pl.y1 > h + ASHORE.stepUp + 0.05 && nearPlan(pl, x, z) && insidePoly(pl.foot, x, z));
        if (bi >= 0) { const c = L.colliders[bi]; errors.push(`walk ${wi}: blocked at ${x.toFixed(1)},${z.toFixed(1)} by ${c.type}/${c.tag} (seg ${i})`); break; }
      }
    }
  }

  // pieces: headroom, buried, overlaps
  const byId = Object.fromEntries(L.pieces.map((p) => [p.id, p]));
  for (const p of L.pieces) {
    const ground = T.heightAt(p.cx, p.cz);
    if (p.kind !== 'stone' && p.kind !== 'log' && p.top < ground + 0.25 && !SOLID.has(p.kind)) errors.push(`${p.id} ${p.kind}: buried (top ${p.top.toFixed(2)} vs ground ${ground.toFixed(2)})`);
    const shrink = p.foot.map(([x, z]) => [p.cx + (x - p.cx) * 0.96, p.cz + (z - p.cz) * 0.96]);
    for (const [ci, pl] of plans.entries()) {
      const owner = L.colliders[ci].rail && byId[L.colliders[ci].rail];
      if (owner && owner.joined && p.joined && Math.abs(owner.top - p.top) <= 0.65) continue;
      if (pl.y0 > p.top + 0.05 && pl.y0 < p.top + HEADROOM && polysOverlap(shrink, pl.foot)) {
        errors.push(`${p.id} ${p.kind}: headroom ${(pl.y0 - p.top).toFixed(2)}`); break;
      }
    }
  }
  for (let i = 0; i < L.pieces.length; i++) {
    for (let j = i + 1; j < L.pieces.length; j++) {
      const A = L.pieces[i], B = L.pieces[j];
      if (Math.hypot(A.cx - B.cx, A.cz - B.cz) > 8) continue;
      const aLo = THIN.has(A.kind) ? A.top - 0.4 : -9;
      const bLo = THIN.has(B.kind) ? B.top - 0.4 : -9;
      if (A.joined && B.joined && Math.abs(A.top - B.top) <= 0.4) continue; // stair steps and landings butt together on purpose
      if (A.joined && B.joined && A.style === B.style && SOLID.has(A.kind) && Math.abs(A.top - B.top) <= 1.0) continue; // solid steps merge
      if (A.branch && B.branch && A.kind === 'disc' && B.kind === 'disc' && Math.abs(A.top - B.top) > 0.3) continue; // spiral platforms, checked above
      if (Math.min(A.top, B.top) > Math.max(aLo, bLo) && polysOverlap(A.foot, B.foot)) errors.push(`${A.id}/${B.id} overlap`);
    }
  }
  const stats = {
    modules: L.modules.length, pieces: L.pieces.length, colliders: L.colliders.length,
    coins: L.coins.length, caches: L.caches.length, chests: L.chests.length, checkpoints: L.checkpoints.length,
    summitAbove: +(T.summit - T.meadowLo).toFixed(1), radius: +T.Rt.toFixed(1), tier: L.tier,
  };
  if (L.coins.length < 25 || L.coins.length > 50) errors.push(`coins ${L.coins.length} not in 25..50`);
  if (L.checkpoints.length < 3 || L.checkpoints.length > 5) errors.push(`checkpoints ${L.checkpoints.length} not in 3..5`);
  if (L.chests.length !== 1) errors.push(`chests ${L.chests.length}`);
  return { ok: errors.length === 0, errors, stats };
}

export { topOf, LIMITS };