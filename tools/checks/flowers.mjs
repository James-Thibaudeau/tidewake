// The pressed-flower book (15.2, ashore/flowers.js): one flower on every island it grows on, in the game's
// own world and on generated islands by every plan, where a test climber gets to it from the way up; none
// on a port, the ridge walk or Tumbledown Key; every landmark's (and the Yeti's island's) at the spot its layout gives, reached by
// the way it says; every kind named, drawn ashore and in the book, and growing somewhere; the book's
// rewards real and its news told; old saves' records made good.
import { join } from 'node:path';
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export const parts = 2;

export default async function flowers(count = 3, part) {
  const errors = [];
  const { FLOWERS, FLOWER_KINDS, flowerOf, BOOK_REWARDS, HIS_BOOK, normalizeFlowers, bookPages, carried, everyKind, worldKinds, plainWalk } = await load('ashore/flowers.js');
  const { layoutLevel } = await load('ashore/modules.js');
  const { PLANS } = await load('ashore/plans.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
  const { FLOWER_TEXT, NEWS_LINES } = await load('home-text.js');
  const { NEWS, READY_KEYS } = await load('home-news.js');
  const { FLOWER_ART } = await load('ui/flower-pictures.js');
  const { STYLES } = await load('cosmetics.js');
  const { paintInfo } = await load('paints.js');
  const { migrate } = await load('save.js');
  const climber = await testClimber();
  // ---- every kind: a name, a picture in the book, a look ashore (flower-art.js needs three.js: read, not run), its colours
  const looks = source[join(SRC, 'ashore', 'flower-art.js')] || '';
  for (const k of FLOWER_KINDS) {
    const F = FLOWERS[k];
    if (!FLOWER_TEXT.names[k]) errors.push(`flower ${k}: no name in FLOWER_TEXT.names`);
    if (typeof FLOWER_ART[k] !== 'function' || !/<path|<circle|<ellipse/.test(FLOWER_ART[k]())) errors.push(`flower ${k}: no picture in ui/flower-pictures.js`);
    if (!new RegExp(`\\n  ${F.look}\\(F\\) \\{`).test(looks)) errors.push(`flower ${k}: its look "${F.look}" is not drawn in ashore/flower-art.js`);
    for (const c of ['petal', 'heart', 'leaf']) if (!/^#[0-9a-f]{6}$/i.test(F[c] || '')) errors.push(`flower ${k}: ${c} "${F[c]}" is not a colour`);
    if ([F.biome, F.landmark, F.moon, F.russet].filter(Boolean).length !== 1) errors.push(`flower ${k}: grows by a biome, a landmark, the moon or the russet isles, and only one`);
  }
  for (const b of ASHORE_BIOMES) if (!FLOWER_KINDS.some((k) => FLOWERS[k].biome === b)) errors.push(`no flower grows on ${b} islands`);
  // ---- the book's rewards: real items, news with Grandma's lines, never what her shawl waits for
  for (const R of BOOK_REWARDS) {
    if (R.cosmetic && !STYLES.some((s) => s.id === R.cosmetic)) errors.push(`book reward ${R.key}: no cosmetic "${R.cosmetic}"`);
    if (R.paint && !paintInfo(...R.paint.split(':'))?.earn) errors.push(`book reward ${R.key}: "${R.paint}" is not an earned paint`);
    if (!NEWS.some((n) => n.key === R.key && n.book)) errors.push(`book reward ${R.key}: no news for it in home-news.js (with book: true)`);
    if (!NEWS_LINES[R.key]?.did || !NEWS_LINES[R.key]?.says) errors.push(`book reward ${R.key}: Grandma has no lines for it (NEWS_LINES)`);
    if (READY_KEYS.includes(R.key)) errors.push(`book reward ${R.key}: her shawl would wait for the book`);
  }
  const his = BOOK_REWARDS.find((R) => R.at === HIS_BOOK + 1);
  if (!his) errors.push(`no reward for passing his ${HIS_BOOK} pages`);
  // ---- the game's own world: who has a flower, every kind grows, enough islands to pass his book
  const { world } = await realWorld();
  const secret = new Set(Object.values(SECRET_ISLANDS));
  const bare = new Set([SECRET_ISLANDS.ridge, SECRET_ISLANDS.tumbledown]); // (the Yeti's island has the cold biome's, at the plateau's rim)
  for (const I of world.islands) {
    const k = flowerOf(I);
    if (I.port && k) errors.push(`${I.name}: a port with a flower`);
    if (bare.has(I.name) && k) errors.push(`${I.name}: an island picked by name with a flower (nothing may point to the ridge walk; Tumbledown has none yet)`);
    if (I.name === SECRET_ISLANDS.yeti && k !== 'poppy') errors.push(`${I.name}: the Yeti's island should grow the cold biome's flower, not ${k}`);
    if (!I.port && !I.isReef && !I.wreck && !I.ashen && !bare.has(I.name) && ASHORE_BIOMES.has(I.biome) && !k) errors.push(`${I.name}: a landable island with no flower`);
    if (k && I.landmark && FLOWERS[k].landmark !== I.landmark) errors.push(`${I.name}: the ${k} on the ${I.landmark}`);
  }
  if (flowerOf({ ...world.wreck, wreck: true })) errors.push('the wreck has a flower');
  const kinds = worldKinds(world.islands), growing = world.islands.filter((I) => flowerOf(I)).length;
  // (the russet isles' flower grows only past the edge of the chart: the far sea's russet islands, 24.4; the far check climbs to it)
  for (const k of FLOWER_KINDS) if (!FLOWERS[k].russet && !kinds.includes(k)) errors.push(`no island in the world grows the ${k}`);
  if (kinds.some((k) => FLOWERS[k].russet)) errors.push('an island of the home sea grows the russet isles\' flower');
  {
    const { World } = await realWorld();
    const { FAR } = await load('config.js');
    const far = new World(FAR.seed, 'far'), russet = far.islands.filter((I) => I.russet && !I.port);
    if (!russet.length) errors.push('no russet island past the edge for its flower to grow on');
    for (const I of far.islands) {
      const k = flowerOf(I), own = FLOWER_KINDS.find((j) => FLOWERS[j].russet);
      if (I.port) { if (k) errors.push(`far island ${I.id}: the harbour with a flower`); }
      else if (I.russet && k !== own) errors.push(`far island ${I.id}: russet, growing the ${k} and not the ${own}`);
      else if (!I.russet && k && FLOWERS[k].russet) errors.push(`far island ${I.id}: not russet, growing the russet isles' flower`);
    }
  }
  if (his && growing < his.at) errors.push(`only ${growing} islands grow a flower: the book can't pass his ${HIS_BOOK} pages`);
  if (!part.first) errors.length = 0; // (everything above is quick: every part does it, the first reports it)
  // ---- generated levels: exactly one flower, on its ground, a plain walk from the way up, and the climber gets there
  const reach = (I, L, what) => {
    const F = L.flower;
    if (!F || !['path', 'branch', 'summit'].includes(F.place)) { errors.push(`${what}: no flower (${F?.place})`); return 0; }
    const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
    if (F.place !== 'summit' && Math.abs(L.T.groundAt(F.x, F.z) - F.y) > 0.05) errors.push(`${what}: the flower is ${(F.y - L.T.groundAt(F.x, F.z)).toFixed(2)} m off the ground`);
    if (F.from && !plainWalk(L, F.from[0], F.from[1], F.x, F.z)) errors.push(`${what}: the way to the ${F.place} flower is not a plain walk`);
    const R = generatedRoute(L), spot = { type: 'ground', x: F.x, y: F.y, z: F.z };
    let nodes = [...R, spot];
    if (F.from) {
      let best = 0;
      R.forEach((n, i) => { if (Math.hypot(n.x - F.from[0], n.z - F.from[1]) < Math.hypot(R[best].x - F.from[0], R[best].z - F.from[1])) best = i; });
      nodes = [...R.slice(0, best + 1), { type: 'ground', x: F.from[0], z: F.from[1], y: L.T.groundAt(F.from[0], F.from[1]) }, spot];
    }
    return climber(level, nodes, `${what}, to the ${F.place} flower`, errors, 3);
  };
  const places = {};
  let secs = 0, islands = 0;
  for (const I of world.islands.filter((I) => flowerOf(I) && !I.landmark && !secret.has(I.name))) {
    if (!part.mine()) continue;
    const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
    if (!L.validation.ok) continue; // (the plans check says why)
    places[L.flower?.place] = (places[L.flower?.place] || 0) + 1;
    secs += reach(I, L, `${I.name} (${L.plan}, ${L.tier})`);
    islands++;
  }
  let made = 0;
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
    const rng = mulberry32(1502);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan });
      if (!L.validation.ok) continue;
      secs += reach(I, L, `${plan}: ${biome} seed ${I.seed} (${L.tier})`);
      made++;
    }
  }
  if (!part.first) return { errors, tally: { secs, islands, made, places } };
  // ---- the landmarks: at the spot their layouts give, reached from the route node `after` by the way it lists
  const marks = { grove: 'grove-layout.js:buildGroveLayout', arch: 'archway-layout.js:buildArchwayLayout', ruins: 'temple-layout.js:buildTempleLayout', volcano: 'cinderhorn-layout.js:buildCinderhornLayout', frost: 'frostspire-layout.js:buildFrostspireLayout' };
  for (const k of FLOWER_KINDS.filter((k) => FLOWERS[k].landmark)) {
    const lm = FLOWERS[k].landmark, [file, fn] = (marks[lm] || '').split(':');
    if (!file) { errors.push(`flower ${k}: no layout known for the ${lm} (add it to the flowers check)`); continue; }
    const L = (await load(`ashore/${file}`))[fn](), F = L.flower;
    if (!F || !Number.isInteger(F.after) || F.after < 0 || F.after >= L.route.length) { errors.push(`${file}: no flower, or no route node to leave from for it`); continue; }
    const way = (F.way || []).map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)).map((p) => ({ type: 'ground', x: p.x, z: p.z, y: p.y ?? F.y }));
    secs += climber(L, [...L.route.slice(0, F.after + 1), ...way, { type: 'ground', x: F.x, y: F.y, z: F.z }], `the ${lm}'s ${k}`, errors, 2);
  }
  // ---- the Yeti's island: its own level (ashore/yeti-layout.js), the flower on the plateau's rim the same way
  {
    const L = (await load('ashore/yeti-layout.js')).buildYetiLayout(), F = L.flower;
    if (!F || !Number.isInteger(F.after) || F.after < 0 || F.after >= L.route.length) errors.push('yeti-layout.js: no flower, or no route node to leave from for it');
    else {
      const way = (F.way || []).map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)).map((p) => ({ type: 'ground', x: p.x, z: p.z, y: p.y ?? F.y }));
      secs += climber(L, [...L.route.slice(0, F.after + 1), ...way, { type: 'ground', x: F.x, y: F.y, z: F.z }], `${SECRET_ISLANDS.yeti}'s poppy`, errors, 2);
    }
  }
  // ---- saves: an old save's record is made good, picked flowers ride in home, the book counts
  const old = migrate({ home: { lastDay: 4, told: [], gifts: [], noted: {} } });
  if (!old.home?.flowers || Object.keys(old.home.flowers.picked).length || Object.keys(old.home.flowers.pressed).length) errors.push('a save from before the book should get an empty record');
  const kept = migrate({ home: { lastDay: 4, told: [], gifts: [], noted: {}, flowers: { picked: { 12: 9 }, pressed: { 3: 2, 5: 4 } } } });
  if (carried(kept) !== 1 || bookPages(kept) !== 2 || kept.home.flowers.picked[12] !== 9) errors.push('a save lost its picked or pressed flowers through migrate');
  const far = normalizeFlowers({ picked: { 'far:4': 3 }, pressed: { 'far:12': 2, 6: 1, 'far:x': 2, 'home:3': 1 } });
  if (far.picked['far:4'] !== 3 || far.pressed['far:12'] !== 2 || far.pressed[6] !== 1 || 'far:x' in far.pressed || 'home:3' in far.pressed) errors.push('normalizeFlowers should keep a far island\'s flower by its far key (far:<id>) and nothing else that isn\'t an island');
  if (bookPages({ home: { flowers: far } }) !== 2) errors.push('a far page should count as a page of the book');
  const { farPages } = await load('ashore/flowers.js');
  if (farPages({ home: { flowers: far } }).map(([id]) => id).join() !== 'far:12') errors.push('farPages should list only the far ones');
  const bad = normalizeFlowers({ picked: { x: 3, 4: -1, 7: 'day' }, pressed: null });
  if (Object.keys(bad.picked).length || Object.keys(bad.pressed).length) errors.push('normalizeFlowers kept a broken entry');
  const every = Object.fromEntries(kinds.map((k) => [world.islands.find((I) => flowerOf(I) === k).id, 1]));
  if (!everyKind({ home: { flowers: { pressed: every } } }, world.islands, kinds)) errors.push('a page of every kind should be every kind');
  if (everyKind({ home: { flowers: { pressed: Object.fromEntries(Object.entries(every).slice(1)) } } }, world.islands, kinds)) errors.push('a kind short should not be every kind');
  return { errors, tally: { secs, islands, made, places, growing } };
}

export async function finish({ secs, islands, made, places, growing }) {
  const { FLOWER_KINDS, BOOK_REWARDS } = await load('ashore/flowers.js');
  const told = Object.entries(places).map(([p, n]) => `${n} ${p}`).join(', ');
  return { errors: [], note: `${FLOWER_KINDS.length} kinds, ${growing} islands in the world grow one; ${islands} of them (${told}) and ${made} generated islands climbed to their flower, the 5 landmarks' and the Yeti's island's, in ${Math.round(secs)} s; ${BOOK_REWARDS.length} rewards; old saves` };
}
