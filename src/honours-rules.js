// Honours, pure (docs/feature-plan.md, Phase 21): the game's achievements. Every honour is a rule
// over the save, worked out from what it keeps, the way Grandma's news is (home-news.js, whose
// helpers this shares). Here: the list, earned and how far along, what the page shows (hidden,
// secret, waiting), the rewards, an old save's catch-up and when a banner may show. No three.js and
// no DOM, so tools/check.mjs can run it in Node. The words are honours-text.js; the numbers HONOURS
// in config.js; the game's side (21.2) is honours.js.
//
// An honour: { id, group, when(d, W), count?(d, W), hidden?, secret?, waits?, proof(d, W) }
//   d        a save, or game.state (whose discovered and treasures are Sets: both are read)
//   W        honourFacts(world): the few facts about the world an honour needs
//   count    { n, of, from }: how far along, for the bar ("17 of 25"); `from` is where the bar starts
//   hidden   a blank stamp until earned (the story's); secret: not on the page at all until earned,
//            and never counted (the ridge walk's); waits: a later phase's, shown, counted and checked nowhere
//   proof    the smallest change to a fresh save that earns it: the check's proof, and debug.honour(id)
//
// state.honours = {
//   got      { [id]: day } earned, and the day (0: before the page was kept)
//   noted    { [key]: day } what happened that the save keeps nowhere else: 'storm' (tied up in a storm),
//            'night' (a chest opened after dark), 'port:<id>' (tied up there; <id> as first laid out)
//   fresh    ids earned since the page was last opened (the journal tab's dot)
//   caught   how many were entered quietly (an old save, a new honour) and not yet told of
// }
// Once earned, kept: nothing here takes an honour back. Ids are for good (tools/honours-ids.json).

import { HONOURS, UPGRADES, REFITS, ERUPTION, ASHORE_BIOMES, SECRET_ISLANDS, DIVE, FAR } from './config.js';
import { seen, journal, walk, noted } from './home-news.js';
import { LOG, SECRETS, UNDER, HIDDEN } from './sightings.js';
import { dived, blankSite } from './dive-rules.js';
import { CREW_IDS } from './crew-rules.js';
import { REFUGEE_QUESTS } from './eruption-rules.js';
import { LAUNCHED } from './restore-rules.js';
import { VILLAGE_KEYS } from './far-rules.js';
import { MET } from './pen-pal-rules.js';
import { paintInfo, PAINTS, keyOf } from './paints.js';
import { STYLES } from './cosmetics.js';
import { JOURNALS, REPORTS } from './story-text.js';

export const GROUPS = ['sea', 'story', 'sable', 'ashore', 'dive', 'life', 'port', 'far'];
// one stamp for each group, not one for each honour (drawn by ui/icons.js HONOUR_ART, 21.3)
export const STAMPS = { sea: 'anchor', story: 'book', sable: 'sail', ashore: 'boot', dive: 'helmet', life: 'tail', port: 'lantern', far: 'compass' };
// the five landmarks' walks: the chest at the top of each, and what was in it
export const SUMMIT_HATS = ['hat:flowerCrown', 'hat:souwester', 'hat:circlet', 'hat:goggles', 'hat:furHood'];

// ------------------------------------------------------------------ reading a save
const ids = (x) => (x instanceof Set ? [...x] : Array.isArray(x) ? x : []);
const n0 = (x) => (Number.isFinite(x) ? x : 0);
const mine = (key) => (d) => !!d.honours?.noted?.[key];
const LOG_KINDS = LOG.filter((k) => !SECRETS.includes(k));
const REPORT_KINDS = Object.keys(REPORTS).filter((k) => !SECRETS.includes(k));
/** A port as first laid out: the camp on Saffron Reach is Saltmarsh's (eruption-rules.js movePort). */
const firstPort = (W, id) => (id === W.moved.to ? W.moved.from : id);
/** Islands whose chest is open (an island's record, state.ashore[id]; the wreck's is no island's). */
const chestsOpen = (d) => Object.entries(d.ashore || {}).filter(([, r]) => r?.chest).map(([k]) => Number(k)).filter(Number.isInteger);
const reported = (d) => REPORT_KINDS.filter((k) => d.quests?.reports?.[k]?.state === 'done');
const runOf = (d, id) => (id == null ? null : d.ashore?.[id]?.run || null);

