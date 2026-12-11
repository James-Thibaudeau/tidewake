// Which of Phase 17's moves each ordinary island is about (Phase 18.5): its own
// move, met first on the way up and used most, and away from home up to two
// more that come after it (18.5c). A ladder up a rock face (ladders.js), a
// vine over water or a gap (vines.js), a boulder to push (boulders.js). An
// island keeps its biome's own hazards besides (a vent on a volcano, ice and
// wind on a cold island): those are the plan's and the biome's, and not handed
// out here.
//
// world.js hands out every island's move once the world is made
// (assignMoves): island by island, the ones with the fewest moves to choose
// from first, each taking the move with least to spare (the fewest islands
// still to come that could take it, beyond what it still wants; its seed
// breaks a tie, after a ladder or a vine: TIE), so that no move is on more than a third of a biome's
// islands and every move a biome's plans can lay turns up on two or more of
// them where two can take it. The plan says which moves it can lay (`can`,
// ashore/plans/); an island near home is never given a ladder, and a few
// islands can't have a move their plan lays (CANT). It draws nothing from
// the world's rng(). Then the others (moreMoves): an island near home keeps to
// one move; a medium island may have two and a hard one three, from those its
// plan can lay after the move it already has (`more`, by that move), in an
// order by its seed, and no move on more than half a biome's islands in all.
// `I.moves` is the island's own move first, then the others; the plan lays the
// others only once the island's own is laid, and only where they fit, so the
// own move is the one a level is sure to have. planFor (plans.js) reads them
// back; a made-up island (the checks') takes its moves by its seed. Last, a
// move a plan has learnt after all that (`late`: a Tower's boulder) goes to an
// island still with none, where it is on fewer than a third of the biome's
// islands as their own and half in all (lateMoves), so nothing handed out
// before it moves.
// Pure data (no three.js) so it runs in Node.
import { SECRET_ISLANDS, ASHORE_BIOMES } from '../config.js';
import { difficultyFor } from './kit.js';
import { PLANS, planFor, MOVES, movePick, moreFor, spreadPlans } from './plans.js';

export { MOVES, spreadPlans };

/** An ordinary island: one whose level is laid out by a plan (not a port, a reef, a landmark, the wreck or a level of its own). */
export function ordinaryIsland(I) {
  return !I.port && !I.isReef && !I.landmark && !I.wreck && !Object.values(SECRET_ISLANDS).includes(I.name) && ASHORE_BIOMES.has(I.biome);
}

// Islands whose plan can lay a move but not there: Shell Key's islets have run together, so there is no water to
// swing over; Hazel Skerry's one crossing is too narrow for a vine; Wren Island's arm has nowhere narrow to break
// (tools/check.mjs: every other island lays its move).
const CANT = { 'Shell Key': ['vine'], 'Hazel Skerry': ['vine'], 'Wren Island': ['vine'] };
// …and islands with no room for a move after their own (18.5c): no hilltop wide enough for a boulder's step, no face
// a ladder fits, no water a vine fits (tools/check.mjs: every other island lays each of its moves from one landing
// in four or more). A far island goes by its number. Not asked when the islands' own moves are handed out, so
// that those stay as they were.
const NOT_AFTER = {
  'Juniper Spire': ['boulder'], 'Moon Island': ['boulder'], 'Brine Cay': ['boulder'], 'Juniper Key': ['boulder'], 'Drift Key': ['boulder'], 'Squall Cay': ['boulder'],
  'Bramble Highlands': ['boulder'], 'Sable Point': ['boulder'], 'Otter Islet': ['boulder'], 'Rowan Islet': ['ladder'], 'Lagoon Key': ['ladder'], 'Crab Cay': ['vine'],
  'far:3': ['boulder'], 'far:5': ['boulder'], 'far:22': ['boulder'],
};
const notAfter = (I, m) => !!NOT_AFTER[I.name ?? (I.away != null ? `far:${I.id}` : '')]?.includes(m);
// Between moves as short, a ladder or a vine before a boulder: the plans could lay those first (18.5a), and every island
// keeps the move it was given then now that boulders are laid too (18.5b).
const TIE = ['ladder', 'vine'];

/** The moves island I's plan can lay there as the island's own (no ladder near home): the plan's `can`, or with `too` those as well, and with `late` (as `too` unless said) its `late`. */
export function movesOpen(I, too = true, late = too) {
  const P = PLANS[planFor(I).plan], easy = difficultyFor(I).tier === 'easy';
  return [...(P.can || []), ...((too && P.too) || []), ...((late && P.late) || [])].filter((m) => !(easy && m === 'ladder') && !CANT[I.name]?.includes(m));
}

