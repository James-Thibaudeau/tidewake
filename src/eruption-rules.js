// The mountain wakes, as rules (docs/feature-plan.md, Phase 13): what is saved, when the
// eruption may open, the three trips, where fireballs are aimed, the gap in a volley and
// what a hit costs by hull and keel, and what moves to Saffron Reach with the port.
// eruption.js and eruption-run.js run them in the game; this file only says what is fair.
// Pure: no three.js and no DOM, so tools/check.mjs can run it in Node. Nothing here
// draws from the world's rng(): the caller hands in a random stream of its own.
//
// A fireball is announced, then dodged or paid for, as a rogue wave is (rogue.js):
//   shot = { x, z     where it lands, on the map
//            t        seconds from now until it does
//            aimed    true if it was laid on the boat's course, false for a stray }
// A boat here is { x, z, heading, speed }: forward is (sin heading, cos heading), and
// starboard is that turned a quarter (-cos heading, sin heading), as in rogue.js.
//
// Always a way out: a volley is only ever laid where the slowest rudder, with the boat
// full of townsfolk, can get clear of every shot in the warning time by putting the helm
// hard over or holding the course (wayOut). A boat too slow to dodge has the volley laid
// further ahead of it instead, where it is only something to look at.
import { ERUPTION, UPGRADES } from './config.js';
import { lerp, mulberry32 } from './util.js';

// ---------------------------------------------------------------- what is saved
export const STAGES = ['none', 'omen', 'called', 'run', 'done'];

/** state.eruption for a new voyage (and for a save from before there was one). */
export const blankEruption = () => ({ stage: 'none', trip: 0, you: 0, sable: 0, quests: 0, day: 0 });

/** Whatever a save holds, as a whole and sensible state.eruption. */
export function normalizeEruption(e) {
  const out = blankEruption();
  if (!e || typeof e !== 'object') return out;
  const whole = (v, most) => (Number.isFinite(v) ? Math.min(most, Math.max(0, Math.floor(v))) : 0);
  if (STAGES.includes(e.stage)) out.stage = e.stage;
  out.trip = out.stage === 'run' ? Math.max(1, whole(e.trip, TRIPS)) : 0; // (a trip only means something during the run)
  out.you = whole(e.you, ERUPTION.people);
  out.sable = whole(e.sable, ERUPTION.people - out.you);
  out.quests = out.stage === 'done' ? whole(e.quests, REFUGEE_QUESTS.length) : 0; // (nobody asks before there are refugees)
  out.day = out.stage === 'done' ? whole(e.day, 1e6) : 0;                           // (the day it ended; 0 in a save from before this was kept)
  return out;
}

/** Has the stage `stage` been reached (or passed)? */
export const reached = (eruption, stage) => STAGES.indexOf(eruption?.stage || 'none') >= STAGES.indexOf(stage);

/**
 * The island a port's business is on now: once the eruption is done, everything keyed
 * to Saltmarsh's island is on Saffron Reach's. Any other id is itself.
 */
export const portNow = (id, eruption) => (id === ERUPTION.from && reached(eruption, 'done') ? ERUPTION.to : id);

/**
 * Carry everything keyed to Saltmarsh's port across to Saffron Reach's island, in a save
 * (`d` as save.js has it, with arrays) or in game.state (with Sets): where you last
 * banked, the discovered set, the quests given there or bound there (parcels, a lost
 * parcel's collection, a retrieve quest's return), a sighting to report there, where
 * Sable refits, and the ports that have cheered a firework. The old port's Quest Board
 * goes: the new one is drawn fresh. Doing it twice changes nothing. Returns `d`.
 */