/** The towns you have walked, by their ports' first ids. Saltmarsh's went with the eruption: afterwards, landing on what is left of it counts. */
export const townsWalked = (d, W) => W.ports.filter((id) => n0(d.towns?.[W.towns[id]]?.walked) > 0 || (id === W.moved.from && !!d.ashore?.[id]?.visited));
/** …and whose bench you have sat on (or, at Old Saltmarsh, found what waited by it: ashore/town-bench.js). */
export const benchesSat = (d, W) => W.ports.filter((id) => !!d.towns?.[W.towns[id]]?.top);

/**
 * The ports you have tied up at, by their first ids: noted on `dock` (21.2), and, for an old save, every port
 * whose quest board has been drawn (a board is drawn the first time you tie up there: ui/port.js openPort).
 */
export function portsDocked(d, W) {
  const at = new Set(Object.keys(d.quests?.boards || {}).map((k) => firstPort(W, Number(k))));
  for (const k of Object.keys(d.honours?.noted || {})) if (k.startsWith('port:')) at.add(firstPort(W, Number(k.slice(5))));
  return W.ports.filter((id) => at.has(id));
}
/** The ports that have cheered a rocket, by their first ids. */
const cheeredBy = (d, W) => { const c = new Set(ids(d.fireworks?.cheered).map((id) => firstPort(W, id))); return W.ports.filter((id) => c.has(id)); };
/** The kinds of island (biomes) you have opened a chest on, of those that have one. */
const kindsOpened = (d, W) => { const got = new Set(chestsOpen(d).map((id) => W.biome[id])); return W.kinds.filter((k) => got.has(k)); };
const bought = (d) => (d.paints || []).some((k) => { const [kind, id] = String(k).split(':'); const p = paintInfo(kind, id); return p && !p.earn; });
const shipshape = (d) => UPGRADES.filter((U) => n0(d.upgrades?.[U.key]) >= U.tiers.length - 1).length;

// ------------------------------------------------------------------ writing a proof
const obj = (o, ...path) => path.reduce((a, k) => (a[k] && typeof a[k] === 'object' ? a[k] : (a[k] = {})), o);
function put(d, key, add) {
  if (d[key] instanceof Set) for (const x of add) d[key].add(x);
  else d[key] = [...new Set([...ids(d[key]), ...add])];
}
const atLeast = (o, key, v) => { o[key] = Math.max(n0(o[key]), v); };
const island = (d, id) => {
  const A = obj(d, 'ashore');
  if (!A[id] || typeof A[id] !== 'object') A[id] = { visited: false, coins: [], caches: [], chest: false, lv: 0 };
  return A[id];
};
const openChests = (d, list) => { for (const id of list) Object.assign(island(d, id), { visited: true, chest: true }); };
const sight = (d, kind, n = 1) => { const S = obj(d, 'sightings', 'seen'); S[kind] = { day: 1, near: '', ...S[kind], n: Math.max(n0(S[kind]?.n), n) }; };
const wear = (d, list) => put(d, 'wardrobe', list);
const runDone = (d, id, all) => { const R = island(d, id); R.visited = true; R.run = { best: 0, ...R.run, done: true, all: !!(all || R.run?.all) }; };

// ------------------------------------------------------------------ the list
const H = HONOURS;
const between = (n, of, from = 0) => ({ n: Math.max(from, Math.min(n, of)), of, from });
const km = (d) => n0(d.stats?.distance) / 1000;

