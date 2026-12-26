// The people of a town on foot (22.4): who stands where, how they move, what they say, what they cost.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { walkableNames, walkedTowns } from './lib/towns.mjs';

export default async function townfolk() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld();
  const { buildTownLevel, PLACE_TABS } = await load('ashore/town-level.js'), { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop } = await load('town-shapes.js');
  const N = await load('town-near.js'), P = await load('town-people.js'), { Crowd, CROWD } = await load('ashore/town-crowd.js'), { lineOf } = await load('town-lines.js'), R = await load('town-record.js');
  const X = await load('town-text.js'), { PORCH } = await load('home-text.js'), { CASTAWAY_TEXT } = await load('castaway-text.js'), { ROSTER, whoAt } = await load('castaways.js'), { CREW, homePort } = await load('crew-rules.js'), { migrate } = await load('save.js');
  const names = walkableNames() || [];
  const blank = () => R.blankTown(), notes = [];
  for (const D of ['PEOPLE', 'KEEPERS', 'FOLK', 'FIRST_WORD']) for (const n of Object.keys(P[D] || X[D])) expect(names.includes(n), `${D}: ${n} has people or words but can't be walked`);

  // ---- who has come home, by data, at every port in the world: a look and (a castaway) a line each
  const allCrew = Object.fromEntries(CREW.map((C) => [C.id, 'done'])), everyone = { next: 60, aboard: null, saved: 60 };
  let homes = 0;
  for (const I of world.ports) {
    const crew = P.crewHome(world, I, allCrew), away = P.castawaysHome(I.name, everyone), G = P.guestsAt({ crew, castaways: away });
    for (const C of crew) expect(homePort(world, C) === I && G.some((Q) => Q.id === C.id && Q.look?.skin), `${I.name}: ${C.id} lives here but isn't in the street`);
    for (const W of away) if (W.profile || W.goat) {
      homes++;
      const Q = G.find((K) => K.id === W.id), S = Q && lineOf(Q, { port: I.name, R: blank() });
      expect(S?.lines[0] === CASTAWAY_TEXT.who[W.id].home[0] && S.once === W.id, `${I.name}: ${W.id}, home again, says nothing`);
    }
  }
  for (const W of ROSTER) expect(CASTAWAY_TEXT.who[W.id].home?.length, `castaway-text.js: ${W.id} has no line at home`);
  expect(whoAt(0) && !P.castawaysHome(whoAt(0).home, { next: 1, aboard: whoAt(0).id }).length, 'a castaway still aboard is already at home');

  for (const { name, I, far } of await walkedTowns(world, [3])) {
    const D = P.PEOPLE[name];
    if (!D) { errors.push(`town-people.js: ${name} can be walked but nobody is in it`); continue; }
    // ---- the words: a look and two lines for every keeper; every line somebody's, everybody's line there
    for (const id of Object.keys(PLACE_TABS)) if (id !== 'grandma') expect(D.keepers[id] && X.KEEPERS[name]?.[id]?.length === 2 && X.KEEPER_NAMES[id], `${name}: the ${id} has no keeper, name or two lines`);
    expect(X.FIRST_WORD[name], `${name}: the old salt has no first word`);
    const says = D.folk.map((F) => F.says).filter(Boolean);
    for (const k of says) expect(k === 'talk' || X.FOLK[name]?.[k], `${name}: a townsperson says '${k}', which isn't in FOLK`);
    for (const k of Object.keys(X.FOLK[name] || {})) expect(says.filter((s) => s === k).length === 1, `${name}: nobody (or more than one) says FOLK's '${k}'`);
    expect(says.includes('talk'), `${name}: nobody says the harbor's talk`);
    // (a line that changes once the Yeti is free, said then and not before)
    for (const [k, F] of Object.entries(X.FOLK[name] || {})) if (F.freed) for (const freed of [false, true]) expect(lineOf({ id: k, kind: 'folk', says: k }, { port: name, R: blank(), freed })?.lines[0] === (freed ? F.freed : F.line), `${name}: '${k}' says the wrong line ${freed ? 'once the Yeti is free' : 'before the Yeti is free'}`);
    expect(new Set([...Object.keys(D.keepers), ...D.folk.map((F) => F.id)]).size === Object.keys(D.keepers).length + D.folk.length, `${name}: two people with one id`);
    const heard = new Set(), rec = blank();
    for (let v = 1; v <= 3; v++) for (const id of Object.keys(D.keepers)) { rec.walked = v; const S = lineOf({ id, kind: 'keeper', place: id }, { port: name, R: rec }); if (S?.once) R.meet(rec, S.once); if (S) heard.add(S.lines[0]); }
    for (const L of [X.FIRST_WORD[name], ...Object.values(X.KEEPERS[name]).flat()]) expect(heard.has(L), `${name}: in three visits nobody says "${L}"`);
    if (I === world.home) {
      const G = { id: 'grandma', kind: 'grandma' }, r = blank(), first = lineOf(G, { port: name, R: r });
      R.meet(r, first.once);
      expect(first.lines[0] === PORCH.walked && lineOf(G, { port: name, R: r }).lines[0] === PORCH.day && lineOf(G, { port: name, R: r, night: true }).lines[0] === PORCH.window, 'Grandma: not her first line once, then her porch by day and her window by night');
    }
    const T1 = { eyebrow: 'Harbor talk', title: '', text: 'one' };
    expect(!lineOf({ kind: 'folk', says: 'talk' }, { port: name, R: rec }) && lineOf({ kind: 'folk', says: 'talk' }, { port: name, R: rec, talk: [T1], k: 3 }).lines[0] === 'one', `${name}: the harbor's talk isn't the board's`);
    expect(lineOf({ kind: 'folk', says: 'talk' }, { port: name, R: rec, talk: [{ ...T1, said: 'The sails. one' }] }).lines[0] === 'The sails. one', `${name}: the harbor's talk leaves out what it is about, where the board has a title for it`);

    // ---- the level as the game lays it, and everybody stood up in it, whoever has come home
    const drawn = drawnHeight(I), T = layoutTown(I), M = meshTown(T, { ground: drawn }), G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: T }), kit = N.meshNear(G), L = kit ? N.walkNear(G, kit) : G;
    const own = { crew: P.crewHome(world, I, allCrew), castaways: P.castawaysHome(name, everyone), grandma: I === world.home };
    const lots = { ...own, castaways: ROSTER.filter((W) => W.profile), crew: CREW, sable: true };
    let people = null;
    for (const [what, F] of [['alone', own], ['with Sable in port', { ...own, sable: true }], ['with a street full of guests', lots]]) {
      const got = P.placePeople(L, name, P.guestsAt(F));
      errors.push(...got.errors.map((e) => `${e} (${what})`), ...P.validatePeople(L, name, got.people).map((e) => `${e} (${what})`));
      expect(got.people.length <= P.FIGURE.most, `${name}: ${got.people.length} people (${what}), over ${P.FIGURE.most}`);
      if (what === 'with Sable in port') people = got.people;
    }
    // (out there Sable stands at the third pier, by the Redwing, and says the far harbour's line for the day, not a home port's)
    const sable = people.find((Q) => Q.kind === 'sable');
    if (far) expect(sable && G.sable && Math.hypot(sable.x - G.sable.x, sable.z - G.sable.z) < 0.01 && Math.abs(sable.y - G.spawn.y) < 0.1 && lineOf(sable, { port: name, R: blank(), sable: 'x' })?.lines[0] === 'x', `${name}: Sable isn't on the third pier, or doesn't say the line they are given`);
    expect(!lineOf(sable, { port: name, R: blank() }), `${name}: Sable has a line in the street with none given`);
    expect(people.filter((Q) => Q.kind === 'folk').length === D.folk.length, `${name}: not all of its townsfolk are out by day`);
    const lit = people.filter((Q) => Q.night && Q.kind === 'folk').length;
    expect(lit >= 2 && lit < D.folk.length / 2, `${name}: ${lit} of ${D.folk.length} townsfolk out after dark`);

    // ---- a day and a night of it at three frame rates, with you in the way: standing on their walks, and walking at them.
    // Nobody in a wall, furniture or the water, no walker off the paving (but a foot on the grass at a corner, or to go round you), none jumps, none stands in you or stops for good
    for (const fps of [30, 60, 144]) {
      const K = new Crowd(L, people), walkers = K.list.filter((Q) => Q.route), bad = new Map(), gone = new Map(walkers.map((Q) => [Q, 0]));
      const note = (Q, what) => bad.set(`${Q.id} ${what}`, (bad.get(`${Q.id} ${what}`) || 0) + 1);
      let me = { x: 0, y: 0, z: 300 }, since = 0, aim = null;
      K.settle(0, me);
      for (let f = 0; f < fps * 300; f++) {
        const t = f / fps, Q = walkers[Math.floor(t / 15) % walkers.length], night = t > 200 && t < 260 ? 1 : 0;
        since += 1 / fps;
        if (f % (fps * 15) === 0) { const A = K.point(Q, Math.max(0, Math.min(Q.len, Q.at + Q.dir * 5))); me = { x: A.x, y: L.groundAt(A.x, A.z), z: A.z }; since = 0; aim = Math.floor(t / 15) % 2 ? Q : null; }
        // (every other time you walk straight at them)
        if (aim) { const d = Math.hypot(aim.now.x - me.x, aim.now.z - me.z), s = Math.min(d, 1.5 / fps); if (d > 0.9 && since > 1) { const x = me.x + ((aim.now.x - me.x) / d) * s, z = me.z + ((aim.now.z - me.z) / d) * s; if (P.roomAt(L, x, z)) me = { x, y: L.groundAt(x, z), z }; } }
        const was = K.list.map((q) => [q.now.x, q.now.z, q.now.window]);
        K.update(1 / fps, me, night, () => false);
        K.list.forEach((q, i) => {
          const n = q.now, step = Math.hypot(n.x - was[i][0], n.z - was[i][1]);
          if (!n.out || n.window !== was[i][2]) return;
          if (step * fps > Math.max(q.pace || 0, 0) + 5) note(q, 'jumps');
          if (q.route) gone.set(q, gone.get(q) + step);
          if (q.kind === 'grandma' || q.kind === 'sable' || q.perch) return;   // (none of them on the ground, and none of them moves)
          if (f % 4 === 0 && !P.roomAt(L, n.x, n.z, 0.22)) note(q, 'is in something, or at an edge');
          if (q.route && f % 4 === 0 && Math.hypot(n.x - me.x, n.z - me.z) > 4 && ![[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([u, v]) => L.paveAt(n.x + u, n.z + v))) note(q, 'is off the paving, and not to go round you');
          if (Math.abs(n.y - L.groundAt(n.x, n.z)) > 0.01) note(q, 'is off the ground');
          if (since > 2 && Math.hypot(n.x - me.x, n.z - me.z) < 0.35) note(q, 'stands in you');
        });
        if (night && t > 250) for (const q of K.list) if (q.now.out !== !!q.night && Math.hypot(q.now.x - me.x, q.now.z - me.z) > CROWD.change) note(q, 'is out or in at the wrong hour');
      }
      for (const [what, k] of bad) errors.push(`${name} at ${fps} a second: the ${what} (${k} frames)`);
      for (const [Q, d] of gone) expect(d > (Q.night ? 300 : 230) * Q.pace * 0.25, `${name} at ${fps} a second: the ${Q.id} walked only ${d.toFixed(0)} m in five minutes`);
    }

    // ---- the budget on foot: the town up close and as many people as it may hold
    for (const low of [false, true]) {
      const near = N.meshNear(G, { low }), c = N.nearCost(near, meshTown(T, { ground: drawn, low }), { low }), q = P.peopleCost(P.FIGURE.most, low), B = low ? N.NEAR_BUDGET.low : N.NEAR_BUDGET;
      const calls = c.calls + q.calls, tris = Math.round(c.triangles + q.triangles);
      expect(calls <= B.calls && tris <= B.triangles, `${name}${low ? ' on Low' : ''}: ${calls} draws and ${tris} triangles on foot with its people, over ${B.calls} and ${B.triangles}`);
      notes.push(`${calls} draws, ${Math.round(tris / 1000)}k${low ? ' on Low' : ''}`);
    }
    notes.unshift(`${name}: ${people.length} people, ${people.filter((Q) => Q.route).length} walking`);
  }

  // ---- the save: none before there were any, junk mended, once is once
  expect(JSON.stringify(migrate({ v: 1 }).towns) === '{}', 'an old save should have walked no towns');
  const J = R.normalizeTowns({ 'Port Haven': { walked: 2.7, met: ['salt', 'salt', 4], top: 'yes' }, Windrest: null });
  expect(JSON.stringify(J) === '{"Port Haven":{"walked":2,"top":false,"met":["salt"]}}', `a town's record is mended wrongly: ${JSON.stringify(J)}`);
  expect(JSON.stringify(migrate({ v: 1, towns: J }).towns) === JSON.stringify(J), 'a town\'s record is lost in migrate()');
  const rec = blank();
  expect(R.meet(rec, 'salt') && !R.meet(rec, 'salt') && R.hasMet(rec, 'salt'), 'what is said once is said twice');
  for (const w of ['freshState', 'continueGame', 'knowledge']) expect(/towns/.test(source[join(SRC, 'game.js')].slice(source[join(SRC, 'game.js')].indexOf(`  ${w}() {`)).split(/^ {2}\}$/m)[0]), `game.js: ${w}() leaves out the towns you have walked`);
  return { errors, note: `${notes.join('; ')}; ${homes} castaways' homes, his crew at theirs` };
}
