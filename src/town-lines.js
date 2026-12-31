// What each person in a town says as you walk up to them (Phase 22.4): the words of town-text.js, home-text.js
// and castaway-text.js, picked by who they are, the town's record (town-record.js) and the hour.
// ashore/town-people-play.js says it on the banner. Pure: no three.js, no DOM.
import { FIRST_WORD, KEEPER_NAMES, KEEPERS, FOLK } from './town-text.js';
import { PORCH } from './home-text.js';
import { CASTAWAY_TEXT } from './castaway-text.js';
import { SPEAKER } from './rival-text.js';
import { hasMet } from './town-record.js';
import { latest } from './util.js';

/** The line person P says as you walk up: { who, lines, once? } or null. `R`: the town's record; `talk`: the harbor's; `k`: how much of the harbor's has been said this visit; `freed`: the Yeti is; `sable`: Sable's line on the pier today, where they have one (the far harbour: far-port.js); `quests`: how many of the refugees' are done (New Saltmarsh's lines go by them). */
export function lineOf(P, { port, R, talk = [], night = false, k = 0, freed = false, sable = null, quests = 0 }) {
  if (P.kind === 'keeper') {
    const first = P.place === 'board' && FIRST_WORD[port];
    if (first && !hasMet(R, 'salt')) return { who: KEEPER_NAMES.board, lines: [first], once: 'salt' };
    const own = KEEPERS[port]?.[P.place], L = Array.isArray(own) ? own : latest(own, quests);
    return L ? { who: KEEPER_NAMES[P.place], lines: [L[Math.max(0, R.walked - 1) % L.length]] } : null;
  }
  if (P.kind === 'grandma') return !hasMet(R, 'grandma') ? { who: PORCH.tab, lines: [PORCH.walked], once: 'grandma' } : { who: PORCH.tab, lines: [night ? PORCH.window : PORCH.day] };
  if (P.kind === 'castaway') {
    const W = CASTAWAY_TEXT.who[P.with || P.id], who = W?.at || W?.name;
    return W?.home ? { who: who.replace(/^./, (c) => c.toUpperCase()), lines: W.home, once: P.with || P.id } : null;
  }
  if (P.kind === 'sable') return sable ? { who: SPEAKER, lines: [sable] } : null;
  if (P.says === 'talk') return talk.length ? { who: talk[k % talk.length].eyebrow, lines: [talk[k % talk.length].said || talk[k % talk.length].text] } : null;
  const F = P.says && FOLK[port]?.[P.says];
  return F ? { who: F.who, lines: [(freed && F.freed) || (typeof F.line === 'string' ? F.line : latest(F.line, quests))] } : null;
}
