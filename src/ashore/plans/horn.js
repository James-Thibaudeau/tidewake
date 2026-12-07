// The Horn plan (Phase 18): out along the arm of a crescent, a hook or a
// teardrop to a lookout at its tip. You land on the island's broad end and
// walk the length of the arm on the ground, the shore closing in on both
// sides; near the tip you climb a first knoll (by a ladder on an island about
// ladders), cross to the last one, higher
// and further out (a railed bridge near home; tree tops or stacks further
// out), and the lookout on it is the summit, over the bay. The chest's tree
// stands back on the broad end, off the way.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { coastPlan, NoRoom } from './coast.js';
import { span, bearing, climbOrLadder } from './coast-links.js';
import { GROUND } from './coast-ground.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'span:bridge', 'span:ropeBridge', 'span:trees', 'span:stacks', 'span:palms', 'span:pines', 'span:plank', 'ladder'];
// R: the widest a knoll may be; up: how much higher the lookout's knoll is than the first; look: how tall the lookout on it is
const DIALS = { easy: { R: 12, up: 0, look: 3 }, medium: { R: 11.5, up: 1.8, look: 4 }, hard: { R: 11, up: 2.6, look: 5 } };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier];
  const H1 = C.faceHeight() * 0.9;
  const sites = C.sites(6, 0.14), roomy = sites.filter((s) => s.deep >= GROUND.room + 4.6);
  if (!roomy.length) throw new NoRoom('no room for a knoll');
  // the lookout's knoll as far out as there is room for one, and the first knoll the next place back
  const tip = roomy[roomy.length - 1], back = roomy.length > 1 ? roomy[roomy.length - 2] : null;
  // …about 26 m back towards the island's broad end, wherever the land is widest
  let before = null;
  if (back) for (let x = -T.E; x <= T.E; x += 2) for (let z = -T.E; z <= T.E; z += 2) {
    const far = Math.hypot(x - tip.x, z - tip.z), deep = T.d(x, z);
    if (far < 22 || far > 31 || deep < GROUND.room + 4.6 || Math.hypot(x - back.x, z - back.z) > Math.hypot(tip.x - back.x, tip.z - back.z)) continue;
    if (!before || deep > before.deep) before = { x, z, deep };
  }
  const gap = before ? Math.hypot(tip.x - before.x, tip.z - before.z) : 0;
  const R1 = Math.min(K.R, (gap - 8) * 0.48), R2 = before ? Math.min(K.R + 2.5, (gap - 8) * 0.52) : K.R + 2.5;
  const first = before ? C.addHill(before, R1, H1) : -1;
  // (the lookout's knoll no higher over the first than the hops between them can climb)
  const up = first >= 0 ? Math.min(K.up + rng() * 0.6 * (easy ? 0 : 1), Math.max(0, gap - R1 - R2) * 0.19) : 0;
  const last = C.addHill(tip, R2, H1 + up);
  if (last < 0) throw new NoRoom('no room for the lookout');
  // the walk out along the arm, by way of the places before the knolls
  const near = before || tip, off = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
  const way = sites.filter((s) => T.walkable(s.x, s.z, -1) && off(s, near) > K.R + 6 && off(s, tip) > off(s, near));
  if (way.length) { C.walkTo(way[way.length >> 1]); C.lantern(); }
  const tall = !easy && H1 > 4.6;
  if (first >= 0) {
    climbOrLadder(C, first, { parts: tall ? 2 : 1, avoid: [bearing(C, first, last)] });
    C.lantern();
    span(C, last);
  } else climbOrLadder(C, last, { parts: tall ? 2 : 1 });
  C.lantern();
  C.crown(last, K.look + size * 1.5, { parts: 1 });
  C.summit();
  C.chest([...C.spare(), ...(first >= 0 ? C.onTop(first) : [])]);
  C.cache([C.farEnd(4), ...C.spare(6).slice(3)]);
}

/** The Horn plan (plans.js). */
export const HORN = { name: 'horn', lv: 2, can: ['ladder'], kinds: ['crescent', 'hook', 'teardrop', 'long', 'point'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0x40a1, kinds: ['crescent', 'hook', 'teardrop', 'long', 'point'], deep: 17 }, build) };
