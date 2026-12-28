// The living sea's rules (Phase 7): which events can turn up where, how one is
// picked and placed, what counts as seeing it, and the Sightings log. The
// director that runs them is sea-events.js; the things themselves are
// sea-life.js (animals), sea-wonders.js (weather, ice, the bloom, the bottle),
// sea-aurora.js (the northern lights, which keeps its own rules) and ghost-ship.js. This file imports no three.js and touches no DOM, so
// tools/check.mjs can run it in Node.
//
// state.sightings = {
//   seen: { [kind]: { n, day, near } },   how often, and when and where first
//                                         (the bottle's entry also counts those `opened`, and the `notes` read)
//   miss: { [kind]: n },                  rolls a kind could have won but didn't (the pity timer)
//   chain: null | { stage, island? },     the ghost ship's side chain (ghost-chain.js)
//   rescue: { next, aboard, saved },      castaways taken aboard and carried home (castaways.js)
//   penpal: { read, stage, topic, due, told }, letters to and from Lanternfall (pen-pal-rules.js)
// }
import { WORLD_HALF, AURORA, CASTAWAY } from './config.js';
import { TAU, clamp, dirWord } from './util.js';
import { auroraWeight } from './sea-aurora.js';
import { bottleBoost } from './pen-pal-rules.js';

// What the director can roll. `rare` kinds get the stronger pity timer;
// `place` changes where one appears (see placeEvent); `near` is how close
// counts as seeing it, where that isn't NEAR. A `sky` kind has no place on the
// sea at all: it is overhead, and seen once it is bright. A `rescue` kind's news is a
// quest of its own (rescue.js), not a report. A `home` kind is the home sea's alone (24.9): the
// castaway's homes, the ghost ship's chain and what a bottle holds are all home islands and ports. The rest
// turn up past the edge of the chart as well, by the same rules of water, hour and weather.
export const EVENTS = {
  whale: { place: { min: 180, max: 320, clear: 80 } },            // she is 30 m long and needs sea room
  dolphins: {},
  turtles: {},
  bottle: { place: { min: 90, max: 170, clear: 30 }, home: true }, // small: it has to be close to be noticed at all
  bloom: { place: { min: 150, max: 210, clear: 40 }, near: 150 }, // a patch 170 m across the middle: you sail into it
  iceberg: { place: { min: 170, max: 300, clear: 90 } },
  waterspout: { place: { min: 190, max: 320, clear: 70 } },
  ghostShip: { rare: true, home: true },
  aurora: { sky: true },
  castaway: { place: { min: 170, max: 300, clear: 60 }, rescue: true, home: true }, // further off than the bottle: the waving is what you notice first
};
// The Sightings tab's cards, in order (the crabs are seen at Archway Isle, the ridge walked on Spindle Highlands: reports.js;
// the Yeti freed on Whaler's Fell: yeti.js;
// the pen pal's letters are counted as they come: pen-pal.js).
export const LOG = ['whale', 'dolphins', 'turtles', 'bottle', 'penpal', 'castaway', 'bloom', 'iceberg', 'aurora', 'waterspout', 'ghostShip', 'archCrabs', 'yeti', 'ridge'];
// Under the keel (Phase 23.5): the cards made under water, by walking close (ashore/dive-life.js, in the same order).
// They come after the sea's own in the Sightings tab, from the day you own a copper helmet: before that nothing
// leads under water, and the log says nothing of it. They count for no honour of the sea's (honours-rules.js reads LOG).
// HIDDEN kinds show only once seen (the eye at the lip of the Deep).
export const UNDER = ['shoal', 'ray', 'octopus', 'seahorses', 'clam', 'turtleAsleep', 'seal', 'eye'];
export const HIDDEN = ['eye'];
/** The under-water cards a save shows: none before the diving gear (`gear`: state.dive.tier); then all of them but a hidden one not yet seen. */
export function underKinds(seen = {}, gear = 0) {
  return gear > 0 || UNDER.some((k) => seen?.[k]) ? UNDER.filter((k) => !HIDDEN.includes(k) || seen?.[k]) : [];
}
// Who ashore wants to hear about each kind: a giver role from quests.js.
export const HEARS = { whale: 'chart', turtles: 'chart', dolphins: 'deliver', ghostShip: 'salvage', iceberg: 'retrieve', waterspout: 'retrieve',
  bloom: 'report', archCrabs: 'report', bottle: 'retrieve', ridge: 'chart', aurora: 'report' };
