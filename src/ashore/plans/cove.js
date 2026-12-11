// The Cove plan (Phase 18): a smugglers' way. An island with a round harbour
// behind a narrow mouth: you walk down to the beach at the harbour's head,
// and up the cliff behind it (further out by a ladder; near home by steps),
// then up the crown of the hill to the summit over the bay (on an island about
// boulders, up a low crown by a boulder pushed to its foot: coast-boulders.js;
// away from home an island about ladders may have that boulder after its ladder: 18.5c). The chest's tree
// stands out on one of the arms beside the mouth, and the second pile of gold
// on the other. Not Archway Isle's traverse: here you go down first, then up
// the back.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { clamp } from '../../util.js';
import { ASHORE } from '../../config.js';
import { coastPlan, NoRoom } from './coast.js';
import { ladderUp } from './coast-links.js';
import { crownOrStep } from './coast-boulders.js';
import { GROUND } from './coast-ground.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'ladder', 'boulder'];
// R: the widest the cliff's hill may be; cliff: how much taller it is than a first rock face (never taller than a ladder may be); crown: how tall the crown on it is
const DIALS = { easy: { R: 22, cliff: 1, crown: 3.4 }, medium: { R: 21, cliff: 1.15, crown: 4.6 }, hard: { R: 20, cliff: 1.25, crown: 5.6 } };

function build(C) {
  const { T, I, tier, size, k, toLevel } = C, easy = tier === 'easy', K = DIALS[tier];
  const cb = toLevel(I.bay.x, I.bay.z), rb = I.bay.r * k, mx = I.bay.dx, mz = I.bay.dz;
  C.calm = { x: cb.x, z: cb.z, r: rb };
  // the beach at the harbour's head, and the deepest ground behind it for the cliff
  let t = rb - 2;
  while (t < rb + 30 && T.d(cb.x - mx * t, cb.z - mz * t) < GROUND.shore + 1.6) t += 0.5;
  const head = { x: cb.x - mx * t, z: cb.z - mz * t };
  let site = null;
  for (let u = t + 8; u < t + 90; u += 1) { const x = cb.x - mx * u, z = cb.z - mz * u, deep = T.d(x, z); if (deep >= GROUND.room + 4.6 && (!site || deep > site.deep)) site = { x, z, deep }; }
  if (!site || T.d(head.x, head.z) < GROUND.shore) throw new NoRoom('no ground behind the harbour');
  const rise = clamp(C.faceHeight() * K.cliff, 3, ASHORE.design.ladder - 0.6);
  const hill = C.addHill(site, K.R, rise, C.about('boulder') ? { crown: 0 } : {});
  if (hill < 0) throw new NoRoom('no room for the cliff');
  C.walkTo(head);
  C.lantern();
  if (easy || !C.has('ladder')) C.climb(hill, { parts: rise > 4.4 ? 2 : 1 });
  else ladderUp(C, hill);
  C.lantern();
  crownOrStep(C, hill, K.crown + size * 2, { parts: easy ? 1 : 2 });
  C.summit();
  // the arms either side of the mouth
  const arm = (side, far) => { const a = Math.atan2(mz, mx) + side * 1.15; return { x: cb.x + Math.cos(a) * (rb + far), z: cb.z + Math.sin(a) * (rb + far) }; };
  const arms = [arm(1, 11), arm(-1, 11), arm(1, 14), arm(-1, 14), arm(1, 8.5), arm(-1, 8.5)];
  C.chest([...arms, ...C.spare()]);
  C.cache([...arms.reverse(), C.farEnd(4)]);
}

/** The Cove plan (plans.js). */
export const COVE = { name: 'cove', lv: 2, can: ['ladder', 'boulder'], more: { ladder: ['boulder'] }, kinds: ['cove'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0xc07e, kinds: ['cove'], deep: 17 }, build) };
