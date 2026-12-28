// Frostspire: the layout keeps its design limits (those for ice and for
// gusts among them), and a test climber gets from the beach to the summit,
// and from the balcony over the bridge of ice and up the Tooth, exactly as
// before the avalanche's trough was cut (CLIMB). The ice cave is shut on
// three sides, and the ice slide is ridden from the summit to the beach.
// The avalanche run (Phase 19, frostspire-run.js) keeps its limits by its own
// numbers (validateFrostspire: validateRun with ASHORE.avalanche, and the
// walker's rules); on foot, every crevasse is walked out of, and every row of
// seracs, arches and drifts is got past; a clean run ends on the beach by the
// rowboat, with the snow piled against the horns and the camp clear of it.
// Until you stand on the summit the trough lies snowed in: the climb is the same
// over it, nothing anyone needs is under it, and it is a plain walk across.
// (How it plays, at three frame rates and with every coin, is the `run` group's.)
import { testClimber } from './lib/climber.mjs';
import { load } from './lib/source.mjs';

export default async function frostspire() {
  const { buildFrostspireLayout, validateFrostspire, snowedGrid, groundOn, FROST } = await load('ashore/frostspire-layout.js');
  const L = buildFrostspireLayout();
  const v = validateFrostspire(L);
  const errors = [...v.errors];
  const { STYLES } = await load('cosmetics.js');
  const { STEPS, LINES } = await load('story-text.js');
  for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
  const step = STEPS.ashore[L.spots.journal?.id];
  if (!step?.text || !step.noAnchor || !step.noRefit || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor, noRefit and where`);
  for (const s of L.spots.looks) if (!LINES[`frost${s.text[0].toUpperCase()}${s.text.slice(1)}`]) errors.push(`story: no line for the ${s.id} spot`);
  const climber = await testClimber();
  const was = { ...climber.stats };
  const main = climber(L, L.route, 'main', errors, 2);
  const tooth = climber(L, L.tooth, 'tooth', errors, 2);
  const s = v.stats, c = climber.stats;
  // the ice cave is shut behind and at the sides: walking straight at its gold gets you there by the mouth and no other way
  const { CharacterController } = await load('ashore/controller.js');
  const { ASHORE } = await load('config.js');
  const gold = L.caches.find((g) => g.id === 'g0'), mouth = L.cave.rot + Math.PI, ways = [];
  for (let k = 0; k < 16; k++) {
    const a = mouth + (k / 16) * Math.PI * 2, ctl = new CharacterController(L, ASHORE);
    ctl.teleport(gold.x + Math.sin(a) * 5, L.groundAt(gold.x + Math.sin(a) * 5, gold.z + Math.cos(a) * 5) + 0.05, gold.z + Math.cos(a) * 5, 0);
    let near = Infinity;
    for (let i = 0; i < 240; i++) { ctl.update(1 / 60, { wishX: -Math.sin(a), wishZ: -Math.cos(a), run: true }); near = Math.min(near, Math.hypot(ctl.pos.x - gold.x, ctl.pos.z - gold.z)); }
    if (near < 1.1) ways.push(k);
  }
  if (!ways.includes(0)) errors.push("the ice cave: walking in by its mouth doesn't reach the gold");
  if (ways.some((k) => k > 3 && k < 13)) errors.push(`the ice cave: its gold can be reached through a wall (from ${ways.filter((k) => k > 3 && k < 13).map((k) => `${Math.round((k / 16) * 360)}°`).join(', ')} round from the mouth)`);
  // the ice slide: a ride down it (got on anywhere but off the top: going off the top is the avalanche's run)
  // always ends at the fall's foot (its `end`, the run's plunge's foot), quickly but not too quickly, picking
  // up the gold on the way at any frame rate, and leaves you standing on the pool's bank; stepping off the
  // tongue's end sets you off, and nothing on the climb does
  const { SlideRide, slideTouch } = await load('ashore/slide.js');
  const S = L.slide, slideGold = L.coins.filter((q) => q.slide), got = new Set(), game = { ...L, colliders: [...L.colliders, ...L.troughSolids] };
  if (Math.abs(S.end - L.run.plunge.to) > 1e-6 || Math.abs(S.end - S.land) > 0.05) errors.push(`the ice slide: it ends ${S.end?.toFixed(2)} m down, not at the fall's foot where the run's plunge does (${L.run.plunge.to.toFixed(2)})`);
  const ride = new SlideRide(S.path, ASHORE.slide, S.land, S.end).start(0, 0);
  for (let n = 0; n < 2400 && ride.step(1 / 30); n++) for (const q of slideGold) if (Math.abs(q.x - ride.at.x) < 0.75 && Math.abs(q.z - ride.at.z) < 0.75 && Math.abs(q.y - ride.at.y) < 1) got.add(q.id);
  if (ride.on || Math.abs(ride.s - S.end) > 0.01) errors.push(`the ice slide: a ride from the top ends ${(S.end - ride.s).toFixed(1)} m short of the fall's foot`);
  // getting on at the bottom is a moment's slide onto the pool
  const late = new SlideRide(S.path, ASHORE.slide, S.land, S.end).start(S.until - 0.5, 0);
  for (let n = 0; n < 2400 && late.step(1 / 60); n++);
  if (late.on || late.t > 2.5 || late.s > S.land + 0.01) errors.push(`the ice slide: getting on at its foot is a ride of ${late.t.toFixed(1)} s and ${(late.s - S.until).toFixed(1)} m (a moment, onto the pool)`);
  if (ride.t < 2.5 || ride.t > 9) errors.push(`the ice slide: the ride takes ${ride.t.toFixed(1)} s (2.5 to 9)`);
  if (ride.top < 12 || ride.top > ASHORE.slide.max) errors.push(`the ice slide: ${ride.top.toFixed(1)} m/s at its fastest (12 to ${ASHORE.slide.max})`);
  if (got.size < slideGold.length || slideGold.length < 5) errors.push(`the ice slide: a ride picks up ${got.size} of its ${slideGold.length} coins (all, and at least 5)`);
  const rider = new CharacterController(game, ASHORE), end = ride.at, fl = Math.hypot(end.tx, end.tz) || 1;
  rider.teleport(end.x, end.y + 0.05, end.z, 0);
  rider.vel.x = (end.tx / fl) * ASHORE.slide.exit; rider.vel.z = (end.tz / fl) * ASHORE.slide.exit;
  for (let i = 0; i < 120; i++) rider.update(1 / 60, {});
  if (!rider.grounded || Math.abs(rider.pos.y - L.groundAt(rider.pos.x, rider.pos.z)) > 0.2 || Math.hypot(rider.pos.x - L.pool.x, rider.pos.z - L.pool.z) > L.pool.r + 6) errors.push(`the ice slide: the ride should leave you standing on the pool's bank (${Math.hypot(rider.pos.x - L.pool.x, rider.pos.z - L.pool.z).toFixed(1)} m from the pool)`);
  const walker = new CharacterController(L, ASHORE);
  walker.teleport(S.mouth.x, S.mouth.y + 0.05, S.mouth.z, 0);
  let off = -1;
  if (slideTouch(S, walker.pos.x, walker.pos.y, walker.pos.z) >= 0) errors.push('the ice slide: standing at its mouth sets you off before you choose to');
  for (let i = 0; i < 90 && off < 0; i++) { walker.update(1 / 60, { wishX: Math.cos(S.a), wishZ: Math.sin(S.a) }); off = slideTouch(S, walker.pos.x, walker.pos.y, walker.pos.z); }
  if (off < 0 || off > S.from + 2 || walker.pos.y < S.mouth.y - 1) errors.push("the ice slide: walking off the end of its tongue doesn't set you off down it");
  for (const way of [L.route, L.tooth]) {
    for (let i = 1; i < way.length; i++) {
      const A = way[i - 1], B = way[i];
      for (let k = 0; k <= 8; k++) for (const up of [0, 0.8, 1.56]) if (slideTouch(S, A.x + (B.x - A.x) * (k / 8), A.y + (B.y - A.y) * (k / 8) + up, A.z + (B.z - A.z) * (k / 8)) >= 0) errors.push(`the ice slide: the climb touches it between ${A.x.toFixed(1)}, ${A.z.toFixed(1)} and ${B.x.toFixed(1)}, ${B.z.toFixed(1)}`);
    }
  }
  // it thins to a ghost when it would hide you (seen from outside, behind it), not while you ride it
  const { slideBetween, slideAt } = await load('ashore/slide.js');
  for (const d of [S.from + 6, (S.from + S.land) / 2, S.land - 8]) {
    const q = slideAt(S.path, d), f = Math.hypot(q.tx, q.tz), hx = q.tx / f, hz = q.tz / f;
    if (!slideBetween(S, { x: q.x + hx * 8, y: q.y + 2, z: q.z + hz * 8 }, { x: q.x - hx * 3, y: q.y, z: q.z - hz * 3 })) errors.push(`the ice slide: it doesn't know it hides someone behind it, ${d.toFixed(0)} m down`);
    if (slideBetween(S, { x: q.x - hz * 10 + hx * 2, y: q.y + 4, z: q.z + hx * 10 + hz * 2 }, { x: q.x, y: q.y + 1.1, z: q.z }, 3)) errors.push(`the ice slide: it thinks it hides someone riding it, ${d.toFixed(0)} m down`);
  }
  // the climb is as it was before the trough: the climber's time to the summit and up the Tooth, its jumps, onto
  // ice, waiting for lulls, the Tooth's jumps, second tries and hops in a gust. A change that means to move one says so here
  const CLIMB = '47.883 10.433 39 5 4.367 8 0 6';
  const climbed = `${main.toFixed(3)} ${tooth.toFixed(3)} ${s.jumps} ${s.ice} ${(c.waited - was.waited).toFixed(3)} ${s.toothJumps} ${c.retries - was.retries} ${c.gusts - was.gusts}`;
  if (climbed !== CLIMB) errors.push(`the climb is not what it was (${climbed}; it was ${CLIMB}): the avalanche's trough should leave it alone`);
  // ---- the trough snowed in, as you land: the ground the game gives you until you stand on the summit
  const { BoulderRun, runAt, runWhere, runSnow } = await load('ashore/run.js');
  const full = snowedGrid(), snowy = { ...L, groundAt: (x, z) => groundOn(x, z, full) }, deep = { least: Infinity, walks: 0 };
  {
    const again = await testClimber(), up = again(snowy, L.route, 'over the snow', errors, 2), side = again(snowy, L.tooth, 'the Tooth, over the snow', errors, 2), c1 = again.stats;
    const over = `${up.toFixed(3)} ${side.toFixed(3)} ${s.jumps} ${s.ice} ${c1.waited.toFixed(3)} ${s.toothJumps} ${c1.retries} ${c1.gusts}`;
    if (over !== CLIMB) errors.push(`the trough snowed in: the climb is not the same over it (${over}; it was ${CLIMB})`);
    // it lies on nothing anyone stands on, picks up or comes back to
    for (const [what, q] of [['the spawn', L.spawn], ['the rowboat', L.rowboat], ['the camp', L.camp], ['the sledge', L.sledge], ['his note', L.spots.note], ['the way down', L.fallBack.down], ['the vault', L.vault], ...L.checkpoints.map((k) => [`the lantern ${k.id}`, k]), ...[...L.coins, ...L.caches].map((k) => [k.id, k])]) {
      if (Math.abs(snowy.groundAt(q.x, q.z) - L.groundAt(q.x, q.z)) > 0.01) errors.push(`the trough snowed in: ${what} is under the snow`);
    }
    // everything low in the trough is well under it, all the way along where the trough is cut: no coin, no drift, no crevasse
    const R = L.run, W = L.trough;
    for (let at = W.land + 20; at < W.gate - 1; at += 1) for (const u of [-2.5, 0, 2.5]) {
      const p = runAt(R, at, u);
      deep.least = Math.min(deep.least, snowy.groundAt(p.x, p.z) - p.y);
    }
    if (deep.least < 0.75) errors.push(`the trough snowed in: only ${deep.least.toFixed(2)} m of snow over its floor (at least 0.75: more than a drift)`);
    // and a plain walk across, either way, wherever you come to it (nothing solid is in it then: no jump, no slope too steep)
    for (let at = W.land + 25; at < W.gate + 4; at += 7) for (const side of [-1, 1]) {
      const from = runAt(R, at, side * 4.2), to = runAt(R, at, -side * 4.2), ctl = new CharacterController(snowy, ASHORE), l = Math.hypot(to.x - from.x, to.z - from.z);
      ctl.teleport(from.x, snowy.groundAt(from.x, from.z) + 0.05, from.z, 0);
      let near = Infinity;
      for (let i = 0; i < 240 && near > 0.5; i++) { ctl.update(1 / 60, { wishX: (to.x - from.x) / l, wishZ: (to.z - from.z) / l, run: true }); near = Math.min(near, Math.hypot(ctl.pos.x - to.x, ctl.pos.z - to.z)); }
      deep.walks++;
      if (near > 0.5) errors.push(`the trough snowed in: nobody walks across it ${(at - W.land).toFixed(0)} m along (from its ${side < 0 ? 'left' : 'right'})`);
    }
    // when: shut as you land and all the way up, open on the summit and for as long as the run is on, over when it is done, shut again once you are down
    const B = new BoulderRun({ ...L, run: { ...R, rearm: FROST.summit - 0.5, shut: FROST.shoulder - 1 } }, ASHORE), said = [];
    let lies = 'shut';
    const ask = (y, want, why) => { lies = runSnow(B, y, lies); if (lies !== want) said.push(`${why}: ${lies}, not ${want}`); };
    ask(L.spawn.y, 'shut', 'as you land'); ask(FROST.shoulder, 'shut', 'on the way up'); ask(FROST.summit, 'open', 'on the summit'); ask(FROST.shoulder, 'open', 'a step down from it');
    ask(L.spawn.y, 'shut', 'back on the beach'); ask(FROST.shoulder, 'shut', 'on the way up again');
    B.state = 'run'; ask(2, 'open', 'on the run'); B.state = 'done'; ask(1, 'over', 'the run over'); B.state = 'idle'; ask(1, 'shut', 'the run put back');
    if (runSnow(new BoulderRun(L, ASHORE), 0) !== 'open') said.push('a run with no `shut` is always open');
    if (said.length) errors.push(`the trough snowed in: ${said.join('; ')}`);
  }
  // ---- the trough once it has cleared, on foot (no snow coming): solid where the run is (L.troughSolids)
  const { runPilot } = await load('ashore/run-check.js');
  const foot = { ...L, colliders: [...L.colliders, ...L.troughSolids] }, R = L.run, W = L.trough, av = { crevasses: 0, rows: 0 };
  /** Someone on foot at `s` m along the run and `u` across, walking `way` (along: +1 down the trough, -1 up it; across: ±1) for `secs`, hopping when stuck: where they end up. */
  const walk = (s, u, way, secs, hop = false, until = null) => {
    const ctl = new CharacterController(foot, ASHORE), p0 = runAt(R, s, u);
    ctl.teleport(p0.x, L.groundAt(p0.x, p0.z) + 0.3, p0.z, 0);
    let at = { s, u }, still = 0;
    for (let t = 0; t < secs; t += 1 / 60) {
      const w = runWhere(R, ctl.pos.x, ctl.pos.z), q = runAt(R, w.s, 0);
      const wx = way.along * q.fx - way.across * q.fz + (way.u != null ? -q.fz * (way.u - w.u) * 0.8 : 0), wz = way.along * q.fz + way.across * q.fx + (way.u != null ? q.fx * (way.u - w.u) * 0.8 : 0);
      const l = Math.hypot(wx, wz) || 1, before = { x: ctl.pos.x, z: ctl.pos.z };
      ctl.update(1 / 60, { wishX: wx / l, wishZ: wz / l, run: true, jumpPressed: hop && still > 0.25 && ctl.grounded, jumpHeld: hop });
      still = Math.hypot(ctl.pos.x - before.x, ctl.pos.z - before.z) < 0.02 ? still + 1 / 60 : 0;
      at = runWhere(R, ctl.pos.x, ctl.pos.z);
      if (until?.(at, ctl)) return { s: at.s, u: at.u, ctl, done: true };
    }
    return { s: at.s, u: at.u, ctl };
  };
  // every crevasse: dropped in its middle, a walk out of each end to the trough's floor (no jumping)
  for (const c of W.cut) {
    av.crevasses++;
    const mid = (c.s0 + c.s1) / 2, floor = runAt(R, mid).y;
    const out = [-1, 1].filter((side) => walk(mid, (c.u0 + c.u1) / 2, { along: 0, across: side }, 3, false, (w, ctl) => side * w.u >= side * (side < 0 ? c.u0 : c.u1) && ctl.grounded && ctl.pos.y > floor - 0.2).done);
    if (out.length < 2) errors.push(`the avalanche's trough: from the middle of the crevasse ${(c.s0 - W.land).toFixed(0)} m along, a walker gets out of ${out.length} of its two ends`);
  }
  // every row of solid things (seracs, arches, drifts, the fork's serac): got past on foot, by a way through it or round it by a bank, hopping if need be
  const { runRows } = await load('ashore/run.js');
  for (const row of runRows(R).rows) {
    if (row.list.every((k) => k.kind === 'gap' || k.gate)) continue;
    av.rows++;
    let through = false;
    for (let u = -R.half - 2.5; u <= R.half + 2.5 && !through; u += 0.5) through = walk(row.s0 - 5, u, { along: 1, across: 0, u }, 5, true).s > row.s1 + 2;
    if (!through) errors.push(`the avalanche's trough: on foot, nobody gets past the ${row.list[0].o.look || row.kind} ${(row.s0 - W.land).toFixed(0)} m along`);
  }
  // a clean run ends on the beach by the rowboat, past the horns. It starts by walking off the end of the tongue
  // (the slide's touch, taken by the run: runOffTop), and the score is the avalanche's from going over until
  // you are out between the horns, and not before or after; getting on the fall lower down is the slide's, with no snow
  {
    const { runOffTop, runMusic } = await load('ashore/run.js');
    const { cueFor } = await load('music-cues.js');
    const ctl = new CharacterController(foot, ASHORE), B = new BoulderRun(foot, ASHORE), M = R.mouth;
    if (runOffTop(B, S.until - 0.5) || runOffTop(B, (S.from + S.land) / 2)) errors.push('the avalanche run: touching the fall lower down brings the snow down (it should be a plain ride to its foot)');
    ctl.teleport(M.x, M.y + 0.05, M.z, 0);
    let off = -1;
    for (let i = 0; i < 90 && off < 0; i++) { ctl.update(1 / 60, { wishX: Math.cos(S.a), wishZ: Math.sin(S.a) }); off = slideTouch(S, ctl.pos.x, ctl.pos.y, ctl.pos.z); }
    if (!runOffTop(B, off)) errors.push(`the avalanche run: walking off the end of the tongue (${off.toFixed(1)} m down) doesn't set it off`);
    const music = (st) => cueFor({ ashore: true, biome: 'cold', landmark: 'frost', climb: 0.6, run: runMusic(B, st === 'idle' ? null : ctl.run) }).cue, asked = new Set();
    if (music('idle') === 'avalanche') errors.push('the avalanche run: the score plays the avalanche with nothing coming');
    B.begin(ctl, Math.max(0, off));
    const drive = runPilot(B, {});
    for (let t = 0; t < 60 && B.state !== 'done'; t += 1 / 60) {
      B.update(1 / 60, ctl, drive(1 / 60));
      const cue = music(B.state);
      if ((B.state === 'plunge' || B.state === 'run') !== (cue === 'avalanche')) asked.add(`${B.state}: ${cue}`);
    }
    if (asked.size) errors.push(`the avalanche run: the score should be the avalanche's from the tongue to the horns, and only then (${[...asked].join(', ')})`);
    const p = ctl.pos;
    if (B.state !== 'done' || Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z) > 20 || L.groundTag(p.x, p.z) === 'water') errors.push(`the avalanche run: a clean run ends ${B.state} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z).toFixed(0)} m from the rowboat (done, within 20)`);
    av.end = Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z);
    if (runOffTop(B, off)) errors.push('the avalanche run: done, and stepping off the tongue starts it again before it is put back');
  }
  // its keepsake: the parka, for the Tailor's list, with its card's words; and the lines when you are buried or out
  {
    const parka = STYLES.find((x) => x.id === 'top:parka');
    if (!parka || parka.source !== 'found:frost' || parka.secret || !parka.hint) errors.push('the avalanche run: its parka should be a top found on Frostspire, listed with a hint');
    for (const k of ['parka', 'runBuried', 'runOutHorns']) if (!LINES[k]) errors.push(`the avalanche run: no line ${k} in story-text.js`);
  }
  const T = s.trough, RS = s.run;
  const runNote = `the avalanche: ${RS.metres.toFixed(0)} m in ${RS.seconds.toFixed(1)} s (a plunge of ${RS.plunge.seconds.toFixed(1)} s), the trough ${T.metres.toFixed(0)} m, no bend tighter than ${T.radius.toFixed(0)} m in radius with anything in sight beyond it, crossed once by the way up and never nearer it than ${T.way.toFixed(1)} m; ${av.crevasses} crevasses ${T.crevasse.toFixed(1)} m deep walked out of at ${(T.rise * 57.3).toFixed(0)}° at most, ${av.rows} rows got past on foot; ends ${av.end.toFixed(0)} m from the rowboat, the snow piled ${T.camp.toFixed(0)} m clear of the camp; until you are on the summit it lies under ${deep.least.toFixed(1)} m of snow or more, walked across ${deep.walks} times, the climb the same over it`;
  const slideNote = `the ice slide ${S.path.length.toFixed(0)} m in ${ride.t.toFixed(1)} s, ${ride.top.toFixed(0)} m/s at its fastest, ${(s.slide.steepest * 57.3).toFixed(0)}° at its steepest, ${s.slide.clear.toFixed(1)} m clear of the climb`;
  if (c.gusts - was.gusts < L.gusts.reduce((n, g) => n + g.hops, 0)) errors.push(`the climber crossed ${c.gusts - was.gusts} hops in a gust, but the gusts are laid across ${L.gusts.reduce((n, g) => n + g.hops, 0)}`);
  return { errors, note: `${s.pieces} pieces, ${s.coins} coins, ${s.gusts} gusts; beach to the summit in ${main.toFixed(0)} s (${s.jumps} jumps, ${s.ice} onto ice, ${(c.waited - was.waited).toFixed(0)} s waiting for lulls), the Tooth in ${tooth.toFixed(0)} s (${s.toothJumps} jumps); ${c.retries - was.retries} hops needed a second try, as before the trough; ${slideNote}; ${runNote}` };
}
