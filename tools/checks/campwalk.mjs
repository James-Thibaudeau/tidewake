// Walking New Saltmarsh (Phase 26.1): the refugees' camp as a level (ashore/camp-level.js) at each of its four looks, in the
// game's own world once the mountain has woken, on the ground as it is drawn. A town's contract, field for field, and held to a
// town's limits (ashore/town-walk.js): every place and the bench walked to from the ship and back by the real controller, a way
// back from anywhere, no fall over `safeDrop`. Then what only a camp has: each fire, bed, frame and door walked to and back, every
// trodden path from end to end, under nothing and the same at every look; nobody up on the unfinished stone or a tent; the
// townsfolk's own way about on the paths (town-people.js wayBetween); the view from the bench on both shapes of screen; and
// nobody moving house after the third look. And the clock towers' stairs at home, which the scaffolding's shares, as they were.
import { createHash } from 'node:crypto';
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

// the ways up the two clock towers as they stood before the camp's shared their stair, to the millimetre (stairPrint).
// One that is meant to move: put the print the check gives you here
const STAIRS = { 'Port Haven': 'ebc09bc365e925bb', 'Saltmarsh Harbor': '314f191bd8193f79' };

/** A way up as one short print: everything you walk on or into, its foot, bench and keepsake, to the millimetre. */
function stairPrint(way) {
  const flat = (v) => (typeof v === 'number' ? Math.round(v * 1000) + 0 : Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, flat(v[k])]) : v);
  return createHash('sha1').update(JSON.stringify(flat([way.colliders, way.foot, way.bench, way.keepsake]))).digest('hex').slice(0, 16);
}

// how near is there: to a fire, a bed, a frame (m past its own edge)
const BESIDE = 1.8;

