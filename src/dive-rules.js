// Under the keel (Phase 23): the rules on paper. The diving gear's tiers (how
// deep and how far the hose reaches, how much air), each kind of site (how deep,
// which gear it needs, where in the world it may be), placing the sites in the
// world, when you may go over the side (mayDive) and what coming up costs,
// out of air or not (surface: nothing but the walk). Then what the game at sea
// asks (dive.js): the save's record (normalizeDive), the next gear a shipwright
// sells (nextGear), what a site is called (siteNames), and the sites a board
// may name (jobSites). The numbers are DIVE in
// config.js; a site's level is ashore/dive-layout.js, its air and hose
// ashore/dive-air.js.
//
// Sites are placed from the world as it is, with no dice from its rng(), so
// nothing else in the world moves (tools/world-baseline.json). The world is
// only read: placeSites(world) hands back a list and changes nothing. A site:
//   { id, kind, x, z, depth, tier, band, diff, near, zone, seed }
//   depth  how deep its floor is (m): the deepest it needs you to go
//   tier   the gear it needs (1-3): the least whose hose reaches `depth`
//   band, diff  how hard it is by its distance from Port Haven, as an island's
//          level is (difficultyFor: 'easy' | 'medium' | 'hard', and 0-1)
//   near   what it lies by: a reef's id, an island's id, or a rough zone's id
//   zone   the rough zone it lies by (a wreck there), or null
// Ids are made from what a site lies by, so a save's record of one keeps its
// key if the list grows. The two built by hand (`hand` in DIVE.kinds) are placed
// after the rest (placeByHand), so none of those moves: the drowned court off the
// Sunken Temple's stair, the lip of the Deep at the edge of Sable's trench. The
// lip is closed, not there at all, until Sable's last chapter is done (siteOpen).
// Pure: no three.js and no DOM, so tools/check.mjs runs it in Node.
import { DIVE, WORLD_HALF } from './config.js';
import { TAU, lerp, clamp, bearingDeg, headingOf } from './util.js';
import { formSdf, coastPoint } from './island-forms.js';
import { seaAt, bandAt, SEA_ZONES } from './sea-zones.js';
import { trenchOf } from './race-course.js';
import { difficultyFor } from './ashore/kit.js';
import { SITE } from './dive-text.js';

const K = DIVE.kinds, S = DIVE.sites;
/** Every kind of site, and those laid out by rule (the rest are built by hand). */
export const KINDS = Object.keys(K);
export const LAID = KINDS.filter((k) => !K[k].hand);
// A reef garden lies on the reef itself, among its stacks: its buoy keeps this far off one (m).
const REEF_ROCKS = 25;
// The rough zones a wreck lies by (SEA_ZONES with a severity).
export const ROUGH_ZONES = SEA_ZONES.filter((Z) => Z.severity).map((Z) => Z.id);

// ------------------------------------------------------------------- the gear
/** The gear of a tier (0 none, 1-3): { depth, reach, air, cost, lamp }. */
export const gearFor = (tier) => DIVE.gear[clamp(tier | 0, 0, DIVE.gear.length - 1)];

/** The least tier whose hose reaches `depth` m, or -1 if none does. */
export function tierFor(depth) {
  for (let t = 1; t < DIVE.gear.length; t++) if (DIVE.gear[t].depth >= depth - 1e-6) return t;
  return -1;
}

/**
 * How deep a site of `kind` at (x, z) is, and the gear it needs: easy near home,
 * hard far off, by its distance from Port Haven (difficultyFor), as an island's
 * level is. { band, diff, depth, tier }.
 */
export function siteDepth(kind, x, z) {
  const { tier: band, diff } = difficultyFor({ x, z }), R = K[kind];
  const depth = Math.round(lerp(R.depth[0], R.depth[1], diff) * 10) / 10;
  return { band, diff, depth, tier: clamp(tierFor(depth), R.tier[0], R.tier[1]) };
}

/**
 * The gear a shipwright sells next to a save with `dive` (state.dive) and
 * `upgrades`: { tier, cost }, or null if none is on sale: the Copper-Clad Hull
 * (DIVE.needs) isn't fitted yet, or you own the last. Gear once bought is yours
 * whatever hull you sail.
 */
export function nextGear(dive, upgrades) {
  const tier = (dive?.tier | 0) + 1;
  if (tier >= DIVE.gear.length || !gearSold(dive, upgrades)) return null;
  return { tier, cost: DIVE.gear[tier].cost };
}
/** Does the shipwright sell the diving gear yet? (Until then its card is locked: Dive.card in dive.js.) */
export const gearSold = (dive, upgrades) => (dive?.tier | 0) > 0 || (upgrades?.[DIVE.needs.key] | 0) >= DIVE.needs.lvl;

