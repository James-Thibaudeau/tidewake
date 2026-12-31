// The far sea on paper (Phase 24.1: far-rules.js, FAR in config.js, FAR_SEA in sea-zones.js, World(seed, 'far')):
// the home sea hasn't moved with the far sea built; the far sea against tools/far-baseline.json (`node
// tools/check.mjs far write` writes it); its islands, the cairn's and the harbour's, its zones and bands; every far
// island laid out by its plan and climbed, to its flower too; provisions' sums; who may cross; how a voyage ends;
// names; the save's record; the house's shares. And the game's side (24.2: far.js, far-crossing.js): which sea is live
// (the waves' zones on the CPU and in the shaders, the sea loop on the live world), the edge and the crossing, the save
// wired in (old saves home with nothing open, a reload out there out there, a save mid-crossing at the edge it left),
// provisions bought and used, and the lines (far-text.js) all used; his last cairn (24.5: farCairn); the living sea (24.9: the home sea's rolls
// as they were, and a far sighting's words and news).
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync, existsSync } from '../check-runner.mjs';
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { farHarbour, farVillages, farGame, farCairn, farChart } from './lib/far.mjs';
import { homeUnmoved, farNews } from './lib/sea-life.mjs';
import { ROOT, SRC, load, source } from './lib/source.mjs';
import { realWorld, worldLayout, worldBaseline } from './lib/world.mjs';
import { zonesAgree } from './lib/zones.mjs';