const SEA = [
  { id: 'sea:landfall', when: (d, W) => ids(d.discovered).some((id) => id !== W.home), proof: (d, W) => put(d, 'discovered', [W.islands.find((id) => id !== W.home)]) },
  { id: 'sea:chart25', when: (d) => ids(d.discovered).length >= H.chart, count: (d) => between(ids(d.discovered).length, H.chart),
    proof: (d, W) => put(d, 'discovered', W.islands.slice(0, H.chart)) },
  { id: 'sea:chartAll', when: (d, W) => { const s = new Set(ids(d.discovered)); return W.islands.every((id) => s.has(id)); },
    count: (d, W) => { const s = new Set(ids(d.discovered)); return between(W.islands.filter((id) => s.has(id)).length, W.islands.length); },
    proof: (d, W) => put(d, 'discovered', W.islands) },
  { id: 'sea:ports', when: (d, W) => portsDocked(d, W).length === W.ports.length, count: (d, W) => between(portsDocked(d, W).length, W.ports.length),
    proof: (d, W) => { for (const id of W.ports) obj(d, 'honours', 'noted')[`port:${id}`] = 1; } },
  // six distances, a ladder: each rung's bar runs from the rung before it
  ...H.km.map((k, i) => ({ id: `sea:km${k}`, when: (d) => km(d) >= k, count: (d) => between(Math.floor(km(d)), k, H.km[i - 1] || 0),
    proof: (d) => atLeast(obj(d, 'stats'), 'distance', k * 1000) })),
  { id: 'sea:treasures', when: (d, W) => { const s = new Set(ids(d.treasures)); return W.treasures.every((id) => s.has(id)); },
    count: (d, W) => { const s = new Set(ids(d.treasures)); return between(W.treasures.filter((id) => s.has(id)).length, W.treasures.length); },
    proof: (d, W) => put(d, 'treasures', W.treasures) },
  { id: 'sea:wreck', when: (d) => n0(d.stats?.wrecks) > 0, proof: (d) => atLeast(obj(d, 'stats'), 'wrecks', 1) },
  { id: 'sea:rogue', when: noted('first:rogue'), proof: (d) => { obj(d, 'home', 'noted')['first:rogue'] = 1; } },
  { id: 'sea:shipshape', when: (d) => shipshape(d) === UPGRADES.length, count: (d) => between(shipshape(d), UPGRADES.length),
    proof: (d) => { for (const U of UPGRADES) atLeast(obj(d, 'upgrades'), U.key, U.tiers.length - 1); } },
  { id: 'sea:anchor', when: (d) => n0(d.upgrades?.anchor) >= REFITS.length - 1, proof: (d) => atLeast(obj(d, 'upgrades'), 'anchor', REFITS.length - 1) },
  { id: 'sea:storm', when: mine('storm'), proof: (d) => { obj(d, 'honours', 'noted').storm = 1; } },
];

const STORY = [
  { id: 'story:anchor', when: (d) => d.story?.flags?.anchor === 'fitted', proof: (d) => { obj(d, 'story', 'flags').anchor = 'fitted'; } },
  { id: 'story:journals', when: (d) => JOURNALS.every((J) => journal(J.id)(d)), proof: (d) => { const S = obj(d, 'story'); S.journals = [...new Set([...(S.journals || []), ...JOURNALS.map((J) => J.id)])]; } },
  { id: 'story:letters', when: (d) => !!d.story?.flags?.letters, proof: (d) => { obj(d, 'story', 'flags').letters = true; } },
  { id: 'story:eruption', when: (d) => d.eruption?.stage === 'done', proof: (d) => { obj(d, 'eruption').stage = 'done'; } },
  { id: 'story:town', when: (d) => d.eruption?.stage === 'done' && n0(d.eruption.quests) >= REFUGEE_QUESTS.length,
    proof: (d) => { const E = obj(d, 'eruption'); E.stage = 'done'; atLeast(E, 'quests', REFUGEE_QUESTS.length); } },
  { id: 'story:raised', when: (d) => n0(d.restore?.stage) >= 1, proof: (d) => atLeast(obj(d, 'restore'), 'stage', 1) },
  { id: 'story:launched', when: (d) => n0(d.restore?.stage) >= LAUNCHED, proof: (d) => atLeast(obj(d, 'restore'), 'stage', LAUNCHED) },
  { id: 'story:crew', when: (d) => CREW_IDS.every((id) => d.home?.crew?.[id] === 'done'), proof: (d) => { const C = obj(d, 'home', 'crew'); for (const id of CREW_IDS) C[id] = 'done'; } },
  // Grandma has heard it all: her shawl is the gift for everything there is to tell (home-news.js GIFTS)
  { id: 'story:porch', when: walk('neck:shawl'), proof: (d) => wear(d, ['neck:shawl']) },
].map((h) => ({ ...h, hidden: true }));

const SABLE = [
  { id: 'sable:met', when: (d) => !!d.rival?.flags?.met, proof: (d) => { obj(d, 'rival', 'flags').met = true; } },
  { id: 'sable:win', when: (d) => n0(d.rival?.wins) >= 1, proof: (d) => atLeast(obj(d, 'rival'), 'wins', 1) },
  { id: 'sable:wins', when: (d) => n0(d.rival?.wins) >= H.wins, count: (d) => between(n0(d.rival?.wins), H.wins), proof: (d) => atLeast(obj(d, 'rival'), 'wins', H.wins) },
  { id: 'sable:lifeline', hidden: true, when: (d) => !!d.rival?.flags?.title, proof: (d) => { obj(d, 'rival', 'flags').title = 'Lifeline'; } },
];