export default async function campwalk() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), { ERUPTION, ASHORE } = await load('config.js'), { drawnHeight } = await load('island-forms.js'), { validateCamp, groundUnder, lotFloor, doorSteps, CAMP } = await load('camp-layout.js'), { lotPoint } = await load('town-layout.js');
  const { buildCampLevel, overPaths } = await load('ashore/camp-level.js'), { buildTownLevel, surfaceAt, PLACE_TABS } = await load('ashore/town-level.js'), { validateTown, walkMap, walks, walkPath } = await load('ashore/town-walk.js');
  const { TOPS, sitOut } = await load('town-tops.js'), P = await load('town-people.js');

  // ---- the clock towers at home, before anything moves
  let town = null;
  for (const [name, print] of Object.entries(STAIRS)) {
    const I = world.ports.find((Q) => Q.name === name), L = buildTownLevel(I, { ground: drawnHeight(I) }), now = stairPrint(L.way);
    town ||= L;
    expect(now === print, `${name}: the way up its clock tower has moved (its print is ${now}, not ${print})`);
  }

  world.applyEruption(true);
  const I = world.islands[ERUPTION.to], ground = drawnHeight(I), ship = { x: I.dock.x - I.x, z: I.dock.z - I.z }, looks = [], notes = [];
  const spotsOf = (L) => JSON.stringify(L.places.map((Q) => [Q.id, Q.x, Q.y, Q.z, Q.yaw])), view = TOPS[I.name] ? I.name : 'Port Haven';   // (a tower to look out from, until the camp has a view of its own)
  for (let stage = 0; stage < CAMP.stages; stage++) {
    const L = buildCampLevel(I, { stage, ground }), C = L.town.layout, at = `New Saltmarsh, look ${stage}`, say = (m) => errors.push(`${at}: ${m}`);
    looks.push(L);
    // ---- the contract: whatever a town's level says, this one does (of the town's own layout, what the level's readers ask of any town)
    for (const [what, a, b, but] of [['level', town, L, ['sable', 'inside']], ['way', town.way, L.way, []], ['town', { port: 1, at: 1, centre: 1, lots: 1, things: 1, paving: 1, pier: 1, feature: 1, cottage: 1 }, L.town, []]]) {
      const gone = Object.keys(a).filter((k) => !(k in b) && !but.includes(k) && a[k] !== undefined);
      if (gone.length) say(`its ${what} has no ${gone.join(', ')}, which a town's has`);
    }
    const ids = L.places.map((Q) => Q.id).sort().join();
    if (ids !== 'board,chandler,paint,shipwright,tailor' || L.places.some((Q) => Q.tab !== PLACE_TABS[Q.id])) say(`its places are ${ids}`);
    if (new Set(L.places.map((Q) => Q.lot)).size !== 5) say('two places share a door');
    const again = buildCampLevel(I, { stage, ground });
    if (JSON.stringify([again.colliders, again.places, again.way]) !== JSON.stringify([L.colliders, L.places, L.way])) say('it is not the same level twice');
    // ---- the paths, under nothing
    errors.push(...validateCamp(C));
    for (const id of new Set(overPaths(L).map((e) => `${e.path}' at (${e.x.toFixed(1)}, ${e.z.toFixed(1)}), ${e.tag}`))) say(`something stands on the path '${id}`);
    // ---- a town's limits: every place, the bench, and back
    const v = validateTown(L);
    errors.push(...v.errors.map((e) => `look ${stage}: ${e}`));
    // ---- everything else there is to walk up to
    const M = walkMap(L), from = walks(M, M.spawn), there = (n) => { const out = from.path(n); return out && walkPath(L, [...out, ...[...out].reverse().slice(1)], ASHORE, { run: true }); };
    const beside = (Q, r) => { let best = -1; for (let n = 0; n < M.size; n++) { const p = M.at(n), d = Math.hypot(p.x - Q.x, p.z - Q.z); if (d < r && Math.abs(p.y - ground(p.x, p.z)) < 0.05 && from.cost[n] < (best < 0 ? Infinity : from.cost[best])) best = n; } return best; };
    const doors = C.lots.filter((Q) => Q.state === 'house').length;
    const seek = [...C.fires.map((Q, i) => [`fire ${i}`, beside(Q, 1.2 + BESIDE)]), ...C.beds.map((Q, i) => [`garden bed ${i}`, beside(Q, Q.hd + BESIDE)]), ...C.tents.map((Q, i) => [`tent ${i}`, beside(Q, Q.hd + BESIDE)]), ...C.lots.filter((Q) => Q.state === 'frame').map((Q) => [`frame ${Q.n}`, beside(Q, Q.hd + BESIDE)])];
    for (const [what, n] of seek) { const w = n >= 0 && there(n); if (!w?.ok) say(`${what} can't be walked to from the ship and back${w ? ` (${w.why})` : ''}`); }
    // (a house's door is up its steps: to the foot of them, then up the middle of each to the landing at the door)
    for (const Q of C.lots.filter((q) => q.state === 'house')) {
      const fl = lotFloor(groundUnder({ h: ground }, Q)), S = doorSteps(Q, fl, ground, Q.hand), on = (lx, lz, y) => { const [x, z] = lotPoint(Q, lx, lz); return { x, z, y: y ?? ground(x, z) }; };
      const end = S[S.length - 1], foot = on(end.lx + Q.hand * 0.7, end.lz), n = M.node(foot.x, foot.z, foot.y), out = n >= 0 && from.path(n);
      const way = out && [...out, foot, ...[...S].reverse().map((T) => on(T.lx, T.lz, fl + T.top))], w = way && walkPath(L, [...way, ...[...way].reverse().slice(1)], ASHORE, { run: true });
      if (!w?.ok) say(`the door of house ${Q.n} can't be walked to from the ship and back${w ? ` (${w.why})` : ''}`);
      if (S.some((T) => !L.steps.some((k) => Math.abs(k.c[1] + k.h[1] - fl - T.top) < 1e-6))) say(`the steps to the door of house ${Q.n} are not the level's`);
    }
    // ---- every path, end to end and back
    for (const R of L.town.paving) {
      const pts = R.pts.map((p) => ({ x: p.x, z: p.z, y: surfaceAt(L, p.x, p.z, ground(p.x, p.z) + 0.3) })), w = walkPath(L, [...pts, ...[...pts].reverse().slice(1)], ASHORE, { run: true });
      if (!w.ok) say(`the path '${R.id}' can't be walked (${w.why} at (${w.at.x.toFixed(1)}, ${w.at.z.toFixed(1)}))`);
      if (pts.slice(1, -1).some((p) => L.paveAt(p.x, p.z) !== 'path')) say(`the path '${R.id}' is not paving all along`);
    }
    // ---- however you jump, never up on the bare stone, a roof or a tent
    const been = new Set([M.spawn]), T = C.tower, up = [];
    for (const i of been) for (let e = M.from[i]; e < M.from[i + 1]; e++) if (M.to[e] >= 0) been.add(M.to[e]);
    for (const n of been) {
      const p = M.at(n), over = (Q, grow = 0) => { const dx = p.x - Q.x, dz = p.z - Q.z, c = Math.cos(Q.yaw), s = Math.sin(Q.yaw); return Math.abs(dx * c - dz * s) < Q.hw + grow && Math.abs(dx * s + dz * c) < Q.hd + grow; };
      if (T.height && over(T)) up.push('the tower\'s stone');
      else if (C.tents.some((Q) => over(Q) && p.y > ground(p.x, p.z) + 0.6)) up.push('a tent');
      else if (C.lots.some((Q) => over(Q))) up.push('a house or a frame');
    }
    for (const what of new Set(up)) say(`you can get up onto ${what}`);
    // ---- the townsfolk: on the paths, off every place's spot, the pier's half of the camp and the far fire's (past the narrow by the
    //      water, which is for you alone), and somewhere at each place for its keeper to stand
    const ends = Object.fromEntries(L.town.paving.map((R) => [R.id, R.pts[R.pts.length - 1]])), clear = (x, z) => [...L.places, L.way.foot, L.spawn].every((Q) => Math.hypot(Q.x - x, Q.z - z) > P.BODY.spot + 0.25);
    for (const [a, list] of [[C.frame.at(0, 11), ['up', 'beach', 'behind', 'west', 'hill', 'row']], [C.fires[2] && C.frame.at(85, 21.4), ['point', 'beds', 'lowBeds']]]) for (const id of list) {
      const E = ends[id] && P.roomNear(L, ends[id].x, ends[id].z, (x, z) => L.paveAt(x, z) && clear(x, z), 3, 0.45);
      if (!a || !E || !P.wayBetween(L, a, E, clear)) say(`the townsfolk have no way over the paths to the end of '${id}'`);
    }
    for (const Q of L.places) if (!P.keeperSpot(L, Q)) say(`nowhere for whoever keeps the ${Q.id} to stand`);
    // ---- the bench: up to it, and what it shows
    for (const tall of [false, true]) errors.push(...sitOut(L, view, { ship, tall }).map((e) => `look ${stage}: ${e}`));
    const B = L.way.bench, stands = surfaceAt(L, B.x, B.z, B.y + 0.3);
    if (Math.abs(stands - B.y) > 0.02) say(`the bench's spot is ${(B.y - stands).toFixed(2)} m off what is under it`);
    if (stage && B.y < (stage > 1 ? looks[1].way.bench.y + 5 : looks[0].way.bench.y + 5)) say('the bench is no higher than it was a look ago');
    if (C.fires.length !== 3) say(`${C.fires.length} fires, not 3`);
    if (L.steps.length ? !doors : doors) say(`${L.steps.length} steps for ${doors} houses`);
    const n = M.node(B.x, B.z, B.y), out = n >= 0 && from.path(n);
    notes.push(out ? Math.round(2 * out.slice(1).reduce((m, p, i) => m + Math.hypot(p.x - out[i].x, p.z - out[i].z), 0)) : '?');
  }
  // ---- from look to look: the paths stay, the board stays, and once there are houses nobody moves again
  const paths = looks.map((L) => JSON.stringify(L.town.paving)), board = looks.map((L) => JSON.stringify(L.places.find((Q) => Q.id === 'board')));
  expect(new Set(paths).size === 1, 'New Saltmarsh: its paths are not the same at every look');
  expect(new Set(board.map((b) => JSON.stringify([JSON.parse(b).x, JSON.parse(b).z]))).size === 1, 'New Saltmarsh: the board moves between looks');
  expect(spotsOf(looks[2]) === spotsOf(looks[3]) && spotsOf(looks[1]) !== spotsOf(looks[2]), 'New Saltmarsh: the places should move into the houses at look 2, and stay there at look 3');
  const steps = looks.map((L) => new Set(L.steps.map((k) => JSON.stringify(k))));
  expect([...steps[2]].every((k) => steps[3].has(k)), "New Saltmarsh: the steps to a house's door are not where they were a look ago");
  return { errors, note: `New Saltmarsh walked at all ${looks.length} looks by the real controller, pier to bench and back ${notes.join(', ')} m` };
}