/** The moves island I's plan can lay there after the island's own move `own` (null: it has none), in the island's order: none near home. */
export function movesAfter(I, own) {
  return moreFor(I, PLANS[planFor(I).plan], own).filter((m) => !CANT[I.name]?.includes(m) && !notAfter(I, m));
}

/** The most islands of a biome's `n` a move may be the own move of. */
export const moveCap = (n) => Math.max(2, Math.floor(n / 3));
/** The most islands of a biome's `n` a move may be on in all, as an island's own or one of its others. */
export const moveCapAll = (n) => Math.max(2, Math.floor(n / 2));
/** The most moves an island may have, by its tier. */
export const MOST = { easy: 1, medium: 2, hard: 3 };

/**
 * Every ordinary island's move, as `I.moves` ([] for one whose plan lays
 * none; every other island gets [] too). Changes the islands in place.
 */
export function assignMoves(islands) {
  for (const I of islands) I.moves = [];
  const byBiome = {};
  for (const I of islands) if (ordinaryIsland(I)) (byBiome[I.biome] ||= []).push(I);
  for (const list of Object.values(byBiome)) {
    const cap = moveCap(list.length), used = Object.fromEntries(MOVES.map((m) => [m, 0]));
    // (by the moves the plans could lay as an island's own before 18.5c, `can`, so that every island keeps the move it had)
    const open = new Map(list.map((I) => [I, movesOpen(I, false)]));
    // (each move wants as many islands as may have it and can take it; what it has to spare is how many islands still
    // to come could take it, beyond what it still wants)
    const left = Object.fromEntries(MOVES.map((m) => [m, list.filter((I) => open.get(I).includes(m)).length]));
    const want = Object.fromEntries(MOVES.map((m) => [m, Math.min(cap, left[m])]));
    const order = list.slice().sort((a, b) => open.get(a).length - open.get(b).length || a.id - b.id);
    for (const I of order) {
      const ways = open.get(I).filter((m) => used[m] < cap), spare = (m) => left[m] - (want[m] - used[m]);
      for (const m of open.get(I)) left[m]--;
      if (!ways.length) continue;
      // (between moves as short, a ladder or a vine: TIE)
      const least = Math.min(...ways.map(spare)), tied = ways.filter((w) => spare(w) === least), first = tied.filter((w) => TIE.includes(w));
      const m = movePick(I, first.length ? first : tied);
      used[m]++;
      I.moves = [m];
    }
    // (18.5c) an island left with none takes one its plan has learnt to lay since (`too`: vines over a break in a
    // Horn's arm, vines or a boulder over a Sinkhole's pool), the one on fewest islands so far, by its seed between two
    for (const I of list.slice().sort((a, b) => a.id - b.id)) {
      if (I.moves.length) continue;
      const ways = movesOpen(I, true, false).filter((m) => used[m] < cap);
      if (!ways.length) continue;
      const least = Math.min(...ways.map((m) => used[m])), m = movePick(I, ways.filter((w) => used[w] === least));
      used[m]++;
      I.moves = [m];
    }
    const own = { ...used };
    moreMoves(list, used);
    lateMoves(list, own, used);
  }
  return islands;
}

/**
 * A move a plan learnt to lay after the islands had all their others (`late`), to an island of a biome's still with
 * none, in id order: one its plan lays there that is the own move of fewer than a third of the biome's islands so far
 * (`own`) and on fewer than half in all (`used`), the one on fewest, by its seed between two. Changes both counts.
 */
function lateMoves(list, own, used) {
  const cap = moveCap(list.length), capAll = moveCapAll(list.length);
  for (const I of list.slice().sort((a, b) => a.id - b.id)) {
    if (I.moves.length) continue;
    const ways = (PLANS[planFor(I).plan].late || []).filter((m) => movesOpen(I).includes(m) && own[m] < cap && used[m] < capAll);
    if (!ways.length) continue;
    const least = Math.min(...ways.map((m) => own[m])), m = movePick(I, ways.filter((w) => own[w] === least));
    own[m]++; used[m]++;
    I.moves = [m];
  }
}

/** The moves a biome's islands have besides their own (18.5c), added to `I.moves` in id order; `used`: how many islands each move is on so far. */
function moreMoves(list, used) {
  const cap = moveCapAll(list.length);
  for (const I of list.slice().sort((a, b) => a.id - b.id)) {
    const most = MOST[difficultyFor(I).tier];
    for (const m of movesAfter(I, I.moves[0] ?? null)) {
      if (I.moves.length >= most) break;
      if (used[m] >= cap || I.moves.includes(m)) continue;
      used[m]++;
      I.moves.push(m);
    }
  }
}
