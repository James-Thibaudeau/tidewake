// Walking a town in the game (Phase 22.2): every place has a sign and a prompt (town-text.js) and nothing
// else has; every port towns.js lets you walk (WALKABLE, read from its source: it draws) has a town whose
// level gives you a way aboard on the pier, beside where you step ashore; and laid as the game lays it, on
// the ground, the paving and the kerbs as they are drawn, your feet and the furniture are on them, and the
// camera keeps out of the houses at every door. Once the mountain has woken New Saltmarsh, the refugees' camp, is walked in
// Saltmarsh's place, at whichever look a save has brought it to, and the port screen doesn't offer it before its people are
// there (CAMP_BUTTON); and a town is only ever walked in the sea the boat is in.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { farSea, walkableNames, walkedTowns } from './lib/towns.mjs';

export default async function townplay() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld();
  const { PLACE_TABS, buildTownLevel, surfaceAt } = await load('ashore/town-level.js'), { stairOf } = await load('town-stair.js'), { PLACE_TEXT, TOWN_TEXT } = await load('town-text.js'), S = await load('town-styles.js');
  const { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop, GROUND_TAGS } = await load('town-shapes.js');
  const N = await load('town-near.js'), { validateTown, walkPath, walkMap, walks } = await load('ashore/town-walk.js'), { overlaps } = await load('ashore/collide.js'), { spanOf, inPlan } = await load('ashore/town-ways.js');
  const { FollowCamera } = await load('ashore/camera.js'), { CharacterController } = await load('ashore/controller.js'), { ASHORE } = await load('config.js');
  // (the highest triangle over a point, looked for the slow way: every one of them, not laidTop's cells)
  const topOf = (x, z, B, only) => {
    let top = -Infinity;
    const P = B.position;
    for (let t = 0; t < P.length; t += 9) {
      if (B.normal[t + 1] < 0.5 || (only && !only.has(GROUND_TAGS[B.tags[t]]))) continue;
      const ax = P[t], az = P[t + 2], bx = P[t + 3] - ax, bz = P[t + 5] - az, cx = P[t + 6] - ax, cz = P[t + 8] - az, d = bx * cz - cx * bz;
      if (Math.abs(d) < 1e-9) continue;
      const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, P[t + 1] + u * (P[t + 4] - P[t + 1]) + v * (P[t + 7] - P[t + 1]));
    }
    return top;
  };
  /** The camera of level `walk`, walked round (every wrong thing goes in `errors`). */
  const watch = (name, walk) => {
    // ---- the camera at every place's door, whichever way you turn, and standing before the bench at the top: what it shows
    // starts clear of the houses (nothing nearer than its near edge is drawn), it never sits on top of you, and with a wall close
    // behind it looks past your shoulder (on a phone held upright there is no room at the side: there it rises). It holds still there
    const boxes = walk.colliders.filter((c) => c.type === 'obox' && c.tag !== 'air' && c.tag !== 'rail' && Math.max(c.h[0], c.h[2]) > 0.6);
    const looks = [...walk.places.flatMap((Q) => Array.from({ length: 8 }, (_, k) => [Q, k])), [{ id: 'bench', ...walk.way.bench }, 0]];
    // (and in the bull ring: on the sand by its gate, in its middle and with the barrier at your back, all round)
    const RG = walk.way.ring, sand = (a, r) => ({ x: RG.x + Math.sin(RG.yaw + a) * r, z: RG.z + Math.cos(RG.yaw + a) * r });
    if (RG) for (const [id, a, r] of [['gate of the ring', 0, RG.r + 1.6], ['ring', 0, 0], ...[0.6, 1.6, 2.6, 3.7, 4.7, 5.7].map((a) => ['edge of the ring', a, RG.r - 0.5])]) for (let k = 0; k < 8; k++) looks.push([{ id, ...sand(a, r), y: RG.y, yaw: RG.yaw + a + Math.PI, slow: true }, k]);
    for (const aspect of [1.5, 0.46]) for (const [Q, k] of looks) {
      const eye = { set(x, y, z) { Object.assign(this, { x, y, z }); } }, cam = new FollowCamera({ aspect, fov: 60, position: eye, lookAt() {} }, walk), ctl = new CharacterController(walk, ASHORE), yaw = Q.yaw + (k * Math.PI) / 4;
      ctl.teleport(Q.x, Q.y + 0.05, Q.z, yaw);
      cam.snap(ctl, yaw);
      let turns = 0, was = 0, from = cam.cur;
      for (let f = 0; f < (Q.slow ? 180 : 60); f++) {
        ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false);
        if (f < (Q.slow ? 60 : 20)) { from = cam.cur; continue; }   // (it settles first: in the ring's gateway, as narrow as it is, that takes it two seconds; then it is watched for four)
        const go = Math.abs(cam.cur - from) > 0.02 ? Math.sign(cam.cur - from) : 0;
        if (go) { if (was && go !== was) turns++; was = go; from = cam.cur; }
      }
      const P = cam.past, T = cam.target, d = [T.x + P.x - eye.x, T.y + P.y - eye.y, T.z + P.z - eye.z], far = Math.hypot(...d), [x, y, z] = ['x', 'y', 'z'].map((e, i) => eye[e] + (d[i] / far) * 0.5);
      const at = `at the ${Q.id}, turned ${k * 45}° from ${Q.id === 'bench' ? 'it' : Q.id.endsWith('ring') ? 'its middle' : 'the door'}${aspect < 1 ? ', on a phone' : ''}`;
      expect(far > 1.5 || (far > 1 && (Math.abs(P.s) > 0.28 || (aspect < 1 && P.y > 0.35))), `${name}: the camera is ${far.toFixed(2)} m from you ${at}, and looks into your back`);
      expect(!boxes.some((c) => inPlan(c, x, z, -0.02) && spanOf(c)[0] < y && spanOf(c)[1] > y), `${name}: the camera looks out from inside something ${at}`);
      expect(turns < 2, `${name}: the camera won't hold still ${at}: in and out ${turns} times in a second`);
    }
  };
  for (const id of Object.keys(PLACE_TABS)) expect(PLACE_TEXT[id]?.sign && PLACE_TEXT[id]?.prompt, `town-text.js: the ${id} has no sign or prompt in PLACE_TEXT`);
  for (const id of Object.keys(PLACE_TEXT)) expect(id in PLACE_TABS, `town-text.js: PLACE_TEXT's ${id} is no place of town-level.js`);
  expect(TOWN_TEXT.aboard, 'town-text.js: no prompt to go aboard');
  expect(walkableNames(), 'towns.js: WALKABLE is not a plain list of names');
  const names = walkableNames() || [], far = await farSea(), towns = await walkedTowns(world, [3]);
  for (const name of names) if (!towns.some((T) => T.name === name) || !S.townSpec(name)) errors.push(`towns.js: ${name} can be walked but is no port with a town`);
  let stalls = 0, hops = 0;
  for (const { label: name, I } of towns.filter((T) => S.townSpec(T.name))) {
    const L = buildTownLevel(I), A = L.aboard, near = Math.hypot(A.x - L.spawn.x, A.z - L.spawn.z);
    expect(near < A.r + 1, `${name}: the way aboard is ${near.toFixed(1)} m from where you step ashore`);
    expect(Math.abs(A.y - L.spawn.y) < 0.2, `${name}: the way aboard is not on the pier`);
    // ---- the level the game lays (ashore/town.js): on the island and its paving as the sea draws them, the near
    // kit in it. Your feet are on what is drawn: the paving, a kerb's top, the bare ground beside them; every
    // piece of furniture stands on it; and the whole tour is still walked from the pier and back
    const drawn = drawnHeight(I), T = layoutTown(I), M = meshTown(T, { ground: drawn }), G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: T }), kit = N.meshNear(G);
    const walk = kit ? N.walkNear(G, kit) : G, paving = new Set(['quay', 'main', 'square', 'lane', 'path', 'ice', 'bank']);
    let under = 0, over = 0, n = 0, worst = 0;
    for (const [B, all] of [[M.ground, false], ...(kit ? [[kit.ground, true]] : [])]) for (let t = 0; t < B.position.length; t += 9) {
      if (B.normal[t + 1] < 0.5 || !(all || paving.has(GROUND_TAGS[B.tags[t]]))) continue;
      const [x, y, z] = [0, 1, 2].map((k) => (B.position[t + k] + B.position[t + 3 + k] + B.position[t + 6 + k]) / 3), d = y - walk.groundAt(x, z);
      n++;
      if (d > 0.01) { under++; worst = Math.max(worst, d); }
    }
    for (let k = 0; k < 4000; k++) {
      const a = k * 2.399963, r = 60 * Math.sqrt((k + 0.5) / 4000), x = T.square.x + Math.cos(a) * r, z = T.square.z + Math.sin(a) * r, y = walk.groundAt(x, z);
      const shown = Math.max(drawn(x, z), topOf(x, z, M.ground, paving), ...T.paving.filter((K) => K.steps && K.top == null).map((K) => stairOf(K, drawn).at(x, z)), kit ? topOf(x, z, kit.ground, null) : -Infinity);
      if (Math.abs(y - shown) > 0.01) over++;
    }
    expect(n > 800 && !under, `${name}: ${under} of ${n} stones of its paving and kerbs are over your feet, by up to ${worst.toFixed(2)} m`);
    expect(!over, `${name}: at ${over} of 4000 points round the square you stand off the ground as it is drawn`);
    for (const Th of kit?.near.items || []) if (Th.solid && Th.kind !== 'post') expect(Math.abs(Th.M.y + 0.02 - walk.groundAt(Th.M.x, Th.M.z)) < 0.03, `${name}: a ${Th.kind} at (${Th.M.x.toFixed(1)}, ${Th.M.z.toFixed(1)}) doesn't stand on the ground as it is drawn`);
    // a stair the sea draws is the stair you climb, tread by tread, and a main street is clear all the way up it
    // (a flight that lies on the hill is ground, one built up is solid: town-stair.js)
    const flights = T.paving.filter((K) => K.steps).map((K) => stairOf(K, drawn)), treads = G.way?.colliders.filter((c) => c.drawn) || [];
    let odd = 0, steps = 0;
    for (let t = 0; t < M.ground.position.length; t += 9) {
      if (M.ground.normal[t + 1] < 0.5 || GROUND_TAGS[M.ground.tags[t]] !== 'stair') continue;
      const [x, y, z] = [0, 1, 2].map((k) => (M.ground.position[t + k] + M.ground.position[t + 3 + k] + M.ground.position[t + 6 + k]) / 3);
      steps++;
      if (Math.abs(Math.max(flights.find((F) => !F.level)?.at(x, z) ?? -Infinity, ...treads.filter((c) => inPlan(c, x, z)).map((c) => spanOf(c)[1])) - y) > 0.02) odd++;
    }
    expect(!odd && !!steps === !!treads.length, `${name}: ${odd} of ${steps} treads of its stair are drawn where you don't stand`);
    for (const R of T.paving.filter((K) => K.kind === 'main' && !K.steps)) for (const c of R.pts) {
      const y = walk.groundAt(c.x, c.z);
      let best = 0, run = 0;
      for (let e = -R.w / 2; e <= R.w / 2; e += 0.1) { const x = c.x + c.px * e, z = c.z + c.pz * e; run = walk.colliders.some((k) => inPlan(k, x, z, 0.05) && spanOf(k)[1] > y + 0.4 && spanOf(k)[0] < y + 1.6) ? 0 : run + 0.1; best = Math.max(best, run); }
      expect(best >= 3, `${name}: only ${best.toFixed(1)} m of its main street is clear at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`);
    }
    // …and that stair is the way up: the walker keeps to it from the quay to the top and down again, by its middle and
    // near either side of it, and nothing (the quest board, a bench) stands in the way
    if (flights.length) for (const e of [0, -0.6, 0.6]) {
      const up = flights.flatMap((F) => { const out = []; for (let t = 0.3; t < F.length; t += 0.5) { const p = F.point(t, e); out.push({ ...p, y: surfaceAt(walk, p.x, p.z, F.steps.find((q) => q.t1 >= t).y[1] + 1) }); } return out; });
      for (const [way, path] of [['up', up], ['down', [...up].reverse()]]) { const w = walkPath(walk, path); expect(w.ok, `${name}: walking ${way} its stair, ${w.why} at (${w.at.x.toFixed(1)}, ${w.at.y.toFixed(1)}, ${w.at.z.toFixed(1)})`); }
    }
    errors.push(...validateTown(walk).errors.map((e) => `${e} (as the game lays it)`));
    // ---- nobody gets up onto a stall's counter, among the goods: not by any walk, drop or hop from the pier, and not by
    // running or walking at it from any side and jumping (a full jump from uphill carries furthest)
    const M2 = walkMap(walk), been = new Set([M2.spawn]);
    for (const i of been) for (let e = M2.from[i]; e < M2.from[i + 1]; e++) if (M2.to[e] >= 0) been.add(M2.to[e]);
    for (const Th of T.things.filter((K) => K.kind === 'stall')) {
      const base = Th.y ?? drawn(Th.x, Th.z) - 0.05, c = Math.cos(Th.yaw), s = Math.sin(Th.yaw), k = Th.k || 1;
      const on = (p) => p.y > base + 0.6 * k && Math.abs((p.x - Th.x) * c - (p.z - Th.z) * s) < 1.25 * k && Math.abs((p.x - Th.x) * s + (p.z - Th.z) * c) < 0.85 * k;
      const at = `the stall at (${Th.x.toFixed(1)}, ${Th.z.toFixed(1)})`;
      let got = [...been].some((i) => on(M2.at(i))) ? 'by walking and hopping there from the pier' : '';
      stalls++;
      for (let a = 0; a < 16 && !got; a++) for (const run of [false, true]) for (const leap of [1.4, 2.1, 2.8, 3.5]) {
        const x = Th.x + Math.cos((a / 8) * Math.PI) * 4.5, z = Th.z + Math.sin((a / 8) * Math.PI) * 4.5, y = walk.groundAt(x, z);
        if (got || y < walk.waterY || overlaps(walk, { x, y: y + 0.4, z }, ASHORE.radius, ASHORE.height - 0.4)) continue;
        const ctl = new CharacterController(walk, ASHORE), wishX = (Th.x - x) / 4.5, wishZ = (Th.z - z) / 4.5;
        ctl.teleport(x, y + 0.05, z, 0);
        hops++;
        for (let f = 0, jumped = -1; f < 120; f++) {
          const jump = jumped < 0 && Math.hypot(ctl.pos.x - Th.x, ctl.pos.z - Th.z) < leap;
          if (jump) jumped = f;
          // (in the air you let go of the stick over its middle, to come down there)
          const over = jumped >= 0 && Math.hypot(ctl.pos.x - Th.x, ctl.pos.z - Th.z) < 0.5;
          ctl.update(1 / 60, { wishX: over ? 0 : wishX, wishZ: over ? 0 : wishZ, run, jumpPressed: jump, jumpHeld: jumped >= 0 });
          if (ctl.grounded && on(ctl.pos)) { got = `${run ? 'running' : 'walking'} at it and jumping ${leap} m out`; break; }
        }
      }
      expect(!got, `${name}: you can get up onto ${at}, ${got}`);
    }
    watch(name, walk);
    // ---- up inside a building and down again: the view stays out in front of it, cut open, with no lurch (what hangs on its storeys is out of the way with them)
    if (walk.inside) {
      const MW = walkMap(walk), B = walk.way.bench, up = walks(MW, MW.spawn).path(MW.node(B.x, B.z, B.y));
      for (const aspect of [1.5, 0.46]) for (const path of up ? [up, [...up].reverse()] : []) {
        const eye = { set(x, y, z) { Object.assign(this, { x, y, z }); } }, cam = new FollowCamera({ aspect, fov: 60, position: eye, lookAt() {} }, walk);
        let was = null, worst = [0, 0], inn = 0;
        const w = walkPath(walk, path, ASHORE, { each(ctl, dt) {
          if (!was) cam.snap(ctl, ctl.yaw);
          cam.update(dt, ctl, { dx: 0, dy: 0, zoom: 0 }, true);
          const at = walk.inside.at(ctl.pos.x, ctl.pos.y, ctl.pos.z) >= 0;
          inn = at ? inn + dt : 0;
          if (was && inn > 1) { const d = Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z); if (d > worst[0]) worst = [d, ctl.pos.y]; }
          was = { x: eye.x, y: eye.y, z: eye.z };
        } });
        expect(w.ok, `${name}: with the camera on, the test walker ${w.why} on the way ${path === up ? 'up' : 'down'}`);
        expect(worst[0] < 0.6, `${name}${aspect < 1 ? ', on a phone' : ''}: inside, on the way ${path === up ? 'up' : 'down'}, the view lurches ${worst[0].toFixed(1)} m in a sixtieth of a second, at ${worst[1].toFixed(1)} m`);
      }
      expect(up, `${name}: no way up to the bench with the furniture in`);
    }
  }
  // ---- which can be walked (towns.js canWalk, read from its source): the towns in WALKABLE, each in its own sea; once the mountain
  // has woken New Saltmarsh, the camp, in place of Saltmarsh Harbor; and the port screen offers each of them, but the camp only when CAMP_BUTTON is on
  const src = source[join(SRC, 'towns.js')], can = src.match(/^    return (!!I && .*WALKABLE\.has\(I\.name\) && !!townSpec\(I\.name\)\)\)) && g\.seaWorld\.ports\.includes\(I\);$/m)?.[1], { NAMES } = await load('eruption-text.js');
  expect(can, "towns.js: canWalk isn't the line this check reads: a port with a town or the camp, and of the sea the boat is in (g.seaWorld), or a far port's number is a home port's");
  const button = src.match(/^export const CAMP_BUTTON = (true|false);$/m)?.[1], offers = src.match(/^  offers\(I\) \{ return this\.canWalk\(I\) && (.*); \}$/m)?.[1];
  expect(button && offers, "towns.js: CAMP_BUTTON or offers isn't the line this check reads");
  expect(/btnStepAshore\?\.classList\.toggle\('hidden', town \|\| !T\?\.offers\(this\.portIsland\)\)/.test(source[join(SRC, 'ui/port.js')]), 'ui/port.js: the "Step ashore" button should go by towns.offers');
  const canWalk = can ? new Function('WALKABLE', 'townSpec', `return (I) => ${can};`)(new Set(names), S.townSpec) : () => false, offered = offers ? new Function('CAMP_BUTTON', `return (I) => ${offers};`)(button === 'true') : () => false;
  const list = (W, ok) => W.islands.filter(ok).map((I) => I.name).sort().join(), open = (W = world) => list(W, canWalk), shown = (W = world) => list(W, (I) => canWalk(I) && offered(I));
  const past = names.filter((n) => far.ports.some((I) => I.name === n)).sort().join(), home = names.filter((n) => !past.split(',').includes(n)).sort(), { PEOPLE } = await load('town-people.js');
  expect(open(far) === past && shown(far) === past, `towns.js: the far towns that can be walked are ${open(far)}, not ${past}`);
  expect(open() === home.join() && shown() === open(), `towns.js: the towns that can be walked are ${open()}, not WALKABLE's`);
  expect(!names.includes(NAMES.new), `towns.js: ${NAMES.new} is no town of WALKABLE's: it is walked as the camp`);
  // (it isn't worth stepping into without them: Phase 26.4 brings the people and turns the button on, both at once)
  expect((button === 'true') === !!PEOPLE[NAMES.new], button === 'true' ? `towns.js: "Step ashore" is on at ${NAMES.new}, and nobody is there to meet` : `towns.js: ${NAMES.new} has its people, and CAMP_BUTTON is still off`);
  world.applyEruption(true, NAMES);
  const left = home.filter((n) => n !== 'Saltmarsh Harbor'), camp = world.ports.find((I) => I.camp);
  expect(open() === [...left, NAMES.new].sort().join(), `after the eruption the towns that can be walked are ${open()}`);
  expect(shown() === (button === 'true' ? open() : left.join()), `after the eruption the port screen offers "Step ashore" at ${shown()}`);
  // ---- New Saltmarsh as the game lays it (ashore/town.js), from a save with each count of the refugees' quests done: the look the
  // sea draws, a way aboard on the pier beside where you step ashore, the five places' signs, your feet on the island as it is drawn,
  // the whole tour walked, the camera out of the houses; and the towns' records in that save as they were
  const { buildCampLevel } = await load('ashore/camp-level.js'), { layoutCamp, CAMP } = await load('camp-layout.js'), { migrate } = await load('save.js'), { townStage, REFUGEE_QUESTS } = await load('eruption-rules.js'), seen = new Set();
  for (let n = 0; n <= REFUGEE_QUESTS.length; n++) {
    const towns = { 'Saltmarsh Harbor': { walked: 3, top: true, met: ['salt'] }, Northwatch: { walked: 1, top: false, met: [] } }, d = migrate({ v: 9, eruption: { stage: 'done', trip: 3, you: 30, sable: 30, quests: n }, towns: structuredClone(towns) });
    const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
    expect(d.eruption.quests === n && Object.keys(d.towns).length === 2 && Object.keys(towns).every((k) => same(d.towns[k], towns[k])), `a save with ${n} of the refugees' quests done doesn't keep them, or its towns' records`);
    world.growTown(townStage(d.eruption.quests));
    const stage = layoutCamp(camp, camp.grown | 0).stage;
    expect(stage === townStage(n), `${NAMES.new}, ${n} quests done: drawn at look ${stage}, not ${townStage(n)}`);
    if (seen.has(stage)) continue;
    seen.add(stage);
    const drawn = drawnHeight(camp), L = buildCampLevel(camp, { stage, ground: drawn }), at = `${NAMES.new}, look ${stage}`, A = L.aboard;
    expect(Math.hypot(A.x - L.spawn.x, A.z - L.spawn.z) < A.r + 1 && Math.abs(A.y - L.spawn.y) < 0.2, `${at}: the way aboard isn't on the pier beside where you step ashore`);
    for (const Q of L.places) expect(PLACE_TEXT[Q.id] && PLACE_TABS[Q.id] === Q.tab && Math.abs(L.groundAt(Q.x, Q.z) - drawn(Q.x, Q.z)) < 1e-6, `${at}: the ${Q.id} has no sign, or no pane, or is off the ground as it is drawn`);
    errors.push(...validateTown(L).errors.map((e) => `look ${stage}: ${e} (as the game lays it)`));
    watch(at, L);
  }
  expect(seen.size === CAMP.stages, `${NAMES.new}: only ${seen.size} of its ${CAMP.stages} looks were walked`);
  world.growTown(0);
  world.applyEruption(false);
  expect(open() === home.join(), 'Saltmarsh Harbor is not itself again once the eruption is undone');
  return { errors, note: `${Object.keys(PLACE_TEXT).length} places with a sign and a prompt; nobody onto any of ${stalls} stalls (${hops} jumps at them); ${names.length} town${names.length === 1 ? '' : 's'} walked in the game (${names.join(', ')}); New Saltmarsh at ${seen.size} looks, its button ${button === 'true' ? 'on' : 'off'}` };
}
