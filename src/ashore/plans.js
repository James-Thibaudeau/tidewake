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
// An island's moves (Phase 18.5: island-moves.js) ride along with its plan.
// Pure data (no three.js) so it runs in Node.
import { SECRET_ISLANDS } from '../config.js';
import { difficultyFor } from './kit.js';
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
// version it is now. The next change takes 12.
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
//   5  Phase 18.5a: every island whose level changed when islands were given
//      their moves (island-moves.js): vines over water on an island about
//      vines, a ladder only on one about ladders, the Gorge's wider stair down
//      and square crossing, the Ring's shortest crossing first, and islands
//      whose re-rolls fell out differently because of them (58 islands).
//   6  Phase 18.5b: the 21 islands about boulders, which now lay one
//      (plans/coast-boulders.js): a boulder bridge, or a step at the crown.
//   7  Phase 18.5c: the islands that changed when islands were given more than
//      one move (a second or third after their own), a Horn its vines over a
//      break in its arm, a volcanic Sinkhole its vines or boulder over the
//      pool, a Tower its crumbling floors, and a volcanic Sinkhole or Tower
//      its cinder steps that give way (39 islands, and 11 in the far sea:
//      FAR_RELEVELED).
//   8  A Tower about boulders (its `late` move, given to a Tower still with
//      no move where the biome has room for one): a wider keep and a footing
//      under the tower, climbed by a boulder (Amber Key, Gannet Rock, and the
//      far sea's 19).
//   9  The notches of a Spine about ladders, one or two of them crossed down a
//      ladder and up another (plans/coast-notch.js): the fifteen Spines about
//      ladders, and the far sea's 7 and 22.
//  10  Twin peaks away from home, about boulders: a tor in the neck and a boulder bridge from the first hill to it
//      (plans/coast-tor.js): six islands, and the far sea's 4, 6, 17 and 29. Ivy Isle, near home, is as it was.
//  11  The Sinkhole's and the Falls' own moves: a cave through a Sinkhole's ring to the hole's floor, and out of it
//      by a vent or a ladder; on the Falls a fall swum up and a cave behind another. Every island on those two plans
//      moved, so the number is the plans' (their `lv`), and none is listed below.
//      The next change takes 12.
// (Lark Rest was at 3 until it became the Yeti's island, a level of its own at 0: yeti-layout.js.)
export const RELEVELED = {
  'Briar Point': 3, 'Cockle Isle': 3, 'Ember Spire': 3, 'Glimmer Skerry': 3, 'Ivy Skerry': 3, 'Minnow Island': 3,
  'Minnow Point': 3, 'Saltire Cay': 3, 'Squall Island': 3, 'Thorn Cove': 3, 'Wren Island': 3,
  'Bramble Highlands': 9, 'Brine Cay': 5, 'Drift Crag': 5, 'Drift Key': 9, 'Echo Cove': 9, 'Ember Skerry': 5,
  'Fern Cay': 5, 'Fern Reach': 9, 'Flint Cove': 5, 'Gannet Key': 9, 'Halcyon Islet': 5,
  'Juniper Key': 9, 'Juniper Spire': 5, 'Moon Island': 5, 'Otter Islet': 5, 'Pumice Atoll': 5, 'Sable Point': 9,
  'Saffron Reach': 9, 'Seal Point': 9, 'Squall Cay': 5, 'Whisper Island': 5,
  'Cobalt Isle': 6, 'Crab Cay': 6, 'Glimmer Cove': 6, 'Gull Rock': 10, 'Hazel Rock': 10, 'Hazel Skerry': 6,
  'Heron Isle': 10, 'Ivy Isle': 6, 'Lagoon Atoll': 6, 'Lagoon Key': 6, 'Lark Key': 10, 'Rowan Islet': 6,
  'Saffron Cove': 6, 'Shell Heights': 6, 'Shell Key': 6, 'Sprat Atoll': 6, 'Turtle Rock': 10, 'Whale Key': 10,
  'Amber Isle': 7, 'Amber Key': 8, 'Cedar Islet': 7, 'Copper Cay': 9, 'Crab Island': 7,
  'Dune Island': 7, 'Fern Atoll': 7, 'Gannet Rock': 8, 'Glimmer Isle': 7,
  'Juniper Islet': 7, 'Kelp Island': 7, 'Kelp Rest': 9, 'Mist Islet': 9, 'Moss Reach': 7, 'Moss Skerry': 7, 'Otter Point': 7,
  'Plover Spire': 7, 'Puffin Cay': 7, 'Rook Isle': 7, 'Rook Rock': 7, 'Sable Reach': 9,
  'Spindle Islet': 7, 'Sprat Cove': 7,
  'Star Reach': 7, 'Storm Cay': 9, 'Tern Crag': 7, 'Tern Island': 7, 'Thorn Atoll': 7,
  'Turtle Islet': 9, 'Whale Spire': 7,
};
// The far sea's islands have no names of their own: by number (Phase 24's far sea is otherwise at its plans' `lv`).
export const FAR_RELEVELED = { 1: 7, 2: 7, 4: 10, 6: 10, 7: 9, 10: 7, 13: 7, 14: 7, 15: 7, 17: 10, 19: 8, 21: 7, 22: 9, 24: 7, 29: 10 };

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

