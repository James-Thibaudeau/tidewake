// Festival nights on paper (Phase 28.1, docs/feature-plan.md): when a festival is, which towns have one, who asks
// for what there, what the games cost, and what a save keeps of it. Pure: no three.js, no DOM. Where everything
// stands is festival-lay.js; nothing in the game reads either yet (28.2 does first).
//   festivalOn(day, dayT)      the festival going on at that hour, known by the day it began on; null when there is none
//   phaseOf(day, dayT)         'day' (stalls open, favours asked, lanterns unlit) | 'dark' (lit, everybody out) | null
//   sinceDawn(day, dayT)       how many hours it has been going, on past midnight
//   daysTo(day, dayT)          how many days to the next one (0 while one is on, or due later today); newsOf: does the harbor talk of it
//   festivalAt(port, when)     that town's: { night, phase, favours, games }, or null when it has none
//   FAVOURS, favoursAt         who asks for what, by town, and which of it is asked now
//   GAMES, gamesOf             the three games, and a town's two
//   blankFest, …               the record of one town's (state.towns[key].fest) and of all of them (state.festival)
// It all comes from the day and the hour, which are saved, so nothing has to be kept for a reload to say the same.
import { FESTIVAL } from './config.js';
import { reached } from './eruption-rules.js';

// ------------------------------------------------------------------ when
const onDay = (day) => day > 0 && day % FESTIVAL.every === 0;

/** The day the festival going on at (`day`, `dayT`) began on, or null. It runs from dawn to the dawn after: before dawn it is still yesterday's. */
export function festivalOn(day, dayT) {
  const began = dayT < FESTIVAL.dawn ? day - 1 : day;
  return onDay(began) ? began : null;
}

export function phaseOf(day, dayT) {
  if (festivalOn(day, dayT) === null) return null;
  return dayT >= FESTIVAL.dusk || dayT < FESTIVAL.dawn ? 'dark' : 'day';
}

/** Hours since the dawn it began at (0 to 24), or null: it only ever goes up, so "after the fireworks" is one comparison. */
export function sinceDawn(day, dayT) {
  const night = festivalOn(day, dayT);
  return night === null ? null : (day - night + dayT - FESTIVAL.dawn) * 24;
}
/** The hours of a festival at which it gets dark and the fireworks go up. */
export const DUSK_HOUR = (FESTIVAL.dusk - FESTIVAL.dawn) * 24, SHOW_HOUR = (FESTIVAL.fireworks - FESTIVAL.dawn) * 24;

/** Days to the next festival, as the chart counts them: 0 while one is on (after midnight too) and on its day before dawn. */
export function daysTo(day, dayT) {
  if (festivalOn(day, dayT) !== null) return 0;
  return (FESTIVAL.every - (day % FESTIVAL.every)) % FESTIVAL.every;
}

/** Is the harbor talking of the next one? From `news` days before until it begins. */
export const newsOf = (day, dayT) => festivalOn(day, dayT) === null && daysTo(day, dayT) <= FESTIVAL.news;

// ------------------------------------------------------------------ where
export const SALTMARSH = { old: 'Saltmarsh Harbor', new: 'New Saltmarsh' };

/** Does `port` have festivals, with the mountain at `stage` (state.eruption.stage)? Saltmarsh until it wakes, New Saltmarsh once the townsfolk are ashore there: neither while they flee. */
export function hasFestival(port, stage = 'none') {
  if (port === SALTMARSH.old) return !reached({ stage }, 'run');
  if (port === SALTMARSH.new) return stage === 'done';
  return port in FAVOURS;
}

// ------------------------------------------------------------------ the favours
// Two a town, each { id, shape, who, … }: `who` asks (an id of the town's folk in town-people.js), and the shape says the rest:
//   carry   take something to one person: `to` (somebody's id; { keeper } a place's; 'grandma')
//   round   take something to `n` people of the town's, any but whoever asked; or to `n` `doors`
//   find    pick up `n` things lost in the streets (`along: 'way'`: on the way up to the town's bench)
//   go      do something at one spot: 'tower' (the top of the way up) | 'mills' (by a mill) | 'pierEnd' | 'topLamp'
// `after: 'dark'`: only asked from dusk. `quests`: only once that many of the refugees' quests are done.
export const SHAPES = ['carry', 'round', 'find', 'go'];
export const FAVOURS = {
  'Port Haven': [{ id: 'clock', shape: 'go', who: 'clock', at: 'tower' }, { id: 'plate', shape: 'carry', who: 'basket', to: 'grandma' }],
  'Saltmarsh Harbor': [{ id: 'sunday', shape: 'carry', who: 'ringer', to: 'fisher' }, { id: 'salt', shape: 'round', who: 'panner', n: 3 }],
  // (the gardener has nothing to show the chandler until the beds are dug: the second of the camp's looks)
  'New Saltmarsh': [{ id: 'bowls', shape: 'round', who: 'fisher', n: 3 }, { id: 'turnip', shape: 'carry', who: 'gardener', to: { keeper: 'chandler' }, quests: 2 }],
  Northwatch: [{ id: 'wool', shape: 'round', who: 'soldier', n: 3 }, { id: 'jumper', shape: 'carry', who: 'knitting', to: 'lamp' }],
  Coralgate: [{ id: 'push', shape: 'round', who: 'gatekeeper', n: 3 }, { id: 'shells', shape: 'find', who: 'shells', n: 4 }],
  Windrest: [{ id: 'kite', shape: 'go', who: 'kite', at: 'mills' }, { id: 'hat', shape: 'find', who: 'chase', n: 1 }],
  Brightwater: [{ id: 'garland', shape: 'carry', who: 'dancer', to: 'bull' }, { id: 'peppers', shape: 'find', who: 'cart', n: 4 }],
  Lanternfall: [{ id: 'lanterns', shape: 'find', who: 'lamplighter', n: 4, after: 'dark' }, { id: 'cake', shape: 'carry', who: 'sweets', to: 'choir' }],
  'Driftwood Landing': [{ id: 'handle', shape: 'find', who: 'comber', n: 1 }, { id: 'jug', shape: 'carry', who: 'stilts', to: 'mender' }],
  Frostharbor: [{ id: 'scarves', shape: 'find', who: 'scarves', n: 4 }, { id: 'soup', shape: 'carry', who: 'shovel', to: 'seal' }],
  Rowanmouth: [{ id: 'berries', shape: 'round', who: 'berries', n: 3 }, { id: 'lantern', shape: 'go', who: 'gate', at: 'pierEnd' }],
  Lionhead: [{ id: 'lamp', shape: 'go', who: 'keeper', at: 'topLamp' }, { id: 'ribbons', shape: 'round', who: 'roofer', n: 3, doors: true }],
  Warmwell: [{ id: 'eggs', shape: 'carry', who: 'eggs', to: 'soaking' }, { id: 'boots', shape: 'find', who: 'thatch', n: 4, along: 'way' }],
};

