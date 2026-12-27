// The far sea's rules (Phase 24: docs/feature-plan.md, "Past the edge of the chart"): what the
// far sea's islands look like by where they lie, which one has his last cairn and which two the
// fishing villages, when the edge opens and to which ship, provisions and their sums, how a voyage ends, what a far island's
// name may be, the names suggested for it and which islands you name, the chart's far page (its
// grid, inked as you sail, and when it is finished), the save's record and the house's shares.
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
 * The two fishing villages' islands (24.7), { north, south } (null where there is none): in the north's and the
 * south's rows of FAR_LOOKS by where they lie, the one nearest the middle of the sea's width that is big enough
 * for a town, with no other island's shore within FAR.villages.apart of its own, and not by the way in. No dice.
 * Asked once everything else in the far sea is laid out (world.js), so making ports of them moves nothing else.
 */
export function farPorts(islands, at = FAR.wayIn) {
  const V = FAR.villages, out = { north: null, south: null };
  for (const I of islands) {
    const row = I.z < -V.row * FAR.half ? 'north' : I.z > V.row * FAR.half ? 'south' : null;
    if (!row || I.id === 0 || I.isReef || I.r < V.r || Math.hypot(I.x - at.x, I.z - at.z) - I.r < V.wayIn) continue;
    if (islands.some((J) => J !== I && Math.hypot(I.x - J.x, I.z - J.z) - I.r - J.r < V.apart)) continue;
    if (!out[row] || Math.abs(I.x) < Math.abs(out[row].x)) out[row] = I;
  }
  return out;
}

