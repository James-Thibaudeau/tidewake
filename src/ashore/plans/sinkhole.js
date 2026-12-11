// The Sinkhole plan (Phase 18): a ring of tableland round a hole in the
// island's middle, with a pool at the bottom. You climb the ring's outer face
// from the beach (on a volcano further out a steam vent throws you up), cross
// its top to the hole's edge on your side, and go down the hole's wall by
// ledges on it to the floor. Across the pool, a crag stands up out of the
// floor against the far wall, higher than the ring: its face is sheer
// everywhere but on the floor of the hole, so the way up it is from there (a
// ladder further out, a staircase near home), and its top is the summit,
// looking down into the hole. The chest's tree stands on the ring or down on
// the island. On an island about vines or boulders (18.5c) the pool is the way:
// you swing over it by vines from a jetty on each bank (coast-vines.js), or
// push a boulder off a quay into it and hop over (coast-boulders.js), to the
// crag's foot. The cave through to the hole, and a vent out of it, are not built.
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { lerp, TAU } from '../../util.js';
import { formSdf } from '../../island-forms.js';
import { NoRoom } from './coast.js';
import { vinesOver } from './coast-vines.js';
import { boulderOver } from './coast-boulders.js';
import { descend } from './coast-down.js';
import { GROUND } from './coast-ground.js';
import { inlandPlan, up, relax, INLAND_MODULES, ALL_BIOMES } from './inland.js';

const KINDS = ['round', 'lobed'];
// crag: how much higher the crag is than the ring, and R how wide
const DIALS = { easy: { crag: 1.4, R: 8 }, medium: { crag: 2.2, R: 7.5 }, hard: { crag: 2.8, R: 7 } };
// The hole: how wide it is, middle to wall (m, 5 more on the biggest island), the pool's radius (2 more), and how far the
// crag's foot stands back from the water
const HOLE = { r: 17, pool: 3.4, apron: 4.8 };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier], S = C.T.cuts[0];
  const c = { x: S.x, z: S.z }, hole = S.hole, ease = 1 - 0.3 * relax(C.attempt);
  const ring = C.addHill(c, 60, C.faceHeight() * (easy ? 0.5 : 0.6), { hole, least: 7 - 2 * relax(C.attempt), wobble: 0.04 });
  if (ring < 0) throw new NoRoom('no room for the ring round the hole');
  const P = T.hills[ring];
  // the crag: on the floor against the hole's wall across from where you land, standing over the ring
  // (round the far side and in or out a little till one fits)
  const aFar = Math.atan2(c.z - C.spawn.z, c.x - C.spawn.x) + (rng() - 0.5) * 0.8, cragTop = P.top - GROUND.plainHi + K.crag + (easy ? 0 : rng() * 0.6);
  const room = (x, z) => (Math.hypot(x - c.x, z - c.z) < hole + 4 ? HOLE.apron * ease : GROUND.room);
  let crag = -1;
  for (const da of [0, 0.35, -0.35, 0.7, -0.7]) for (const f of [0.45, 0.3, 0.6]) {
    if (crag >= 0) break;
    const R = (K.R + size * 1.5) * ease, a = aFar + da, at = { x: c.x + Math.cos(a) * (P.Rhf(a) - R * f), z: c.z + Math.sin(a) * (P.Rhf(a) - R * f) };
    crag = C.addHill(at, R, cragTop, { room, over: [ring], least: 4 - 0.8 * relax(C.attempt), wobble: 0.05 });
  }
  if (crag < 0) throw new NoRoom('no room for the crag');
  C.calm = { x: c.x, z: c.z, r: S.r + 4 };
  // up the ring from the beach, across it, and down into the hole on your side
  up(C, ring, { parts: !easy && P.top - 2 > 4.6 ? 2 : 1, vent: true });
  C.lantern();
  const aNear = Math.atan2(C.pos.z - c.z, C.pos.x - c.x);
  descend(C, ring, { at: aNear, inner: true, parts: 1, wall: 'mesa' });
  C.lantern();
  // over the pool by the island's vines or its boulder (18.5c), or round it; to the crag, and up it
  const over = overPool(C, c, S.r, T.hills[crag]);
  if (!over && (C.own('vine') || C.own('boulder'))) throw new NoRoom('no way over the pool by the island\'s own move');
  if (over) C.lantern();
  up(C, crag, { parts: easy ? 2 : 1, wall: 'cliff', ladder: true });
  C.summit();
  C.chest([...C.spare(), ...ringTop(C, ring), ...pond(C, c, S.r + 1)]);
  C.cache([...pond(C, c, S.r), C.farEnd(4), ...C.spare(6).slice(2)]);
}

/**
 * Over the pool in the hole towards the crag `H`, from the bank across from it: by vines from a jetty on each bank on
 * an island that may lay them now, or by a boulder bridge between two quays. Tries a few lines across the water;
 * false where neither fits (then you walk round).
 */
function overPool(C, c, r, H) {
  if (!C.has('vine') && !C.has('boulder')) return false;
  const a0 = Math.atan2(H.z - c.z, H.x - c.x);
  // (to one side of the crag or the other: its foot is kept clear for the way up it)
  for (const da of [0.95, -0.95, 1.25, -1.25, 0.65, -0.65, 1.55, -1.55]) {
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
  return [{ x: best.x, z: best.z, r: (lerp(HOLE.pool, HOLE.pool + 1.5, rng()) + size * 2) * ease, hole: (HOLE.r + size * 5) * ease }];
}

/** The Sinkhole plan (plans.js). */
export const SINKHOLE = { name: 'sinkhole', lv: 4, can: ['ladder'], too: ['vine', 'boulder'], more: { vine: ['ladder'], boulder: ['ladder'] }, kinds: KINDS, biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES,
  layout: inlandPlan({ salt: 0x51c4, kinds: KINDS, deep: 36, cuts }, build) };
