// The living sea's rules (sea-events.js, sightings.js): what turns up where, the bounties, `count` placements in a toy sea,
// and the real far sea's own (24.9: farPlaces).
import { load } from './lib/source.mjs';
import { farPlaces } from './lib/sea-life.mjs';
import { realWorld } from './lib/world.mjs';

export default async function sea(count = 3000) {
  const errors = [];
  const S = await load('sightings.js');
  const { EVENTS, LOG, MILESTONES, HEARS, BOUNTY_KINDS, eventWeights, canHappenAt, applyBounties, pickKind, placeEvent, openWater, recordSighting, nextRoll } = S;
  const { mulberry32 } = await load('util.js');
  const { WORLD_HALF } = await load('config.js');
  const { STYLES } = await load('cosmetics.js');
  const { SIGHTINGS, REPORTS, BOUNTY, BOTTLES, GHOST_LOG } = await load('story-text.js');
  const ROLES = { chart: 1, deliver: 1, salvage: 1, retrieve: 1, report: 1 }; // the giver roles in quests.js (which needs three.js)
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const kinds = Object.keys(EVENTS);

  // where and when
  const W = (o = {}) => eventWeights({ z: 0, night: 0, weather: 'clear', chapter: 3, ...o });
  const north = -WORLD_HALF * 0.8, south = WORLD_HALF * 0.8;
  expect(W({ z: south }).whale === 0, 'whales turn up in tropical water');
  expect(W({ weather: 'storm' }).whale === 0, 'whales turn up in a storm');
  expect(W({ z: north }).whale > W().whale && W().whale > 0, 'whales should be likeliest in cold water, and found in temperate water');
  expect(W({ z: north }).dolphins === 0, 'dolphins turn up in cold water');
  for (const w of ['cloudy', 'rain', 'storm', 'fog']) expect(W({ weather: w }).dolphins === 0, `dolphins turn up in ${w}`);
  expect(W({ z: south }).dolphins > W().dolphins && W({ weather: 'breezy' }).dolphins > 0, 'dolphins should be likeliest in tropical water, in clear or breezy weather');
  expect(W().ghostShip === 0 && W({ night: 0.5 }).ghostShip === 0, 'the ghost ship turns up by day');
  expect(W({ night: 1, chapter: 1 }).ghostShip === 0, 'the ghost ship turns up before the first journal');
  expect(W({ night: 1, weather: 'fog' }).ghostShip > W({ night: 1 }).ghostShip && W({ night: 1 }).ghostShip > 0, 'the ghost ship should turn up at night, likelier in fog');
  expect(W({ night: 1 }).ghostShip < W({ night: 1 }).whale, 'the ghost ship should be rarer than a whale');
  expect(W({ z: south }).turtles > 0 && W().turtles === 0 && W({ z: north }).turtles === 0, 'turtles should turn up in tropical water only');
  expect(W({ z: south, night: 1 }).turtles === 0 && W({ z: south, weather: 'rain' }).turtles === 0, 'turtles turn up at night or in the rain');
  expect(W({ z: south, night: 1 }).bloom > W({ night: 1 }).bloom && W({ night: 1 }).bloom > 0, 'the bloom should be likeliest in tropical water, and found in temperate water');
  expect(W({ z: south }).bloom === 0 && W({ z: north, night: 1 }).bloom === 0, 'the bloom turns up by day or in cold water');
  expect(W({ z: north }).iceberg > 0 && W().iceberg === 0 && W({ z: south }).iceberg === 0, 'icebergs should turn up in cold water only');
  expect(W({ weather: 'storm' }).waterspout > 0 && ['clear', 'breezy', 'cloudy', 'rain', 'fog'].every((w) => W({ weather: w }).waterspout === 0), 'waterspouts should turn up in storms only');
  expect(W().bottle > 0 && W({ z: north }).bottle > 0 && W({ z: south, night: 1 }).bottle > 0 && W({ weather: 'storm' }).bottle === 0, 'a bottle should turn up anywhere, but not in a storm');
  expect(W().bottle < W().whale, 'a bottle should be less common than a whale');
  // the northern lights: the cold north only, at night, in clear or breezy weather; common there, but less so than ice
  const up = { z: north, night: 1 };
  expect(W(up).aurora > 0 && W({ ...up, weather: 'breezy' }).aurora > 0, 'the northern lights should turn up in the cold north on a clear or breezy night');
  for (const w of ['cloudy', 'rain', 'storm', 'fog']) expect(W({ ...up, weather: w }).aurora === 0, `the northern lights turn up in ${w}`);
  expect(W({ z: north }).aurora === 0 && W({ z: north, night: 0.5 }).aurora === 0, 'the northern lights turn up by day');
  expect(W({ night: 1 }).aurora === 0 && W({ z: south, night: 1 }).aurora === 0, 'the northern lights turn up south of the cold');
  expect(W(up).aurora === 0.8 && W(up).aurora < W(up).iceberg && !EVENTS.aurora.rare, 'the northern lights should weigh 0.8 (an iceberg is 1.2) and not be rare');
  expect(EVENTS.aurora.sky && !EVENTS.aurora.place && kinds.filter((k) => EVENTS[k].sky).join() === 'aurora', 'the northern lights should be the one thing with no place on the sea (sky)');
  expect(canHappenAt('aurora', north) && !canHappenAt('aurora', 0) && !canHappenAt('aurora', south), 'canHappenAt: the northern lights are the cold north\'s');
  expect(!BOUNTY_KINDS.includes('aurora'), 'a quest board should not ask for the northern lights: there is nowhere to look for them but up');
  {
    // most cold, clear nights: the look at dusk looks up first (AURORA.dusk), and is an ordinary roll otherwise
    const { AURORA } = await load('config.js');
    const dice = mulberry32(1602), missed = {};
    let nights = 0;
    for (let i = 0; i < 10000; i++) if (dice() < AURORA.dusk || pickKind(dice, W(up), missed) === 'aurora') nights++;
    expect(nights > 5500 && nights < 8500, `the northern lights came out on ${nights} of 10000 clear northern nights: should be most of them, not all`);
  }
  // a castaway: temperate or tropical water, by day, in fine or cloudy weather; not rough water, not before Journal I, not with somebody aboard
  expect(W().castaway === 0.5 && W({ z: south }).castaway > 0 && W({ weather: 'cloudy' }).castaway > 0 && W({ weather: 'breezy' }).castaway > 0, 'a castaway should turn up in temperate and tropical water by day, weight 0.5');
  expect(W({ z: north }).castaway === 0 && W({ night: 1 }).castaway === 0 && W({ night: 0.5 }).castaway === 0, 'a castaway turns up in the cold north or at night');
  for (const w of ['rain', 'storm', 'fog']) expect(W({ weather: w }).castaway === 0, `a castaway turns up in ${w}`);
  expect(W({ sea: { shallow: 0, rough: 0.4 } }).castaway === 0 && W({ chapter: 1 }).castaway === 0 && W({ carrying: true }).castaway === 0, 'a castaway turns up in rough water, before Journal I, or while somebody is aboard already');
  expect(EVENTS.castaway.place?.min === 170 && EVENTS.castaway.place.max === 300 && EVENTS.castaway.place.clear === 60, 'a sandbar is placed 170-300 m off with 60 m clear');
  // the sea zones (sea-zones.js): rough water breeds waterspouts, but only in a storm; turtles and the bloom favour the home shallows
  const inRough = { shallow: 0, rough: 1 }, atHome = { shallow: 1, rough: 0 }, plainSea = { shallow: 0, rough: 0 };
  expect(W({ weather: 'storm', sea: inRough }).waterspout > W({ weather: 'storm' }).waterspout && W({ sea: inRough }).waterspout === 0, 'waterspouts should be likelier in rough water, and still only in a storm');
  expect(W({ sea: atHome }).turtles > W({ z: south }).turtles && W({ sea: atHome, night: 1 }).turtles === 0 && W({ z: north, sea: plainSea }).turtles === 0, 'turtles should favour the home shallows, by day, and stay out of cold water elsewhere');
  expect(W({ night: 1, sea: atHome }).bloom > W({ night: 1 }).bloom && W({ sea: atHome }).bloom === 0, 'the bloom should favour the home shallows, at night');
  expect(JSON.stringify(W({ sea: plainSea })) === JSON.stringify(W()) && JSON.stringify(W({ night: 1, weather: 'storm', sea: plainSea })) === JSON.stringify(W({ night: 1, weather: 'storm' })), 'plain sea should leave the weights as they are');
  // in a storm the waterspout is the likeliest thing by far
  const storm = W({ weather: 'storm', night: 1 });
  expect(kinds.every((k) => k === 'waterspout' || storm[k] < storm.waterspout), 'the waterspout should be the likeliest thing in a storm');

  // bounties: only kinds you can go looking for, alone inside the circle, never where they can't happen
  for (const k of BOUNTY_KINDS) {
    expect(EVENTS[k] && SIGHTINGS[k]?.wanted, `bounty kind ${k} needs to be an event with a "wanted" name`);
    expect([north, 0, south].some((z) => canHappenAt(k, z)), `bounty kind ${k} can't happen anywhere`);
  }
  expect(!canHappenAt('iceberg', south) && canHappenAt('iceberg', north) && !canHappenAt('turtles', north) && canHappenAt('ghostShip', 0), 'canHappenAt disagrees with the weights');
  const circle = [{ kind: 'whale', x: 0, z: 0, r: 500 }, { kind: 'iceberg', x: 0, z: 0, r: 500 }];
  const inC = W(), outC = W();
  expect(applyBounties(inC, circle, 100, 100) && inC.whale === W().whale && inC.iceberg === 0, 'a bounty should leave its own kind as likely as it was, and never make it possible where it is not');
  expect(kinds.every((k) => k === 'whale' || inC[k] === 0), `inside a search circle nothing but what it asks for should turn up (${kinds.filter((k) => k !== 'whale' && inC[k] > 0)})`);
  // Wren's dolphins off Windrest on a fine day: every roll in the circle is dolphins; in the rain, nothing turns up at all
  const pod = [{ kind: 'dolphins', x: 0, z: 0, r: 520 }];
  for (const weather of ['clear', 'breezy', 'rain', 'storm']) for (const night of [0, 1]) {
    const w = W({ weather, night, sea: { shallow: 1, rough: 0 } }), dolphins = w.dolphins;
    applyBounties(w, pod, 0, 0);
    const r = mulberry32(7), picks = new Set(Array.from({ length: 200 }, () => pickKind(r, { ...w }, {})));
    expect(dolphins > 0 ? picks.size === 1 && picks.has('dolphins') : picks.size === 1 && picks.has(null), `a dolphin search in ${weather} by ${night ? 'night' : 'day'} turned up ${[...picks]}`);
  }
  expect(!applyBounties(outC, circle, 900, 0) && outC.whale === W().whale, 'a bounty should change nothing outside its circle');
  for (const key of ['title', 'text', 'search', 'seen']) expect(BOUNTY[key], `BOUNTY.${key} is missing`);

  // picking: by weight, never what can't happen, and the pity timer
  const rng = mulberry32(20261125);
  const tally = {}, miss = {};
  let gap = 0, longest = 0;
  for (let i = 0; i < 4000; i++) {
    const k = pickKind(rng, W({ night: 1 }), miss);
    tally[k] = (tally[k] || 0) + 1;
    if (k === 'ghostShip') { longest = Math.max(longest, gap); gap = 0; } else gap++;
  }
  expect(['whale', 'dolphins', 'bloom', 'bottle', 'ghostShip'].every((k) => tally[k] > 0) && !tally.turtles && !tally.iceberg && !tally.waterspout,
    `4000 clear temperate night rolls should bring whales, dolphins, the bloom, bottles and the ghost ship, and nothing else (${JSON.stringify(tally)})`);
  expect(longest <= 8, `the ghost ship stayed away for ${longest} rolls in a row: the pity timer should cap it at 8`);
  for (let i = 0; i < 500; i++) expect(pickKind(rng, W(), {}) !== 'ghostShip', 'the ghost ship was picked by day');
  expect(pickKind(rng, Object.fromEntries(kinds.map((k) => [k, 0])), {}) === null, 'something was picked when nothing can happen');
  for (let i = 0; i < 50; i++) { const t = nextRoll(rng); expect(t >= 180 && t <= 360, `the next roll in ${t.toFixed(0)} s: should be 3-6 minutes`); }

  // placing: a toy sea of round islands with a rock or two off each
  const isles = [];
  for (let i = 0; i < 60; i++) isles.push({ x: (rng() * 2 - 1) * 6000, z: (rng() * 2 - 1) * 6000, r: 50 + rng() * 220 });
  for (const I of isles) { I.bound = I.r * 1.32; const a = rng() * 6.283; I.rock = { x: I.x + Math.cos(a) * (I.r + 50), z: I.z + Math.sin(a) * (I.r + 50), r: 5 }; }
  const sea = {
    islands: isles,
    heightAt: (x, z) => Math.max(-40, ...isles.map((I) => (I.r - Math.hypot(I.x - x, I.z - z)) * 0.5)),
    rockHit: (x, z, rad) => isles.find((I) => Math.hypot(I.rock.x - x, I.rock.z - z) < I.rock.r + rad)?.rock || null,
  };
  let placed = 0;
  for (let i = 0; i < count; i++) {
    const boat = { x: (rng() * 2 - 1) * 6200, z: (rng() * 2 - 1) * 6200, heading: rng() * 6.283 };
    // each kind has its own distances (a bottle is close, a waterspout is not); the sky needs no place
    const onSea = kinds.filter((k) => !EVENTS[k].sky), kind = onSea[i % onSea.length];
    const P = { min: 150, max: 300, clear: 60, ...EVENTS[kind].place };
    const at = placeEvent(rng, sea, boat, EVENTS[kind].place);
    if (!at) continue;
    placed++;
    const d = Math.hypot(at.x - boat.x, at.z - boat.z);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(at.x - boat.x, at.z - boat.z) - boat.heading), Math.cos(Math.atan2(at.x - boat.x, at.z - boat.z) - boat.heading)));
    const where = `placement ${i} (${at.x.toFixed(0)}, ${at.z.toFixed(0)})`;
    if (d < P.min - 1 || d > P.max + 1) errors.push(`${where}: ${d.toFixed(0)} m from the boat, should be ${P.min}-${P.max}`);
    if (off < 0.3) errors.push(`${where}: dead ahead (${off.toFixed(2)} rad off the bow)`);
    if (!openWater(sea, at.x, at.z, P.clear)) errors.push(`${where}: not open water`);
    if (isles.some((I) => Math.hypot(I.x - at.x, I.z - at.z) < I.r + 30)) errors.push(`${where}: on or against an island`);
    if (Math.abs(at.x) > WORLD_HALF - 350 || Math.abs(at.z) > WORLD_HALF - 350) errors.push(`${where}: outside the world`);
    if (errors.length > 12) break;
  }
  expect(placed > count * 0.6, `only ${placed} of ${count} placements found room: open water should nearly always have some`);
  expect(!placeEvent(rng, sea, { x: isles[0].x, z: isles[0].z, heading: 0 }, { min: 10, max: isles[0].r * 0.5 }), 'an event was placed in the middle of an island');

  // the log and its milestones
  const seen = {};
  const five = [1, 2, 3, 4, 5, 6].map((day) => recordSighting(seen, 'whale', { day, near: 'north of here' }));
  expect(five[0].first && !five[1].first, 'only the first sighting should be the first');
  expect(five.map((r) => !!r.milestone).join() === 'false,false,false,false,true,false', 'the whale milestone should be earned on the fifth sighting only');
  expect(seen.whale.n === 6 && seen.whale.day === 1 && seen.whale.near === 'north of here', 'the log should keep the count, and the first day and place');

  // the words: every kind has its lines, its card and (the living sea's own) its report
  for (const k of kinds) {
    for (const key of ['name', 'hint', 'cue', 'tip', 'about']) expect(SIGHTINGS[k]?.[key], `SIGHTINGS.${k}.${key} is missing`);
    expect(LOG.includes(k), `${k} has no card in the Sightings tab (LOG)`);
    if (EVENTS[k].rescue) { expect(!REPORTS[k] && !HEARS[k], `${k} is a rescue: carrying them home is its quest (rescue.js), not a report`); continue; }
    for (const key of ['added', 'title', 'text', 'label', 'status', 'eyebrow', 'done', 'pageName', 'page', 'gold']) expect(REPORTS[k]?.[key], `REPORTS.${k}.${key} is missing`);
    expect(k === 'bottle' || REPORTS[k]?.stale, `REPORTS.${k}.stale is missing`); // the bottle's letter keeps
    expect(ROLES[HEARS[k]], `${k} has nobody to hear about it (HEARS)`);
  }
  expect(BOTTLES.notes?.length >= 4 && BOTTLES.letter?.text && BOTTLES.chart?.text && BOTTLES.note?.title, 'BOTTLES needs a letter, a chart, a note title and a few notes');
  expect(GHOST_LOG.cards?.length >= 3 && GHOST_LOG.cards.every((c) => c.art && c.text) && GHOST_LOG.text && GHOST_LOG.noAnchor && GHOST_LOG.found?.text, "GHOST_LOG needs its steps, its find and the log's cards");
  // (every kind in the log has its row and its card: a name, a hint and what it is; its picture is checked with the pen pal's)
  for (const k of LOG) for (const key of ['name', 'hint', 'about']) expect(SIGHTINGS[k]?.[key], `SIGHTINGS.${k}.${key} is missing`);
  for (const key of ['seenOf', 'prev', 'next', 'close']) expect(typeof SIGHTINGS[key] === 'string', `SIGHTINGS.${key} is missing (the Sightings list and its card)`);
  const { paintInfo, isEarned } = await load('paints.js');
  for (const [k, M] of Object.entries(MILESTONES)) {
    if (M.paint) {
      // a paint is earned by its own rule in paints.js: the two must count alike
      const p = paintInfo(...M.paint.split(':'));
      expect(p?.earn, `milestone ${k}: no earned paint "${M.paint}"`);
      if (p) expect(isEarned({ sightings: { seen: { [k]: { n: M.n } } } }, p) && !isEarned({ sightings: { seen: { [k]: { n: M.n - 1 } } } }, p), `milestone ${k}: paints.js should earn ${M.paint} at the same ${M.n} sightings`);
    } else expect(STYLES.some((s) => s.id === M.cosmetic), `milestone ${k}: no cosmetic "${M.cosmetic}"`);
    expect(SIGHTINGS.rewards[k]?.title && SIGHTINGS.rewards[k]?.text, `SIGHTINGS.rewards.${k} needs a title and text`);
  }
  const { World } = await realWorld(), { FAR } = await load('config.js');
  const out = await farPlaces(new World(FAR.seed, 'far'), errors);
  return { errors, note: `${kinds.length} kinds; ${placed} of ${count} placements in open water; the ghost ship at most ${longest} rolls apart; ${out}` };
}