const ASHORE = [
  { id: 'ashore:first', when: (d) => Object.values(d.ashore || {}).some((r) => r?.visited), proof: (d, W) => { island(d, W.chests[0]).visited = true; } },
  { id: 'ashore:chests10', when: (d, W) => chestsOpen(d).filter((id) => id in W.biome).length >= H.chests,
    count: (d, W) => between(chestsOpen(d).filter((id) => id in W.biome).length, H.chests), proof: (d, W) => openChests(d, W.chests.slice(0, H.chests)) },
  { id: 'ashore:chestsAll', when: (d, W) => { const s = new Set(chestsOpen(d)); return W.chests.every((id) => s.has(id)); },
    count: (d, W) => { const s = new Set(chestsOpen(d)); return between(W.chests.filter((id) => s.has(id)).length, W.chests.length); },
    proof: (d, W) => openChests(d, W.chests) },
  { id: 'ashore:biomes', when: (d, W) => kindsOpened(d, W).length === W.kinds.length, count: (d, W) => between(kindsOpened(d, W).length, W.kinds.length),
    proof: (d, W) => openChests(d, W.kinds.map((k) => W.chests.find((id) => W.biome[id] === k))) },
  { id: 'ashore:landmarks', when: (d) => SUMMIT_HATS.every((h) => walk(h)(d)), count: (d) => between(SUMMIT_HATS.filter((h) => walk(h)(d)).length, SUMMIT_HATS.length),
    proof: (d) => wear(d, SUMMIT_HATS) },
  { id: 'ashore:flowers10', when: (d) => Object.keys(d.home?.flowers?.pressed || {}).length >= H.flowers,
    count: (d) => between(Object.keys(d.home?.flowers?.pressed || {}).length, H.flowers),
    proof: (d, W) => { const P = obj(d, 'home', 'flowers', 'pressed'); for (const id of W.chests.slice(0, H.flowers)) P[id] ??= 1; } },
  // a page from every kind of island: noted by home.js as it's pressed (the book's own reward, ashore/flowers.js)
  { id: 'ashore:flowersAll', when: noted('flowers:all'), proof: (d) => { obj(d, 'home', 'noted')['flowers:all'] = 1; } },
  { id: 'ashore:night', when: mine('night'), proof: (d) => { obj(d, 'honours', 'noted').night = 1; } },
  { id: 'ashore:idol', hidden: true, when: (d, W) => !!runOf(d, W.tumbledown)?.done, proof: (d, W) => runDone(d, W.tumbledown, false) },
  { id: 'ashore:idolAll', hidden: true, when: (d, W) => !!runOf(d, W.tumbledown)?.all, proof: (d, W) => runDone(d, W.tumbledown, true) },
  // the avalanche off Frostspire (Phase 19)
  { id: 'frost:avalanche', when: (d, W) => !!runOf(d, W.frost)?.done, proof: (d, W) => runDone(d, W.frost, false) },
  { id: 'frost:all', when: (d, W) => !!runOf(d, W.frost)?.all, proof: (d, W) => runDone(d, W.frost, true) },
  // the ridge walk: nothing in the game may point to it, so it is on the page only once earned, and counts for nothing
  { id: 'ridge', secret: true, when: (d) => d.quests?.reports?.ridge?.state === 'done', proof: (d) => { obj(d, 'quests', 'reports').ridge = { state: 'done', port: 0, day: 1 }; } },
];

// under the keel (Phase 23): read from state.dive and the log's cards, never state.ashore
const COMPANY = UNDER.filter((k) => !HIDDEN.includes(k));
const company = (d) => COMPANY.filter((k) => seen(k)(d)).length;
const divesOpened = (d, W) => W.dives.filter((id) => !!d.dive?.sites?.[id]?.chest).length;
const diveSite = (d, id, r) => { const S = obj(d, 'dive', 'sites'); S[id] = { ...blankSite(), ...S[id], seen: true, visited: true, ...r }; };
const DIVES = [
  { id: 'dive:first', when: dived, proof: (d, W) => diveSite(d, W.dives[0]) },
  { id: 'dive:all', when: (d, W) => divesOpened(d, W) === W.dives.length, count: (d, W) => between(divesOpened(d, W), W.dives.length),
    proof: (d, W) => { for (const id of W.dives) diveSite(d, id, { chest: true }); } },
  { id: 'dive:life', when: (d) => company(d) === COMPANY.length, count: (d) => between(company(d), COMPANY.length), proof: (d) => { for (const k of COMPANY) sight(d, k); } },
  // what looks up at the lip of the Deep: there is no lip until Sable's last chapter is done, so not a word of it before
  { id: 'dive:eye', hidden: true, when: seen('eye'), proof: (d) => sight(d, 'eye') },
];

