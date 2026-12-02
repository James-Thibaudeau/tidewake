// The ridge walk's limits (docs/feature-plan.md, "The ridge walk"): what
// tools/check.mjs holds ridge-layout.js to. The paving's steps, the hops,
// railings (where they must be, and that they are runs and not everywhere),
// tunnels and their ribs, lanterns, the cloud (what stands above it, how
// much of the path goes under it, and who is lost in it), and the Stairway
// to Heaven. Pure: no three.js, no DOM.
import { ASHORE } from '../config.js';
import { supportAt, footGap } from './grove-layout.js';
import { WALK, WALK_LIMITS, CLOUD_DECK } from './ridge-layout.js';

// How much railing the path may have: it was everywhere once.
export const RAIL_BUDGET = { metres: 140, runs: 20 };

/** Check the layout against the plan's limits. Returns { ok, errors, stats }. */
export function validateRidge(L) {
  const errors = [], W = WALK, LIM = WALK_LIMITS, D = ASHORE.design;
  const byLine = (name) => L.treads.filter((t) => t.line === name).sort((a, b) => a.s - b.s);
  // the paving: wide enough, and every step one you walk up (but for the hops, which are counted)
  let riser = 0, hops = 0;
  for (const name of ['main', 'zig', 'rim']) {
    const T = byLine(name);
    for (let i = 0; i < T.length; i++) {
      if (2 * T[i].hz < 1.6 - 1e-6) { errors.push(`the ${name} path is ${(2 * T[i].hz).toFixed(2)} m wide at ${T[i].s.toFixed(0)} m (at least 1.6)`); break; }
      if (!i || T[i].s - T[i - 1].s > 1.2) continue;   // (the far side of the washout)
      const dy = Math.abs(T[i].top - T[i - 1].top);
      riser = Math.max(riser, dy);
      if (dy > ASHORE.stepUp + 1e-6) errors.push(`the ${name} path has a step of ${dy.toFixed(2)} m at ${T[i].s.toFixed(1)} m (at most ${ASHORE.stepUp}: stairs are walked up)`);
    }
  }
  // the hops on the way: each small and onto something wide, with railings beside it
  for (let i = 1; i < L.route.length; i++) {
    const A = L.route[i - 1], Bn = L.route[i];
    if (!Bn.hop) continue;
    hops++;
    const gap = Bn.piece?.kind === 'boulder' ? 0 : A.piece ? footGap(A.piece.foot, [[Bn.x, Bn.z]]) - 0.4 : footGap(Bn.piece.foot, [[A.x, A.z]]) - 0.35, up = Bn.y - A.y;
    if (gap > LIM.main.gap + 1e-6) errors.push(`hop ${hops}: ${gap.toFixed(2)} m across (at most ${LIM.main.gap})`);
    if (up > LIM.main.up + 1e-6) errors.push(`hop ${hops}: ${up.toFixed(2)} m up (at most ${LIM.main.up})`);
    const wide = Bn.piece ? (Bn.piece.r != null ? 2 * Bn.piece.r : 2 * Math.min(Bn.piece.hx, Bn.piece.hz)) : W.width;
    if (wide < LIM.main.wide - 1e-6) errors.push(`hop ${hops}: lands on something ${wide.toFixed(2)} m wide (at least ${LIM.main.wide})`);
    const s = Bn.s ?? L.route.slice(0, i).reverse().find((q) => q.s != null)?.s;
    for (const side of [-1, 1]) if (!L.rails.some((r) => r.line === 'main' && r.side === side && Math.abs(r.s - s) < 1.5)) errors.push(`hop ${hops}: no railing beside it`);
    if (s >= L.stairway.from - 1 && s <= L.stairway.to + 1) errors.push(`hop ${hops} is on the Stairway to Heaven`);
  }
  if (hops > LIM.main.hops) errors.push(`${hops} hops on the way (at most ${LIM.main.hops})`);
  for (const [what, way] of [['the spur to the nest', L.nestWay], ['the scramble', L.scramble]]) {
    for (let i = 1; i < way.length; i++) {
      const gap = footGap(way[i].piece.foot, way[i - 1].piece ? way[i - 1].piece.foot : [[way[i - 1].x, way[i - 1].z]]) - (way[i - 1].piece ? 0 : W.width / 2), up = Math.abs(way[i].y - way[i - 1].y);
      if (gap > LIM.side.gap + 1e-6 || up > LIM.side.up + 1e-6) errors.push(`${what}: a move of ${gap.toFixed(2)} m across and ${up.toFixed(2)} m up or down (at most ${LIM.side.gap} and ${LIM.side.up})`);
    }
  }
  // railings wherever the ground beside the path drops more than a safe drop within 3 m, except where one is left out on purpose
  let bare = 0, railed = 0;
  for (let s = 0.4; s < L.main.length; s += 0.8) {
    const q = L.main.at(s);
    if (L.tunnels.some(([a, b]) => s >= a - 0.5 && s <= b + 0.5) || [L.plaza, L.top].some((p) => Math.hypot(q.x - p.x, q.z - p.z) < p.r + 1.5)) continue;
    if (L.bends.some((b) => Math.abs(b - s) < WALK.bend.flat + 0.6)) continue;   // (a landing has its own, round its outside)
    for (const side of [-1, 1]) {
      const has = L.rails.some((r) => r.line === 'main' && r.side === side && Math.abs(r.s - s) < 0.7);
      if (has) railed++;
      if (has || L.open.some(([l, a, b, sd]) => l === 'main' && s > a - 0.5 && s < b + 0.5 && sd === side)) continue;
      if (q.y - L.groundH(q.x - q.tz * side * 3, q.z + q.tx * side * 3) > D.safeDrop) bare++;
    }
  }
  if (bare) errors.push(`${bare} places where the ground falls more than ${D.safeDrop} m beside the path and there is no railing`);
  // tunnels: headroom, and rock on both sides all the way
  for (const [k, [a, b]] of L.tunnels.entries()) {
    const roofs = L.rock.filter((r) => r.tunnel === k && r.roof);
    if (roofs.length < Math.floor(b - a)) errors.push(`tunnel ${k + 1}: its roof has gaps`);
    // the mountain stands over it all the way, and what you bump into is inside the rock
    let low = Infinity;
    for (let s = a; s <= b; s += 0.5) low = Math.min(low, L.ribAt(k, s));
    if (low < 4) errors.push(`tunnel ${k + 1}: its rib is only ${low.toFixed(1)} m over the path at its lowest (at least 4)`);
    if (L.rock.some((r) => r.tunnel === k && r.y1 - L.main.at(a).y > 4.6 + Math.abs(L.main.at(b).y - L.main.at(a).y))) errors.push(`tunnel ${k + 1}: its colliders stand higher than its rib`);
    for (const t of L.pieces.filter((q) => q.kind === 'landing' && q.s != null)) if (t.s > a - 4 && t.s < b + 4) errors.push(`tunnel ${k + 1}: a hairpin's landing is within 4 m of it`);
    if (Math.abs(L.boulder.s - (a + b) / 2) < (b - a) / 2 + 4) errors.push(`tunnel ${k + 1}: the boulder is within 4 m of it`);
    for (const c of L.checkpoints) if (c.s > a - WALK.tunnel.reach && c.s < b + WALK.tunnel.reach) errors.push(`tunnel ${k + 1}: lantern ${c.id} stands in its rib`);
    for (const r of roofs) { const head = r.y0 - L.main.at(a + roofs.indexOf(r) + 0.5).y; if (head < 2.4) { errors.push(`tunnel ${k + 1}: ${head.toFixed(2)} m of headroom (at least 2.4)`); break; } }
  }
  // lanterns: never far apart, each on the way, and the one that offers the way down is there
  const lamps = [...L.checkpoints].sort((a, b) => a.s - b.s);
  for (let i = 1; i < lamps.length; i++) if (lamps[i].s - lamps[i - 1].s > W.lanternGap) errors.push(`lanterns ${lamps[i - 1].id} and ${lamps[i].id} are ${(lamps[i].s - lamps[i - 1].s).toFixed(0)} m of path apart (at most ${W.lanternGap})`);
  for (const c of L.checkpoints) if (!L.route.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 1.9 && Math.abs(q.y - c.y) < 1.5)) errors.push(`lantern ${c.id}: the way doesn't pass within reach of it`);
  for (const id of L.fallBack.from) if (!L.checkpoints.some((c) => c.id === id)) errors.push(`fallBack: no lantern "${id}"`);
  // everything is inside the level, stands on something, and is saved under an id no generated island uses
  const things = [...L.coins, ...L.caches, ...L.checkpoints, ...L.chests, ...L.spots.looks, { id: 'vault', ...L.vault }, { id: 'spawn', ...L.spawn }, { id: 'down', ...L.fallBack.down }];
  const stand = { pieces: [...L.pieces, ...L.treads], groundAt: L.groundAt };
  for (const c of things) {
    if (Math.hypot(c.x, c.z) > L.bounds.r - 2) errors.push(`${c.id}: outside the level`);
    const sup = supportAt(stand, c.x, c.z, c.y + 0.35);
    if (Math.abs(sup - c.y) > 0.36) errors.push(`${c.id}: floating or buried (${c.y.toFixed(2)} vs ${sup.toFixed(2)})`);
  }
  for (const c of [...L.coins, ...L.caches, ...L.chests]) if (!c.id.startsWith('r-')) errors.push(`${c.id}: the walk's pickups are saved under ids that start with "r-"`);
  // the sign stands where you come out of the cloud, and the cloud is where it should be
  const K0 = L.corners[0];
  if (Math.hypot(L.sign.x - K0.x, L.sign.z - K0.z) > 8 || L.sign.y < CLOUD_DECK + 10) errors.push('the welcome sign should stand at the top of the zigzag, well above the cloud');
  // …beside the path, not across it: nothing of it (the board is 2.2 m wide) over the paving
  for (const k of [-1.15, 0, 1.15]) {
    const x = L.sign.x + Math.cos(L.sign.rot) * k, z = L.sign.z - Math.sin(L.sign.rot) * k;
    if (L.pavingWithin(x, z, 0.9 + 0.3)) errors.push(`the welcome sign stands on the paving (${k ? 'an end of its board' : 'its middle'} is within 0.3 m of it)`);
  }
  // the cloud: the peaks, the nest and the head of the Stairway well above it; a part of the path under it, never deep
  const M = L.main, S0 = L.stairway;
  // (the nest is a pinnacle that only just clears it)
  for (const [what, y, clear] of [['Pico do Areeiro', L.plaza.y, 5], ['Pico Ruivo', L.top.y, 5], ['the Ninho da Manta', L.nest.top, 2], ['the head of the Stairway to Heaven', M.at(S0.from).y, 5]]) {
    if (y < CLOUD_DECK + clear) errors.push(`${what} is ${(y - CLOUD_DECK).toFixed(1)} m above the cloud (at least ${clear})`);
  }
  let below = 0, deepest = 0, stairAbove = 0;
  for (let k = 0; k <= M.length; k++) { const d = CLOUD_DECK - M.at(k).y; if (d > 0) below++; deepest = Math.max(deepest, d); }
  for (let k = S0.from; k <= S0.to; k++) if (M.at(k).y > CLOUD_DECK) stairAbove++;
  const share = below / (M.length + 1);
  if (share < 0.1 || share > 0.3) errors.push(`${Math.round(share * 100)}% of the path is under the cloud (between 10% and 30%)`);
  if (L.under.length > 3) errors.push(`the path goes under the cloud in ${L.under.length} stretches (at most 3)`);
  if (deepest > 6) errors.push(`the path goes ${deepest.toFixed(1)} m down into the cloud (at most 6)`);
  if (stairAbove < (S0.to - S0.from + 1) * 0.8) errors.push('less than 80% of the Stairway to Heaven is above the cloud');
  for (const [a, b] of L.under) {
    const lamps = L.checkpoints.filter((c) => c.beacon && c.s >= a - 0.5 && c.s <= b + 1.5).map((c) => c.s).sort((x, y) => x - y);
    const gaps = [lamps[0] - a, ...lamps.slice(1).map((x, i) => x - lamps[i]), b - lamps[lamps.length - 1]];
    if (!lamps.length || Math.max(...gaps) > W.cloud.lamps + 1e-6) errors.push(`in the cloud from ${a} to ${b} m the lanterns are ${lamps.length ? Math.max(...gaps).toFixed(0) : 'no'} m apart (at most ${W.cloud.lamps}, a lantern that burns by day)`);
  }
  // lost in it: never on the way, the spur, the scramble or the beach; always if you leave the paving behind in it
  for (const q of [...L.route, ...L.nestWay, ...L.scramble, L.spawn, L.fallBack.down, L.exit]) if (L.lostAt(q.x, q.y + 1, q.z)) { errors.push(`you would be lost in the cloud on the way, at ${q.x.toFixed(0)}, ${q.y.toFixed(0)}, ${q.z.toFixed(0)}`); break; }
  for (const [a, b] of L.under) {
    const q = M.at((a + b) / 2);
    for (const side of [-1, 1]) if (!L.lostAt(q.x - q.tz * side * 12, q.y, q.z + q.tx * side * 12) && Math.abs(L.groundH(q.x - q.tz * side * 12, q.z + q.tx * side * 12) - q.y) < 6) errors.push(`12 m off the path in the cloud, ${Math.round((a + b) / 2)} m along, you should be lost`);
  }
  if (L.lostAt(L.plaza.x + 20, L.plaza.y, L.plaza.z)) errors.push('above the cloud nobody is lost');
  if (L.spawn.y > 3 || L.spawn.y < 0.2) errors.push(`the beach is at ${L.spawn.y.toFixed(1)} m (by the sea)`);

  // the Stairway to Heaven: long, in steps, straight, sheer on both sides, railed all the way
  const S = L.stairway, steps = byLine('main').filter((t) => t.s >= S.from && t.s <= S.to);
  const heading = (s) => { const q = L.main.at(s); return Math.atan2(q.tx, q.tz); };
  let turn = Math.abs(heading(S.from + 1.5) - heading(S.to - 1.5));
  if (turn > Math.PI) turn = Math.PI * 2 - turn;
  let sheer = 0, both = 0, n = 0;
  for (let s = S.from + 0.5; s < S.to; s += 1) {
    const q = L.main.at(s);
    n++;
    if ([-1, 1].every((side) => q.y - L.groundH(q.x - q.tz * side * 4.5, q.z + q.tx * side * 4.5) >= D.safeDrop)) sheer++;
    if ([-1, 1].every((side) => L.rails.some((r) => r.line === 'main' && r.side === side && Math.abs(r.s - s) < 0.7))) both++;
  }
  const fall = L.main.at(S.from).y - L.main.at(S.to).y;
  if (S.to - S.from < 30) errors.push(`the Stairway to Heaven is ${S.to - S.from} m long (at least 30)`);
  if (steps.length < 60) errors.push(`the Stairway to Heaven has ${steps.length} steps (at least 60)`);
  if (!(fall > 5)) errors.push(`the Stairway to Heaven drops ${fall.toFixed(1)} m from the Areeiro end (it goes down)`);
  if (turn > 20 / 57.3) errors.push(`the Stairway to Heaven turns ${(turn * 57.3).toFixed(0)}° (at most 20)`);
  if (sheer < n * 0.8) errors.push(`the ground drops ${D.safeDrop} m on both sides along ${Math.round((sheer / n) * 100)}% of the Stairway to Heaven (at least 80%)`);
  if (both < n) errors.push(`the Stairway to Heaven has railings on both sides along only ${both} of its ${n} m`);

  const zigLen = L.zig.length + L.rim.length, length = zigLen + L.main.length;
  // railings: in runs, none of them a stub, and not everywhere
  const onPath = L.runs.filter((r) => r.line === 'main'), metres = L.rails.filter((r) => r.line === 'main').length * W.rail.seg;
  const hop = (r) => (r.from < L.washout.to + 2 && r.to > L.washout.from - 2) || (r.from < L.boulder.s + 3 && r.to > L.boulder.s - 3);
  for (const r of onPath) if (r.to - r.from < W.rail.min - 1e-6 && !hop(r)) errors.push(`a railing only ${(r.to - r.from).toFixed(1)} m long, ${r.from.toFixed(0)} m along (a run is at least ${W.rail.min} m)`);
  for (const r of L.runs) for (let i = 1; i < r.pts.length; i++) if (Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].z - r.pts[i - 1].z) > 1.6) { errors.push(`a railing with a break in it, ${r.from.toFixed(0)} m along the ${r.line}`); break; }
  if (metres > RAIL_BUDGET.metres) errors.push(`${metres.toFixed(0)} m of railing along the path (at most ${RAIL_BUDGET.metres})`);
  if (onPath.length > RAIL_BUDGET.runs) errors.push(`${onPath.length} runs of railing along the path (at most ${RAIL_BUDGET.runs})`);
  const stats = { railMetres: metres, runs: onPath.length, under: below, deepest, treads: L.treads.length, colliders: L.colliders.length, rails: L.rails.length, railed, coins: L.coins.length, hops, riser, steps: steps.length, fall, turn, sheer: sheer / n, zig: zigLen, length, walk: length / ASHORE.walk, tunnels: L.tunnels.length };
  return { ok: errors.length === 0, errors, stats };
}
