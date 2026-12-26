// Old Saltmarsh (ashore/saltmarsh-layout.js, Phase 13.3): the level keeps its limits (every hop, the vent's
// throw, what crumbles, the lava's beds, the hill out of reach); the test climber gets from the strand to the
// bell by the dock, the roofs, the stair, the stones, the columns and the vent, coming within reach of each of
// the refugees' four spots in the quests' order, to the fifth roof, and down to the chest and back up; the chest
// is a secret (from nowhere on the way up, at eye height or well above it, is there a clear line to it against
// the level's colliders), and saves keep their record of it; the island in the game's own world is the
// one the mountain woke on, volcanic and landed on with the tempered chain and not before, with its own line
// until then; its level is picked by its name and is no plan's; nothing else is sent to fetch from it.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { testClimber } from './lib/climber.mjs';
import { ROOT, SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function saltmarsh() {
  const { ASHORE, ERUPTION, REFITS, refitFor } = await load('config.js');
  const { buildSaltmarshLayout, validateSaltmarsh, chestSight, SALTMARSH_SPOTS } = await load('ashore/saltmarsh-layout.js');
  const { NAMES, AFTER } = await load('eruption-text.js');
  const L = buildSaltmarshLayout();
  const v = validateSaltmarsh(L, ASHORE);
  const errors = [...v.errors];
  const expect = (ok, msg) => { if (!ok) errors.push(msg); };
  // the climb, and the chest's roof
  const climber = await testClimber();
  const before = { ...climber.stats };
  const secs = climber(L, L.route, 'climb', errors, 2);
  const used = climber.stats;
  expect(errors.length || used.launches - before.launches === 1, `the climber should be thrown once, by the vent under the bell tower: ${used.launches - before.launches}`);
  const roof = climber(L, L.roofWay, 'roof', errors, 2);
  climber(L, L.leftWay, 'what was left behind', errors, 2);
  const chest = climber(L, L.chestWay, 'chest', errors, 2) + climber(L, L.chestBack, 'chest back', errors, 2);
  // the chest: hidden from the way up (validateSaltmarsh holds it at eye height; here, from a camera's height
  // over it too), off the way up, and its way down a stair nobody climbs to get to the bell
  const sight = chestSight(L, ASHORE), high = chestSight(L, { ...ASHORE, height: 4.5 });
  expect(sight.looks > 300 && !sight.seen.length, `the chest should be out of sight from all of the way up: seen from ${sight.seen.length} of ${sight.looks} places`);
  expect(!high.seen.length, `the chest should be out of sight 4.4 m over the way up too: seen from ${high.seen.length} places, the first at ${high.seen[0] && [high.seen[0].x, high.seen[0].y, high.seen[0].z].map((v) => v.toFixed(1)).join(', ')}`);
  expect(L.chestWay.slice(3).every((q) => !L.route.some((r) => r.piece && r.piece === q.piece)), 'the chest\'s way should leave the way up: no piece of it is on the route');
  expect(chestSight({ ...L, chests: [{ x: 27.6, y: 6.8, z: 35.2 }] }, ASHORE).seen.length > 0, 'the sight test should see the old chest on the fifth roof (it was in plain view)');
  // saves: the chest keeps its id, the coins that were there keep theirs, and anything new has an id of its own
  const ids = L.coins.map((c) => c.id), plain = ids.filter((id) => /^os-c\d+$/.test(id));
  expect(L.chests.length === 1 && L.chests[0].id === 'os-chest', 'Old Saltmarsh has one chest, os-chest');
  expect(plain.length === 58 && plain.every((id, i) => id === `os-c${i}`), `the coins from before the chest moved keep their ids, os-c0 to os-c57: ${plain.length}`);
  expect(['os-h0', 'os-h1'].every((id) => ids.includes(id)) && L.caches.some((c) => c.id === 'os-g5' && Math.abs(c.y - L.roofs[4].top) < 0.01), 'the hint\'s coins (os-h0, os-h1) and the fifth roof\'s gold (os-g5) have ids of their own');
  // each of the four spots is passed within reach of its item (ashore.js takes one within 1.1 m; the climber stops within 0.7 m of a node)
  expect(SALTMARSH_SPOTS.join() === 'seeds,charts,tools,bell' && SALTMARSH_SPOTS.every((k) => L.questSpots[k]), 'the four spots: seeds, charts, tools, bell');
  for (const k of SALTMARSH_SPOTS) {
    const sp = L.questSpots[k], node = L.route.find((q) => q.spot === k);
    expect(node && Math.hypot(node.x - sp.x, node.z - sp.z) + 0.7 < 1.1, `the climber doesn't come within reach of the ${k}`);
  }
  // a quest's item is put at the spot it names, and one without at the vault as before
  const ashoreSrc = source[join(SRC, 'ashore', 'ashore.js')];
  expect(/q\.spot \? L\.questSpots\?\.\[q\.spot\]/.test(ashoreSrc), 'ashore.js should put a quest\'s item at the spot it names (level.questSpots[q.spot])');
  expect(/\[NAMES\.old\]: buildSaltmarshLevel/.test(ashoreSrc), 'ashore.js should pick Old Saltmarsh\'s level by the island\'s name');
  expect(/I\.ashen \? 0 : levelVersion\(I\)/.test(ashoreSrc), 'Old Saltmarsh\'s record should not follow a plan\'s version (ashore.js, progress)');
  // the island, once the mountain has woken: volcanic, no port, no landmark, landable; and before, a port
  const { world } = await realWorld();
  const A = world.islands[ERUPTION.from];
  const canLand = new Function('I', 'ASHORE_BIOMES', `return (${ashoreSrc.match(/canLand\(I\) \{ return (.*?); \}/)?.[1] || 'null'});`);
  const { ASHORE_BIOMES } = await load('config.js');
  expect(A.port && !canLand(A, ASHORE_BIOMES), 'before the eruption Saltmarsh Harbor is a port, and nobody goes ashore on a port');
  world.applyEruption(true, NAMES);
  try {
    expect(A.name === NAMES.old && A.biome === 'volcanic' && A.ashen && !A.port && !A.landmark && !A.isReef, `after the eruption island ${ERUPTION.from} should be ${NAMES.old}: volcanic, no port, no landmark`);
    expect(canLand(A, ASHORE_BIOMES) === true, 'ashore.js canLand: Old Saltmarsh should be an island you can go ashore on');
    // the anchor: the tempered chain and not before, with its own line until then
    const { Refits } = await load('refits.js');
    const { REFIT } = await load('story-text.js');
    const need = refitFor('volcanic');
    expect(REFITS[need]?.label === 'Tempered chain', `volcanic islands are landed on with the tempered chain: ${REFITS[need]?.label}`);
    const other = world.islands.find((I) => I.biome === 'volcanic' && !I.ashen && !I.landmark && !I.port && !I.isReef);
    for (let tier = 0; tier < REFITS.length; tier++) {
      const refits = new Refits({ events: { on() {} }, state: { upgrades: { anchor: tier } }, story: { S: { flags: {} } }, world });
      const line = refits.cantLand(A);
      expect(tier >= need ? line === null : line === AFTER.tooHot, `with refit ${tier} Old Saltmarsh's shore says ${JSON.stringify(line)}`);
      if (other && tier < need) expect(refits.cantLand(other) === REFIT.cantLand.volcanic, 'another volcanic island keeps the line every volcanic island has');
    }
    expect(AFTER.tooHot === 'Still too hot to land. The shipwright may know a way.', 'the landing line is the plan\'s');
    // no plan's, no flower, and nobody else's errand
    const { RELEVELED, PLANS } = await load('ashore/plans.js');
    expect(!(NAMES.old in RELEVELED) && !Object.values(PLANS).some((P) => /saltmarsh/i.test(P.name)), 'Old Saltmarsh is pinned: not in plans.js');
    expect(!readFileSync(join(ROOT, 'tools', 'level-baseline.json'), 'utf8').includes(NAMES.old), 'Old Saltmarsh is pinned: not in tools/level-baseline.json');
    const { flowerOf } = await load('ashore/flowers.js');
    expect(flowerOf(A) === null && !L.flower && !L.critters, 'nothing grows or lives on Old Saltmarsh: no flower, no crabs or gulls');
    expect(/!A\.canLandNow\(I\) \|\| I\.ashen/.test(source[join(SRC, 'quests.js')]) && /I\.landmark \|\| I\.ashen/.test(source[join(SRC, 'refits.js')]) && /!I\.landmark && !I\.ashen/.test(source[join(SRC, 'rival.js')]), 'ordinary retrieve quests, a refit\'s fitting and Sable\'s rematch on foot should all skip Old Saltmarsh');
  } finally { world.applyEruption(false, NAMES); }
  // the score: the volcanic theme, more of it the higher you climb
  const { cueFor } = await load('music-cues.js');
  const beach = cueFor({ ashore: true, biome: 'volcanic', cue: L.cue, climb: 0 }), top = cueFor({ ashore: true, biome: 'volcanic', cue: L.cue, climb: 1 });
  expect(beach.cue === 'volcanic' && beach.intensity === 1 && top.intensity === 3, `the score ashore: ${beach.cue} at ${beach.intensity}, ${top.intensity} at the top (volcanic, 1 then 3)`);
  // Sable remembers it, in the rival's words and the friend's
  const { AFTERMATH } = await load('rival-text.js');
  expect(AFTERMATH && ['rival', 'friend'].every((k) => Array.isArray(AFTERMATH[k]) && AFTERMATH[k].length >= 2 && AFTERMATH[k].every((t) => typeof t === 'string' && t.length > 10)), 'rival-text.js: AFTERMATH needs a rival set and a friend set');
  const s = v.stats;
  return { errors, note: `${s.blocks} blocks, ${s.pieces} pieces, ${s.coins} coins, ${s.crumbles} that crumble; strand to the bell in ${secs.toFixed(0)} s (${s.jumps} jumps, ${s.launches} throw), the fifth roof in ${roof.toFixed(0)} s, the chest and back in ${chest.toFixed(0)} s (out of sight from ${sight.looks} places, the nearest ${sight.nearest.toFixed(1)} m off); ${used.retries - before.retries} hops needed a second try` };
}
