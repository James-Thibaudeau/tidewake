// Tumbledown Key (ashore/tumbledown-layout.js): the level keeps its limits (its ladders, boulder, vines and run
// by their own rules; the jungle and the gully out of reach from the beach); the test climber gets from the
// beach to the idol by boulder, ladder and vine; the test runner takes the idol and is through the gate without
// a stumble; the island is in the game's own world where the level expects it, with its ruin on dry ground
// at sea; the idol's keepsake exists; and the score has its cue.
import { testClimber } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function tumbledown() {
  const { ASHORE, SECRET_ISLANDS, TUMBLEDOWN } = await load('config.js');
  const { buildTumbledownLayout, validateTumbledown } = await load('ashore/tumbledown-layout.js');
  const { BoulderRun } = await load('ashore/run.js');
  const { runPilot } = await load('ashore/run-check.js');
  const { CharacterController } = await load('ashore/controller.js');
  const L = buildTumbledownLayout();
  const v = validateTumbledown(L, ASHORE);
  const errors = [...v.errors];
  // the climb
  const climber = await testClimber();
  const secs = climber(L, L.route, 'climb', errors, 2);
  const used = climber.stats;
  if (!errors.length && !(used.pushes === 1 && used.ladders === 4 && used.vines === 1)) errors.push(`the climber should push one boulder, climb four ladders and swing on one vine: ${used.pushes}, ${used.ladders}, ${used.vines}`);
  // the last node is beside the idol: take it, and run
  let ran = 0, tally = 0;
  if (!errors.length) {
    const end = L.route[L.route.length - 1], ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE);
    ctl.teleport(end.x, end.y + 0.05, end.z, 0);
    if (!B.near(ctl) || !B.begin(ctl)) errors.push('where the climb ends, the idol is not within reach');
    else {
      const drive = runPilot(B, { coins: true });
      for (let t = 0; t < 120 && B.state !== 'done' && B.state !== 'caught'; t += 1 / 60) B.update(1 / 60, ctl, drive(1 / 60));
      if (B.state !== 'done' || B.hits || B.falls) errors.push(`the runner from the idol: ${B.state}, ${B.hits} stumbles, ${B.falls} falls`);
      ran = B.time; tally = B.tally;
      // …and is set down on the beach, a walk from the rowboat
      const p = ctl.pos;
      if (Math.hypot(p.x - L.exit.x, p.z - L.exit.z) > 40 || Math.abs(p.y - L.exit.y) > 2) errors.push(`the run ends ${Math.hypot(p.x - L.exit.x, p.z - L.exit.z).toFixed(0)} m from the rowboat`);
    }
  }
  // the way back for whoever doesn't run: offered at the lanterns past the gorge, to a place on the sand
  for (const id of L.fallBack.from) if (!L.checkpoints.some((c) => c.id === id)) errors.push(`fallBack: no lantern "${id}"`);
  // every pickup has an id of its own, and they start with t-
  const ids = [...L.coins, ...L.caches, ...L.chests, ...L.checkpoints, ...L.run.coins].map((c) => c.id);
  if (new Set(ids).size !== ids.length || ids.some((id) => !/^t-/.test(id))) errors.push('every pickup needs an id of its own that starts with t-');
  // the island: in the world by name, tropical, landable, an ordinary island otherwise; its ruin stands on dry ground
  const { world, islandHeight } = await realWorld();
  const I = world.islands.find((K) => K.name === SECRET_ISLANDS.tumbledown);
  if (!I) errors.push(`no island called ${SECRET_ISLANDS.tumbledown} in the world`);
  else {
    if (I.biome !== 'tropical' || I.port || I.landmark || I.isReef) errors.push(`${I.name} should be an ordinary tropical island (${I.biome}${I.port ? ', a port' : ''}${I.landmark ? ', a landmark' : ''})`);
    if (I.mark !== 'tumbledown' || !I.landmarkAt) errors.push(`${I.name} should carry its mark and where the ruin stands (world.js)`);
    else {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, h = islandHeight(I, I.landmarkAt.x + Math.cos(a) * TUMBLEDOWN.base * 0.71, I.landmarkAt.z + Math.sin(a) * TUMBLEDOWN.base * 0.71);
        if (h < 0.5) { errors.push(`at sea the ruin's foot is in the water (${h.toFixed(1)} m)`); break; }
      }
      const g = I.gateAt;
      if (!g || islandHeight(I, g.x, g.z) < 0.3 || islandHeight(I, g.x, g.z) > 3.5) errors.push('at sea the gate should stand on the beach');
    }
  }
  // the keepsake, and the score
  const { STYLES } = await load('cosmetics.js');
  const { IDOL } = await load('ashore/tumbledown-layout.js');
  if (!STYLES.some((s) => s.id === IDOL.cosmetic)) errors.push(`no cosmetic "${IDOL.cosmetic}" for the idol`);
  const { cueFor } = await load('music-cues.js');
  const { CUES } = await load('music/themes.js');
  const beach = cueFor({ ashore: true, biome: 'tropical', cue: L.cue, climb: 0 }), top = cueFor({ ashore: true, biome: 'tropical', cue: L.cue, climb: 1 });
  if (beach.cue !== 'tumbledown' || !CUES.tumbledown || beach.intensity !== 1 || top.intensity !== 3) errors.push(`the score ashore: ${beach.cue} at ${beach.intensity}, ${top.intensity} at the top (tumbledown, 1 then 3)`);
  const s = v.stats;
  return { errors, note: `${s.blocks} blocks, ${s.ladders} ladders (the tallest ${s.tallest} m), ${s.vines} vines (${s.window.toFixed(2)} s to let go), ${s.coins} coins; beach to idol in ${secs.toFixed(0)} s, then ${s.metres.toFixed(0)} m down the gully in ${ran.toFixed(0)} s with ${tally} of ${L.run.coins.length} coins` };
}