export function movePort(d) {
  const A = ERUPTION.from, B = ERUPTION.to, to = (id) => (id === A ? B : id);
  if (!d || typeof d !== 'object') return d;
  if (d.savePort === A) d.savePort = B;
  if (d.discovered instanceof Set) { if (d.discovered.has(A)) d.discovered.add(B); }
  else if (Array.isArray(d.discovered) && d.discovered.includes(A) && !d.discovered.includes(B)) d.discovered.push(B);
  const Q = d.quests;
  if (Q && typeof Q === 'object') {
    for (const q of Array.isArray(Q.active) ? Q.active : []) {
      if (!q || typeof q !== 'object') continue;
      q.from = to(q.from);
      if (q.type === 'deliver') q.target = to(q.target);
    }
    if (Q.boards && typeof Q.boards === 'object') delete Q.boards[A];
    for (const r of Object.values(Q.reports && typeof Q.reports === 'object' ? Q.reports : {})) if (r && typeof r === 'object') r.port = to(r.port);
  }
  const f = d.rival?.flags;
  if (f && typeof f === 'object' && f.port === A) f.port = B;
  if (Array.isArray(d.fireworks?.cheered)) d.fireworks.cheered = [...new Set(d.fireworks.cheered.map(to))];
  return d;
}

// ---------------------------------------------------------------- when it opens
/**
 * What the eruption is still waiting for, or null if it may open now.
 *   ctx = { stage     state.eruption.stage
 *           chapter   rival.chapter (5 once the relic scramble is over)
 *           day       today; metDay: the day of the last meeting with Sable
 *           live      true while anything else of Sable's is going on
 *           busy      ids of islands something else needs as they are: the relic
 *                     scramble's, a refit fitting's, an active quest's target }
 * Returns 'opened' | 'scramble' | 'day' | 'sable' | 'island' | null.
 */
export function waitsFor(ctx) {
  if (reached(ctx, 'called')) return 'opened';
  if (!(ctx.chapter >= 5)) return 'scramble';
  if (!(ctx.day > (ctx.metDay ?? 0))) return 'day';
  if (ctx.live) return 'sable';
  if ((ctx.busy || []).some((id) => id === ERUPTION.from || id === ERUPTION.to)) return 'island';
  return null;
}

/** May the eruption open now? (See waitsFor.) */
export const canOpen = (ctx) => waitsFor(ctx) === null;

/** Dismasted, chapter 5's encounter, waits until the eruption is done. */
export const dismastedCanOpen = (eruption) => reached(eruption, 'done');

// ---------------------------------------------------------------- the trips
export const TRIPS = ERUPTION.trips.length - 1;

/** A trip's numbers (ERUPTION.trips): 1-3, or 0 for the mountain at rest. */
export const tripFacts = (trip) => ERUPTION.trips[Math.min(TRIPS, Math.max(0, trip | 0))];

/** How many townsfolk go on each trip, between the two ships. */
export const perTrip = () => ERUPTION.people / TRIPS;

/**
 * The count after some trips. `landed`: one entry a trip finished, true if you put your
 * boatload ashore yourself, false if you went down and they were pulled out of the water
 * (they count as Sable's). The numbers always work out: what you don't carry, Sable does.
 */
export function tally(landed) {
  let you = 0, sable = 0;
  for (const mine of landed.slice(0, TRIPS)) {
    const yours = mine ? Math.min(ERUPTION.carry, perTrip()) : 0;
    you += yours; sable += perTrip() - yours;
  }
  return { you, sable, safe: you + sable, of: ERUPTION.people };
}

/**
 * The count at the start of trip `trip`, for a voyage loaded mid-run: whatever was landed
 * on the trip being sailed is landed again, so the count is what the trips before it left
 * (you never more than a boatload a trip; Sable the rest).
 */
export function atTripStart(E) {
  const done = Math.max(0, Math.min(TRIPS, (E.trip | 0) - 1));
  const you = Math.min(E.you | 0, ERUPTION.carry * done);
  return { ...E, you, sable: perTrip() * done - you };
}

/** Which tally Sable reads out on the beach: 'even', 'sable' (you went down) or 'you'. */
export const tallyKey = (you, sable) => (you > sable ? 'you' : sable > you ? 'sable' : 'even');