const LIFE = [
  { id: 'life:first', when: (d) => LOG_KINDS.some((k) => seen(k)(d)), proof: (d) => sight(d, LOG_KINDS[0]) },
  { id: 'life:log', when: (d) => LOG_KINDS.every((k) => seen(k)(d)), count: (d) => between(LOG_KINDS.filter((k) => seen(k)(d)).length, LOG_KINDS.length),
    proof: (d) => { for (const k of LOG_KINDS) sight(d, k); } },
  { id: 'life:whales', when: (d) => n0(d.sightings?.seen?.whale?.n) >= H.whales, count: (d) => between(n0(d.sightings?.seen?.whale?.n), H.whales), proof: (d) => sight(d, 'whale', H.whales) },
  { id: 'life:ghost', when: (d) => n0(d.sightings?.seen?.ghostShip?.n) >= H.ghost, count: (d) => between(n0(d.sightings?.seen?.ghostShip?.n), H.ghost), proof: (d) => sight(d, 'ghostShip', H.ghost) },
  { id: 'life:aurora', when: seen('aurora'), proof: (d) => sight(d, 'aurora') },
  { id: 'life:rescue', when: (d) => n0(d.sightings?.rescue?.saved) >= H.rescue, count: (d) => between(n0(d.sightings?.rescue?.saved), H.rescue),
    proof: (d) => atLeast(obj(d, 'sightings', 'rescue'), 'saved', H.rescue) },
  { id: 'life:penpal', hidden: true, when: (d) => n0(d.sightings?.penpal?.stage) >= MET, proof: (d) => atLeast(obj(d, 'sightings', 'penpal'), 'stage', MET) },
  { id: 'life:reports', when: (d) => reported(d).length >= H.reports, count: (d) => between(reported(d).length, H.reports),
    proof: (d) => { const R = obj(d, 'quests', 'reports'); for (const k of REPORT_KINDS.slice(0, H.reports)) R[k] = { state: 'done', port: 0, day: 1 }; } },
];

// board jobs handed in: stats.quests, counted by quests.js complete() since the boards began (not the old crew's, nor the town's)
const jobs = (d) => n0(d.stats?.quests);
const NEW_TOWN = 'New Saltmarsh';   // (its record's key: town-record.js; eruption-text.js NAMES.new)
const PORT = [
  { id: 'port:jobs10', when: (d) => jobs(d) >= H.jobs[0], count: (d) => between(jobs(d), H.jobs[0]), proof: (d) => atLeast(obj(d, 'stats'), 'quests', H.jobs[0]) },
  { id: 'port:jobs50', when: (d) => jobs(d) >= H.jobs[1], count: (d) => between(jobs(d), H.jobs[1], H.jobs[0]), proof: (d) => atLeast(obj(d, 'stats'), 'quests', H.jobs[1]) },
  { id: 'port:purse', when: (d) => n0(d.banked) >= H.purse, count: (d) => between(n0(d.banked), H.purse), proof: (d) => atLeast(d, 'banked', H.purse) },
  { id: 'port:wardrobe', when: (d) => (d.wardrobe || []).length >= H.wardrobe, count: (d) => between((d.wardrobe || []).length, H.wardrobe),
    proof: (d) => wear(d, STYLES.filter((s) => s.source !== 'starter').slice(0, H.wardrobe).map((s) => s.id)) },
  { id: 'port:paint', when: bought, proof: (d) => put(d, 'paints', [keyOf(PAINTS.find((p) => !p.earn))]) },
  { id: 'port:cheer', when: (d) => ids(d.fireworks?.cheered).length > 0, proof: (d, W) => { const F = obj(d, 'fireworks'); F.cheered = [...new Set([...ids(F.cheered), W.home])]; } },
  { id: 'port:cheerAll', when: (d, W) => cheeredBy(d, W).length === W.ports.length, count: (d, W) => between(cheeredBy(d, W).length, W.ports.length),
    proof: (d, W) => { const F = obj(d, 'fireworks'); F.cheered = [...new Set([...ids(F.cheered), ...W.ports])]; } },
  { id: 'port:finale', when: noted('first:finale'), proof: (d) => { obj(d, 'home', 'noted')['first:finale'] = 1; } },
  // the towns on foot (Phase 22.6): the home sea's (a far port's walk is in the same record, under a key of its own)
  { id: 'port:shore', when: (d, W) => Object.values(W.towns).some((name) => n0(d.towns?.[name]?.walked) > 0), proof: (d, W) => { obj(d, 'towns', W.towns[W.home]).walked = 1; } },
  { id: 'port:streets', when: (d, W) => townsWalked(d, W).length === W.ports.length, count: (d, W) => between(townsWalked(d, W).length, W.ports.length),
    proof: (d, W) => { for (const id of W.ports) atLeast(obj(d, 'towns', W.towns[id]), 'walked', 1); } },
  { id: 'port:seats', when: (d, W) => benchesSat(d, W).length === W.ports.length, count: (d, W) => between(benchesSat(d, W).length, W.ports.length),
    proof: (d, W) => { for (const id of W.ports) obj(d, 'towns', W.towns[id]).top = true; } },
  // (New Saltmarsh is no tenth town: walked and sat in it counts for none of the three above. Its bench is kept only once the bell hangs: town-tops.js `from`)
  { id: 'port:newbell', hidden: true, when: (d) => !!d.towns?.[NEW_TOWN]?.top, proof: (d) => { obj(d, 'towns', NEW_TOWN).top = true; } },
];

