// The Ring plan (Phase 18): an atoll, walked round its reef to a stack of
// rock standing in the lagoon. You land on the outer shore, walk round the
// ring (away from the pass through it), and cross the still water of the
// lagoon to the stack (a footbridge near home; stepping stones, planks, tide
// pools or ice floes further out; on an island about boulders, a boulder
// bridge between two quays, where the lagoon is narrow enough for one:
// coast-boulders.js); a staircase winds up the stack to the summit. The chest's tree and the second pile of gold are round the ring
// the other way. The stack is land of the plan's own: at sea the lagoon is
// open water.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { clamp } from '../../util.js';
import { coastPlan, NoRoom } from './coast.js';
import { cross, bank } from './coast-links.js';
import { boulderOver, crownStep } from './coast-boulders.js';
import { GROUND } from './coast-ground.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'cross:bridge', 'cross:ropeBridge', 'cross:stones', 'cross:pools', 'cross:log', 'cross:planks', 'cross:stacks', 'cross:floes', 'vine', 'boulder'];
// rise: how much taller the stack is than a first rock face; arc: how far round the ring you walk before you cross (radians)
const DIALS = { easy: { rise: 1.3, arc: 1.5 }, medium: { rise: 1.7, arc: 1.9 }, hard: { rise: 2, arc: 2.2 } };
/** The stack's own land in the lagoon: [{ x, z, r }] (and the lagoon's middle and radius, in the level). */
const lagoon = (I, toLevel, k) => { const c = toLevel(I.form.x, I.form.z), rl = I.form.r * k; return { ...c, rl, r: clamp(rl * 0.46, 10.5, 14) }; };

function build(C) {
  const { T, I, tier, k, toLevel, dir } = C, K = DIALS[tier], G = lagoon(I, toLevel, k);
  // (flat on top where a boulder may come after the island's vines: its groove is up there)
  const after = C.about('boulder') && !C.own('boulder');
  const hill = C.addHill(G, 9.5, 1, { room: 5.2, least: 3.6, ...(after && { crown: 0 }) });
  if (hill < 0) throw new NoRoom('no room for the stack');
  const H = T.hills[hill];
  H.top = H.foot + Math.min(C.faceHeight() * K.rise, 1.12 * (H.Rmin + 1.7));
  C.B.colliders.push(...T.hillWalls(H));
  C.calm = { x: G.x, z: G.z, r: G.rl * 0.9 };
  // round the ring to where you cross: the ring's inner shore at a bearing from the lagoon's middle
  const a0 = Math.atan2(C.spawn.z - G.z, C.spawn.x - G.x);
  /** How far out from the lagoon's middle the ring's inner shore is, `arc` round from where you landed. */
  const reach = (arc) => {
    const a = a0 + arc, c = Math.cos(a), s = Math.sin(a);
    let r = G.r;
    while (r < T.E * 1.4 && T.d(G.x + c * r, G.z + s * r) > -0.6) r += 0.5; // (off the stack's own shore)
    while (r < T.E * 1.4 && T.d(G.x + c * r, G.z + s * r) < GROUND.shore + 0.6) r += 0.5; // (…and onto the ring's)
    return r;
  };
  // (on an island about vines or boulders, the shortest crossings first: either fits only so wide a stretch of the lagoon)
  const arcs = [K.arc, K.arc - 0.5, K.arc + 0.5, 1, 0.5].flatMap((a) => [a * dir, -a * dir]);
  if (C.has('vine') || C.has('boulder')) arcs.sort((p, q) => reach(p) - reach(q));
  for (const arc of arcs) {
    const a = a0 + arc, c = Math.cos(a), s = Math.sin(a), r = reach(arc);
    const q = { x: G.x + c * r, z: G.z + s * r }, near = { x: G.x + c * (H.Rf(a) + 3), z: G.z + s * (H.Rf(a) + 3) };
    if (r >= T.E * 1.4 || r - G.r > 26 || !T.path(C.pos, q, { blocked: C.blocked })) continue;
    // (on an island about boulders, only where the bridge fits)
    if (C.has('boulder') && !boulderOver(C, bank(T, q, near), bank(T, near, q), { dry: true })) continue;
    C.walkTo(q);
    // (on an island about boulders the lantern comes after the bridge, clear of its quays)
    if (!C.has('boulder')) C.lantern();
    cross(C, near, q);
    C.lantern();
    C.climb(hill, { parts: 2, wall: 'mesa', lantern: true });
    // (away from home, after an island's vines: a low crown on the stack and a boulder pushed to its foot, where the top has room)
    if (after && C.has('boulder')) crownStep(C, hill);
    C.summit();
    C.chest(C.spare());
    C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
    return;
  }
  throw new NoRoom('no way round the ring to a crossing');
}

/** The Ring plan (plans.js). */
export const RING = { name: 'ring', lv: 2, can: ['vine', 'boulder'], more: { vine: ['boulder'] }, kinds: ['ring'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0x9a70, kinds: ['ring'], deep: 15, extra: (I, toLevel, k) => [lagoon(I, toLevel, k)],
    // (never on the stack, or anywhere in the lagoon: a ship lying off the pass sees the stack through it)
    landOff: (C, S) => { const G = lagoon(C.I, C.toLevel, C.k); return Math.hypot(S.x - G.x, S.z - G.z) < G.rl; } }, build) };
