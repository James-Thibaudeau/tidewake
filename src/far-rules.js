// The far sea's rules (Phase 24: docs/feature-plan.md, "Past the edge of the chart"): what the
// far sea's islands look like by where they lie, which one has his last cairn, when the edge
// opens and to which ship, provisions and their sums, how a voyage ends, what a far island's
// name may be and the names suggested for it, the save's record and the house's shares.
// The numbers are FAR in config.js; the far sea's zones and bands are FAR_SEA in sea-zones.js;
// world.js builds the far sea itself (`new World(FAR.seed, 'far')`).
//
// Pure: no three.js and no DOM, so tools/check.mjs (`far`) runs it in Node. No words: the far
// sea's lines are far-text.js, written after docs/far-sea-text.md is approved. A rule that
// refuses something says why with a key, never a line.
import { FAR, DAY_LENGTH, ASHORE_BIOMES, EDGE } from './config.js';
import { mulberry32 } from './util.js';
import { canSwitch } from './restore-rules.js';
import { PREFIX, suffixesFor } from './island-names.js';

// ---- the islands

// What a far island is, by how far north it lies (`lat`: 1 at the north edge, -1 at the south,
// with a little jitter): cold and rock in the north, the tropics in the south, and the russet
// isles (temperate islands in autumn) everywhere between, about a third of the sea. Each row
// is [look, share]; a look is a biome, or 'russet'.
export const FAR_LOOKS = {
  north: [['cold', 0.5], ['rocky', 0.3], ['russet', 0.2]],
  middle: [['russet', 0.4], ['temperate', 0.2], ['rocky', 0.25], ['volcanic', 0.15]],
  south: [['tropical', 0.5], ['russet', 0.25], ['temperate', 0.15], ['volcanic', 0.1]],
};

/** A far island's look ('russet' or a biome) from z / FAR.half (+ south) and two dice. */
export function farLook(zr, jitter, roll) {
  const lat = -zr + (jitter - 0.5) * 0.35;
  const rows = lat > 0.45 ? FAR_LOOKS.north : lat < -0.45 ? FAR_LOOKS.south : FAR_LOOKS.middle;
  for (const [look, share] of rows) { roll -= share; if (roll < 0) return look; }
  return rows[rows.length - 1][0];
}

/**
 * An island a cairn could stand on: an ordinary one you can land on with no refit to the anchor
 * (a temperate island, russet ones included: REFITS in config.js opens every other biome), so
 * nothing but the crossing stands between you and his page.
 */
const landable = (I) => !I.port && !I.isReef && !I.landmark && I.biome === 'temperate' && ASHORE_BIOMES.has(I.biome);

/**
 * His last cairn's island: of the islands a cairn could stand on, the one whose shore is nearest
 * the way in (`at`, FAR.wayIn). Placed by this rule, not by hand: the island stays an ordinary one
 * with one spot added (24.5).
 */
export function cairnIsland(islands, at = FAR.wayIn) {
  let best = null, bd = Infinity;
  for (const I of islands) {
    if (!landable(I)) continue;
    const d = Math.hypot(I.x - at.x, I.z - at.z) - I.r;
    if (d < bd) { bd = d; best = I; }
  }
  return best;
}

/**
 * The key an island's record is kept under in state.ashore: its id at home (as it always was),
 * `far:<id>` in the far sea. Never its name, so an island renamed keeps its record.
 */
export const recordKey = (sea, I) => (sea === 'far' ? `far:${I.id}` : I.id);

// ---- the edge

/**
 * May this ship sail past the edge of the chart? null if she may, or why not:
 *   'own'     your own boat: the current at the edge turns her, as it always has
 *   'notYet'  his ship isn't launched, or the sail with Grandma isn't done (canSwitch)
 *   'stores'  not enough provisions aboard for the crossing and a day past it
 * `ship` is 'his' or 'own', `restore` the save's record of his ship (state.restore).
 */
export function mayCross({ ship, stores, restore }) {
  if (ship !== 'his') return 'own';
  if (!canSwitch(restore)) return 'notYet';
  if (!(stores >= FAR.stores.crossing + 1)) return 'stores';
  return null;
}

/** The provisions left once the crossing out is made: its days come out of the lockers. */
export const afterCrossing = (stores) => Math.max(0, stores - FAR.stores.crossing);