/** Seconds until the next aimed volley on this trip (Infinity at rest). */
export function volleyGap(trip, rng) {
  const E = tripFacts(trip).every;
  return E ? lerp(E[0], E[1], rng()) : Infinity;
}

/** Seconds until the next stray falls in the channel on this trip (Infinity at rest). */
export function strayGap(trip, rng) {
  const E = tripFacts(trip).stray;
  return E ? lerp(E[0], E[1], rng()) : Infinity;
}

/** How many shots the next volley has: 1, sometimes a pair on trip 2, three on trip 3. */
export function volleySize(trip, rng) {
  const odds = tripFacts(trip).shots;
  let roll = rng();
  for (let n = 0; n < odds.length; n++) { roll -= odds[n]; if (roll < 0) return n + 1; }
  return odds.length;
}

// ---------------------------------------------------------------- the helm
// How a boat answers its helm, as boat.js has it (simulate): the check holds these to it.
// `ease` and `easeV`: how fast a boat slows once its sails stop drawing.
export const HELM = { slow: 0.35, fast: 0.65, at: 8, rate: 0.85, lag: 6, drag: 0.08, ease: 0.1, easeV: 0.011 };

/** The slowest rudder there is: the one every volley has to be fair to. */
export const slowestRudder = () => Math.min(...UPGRADES.find((U) => U.key === 'rudder').tiers.map((T) => T.value));

/**
 * Where a boat is `seconds` on with the helm held at `steer` (-1 hard to port, 0, +1 hard
 * to starboard). `rudder`: its rudder's value; `loaded`: full of townsfolk, so slower to
 * turn. The sails are left as they are: only the turn costs speed, as in boat.js, unless
 * `slack` is true, when the boat also slows as if the turn had spilled its wind. `late`:
 * the helm is only put over this many seconds on (the course is held till then).
 */
export function sailOn(boat, steer, seconds, rudder = 1, loaded = false, out = {}, slack = false, late = 0) {
  let x = boat.x, z = boat.z, h = boat.heading, v = boat.speed, r = 0;
  const turn = rudder * (loaded ? ERUPTION.loaded.turn : 1), dt = 0.05;
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    const step = Math.min(dt, seconds - t);
    const s = t < late - 1e-9 ? 0 : steer;
    r = s + (r - s) * Math.exp(-HELM.lag * step);
    h -= r * (HELM.slow + HELM.fast * Math.min(1, Math.abs(v) / HELM.at)) * HELM.rate * turn * step;
    v *= 1 - Math.abs(r) * HELM.drag * step;
    if (slack) v *= Math.exp(-(HELM.ease + Math.abs(v) * HELM.easeV) * step);
    x += Math.sin(h) * v * step; z += Math.cos(h) * v * step;
  }
  out.x = x; out.z = z; out.heading = h; out.speed = v;
  return out;
}

const HELMS = [1, -1, 0];
const at = {};

/**
 * The helm that takes this boat clear of every shot (further than ERUPTION.near, and
 * ERUPTION.clear to spare) by the time each lands: +1, -1 or 0, or null if there is none.
 * It has to work whether the boat keeps its speed through the turn or loses its wind, and
 * with the helm put over `late` seconds after the ring shows (ERUPTION.react: nobody turns
 * the instant they see it). `first`: the side to try first (the side the gap is on).
 */
export function wayOut(boat, shots, rudder = slowestRudder(), loaded = true, first = 1, late = ERUPTION.react) {
  const need = ERUPTION.near + ERUPTION.clear;
  for (const k of HELMS) {
    const steer = k * (first < 0 ? -1 : 1);
    if ([false, true].every((slack) => shots.every((S) => { sailOn(boat, steer, S.t, rudder, loaded, at, slack, late); return Math.hypot(at.x - S.x, at.z - S.z) > need; }))) return steer;
  }
  return null;
}

