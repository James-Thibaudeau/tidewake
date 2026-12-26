// What a late-game captain earns in an hour: `tidewake.debug.income()` (debug.js).
// Phase 10's prices (the restoration, the paint yard, fireworks) are set from it.
//
// A test captain works the game's own quest boards (quests.generate, for the real
// ports and the real days) with everything charted, the story done and the anchor
// refitted, so every board offers what a late game offers. It takes the best-paying
// jobs, three at a time, and sails to whichever stop is nearest. Along the way the
// sea-event director's own rules (sightings.js) roll what turns up, so "Sighting
// wanted" jobs are searched for as in the game and the ghost ship drops her cache;
// salvage adrift is measured by running the game's own spawner (game.updateFlotsam)
// along a straight course. Sailing time comes from the boat's own speed rule
// (boat.js: point of sail × wind × 15 × the sail upgrade).
//
// Owning diving gear (opts.gear, or the save's), it takes the boards' dive jobs too, by its
// hose, the weather and the light as the game has them (mayDive), and waits out what won't do.
//
// What is assumed rather than run is in TIME below: seconds docked, hauling, climbing, diving,
// following the ghost ship, racing Sable. Nothing is saved; the quest state, the
// charted set and the day are put back as they were.
import { UPGRADES, DAY_LENGTH, SEARCH } from './config.js';
import { pointOfSail } from './boat.js';
import { WEATHER } from './weather.js';
import { eventWeights, applyBounties, pickKind, nextRoll } from './sightings.js';
import { seaAt } from './sea-zones.js';
import { difficultyFor } from './ashore/kit.js';
import { FRIEND } from './rival-text.js';
import { mayDive } from './dive-rules.js';
import { mulberry32, TAU } from './util.js';

// Seconds spent on things the captain does by hand (estimates, not measurements).
export const TIME = {
  dock: 45,                                   // slowing in, the port screen, the board, setting sail
  haul: 15,                                   // stopping over a salvage site
  climb: { easy: 120, medium: 180, hard: 240 }, // landing, up to the vault and back (the test climber takes 25-60 s up)
  // stopping by the buoy, down, to the chest and back, and up: the test diver's own time on the world's sites
  // (dive-pilot.js: 48-87 s by kind) half as long again, and 25 s at the top
  dive: { reef: 150, kelp: 135, wreck: 110, ice: 135, court: 115 },
  follow: 150,                                // following the ghost ship to her cache
  race: 180,                                  // one rematch with Sable
  giveUp: 720,                                // searching a circle this long, the job is dropped
  live: 70,                                   // how long a sea event lasts before the next roll's clock starts
};
const PRACTICAL = 0.85;  // of the best speed made good, after tacks, slowing at either end and going round islands
const RACE_WIN = 0.75;   // rematches won
// Weather by share of time: where weather.js's NEXT table settles in the coastal band (sea-zones.js BANDS),
// which is where the routes between ports mostly run.
const WEATHER_MIX = { clear: 0.163, breezy: 0.251, cloudy: 0.213, rain: 0.222, storm: 0.077, fog: 0.074 };

/** The best speed made good, as a share of a beam reach, toward a course `c` radians off the wind's eye. */
function vmg(c) {
  let best = 0;
  for (let h = 0; h <= Math.PI; h += Math.PI / 180) best = Math.max(best, pointOfSail(h) * Math.cos(h - c));
  return best;
}

/** How dark it is at dayT (0-1), as sky.js works it out (1 = night). */
function nightAt(dayT) {
  const ang = (dayT - 0.25) * TAU, elev = Math.sin(ang) / Math.hypot(1, 0.38);
  const t = Math.min(1, Math.max(0, (elev + 0.2) / 0.22));
  return 1 - t * t * (3 - 2 * t);
}

function pickWeather(rng) {
  let r = rng();
  for (const [k, p] of Object.entries(WEATHER_MIX)) if ((r -= p) < 0) return k;
  return 'clear';
}

/**
 * Salvage adrift, from the game's own spawner (game.updateFlotsam), sailed through open sea
 * (the course wanders, and turns back towards the middle near the edge). chase: true steers
 * for the nearest piece within 700 m and 70° of the bow, as a captain out for barrels would.
 * Returns gold a kilometre and an hour, and pieces a kilometre.
 */
