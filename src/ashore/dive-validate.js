// A dive site's layout held to its limits (dive-layout.js lays it out): every
// move on the way within DIVE.design (a hop, a crack, a bubble column's throw;
// a ladder by ladders.js's own rules), a current that is fair (as a gust is on
// an island), pieces wide enough with room over them and not in each other,
// sand to walk on that is there and clear, everything a site needs inside its
// tier's hose (its reach from the anchor line, its depth), the coins, chests
// and bells it must have, and every stretch of the way a fill of air by the
// clock (stretchTime, dive-air.js). The test diver (dive-pilot.js) then walks
// it for real. A site with nothing to take (`bare`: the lip of the Deep) must
// have no chest and no coins, and is held to all the rest. Pure data (no three.js), so it runs in Node.
import { TAU } from '../util.js';
import { DIVE } from '../config.js';
import { polysOverlap } from './stairs.js';
import { inGust } from './hazards.js';
import { validateLadders } from './ladders.js';
import { lineGap, colliderPlan, insidePoly, nearPlan } from './kit.js';
import { stretchTime } from './dive-air.js';

const D = DIVE.design;
const HEADROOM = DIVE.height + 0.2;
// Kinds that are a thin top over open air or a hold (what is under them may pass beneath).
const THIN = new Set(['plank', 'disc', 'ledge']);

/** Is (x, y, z) inside the hose's reach and above its depth? */
const inHose = (L, x, y, z) => Math.hypot(x, z) <= L.hose.reach - DIVE.hose.edge + 1e-6 && y >= -L.hose.depth - 1e-6;

/** A hop between two route nodes is one you jump (not a walk, a ladder, a bubble column or a drop). */
const hops = (A, B) => B.edge === 'jump' || (B.edge === 'walk' && !(A.type === 'ground' && B.type === 'ground') && (lineGap(A, B) > 0.2 || B.y - A.y > DIVE.stepUp + 1e-6));

/**
 * Check site layout L. Returns { ok, errors: [string], stats }.
 */