// ---------------------------------------------------------------- fireballs
/**
 * An aimed volley: a line of shots across the boat's course, where it will be when they
 * land if it holds its course and speed. The middle one is on the course itself; a pair
 * has a second beside it, and a volley of three a third beyond a gap of clear water on
 * the other side. Only the trip's `aim` share of volleys are truly aimed: the rest are laid
 * ERUPTION.wide metres further ahead, a warning that lands close (`aim`: that share, 0 for
 * none truly aimed). Returns { shots, warn,
 * side (+1: the gap is to starboard), aimed, off (metres the line was laid further ahead,
 * as a warning or so that there is a way out; 0 = truly aimed) }.
 */
export function volley(boat, trip, rng, rudder = slowestRudder(), loaded = true, aim = tripFacts(trip).aim ?? 1) {
  const T = tripFacts(trip), n = volleySize(trip, rng), side = rng() < 0.5 ? -1 : 1, aimed = rng() < aim;
  const fx = Math.sin(boat.heading), fz = Math.cos(boat.heading), sx = -fz, sz = fx;
  const across = [0, -side * ERUPTION.wall, side * (2 * ERUPTION.near + ERUPTION.gap)].slice(0, n);
  const lead = boat.speed * T.warn;
  for (let off = aimed ? 0 : ERUPTION.wide; ; off += 3) {
    const shots = across.map((a, i) => ({ x: boat.x + fx * (lead + off) + sx * a, z: boat.z + fz * (lead + off) + sz * a, t: T.warn + i * ERUPTION.stagger, aimed: true }));
    // (far enough ahead, holding the course is always clear: this ends)
    if (wayOut(boat, shots, rudder, loaded, side) !== null) return { shots, warn: T.warn, side, aimed, off };
  }
}

/**
 * A stray: it falls at random within ERUPTION.reach of the boat, so the sea looks under
 * fire, but never where the boat could not get clear of it. Returns a shot.
 */
export function stray(boat, trip, rng, rudder = slowestRudder(), loaded = true) {
  const T = tripFacts(trip);
  for (;;) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * ERUPTION.reach;
    const S = { x: boat.x + Math.cos(a) * d, z: boat.z + Math.sin(a) * d, t: T.warn, aimed: false };
    if (wayOut(boat, [S], rudder, loaded) !== null) return S;
  }
}

/** What a fireball landing `d` metres from the hull is: 'direct', 'near' or null (a column of steam). */
export const hitKind = (d) => (d <= ERUPTION.direct ? 'direct' : d <= ERUPTION.near ? 'near' : null);

/**
 * What a hit costs, as a share of the hull's full strength (multiply by the hull for hull
 * points). `hull`: the hull's tier (state.upgrades.hull); `keel`: its resistance, 0-1.
 * A better hull takes a tenth less a tier above the expected one, and never more than
 * 30% less; the keel counts for less than in rough water.
 */
export function hitShare(kind, hull, keel = 0) {
  const base = ERUPTION.share[kind];
  if (!base) return 0;
  const off = Math.min(ERUPTION.hull.most, ERUPTION.hull.step * Math.max(0, hull - ERUPTION.hull.from));
  return base * (1 - off) * (1 - keel * ERUPTION.keel);
}

/** The hull after putting people ashore: one under the patch line is patched up to it. */
export const patched = (health, full) => Math.max(health, full * ERUPTION.patch);

// ---------------------------------------------------------------- the refugees' quests
// Five, on New Saltmarsh's board, one at a time (13.3). state.eruption.quests is how many
// are done; the one being done is an ordinary quest in state.quests.active, marked
// `refugee: <id>` (quests.js), so it is saved, tracked and carried like any other.
//   kind      'gather': crates fished out of the channel at sea (no landing);
//             'retrieve': an item carried down from Old Saltmarsh, waiting at the level's
//             spot of the name `spot` (ashore.js) only while its quest is active
//   chart     handing it in puts an uncharted island on your chart (the map fragment's way)
//   paint     handing it in puts this paint in the paint yard (paints.js)
//   bell      handing it in hangs the bell: the port rings it when you dock
// The words are REFUGEES.quests in eruption-text.js, in the same order.
export const REFUGEE_QUESTS = [
  { id: 'floats', kind: 'gather' },
  { id: 'seeds', kind: 'retrieve', spot: 'seeds' },
  { id: 'charts', kind: 'retrieve', spot: 'charts', chart: true },
  { id: 'tools', kind: 'retrieve', spot: 'tools', paint: 'paint:cinderBlack' },
  { id: 'bell', kind: 'retrieve', spot: 'bell', bell: true },
].map((Q, i) => ({ ...Q, n: i + 1, gold: ERUPTION.quests.gold[i] }));