// Phase 17's moves, which an island may be about (island-moves.js), and those
// the plans can lay so far (all three since 18.5b: plans/coast-boulders.js). A
// plan says which it can lay as an island's own move (`can`, and `too`: those it
// has learnt since islands were first given their moves, which go to islands
// left without one), and which it can
// lay after each of those (`more`, by the own move; `none` for an island with
// no move of its own: 18.5c); a move not built yet would be handed out all the
// same, and the island would wait for it with none.
export const MOVES = ['ladder', 'vine', 'boulder'];
export const BUILT = ['ladder', 'vine', 'boulder'];

/** One of `ways` by island I's seed (the same island always takes the same). */
export function movePick(I, ways) {
  if (!ways.length) return null;
  const h = Math.imul((I.seed | 0) ^ 0x5bd1e995, 2654435761) >>> 0;
  return ways.slice().sort((a, b) => MOVES.indexOf(a) - MOVES.indexOf(b))[h % ways.length];
}

/**
 * The plan for an ordinary island: { plan, piece, moves, lv }. By its coast
 * (SUITS, ROUND, OWN), and Climb where the plan doesn't take its biome. Its
 * moves are the ones world.js handed out (I.moves: island-moves.js), or for a
 * made-up island one its plan can lay, by its seed. Its set piece is the one world.js
 * handed out (I.piece: set-pieces.js), null for a made-up island (modules.js picks one by its seed).
 */
export function planFor(I) {
  const kind = I.form?.kind || 'round';
  const want = I.plan || OWN[I.name] || (SUITS[kind] ? SUITS[kind][0] : round(I)), plan = (PLANS[want]?.biomes?.includes(I.biome) ? PLANS[want] : null) || CLIMB;
  return { plan: plan.name, piece: I.piece ?? null, moves: I.moves || madeUpMoves(I, plan), lv: Math.max(RELEVELED[I.name] ?? (I.away != null ? FAR_RELEVELED[I.id] : 0) ?? 0, plan.lv) };
}

// No two neighbours within this many metres share a plan (OWN, spreadPlans).
const APART = 1500;
// After the plans a coast suits (SUITS, ROUND), the ones tried next, the likeliest first, and then
// any other that takes the coast; a tower's only on a small island.
const ROUND_TOO = ['falls', 'gorge', 'terraces', 'sinkhole'];

/**
 * The far sea's plans (Phase 24): its islands have no names for OWN, so each ordinary island
 * (`ordinary(I)`), those with the fewest to choose from first, takes the first plan that takes
 * its coast and its biome that no neighbour within 1.5 km has (`I.plan`, which planFor goes
 * by): the one its coast suits (SUITS, ROUND), then ROUND_TOO, then any other. The home sea
 * keeps OWN, and this is never run on it. Changes the islands in place.
 */
export function spreadPlans(islands, ordinary) {
  const ways = new Map();
  for (const I of islands) {
    if (!ordinary(I)) continue;
    const kind = I.form?.kind || 'round', first = SUITS[kind] || [round(I)];
    ways.set(I, [...new Set([...first, ...ROUND_TOO, ...Object.keys(PLANS)])]
      .filter((k) => (k !== 'tower' || I.r < SMALL) && PLANS[k].kinds?.includes(kind) && PLANS[k].biomes?.includes(I.biome)));
  }
  // (the islands with the fewest plans to take choose first)
  for (const I of [...ways.keys()].sort((a, b) => ways.get(a).length - ways.get(b).length || a.id - b.id)) {
    const near = new Set(islands.filter((J) => J !== I && J.plan && Math.hypot(J.x - I.x, J.z - I.z) < APART).map((J) => J.plan));
    I.plan = ways.get(I).find((k) => !near.has(k)) || ways.get(I)[0] || CLIMB.name;
  }
  return islands;
}

/**
 * The moves `plan` can lay on island I after the island's own move `own`
 * (null: it has none), away from home: the plan's `more` for that move, turned
 * round by the island's seed so that islands on one plan differ. None near home.
 */
export function moreFor(I, plan, own) {
  const list = plan.more?.[own || 'none'] || [];
  if (!list.length || difficultyFor(I).tier === 'easy') return [];
  const h = Math.imul((I.seed | 0) ^ 0x2545f491, 2246822519) >>> 0, k = h % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}

/**
 * A made-up island's moves on `plan` (one not in the world, which has none handed out): its own, one the plan can
 * lay anywhere (`can`; not one it has learnt since, `too`, which wants an island known to have room), by its seed
 * (never a ladder near home), and away from home the others the plan lays after it (two moves on a medium island
 * at most, three on a hard one).
 */
export function madeUpMoves(I, plan) {
  const tier = difficultyFor(I).tier, easy = tier === 'easy', m = movePick(I, (plan.can || []).filter((w) => !(easy && w === 'ladder')));
  const out = m ? [m] : [];
  for (const w of moreFor(I, plan, m)) if (out.length < (tier === 'hard' ? 3 : 2)) out.push(w);
  return out;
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
