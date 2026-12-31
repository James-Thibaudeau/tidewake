// The Sinkhole plan (Phase 18): a ring of tableland round a hole in the
// island's middle, with a pool at the bottom. The ring's outer face is too
// high to climb: the way in is a cave through it, from the beach side to the
// floor of the hole (coast-caves.js). Out of the hole again a steam vent
// throws you up its wall onto the ring; an island about ladders has a ladder
// there. A crag stands half on the ring and half out over the hole, and its
// top, up a staircase (or a ladder) from the ring, is the summit, looking down
// into the hole. Near home, and where there is no steam, there is no way up the
// wall: the crag is climbed from the floor of the hole, where its foot is. The
// chest's tree stands on the ring or down on the island. On an island about
// vines or boulders (18.5c) the pool is the way: you swing over it by vines
// from a jetty on each bank (coast-vines.js), or push a boulder off a quay into
// it and hop over (coast-boulders.js).
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { clamp, lerp, TAU } from '../../util.js';
import { formSdf } from '../../island-forms.js';
import { NoRoom } from './coast.js';
import { vinesOver } from './coast-vines.js';
import { boulderOver } from './coast-boulders.js';
import { ventUp } from './coast-down.js';
import { ladderUp } from './coast-links.js';
import { caveThrough } from './coast-caves.js';
import { GROUND } from './coast-ground.js';
import { inlandPlan, up, relax, INLAND_MODULES, ALL_BIOMES } from './inland.js';

const KINDS = ['round', 'lobed'];
// crag: how much higher the crag is than the ring where it is climbed from the ring (m), low: …where it is climbed from
// the floor of the hole, and R how wide
const DIALS = { easy: { crag: 1.4, low: 1.4, R: 8 }, medium: { crag: 3.6, low: 2.2, R: 7.5 }, hard: { crag: 4.4, low: 2.8, R: 7 } };
// How high the ring stands over the ground (m): room under it for a cave, and no higher than a vent throws you
const RING = [4.1, 5.2];
// The hole: how wide it is, middle to wall (m, 5 more on the biggest island), the pool's radius (2 more), the least it may
// be for a boulder bridge, how far the crag's foot stands back from the water, and how much wider the hole is tried
const HOLE = { r: 17, pool: 3.4, bridge: 4.9, apron: 4.8, wide: [1.22, 1.08, 0.96] };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier], S = C.T.cuts[0];
  const c = { x: S.x, z: S.z }, hole = S.hole, ease = 1 - 0.3 * relax(C.attempt);
  const ring = C.addHill(c, 60, lerp(clamp(C.faceHeight() * 0.7, ...RING), RING[0], relax(C.attempt)), { hole, least: 7 - 3.4 * relax(C.attempt), wobble: 0.04 });
  if (ring < 0) throw new NoRoom('no room for the ring round the hole');
  const P = T.hills[ring];
  // how you get out of the hole: up its wall by a ladder or thrown by a vent, or not at all (then the crag's foot is in it)
  const out = easy ? null : C.own('ladder') ? 'ladder' : C.biome === 'volcanic' ? 'vent' : null;
  // the crag: across from where you land, half on the ring and half over the hole (round the far side and in or out a little till one fits)
  const aFar = Math.atan2(c.z - C.spawn.z, c.x - C.spawn.x) + (rng() - 0.5) * 0.8, cragTop = P.top - GROUND.plainHi + (out ? K.crag : K.low * (1 - 0.4 * relax(C.attempt))) + (easy ? 0 : rng() * 0.6);
  const room = (x, z) => {
    const r = Math.hypot(x - c.x, z - c.z), a = Math.atan2(z - c.z, x - c.x);
    if (r < hole + 4) return HOLE.apron * ease;
    // (climbed from the ring: with room on it to walk round behind)
    return out && P.Rf(a) - r < 4.6 ? 99 : GROUND.room;
  };
  let crag = -1;
  for (const da of [0, 0.35, -0.35, 0.7, -0.7]) for (const f of out ? [0.25, 0.1, 0.4] : [0.45, 0.3, 0.6, 0.75, 0.9]) {
    if (crag >= 0) break;
    const R = (K.R + size * 1.5) * ease, a = aFar + da, at = { x: c.x + Math.cos(a) * (P.Rhf(a) - R * f), z: c.z + Math.sin(a) * (P.Rhf(a) - R * f) };
    crag = C.addHill(at, R, cragTop, { room, over: [ring], least: 4 - 0.8 * relax(C.attempt), wobble: 0.05 });
  }
  if (crag < 0) throw new NoRoom('no room for the crag');
  const G = T.hills[crag], aCrag = Math.atan2(G.z - c.z, G.x - c.x);
  if (out) G.on = ring; // (from here on it is a hill on the ring)
  C.calm = { x: c.x, z: c.z, r: S.r + 4 };
  // in through the ring by the cave
  caveThrough(C, ring);
  // over the pool by the island's vines or its boulder (18.5c), or round it
  const over = overPool(C, c, S.r, out ? Math.atan2(c.z - C.pos.z, c.x - C.pos.x) : aCrag, out ? [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.5, -1.5] : [0.95, -0.95, 1.25, -1.25, 0.65, -0.65, 1.55, -1.55]);
  if (!over && (C.own('vine') || C.own('boulder'))) throw new NoRoom('no way over the pool by the island\'s own move');
  if (over || !out) C.lantern();
  // out of the hole, a little way round from the crag (on the side you are nearer to), and up the crag; or up the crag from the floor
  if (out) {
    const side = Math.sin(Math.atan2(C.pos.z - c.z, C.pos.x - c.x) - aCrag) < 0 ? -1 : 1;
    const at = [1.1, 1.35, 0.9, 1.6, 1.9].flatMap((o) => [aCrag + side * o, aCrag - side * o]);
    if (out === 'ladder') ladderOut(C, ring, at);
    else if (!ventUp(C, ring, { inner: true, at })) throw new NoRoom('nowhere for the vent');
    C.lantern();
  }
  // (in two flights near home, or where it is high; in one after a few tries, which needs less wall)
  up(C, crag, { parts: (easy && C.attempt < 3) || (out && G.top - P.top > 4.5) ? 2 : 1, wall: 'cliff', ladder: out !== 'ladder' });
  C.summit();
  C.chest([...C.spare(), ...ringTop(C, ring), ...pond(C, c, S.r + 1)]);
  C.cache([...pond(C, c, S.r), C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** Up the wall of the hole in ring `h` by a ladder, at the first of the bearings `at` that has room for one. */
function ladderOut(C, h, at) {
  for (const a of at) {
    try { return ladderUp(C, h, { at: a, inner: true }); } catch (e) { if (!(e instanceof NoRoom)) throw e; }
  }
  throw new NoRoom('nowhere for the ladder out of the hole');
}

/**
 * Over the pool in the hole: by vines from a jetty on each bank on an island that may lay them now, or by a boulder
 * bridge between two quays. Tries a few lines across the water, each `turns` (rad) round from the way `a0`: straight
 * on from the cave's mouth, or to one side of the crag or the other where its foot must be kept clear for the way up
 * it. False where neither fits (then you walk round).
 */
function overPool(C, c, r, a0, turns) {
  if (!C.has('vine') && !C.has('boulder')) return false;
  for (const da of turns) {
    const ux = Math.cos(a0 + da), uz = Math.sin(a0 + da);
    const po = { x: c.x - ux * (r + 2), z: c.z - uz * (r + 2) }, pi = { x: c.x + ux * (r + 2), z: c.z + uz * (r + 2) };
    if (!C.T.path(C.pos, po, { on: C.on, blocked: C.blocked })) continue;
    if (C.has('vine') && vinesOver(C, po, pi)) return true;
    if (C.has('boulder') && !C.boulders.length && boulderOver(C, po, pi)) return true;
  }
  return false;
}

/** Places on the ring's top, halfway between the hole's edge and the outer one. */
function ringTop(C, h) {
  const H = C.T.hills[h], out = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2, r = (H.Rhf(a) + H.Rf(a)) / 2; out.push({ x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r }); }
  return out;
}

/** Places round the pool, on the floor of the hole. */
function pond(C, c, r) {
  const out = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; out.push({ x: c.x + Math.cos(a) * (r + 4), z: c.z + Math.sin(a) * (r + 4) }); }
  return out;
}