// ----------------------------------------------------------- what is saved
/** state.dive before anything: no gear, nothing said, no site seen. */
export const blankDive = () => ({ tier: 0, told: {}, sites: {} });
/** A site's record: seen (charted), visited, its chest open, the chest off the way open (`piece`), the coins taken. */
export const blankSite = () => ({ seen: false, visited: false, chest: false, piece: false, coins: [] });
/** Has this save been over the side? (Grandma, Sable and the honours ask: `d` is a save, or game.state.) */
export const dived = (d) => Object.values(d.dive?.sites || {}).some((r) => !!r?.visited);
/** The lines said once: the shipwright's, the one for a captain with no gear, the first dive's. */
export const TOLD = ['card', 'noGear', 'tip'];

/** state.dive as a save has it, whatever is there (an old save: no gear, nothing seen). */
export function normalizeDive(d) {
  const out = blankDive(), o = d && typeof d === 'object' ? d : {};
  out.tier = clamp(Number.isFinite(o.tier) ? Math.floor(o.tier) : 0, 0, DIVE.gear.length - 1);
  for (const k of TOLD) if (o.told?.[k]) out.told[k] = true;
  for (const [id, r] of Object.entries(o.sites && typeof o.sites === 'object' ? o.sites : {})) {
    if (!r || typeof r !== 'object') continue;
    out.sites[id] = { seen: true, visited: !!r.visited, chest: !!r.chest, piece: !!r.piece, coins: Array.isArray(r.coins) ? r.coins.filter((c) => typeof c === 'string') : [] };
  }
  return out;
}

// ----------------------------------------------------- names, and the board
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** The island a site lies nearest (by its coast). */
export function nearestIsland(world, site) {
  let best = null, bd = Infinity;
  for (const I of world.islands) {
    if (I.isReef || I.wreck || Math.hypot(I.x - site.x, I.z - site.z) - I.bound * 1.6 > bd) continue;
    const d = formSdf(I, site.x, site.z);
    if (d < bd) { bd = d; best = I; }
  }
  return best;
}
/**
 * What each site is called, by id: the two built by hand by their own names, the
 * rest by their kind and the nearest island ("the wreck off Gull Rock"). Two of a kind off the same island go by which side of it
 * they lie ("the ice north of Frostspire"). `isles`: the nearest islands by
 * site id, if they are known already (their names may change: the eruption).
 */
export function siteNames(world, sites, isles = null) {
  const at = sites.map((s) => ({ s, I: isles?.[s.id] || nearestIsland(world, s) })), out = {};
  for (const { s, I } of at) {
    if (SITE.names[s.kind]) { out[s.id] = SITE.names[s.kind]; continue; }
    const twin = at.some((o) => o.s !== s && o.s.kind === s.kind && o.I === I);
    const where = twin ? `${POINTS[Math.round(bearingDeg(headingOf(s.x - I.x, s.z - I.z)) / 45) % 8]} of` : 'off';
    out[s.id] = `the ${SITE.kinds[s.kind]} ${where} ${I.name}`;
  }
  return out;
}

/** The sites a board may name a job at: those the gear owned reaches, with a chest there and no job already (`taken`: ids). */
export const jobSites = (sites, dive, taken = new Set()) => sites.filter((s) => !K[s.kind].bare && s.tier <= (dive?.tier | 0) && !taken.has(s.id));

// ------------------------------------------------------- when you may dive
/** Is a site there to be found yet? The lip of the Deep only once Sable's story (`chapter`) is at its last. Until then nothing shows. */
export const siteOpen = (site, chapter) => !(K[site.kind].after > (chapter | 0));

/**
 * May you go over the side here and now? `now`: { tier (the gear owned), speed
 * (the boat's, m/s), rough (seaAt's, 0-1), storm (true in a storm), dark (0 day,
 * 1 night) }. Returns { ok, why }: why is 'gear' (it needs a longer hose),
 * 'speed' (slow down, as for a haul), 'rough' (a storm, or rough water at its
 * worst) or 'dark' (night, without the Deep lamp). The words are the game's.
 */
export function mayDive(site, now) {
  const D = DIVE.dive;
  if ((now.tier | 0) < site.tier) return { ok: false, why: 'gear' };
  if (Math.abs(now.speed || 0) >= D.speed) return { ok: false, why: 'speed' };
  if (now.storm || (now.rough || 0) > D.rough) return { ok: false, why: 'rough' };
  if ((now.dark || 0) > D.dark && !gearFor(now.tier).lamp) return { ok: false, why: 'dark' };
  return { ok: true, why: null };
}

