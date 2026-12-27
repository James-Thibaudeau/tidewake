// Grandma's news, pure (docs/feature-plan.md, Phase 15.1): the things worth
// telling her, what a save says has already happened, what is left to tell,
// her gifts, and the home record of an old save. No three.js and no DOM, so
// tools/check.mjs can run it in Node. Her words are home-text.js; the game's
// side (the tab, the lamp, the wave) is home.js.
//
// state.home = {
//   lastDay,   the day you last docked at Port Haven
//   told,      news keys she has heard
//   gifts,     her gifts given (cosmetic ids)
//   noted,     { [key]: day } news that happened somewhere the save doesn't keep (a rogue wave, the grand finale)
//   taught,    the tab has opened by itself once
//   flowers    { picked: { [islandId]: day }, pressed: { [islandId]: day } }: the pressed-flower book (15.2, ashore/flowers.js)
//   crew       { [id]: 'lead' | 'asked' | 'done' }: his old crew (15.3, crew-rules.js)
// }
//
// A piece of news is a key. Most are worked out from the save, so nothing is
// missed when it happened somewhere she couldn't hear. NEWS is in the order a
// voyage usually meets them: an old save's newest news is the last of it.
// `ready: false` marks news the game can't make yet (Moon Island, which has no
// level): the line is written, and it is news the day it can happen. Until then it isn't part of "everything".
// `book: true` marks the pressed-flower book's news (15.2): told like the rest, but not part of "everything"
// either, so her shawl never waits on sixty-one pages. `far: true` marks news from past the edge of the chart (24.8), which
// isn't part of it either: "everything" never waits on a second sea, or on running out of stores there.

import { CREW_IDS, normalizeCrew } from './crew-rules.js';
import { dived } from './dive-rules.js';
import { BOOK_REWARDS, normalizeFlowers } from './ashore/flowers.js';
import { VILLAGE_KEYS } from './far-rules.js';
import { FAR } from './config.js';

export const seen = (kind) => (d) => !!d.sightings?.seen?.[kind];
export const journal = (id) => (d) => (d.story?.journals || []).includes(id);
const rival = (ch) => (d) => (d.rival?.chapter || 0) >= ch;
export const noted = (key) => (d) => !!d.home?.noted?.[key];
// a landmark's walk: its chest, at the real top of the level, opened (what was in it is in the wardrobe)
export const walk = (cosmetic) => (d) => (d.wardrobe || []).includes(cosmetic);
// the pressed-flower book (ashore/flowers.js): a page count reached, or (`all`) a page from every kind of island, noted as it's pressed (home.js)
const pages = (key) => { const R = BOOK_REWARDS.find((B) => B.key === key); return R.at === 'all' ? noted(key) : (d) => Object.keys(d.home?.flowers?.pressed || {}).length >= R.at; };

// past the edge of the chart (state.far: far-rules.js)
const far = (f) => (d) => !!d.far && !!f(d.far);
const namesGiven = (F) => Object.keys(F.names || {}).length;
/** How many names it takes for her to hear of them again: each five, told once for the most there are (not for every five you have passed). */
export const NAME_FIVES = [5, 10, 15, 20, 25];