/** Is (x, z) in the edge's current, in a sea `half` metres each way (boat.js turns a boat there)? */
export const inCurrent = (x, z, half) => Math.max(Math.abs(x), Math.abs(z)) > half - EDGE;

/**
 * Where the edge at (x, z) leads, in the sea `sea` (`half` metres each way), or null where it leads
 * nowhere (or (x, z) is not at an edge): every edge of the home sea leads to the far sea; of the far
 * sea's, only the near (west) one, the one you came in by, leads home. The rest turn you, as ever.
 */
export function edgeLeadsTo(sea, x, z, half) {
  if (!inCurrent(x, z, half)) return null;
  if (sea !== 'far') return 'far';
  return -x >= Math.abs(z) ? 'home' : null;
}

/** The heading straight out across the edge nearest (x, z) (heading 0 runs to +z, π/2 to +x, as the boat's). */
export const outward = (x, z) => (Math.abs(x) >= Math.abs(z) ? (x > 0 ? Math.PI / 2 : -Math.PI / 2) : z > 0 ? 0 : Math.PI);

/**
 * The calendar once a crossing is made, from `day` and the hour `dayT` it set out at: out, the
 * crossing's days on, at the same hour; home, the same day at dusk (FAR.crossing.dusk), or as it is
 * if that is already past: the crossing home takes no provisions, and comes in at dusk if it can.
 */
export function crossingEnds(to, day, dayT) {
  if (to === 'far') return { day: day + FAR.stores.crossing, dayT };
  return { day, dayT: Math.max(dayT, FAR.crossing.dusk) };
}

/**
 * Where a voyage saved now says the boat is: during a crossing (`crossing`: { from, x, z, heading }),
 * the edge it left, in the sea it left, so a reload starts at that edge again (the crossing's days are
 * only taken from the lockers at its end); otherwise the sea it is in (`sea`) and where it is (`boat`).
 */
export function voyageAt(sea, boat, crossing = null) {
  if (crossing) return { sea: crossing.from, x: crossing.x, z: crossing.z, heading: crossing.heading };
  return { sea, x: boat.x, z: boat.z, heading: boat.heading };
}

/**
 * Whole days of provisions left, as the crew count them: the number they tell you of when it drops,
 * and the warning under one day.
 */
export const daysLeft = (stores) => Math.ceil(Math.max(0, stores) - 1e-9);

// ---- provisions, by the day

/** What `days` of provisions cost, in gold. */
export const storesPrice = (days) => Math.max(0, Math.floor(days)) * FAR.stores.day;

/**
 * Buy up to `days` days of provisions with `gold`: as many whole days as the lockers have
 * room for and the gold pays for. Returns { stores, gold, bought }.
 */
export function buyStores(stores, gold, days) {
  const room = Math.floor(FAR.stores.lockers - stores + 1e-9);
  const n = Math.max(0, Math.min(room, Math.floor(gold / FAR.stores.day), Math.floor(days)));
  return { stores: stores + n, gold: gold - n * FAR.stores.day, bought: n };
}

/** The provisions left after `seconds` at sea in the far sea: a day's worth a day, never below nothing. */
export const useStores = (stores, seconds) => Math.max(0, stores - Math.max(0, seconds) / DAY_LENGTH);

/** Have the provisions run out? (The crew turn her for home.) */
export const storesOut = (stores) => !(stores > 0);

/**
 * The sum the check holds a voyage to: sailing `metres` at `speed` m/s from the way in, on full
 * lockers. `days` is the sailing, `spare` what is left after the crossing out and the sailing.
 */
export function lockersReach(metres, speed) {
  const days = metres / speed / DAY_LENGTH;
  return { days, spare: FAR.stores.lockers - FAR.stores.crossing - days };
}

// ---- how a voyage ends

/**
 * Where a voyage in the far sea ends, and what it keeps, by why it ends:
 *   'turn'    you turned for home (at the near edge, or from the pause screen)
 *   'stores'  the provisions ran out: the crew turn her for home themselves
 *   'wreck'   a wreck out there, as a wreck anywhere: the gold in the hold is lost, and you come
 *             to at the far harbour once it has been found, at Port Haven before
 * The chart, the names, what was seen and every island's record are kept in every case: they
 * are written the moment they change. Returns { port: 'home' | 'harbour', gold: 'kept' | 'lost' }.
 */