// Kinds nothing may point to until they have been reported (the ridge walk, an easter egg): no card in the
// log, no picture on the chart and no dome at sea before then. `reports` is state.quests.reports.
export const SECRETS = ['ridge'];
export function revealed(reports, kind) { return !SECRETS.includes(kind) || reports?.[kind]?.state === 'done'; }
/** The Sightings tab's cards for this save: a secret's only once it's told; then the ones from under water (underKinds; `seen`: state.sightings.seen). */
export function logKinds(reports, seen, gear = 0) { return [...LOG.filter((k) => revealed(reports, k)), ...underKinds(seen, gear)]; }
// Kinds a quest board can ask for ("Sighting wanted"): the ones you can go looking for.
export const BOUNTY_KINDS = ['whale', 'dolphins', 'turtles', 'iceberg', 'bloom', 'ghostShip'];
// Seeing a kind this often earns a piece for the wardrobe (`cosmetic`), or a
// `paint` for the paint yard (a key from paints.js, whose own rule counts the same sightings).
export const MILESTONES = {
  whale: { n: 5, cosmetic: 'neck:whaleTail' },
  ghostShip: { n: 3, cosmetic: 'hat:lantern' },
  aurora: { n: AURORA.paint, paint: 'cloth:northernLights' },
};

export const NEAR = 80;                               // this close counts as seeing it
export const SPY_RANGE = [0, 340, 440, 560, 700, 850]; // …or held in the spyglass for SPY_HOLD seconds, by spyglass tier
export const SPY_HOLD = 2;
const PITY = 0.15, PITY_RARE = 0.5; // weight gained per missed roll
const SURE = 8;                     // a rare kind missed this often is picked outright

/** Does this kind turn up in this sea? (`out`: past the edge of the chart, in the far sea) */
export const turnsUp = (kind, out) => !!EVENTS[kind] && !(out && EVENTS[kind].home);

/** A sea's regions by latitude, the way world.js picks biomes: cold in the north, tropical in the south. `half`: the sea's size (a World's `half`). */
export function regionAt(z, half = WORLD_HALF) {
  const lat = -z / half;
  return lat > 0.55 ? 'cold' : lat < -0.45 ? 'tropical' : 'temperate';
}

/**
 * How likely each kind is here and now (0 = can't happen).
 * ctx: { z, night (0-1), weather ('clear' | 'breezy' | 'cloudy' | 'rain' | 'storm' | 'fog'), chapter (the main story's),
 *   sea (optional: the sea zones' reading here, from seaAt in sea-zones.js: { shallow, rough }),
 *   half (optional: the sea's size, the home sea's if left out), out (past the edge: the `home` kinds stay at home) }
 */
