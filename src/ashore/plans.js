// Which plan lays out each ordinary island's level (Phase 18), and the version
// of the level it gets. A plan is a file in ashore/plans/ that exports
// { name, lv, modules, layout(I, opts) }; modules.js runs it, validates it and
// places its crabs and gulls. Landmarks, the wreck and the ridge walk have
// levels of their own and no plan.
//
// `lv`, the version of an island's level, is saved with the island's record
// (state.ashore[id].lv): coins and caches are saved by id, so when an
// island's level changes, what was picked up on the old one starts fresh.
// The island stays visited and its chest stays found (meetLevel). Islands
// are at 0 as before Phase 18; a change that moves an island's level gives
// it the next number not yet used (RELEVELED), so a save isn't reset twice.
// Pure data (no three.js) so it runs in Node.
import { SECRET_ISLANDS } from '../config.js';
import { CLIMB } from './plans/climb.js';
import { RING } from './plans/ring.js';
import { TWIN } from './plans/twin.js';
import { ISLETS } from './plans/islets.js';
import { SPINE } from './plans/spine.js';
import { HORN } from './plans/horn.js';
import { COVE } from './plans/cove.js';

// Every plan, by name.
export const PLANS = { climb: CLIMB, ring: RING, twin: TWIN, islets: ISLETS, spine: SPINE, horn: HORN, cove: COVE };

// Islands whose level has changed since Phase 18 began, by name, and the
// version it is now. The next change takes 3.
//   1  Phase 18.1: Sprat Islet, landed on from about 160°, no longer lays out
//      with two pieces overlapping (modules.js tries up to forty times, not ten).
//   2  Phase 18.2: every island that went from Climb to a plan that follows
//      its coast. Those are not listed here by name: the plans themselves are
//      at 2 (their `lv`), and an island's version is its plan's or the one
//      listed here, whichever is later.
export const RELEVELED = { 'Sprat Islet': 1 };

// The plans a coast suits, the likeliest first (island-forms.js names the
// coasts). A round, kidney or lobed island is Climb's.
const SUITS = {
  ring: ['ring'], twin: ['twin'], cluster: ['islets'], cove: ['cove'],
  bar: ['spine'], long: ['spine', 'horn'], point: ['spine', 'horn'],
  crescent: ['horn'], hook: ['horn'], teardrop: ['horn', 'spine'],
};
// Islands that don't take their coast's likeliest plan, because a neighbour
// within 1.5 km has it (no two neighbours share a plan that follows a coast;
// tools/check.mjs holds the world to that). The ones on Climb are waiting
// for a plan that suits any coast (18.3).
const OWN = {
  'Otter Islet': 'horn', 'Otter Point': 'horn', 'Whale Spire': 'horn',
  'Amber Isle': 'climb', 'Crab Island': 'climb', 'Rowan Islet': 'climb', 'Spindle Reach': 'climb', 'Star Reach': 'climb',
};

/**
 * The plan for an ordinary island: { plan, piece, moves, lv }. By its coast
 * (SUITS, OWN), and Climb for the rest; no set piece and no moves of its own yet.
 */
export function planFor(I) {
  const want = OWN[I.name] || SUITS[I.form?.kind]?.[0], plan = (PLANS[want]?.biomes?.includes(I.biome) ? PLANS[want] : null) || CLIMB;
  return { plan: plan.name, piece: null, moves: [], lv: Math.max(RELEVELED[I.name] ?? 0, plan.lv) };
}

/** The version of the level on island I: 0 for a landmark, the wreck and a secret level, which don't change with plans. */
export function levelVersion(I) {
  if (I.landmark || I.wreck || Object.values(SECRET_ISLANDS).includes(I.name)) return 0;
  return planFor(I).lv;
}

/**
 * An island's saved record (state.ashore[id]), made or brought to the level
 * it has now (`lv`). Kept as it is when the level is the one it was made on;
 * otherwise the island stays visited and its chest found (you own what was in
 * it), and its coins and caches start fresh. Changes `rec` in place.
 */
export function meetLevel(rec, lv) {
  if (!rec) return { visited: false, coins: [], caches: [], chest: false, lv };
  if ((rec.lv ?? 0) !== lv) { rec.coins = []; rec.caches = []; }
  rec.lv = lv;
  return rec;
}