// past the edge of the chart (Phase 24.8): read from state.far alone, whose islands have the home sea's numbers and keys of their own (far-rules.js)
/** How many islands past the edge are yours to name: all but the harbour, the two villages and the one he named (the check counts them in the real far sea). */
export const FAR_TO_NAME = FAR.islands - 4;
const farNames = (d) => Object.keys(d.far?.names || {}).length;
const VILLAGES = Object.values(VILLAGE_KEYS);
const farPorts = (d) => (d.far?.harbour ? 1 : 0) + VILLAGES.filter((k) => ids(d.far?.ports).includes(k)).length;
const nameFar = (d, n) => { const N = obj(d, 'far', 'names'); for (let i = 1; Object.keys(N).length < n; i++) if (!VILLAGES.includes(`far:${i}`)) N[`far:${i}`] ??= `Isle ${String.fromCharCode(64 + i % 26 + 1)}${i > 25 ? 'a' : ''}`; };
const PAST = [
  { id: 'far:crossed', when: (d) => n0(d.far?.trips) > 0, proof: (d) => { const F = obj(d, 'far'); F.open = true; atLeast(F, 'trips', 1); } },
  { id: 'far:cairn', hidden: true, when: (d) => !!d.far?.cairn, proof: (d) => { obj(d, 'far').cairn = true; } },
  { id: 'far:named', when: (d) => farNames(d) > 0, proof: (d) => nameFar(d, 1) },
  // (the day it was finished is kept: far-rules.js finishMap)
  { id: 'far:map', when: (d) => n0(d.far?.finished) > 0, count: (d) => between(n0(d.far?.finished) > 0 ? FAR_TO_NAME : farNames(d), FAR_TO_NAME),
    proof: (d) => { nameFar(d, FAR_TO_NAME); atLeast(obj(d, 'far'), 'finished', 1); } },
  { id: 'far:harbour', hidden: true, when: (d) => !!d.far?.harbour, proof: (d) => { obj(d, 'far').harbour = true; } },
  { id: 'far:ports', when: (d) => farPorts(d) === 1 + VILLAGES.length, count: (d) => between(farPorts(d), 1 + VILLAGES.length),
    proof: (d) => { const F = obj(d, 'far'); F.harbour = true; F.ports = [...VILLAGES]; } },
  { id: 'far:house', hidden: true, when: (d) => n0(d.far?.house) >= FAR.house.shares, proof: (d) => atLeast(obj(d, 'far'), 'house', FAR.house.shares) },
];

