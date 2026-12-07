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
import { TOWER } from './plans/tower.js';
import { TERRACES } from './plans/terraces.js';
import { GORGE } from './plans/gorge.js';
import { SINKHOLE } from './plans/sinkhole.js';
import { FALLS } from './plans/falls.js';

// Every plan, by name.
export const PLANS = { climb: CLIMB, ring: RING, twin: TWIN, islets: ISLETS, spine: SPINE, horn: HORN, cove: COVE, tower: TOWER, terraces: TERRACES, gorge: GORGE, sinkhole: SINKHOLE, falls: FALLS };

// Islands whose level has changed since Phase 18 began, by name, and the
// version it is now. The next change takes 5.
//   1  Phase 18.1: Sprat Islet, landed on from about 160°, no longer lays out
//      with two pieces overlapping (modules.js tries up to forty times, not ten).
//   2  Phase 18.2: every island that went from Climb to a plan that follows
//      its coast. Those are not listed here by name: the plans themselves are
//      at 2 (their `lv`), and an island's version is its plan's or the one
//      listed here, whichever is later.
//   3  The coast plans from every side: 47 islands on them that, landed on
//      from some bearing, found no room the first time and were rolled again or
//      put the rowboat in far round the shore from the ship (a horn's bay, a
//      reef's pass, a neck of sand between islets, the chest, a gap between
//      hilltops, a ladder's head), and now lay out differently from there.
//   4  Phase 18.3: every island that went from Climb to a plan for round
//      islands (Gorge, Tower, Falls, Sinkhole, Terraces: their `lv`), the five
//      shaped islands Climb held among them. The three that keep Climb don't
//      move (a vent's shelf on Climb now stands clear of the vent's column,
//      which moved only islands that left it).
// (Lark Rest was at 3 until it became the Yeti's island, a level of its own at 0: yeti-layout.js.)
export const RELEVELED = {
  'Sprat Islet': 1,
  'Bramble Highlands': 3, 'Briar Point': 3, 'Brine Cay': 3, 'Cockle Isle': 3, 'Copper Cay': 3, 'Crab Cay': 3,
  'Drift Key': 3, 'Echo Cove': 3, 'Ember Spire': 3, 'Fern Cay': 3, 'Fern Reach': 3, 'Flint Cove': 3, 'Gannet Key': 3,
  'Glimmer Skerry': 3, 'Hazel Skerry': 3, 'Ivy Isle': 3, 'Ivy Skerry': 3, 'Juniper Key': 3, 'Juniper Spire': 3,
  'Kelp Island': 3, 'Kelp Rest': 3, 'Lagoon Atoll': 3, 'Minnow Island': 3, 'Minnow Point': 3,
  'Mist Islet': 3, 'Moon Island': 3, 'Moss Reach': 3, 'Moss Skerry': 3, 'Pumice Atoll': 3, 'Rook Isle': 3,
  'Sable Point': 3, 'Sable Reach': 3, 'Saffron Reach': 3, 'Saltire Cay': 3, 'Seal Point': 3, 'Shell Key': 3,
  'Sprat Atoll': 3, 'Sprat Cove': 3, 'Squall Island': 3, 'Storm Cay': 3, 'Tern Crag': 3, 'Tern Island': 3,
  'Thorn Cove': 3, 'Turtle Islet': 3, 'Whale Spire': 3, 'Wren Island': 3,
};

// The plans a coast suits, the likeliest first (island-forms.js names the
// coasts). A round, kidney or lobed island goes by ROUND.
const SUITS = {
  ring: ['ring'], twin: ['twin'], cluster: ['islets'], cove: ['cove'],
  bar: ['spine'], long: ['spine', 'horn'], point: ['spine', 'horn'],
  crescent: ['horn'], hook: ['horn'], teardrop: ['horn', 'spine'],
};
// The plan for a round, kidney or lobed island (18.3): a small one is a
// tower's, a volcano has a sinkhole in its middle, a lobed island is split by
// a gorge, and the rest are terraced.
const SMALL = 58; // m: an island smaller than this is a tower's
function round(I) {
  if (I.r < SMALL) return 'tower';
  if (I.biome === 'volcanic') return 'sinkhole';
  return I.form?.kind === 'lobed' ? 'gorge' : 'terraces';
}
// Islands that don't take the plan their coast would give them: because a
// neighbour within 1.5 km has it (no two neighbours share a plan;
// tools/check.mjs holds the world to that), or to give the falls a few
// islands. Three small volcanoes keep Climb, the old layer cake.
const OWN = {
  'Otter Islet': 'horn', 'Otter Point': 'horn', 'Whale Spire': 'horn',
  'Amber Isle': 'gorge', 'Crab Island': 'gorge', 'Rowan Islet': 'gorge', 'Star Reach': 'gorge', 'Whisper Island': 'gorge',
  'Brine Key': 'falls', 'Heron Atoll': 'falls', 'Spindle Reach': 'falls',
  'Pumice Islet': 'climb', 'Saltire Skerry': 'climb', 'Tern Cay': 'climb',
};

/**
 * The plan for an ordinary island: { plan, piece, moves, lv }. By its coast
 * (SUITS, ROUND, OWN), and Climb where the plan doesn't take its biome; no set
 * piece and no moves of its own yet.
 */
export function planFor(I) {
  const kind = I.form?.kind || 'round';
  const want = OWN[I.name] || (SUITS[kind] ? SUITS[kind][0] : round(I)), plan = (PLANS[want]?.biomes?.includes(I.biome) ? PLANS[want] : null) || CLIMB;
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
