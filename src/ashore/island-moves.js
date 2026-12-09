// Which of Phase 17's moves each ordinary island is about (Phase 18.5): its own
// move, met first on the way up and used most. A ladder up a rock face
// (ladders.js), a vine over water or a gap (vines.js), a boulder to push
// (boulders.js). An island keeps its biome's own hazards besides (a vent on a
// volcano, ice and wind on a cold island): those are the plan's and the
// biome's, and not handed out here.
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
// the world's rng(). planFor (plans.js) reads the move back as `I.moves`; a
// made-up island (the checks') takes one by its seed.
// Pure data (no three.js) so it runs in Node.
import { SECRET_ISLANDS, ASHORE_BIOMES } from '../config.js';
import { difficultyFor } from './kit.js';
import { PLANS, planFor, MOVES, movePick, spreadPlans } from './plans.js';

export { MOVES, spreadPlans };

/** An ordinary island: one whose level is laid out by a plan (not a port, a reef, a landmark, the wreck or a level of its own). */
export function ordinaryIsland(I) {
  return !I.port && !I.isReef && !I.landmark && !I.wreck && !Object.values(SECRET_ISLANDS).includes(I.name) && ASHORE_BIOMES.has(I.biome);
}

// Islands whose plan can lay a move but not there: Shell Key's islets have run together, so there is no water to
// swing over; Hazel Skerry's one crossing is too narrow for a vine (tools/check.mjs: every other island lays its move).
const CANT = { 'Shell Key': ['vine'], 'Hazel Skerry': ['vine'] };
// Between moves as short, a ladder or a vine before a boulder: the plans could lay those first (18.5a), and every island
// keeps the move it was given then now that boulders are laid too (18.5b).
const TIE = ['ladder', 'vine'];

/** The moves island I's plan can lay there (no ladder near home). */
export function movesOpen(I) {
  const P = PLANS[planFor(I).plan], easy = difficultyFor(I).tier === 'easy';
  return (P.can || []).filter((m) => !(easy && m === 'ladder') && !CANT[I.name]?.includes(m));
}

/** The most islands of a biome's `n` a move may be on. */
export const moveCap = (n) => Math.max(2, Math.floor(n / 3));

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
    const open = new Map(list.map((I) => [I, movesOpen(I)]));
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
  }
  return islands;
}
