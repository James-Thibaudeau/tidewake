// The parts of the `far` group: the harbour, the villages, the game's side, his last cairn and the chart.
import { join } from 'node:path';
import { readFileSync } from '../../check-runner.mjs';
import { generatedRoute } from './climber.mjs';
import { SRC, load, source, ROOT } from './source.mjs';
import { walkableNames } from './towns.mjs';
import { worldLayout } from './world.mjs';

/**
 * The far harbour as a port (Phase 24.6b: far-harbour.js, far-port.js, far-sable.js; the `far` group): its three piers and
 * the great gate in the water, Sable's race in, the words of the board, the house and the pier, the save, and that nothing
 * there goes by its island's number, which is Port Haven's too. Pushes what is wrong onto `errors`; returns a note.
 */
export async function farHarbour(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const HB = await load('far-harbour.js'), R = await load('far-rules.js'), { FAR, AGROUND, SIZE_SCALE } = await load('config.js');
  const { FAR_TEXT: T } = await load('far-text.js'), { SEAS } = await load('story-text.js'), { migrate } = await load('save.js');
  const src = (f) => source[join(SRC, f)] || '', I = far.harbour, G = HB.gateOf(I), piers = HB.piersOf(I), D = I.dock;
  const out = (p) => (p.x - I.x) * Math.cos(D.angle) + (p.z - I.z) * Math.sin(D.angle);

  // ---- three piers, the dock's own in the middle, each reaching water a boat floats in, the way to each clear of the others
  expect(piers.length === 3 && piers[1].o === 0 && piers.every((P, i) => !i || P.o - piers[i - 1].o > 16), `the harbor should have three piers side by side: ${piers.map((P) => P.o).join(', ')}`);
  // ---- the great gate: its posts the only things to hit, room for any ship between them and under the beam, square to the dock
  const posts = HB.gateRocks(I), hits = I.rocks.filter((k) => k.gate);
  expect(posts.length === 2 && hits.length === 2 && hits.every((k, i) => Math.hypot(k.x - posts[i].x, k.z - posts[i].z) < 0.01), "the great gate's two posts should be in the harbour's rocks (world.js)");
  const gap = Math.hypot(hits[0].x - hits[1].x, hits[0].z - hits[1].z) - hits[0].r - hits[1].r, scale = Math.max(...(SIZE_SCALE || [1.6]), 1.6);
  expect(gap > 8 * scale, `the great gate is ${gap.toFixed(1)} m between its posts: too narrow to sail through`);
  expect(FAR.roads.gate.clear >= 20, `the great gate's beam is ${FAR.roads.gate.clear} m over the water: a mast would hit it`);
  const gx = I.x + G.x, gz = I.z + G.z;
  expect(!far.rockHit(gx, gz, gap / 2 - 0.5) && far.heightAt(gx, gz) < AGROUND - 1, 'the middle of the great gate is not clear water');
  let clear = 0;
  for (const P of piers) for (let k = 0; k <= 20; k++) {   // from the gate to each pier's head, a hull's breadth of water all the way
    const f = k / 20, a = D.angle, ex = I.x + Math.cos(a) * (P.endR + 8) + Math.sin(a) * P.o, ez = I.z + Math.sin(a) * (P.endR + 8) - Math.cos(a) * P.o, x = gx + (ex - gx) * f, z = gz + (ez - gz) * f;
    if (far.heightAt(x, z) < AGROUND && !far.rockHit(x, z, 3)) clear++; else { errors.push(`the way from the great gate to the pier at ${P.o} m runs aground ${Math.round(f * 100)}% of the way in`); break; }
  }
  expect(I.rocks.filter((k) => !k.gate).every((k) => Math.hypot(k.x - gx, k.z - gz) > 40), "a rock stands in the great gate's way");

  // ---- Sable's race in: from off the last island, through the gate, to the third pier, on open water
  const last = HB.lastIsland(far), M = HB.meetingPlace(far), C = HB.raceIn(far, M.x, M.z), water = HB.knownWater(far), [gate, finish] = C.gates;
  expect(last && last !== I && !last.port, 'there is no last island before the harbour');
  expect(far.heightAt(M.x, M.z) < -6 && !far.rockHit(M.x, M.z, 20), 'Sable waits for you on land or a rock');
  expect(C.gates.length === 2 && gate.bare && Math.hypot(gate.x - gx, gate.z - gz) < 0.01 && gate.r < gap / 2 + 1, "the race's first mark should be the great gate, between its posts, with no buoy");
  expect(far.heightAt(finish.x, finish.z) < AGROUND - 1 && !far.rockHit(finish.x, finish.z, 6) && out(finish) > piers[2].endR + 8 && out(finish) < out({ x: gx, z: gz }) - 15, 'the race should end in open water inside the gate, off the third pier');
  expect(!water.rockHit(hits[0].x, hits[0].z, 3) && far.rockHit(hits[0].x, hits[0].z, 3), "Sable's helm should know the gate's posts, and no other rock less");
  const leg = Math.hypot(gate.x - M.x, gate.z - M.z), hx = (gate.x - M.x) / leg, hz = (gate.z - M.z) / leg;
  for (let d = 0; d < leg - 30; d += 15) for (const o of [-14, 0, 14]) { const x = M.x + hx * d - hz * o, z = M.z + hz * d + hx * o; if (far.heightAt(x, z) > -4 || far.rockHit(x, z, 3)) { errors.push(`the race in is over shoal or rock ${Math.round(d)} m from its start`); d = 1e9; break; } }
  expect(leg > 600 && leg < 2200, `the race in is ${Math.round(leg)} m to the gate: about a minute's sailing, not more`);
  const B = HB.redwingBerth(I);
  expect(far.heightAt(B.x, B.z) < 0 && Math.hypot(B.x - D.x, B.z - D.z) > 14, `the Redwing's berth is ${Math.hypot(B.x - D.x, B.z - D.z).toFixed(0)} m from yours, or aground`);

  // ---- the harbour's talk and Sable's lines: every one is said, and only when it should be
  const S = FAR.house.shares, over = (f, done, days = 12) => new Set(Array.from({ length: days }, (_, i) => R.harborTalk(f, done, i + 1)));
  const named = { 'far:1': 'A', 'far:2': 'B', 'far:3': 'C' }, said = [over({}, false), over({ house: 0 }, true), over({ house: S }, true), over({ house: S, names: named }, true)].map((s) => [...s].sort().join());
  expect(said.join('|') === 'sails,shut|sails,sold|lit,sails|chart,lit,sails', `the harbor's talk by where things stand: ${said.join(' | ')}`);
  expect(Object.keys(T.harbor.talk).every((k) => T.harbor.talk[k].title && T.harbor.talk[k].text && said.join().includes(k)), 'a line of harbor talk is never said, or has no words');
  const n = T.sable.pier.length, lines = (house) => new Set(Array.from({ length: 20 }, (_, i) => R.pierLine({ house }, n, i + 1)));
  expect(lines(0).size === n && Math.max(...lines(0)) === n - 1 && lines(S).size === n + 1 && T.sable.up, "Sable's lines by the pier: all of them come round, and the last only once they sleep at the house");
  // ---- the words are all there, and none names what the game never names; no line is left unused
  const words = [T.harbor.name, T.harbor.banner, T.harbor.found, T.harbor.wake, ...T.sable.hail, T.sable.prompt, T.sable.win, T.sable.lose, ...T.sable.pier, T.sable.up, T.house.title, T.house.text, T.house.pay, ...T.house.shares, ...T.house.paid, SEAS.pocket];
  expect(words.every((w) => typeof w === 'string' && w.length > 2) && T.sable.quay.length === 3 && T.house.light.length === 2 && T.house.shares.length === S && T.house.paid.length === S && SEAS.pocket.startsWith(T.harbor.name), "a line of the harbour's is missing, or there isn't one for each share");
  const icons = src('ui/icons.js');
  for (const c of [...T.sable.quay, ...T.house.light]) expect(c.title && c.text && new RegExp(`^  ${c.art}: \\(`, 'm').test(icons), `the card "${c.title}" has no words, or no picture (${c.art}) in ui/icons.js`);
  const port = src('far-port.js'), sable = src('far-sable.js'), used = port + sable + src('far.js') + src('world.js') + src('ui/port.js') + src('ui/far-chart.js');
  // (a port's own banner, found and wake are asked for through wordsOf: the villages' are the same three)
  for (const k of ['wordsOf(I).banner', 'wordsOf(I).found', 'wordsOf(I).wake']) expect(used.includes(k), `${k} is never used`);
  for (const k of ['harbor.talk', 'house.paid', 'house.light', 'sable.quay', 'sable.pier', 'sable.up', 'house.pay']) expect(new RegExp(`\\b${k.replace('.', '\\.')}\\b`).test(used), `FAR_TEXT.${k} is never used`);
  for (const k of ['title', 'goal', 'hail', 'prompt', 'win', 'lose']) expect(new RegExp(`\\bT\\.${k}\\b`).test(sable), `FAR_TEXT.sable.${k} is never used`);
  const tpl = (await load('town-east-hill.js')).HILL_HOUSE;
  expect(Object.keys(tpl).length === S + 1 && tpl.hill3.lamp > 0 && !tpl.hill0.lamp && !tpl.hill1.lamp && !tpl.hill2.lamp, "the house should have a look for each share, and its lamp only with the last");

  // ---- the harbour's island is number 0, as Port Haven is: docking there leaves the home sea's records alone
  const game = src('game.js'), body = (name) => game.match(new RegExp(`^  (?:async )?${name}\\([^)]*\\) \\{[\\s\\S]*?^  \\}`, 'm'))?.[0] || '';
  expect(I.id === home.home.id, 'the harbour no longer shares its number with Port Haven (then this group, and far-port.js, say something untrue)');
  expect(/if \(far\) this\.far\.port\.tied\(I\); else s\.savePort = I\.id;/.test(body('arriveAtPort')) && /emit\(far \? 'farDock' : 'dock', I\)/.test(body('arriveAtPort')), "docking at the far harbour should leave savePort and the home sea's 'dock' alone (game.js arriveAtPort)");
  expect(/if \(this\.far\?\.out\) this\.far\.port\.left\(\); else this\.events\.emit\('setSail'/.test(body('setSail')) && /if \(!far\) this\.events\.emit\('respawn'/.test(body('respawn')), "leaving the far harbour, or coming to there, should not be the home sea's 'setSail' or 'respawn'");
  expect(!/emit\('(dock|setSail|respawn)'/.test(port + sable), "the far harbour should not say the home sea's 'dock', 'setSail' or 'respawn'");
  const board = src('ui/port.js').match(/^  refreshQuests\([\s\S]*?^  \}/m)?.[0] || '';
  expect(board.indexOf('far?.port.here === port') > 0 && board.indexOf('far?.port.here === port') < board.indexOf('.board('), "the far harbour's board should come before the home sea's jobs, which go by a port's number (ui/port.js)");
  // ---- walked (24.6b on foot): what is kept of it is the far island's, never Port Haven's; nothing on foot goes by a port's bare name or number
  const { townKey, normalizeTowns, blankTown } = await load('town-record.js'), { takeTop, hasTop } = await load('town-tops.js');
  expect(walkableNames()?.includes(I.name), `${I.name} can't be walked (WALKABLE in towns.js)`);
  expect(townKey(I) === 'far:0' && townKey(home.home) === 'Port Haven' && new Set([...far.ports, ...home.ports].map(townKey)).size === far.ports.length + home.ports.length, `what is kept of a walk at ${I.name} goes under ${townKey(I)}`);
  const kept0 = { towns: { 'Port Haven': { walked: 4, top: false, met: ['salt'] } } }, haven = JSON.stringify(kept0.towns['Port Haven']);
  expect(takeTop(kept0, townKey(I)) && !takeTop(kept0, townKey(I)) && hasTop(kept0, 'far:0') && !hasTop(kept0, 'Port Haven') && JSON.stringify(kept0.towns['Port Haven']) === haven, `sitting at the top of ${I.name} should be kept once, and leave Port Haven's record alone`);
  expect(JSON.stringify(normalizeTowns(JSON.parse(JSON.stringify(kept0.towns)))) === JSON.stringify(kept0.towns) && blankTown().walked === 0, "the far harbour's walk doesn't come through a save");
  for (const f of ['towns.js', 'ashore/town.js', 'ashore/town-play.js', 'ashore/town-people-play.js', 'ashore/town-bench.js']) expect(!/state\.towns\?*\.?\[(?!key\])|(?:townRecord|hasTop|takeTop)\([^)]*\.name\)/.test(src(f)), `${f}: a town's record is asked for by its name: ask townKey(I)`);
  // a save tied up there, from before it could be walked: docked there still, with nothing walked
  const tied = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], towns: { 'Port Haven': { walked: 2, top: true, met: ['salt'] } }, far: { open: true, trips: 1, stores: 3, names: named, seen: ['far:0'], harbour: true, last: 'far:0' }, sea: 'far', voyage: null });
  expect(tied.sea === 'far' && tied.far.last === 'far:0' && !tied.towns['far:0'] && tied.towns['Port Haven'].walked === 2, 'a save docked at the far harbour from before it could be walked should load as it was');
  // its words on foot, approved: each as docs/far-sea-text.md has it
  const X = await load('town-text.js'), doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\*\*/g, '').replace(/\s+/g, ' ');
  for (const w of [X.FIRST_WORD[I.name], X.KEEPSAKES[I.name]?.line, ...Object.values(X.KEEPERS[I.name] || {}).flat(), ...Object.values(X.FOLK[I.name] || {}).map((F) => F.line)]) expect(w && doc.includes(w), `${I.name} on foot: "${w}" is not in docs/far-sea-text.md`);

  // ---- the save: what the harbour keeps comes through a save and a reload; nonsense is made good; an old save has none
  const kept = { harbour: true, last: 'far:0', raced: 'won', quay: true, greet: 14, house: 2, lamp: false }, thro = R.normalizeFar(JSON.parse(JSON.stringify({ ...R.normalizeFar(undefined), ...kept })));
  expect(Object.entries(kept).every(([k, v]) => thro[k] === v), `the harbour's record doesn't come through a save: ${JSON.stringify(thro)}`);
  const bad = R.normalizeFar({ last: 'home', raced: 'maybe', quay: 1, greet: -4, lamp: 'yes', house: -2 });
  expect(bad.last === null && bad.raced === null && !bad.quay && bad.greet === 0 && !bad.lamp && bad.house === 0, `a bad record of the harbour's should be made good: ${JSON.stringify(bad)}`);
  const old = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], far: { open: true, trips: 2, stores: 3, names: named, seen: ['far:0'], cairn: true, harbour: false, house: 0, told: [] }, sea: 'far', voyage: null });
  expect(old.sea === 'far' && old.far.trips === 2 && old.far.cairn && Object.keys(old.far.names).length === 3 && old.far.last === null && old.far.raced === null, 'a save from before the harbour could be docked at (24.5) should keep its far sea, with nothing of the harbour done');
  // the island as the save has the house: mended by the world, laid out by it
  expect(far.mendHouse(2) && far.harbour.house === 2 && !far.mendHouse(2) && far.mendHouse(0), 'world.js mendHouse should set the house on the hill, and say when it changed');
  return `the harbor's gate ${gap.toFixed(0)} m wide with ${clear} points of clear water on to its three piers; Sable's race in ${Math.round(leg)} m from off island ${last.id}; ${words.length} lines and ${T.sable.quay.length + T.house.light.length} cards`;
}

