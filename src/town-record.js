// What the save keeps of the towns you have walked (Phase 22, docs/shipped-plans.md, "Saves"):
//   state.towns = { [key]: { walked, top, met } }: a home port's by its name as the world first laid it out, a far
//                 port's as its island's records are kept, `far:<id>` (townKey: its number is some home island's too)
//     walked   how many times you have stepped ashore there (whose turn it is of a keeper's two lines)
//     top      you have sat on the bench at the top of its way up, and what waited there is yours (town-tops.js takeTop)
//     met      who has said what they only say once: 'salt' (the old salt's first word), 'grandma' (the first
//              time you walk up to her), a castaway's id (their thanks), 'springs' (you have waded into a hot spring)
// Kept the moment it happens: walking a town is being in port. Pure: no three.js, no DOM.
import { PORTS } from './town-styles.js';
import { recordKey } from './far-rules.js';

/** Where port island I's town is kept in state.towns. */
export const townKey = (I) => (PORTS[I.name]?.sea ? recordKey(PORTS[I.name].sea, I) : I.name);

export const blankTowns = () => ({});
export const blankTown = () => ({ walked: 0, top: false, met: [] });

/** The record from a save of any age (none, before there were towns to walk). */
export function normalizeTowns(t) {
  const out = blankTowns();
  if (!t || typeof t !== 'object' || Array.isArray(t)) return out;
  for (const [key, r] of Object.entries(t)) {
    if (!r || typeof r !== 'object') continue;
    out[key] = { walked: Number.isFinite(r.walked) && r.walked > 0 ? Math.floor(r.walked) : r.walked === true ? 1 : 0, top: r.top === true,
      met: Array.isArray(r.met) ? [...new Set(r.met.filter((k) => typeof k === 'string'))] : [] };
  }
  return out;
}

/** One town's record in `state` (`key`: townKey), made the first time it's asked for. */
export function townRecord(state, key) {
  state.towns ||= blankTowns();
  return (state.towns[key] ||= blankTown());
}

/** Has `who` said what they only say once in this town? `meet` marks it. */
export const hasMet = (rec, who) => rec.met.includes(who);
export function meet(rec, who) { if (hasMet(rec, who)) return false; rec.met.push(who); return true; }
