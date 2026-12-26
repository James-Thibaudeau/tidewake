// The sea zones (sea-zones.js): home waters hold Port Haven and grandfather's
// wreck, the bands lie where the plan puts them, nothing jumps as you sail
// across a fade, and the shaders get the same table as the CPU. Rough water
// lies round its landmark and leaves a calm pocket for the whole island and
// the water you land from; it covers no port, and has one within reach.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { zonesAgree } from './lib/zones.mjs';

export default async function seazones() {
  const errors = [];
  const Z = await load('sea-zones.js');
  const { WAVE_GLSL, updateWaves, waveHeight, setSeaOrigin } = await load('waves.js');
  const { ROUGH, REFITS, LAND_RANGE, WORLD_HALF } = await load('config.js');
  const { SEAS } = await load('story-text.js');
  const home = Z.SEA_ZONES.find((r) => r.id === 'home');
  if (!home || Z.SEA_ZONES[0] !== home) return { errors: ['home waters must be the first row of SEA_ZONES (bandAt reads it)'], note: 'no home' };

  // Port Haven, and everywhere the wreck can be placed: world.js needs three.js, so
  // its numbers are read from the source (placeWreck: d = H.r + a + rng() * b).
  const world = source[join(SRC, 'world.js')];
  const haven = world.match(/add\(\{ x: 0, z: 0, r: (\d+)[^\n]*port: true/)?.[1];
  const put = world.match(/const d = H\.r \+ (\d+) \+ rng\(\) \* (\d+);/);
  const bound = world.match(/wreck: true,[^;]*?bound: (\d+)/s)?.[1];
  if (!haven || !put || !bound) errors.push("world.js: can't find Port Haven's radius or where the wreck is placed (update this check)");
  else {
    const far = Number(haven) + Number(put[1]) + Number(put[2]) + Number(bound);
    for (let a = 0; a < 16; a++) {
      const x = Math.cos(a) * far, z = Math.sin(a) * far, S = Z.seaAt(x, z);
      if (S.shallow < 1 || S.zone !== 'home' || Z.bandAt(x, z) !== 'home') { errors.push(`the wreck can lie ${far} m from Port Haven, which is not fully inside home waters`); break; }
    }
  }
  const at0 = Z.seaAt(0, 0);
  if (at0.shallow !== 1 || at0.zone !== 'home' || at0.wave !== home.wave || at0.swell !== home.swell) errors.push(`Port Haven is not in home waters: ${JSON.stringify(at0)}`);

  // bands: home, then the coastal sea, then the open sea, where every landmark lies
  const bands = [[0, 'home'], [home.outer, 'home'], [home.outer + home.fade, 'coastal'], [Z.OPEN_SEA - 1, 'coastal'], [Z.OPEN_SEA, 'open'], [6000, 'open']];
  for (const [d, want] of bands) if (Z.bandAt(0, d) !== want || Z.bandAt(-d, 0) !== want) errors.push(`${d} m from Port Haven should be ${want}, not ${Z.bandAt(0, d)}`);
  const plain = Z.seaAt(home.outer + home.fade + 1, 0);
  if (plain.shallow || plain.rough || plain.zone || plain.wave !== 1 || plain.swell !== 1 || plain.floor || plain.open) errors.push(`past the fade the sea should be plain: ${JSON.stringify(plain)}`);
  // the hand-placed islands, read from world.js: the landmarks, then the ports
  const marks = [...world.matchAll(/add\(\{ x: (-?\d+), z: (-?\d+), r: (\d+),[^\n]*landmark: '(\w+)', name: '([^']+)'/g)].map((m) => ({ x: +m[1], z: +m[2], r: +m[3], landmark: m[4], name: m[5] }));
  const ports = [...(world.match(/const ports = \[([\s\S]*?)\];\n/)?.[1] || '').matchAll(/\[(-?\d+), (-?\d+), '([^']+)'\]/g)].map((m) => ({ x: +m[1], z: +m[2], name: m[3] }));
  const portR = world.match(/add\(\{ x: px, z: pz, r: (\d+) \+ rng\(\) \* (\d+), port: true/);
  const fit = world.match(/< \(I\.r \+ r\) \* ([\d.]+) \+ (\d+)\) return false/), tryR = world.match(/!fits\(px, pz, (\d+)\)/)?.[1];
  const edgeK = Number(world.match(/bound: r \* ([\d.]+),/)?.[1]); // an island reaches this many radii out
  if (marks.length !== 5 || ports.length !== 8 || !portR || !fit || !tryR || !edgeK || !haven) errors.push("world.js: can't find the landmarks, the ports or how islands are fitted (update this check)");
  for (const M of marks) if (Z.bandAt(M.x, M.z) !== 'open') errors.push(`${M.name} is not in the open sea`);
  // a port is only moved if it doesn't fit where it is written: none should need to, so they are where world.js says
  const biggest = Number(portR?.[1]) + Number(portR?.[2]);
  const placed = [{ x: 0, z: 0, r: Number(haven) }, ...marks];
  for (const P of ports) {
    const near = placed.find((I) => Math.hypot(I.x - P.x, I.z - P.z) < (I.r + Number(tryR)) * Number(fit?.[1]) + Number(fit?.[2]));
    if (near) errors.push(`${P.name} doesn't fit where world.js writes it (too near ${near.name || 'another port'}), so it is somewhere this check can't know`);
    placed.push({ ...P, r: biggest });
  }

  // ---- rough water
  const rough = Z.SEA_ZONES.filter((R) => R.severity);
  const range = Math.max(LAND_RANGE, ...REFITS.map((R) => R.range || 0)); // the furthest off you can drop anchor
  const round = (x, z, r, n = 48) => [[x, z], ...Array.from({ length: n }, (_, a) => [x + Math.cos((a / n) * Math.PI * 2) * r, z + Math.sin((a / n) * Math.PI * 2) * r])];
  const cheb = (P) => Math.max(Math.abs(P.x), Math.abs(P.z));
  const worstOf = (R) => (R.edge ? [300, R.inner + 150] : [R.x + (R.inner + R.outer) / 2, R.z]);
  Z.placeSeaZones(marks); // as main.js does with the world's own islands
  const firstEdge = Z.SEA_ZONES.findIndex((R) => R.edge);
  if (firstEdge !== -1 && Z.SEA_ZONES.slice(firstEdge).some((R) => !R.edge)) errors.push('edge bands must be the last rows of SEA_ZONES (they give way to the pockets of the rings before them)');
  for (const R of Z.SEA_ZONES) if (!SEAS[R.id]) errors.push(`${R.id}: no name in SEAS (story-text.js)`);
  for (const key of ['rough', 'reef', 'beating']) if (!SEAS[key]) errors.push(`SEAS.${key} is missing (story-text.js)`);
  for (const R of rough) {
    const name = SEAS[R.id] || R.id;
    if (!(ROUGH.floor[R.severity] > 0 && ROUGH.wear[R.severity] > 0)) errors.push(`${name}: severity ${R.severity} has no swell floor or wear in ROUGH (config.js)`);
    if (ROUGH.floor[R.severity] < 0.4) errors.push(`${name}: a swell floor of ${ROUGH.floor[R.severity]} is under the 0.4 a bow slam needs (game.js, checkBowSlam)`);
    const at = Z.seaAt(...worstOf(R));
    if (at.rough !== 1 || at.severity !== R.severity || at.roughZone !== R.id || at.zone !== R.id || Math.abs(at.floor - ROUGH.floor[R.severity]) > 1e-9) errors.push(`${name}: its worst water should be fully rough: ${JSON.stringify(at)}`);
    if (R.edge) {
      // a band along the edge: full from before the edge's current (boat.js) to the edge, and a port within 2,000 m of where it starts
      const current = /edge = half - EDGE;/.test(source[join(SRC, 'boat.js')]) ? WORLD_HALF - (await load('config.js')).EDGE : NaN;
      if (!(R.inner <= current && R.outer >= WORLD_HALF)) errors.push(`${name}: should be full from before the edge's current (${current} m) to the edge`);
      const gap = Math.min(...ports.map((P) => R.inner - (R.fadeIn ?? R.fade) - cheb(P)));
      if (!(gap <= 2000)) errors.push(`${name}: the nearest port is ${Math.round(gap)} m short of it; one should be within 2,000 m (move the zone, never a port)`);
      continue;
    }
    // a ring round a landmark: centred on it, as world.js places it
    const M = marks.find((m) => m.landmark === R.landmark);
    if (!M) { errors.push(`${name}: no island in world.js has landmark '${R.landmark}'`); continue; }
    const T = source[join(SRC, 'sea-zones.js')].match(new RegExp(`id: '${R.id}', landmark: '${R.landmark}', x: (-?\\d+), z: (-?\\d+),`));
    if (!T || +T[1] !== M.x || +T[2] !== M.z) errors.push(`${name}: the table's centre is not where world.js puts ${M.name} (${M.x}, ${M.z})`);
    // its calm pocket holds the whole island and the water you land from
    const reach = M.r * edgeK + range, pocket = R.inner - (R.fadeIn ?? R.fade);
    if (reach > pocket) errors.push(`${name}: the calm pocket ends ${pocket} m from ${M.name}, inside its shore plus landing range (${Math.round(reach)} m)`);
    for (const [x, z] of round(M.x, M.z, reach)) {
      const S = Z.seaAt(x, z);
      if (S.rough || S.floor || S.wave !== 1) { errors.push(`${name}: rough water at ${Math.round(x)}, ${Math.round(z)}, inside ${M.name}'s landing range (${JSON.stringify(S)})`); break; }
    }
    // a port within 2,000 m of its outer edge, to repair before and after
    const gap = Math.min(...ports.map((P) => Math.hypot(P.x - M.x, P.z - M.z) - (R.outer + R.fade)));
    if (!(gap <= 2000)) errors.push(`${name}: the nearest port is ${Math.round(gap)} m from its outer edge; one should be within 2,000 m (move the zone, never a port)`);
  }
  // no rough water over a port: the island at its biggest, its dock and the water you dock from
  for (const P of [{ x: 0, z: 0, name: 'Port Haven' }, ...ports]) {
    const hit = round(P.x, P.z, biggest * edgeK + 100).map(([x, z]) => Z.seaAt(x, z)).find((S) => S.rough > 0);
    if (hit) errors.push(`${P.name} is in rough water (${SEAS[hit.roughZone]})`);
  }
  // the open sea's darker water: none on the coast, all of it out by the landmarks, none past the world
  if (Z.openSea(Z.OPEN_SEA - 500) !== 0 || Z.openSea(Z.OPEN_SEA + 500) !== 1 || Z.openSea(WORLD_HALF * 1.42) !== 1 || Z.openSea(100000) !== 0 || Z.seaAt(100000, 0).open !== 0) errors.push('the open sea should darken across its start, hold to the corners of the world and end beyond them');
  // treasure and salvage are worth more in rough water, by how far in they lie, and nowhere else
  for (const R of rough) if (Math.abs(Z.goldBonus(...worstOf(R)) - ROUGH.gold) > 1e-9) errors.push(`${SEAS[R.id]}: a find in its worst water should be worth ${ROUGH.gold} times as much`);
  if (!(ROUGH.gold > 1) || Z.goldBonus(0, 0) !== 1 || Z.goldBonus(2400, 300) !== 1 || marks.some((M) => Z.goldBonus(M.x + M.r, M.z) !== 1)) errors.push('a find should be worth more in rough water only: not at home, in plain sea or off a landmark in its calm pocket');
  const gameSrc = source[join(SRC, 'game.js')];
  if (!/goldBonus\(I\.treasure\.x, I\.treasure\.z\)/.test(gameSrc) || !/value: Math\.round\([^\n]*goldBonus\(x, z\)\)/.test(gameSrc) || !SEAS.haul) errors.push('game.js should price treasure (haulTreasure) and salvage (updateFlotsam) with goldBonus(), and say so (SEAS.haul)');
  // races and the kraken's trench keep out (the courses themselves are laid by the rematch group)
  const courseSrc = source[join(SRC, 'race-course.js')];
  if (!/function clearAt[^}]*raceWater\(x, z\)/s.test(courseSrc) || !/function trenchOf.*?!raceWater\(.*?\n}/s.test(courseSrc) || !/P\.deep = trenchOf\(/.test(source[join(SRC, 'rival.js')])) errors.push('race-course.js (clearAt, and trenchOf for the Deep, which rival.js should ask) should both ask raceWater()');

  // fades are wide, and nothing steps as you cross one
  const k = [1, 1, 0];
  for (const R of Z.SEA_ZONES) {
    if (R.fade < 200 || (R.fadeIn ?? R.fade) < 200) errors.push(`${R.id}: a fade of ${Math.min(R.fade, R.fadeIn ?? R.fade)} m is under 200 m`);
    let last = [...Z.waveFactors(R.x, R.z, k)], worst = 0;
    for (let d = 1; d <= R.outer + R.fade + 50; d++) { const v = Z.waveFactors(R.x + d, R.z, k); worst = Math.max(worst, ...v.map((n, j) => Math.abs(n - last[j]))); last = [...v]; }
    if (worst > 0.008) errors.push(`${R.id}: the waves step by ${worst.toFixed(4)} in one metre`);
  }

  // the waves themselves: half as tall at home as the same water out on the coast
  updateWaves(12, 1, 0.6);
  for (const [x, z] of [[10, 20], [-300, 440], [640, -80]]) {
    setSeaOrigin(0, 0);
    const here = waveHeight(x, z);
    setSeaOrigin(1e5, 0);
    const away = waveHeight(x, z);
    if (Math.abs(here - away * home.wave) > 1e-9 || Math.abs(away) < 1e-6) errors.push(`waveHeight at ${x}, ${z}: ${here.toFixed(3)} at home, ${away.toFixed(3)} outside; expected ${home.wave} of it`);
  }
  // …and in rough water under a clear sky there is a swell all the same: its floor, however fair the weather
  for (const R of rough) {
    setSeaOrigin(...worstOf(R));
    updateWaves(12, 0, 0);
    const fair = waveHeight(7, 31);
    updateWaves(12, 0, 0, 0.35); // ashore, only part of the floor is let through
    const ashore = waveHeight(7, 31);
    setSeaOrigin(1e5, 0);
    updateWaves(12, 0, ROUGH.floor[R.severity]);
    const stormy = waveHeight(7, 31);
    if (Math.abs(fair - stormy) > 1e-9 || Math.abs(fair) < 1e-6) errors.push(`${R.id}: with no swell from the weather the sea should stand at its floor (${fair.toFixed(3)}, expected ${stormy.toFixed(3)})`);
    if (Math.abs(ashore - fair * 0.35) > 1e-9) errors.push(`${R.id}: updateWaves(…, floor) should scale the swell's floor`);
  }
  updateWaves(12, 1, 0.6);
  setSeaOrigin(0, 0);

  // the weather's odds: no storm starts at home, and the bands rank as they should
  const draw = (band) => { const n = { storm: 0, rain: 0, cloudy: 0 }; for (let i = 0; i < 3000; i++) n[Z.pickByBand(['storm', 'rain', 'cloudy', 'storm'], band, (i + 0.5) / 3000)]++; return n; };
  const odds = { home: draw('home'), coastal: draw('coastal'), open: draw('open') };
  if (odds.home.storm) errors.push('a storm can start in home waters');
  const per = (n, type) => n[type] / n.cloudy; // against a weather no band touches
  if (!(per(odds.open, 'storm') > per(odds.coastal, 'storm') && per(odds.home, 'rain') < per(odds.coastal, 'rain') && per(odds.coastal, 'rain') < per(odds.open, 'rain'))) errors.push(`weather odds by band are out of order: ${JSON.stringify(odds)}`);
  if (odds.coastal.storm !== 1500 || odds.coastal.rain !== 750) errors.push("the coastal sea should leave weather.js's table as it is");
  for (const [band, B] of Object.entries(Z.BANDS)) if (!(B.stormFor?.[0] > 0 && B.stormFor[1] > B.stormFor[0])) errors.push(`BANDS.${band}: stormFor needs a shortest and a longest storm`);

  // the shaders: the waves include the zone code, with one line a zone that says what the table says.
  // Each line is read back and worked out by hand, then compared with the CPU all over the map.
  const glsl = Z.SEA_ZONE_GLSL;
  if (!WAVE_GLSL.includes(glsl) || !/waveHeightK\(p, seaWaveK\(p\)\)/.test(WAVE_GLSL) || !WAVE_GLSL.includes('float swellAt(vec3 k) { return max(uSwellScale * k.y, k.z); }')) errors.push('WAVE_GLSL does not include the sea zones (SEA_ZONE_GLSL, seaWaveK, swellAt)');
  const compared = zonesAgree(Z.HOME_SEA, ROUGH, errors);
  const ocean = source[join(SRC, 'ocean.js')];
  for (const need of ['seaZones(wp.xz, seaK, seaLook)', 'swellAt(vSeaK)', 'clearShallows(', 'rough * 0.2']) if (!ocean.includes(need)) errors.push(`ocean.js no longer has ${need}`);
  return { errors, note: `${Z.SEA_ZONES.length} zones (${Z.SEA_ZONES.map((r) => r.id).join(', ')}), home waters to ${home.outer}-${home.outer + home.fade} m, open sea from ${Z.OPEN_SEA} m, ${rough.length} rough zones clear of all ${ports.length + 1} ports; the shader and the CPU agree at ${compared} points` };
}