/** The pool at the bottom of the hole, at the island's deepest point (level metres): { x, z, r, hole }. */
function cuts(I, toLevel, k, rng, opts) {
  let best = { x: 0, z: 0, d: -Infinity };
  for (let x = -I.r * k; x <= I.r * k; x += 3) for (let z = -I.r * k; z <= I.r * k; z += 3) {
    const d = -formSdf(I, I.x + x / k, I.z + z / k) * k - Math.hypot(x, z) * 0.15;
    if (d > best.d) best = { x, z, d };
  }
  const size = Math.min(1, Math.max(0, ((I.r || 100) - 45) / 210));
  // (smaller, and the pool too, try by try on an island with too little room)
  const ease = 1 - 0.3 * relax(opts.attempt);
  // (or the hole wider, every other try after the third: a crag climbed from its floor needs a long wall in it)
  const wide = opts.attempt > 2 && opts.attempt % 2 ? HOLE.wide[(opts.attempt >> 1) % 3] : ease;
  // (never so small on an island about boulders that a quay reaches over the deep water: coast-boulders.js)
  const pool = (lerp(HOLE.pool, HOLE.pool + 1.5, rng()) + size * 2) * ease;
  return [{ x: best.x, z: best.z, r: opts.moves?.[0] === 'boulder' ? Math.max(pool, HOLE.bridge) : pool, hole: (HOLE.r + size * 5) * wide }];
}

/** The Sinkhole plan (plans.js). */
export const SINKHOLE = { name: 'sinkhole', lv: 11, can: ['ladder'], too: ['vine', 'boulder'], more: { vine: ['ladder'], boulder: ['ladder'] }, kinds: KINDS, biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES,
  layout: inlandPlan({ salt: 0x51c4, kinds: KINDS, deep: 36, cuts }, build) };
