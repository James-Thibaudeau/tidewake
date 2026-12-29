// New Saltmarsh's people (Phase 26.4, camp-people.js): the same ones at each of the camp's four looks, everybody with somewhere
// to stand or a log to sit on, nobody at a door that isn't built, the walkers on the trodden paths and out of the narrow one, more of them round the
// fires after dark, and a day and a night of it at three frame rates with you in the way. Their lines (town-text.js), by how many of the
// refugees' five quests are done, as docs/new-saltmarsh-text.md has them, every one said at some count and none before it is true;
// and the harbor's talk (eruption-text.js AFTER.talk) the same.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { dayAndNight } from './lib/crowd.mjs';

const far2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const NEAR_FIRE = 4.5;   // (how far from a fire's middle is round it)

export default async function campfolk() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), { ERUPTION } = await load('config.js'), { drawnHeight } = await load('island-forms.js'), { CAMP } = await load('camp-layout.js'), { buildCampLevel } = await load('ashore/camp-level.js');
  const C = await load('camp-near.js'), P = await load('town-people.js'), X = await load('town-text.js'), { lineOf } = await load('town-lines.js'), { blankTown, meet } = await load('town-record.js'), { migrate } = await load('save.js');
  const { NAMES, AFTER } = await load('eruption-text.js'), { REFUGEE_QUESTS, townStage, talkNow, bellHung } = await load('eruption-rules.js'), { PLACE_TABS } = await load('ashore/town-level.js'), { THINGS_HERE: THINGS } = await load('camp-things.js'), { CROWD, Crowd } = await load('ashore/town-crowd.js');
  const name = NAMES.new, D = P.PEOPLE[name], K = X.KEEPERS[name], F = X.FOLK[name], MOST = REFUGEE_QUESTS.length, counts = [...Array(MOST + 1).keys()];
  if (!D || !K || !F) return { errors: [`${name} has no people, or no words`], note: '' };
  world.applyEruption(true, NAMES);
  const I = world.islands[ERUPTION.to], ground = drawnHeight(I);

  // ---- the words: as approved, a keeper's two from each count on, everybody's from the first
  const doc = readFileSync(join(ROOT, 'docs', 'new-saltmarsh-text.md'), 'utf8'), said = new Set(), all = [X.FIRST_WORD[name]];
  const written = (l, quoted = true) => { if (!doc.includes(quoted ? `"${l}"` : l)) errors.push(`docs/new-saltmarsh-text.md hasn't the line "${l}"`); };
  const table = (who, T, ok) => { const at = Object.keys(T).map(Number); expect(at.includes(0) && at.every((n) => counts.includes(n)), `${name}: the ${who}'s lines should start with none of the quests done, and go by counts there are (${at.join(', ')})`); for (const n of at) expect(ok(T[n]), `${name}: the ${who}'s from ${n} on isn't what it should be`); };
  for (const id of Object.keys(PLACE_TABS)) if (id !== 'grandma') { expect(D.keepers[id] && K[id], `${name}: the ${id} has no keeper, or no lines`); if (K[id]) { table(id, K[id], (v) => v?.length === 2); all.push(...Object.values(K[id]).flat()); } }
  for (const [id, V] of Object.entries(F)) { expect(D.folk.filter((Q) => Q.says === id).length === 1 && V.who, `${name}: nobody (or more than one) says FOLK's '${id}'`); table(id, V.line, (v) => typeof v === 'string'); all.push(...Object.values(V.line)); }
  for (const Q of D.folk) expect(!Q.says || Q.says === 'talk' || F[Q.says], `${name}: the ${Q.id} says '${Q.says}', which isn't in FOLK`);
  expect(D.folk.some((Q) => Q.says === 'talk'), `${name}: nobody says the harbor's talk`);
  all.forEach((l) => written(l));
  for (const T of AFTER.talk) { expect(T.title && T.text, "the harbor's talk: a note with no title or text"); written(T.text, false); }
  for (const l of [X.KEEPSAKES[name]?.line, X.TOWN_TEXT.views[name]]) written(l, false);
  expect(![...all, ...AFTER.talk.map((T) => T.text)].some((l) => /—|Sable|grandfather|grandmother/i.test(l)), `${name}: a line with a dash of the wrong sort, or a name nobody there says`);

  // ---- each look: the camp as the game lays it, and everybody stood up in it
  const looks = [], notes = [], beds = buildCampLevel(I, { stage: 1, ground }).town.layout.beds;
  for (let stage = 0; stage < CAMP.stages; stage++) {
    const G = buildCampLevel(I, { stage, ground }), N = C.meshCampNear(G, {}), L = C.walkCamp(G, N), T = G.town.layout, at = `${name}, look ${stage}`, far = (Q, R) => Math.hypot(Q.x - R.x, Q.z - R.z);
    looks.push({ L, T, boat: N.near.items.find((t) => t.kind === 'dinghy') });
    let people = null;
    for (const sable of [false, true]) {
      const got = P.placePeople(L, name, P.guestsAt({ sable }));
      errors.push(...got.errors.map((e) => `look ${stage}: ${e}`), ...P.validatePeople(L, name, got.people).map((e) => `look ${stage}: ${e}`));
      expect(got.people.length <= P.FIGURE.most && got.people.length === D.folk.length + Object.keys(D.keepers).length + (sable ? 1 : 0), `${at}: ${got.people.length} people${sable ? ' with Sable in port' : ''}: not all of them, or over ${P.FIGURE.most}`);
      people = got.people;
    }
    looks[stage].people = people;
    const who = (id) => people.find((Q) => Q.id === id);
    for (const Q of people.filter((R) => R.kind === 'keeper')) { const Y = L.places.find((R) => R.id === Q.place); expect(!Y.lot || Y.lot.state !== 'frame', `${at}: the ${Q.id} keeps a door that isn't built yet`); expect(far(Q, Y) < 3, `${at}: the ${Q.id} is ${far(Q, Y).toFixed(1)} m from their door`); }
    // (each where their line has them)
    const by = (id, list, r, what) => expect(who(id) && list.some((R) => R && far(who(id), R) < r), `${at}: the ${id} isn't by ${what}`);
    by('quartermaster', T.stacks, 4.5, 'the stacked timber'); by('child', T.tents, 5.5, 'a tent'); by('boat', [looks[stage].boat?.M], 2.6, 'a boat');
    by('gardener', stage ? T.beds : beds, 5.5, stage ? 'a bed' : 'where the beds will be'); by('elder', T.fires, NEAR_FIRE, 'a fire');
    if (stage === 3) by('harbormaster', [T.tower], 11, 'the tower'); else by('harbormaster', [T.frame.at(0, 6)], 5, 'the foot of the pier');
    // (and you can get to everybody who speaks, by day and after dark)
    for (const Q of people.filter((R) => R.says || R.kind === 'keeper')) for (const S of [Q, Q.eve]) if (S) expect([...Array(48)].some((_, k) => { const a = (k / 24) * Math.PI * 2, r = CROWD.talk - 0.3 - Math.floor(k / 24) * 0.8, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; return P.roomAt(L, x, z) && Math.abs(L.groundAt(x, z) - S.y) < 1.5; }), `${at}: there is nowhere to stand and talk to the ${Q.id}`);
    // ---- the walks: on the trodden paths, and none through the narrow place between the tents
    for (const Q of people.filter((R) => R.route)) for (let i = 1; i < Q.route.length; i++) for (let k = 0; k <= 10; k++) {
      const a = Q.route[i - 1], b = Q.route[i], x = a.x + ((b.x - a.x) * k) / 10, z = a.z + ((b.z - a.z) * k) / 10, { s } = T.frame.sd(x, z);
      if (![[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([u, v]) => L.paveAt(x + u, z + v)) || (s > 72 && s < 79)) { errors.push(`${at}: the ${Q.id} walks off the paths, or where nobody could pass, at ${s.toFixed(0)} along the beach`); i = 99; break; }
    }
    // ---- after dark: more of them round the fires than by day, and most still up
    const round = (late) => people.filter((Q) => !Q.route && (!late || Q.night) && T.fires.some((R) => far((late && Q.eve) || Q, R) < NEAR_FIRE)).length, day = round(false), night = round(true), up = people.filter((Q) => Q.kind === 'folk' && Q.night).length;
    expect(night >= day + 4 && T.fires.every((R) => people.some((Q) => Q.night && far(Q.eve || Q, R) < NEAR_FIRE)), `${at}: ${night} round the fires after dark, against ${day} by day`);
    expect(up >= D.folk.length * 0.6, `${at}: only ${up} of ${D.folk.length} up after dark`);
    notes.push(`${day} to ${night}`);
  }
  expect(new Set(looks.map(({ people }) => people.map((Q) => Q.id).join())).size === 1, `${name}: not the same people at each look`);
  for (const [stage, { L, people }] of looks.entries()) errors.push(...await dayAndNight(`${name}, look ${stage}`, L, people));

  // (nobody turns up on a log in front of you: at a fire as it gets dark, looking at it, nobody comes; look away from everything and they have)
  { const { L, people } = looks[0], K = new Crowd(L, people), f = L.town.layout.fires[0], me = { x: f.x + 6, y: L.groundAt(f.x + 6, f.z), z: f.z }, byFire = () => K.list.filter((Q) => Q.now.sit && far2(Q.now, f) < NEAR_FIRE).length;
    K.settle(0, me); const was = byFire(); for (let i = 0; i < 60; i++) K.update(1 / 30, me, 1, (Q) => far2(Q.now, f) < NEAR_FIRE); const seen = byFire();
    for (let i = 0; i < 60; i++) K.update(1 / 30, me, 1, () => false); expect(seen === was && byFire() > was, `${name}: as it gets dark ${seen - was} turn up at the fire you are looking at, and ${byFire() - was} once you look away`); }

  // ---- a save with each count of the quests done: everybody's line, and every one of them true
  for (const n of counts) {
    const d = migrate({ v: 9, eruption: { stage: 'done', trip: 3, you: 30, sable: 30, quests: n }, towns: {} }), quests = d.eruption.quests, stage = townStage(quests), { T, people, boat, L } = looks[stage], R = blankTown(), at = `${n} quests done`;
    const first = lineOf({ id: 'board', kind: 'keeper', place: 'board' }, { port: name, R, quests });
    expect(first?.lines[0] === X.FIRST_WORD[name] && first.once === 'salt', `${at}: the old salt hasn't a first word`);
    meet(R, 'salt'); said.add(first.lines[0]);
    const has = (id, l) => lineOf(people.find((Q) => Q.id === id), { port: name, R, quests })?.lines[0] === l, latest = (V) => V[Math.max(...Object.keys(V).map(Number).filter((k) => k <= n))];
    for (let v = 1; v <= 2; v++) { R.walked = v; for (const id of Object.keys(D.keepers)) { const l = latest(K[id])[v - 1]; expect(has(id, l), `${at}, visit ${v}: the ${id} doesn't say "${l}"`); said.add(l); } }
    for (const id of Object.keys(F)) { const l = latest(F[id].line); expect(has(id, l), `${at}: the ${id} doesn't say "${l}"`); said.add(l); }
    // what a line leans on, against what stands there: a door, a tower begun, beds, the boat's colour, roofs, houses to live in
    const turned = (V, k) => n >= k && latest(V) === V[k], lotOf = (id) => L.places.find((Q) => Q.id === id).lot, houses = T.lots.filter((Q) => Q.state === 'house').length, blue = boat?.parts === THINGS.dinghyBlue;
    for (const id of ['paint', 'chandler', 'tailor']) expect(turned(K[id], 3) === (lotOf(id).state === 'house'), `${at}: the ${id} talks of walls and a door, or of none, and it isn't so`);
    expect(turned(F.boat.line, 3) === blue, `${at}: the boat is ${blue ? 'blue' : 'grey'}, and whoever paints it says otherwise`);
    expect((n >= 2) === (T.beds.length > 0) && (n >= 2) === (stage > 0) && (n >= 5) === (stage === 3) && (n >= 3) === (houses >= 3) && (n >= 5) === (houses > 3), `${at}: the lines about the beds, the tower, the three roofs, the bell or a house of the child's come at another count than the things do`);
    // the harbor's: something to say, all of it true
    const now = talkNow(AFTER.talk, quests).map((Q) => Q.title), when = { 'The camp': n <= 2, 'The old mountain': true, 'The bell posts': stage === 0, 'The tower': stage > 0 && !bellHung(d.eruption), 'Three roofs': houses >= 3, 'The bell': bellHung(d.eruption) };
    for (const Q of AFTER.talk) expect(Q.title in when && now.includes(Q.title) === when[Q.title], `${at}: the harbor ${now.includes(Q.title) ? 'talks' : "doesn't talk"} of "${Q.title}"`);
  }
  for (const l of all) expect(said.has(l), `${name}: nobody ever says "${l}"`);
  world.applyEruption(false);
  return { errors, note: `${looks[0].people.length} people with Sable at ${looks.length} looks, round the fires by day and after dark ${notes.join(', ')}; ${all.length} lines and ${AFTER.talk.length} of the harbor's at ${counts.length} counts` };
}