// --------------------------------------------------------------- coming up
/**
 * Back at the helm, by the anchor line or hauled up out of air: it costs nothing
 * but the walk. `record` is a site's (blankSite),
 * `found` what you picked up down there ({ coins: [ids], gold, items: [] }).
 * Every coin and everything picked up is kept, the chest stays as you left it,
 * and the site is as you left it. Returns { record, gold, items, at: 'helm' }.
 */
export function surface(record = {}, found = {}, why = 'line') {
  const coins = [...new Set([...(record.coins || []), ...(found.coins || [])])];
  return {
    record: { seen: true, visited: true, chest: !!record.chest || !!found.chest, piece: !!record.piece || !!found.piece, coins },
    gold: found.gold || 0, items: [...(found.items || [])], at: 'helm', why,
  };
}

// ------------------------------------------------------ where a site may be
/** How far (x, z) is from the nearest coast in the world (formSdf: negative on land). */
function shoreDistance(world, x, z) {
  let d = Infinity;
  for (const I of world.islands) {
    if (Math.hypot(I.x - x, I.z - z) - I.bound * 1.6 > d) continue;
    d = Math.min(d, formSdf(I, x, z));
  }
  return d;
}

/** How far (x, z) is from the nearest sea stack, of an island, a reef or grandfather's wreck. */
function rockDistance(world, x, z, skip = null) {
  let d = Infinity;
  for (const F of world.all || [...world.islands, ...world.reefs]) {
    if (F === skip || Math.hypot(F.x - x, F.z - z) > F.bound + 400) continue;
    for (const R of F.rocks) d = Math.min(d, Math.hypot(R.x - x, R.z - z) - R.r);
  }
  return d;
}

/** Is (x, z) in warm water (a reef garden's): home waters, or south towards the tropics? */
export const warmWater = (x, z) => bandAt(x, z) === 'home' || z > S.warm;

const reachZone = () => SEA_ZONES.find((Z) => Z.id === 'reach');
/** Is (x, z) in the Frostspire Reach, its calm pocket included (out to the middle of its fade)? */
export function inReach(x, z) {
  const Z = reachZone();
  return Math.hypot(x - Z.x, z - Z.z) < Z.outer + Z.fade / 2;
}

/**
 * Why a site of `kind` may not lie at (x, z), or null if it may. What every
 * site keeps clear of: the shore (the landing's range and the shelf), piers,
 * the golden beams, sea stacks, grandfather's wreck, the world's edge, water
 * that is too shallow for its floor, and rough water at its worst. Then each
 * kind's own place: a reef garden on a reef in warm water; a kelp forest off a
 * rocky or cold coast outside the Reach; a wreck off a coast or by a rough
 * zone; under the ice in the Frostspire Reach; the drowned court off the Sunken
 * Temple; the lip of the Deep at the edge of the trench. `near` is what it lies
 * by (a reef, an island, or 'trench'), `depth` how deep its floor is.
 */
