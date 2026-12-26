// Levels of their own (Phase 18, ashore/plans.js): every plan is whole;
// Climb lays out the made-up islands in tools/level-baseline.json exactly as
// the layer cake did before Phase 18 (every piece, coin, chest and crab);
// every ordinary island in the game's own world has a plan and a level
// version, and is laid out by its plan and climbed from the beach to the
// top (landing on the side facing Port Haven); landmarks, the wreck and the ridge walk stay at level 0; and saves:
// a record from before `lv` is at 0, and one on an island whose level has
// changed keeps visited and its chest and starts its coins and caches afresh.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from '../check-runner.mjs';
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { ROOT, load } from './lib/source.mjs';
import { stillLook } from './lib/still-water.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export const parts = 4;

/**
 * An island and all its landings are one part's. The `still` group's look at the water by the stepping stones is done
 * here too, on the islands that follow their coast, and lent to it (lib/still-water.mjs): laying them out is most of the time.
 */
export default async function plans(_, part) {
  const errors = [];
  const { PLANS, RELEVELED, MOVES, BUILT, planFor, levelVersion, meetLevel } = await load('ashore/plans.js');
  const { ordinaryIsland, movesOpen, movesAfter, moveCap, moveCapAll, MOST } = await load('ashore/island-moves.js');
  const { difficultyFor } = await load('ashore/kit.js');
  const { layoutLevel, MODULE_TYPES } = await load('ashore/modules.js');
  const { ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
  const { migrate } = await load('save.js');
  const { prints, BASELINE } = await import(pathToFileURL(join(ROOT, 'tools', 'level-baseline.mjs')).href);
  // ---- every plan
  for (const [key, P] of Object.entries(PLANS)) {
    if (P.name !== key) errors.push(`the plan listed as "${key}" calls itself "${P.name}"`);
    if (!Number.isInteger(P.lv) || P.lv < 0) errors.push(`plan ${key}: lv ${P.lv} is not a whole number`);
    if (typeof P.layout !== 'function') errors.push(`plan ${key}: no layout()`);
    if (!P.modules?.length || P.modules.some((m) => !MODULE_TYPES.includes(m))) errors.push(`plan ${key}: its modules are not all in MODULE_TYPES`);
    if (!Array.isArray(P.can) || P.can.some((m) => !MOVES.includes(m))) errors.push(`plan ${key}: the moves it can lay (can) are not all moves`);
    // (18.5c) `too`: moves it has learnt to lay as an island's own since; `late`: since islands were given all their others
    // (island-moves.js, lateMoves); `more`: the moves it lays after each own move (`none`: on an island with none)
    const ownable = [...(P.can || []), ...(P.too || []), ...(P.late || [])], after = Object.entries(P.more || {});
    if ((P.too || []).some((m) => !MOVES.includes(m) || P.can.includes(m))) errors.push(`plan ${key}: \`too\` should be moves that are not in \`can\``);
    if ((P.late || []).some((m) => !MOVES.includes(m) || P.can.includes(m) || P.too?.includes(m))) errors.push(`plan ${key}: \`late\` should be moves that are not in \`can\` or \`too\``);
    for (const [own, list] of after) if ((own !== 'none' && !ownable.includes(own)) || !Array.isArray(list) || list.some((m) => !MOVES.includes(m) || m === own)) errors.push(`plan ${key}: more.${own} is not a list of other moves after a move it can lay`);
    for (const m of [...ownable, ...after.flatMap(([, list]) => list)].filter((m) => BUILT.includes(m))) if (!P.modules.includes(m)) errors.push(`plan ${key}: it can lay ${m}s, and has no "${m}" module`);
  }
  if (!part.first) errors.length = 0; // (everything above is quick: every part does it, the first reports it)
  // ---- Climb, held to the layouts from before Phase 18
  const want = JSON.parse(readFileSync(BASELINE, 'utf8')).islands;
  const got = await prints(layoutLevel, undefined, part.mine);
  const keys = Object.keys(want), moved = Object.keys(got).filter((k) => got[k] !== want[k]);
  // ---- every ordinary island in the game's own world: its plan, laid out and climbed
  const { world } = await realWorld();
  const secret = new Set(Object.values(SECRET_ISLANDS));
  const ordinary = world.islands.filter((I) => !I.port && !I.isReef && !I.landmark && !I.wreck && !secret.has(I.name) && ASHORE_BIOMES.has(I.biome));
  if (part.first && (ordinary.some((I) => !ordinaryIsland(I)) || world.islands.filter(ordinaryIsland).length !== ordinary.length)) errors.push('island-moves.js and this check disagree on which islands are ordinary');
  const mine = new Set(ordinary.filter((I, i) => part.mine(i)));
  /**
   * Does layout L of island I lay the island's own move (the first of its moves), meet it before any other on the
   * way up, lay no move the island isn't about, and list everything that crumbles? Its other moves (18.5c) are laid
   * where they fit: counted in `extra`.
   */
  const EDGE = { ladder: 'ladder', vine: 'vine', push: 'boulder' }, extra = { owed: 0, laid: 0, two: new Set(), three: new Set(), ever: new Map() };
  const laysMoves = (I, L, what) => {
    const laid = new Set(L.modules.map((m) => m.type)), own = I.moves[0];
    if (own && BUILT.includes(own) && !laid.has(own)) errors.push(`${what}: about ${own}s first, and lays none`);
    for (const m of BUILT) if (laid.has(m) && !I.moves.includes(m)) errors.push(`${what}: a ${m}, on an island not about ${m}s`);
    const met = L.route.map((n) => EDGE[n.edge]).filter(Boolean);
    if (own && met.length && met[0] !== own) errors.push(`${what}: its own move is the ${own}, and the first met on the way up is a ${met[0]}`);
    const got = BUILT.filter((m) => laid.has(m));
    if (got.length > MOST[L.tier]) errors.push(`${what}: ${got.length} moves on ${L.tier === 'easy' ? 'an' : 'a'} ${L.tier} island (at most ${MOST[L.tier]})`);
    for (const m of I.moves.slice(1)) { extra.owed++; if (laid.has(m)) { extra.laid++; extra.ever.set(I.id + m, true); } else if (!extra.ever.has(I.id + m)) extra.ever.set(I.id + m, false); }
    if (got.length >= 2) extra.two.add(I.id);
    if (got.length >= 3) extra.three.add(I.id);
    const loose = L.pieces.filter((p) => p.crumble).map((p) => p.id).sort().join(), listed = (L.crumbles || []).map((c) => c.id).sort().join();
    if (loose !== listed) errors.push(`${what}: its pieces that crumble (${loose || 'none'}) are not the ones the level lists (${listed || 'none'}): one would be drawn and never fall, or not drawn at all`);
  };
  /** A Tower away from home with no ladder up it (18.5c): what is left of its floors, ledges that crumble, every other one, with a rest halfway. */
  const towers = { n: 0, floors: 0, ladders: 0 };
  const oldFloors = (I, L, what) => {
    if (L.plan !== 'tower') return;
    const loose = L.pieces.filter((p) => p.crumble), ladder = L.modules.some((m) => m.type === 'ladder');
    towers.n++;
    if (ladder) towers.ladders++;
    if (L.tier === 'easy' && loose.length) errors.push(`${what}: ${loose.length} of its tower's floors crumble, on an island near home`);
    if (!ladder && L.tier !== 'easy') towers.floors += loose.length;
    for (const p of loose) if (p.kind !== 'ledge' || p.rest || p.landing) errors.push(`${what}: ${p.id}, a ${p.kind}${p.rest ? ' you rest on' : ''}, crumbles (only ledges out of the wall do)`);
  };
  // ---- the Falls' pools up on the hill (plans/falls.js): water, not a floor drawn blue. Each is sunk into its ledge
  // (T.dips) with its water below the ground round it; the real controller dropped in the middle wades (its feet under
  // the water, a slosh underfoot), and walked in from every side it can come from and out again, never stands on the
  // water and always gets out; in the cold they are ice, and stay as they were
  const { CharacterController } = await load('ashore/controller.js');
  const { POOL } = await load('ashore/plans/falls.js');
  const { ASHORE } = await load('config.js');
  const { mulberry32 } = await load('util.js');
  const ledgePools = { n: 0, ice: 0, ways: 0, levels: 0 };
  const wades = (L, what) => {
    const T = L.T, wet = (L.inland?.pools || []).filter((P) => !P.sea);
    if (L.plan !== 'falls') return;
    ledgePools.levels++;
    if (!wet.length) errors.push(`${what}: no pools up on the hill`);
    const level = { colliders: L.colliders, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ctl = new CharacterController(level, ASHORE), dt = 1 / 60;
    const step = (wish, n, stop = () => false) => { for (let k = 0; k < n && !stop(); k++) if (ctl.update(dt, wish).splashed) return false; return true; };
    for (const P of wet) {
      const at = `${what}: the ${P.spring ? 'spring' : 'pool'} at ${P.x.toFixed(1)}, ${P.z.toFixed(1)}`;
      if (L.biome === 'cold') {
        ledgePools.ice++;
        if (P.deep || T.dips.includes(P) || T.groundAt(P.x, P.z) < P.y - 0.01) errors.push(`${at}: ice in the cold, and sunk like water`);
        continue;
      }
      ledgePools.n++;
      if (!T.dips.includes(P) || !(P.deep > 0) || P.water == null) { errors.push(`${at}: drawn, not sunk into the ground (you could stand on its water)`); continue; }
      if (T.groundAt(P.x, P.z) > P.water - 0.25) errors.push(`${at}: its bed is ${(P.water - T.groundAt(P.x, P.z)).toFixed(2)} m under its water in the middle (at least 0.25 to wade)`);
      if (T.groundTag(P.x, P.z) !== 'water') errors.push(`${at}: ${T.groundTag(P.x, P.z)} underfoot in its middle, not water`);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, x = P.x + Math.cos(a) * (P.r + 0.02), z = P.z + Math.sin(a) * (P.r + 0.02);
        if (T.heightAt(x, z) < P.water) { errors.push(`${at}: its water stands over the ground at its rim`); break; }
      }
      if (P.deep * Math.PI / (2 * P.r) > Math.tan(ASHORE.slopeMax) - 0.1 || P.deep > POOL.deep) errors.push(`${at}: its sides are too steep to walk out of (${P.deep.toFixed(2)} m deep, ${P.r.toFixed(2)} across)`);
      // dropped in the middle: wading, not standing on the water
      ctl.teleport(P.x, T.groundAt(P.x, P.z) + 0.3, P.z);
      step({}, 30);
      if (!ctl.grounded || ctl.pos.y > P.water - 0.2 || ctl.groundTag !== 'water') errors.push(`${at}: dropped in its middle, the explorer stands at ${ctl.pos.y.toFixed(2)} (its water at ${P.water.toFixed(2)}), ${ctl.grounded ? 'on ' + ctl.groundTag : 'in the air'}`);
      // from every side you can come from: in to the middle, wading, and out again
      let ways = 0;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s_ = Math.sin(a), on = T.levelAt(P.x, P.z);
        const ok = (q) => T.levelAt(P.x + c * q, P.z + s_ * q) === on && !T.byFace(P.x + c * q, P.z + s_ * q, 0.5);
        if (!ok(P.r + 0.4) || !ok(P.r + 0.9)) continue;
        ways++;
        const x0 = P.x + c * (P.r + 0.7), z0 = P.z + s_ * (P.r + 0.7), far = () => Math.hypot(ctl.pos.x - P.x, ctl.pos.z - P.z);
        ctl.teleport(x0, T.groundAt(x0, z0) + 0.05, z0);
        if (!step({ wishX: -c * 0.6, wishZ: -s_ * 0.6 }, 180, () => far() < 0.3) || !step({}, 20)) { errors.push(`${at}: walked into from ${Math.round((a * 180) / Math.PI)}°, the explorer splashed`); continue; }
        if (far() > 0.6) continue; // (something in the way: the face of the tier above, a rock)
        if (ctl.pos.y > P.water - 0.2) errors.push(`${at}: walked into from ${Math.round((a * 180) / Math.PI)}°, the explorer stands at ${ctl.pos.y.toFixed(2)}, its water at ${P.water.toFixed(2)}`);
        step({ wishX: c, wishZ: s_ }, 240, () => far() > P.r + 0.4 && ctl.grounded);
        if (far() <= P.r + 0.4 || !ctl.grounded || ctl.pos.y < P.water) errors.push(`${at}: the explorer can't walk out of it towards ${Math.round((a * 180) / Math.PI)}° (still ${far().toFixed(2)} m from its middle, at ${ctl.pos.y.toFixed(2)})`);
      }
      if (ways < 2) errors.push(`${at}: only ${ways} side${ways === 1 ? '' : 's'} to walk in from`);
      ledgePools.ways += ways;
    }
  };
  const climber = await testClimber();
  const byPlan = {}, tiers = {}, versions = {};
  let secs = 0;
  for (const I of mine) {
    const choice = planFor(I), what = `${I.name} (${choice.plan})`;
    if (!PLANS[choice.plan]) { errors.push(`${I.name}: no plan called "${choice.plan}"`); continue; }
    if (levelVersion(I) !== choice.lv || !Number.isInteger(choice.lv)) errors.push(`${what}: level version ${levelVersion(I)}, its plan says ${choice.lv}`);
    byPlan[choice.plan] = (byPlan[choice.plan] || 0) + 1;
    versions['level ' + choice.lv] = (versions['level ' + choice.lv] || 0) + 1;
    // (landing on the side facing Port Haven; a landing can be anywhere round the coast, and a few rare ones don't lay out: docs/STATUS.md)
    const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
    tiers[L.tier] = (tiers[L.tier] || 0) + 1;
    if (L.plan !== choice.plan) errors.push(`${what}: laid out by ${L.plan}`);
    if (!L.validation.ok) { errors.push(`${what}, ${L.tier}: ${L.validation.errors.slice(0, 3).join('; ')}`); continue; }
    laysMoves(I, L, what);
    oldFloors(I, L, what);
    const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
    secs += climber(level, generatedRoute(L), `${what}, ${L.tier}`, errors, 3);
  }
  let moveNote;
  if (part.first) {
    // ---- each island's moves (18.5, island-moves.js): its own first, one its plan can lay there, and after it (18.5c) ones
    // its plan lays after that; one move near home (never a ladder), two at most on a medium island, three on a hard one;
    // in every biome no move the own move of more than a third of its islands or on more than half of them in all, and
    // every move the plans can lay on two or more where two can take it
    const moved_ = {};
    for (const I of ordinary) {
      const tier = difficultyFor(I).tier, own = I.moves?.[0];
      if (!Array.isArray(I.moves) || I.moves.length > MOST[tier] || new Set(I.moves).size !== I.moves.length) { errors.push(`${I.name} (${tier}): moves ${JSON.stringify(I.moves)}`); continue; }
      if (I.moves.join() !== planFor(I).moves.join()) errors.push(`${I.name}: planFor gives moves ${planFor(I).moves}, the world ${I.moves}`);
      if (own && !movesOpen(I).includes(own) && !movesAfter(I, null).includes(own)) errors.push(`${I.name} (${planFor(I).plan}): about ${own}s first, which its plan can't lay there`);
      for (const m of I.moves.slice(1)) if (![...movesAfter(I, own), ...movesAfter(I, null)].includes(m)) errors.push(`${I.name} (${planFor(I).plan}): ${m}s after its ${own}, which its plan can't lay there`);
      if (tier === 'easy' && I.moves.includes('ladder')) errors.push(`${I.name}: a ladder on an island near home`);
      const B = (moved_[I.biome] ||= { n: 0, ...Object.fromEntries(MOVES.map((m) => [m, 0])), own: Object.fromEntries(MOVES.map((m) => [m, 0])), able: Object.fromEntries(MOVES.map((m) => [m, 0])), list: [] });
      B.n++; B.list.push(I);
      for (const m of I.moves) B[m]++;
      if (own) B.own[own]++;
      for (const m of new Set([...movesOpen(I), ...movesAfter(I, null), ...movesOpen(I).flatMap((o) => movesAfter(I, o))])) B.able[m]++;
    }
    for (const I of world.islands.filter((I) => !ordinaryIsland(I))) if (I.moves?.length) errors.push(`${I.name}: moves ${I.moves}, on an island with a level of its own (or none)`);
    for (const [biome, B] of Object.entries(moved_)) {
      for (const m of MOVES) if (B.own[m] > moveCap(B.n)) errors.push(`${biome}: the ${m} is the own move of ${B.own[m]} of ${B.n} islands (at most ${moveCap(B.n)})`);
      for (const m of MOVES) if (B[m] > moveCapAll(B.n)) errors.push(`${biome}: ${B[m]} of ${B.n} islands about ${m}s (at most ${moveCapAll(B.n)})`);
      for (const m of BUILT) if (B.able[m] >= 2 && B[m] < 2) errors.push(`${biome}: ${B[m]} island${B[m] === 1 ? '' : 's'} about ${m}s, where ${B.able[m]} could be`);
    }
    moveNote = Object.entries(moved_).map(([b, B]) => `${b} ${MOVES.map((m) => `${B[m]} ${m} (${B.own[m]} its own)`).join(', ')} of ${B.n}`).join('; ');
    if (ordinary.length < 60) errors.push(`only ${ordinary.length} ordinary islands in the world: is the filter right?`);
    // ---- no two neighbours within 1.5 km on the same plan (Climb's included), and no shaped island left on Climb
    for (const I of ordinary) for (const J of ordinary) {
      if (J.id > I.id && planFor(J).plan === planFor(I).plan && Math.hypot(I.x - J.x, I.z - J.z) < 1500) errors.push(`${I.name} and ${J.name} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both laid out by ${planFor(I).plan}`);
    }
    const waiting = ordinary.filter((I) => I.form?.kind && planFor(I).plan === 'climb').map((I) => I.name);
    if (waiting.length) errors.push(`shaped islands still on Climb: ${waiting.join(', ')}`);
  }
  // ---- the plans that follow a coast, and the plans for round islands (18.3): only on a coast that suits, at a level past Climb's,
  // and from any side you land: the rowboat put in from every degree round (cheap: the ground is
  // laid once), and four whole layouts (the first, facing home, is climbed above), the others a quarter round and
  // more by a bearing of the island's own, so that between them the islands cover the circle; none goes to Climb, strays far from the ship, or is rolled
  // again more than a few times (docs/STATUS.md has the sweep every 2° this stands in for)
  const { startCoast } = await load('ashore/plans/coast.js');
  const STRAY = 35, angOff = (a, b) => (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180) / Math.PI;
  // (and none takes long to lay out: its tests by the real controller, vines' above all, held to WORK steps a landing; Thistle
  // Point's vines took six million and three seconds before validateVines learnt to stop at the first error)
  const WORK = 1e6;
  let landings = 0, puts = 0, strayMost = 0, rolls = 0, most = { work: 0, at: '' };
  const coastal = ordinary.filter((I) => PLANS[planFor(I).plan]?.kinds);
  const look = await stillLook(), seen = { islets: 0, ring: 0 };
  for (const I of coastal.filter((I) => mine.has(I))) {
    const c = planFor(I), P = PLANS[c.plan];
    if (c.plan in seen) seen[c.plan]++;
    if (!P.kinds.includes(I.form?.kind || 'round')) errors.push(`${I.name}: the ${c.plan} plan on a ${I.form?.kind || 'round'} island (it suits ${P.kinds.join(', ')})`);
    if (!P.biomes.includes(I.biome)) errors.push(`${I.name}: the ${c.plan} plan on a ${I.biome} island`);
    if (c.lv < 2) errors.push(`${I.name}: its level changed with its plan, and is still at ${c.lv}`);
    for (const attempt of [0, 1]) {
      const C = startCoast(I, { attempt }, P.layout.spec);
      let most = 0, at = 0;
      for (let deg = 0; deg < 360; deg++) {
        const a = (deg * Math.PI) / 180;
        try { C.land(a); } catch (e) { errors.push(`${I.name} (${c.plan}): nowhere to land from ${deg}°`); break; }
        puts++;
        if (angOff(C.a0, a) > most) { most = angOff(C.a0, a); at = deg; }
      }
      strayMost = Math.max(strayMost, most);
      if (most > STRAY) errors.push(`${I.name} (${c.plan}): from ${at}° the rowboat puts in ${most.toFixed(0)}° round the shore from the ship (at most ${STRAY}°)`);
    }
    const home = Math.atan2(-I.z, -I.x), own = ((17 + ((I.id * 29) % 56)) * Math.PI) / 180;
    for (let k = 0; k < 4; k++) {
      const deg = k * 90 + (k ? (own * 180) / Math.PI : 0), L = await worldLayout(I, home + (deg * Math.PI) / 180);
      landings++; rolls += L.attempt;
      const what = `${I.name} (${c.plan}), landed on ${deg.toFixed(0)}° round from the side facing home`;
      if (L.T?.coast) look.hold(L, `${I.name} (${L.plan}), landed ${deg.toFixed(0)}° round from the side facing home`);
      if (L.work > most.work) most = { work: L.work, at: I.name };
      if (L.work > WORK) errors.push(`${what}: ${(L.work / 1e6).toFixed(1)} million steps of the controller to lay out (at most ${WORK / 1e6} million: a phone waits for every one)`);
      if (L.plan !== c.plan || !L.validation.ok) { errors.push(`${what}: ${L.wanted ? 'no room for it, laid out by ' + L.plan : L.validation.errors.slice(0, 2).join('; ')}`); continue; }
      if (angOff(L.a0, home + (deg * Math.PI) / 180) > STRAY || L.attempt >= 8) errors.push(`${what}: the rowboat put in ${angOff(L.a0, home + (deg * Math.PI) / 180).toFixed(0)}° round from the ship after ${L.attempt + 1} tries`);
      if (L.checkpoints.length < 3 || L.checkpoints.length > 5 || !L.vault || !L.chests.length) errors.push(`${what}: ${L.checkpoints.length} lanterns, ${L.vault ? 'a' : 'no'} vault, ${L.chests.length} chests`);
      if (L.ladders?.length && L.tier === 'easy') errors.push(`${I.name} (${c.plan}): a ladder on an easy island`);
      laysMoves(I, L, what);
      oldFloors(I, L, what);
      wades(L, what);
    }
  }
  // (18.5c) the other moves: laid where they fit, so not from every landing; but every one an island is given is laid from
  // one of its four at least (or it should not be handed out there: CANT in island-moves.js), and across the sea islands
  // with two moves and with three are real
  for (const I of mine) for (const m of I.moves.slice(1)) if (extra.ever.get(I.id + m) === false) errors.push(`${I.name} (${planFor(I).plan}): ${m}s after its ${I.moves[0]}, and lays none from any of its four landings`);
  // (and the Falls on generated islands in every biome)
  {
    const rng = mulberry32(0xfa11);
    for (const biome of ASHORE_BIOMES) for (let i = 0; i < 2; i++) {
      const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan: 'falls' });
      if (L.plan === 'falls' && L.validation.ok) wades(L, `falls: ${biome} island seed ${I.seed}`);
    }
  }
  // Sprat Islet, landed on from 157.5° to 160.5°, failed all ten tries it once had (two pieces overlapping): it lays out now, and is climbed
  const sprat = ordinary.find((I) => I.name === 'Sprat Islet');
  for (let deg = 157.5; sprat && deg <= 160.5; deg += 0.5) {
    if (!part.mine()) continue;
    const L = layoutLevel(sprat, { landingAngle: (deg * Math.PI) / 180 });
    if (!L.validation.ok) errors.push(`Sprat Islet from ${deg}°, after ${L.attempt + 1} tries: ${L.validation.errors.slice(0, 2).join('; ')}`);
    else if (deg === 160) climber({ ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }, generatedRoute(L), 'Sprat Islet from 160°', errors, 3); // (and climbed)
  }
  const lent = { still: { errors: look.errors, tally: { ...look.tally, seen } } };
  const tally = {
    laid: Object.keys(got).length, moved, byPlan, tiers, versions, secs, landings, puts, rolls, strays: [strayMost], hardest: [most], towers, ledgePools,
    extra: { owed: extra.owed, laid: extra.laid, two: extra.two.size, three: extra.three.size },
  };
  if (!part.first) return { errors, tally, lent };
  // ---- the rest is quick, and done once
  // islands whose level has changed are ordinary islands, by their names in the world, at a version past 0
  for (const [name, lv] of Object.entries(RELEVELED)) {
    if (!ordinary.some((I) => I.name === name)) errors.push(`RELEVELED names "${name}", which is not an ordinary island in the world`);
    if (!Number.isInteger(lv) || lv < 1) errors.push(`RELEVELED gives ${name} level ${lv}: a changed level is 1 or more`);
  }
  // ---- levels that are their own stay at 0
  for (const I of [...world.islands.filter((I) => I.landmark || secret.has(I.name)), { ...world.wreck, wreck: true }]) {
    if (levelVersion(I) !== 0) errors.push(`${I.name || 'the wreck'}: level version ${levelVersion(I)}; a level of its own stays at 0`);
  }
  // ---- saves
  const d = migrate({ ashore: { 3: { visited: true, coins: ['c1', 'c4'], caches: ['g0'], chest: true }, 7: { visited: true, coins: ['c2'], caches: [], chest: false, lv: 2 }, 9: null } });
  const old = d.ashore[3];
  if (old.lv !== 0 || !old.visited || !old.chest || old.coins.join() !== 'c1,c4' || old.caches.join() !== 'g0') errors.push('a record from before lv should be at level 0 with everything it had');
  if (d.ashore[7].lv !== 2 || d.ashore[9] !== null) errors.push('migrate changed a record that already had its lv (or one that is no record)');
  const kept = meetLevel(structuredClone(old), 0);
  if (kept.coins.length !== 2 || kept.caches.length !== 1 || !kept.chest || !kept.visited) errors.push('a record on the level it was made on should keep its coins, caches and chest');
  const moved1 = meetLevel(structuredClone(old), 1);
  if (!moved1.visited || !moved1.chest || moved1.coins.length || moved1.caches.length || moved1.lv !== 1) errors.push('a record from an older level should stay visited with its chest found, and its coins and caches start fresh');
  moved1.coins.push('c0');
  if (meetLevel(moved1, 1).coins.length !== 1) errors.push('a record met on its new level again was reset again');
  const fresh = meetLevel(null, 1);
  if (fresh.visited || fresh.chest || fresh.coins.length || fresh.caches.length || fresh.lv !== 1) errors.push('a new record should be unvisited, empty and at the level it is made on');
  return { errors, tally: { ...tally, once: { nPlans: Object.keys(PLANS).length, tests: keys.length, ordinary: ordinary.length, coastal: coastal.length, moveNote } }, lent };
}

