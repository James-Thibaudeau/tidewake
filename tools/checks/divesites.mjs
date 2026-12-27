// The dive sites at sea and the diving gear (Phase 23.6: dive-rules.js, dive-jobs.js, dive.js, sea-dive.js, ui/dive.js):
// the gear sold in order and only with the Copper-Clad Hull; what a site is called; its chest a walk from the line; the
// board's jobs; the save, old ones included; the log's cards from the day you own a helmet; the words, as approved.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, load, files, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function divesites() {
  const errors = [], expect = (ok, msg) => { if (!ok && errors.length < 40) errors.push(msg); };
  const { DIVE, UPGRADES } = await load('config.js');
  const R = await load('dive-rules.js'), { diveOffer } = await load('dive-jobs.js');
  const { GEAR, SITE, DOWN, LIFE, JOB, COURT, LIP } = await load('dive-text.js');
  const { layoutSite } = await load('ashore/dive-layout.js'), { TANK, layoutTank } = await load('ashore/dive-tank-layout.js');
  const { migrate } = await load('save.js'), { NAMES } = await load('eruption-text.js'), { seaAt } = await load('sea-zones.js');
  const { UNDER, HIDDEN, LOG, logKinds } = await load('sightings.js'), { honourFacts, earned } = await load('honours-rules.js');
  const { world } = await realWorld();
  const G = DIVE.gear, sites = R.placeSites(world), top = G.length - 1, bare = (s) => !!DIVE.kinds[s.kind].bare;

  // ---- the gear: none on sale before the Copper-Clad Hull, then one tier after another, and yours whatever happens to the hull
  const hull = UPGRADES.find((u) => u.key === DIVE.needs.key);
  expect(hull?.tiers[DIVE.needs.lvl]?.label === 'Copper-Clad Hull', `the gear waits for ${hull?.tiers[DIVE.needs.lvl]?.label}, not the Copper-Clad Hull`);
  for (let lvl = 0; lvl < hull.tiers.length; lvl++) {
    const N = R.nextGear(R.blankDive(), { hull: lvl });
    expect(lvl < DIVE.needs.lvl ? N === null && !R.gearSold(R.blankDive(), { hull: lvl }) : N?.tier === 1 && N.cost === G[1].cost, `with hull ${lvl} the shipwright sells ${JSON.stringify(N)}`);
  }
  for (let t = 1; t <= top; t++) {
    const N = R.nextGear({ tier: t }, { hull: 0 });
    expect(t === top ? N === null : N?.tier === t + 1 && N.cost === G[t + 1].cost, `owning tier ${t} the shipwright sells ${JSON.stringify(N)}`);
    expect(R.gearSold({ tier: t }, {}), `owning tier ${t} the gear is no longer sold`);
    const line = GEAR.tiers[t] || '';
    expect(line.includes(`${G[t].depth} m`) && line.split(': ').length === 2, `GEAR.tiers[${t}] should say its name and ${G[t].depth} m: "${line}"`);
  }

  // ...and the money climbs with it (23.8, tuned by debug.income()): the prices, a site's chest, what a job pays over a haul; the helmet's own sites give back most of its price
  const climbs = (list) => list[0] === 0 && list.length === G.length && list.every((v, i) => !i || v > list[i - 1]);
  expect(climbs(G.map((g) => g.cost)) && climbs(DIVE.chest) && climbs(DIVE.job), `the gear costs ${G.map((g) => g.cost)}, a chest holds ${DIVE.chest}, a job pays ${DIVE.job} more: each should climb by tier`);
  const firstSites = sites.filter((s) => s.tier === 1 && !bare(s)).length * DIVE.chest[1];
  expect(firstSites >= G[1].cost * 0.5 && firstSites < G[1].cost, `the helmet's own sites hold ${firstSites} gold, its price is ${G[1].cost}`);

  // ---- when you may go over the side, on every site in the world with every tier: the hose first, then what the sea and sky say
  for (const s of sites) for (let t = 0; t <= top; t++) {
    const calm = { tier: t, speed: 0, rough: 0, storm: false, dark: 0 }, ok = R.mayDive(s, calm);
    expect(ok.ok === t >= s.tier && (ok.ok || ok.why === 'gear'), `${s.id} (tier ${s.tier}) with tier ${t}: ${JSON.stringify(ok)}`);
    if (!ok.ok) continue;
    expect(R.mayDive(s, { ...calm, speed: DIVE.dive.speed + 1 }).why === 'speed' && R.mayDive(s, { ...calm, storm: true }).why === 'rough', `${s.id}: you may dive at speed or in a storm`);
    expect(R.mayDive(s, { ...calm, rough: seaAt(s.x, s.z).rough }).ok, `${s.id}: too rough to dive at in fair weather, whatever your gear`);
    expect(R.mayDive(s, { ...calm, dark: 1 }).ok === !!G[t].lamp, `${s.id}: at night with tier ${t}`);
  }
  for (const why of ['slow', 'rough', 'dark', 'gear', 'noGear', 'charted', 'prompt']) expect(SITE[why], `SITE.${why} has no words`);
  expect(/rough: seaAt\(s\.x, s\.z\)\.rough/.test(source[join(SRC, 'dive.js')]), 'dive.js should judge rough water at the site, not under the boat');
  expect(DIVE.sites.over < DIVE.sites.sight && DIVE.sites.sight < DIVE.sites.gap / 2, 'you should see a site before you are over it, and never two at once');

  // ---- the lip of the Deep is not there until Sable's last chapter is done; every other site is, whatever the story says, or a save from before it
  const { FINAL_CHAPTER } = await load('rival-text.js').then((m) => (m.FINAL_CHAPTER ? m : { FINAL_CHAPTER: +(/FINAL_CHAPTER = (\d+)/.exec(source[join(SRC, 'rival.js')]) || [])[1] }));
  expect(DIVE.kinds.deep.after === FINAL_CHAPTER, `the lip of the Deep opens at chapter ${DIVE.kinds.deep.after}, Sable's last is ${FINAL_CHAPTER}`);
  for (const s of sites) for (const ch of [undefined, null, 0, 1, FINAL_CHAPTER - 1, FINAL_CHAPTER, FINAL_CHAPTER + 1]) expect(R.siteOpen(s, ch) === (s.kind !== 'deep' || ch >= FINAL_CHAPTER), `${s.id} at chapter ${ch}: open ${R.siteOpen(s, ch)}`);
  const seaSide = source[join(SRC, 'dive.js')];
  expect((seaSide.match(/this\.open\b/g) || []).length >= 4 && !/this\.sites\.(find|filter)\([^\n]*(DIVE\.sites|seen)/.test(seaSide), 'dive.js should draw, chart, offer and mark only the sites that are open (`open`)');

  // ---- the chest is a walk from the anchor line: every site in the world but the lip, which has none, and made-up ones of each kind; the tank is short on purpose
  let least = Infinity, share = 1, n = 0;
  const out = (L) => Math.hypot(L.chest.x - L.line.x, L.chest.z - L.line.z);
  const far = (L, id) => {
    const d = out(L); n++;
    expect(d >= L.hose.reach * DIVE.design.chestOut, `${id}: its chest is ${d.toFixed(1)} m from the line (${(L.hose.reach * DIVE.design.chestOut).toFixed(1)} at least)`);
    return d / L.hose.reach;
  };
  expect(sites.filter(bare).map((s) => s.id).join() === 'deep', `only the lip of the Deep has nothing to take, not ${sites.filter(bare).map((s) => s.id).join(', ')}`);
  for (const s of sites) { const L = layoutSite(s); expect(L.validation?.ok, `${s.id} does not lay out`); if (bare(s)) { expect(!L.chest && !L.chests.length && !L.coins.length, `${s.id} should have nothing to take`); continue; } if (L.validation?.ok) { least = Math.min(least, out(L)); far(L, s.id); } }
  for (const kind of R.LAID) for (let i = 0; i < 40; i++) {
    const id = `far-${kind}-${i}`, dist = [800, 2000, 3500, 6000][i % 4], x = Math.cos(i * 1.7) * dist, z = Math.sin(i * 1.7) * dist, L = layoutSite({ id, kind, x, z, ...R.siteDepth(kind, x, z), seed: R.seedOf(id) });
    if (L.validation?.ok) share = Math.min(share, far(L, id));
  }
  expect(TANK.way && layoutTank().validation?.ok, 'the test tank should still lay out, its chest near');
  const built = source[join(SRC, 'ashore/dive.js')];
  expect(/mark: 'chest', gold: DIVE\.chest\[L\.tier\]/.test(built) && /mark: 'piece'/.test(built), 'dive.js: each of a site\'s two chests needs its own mark in the record');
  // (openChest says what is left while the chest it opened is still on the list, its card up)
  expect(/chest: \(this\.chests \|\| \[\]\)\.some\(\(c\) => !c\.opened\)/.test(source[join(SRC, 'ashore/ashore.js')]), 'ashore.js: an opened chest is still said to be hidden (remaining)');

  const { ALL_ITEMS } = { ALL_ITEMS: source[join(SRC, 'cosmetics.js')] }, prize = layoutSite(sites.find((s) => s.kind === 'court')).chests[0];
  expect(prize?.cosmetic === 'neck:carvedfish' && prize.text === COURT.chest && /S\('neck', 'carvedfish', 'Carved fish'/.test(ALL_ITEMS), 'the drowned court keeps the carved fish');

  // ---- the names: the two made by hand by their own, the rest the kind and the nearest island, no two alike, before the mountain wakes and after
  const tidy = (names, when) => {
    const all = Object.values(names);
    expect(all.length === sites.length && new Set(all).size === all.length, `${when}: two sites are called the same: ${all.filter((x, i) => all.indexOf(x) !== i).join(', ')}`);
    for (const s of sites) if (SITE.names[s.kind]) expect(names[s.id] === SITE.names[s.kind] && DIVE.kinds[s.kind].hand, `${when}: ${s.id} is called "${names[s.id]}"`); else expect(new RegExp(`^the ${SITE.kinds[s.kind]} (off|(north|south)?(east|west)? of|north of|south of) .+`).test(names[s.id]) && !/undefined|null/.test(names[s.id]), `${when}: ${s.id} is called "${names[s.id]}"`);
  };
  const names = R.siteNames(world, sites), isles = Object.fromEntries(sites.map((s) => [s.id, R.nearestIsland(world, s).id]));
  tidy(names, 'before the eruption');
  try {
    world.applyEruption(true, NAMES);
    tidy(R.siteNames(world, sites, Object.fromEntries(Object.entries(isles).map(([id, i]) => [id, world.islands[i]]))), 'after the eruption');
    for (const s of sites) for (const P of world.ports) expect(Math.hypot(P.dock.x - s.x, P.dock.z - s.z) >= DIVE.sites.dock, `after the eruption ${s.id} lies by ${P.name}'s pier`);
  } finally { world.applyEruption(false); }

  // ---- the board's jobs: none without gear, only where it reaches, never two at one site, a real place to go
  const jobs = {}, seen = new Set();
  for (const tier of [0, 1, 2, 3]) {
    let got = 0, asked = 0;
    for (const port of world.ports) for (let day = 1; day <= 40; day++) for (const [k, band] of [[500, 1800], [1500, 3200], [2600, 5200]].entries()) {
      asked++;
      const ask = (taken) => diveOffer({ sites, dive: { tier, sites: {} }, names, taken, port: port.name, P: port.dock, band, id: `${port.id}.${day}.${k}` });
      const J = ask(new Set());
      if (!J) continue;
      got++;
      const o = J.offer, s = sites.find((q) => q.id === o.dive);
      seen.add(o.dive);
      expect(s && s.tier <= tier, `with tier ${tier} the board names ${o.dive} (tier ${s?.tier})`);
      expect(o.type === 'retrieve' && o.target === `dive-${o.dive}` && o.item && o.title && o.text.includes(names[o.dive]) && !/[{}]|undefined/.test(o.text + o.title), `a job at ${o.dive}: ${JSON.stringify(o)}`);
      expect(Math.hypot(o.hint.x - s.x, o.hint.z - s.z) < o.hint.r, `a job at ${o.dive}: its search circle misses it`);
      expect(o.reward.gold > 70 && o.reward.gold < 700, `a job at ${o.dive} pays ${o.reward.gold}`);
      expect(JSON.stringify(ask(new Set())?.offer) === JSON.stringify(o), 'the same offer asked twice is two jobs');
      expect(ask(new Set([o.dive]))?.offer.dive !== o.dive, `two jobs at ${o.dive}`);
    }
    jobs[tier] = Math.round((100 * got) / asked);
    expect(tier ? got > 0 : got === 0, `with tier ${tier} the boards had ${got} dive jobs`);
  }
  expect(!sites.some((s) => bare(s) && seen.has(s.id)), 'a board sends you to the lip of the Deep, where there is nothing to bring back');
  expect(sites.every((s) => bare(s) || seen.has(s.id)), `no board ever names ${sites.filter((s) => !bare(s) && !seen.has(s.id)).map((s) => s.id).join(', ')}`);

  // ---- the save: an old one has no gear and nothing seen, a full one comes back as it was, nonsense is made good, and no island's record is made
  const old = migrate({ v: 3, ashore: { 5: { visited: true, coins: ['a'], caches: [], chest: true } } });
  expect(JSON.stringify(old.dive) === JSON.stringify(R.blankDive()), `an old save's diving: ${JSON.stringify(old.dive)}`);
  const full = { tier: 2, told: { card: true, tip: true }, sites: { [sites[0].id]: { seen: true, visited: true, chest: true, piece: false, coins: ['c1', 'c2'] }, [sites[1].id]: { ...R.blankSite(), seen: true } } };
  const back = migrate(JSON.parse(JSON.stringify({ ...old, dive: full })));
  expect(JSON.stringify(back.dive) === JSON.stringify(full), `a save's diving comes back as ${JSON.stringify(back.dive)}`);
  expect(Object.keys(back.ashore).join() === '5' && back.ashore[5].chest, 'a dive is in the islands\' records');
  for (const bad of [null, 7, 'x', [], { tier: 'two', sites: [] }, { tier: 99, told: 3, sites: { a: null, b: 5, c: { coins: 'x' } } }, { tier: -4 }, { tier: NaN }]) {
    const d = R.normalizeDive(bad);
    expect(Number.isInteger(d.tier) && d.tier >= 0 && d.tier <= top && d.told && Object.values(d.sites).every((r) => Array.isArray(r.coins)), `normalizeDive(${JSON.stringify(bad)}): ${JSON.stringify(d)}`);
  }
  const game = source[join(SRC, 'game.js')];
  for (const [re, what] of [[/dive: blankDive\(\)/, 'freshState'], [/d\.dive = s\.dive/, 'knowledge'], [/s\.dive = d\.dive/, 'continueGame']]) expect(re.test(game), `game.js: ${what}() does not carry state.dive`);

  // ---- a dive counts for no island: "Boots on the sand" is about islands, and the sea's log is the sea's. It earns the diving honours and nothing else
  const W = honourFacts(world, sites), won = (d) => earned(d, W).join();
  const dived = migrate({ v: 3, dive: full, sightings: { seen: Object.fromEntries(UNDER.map((k) => [k, { n: 1, day: 1, near: '' }])) } });
  const plain = migrate({ v: 3 });
  expect(won(plain) === '' && won(dived) === 'dive:first,dive:life,dive:eye', `diving earns ${won(dived)}`);

  // ---- what is said about it (23.8), and not before: Grandma's two, Sable's once, Chips's from the day you own a helmet
  const { NEWS_LINES } = await load('home-text.js'), { happened, toTell } = await load('home-news.js');
  const { FRIEND, AFTERMATH, friendGreeting } = await load('rival-text.js'), { CREW_LINES } = await load('crew-text.js'), { CREW_IDS, afterText } = await load('crew-rules.js');
  const news = (d) => happened(d).filter((k) => k.startsWith('dive:')).join();
  const charted = migrate({ v: 3, dive: { tier: 3, told: {}, sites: { deep: { ...R.blankSite(), seen: true } } } });
  expect(!R.dived(plain) && !R.dived(charted) && news(charted) === '', 'a site seen from the deck is news of a dive');
  const once = migrate({ v: 3, dive: { tier: 1, told: {}, sites: { [sites[0].id]: { ...R.blankSite(), seen: true, visited: true } } } });
  expect(R.dived(once) && news(once) === 'dive:first', `a first dive is news of ${news(once)}`);
  expect(news(migrate({ v: 3, sightings: { seen: { eye: { n: 1, day: 1, near: '' } } } })) === 'dive:deep' && news(dived) === 'dive:first,dive:deep', 'what looked back is news once it has');
  expect(toTell(migrate({ ...once, home: { lastDay: 3, told: ['dive:first'], gifts: [], noted: {} } })).length === 0, 'she is told of the first dive twice');
  const flags = {}, usual = FRIEND.lines.slice(0, -1);
  for (let day = 1; day <= 4; day++) expect(usual.includes(friendGreeting(flags, day, {})), 'Sable greets you with something else before you have dived');
  expect(!Object.keys(flags).length, 'an ordinary greeting is marked as said');
  const greeted = [5, 6, 7, 8, 9].map((day) => friendGreeting(flags, day, { saw: true, dived: true }));
  expect(greeted.slice(0, AFTERMATH.friend.length).join() === AFTERMATH.friend.join() && greeted[AFTERMATH.friend.length] === FRIEND.dived && greeted.filter((l) => l === FRIEND.dived).length === 1 && usual.includes(greeted[4]), `Sable, once you have dived and the mountain has woken: ${greeted.join(' / ')}`);
  expect(/friendGreeting\(R\.flags,[^\n]*dived: dived\(g\.state\)/.test(source[join(SRC, 'rival.js')]), 'rival.js should greet you by friendGreeting(), told whether you have dived');
  for (const id of CREW_IDS) for (let tier = 0; tier <= top; tier++) {
    const L = CREW_LINES[id], said = afterText(L, { tier });
    expect(said === (id === 'chips' && tier ? `${L.after} "${L.dive}"` : L.after), `${id}, with gear ${tier}: ${said}`);
  }
  expect(afterText(CREW_LINES.chips, undefined) === CREW_LINES.chips.after && /afterText\(L, this\.game\.state\.dive\)/.test(source[join(SRC, 'crew.js')]), 'crew.js should ask afterText() for the line on a card once you have helped');

  // ---- the log: nothing from under water before the gear, all of it but the eye with it
  expect(!logKinds({}, {}, 0).some((k) => UNDER.includes(k)), 'the log shows cards from under water before the gear');
  expect(UNDER.every((k) => logKinds({}, {}, 1).includes(k) === !HIDDEN.includes(k)) && logKinds({}, { eye: { n: 1 } }, 1).includes('eye'), 'with the gear the log should show every card from under water but the hidden one');
  expect(logKinds({}, {}, 1).length === logKinds({}, {}, 0).length + UNDER.length - HIDDEN.length && LOG.every((k) => !UNDER.includes(k)), 'the log lost a card of the sea\'s');

  // ---- the words: every one used, and those approved as docs/dive-text.md has them
  const doc = readFileSync(join(ROOT, 'docs', 'dive-text.md'), 'utf8');
  const flat = (o) => (typeof o === 'string' ? [o] : Object.values(o || {}).flatMap(flat));
  for (const line of [...flat({ ...GEAR }), ...['charted', 'prompt', 'slow', 'rough', 'dark', 'gear', 'noGear'].map((k) => SITE[k]), ...['tip', 'air', 'bell', 'low', 'hose', 'up', 'out', 'hauled', 'surfaced', 'reload'].map((k) => DOWN[k]), JOB.wreck.title, ...R.LAID.map((k) => JOB[k].text), ...flat(COURT), ...flat(LIP), ...flat(JOB.court), CREW_LINES.chips.dive, FRIEND.dived, ...flat(NEWS_LINES['dive:first']), ...flat(NEWS_LINES['dive:deep'])]) expect(doc.includes(line), `not as approved in docs/dive-text.md: "${line}"`);
  const users = files.filter((f) => !f.endsWith('dive-text.js')).map((f) => source[f]).join('\n');
  for (const [name, set] of Object.entries({ GEAR, SITE, DOWN, LIFE, COURT, LIP })) for (const k of Object.keys(set)) expect(new RegExp(`${name}\\.${k}\\b`).test(users) || (name === 'LIFE' && ['jelly', 'moray'].includes(k)) || (name === 'SITE' && ['slow', 'rough', 'dark', 'gear'].includes(k)) || (name === 'DOWN' && k === 'air'), `dive-text.js: ${name}.${k} is said nowhere`);
  expect(/  diver: S\(/.test(source[join(SRC, 'ui', 'icons.js')]) && /drawHelmet/.test(source[join(SRC, 'ui', 'dive.js')]), 'the gear and the chart need a helmet to show');
  expect(R.KINDS.every((k) => new RegExp(`\\b${k}: \\d`).test(source[join(SRC, 'sea-dive.js')])), 'sea-dive.js draws every kind of site');

  return { errors, note: `${G.length - 1} tiers of gear with the ${hull.tiers[DIVE.needs.lvl].label}; ${sites.length} sites, their chests ${least.toFixed(0)} m from the line at least, ${n - sites.length} made-up ones ${Math.round(share * 100)}% of the hose; called ${Object.values(names).slice(0, 3).join(', ')}…; a dive job in ${[1, 2, 3].map((t) => `${jobs[t]}%`).join(', ')} of the salvage jobs by gear; old saves with none; no honour of an island's or the sea's for a dive; Chips, Sable and Grandma say theirs once there is something to say` };
}
