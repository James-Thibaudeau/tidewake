// Festival nights on paper (Phase 28.1: festival-rules.js, festival-lay.js). The calendar: 400 days hour by hour, with crossings to
// the far sea and home, every seventh day from dawn to dawn and no other hour, the same after a reload and past midnight; which towns
// have one at every stage of the mountain; no favour that needs the dark asked by day; the record, for junk and for old saves; the
// favours as docs/festival-text.md has them. And in every town that can be walked, at both ends of what Rowanmouth's house can be, and at
// each look of New Saltmarsh: the ring (on boards in the camp, whose beach is level nowhere), the string over it, the stalls, the strings, what is lost and the dash all placed and held to festival-lay.js's own
// limits, twice the same, the level left as it was; the townsfolk still stood and their walks still walked, whoever is visiting; every
// place and the bench walked to and back by the real controller, nobody stuck, nothing climbed; the camera clear at both stalls and
// round the ring; every favour done by the test walker from the pier and back at a walk, going the longest way about it, inside half a
// night, everybody in it living there and out; the dash run; and what it all costs to draw, against what the plan says it may.
import { join } from 'node:path';
import { ROOT, SRC, load, source } from './lib/source.mjs';
import { readFileSync } from '../check-runner.mjs';
import { realWorld } from './lib/world.mjs';
import { eyes } from './lib/camera.mjs';
import { CAMP_SEA, walkableNames, walkedTowns } from './lib/towns.mjs';

export const parts = 4;
/** What the budget on foot becomes with a festival in it (docs/feature-plan.md, "What Phase 28 needs from it"; NEAR_BUDGET itself is 27.4's to raise). */
const PLANNED = { calls: 20, triangles: 75000, low: { calls: 16, triangles: 42000 } };
const CAMP = 'New Saltmarsh';

export default async function festival(_, part) {
  const errors = [], tally = {}, expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), R = await load('festival-rules.js'), { ERUPTION } = await load('config.js');
  if (part.first) await calendar(expect, world, R);
  const jobs = [...(await walkedTowns(world)).map((T) => ({ ...T })), ...[0, 1, 2, 3].map((stage) => ({ name: CAMP, label: `${CAMP}, look ${stage}`, stage }))];
  const look = await eyes();
  for (const J of jobs) if (part.mine()) {
    if (J.name === CAMP) { world.applyEruption(true); J.I = world.islands[ERUPTION.to]; }
    tally[J.label] = await town(J, { errors, expect, world, R, look });
    if (J.name === CAMP) world.applyEruption(false);
  }
  return { errors, tally: [tally] };
}
export function finish(tally) {
  const all = Object.assign({}, ...tally), of = (k) => Object.values(all).map((T) => T[k]).filter(Number.isFinite), most = (k) => Math.max(...of(k));
  const dance = Object.entries(all).sort((a, b) => a[1].all - b[1].all)[0], long = Object.entries(all).sort((a, b) => b[1].longest - a[1].longest)[0];
  return { errors: [], note: `400 days; ${of('cost').length} towns and looks laid: a festival is ${Math.min(...of('cost'))}-${most('cost')} triangles more (Low ${Math.min(...of('low'))}-${most('low')}), ${most('total')} on foot at most (Low ${most('totalLow')}); the longest favour ${Math.round(long[1].longest)} s of ${Math.round(long[1].half)} (${long[0]}), the dash ${Math.min(...of('dash')).toFixed(0)}-${most('dash').toFixed(0)} s at a run; fewest to dance ${dance[1].all}, the keepers among them (${dance[0]})` };
}