export function whyNot(world, kind, x, z, depth, near = null) {
  if (!KINDS.includes(kind)) return `no kind of site called "${kind}"`;
  if (Math.max(Math.abs(x), Math.abs(z)) > WORLD_HALF - 300) return 'too near the edge of the world';
  const shore = shoreDistance(world, x, z);
  if (shore < S.shore) return `${Math.round(shore)} m off a coast (at least ${S.shore})`;
  for (const I of world.islands) {
    if (I.dock && Math.hypot(I.dock.x - x, I.dock.z - z) < S.dock) return `in ${I.name}'s pier's way`;
    if (I.treasure && Math.hypot(I.treasure.x - x, I.treasure.z - z) < S.treasure) return `on ${I.name}'s sunken treasure`;
  }
  if (world.wreck && Math.hypot(world.wreck.x - x, world.wreck.z - z) < S.dock) return "by grandfather's wreck";
  const reef = kind === 'reef' ? near : null;
  const rock = rockDistance(world, x, z, reef);
  if (rock < S.rocks) return `${Math.round(rock)} m from a sea stack (at least ${S.rocks})`;
  if (world.heightAt(x, z) > -depth) return `the sea there is ${(-world.heightAt(x, z)).toFixed(1)} m deep, shallower than its floor (${depth} m)`;
  const sea = seaAt(x, z);
  if (sea.rough > DIVE.dive.rough) return `in rough water at its worst (${sea.rough.toFixed(2)})`;
  if (kind === 'reef') {
    if (!near?.isReef || near.wreck) return 'not on a reef';
    if (Math.hypot(near.x - x, near.z - z) > near.bound) return `off its reef (${Math.round(Math.hypot(near.x - x, near.z - z))} m from the middle)`;
    if (near.rocks.some((R) => Math.hypot(R.x - x, R.z - z) - R.r < REEF_ROCKS)) return "on top of the reef's stacks";
    if (!warmWater(x, z)) return 'not in warm water';
  } else if (kind === 'kelp') {
    if (!near || !['rocky', 'cold'].includes(near.biome)) return 'not off a rocky or a cold coast';
    if (formSdf(near, x, z) > S.coast) return `${Math.round(formSdf(near, x, z))} m off ${near.name}'s coast (at most ${S.coast})`;
    if (inReach(x, z)) return 'in the Frostspire Reach (under the ice)';
  } else if (kind === 'wreck') {
    if (sea.roughZone) { if (near !== sea.roughZone) return `by the ${sea.roughZone} zone, but laid as if by ${near}`; } else if (!near?.r) return 'not off a coast nor by a rough zone';
    else if (formSdf(near, x, z) > S.coast) return `${Math.round(formSdf(near, x, z))} m off ${near.name}'s coast (at most ${S.coast})`;
  } else if (kind === 'ice') {
    if (!inReach(x, z)) return 'not in the Frostspire Reach';
  } else if (kind === 'court') {
    if (!near?.temple) return 'not off the Sunken Temple';
    if (formSdf(near, x, z) > S.coast) return `${Math.round(formSdf(near, x, z))} m off ${near.name}'s coast (at most ${S.coast})`;
  } else if (kind === 'deep') {
    const D = trenchOf(world);
    if (near !== 'trench' || !D || Math.abs(Math.hypot(D.x - x, D.z - z) - D.r) > 5) return "not at the edge of Sable's trench";
  }
  return null;
}

// -------------------------------------------------------------- candidates
/** Off island I's coast at `n` bearings: the first spot out from it where a site of `kind` may lie. */
function offCoast(world, kind, I, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const P = coastPoint(I, (k / n) * TAU);
    for (let t = S.shore; t <= S.coast; t += 10) {
      const x = P.x + P.nx * t, z = P.z + P.nz * t, d = siteDepth(kind, x, z);
      if (whyNot(world, kind, x, z, d.depth, I)) continue;
      out.push({ id: `${kind}-${I.id}-${k}`, kind, x, z, near: I.id, from: I });
      break;
    }
  }
  return out;
}

/** Every place a site of `kind` may lie, in a fixed order. */
function candidates(world, kind) {
  const out = [];
  const ok = (c, near = c.from) => !whyNot(world, kind, c.x, c.z, siteDepth(kind, c.x, c.z).depth, near);
  if (kind === 'reef') {
    for (const R of world.reefs) {
      let best = null;
      for (let d = 0; d <= R.bound && !best; d += 15) for (let k = 0, n = d ? 16 : 1; k < n; k++) {
        const c = { id: `garden-${R.id}`, kind, x: R.x + Math.cos((k / n) * TAU) * d, z: R.z + Math.sin((k / n) * TAU) * d, near: R.id, from: R };
        if (ok(c)) { best = c; break; }
      }
      if (best) out.push(best);
    }
  } else if (kind === 'kelp') {
    for (const I of world.islands) if (['rocky', 'cold'].includes(I.biome) && !I.landmark && !inReach(I.x, I.z)) out.push(...offCoast(world, kind, I, 24));
  } else if (kind === 'wreck') {
    for (const I of world.islands) if (!I.landmark) out.push(...offCoast(world, kind, I, 24));
  } else if (kind === 'ice') {
    const Z = reachZone();
    for (let d = 300; d <= Z.outer + Z.fade / 2; d += 25) for (let k = 0; k < 48; k++) {
      const c = { id: `ice-${k}-${d}`, kind, x: Z.x + Math.cos((k / 48) * TAU) * d, z: Z.z + Math.sin((k / 48) * TAU) * d, near: 'reach', from: null };
      if (ok(c)) out.push(c);
    }
  }
  return out;
}