export function validateSite(L) {
  const errors = [];
  if (L.noRoom) return { ok: false, errors: [`no room: ${L.noRoom}`], stats: {} };
  const plans = L.colliders.map(colliderPlan);
  const check = (nodes, label) => {
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i], dy = B.y - A.y, gap = lineGap(A, B);
      const where = `${label}[${i}] ${A.piece?.kind || 'floor'}→${B.piece?.kind || 'floor'}`;
      if (B.edge === 'ladder') continue; // (ladders.js)
      if (B.edge === 'launch') { launch(A.piece, B, where); continue; }
      if (B.edge === 'walk' && A.type === 'ground' && B.type === 'ground') { walk(A, B, where); continue; }
      if (B.edge === 'drop') { if (gap > D.gapWalk + 1e-6) errors.push(`${where}: a drop ${gap.toFixed(2)} m out (at most ${D.gapWalk})`); continue; }
      if (dy > D.jumpUp + 1e-6) errors.push(`${where}: jump up ${dy.toFixed(2)} > ${D.jumpUp}`);
      if (B.crack) {
        const c = L.cracks.find((k) => Math.hypot(k.x - (A.x + B.x) / 2, k.z - (A.z + B.z) / 2) < 0.5);
        if (!c) errors.push(`${where}: a hop over a crack with no crack there`);
        else if (2 * c.half > D.crack + 1e-6) errors.push(`${where}: a crack ${(2 * c.half).toFixed(2)} m wide (at most ${D.crack})`);
      }
      if (gap > D.gapWalk + 1e-6) errors.push(`${where}: gap ${gap.toFixed(2)} > ${D.gapWalk}`);
    }
    for (const n of nodes) if (n.type === 'piece' && n.piece.kind !== 'vent' && n.piece.minWidth < 1.2 - 1e-6) errors.push(`${label} ${n.piece.id}: ${n.piece.minWidth.toFixed(2)} m wide (at least 1.2)`);
  };
  // a bubble column throws you to B: no higher than design.launchUp, B within launchReach of its middle, nothing overhead
  const launch = (V, B, where) => {
    if (V?.kind !== 'vent') { errors.push(`${where}: a bubble column starts at a vent`); return; }
    const dy = B.y - V.top, reach = lineGap({ type: 'ground', x: V.cx, z: V.cz }, B);
    if (dy > D.launchUp + 1e-6) errors.push(`${where}: thrown up ${dy.toFixed(2)} > ${D.launchUp}`);
    if (reach > D.launchReach + 1e-6) errors.push(`${where}: thrown ${reach.toFixed(2)} m across (at most ${D.launchReach})`);
    if (!(V.lift >= dy + DIVE.vent.over - 1e-6)) errors.push(`${where}: the column lifts ${V.lift} m, not ${DIVE.vent.over} m over its shelf`);
    const ring = [];
    for (let k = 0; k < 8; k++) ring.push([V.cx + Math.cos((k / 8) * TAU) * (DIVE.radius + 0.3), V.cz + Math.sin((k / 8) * TAU) * (DIVE.radius + 0.3)]);
    const lo = V.top + 0.3, hi = V.top + V.lift + DIVE.height;
    if (plans.some((pl) => pl.y1 > lo && pl.y0 < hi && polysOverlap(ring, pl.foot))) errors.push(`${where}: something overhead in the bubble column`);
  };
  // sand to walk on: there (no crack), gentle and clear
  const walk = (A, B, where) => {
    const len = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(1, Math.ceil(len / 0.4));
    let prev = L.groundAt(A.x, A.z);
    for (let k = 1; k <= n; k++) {
      const x = A.x + (B.x - A.x) * (k / n), z = A.z + (B.z - A.z) * (k / n), h = L.groundAt(x, z);
      if (!Number.isFinite(h)) { errors.push(`${where}: the walk runs into a crack at ${x.toFixed(1)}, ${z.toFixed(1)}`); return; }
      if (Math.abs(h - prev) > Math.tan(DIVE.slopeMax) * (len / n) + 0.05) { errors.push(`${where}: too steep at ${x.toFixed(1)}, ${z.toFixed(1)}`); return; }
      prev = h;
      const bi = plans.findIndex((pl) => pl.y0 < h + 0.4 && pl.y1 > h + DIVE.stepUp + 0.05 && nearPlan(pl, x, z) && insidePoly(pl.foot, x, z));
      if (bi >= 0) { errors.push(`${where}: the walk is blocked at ${x.toFixed(1)}, ${z.toFixed(1)} (${L.colliders[bi].type}/${L.colliders[bi].tag})`); return; }
    }
  };
  check(L.route, 'way');
  for (const b of L.branches) check(b.nodes, b.name);
  // ladders (kelp stalks, anchor chains): by their own rules
  if (L.ladders.length) errors.push(...validateLadders(L, DIVE).errors);
  // a current: across at most design.gustHops hops, from a slab to wait on, over nothing that crumbles or a bell
  for (const g of L.gusts) {
    let n = 0;
    for (let i = 1; i < L.route.length; i++) {
      const A = L.route[i - 1], B = L.route[i];
      if (hops(A, B) && inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2)) n++;
    }
    if (n < 1 || n > D.gustHops) errors.push(`current ${g.id}: across ${n} hops (1 to ${D.gustHops})`);
    const from = L.pieces.find((p) => p.id === g.from);
    if (!from || from.minWidth < 2.4) errors.push(`current ${g.id}: no broad place to wait before it`);
    const at = L.route.findIndex((q) => q.piece?.id === g.from);
    if (at >= 0 && inGust(g, L.route[at].x, L.route[at].y + 0.5, L.route[at].z)) errors.push(`current ${g.id}: it blows where you wait for it`);
    if (L.bells.some((b) => inGust(g, b.x, b.y + 0.5, b.z))) errors.push(`current ${g.id}: it blows over a bell`);
    if (L.pieces.some((p) => p.crumble && inGust(g, p.cx, p.top + 0.5, p.cz, 0.5))) errors.push(`current ${g.id}: it blows over coral that gives way`);
  }
  // dead coral that gives way: never where you stop (a bell, the chest), and if it does, the heads either side can be hopped onto from the sand
  for (const c of L.crumbles) {
    const i = L.route.findIndex((q) => q.piece?.id === c.id), g = L.groundAt(c.x, c.z);
    if (i < 1 || i === L.route.length - 1 || L.route[i].bell) { errors.push(`${c.id}: gives way, but is where you stop`); continue; }
    for (const q of [L.route[i - 1], L.route[i + 1]]) if (q.y - g > D.jumpUp + 1e-6) errors.push(`${c.id}: gives way, and from the sand under it ${q.piece?.id || 'the way on'} is ${(q.y - g).toFixed(2)} m up`);
  }
  // the way on the sand: nothing stands on it
  for (const [k, n] of L.route.entries()) {
    if (n.type !== 'ground') continue;
    const p = L.pieces.find((q) => insidePoly(q.foot, n.x, n.z) || Math.hypot(q.cx - n.x, q.cz - n.z) < (q.r || 0) + DIVE.radius);
    if (p && p.top > n.y + DIVE.stepUp) errors.push(`way[${k}]: ${p.id} ${p.kind} stands on the way`);
  }
  // pieces: room over them, nothing else standing in them, and not in each other
  for (const p of L.pieces) {
    const inner = p.foot.map(([x, z]) => [p.cx + (x - p.cx) * 0.9, p.cz + (z - p.cz) * 0.9]);
    const ci = L.colliders.findIndex((c, k) => c.piece !== p.id && plans[k].y1 > p.top + 0.05 && plans[k].y0 < p.top + HEADROOM && polysOverlap(inner, plans[k].foot));
    if (ci >= 0) errors.push(`${p.id} ${p.kind}: something stands in it (${L.colliders[ci].type}/${L.colliders[ci].tag}${L.colliders[ci].piece ? ` of ${L.colliders[ci].piece}` : ''})`);
    const shrink = p.foot.map(([x, z]) => [p.cx + (x - p.cx) * 0.96, p.cz + (z - p.cz) * 0.96]);
    const bi = plans.findIndex((pl) => pl.y0 > p.top + 0.05 && pl.y0 < p.top + HEADROOM && polysOverlap(shrink, pl.foot));
    if (bi >= 0) errors.push(`${p.id} ${p.kind}: only ${(plans[bi].y0 - p.top).toFixed(2)} m over it`);
  }
  for (let i = 0; i < L.pieces.length; i++) for (let j = i + 1; j < L.pieces.length; j++) {
    const A = L.pieces[i], B = L.pieces[j];
    if (Math.hypot(A.cx - B.cx, A.cz - B.cz) > 16) continue;
    const aLo = THIN.has(A.kind) ? A.top - 0.6 : -Infinity, bLo = THIN.has(B.kind) ? B.top - 0.6 : -Infinity;
    if (Math.min(A.top, B.top) > Math.max(aLo, bLo) && polysOverlap(A.foot, B.foot)) errors.push(`${A.id}/${B.id} overlap`);
  }
  // the hose: everything a site needs within its reach and above its depth
  const need = [...L.route.map((n) => ['way', n]), ...L.bells.map((b) => [b.id, b]), ...L.coins.map((c) => [c.id, c]), ...L.chests.map((c) => ['cosmetic chest', c]),
    ...(L.bare ? [] : [['chest', L.chest], ['vault', L.vault]]), ...L.branches.flatMap((b) => b.nodes.map((n) => [b.name, n]))];
  for (const [what, q] of need) if (!inHose(L, q.x, q.y, q.z)) { errors.push(`${what} at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}: past the hose (${L.hose.reach - DIVE.hose.edge} m out, ${L.hose.depth} m down)`); break; }
  // the chest is a walk away, never a few steps from where you land (the test tank is short on purpose)
  const out = L.chest ? Math.hypot(L.chest.x - L.line.x, L.chest.z - L.line.z) : 0;
  if (L.chest && !L.site?.way && out < L.hose.reach * D.chestOut) errors.push(`the chest is only ${out.toFixed(1)} m from the anchor line (at least ${(L.hose.reach * D.chestOut).toFixed(1)})`);
  if (-L.depth < -L.hose.depth - 1e-6) errors.push(`the floor is ${L.depth} m down, deeper than the hose reaches (${L.hose.depth})`);
  // coins, chests, bells
  if (!!L.bare !== !!DIVE.kinds[L.kind]?.bare) errors.push(`a ${L.kind} laid ${L.bare ? 'with nothing to take' : 'with something to take'}`);
  if (L.bare) {
    if (L.coins.length || L.chests.length || L.chest || L.vault) errors.push('something to take at a site with nothing to take');
  } else {
    if (L.coins.length < 20 || L.coins.length > 40) errors.push(`${L.coins.length} coins (20 to 40)`);
    if (L.chests.length !== 1) errors.push(`${L.chests.length} cosmetic chests (one)`);
    if (!L.chest) errors.push('no chest at the end of the way');
  }
  if (!L.bells.length) errors.push('no air bell');
  for (const c of L.coins) if (L.cracks.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < k.half + 0.3 && Math.abs((c.x - k.x) * -k.dz + (c.z - k.z) * k.dx) < k.len) && !Number.isFinite(L.groundAt(c.x, c.z)) && c.y <= L.line.y + 0.5) errors.push(`${c.id}: over a crack`);
  // air, by the clock: from the line or a bell to the next, and from the last to the chest and back
  const air = DIVE.gear[L.tier].air * (1 - DIVE.air.reserve), stops = [0, ...L.bells.map((b) => b.at)];
  let worst = 0;
  for (let k = 0; k < stops.length; k++) {
    const last = k === stops.length - 1, t = stretchTime(L.route.slice(stops[k], last ? L.route.length : stops[k + 1] + 1), DIVE) * (last ? 2 : 1);
    worst = Math.max(worst, t / air);
    if (t > air + 1e-6) errors.push(`${k ? L.bells[k - 1].id : 'the line'} to ${last ? 'the chest and back' : L.bells[k].id}: ${t.toFixed(0)} s (a fill is ${air.toFixed(0)} s, less the reserve)`);
  }
  const length = L.route.reduce((a, n, i) => a + (i ? Math.hypot(n.x - L.route[i - 1].x, n.z - L.route[i - 1].z) : 0), 0);
  const stats = { pieces: L.pieces.length, coins: L.coins.length, bells: L.bells.length, ladders: L.ladders.length, vents: L.vents.length, currents: L.gusts.length,
    cracks: L.cracks.length, length: Math.round(length), air: +worst.toFixed(2), modules: L.modules.map((m) => m.type).join(', ') };
  return { ok: errors.length === 0, errors, stats };
}