export function eventWeights(ctx) {
  const region = regionAt(ctx.z, ctx.half), w = ctx.weather, night = ctx.night > 0.6, day = ctx.night < 0.3;
  // the clear shallows of home waters (and the far harbour's calm), and how far into rough water this is (0-1 each)
  const home = (ctx.sea?.shallow || 0) > 0.5, rough = ctx.sea?.rough || 0;
  const weights = {
    // whales keep to cool water, and stay down in a storm
    whale: w === 'storm' ? 0 : { cold: 1.4, temperate: 1, tropical: 0 }[region],
    // dolphins like warm water and fine weather
    dolphins: w === 'clear' || w === 'breezy' ? { cold: 0, temperate: 1, tropical: 1.3 }[region] : 0,
    // turtles: tropical water, or the clear shallows of home, where they show best; by day, and not in rain or a storm
    turtles: (region === 'tropical' || home) && day && w !== 'rain' && w !== 'storm' ? (home ? 1.5 : 1) : 0,
    // a bottle can wash up anywhere, now and then, but you'd never spot one in a storm
    bottle: w === 'storm' ? 0 : 0.35,
    // the glowing bloom: warm water, at night, and twice as likely over the home shallows
    bloom: night && w !== 'storm' ? { cold: 0, temperate: 0.5, tropical: 1 }[region] * (home ? 2 : 1) : 0,
    // icebergs calve in the cold north, in any weather
    iceberg: region === 'cold' ? 1.2 : 0,
    // waterspouts come with storms, and little else does; a storm over rough water breeds them twice as fast
    waterspout: w === 'storm' ? 3 * (1 + rough) : 0,
    // the ghost ship: any water, only at night, likelier in fog, and not before the first journal
    ghostShip: night && (ctx.chapter || 0) >= 2 ? (w === 'fog' ? 0.9 : 0.3) : 0,
    // the northern lights: the cold north, on a clear or breezy night (sea-aurora.js)
    aurora: auroraWeight(region, ctx.night, w),
    // a castaway on a sandbar (castaways.js): temperate or tropical water, by day, in fine or cloudy weather, never in rough
    // water, not before the first journal, and not while you have somebody aboard already
    castaway: region !== 'cold' && day && !rough && (ctx.chapter || 0) >= 2 && !ctx.carrying && ['clear', 'breezy', 'cloudy'].includes(w) ? CASTAWAY.weight : 0,
  };
  if (ctx.out) for (const k of Object.keys(weights)) if (!turnsUp(k, true)) weights[k] = 0;
  return weights;
}

/**
 * The pen pal's answer, while it is due: bottles are PENPAL.boost times as likely (as the ghost
 * ship's chain does for her). `weights` is changed in place; `penpal` is state.sightings.penpal.
 */
export function applyPenPal(weights, penpal, day) {
  if (penpal && weights.bottle > 0) weights.bottle *= bottleBoost(penpal, day);
}

/** Can this kind ever turn up at this latitude, given the right hour and weather? */
export function canHappenAt(kind, z) {
  for (const night of [0, 1]) for (const weather of ['clear', 'fog', 'storm']) if (eventWeights({ z, night, weather, chapter: 9 })[kind] > 0) return true;
  return false;
}

/**
 * A search circle (a board's "Sighting wanted", an old shipmate's favour) is
 * kept for what it asks for: inside it every other kind is out, so nothing
 * else turns up there. The wanted kind still needs its hour and weather: it
 * is never made possible where or when it couldn't happen. `weights` is
 * changed in place; bounties: [{ kind, x, z, r }]. Returns true if the boat
 * at (x, z) is inside one, so the director looks harder (SEARCH in config.js).
 */
export function applyBounties(weights, bounties, x, z) {
  const wanted = new Set(bounties.filter((b) => Math.hypot(b.x - x, b.z - z) <= b.r).map((b) => b.kind));
  if (!wanted.size) return false;
  for (const k of Object.keys(weights)) if (!wanted.has(k)) weights[k] = 0;
  return true;
}

/**
 * Pick a kind by weight. A kind that could have been picked and wasn't gains
 * weight for next time (`miss` is updated in place), so the rare ones turn up
 * for everybody in the end. Returns null when nothing can happen here.
 */
export function pickKind(rng, weights, miss = {}) {
  const kinds = Object.keys(EVENTS).filter((k) => weights[k] > 0);
  if (!kinds.length) return null;
  const w = kinds.map((k) => weights[k] * (1 + (miss[k] || 0) * (EVENTS[k].rare ? PITY_RARE : PITY)));
  let pick = kinds.find((k) => EVENTS[k].rare && (miss[k] || 0) >= SURE) || null;
  if (!pick) {
    let roll = rng() * w.reduce((a, b) => a + b, 0);
    pick = kinds[kinds.length - 1];
    for (let i = 0; i < kinds.length; i++) { roll -= w[i]; if (roll < 0) { pick = kinds[i]; break; } }
  }
  for (const k of kinds) miss[k] = k === pick ? 0 : (miss[k] || 0) + 1;
  return pick;
}

/** Seconds of sailing until the next roll: three to six minutes. */
export const nextRoll = (rng) => 180 + rng() * 180;

/**
 * Is there open, deep water for `clear` metres round (x, z)?
 * sea: { heightAt(x, z), rockHit(x, z, r), islands?, half? } (the World)
 */