export function measureFlotsam(game, { seconds = 3600, speed = 22, chase = false, seed = 1 } = {}) {
  const g = game, b = g.boat, mode = g.mode, cargo = g.state.cargo, x0 = b.pos.x, z0 = b.pos.z;
  const play = g.audio.play, toast = g.ui.toast, rng = mulberry32(seed);
  g.audio.play = () => {}; g.ui.toast = () => {};
  g.mode = 'sailing';
  const dt = 0.25;
  let gold = 0, n = 0, dist = 0, h = rng() * TAU, turnT = 0;
  try {
    b.pos.x = 0; b.pos.z = -3000;
    for (let t = 0; t < seconds; t += dt) {
      if ((turnT -= dt) <= 0) { h += (rng() - 0.5) * 1.6; turnT = 120 + rng() * 120; }
      if (Math.max(Math.abs(b.pos.x), Math.abs(b.pos.z)) > 5200) h = Math.atan2(-b.pos.x, -b.pos.z);
      let to = h;
      if (chase) {
        let best = 700;
        for (const f of g.flotsam) {
          const d = Math.hypot(f.x - b.pos.x, f.z - b.pos.z), a = Math.atan2(f.x - b.pos.x, f.z - b.pos.z);
          if (d < best && Math.abs(((a - h + 3 * Math.PI) % TAU) - Math.PI) < 1.2) { best = d; to = a; }
        }
      }
      b.pos.x += Math.sin(to) * speed * dt;
      b.pos.z += Math.cos(to) * speed * dt;
      dist += speed * dt;
      const before = g.state.cargo;
      g.updateFlotsam(dt);
      if (g.state.cargo > before) { gold += g.state.cargo - before; n++; }
    }
  } finally {
    g.state.cargo = cargo; g.mode = mode; b.pos.x = x0; b.pos.z = z0;
    g.audio.play = play; g.ui.toast = toast;
  }
  return { perKm: (gold * 1000) / dist, perHour: (gold * 3600) / seconds, piecesPerKm: (n * 1000) / dist, km: dist / 1000 };
}

/**
 * The test captain. opts: hours (6), seed (1), flotsam (gold a km; measured if not given),
 * practical (share of the best speed made good, PRACTICAL), time (any of TIME, in seconds),
 * gear (0-3: the diving gear owned, in place of the save's; 0 is a captain who doesn't dive).
 * Returns gold an hour by source, where the time went, and what each kind of job paid.
 */