/** The limits on the whole, and what it adds up to. */
export function finish({ laid, moved, byPlan, tiers, versions, secs, landings, puts, rolls, strays, hardest, towers, ledgePools, extra, once: { nPlans, tests, ordinary, coastal, moveNote } }) {
  const errors = [], strayMost = Math.max(...strays), most = hardest.reduce((a, b) => (b.work > a.work ? b : a));
  if (laid !== tests) errors.push(`tools/level-baseline.json has ${tests} test islands, tools/level-baseline.mjs lays out ${laid}`);
  if (moved.length) errors.push(`Climb lays out ${moved.length} of ${tests} test islands differently from before Phase 18 (${moved.slice(0, 6).join(', ')}): saved coins are by id, so an island that moves needs a new lv (plans.js) and tools/level-baseline.mjs run again`);
  if (extra.two < 20 || extra.three < 1) errors.push(`${extra.two} islands lay two moves or more and ${extra.three} three: away from home many should have two (at least 20, and one with three)`);
  if (towers.floors < 4) errors.push(`only ${towers.floors} crumbling floors on the world's towers with no ladder (${towers.n} tower layouts, ${towers.ladders} with a ladder)`);
  if (ledgePools.levels < 8 || !ledgePools.n || !ledgePools.ice) errors.push(`the Falls' pools: ${ledgePools.n} of water and ${ledgePools.ice} of ice on ${ledgePools.levels} levels: is the filter right?`);
  const told = (o) => Object.entries(o).map(([k, n]) => `${n} ${k}`).join(', ');
  return { errors, note: `${nPlans} plan${nPlans === 1 ? '' : 's'}; Climb lays out ${tests} test islands as before Phase 18; ${ordinary} ordinary islands in the world (${told(byPlan)}; ${told(tiers)}; ${told(versions)}), all laid out and climbed, ${Math.round(secs / Math.max(1, ordinary))} s each on average; no two islands within 1.5 km on the same plan and no shaped island on Climb; moves: ${moveNote}; each island's own laid from every landing and met first, its others ${extra.laid} times of ${extra.owed} (${extra.two} islands with two moves or more, ${extra.three} with three); ${towers.floors} crumbling floors on the towers with no ladder; ${coastal} islands on a plan that follows their coast or one for round islands, laid out from ${landings} landings (${rolls} re-rolls; ${(most.work / 1e6).toFixed(2)} million steps of the controller at most, ${most.at}), the rowboat put in from ${puts} bearings, ${strayMost.toFixed(0)}° from the ship at most; the Falls' ${ledgePools.n} pools up on the hill on ${ledgePools.levels} levels waded in from ${ledgePools.ways} sides and out again (and ${ledgePools.ice} of ice in the cold); landmarks, the wreck and the ridge walk at level 0; old saves keep visited and their chests` };
}