export const NEWS = [
  { key: 'journal:I', when: journal('I') },
  { key: 'first:wreck', when: (d) => (d.stats?.wrecks || 0) > 0 },
  { key: 'seen:dolphins', when: seen('dolphins') },
  { key: 'seen:whale', when: seen('whale') },
  { key: 'seen:turtles', when: seen('turtles') },
  { key: 'seen:bottle', when: seen('bottle') },
  { key: 'journal:II', when: journal('II') },
  { key: 'sable:met', when: (d) => !!d.rival?.flags?.met },
  { key: 'journal:III', when: journal('III') },
  { key: 'walk:grove', when: walk('hat:flowerCrown') },
  { key: 'seen:bloom', when: seen('bloom') },
  { key: 'seen:archCrabs', when: seen('archCrabs') },
  { key: 'journal:IV', when: journal('IV') },
  { key: 'walk:arch', when: walk('hat:souwester') },
  { key: 'flowers:10', when: pages('flowers:10'), book: true },
  { key: 'sable:house', when: rival(4) },           // after the fog run (rival-text.js ENCOUNTERS[3])
  { key: 'dive:first', when: dived },               // under the keel (dive-rules.js): a first dive
  { key: 'journal:V', when: journal('V') },
  { key: 'walk:temple', when: walk('hat:circlet') },
  { key: 'eruption:done', when: (d) => d.eruption?.stage === 'done' },
  { key: 'seen:waterspout', when: seen('waterspout') },
  { key: 'journal:VI', when: journal('VI') },
  { key: 'walk:cinderhorn', when: walk('hat:goggles') },
  { key: 'flowers:25', when: pages('flowers:25'), book: true },
  { key: 'seen:iceberg', when: seen('iceberg') },
  { key: 'seen:aurora', when: seen('aurora') },
  { key: 'first:rogue', when: noted('first:rogue') },
  { key: 'journal:VII', when: journal('VII') },
  { key: 'walk:frostspire', when: walk('hat:furHood') },
  { key: 'yeti:freed', when: (d) => ['freed', 'told'].includes(d.yeti?.stage) },   // the Yeti on Whaler's Fell (yeti.js)
  { key: 'seen:ghostShip', when: seen('ghostShip') },
  { key: 'sable:letter', when: rival(7) },
  { key: 'sable:kraken', when: rival(8) },
  { key: 'dive:deep', when: seen('eye') },          // …and what looked back at the lip of the Deep, open once that chapter is done
  { key: 'first:hull5', when: (d) => (d.upgrades?.hull || 0) >= 5 },
  // grandfather's ship (restore-rules.js): off the rock, and his cabin put back
  { key: 'ship:raised', when: (d) => (d.restore?.stage || 0) >= 1 },
  { key: 'ship:cabin', when: (d) => (d.restore?.stage || 0) >= 6 },
  { key: 'first:finale', when: noted('first:finale') },
  { key: 'flowers:all', when: pages('flowers:all'), book: true },
  { key: 'flowers:his', when: pages('flowers:his'), book: true },
  // his old crew (crew-rules.js): Pip's parcel comes home, and all six have stood on his deck
  { key: 'crew:parcel', when: (d) => d.home?.crew?.pip === 'done' },
  { key: 'crew:all', when: (d) => CREW_IDS.every((id) => d.home?.crew?.[id] === 'done') && (d.restore?.stage || 0) >= 7 },
  // not yet: Moon Island has no level (castaways went live with 16.2, the pen pal with 16.3)
  { key: 'walk:moon', when: () => false, ready: false },
  { key: 'seen:castaway', when: (d) => (d.sightings?.rescue?.saved || 0) > 0 }, // (brought home, not only seen: castaways.js)
  // the pen pal (pen-pal-rules.js): a letter over the side (or an answer had), and the meeting at Lanternfall
  { key: 'penpal:wrote', when: (d) => (d.sightings?.penpal?.stage || 0) >= 1 || (d.sightings?.penpal?.due || 0) > 0 },
  { key: 'penpal:met', when: (d) => (d.sightings?.penpal?.stage || 0) >= 7 },
  // past the edge of the chart (far-rules.js; docs/far-sea-text.md, section 10)
  { key: 'far:crossed', when: far((F) => F.trips > 0), far: true },
  { key: 'far:cairn', when: far((F) => F.cairn), far: true },
  { key: 'far:named', when: far((F) => namesGiven(F) > 0), far: true },
  { key: 'far:russet', when: noted('far:russet'), far: true },   // (noted as she presses it, and as the crew bring you home: home.js, far.js)
  { key: 'far:stores', when: noted('far:stores'), far: true },
  { key: 'far:north', when: far((F) => F.ports?.includes(VILLAGE_KEYS.north)), far: true },
  { key: 'far:south', when: far((F) => F.ports?.includes(VILLAGE_KEYS.south)), far: true },
  { key: 'far:harbor', when: far((F) => F.quay), far: true },    // (and Sable's pier: once they have raced you in, and shown you it)
  ...NAME_FIVES.map((n) => ({ key: `far:names${n}`, when: far((F) => !F.finished && namesGiven(F) >= n && namesGiven(F) < n + 5), far: true })),
  { key: 'far:house', when: far((F) => F.house >= FAR.house.shares), far: true },
  { key: 'far:map', when: far((F) => F.finished), far: true },
];
export const NEWS_KEYS = NEWS.map((n) => n.key);
/** The news the game can make today: "everything she can be told". */
export const READY_KEYS = NEWS.filter((n) => n.ready !== false && !n.book && !n.far).map((n) => n.key);

export const PER_VISIT = 3;     // cards a visit; the rest wait for the next time you dock
export const AWAY_DAYS = 3;     // away this long, and the visit opens with a line about it
export const WAVE_DAYS = 2;     // away this long, and she is at the end of the pier when you sail in
export const OLD_SAVE_NEWS = 3; // an old save is left with this much to tell

// Her gifts, by how much she has been told ('all': everything there is to tell today).
export const GIFTS = [
  { at: 5, id: 'hat:bobble' },
  { at: 15, id: 'boots:woolSocks' },
  { at: 24, id: 'top:jumper' },
  { at: 'all', id: 'neck:shawl' },
];

export const blankHome = () => ({ lastDay: 1, told: [], gifts: [], noted: {}, taught: false, flowers: { picked: {}, pressed: {} }, crew: {} });

/** Everything that has happened, in NEWS order. `d`: a save, or game.state. */
export function happened(d) {
  return NEWS.filter((n) => n.when(d)).map((n) => n.key);
}

/** What she hasn't heard yet, oldest first. */
export function toTell(d) {
  const told = new Set(d.home?.told || []);
  return happened(d).filter((k) => !told.has(k));
}

/** The next gift she has for you, or null. `told`: how many keys she has heard. */
export function giftDue(home) {
  const told = new Set(home.told), given = new Set(home.gifts);
  const all = READY_KEYS.every((k) => told.has(k));
  return GIFTS.find((G) => !given.has(G.id) && (G.at === 'all' ? all : told.size >= G.at)) || null;
}

/** Is the porch open? From the first dock at Port Haven after Journal I is found. */
export const porchOpen = (d) => (d.story?.journals || []).includes('I');

/**
 * A save's home record, filled for whatever the save has. A save from before
 * there was a porch has heard everything that already happened except the three
 * newest, so an old captain gets one full visit and not forty cards. `d` is the
 * whole save, which this reads (and doesn't change).
 */
export function normalizeHome(h, d) {
  const out = blankHome();
  if (!h || typeof h !== 'object') {
    const past = happened(d);
    out.lastDay = 0;   // (an old captain has been away a long time: she says so, and waves)
    out.told = past.slice(0, Math.max(0, past.length - OLD_SAVE_NEWS));
    return out;
  }
  out.lastDay = Number.isFinite(h.lastDay) ? h.lastDay : 0;
  out.told = Array.isArray(h.told) ? h.told.filter((k) => typeof k === 'string') : [];
  out.gifts = Array.isArray(h.gifts) ? h.gifts.filter((k) => typeof k === 'string') : [];
  out.noted = h.noted && typeof h.noted === 'object' ? h.noted : {};
  out.taught = !!h.taught;
  out.flowers = normalizeFlowers(h.flowers);
  out.crew = normalizeCrew(h.crew);
  return out;
}