export function openWater(sea, x, z, clear = 60) {
  const lim = (sea.half ?? WORLD_HALF) - 350;
  if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
  if (sea.heightAt(x, z) > -8 || sea.rockHit(x, z, clear)) return false;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    if (sea.heightAt(x + Math.cos(a) * clear, z + Math.sin(a) * clear) > -8) return false;
  }
  for (const I of sea.islands || []) if (Math.hypot(I.x - x, I.z - z) < (I.bound || I.r || 0) + clear * 0.5) return false;
  return true;
}

/** Open water all the way from a to b (sampled every 30 m). */
export function clearPath(sea, a, b, clear = 40) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / 30));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!openWater(sea, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, clear)) return false;
  }
  return true;
}

/**
 * Where an event appears: 150-300 m off, on the bow quarter (so it's seen but
 * not in your path), in open water. boat: { x, z, heading }, with forward =
 * (sin h, cos h). Returns { x, z, side (+1 right, -1 left), dist }, or null if
 * there's no room here.
 */
export function placeEvent(rng, sea, boat, { min = 150, max = 300, clear = 60, tries = 24 } = {}) {
  for (let t = 0; t < tries; t++) {
    const side = rng() < 0.5 ? -1 : 1;
    // 20-60° off the bow; the last few tries look further round
    const off = (0.35 + rng() * 0.7) * (t < tries - 6 ? 1 : 1.8);
    const a = boat.heading - side * off, dist = min + rng() * (max - min);
    const x = boat.x + Math.sin(a) * dist, z = boat.z + Math.cos(a) * dist;
    if (openWater(sea, x, z, clear)) return { x, z, side, dist };
  }
  return null;
}

/**
 * A heading out of `from` with `len` metres of open water ahead, as near to
 * `prefer` as there is. Returns the heading, or null.
 */
export function clearHeading(sea, from, len, prefer, clear = 40) {
  for (let k = 0; k < 16; k++) {
    const h = prefer + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (TAU / 16);
    if (clearPath(sea, from, { x: from.x + Math.sin(h) * len, z: from.z + Math.cos(h) * len }, clear)) return h;
  }
  return null;
}

/**
 * Write one sighting into the log (`seen`, updated in place). info: { day, near }.
 * Returns { n, first, milestone } where milestone is set when this sighting earns it.
 */
export function recordSighting(seen, kind, info = {}) {
  const first = !seen[kind];
  const s = seen[kind] ||= { n: 0, day: info.day || 1, near: info.near || '' };
  s.n = clamp((s.n || 0) + 1, 1, 9999);
  const M = MILESTONES[kind];
  return { n: s.n, first, milestone: M && s.n === M.n ? M : null };
}

/** "north of Port Haven", "off Windrest": (x, z) by the nearest of `places` ([{ name, x, z, r? }]; one with no `r` is never "off", only a way from). */
export function whereWords(places, x, z) {
  let best = places[0], bd = Infinity;
  for (const P of places) {
    const d = Math.hypot(P.x - x, P.z - z);
    if (d < bd) { bd = d; best = P; }
  }
  return best.r != null && bd < best.r + 120 ? `off ${best.name}` : `${dirWord(x - best.x, z - best.z)} of ${best.name}`;
}

// How long the news of a sighting keeps (reports.js: `r` is its record, { state, port, day }, `stale` how many days that
// kind's keeps, none for ever). News from past the edge has `day` null for as long as you are out there: nobody at home
// can hear it any sooner, so its days are counted from the day you are home (newsHome).

/** Days left before a report's news is too old to tell, or null: it keeps. */
export const newsLeft = (r, stale, day) => (!r || !stale || r.day == null ? null : stale - (day - r.day));

/** Is a new sighting worth a report? The first of its kind; and past the edge, one in place of news from home that would be stale by the time you are back. */
export const newsWanted = (r, stale, out) => !r || (!!out && r.state === 'active' && !!stale && r.day != null);

/** Home again: the days of news from past the edge are counted from `day`. `reports` (state.quests.reports) is changed in place. */
export function newsHome(reports, day) {
  for (const r of Object.values(reports)) if (r.state === 'active' && r.day === null) r.day = day;
}