/**
 * The two fishing villages as ports (Phase 24.7: farPorts in far-rules.js, world.js placeVillages, far-port.js; the `far`
 * group): the islands the rule gives and no others, round, with a dock and open water off it and a way to it on full
 * lockers; their words as docs/far-sea-text.md has them, each said; the save (found, last docked at, an old save's name on
 * one let go), a wreck coming to one, and nothing there but talk. `route(I)` is the metres by water from the way in to off its quay, and
 * `spare(m)` the days left on the slowest sails. Pushes what is wrong onto `errors`; returns a note.
 */
export async function farVillages(far, home, route, spare, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const R = await load('far-rules.js'), { FAR, AGROUND } = await load('config.js'), { FAR_TEXT, wordsOf } = await load('far-text.js');
  const { townKey } = await load('town-record.js'), Tx = await load('town-text.js');
  const { migrate } = await load('save.js'), { flowerOf, flowerFrom } = await load('ashore/flowers.js');
  const src = (f) => source[join(SRC, f)] || '', V = FAR.villages, both = Object.entries(far.villages), notes = [];

  // ---- the rule gives the same two islands in a world already built, by the numbers the save knows them by
  const again = R.farPorts(far.islands);
  expect(both.length === 2 && both.every(([k, I]) => again[k] === I && I.id === V.ids[k] && R.VILLAGE_KEYS[k] === `far:${I.id}` && R.recordKey('far', I) === R.VILLAGE_KEYS[k]), `the villages are not where farPorts puts them, or FAR.villages.ids is out of date: ${both.map(([k, I]) => `${k} ${I.id}`)}`);
  expect(far.ports.length === 3 && far.ports[1] === far.villages.north && far.ports[2] === far.villages.south && far.villages.north.z < 0 && far.villages.south.z > 0, 'the far sea should have three ports: the harbour, the northern village and the southern');
  expect(R.villageOf(far.harbour) === null && home.islands.every((I) => R.villageOf(I) === null), 'the harbour, or an island at home, is taken for a village');
  const doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\*\*/g, '').replace(/\s+/g, ' ');
  for (const [k, I] of both) {
    const T = FAR_TEXT.villages[k], D = I.dock, what = `${T.name} (far island ${I.id})`;
    expect(I.name === T.name && I.port && !I.form && !I.plan && !I.moves.length && !I.piece && !I.russet && !I.hisCairn && I.biome === { north: 'cold', south: 'tropical' }[k], `${what}: should be a plain round port in its own ground`);
    const next = Math.min(...far.islands.filter((J) => J !== I).map((J) => Math.hypot(I.x - J.x, I.z - J.z) - I.r - J.r));
    expect(I.r >= V.r && next >= V.apart && Math.hypot(I.x - FAR.wayIn.x, I.z - FAR.wayIn.z) - I.r >= V.wayIn, `${what}: too small (${Math.round(I.r)} m), too near another island (${Math.round(next)} m) or by the way in`);
    // open water off the quay, and the way there from the way in with a day to spare
    let shoal = 0;
    for (let a = -0.2; a <= 0.201; a += 0.1) for (let d = D.endR + 15; d <= D.endR + 200; d += 15) { const x = I.x + Math.cos(D.angle + a) * d, z = I.z + Math.sin(D.angle + a) * d; if (far.heightAt(x, z) > AGROUND - 1 || far.rockHit(x, z, 8)) shoal++; }
    expect(!shoal, `${what}: ${shoal} points of shoal or rock off its quay`);
    expect(far.zones.seaAt(D.x, D.z).rough === 0, `${what}: its dock is in rough water`);
    const m = route(I);
    expect(Number.isFinite(m) && spare(m) >= FAR.stores.spare, `${what}: ${Math.round(m)} m from the way in by water, ${spare(m).toFixed(2)} days to spare on the slowest sails`);
    // its words: as approved, one a day and every one said
    expect(wordsOf(I) === T && [T.name, T.banner, T.found, T.wake, ...T.talk.flatMap((c) => [c.title, c.text])].every((s) => s && doc.includes(s)), `${what}: its words are not as docs/far-sea-text.md has them`);
    const said = Array.from({ length: 30 }, (_, i) => R.villageTalk(T.talk.length, i + 1));
    expect(T.talk.length === 3 && new Set(said.slice(0, 3)).size === 3 && said.every((n, i) => n === said[i % 3]), `${what}: its talk should come round one a day: ${said.join()}`);
    // … and on foot (town-text.js), the hot springs' toast with them
    const foot = [Tx.FIRST_WORD[I.name], ...Object.values(Tx.KEEPERS[I.name] || {}).flat(), ...Object.values(Tx.FOLK[I.name] || {}).flatMap((F) => [F.who, F.line]), Tx.KEEPSAKES[I.name]?.line, ...(k === 'north' ? [Tx.SPRINGS.in] : [])];
    for (const s of foot.length > 19 ? foot : [null]) expect(s && doc.includes(s), `${what}: a line on foot is missing, or not as docs/far-sea-text.md has it: ${s}`);
    // the save: found by its key; a wreck comes to it; an old save's name and sight of the bare island let go, the rest kept
    const key = R.recordKey('far', I), kept = R.normalizeFar(JSON.parse(JSON.stringify({ ...R.normalizeFar(null), ports: [key], last: key, seen: [key] })));
    expect(R.portFound(kept, I) && !R.portFound(kept, far.harbour) && !R.portFound(R.normalizeFar(null), I) && kept.last === key && kept.seen.includes(key), `${what}: found or last docked at doesn't come through a save`);
    expect(JSON.stringify(R.voyageEnds('wreck', kept)) === JSON.stringify({ port: key, gold: 'lost' }), `${what}: a wreck after docking there should come to it`);
    const old = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], sea: 'far', far: { open: true, trips: 1, stores: 3, names: { [key]: 'Fair Isle', 'far:3': 'Gull Rock' }, seen: [key, 'far:3'], harbour: true, last: 'far:0' }, voyage: null });
    expect(!(key in old.far.names) && old.far.names['far:3'] === 'Gull Rock' && old.far.seen.join() === 'far:3' && old.far.last === 'far:0' && old.far.harbour && !old.far.ports.length, `${what}: an old save should let go of the name and sight of its island, and nothing else: ${JSON.stringify(old.far)}`);
    expect(!flowerOf(I) && flowerFrom(I), `${what}: should have no flower now, and still say which grew there, for a page pressed before it was a village`);
    notes.push(`${T.name} on island ${I.id}, ${Math.round(m)} m by water (${spare(m).toFixed(1)} days to spare)`);
  }
  expect(R.normalizeFar({ ports: ['far:3', 'far:7', 'far:7', 4, null] }).ports.join() === 'far:7' && R.normalizeFar({ ports: 'far:7' }).ports.length === 0, 'a bad list of villages found should be made good');

  // ---- nothing but talk there: no work, no house, no Sable; and by their keys, never their bare numbers (some home island's too)
  const port = src('far-port.js');
  expect(/houseCard\(\) \{\s*const n = this\.atHarbour \?/.test(port) && /if \(!this\.atHarbour \|\|/.test(port) && /\|\| this\.scene \|\| !this\.atHarbour\) return;/.test(port), "the house, Sable's line and the quay's cards should be the harbour's alone (far-port.js atHarbour)");
  expect(/for \(const I of this\.far\.world\.ports\)/.test(port) && /R\.ports\.push\(key\)/.test(port), 'every far port should be docked at, and a village found by its key (far-port.js)');
  const walk = walkableNames();
  // (on foot, 24.7's other half: held by the town groups, their records kept by island number and never by name)
  expect(walk && both.every(([k, I]) => walk.includes(I.name) && townKey(I) === R.VILLAGE_KEYS[k]), "a village can't be walked, or its town's record isn't kept as its island's is");
  return notes.join('; ');
}