/** A refugee quest's id as a quest (state.quests.active). */
export const refugeeQuestId = (id) => `refugee.${id}`;

/**
 * What New Saltmarsh's board has for the town, or null: one quest at the most.
 *   ctx = { eruption   state.eruption
 *           day        today
 *           active     the refugee quest being done (its `refugee` id), or null
 *           landable   Old Saltmarsh has a level to land on (ashore.js canLand)
 *           holds      the anchor you have holds there (the tempered chain) }
 * Returns { quest, state }: 'active' (taken, not yet handed in), 'offer' (to take), or
 * 'locked' (it is there to see, but the old island is still too hot to land on). A quest
 * whose island has no level yet is not there at all: the chain waits.
 */
export function refugeeOffer(ctx) {
  const E = ctx.eruption;
  if (!reached(E, 'done')) return null;
  const quest = REFUGEE_QUESTS[E.quests | 0];
  if (!quest) return null;
  if (ctx.active) return ctx.active === quest.id ? { quest, state: 'active' } : null;
  if (!(ctx.day >= (E.day | 0) + ERUPTION.quests.after)) return null;
  if (quest.kind === 'gather') return { quest, state: 'offer' };
  if (!ctx.landable) return null;
  return { quest, state: ctx.holds ? 'offer' : 'locked' };
}

/** The bell hangs in the new tower (the port rings it when you dock). */
export const bellHung = (eruption) => reached(eruption, 'done') && (eruption.quests | 0) >= REFUGEE_QUESTS.findIndex((Q) => Q.bell) + 1;

/** How far the new town has got, by quests done: 0 the camp, 1 gardens and frames, 2 houses and the tower, 3 the bell (camp-layout.js). */
export const townStage = (quests) => (quests >= 5 ? 3 : quests >= 3 ? 2 : quests >= 2 ? 1 : 0);
/** What New Saltmarsh's harbor has to say with `quests` done: those of `talk` (eruption-text.js AFTER.talk) that are true by then. */
export const talkNow = (talk, quests = 0) => talk.filter((T) => (quests || 0) >= (T.from ?? 0) && (quests || 0) <= (T.until ?? Infinity));

/**
 * Where the crates float: `ERUPTION.quests.crates` places spread along the channel from
 * dock `A` to jetty `B`, each `clear(x, z)` (open water, as the caller's world has it).
 * Always the same places: the stream is its own, and nothing is drawn from the world's.
 */
export function crateSpots(A, B, clear = () => true) {
  const Q = ERUPTION.quests, rng = mulberry32(Q.seed), out = [];
  const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  for (let i = 0; i < Q.crates; i++) {
    for (let tries = 0; tries < 80; tries++) {
      const t = lerp(0.12, 0.88, (i + rng()) / Q.crates), w = (rng() * 2 - 1) * Q.wide;
      const x = A.x + ux * len * t - uz * w, z = A.z + uz * len * t + ux * w;
      if (!clear(x, z) || out.some((p) => Math.hypot(p.x - x, p.z - z) < Q.apart)) continue;
      out.push({ x, z });
      break;
    }
  }
  return out;
}

/** The water the crates are in, for the chart and the tracker: { x, z, r }. */
export function crateWaters(A, B) {
  const len = Math.hypot(B.x - A.x, B.z - A.z);
  return { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, r: Math.hypot(len * 0.38 + 60, ERUPTION.quests.wide) + 60 };
}
