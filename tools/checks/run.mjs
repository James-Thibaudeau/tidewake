// The boulder run (ashore/run.js), on every level that has one (the test gully and the ice gully, ashore/gully-layout.js,
// Tumbledown Key, and Frostspire's avalanche), each by its own numbers (run.tune over ASHORE.chase):
// within its limits (validateRun: spacing, sizes, ways past, every obstacle in plain sight 2 s ahead); nobody
// walks into the gully before the idol is taken (a run with a mouth has no posts), and the idol can be taken (or
// the mouth gone over); down a plunge the rider is never moved in a jump, and at its foot the rules take over where
// it ends, at its speed, with the chaser `lag` s behind; a test runner that reacts 0.35 s
// after an obstacle comes into sight gets through without a stumble, at any frame rate, in the same time, and is
// handed back standing on the beach; one that goes for the coins gets every one; one that misses every third
// obstacle is caught, and so is one that does nothing; any one obstacle got wrong is a stumble or a fall and
// never the end, so every obstacle is real; two in a row got wrong is the end; runners that mash the buttons
// at random are always through or caught in good time, never outside the gully or under its floor; and after
// being caught everything is put back. A run with an avalanche behind it asks the score for the avalanche's cue and
// the others for none, and the game's side (run-play.js) has real sounds and stings for both. The test gully, the ice gully and Tumbledown Key come out to the digit as they
// did before (HELD): the seam (Phase 19.1) and Frostspire's own numbers (ASHORE.avalanche, 19.2) moved nothing.
import { join, sep } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function run() {
  const errors = [];
  const { ASHORE } = await load('config.js');
  const { BoulderRun, runWhere, runTune } = await load('ashore/run.js');
  const { validateRun, runPilot } = await load('ashore/run-check.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { buildGullyLayout } = await load('ashore/gully-layout.js');
  const { mulberry32 } = await load('util.js');
  // (a level you don't arrive on in the court says where its court is: `gully.court`)
  const levels = [['the test gully', buildGullyLayout()], ['the ice gully', buildGullyLayout('ice')], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
  // (Frostspire: what stands in its trough is solid, and you walk to its mouth from the summit's middle)
  {
    const F = (await load('ashore/frostspire-layout.js')).buildFrostspireLayout(), M = F.run.mouth, a = F.slide.a;
    levels.push(['Frostspire', { ...F, colliders: [...F.colliders, ...F.troughSolids], gully: { court: { x: M.x - Math.cos(a) * 2.4, y: M.y, z: M.z - Math.sin(a) * 2.4, yaw: Math.atan2(Math.cos(a), Math.sin(a)) } } }]);
  }
  // metres, seconds and rows by validateRun, the tightest spacing and narrowest way past; a clean run's time at 30, 60 and
  // 144 frames a second; the coins one run can take; the least lead one mistake leaves; mashers through. A change that
  // means to move one of these says so here.
  const HELD = {
    'the test gully': '305.30 41.207 20 1.167 1.90 88; 43.583 43.583 43.583; 88; 0.552; 0',
    'the ice gully': '288.80 29.298 13 1.200 2.00 59; 31.625 31.625 31.618; 59; 0.520; 0',
    'Frostspire': '242.85 23.612 11 1.050 2.00 56; 25.842 25.842 25.833; 56; 0.522; 0',
    'Tumbledown Key': '327.30 44.140 21 1.253 2.00 92; 46.517 46.517 46.514; 92; 0.579; 0',
  };
  const notes = [];
  // the score: its own cue while the boulder is behind you, everything when it is close
  const { cueFor } = await load('music-cues.js');
  const on = { ashore: true, biome: 'temperate', climb: 1 }, far = cueFor({ ...on, run: { close: 0 } }), near = cueFor({ ...on, run: { close: 0.8 } });
  if (far.cue !== 'run' || far.intensity !== 2 || !far.urgent || near.intensity !== 3) errors.push(`the score on a run: ${far.cue} at ${far.intensity}, and at ${near.intensity} with the boulder close (run at 2, then 3, and at once)`);
  if (cueFor({ ...on, run: null }).cue === 'run') errors.push('the score plays the run with no boulder about');
  // a run that names its cue (the avalanche) gets that one, by the same rule; a name the score doesn't have is the boulder's
  const { CUES, STINGS } = await load('music/themes.js');
  const snowFar = cueFor({ ...on, biome: 'cold', landmark: 'frost', run: { close: 0, cue: 'avalanche' } }), snowNear = cueFor({ ...on, biome: 'cold', landmark: 'frost', run: { close: 0.8, cue: 'avalanche' } });
  if (snowFar.cue !== 'avalanche' || snowFar.intensity !== 2 || !snowFar.urgent || snowNear.cue !== 'avalanche' || snowNear.intensity !== 3) errors.push(`the score ahead of an avalanche: ${snowFar.cue} at ${snowFar.intensity}, and ${snowNear.cue} at ${snowNear.intensity} with the snow close (avalanche at 2, then 3, and at once)`);
  if (cueFor({ ...on, run: { close: 0, cue: 'no-such-cue' } }).cue !== 'run') errors.push('a run that names a cue the score doesn\'t have should get the boulder\'s');
  for (const [name, L] of levels) {
    const want = L.run.chaser === 'avalanche' ? 'avalanche' : undefined;
    if (L.run.cue !== want) errors.push(`${name}: its run asks the score for "${L.run.cue}", not ${want ? `"${want}"` : 'the boulder\'s cue (by naming none)'}`);
    if (L.run.cue && !CUES[L.run.cue]) errors.push(`${name}: its run names the cue "${L.run.cue}", and the score has none`);
  }
  // the game's side (run-play.js): sounds and stings for both chasers, the same moments for each, and every one of them real
  {
    const playSrc = source[join(SRC, 'ashore', 'run-play.js')], table = /\nconst VOICE = \{\n([\s\S]*?)\n\};/.exec(playSrc)?.[1] || '';
    const voices = Object.fromEntries([...table.matchAll(/(?:^|\n)  (\w+): \{\n([\s\S]*?)\n  \},/g)].map((m) => [m[1], m[2]]));
    const known = new Set(Object.entries(source).filter(([f]) => f === join(SRC, 'audio.js') || f.startsWith(join(SRC, 'audio') + sep)).flatMap(([, src]) => [...src.matchAll(/case '(\w+)':/g)].map((m) => m[1])));
    const moments = (text) => [...text.matchAll(/^\s+(\w+): [['{]/gm)].map((m) => m[1]).sort().join();
    for (const chaser of ['boulder', 'avalanche']) {
      const text = voices[chaser];
      if (!text) { errors.push(`run-play.js: VOICE has nothing for a run chased by the ${chaser}`); continue; }
      if (moments(text) !== moments(voices.boulder || '')) errors.push(`run-play.js: the ${chaser}'s sounds are for ${moments(text)}, the boulder's for ${moments(voices.boulder || '')}`);
      for (const [, sound] of text.matchAll(/\['(\w+)'/g)) if (!known.has(sound)) errors.push(`run-play.js: the ${chaser} plays "${sound}", a sound audio.js doesn't have`);
      for (const key of ['gate', 'flat']) {
        const id = new RegExp(`\\b${key}: '([\\w-]+)'`).exec(text)?.[1];
        if (!id || !STINGS[id]) errors.push(`run-play.js: the ${chaser}'s sting for "${key}" is "${id}", and the score has none`);
      }
    }
    if (!/musicMoment\(\) \{ return runMusic\(this\.run\b/.test(playSrc) || !/cue: B\.R\.cue/.test(source[join(SRC, 'ashore', 'run.js')] || '')) errors.push('run-play.js: musicMoment() should hand the run\'s own cue to the score (runMusic in run.js)');
  }
  for (const [name, L] of levels) {
    const before = errors.length;
    const { errors: bad, stats } = validateRun(L, ASHORE);
    for (const e of bad) errors.push(`${name}: ${e}`);
    if (bad.length) continue;
    const R = L.run, Q = runTune(R, ASHORE), M = R.idol || R.mouth;
    /** A run from the plinth (or the mouth) with what `drive(dt)` gives as the input: { B, ctl, t, why } when it is over. */
    const play = (make, fps = 60, watch = null) => {
      const ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE);
      ctl.teleport(M.x + 0.6, M.y + 0.2, M.z + 0.6, 0);
      if (!B.near(ctl) || !B.begin(ctl)) return { B, ctl, t: 0, why: R.idol ? 'the idol could not be taken from beside its plinth' : 'the run could not be set off from its mouth' };
      const drive = make(B), dt = 1 / fps, limit = Q.length[1] + 30;
      let t = 0, why = null, over = false;
      for (; t < limit && B.state !== 'done' && !over; t += dt) {
        const ev = B.update(dt, ctl, drive(dt));
        over = !!ev?.over;
        const p = ctl.pos;
        if (![p.x, p.y, p.z, ctl.yaw].every(Number.isFinite)) why = 'the runner was nowhere';
        else if (Math.abs(B.u) > R.half - ASHORE.radius + 1e-6) why = 'the runner was outside the gully';
        else if (B.h < -Q.sink - 1e-6 || B.h > B.arc.up + 0.2) why = `the runner was ${B.h.toFixed(2)} m off the floor`;
        else if (B.state === 'run' && B.s < B.sb) why = 'the boulder passed the runner without catching them';
        watch?.(B, ev, ctl);
        if (why) break;
      }
      if (!why && t >= limit) why = `still going after ${limit} s`;
      return { B, ctl, t, why };
    };
    const pilot = (opts) => (B) => runPilot(B, opts);
    const rows = new BoulderRun(L, ASHORE).rows;

    // ---- on foot, before: the posts keep you out of the gully, and the idol is there to take
    {
      const ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE), w = {};
      const court = L.gully?.court || L.spawn;
      ctl.teleport(court.x, court.y, court.z, court.yaw || 0);
      if (!ctl.grounded) errors.push(`${name}: you don't arrive standing on anything`);
      let near = false, far = 0;
      for (let t = 0; t < 14; t += 1 / 60) {
        B.update(1 / 60, ctl, {});
        const f = runWhere(R, ctl.pos.x, ctl.pos.z, w), k = Math.min(R.path.pts.length - 1, Math.round(f.s / R.path.step)), q = R.path.pts[k], l = Math.hypot(q.tx, q.tz);
        ctl.update(1 / 60, { wishX: q.tx / l, wishZ: q.tz / l, run: true, jumpPressed: t > 3 && Math.floor(t * 1.5) !== Math.floor((t - 1 / 60) * 1.5), jumpHeld: true }); // (and jumping at the posts)
        near ||= B.near(ctl); far = Math.max(far, w.s);
      }
      if (!near) errors.push(`${name}: walking down from where you arrive never brings you beside the ${R.idol ? 'idol' : 'mouth'}`);
      if (B.keep != null && far > B.keep) errors.push(`${name}: you can walk ${(far - B.keep).toFixed(1)} m past the posts into the gully without taking the idol`);
      if (!R.idol && B.keep == null && far < B.from + 5) errors.push(`${name}: a run with a mouth is plain ground, but a walker got no further than ${far.toFixed(1)} m (the mouth at ${B.from.toFixed(1)})`);
    }

    // ---- the plunge: ridden as an ice slide, no jump in place, and the rules take over at its foot where and as fast as it ended
    if (R.plunge) for (const fps of [30, 60, 144]) {
      const what = `${name}, the plunge at ${fps} frames a second`, dt = 1 / fps, lag = R.boulder.lag;
      let last = null, jump = 0, steered = false, ride = true, over = null, after = null;
      play(pilot({}), fps, (B, ev, ctl) => {
        const p = ctl.pos;
        if (last && (B.state === 'plunge' || !after)) jump = Math.max(jump, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) - Math.max(B.v, last.v) * dt);
        last = { x: p.x, y: p.y, z: p.z, v: B.v, s: B.s };
        if (B.state === 'plunge') { steered ||= B.u !== 0 || B.h !== 0; ride &&= !!ctl.ride && Math.abs(B.s - B.sb - lag * Q.speed) < 1e-9; over = { s: B.s, v: B.v }; }
        else if (over && !after) after = { s: B.s, v: B.v, lead: (B.s - B.sb) / Q.speed, ride: ctl.ride, go: ev?.go };
      });
      if (jump > 0.02) errors.push(`${what}: the rider is moved ${jump.toFixed(2)} m further than their speed in a frame`);
      if (steered) errors.push(`${what}: the rider leaves the path's line (no steering down a plunge)`);
      if (!ride) errors.push(`${what}: the camera isn't told it is a ride (ctl.ride), or the chaser isn't ${lag} s behind`);
      if (!after) { errors.push(`${what}: the rules never take over`); continue; }
      if (!after.go || after.ride) errors.push(`${what}: at its foot the hand-over isn't said (ev.go), or ctl.ride is left behind`);
      if (Math.abs(after.s - R.plunge.to) > over.v * dt + 0.01) errors.push(`${what}: the rules take over ${(after.s - R.plunge.to).toFixed(2)} m from its foot`);
      if (Math.abs(after.v - over.v) > (Q.settle ?? Q.speed / Q.ramp) * dt + 0.01) errors.push(`${what}: ${over.v.toFixed(1)} m/s at its foot, ${after.v.toFixed(1)} m/s a frame later`);
      if (Math.abs(after.lead - lag) > 0.05) errors.push(`${what}: the chaser is ${after.lead.toFixed(2)} s behind at its foot (${lag})`);
    }

    // ---- a clean run: the runner who reacts late, at three frame rates
    const times = [];
    let clean = null;
    for (const fps of [30, 60, 144]) {
      let seenLate = 0;
      const r = play(pilot({}), fps, (B) => { if (B.state === 'run' && B.time > 6 && B.held.lead < Q.close - 0.05) seenLate++; });
      clean ||= r;
      const what = `${name}, a clean run at ${fps} frames a second`;
      if (r.why) { errors.push(`${what}: ${r.why}`); continue; }
      if (r.B.state !== 'done') errors.push(`${what}: the runner was ${r.B.state} ${((r.B.s - r.B.from) / Q.speed).toFixed(1)} s in`);
      if (r.B.hits || r.B.falls) errors.push(`${what}: ${r.B.hits} stumbles and ${r.B.falls} falls`);
      if (seenLate) errors.push(`${what}: the boulder came nearer than ${Q.close} s behind`);
      const p = r.ctl.pos, g = L.groundAt(p.x, p.z);
      if (r.ctl.run || !r.ctl.grounded || Math.abs(p.y - g) > 0.1 || g < L.waterY + 0.3) errors.push(`${what}: not handed back standing on dry ground past the gate (at ${p.y.toFixed(2)} m, the ground ${g.toFixed(2)})`);
      if (runWhere(R, p.x, p.z).s < R.gate + 1) errors.push(`${what}: handed back on the wrong side of the gate`);
      times.push(r.B.time);
    }
    if (times.length === 3 && Math.max(...times) - Math.min(...times) > 0.1) errors.push(`${name}: a clean run takes ${times.map((x) => x.toFixed(2)).join(', ')} s at 30, 60 and 144 frames a second`);
    if (clean && !clean.why && !(clean.B.time >= Q.length[0] && clean.B.time <= Q.length[1] + 6)) errors.push(`${name}: a clean run takes ${clean.B.time.toFixed(0)} s`);
    // …and afterwards the boulder is in the gate: nobody walks back up through it (the gate of a run with a mouth is open ground)
    if (clean && !clean.why && clean.B.state === 'done' && R.idol) {
      const { B, ctl } = clean, w = {};
      let least = Infinity;
      for (let t = 0; t < 6; t += 1 / 60) {
        B.update(1 / 60, ctl, {});
        ctl.update(1 / 60, { wishX: 0, wishZ: -1, run: true });
        least = Math.min(least, runWhere(R, ctl.pos.x, ctl.pos.z, w).s);
      }
      if (least < R.gate) errors.push(`${name}: after the run you can walk back up through the gate the boulder is jammed in`);
    }

    // ---- every coin in one run
    const greedy = play(pilot({ coins: true }));
    if (greedy.why || greedy.B.state !== 'done' || greedy.B.hits || greedy.B.falls) errors.push(`${name}: the runner who goes for the coins: ${greedy.why || `${greedy.B.state}, ${greedy.B.hits} stumbles, ${greedy.B.falls} falls`}`);
    else if (greedy.B.tally !== R.coins.length) errors.push(`${name}: the runner who goes for the coins gets ${greedy.B.tally} of ${R.coins.length} (missed ${greedy.B.coins.filter((c) => !c.taken).map((c) => c.c.id).join(', ')})`);

    // ---- mistakes: every third, all of them, each one alone, two in a row
    const third = play(pilot({ miss: (row, i) => i % 3 === 2 }));
    if (third.why || third.B.state !== 'caught') errors.push(`${name}: the runner who gets every third obstacle wrong ${third.why || `is ${third.B.state}, not caught`}`);
    const none = play(() => () => ({}));
    if (none.why || none.B.state !== 'caught') errors.push(`${name}: the runner who does nothing ${none.why || `is ${none.B.state}, not caught`}`);
    let closest = Infinity;
    rows.forEach((row, i) => {
      const what = `${name}, the ${row.kind} at ${row.s0.toFixed(0)} m got wrong`;
      const r = play(pilot({ miss: (_, j) => j === i }));
      if (r.why) errors.push(`${what}: ${r.why}`);
      else if (r.B.state !== 'done') errors.push(`${what}: one mistake alone ended the run (${r.B.state})`);
      else if (r.B.hits + r.B.falls !== 1) errors.push(`${what}: ${r.B.hits} stumbles and ${r.B.falls} falls (it should cost exactly one)`);
      else closest = Math.min(closest, r.B.least);
      if (i + 1 >= rows.length || rows[i + 1].list.some((k) => k.gate) || (rows[i + 1].s0 - row.s1) / Q.speed > 2.5) return;
      const two = play(pilot({ miss: (_, j) => j === i || j === i + 1 }));
      if (two.why || two.B.state !== 'caught') errors.push(`${what}, and the one after it: ${two.why || `the runner is ${two.B.state}: two mistakes close together should be the end`}`);
    });

    // ---- caught: flat, then everything put back
    if (!none.why && none.B.state === 'caught') {
      const B = none.B;
      if (!(B.t >= Q.flat)) errors.push(`${name}: caught, the runner lay flat ${B.t.toFixed(2)} s (${Q.flat})`);
      B.reset();
      if (B.state !== 'idle' || B.list.some((k) => k.gone || k.hit) || B.coins.some((c) => c.taken) || Math.abs(B.sb - B.start0()) > 1e-9) errors.push(`${name}: after being caught, not everything is put back`);
    }

    // ---- mashing the buttons: through or caught, never stuck
    let through = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const rnd = mulberry32(seed * 7919), inp = { stickX: 0, stickY: 0, jumpPressed: false, duck: false };
      let hold = 0;
      const r = play(() => (dt) => {
        inp.jumpPressed = rnd() < dt * 2.5;
        if ((hold -= dt) <= 0) { hold = 0.1 + rnd() * 0.7; inp.stickX = rnd() * 2 - 1; inp.stickY = rnd() < 0.25 ? -1 : 0; inp.duck = rnd() < 0.15; }
        return inp;
      }, seed % 2 ? 60 : 37);
      if (r.why) errors.push(`${name}, a runner mashing the buttons (seed ${seed}): ${r.why}`);
      else if (r.B.state === 'done') through++;
      else if (r.B.state !== 'caught') errors.push(`${name}, a runner mashing the buttons (seed ${seed}): left ${r.B.state}`);
    }
    // ---- held to the digit
    const held = `${stats.metres.toFixed(2)} ${stats.seconds.toFixed(3)} ${stats.rows} ${stats.tightest.toFixed(3)} ${stats.lane.toFixed(2)} ${stats.coins}; ${times.map((x) => x.toFixed(3)).join(' ')}; ${greedy.B.tally}; ${closest.toFixed(3)}; ${through}`;
    if (HELD[name] && held !== HELD[name]) errors.push(`${name}: not what it was (${held}; it was ${HELD[name]}): a run that asks for no kind must play exactly as before`);
    if (errors.length === before) {
      const o = stats.obstacles, P = stats.plunge;
      notes.push(`${name}: ${stats.metres.toFixed(0)} m, ${stats.seconds.toFixed(0)} s at ${Q.speed} m/s${P ? ` (a plunge of ${P.metres.toFixed(0)} m in ${P.seconds.toFixed(1)} s, ${P.speed.toFixed(1)} m/s at its foot)` : ''}, ${o.log || 0} logs, ${o.gap || 0} gaps, ${o.bar || 0} bars and ${o.rock || 0} rocks in ${stats.rows} rows, never less than ${stats.tightest.toFixed(2)} s apart, the narrowest way past ${stats.lane.toFixed(1)} m; ${stats.coins} coins, all of them in one run; one mistake leaves the ${R.chaser || 'boulder'} ${closest.toFixed(2)} s behind at the least; ${through} of 40 runners mashing the buttons got through${HELD[name] ? '; as it was to the digit' : ''}`);
    }
  }
  return { errors, note: `${levels.length} run; the runner reacts ${ASHORE.chase.react} s late and finishes without a stumble at 30, 60 and 144 frames a second, is caught getting every third obstacle wrong, any two in a row, or doing nothing; ${notes.join('; ')}` };
}
