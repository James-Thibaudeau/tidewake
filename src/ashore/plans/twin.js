// The Twin peaks plan (Phase 18): an island of two hills joined by a low neck
// of sand. You climb the nearer hill, the lower of the two, cross the saddle
// from its top to the other's (a railed bridge near home; further out the
// tops of trees or stacks standing on the neck, each higher than the last),
// and climb the crown of the higher hill to the summit. On an island about
// boulders: near home the crown is a step (a boulder pushed to its foot,
// coast-boulders.js); further out you push one off the first hilltop into the
// gap before a small hill in the neck, hop over on it and go on from there
// (coast-tor.js), and far out the crown is a step for a second one as well.
// Where the neck has no room for that small hill, the crown's step alone.
// The chest's tree stands on the first hill's top; the second pile of gold is
// down at the far end of the island.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { coastPlan, NoRoom } from './coast.js';
import { span, bearing } from './coast-links.js';
import { crownOrStep, crownStep } from './coast-boulders.js';
import { torSite, boulderSpan, TOR } from './coast-tor.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'span:bridge', 'span:ropeBridge', 'span:trees', 'span:stacks', 'span:palms', 'span:pines', 'span:plank', 'boulder'];
// R: the widest a hill may be; up: how much higher the second hill is than the first; crown: how tall the crown on it is
const DIALS = { easy: { R: 17, up: 0, crown: 3.2 }, medium: { R: 16, up: 2, crown: 4.4 }, hard: { R: 15, up: 3, crown: 5.4 } };

function build(C) {
  const { tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier];
  // (on an island about boulders away from home the lower hill is one a fall from is safe: a boulder goes off its edge)
  const bridged = !easy && C.has('boulder'), H1 = Math.min(C.faceHeight() * 0.9, bridged ? TOR.rise : Infinity), peaks = C.peaks(2);
  if (peaks.length < 2) throw new NoRoom('one hill, not two');
  // the nearer hill first
  peaks.sort((a, b) => Math.hypot(a.x - C.spawn.x, a.z - C.spawn.z) - Math.hypot(b.x - C.spawn.x, b.z - C.spawn.z));
  // (on an island about boulders the higher hill's top is flat: the boulder's groove is on it)
  const lower = C.addHill(peaks[0], K.R, H1), higher = C.addHill(peaks[1], K.R, H1 + K.up + (easy ? 0 : rng() * 0.8), C.has('boulder') ? { crown: 0 } : {});
  if (lower < 0 || higher < 0) throw new NoRoom('no room for two hills');
  // (…and where the neck has room for it, a tor stands one boulder's gap from the lower hill: coast-tor.js)
  const tor = bridged ? torSite(C, lower, higher) : -1;
  C.climb(lower, { parts: !easy && H1 > 4.6 ? 2 : 1, avoid: [bearing(C, lower, tor >= 0 ? tor : higher)] });
  C.lantern();
  if (tor >= 0) boulderSpan(C, tor);
  span(C, higher);
  C.lantern();
  // (far out, a second boulder is the step up the crown; nearer, the bridge is the island's one, and the crown is climbed)
  const step = tor >= 0 && tier === 'hard' ? crownStep(C, higher) : -1;
  if (step < 0) crownOrStep(C, higher, K.crown + size * 2, { parts: easy ? 1 : 2 });
  C.summit();
  C.chest([...C.onTop(lower), ...C.spare()]);
  C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** The Twin peaks plan (plans.js). */
export const TWIN = { name: 'twin', lv: 2, can: ['boulder'], kinds: ['twin'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0x7e11, kinds: ['twin'], deep: 20 }, build) };
