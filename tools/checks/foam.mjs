// The sea's foam (sea-foam.js): nothing races when the wind turns, the drift follows the
// wind, nothing jumps when a clock wraps, there is foam only where water breaks, and the
// shader's rules are the CPU's.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function foam() {
  const errors = [];
  const F = await load('sea-foam.js');
  const { SEA_FOAM: C } = await load('config.js');
  const { WAVES, WAVE_TURNS, updateWaves } = await load('waves.js');
  const { SEA_ZONES } = await load('sea-zones.js');
  const { noise2 } = await load('util.js');
  const ocean = source[join(SRC, 'ocean.js')], world = source[join(SRC, 'world.js')], weather = source[join(SRC, 'weather.js')];
  const TAU = Math.PI * 2;

  // ---- nothing races. The foam within 700 m of the camera, in a ring of points round it: how fast each
  // piece of lace (and of a gust band) moves over the sea in one frame, against the drift plus 3 m/s.
  if (!(C.turn * 700 < 3)) errors.push(`SEA_FOAM.turn: the frame turns at ${C.turn} rad/s, which is ${(C.turn * 700).toFixed(1)} m/s at 700 m (under 3)`);
  const ring = [[0, 0]];
  for (const r of [120, 350, 700]) for (let a = 0; a < 8; a++) ring.push([Math.cos(a * 0.785) * r, Math.sin(a * 0.785) * r]);
  const q = [0, 0], at = [0, 0];
  /** Run `secs` of a sea: wind(t) → [angle, strength], cam(t) → [x, z]. Returns the most a piece of foam went over its allowance, m/s. */
  const run = (S, secs, dt, wind, cam, rebase = true) => {
    let worst = -Infinity, where = '';
    for (let t = 0; t < secs; t += dt) {
      const [a, w] = wind(t), [cx, cz] = cam(t + dt), [px, pz] = cam(t);
      let T = S;
      for (const gust of [false, true]) {
        const was = ring.map(([dx, dz]) => [...F.foamCoord(S, px + dx, pz + dz, gust, q)]);
        T = { ...S, drift: [...S.drift], gust: [...S.gust], slip: [...S.slip] };
        F.stepFoam(T, Math.sin(a), Math.cos(a), w, dt);
        if (rebase) F.moveFoam(T, cx, cz);
        const allow = F.foamSpeed(T.wind) * (gust ? C.gusts : 1) + 3;
        ring.forEach(([dx, dz], i) => {
          F.foamPlace(T, was[i][0], was[i][1], gust, at);
          const v = Math.hypot(at[0] - px - dx, at[1] - pz - dz) / dt - allow;
          if (v > worst) { worst = v; where = `${gust ? 'a gust band' : 'lace'} ${Math.round(Math.hypot(dx, dz))} m from the camera at ${Math.round(px)}, ${Math.round(pz)}, ${t.toFixed(1)} s in`; }
        });
      }
      Object.assign(S, T);
    }
    return { worst, where };
  };
  const places = [[0, 0], [6000, 300], [-4200, 5100]];
  // (a) the wind turned 90° in ten seconds, standing still and sailing at 12 m/s
  for (const [x, z] of places) for (const sail of [0, 12]) {
    const S = F.moveFoam(F.stepFoam(F.freshFoam(), Math.sin(0.4), Math.cos(0.4), 1.2, 0), x, z); // (the first wind is taken as it is)
    const R = run(S, 20, 1 / 60, (t) => [0.4 + Math.min(t, 10) * (Math.PI / 20), 1.2], (t) => [x + sail * t * 0.8, z - sail * t * 0.6]);
    if (R.worst > 1e-6) errors.push(`the wind turned 90° in ten seconds: ${R.where} moves ${R.worst.toFixed(2)} m/s faster than the drift plus 3 m/s`);
  }
  // (this check can tell: a frame that turned round the world's middle, as the old foam's did, races 6 km out)
  {
    const S = F.stepFoam(F.freshFoam(), Math.sin(0.4), Math.cos(0.4), 1.2, 0);
    const R = run(S, 20, 1 / 60, (t) => [0.4 + Math.min(t, 10) * (Math.PI / 20), 1.2], () => [6000, 300], false);
    if (!(R.worst > 10)) errors.push('this check no longer notices foam that turns round the middle of the world (update it)');
  }
  // (b) an hour of the wind wandering as weather.js makes it, a change of weather every few minutes, 6 km out and sailing
  const turnSrc = weather.match(/^export const windTurn = \(drift, time\) => (.*);$/m)?.[1];
  if (!turnSrc || !/else this\.windAngle \+= windTurn\(this\.windDrift, this\.time\) \* dt;/.test(weather)) errors.push('weather.js: windTurn(drift, time) has gone, or the wind no longer turns by it (update this check)');
  else {
    const windTurn = new Function('drift', 'time', 'noise2', `return ${turnSrc};`);
    let angle = 2.4, drift = 0.8, next = 100, flip = 1;
    const S = F.moveFoam(F.stepFoam(F.freshFoam(), Math.sin(angle), Math.cos(angle), 1, 0), 6000, 300), dt = 1 / 30;
    const R = run(S, 3600, dt, (t) => {
      if (t >= next) { drift = 0.8 * (flip = -flip); next += 100 + ((t * 7) % 160); }
      angle += windTurn(drift, t, noise2) * dt; drift *= Math.exp(-dt * 0.03);
      return [angle, 0.55 + 0.9 * (0.5 + 0.5 * Math.sin(t * 0.011))];
    }, (t) => [6000 + Math.sin(t * 0.004) * 800, 300 + t * 0.9]);
    if (R.worst > 1e-6) errors.push(`an hour of wandering wind: ${R.where} moves ${R.worst.toFixed(2)} m/s faster than the drift plus 3 m/s`);
  }
  // (c) the wind swung right round at once moves no foam in that frame beyond its drift
  {
    const S = F.moveFoam(F.stepFoam(F.freshFoam(), 0, 1, 1, 0), 5000, -3000);
    const R = run(S, 1, 1 / 60, (t) => [t < 0.5 ? 0 : 2.6, 1], () => [5000, -3000]);
    if (R.worst > 1e-6) errors.push(`the wind swung round at once: ${R.where} jumps`);
  }

  // ---- the drift follows the wind: downwind, faster in a stronger wind, slower than the gusts
  let last = 0;
  for (const w of [0.55, 0.85, 1.2, 1.45]) {
    const a = 0.9 + w, S = F.freshFoam();
    F.stepFoam(S, Math.sin(a), Math.cos(a), w, 0); // (the first wind is taken as it is)
    const p0 = [...F.foamPlace(S, 30, -12)], g0 = [...F.foamPlace(S, 30, -12, true)];
    for (let i = 0; i < 600; i++) F.stepFoam(S, Math.sin(a), Math.cos(a), w, 1 / 60);
    const p1 = F.foamPlace(S, 30, -12), dx = p1[0] - p0[0], dz = p1[1] - p0[1], v = Math.hypot(dx, dz) / 10;
    const g1 = F.foamPlace(S, 30, -12, true, [0, 0]), gv = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) / 10;
    if (Math.abs(v - F.foamSpeed(w)) > 1e-6 || (dx * Math.sin(a) + dz * Math.cos(a)) / (v * 10) < 0.999999) errors.push(`a wind of ${w}: the foam should drift straight downwind at ${F.foamSpeed(w).toFixed(2)} m/s, not ${v.toFixed(2)}`);
    if (!(v > last)) errors.push(`a wind of ${w}: the foam should drift faster than in a lighter wind`);
    if (!(gv > v * 2) || Math.abs(gv - v * C.gusts) > 1e-6) errors.push(`a wind of ${w}: the gust bands should run ${C.gusts} times as fast as the foam (${gv.toFixed(2)} against ${v.toFixed(2)} m/s)`);
    last = v;
  }
  // the frame comes round to the wind's line in the end, and no faster than its limit
  {
    const S = F.freshFoam();
    F.stepFoam(S, 1, 0, 1, 0);
    let fastest = 0;
    for (let i = 0; i < 60 * 600; i++) { const b = S.angle; F.stepFoam(S, Math.cos(1.2), Math.sin(1.2), 1, 1 / 60); fastest = Math.max(fastest, Math.abs(S.angle - b) * 60); }
    if (Math.abs(S.angle - 1.2) > 0.01) errors.push(`ten minutes after the wind turned, the foam's frame should lie along it (${S.angle.toFixed(3)}, not 1.200)`);
    if (fastest > C.turn + 1e-9) errors.push(`the foam's frame turned at ${fastest.toFixed(4)} rad/s, over SEA_FOAM.turn`);
    // half way round is the same lace: it doesn't turn at all
    F.stepFoam(S, -Math.cos(1.2), -Math.sin(1.2), 1, 1);
    if (Math.abs(S.angle - 1.2) > 0.01) errors.push('a wind blowing the other way along the same line should not turn the frame');
  }

  // ---- no jumps: nothing in the foam reads the waves' wrapped clock, and the caps' count of crests runs on unbroken
  const foamFrag = world.match(/const foamFrag = \/\* glsl \*\/ `([\s\S]*?)`;/)?.[1];
  if (!foamFrag) errors.push("world.js: the surf's shader (foamFrag) has gone (update this check)");
  for (const [name, text] of [['FOAM_GLSL', F.FOAM_GLSL], ['FOAM_RULES_GLSL', F.FOAM_RULES_GLSL], ["the surf's shader (world.js, foamFrag)", foamFrag || '']]) if (/\buTime\b/.test(text)) errors.push(`${name} reads uTime, the waves' clock, which wraps once an hour`);
  if (!/seaFoam\(/.test(ocean) || /uWindDir/.test(ocean.replace(/c\.uWindDir/g, '')) || !/foamFrame\(p\) \+ uGustDrift/.test(ocean)) errors.push("ocean.js should draw its foam with seaFoam() and its gusts in the foam's frame (foamFrame(p) + uGustDrift), with no wind space of its own");
  if (!/ocean\.setWind\([^;]*, dt\);/.test(source[join(SRC, 'game.js')]) || !/ocean\.setWind\([^;]*, dt\);/.test(source[join(SRC, 'gallery', 'main.js')])) errors.push("game.js and gallery/main.js should hand ocean.setWind the frame's dt (the foam drifts by it)");
  const cyc = {}, cyc2 = {};
  const wraps = [3600]; // the waves' clock…
  for (const i of F.CAP_WAVES) wraps.push((WAVES[i].phase + WAVE_TURNS * TAU) / WAVES[i].omega, (WAVES[i].phase + 2 * WAVE_TURNS * TAU) / WAVES[i].omega); // …and each count of crests, twice
  for (const i of F.CAP_WAVES) {
    const period = TAU / WAVES[i].omega;
    for (const t of [12, 777.7, ...wraps]) for (let k = 0; k < 400; k++) {
      const along = (k - 200) * 37.3, e = 1e-4;
      updateWaves(t - e, 1, 0); F.capCycle(i, along, cyc);
      updateWaves(t + e, 1, 0); F.capCycle(i, along, cyc2);
      const step = ((cyc2.n - cyc.n + WAVE_TURNS) % WAVE_TURNS) + cyc2.part - cyc.part; // crests gone by, in all
      if (Math.abs(step - (2 * e) / period) > 1e-6) { errors.push(`wave ${i}, ${along} m along, at ${t.toFixed(1)} s: a cap's clock jumps (${cyc.n} + ${cyc.part.toFixed(4)} → ${cyc2.n} + ${cyc2.part.toFixed(4)})`); break; }
    }
    if (!(F.CAP_LIFE < period)) errors.push(`wave ${i}: a cap and its lace last ${F.CAP_LIFE} s, but its cell draws again every ${period.toFixed(2)} s`);
    const runs = (TAU / WAVES[i].k / period) * C.cap.white;
    if (!(runs + 2 * C.cap.thick[1] * C.cap.grow + 1 < C.cap.along)) errors.push(`wave ${i}: a cap rides ${runs.toFixed(1)} m, which doesn't fit a cell ${C.cap.along} m long`);
    if (WAVES[i].swell) errors.push(`CAP_WAVES: wave ${i} is a storm swell, which isn't always there`);
  }
  if (!(C.cap.grow >= 1 && C.cap.wide[1] * C.cap.grow + 0.8 <= C.cap.across)) errors.push(`a cap ${C.cap.wide[1] * C.cap.grow} m across doesn't fit a cell ${C.cap.across} m wide`);
  updateWaves(12, 1, 0.6);

  // ---- foam where it breaks
  const state = (w, rough = 0) => F.foamState(w, rough);
  const [fog, clear, breezy, storm] = [0.55, 0.85, 1.2, 1.45].map((w) => state(w));
  for (let s = 0; s <= 1.0001; s += 0.05) {
    const edge = F.foamLace(1, s), beyond = F.foamLace(1.5, s);
    if (s <= C.lace.openFrom && edge !== 0) errors.push(`sea state ${s.toFixed(2)}: there is lace (${edge.toFixed(3)}) at the shelf's edge, short of a gale`);
    if (Math.abs(F.foamLace(0.999, s) - edge) > 0.01 || beyond !== edge) errors.push(`sea state ${s.toFixed(2)}: the lace steps at the shelf's edge`);
    if (!(F.foamLace(0, s) >= C.lace.surfCalm)) errors.push(`sea state ${s.toFixed(2)}: the surf has gone (${F.foamLace(0, s).toFixed(3)})`);
    for (let o = 0.02; o <= 1; o += 0.02) if (F.foamLace(o, s) > F.foamLace(o - 0.02, s) + 1e-9) { errors.push(`sea state ${s.toFixed(2)}: more lace ${Math.round(o * 100)}% of the way out over the shelf than nearer the shore`); break; }
    if (F.foamLace(0.3, s, 1) > F.foamLace(0.3, s, 0)) errors.push(`sea state ${s.toFixed(2)}: home waters have more lace than plain sea`);
  }
  if (!(F.foamLace(0.4, storm) > F.foamLace(0.4, breezy) && F.foamLace(0.4, breezy) > F.foamLace(0.4, clear) && F.foamLace(0.4, clear) >= F.foamLace(0.4, fog))) errors.push('over the shelf there should be more lace in a storm than in a breeze, in a breeze than on a clear day, and least in fog');
  if (F.foamLace(1, breezy) !== 0 || !(F.foamLace(1, storm) > 0)) errors.push('the open sea should have lace in a storm and none in a fresh breeze');
  if (F.foamCover(state(C.light)) !== 0 || F.foamCover(fog) !== 0) errors.push('there are whitecaps at or below a light wind');
  let cover = 0;
  for (let w = C.light + 0.05; w <= C.gale + 1e-9; w += 0.05) { const c = F.foamCover(state(w)); if (!(c > cover)) errors.push(`a wind of ${w.toFixed(2)}: no more whitecaps than in a lighter wind`); cover = c; }
  if (!(F.foamCover(clear) > 0 && F.foamCover(clear) < 0.1 && F.foamCover(breezy) > 0.3 && Math.abs(F.foamCover(storm) - C.cover) < 1e-9)) errors.push(`whitecaps by the weather: a few on a clear day (${F.foamCover(clear).toFixed(3)}), many in a breeze (${F.foamCover(breezy).toFixed(2)}), most crests in a storm (${F.foamCover(storm).toFixed(2)})`);
  for (const Z of SEA_ZONES.filter((R) => R.severity)) {
    const s = state(0.85, Z.severity / 3); // (the shader's look.y at a zone's worst: its severity in thirds)
    if (!(F.foamCover(s) >= F.foamCover(Z.severity >= 2 ? storm : breezy) - 1e-9)) errors.push(`${Z.id}: under a clear sky its worst water should have ${Z.severity >= 2 ? "a storm's" : "a fresh breeze's"} whitecaps (${F.foamCover(s).toFixed(2)})`);
  }

  // ---- breaking crests: none until the wind is strong (no sea stands 3.4 times its height), more of the
  // crests the stronger it blows, a gale's at `top`, fewer in home waters
  {
    const B = C.breaker;
    if (!(F.foamBreak(B.from) > 4 && F.foamBreak(fog) > 4 && F.foamBreak(clear) > 4)) errors.push('crests break along their length in a light wind');
    let top = Infinity;
    for (let s = B.from + 0.1; s <= 1 + 1e-9; s += 0.05) { const t = F.foamBreak(s); if (!(t < top)) errors.push(`sea state ${s.toFixed(2)}: no more of the crests break than in a lighter wind`); top = t; }
    if (Math.abs(F.foamBreak(1) - B.top[1]) > 1e-9 || !(F.foamBreak(breezy) < 4 && F.foamBreak(breezy) > F.foamBreak(storm) + 0.2)) errors.push(`breaking crests by the weather: a few in a fresh breeze (${F.foamBreak(breezy).toFixed(2)}), a gale's at ${B.top[1]} (${F.foamBreak(storm).toFixed(2)})`);
    if (!(F.foamBreak(1, 1) > F.foamBreak(1, 0))) errors.push('home waters break as much along their crests as the open sea');
    if (!(B.ago > 0 && B.ago < 2 && B.line > 0 && B.trail > B.line)) errors.push('SEA_FOAM.breaker: the line is where the sea has fallen by up to `line` in `ago` s (under 2), its lace out to `trail`, which is more');
  }
  // ---- what is left out (FOAM_MOST) could have come to nothing: the bounds against the strengths of the noise as the shader has them
  {
    const G = F.FOAM_GLSL, M = F.FOAM_MOST, num = (re, what) => { const m = G.match(re); if (!m) errors.push(`FOAM_GLSL: ${what} isn't written as this check reads it (is FOAM_MOST still true?)`); return m ? m.slice(1).map(Number) : null; };
    const cap = num(/float ragged = \(rag - 0\.5\) \* mix\(([\d.]+), ([\d.]+), thin\) \+ \(vnoise\([^;]*?\) - 0\.5\) \* ([\d.]+);\s*float e = length\(at\) \+ ragged \+ thin \* ([\d.]+);/, "a cap's ragged edge");
    if (cap) for (let thin = 0; thin <= 1.0001; thin += 0.1) { const far = 1 + (cap[0] + (cap[1] - cap[0]) * thin) / 2 + cap[2] / 2 - cap[3] * thin; if (far > M.cap) { errors.push(`FOAM_MOST.cap: a cap's white can reach ${far.toFixed(2)} times its size, and is cut off at ${M.cap}`); break; } }
    const fell = num(/float fell = fall \+ \(\(rag - 0\.5\) \* ([\d.]+) \+ lump \* ([\d.]+)\) \* ([\d.]+);/, 'how far a crest has fallen');
    if (fell && (fell[0] + fell[1]) * fell[2] / 2 > M.fell + 1e-6) errors.push(`FOAM_MOST.fell: the noise moves a crest's line by up to ${((fell[0] + fell[1]) * fell[2] / 2).toFixed(4)}, not ${M.fell.toFixed(4)}`);
    const high = num(/float high = hn \+ \(rag - 0\.5\) \* ([\d.]+) \+ lump \* ([\d.]+);/, 'how high a crest stands');
    if (high && (high[0] + high[1]) / 2 > M.high + 1e-6) errors.push(`FOAM_MOST.high: the noise lifts a crest by up to ${((high[0] + high[1]) / 2).toFixed(3)}, not ${M.high.toFixed(3)}`);
    const wide = num(/float wide = ([\d.]+) \* mix\([\d.]+, ([\d.]+), /, "a crest's width");
    if (wide && wide[0] * wide[1] > M.wide + 1e-6) errors.push(`FOAM_MOST.wide: a crest's line is up to ${(wide[0] * wide[1]).toFixed(4)} wide, not ${M.wide.toFixed(4)}`);
  }
  // ---- the shader's rules are these: each function of FOAM_RULES_GLSL is run as written and compared
  const glslFn = (name) => {
    const m = F.FOAM_RULES_GLSL.match(new RegExp(`float ${name}\\(([^)]*)\\) \\{([\\s\\S]*?)\\n\\}`));
    if (!m) { errors.push(`FOAM_RULES_GLSL has no ${name}()`); return null; }
    const args = m[1].split(',').map((a) => a.trim().replace(/^float /, ''));
    const lib = 'const { max, min, pow } = Math; const clamp = (v, a, b) => min(b, max(a, v)); const mix = (a, b, t) => a + (b - a) * t; const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };';
    return new Function(...args, `${lib}${m[2].replace(/\bfloat /g, 'let ')}`);
  };
  const gState = glslFn('foamState'), gLace = glslFn('foamLace'), gCover = glslFn('foamCover'), gBreak = glslFn('foamBreak');
  if (gState && gLace && gCover && gBreak) {
    let off = 0;
    for (let w = 0.3; w <= 1.8; w += 0.05) for (const r of [0, 0.2, 0.34, 0.67, 1]) off = Math.max(off, Math.abs(gState(w, r) - F.foamState(w, r)));
    for (let s = 0; s <= 1; s += 0.04) { off = Math.max(off, Math.abs(gCover(s) - F.foamCover(s)), Math.abs(gBreak(s, 0) - F.foamBreak(s, 0)), Math.abs(gBreak(s, 1) - F.foamBreak(s, 1))); for (let o = 0; o <= 1.2; o += 0.03) for (const h of [0, 0.5, 1]) off = Math.max(off, Math.abs(gLace(o, s, h) - F.foamLace(o, s, h))); }
    if (off > 1e-5) errors.push(`the shader's foam rules differ from sea-foam.js's by ${off.toFixed(5)}`);
  }
  const f6 = (v) => v.toFixed(6);
  WAVES.forEach((W, i) => { if (!F.WAVE_AGO_GLSL.includes(`vec2(${f6(W.dx * W.k)}, ${f6(W.dz * W.k)})) + uWavePhase[${i}] + ${f6(W.omega)} * ago`)) errors.push(`WAVE_AGO_GLSL: wave ${i} is not waves.js's`); });
  for (const i of F.CAP_WAVES) if (!F.FOAM_GLSL.includes(`vec4(${f6(WAVES[i].dx)}, ${f6(WAVES[i].dz)}, ${f6(WAVES[i].k)}, ${f6(TAU / WAVES[i].omega)}), uWavePhase[${i}], uWaveTurn[${i}]`)) errors.push(`FOAM_GLSL: the caps don't keep time by wave ${i} as waves.js has it`);
  if (!F.FOAM_GLSL.includes(`uFoamWind.xy * (${f6(C.drift)} * uFoamWind.z * age)`)) errors.push("FOAM_GLSL: a cap's cell should drift at SEA_FOAM.drift");
  // ---- the noise the sea looks up (sea-noise.js) is the one waves.js works out: the same hash, and each texel its cell's four corners
  const N = await load('sea-noise.js'), T = N.noiseTable(), n = N.NOISE.cells, texel = (i, j) => { const k = ((j & (n - 1)) * n + (i & (n - 1))) * 4; return [T[k], T[k + 1], T[k + 2], T[k + 3]]; };
  const hashOf = (text) => text.match(/float hash12\(vec2 p\) \{([\s\S]*?)\}/)?.[1].replace(/\s/g, '');
  if (!hashOf(N.NOISE_TABLE_GLSL) || hashOf(N.NOISE_TABLE_GLSL) !== hashOf((await load('waves.js')).NOISE_GLSL)) errors.push("sea-noise.js: its hash12 isn't waves.js's");
  for (const [i, j] of [[0, 0], [7, 3], [-1, -1], [-60, 41], [n / 2 - 2, -n / 2]]) {
    const want = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([x, y]) => Math.round(N.hash12(x, y) * 255));
    if (texel(i, j).join() !== want.join()) { errors.push(`sea-noise.js: the table's cell ${i}, ${j} holds ${texel(i, j)}, not its corners ${want}`); break; }
  }
  return { errors, note: `${places.length * 2 + 2} seas with the wind turning, ${WAVES.length} waves` };
}
