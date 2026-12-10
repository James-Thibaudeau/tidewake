// The test tank (Phase 23.2): a dive site with one of everything, laid out by
// dive-layout.js's own legs so it plays by every rule a real site does. Nothing
// in the game leads here: tidewake.debug.dive() does. From the anchor line: a
// lane of sand, coral heads to hop (one of dead coral that gives way), a crack
// too deep for the hose, a bubble column up onto the reef top, a kelp stalk up
// a shelf with a current across the hops beyond it, and a wreck broken in two
// (up her anchor chain, down the hatch, through the hold, across to her stern,
// where the chest is). Air bells are laid by the clock, as on any site.
//
// Also where debug.dive() can stand you on any site (spotsOf): by a bell, a
// bubble column, a stalk or a chain, before a current or a crack, at the
// chest, at the hose's edge, or back at the anchor line.
// Pure: no three.js and no DOM, so tools/check.mjs lays it out and walks it.
import { DIVE } from '../config.js';
import { seedOf, tierFor } from '../dive-rules.js';
import { clamp } from '../util.js';
import { layoutSite } from './dive-layout.js';
import { ladderFrame, ladderGrip } from './ladders.js';

/** The tank as a site: a reef further out (crumbling coral), on the first gear, 10 m down. */
export const TANK = {
  id: 'tank', kind: 'reef', band: 'medium', diff: 0.5, tier: 1, depth: 10, seed: seedOf('tank'),
  way: ['lane', 'heads', 'crack', 'lane', 'column', 'lane', 'stalk+current', 'lane', 'hull'],
};

/** Lay out the tank (the same every time). */
export const layoutTank = () => layoutSite(TANK);

/**
 * A made-up site of `kind` for the debug tank's other rooms: as far out as
 * `band` says ('easy' | 'medium' | 'hard'), deep in its kind's range by that.
 */
export function madeSite(kind, band = 'medium') {
  const R = DIVE.kinds[kind], diff = { easy: 0.15, medium: 0.5, hard: 0.9 }[band] ?? 0.5;
  const depth = Math.round((R.depth[0] + (R.depth[1] - R.depth[0]) * diff) * 10) / 10;
  const tier = clamp(tierFor(depth), R.tier[0], R.tier[1]), id = `tank-${kind}-${band}`;
  return { id, kind, band, diff, tier, depth, seed: seedOf(id) };
}

/** A spot a step back from route node n towards the node before it (or the line), facing n. */
function before(L, i, back = 1.2) {
  const n = L.route[i], m = L.route[i - 1] || L.line, d = Math.hypot(n.x - m.x, n.z - m.z) || 1;
  const k = Math.min(back, d * 0.8) / d, x = n.x + (m.x - n.x) * k, z = n.z + (m.z - n.z) * k;
  return { x, y: Math.max(m.y, L.groundAt(x, z)), z, yaw: Math.atan2(n.x - m.x, n.z - m.z) };
}

/**
 * Where debug.dive() can stand you on site L: { name: { x, y, z, yaw } } for
 * whichever it has of bell, column, stalk, chain, current, crack, chest, edge
 * and line. `edge` is on the sand 2 m inside the hose's reach (of `reach`, the
 * gear worn), facing out, on the side away from the way.
 */
export function spotsOf(L, reach = L.hose.reach) {
  const S = {}, R = L.route;
  S.line = { ...L.spawn };
  if (L.bells[0]) { const b = L.bells[0]; S.bell = { x: b.x, y: b.y, z: b.z, yaw: 0 }; }
  const vent = R.findIndex((n) => n.piece?.kind === 'vent');
  if (vent > 0) S.column = before(L, vent, 1.4);
  for (const l of L.ladders) {
    const f = ladderFrame(l), g = ladderGrip(l, 0, DIVE);
    S[l.look === 'chain' ? 'chain' : 'stalk'] ??= { x: g.x + f.nx * 0.6, y: l.y0, z: g.z + f.nz * 0.6, yaw: f.yaw };
  }
  const cur = R.findIndex((n) => n.current);
  if (cur > 1) { const n = R[cur - 2]; S.current = { x: n.x, y: n.y, z: n.z, yaw: Math.atan2(R[cur].x - n.x, R[cur].z - n.z) }; }
  const crack = R.findIndex((n) => n.crack);
  if (crack > 0) S.crack = before(L, crack, 2.4);
  if (L.chest) S.chest = before(L, R.length - 1, 1.5);
  // the hose's edge: out on the sand, on the side away from where the way goes
  let mx = 0, mz = 0;
  for (const n of R) { mx += n.x; mz += n.z; }
  const away = Math.atan2(-mz, -mx);
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, Math.PI]) {
    const a = away + turn, x = Math.cos(a) * (reach - 2), z = Math.sin(a) * (reach - 2), y = L.groundAt(x, z);
    if (!Number.isFinite(y) || L.colliders.some((c) => near(c, x, z))) continue;
    S.edge = { x, y, z, yaw: Math.atan2(x, z) };
    break;
  }
  return S;
}

/** Is collider c within 3 m of (x, z) in plan? */
function near(c, x, z) {
  const cx = c.type === 'cyl' ? c.x : c.type === 'obox' ? c.c[0] : (c.min[0] + c.max[0]) / 2;
  const cz = c.type === 'cyl' ? c.z : c.type === 'obox' ? c.c[2] : (c.min[2] + c.max[2]) / 2;
  const r = c.type === 'cyl' ? c.r : c.type === 'obox' ? Math.hypot(c.h[0], c.h[2]) : Math.hypot(c.max[0] - c.min[0], c.max[2] - c.min[2]) / 2;
  return Math.hypot(cx - x, cz - z) < r + 3;
}
