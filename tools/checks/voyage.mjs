// The far sea put together (Phase 24.8): Wren's calls (far-calls.js: every bearing round the compass has one, the right side
// named, a reef only when it is ahead), his crew's lines out there (each of the six three, each said once, Wren's only while three
// islands are left to name, none by anybody not aboard), and Grandma's news of it (home-news.js: each piece when it happens and
// not before, never part of "everything" her shawl waits for, each five names once). All of it as docs/far-sea-text.md has
// it, through a save and a reload; and an old save has none of it. The far sea itself is the `far` group's.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, load, source } from './lib/source.mjs';

export default async function voyage() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const src = (f) => source[join(SRC, f)] || '';
  const C = await load('far-calls.js'), { FAR_TEXT: T, fillFar } = await load('far-text.js'), { FAR } = await load('config.js');
  const { CREW_IDS } = await load('crew-rules.js'), { CREW_LINES } = await load('crew-text.js');
  const { normalizeFar, VILLAGE_KEYS } = await load('far-rules.js'), { migrate } = await load('save.js');
  const N = await load('home-news.js'), { NEWS_LINES, countWord } = await load('home-text.js');
  const { topicOf } = await load('pen-pal-rules.js'), { PEN_PAL } = await load('pen-pal-text.js');
  const { HONOUR_LIST } = await load('honours-rules.js'), { HONOUR_TEXT } = await load('honours-text.js');
  const doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\*\*/g, '').replace(/\s+/g, ' ');

  // ---- Wren: a call for land at every bearing, on the side it lies (sailing north, heading pi: east is to starboard)
  const heard = new Set();
  const b = { x: 100, z: -50 };
  for (let h = 0; h < 360; h += 15) for (let a = -180; a < 180; a += 1) {
    const heading = (h * Math.PI) / 180, rel = (a * Math.PI) / 180, to = heading - rel;
    const got = C.relTo(b, heading, b.x + Math.sin(to) * 500, b.z + Math.cos(to) * 500);
    if (Math.abs(Math.sin((got - rel) / 2)) > 1e-6) { errors.push(`relTo: land ${a} degrees off the bow, heading ${h}, reads ${(got * 180) / Math.PI}`); h = 360; break; }
    const call = C.callFor(got), c = C.landCall(got);
    heard.add(c.line);
    if (/[{}]|undefined/.test(call)) errors.push(`Wren's call for land ${a} degrees off the bow has a blank in it: "${call}"`);
    if (Math.abs(a) > 17 && Math.abs(a) < 123) expect(call.includes(a < 0 ? 'port' : 'starboard') && !call.includes(a < 0 ? 'starboard' : 'port'), `land ${a} degrees off the bow is called on the wrong side: "${call}"`);
    if (Math.abs(a) < 10) expect(call === T.call.ahead, `land ${a} degrees off the bow: "${call}"`);
    if (Math.abs(a) > 80 && Math.abs(a) < 100) expect(c.line === 'beam', `land abeam (${a} degrees): "${call}"`);
    if (Math.abs(a) > 150) expect(call === T.call.astern, `land behind (${a} degrees): "${call}"`);
  }
  expect([...heard].sort().join() === 'ahead,astern,beam,bow', `Wren's calls heard: ${[...heard].join(', ')}`);
  expect(C.relTo({ x: 0, z: 0 }, Math.PI, 500, 0) > 0, 'sailing north, an island to the east should be to starboard');
  expect(C.callFor(2 * C.POINT) === 'Land! Two points to starboard!' && C.callFor(-6 * C.POINT) === 'Land! Six points to port!', `by the point: "${C.callFor(2 * C.POINT)}", "${C.callFor(-6 * C.POINT)}"`);
  expect(C.callFor(1, true) === T.call.harbor, 'the far harbor has a call of its own');
  expect(C.reefCall(FAR.reefCall - 1, -0.4) === fillFar(T.call.reef, { side: 'port' }) && C.reefCall(FAR.reefCall - 1, 0.4) === fillFar(T.call.reef, { side: 'starboard' }) && !C.reefCall(FAR.reefCall + 1, 0) && !C.reefCall(100, 2), 'a reef is called when it is near and ahead, on its own side, and not else');

  // ---- the crew: three lines each, said once each, by those aboard and nobody else
  expect(Object.keys(T.crew).join() === CREW_IDS.join(), `lines out there for ${Object.keys(T.crew).join(', ')}, and the crew are ${CREW_IDS.join(', ')}`);
  let lines = 0;
  for (const id of CREW_IDS) for (const when of ['cross', 'sea', 'cairn']) {
    const l = T.crew[id]?.[when];
    lines++;
    expect(l && doc.includes(`"${l}"`), `${CREW_LINES[id].name}'s ${when} line is not as docs/far-sea-text.md has it: "${l}"`);
    expect(!/[{}]/.test(C.crewLine(id, when, 'Gull Rock')), `${CREW_LINES[id].name}'s ${when} line has a blank left in it`);
  }
  for (const k of ['ahead', 'bow', 'beam', 'astern', 'reef', 'harbor']) expect(doc.includes(`| ${T.call[k]} |`), `Wren's call "${T.call[k]}" is not as docs/far-sea-text.md has it`);
  const round = (aboard, when, unnamed) => { const said = { cross: [], sea: [], cairn: [] }, out = []; for (let i = 0; i < 20; i++) { const id = C.speaker(aboard, said, when, unnamed); if (!id) break; said[when].push(id); out.push(id); } return out.join(); };
  for (const when of ['cross', 'sea', 'cairn']) {
    expect(round(CREW_IDS, when) === CREW_IDS.join(), `${when}: the six should each speak once: ${round(CREW_IDS, when)}`);
    expect(round(['bram', 'pip'], when) === 'bram,pip' && round([], when) === '', `${when}: only those aboard should speak`);
  }
  expect(!round(CREW_IDS, 'sea', 2).includes('wren') && round(CREW_IDS, 'sea', 3).includes('wren'), 'Wren sees three more islands without a name: not once there are fewer');
  const far = src('far-crew.js'), cross = src('far-crossing.js');
  expect(/'name', \(I, name\) => \{ if \(far\.out && far\.game\.mode !== 'docked'\)/.test(far), 'a name changed in port should not set one of the crew talking (far-crew.js)');
  expect(/crew\.crossing\(/.test(cross) && /crew\.landfall\(\)/.test(cross) && /crew\.atCairn\(/.test(src('ashore/cairn-play.js')) && /crew\.sighted\(I\)/.test(src('far.js')) && /crew\.update\(dt\)/.test(src('far.js')), "something the crew say out there is never asked for");
  // what the six have to say fits between the haze and the land, on the hail's own clock (ui/story.js hailMs)
  const secs = CREW_IDS.reduce((s, id) => s + Math.max(3400, 1500 + T.crew[id].cross.length * 55) / 1000 + 0.6, 0);
  expect(8 + secs < FAR.crossing.seconds - FAR.crossing.lift + 2, `the six take ${secs.toFixed(0)} s on the crossing, too long before land is called`);

  // ---- kept: who has said what comes through a reload; nonsense is made good; an old save's crew have everything to say
  const said = { cross: ['hattie', 'wren'], sea: ['bram'], cairn: [] };
  expect(JSON.stringify(normalizeFar(JSON.parse(JSON.stringify(normalizeFar({ said })))).said) === JSON.stringify(said), "who has said what doesn't come through a save");
  expect(JSON.stringify(normalizeFar({ said: { cross: 'all', sea: ['pip', 'pip', 4, '<b>'] } }).said) === '{"cross":[],"sea":["pip"],"cairn":[]}', 'a bad record of who has said what should be made good');
  const old = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], far: { open: true, trips: 2, stores: 3, names: { 'far:1': 'A' }, seen: ['far:1'], cairn: true, told: [] }, sea: 'far', voyage: null });
  expect(old.far.trips === 2 && old.far.cairn && !old.far.said.cross.length, 'a save from before 24.8 should keep its far sea, with the crew yet to speak');

  // ---- Grandma: each piece as it happens, and none before
  const news = (f, noted = {}) => N.happened({ far: f ? normalizeFar(f) : undefined, home: { noted } }).filter((k) => k.startsWith('far:')).join();
  const names = (n) => ({ names: Object.fromEntries(Array.from({ length: n }, (_, i) => [`far:${i + 40}`, `Isle ${'abcdefghijklmnopqrstuvwxyz'[i]}`])) });
  expect(news(null) === '' && news({}) === '' && news({ stores: 8, told: ['own'] }) === '', 'a captain who has not crossed has far news to tell');
  for (const [f, want, noted] of [[{ trips: 1 }, 'far:crossed'], [{ cairn: true }, 'far:cairn'], [names(1), 'far:named'], [names(4), 'far:named'], [names(5), 'far:named,far:names5'], [names(12), 'far:named,far:names10'], [names(25), 'far:named,far:names25'],
    [{ ...names(26), finished: 40 }, 'far:named,far:map'], [{ harbour: true }, ''], [{ harbour: true, raced: 'lost', quay: true }, 'far:harbor'], [{ house: FAR.house.shares - 1 }, ''], [{ house: FAR.house.shares }, 'far:house'],
    [{ ports: [VILLAGE_KEYS.north] }, 'far:north'], [{ ports: [VILLAGE_KEYS.south] }, 'far:south'], [{}, 'far:russet,far:stores', { 'far:russet': 3, 'far:stores': 4 }]]) expect(news(f, noted) === want, `news of ${JSON.stringify(f).slice(0, 70)}: ${news(f, noted)}, not ${want}`);
  const mine = N.NEWS.filter((n) => n.key.startsWith('far:'));
  expect(mine.length === 10 + N.NAME_FIVES.length && mine.every((n) => n.far && !N.READY_KEYS.includes(n.key)), '"everything she can be told" should not wait on a second sea');
  const rows = [...readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').matchAll(/^\| \d+ \| `(far:\w+)` \| (.*?) \| "(.*)" \|$/gm)];
  expect(rows.length === 11 && rows.every(([, k, did, says]) => NEWS_LINES[k]?.did === did && NEWS_LINES[k]?.says === says), `Grandma's lines are not as docs/far-sea-text.md has them: ${rows.filter(([, k, did, says]) => NEWS_LINES[k]?.did !== did || NEWS_LINES[k]?.says !== says).map((r) => r[1]).join(', ')}`);
  for (const n of N.NAME_FIVES) expect(NEWS_LINES[`far:names${n}`] === NEWS_LINES['far:names5'], `${n} names should have the line each five have`);
  const vars = src('home.js').match(/get newsVars\(\) \{[\s\S]*?\n {2}\}/)?.[0] || '';
  for (const n of mine) for (const [, k] of `${NEWS_LINES[n.key].did} ${NEWS_LINES[n.key].says}`.matchAll(/\{(\w+)\}/g)) expect(new RegExp(`\\b${k}[:,]`).test(vars), `${n.key}: nothing fills {${k}} (home.js newsVars)`);
  expect(['five', 'twelve', 'twenty', 'twenty-six'].join() === [5, 12, 20, 26].map(countWord).join(), `counts in words: ${[5, 12, 20, 26].map(countWord).join(', ')}`);
  expect(/note\('far:stores'\)/.test(src('far.js')) && /this\.russet\(\);/.test(src('home.js')), 'running out of stores, or a russet flower pressed, is never noted for her');

  // ---- the pen pal and the honours: working lines, each in the text file too
  const topics = new Set(mine.map((n) => topicOf(n.key)));
  for (const t of topics) for (const k of ['about', 'wrote', 'answer']) expect(PEN_PAL.topics[t]?.[k] && doc.includes(PEN_PAL.topics[t][k]), `the pen pal's ${t} (${k}) is not in docs/far-sea-text.md`);
  for (const h of HONOUR_LIST.filter((x) => x.group === 'far')) expect(doc.includes(HONOUR_TEXT[h.id].name) && doc.includes(HONOUR_TEXT[h.id].line), `${h.id}: its words are not in docs/far-sea-text.md`);

  return { errors, note: `Wren's six calls round the compass; ${lines} lines from the six, ${secs.toFixed(0)} s of them on the crossing; ${mine.length} pieces of news for Grandma and ${topics.size} topics for the pen pal` };
}