export function lateGameIncome(game, opts = {}) {
  const g = game, W = g.world, s = g.state, Q = g.quests.Q;
  const hours = opts.hours ?? 6, rng = mulberry32(opts.seed ?? 1);
  const T = { ...TIME, ...opts.time }, practical = opts.practical ?? PRACTICAL;
  const sail = UPGRADES.find((u) => u.key === 'sail'), sailValue = sail.tiers[s.upgrades.sail || 0].value;
  const flotsam = opts.flotsam ?? measureFlotsam(g).perKm;
  const D = g.dive, gear = opts.gear ?? D.tier;
  const keep = { active: Q.active, discovered: s.discovered, day: s.day, tier: s.dive.tier };
  const warnings = [];
  if (!g.story?.canGoAshore) warnings.push('the story has not opened going ashore: no fetch jobs (debug.journals(7, { anchor: true }))');
  if ((g.refits?.tier ?? 0) < 4) warnings.push('the anchor is not fully refitted: fewer islands to fetch from (debug.refit(4))');
  if ((s.upgrades.sail || 0) < sail.tiers.length - 1) warnings.push('the sails are not the best: debug.give({ upgrades: \'max\' })');

  const gold = { deliver: 0, onTime: 0, salvage: 0, retrieve: 0, dive: 0, sighting: 0, flotsam: 0, ghostCache: 0, rematch: 0 };
  const time = { sailing: 0, docked: 0, hauling: 0, climbing: 0, diving: 0, waiting: 0, searching: 0, following: 0, racing: 0 };
  const jobs = {}, given = {};
  const active = [], done = new Set(), miss = {};
  let t = 0, at = W.home, pos = { x: W.home.dock.x, z: W.home.dock.z };
  let weather = pickWeather(rng), weatherT = 100 + rng() * 160, windA = rng() * TAU, rollT = nextRoll(rng), raced = 0;
  const day0 = s.day || 1, dayT0 = s.dayT ?? 0.3;
  const dayAt = () => day0 + Math.floor((dayT0 + t / DAY_LENGTH));
  const dayT = () => (dayT0 + t / DAY_LENGTH) % 1;
  const chapter = Math.max(2, g.story?.chapter ?? 0);
  const ports = W.ports;
  const nearestPort = (p) => ports.reduce((a, P) => (Math.hypot(P.dock.x - p.x, P.dock.z - p.z) < Math.hypot(a.dock.x - p.x, a.dock.z - p.z) ? P : a));
  const speedNow = (c) => vmg(c) * WEATHER[weather].wind * 0.94 * 15 * sailValue * practical;

  // the clock: weather comes and goes, and while sailing the sea-event director rolls
  const tick = (dt, here, search = null) => {
    let left = dt;
    while (left > 0) {
      const pace = search ? SEARCH.pace : 1, step = Math.min(left, weatherT, rollT / pace);
      t += step; left -= step; weatherT -= step; rollT -= step * pace;
      if (weatherT <= 0) { weather = pickWeather(rng); weatherT = 100 + rng() * 160; windA += (rng() - 0.5) * 1.6; }
      if (rollT > 0) continue;
      rollT = nextRoll(rng) + T.live;
      const p = here(), w = eventWeights({ z: p.z, night: nightAt(dayT()), weather, chapter, sea: seaAt(p.x, p.z) });
      if (search) applyBounties(w, [search], p.x, p.z);
      const kind = pickKind(rng, w, miss);
      if (search && kind === search.kind) { search.seen = true; return; }
      if (kind === 'ghostShip' && !search) {
        gold.ghostCache += 110 + Math.floor(rng() * 9) * 10; time.following += T.follow; t += T.follow;
      }
    }
  };
  const sailTo = (to) => {
    const d = Math.hypot(to.x - pos.x, to.z - pos.z);
    if (d < 1) return;
    const course = Math.atan2(to.x - pos.x, to.z - pos.z), v = Math.max(3, speedNow(Math.abs(((course - windA + 3 * Math.PI) % TAU) - Math.PI)));
    const from = { ...pos }, dur = d / v, t0 = t;
    tick(dur, () => { const k = Math.min(1, (t - t0) / dur); return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k }; });
    time.sailing += dur;
    gold.flotsam += (flotsam * d) / 1000;
    pos = { x: to.x, z: to.z };
  };
  // (a dive job is a retrieve quest to the game, and a source of its own here)
  const pay = (q, amount) => { const k = q.dive ? 'dive' : q.type; gold[k] += amount; jobs[k] = (jobs[k] || 0) + 1; given[k] = (given[k] || 0) + amount; };
  const canDive = (site) => mayDive(site, { tier: gear, speed: 0, rough: seaAt(site.x, site.z).rough, storm: weather === 'storm', dark: nightAt(dayT()) }).ok;
  const finish = (q) => { active.splice(active.indexOf(q), 1); done.add(q.id); };

  const dock = (P) => {
    at = P; pos = { x: P.dock.x, z: P.dock.z };
    t += T.dock; time.docked += T.dock;
    for (const q of [...active]) {
      const here = (q.type === 'deliver' && q.target === P.id) || (q.type === 'retrieve' && q.state === 'ready' && q.from === P.id) ||
        ((q.type === 'salvage' || q.type === 'sighting') && q.state === 'ready');
      if (!here) continue;
      pay(q, q.reward.gold);
      if (q.type === 'deliver' && dayAt() - q.acceptedDay <= q.days) { gold.onTime += q.bonus; given.deliver += q.bonus; }
      finish(q);
    }
    // Sable ties up at one port a day after the finale: a rematch, once a day
    s.day = dayAt();
    if (raced < s.day && g.rival?.friendPort?.()?.id === P.id) {
      raced = s.day; t += T.race; time.racing += T.race;
      if (rng() < RACE_WIN) gold.rematch += FRIEND.rematchGold;
    }
    // the board: today's offers, best pay for the time first
    Q.active = active;
    const offers = g.quests.generate(P, dayAt()).filter((o) => !done.has(o.id) && !active.some((q) => q.id === o.id));
    const est = (o) => {
      const d = o.dist, v = 20;
      if (o.dive) return (2 * d) / v + T.dive[D.site(o.dive).kind];
      return o.type === 'retrieve' ? (2 * d) / v + T.climb[difficultyFor(W.islands[o.target]).tier] : d / v + (o.type === 'sighting' ? 300 : 60);
    };
    offers.sort((a, b) => b.reward.gold / est(b) - a.reward.gold / est(a));
    for (const o of offers) if (active.length < 3) active.push({ ...o, state: 'active', acceptedDay: dayAt() });
  };

  try {
    s.discovered = new Set(W.islands.map((I) => I.id));
    s.dive.tier = gear;
    dock(at);
    while (t < hours * 3600) {
      // every stop the jobs aboard could take you to, nearest first
      const stops = [];
      for (const q of active) {
        if (q.type === 'deliver') stops.push({ q, at: W.islands[q.target].dock, port: W.islands[q.target] });
        else if (q.state === 'ready') {
          const P = q.type === 'retrieve' ? W.islands[q.from] : nearestPort(pos);
          stops.push({ q, at: P.dock, port: P });
        } else if (q.type === 'salvage') stops.push({ q, at: q.site });
        else if (q.type === 'sighting') stops.push({ q, at: q.area });
        else if (q.dive) { const site = D.site(q.dive); stops.push({ q, at: site, site }); }
        else if (q.type === 'retrieve') { const I = W.islands[q.target]; stops.push({ q, at: I, island: I }); }
      }
      if (!stops.length) {
        // nothing aboard and nothing on the board: on to the nearest other port
        const P = ports.filter((p) => p !== at).sort((a, b) => Math.hypot(a.dock.x - pos.x, a.dock.z - pos.z) - Math.hypot(b.dock.x - pos.x, b.dock.z - pos.z))[0];
        sailTo(P.dock); dock(P); continue;
      }
      const dist = (S) => Math.hypot(S.at.x - pos.x, S.at.z - pos.z) - (S.island ? S.island.r : 0);
      stops.sort((a, b) => dist(a) - dist(b));
      // (a dive that can't be made now waits, if there is anything else to do)
      const S = stops.find((o) => !o.site || canDive(o.site)) || stops[0], q = S.q;
      if (S.port) { sailTo(S.at); dock(S.port); continue; }
      if (S.island) {
        const I = S.island, k = Math.max(0, 1 - I.r / Math.max(1, Math.hypot(I.x - pos.x, I.z - pos.z)));
        sailTo({ x: pos.x + (I.x - pos.x) * k, z: pos.z + (I.z - pos.z) * k });
        const c = T.climb[difficultyFor(I).tier];
        t += c; time.climbing += c; q.state = 'ready'; continue;
      }
      sailTo(S.at);
      if (S.site) {
        const t0 = t;
        while (!canDive(S.site)) tick(10, () => pos); // (a storm, or the night without the Deep lamp)
        const c = T.dive[S.site.kind];
        time.waiting += t - t0; t += c; time.diving += c; q.state = 'ready'; continue;
      }
      if (q.type === 'salvage') { t += T.haul; time.hauling += T.haul; q.state = 'ready'; continue; }
      // a sighting: cruise the circle until the director turns one up, or give up
      const search = { kind: q.kind, x: q.area.x, z: q.area.z, r: q.area.r, seen: false }, t0 = t;
      rollT = Math.min(rollT, SEARCH.soon[0] + rng() * (SEARCH.soon[1] - SEARCH.soon[0])); // sailing in, the director looks soon
      while (!search.seen && t - t0 < T.giveUp) tick(30, () => search, search);
      time.searching += t - t0;
      gold.flotsam += (flotsam * (t - t0) * 12) / 1000; // cruising round the circle at about 12 m/s
      if (search.seen) q.state = 'ready';
      else { jobs.droppedSightings = (jobs.droppedSightings || 0) + 1; finish(q); }
    }
  } finally {
    Q.active = keep.active; s.discovered = keep.discovered; s.day = keep.day; s.dive.tier = keep.tier;
  }

  const h = t / 3600, perHour = {}, share = {};
  for (const [k, v] of Object.entries(gold)) perHour[k] = Math.round(v / h);
  for (const [k, v] of Object.entries(time)) share[k] = Math.round((v / t) * 100);
  const average = {};
  for (const k of Object.keys(given)) average[k] = Math.round(given[k] / jobs[k]);
  return {
    hours: Math.round(h * 10) / 10, perHour: Math.round(Object.values(gold).reduce((a, b) => a + b, 0) / h),
    bySource: perHour, timeShare: share, jobs, averagePay: average,
    flotsamPerKm: Math.round(flotsam * 10) / 10, warnings,
  };
}