/** The favours asked in `port` now (`phase`: phaseOf's; `quests`: how many of the refugees' are done). */
export const favoursAt = (port, phase, quests = 0) => (phase ? (FAVOURS[port] || []).filter((F) => (!F.after || F.after === phase) && quests >= (F.quests || 0)) : []);

// ------------------------------------------------------------------ the games
// `prize`: what the first win ever at each gives you to wear (28.4 makes them). A rocket for the first win at a town's festival, and never any gold.
export const GAMES = {
  toss: { fee: FESTIVAL.fee.toss, prize: 'crown' },
  cups: { fee: FESTIVAL.fee.cups, prize: 'mask' },
  dash: { fee: FESTIVAL.fee.dash, prize: 'garland' },
};
// the dash is everywhere; the other stall, by town (either is found at home and past the edge alike)
const STALL = {
  'Port Haven': 'toss', 'Saltmarsh Harbor': 'cups', 'New Saltmarsh': 'cups', Northwatch: 'toss', Coralgate: 'cups', Windrest: 'toss', Brightwater: 'cups',
  Lanternfall: 'cups', 'Driftwood Landing': 'toss', Frostharbor: 'toss', Rowanmouth: 'cups', Lionhead: 'toss', Warmwell: 'cups',
};
/** The two games in `port`: the dash, and the other. */
export const gamesOf = (port) => (STALL[port] ? ['dash', STALL[port]] : []);

/** What is on in `port` at (`day`, `dayT`), with the mountain's record `eruption` ({ stage, quests }); null when nothing is. */
export function festivalAt(port, { day, dayT, eruption = {} }) {
  const night = festivalOn(day, dayT);
  if (night === null || !hasFestival(port, eruption.stage)) return null;
  const phase = phaseOf(day, dayT);
  return { night, phase, favours: favoursAt(port, phase, eruption.quests || 0), games: gamesOf(port) };
}

// ------------------------------------------------------------------ what a save keeps
//   a town's, state.towns[townKey(I)].fest:
//     night   the day the last festival you were at here began on (0: none yet)
//     did     that festival's favours done; won: its games won (so that nothing is paid twice, a reload or not)
//     light   the town's lantern is yours; dash: your best time at its dash (s; 0: none)
//   and one for them all, state.festival:
//     games   which games you have ever won; fireworks: you have watched the show from a town
export const blankFest = () => ({ night: 0, did: [], won: [], light: false, dash: 0 });
export const blankFestival = () => ({ games: [], fireworks: false });

const known = (list, ids) => (Array.isArray(list) ? ids.filter((id) => list.includes(id)) : []);

/** A town's record from a save of any age (`port`: whose; what it doesn't know is dropped). */
export function normalizeFest(f, port) {
  const out = blankFest();
  if (!f || typeof f !== 'object') return out;
  out.night = Number.isInteger(f.night) && onDay(f.night) ? f.night : 0;
  // (with no festival to have done them at, there is nothing done)
  if (out.night) { out.did = known(f.did, (FAVOURS[port] || []).map((F) => F.id)); out.won = known(f.won, gamesOf(port)); }
  out.light = f.light === true;
  out.dash = Number.isFinite(f.dash) && f.dash > 0 ? f.dash : 0;
  return out;
}
export function normalizeFestival(f) {
  return f && typeof f === 'object' ? { games: known(f.games, Object.keys(GAMES)), fireworks: f.fireworks === true } : blankFestival();
}

/** Record `fest` as it is at festival `night`: what was done at another starts afresh, what is yours for good stays. */
export const atFestival = (fest, night) => (fest.night === night ? fest : { ...fest, night, did: [], won: [] });

/** Do the favours done (`did`) earn `port`'s lantern? All of them, those not asked yet as well. */
export const earnsLight = (port, did) => !!FAVOURS[port] && FAVOURS[port].every((F) => did.includes(F.id));

/** The lanterns in a save's towns (state.towns): { home, far }, how many of each. The two Saltmarshes hold one between them. */
export function lightsOf(towns = {}) {
  const home = new Set(), far = new Set();
  for (const [key, r] of Object.entries(towns)) {
    if (!r?.fest?.light) continue;
    if (key.startsWith('far:')) far.add(key);
    else if (key in FAVOURS) home.add(key === SALTMARSH.new ? SALTMARSH.old : key);
  }
  return { home: home.size, far: far.size };
}