export function voyageEnds(why, far) {
  if (why === 'wreck') return { port: far?.harbour ? 'harbour' : 'home', gold: 'lost' };
  return { port: 'home', gold: 'kept' };
}

// ---- names

/**
 * A name as the player typed it, made good, or null if it can't be a name: letters (any
 * alphabet's), spaces, hyphens and apostrophes, at least one letter, at most FAR.names.most
 * letters long, its spaces closed up. Shown escaped wherever it is shown (24.3).
 */
export function cleanName(text) {
  const s = String(text ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!s || [...s].length > FAR.names.most) return null;
  if (!/^[\p{L}\p{M}' -]+$/u.test(s) || !/\p{L}/u.test(s)) return null;
  return s;
}

/** Every name in use, folded for comparing: from any number of lists (or sets, or objects' values) of names. */
export function namesInUse(...lists) {
  const used = new Set();
  for (const L of lists) for (const n of (L instanceof Set || Array.isArray(L) ? L : Object.values(L || {}))) if (n) used.add(fold(n));
  return used;
}
const fold = (n) => String(n).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Is `name` one already in use (`used`, from namesInUse)? */
export const nameInUse = (name, used) => used.has(fold(name));

/**
 * Three names to suggest for far island I, from the game's own name parts (island-names.js),
 * by its seed (the same island always gets the same, unless one comes into use), and never
 * one in `used`. `n` how many.
 */
export function suggestNames(I, used, n = 3) {
  const rng = mulberry32(((I.seed | 0) ^ 0x6e616d65) >>> 0), pool = suffixesFor(I.r), out = [];
  for (let t = 0; t < 400 && out.length < n; t++) {
    const name = `${PREFIX[Math.floor(rng() * PREFIX.length)]} ${pool[Math.floor(rng() * pool.length)]}`;
    if (!nameInUse(name, used) && !out.includes(name)) out.push(name);
  }
  return out;
}

// ---- the save's record (state.far, and state.sea: seaOfSave)

/** The far sea's record, from a save (anything: an old save has none), made good. */
export function normalizeFar(raw) {
  const R = raw && typeof raw === 'object' ? raw : {};
  const count = (v, most = Infinity) => Math.max(0, Math.min(most, Number.isFinite(v) ? Math.floor(v) : 0));
  const names = {};
  for (const [k, v] of Object.entries(R.names && typeof R.names === 'object' ? R.names : {})) {
    const name = cleanName(v);
    if (/^far:\d+$/.test(k) && name) names[k] = name;
  }
  return {
    open: R.open === true,
    trips: count(R.trips),
    stores: Math.max(0, Math.min(FAR.stores.lockers, Number.isFinite(R.stores) ? R.stores : 0)),
    names,
    seen: Array.isArray(R.seen) ? [...new Set(R.seen.filter((k) => /^far:\d+$/.test(k)))] : [],
    map: typeof R.map === 'string' ? R.map : null,
    cairn: R.cairn === true,
    harbour: R.harbour === true,
    house: count(R.house, FAR.house.shares),
    // why the edge's current turned a ship, as the shipwright at Port Haven has said ('own', 'stores'): once each
    told: Array.isArray(R.told) ? [...new Set(R.told.filter((k) => k === 'own' || k === 'stores'))] : [],
  };
}

/** Which sea a save is in: the far sea only if it says so, the home sea for anything else (an old save). */
export const seaOfSave = (raw) => (raw === 'far' ? 'far' : 'home');

// ---- the house on the hill

/**
 * The next share of the house that can be paid (1 to FAR.house.shares), or null: only once
 * Sable's story is done (`sableDone`: the Deep) and the far harbour found, and never past the last.
 */
export function nextShare(far, sableDone) {
  if (!sableDone || !far?.harbour || far.house >= FAR.house.shares) return null;
  return far.house + 1;
}

/**
 * Pay the next share: { far, gold, paid } (paid: the share's number, or null when it can't be
 * paid: none due, or not gold enough). Each share is paid once.
 */
export function payShare(far, gold, sableDone) {
  const n = nextShare(far, sableDone);
  if (!n || gold < FAR.house.share) return { far, gold, paid: null };
  return { far: { ...far, house: n }, gold: gold - FAR.house.share, paid: n };
}
