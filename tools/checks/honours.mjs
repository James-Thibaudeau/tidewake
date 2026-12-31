// Honours (honours-rules.js, honours-text.js; Phase 21): every honour has an id of its own, a group, a name and a
// line, and its group a stamp; a fresh save has none and each one's proof earns it; a save with everything done in
// the game's own world earns every one in play, so no number asks for more than the world holds (and every chest
// counted is a real chest); a bar never runs past its total and an earned one stays earned; an old save gets what it
// can prove, quietly, with one count; the secret stays one, hidden ones stay blank, waiting ones appear nowhere; the
// rewards are paint-yard items at counts the honours reach, each given once; nothing else reads the record; ids are
// for good; and the record comes through a reload, a wreck and a migration.
import { join, relative, sep } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, load, files, source, bare } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export default async function honours() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const R = await load('honours-rules.js');
  const { HONOUR_LIST, HONOUR_IDS, LIVE, COUNTED, TOTAL, GROUPS, STAMPS, SUMMIT_HATS, honour, honourFacts, earned, progress, score, listed, look, blankHonours, normalizeHonours, rewardsDue, nextReward, canShow, portsDocked } = R;
  const { GROUP_NAMES, HONOUR_TEXT, HONOUR_BANNER, HONOUR_PAGE } = await load('honours-text.js');
  const { HONOURS, UPGRADES, REFITS, ERUPTION, ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
  const { migrate } = await load('save.js');
  const { movePort } = await load('eruption-rules.js');
  const { PAINTS, KINDS, keyOf, paintInfo } = await load('paints.js');
  const { STYLES } = await load('cosmetics.js');
  const { LOG, SECRETS } = await load('sightings.js');
  const { JOURNALS, REPORTS } = await load('story-text.js');
  const { CREW_IDS } = await load('crew-rules.js');
  const { REFUGEE_QUESTS } = await load('eruption-rules.js');
  const { LAUNCHED } = await load('restore-rules.js');
  const { MET } = await load('pen-pal-rules.js');
  const { TITLE } = await load('rival-text.js');
  const { flowerOf } = await load('ashore/flowers.js');
  const { NAMES } = await load('eruption-text.js');
  const { World, world } = await realWorld();
  const { placeSites, blankSite } = await load('dive-rules.js');
  const { UNDER, HIDDEN } = await load('sightings.js');
  const { DIVE } = await load('config.js');
  const sites = placeSites(world), W = honourFacts(world, sites);
  const live = new Set(LIVE.map((h) => h.id));

  // (past the edge of the chart, 24.8: what there is to name in the far sea itself)
  const { FAR } = await load('config.js'), { nameable, recordKey, VILLAGE_KEYS } = await load('far-rules.js');
  const farSea = new World(FAR.seed, 'far'), toName = farSea.islands.filter((I) => nameable(I, farSea));
  expect(toName.length === R.FAR_TO_NAME, `a finished map is ${R.FAR_TO_NAME} names, and the far sea has ${toName.length} islands to name`);

  // ---- the list and its words
  expect(new Set(HONOUR_IDS).size === HONOUR_IDS.length, 'an honour id is listed twice');
  const blanks = new Set(['name', 'n', 'of', 'day', 'at', 'left', 'reward']);
  const words = (l, who) => {
    if (typeof l !== 'string' || !l.trim()) { errors.push(`${who}: no words`); return; }
    if (l.length > 60) errors.push(`${who}: runs long (${l.length} characters): "${l.slice(0, 40)}..."`);
    if (/[‘’“”]/.test(l)) errors.push(`${who}: curly quotes in "${l}"`);
    for (const [, b] of l.matchAll(/\{(\w+)\}/g)) if (!blanks.has(b)) errors.push(`${who}: a blank the game doesn't fill, {${b}}`);
  };
  for (const h of HONOUR_LIST) {
    expect(GROUPS.includes(h.group), `${h.id}: no such group "${h.group}"`);
    expect(typeof h.when === 'function' && typeof h.proof === 'function', `${h.id}: no rule or no proof`);
    expect(!h.waits || !h.secret, `${h.id}: waiting and secret`);
    const T = HONOUR_TEXT[h.id];
    if (!T) { errors.push(`${h.id}: no name or line in honours-text.js`); continue; }
    words(T.name, `${h.id}'s name`); words(T.line, `${h.id}'s line`);
  }
  for (const id of Object.keys(HONOUR_TEXT)) expect(honour(id), `honours-text.js: words for ${id}, which is no honour`);
  for (const g of GROUPS) {
    words(GROUP_NAMES[g], `group ${g}`);
    expect(STAMPS[g], `group ${g}: no stamp`);
    expect(LIVE.some((h) => h.group === g), `group ${g}: nothing in it`);
  }
  for (const g of Object.keys(GROUP_NAMES)) expect(GROUPS.includes(g), `honours-text.js: a name for group ${g}, which is no group`);
  expect(new Set(Object.values(STAMPS)).size === GROUPS.length, 'two groups share a stamp');
  // (the stamps are drawn in 21.3: once ui/icons.js has HONOUR_ART, every group's is there)
  const icons = source[join(SRC, 'ui', 'icons.js')] || '';
  if (/HONOUR_ART/.test(icons)) for (const s of Object.values(STAMPS)) expect(new RegExp(`\\b${s}\\s*:`).test(icons.slice(icons.indexOf('HONOUR_ART'))), `ui/icons.js: no stamp "${s}" in HONOUR_ART`);
  for (const [k, l] of Object.entries({ ...HONOUR_BANNER, ...HONOUR_PAGE })) words(l, `the ${k} words`);

  // ---- the world's facts: real, and the same before and after the mountain wakes
  expect(W.islands.length === world.islands.length && W.ports.length === world.ports.length && W.ports.includes(W.home), "honourFacts: the islands or the ports aren't the world's");
  expect(W.kinds.length === ASHORE_BIOMES.size, `honourFacts: chests on ${W.kinds.join(', ')}, not every landable biome`);
  expect(W.tumbledown === world.islands.find((I) => I.name === SECRET_ISLANDS.tumbledown)?.id, "honourFacts: Tumbledown Key isn't Tumbledown Key");
  expect(!W.chests.includes(world.islands.find((I) => I.name === SECRET_ISLANDS.ridge)?.id), 'the ridge walk\'s chest is counted: nothing may point to it');
  world.applyEruption(true, NAMES);
  expect(JSON.stringify(honourFacts(world, sites)) === JSON.stringify(W), "honourFacts changes when the mountain wakes: the ports and chests should be the world's as first laid out");
  // (New Saltmarsh is not a tenth town: walked and sat in, it counts for neither of the two that count the nine)
  const { townsWalked, benchesSat } = R, camped = { towns: { 'New Saltmarsh': { walked: 4, top: true, met: [] } } };
  expect(!townsWalked(camped, W).length && !benchesSat(camped, W).length, "New Saltmarsh counts as one of the nine towns' streets or benches");
  world.applyEruption(false);
  // every chest counted is a chest on that island's level, and no other island but Saffron Reach and the ridge walk has one
  const layouts = { grove: 'buildGroveLayout', arch: 'buildArchwayLayout', ruins: 'buildTempleLayout', volcano: 'buildCinderhornLayout', frost: 'buildFrostspireLayout' };
  const layoutFile = { grove: 'grove', arch: 'archway', ruins: 'temple', volcano: 'cinderhorn', frost: 'frostspire' };
  const named = { [SECRET_ISLANDS.ridge]: ['ridge', 'buildRidgeLayout'], [SECRET_ISLANDS.tumbledown]: ['tumbledown', 'buildTumbledownLayout'], [SECRET_ISLANDS.yeti]: ['yeti', 'buildYetiLayout'] };
  const counted = new Set(W.chests);
  let laid = 0;
  for (const I of world.islands) {
    if (I.port && I.id !== ERUPTION.from) continue;
    let L;
    if (I.id === ERUPTION.from) L = (await load('ashore/saltmarsh-layout.js')).buildSaltmarshLayout();
    else if (I.landmark) L = (await load(`ashore/${layoutFile[I.landmark]}-layout.js`))[layouts[I.landmark]]();
    else if (named[I.name]) L = (await load(`ashore/${named[I.name][0]}-layout.js`))[named[I.name][1]]();
    else if (I.isReef || !ASHORE_BIOMES.has(I.biome)) continue;
    else L = await worldLayout(I, Math.atan2(-I.z, -I.x));
    laid++;
    const has = (L.chests || []).length > 0;
    if (counted.has(I.id)) expect(has, `${I.name}: its chest is counted, but its level has none`);
    else expect(!has || I.id === ERUPTION.to || I.name === SECRET_ISLANDS.ridge, `${I.name}: its level has a chest that no honour counts`);
  }

  // ---- a fresh save has none; each proof earns its honour, on a save and on game.state (Sets)
  const freshSave = () => migrate({ banked: 0, upgrades: { sail: 0, hull: 0, rudder: 0, keel: 0, lantern: 0, spyglass: 0, anchor: 0 }, discovered: [0], treasures: [], day: 1, stats: { distance: 0, treasures: 0, wrecks: 0, discoveries: 1 } });
  const fresh = freshSave();
  expect(JSON.stringify(fresh.honours) === JSON.stringify(blankHonours()), `a fresh save's record should be blank, not ${JSON.stringify(fresh.honours)}`);
  expect(!earned(fresh, W).length, `a fresh save has honours already: ${earned(fresh, W).join(', ')}`);
  for (const h of HONOUR_LIST) {
    const d = freshSave();
    h.proof(d, W);
    if (h.waits) { expect(!earned(d, W).includes(h.id), `${h.id}: waits for ${h.waits}, but is earned`); continue; }
    expect(earned(d, W).includes(h.id), `${h.id}: its proof doesn't earn it`);
    const g = freshSave(); g.discovered = new Set(g.discovered); g.treasures = new Set(g.treasures);
    h.proof(g, W);
    expect(earned(g, W).includes(h.id) && g.discovered instanceof Set, `${h.id}: its proof doesn't earn it on game.state (discovered and treasures are Sets)`);
  }

  // ---- everything done in the game's own world (after the mountain, whose camp counts as Saltmarsh) earns every one in play
  world.applyEruption(true, NAMES);
  const nowPorts = world.ports.map((I) => I.id);
  world.applyEruption(false);
  const own = STYLES.filter((s) => s.source !== 'starter').map((s) => s.id);
  const logKinds = LOG.filter((k) => !SECRETS.includes(k)), reportKinds = Object.keys(REPORTS);
  const pressed = world.islands.filter((I) => flowerOf(I)).map((I) => I.id);
  const all = migrate({
    banked: HONOURS.purse, discovered: W.islands, treasures: W.treasures, day: 400,
    stats: { distance: HONOURS.km.at(-1) * 1000, treasures: W.treasures.length, wrecks: 1, discoveries: W.islands.length, quests: HONOURS.jobs.at(-1) },
    upgrades: { ...Object.fromEntries(UPGRADES.map((U) => [U.key, U.tiers.length - 1])), anchor: REFITS.length - 1 },
    wardrobe: own, paints: PAINTS.filter((p) => !p.earn).slice(0, 1).map(keyOf),
    story: { chapter: 10, journals: JOURNALS.map((J) => J.id), flags: { anchor: 'fitted', letters: true } },
    rival: { chapter: 8, wins: HONOURS.wins, losses: 0, flags: { met: true, title: TITLE } },
    eruption: { stage: 'done', quests: REFUGEE_QUESTS.length }, restore: { open: true, stage: LAUNCHED }, yeti: { stage: 'told', best: 0 },
    ashore: Object.fromEntries([...W.chests.map((id) => [id, { visited: true, coins: [], caches: [], chest: true, lv: 0 }]),
      [W.tumbledown, { visited: true, coins: [], caches: [], chest: true, lv: 0, run: { done: true, best: 0, all: true } }],
      [W.frost, { visited: true, coins: [], caches: [], chest: true, lv: 0, run: { done: true, best: 0, all: true } }]]),
    quests: { reports: Object.fromEntries(reportKinds.map((k) => [k, { state: 'done', port: 0, day: 1 }])) },
    dive: { tier: 3, told: {}, sites: Object.fromEntries(sites.map((s) => [s.id, { ...blankSite(), seen: true, visited: true, chest: !DIVE.kinds[s.kind].bare }])) },
    sightings: { seen: Object.fromEntries([...logKinds, ...UNDER].map((k) => [k, { n: k === 'whale' ? HONOURS.whales : k === 'ghostShip' ? HONOURS.ghost : 1, day: 1, near: '' }])), rescue: { saved: HONOURS.rescue }, penpal: { stage: MET } },
    fireworks: { cheered: nowPorts },
    // (the mountain woke before Saltmarsh was walked: landing on what is left of it, and what lies in its ash, stand for it)
    towns: Object.fromEntries([...W.ports.map((id) => [W.towns[id], { walked: id === W.moved.from ? 0 : 1, top: true, met: [] }]), [NAMES.new, { walked: 1, top: true, met: [] }]]),
    home: { lastDay: 400, told: [], gifts: [], noted: { 'first:rogue': 3, 'first:finale': 9, 'flowers:all': 9 }, crew: Object.fromEntries(CREW_IDS.map((id) => [id, 'done'])), flowers: { picked: {}, pressed: Object.fromEntries(pressed.map((id) => [id, 9])) } },
    far: { open: true, trips: 3, names: Object.fromEntries(toName.map((I) => [recordKey('far', I), `Isle ${String.fromCharCode(65 + I.id % 26)}${I.id > 25 ? 'a' : ''}`])), seen: [], ports: Object.values(VILLAGE_KEYS), finished: 380, cairn: true, harbour: true, house: FAR.house.shares },
    honours: { got: {}, noted: { storm: 4, night: 5, ...Object.fromEntries(nowPorts.map((id) => [`port:${id}`, 2])) } },
  });
  const missed = LIVE.filter((h) => !h.when(all, W)).map((h) => h.id);
  expect(!missed.length, `everything done in the game's own world doesn't earn ${missed.join(', ')}`);
  expect(!HONOUR_LIST.filter((h) => h.waits).some((h) => earned(all, W).includes(h.id)), 'a waiting honour is earned');
  // ...and nothing asks for more than there is
  for (const [what, have, want] of [['islands', W.islands.length, HONOURS.chart], ['chests', W.chests.length, HONOURS.chests], ['flowers', pressed.length, HONOURS.flowers],
    ['things to wear', own.length, HONOURS.wardrobe], ['kinds to report', reportKinds.filter((k) => !SECRETS.includes(k)).length, HONOURS.reports]]) expect(have >= want, `${want} ${what} asked for, and the game has ${have}`);
  for (const id of [...SUMMIT_HATS, 'neck:shawl']) expect(STYLES.some((s) => s.id === id), `${id} is not in the wardrobe`);
  expect(HONOURS.km.every((k, i) => !i || k > HONOURS.km[i - 1]) && HONOURS.jobs[1] > HONOURS.jobs[0], 'a ladder (km, jobs) should climb');

  // ---- the towns on foot (22.6): their names are the save's (town-record.js), eight of the nine is not all of them, and nothing is walked by docking
  const { PORTS: TOWNS } = await load('town-styles.js');
  expect(W.ports.every((id) => TOWNS[W.towns[id]]?.ready) && new Set(Object.values(W.towns)).size === W.ports.length, "honourFacts: the towns' names are not the ports' as first laid out");
  for (const [id, key, want] of [['port:streets', 'walked', 1], ['port:seats', 'top', true]]) {
    const short = JSON.parse(JSON.stringify({ towns: all.towns, ashore: {} }));
    short.towns[W.towns[W.home]][key] = key === 'top' ? false : 0;
    short.towns[W.towns[W.moved.from]] = { walked: 1, top: true, met: [] };
    expect(!honour(id).when(short, W) && honour(id).count(short, W).n === W.ports.length - 1, `${id}: earned with a town short`);
    short.towns[W.towns[W.home]][key] = want;
    expect(honour(id).when(short, W), `${id}: not earned by all of the towns, Saltmarsh walked before its mountain woke`);
  }
  expect(!['port:shore', 'port:streets', 'port:seats'].some((id) => honour(id).when({ towns: { [W.towns[W.home]]: { walked: 0, top: false, met: ['salt'] } }, ashore: { [W.moved.from]: { visited: true } } }, W)), 'a town honour is earned with no town walked');
  expect(!['port:shore', 'port:streets', 'port:seats'].some((id) => honour(id).when({ towns: { 'far:0': { walked: 9, top: true, met: ['salt'] } }, ashore: {} }, W)), "a home town's honour is earned by walking the far harbour, whose island has Port Haven's number");

  // (New Saltmarsh's bench is an honour of its own, hidden: by its record alone, not by walking there or by every other bench)
  const bell = honour('port:newbell'), bench = (r) => ({ towns: { [NAMES.new]: { walked: 3, top: false, met: ['salt'], ...r } }, ashore: {}, eruption: { stage: 'done', quests: REFUGEE_QUESTS.length } });
  expect(bell.hidden && bell.when(bench({ top: true }), W) && !bell.when(bench({}), W) && !bell.when({ towns: Object.fromEntries(W.ports.map((id) => [W.towns[id], { walked: 1, top: true, met: [] }])) }, W), "Under the new bell should be hidden, and earned by New Saltmarsh's bench and nothing else");

  // ---- under the keel (23.8): every site's chest but the lip's, which has none; the seven that aren't hidden; the eye alone; all from state.dive and the log, never an island's record
  const lip = sites.filter((s) => DIVE.kinds[s.kind].bare).map((s) => s.id);
  expect(lip.length === 1 && !W.dives.includes(lip[0]) && W.dives.length === sites.length - 1, `the dive sites with a chest: ${W.dives.length} of ${sites.length}, without ${lip.join(', ')}`);
  const dives = (o) => earned(migrate(o), W).filter((id) => id.startsWith('dive:')).join();
  const at = (ids, r) => ({ dive: { tier: 3, told: {}, sites: Object.fromEntries(ids.map((id) => [id, { ...blankSite(), seen: true, ...r }])) } });
  const met = (kinds) => ({ sightings: { seen: Object.fromEntries(kinds.map((k) => [k, { n: 1, day: 1, near: '' }])) } });
  const seven = UNDER.filter((k) => !HIDDEN.includes(k));
  expect(dives(at(W.dives, {})) === '', 'a diving honour is earned by sighting the sites from the deck');
  expect(dives(at([W.dives[0]], { visited: true })) === 'dive:first', `one dive earns ${dives(at([W.dives[0]], { visited: true }))}`);
  for (const id of W.dives) expect(dives(at(W.dives.filter((k) => k !== id), { visited: true, chest: true })) === 'dive:first', `every fathom is earned without ${id}'s chest`);
  expect(dives(at(W.dives, { visited: true, chest: true })) === 'dive:first,dive:all', "every fathom isn't earned by every chest there is");
  expect(seven.length === 7 && dives(met(seven)) === 'dive:life', `the seven earn ${dives(met(seven))}`);
  for (const k of seven) expect(dives(met(UNDER.filter((q) => q !== k))) === 'dive:eye', `good company is earned without the ${k}`);
  expect(dives({ ashore: Object.fromEntries(sites.map((s) => [`dive-${s.id}`, { visited: true, coins: [], caches: [], chest: true, lv: 0 }])) }) === '', 'a diving honour reads state.ashore');

  // ---- past the edge (24.8): each from the far sea's own record; nothing out there earns one of the home sea's, nor the other way about, though its islands share their numbers
  const past = (far, more = {}) => earned(migrate({ far, ...more }), W), at0 = (far, more) => past(far, more).join();
  const some = Object.fromEntries(toName.slice(1).map((I) => [recordKey('far', I), `Isle ${String.fromCharCode(65 + I.id % 26)}${I.id > 25 ? 'a' : ''}`]));
  expect(at0({ open: true, trips: 1 }) === 'far:crossed' && at0({ open: true, stores: 8 }) === '', `one crossing earns ${at0({ open: true, trips: 1 })}`);
  expect(at0({ names: some }) === 'far:named' && honour('far:map').count(migrate({ far: { names: some } }), W).n === toName.length - 1, 'every island but one named should be a name, and not a finished map');
  expect(at0({ harbour: true, last: 'far:0' }) === 'far:harbour' && at0({ harbour: true, ports: [VILLAGE_KEYS.north] }) === 'far:harbour' && at0({ ports: Object.values(VILLAGE_KEYS) }) === '' && at0({ harbour: true, ports: Object.values(VILLAGE_KEYS) }) === 'far:harbour,far:ports', 'every port in the east should take all three');
  expect(at0({ harbour: true, house: FAR.house.shares - 1 }) === 'far:harbour' && at0({ harbour: true, house: FAR.house.shares }) === 'far:harbour,far:house', 'the light on the hill should take every share');
  expect(!earned(migrate({ discovered: W.islands, honours: { noted: { 'port:0': 1 } } }), W).some((id) => id.startsWith('far:')), "a far honour is earned by the home sea's record");
  expect(LIVE.filter((h) => h.group === 'far').length === 7 && ['far:cairn', 'far:harbour', 'far:house'].every((id) => honour(id).hidden) && LIVE.filter((h) => h.group === 'far' && h.hidden).length === 3, 'past the edge should have seven honours, three of them hidden');

  // ---- a bar never runs past its total; an earned one stays earned when its rule stops holding
  const over = structuredClone(all);
  Object.assign(over.stats, { distance: 1e9, quests: 999 }); over.banked = 1e7; over.rival.wins = 99; over.sightings.seen.whale.n = 99;
  const d2 = migrate(structuredClone(over));
  look(d2, W, 7);
  for (const h of LIVE) {
    for (const d of [fresh, all, over, d2]) {
      const c = h.count?.(d, W);
      if (c) expect(c.n <= c.of && c.n >= c.from && c.of > c.from, `${h.id}: its bar reads ${c.n} of ${c.of} from ${c.from}`);
    }
  }
  const kept = score(d2.honours);
  d2.banked = 0; d2.wardrobe = []; d2.paints = []; d2.fireworks.cheered = [];
  expect(look(d2, W, 8).length === 0 && score(d2.honours) === kept && listed(d2, W).every((r) => r.earned), 'an honour went when its rule stopped holding (the gold spent)');
  expect(progress(d2, W, 'port:purse')?.n === HONOURS.purse, 'a counted honour, earned, should show a whole bar after the gold is spent');
  expect(Object.values(d2.honours.got).every((day) => day === 7), 'honours entered as you play should carry the day');

  // ---- an old save: everything it can prove, quietly, with one count; a record from before a new honour gains it quietly
  const old = structuredClone(all); delete old.honours;
  for (const k of Object.keys(old.ashore)) delete old.ashore[k].lv;
  const m = migrate(old);
  expect(JSON.stringify(m.honours) === JSON.stringify(blankHonours()), 'an old save should load with an empty record');
  const quiet = look(m, W, 400, true), canProve = LIVE.filter((h) => h.when(m, W)).length;
  expect(quiet.length === canProve && quiet.every((id) => m.honours.got[id] === 0), `an old save entered ${quiet.length} of the ${canProve} honours it can prove, or with a day`);
  expect(!m.honours.fresh.length && m.honours.caught === quiet.filter((id) => !honour(id).secret).length, `an old save should be told one count (${m.honours.caught}) and have no banners (${m.honours.fresh.length})`);
  expect(look(m, W, 401).length === 0, 'an old save looked at again gained more');
  const newer = migrate(JSON.parse(JSON.stringify(m)));
  delete newer.honours.got['sea:rogue']; newer.honours.caught = 0;
  const gained = look(newer, W, 402, true);
  expect(gained.join() === 'sea:rogue' && newer.honours.got['sea:rogue'] === 0 && newer.honours.caught === 1, 'a record from before a new honour should gain it quietly');
  // the stand-ins an old save proves with: a port's quest board for tying up there (and Saltmarsh's camp counting as
  // Saltmarsh), the board jobs counted in stats.quests, and the cheers a port gave before the mountain moved it
  const boards = migrate({ discovered: [0], quests: { boards: Object.fromEntries(W.ports.map((id) => [id, { day: 1, offers: [] }])) } });
  expect(portsDocked(boards, W).length === W.ports.length, 'every port\'s quest board drawn should count as tied up at every port');
  movePort(boards);
  boards.quests.boards[ERUPTION.to] = { day: 9, offers: [] };
  expect(earned(boards, W).includes('sea:ports'), "after the mountain, New Saltmarsh's board should count for Saltmarsh");
  const cheers = migrate({ fireworks: { cheered: W.ports } });
  movePort(cheers);
  expect(earned(cheers, W).includes('port:cheerAll'), 'cheers given before the mountain woke should still count for every port');
  expect(earned(migrate({ stats: { quests: HONOURS.jobs[0] } }), W).includes('port:jobs10'), 'board jobs handed in (stats.quests) should count');

  // ---- the secret stays one; hidden ones are blank until earned; waiting ones appear nowhere
  const secret = HONOUR_LIST.filter((h) => h.secret);
  expect(secret.length === 1 && secret[0].id === 'ridge', `the secret one should be the ridge walk's alone, not ${secret.map((h) => h.id).join(', ')}`);
  expect(TOTAL === COUNTED.length && !COUNTED.some((h) => h.secret || h.waits), 'the total counts a secret or a waiting honour');
  expect(!listed(fresh, W).some((r) => r.id === 'ridge'), 'the ridge walk\'s honour is on the page before it is earned');
  const walked = freshSave(); honour('ridge').proof(walked, W); look(walked, W, 3);
  expect(listed(walked, W).some((r) => r.id === 'ridge' && r.earned) && score(walked.honours) === 0, 'the ridge walk\'s honour, earned, should be on the page and count for nothing');
  const R0 = HONOUR_TEXT.ridge, others = [...Object.entries(HONOUR_TEXT).filter(([k]) => k !== 'ridge').flatMap(([, T]) => [T.name, T.line]), ...Object.values(GROUP_NAMES), ...Object.values(HONOUR_BANNER), ...Object.values(HONOUR_PAGE)];
  for (const w of [R0.name, R0.line]) expect(!others.some((l) => l.toLowerCase().includes(w.toLowerCase())), `another line names the secret ("${w}")`);
  expect(LIVE.filter((h) => h.group === 'story').every((h) => h.hidden), 'every honour of the story should be hidden: no spoilers');
  for (const r of listed(fresh, W)) {
    const h = honour(r.id);
    expect(r.blank === !!h.hidden && !r.earned, `${r.id}: ${h.hidden ? 'hidden, but not blank' : 'blank, but not hidden'}`);
    if (h.hidden) expect(progress(fresh, W, r.id) === null, `${r.id}: hidden, but shows how far along`);
  }
  for (const h of HONOUR_LIST.filter((x) => x.waits)) {
    const d = freshSave(); h.proof(d, W); look(d, W, 3);
    expect(!(h.id in d.honours.got) && !listed(d, W).some((r) => r.id === h.id) && !earned(d, W).includes(h.id), `${h.id}: waits for ${h.waits}, but shows`);
  }

  // ---- the rewards: paint-yard items at counts the honours reach, each given once
  const ats = HONOURS.rewards.map((r) => r.at);
  expect(ats.every((a, i) => a > 0 && a <= TOTAL && (!i || a > ats[i - 1])), `the rewards come at ${ats.join(', ')}: they should climb, within ${TOTAL}`);
  for (const { key } of HONOURS.rewards) {
    const [kind, id] = key.split(':'), p = paintInfo(kind, id);
    expect(KINDS[kind] && id, `reward ${key}: no such kind in the paint yard`);
    expect(p?.earn?.rule === 'honours', `reward ${key}: should be in the paint yard, earned by the honours' rule`);
  }
  const rec = blankHonours(), owned = [], given = [];
  for (const h of COUNTED) {
    rec.got[h.id] = 1;
    for (const r of rewardsDue(rec, owned)) { given.push(`${r.key}@${score(rec)}`); owned.push(r.key); }
  }
  expect(given.join() === HONOURS.rewards.map((r) => `${r.key}@${r.at}`).join(), `rewards given as ${given.join(', ')}`);
  expect(nextReward(rec) === null && nextReward(blankHonours())?.left === ats[0], 'nextReward is wrong');

  // ---- nothing else reads the record (the honours files, the save, the paint yard's one rule, debug)
  const may = new Set(['honours-rules.js', 'honours-text.js', 'honours.js', 'ui/honours.js', 'game.js', 'save.js', 'paints.js', 'debug.js']);
  for (const f of files) {
    const name = relative(SRC, f).split(sep).join('/');
    if (!may.has(name) && /\b(?:state|s|d)\??\.honours\b/.test(bare(source[f]))) errors.push(`${name} reads state.honours: only the honours files, the save and the paint yard may`);
  }

  // ---- ids are for good
  const shipped = JSON.parse(readFileSync(join(ROOT, 'tools', 'honours-ids.json'), 'utf8')).ids;
  for (const id of shipped) expect(live.has(id), `${id} shipped (tools/honours-ids.json) and has gone or is waiting again: ids are for good`);
  for (const id of live) expect(shipped.includes(id), `${id} is not in tools/honours-ids.json: add it`);

  // ---- saves: the record through a reload and a wreck; canShow
  const round = migrate(JSON.parse(JSON.stringify(d2)));
  expect(JSON.stringify(round.honours.got) === JSON.stringify(d2.honours.got), 'got did not survive a reload');
  expect(JSON.stringify(normalizeHonours({ got: { 'sea:wreck': 3, x: -1, y: 'z' }, noted: { storm: 2 }, fresh: ['sea:wreck', 'nope', 4], caught: -2 })) === '{"got":{"sea:wreck":3},"noted":{"storm":2},"fresh":["sea:wreck"],"caught":0}', 'normalizeHonours keeps something it should not');
  const game = source[join(SRC, 'game.js')];
  expect(/honours: blankHonours\(\)/.test(game) && /d\.honours = s\.honours/.test(game) && /s\.honours = d\.honours/.test(game), 'game.js: freshState, knowledge or continueGame has lost state.honours');
  expect(/wreck\(\) \{[\s\S]*?this\.knowledge\(\);[\s\S]*?writeSave/.test(game), 'game.js: a wreck no longer writes what persists (honours are kept through a wreck)');
  const ctx = { mode: 'sailing', card: false, race: false, run: false, fight: false, trip: false };
  expect(canShow(ctx) && canShow({ ...ctx, mode: 'ashore' }) && canShow({ ...ctx, mode: 'docked' }), 'canShow should let a banner show at the helm, ashore and in port');
  for (const [k, v] of [['mode', 'wrecking'], ['mode', 'wrecked'], ['card', true], ['race', true], ['run', true], ['fight', true], ['trip', true]]) expect(!canShow({ ...ctx, [k]: v }), `canShow should be false while ${k} is ${v}`);
  expect(!canShow(null), 'canShow with nothing to go on should wait');

  const by = GROUPS.map((g) => `${g} ${COUNTED.filter((h) => h.group === g).length}`).join(', ');
  return { errors, note: `${TOTAL} honours (${by}), 1 secret, ${HONOUR_LIST.filter((h) => h.waits).length} waiting; ${W.islands.length} islands, ${W.ports.length} ports, ${W.chests.length} chests (${laid} levels laid out) on ${W.kinds.length} kinds` };
}
