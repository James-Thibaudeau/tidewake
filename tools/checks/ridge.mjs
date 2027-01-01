// The ridge walk's baked data (ashore/ridge-data.js, from tools/bake-ridge.mjs): the real PR1 as one
// line from Pico do Areeiro to Pico Ruivo with no gaps, its two summits at their surveyed heights,
// the ground under it and round it, the Stairway to Heaven long, straight and going down, the real
// places in their order along it, and the credits its licences ask for. Then the level on it (Ridge 2),
// and the walk's reward (Ridge 3): the report at Pico Ruivo, the barrete at the nest, and the secret holding
// (no hat at the Tailor, no card in the log, no picture on the chart and no dome at sea before the report).
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { testClimber } from './lib/climber.mjs';
import { ROOT, SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

/**
 * The ridge walk's steps met at a slant (Ridge 4): for every slab that is a step up from the one before it, either
 * way along the path and the zigzag, a walker on the lower slab steers into it from 35° off square to each side,
 * with the real controller. Returns how many were tried and where one was still on the lower slab after a second
 * and a half.
 */
function slantedSteps(L, P, CharacterController) {
  const level = { colliders: L.colliders, groundAt: L.groundAt, waterY: -50 }, stuck = [];
  let tried = 0;
  for (const [name, line] of [['main', L.main], ['zig', L.zig]]) {
    const T = L.treads.filter((t) => t.line === name).sort((a, b) => a.s - b.s);
    for (let i = 0; i + 1 < T.length; i++) for (const dir of [1, -1]) {
      const a = dir > 0 ? T[i] : T[i + 1], b = dir > 0 ? T[i + 1] : T[i];
      if (b.top - a.top < 0.12) continue;
      const q = line.at(a.s), hx = q.tx * dir, hz = q.tz * dir;
      for (const turn of [0.61, -0.61]) {
        const wx = hx * Math.cos(turn) - hz * Math.sin(turn), wz = hx * Math.sin(turn) + hz * Math.cos(turn);
        const ctl = new CharacterController(level, P);
        ctl.teleport(q.x - wx * 0.3, a.top + 0.05, q.z - wz * 0.3, Math.atan2(wx, wz));
        let up = false;
        for (let k = 0; k < 96 && !up; k++) { ctl.update(1 / 60, { wishX: wx, wishZ: wz }); up = ctl.grounded && ctl.pos.y > b.top - 0.04; }
        tried++;
        // (off the side of the path or along a railing is not stuck: only still standing on the lower slab)
        if (!up && Math.abs(ctl.pos.y - a.top) < 0.08) stuck.push(`${name} ${a.s.toFixed(1)} m ${dir > 0 ? 'on' : 'back'}, ${turn > 0 ? 'left' : 'right'}`);
      }
    }
  }
  return { tried, stuck };
}

/**
 * Walking off the ridge walk's path, with the real controller: from every other metre of every line, both ways,
 * off either side at an angle, walking or jumping, then letting go. Wherever that leaves you (dedupe by place), is
 * there a way out: does pushing and jumping in any of eight directions take you more than 1.2 m? A slot at the foot
 * of a bank, too steep to stand (so no jump) and walled by a paving edge too high to step, held you fast.
 */
function walkedOff(L, P, CharacterController) {
  const level = { colliders: L.colliders, groundAt: L.groundAt, waterY: -50 }, ends = [], stuck = [];
  let walks = 0;
  for (const [name, line] of [['main', L.main], ['zig', L.zig], ['rim', L.rim]]) for (let s = 0.5; s < line.length; s += 2) {
    const q = line.at(s);
    for (const dir of [1, -1]) for (const side of [1, -1]) for (const jump of [false, true]) {
      const hx = q.tx * dir, hz = q.tz * dir, wx = hx * 0.83 - q.tz * side * 0.56, wz = hz * 0.83 + q.tx * side * 0.56;
      const c = new CharacterController(level, P);
      c.teleport(q.x, q.y + 0.4, q.z, Math.atan2(wx, wz));
      for (let k = 0; k < 10; k++) c.update(1 / 60, {});
      for (let k = 0; k < 50; k++) c.update(1 / 60, { wishX: wx, wishZ: wz, jumpPressed: jump && k === 2, jumpHeld: jump && k < 20 });
      for (let k = 0; k < 60; k++) c.update(1 / 60, {});
      walks++;
      if (c.pos.y < L.groundAt(c.pos.x, c.pos.z) - 2) continue;
      if (!ends.some((e) => Math.hypot(e.x - c.pos.x, e.z - c.pos.z) < 0.25 && Math.abs(e.y - c.pos.y) < 0.3)) ends.push({ x: c.pos.x, y: c.pos.y, z: c.pos.z, from: `${name} ${s} m` });
    }
  }
  for (const e of ends) {
    let far = 0;
    for (let a = 0; a < 8 && far < 1.2; a++) {
      const c = new CharacterController(level, P);
      c.teleport(e.x, e.y + 0.02, e.z, 0);
      for (let k = 0; k < 120 && far < 1.2; k++) { c.update(1 / 60, { wishX: Math.sin(a * Math.PI / 4), wishZ: Math.cos(a * Math.PI / 4), jumpPressed: k % 40 === 10, jumpHeld: k % 40 >= 10 && k % 40 < 30 }); far = Math.max(far, Math.hypot(c.pos.x - e.x, c.pos.z - e.z)); }
    }
    if (far < 1.2) stuck.push(`at (${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)}), off ${e.from}`);
  }
  return { walks, stuck };
}

export default async function ridge() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { RIDGE } = await load('ashore/ridge-data.js');
  const { ridgeGrid, dataGroundAt, routeAt, routeKind, stretch } = await load('ashore/ridge-layout.js');
  const { ASHORE } = await load('config.js');
  const text = source[join(SRC, 'ashore', 'ridge-data.js')], kb = Buffer.byteLength(text) / 1024;
  expect(kb < 80, `ridge-data.js is ${kb.toFixed(1)} KB (under 80)`);
  expect(/^\/\/ GENERATED by tools\/bake-ridge\.mjs/.test(text) && text.includes('© OpenStreetMap contributors, ODbL') && /Terrain Tiles/.test(text), 'ridge-data.js should open by saying it is generated, with its credits (OpenStreetMap, ODbL; Terrain Tiles)');
  expect(!/^import /m.test(text), 'ridge-data.js is data: it imports nothing');
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  expect(/OpenStreetMap/.test(readme) && /ODbL/.test(readme) && /Terrain Tiles/.test(readme), 'README.md should credit OpenStreetMap and Terrain Tiles for the ridge walk');
  expect(/^tools\/ridge-raw\/$/m.test(readFileSync(join(ROOT, '.gitignore'), 'utf8')), ".gitignore should leave out the bake's downloads (tools/ridge-raw/)");

  // the path: one way from end to end, a point a metre, the two summits where the surveyors put them
  const R = RIDGE.route, last = R[R.length - 1];
  expect(R.length === RIDGE.length + 1 && R.length > 200, `the route has ${R.length} points for ${RIDGE.length} m of path (one a metre, and more than 200)`);
  let gap = 0, back = 0, steepest = 0;
  for (let n = 1; n < R.length; n++) {
    const a = R[n - 1], b = R[n], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    gap = Math.max(gap, d, 1 / Math.max(d, 1e-6) > 2 ? 9 : 0);
    if (b[3] < a[3]) back++;
    steepest = Math.max(steepest, Math.abs(Math.atan2(b[1] - a[1], d)));
  }
  expect(gap <= 1.5, `the route has a gap of ${gap.toFixed(2)} m, or points bunched up (a point every metre: none over 1.5 m or under 0.5)`);
  expect(!back && R[0][3] === 0 && Math.abs(last[3] - RIDGE.realLength) <= 1, 'the route should run one way along the real path, from its first metre to its last');
  expect(RIDGE.realLength > 4500 && RIDGE.realLength < 7500, `the real path is ${RIDGE.realLength} m long (the PR1 is 5 to 7 km)`);
  expect(Math.abs(R[0][4] - 1818) <= 15 && Math.abs(last[4] - 1862) <= 15, `the route starts at ${R[0][4]} m and ends at ${last[4]} m (Pico do Areeiro is 1,818 m and Pico Ruivo 1,862 m: within 15 m)`);
  expect(Math.abs(last[1] - (last[4] - RIDGE.base) / RIDGE.up) < 0.1, `Pico Ruivo stands at ${last[1]} m in the level (its real height at 1:${RIDGE.up}: ${((last[4] - RIDGE.base) / RIDGE.up).toFixed(1)})`);
  expect(R[0][2] > last[2] + 100 && Math.abs(R[0][0] - last[0]) < 40, 'the walk should run north: Pico do Areeiro at the south end, Pico Ruivo at the north');
  expect(steepest < 1.2, `the path is ${(steepest * 57.3).toFixed(0)}° at its steepest (stairs are built on it: under 69°)`);

  // the ground: all of it there, the path well inside it and lying on it
  const G = ridgeGrid();
  expect(G.y.length === G.nx * G.nz && G.y.every(Number.isFinite), 'the grid of heights should decode to nx × nz numbers');
  let edge = Infinity, off = 0, offAt = 0;
  for (let n = 0; n < R.length; n++) {
    const [x, y, z] = R[n];
    edge = Math.min(edge, x - G.x0, G.x1 - x, z - G.z0, G.z1 - z);
    const d = Math.abs(dataGroundAt(x, z) - y);
    if (routeKind(n) !== 'tunnel' && d > off) { off = d; offAt = n; }
  }
  expect(edge >= 20, `the path comes within ${edge.toFixed(0)} m of the grid's edge (20 m of ground round it, at least)`);
  expect(off < 2.5, `the ground is ${off.toFixed(1)} m from the path ${offAt} m along (the path lies on the ground: within 2.5 m, which the level's bench takes up)`);
  const over = (t) => Math.max(...Array.from({ length: t[1] - t[0] + 1 }, (_, k) => dataGroundAt(R[t[0] + k][0], R[t[0] + k][2]) - R[t[0] + k][1]));
  expect(RIDGE.tunnels.length >= 3 && RIDGE.tunnels.every((t, k) => t[0] < t[1] && t[1] <= RIDGE.length && (!k || t[0] >= RIDGE.tunnels[k - 1][1])), 'the tunnels should be on the path, in order (the PR1 has five)');
  // (the 30 m data hardly knows there is rock over a tunnel: the level builds it. It is only reported here)
  const cover = Math.max(...RIDGE.tunnels.map(over));
  expect(RIDGE.stairs.every((f, k) => f[0] < f[1] && f[1] <= RIDGE.length && (!k || f[0] >= RIDGE.stairs[k - 1][1])), 'the flights of stairs should be on the path, in order');

  // the stretches, and the Stairway to Heaven above all: long, straight, going down, the crest falling away on both sides
  for (const S of RIDGE.stretches) expect(S.from < S.to && S.to <= RIDGE.length && S.along <= RIDGE.across && S.real > 0, `stretch ${S.id} should be a piece of the path drawn larger than the map`);
  const star = stretch('stairway');
  let stairNote = 'no Stairway to Heaven';
  if (!star) errors.push('the data has no stretch called "stairway" (the Stairway to Heaven)');
  else {
    const len = star.to - star.from, top = routeAt(star.from), foot = routeAt(star.to);
    const heading = (n) => Math.atan2(R[n + 3][0] - R[n][0], R[n + 3][2] - R[n][2]);
    let turn = Math.abs(heading(star.from + 1) - heading(star.to - 4));
    if (turn > Math.PI) turn = Math.PI * 2 - turn;
    expect(len >= 30, `the Stairway to Heaven is ${len} m long (at least 30)`);
    expect(top.y - foot.y >= 6, `the Stairway to Heaven drops ${(top.y - foot.y).toFixed(1)} m from the Pico do Areeiro end (down, by at least 6 m: room for 60 steps)`);
    expect((top.y - foot.y) / 60 <= ASHORE.stepUp, 'sixty steps down the Stairway to Heaven would each be higher than you can walk up');
    expect(turn <= 20 / 57.3, `the Stairway to Heaven turns ${(turn * 57.3).toFixed(0)}° from end to end (20° at most)`);
    expect(Array.from({ length: len }, (_, k) => routeKind(star.from + k)).filter((k) => k === 'stairs').length >= len * 0.9, 'the Stairway to Heaven should be stairs on the real path too');
    // (the 30 m data rounds the knife edge off: the level cuts it sheer. Here it only has to fall away on both sides)
    let crest = 0;
    for (let n = star.from; n <= star.to; n++) {
      const p = routeAt(n), a = routeAt(n - 1), b = routeAt(n + 1), l = Math.hypot(b.x - a.x, b.z - a.z), sx = -(b.z - a.z) / l, sz = (b.x - a.x) / l;
      if ([-1, 1].every((side) => dataGroundAt(p.x + sx * side * 8, p.z + sz * side * 8) < p.y - 2)) crest++;
    }
    expect(crest >= (len + 1) * 0.8, `the ground falls away on both sides along only ${Math.round((crest / (len + 1)) * 100)}% of the Stairway to Heaven (80%)`);
    stairNote = `the Stairway to Heaven ${len} m dropping ${(top.y - foot.y).toFixed(1)} m and turning ${(turn * 57.3).toFixed(0)}°`;
  }

  // the real places, in the order you come to them
  const P = RIDGE.places, order = ['areeiro', 'nest', 'rija', 'gato', 'torres', 'saddle', 'abrigo', 'ruivo'];
  for (const key of [...order, 'dome']) {
    const Q = P[key];
    if (!Q) { errors.push(`the data has no place "${key}"`); continue; }
    expect(Q.x > G.x0 && Q.x < G.x1 && Q.z > G.z0 && Q.z < G.z1 && Q.at >= 0 && Q.at <= RIDGE.length, `${Q.name} should stand on the grid, beside the path`);
  }
  if (order.every((key) => P[key])) {
    expect(order.every((key, k) => !k || P[key].at > P[order[k - 1]].at), `the places come in the wrong order along the path: ${order.map((key) => `${key} ${P[key].at}`).join(', ')}`);
    expect(P.areeiro.at <= 3 && P.areeiro.off <= 3 && P.ruivo.at >= RIDGE.length - 3 && P.ruivo.off <= 3, 'the path should start on Pico do Areeiro and end on Pico Ruivo');
    expect(P.dome.off <= 6 && P.dome.at <= 6, "the radar dome should stand by the path's start, on Pico do Areeiro");
    if (star) expect(P.nest.at < star.from && P.rija.at >= star.to - 2, 'the Stairway to Heaven should run from after the Ninho da Manta to Pedra Rija');
  }

  // the level on it (ridge-layout.js): its limits, and a test climber from the beach to Pico Ruivo
  const { buildRidgeLayout } = await load('ashore/ridge-layout.js');
  const { validateRidge } = await load('ashore/ridge-validate.js');
  const { LINES } = await load('story-text.js');
  const L = buildRidgeLayout(), v = validateRidge(L), st = v.stats;
  errors.push(...v.errors);
  for (const sp of L.spots.looks) if (!LINES[`ridge${sp.text[0].toUpperCase()}${sp.text.slice(1)}`]) errors.push(`story: no line for the ${sp.id} spot (LINES.ridge${sp.text[0].toUpperCase()}${sp.text.slice(1)})`);
  const climber = await testClimber();
  const was = { ...climber.stats };
  const walked = climber(L, L.route, 'the walk', errors, 2);
  const jumps = climber.stats.jumps - was.jumps;
  expect(jumps <= 3, `the climber jumped ${jumps} times between the beach and Pico Ruivo (a walk: at most 3)`);
  climber(L, L.nestWay, 'the spur to the nest', errors, 2);
  climber(L, L.scramble, 'the scramble', errors, 2);
  climber(L, [...L.scramble].reverse(), 'the scramble, back up', errors, 2);
  climber(L, [...L.nestWay].reverse(), 'the spur, back', errors, 2);
  // stairs met at a slant: every step up the path and the zigzag, either way, walked into from 35° off square to
  // either side with the real controller, is climbed in stride (controller.js tryStepUp). Before Ridge 4 a third of
  // them stopped you until you turned square to the riser
  const { CharacterController } = await load('ashore/controller.js');
  const stairs = slantedSteps(L, ASHORE, CharacterController);
  expect(stairs.stuck.length <= stairs.tried * 0.002, `${stairs.stuck.length} of ${stairs.tried} steps met at 35° stop the walker (at most 0.2%): ${stairs.stuck.slice(0, 4).join('; ')}`);
  const traps = walkedOff(L, ASHORE, CharacterController);
  expect(!traps.stuck.length, `walking off the path leaves you somewhere you can't get out of (pushing and jumping every way): ${traps.stuck.slice(0, 4).join('; ')}`);
  // the end of the walk: Pico Ruivo starts the report, and the chest at the nest holds the barrete
  const Rp = L.report, end = L.route[L.route.length - 1];
  expect(Rp?.kind === 'ridge' && Math.hypot(end.x - Rp.x, end.z - Rp.z) < Rp.r && Math.abs(end.y - Rp.y) < 1.5, "the walk's end should be on Pico Ruivo's report spot (level.report)");
  expect(Rp && Math.hypot(Rp.from.x - Rp.x, Rp.from.z - Rp.z) > Rp.r + 0.5 && L.pavingWithin(Rp.from.x, Rp.from.z, 1), "the report spot's `from` should be on the path, a step short of it (debug.ridge('ruivo') stands you there)");
  expect(L.chests.length === 1 && L.chests[0].cosmetic === 'hat:barrete' && Math.hypot(L.chests[0].x - L.nest.cx, L.chests[0].z - L.nest.cz) < 2, 'the chest at the Ninho da Manta should hold the barrete');

  // the secret holds: before the walk is reported, no barrete in the wardrobe, no card in the log, no picture on
  // the chart and no dome at sea; afterwards all of them. (ui/landmarks.js and sea-ridge.js both ask `revealed`.)
  const { STYLES, listed, owns } = await load('cosmetics.js');
  const { LOG, HEARS, logKinds, revealed } = await load('sightings.js');
  const { REPORTS, SIGHTINGS } = await load('story-text.js');
  const hat = STYLES.find((x) => x.id === 'hat:barrete');
  expect(hat?.secret && hat.source === 'found:ridge', 'the barrete should be a secret style, found on the ridge');
  if (hat) expect(!listed([], hat) && !owns([], 'hat', 'barrete') && listed(['hat:barrete'], hat), 'the barrete should be listed only once you own it');
  // (a far town's keepsake is one too, and New Saltmarsh's: a locked one would name a harbour nobody has told you of, or a town that isn't there yet)
  const { TOPS } = await load('town-tops.js'), { PORTS } = await load('town-styles.js'), { NAMES: CAMP } = await load('eruption-text.js'), farTop = (x) => Object.entries(TOPS).some(([port, T]) => T.piece === x.id && (port === CAMP.new || PORTS[port].sea));
  expect(STYLES.filter((x) => x.secret).every((x) => x.source.startsWith('found:') || farTop(x) || x.source === 'festival') && STYLES.filter(farTop).every((x) => x.secret), "only a found style, a far town's or New Saltmarsh's keepsake, or a festival's prize (prizes.mjs) can be a secret, and each of those keepsakes should be");
  const none = logKinds({}), told = logKinds({ ridge: { state: 'done' } });
  expect(!none.includes('ridge') && !logKinds({ ridge: { state: 'active' } }).includes('ridge') && told.includes('ridge') && told.length === LOG.length, 'the log should show the ridge only once its report is handed in');
  expect(!revealed({}, 'ridge') && revealed({ ridge: { state: 'done' } }, 'ridge') && revealed({}, 'whale'), "the chart and the dome ask `revealed`: it should hold the ridge back until it's told, and nothing else");
  expect(HEARS.ridge === 'chart' && SIGHTINGS.ridge?.once && SIGHTINGS.ridge.count && SIGHTINGS.ridge.first, 'the ridge needs a cartographer to hear it and the words for its card');
  for (const key of ['banner', 'bannerSub', 'again', 'added', 'title', 'text', 'label', 'status', 'eyebrow', 'done', 'pageName', 'page', 'gold']) expect(REPORTS.ridge?.[key], `REPORTS.ridge.${key} is missing`);
  expect(/^\s*ridge: \{ gold: 200 \}/m.test(readFileSync(join(SRC, 'reports.js'), 'utf8')), 'the ridge report should pay 200 gold (KINDS in reports.js)');
  const { world, islandHeight } = await realWorld();
  const { SECRET_ISLANDS } = await load('config.js');
  const I = world.islands.find((K) => K.name === SECRET_ISLANDS.ridge);
  if (!I) errors.push(`no island called ${SECRET_ISLANDS.ridge}`);
  else {
    expect(I.secret === 'ridge' && !I.landmark && world.islands.filter((K) => K.secret).length === 1, `${I.name} should carry the ridge's secret, and no landmark (nothing else should)`);
    let top = -Infinity;
    for (let x = -I.r * 1.2; x <= I.r * 1.2; x += 3) for (let z = -I.r * 1.2; z <= I.r * 1.2; z += 3) top = Math.max(top, islandHeight(I, I.x + x, I.z + z));
    const P = I.landmarkAt, h = P ? islandHeight(I, P.x, P.z) : -1;
    expect(P && h > top - 2, `the dome and the chart's picture should stand on ${I.name}'s peak (${h.toFixed(1)} m, the peak is ${top.toFixed(1)} m)`);
    const port = [...world.ports].sort((a, b) => Math.hypot(a.dock.x - I.x, a.dock.z - I.z) - Math.hypot(b.dock.x - I.x, b.dock.z - I.z))[0];
    expect(port === world.home, `the report should go to the cartographer at Port Haven, not ${port.name}`);
  }

  const levelNote = `the level: ${st.treads} slabs, ${st.railMetres.toFixed(0)} m of railing along the path in ${st.runs} runs, ${st.under} m of path under the cloud (${st.deepest.toFixed(1)} m at its deepest), ${st.colliders} colliders, ${st.coins} coins; ${Math.round(st.length)} m from the beach (${Math.round(st.zig)} of zigzag), walked in ${walked.toFixed(0)} s with ${jumps} jumps; ${stairs.tried} steps walked into at 35°, ${stairs.stuck.length} stop you; ${traps.walks} walks off the path, ${traps.stuck.length} left stuck; the Stairway ${st.steps} steps, sheer along ${Math.round(st.sheer * 100)}%`;
  return { errors, note: `${levelNote}; ${RIDGE.length} m of path for ${(RIDGE.realLength / 1000).toFixed(1)} km (${Math.round(RIDGE.length / ASHORE.walk)} s at a walk), ${RIDGE.stairs.length} flights of stairs, ${RIDGE.tunnels.length} tunnels; ${stairNote}; ground ${G.nx} × ${G.nz} within ${off.toFixed(1)} m of the path, ${cover.toFixed(1)} m of it over a tunnel at most; ${kb.toFixed(0)} KB` };
}