// Waiting for their phase (20.5): written now, shown, counted and checked nowhere. The phase that builds it drops
// `waits` and adds the ids to tools/honours-ids.json (19.5 did so for the avalanche's two, now in ASHORE above).
const WAITING = [
  { id: 'yeti:freed', group: 'ashore', hidden: true, when: (d) => ['freed', 'told'].includes(d.yeti?.stage), proof: (d) => { const Y = obj(d, 'yeti'); if (!['freed', 'told'].includes(Y.stage)) Y.stage = 'freed'; } },
  { id: 'yeti:clean', group: 'ashore', hidden: true, when: (d) => ['freed', 'told'].includes(d.yeti?.stage) && d.yeti.best === 0,
    proof: (d) => { const Y = obj(d, 'yeti'); if (!['freed', 'told'].includes(Y.stage)) Y.stage = 'freed'; Y.best = 0; } },
];

const grouped = (group, list) => list.map((h) => ({ group, ...h }));
export const HONOUR_LIST = [
  ...grouped('sea', SEA), ...grouped('story', STORY), ...grouped('sable', SABLE), ...grouped('ashore', ASHORE),
  ...grouped('dive', DIVES),
  ...grouped('life', LIFE), ...grouped('port', PORT), ...grouped('far', PAST), ...WAITING,
];
export const HONOUR_IDS = HONOUR_LIST.map((h) => h.id);
const BY_ID = new Map(HONOUR_LIST.map((h) => [h.id, h]));
export const honour = (id) => BY_ID.get(id) || null;
/** In play: not waiting for its phase. */
export const LIVE = HONOUR_LIST.filter((h) => !h.waits);
/** What counts towards the total ("23 of 55") and the rewards: in play and not the secret. */
export const COUNTED = LIVE.filter((h) => !h.secret);
export const TOTAL = COUNTED.length;

// ------------------------------------------------------------------ the world's facts
/**
 * The few facts about the world an honour needs, made once by the game (and by the check from realWorld()).
 * `sites`: the dive sites (placeSites in dive-rules.js; the game's are game.dive.sites, placed before the mountain moves anything).
 *   home       Port Haven's id
 *   islands    every island's id (charting the whole sea)
 *   ports      the ports as first laid out (world.firstPorts): Saltmarsh counts, wherever its port is now
 *   moved      { from, to }: Saltmarsh's port, and the camp it moves to (ERUPTION)
 *   towns      { [port's id]: its name as first laid out }, as the save's record of the towns has them (town-record.js)
 *   treasures  every island with treasure in its shallows
 *   chests     every island with a chest a captain can open: the landable ones, and Old Saltmarsh (whose chest
 *              is there once the mountain has woken), but not Saffron Reach (a port by then, so its chest is
 *              out of reach to anyone who didn't land before), the Yeti's island (no chest) or the ridge walk
 *              (nothing may point to it)
 *   biome      { [id]: biome } for every island, Old Saltmarsh as the volcanic island it becomes
 *   kinds      the biomes the chests are on
 *   dives      every dive site with a chest (the lip of the Deep has none)
 *   tumbledown, frost   the ids of Tumbledown Key and Frostspire (their runs)
 * Works the same on a world before or after applyEruption.
 */
export function honourFacts(world, sites) {
  const first = new Set((world.firstPorts || world.ports).map((I) => I.id));
  const biome = {};
  for (const I of world.islands) biome[I.id] = I.id === ERUPTION.from ? 'volcanic' : I.biome;
  const chest = (I) => I.id === ERUPTION.from ||
    (!first.has(I.id) && I.id !== ERUPTION.to && !I.isReef && !I.wreck && !I.yeti && I.name !== SECRET_ISLANDS.ridge && ASHORE_BIOMES.has(biome[I.id]));
  const chests = world.islands.filter(chest).map((I) => I.id);
  return {
    home: world.home.id,
    islands: world.islands.map((I) => I.id),
    ports: [...first],
    towns: Object.fromEntries((world.firstPorts || world.ports).map((I) => [I.id, (I.id === ERUPTION.from && world.before?.A.name) || I.name])),
    moved: { from: ERUPTION.from, to: ERUPTION.to },
    treasures: world.islands.filter((I) => I.treasure).map((I) => I.id),
    chests, biome,
    dives: sites.filter((s) => !DIVE.kinds[s.kind].bare).map((s) => s.id),
    kinds: [...ASHORE_BIOMES].filter((k) => chests.some((id) => biome[id] === k)),
    tumbledown: world.tumbledown?.id ?? null,
    frost: world.islands.find((I) => I.landmark === 'frost')?.id ?? null,
  };
}