/** Spots by rough zone `Z` where a wreck may lie: in its fade, rough but not at its worst. */
function byZone(world, Z) {
  const out = [];
  const take = (x, z, id) => {
    const sea = seaAt(x, z);
    if (sea.roughZone !== Z.id || sea.rough < 0.1) return;
    if (whyNot(world, 'wreck', x, z, siteDepth('wreck', x, z).depth, Z.id)) return;
    out.push({ id, kind: 'wreck', x, z, near: Z.id, from: null, zone: Z.id });
  };
  if (Z.edge) {
    const e = Z.inner - (Z.fadeIn ?? Z.fade) / 2;
    for (let s = -WORLD_HALF + 500; s <= WORLD_HALF - 500; s += 250) for (const [x, z, side] of [[e, s, 'e'], [-e, s, 'w'], [s, e, 's'], [s, -e, 'n']]) take(x, z, `wreck-${Z.id}-${side}${s}`);
  } else {
    for (let d = Z.outer; d <= Z.outer + Z.fade; d += 20) for (let k = 0; k < 48; k++) take(Z.x + Math.cos((k / 48) * TAU) * d, Z.z + Math.sin((k / 48) * TAU) * d, `wreck-${Z.id}-${k}`);
  }
  return out;
}

/**
 * Where to try for the two built by hand, the best first (whyNot has the last word): the court straight out
 * from the Sunken Temple's stair, past the end of its colonnade; the lip at the
 * edge of the trench, on the side towards Port Haven.
 */
function placeByHand(world) {
  const out = { court: [], deep: [] }, I = world.islands.find((q) => q.temple), D = trenchOf(world);
  const add = (kind, x, z, near) => { out[kind].push({ c: { id: kind, kind, x, z, near: near.id ?? near }, near }); };
  if (I) for (let d = 150; d <= 500; d += 10) { const [x, z] = I.temple.toWorld(0, -d); add('court', x, z, I); }
  if (D) for (let k = 0; k < 24; k++) { const a = Math.atan2(-D.z, -D.x) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 24); add('deep', D.x + Math.cos(a) * D.r, D.z + Math.sin(a) * D.r, 'trench'); }
  return out;
}

// ------------------------------------------------------------------ placing
/**
 * The sites, placed in the world as it is, with no
 * dice. Those laid out by rule (LAID) first: DIVE.sites.count of each kind. The first is the reef garden nearest
 * Port Haven, in home waters; then the ice, a wreck by every rough zone, the
 * kelp forest nearest home, and the rest each where it is furthest from every
 * site already placed (no two of a kind within `apart`, or the kind's own, none
 * within `gap`). Last, the two built by hand, which keep the same distances.
 * Hands back a new list each time; the world is not changed.
 */
export function placeSites(world) {
  const placed = [];
  const fits = (c) => placed.every((s) => {
    const d = Math.hypot(s.x - c.x, s.z - c.z);
    return d >= S.gap && (s.kind !== c.kind || d >= (K[c.kind].apart || S.apart)) && s.id !== c.id;
  });
  const put = (c) => {
    if (!c) return;
    const d = siteDepth(c.kind, c.x, c.z), sea = seaAt(c.x, c.z);
    placed.push({ id: c.id, kind: c.kind, x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10, ...d, near: c.near, zone: c.zone || sea.roughZone || null, seed: seedOf(c.id) });
  };
  const home = (list) => list.filter(fits).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
  const far = (list) => {
    let best = null, score = -1;
    for (const c of list) {
      if (!fits(c)) continue;
      const s = Math.min(...placed.map((p) => Math.hypot(p.x - c.x, p.z - c.z)));
      if (s > score + 1e-6) { score = s; best = c; }
    }
    return best;
  };
  const pool = Object.fromEntries(LAID.map((k) => [k, candidates(world, k)]));
  const count = (k) => placed.filter((s) => s.kind === k).length;
  put(home(pool.reef.filter((c) => bandAt(c.x, c.z) === 'home')) || home(pool.reef));
  while (count('ice') < S.count.ice) { const c = far(pool.ice); if (!c) break; put(c); }
  for (const Z of SEA_ZONES.filter((z) => z.severity)) put(home(byZone(world, Z)));
  put(home(pool.kelp));
  for (let more = true; more;) {
    more = false;
    for (const k of ['reef', 'kelp', 'wreck']) {
      if (count(k) >= S.count[k]) continue;
      const c = far(k === 'wreck' ? pool.wreck.filter((w) => !seaAt(w.x, w.z).roughZone) : pool[k]);
      if (c) { put(c); more = true; }
    }
  }
  for (const list of Object.values(placeByHand(world))) {
    const at = list.find(({ c, near }) => fits(c) && !whyNot(world, c.kind, c.x, c.z, siteDepth(c.kind, c.x, c.z).depth, near));
    if (at) put(at.c);
  }
  return placed;
}

/** A site's own number for its dice (its layout), from its id. */
export function seedOf(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