export default async function far(write) {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { World } = await realWorld();
  const { WORLD_SEED, FAR, DAY_LENGTH, ROUGH, UPGRADES, ASHORE_BIOMES, SECRET_ISLANDS, WORLD_HALF } = await load('config.js');
  const R = await load('far-rules.js');
  const Z = await load('sea-zones.js');
  const { planFor, PLANS, BUILT } = await load('ashore/plans.js');
  const { ordinaryIsland, movesOpen, movesAfter, moveCap, moveCapAll, MOST } = await load('ashore/island-moves.js');
  const { difficultyFor } = await load('ashore/kit.js');
  const { flowerOf } = await load('ashore/flowers.js');
  const { layoutLevel } = await load('ashore/modules.js');
  const { LAUNCHED, SAIL } = await load('restore-rules.js');
  const { NAMES } = await load('eruption-text.js');
  const { prints, BASELINE } = await import(pathToFileURL(join(ROOT, 'tools', 'level-baseline.mjs')).href);
  const q = (v) => Math.round(v * 1000) / 1000;

  // ---- the home sea hasn't moved: built before and after the far sea, the same world; its zones where they were;
  // Climb's test islands as tools/level-baseline.json has them; the islands as tools/world-baseline.json has them
  const print = (W) => JSON.stringify([W.islands.map((I) => [I.id, I.name, q(I.x), q(I.z), q(I.r), I.biome, I.seed, q(I.peak), I.form?.kind || 0, I.moves, q(I.treasure.x), q(I.treasure.z), I.treasure.value, I.dock ? [q(I.dock.x), q(I.dock.z)] : 0, I.rocks.length, I.russet || 0, I.away ?? 0, I.plan || 0]), W.reefs.map((F) => [q(F.x), q(F.z), F.rocks.length]), W.wreck && [q(W.wreck.x), q(W.wreck.z)]]);
  const zonesNow = () => JSON.stringify([Z.SEA_ZONES, [...Z.ZONE_AT]]);
  const before = new World(WORLD_SEED), zones0 = zonesNow();
  const far = new World(FAR.seed, 'far');
  const after = new World(WORLD_SEED);
  expect(print(before) === print(after), 'the home sea is not the same world once the far sea has been built');
  expect(zonesNow() === zones0, "building the far sea moved the home sea's zones");
  expect(before.sea === 'home' && far.sea === 'far' && before.zones === Z.HOME_SEA && far.zones === Z.FAR_SEA && before.half === WORLD_HALF && far.half === FAR.half, 'each world should know its sea, its zones and its size');
  const was = worldBaseline();
  expect(before.islands.length === was.islands.length && was.islands.every((B) => { const I = before.islands[B.id]; return I && q(I.x) === B.x && q(I.z) === B.z && q(I.r) === q(B.r) && I.seed === B.seed; }), 'the home sea is not the world tools/world-baseline.json has');
  expect(before.islands.every((I) => !I.russet && I.away == null && !I.plan), 'a home island has something only far islands have (russet, away, plan)');
  const want = JSON.parse(readFileSync(BASELINE, 'utf8')).islands, got = await prints(layoutLevel);
  expect(Object.keys(want).every((k) => got[k] === want[k]), "Climb's test islands are not laid out as tools/level-baseline.json has them");

  // ---- the far sea itself
  const islands = far.islands, H = far.harbour, W = FAR.wayIn, ord = islands.filter(ordinaryIsland);
  const look = (I) => (I.russet ? 'russet' : I.biome);
  expect(islands.length === FAR.islands, `the far sea has ${islands.length} islands, FAR asks for ${FAR.islands}`);
  expect(far.reefs.length === FAR.reefs && !far.wreck && far.home === null, `the far sea has ${far.reefs.length} reefs (FAR asks for ${FAR.reefs}), and no wreck and no Port Haven`);
  expect(islands.every((I) => (I.name === null || I.port) && !I.landmark && !I.secret && !I.mark && !I.yeti && I.away > 0), 'a far island has a name, a landmark or a secret, or no `away`');
  expect(H === islands[0] && H.port && far.ports.length === 3 && far.ports[0] === H && H.x === FAR.harbour.x && H.z === FAR.harbour.z && H.dock && H.russet, 'the harbour should be island 0, the far sea\'s first port, where FAR puts it');
  expect(ord.length === islands.length - 3, `${islands.length - 3 - ord.length} far islands are not ordinary (every one but the harbour and the two villages is)`);
  const russet = islands.filter((I) => I.russet);
  expect(russet.every((I) => I.biome === 'temperate'), 'a russet island is not temperate (russet is a look, not a biome)');
  expect(russet.length >= islands.length * 0.25 && russet.length <= islands.length * 0.45, `${russet.length} of ${islands.length} far islands are russet; about a third should be`);
  expect(islands.every((I) => ASHORE_BIOMES.has(I.biome)), 'a far island in a biome nobody can land in');
  expect(ord.every((I) => difficultyFor(I).tier !== 'easy'), 'an easy island in the far sea (every far island is medium or hard)');
  // the way in: open water, no island or reef within its clear water, and no rough water
  // (the great gate off the harbour is sailed through: farHarbour)
  const deep = (x, z) => { const k = far.rockHit(x, z, 8); return far.heightAt(x, z) < -3 && (!k || !!k.gate); };
  expect(islands.every((I) => Math.hypot(I.x - W.x, I.z - W.z) - I.bound >= W.clear - 1) && far.reefs.every((F) => Math.hypot(F.x - W.x, F.z - W.z) >= W.clear), `an island or a reef within ${W.clear} m of the way in`);
  expect(Z.FAR_SEA.seaAt(W.x, W.z).rough === 0 && deep(W.x, W.z) && Math.abs(W.x) < FAR.half - 250, 'the way in is not plain, open water inside the edge');
  // the cairn's island: the rule's, temperate (russet too), ordinary, its shore the nearest of those to the way in
  const C = far.cairn, shore = (I) => Math.hypot(I.x - W.x, I.z - W.z) - I.r;
  expect(C && C === R.cairnIsland(islands, W) && C.biome === 'temperate' && ordinaryIsland(C), 'the cairn is not on the island its rule gives, or that is not an ordinary temperate island');
  expect(C && ord.filter((I) => I.biome === 'temperate').every((I) => shore(I) >= shore(C)), "another temperate island's shore is nearer the way in than the cairn's");
  expect(C && shore(C) < 2000, `the cairn's island is ${C && Math.round(shore(C))} m from the way in: it should be in sight of it`);
  // the harbour on the far side, its quay facing the way in, and open water before it where its three piers will be
  expect(H.x > FAR.half * 0.6 && Math.hypot(H.x - W.x, H.z - W.z) > FAR.half * 1.5, 'the harbour is not on the far side from the way in');
  expect(Math.abs(Math.atan2(Math.sin(H.dock.angle - Math.atan2(W.z - H.z, W.x - H.x)), Math.cos(H.dock.angle - Math.atan2(W.z - H.z, W.x - H.x)))) < 0.5, "the harbour's quay doesn't face the way in");
  let quay = 0;
  for (let a = -0.35; a <= 0.351; a += 0.07) for (let d = H.dock.endR + 20; d <= H.dock.endR + 220; d += 20) {
    const x = H.x + Math.cos(H.dock.angle + a) * d, z = H.z + Math.sin(H.dock.angle + a) * d;
    quay++;
    if (!deep(x, z)) { errors.push(`no open water off the harbour's quay at ${Math.round(x)}, ${Math.round(z)}`); a = 1; break; }
  }
  // the way from the way in to the harbour's quay by water, on a 25 m grid, inside the edge's current
  const cell = 25, lim = FAR.half - 250, n = Math.floor((2 * lim) / cell) + 1, at = (i) => -lim + i * cell;
  const water = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) water[j * n + i] = deep(at(i), at(j)) ? 1 : 0;
  const idx = (x, z) => Math.round((z + lim) / cell) * n + Math.round((x + lim) / cell);
  const dist = new Float64Array(n * n).fill(Infinity), heap = [];
  const push = (d, k) => { heap.push([d, k]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  const from = idx(W.x, W.z), to = idx(H.dock.x, H.dock.z);
  dist[from] = 0; push(0, from);
  while (heap.length) {
    const [d, k] = pop();
    if (d > dist[k]) continue;
    const i = k % n, j = (k - i) / n;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj, kk = jj * n + ii;
      if ((!di && !dj) || ii < 0 || jj < 0 || ii >= n || jj >= n || !water[kk]) continue;
      const nd = d + cell * Math.hypot(di, dj);
      if (nd < dist[kk]) { dist[kk] = nd; push(nd, kk); }
    }
  }
  const route = dist[to];
  expect(water[from] && water[to] && Number.isFinite(route), "there is no way by water from the way in to the harbour's quay");

  // ---- against tools/far-baseline.json
  const base = {
    about: "The far sea (Phase 24) as World(FAR.seed, 'far') builds it: tools/check.mjs far holds it to this. Written by `node tools/check.mjs far write` when the far sea is meant to change.",
    seed: FAR.seed, half: FAR.half, reefs: far.reefs.length, cairn: C?.id ?? null, harbour: [q(H.x), q(H.z), q(H.dock.x), q(H.dock.z)],
    islands: islands.map((I) => ({ id: I.id, x: q(I.x), z: q(I.z), r: q(I.r), look: look(I), seed: I.seed, form: I.form?.kind || 'round', plan: I.port ? null : planFor(I).plan, moves: I.moves, tier: I.port ? null : difficultyFor(I).tier })),
  };
  const FILE = join(ROOT, 'tools', 'far-baseline.json');
  const text = (B) => JSON.stringify(B, null, 0).replace(/\},\{/g, '},\n{').replace('"islands":[', '"islands":[\n') + '\n';
  if (write === 'write') { (await import('node:fs')).writeFileSync(FILE, text(base)); }
  if (!existsSync(FILE)) errors.push('tools/far-baseline.json is missing: `node tools/check.mjs far write` writes it');
  else {
    const B = JSON.parse(readFileSync(FILE, 'utf8'));
    const moved = base.islands.filter((I, k) => JSON.stringify(I) !== JSON.stringify(B.islands[k]));
    expect(B.seed === base.seed && B.half === base.half && B.reefs === base.reefs && B.cairn === base.cairn && JSON.stringify(B.harbour) === JSON.stringify(base.harbour) && B.islands.length === base.islands.length && !moved.length,
      `the far sea is not the one tools/far-baseline.json has${moved.length ? ` (${moved.length} islands differ, the first ${moved[0].id})` : ''}: run \`node tools/check.mjs far write\` only if it was meant to change`);
  }

  // ---- its zones and bands (FAR_SEA): a calm pocket round the harbour, the Outer Swell along every edge, no home waters
  const M = Z.FAR_SEA, S = (x, z) => M.seaAt(x, z);
  expect(Z.seaNamed('far') === M && Z.seaNamed('home') === Z.HOME_SEA && Z.HOME_SEA.zones === Z.SEA_ZONES, 'seaNamed does not give each sea its own rules');
  const hz = M.zones.find((Q) => Q.id === 'harbour'), edge = M.zones.find((Q) => Q.edge);
  expect(hz && hz.x === H.x && hz.z === H.z && hz.shallow === 1 && !hz.severity, 'the harbour\'s calm water is not round the harbour');
  expect(M.zones.every((Q) => !Q.landmark) && M.zones.findIndex((Q) => Q.edge) === M.zones.length - 1, 'the far sea has a landmark\'s zone, or its edge band is not its last row');
  expect(edge && edge.severity && edge.inner <= FAR.half - 250 && edge.outer >= FAR.half && edge.inner - (edge.fadeIn ?? edge.fade) > Math.abs(W.x), 'the Outer Swell should be full from before the edge\'s current to the edge, and start past the way in');
  const roundH = Array.from({ length: 48 }, (_, a) => [H.x + Math.cos((a / 48) * Math.PI * 2) * (H.bound + 100), H.z + Math.sin((a / 48) * Math.PI * 2) * (H.bound + 100)]);
  expect(roundH.every(([x, z]) => !S(x, z).rough && S(x, z).shallow === 1), 'the harbour is in rough water, or out of its calm');
  expect(S(H.x, H.z).wave === hz.wave && M.bandAt(H.x, H.z) === 'coastal' && M.bandAt(W.x, W.z) === 'open', 'the harbour should be calm and coastal, the way in open sea');
  let homeBand = 0;
  for (let x = -FAR.half; x <= FAR.half; x += 250) for (let z = -FAR.half; z <= FAR.half; z += 250) if (M.bandAt(x, z) === 'home') homeBand++;
  expect(!homeBand, `the far sea has home waters at ${homeBand} points`);
  expect(S(FAR.half - 100, 0).rough === 1 && S(-FAR.half + 100, 0).rough === 1 && S(0, FAR.half - 100).rough === 1, 'the far sea\'s edges, near and far, are not rough');
  const kk = [1, 1, 0];
  for (const Q of M.zones) {
    expect(Q.fade >= 200 && (Q.fadeIn ?? Q.fade) >= 200, `far ${Q.id}: a fade under 200 m`);
    let last = [...M.waveFactors(Q.x, Q.z, kk)], worst = 0;
    for (let d = 1; d <= Q.outer + Q.fade + 50; d++) { const v = M.waveFactors(Q.x + d, Q.z, kk); worst = Math.max(worst, ...v.map((u, j) => Math.abs(u - last[j]))); last = [...v]; }
    expect(worst <= 0.008, `far ${Q.id}: the waves step by ${worst.toFixed(4)} in one metre`);
  }
  const compared = zonesAgree(M, ROUGH, errors);
  expect(Z.SEA_ZONE_GLSL === Z.HOME_SEA.glsl && M.glsl !== Z.SEA_ZONE_GLSL, 'the shaders should be drawing the home sea, and the far sea have zone code of its own');

  // ---- every far island laid out by its plan (spread so no two neighbours share one) and climbed, to its flower too
  const climber = await testClimber();
  const byPlan = {};
  let secs = 0, flowers = 0;
  for (const I of ord) {
    const c = planFor(I), P = PLANS[c.plan], what = `far island ${I.id} (${look(I)}, ${I.form?.kind || 'round'}, ${c.plan})`;
    byPlan[c.plan] = (byPlan[c.plan] || 0) + 1;
    expect(I.plan === c.plan && P && (!P.kinds || P.kinds.includes(I.form?.kind || 'round')) && (!P.biomes || P.biomes.includes(I.biome)), `${what}: a plan that doesn't suit its coast or its biome`);
    expect(!(I.form && c.plan === 'climb'), `${what}: a shaped island on Climb`);
    for (const J of ord) if (J.id > I.id && planFor(J).plan === c.plan && Math.hypot(I.x - J.x, I.z - J.z) < 1500) errors.push(`far islands ${I.id} and ${J.id} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both laid out by ${c.plan}`);
    // (its own move first, one its plan can lay there, and after it ones its plan lays after that: 18.5c)
    expect(I.moves.length <= MOST[difficultyFor(I).tier] && (!I.moves.length || movesOpen(I).includes(I.moves[0]) || movesAfter(I, null).includes(I.moves[0])), `${what}: moves ${I.moves}, which its plan can't lay there`);
    for (const m of I.moves.slice(1)) expect([...movesAfter(I, I.moves[0]), ...movesAfter(I, null)].includes(m), `${what}: ${m}s after its ${I.moves[0]}, which its plan can't lay there`);
    const L = await worldLayout(I, Math.atan2(W.z - I.z, W.x - I.x));
    if (L.plan !== c.plan || !L.validation.ok) { errors.push(`${what}: ${L.plan !== c.plan ? 'laid out by ' + L.plan : L.validation.errors.slice(0, 2).join('; ')}`); continue; }
    const laid = new Set(L.modules.map((m) => m.type));
    expect(!I.moves.length || !BUILT.includes(I.moves[0]) || laid.has(I.moves[0]), `${what}: about ${I.moves[0]}s first, and lays none`);
    for (const m of BUILT) expect(!laid.has(m) || I.moves.includes(m), `${what}: a ${m}, on an island not about ${m}s`);
    const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }, route = generatedRoute(L);
    secs += climber({ ...level, colliders: structuredClone(level.colliders) }, route, what, errors, 3); // (a copy: what crumbles under this climb is whole for the next)
    const k = flowerOf(I), F = L.flower;
    if (!k) { errors.push(`${what}: no flower grows on it`); continue; }
    if (!F) { errors.push(`${what}: the ${k} has no place on its level`); continue; }
    let nodes = [...route, { type: 'ground', x: F.x, y: F.y, z: F.z }];
    if (F.from) {
      let best = 0;
      route.forEach((p, i) => { if (Math.hypot(p.x - F.from[0], p.z - F.from[1]) < Math.hypot(route[best].x - F.from[0], route[best].z - F.from[1])) best = i; });
      nodes = [...route.slice(0, best + 1), { type: 'ground', x: F.from[0], z: F.from[1], y: L.T.groundAt(F.from[0], F.from[1]) }, nodes[nodes.length - 1]];
    }
    secs += climber(level, nodes, `${what}, to the ${F.place} ${k}`, errors, 3);
    flowers++;
  }
  expect(far.ports.every((I) => !flowerOf(I)), 'a far port has a flower');
  const biomes = {};
  for (const I of ord) (biomes[I.biome] ||= []).push(I);
  for (const [b, list] of Object.entries(biomes)) for (const m of BUILT) {
    expect(list.filter((I) => I.moves[0] === m).length <= moveCap(list.length), `far ${b}: the ${m} is the own move of more islands than ${moveCap(list.length)}`);
    expect(list.filter((I) => I.moves.includes(m)).length <= moveCapAll(list.length), `far ${b}: more islands about ${m}s than ${moveCapAll(list.length)}`);
  }

  // ---- provisions: the slowest sails (the first sails, in the lightest wind, beating dead into it all the way, at the
  // share of the best speed made good debug-income.js takes) reach the harbour from the way in on full lockers with a
  // day to spare, the crossing out paid for
  const pos = source[join(SRC, 'boat.js')].match(/export function pointOfSail\(a\) \{([\s\S]*?)\n\}/)?.[1];
  const winds = [...(source[join(SRC, 'weather.js')].match(/export const WEATHER = \{([\s\S]*?)\n\};/)?.[1] || '').matchAll(/wind: ([\d.]+)/g)].map((m) => +m[1]);
  const practical = Number(source[join(SRC, 'debug-income.js')].match(/const PRACTICAL = ([\d.]+);/)?.[1]);
  const speedK = source[join(SRC, 'boat.js')].includes('wind.strength * 15 * up.sail');
  if (!pos || !winds.length || !practical || !speedK) errors.push("can't read the boat's speed rule (boat.js), the winds (weather.js) or PRACTICAL (debug-income.js): update this check");
  let slowest = 0, reach = null;
  if (pos && winds.length && practical) {
    const lerp = (a, b, t) => a + (b - a) * t, pointOfSail = new Function('lerp', `return (a) => {${pos}\n}`)(lerp);
    let up = 0;
    for (let a = 0; a <= Math.PI / 2; a += 0.005) up = Math.max(up, pointOfSail(a) * Math.cos(a));
    slowest = Math.min(...winds) * up * 15 * UPGRADES.find((U) => U.key === 'sail').tiers[0].value * practical;
    reach = R.lockersReach(route, slowest);
    expect(reach.spare >= FAR.stores.spare, `the slowest sails (${slowest.toFixed(2)} m/s) take ${reach.days.toFixed(2)} days over the ${Math.round(route)} m to the harbour, leaving ${reach.spare.toFixed(2)} of ${FAR.stores.lockers} after the crossing: a day to spare is wanted`);
  }
  const full = R.buyStores(0, R.storesPrice(FAR.stores.lockers), 99);
  expect(full.stores === FAR.stores.lockers && full.gold === 0 && R.storesPrice(FAR.stores.lockers) === FAR.stores.lockers * FAR.stores.day, 'full lockers should cost lockers × a day\'s price, and fill them');
  const some = R.buyStores(0, FAR.stores.day * 3 + 50, 8), topped = R.buyStores(7.5, 10000, 8), none = R.buyStores(2, FAR.stores.day - 1, 3);
  expect(some.bought === 3 && some.gold === 50 && topped.bought === 0 && topped.stores === 7.5 && none.bought === 0 && none.gold === FAR.stores.day - 1, 'buying provisions: whole days, as many as the gold pays and the lockers hold');
  expect(R.useStores(8, DAY_LENGTH) === 7 && R.useStores(0.5, DAY_LENGTH * 3) === 0 && R.useStores(1, -50) === 1 && R.storesOut(0) && !R.storesOut(0.01), 'provisions go by the day and never below nothing');
  expect(R.afterCrossing(FAR.stores.lockers) === FAR.stores.lockers - FAR.stores.crossing && R.afterCrossing(1) === 0, 'the crossing out takes its days from the lockers');

  // ---- who may cross: only his ship, launched and sailed with Grandma, with stores aboard; your own boat is turned as ever
  const ready = { stage: LAUNCHED, sail: SAIL.done };
  expect(R.mayCross({ ship: 'own', stores: 8, restore: ready }) === 'own' && R.mayCross({ ship: 'his', stores: 8, restore: { stage: LAUNCHED, sail: SAIL.back } }) === 'notYet'
    && R.mayCross({ ship: 'his', stores: 8, restore: null }) === 'notYet' && R.mayCross({ ship: 'his', stores: FAR.stores.crossing, restore: ready }) === 'stores'
    && R.mayCross({ ship: 'his', stores: FAR.stores.crossing + 1, restore: ready }) === null, 'who may cross the edge is not: his ship only, after the sail with Grandma, with more than the crossing\'s stores aboard');
  const edgeCode = source[join(SRC, 'boat.js')].match(/\/\/ world edge[\s\S]*?half - 20\);/)?.[0] || '';
  expect(/const half = world\.half \?\? WORLD_HALF, edge = half - EDGE;/.test(edgeCode) && !/\bship\b|stores|crossing\s*\?/.test(edgeCode.replace(/^\s*\/\/.*$/gm, '')), "the edge's current (boat.js) should turn every ship at its own sea's edge (world.half), his included: only the crossing (far.js) takes her past it");

  // ---- how a voyage ends: home with the gold when the stores run out or you turn; a wreck loses the gold, at the last far port docked at
  const end = (why, f) => JSON.stringify(R.voyageEnds(why, f));
  expect(end('stores', {}) === '{"port":"home","gold":"kept"}' && end('turn', { last: 'far:0' }) === '{"port":"home","gold":"kept"}'
    && end('wreck', { last: null }) === '{"port":"home","gold":"lost"}' && end('wreck', undefined) === '{"port":"home","gold":"lost"}' && end('wreck', { last: 'far:0' }) === '{"port":"far:0","gold":"lost"}', 'a voyage ends at the wrong port, or keeps the wrong gold');

  // ---- names: what may be typed; suggestions from the game's own parts, never one in use in either sea; a record kept by id
  const ok = ["Gran's Rest", 'Mary-Jane Key', 'Île des Pins', 'x'.repeat(FAR.names.most), '  Wide   Cay  '], bad = ['', '   ', '<b>Cay</b>', 'x'.repeat(FAR.names.most + 1), '1234', 'Rock & Roll', "''", '--', 'Cay;', null, undefined];
  for (const s of ok) expect(R.cleanName(s) === s.replace(/\s+/g, ' ').trim(), `"${s}" should be a name`);
  for (const s of bad) expect(R.cleanName(s) === null, `"${s}" should not be a name`);
  const used = R.namesInUse(before.islands.map((I) => I.name), Object.values(SECRET_ISLANDS), [NAMES.old, NAMES.new, before.wreck?.name], { 'far:3': 'Gull Rock' });
  expect(R.nameInUse('gull  rock', used) && R.nameInUse('Port Haven', used) && R.nameInUse(SECRET_ISLANDS.tumbledown, used), 'namesInUse should fold case and spaces, and hold every name in the home sea');
  let suggested = 0;
  for (const I of [...islands, ...before.islands.slice(0, 40)]) {
    const s = R.suggestNames(I, used);
    suggested += s.length;
    expect(s.length === 3 && new Set(s).size === 3 && s.every((x) => R.cleanName(x) === x && !R.nameInUse(x, used)) && JSON.stringify(R.suggestNames(I, used)) === JSON.stringify(s), `island ${I.id}: suggestions ${JSON.stringify(s)} (three, names, none in use, the same each time)`);
  }
  expect(R.recordKey('far', islands[5]) === 'far:5' && R.recordKey('far', { ...islands[5], name: 'Anything' }) === 'far:5' && R.recordKey('home', before.islands[5]) === 5, "an island's record should be kept by its id (far:<id> out there), never by its name");

  // ---- the save's record (24.2 wires it in): an old save has none, and is in the home sea with nothing open
  const blank = R.normalizeFar(undefined);
  expect(JSON.stringify(blank) === JSON.stringify({ open: false, trips: 0, stores: 0, names: {}, seen: [], map: null, finished: null, cairn: false, harbour: false, ports: [], last: null, raced: null, quay: false, greet: 0, house: 0, lamp: false, told: [], said: { cross: [], sea: [], cairn: [] } }) && R.seaOfSave(undefined) === 'home' && R.seaOfSave('far') === 'far' && R.seaOfSave('elsewhere') === 'home', 'an old save should be in the home sea with nothing open');
  const junk = R.normalizeFar({ open: 'yes', trips: -3, stores: 40, names: { 'far:2': ' Fair  Isle ', 'far:3': '<script>', 7: 'Home Rock' }, seen: ['far:1', 'far:1', 4], house: 9, told: ['own', 'own', 'notYet', 3] });
  expect(!junk.open && junk.trips === 0 && junk.stores === FAR.stores.lockers && JSON.stringify(junk.names) === '{"far:2":"Fair Isle"}' && junk.seen.join() === 'far:1' && junk.house === FAR.house.shares && junk.told.join() === 'own', `a bad record should be made good: ${JSON.stringify(junk)}`);

  // ---- the house: three shares, each paid once, only after the Deep and once the harbour is found
  expect(R.nextShare({ harbour: true, house: 0 }, false) === null && R.nextShare({ harbour: false, house: 0 }, true) === null, 'the house can be paid for before the Deep, or before the harbour is found');
  let rec = { ...blank, harbour: true }, gold = FAR.house.share * FAR.house.shares + 10;
  const paid = [];
  for (let i = 0; i < FAR.house.shares + 2; i++) { const p = R.payShare(rec, gold, true); rec = p.far; gold = p.gold; paid.push(p.paid); }
  expect(paid.join() === [...Array.from({ length: FAR.house.shares }, (_, i) => i + 1), '', ''].join() && gold === 10 && rec.house === FAR.house.shares, `the house's shares: paid ${paid.join()}, ${gold} gold left`);
  expect(R.payShare({ ...blank, harbour: true }, FAR.house.share - 1, true).paid === null, 'a share was paid without the gold for it');

  const game = await farGame(far, before, errors);
  await homeUnmoved(after, errors);
  await farNews(far, before, errors);
  const chart = await farChart(far, before, errors);
  const cairn = await farCairn(far, before, climber, errors);
  const port = await farHarbour(far, before, errors);
  const villages = await farVillages(far, before, (I) => dist[idx(I.x + Math.cos(I.dock.angle) * (I.dock.endR + 40), I.z + Math.sin(I.dock.angle) * (I.dock.endR + 40))], (m) => R.lockersReach(m, slowest).spare, errors);

  const told = (o) => Object.entries(o).map(([k, v]) => `${v} ${k}`).join(', ');
  return { errors, note: `${game}; ${chart}; ${cairn}; ${port}; ${villages}; the home sea unmoved with the far sea built; ${islands.length} far islands (${told(islands.reduce((o, I) => ((o[look(I)] = (o[look(I)] || 0) + 1), o), {}))}) and ${far.reefs.length} reefs as tools/far-baseline.json has them; the cairn on island ${C?.id}, ${C && Math.round(shore(C))} m from the way in; the harbour ${Math.round(route)} m from it by water, open water off its quay at ${quay} points; ${ord.length} islands by their plans (${told(byPlan)}), all laid out and climbed and ${flowers} to their flowers, ${Math.round(secs / Math.max(1, ord.length))} s each; the far sea's shader and CPU agree at ${compared} points; the slowest sails ${slowest.toFixed(2)} m/s, ${reach ? reach.days.toFixed(2) : '?'} days to the harbour, ${reach ? reach.spare.toFixed(2) : '?'} to spare on full lockers (${R.storesPrice(FAR.stores.lockers)} gold); ${suggested} names suggested, none in use` };
}