// ------------------------------------------------------------------ the calendar and the record
async function calendar(expect, world, R) {
  const { FESTIVAL } = await load('config.js'), { crossingEnds } = await load('far-rules.js'), { migrate } = await load('save.js'), { STAGES } = await load('eruption-rules.js'), { PEOPLE } = await load('town-people.js');
  // ---- 400 days, a third of an hour at a time, over to the far sea and home again every so often
  let day = 1, dayT = 0.3, far = false, last = null, trips = 0;
  const seen = new Map(), paid = new Map(), fests = {};
  const STEP = 1 / 72, dawn = 5.75 / 24, dusk = 18.25 / 24;
  for (let n = 0; day <= 400; n++) {
    const at = `day ${day}, ${(dayT * 24).toFixed(1)} h`, whole = Math.floor(day + dayT - dawn + 1e-9), on = whole > 0 && whole % 7 === 0 ? whole : null;   // (told another way: days counted from dawn)
    const got = R.festivalOn(day, dayT), dark = dayT >= dusk || dayT < dawn, phase = R.phaseOf(day, dayT), hour = R.sinceDawn(day, dayT);
    expect(got === on, `festival-rules.js: ${at} says ${got}, not ${on}`);
    expect(phase === (on === null ? null : dark ? 'dark' : 'day'), `festival-rules.js: ${at} is ${phase}`);
    expect((hour === null) === (on === null) && (hour === null || (hour >= 0 && hour < 24 && (hour >= R.DUSK_HOUR - 1e-6) === dark)), `festival-rules.js: ${at} is ${hour} h in`);
    if (last && last.on !== null && last.on === on) expect(hour > last.hour, `festival-rules.js: the festival's hours go back at ${at}`);
    // (the count: the first day from now whose dawn begins one)
    let left = 0;
    if (on === null) while ((day + left) % 7) left++;
    expect(R.daysTo(day, dayT) === left, `festival-rules.js: ${at} counts ${R.daysTo(day, dayT)} days, not ${left}`);
    expect(R.newsOf(day, dayT) === (on === null && left <= 2), `festival-rules.js: ${at}: the harbor's talk of it is wrong`);
    // ---- a reload: the same answer from what is saved, and nothing done twice
    const kept = migrate(JSON.parse(JSON.stringify({ v: 9, day, dayT })));
    expect(R.festivalOn(kept.day, kept.dayT) === on, `festival-rules.js: a reload at ${at} changes the festival`);
    if (on !== null) {
      seen.set(on, (seen.get(on) || 0) + 1);
      for (const port of Object.keys(R.FAVOURS)) {
        const now = R.festivalAt(port, { day, dayT, eruption: { stage: 'done', quests: 5 } });
        if (port === R.SALTMARSH.old) { expect(now === null, `${port} has a festival after its mountain`); continue; }
        expect(now?.night === on && now.phase === phase && now.games.length === 2, `${port} has no festival at ${at}`);
        for (const F of now?.favours || []) expect(!(F.after === 'dark' && !dark), `${port}: ${F.id} is asked at ${at}, by daylight`);
        // (every favour done as soon as it is asked, again and again, the record saved and loaded in between)
        const fest = R.normalizeFest(JSON.parse(JSON.stringify(R.atFestival(fests[port] || R.blankFest(), on))), port);
        for (const F of now?.favours || []) if (!fest.did.includes(F.id)) { fest.did.push(F.id); paid.set(`${port} ${on}`, (paid.get(`${port} ${on}`) || 0) + 1); }
        if (R.earnsLight(port, fest.did)) fest.light = true;
        fests[port] = fest;
      }
    }
    last = { on, hour };
    dayT += STEP;
    if (dayT >= 1) { dayT -= 1; day++; }
    if (n % 1700 === 1699) { far = !far; trips++; ({ day, dayT } = crossingEnds(far ? 'far' : 'home', day, dayT)); }
  }
  const nights = [...seen.keys()];
  expect(trips > 10 && nights.length > 40 && nights.every((d) => d % 7 === 0), `festival-rules.js: ${nights.length} festivals in 400 days, with ${trips} crossings`);
  expect([...seen.values()].filter((n) => n === 72).length > nights.length * 0.6 && Math.max(...seen.values()) <= 73, 'festival-rules.js: a festival is not a day long');
  for (const [k, n] of paid) expect(n <= FESTIVAL.favours, `${k}: ${n} favours paid at one festival`);
  expect([...paid.values()].filter((n) => n === 2).length > 400, 'festival-rules.js: hardly a festival has both its favours done');
  expect(Object.entries(fests).every(([, f]) => f.light), 'festival-rules.js: a town whose favours were all done keeps its lantern');

  // ---- who has one: the nine at home, and New Saltmarsh in Saltmarsh's place; neither while its people flee
  const { old, new: camp } = R.SALTMARSH, home = world.ports.map((I) => I.name), walked = [...(walkableNames() || []), CAMP];
  expect(camp === CAMP && walked.length === 13 && walked.every((n) => R.FAVOURS[n]) && Object.keys(R.FAVOURS).every((n) => walked.includes(n)), 'festival-rules.js: FAVOURS is not every town that can be walked, and only those');
  for (const stage of STAGES) {
    const has = walked.filter((n) => R.hasFestival(n, stage)), flee = stage === 'run';
    expect(has.length === (flee ? 11 : 12) && R.hasFestival(old, stage) === !['run', 'done'].includes(stage) && R.hasFestival(camp, stage) === (stage === 'done'), `festival-rules.js: with the mountain at ${stage}, ${has.length} towns have a festival`);
  }
  expect(home.includes(old) && !R.hasFestival('Nowhere', 'done') && R.festivalAt(old, { day: 7, dayT: 0.5 })?.phase === 'day' && R.festivalAt(camp, { day: 7, dayT: 0.5 }) === null, 'festival-rules.js: a new game has its festivals in the wrong Saltmarsh');

  // ---- the favours: two a town, of a shape there is, by people who live there; and as the words have them
  const doc = readFileSync(join(ROOT, 'docs', 'festival-text.md'), 'utf8').split(/^## /m).find((s) => s.startsWith('5. ')), rows = [...doc.matchAll(/^\| \d+ \| ([^,|]+), [^|]+ \| (carry|round|find|go) \|/gm)].map((m) => `${m[1]} ${m[2]}`);
  expect(rows.length === 26 && JSON.stringify([...rows].sort()) === JSON.stringify(Object.entries(R.FAVOURS).flatMap(([port, L]) => L.map((F) => `${port} ${F.shape}`)).sort()), 'festival-rules.js: FAVOURS is not what docs/festival-text.md has');
  for (const [port, list] of Object.entries(R.FAVOURS)) {
    const folk = new Set(PEOPLE[port].folk.map((F) => F.id)), lives = (id) => folk.has(id) || (id === 'grandma' && port === world.home.name) || (typeof id === 'object' && id.keeper in PEOPLE[port].keepers);
    expect(list.length === FESTIVAL.favours && new Set(list.map((F) => F.id)).size === 2, `${port} has not two favours`);
    for (const F of list) {
      expect(R.SHAPES.includes(F.shape) && lives(F.who) && (F.shape !== 'carry' || (lives(F.to) && F.to !== F.who)) && (F.shape !== 'go' || !!F.at) && (F.shape === 'carry' || F.shape === 'go' || F.n >= 1), `${port}: ${F.id} is asked by, or meant for, nobody who lives there`);
      expect(R.favoursAt(port, 'dark', 5).includes(F) && !R.favoursAt(port, null, 5).length, `${port}: ${F.id} is not asked after dark`);
    }
    expect(R.gamesOf(port).length === 2 && R.gamesOf(port).every((g) => R.GAMES[g]) && R.gamesOf(port)[0] === 'dash', `${port} has not the dash and one other game`);
  }
  expect(R.favoursAt(CAMP, 'day', 1).length === 1 && R.favoursAt(CAMP, 'day', 2).length === 2 && !R.earnsLight(CAMP, ['bowls']), `${CAMP}: its second favour should wait for the beds, and its lantern with it`);
  expect(R.favoursAt('Lanternfall', 'day').length === 1 && R.favoursAt('Lanternfall', 'dark').length === 2, 'Lanternfall: its lanterns should only be pinched out after dark');
  for (const towns of [home, ['Rowanmouth', 'Warmwell', 'Lionhead']]) for (const g of ['toss', 'cups']) expect(towns.some((n) => R.gamesOf(n).includes(g)), `festival-rules.js: nowhere to play ${g} in one of the seas`);

  // ---- the record: none in an old save, junk mended, a festival's own things gone at the next and the rest kept
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), full = { night: 14, did: ['clock', 'plate'], won: ['dash'], light: true, dash: 41.5 };
  expect(same(R.normalizeFest(undefined, 'Port Haven'), R.blankFest()) && same(R.normalizeFestival(null), R.blankFestival()), 'festival-rules.js: an old save should have nothing of a festival');
  expect(same(R.normalizeFest(full, 'Port Haven'), full), 'festival-rules.js: a town\'s record is not kept as it was');
  expect(same(R.normalizeFest({ night: 15, did: ['clock'], won: 'x', light: 1, dash: -2, more: 1 }, 'Port Haven'), R.blankFest()) && same(R.normalizeFest({ night: 7, did: ['clock', 'clock', 'salt'], won: ['cups'] }, 'Port Haven'), { ...R.blankFest(), night: 7, did: ['clock'] }), 'festival-rules.js: a record of junk is mended wrongly');
  expect(R.atFestival(full, 14) === full && same(R.atFestival(full, 21), { ...full, night: 21, did: [], won: [] }), 'festival-rules.js: the next festival should begin with nothing done, and the lantern kept');
  expect(same(R.normalizeFestival({ games: ['cups', 'x', 'cups'], fireworks: true }), { games: ['cups'], fireworks: true }), 'festival-rules.js: the record of them all is mended wrongly');
  const lit = (names) => Object.fromEntries(names.map((n) => [n, { walked: 1, fest: { ...R.blankFest(), light: true } }]));
  expect(same(R.lightsOf(lit([...home, CAMP, 'far:0', 'far:7', 'far:21'])), { home: 9, far: 3 }) && same(R.lightsOf(lit([CAMP])), { home: 1, far: 0 }) && same(R.lightsOf({ Windrest: { walked: 2 } }), { home: 0, far: 0 }), 'festival-rules.js: there should be nine lanterns at home and three past the edge');
  for (const f of ['festival-rules.js', 'festival-lay.js']) expect(!/\brng\(|Math\.random|from 'three'|\bdocument\b|\bwindow\./.test(source[join(SRC, f)].replace(/^\s*(\/\/|\/?\*).*$/gm, '')), `${f}: draws dice, or touches the page`);
}

// ------------------------------------------------------------------ a town
async function town({ name, label, I, far, stage }, { errors, expect, world, R, look }) {
  const F = await load('festival-lay.js'), P = await load('town-people.js'), N = await load('town-near.js'), { FESTIVAL, DAY_LENGTH, ASHORE } = await load('config.js'), { CROWD } = await load('ashore/town-crowd.js'), { validateTown, walkMap, walks, walkPath } = await load('ashore/town-walk.js');
  const camp = stage != null, bad = (m) => errors.push(`${label}: ${m}`), { G, L, kit, cost } = await laid(I, stage), cords = kit.near.cords, about = {};

  // ---- laid twice, the same; the level and the people as they were
  const was = JSON.stringify([G.places, L.places, L.colliders.length, L.way.bench]), X = F.layFestival(L, name, cords), alone = P.placePeople(L, name, []);
  expect(JSON.stringify(F.layFestival(L, name, cords)) === JSON.stringify(X), `${label}: its festival is not laid the same twice`);
  expect(JSON.stringify([G.places, L.places, L.colliders.length, L.way.bench]) === was, `${label}: laying its festival changed the level`);
  errors.push(...F.validateFestival(L, X, alone.people).map((e) => `${label}: ${e.replace(`${name}: `, '')}`));
  if (!X.ring || !X.dash || !X.over) return about;
  const { batch } = await load('town-shapes.js'), rope = batch();
  N.hangWashing(rope, [{ a: [0, 3, 0], b: [5, 3, 0], sag: 0.35, cloths: [] }], () => null);
  expect(rope.triangles === F.CORD, `festival-lay.js: a cord is ${rope.triangles} triangles, not the ${F.CORD} counted`);
  expect(X.strings.length + 1 === Math.min(cords.length + 1, F.LAY.string.most) && (X.dark !== null) === (cords.length >= F.LAY.string.most), `${label}: ${X.strings.length} of its ${cords.length} lanes are lit`);
  // (and the rules bite: each thing put where it shouldn't be is said)
  if (I === world.home) {
    const board = L.places.find((Q) => Q.id === 'board'), someone = alone.people.find((Q) => !Q.route && Q.kind === 'folk'), [A, B] = X.stalls, low = (p) => ({ ...p, y: p.y - 1.5 });
    const wrong = { 'a ring at the quest board': { ring: { ...X.ring, x: board.x, z: board.z } }, 'a ring on a slope': { ring: { ...X.ring, ...L.town.at(0, 50) } }, 'a stall on somebody': { stalls: [{ ...A, x: someone.x, z: someone.z }, B] }, 'two stalls in one': { stalls: [A, { ...A, game: B.game }] },
      'the dash twice': { stalls: [A, { ...B, game: A.game }] }, 'a string at head height': { strings: [X.strings[0].map(low)] }, 'a string beside the dance': { over: { ...X.over, lanterns: X.over.lanterns.map((p) => ({ ...p, x: p.x + 2, z: p.z + 2 })) } }, 'a pole in the ring': { over: { ...X.over, a: { ...X.over.a, x: X.ring.x, z: X.ring.z } } }, 'a pole on somebody': { over: { ...X.over, a: { ...X.over.a, x: someone.x, z: someone.z, y: someone.y } } }, 'nine strings': { strings: [...X.strings, X.strings[0]] },
      'a lantern short': { dash: { ...X.dash, lanterns: X.dash.lanterns.slice(1) } }, 'a lantern in the ring': { dash: { ...X.dash, lanterns: [{ ...X.ring.spots[0] }, ...X.dash.lanterns.slice(1)] } }, 'a lantern off the ground': { dash: { ...X.dash, lanterns: X.dash.lanterns.map((p, i) => (i ? p : low(p))) } } };
    for (const [what, W1] of Object.entries(wrong)) { const Y = { ...X, ...W1 }; Y.solids = [...Y.stalls.flatMap(F.stallSolids), ...F.poleSolids(Y.over)]; expect(F.validateFestival(L, Y, alone.people).length, `festival-lay.js: nothing is said of ${what}`); }
  }
  // (a share of the house paid while a festival is on moves nothing of it)
  if (I.house !== undefined) { const O = await laid({ ...I, house: I.house ? 0 : 3 }); expect(JSON.stringify(F.layFestival(O.L, name, O.kit.near.cords)) === JSON.stringify(X), `${label}: its festival moves as the house is mended`); }

  if (camp) {
    const B = X.floor, wrong = { 'no boards': { floor: null }, 'the beach through the boards': { floor: { ...B, top: B.top - 0.3 } }, 'boards too high to step onto': { floor: { ...B, top: B.top + 0.4 } } };
    for (const [what, W1] of Object.entries(wrong)) { const Y = { ...X, ...W1 }; Y.solids = [...Y.stalls.flatMap(F.stallSolids), ...F.poleSolids(Y.over), ...F.floorSolids(Y.floor)]; expect(F.validateFestival(L, Y, alone.people).length, `festival-lay.js: nothing is said of ${what}`); }
  }

  // ---- the town with it in: everybody still has room and a way, whoever is visiting, and stands where they did
  const W = F.walkFestival(L, X), { ROSTER } = await load('castaways.js'), { CREW } = await load('crew-rules.js'), everyone = { next: 60, aboard: null, saved: 60 };
  const own = { crew: P.crewHome(world, I, Object.fromEntries(CREW.map((C) => [C.id, 'done']))), castaways: P.castawaysHome(name, everyone), grandma: I === world.home, sable: true };
  let people = null;
  for (const [what, guests] of [['alone', { grandma: own.grandma }], ['with everybody home and Sable in', own], ['with a street full of guests', { ...own, castaways: ROSTER.filter((K) => K.profile), crew: CREW }]]) {
    const got = P.placePeople(W, name, P.guestsAt(guests));
    errors.push(...[...got.errors, ...P.validatePeople(W, name, got.people)].map((e) => `${label}: ${e} (at its festival, ${what})`));
    // (whoever has a favour to ask, or one done for them, is always out; a street holds only so many, and more than live anywhere stand where they can)
    for (const K of R.FAVOURS[name]) for (const id of [K.who, typeof K.to === 'object' ? K.to.keeper : K.to]) if (id && what !== 'with a street full of guests' && !got.people.some((Q) => Q.id === id)) bad(`the ${id} of ${K.id} is not out (${what})`);
    if (what !== 'with a street full of guests') for (const Q of got.people) {
      if (X.stalls.some((S) => [S.stand, S.keep].some((K) => Math.hypot(K.x - Q.x, K.z - Q.z) < P.BODY.r * 2 && !Q.route))) bad(`the ${Q.id} stands at a stall (${what})`);
      if (!Q.route && Math.hypot(Q.x - X.ring.x, Q.z - X.ring.z) < F.LAY.ring.r + P.BODY.r * 2) bad(`the ${Q.id} stands in the ring (${what})`);
    }
    if (what === 'alone') people = got.people;
  }
  for (const Q of alone.people) { const K = people.find((B) => B.id === Q.id); if (!Q.route && !(K && Math.hypot(K.x - Q.x, K.z - Q.z) < 0.01)) bad(`the ${Q.id} stands somewhere else at its festival`); }
  // (who is free to dance, with whoever a favour is about and two at the stalls left out, and nobody from a wall, a roof or a pool: of the
  // townsfolk alone, and with the places' keepers, who are out at every hour, among them)
  const busy = new Set(R.FAVOURS[name].flatMap((K) => [K.who, K.to?.keeper || K.to]).filter(Boolean)), free = (kinds) => people.filter((Q) => kinds.includes(Q.kind) && !Q.perch && !busy.has(Q.id)).length - 2;
  about.free = free(['folk']); about.all = free(['folk', 'keeper']);
  expect(about.all >= F.LAY.ring.dance, `${label}: only ${about.all} to dance, its keepers among them, not ${F.LAY.ring.dance}`);
  for (const id of X.ring.crossed) expect(!busy.has(id), `${label}: the ${id}, who has a favour on, walks through the ring`);

  // ---- walked with it all in: the places, the bench, a way back from anywhere, nothing climbed
  const V = validateTown(W);
  errors.push(...V.errors.map((e) => `${label}: with its festival in: ${e}`));
  const M = walkMap(W), from = walks(M, M.spawn);
  for (const S of X.stalls) for (let n = 0; n < M.size; n++) { const a = M.at(n); if (a.y > S.y + 0.4 && a.y < S.y + 9 && Math.hypot(a.x - S.x, a.z - S.z) < 1) { bad(`you can stand on the ${S.game}'s stall`); break; } }

  // ---- the camera at a stall, by the ring and in it, whichever way you turn
  const T0 = X.ring, spots = [...X.stalls.map((S) => [`the ${S.game}'s stall`, S.stand]), ['the ring', { ...T0, yaw: 0 }], ...T0.watch.filter((_, i, l) => i % Math.ceil(l.length / 3) === 0).map((p) => [`the edge of the dance (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`, p])];
  for (const aspect of [1.5, 0.46]) for (const [at, Q] of spots) for (let k = 0; k < 8; k++) {
    const C = look(W, Q, k, aspect), how = `at ${at}, turned ${k * 45}°${aspect < 1 ? ', on a phone' : ''}`;
    if (C.back) bad(`the camera is ${C.far.toFixed(2)} m from you ${how}, and looks into your back`);
    if (C.inside) bad(`the camera looks out from inside something ${how}`);
    if (C.turns >= 2) bad(`the camera won't hold still ${how}: in and out ${C.turns} times in a second`);
  }

  // ---- every favour, on foot from the pier and back, by whoever dawdles: at a walk, the farthest of everybody first, and whoever is on
  // a walk at the far end of it. `stand`: where you'd be to speak to them or pick it up: on ground you can walk to, near enough and on their level
  const half = ((1 - FESTIVAL.dusk + FESTIVAL.dawn) * DAY_LENGTH) / FESTIVAL.pace / 2, reachOf = (Q) => (Q.fixed ? [CROWD.hail, 5] : [CROWD.talk, 1.8]);
  const near = (p, [r, up]) => { let best = -1, bc = Infinity; for (let n = 0; n < M.size; n++) { const a = M.at(n), d = Math.hypot(a.x - p.x, a.z - p.z); if (d < r - 0.3 && Math.abs(a.y - p.y) < up - 0.1 && from.cost[n] + d < bc) { bc = from.cost[n] + d; best = n; } } return best; };
  const far1 = (list) => list.map((n) => [n, n < 0 ? Infinity : from.cost[n]]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
  // (where somebody may be met: all along their walk, by day and after dark)
  const met = (Q, dark) => { const S = dark ? Q.window || Q.eve || Q : Q; return far1((Q.route || [S]).map((p) => near({ ...p, y: Q.route ? L.groundAt(p.x, p.z) : S.y }, reachOf(Q)))); };
  const item = (p) => near(p, [F.LAY.dash.reach, 0.6]);
  // (on and off the pier by its foot, not across the corner of the quay, over the water)
  const root = L.town.at(0, camp ? 10 : 4), foot = M.node(root.x, root.z, L.groundAt(root.x, root.z));
  expect(foot >= 0, `${label}: nowhere to stand at the foot of the pier`);
  about.half = half; about.longest = 0;
  for (const K of R.FAVOURS[name]) for (const dark of K.after === 'dark' ? [true] : [false, true]) {
    if (camp && !R.favoursAt(name, dark ? 'dark' : 'day', [0, 2, 3, 5][stage]).includes(K)) continue;
    const by = (id) => people.find((Q) => Q.id === (typeof id === 'object' ? id.keeper : id)), A = by(K.who), when = `${K.id}${dark ? ', after dark' : ''}`;
    if (!A || (K.shape === 'carry' && !by(K.to))) continue;   // (said above)
    let stops;
    if (K.shape === 'carry') stops = [met(by(K.to), dark)];
    else if (K.shape === 'round' && !K.doors) {
      const all = people.filter((Q) => Q !== A && !Q.body && Q.kind !== 'grandma').map((Q) => met(Q, dark)).filter((n) => n >= 0 && from.cost[n] < Infinity).sort((a, b) => from.cost[b] - from.cost[a]);
      expect(all.length >= K.n + 3, `${label}: only ${all.length} people to take ${when} to`);
      stops = [all[0], all[all.length - 1], all[1]];
    } else stops = (X.lost[K.id] || X.spots[K.id] || []).map(item);
    if (K.at === 'pierEnd') stops = [foot, ...stops, foot];
    const tour = [M.spawn, foot, met(A, dark), ...stops, met(A, dark), foot, M.spawn];
    if (tour.some((n) => n < 0 || from.cost[n] === Infinity)) { bad(`${when}: can't be walked from the pier (stop ${tour.findIndex((n) => n < 0 || from.cost[n] === Infinity)})`); continue; }
    const path = [M.at(M.spawn)];
    for (let i = 1; i < tour.length; i++) path.push(...(walks(M, tour[i - 1]).path(tour[i]) || []).slice(1));
    const w = walkPath({ ...W, movers: P.bodiesOf(people) }, path, ASHORE);
    if (!w.ok) bad(`${when}: the test walker ${w.why} at (${w.at.x.toFixed(1)}, ${w.at.y.toFixed(1)}, ${w.at.z.toFixed(1)})`);
    else { about.longest = Math.max(about.longest, w.time); expect(w.time < half, `${label}: ${when} takes ${Math.round(w.time)} s at a walk, over half a night (${Math.round(half)} s)`); }
  }

  // ---- into the dance and out of it again, onto the boards where there are some, without a jump
  const mid = M.node(X.ring.x, X.ring.z, X.ring.y);
  if (mid < 0 || Math.abs(M.at(mid).y - X.ring.y) > 0.1 || from.cost[mid] === Infinity) bad('the middle of the dance can\'t be walked to');
  else {
    const legs = [M.spawn, foot, mid, foot, M.spawn], path = [M.at(M.spawn)];
    for (let i = 1; i < legs.length; i++) path.push(...(walks(M, legs[i - 1]).path(legs[i]) || []).slice(1));
    const w = walkPath({ ...W, movers: P.bodiesOf(people) }, path, ASHORE);
    if (!w.ok) bad(`into the dance and back: the test walker ${w.why} at (${w.at.x.toFixed(1)}, ${w.at.y.toFixed(1)}, ${w.at.z.toFixed(1)})`);
  }

  // ---- the dash: every lantern reached, in order, at a run
  const tour = [X.dash.from, ...X.dash.lanterns].map(item), path = [];
  if (tour.some((n) => n < 0 || from.cost[n] === Infinity)) bad('a lantern of the dash can\'t be walked to');
  else {
    for (let i = 1; i < tour.length; i++) path.push(...(walks(M, tour[i - 1]).path(tour[i]) || []).slice(i > 1 ? 1 : 0));
    const w = walkPath(W, path, ASHORE, { run: true });
    expect(w.ok, `${label}: on the dash the test walker ${w.why}`);
    if (w.ok) { about.dash = w.time; expect(w.time > 15 && w.time < 90, `${label}: the dash is ${Math.round(w.time)} s at a run`); }
  }

  // ---- what it costs
  for (const low of [false, true]) {
    const C = F.festivalCost(X, cords, low), need = low ? FESTIVAL.needs.low : FESTIVAL.needs, B = low ? PLANNED.low : PLANNED, all = cost(low), q = P.peopleCost(P.FIGURE.most, low), tris = Math.round(all.triangles + q.triangles + C.triangles), on = low ? ' on Low' : '';
    expect(C.calls <= need.calls && C.triangles <= need.triangles, `${label}${on}: a festival is ${C.calls} draws and ${C.triangles} triangles, over ${need.calls} and ${need.triangles}`);
    expect(tris <= B.triangles && (camp || all.calls + q.calls + C.calls <= B.calls), `${label}${on}: ${all.calls + q.calls + C.calls} draws and ${tris} triangles on foot at its festival, over ${B.calls} and ${B.triangles}`);
    about[low ? 'low' : 'cost'] = C.triangles; about[low ? 'totalLow' : 'total'] = tris;
  }
  return about;
}

// (a town, or a look of the camp's, as the game lays it to be walked: { G, L (with the near kit in it), kit, cost(low) }; the `games` group lays its own)
export async function laid(I, stage) {
  const { drawnHeight } = await load('island-forms.js'), drawn = drawnHeight(I);
  if (stage != null) {
    const { buildCampLevel } = await load('ashore/camp-level.js'), C = await load('camp-near.js'), G = buildCampLevel(I, { stage, ground: drawn }), kit = C.meshCampNear(G, {});
    return { G, kit, L: C.walkCamp(G, kit), cost: (low) => ({ calls: 0, triangles: low ? CAMP_SEA.low + C.meshCampNear(G, { low }).things.triangles : CAMP_SEA.triangles + kit.things.triangles * 2 }) };
  }
  const { layoutTown } = await load('town-layout.js'), { meshTown, laidTop } = await load('town-shapes.js'), { buildTownLevel } = await load('ashore/town-level.js'), N = await load('town-near.js'), { meshInside } = await load('town-near-inside.js');
  const T = layoutTown(I), M = meshTown(T, { ground: drawn }), G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: T }), kit = N.meshNear(G);
  return { G, kit, L: N.walkNear(G, kit), cost: (low) => N.nearCost(low ? N.meshNear(G, { low }) : kit, low ? meshTown(T, { ground: drawn, low }) : M, { low, inside: G.inside ? meshInside(G, { low }).triangles : 0 }) };
}
