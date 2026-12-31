// What the plans for round islands share (Phase 18.3: Gorge, Tower, Falls,
// Sinkhole, Terraces): they are laid on the island's own coast as the plans
// that follow a coast are (coast.js), with a few steps of their own: the way
// up a face chosen by the tier and the biome (up: a staircase near home, a
// ladder or a steam vent further out), the place halfway along a ring of
// ground between two faces (ringPoint), and the battlements round a tower's
// top (merlons). What these plans add to be drawn (merlons, pools, falls) goes
// on `C.inland`, and coast-art.js draws it.
// Pure data (no three.js).
import { TAU, mulberry32, clamp } from '../../util.js';
import { ASHORE } from '../../config.js';
import { obox } from '../shapes.js';
import { STAIRS } from '../stairs.js';
import { coastPlan, NoRoom } from './coast.js';
import { ladderUp } from './coast-links.js';
import { ventUp } from './coast-down.js';

const D = ASHORE.design;

// Every kind of module these plans lay (layout.modules[].type).
export const INLAND_MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'vent', 'ladder', 'cave', 'swim',
  'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'branch:lookoutBasalt',
  'cross:bridge', 'cross:ropeBridge', 'cross:stones', 'cross:pools', 'cross:log', 'cross:planks', 'cross:stacks', 'cross:floes', 'vine', 'boulder'];
// Every landable biome: a plan for round islands works on each, a volcano's own ground and styles included.
export const ALL_BIOMES = ['temperate', 'rocky', 'tropical', 'volcanic', 'cold'];

/**
 * A plan for round islands from its spec and `build(C)` (coastPlan's). The
 * landing's bearing is settled before the ground is laid (a plan may lay its
 * water by it: a gorge runs across the way you came), from the island's seed
 * where nobody gives one.
 */
export function inlandPlan(spec, build) {
  const inner = coastPlan({ ...spec, volcanic: true, snug: true }, (C) => { C.inland = { merlons: [], pools: [], falls: [] }; build(C); });
  return Object.assign((I, opts = {}) => inner(I, Number.isFinite(opts.landingAngle) ? opts : { ...opts, landingAngle: mulberry32(((I.seed | 0) * 97 + spec.salt) >>> 0)() * TAU }), { spec: inner.spec });
}

/** How far a plan for round islands eases off its sizes by this attempt (0 at first, 1 by the tenth): an island too small for the first try fits a later one. */
export const relax = (attempt) => Math.min(attempt | 0, 10) / 10;

/**
 * Up hill `h`'s face from where you stand: near home by a staircase (in
 * `parts` stretches); further out by a ladder where the face is one a ladder
 * fits (`ladder`, on an island about ladders: C.has), or on a volcano by a steam vent where one throw reaches
 * the top (`vent`); otherwise a staircase, clear of the way in `keep` ([[x, z]]);
 * `crumble`: a staircase whose every other step gives way (C.climb).
 * Returns how: 'stair' | 'ladder' | 'vent'.
 */
export function up(C, h, { parts = 1, wall = 'cliff', ladder = false, vent = false, avoid = [], lantern = false, keep = null, crumble = false } = {}) {
  const H = C.T.hills[h], tall = H.top - (H.on >= 0 ? C.T.hills[H.on].top : C.T.groundAt(C.pos.x, C.pos.z));
  if (C.tier !== 'easy') {
    if (vent && C.biome === 'volcanic' && tall < D.launchUp - 0.4 && ventUp(C, h)) return 'vent';
    if (ladder && C.has('ladder') && tall > D.ladderMin + 0.2 && tall < D.ladder - 0.3) {
      try { ladderUp(C, h); return 'ladder'; } catch (e) { if (!(e instanceof NoRoom)) throw e; }
    }
  }
  C.climb(h, { parts, wall, avoid, lantern, keep, crumble });
  return 'stair';
}

/**
 * A point on the ground between hill `h`'s foot and the edge of what it
 * stands on (or the shore), at bearing `a` from h's middle: halfway across,
 * or null where there is no room to stand.
 */
export function ringPoint(C, h, a) {
  const { T } = C, H = T.hills[h], c = Math.cos(a), s = Math.sin(a), on = H.on;
  const from = H.Rf(a) + 0.8;
  let r = from;
  while (r < from + 30) {
    const x = H.x + c * r, z = H.z + s * r;
    if (T.levelAt(x, z) !== on || (on < 0 && T.d(x, z) < 2.4)) break;
    r += 0.25;
  }
  const mid = (from + r) / 2, p = { x: H.x + c * mid, z: H.z + s * mid };
  return r - from > 2.6 && T.walkable(p.x, p.z, on) && !C.blocked(p.x, p.z) ? p : null;
}

/**
 * Battlements round the top of tower `h`: a merlon every so often along its
 * edge, solid, and none within `gap` m of the bearings in `open` (where you
 * come up onto it).
 */
export function merlons(C, h, open, gap = 2.2) {
  const { T, B } = C, H = T.hills[h], W = T.W, n = Math.max(8, Math.round((TAU * H.Rmin) / 1.25));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = H.Rf(a) - W - 0.28;
    if (open.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * r < gap)) continue;
    const x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r, rot = -a - Math.PI / 2;
    const m = { x, y: H.top, z, rot, hx: 0.32, hy: 0.36, hz: 0.24 };
    C.inland.merlons.push(m);
    B.colliders.push(obox(x, H.top + m.hy, z, m.hx, m.hy, m.hz, rot, 'stone'));
  }
}

/** A stream laid as a water cut ({ pts, w }: coast-ground.js) with dist(x, z) (m from its water) and nearest(x, z) (the point on its line). */
export function streamOf(X) {
  const near = (x, z) => {
    let best = null;
    for (let i = 1; i < X.pts.length; i++) {
      const [ax, az] = X.pts[i - 1], [bx, bz] = X.pts[i], ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz || 1;
      const t = clamp(((x - ax) * ux + (z - az) * uz) / L2, 0, 1), px = ax + ux * t, pz = az + uz * t, d = Math.hypot(x - px, z - pz);
      if (!best || d < best.d) best = { x: px, z: pz, d, i };
    }
    return best;
  };
  return { ...X, dist: (x, z) => near(x, z).d - X.w, nearest: near };
}

/** How far (x, z) is from the segment a→b. */
export function segDist(x, z, a, b) {
  const ux = b.x - a.x, uz = b.z - a.z, L2 = ux * ux + uz * uz || 1, t = clamp(((x - a.x) * ux + (z - a.z) * uz) / L2, 0, 1);
  return Math.hypot(x - a.x - ux * t, z - a.z - uz * t);
}