/**
 * The far sea's game side (Phase 24.2: far.js, far-crossing.js, far-text.js; the `far` group): which sea is live, the
 * edge and the crossing, the save, provisions bought and used, the lines. `far` and `home` are the two
 * Worlds. Pushes what is wrong onto `errors`; returns a note.
 */
export async function farGame(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR, WORLD_HALF, EDGE, DAY_LENGTH } = await load('config.js');
  const R = await load('far-rules.js');
  const Z = await load('sea-zones.js');
  const Wv = await load('waves.js');
  const { migrate } = await load('save.js');
  const { FAR_TEXT } = await load('far-text.js');
  const src = (f) => source[join(SRC, f)] || '';
  const game = src('game.js'), farJs = src('far.js'), crossJs = src('far-crossing.js');

  // ---- which sea is live: the waves follow the sea the crossing makes live, on the CPU and in every shader that follows it
  const H = Z.HOME_SEA, F = Z.FAR_SEA, P = far.harbour, k = [1, 1, 0];
  expect(Wv.waveSea() === H, 'the waves should follow the home sea until a crossing says otherwise');
  const hf = [...H.waveFactors(P.x, P.z, k)], ff = [...F.waveFactors(P.x, P.z, k)], plain = [0, 2200];
  const same = JSON.stringify(H.waveFactors(plain[0], plain[1], k)) === JSON.stringify(F.waveFactors(plain[0], plain[1], k));
  Wv.updateWaves(37.5, 0.8, 0.6, 1);
  const homeH = Wv.waveHeight(P.x, P.z), homePlain = Wv.waveHeight(plain[0], plain[1]);
  const mat = Wv.followSea({ vertexShader: `a\n${Wv.WAVE_GLSL}\nb`, fragmentShader: `${Wv.WAVE_GLSL}`, needsUpdate: false });
  Wv.setWaveSea(F);
  const farH = Wv.waveHeight(P.x, P.z), farPlain = Wv.waveHeight(plain[0], plain[1]);
  const onFar = mat.needsUpdate && mat.vertexShader.includes(F.glsl) && mat.fragmentShader.includes(F.glsl) && !mat.vertexShader.includes(H.glsl) && Wv.waveUniforms.uSeaZone.value === F.at;
  const late = Wv.followSea({ vertexShader: Wv.WAVE_GLSL, fragmentShader: '' });
  const lateOk = late.vertexShader.includes(F.glsl);
  Wv.setWaveSea(H);
  const back = mat.vertexShader === `a\n${Wv.WAVE_GLSL}\nb` && mat.fragmentShader === Wv.WAVE_GLSL && Wv.waveUniforms.uSeaZone.value === Z.ZONE_AT && Wv.waveHeight(P.x, P.z) === homeH;
  expect(JSON.stringify(hf) !== JSON.stringify(ff) && farH !== homeH && same && farPlain === homePlain, `the CPU's waves don't follow the live sea: at the far harbour ${homeH.toFixed(3)} m at home, ${farH.toFixed(3)} m out there (their zones ${JSON.stringify(hf)} and ${JSON.stringify(ff)})`);
  expect(onFar && lateOk && back, "a shader that follows the sea (waves.js followSea) isn't given the live sea's zone code and centres, or isn't given the home sea's back");
  expect((src('ocean.js').match(/followSea\(/g) || []).length === 1 && (src('world.js').match(/= followSea\(ringMaterial\(/g) || []).length === 2, "the ocean's shader and the surf's (world.js) should follow the live sea");
  expect(/setWaveSea\(W\.zones\)/.test(farJs) && /setShoreMap\(/.test(farJs) && /g\.streamer = /.test(farJs), 'far.js useSea should switch the waves, the shallows and the islands drawn');
  // the sea loop asks the live sea's world and zones; everything kept by an island's id stays on the home world
  expect(/get seaWorld\(\) \{ return this\.far\?\.out \? this\.far\.world : this\.world; \}/.test(game)
    && /boat\.simulate\([^;]*this\.seaWorld/.test(game) && /const Z = this\.seaWorld\.zones;/.test(game) && /this\.seaWorld\.near\(b\.x, b\.z\)/.test(game)
    && !/\b(bandAt|zoneWeather)\(/.test(game.replace(/Z\.(bandAt|zoneWeather)\(/g, '')), "game.js's sea loop should sail, weather and treasure-hunt the live sea (seaWorld, its zones)");
  expect(/const home = this\.mode !== 'title' && !this\.far\?\.away;/.test(game) && /const away = !!this\.far\?\.away;/.test(game), "out there the home sea's systems and spots should keep still (game.js: far.away)");
  expect(/seaWorld/.test(src('rough-water.js')) && /g\.far\?\.away/.test(src('rough-water.js')), 'rough water should ask the live sea for open water, and send no growler past the edge');

  // ---- the edge: every edge of the home sea leads out, only the far sea's near (west) edge leads home; its current is boat.js's
  const at = EDGE - 10; // (in the current)
  const homeEdges = [[WORLD_HALF - at, 0], [-WORLD_HALF + at, 300], [100, WORLD_HALF - at], [0, -WORLD_HALF + at]].map(([x, z]) => R.edgeLeadsTo('home', x, z, WORLD_HALF));
  const farEdges = [[-FAR.half + at, 0], [FAR.half - at, 0], [0, FAR.half - at], [0, -FAR.half + at], [-FAR.half + at, FAR.half - at - 50]].map(([x, z]) => R.edgeLeadsTo('far', x, z, FAR.half));
  expect(homeEdges.every((t) => t === 'far') && farEdges.join() === 'home,,,,home' && R.edgeLeadsTo('home', 0, 0, WORLD_HALF) === null && R.edgeLeadsTo('far', FAR.wayIn.x, FAR.wayIn.z, FAR.half) === null,
    `the edges lead to the wrong places: home ${homeEdges.join()}, far (west, east, south, north, north-west) ${farEdges.join()}`);
  const ways = [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]];
  expect(ways.every(([x, z, h]) => R.outward(x * 5000, z * 5000) === h) && FAR.wayIn.heading === R.outward(5000, 0), 'the way out across an edge is not straight across it');
  expect(!R.inCurrent(FAR.wayIn.x, FAR.wayIn.z, FAR.half) && R.inCurrent(WORLD_HALF - EDGE + 1, 0, WORLD_HALF) && !R.inCurrent(WORLD_HALF - EDGE - 1, 0, WORLD_HALF), "the way in is in the far edge's current, or the current is not EDGE from the edge");
  expect(/mayCross\(\{ ship: st\.restore\?\.ship, stores: this\.R\.stores, restore: st\.restore \}\)/.test(farJs) && /edgeLeadsTo\(this\.live/.test(farJs), 'far.js should offer the crossing only where an edge leads somewhere, and only to a ship mayCross lets through');

  // ---- the crossing: two days on, out; home at dusk if it can; the crossing's days taken only at its end; the scene ends where it should
  const out = R.crossingEnds('far', 12, 0.3), home1 = R.crossingEnds('home', 12, 0.3), home2 = R.crossingEnds('home', 12, 0.9);
  expect(out.day === 12 + FAR.stores.crossing && out.dayT === 0.3 && home1.day === 12 && home1.dayT === FAR.crossing.dusk && home2.day === 12 && home2.dayT === 0.9, 'the calendar after a crossing: out, the crossing\'s days on; home, at dusk if it is not past it');
  expect(FAR.crossing.seconds >= 40 && FAR.crossing.seconds <= 90 && FAR.crossing.close + FAR.crossing.lift < FAR.crossing.seconds, "the crossing's scene should be about a minute, the haze in and out inside it");
  const run = (FAR.crossing.seconds - FAR.crossing.close) * FAR.crossing.speed, runStart = FAR.wayIn.x - run;
  expect(-runStart < FAR.half - EDGE && far.heightAt(runStart, FAR.wayIn.z) < -3 && !far.rockHit(runStart, FAR.wayIn.z, 10), `the crossing's run in to the way in starts at x ${Math.round(runStart)}: it should be open water inside the far edge's current`);
  expect(/R\.stores = afterCrossing\(R\.stores\)/.test(farJs) && /R\.open = true;/.test(farJs) && /R\.trips\+\+/.test(farJs) && /crossingEnds\(to, st\.day, st\.dayT\)/.test(crossJs), "far.js should take the crossing's days from the lockers at its end, and open the edge; the scene should move the calendar by crossingEnds");
  expect(/voyageEnds\(C\.why === 'stores' \? 'stores' : 'turn', R\)/.test(farJs) && /voyageEnds\('wreck', this\.R\)/.test(farJs) && /this\.far\?\.away\) this\.wreckPort = this\.far\.wrecked\(\)/.test(game), 'the crossing home and a wreck out there should end as voyageEnds says');

  // ---- provisions by the day: used only out there, at the helm; out, the crew turn her for home
  let st = FAR.stores.lockers, days = 0, gone = null;
  for (let t = 0; t < DAY_LENGTH * 12; t += 1 / 30) { st = R.useStores(st, 1 / 30); if (R.storesOut(st)) { gone = t; break; } days = Math.max(days, R.daysLeft(st)); }
  expect(gone != null && Math.abs(gone - DAY_LENGTH * FAR.stores.lockers) < 1 && R.daysLeft(FAR.stores.lockers - 0.01) === FAR.stores.lockers && R.daysLeft(0.001) === 1 && R.daysLeft(0) === 0, `full lockers should last ${FAR.stores.lockers} days of ${DAY_LENGTH} s (gone after ${gone} s)`);
  expect(/if \(!this\.out \|\| this\.crossing \|\| g\.mode !== 'sailing'\) return;\s*const was = daysLeft\(R\.stores\);\s*R\.stores = useStores\(R\.stores, dt\);/.test(farJs) && /storesOut\(R\.stores\)[\s\S]{0,80}this\.cross\('home', 'stores'\)/.test(farJs), 'provisions should go by the second only out there at the helm, and running out should turn her for home');
  expect(/buyStores\(R\.stores, st\.banked, days\)/.test(farJs) && /st\.restore\?\.ship !== 'his'/.test(farJs) && /shelfAt\(I\) \{ return !!I && \(I === this\.game\.world\.home && canSwitch\([^)]*\) \|\| !!this\.world\?\.ports\.includes\(I\)\); \}/.test(farJs), 'provisions should be bought at Port Haven once she has sailed with Grandma, and at a far port, and nowhere else; for his ship only');

  // ---- the save: an old save is home with nothing open; out there, a reload is out there; mid-crossing, at the edge it left
  const old = migrate({ banked: 5, discovered: [0] });
  expect(old.sea === 'home' && JSON.stringify(old.far) === JSON.stringify(R.normalizeFar(null)), 'an old save should load in the home sea with nothing of the far sea open');
  const there = migrate(JSON.parse(JSON.stringify({ sea: 'far', far: { open: true, trips: 1, stores: 3.5, seen: ['far:15'] }, voyage: { x: -3900, z: 40, heading: 1.5 } })));
  expect(there.sea === 'far' && there.far.open && there.far.stores === 3.5 && there.far.seen.join() === 'far:15', 'a save out there should load out there, its stores and what was seen kept');
  const from = { from: 'home', x: WORLD_HALF - 200, z: 12, heading: Math.PI / 2 };
  const mid = R.voyageAt('home', { x: 9000, z: 0, heading: 0 }, from), midFar = R.voyageAt('far', { x: -4500, z: 0, heading: 1 }, { ...from, from: 'far', x: -4800 });
  const plainAt = R.voyageAt('far', { x: 10, z: 20, heading: 3 });
  expect(mid.sea === 'home' && mid.x === from.x && mid.z === from.z && mid.heading === from.heading && midFar.sea === 'far' && midFar.x === -4800 && plainAt.sea === 'far' && plainAt.x === 10, 'a save mid-crossing should be at the edge it left, in the sea it left');
  expect(R.edgeLeadsTo(mid.sea, mid.x, mid.z, WORLD_HALF) === 'far', 'a save mid-crossing out should load at an edge that leads out again');
  expect(/sea: 'home', far: normalizeFar\(null\)/.test(game) && /d\.sea = s\.sea; d\.far = s\.far;/.test(game) && /s\.sea = seaOfSave\(d\.sea\); s\.far = normalizeFar\(d\.far\);/.test(game)
    && /this\.far \? this\.far\.voyageAt\(\)/.test(game) && /d\.sea = at\.sea;/.test(game) && /if \(this\.far\?\.load\(v\)\)/.test(game) && /d\.far = normalizeFar\(d\.far\);\s*d\.sea = seaOfSave\(d\.sea\);/.test(src('save.js')),
  'the save should carry state.sea and state.far (freshState, knowledge, continueGame, migrate), a voyage should be saved where voyageAt says, and a save out there loaded out there');
  expect(/game\.mode === 'crossing'\) game\.saveVoyage\(\)/.test(src('main.js')), 'closing the tab mid-crossing should save the voyage (at the edge it left)');

  // ---- far islands ashore (24.4): landed on from the sea out there, their records and flowers by their far key, named from the beach
  const ashoreSrc = src('ashore/ashore.js');
  expect(/const out = !!this\.far\?\.out && !this\.far\.crossing;/.test(game) && /\(!away \|\| out\) && this\.ashore/.test(game) && !/this\.far\.interaction\(/.test(game), 'out there a far island should be landed on as any island is (ashore.interaction), with no stand-in prompt at sea');
  expect(/this\.game\.seaWorld\.near\(x, z\)/.test(ashoreSrc), 'the landing should look for an island in the sea the boat is in (game.seaWorld)');
  expect(/keyOf\(I\) \{ return recordKey\(this\.far \? 'far' : 'home', I\); \}/.test(ashoreSrc) && /const k = this\.keyOf\(I\);\s*return \(A\[k\] =/.test(ashoreSrc), 'a far island\'s record should be kept under its far key (ashore.js progress, keyOf)');
  expect(/id = this\.ashore\.keyOf\(I\)/.test(src('ashore/flower-play.js')), 'a far island\'s flower should be picked under its far key (flower-play.js)');
  expect(/if \(this\.far\) this\.offerName\(I\);/.test(ashoreSrc) && /this\.game\.far\.landed\(I\)/.test(ashoreSrc), 'standing on a far island\'s beach should bring up its naming card (far.landed)');
  expect(/this\.far \? null : this\.game\.rival\?\.landEncounter\(I\)/.test(ashoreSrc) && /!this\.far \? quests\.itemsOn|quests && !this\.far \?/.test(ashoreSrc), 'no race and no quest item should wait on a far island (their ids are the far sea\'s own)');

  // ---- the lines (far-text.js, the approved words): every one asked for, by its key, somewhere
  const users =['far.js', 'far-port.js', 'far-sable.js', 'world.js', 'ui/port.js', 'far-crossing.js', 'ui/stores.js', 'ui.js', 'game.js', 'ui/far-chart.js', 'ui/book.js', 'ashore/cairn-play.js', 'sea-events.js', 'reports.js'].map(src).join('\n');
  const leaves = [];
  const walk = (o, path) => { for (const [k, v] of Object.entries(o)) { if (Array.isArray(v) || typeof v === 'string') leaves.push([...path, k]); else walk(v, [...path, k]); } };
  walk(FAR_TEXT, []);
  // (the harbour's talk is asked for by the key harborTalk gives: farHarbour asks that every one is said)
  const unused = leaves.filter((p) => (p[1] !== 'talk' || p.length < 4) && p[0] !== 'call' && p[0] !== 'crew').filter((p) => !p.every((k) => new RegExp(`[.\\[]${k}\\b|'${k}'`).test(users)));
  expect(!unused.length, `far-text.js lines nothing asks for: ${unused.map((p) => p.join('.')).join(', ')}`);
  // (as docs/far-sea-text.md has them: a line changed in one is changed in both)
  const doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\n> ?/g, ' ').replace(/\s+/g, ' ');
  for (const k of ['name', 'banner', 'prompt', 'eyebrow', 'title', 'page', 'sign', 'after']) expect(doc.includes(FAR_TEXT.cairn[k]), `his cairn's ${k} is not as docs/far-sea-text.md has it: "${FAR_TEXT.cairn[k]}"`);
  for (const k of ['news', 'keeps', 'wayIn']) expect(doc.includes(FAR_TEXT.sea[k]), `the living sea's line "${FAR_TEXT.sea[k]}" is not in docs/far-sea-text.md`);
  expect(!/^\W*placeholder/im.test(src('far-text.js')), 'far-text.js holds the approved words: no line should be a placeholder');

  return `the waves on the live sea (${farH.toFixed(2)} m at the far harbour out there, ${homeH.toFixed(2)} m with the home sea's zones), the edges, the crossing, provisions (${FAR.stores.lockers} days last ${FAR.stores.lockers * DAY_LENGTH} s), saves old, out there and mid-crossing, ${leaves.length} lines all used`;
}

/**
 * His last cairn (Phase 24.5: ashore/far-cairn.js, ashore/cairn-play.js; the `far` group): on one far island and no
 * other in either sea; from eight landings on dry sand near where you land, clear of everything there, and walked to
 * by the test climber from the landing; on the beach at sea, towards the way in; its page kept in the save and shown
 * escaped; the island's name his, nobody's to give or use again. Pushes what is wrong onto `errors`; returns a note.
 */
export async function farCairn(far, home, climber, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR, ASHORE } = await load('config.js');
  const { CAIRN, CAIRN_AT_SEA, LIFTED, STONES, PAGE_Y, cairnAtSea } = await load('ashore/far-cairn.js');
  const { drawnHeight } = await load('island-forms.js');
  const { FAR_TEXT } = await load('far-text.js');
  const R = await load('far-rules.js');
  const src = (f) => source[join(SRC, f)] || '';
  const I = far.cairn, W = FAR.wayIn;

  // ---- one island has it, and it has no name but his
  expect([...far.islands, ...home.islands].filter((J) => J.hisCairn).length === 1 && I.hisCairn, "his cairn should be on the cairn's island and no other, in either sea");
  expect(!I.name && !home.islands.some((J) => J.name === FAR_TEXT.cairn.name || J.name === FAR_TEXT.harbor.name) && R.cleanName(FAR_TEXT.cairn.name) === FAR_TEXT.cairn.name, `${FAR_TEXT.cairn.name} or ${FAR_TEXT.harbor.name} is an island in the home sea already`);
  const farJs = src('far.js'), pageJs = src('ui/far-chart.js');
  expect(/called\(I\) \{ return nameOf\(this\.R, I\) \|\| \(I\?\.hisCairn \? T\.cairn\.name : I\?\.port \? I\.name : null\); \}/.test(farJs) && /I\.hisCairn && T\.cairn\.banner/.test(farJs), "far.js should call the cairn's island by his name for it, and say so as it is sighted");
  expect(/if \(I\.hisCairn\) \{ this\.drawHisName\(/.test(pageJs) && /T\.chart\.his/.test(pageJs), "the far page should letter the cairn's island in his hand, named by him");

  // ---- ashore, landed on from every eighth of the way round
  let walked = 0, furthest = 0;
  for (let k = 0; k < 8; k++) {
    const what = `his cairn, landed on from ${k * 45}° round`, L = await worldLayout(I, Math.atan2(W.z - I.z, W.x - I.x) + (k * Math.PI) / 4), C = L.hisCairn;
    if (!C) { errors.push(`${what}: no place for it`); continue; }
    const from = Math.hypot(C.x - L.spawn.x, C.z - L.spawn.z);
    furthest = Math.max(furthest, from);
    expect(C.place === 'shore' && L.T.groundTag(C.x, C.z) === 'sand' && L.T.groundAt(C.x, C.z) > 0.2, `${what}: it should stand on dry sand (${C.place}, ${L.T.groundTag(C.x, C.z)}, ${L.T.groundAt(C.x, C.z).toFixed(2)} m)`);
    expect(from < 20, `${what}: ${from.toFixed(1)} m from where you land, too far to come on by yourself`);
    const near = (p, r) => p && Math.hypot(p.x - C.x, p.z - C.z) < CAIRN.r + r;
    expect(!near(L.piece, L.piece?.r || 0) && !near(L.flower, 0.8) && !near(L.spawn, ASHORE.radius), `${what}: on top of the set piece, the flower or where you land`);
    const reach = Math.hypot(C.stand.x - C.x, C.stand.z - C.z);
    expect(reach <= CAIRN.r + CAIRN.near && reach > STONES[0][0] + ASHORE.radius && Math.abs(L.T.groundAt(C.stand.x, C.stand.z) - C.y) < 0.6, `${what}: where you stand to look at it, you can't lift its stone`);
    // the walk to it, on the level with its stones and pole in it, and a step in to where the stone is lifted
    const level = { ...L, colliders: [...L.colliders, ...(L.piece?.colliders || []), ...C.colliders], groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
    const node = (x, z) => ({ type: 'ground', x, z, y: L.T.groundAt(x, z) }), route = generatedRoute(L), bad = errors.length;
    let on = 0;
    if (C.way.length) route.forEach((p, i) => { if (Math.hypot(p.x - C.way[0][0], p.z - C.way[0][1]) < Math.hypot(route[on].x - C.way[0][0], route[on].z - C.way[0][1])) on = i; });
    climber(level, [...route.slice(0, on + 1), ...C.way.map(([x, z]) => node(x, z)), node(C.stand.x, C.stand.z)], what, errors, 3);
    if (errors.length === bad) walked++;
  }
  expect(LIFTED.stand > STONES[0][0] && PAGE_Y > 0.8 && PAGE_Y < 1.4, 'the top stone should be in reach of the hands of someone standing at the stack');

  // ---- at sea: on the beach, above the water, on the side you come from
  const at = cairnAtSea(I, drawnHeight(I)), d = Math.hypot(W.x - I.x, W.z - I.z);
  expect(at && at.y > 0.4 && at.y < 3 && (at.x * (W.x - I.x) + at.z * (W.z - I.z)) / d > I.r * 0.4, `at sea it should stand on the beach that faces the way in: ${JSON.stringify(at)}`);
  expect(/if \(F\.hisCairn\) this\.buildCairnSea\(/.test(src('world.js')) && CAIRN_AT_SEA > 1, 'world.js should build it at sea, on its island');

  // ---- the page: kept the first time it is read and saved at once, there to read again, his words as text; old saves have not read it
  const play = src('ashore/cairn-play.js'), story = src('ui/story.js');
  expect(/first = !R\.cairn;\s*if \(first\) \{\s*R\.cairn = true;[\s\S]{0,80}g\.saveVoyage\(\);/.test(play) && /page: \{ text: T\.page, sign: T\.sign \}/.test(play) && /if \(first\) g\.ui\.toast\(T\.after/.test(play), 'the page should be kept and saved the first time it is read, and shown every time');
  expect(/esc\(page\.text\)/.test(story) && /esc\(page\.sign\)/.test(story), 'showFound should escape a page and its sign-off');
  expect(R.normalizeFar({ open: true, trips: 2 }).cairn === false && R.normalizeFar({ cairn: true }).cairn === true && R.normalizeFar(JSON.parse(JSON.stringify(R.normalizeFar({ cairn: true })))).cairn === true, 'whether the page has been read should be kept in state.far, and an old save has not read it');
  return `his cairn on island ${I.id} (${FAR_TEXT.cairn.name}) and no other, on sand ${furthest.toFixed(1)} m at most from the landing, walked to from ${walked} of 8 landings, at sea on the beach ${at?.y.toFixed(1)} m up`;
}

/**
 * The chart's far page and naming (Phase 24.3: far-rules.js, far.js, ui/far-chart.js; the `far` group): which islands
 * you name and what a name may be, a name kept by the island's id and changed only in port, the map finished once
 * every one is named, the page's grid inked and kept, the save, names shown escaped, and the home chart as it was.
 * `far` and `home` are the two Worlds. Pushes what is wrong onto `errors`; returns a note.
 */
export async function farChart(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR_TEXT } = await load('far-text.js');
  const { FAR, SECRET_ISLANDS } = await load('config.js');
  const R = await load('far-rules.js');
  const { NAMES } = await load('eruption-text.js');
  const { migrate } = await load('save.js');
  const src = (f) => source[join(SRC, f)] || '';
  const farJs = src('far.js'), chartJs = src('ui/chart.js'), pageJs = src('ui/far-chart.js'), game = src('game.js');

  // ---- which islands you name: every one but the harbour and the two villages (their towns' names) and his cairn's (he named it); no reef
  const mine = far.islands.filter((I) => R.nameable(I, far));
  expect(!R.nameable(far.harbour, far) && !R.nameable(far.cairn, far) && far.reefs.every((I) => !R.nameable(I, far)) && Object.values(far.villages).every((I) => !R.nameable(I, far)) && mine.length === far.islands.length - 4,
    `the islands you name should be every far island but the harbour, the villages and the cairn's (${mine.length} of ${far.islands.length})`);

  // ---- a name: made good, never one in use in either sea, kept by the island's id; its own name is not in its way
  const used = (rec) => R.namesInUse(home.islands.map((I) => I.name), Object.values(SECRET_ISLANDS), [NAMES.old, NAMES.new, home.wreck?.name, FAR_TEXT.cairn.name, FAR_TEXT.harbor.name, FAR_TEXT.villages.north.name, FAR_TEXT.villages.south.name], rec.names);
  const A = mine[0], B = mine[1], rec0 = R.normalizeFar(null);
  const a = R.giveName(rec0, A, "  Gran's   Rest ", used(rec0), far);
  expect(a.name === "Gran's Rest" && a.far.names[`far:${A.id}`] === "Gran's Rest" && Object.keys(rec0.names).length === 0 && R.nameOf(a.far, A) === "Gran's Rest" && R.nameOf(a.far, B) === null,
    `a name should be made good and kept under the island's record key, the record it came from untouched: ${JSON.stringify(a)}`);
  const why = (rec, I, text) => R.giveName(rec, I, text, used(rec), far).why || null;
  expect(why(a.far, B, "gran's  REST") === 'taken' && why(a.far, B, 'Port Haven') === 'taken' && why(a.far, B, SECRET_ISLANDS.ridge) === 'taken' && why(a.far, B, NAMES.new) === 'taken' && why(a.far, B, FAR_TEXT.cairn.name) === 'taken' && ['harbor', 'villages.north', 'villages.south'].every((k) => why(a.far, B, k.split('.').reduce((o, p) => o[p], FAR_TEXT).name) === 'taken'),
    'a name in use, in either sea, should not be given to another island');
  expect(why(a.far, A, "GRAN'S REST") === null && why(a.far, B, '<b>x</b>') === 'bad' && why(a.far, B, '') === 'bad' && why(a.far, B, 'x'.repeat(FAR.names.most + 1)) === 'bad'
    && why(a.far, far.harbour, 'Fine Name') === 'not' && why(a.far, far.cairn, 'Fine Name') === 'not' && Object.values(far.villages).every((I) => why(a.far, I, 'Fine Name') === 'not'),
    "an island's own name should not stand in its way; a name that can't be one, or an island you don't name, should be refused");
  const re = R.giveName(a.far, A, 'Kettle Rock', used(a.far), far);
  expect(re.far && R.nameOf(re.far, A) === 'Kettle Rock' && Object.keys(re.far.names).length === 1 && R.recordKey('far', A) === `far:${A.id}`, 'a renamed island should keep one name, under the same record key');
  expect(R.mayRename('docked') && !R.mayRename('sailing') && !R.mayRename('ashore') && !R.mayRename('crossing'), 'a name should be changed in port only, never at sea');

  // ---- the map finished: once every island you name has a name, on the day of the last, and kept
  let rec = rec0, now = 0, day = 0;
  for (const [i, I] of mine.entries()) {
    const n = R.giveName(rec, I, R.suggestNames(I, used(rec))[0], used(rec), far);
    if (!n.far) { errors.push(`island ${I.id} could not be given its own first suggestion (${n.why})`); break; }
    rec = n.far;
    const f = R.finishMap(rec, far, 10 + i);
    if (f.now) { now++; day = f.far.finished; }
    rec = f.far;
    if (i < mine.length - 1 && (R.mapFinished(rec, far) || rec.finished)) { errors.push(`the map is finished with ${i + 1} of ${mine.length} named`); break; }
  }
  const counted = R.namedCount(rec, far);
  expect(now === 1 && day === 10 + mine.length - 1 && R.mapFinished(rec, far) && counted.named === mine.length && counted.of === mine.length, `the map should be finished once, on the day of the last name (${now} times, day ${day})`);
  const later = R.finishMap(R.giveName(rec, A, 'Last Look Isle', used(rec), far).far, far, 99);
  expect(!later.now && later.far.finished === day, 'a name changed after the map is finished should not finish it again, or move its day');
  expect(new Set(Object.values(rec.names).map((n) => n.toLowerCase())).size === mine.length, 'every far island should end with a name of its own');

  // ---- the page's grid: inked round the boat, kept packed, and nothing else on it
  const bits = R.blankMap(), C = FAR.map.cell, In = FAR.wayIn;
  expect(R.FAR_MAP.res * C >= FAR.half * 2 && R.inkedCells(bits) === 0 && R.unpackMap(R.packMap(bits)).every((v) => v === 0), 'a blank page should have nothing on it');
  const first = R.inkAround(bits, In.x, In.z, FAR.map.ink), again = R.inkAround(bits, In.x, In.z, FAR.map.ink);
  const want = Math.PI * (FAR.map.ink / C) ** 2;
  expect(first > want * 0.85 && first < want * 1.15 && again === 0 && R.inkedCells(bits) === first, `inking round the way in should ink the cells within ${FAR.map.ink} m once (${first}, about ${Math.round(want)} wanted; again ${again})`);
  const { cx, cz } = R.mapCell(In.x, In.z), farCell = R.mapCell(In.x + FAR.map.ink + C * 2, In.z);
  expect(R.isInked(bits, cx, cz) && !R.isInked(bits, farCell.cx, farCell.cz) && !R.isInked(bits, -1, cz) && !R.isInked(bits, R.FAR_MAP.res, cz), 'the cell the boat is in should be inked, and nothing further off or off the page');
  const corner = R.blankMap();
  R.inkAround(corner, FAR.half - 10, FAR.half - 10, FAR.map.ink); R.inkAround(corner, -FAR.half + 10, -FAR.half + 10, FAR.map.ink);
  for (let x = -FAR.half + 30; x < FAR.half; x += 40) R.inkAround(bits, x, 0, FAR.map.ink); // (a run right across the sea)
  const packed = R.packMap(bits), back = R.unpackMap(packed);
  expect(back.length === bits.length && back.every((v, i) => v === bits[i]) && packed.length < 2400 && R.inkedCells(corner) > 0, `the page should pack and unpack as it was, small (${packed.length} characters), its corners inkable`);
  const cross = [...Array(R.FAR_MAP.res).keys()].every((x) => R.isInked(bits, x, R.mapCell(0, 0).cz));
  expect(cross, 'a run right across the far sea should leave an unbroken band of ink');
  expect(['', 'not base64 !!', R.packMap(new Uint8Array(10)), null, 42].every((s) => R.inkedCells(R.unpackMap(s)) === 0 && R.unpackMap(s).length === bits.length), 'a page that is not one should unpack blank');

  // ---- the save: names, the page and the day it was finished come back as they went; an old save has none
  const saved = migrate(JSON.parse(JSON.stringify({ sea: 'far', far: { ...rec, open: true, map: packed } })));
  expect(saved.far.map === packed && saved.far.finished === day && JSON.stringify(saved.far.names) === JSON.stringify(rec.names), 'a save should keep the far page, its names and the day it was finished');
  const old = migrate({ banked: 5, discovered: [0], far: { open: true, names: { 'far:3': 'Fine Isle' } } });
  expect(old.far.finished === null && old.far.map === null && old.far.names['far:3'] === 'Fine Isle', "a save from before the far page should load with no page drawn, its names kept");
  expect(R.normalizeFar({ finished: 'soon' }).finished === null && R.normalizeFar({ finished: 0 }).finished === null && R.normalizeFar({ finished: 12.7 }).finished === 12, 'a bad finished day should be made good');

  // ---- the game's side: inked out there as she sails and kept at once; names given, kept and saved at once; changed only in port
  expect(/const now = daysLeft\(R\.stores\);\s*this\.inkWake\(dt\);/.test(farJs) && /inkAround\(this\.mapBits\(\), b\.x, b\.z, FAR\.map\.ink\)\) \{\s*this\.R\.map = packMap\(this\.bits\);/.test(farJs),
    'far.js should ink the far page round the boat only out there at the helm, and keep it in the record at once');
  expect(/this\.R\.names = r\.far\.names;/.test(farJs) && /if \(g\.mode === 'docked'\) g\.savePortState\(\); else g\.saveVoyage\(\);\s*return r\.name;/.test(farJs) && /events\.emit\('name', I, r\.name\)/.test(farJs),
    'far.js setName should keep a name in the record, save at once and say so (the `name` event)');
  expect(/if \(!mayRename\(this\.game\.mode\)\) \{ this\.game\.ui\.toast\(T\.chart\.notHere/.test(farJs) && /rename \? !own \|\| !mayRename\(g\.mode\) : own/.test(farJs), 'a name should be changed only in port, and a first name only given to an island with none');
  expect(/usedNames\(\) \{[\s\S]{0,120}namesInUse\(w\.islands\.map\(\(I\) => I\.name\), Object\.values\(SECRET_ISLANDS\), \[NAMES\.old, NAMES\.new, w\.wreck\?\.name, T\.cairn\.name, T\.harbor\.name, T\.villages\.north\.name, T\.villages\.south\.name\], this\.R\.names\)/.test(farJs),
    "the game's names in use should be every name in the home sea (its islands, the secret ones, Saltmarsh's two, the wreck), the four the far sea has already (his cairn's, the harbor's, the villages') and those given");
  expect(/if \(acts\.pause && this\.ui\.isNameOpen\)/.test(game) && /\|\| this\.ui\.isNameOpen;/.test(game) && !/noChart/.test(game), 'the naming card should stop the game while it is up and close with Escape; the chart should open out there');

  // ---- names shown escaped: never into the page as HTML unescaped (the card sets them as text, the canvas draws them)
  const htmlIn = (text) => [...text.matchAll(/innerHTML\s*=([\s\S]*?);\n/g)].flatMap((m) => [...m[1].matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]));
  const loose = [...htmlIn(pageJs), ...htmlIn(farJs)].filter((e) => !/^esc\(/.test(e.trim()));
  expect(!loose.length, `the far page and far.js should escape everything they put into the page as HTML: ${loose.join(', ')}`);
  expect([...farJs.matchAll(/\btext: ([^,}]+)/g)].every((m) => /^esc\(|^T\.name\.text$/.test(m[1].trim())), "far.js should escape every card item's text (showFound's items are HTML)");
  expect(/\.textContent = title;/.test(pageJs) && /b\.textContent = s;/.test(pageJs) && !/innerHTML/.test(pageJs.match(/showNameCard\([\s\S]*?\n  \}/)?.[0] || 'innerHTML'), 'the naming card should set its title and suggestions as text');
  expect(R.cleanName('<i>Isle</i>') === null && R.cleanName('Rock &amp; Roll') === null && R.cleanName('"Quoted"') === null, 'a name should never hold what HTML would read: only an apostrophe gets past cleanName, and it is escaped');

  // ---- the home chart: drawn as it was unless the far page is showing; the chart opens at the sea you are in
  expect(/drawMap\(now\) \{\s*if \(this\.map\.page === 'far'\) return this\.drawFarMap\(now\);/.test(chartJs) && /this\.map\.page = this\.game\.far\?\.away \? 'far' : 'home';/.test(pageJs)
    && /btn\.classList\.toggle\('hidden', !this\.farPageOpen\)/.test(pageJs) && /get farPageOpen\(\) \{ return !!\(this\.game\.state\?\.far\?\.open \|\| this\.game\.far\?\.away\); \}/.test(pageJs),
    'the chart should open at the sea you are in, the far page only past the edge, and the button to turn to it only once the edge has been crossed');
  expect(/mapHalf\(\) \{ return this\.map\.page === 'far' \? FAR\.half : WORLD_HALF; \}/.test(pageJs) && /const x0 = X\(-WORLD_HALF\), y0 = Y\(-WORLD_HALF\), ws = WORLD_HALF \* 2 \* z;/.test(chartJs),
    "the home chart should keep the home sea's size (mapHalf: WORLD_HALF on the home page)");

  return `${mine.length} far islands to name (the harbour and the cairn's are not yours), names kept by id and changed in port, the map finished on the last; the far page ${R.FAR_MAP.res}² cells of ${C} m (${packed.length} characters packed, across the sea), names shown escaped`;
}
