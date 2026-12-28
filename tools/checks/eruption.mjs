// The mountain wakes (eruption-rules.js, Phase 13): every volley leaves a way out for
// the slowest rudder, loaded; a hit costs what the plan's table says; the two islands
// are where the plan says, with a dock each, a clear channel between and plain sea all
// round; raising Saltmarsh's mountain moved nothing else in the world; the eruption
// waits while something else needs either island; and saves load asleep.
import { join } from 'node:path';
import { SRC, load, source, bare } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function eruption() {
  const errors = [];
  const expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const R = await load('eruption-rules.js');
  const { OMENS } = await load('eruption-text.js');
  const { ERUPTION, UPGRADES, ROUGH, LAND_RANGE } = await load('config.js');
  const Z = await load('sea-zones.js');
  const { migrate } = await load('save.js');
  const { mulberry32 } = await load('util.js');

  // ---- the helm is boat.js's own (the rules sail a boat on paper to prove the way out)
  const boatSrc = source[join(SRC, 'boat.js')];
  const turn = boatSrc.match(/const turnRate = \(([\d.]+) \+ ([\d.]+) \* Math\.min\(1, Math\.abs\(this\.speed\) \/ (\d+)\)\) \* ([\d.]+) \* up\.rudder;/);
  const lag = boatSrc.match(/this\.rudder = damp\(this\.rudder, ctl\.steer, (\d+), dt\);/), drag = boatSrc.match(/this\.speed \*= 1 - Math\.abs\(this\.rudder\) \* ([\d.]+) \* dt;/);
  const ease = boatSrc.match(/const rate = target > this\.speed \? [\d.]+ : ([\d.]+) \+ Math\.abs\(this\.speed\) \* ([\d.]+);/);
  if (!turn || !lag || !drag || !ease) errors.push("boat.js: can't find how the boat turns and slows (update this check and HELM in eruption-rules.js)");
  else {
    const H = R.HELM, theirs = [+turn[1], +turn[2], +turn[3], +turn[4], +lag[1], +drag[1], +ease[1], +ease[2]], ours = [H.slow, H.fast, H.at, H.rate, H.lag, H.drag, H.ease, H.easeV];
    expect(theirs.join() === ours.join(), `HELM in eruption-rules.js (${ours.join(', ')}) is not how boat.js turns a boat (${theirs.join(', ')})`);
  }
  const slowest = Math.min(...UPGRADES.find((U) => U.key === 'rudder').tiers.map((T) => T.value));
  expect(R.slowestRudder() === slowest && UPGRADES.find((U) => U.key === 'rudder').tiers[0].value === slowest, 'the slowest rudder should be the first tier');

  // ---- the trips: three, each worse than the last
  expect(R.TRIPS === 3 && ERUPTION.people % R.TRIPS === 0 && ERUPTION.carry <= R.perTrip(), 'three trips, the town shared evenly between them, and a boatload no more than a trip\'s share');
  for (let t = 2; t <= R.TRIPS; t++) {
    const a = R.tripFacts(t - 1), b = R.tripFacts(t);
    expect(b.every[1] <= a.every[0] && b.every[0] < a.every[0] && b.warn < a.warn && b.stray[1] < a.stray[0] && b.severity > a.severity, `trip ${t} should be worse than trip ${t - 1}: sooner volleys, less warning, more strays, a rougher sea`);
  }
  for (let t = 1; t <= R.TRIPS; t++) {
    const T = R.tripFacts(t);
    expect(Math.abs(T.shots.reduce((s, p) => s + p, 0) - 1) < 1e-9, `trip ${t}: the odds of a volley's size should add up to 1`);
    expect(ROUGH.floor[T.severity] > 0, `trip ${t}: severity ${T.severity} has no swell in ROUGH`);
  }
  expect(R.tripFacts(0).every === null && R.volleyGap(0, Math.random) === Infinity && R.strayGap(0, Math.random) === Infinity, 'at rest nothing should fall');
  expect(R.tripFacts(3).wave && !R.tripFacts(1).wave && !R.tripFacts(2).wave, 'the great wave belongs to trip 3 alone');
  expect(ERUPTION.direct < ERUPTION.near && ERUPTION.wall < 2 * ERUPTION.near && ERUPTION.gap > 0, 'a volley\'s wall should have no hole in it, and its gap should be open water');
  const count = (list) => JSON.stringify(R.tally(list));
  expect(count([true, true, true]) === JSON.stringify({ you: 3 * ERUPTION.carry, sable: ERUPTION.people - 3 * ERUPTION.carry, safe: ERUPTION.people, of: ERUPTION.people }), `three trips landed should bring everyone ashore: ${count([true, true, true])}`);
  expect(R.tally([true, false]).you === ERUPTION.carry && R.tally([true, false]).safe === 2 * R.perTrip() && R.tally([false, false, false]).sable === ERUPTION.people, 'a boatload pulled out of the water should count as Sable\'s, and nobody should be lost');

  // ---- always a way out. A second pilot, written here and stepped as the game steps
  // (60 a second), sails the slowest rudder, loaded, out of every volley: with the speed
  // held, with the wind spilled, and with the boat picking speed up through the turn.
  const pilot = (boat, steer, seconds, how) => {
    let { x, z, heading: h, speed: v } = boat, r = 0;
    const k = slowest * ERUPTION.loaded.turn, dt = 1 / 60, top = boat.speed * 1.3 + 2;
    for (let t = 0; t < seconds - 1e-9; t += dt) {
      const s = t < ERUPTION.react - 1e-9 ? 0 : steer;   // the helm goes over a moment after the ring shows
      r = s + (r - s) * Math.exp(-(+lag?.[1] || 6) * dt);
      if (how === 'slack') v += (0 - v) * (1 - Math.exp(-(0.1 + Math.abs(v) * 0.011) * dt));
      if (how === 'gain') v += (top - v) * (1 - Math.exp(-0.45 * dt));
      h -= r * (0.35 + 0.65 * Math.min(1, Math.abs(v) / 8)) * 0.85 * k * dt;
      v *= 1 - Math.abs(r) * 0.08 * dt;
      x += Math.sin(h) * v * dt; z += Math.cos(h) * v * dt;
    }
    return { x, z };
  };
  const clearance = (boat, shots, steer, how) => Math.min(...shots.map((S) => { const p = pilot(boat, steer, S.t, how); return Math.hypot(p.x - S.x, p.z - S.z); }));
  const rng = mulberry32(1313);
  let volleys = 0, tightest = Infinity, gained = 0;
  const aimedFrom = [0, 0, 0, 0], at12 = [0, 1, 2, 3].map(() => ({ aimed: 0, of: 0 }));
  for (let trip = 1; trip <= R.TRIPS; trip++) {
    for (let speed = 0; speed <= 36; speed += 1.5) {
      let laidOff = false;
      for (let n = 0; n < 24; n++) {
        const boat = { x: 3500 + rng() * 200, z: 900 + rng() * 200, heading: rng() * Math.PI * 2, speed };
        const V = R.volley(boat, trip, rng);
        volleys++;
        const T = R.tripFacts(trip);
        expect(V.shots.length >= 1 && V.shots.length <= T.shots.length && V.warn === T.warn && V.shots.every((S) => S.t >= T.warn), `trip ${trip}: a volley of ${V.shots.length} with ${V.warn} s of warning is not what the trip has`);
        const out = R.wayOut(boat, V.shots, slowest, true, V.side);
        const worst = out === null ? -1 : Math.min(clearance(boat, V.shots, out, 'held'), clearance(boat, V.shots, out, 'slack'));
        if (!(worst > ERUPTION.near)) { errors.push(`trip ${trip}, ${speed} m/s: a volley of ${V.shots.length} leaves no way out for the slowest rudder (the best helm ends ${worst.toFixed(1)} m from a fireball; a near miss reaches ${ERUPTION.near} m)`); continue; }
        tightest = Math.min(tightest, worst);
        if (clearance(boat, V.shots, out, 'gain') > ERUPTION.near) gained++;
        if (V.aimed && speed >= 12) { at12[trip].of++; if (V.off === 0) at12[trip].aimed++; }
        if (!V.aimed) expect(V.off >= ERUPTION.wide, `trip ${trip}: a warning volley should land at least ${ERUPTION.wide} m ahead`);
        else if (V.off > 0) laidOff = true;
        else {
          // truly aimed: hold the course and it lands on the hull; a volley of three has its gap on the side it says
          const held = pilot(boat, 0, V.shots[0].t, 'held');
          expect(R.hitKind(Math.hypot(held.x - V.shots[0].x, held.z - V.shots[0].z)) === 'direct', `trip ${trip}, ${speed} m/s: an aimed fireball should land on a boat that holds its course`);
          if (V.shots.length === 3) expect(out === V.side, `trip ${trip}, ${speed} m/s: the way out of a volley of three should be through its gap (helm ${V.side}), not helm ${out}`);
        }
        const S = R.stray(boat, trip, rng);
        expect(Math.hypot(S.x - boat.x, S.z - boat.z) <= ERUPTION.reach && R.wayOut(boat, [S]) !== null && !S.aimed, `trip ${trip}, ${speed} m/s: a stray should fall in sight of the boat and leave it a way out`);
      }
      if (laidOff) aimedFrom[trip] = speed + 1.5;
    }
    expect(at12[trip].aimed >= at12[trip].of * 0.75, `trip ${trip}: only ${at12[trip].aimed} of ${at12[trip].of} aimed volleys land on a boat making 12 m/s or more that holds its course; the expected boat should be in danger at an ordinary 12 m/s`);
  }
  expect(gained > volleys * 0.9, `only ${gained} of ${volleys} ways out still work if the boat picks up speed in the turn`);
  // a boat lying still is never trapped, and a made-up trap is seen for what it is
  const still = { x: 0, z: 0, heading: 1, speed: 0 };
  expect(R.wayOut(still, [{ x: 3, z: 3, t: 2.5 }]) === null, 'wayOut should say there is none for a boat lying still under a fireball');
  expect(R.volley(still, 3, rng).off > 0, 'a volley should be laid off a boat that is lying still');

  // ---- what a hit costs: the plan's table, by hull tier, and never more than 30% off
  const table = [[2, 14, 4], [3, 12.6, 3.6], [4, 11.2, 3.2], [5, 9.8, 2.8]];
  for (const [hull, direct, near] of table) {
    const d = R.hitShare('direct', hull) * 100, n = R.hitShare('near', hull) * 100;
    expect(Math.abs(d - direct) < 1e-9 && Math.abs(n - near) < 1e-9, `hull ${hull}: a direct hit should cost ${direct}% and a near miss ${near}%, not ${d.toFixed(2)}% and ${n.toFixed(2)}%`);
  }
  const top = UPGRADES.find((U) => U.key === 'hull').tiers.length - 1;
  for (let hull = 0; hull <= top + 3; hull++) {
    const s = R.hitShare('direct', hull), base = ERUPTION.share.direct;
    expect(s <= base + 1e-12 && s >= base * (1 - ERUPTION.hull.most) - 1e-12 && (hull === 0 || s <= R.hitShare('direct', hull - 1) + 1e-12), `hull ${hull}: the share should fall with the hull's tier, and by no more than ${ERUPTION.hull.most * 100}%`);
  }
  const keels = UPGRADES.find((U) => U.key === 'keel').tiers.map((T) => T.value);
  expect(ERUPTION.keel < ROUGH.keel && keels.every((k, i) => Math.abs(R.hitShare('direct', 2, k) - 0.14 * (1 - k * 0.3)) < 1e-9 && (i === 0 || R.hitShare('direct', 2, k) < R.hitShare('direct', 2, keels[i - 1]))), 'the keel should count for 0.3 of itself: less than in rough water, and more keel should still cost less');
  expect(R.hitShare('direct', top, keels[keels.length - 1]) > 0.06, 'the best boat should still feel a direct hit');
  expect(R.hitKind(0) === 'direct' && R.hitKind(ERUPTION.direct) === 'direct' && R.hitKind(ERUPTION.direct + 0.1) === 'near' && R.hitKind(ERUPTION.near) === 'near' && R.hitKind(ERUPTION.near + 0.1) === null && R.hitShare(null, 2) === 0, 'a hit is direct, near or a column of steam, by how far off it lands');
  expect(R.patched(10, 220) === 220 * ERUPTION.patch && R.patched(200, 220) === 200 && ERUPTION.rescue > ERUPTION.patch, 'a hull under the patch line is patched up to it, a sounder one left alone, and a rescue leaves a little more');

  // ---- the two islands, in the world as the game builds it
  const { world, islandHeight, edgeFactor } = await realWorld();
  const A = world.islands[ERUPTION.from], B = world.islands[ERUPTION.to];
  const near = (v, want, by) => Math.abs(v - want) <= by;
  expect(A?.name === 'Saltmarsh Harbor' && A.port && A.biome === 'temperate' && near(A.x, 3300, 1) && near(A.z, 1100, 1) && near(A.r, 177, 2), `island ${ERUPTION.from} should be Saltmarsh Harbor, a temperate port at 3300, 1100: it is ${A?.name} at ${Math.round(A?.x)}, ${Math.round(A?.z)}`);
  expect(B?.name === 'Saffron Reach' && !B.port && B.biome === 'tropical' && near(B.x, 3951, 1) && near(B.z, 744, 1) && near(B.r, 139, 2), `island ${ERUPTION.to} should be Saffron Reach, a tropical island at 3951, 744: it is ${B?.name} at ${Math.round(B?.x)}, ${Math.round(B?.z)}`);
  let note = 'no islands';
  if (A?.dock && B) {
    // the mountain: as tall as the plan says, on the shore, the dock and the town it had as a hill
    let peak = -Infinity;
    for (let x = -40; x <= 40; x += 2) for (let z = -40; z <= 40; z += 2) peak = Math.max(peak, islandHeight(A, A.x + x, A.z + z));
    expect(A.peak === ERUPTION.peak && A.mountain && peak > 85 && peak < 105, `Saltmarsh's mountain should stand about 95 m: it stands ${peak.toFixed(0)} m`);
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2, re = A.r * edgeFactor(A, a), at = (d) => islandHeight(A, A.x + Math.cos(a) * d, A.z + Math.sin(a) * d);
      if (!(at(re + 0.5) < 0 && at(re - 0.5) > 0)) { errors.push(`Saltmarsh's shore has moved at ${Math.round((a * 180) / Math.PI)}°`); break; }
    }
    let pond = Infinity;
    for (let k = 0; k < 6000; k++) { const a = k * 2.399, d = A.r * edgeFactor(A, a) * (0.05 + 0.9 * ((k * 0.618) % 1)); pond = Math.min(pond, islandHeight(A, A.x + Math.cos(a) * d, A.z + Math.sin(a) * d)); }
    expect(pond > 0.5, `Saltmarsh's mountain has a hollow that goes down to ${pond.toFixed(1)} m: the sea would show through the land`);
    expect(near(A.dock.x, 3356.54, 0.01) && near(A.dock.z, 924.16, 0.01) && near(A.treasure.x, 3294.55, 0.01) && near(A.treasure.z, 1240.87, 0.01), `Saltmarsh's dock and treasure should be where they were before the mountain: ${A.dock.x.toFixed(2)}, ${A.dock.z.toFixed(2)} and ${A.treasure.x.toFixed(2)}, ${A.treasure.z.toFixed(2)}`);
    // the town under the mountain (Phase 14.3): laid out on the mountain's foot, which `towns` holds to every rule a town keeps
    const town = (await load('town-layout.js')).layoutTown(A);
    expect(!!town && town.lots.length >= 35 && town.feature?.kind === 'bellTower', `Saltmarsh should have its town and its bell tower on the mountain's foot: ${town ? town.lots.length + ' buildings' : 'none'}`);
    const huts = town ? town.lots.map((K) => K.floor) : [0];

    // (that nothing else in the world moved is `forms`' to check now, against tools/world-baseline.json: islands with
    // shapes keep their places but not where their treasure and sea stacks lie, which a fingerprint here can't allow for)

    // the jetty: a dock on Saffron Reach's near shore, in water a boat can lie in, clear of its treasure and stacks
    const D = A.dock, J = B.dock;
    expect(!!J && B.jetty === true && world.ports.every((P) => P !== B), 'Saffron Reach should have a jetty, and still not be a port');
    if (J) {
      const depth = (x, z) => Math.max(...world.islands.map((I) => islandHeight(I, x, z)));
      const facing = Math.cos(J.angle - Math.atan2(D.z - B.z, D.x - B.x));
      expect(facing > 0.8, 'the jetty should be on the shore that faces Saltmarsh\'s dock');
      expect(depth(J.x, J.z) < -4 && depth(D.x, D.z) < -4, `a boat should float beside both docks: the water is ${(-depth(D.x, D.z)).toFixed(1)} m and ${(-depth(J.x, J.z)).toFixed(1)} m deep`);
      expect(Math.hypot(B.treasure.x - J.x, B.treasure.z - J.z) > 80 && [...B.rocks, ...A.rocks].every((K) => Math.hypot(K.x - J.x, K.z - J.z) > 40 + K.r), 'the jetty should be clear of Saffron Reach\'s treasure and of every sea stack');
      // the channel: far enough apart for three round trips to mean something, and a straight run of deep water
      const cross = Math.hypot(D.x - J.x, D.z - J.z), apart = Math.hypot(A.x - B.x, A.z - B.z);
      expect(near(apart, 742, 3) && cross > 400 && cross < 700, `the islands should be 742 m apart and the crossing 400-700 m: they are ${apart.toFixed(0)} m and ${cross.toFixed(0)} m`);
      let shallowest = -Infinity, rock = false;
      for (let k = 0; k <= 60; k++) {
        const x = D.x + (J.x - D.x) * (k / 60), z = D.z + (J.z - D.z) * (k / 60);
        shallowest = Math.max(shallowest, depth(x, z));
        if (k > 2 && k < 58 && world.rockHit(x, z, 12)) rock = true;
      }
      expect(shallowest < -4 && !rock, `the straight run from dock to jetty should be deep and clear: it shoals to ${(-shallowest).toFixed(1)} m${rock ? ' and meets a rock' : ''}`);
      expect(world.reefs.every((K) => Math.hypot(K.x - (D.x + J.x) / 2, K.z - (D.z + J.z) / 2) > cross / 2 + K.bound + 60), 'no reef should lie in the channel');
      // plain sea: no rough water, no home waters, over both islands, both docks and the channel
      Z.placeSeaZones(world.islands);
      const pts = [[D.x, D.z], [J.x, J.z]];
      for (const I of [A, B]) for (let k = 0; k < 24; k++) pts.push([I.x + Math.cos(k) * (I.bound + LAND_RANGE + 100), I.z + Math.sin(k) * (I.bound + LAND_RANGE + 100)]);
      for (let k = 0; k <= 20; k++) pts.push([D.x + (J.x - D.x) * (k / 20), D.z + (J.z - D.z) * (k / 20)]);
      const odd = pts.map(([x, z]) => Z.seaAt(x, z)).find((S) => S.rough || S.shallow || S.zone || S.floor);
      expect(!odd && Z.bandAt(A.x, A.z) !== 'home' && Z.bandAt(B.x, B.z) !== 'home', `the two islands and the channel should be in plain sea: ${JSON.stringify(odd)}`);
      // no landmark near; and the rule that every rough zone has a port within 2,000 m holds for the Cinder Rip with the port moved
      const marks = world.islands.filter((I) => I.landmark);
      for (const M of marks) for (const I of [A, B]) expect(Math.hypot(M.x - I.x, M.z - I.z) > 1500, `${M.name} is within 1,500 m of ${I.name}`);
      const rip = Z.SEA_ZONES.find((K) => K.id === 'rip'), toRip = (I) => Math.hypot(I.x - rip.x, I.z - rip.z) - (rip.outer + rip.fade);
      expect(rip && toRip(B) < toRip(A) && toRip(B) <= 2000, `with the port moved to Saffron Reach the Cinder Rip should still have it within 2,000 m (it is ${Math.round(toRip(B))} m; Saltmarsh is ${Math.round(toRip(A))} m)`);
      note = `Saltmarsh's mountain ${peak.toFixed(0)} m, its town's ${huts.length} buildings at ${Math.min(...huts).toFixed(0)}-${Math.max(...huts).toFixed(0)} m; dock to jetty ${cross.toFixed(0)} m of water at least ${(-shallowest).toFixed(0)} m deep`;
    }
  }

  // ---- when it opens: after the relic scramble, on a new day, with nothing of Sable's live and both islands free
  const ready = { stage: 'none', chapter: 5, day: 9, metDay: 8, live: false, busy: [3, 40] };
  const waits = (o) => R.waitsFor({ ...ready, ...o });
  expect(waits({}) === null && R.canOpen(ready) && R.canOpen({ ...ready, stage: 'omen' }) && R.canOpen({ ...ready, chapter: 8 }), 'the eruption should open when everything holds, in a save that has heard the rumble, and in an old save already past chapter 5');
  expect(waits({ chapter: 4 }) === 'scramble' && waits({ metDay: 9 }) === 'day' && waits({ live: true }) === 'sable', 'the eruption should wait for the relic scramble, for a new day and for Sable to be free');
  expect(waits({ busy: [ERUPTION.to] }) === 'island' && waits({ busy: [1, ERUPTION.from] }) === 'island', 'the eruption should wait while the relic scramble, a refit fitting or a quest needs either island');
  expect(['called', 'run', 'done'].every((stage) => waits({ stage }) === 'opened'), 'the eruption should open only once');
  expect(!R.dismastedCanOpen({ stage: 'run' }) && !R.dismastedCanOpen(null) && R.dismastedCanOpen({ stage: 'done' }), 'Dismasted should wait until the eruption is done');

  // ---- saves: one from before loads asleep; whatever is saved comes back whole; the port follows the town
  const blank = JSON.stringify(R.blankEruption());
  for (const old of [{}, { v: 1, banked: 40 }, { eruption: null }, { eruption: 'x' }, { eruption: { stage: 'boiling', trip: 9, you: -4, sable: 'many' } }]) {
    const e = migrate(structuredClone(old)).eruption;
    expect(e.stage === 'none' && JSON.stringify(e) === blank, `a save with eruption ${JSON.stringify(old.eruption)} should load with the mountain asleep: ${JSON.stringify(e)}`);
  }
  const mid = { stage: 'run', trip: 2, you: 15, sable: 30, quests: 0, day: 0 }, twice = migrate(migrate({ eruption: structuredClone(mid) })).eruption;
  expect(JSON.stringify(twice) === JSON.stringify(mid), `a save in the middle of the run should come back as it was: ${JSON.stringify(twice)}`);
  expect(R.STAGES.join() === 'none,omen,called,run,done' && R.reached({ stage: 'run' }, 'called') && !R.reached({ stage: 'omen' }, 'called'), 'the stages should run none, omen, called, run, done');
  for (const stage of R.STAGES) {
    const want = stage === 'done' ? ERUPTION.to : ERUPTION.from;
    expect(R.portNow(ERUPTION.from, { stage }) === want && R.portNow(0, { stage }) === 0 && R.portNow(ERUPTION.to, { stage }) === ERUPTION.to, `at stage ${stage}, what is keyed to Saltmarsh's port should be on island ${want}`);
  }
  const gameSrc = source[join(SRC, 'game.js')];
  expect(/eruption: blankEruption\(\)/.test(gameSrc) && /d\.eruption = s\.eruption/.test(gameSrc) && /s\.eruption = d\.eruption/.test(gameSrc), 'game.js should start, save and load state.eruption (freshState, knowledge, continueGame)');

  // ---- the ashfall (13.2): nowhere while it is off; at full, over the channel with both docks calm; the shader's line is the CPU's
  if (A?.dock && B?.dock) {
    const D = A.dock, J = B.dock, S = {};
    Z.placeSeaZones(world.islands);
    Z.setAshfall(0, 1);
    const around = [];
    for (let x = Math.min(D.x, J.x) - 900; x <= Math.max(D.x, J.x) + 900; x += 60) for (let z = Math.min(D.z, J.z) - 900; z <= Math.max(D.z, J.z) + 900; z += 60) around.push([x, z]);
    expect(around.every(([x, z]) => Z.ashAt(x, z) === 0 && Z.seaAt(x, z, S).roughZone !== 'ashfall' && S.zone !== 'ashfall'), 'with the ashfall at 0 there should be none of it anywhere');
    expect(!Z.SEA_ZONES.some((K) => K.id === 'ashfall'), 'the ashfall comes and goes, so it should not be a row of SEA_ZONES');
    Z.setAshfall(1, 3);
    const mid = Z.seaAt((D.x + J.x) / 2, (D.z + J.z) / 2, {}), atDock = Z.seaAt(D.x, D.z, {}), atJetty = Z.seaAt(J.x, J.z, {});
    expect(mid.roughZone === 'ashfall' && mid.severity === 3 && Math.abs(mid.floor - ROUGH.floor[3]) < 1e-6 && mid.wear > 0 && mid.wear < ROUGH.wear[3], `at full strength the middle of the channel should be the ashfall, as rough as trip 3 but wearing the hull less: ${JSON.stringify(mid)}`);
    let quarter = 0;
    for (let k = 1; k < 20; k++) if (Z.seaAt(D.x + (J.x - D.x) * (k / 20), D.z + (J.z - D.z) * (k / 20), S).roughZone === 'ashfall') quarter++;
    expect(quarter >= 15, `the ashfall should cover the crossing: ${quarter} of 19 points on it`);
    expect(atDock.floor < 0.05 && atJetty.floor < 0.05, `the water beside the dock and the jetty should stay calm in the ashfall: its floor is ${atDock.floor.toFixed(3)} and ${atJetty.floor.toFixed(3)}`);
    const far = Z.seaAt(A.x + 3000, A.z, {});
    expect(far.roughZone !== 'ashfall', 'the ashfall should end well short of 3 km away');
    // the shader's line, read back and run by hand
    const n = '(-?[\\d.]+)', L = Z.SEA_ZONE_GLSL.match(new RegExp(`if \\(uAsh\\.x > 0\\.0\\) \\{ d = distance\\(w, uAshAt\\[0\\]\\); s = uAsh\\.x \\* \\(1\\.0 - smoothstep\\(${n}, ${n}, d\\)\\) \\* smoothstep\\(${n}, ${n}, distance\\(w, uAshAt\\[1\\]\\)\\) \\* smoothstep\\(${n}, ${n}, distance\\(w, uAshAt\\[2\\]\\)\\); k\\.z = max\\(k\\.z, uAsh\\.y \\* s\\); look\\.y = max\\(look\\.y, uAsh\\.z \\* s\\); \\} // ashfall`));
    expect(/uniform vec2 uAshAt\[3\];/.test(Z.SEA_ZONE_GLSL) && /uniform vec3 uAsh;/.test(Z.SEA_ZONE_GLSL) && /uAshAt: \{ value: ASH_AT \}/.test(source[join(SRC, 'waves.js')]) && /uAsh: \{ value: ASH_K \}/.test(source[join(SRC, 'waves.js')]), 'the shaders should be handed where the ashfall is and how strong (uAshAt, uAsh in waves.js)');
    if (!L) errors.push('the shader has no line for the ashfall, or it has changed (update this check)');
    else {
      const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const v = L.slice(1).map(Number), at = Z.ASH_AT, K = Z.ASH_K;
      let worst = 0;
      for (const [x, z] of around) {
        const s = K[0] * (1 - sstep(v[0], v[1], Math.hypot(x - at[0], z - at[1]))) * sstep(v[2], v[3], Math.hypot(x - at[2], z - at[3])) * sstep(v[4], v[5], Math.hypot(x - at[4], z - at[5]));
        worst = Math.max(worst, Math.abs(K[1] * s - K[1] * Z.ashAt(x, z)), Math.abs(K[2] * s - (Z.ashAt(x, z) * K[2])));
        if (Z.waveFactors(x, z, [0, 0, 0])[2] + 1e-6 < K[1] * s) worst = Infinity;
      }
      expect(worst < 1e-5, `the ashfall: the shader and the CPU disagree by ${worst}`);
      expect(Math.abs(K[2] - 1) < 1e-6 && Math.abs(K[1] - ROUGH.floor[3]) < 1e-6, 'at severity 3 the shaders should draw the ashfall as rough as the roughest water');
    }
    Z.setAshfall(0, 1);
  }

  // ---- the world swap (13.2): Saltmarsh's port moves to a camp on Saffron Reach, and back again
  const { NAMES, CALL, RUN, RESCUE, BEACH, AFTER } = await load('eruption-text.js');
  if (A?.dock && B?.dock) {
    const before = world.ports.map((P) => P.id).join();
    expect(world.applyEruption(true, NAMES) && world.erupted, 'world.applyEruption should swap the islands');
    expect(!A.port && A.ashen && A.name === NAMES.old && !A.mountain && B.port && B.camp && B.name === NAMES.new && world.ports.includes(B) && !world.ports.includes(A), `after the eruption the port should be on ${NAMES.new} (island ${ERUPTION.to}), and ${NAMES.old} burning: ports ${world.ports.map((P) => P.name).join(', ')}`);
    expect(world.firstPorts && world.firstPorts.includes(A) && !world.firstPorts.includes(B), 'world.firstPorts should keep the ports as they were laid out, for what was placed by them (Sable\'s places)');
    expect(!world.applyEruption(true, NAMES), 'applying the eruption twice should change nothing');
    expect(world.applyEruption(false, NAMES) && !world.erupted && A.name === 'Saltmarsh Harbor' && A.port && A.mountain && !A.ashen && B.name === 'Saffron Reach' && !B.port && !B.camp && world.ports.map((P) => P.id).join() === before, 'undoing the eruption should put both islands back as they were');
    // the relic scramble's island (rival.js: the tropical island nearest 1,600 m out that can be landed on) is never Saffron Reach
    const landable = (I) => !I.isReef && !I.port && !I.wreck && !I.landmark && I.r > 70;
    const relics = world.islands.filter((I) => landable(I) && I.biome === 'tropical').sort((p, q) => Math.abs(Math.hypot(p.x, p.z) - 1600) - Math.abs(Math.hypot(q.x, q.z) - 1600))[0];
    expect(relics && relics.id !== ERUPTION.to && relics.id !== ERUPTION.from, `the relic scramble's island should not be either of the eruption's: it is ${relics?.name}`);
  }
  // a done save: everything keyed to Saltmarsh's port follows the town, and loading it again changes nothing
  const doneSave = () => ({ v: 9, savePort: ERUPTION.from, discovered: [0, ERUPTION.from], eruption: { stage: 'done', trip: 3, you: 30, sable: 30, quests: 1 },
    quests: { active: [{ type: 'deliver', from: ERUPTION.from, target: 0 }, { type: 'deliver', from: 0, target: ERUPTION.from }, { type: 'retrieve', from: ERUPTION.from, target: 12 }], boards: { [ERUPTION.from]: [1], 0: [2] }, reports: { a: { port: ERUPTION.from } } },
    rival: { flags: { port: ERUPTION.from } }, fireworks: { cheered: [ERUPTION.from, ERUPTION.to, 0] } });
  const moved = migrate(doneSave()), again = migrate(structuredClone(moved));
  const Q = moved.quests;
  expect(moved.savePort === ERUPTION.to && moved.discovered.includes(ERUPTION.to) && Q.active[0].from === ERUPTION.to && Q.active[1].target === ERUPTION.to && Q.active[2].from === ERUPTION.to && Q.active[2].target === 12
    && !(ERUPTION.from in Q.boards) && Q.boards[0] && Q.reports.a.port === ERUPTION.to && moved.rival.flags.port === ERUPTION.to && moved.fireworks.cheered.join() === `${ERUPTION.to},0`, `a save from after the eruption should have everything that was Saltmarsh's port's on island ${ERUPTION.to}: ${JSON.stringify({ savePort: moved.savePort, quests: Q, rival: moved.rival, fireworks: moved.fireworks })}`);
  expect(JSON.stringify(again) === JSON.stringify(moved), 'loading a save from after the eruption twice should change nothing more');
  const midRun = migrate({ savePort: ERUPTION.from, eruption: { stage: 'run', trip: 2, you: 10, sable: 20, quests: 0 } });
  expect(midRun.savePort === ERUPTION.from, 'a save from the middle of the run should still bank at Saltmarsh');
  // what the game does when it loads: the world swapped, run or done, in every system that knows ports
  const eruptSrc = source[join(SRC, 'eruption.js')];
  for (const need of ['applyEruption(', 'movePort(', 'unlockCosmetic(KEEPSAKE', 'savePortState(']) expect(eruptSrc.includes(need), `eruption.js no longer calls ${need}`);
  expect(/W\.firstPorts \|\| W\.ports/.test(source[join(SRC, 'rival.js')]), 'rival.js should place Sable\'s errands by the ports as first laid out (world.firstPorts)');
  // (Old Saltmarsh as a level, and its landing: the `saltmarsh` check)

  // ---- the score: a cue for each part of it, louder than anything else at sea
  const { cueFor } = await load('music-cues.js');
  const { CUES } = await load('music/themes.js');
  for (const [s, want] of [[{ kind: 'call' }, 'eruption'], [{ kind: 'sable' }, 'sable'], [{ kind: 'run', trip: 2 }, 'eruption'], [{ kind: 'run', trip: 3, sable: true }, 'eruption-sable'], [{ kind: 'beach' }, 'eruption-beach']]) {
    const got = cueFor({ band: 'open', storm: 1, zone: 'reach', rough: 1, sable: { kind: 'race' }, eruption: s });
    expect(got.cue === want && CUES[got.cue], `the eruption ${JSON.stringify(s)} should play ${want}, not ${got.cue}`);
  }
  expect(cueFor({ band: 'open', eruption: { kind: 'run', trip: 3 } }).intensity === 3 && cueFor({ band: 'open', eruption: { kind: 'run', trip: 1 } }).intensity === 1, 'the run\'s music should grow trip by trip');

  // ---- the words, the keepsake and the picture
  const { STYLES } = await load('cosmetics.js');
  const keep = eruptSrc.match(/export const KEEPSAKE = '([\w:]+)'/)?.[1];
  expect(STYLES.some((T) => T.id === keep && T.source === 'story'), `the keepsake (${keep}) should be a style the story unlocks in cosmetics.js`);
  expect(NAMES.old && NAMES.new && CALL.banner?.length === 2 && CALL.card && RUN.trips?.length >= 4 && RESCUE && BEACH.first?.length && BEACH.repair && AFTER.tooHot && AFTER.talk, 'the eruption\'s words: names, the call, the run, the rescue, the beach and afterwards');
  const icons = source[join(SRC, 'ui', 'icons.js')];
  expect(/\bbeach:/.test(icons) && BEACH.first.some((C) => C.art === 'beach'), 'the beach should have its story picture (STORY_ART.beach in ui/icons.js)');
  for (const f of ['eruption-run.js', 'eruption-fire.js', 'eruption-quests.js', 'camp-layout.js', 'sea-eruption.js', 'sea-camp.js', 'debug-eruption.js', join('audio', 'eruption.js')]) expect(source[join(SRC, f)], `src/${f} is missing`);

  // ---- the refugees' quests (13.3): five, each with its words and a reward that is real; one at a time
  const { REFUGEES } = await load('eruption-text.js');
  const RQ = R.REFUGEE_QUESTS, { PAINTS, isEarned, keyOf } = await load('paints.js');
  expect(RQ.length === 5 && REFUGEES.quests.length === 5 && RQ.every((Q, i) => Q.id === REFUGEES.quests[i].id && Q.n === i + 1), `the refugees' five quests and their words should be the same five in the same order: ${RQ.map((Q) => Q.id).join(', ')} / ${REFUGEES.quests.map((T) => T.id).join(', ')}`);
  expect(REFUGEES.heading && REFUGEES.lost.includes('{item}') && REFUGEES.accept && REFUGEES.slow && REFUGEES.back && REFUGEES.charted.includes('{island}'), 'the refugees\' board needs its heading, the line for an item lost in a wreck, and the small lines round the quests');
  for (const [i, Q] of RQ.entries()) {
    const T = REFUGEES.quests[i];
    expect(T.giver && /^The /.test(T.giver) && T.title && T.text && T.item && T.status && T.done, `refugee quest ${Q.id}: needs who asks (a role), a title, the board's text, the item, the tracker's line and the card when it is done`);
    expect(Q.kind === (i ? 'retrieve' : 'gather') && (i ? Q.spot === Q.id : !Q.spot), `refugee quest ${Q.id}: the first is crates at sea, the rest wait at Old Saltmarsh's spot of their own name (${Q.kind}, ${Q.spot})`);
    expect(Q.bell ? Q.gold === 0 : Q.gold >= 100 && Q.gold <= 400 && (!i || Q.gold > RQ[i - 1].gold), `refugee quest ${Q.id}: ${Q.gold} gold (the bell pays none; the others more each time, 100-400)`);
  }
  expect(REFUGEES.quests[0].prompt && REFUGEES.quests[0].status.includes('{n}') && ERUPTION.quests.crates === 5, 'the crates need their prompt, a count in the tracker, and to be five');
  const paintOf = RQ.find((Q) => Q.paint), painted = PAINTS.find((p) => keyOf(p) === paintOf?.paint);
  expect(painted?.earn && isEarned({ eruption: { stage: 'done', quests: paintOf.n } }, painted) && !isEarned({ eruption: { stage: 'done', quests: paintOf.n - 1 } }, painted) && REFUGEES.quests[paintOf.n - 1].paint, `the shipwright's paint (${paintOf?.paint}) should be in the paint yard's catalogue, earned by that quest, with its line`);
  expect(RQ.filter((Q) => Q.chart).length === 1 && RQ.filter((Q) => Q.bell).length === 1 && RQ[4].bell && /chartNearest\(/.test(source[join(SRC, 'quests.js')]) && /chartNearest\(/.test(source[join(SRC, 'eruption-quests.js')]), 'the charts should put an island on the chart (quests.js chartNearest), and the bell be the last');
  expect(!R.bellHung({ stage: 'done', quests: 4 }) && R.bellHung({ stage: 'done', quests: 5 }) && !R.bellHung({ stage: 'run', quests: 5 }) && AFTER.bell && /bellHung\(/.test(eruptSrc), 'the bell should ring at the dock once the fifth quest is done, and not before');
  // the chain: nothing before the mountain is done or on the day itself; the crates first, with no landing; the rest
  // only once the old island has a level, locked until the anchor holds there; one at a time, in order, and none after the fifth
  const offer = (quests, more = {}) => R.refugeeOffer({ eruption: { stage: 'done', quests, day: 3 }, day: 4, active: null, landable: true, holds: true, ...more });
  expect(R.refugeeOffer({ eruption: { stage: 'run', quests: 0, day: 0 }, day: 9, active: null, landable: true, holds: true }) === null && offer(0, { day: 3 }) === null, 'the town should ask for nothing during the run, nor on the day the mountain woke');
  expect(R.refugeeOffer({ eruption: { stage: 'done', quests: 0, day: 0 }, day: 1, active: null }).quest.id === 'floats', 'a save from before the day was kept should be offered the crates at once');
  for (let n = 0; n <= 5; n++) {
    const O = offer(n), want = RQ[n]?.id ?? null;
    expect((O?.quest.id ?? null) === want && (!O || O.state === 'offer'), `with ${n} of the refugees' quests done the board should offer ${want}: ${O?.quest.id} (${O?.state})`);
    if (!want) continue;
    expect(offer(n, { active: want })?.state === 'active' && offer(n, { active: 'other' }) === null, `refugee quest ${want}: once taken it is the only one, until it is handed in`);
    const bare = offer(n, { landable: false, holds: false }), cold = offer(n, { holds: false });
    expect(n ? bare === null && cold?.state === 'locked' : bare?.state === 'offer' && cold?.state === 'offer', `refugee quest ${want}: ${n ? 'waits for Old Saltmarsh to have a level, and shows locked until the anchor holds' : 'needs no landing'}`);
  }
  // a save from any count loads with that count (and none in a save where the mountain is not done)
  for (let n = 0; n <= 5; n++) {
    const e = migrate(migrate({ eruption: { stage: 'done', trip: 0, you: 45, sable: 45, quests: n, day: 12 } })).eruption;
    expect(e.quests === n && e.day === 12 && e.stage === 'done', `a save with ${n} of the refugees' quests done should load with ${n}: ${JSON.stringify(e)}`);
  }
  expect(migrate({ eruption: { stage: 'done', quests: 9 } }).eruption.quests === 5 && migrate({ eruption: { stage: 'done', quests: -2 } }).eruption.quests === 0 && migrate({ eruption: { stage: 'done', quests: 2 } }).eruption.day === 0 && migrate({ eruption: { stage: 'called', quests: 3 } }).eruption.quests === 0, 'a save\'s count of refugee quests should come back as 0-5, with day 0 if it was never kept, and 0 before the mountain is done');
  // a save with one of them under way comes through whole, at New Saltmarsh
  const under = migrate({ eruption: { stage: 'done', quests: 1, day: 2 }, quests: { active: [{ id: R.refugeeQuestId('seeds'), refugee: 'seeds', type: 'retrieve', from: ERUPTION.to, target: ERUPTION.from, spot: 'seeds', state: 'ready' }, { id: R.refugeeQuestId('floats'), refugee: 'floats', type: 'gather', from: ERUPTION.to, state: 'active', got: [0, 3] }] } }).quests.active;
  expect(under.length === 2 && under[0].spot === 'seeds' && under[0].from === ERUPTION.to && under[0].target === ERUPTION.from && under[1].got.join() === '0,3', `a save with a refugee quest under way should come back as it was: ${JSON.stringify(under)}`);
  const questSrc = source[join(SRC, 'quests.js')];
  expect(/!q\.crew && !q\.refugee/.test(questSrc) && /q\.type === 'gather'/.test(questSrc) && /q\.spot \? L\.questSpots\?\.\[q\.spot\]/.test(source[join(SRC, 'ashore', 'ashore.js')]) && /I\.ashen/.test(questSrc), 'quests.js should give a refugee quest no slot and hand the crates in at the dock, ashore.js stand its item on the level\'s spot, and no board send you up Old Saltmarsh for a fiddle');
  expect(R.townStage(0) === 0 && R.townStage(1) === 0 && R.townStage(2) === 1 && R.townStage(3) === 2 && R.townStage(4) === 2 && R.townStage(5) === 3, 'the new town\'s look should go by quests done: 0-1 the camp, 2 gardens and frames, 3-4 houses and the tower, 5 the bell');

  // ---- the crates and the new town, on the real islands
  let townNote = '';
  if (A?.dock && B?.dock) {
    const openWater = (x, z) => world.heightAt(x, z) < -9 && !world.rockHit(x, z, 30);
    const crates = R.crateSpots(A.dock, B.dock, openWater), waters = R.crateWaters(A.dock, B.dock), same = R.crateSpots(A.dock, B.dock, openWater);
    expect(crates.length === ERUPTION.quests.crates && JSON.stringify(crates) === JSON.stringify(same), `there should be ${ERUPTION.quests.crates} crates in the channel, in the same places every time: ${crates.length}`);
    for (const [i, C] of crates.entries()) {
      expect(openWater(C.x, C.z) && Math.hypot(C.x - waters.x, C.z - waters.z) < waters.r - 20, `crate ${i} should float in open water inside the circle the tracker shows`);
      expect(Math.hypot(C.x - A.dock.x, C.z - A.dock.z) > 50 && Math.hypot(C.x - B.dock.x, C.z - B.dock.z) > 50 && world.islands.every((I) => Math.hypot(I.x - C.x, I.z - C.z) > I.r + 12), `crate ${i} should be clear of both docks and every shore`);
      for (const [j, D] of crates.entries()) if (j > i) expect(Math.hypot(C.x - D.x, C.z - D.z) >= ERUPTION.quests.apart - 0.01, `crates ${i} and ${j} are ${Math.hypot(C.x - D.x, C.z - D.z).toFixed(0)} m apart (${ERUPTION.quests.apart} at the least)`);
    }
    // New Saltmarsh's four looks (camp-layout.js): each stands on ground that takes it, clear of the pier, and only ever grows
    const CL = await load('camp-layout.js');
    world.applyEruption(true, NAMES);
    const looks = Array.from({ length: CL.CAMP.stages }, (_, st) => CL.layoutCamp(B, st));
    for (const L of looks) errors.push(...CL.validateCamp(L).map((m) => `New Saltmarsh, ${m}`));
    const at = (P) => `${P.x.toFixed(2)},${P.z.toFixed(2)}`;
    for (let st = 1; st < looks.length; st++) {
      const was = looks[st - 1], now = looks[st];
      expect(was.lots.every((P, i) => at(now.lots[i] || {}) === at(P) && (P.state !== 'house' || now.lots[i].state === 'house')), `New Saltmarsh, stage ${st}: every lot of the look before should still be there, and no finished house a frame again`);
      expect(now.tents.every((P) => was.tents.some((Q) => at(Q) === at(P))) && now.tents.length <= was.tents.length, `New Saltmarsh, stage ${st}: tents only come down as the town goes up, and none moves`);
      expect(at(now.tower) === at(was.tower) && now.tower.height >= was.tower.height && was.beds.every((P, i) => at(now.beds[i] || {}) === at(P)), `New Saltmarsh, stage ${st}: the tower and the gardens stay where they are`);
    }
    const last = looks[looks.length - 1], houses = last.lots.filter((P) => P.state === 'house').length;
    expect(!looks[0].tower.height && !looks[0].lots.length && !looks[0].beds.length && looks[1].beds.length && looks[1].tower.height > 0 && looks[2].tower.height > looks[1].tower.height && !looks[2].tower.bell && last.tower.bell && last.tower.height === looks[2].tower.height, 'New Saltmarsh: four posts, then the tower\'s first stage and the gardens, then its full height with no bell, then the bell');
    expect(Math.abs(houses / last.lots.length - 0.5) <= 0.1 && last.tents.length >= 2 && looks[2].lots.some((P) => P.state === 'house') && looks[2].lots.some((P) => P.state === 'frame'), `New Saltmarsh's last look should have about half its houses finished and a few tents standing: ${houses} of ${last.lots.length}, ${last.tents.length} tents`);
    // (nothing of it in the water a boat sails in, nor where the player's boat lies at the pier's end)
    for (const L of looks) for (const P of [...L.tents, ...L.fires, ...L.stacks, ...L.lots, ...L.beds, L.tower, ...(L.crane ? [L.crane] : [])]) {
      expect(Math.hypot(B.x + P.x - B.dock.x, B.z + P.z - B.dock.z) > 20, `New Saltmarsh, stage ${L.stage}: something stands within 20 m of where the boat lies at the pier`);
    }
    expect(/buildCampLevel\(I, \{ stage, ground \}\)/.test(source[join(SRC, 'sea-camp.js')]) && /layoutCamp\(I, stage\)/.test(source[join(SRC, 'ashore', 'camp-level.js')]) && /stage: I\.grown/.test(source[join(SRC, 'world.js')]) && /growTown\(/.test(source[join(SRC, 'eruption-quests.js')]) && !/rng\(/.test(bare(source[join(SRC, 'camp-layout.js')])), 'sea-camp.js should draw what camp-layout.js lays out, by way of the level you walk (ashore/camp-level.js), at the stage the world has (world.growTown, from eruption-quests.js), with no draw from the world\'s rng()');
    world.applyEruption(false, NAMES);
    townNote = `; the refugees' 5 quests, their crates ${crates.map((C) => Math.round(Math.hypot(C.x - A.dock.x, C.z - A.dock.z))).join(', ')} m from the old dock; New Saltmarsh ${looks.map((L) => `${L.tents.length} tents ${L.lots.filter((P) => P.state === 'frame').length} frames ${L.lots.filter((P) => P.state === 'house').length} houses`).join(' / ')}`;
  }

  // ---- the omens' words
  expect(OMENS.talk.length >= 3 && OMENS.talk.every((T) => T.title && T.text) && OMENS.rumble.length >= 1 && OMENS.eyebrow, 'the omens need their harbor talk (three pieces) and a line for the rumble');
  const journals = (source[join(SRC, 'eruption.js')].match(/const JOURNALS = \[([^\]]+)\]/)?.[1] || '');
  expect(journals.includes(`'${ERUPTION.omen.journal}'`) && ERUPTION.omen.every[0] > 0 && ERUPTION.omen.first[0] > 0, 'the rumble should wait for a journal the story has, and come now and then');
  return { errors, note: `${volleys} volleys on 3 trips all leave the slowest rudder a way out (the tightest by ${(tightest - ERUPTION.near).toFixed(1)} m; ${gained} still do if she gains speed), always truly aimed from ${aimedFrom.slice(1).join(', ')} m/s (from 12 m/s ${at12.slice(1).map((A) => Math.round((A.aimed / A.of) * 100) + '%').join(', ')}); a direct hit costs hull 2 ${(R.hitShare('direct', 2) * 100).toFixed(1)}%, the best boat ${(R.hitShare('direct', top, keels[keels.length - 1]) * 100).toFixed(1)}%; ${note}${townNote}` };
}