// ------------------------------------------------------------------ earned and how far along
/** Every honour in play whose rule holds for this save now (not what the record has kept). */
export function earned(d, W) {
  return LIVE.filter((h) => h.when(d, W)).map((h) => h.id);
}

/** Earned now and not yet in the record: what a look enters. */
export function newly(d, W) {
  const got = d.honours?.got || {};
  return earned(d, W).filter((id) => !(id in got));
}

/**
 * How far along a counted honour is, for the bar: { n, of, from }, never past its total; a whole bar once it
 * is in the record (spending the gold doesn't take it back). Null for one with no count, or hidden and not earned.
 */
export function progress(d, W, id) {
  const h = honour(id);
  if (!h?.count) return null;
  const c = h.count(d, W), got = id in (d.honours?.got || {});
  if (got) return { n: c.of, of: c.of, from: c.from };
  return h.hidden ? null : c;
}

/** How many honours the record holds that count (never the secret, never a waiting one). */
export function score(rec) {
  const got = rec?.got || {};
  return COUNTED.filter((h) => h.id in got).length;
}

/**
 * The page's rows, group by group: { id, group, earned, day, blank, progress }. Waiting ones are not there;
 * the secret one only once earned; a hidden one not yet earned is a blank stamp (`blank`: no name, no line).
 */
export function listed(d, W) {
  const got = d.honours?.got || {};
  return LIVE.filter((h) => !h.secret || h.id in got).map((h) => {
    const has = h.id in got;
    return { id: h.id, group: h.group, earned: has, day: has ? got[h.id] : null, blank: !!h.hidden && !has, progress: progress(d, W, h.id) };
  });
}

// ------------------------------------------------------------------ entering them
export const blankHonours = () => ({ got: {}, noted: {}, fresh: [], caught: 0 });

/** A save's record, whatever came in. An old save's is empty: the game's first look enters what it has earned, quietly. */
export function normalizeHonours(h) {
  const out = blankHonours();
  if (!h || typeof h !== 'object') return out;
  const days = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Number.isFinite(v) && v >= 0).map(([k, v]) => [k, Math.floor(v)]));
  out.got = days(h.got);
  out.noted = days(h.noted);
  out.fresh = [...new Set(Array.isArray(h.fresh) ? h.fresh.filter((id) => typeof id === 'string' && id in out.got) : [])];
  out.caught = Number.isFinite(h.caught) ? Math.max(0, Math.floor(h.caught)) : 0;
  return out;
}

/**
 * Look the save over and enter what it has newly earned. Loud (as you play): with today's day, and fresh for
 * the tab's dot; the ids come back for their banners. Quiet (the first look after a load: an old save, or a
 * save that a later phase has given new honours): day 0, "before the page was kept", no banners, and counted
 * in `caught` for the one banner that says how many. `d.honours` must be a record (normalizeHonours).
 */
export function look(d, W, day, quiet = false) {
  const rec = d.honours, add = newly(d, W);
  for (const id of add) rec.got[id] = quiet ? 0 : Math.max(1, Math.floor(day) || 1);
  if (quiet) rec.caught += add.filter((id) => !honour(id).secret).length;
  else rec.fresh.push(...add);
  return add;
}

// ------------------------------------------------------------------ rewards
/** The rewards (HONOURS.rewards, paint yard keys 'kind:id') due at this record's count and not yet owned. */
export function rewardsDue(rec, owned = []) {
  const n = score(rec), have = new Set(owned);
  return HONOURS.rewards.filter((R) => n >= R.at && !have.has(R.key));
}

/** The next reward and how far off it is, for the page's head; null once all three are given. */
export function nextReward(rec) {
  const n = score(rec), R = HONOURS.rewards.find((r) => r.at > n);
  return R ? { ...R, left: R.at - n } : null;
}

// ------------------------------------------------------------------ when a banner may show
/**
 * May a banner show now? Never while the ship is going down, a story card is up, or a race with Sable, a
 * boulder run, the Yeti's fight or the eruption's trips are on: the honour is earned and saved at once, and
 * its banner waits. ctx = { mode (game.mode), card, race, run, fight, trip } (each true while it is on).
 */
export function canShow(ctx) {
  if (!ctx || ['title', 'wrecking', 'wrecked'].includes(ctx.mode)) return false;
  return !ctx.card && !ctx.race && !ctx.run && !ctx.fight && !ctx.trip;
}