/** Which village island I is ('north' or 'south'), or null. */
export const villageOf = (I) => (I?.port && I.village) || null;
/** The villages' keys in the save (as recordKey gives them): { north, south }. */
export const VILLAGE_KEYS = { north: `far:${FAR.villages.ids.north}`, south: `far:${FAR.villages.ids.south}` };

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
 *             to at the last far port you docked at, or at Port Haven if you have docked at none
 * The chart, the names, what was seen and every island's record are kept in every case: they
 * are written the moment they change. Returns { port: 'home' or a far port's key (recordKey), gold: 'kept' | 'lost' }.
 */
export function voyageEnds(why, far) {
  if (why === 'wreck') return { port: far?.last || 'home', gold: 'lost' };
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

/**
 * May the player name far island I (in the far World W)? Every island out there but four: the harbour and the two
 * fishing villages, ports whose names are their towns' (24.6, 24.7), and his cairn's, the one island he named (24.5).
 * Reefs and rocks aren't named.
 */
export const nameable = (I, W) => !!I && !I.isReef && !I.port && I.id !== W?.cairn?.id;

/** The name the player gave far island I, or null (state.far.names, kept by its record's key). */
export const nameOf = (far, I) => far?.names?.[recordKey('far', I)] ?? null;

/**
 * Give far island I the name `text` (typed, or a suggestion taken): { far, name }, a new record with it, or
 * { why }: 'not' (not an island you name), 'bad' (it can't be a name: cleanName), 'taken' (in use, in either
 * sea: `used`, from namesInUse). Its own name is not in its way, so a name can be given again, or recased.
 */
export function giveName(far, I, text, used, W) {
  if (!nameable(I, W)) return { why: 'not' };
  const name = cleanName(text);
  if (!name) return { why: 'bad' };
  const own = nameOf(far, I);
  if (nameInUse(name, used) && !(own && fold(own) === fold(name))) return { why: 'taken' };
  return { far: { ...far, names: { ...far.names, [recordKey('far', I)]: name } }, name };
}

/**
 * Where a name may be changed: in port (a far port's chart, or Port Haven's), never at sea (`mode`,
 * game.mode). The first name is given on the beach.
 */
export const mayRename = (mode) => mode === 'docked';

/** How the far page stands: { named, of } of the islands you name (nameable) in far World W. */
export function namedCount(far, W) {
  let named = 0, of = 0;
  for (const I of W.islands) if (nameable(I, W)) { of++; if (nameOf(far, I)) named++; }
  return { named, of };
}

/** Is the far page finished: every island you name named? (Then it gets its title block.) */
export function mapFinished(far, W) {
  const n = namedCount(far, W);
  return n.of > 0 && n.named === n.of;
}

/**
 * The record once a name is given on `day`: the day the map was finished (`finished`, for its title block) is
 * set the first time it is, and kept (a name can be changed, never taken away). Returns { far, now } (now: it
 * was finished by this name).
 */
export function finishMap(far, W, day) {
  if (far.finished || !mapFinished(far, W)) return { far, now: false };
  return { far: { ...far, finished: Math.max(1, Math.floor(day) || 1) }, now: true };
}

// ---- the far page, drawn as you go

/**
 * The far page's grid (state.far.map): FAR.map.cell metres a cell, `res` cells each way across the far sea,
 * one bit a cell: 1 where the sea has been sailed (inked within FAR.map.ink of the boat). Kept packed, in
 * base64 (packMap), the moment it changes.
 */
export const FAR_MAP = { cell: FAR.map.cell, res: Math.ceil((FAR.half * 2) / FAR.map.cell) };
const MAP_BYTES = Math.ceil((FAR_MAP.res * FAR_MAP.res) / 8);

/** A page with nothing on it. */
export const blankMap = () => new Uint8Array(MAP_BYTES);

/** Is cell (cx, cz) inked? (Off the page: no.) */
export function isInked(bits, cx, cz) {
  const N = FAR_MAP.res;
  if (cx < 0 || cz < 0 || cx >= N || cz >= N) return false;
  const i = cz * N + cx;
  return ((bits[i >> 3] >> (i & 7)) & 1) === 1;
}

/** The cell (x, z) is in, in metres from the far sea's middle. */
export const mapCell = (x, z) => ({ cx: Math.floor((x + FAR.half) / FAR_MAP.cell), cz: Math.floor((z + FAR.half) / FAR_MAP.cell) });

/** Ink every cell whose middle is within `r` metres of (x, z). Returns how many were new. */
export function inkAround(bits, x, z, r) {
  const N = FAR_MAP.res, C = FAR_MAP.cell, H = FAR.half;
  const c0x = Math.max(0, Math.floor((x - r + H) / C)), c1x = Math.min(N - 1, Math.floor((x + r + H) / C));
  const c0z = Math.max(0, Math.floor((z - r + H) / C)), c1z = Math.min(N - 1, Math.floor((z + r + H) / C));
  let fresh = 0;
  for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
    const wx = (cx + 0.5) * C - H, wz = (cz + 0.5) * C - H;
    if ((wx - x) ** 2 + (wz - z) ** 2 >= r * r) continue;
    const i = cz * N + cx, b = 1 << (i & 7);
    if (bits[i >> 3] & b) continue;
    bits[i >> 3] |= b; fresh++;
  }
  return fresh;
}

/** How many cells are inked. */
export function inkedCells(bits) {
  let n = 0;
  for (const v of bits) for (let k = v; k; k &= k - 1) n++;
  return n;
}

/** The page packed for the save (base64). */
export function packMap(bits) {
  let s = '';
  for (let i = 0; i < bits.length; i += 0x8000) s += String.fromCharCode.apply(null, bits.subarray(i, i + 0x8000));
  return btoa(s);
}

/** The page from the save: a blank one if there is none, or it isn't one (the wrong size, not base64). */
export function unpackMap(str) {
  const out = blankMap();
  if (typeof str !== 'string' || !str) return out;
  let s;
  try { s = atob(str); } catch { return out; }
  if (s.length !== out.length) return out;
  for (let i = 0; i < out.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

// ---- the save's record (state.far, and state.sea: seaOfSave)

/** The far sea's record, from a save (anything: an old save has none), made good. */
export function normalizeFar(raw) {
  const R = raw && typeof raw === 'object' ? raw : {};
  const count = (v, most = Infinity) => Math.max(0, Math.min(most, Number.isFinite(v) ? Math.floor(v) : 0));
  const names = {}, villages = Object.values(VILLAGE_KEYS);
  for (const [k, v] of Object.entries(R.names && typeof R.names === 'object' ? R.names : {})) {
    const name = cleanName(v);
    // (a village has a name of its own: one given its island before there was a village on it is let go, 24.7)
    if (/^far:\d+$/.test(k) && name && !villages.includes(k)) names[k] = name;
  }
  // (and a save from before the villages has not seen them, only the bare islands they stand on)
  const old = !Array.isArray(R.ports);
  return {
    open: R.open === true,
    trips: count(R.trips),
    stores: Math.max(0, Math.min(FAR.stores.lockers, Number.isFinite(R.stores) ? R.stores : 0)),
    names,
    seen: Array.isArray(R.seen) ? [...new Set(R.seen.filter((k) => /^far:\d+$/.test(k) && !(old && villages.includes(k))))] : [],
    map: typeof R.map === 'string' && R.map ? R.map : null,
    // the day every island you name had a name (the far page's title block: finishMap), or null
    finished: Number.isFinite(R.finished) && R.finished >= 1 ? Math.floor(R.finished) : null,
    cairn: R.cairn === true,
    // the far harbour found (docked at once), and the last far port docked at (its key): a wreck out there comes to it
    harbour: R.harbour === true,
    // (and the fishing villages found, by their keys: 24.7)
    ports: old ? [] : villages.filter((k) => R.ports.includes(k)),
    last: typeof R.last === 'string' && /^far:\d+$/.test(R.last) ? R.last : null,
    // Sable's race in, the once ('won' | 'lost'), the town on the quay after it told (its cards), and the day of their last word on the pier
    raced: R.raced === 'won' || R.raced === 'lost' ? R.raced : null,
    quay: R.quay === true,
    greet: count(R.greet),
    // the shares of the house on the hill paid for, and whether its lamp has been told of (the cards after the third)
    house: count(R.house, FAR.house.shares),
    lamp: R.lamp === true,
    // why the edge's current turned a ship, as the shipwright at Port Haven has said ('own', 'stores'): once each
    told: Array.isArray(R.told) ? [...new Set(R.told.filter((k) => k === 'own' || k === 'stores'))] : [],
    // his crew's lines out there said, by who said them (far-calls.js: on the crossing, at sea after a name, at his cairn): once each
    said: Object.fromEntries(['cross', 'sea', 'cairn'].map((k) => [k, Array.isArray(R.said?.[k]) ? [...new Set(R.said[k].filter((id) => /^[a-z]{1,12}$/.test(id)))] : []])),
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

// ---- the harbour's talk, and Sable's by the third pier

/**
 * What the harbour is saying on `day`, one thing a day: a key of FAR_TEXT.harbor.talk. The crimson sails; the house on
 * the hill, by how it stands (`shut`: before the Deep, the only word on it; `sold`; `lit` once all of it is paid);
 * and, once you have named three islands (it says three), the copy of your chart.
 */
export function harborTalk(far, sableDone, day) {
  const house = !sableDone ? 'shut' : far.house >= FAR.house.shares ? 'lit' : 'sold';
  const talk = ['sails', house, ...(Object.keys(far.names || {}).length >= 3 ? ['chart'] : [])];
  return talk[Math.max(0, Math.floor(day) - 1) % talk.length];
}

/** Which of the `n` things a fishing village has to say it is saying on `day`: one a day, in order, and round again. */
export const villageTalk = (n, day) => Math.max(0, Math.floor(day) - 1) % n;

/** Has far port I (the harbour or a village) been docked at? */
export const portFound = (far, I) => !!I?.port && (villageOf(I) ? !!far?.ports?.includes(recordKey('far', I)) : !!far?.harbour);

/** Which of Sable's `n` lines by the pier it is on `day` (one more, the last, once the house is all paid for). */
export const pierLine = (far, n, day) => Math.max(0, Math.floor(day) - 1) % (n + (far.house >= FAR.house.shares ? 1 : 0));
