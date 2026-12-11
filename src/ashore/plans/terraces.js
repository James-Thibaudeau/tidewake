// The Terraces plan (Phase 18): old farm terraces up a hill. The hill stands
// at the island's middle in tiers, each a low dry-stone wall with a strip of
// field on top, the tiers stepped back away from where you land, so the
// fields are wide on your side and narrow behind. You climb the first, the
// tallest, from the meadow, and then go up tier by tier, walking along each
// field to the far end of it for the next flight, back and forth up the hill
// (near home every flight is steps; further out a wall or two is climbed by
// a ladder). The summit is the top tier. The chest's tree stands down on the
// meadow, or on a wide field. On an island about boulders, the second wall is
// about two metres tall and the first flight up it is a boulder pushed along
// the field to its foot (coast-boulders.js). Away from home an island may have
// both, its own first: the ladder up the wall before the boulder's, or after it (18.5c).
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { lerp } from '../../util.js';
import { NoRoom } from './coast.js';
import { inlandPlan, up, ringPoint, relax, INLAND_MODULES, ALL_BIOMES } from './inland.js';
import { boulderUp, STEP } from './coast-boulders.js';

// n: how many tiers (one more on a big island); rise: how tall each wall above the first is; ring: how wide a field is, on average; turn: how far round the hill each flight is from the last (rad)
const DIALS = { easy: { n: 3, rise: [1.7, 1.9], ring: 6.4, turn: 1.0 }, medium: { n: 4, rise: [2.1, 2.4], ring: 6, turn: 1.1 }, hard: { n: 4, rise: [2.3, 2.7], ring: 5.6, turn: 1.2 } };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier], ease = 1 - 0.25 * relax(C.attempt), ring = K.ring * ease;
  // (the wall a boulder is the step up: the second, or the third where the island's own move is a ladder, which is
  // then on the second, so that it is met first: 18.5c)
  const [p] = C.peaks(1), stepAt = !C.about('boulder') ? -1 : C.own('ladder') ? 2 : 1;
  if (!p) throw new NoRoom('no room for the hill');
  // uphill: away from where you land
  const ux = p.x - C.spawn.x, uz = p.z - C.spawn.z, ul = Math.hypot(ux, uz) || 1, aDown = Math.atan2(-uz / ul, -ux / ul);
  // (a meadow left round it for the chest's tree)
  // (a flat field on the first tier where a boulder is pushed along it)
  const first = C.addHill(p, Math.max(17, (p.deep - 6.5) * (0.74 + 0.16 * relax(C.attempt))), C.faceHeight() * 0.75, { look: 'terrace', wobble: 0.05, crown: stepAt === 1 ? 0 : 0.1 });
  if (first < 0) throw new NoRoom('no room for the hill');
  const tiers = [first], want = K.n + (size > 0.45 ? 1 : 0);
  while (tiers.length < want) {
    const P = T.hills[tiers[tiers.length - 1]];
    // (each tier stands back from the one below it: wide on the side you came from, narrow behind)
    const room = (x, z) => { const a = Math.atan2(z - P.z, x - P.x); return ring * (1 + 0.42 * Math.cos(a - aDown)); };
    const c = { x: P.x + (ux / ul) * ring * 0.42, z: P.z + (uz / ul) * ring * 0.42 };
    // (the second wall a boulder's step on an island about boulders)
    const rise = lerp(...(tiers.length === stepAt ? STEP.wall : K.rise), rng());
    const h = C.addHill(c, P.Rmax, rise, { on: tiers[tiers.length - 1], room, least: 3.6, look: 'terrace', wobble: 0.04, crown: tiers.length === stepAt - 1 ? 0 : tiers.length === want - 1 ? 0.2 : 0.1 });
    if (h < 0) break;
    tiers.push(h);
  }
  if (tiers.length < 3) throw new NoRoom('room for only ' + tiers.length + ' tiers');
  up(C, first, { parts: !easy && T.hills[first].top - 2 > 4.6 ? 2 : 1, vent: true });
  C.lantern();
  // back and forth: each flight on the other side of the hill's front from the last; one wall by a ladder further out
  let ladderAt = easy ? -1 : 1 + Math.floor(rng() * (tiers.length - 1));
  // (on an island with both, the ladder's wall is not the boulder's: before it where the ladder is the island's own, after it otherwise)
  if (stepAt === 2) ladderAt = 1;
  else if (stepAt === 1 && ladderAt === 1) ladderAt = 2;
  for (let i = 1; i < tiers.length; i++) {
    const side = i % 2 ? 1 : -1;
    let walked = null;
    for (const t of [K.turn, K.turn * 0.7, K.turn * 1.3, K.turn * 0.4]) {
      const at = ringPoint(C, tiers[i], aDown + side * C.dir * t);
      if (at && T.path(C.pos, at, { on: C.on, blocked: C.blocked })) { C.walkTo(at); walked = C.walked; break; }
    }
    const pushed = i === stepAt && C.has('boulder') && boulderUp(C, tiers[i], { keep: walked });
    if (i === stepAt && !pushed && C.own('boulder')) throw new NoRoom('no room for the boulder');
    if (!pushed) up(C, tiers[i], { parts: 1, wall: i === tiers.length - 1 ? 'mesa' : 'cliff', ladder: i === ladderAt, keep: walked });
    if (i === tiers.length >> 1) C.lantern();
  }
  C.summit();
  C.chest([...C.spare(), ...C.onTop(first)]);
  C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** The Terraces plan (plans.js). */
export const TERRACES = { name: 'terraces', lv: 4, can: ['ladder', 'boulder'], more: { ladder: ['boulder'], boulder: ['ladder'] }, kinds: ['round', 'kidney', 'teardrop', 'lobed'], biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES,
  layout: inlandPlan({ salt: 0x7e2a, kinds: ['round', 'kidney', 'teardrop', 'lobed'], deep: 30 }, build) };
