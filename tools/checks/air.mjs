// The air (render/air-rules.js): how far you can see is the weather's, as it was before there was air; height clears
// only what stands up out of the haze, and never in thick weather; the shaders' rules are the CPU's; every shader that
// takes three's fog takes the air with it, and whatever the air doesn't reach says why (tools/render-kinds.json).
import { join, relative, sep } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, GALLERY, rel, load, files, source } from './lib/source.mjs';

export default async function air() {
  const errors = [];
  const A = await load('render/air-rules.js'), { AIR } = A, { WEATHER_FOG, seas } = await fogs(errors);
  const { smoothstep } = await load('util.js');
  const EYES = [1, 6, 30, 90, 250], UPS = [-2, 0, 5, 20, 45, 100, 200, 420], DECK = 6;

  if (!(AIR.held <= 0.9)) errors.push(`AIR.held is ${AIR.held}: the air is the old fog from 90% thick on, or things show further off than they did`);
  // ---- how far you can see: every weather, by day or night alike, plain and through the spyglass, and what cuts it short
  let most = 0, least = 1;
  for (const [what, near, far] of seas) {
    const old = (d) => smoothstep(near, far, d), thick = A.clears(far) === 0;
    let bad = null;
    for (const eye of EYES) for (const y of UPS) {
      let last = -1;
      for (let k = 0; k <= 240 && !bad; k++) {
        const d = (far * 1.2 * k) / 240, was = old(d), is = A.airAt(d, y, eye, near, far), at = `${what}: ${Math.round(d)} m off, ${y} m up, from ${eye} m up`;
        if (was >= AIR.held && Math.abs(is - was) > 1e-12) bad = `${at}, the air is ${is.toFixed(3)} thick and the fog was ${was.toFixed(3)}: how far you can see has changed`;
        else if (is > was + 1e-12) bad = `${at}, the air is thicker than the fog was`;
        else if (thick && is !== was) bad = `${at}, thick weather should be as thick as it was all the way up`;
        else if (y <= 0 && eye <= DECK && was - is > 0.03) bad = `${at}, what lies on the water shows ${(was - is).toFixed(3)} clearer from a deck (0.03 at most)`;
        else if (is < last - 1e-12) bad = `${at}, the air gets thinner with distance`;
        last = is;
        most = Math.max(most, was - is);
      }
    }
    for (const eye of EYES) for (let d = 0; d < far && !bad; d += far / 40) for (let i = 1; i < UPS.length; i++) if (A.airAt(d, UPS[i], eye, near, far) > A.airAt(d, UPS[i - 1], eye, near, far) + 1e-12) bad = `${what}: ${UPS[i]} m up is hazier than ${UPS[i - 1]} m up`;
    if (bad) errors.push(bad);
  }
  // (and it does something: half way into a fair day's haze a peak stands clear of its own foot)
  { const [, near, far] = seas[0], d = near + (far - near) * 0.4, foot = A.airAt(d, 0, DECK, near, far), top = A.airAt(d, 120, DECK, near, far); least = top / foot; if (!(least < 0.75)) errors.push(`on a clear day a peak has ${Math.round(least * 100)}% of the haze its foot has (75% at most)`); }
  for (const name of ['fog', 'ashfall']) if (A.clears(WEATHER_FOG(name)[1]) !== 0) errors.push(`${name}: height should clear nothing in it (AIR.clears)`);

  // ---- the shaders' rules are these: each function run as written
  const vec = (v) => Object.assign(v, { xz: [v[0], v[2]], x: v[0], y: v[1], z: v[2], w: v[3], rgb: v.slice(0, 3) });
  const uAir = [vec([0.6, 0.8, 1 / (2 * AIR.haze), 0.7]), vec([0, 0, 0, 0]), vec([0, 0, 0, 0]), vec([0, 0, 0, 0])], cameraPosition = { y: 0 };
  const run = (name, args) => {
    const m = A.AIR_GLSL.match(new RegExp(`(?:float|vec2) ${name}\\([^)]*\\) \\{([\\s\\S]*?)\\n\\t\\}`));
    if (!m) { errors.push(`AIR_GLSL has no ${name}()`); return null; }
    const body = m[1].replace(/\bfloat\b/g, 'let');
    return new Function(...args, 'uAir', 'cameraPosition', 'min', 'max', 'exp', 'pow', 'clamp', 'dot', 'length', 'vec2', body);
  };
  const kit = [uAir, cameraPosition, Math.min, Math.max, Math.exp, Math.pow, (x, a, b) => Math.min(Math.max(x, a), b), (p, q) => p[0] * q[0] + p[1] * q[1], (p) => Math.hypot(...p), (x, y) => [x, y]];
  uAir[0].xy = [uAir[0][0], uAir[0][1]];
  const along = run('airAlong', ['way']), thick = run('airThick', ['f', 'thin']);
  if (along && thick) {
    sums: for (const eye of EYES) for (const y of UPS) for (const [x, z] of [[300, 400], [-300, -400], [80, -60], [0, 900]]) {
      cameraPosition.y = eye;
      const [thin, lean] = along(vec([x, y - eye, z]), ...kit), cos = (x * 0.6 + z * 0.8) / Math.hypot(x, z);
      if (Math.abs(thin - 0.7 * (1 - A.hazeBetween(eye, y))) > 1e-9 || Math.abs(lean - A.airLean(cos)) > 1e-9) { errors.push(`airAlong: the shader and the CPU disagree ${y} m up from ${eye} m`); break sums; }
      for (let f = 0; f <= 1; f += 0.05) if (Math.abs(thick(f, thin, ...kit) - A.airThick(f, thin)) > 1e-9) { errors.push(`airThick: the shader and the CPU disagree at ${f.toFixed(2)}`); break sums; }
    }
  }
  const chunks = A.AIR_PATCHES.map(([c]) => c).join();
  if (chunks !== 'fog_pars_vertex,fog_vertex,fog_pars_fragment,fog_fragment,fog_fragment') errors.push(`air-rules.js: AIR_PATCHES changes ${chunks}: every one of three's four fog chunks has a part in it`);

  // ---- everything in it, or out of it for a reason
  const file = 'tools/render-kinds.json', K = JSON.parse(readFileSync(join(ROOT, file), 'utf8')), out = new Set();
  for (const f of files) {
    if (f.startsWith(GALLERY)) continue;
    const text = source[f], name = relative(SRC, f).split(sep).join('/');
    if (name.startsWith('render/')) continue;
    if (/UniformsLib\.fog/.test(text)) errors.push(`${rel(f)}: takes three's fog uniforms by hand: fogUniforms() (render/air.js) has the air's with them`);
    if (text.includes('#include <fog_pars_fragment>') && !/\.\.\.fogUniforms\(\)/.test(text)) errors.push(`${rel(f)}: a shader with three's fog and without the air's uniforms: fogUniforms() (render/air.js)`);
    if (/\bfogFactor\b|\bvFogDepth\b/.test(text)) errors.push(`${rel(f)}: works out a fog of its own: include three's chunk, which is the air`);
    if (/fog: false/.test(text) || (/new THREE\.ShaderMaterial\b/.test(text) && !text.includes('#include <fog_fragment>'))) out.add(name);
  }
  for (const f of out) if (!K.outOfAir[f]) errors.push(`src/${f}: draws something the air doesn't reach: put it in the air, or say why not in outOfAir in ${file}`);
  for (const f of Object.keys(K.outOfAir)) if (!out.has(f)) errors.push(`${file}: everything in src/${f} is in the air now: take it out of outOfAir`);
  return { errors, note: `${seas.length} ranges held from ${AIR.held * 100}% thick on; before that up to ${most.toFixed(2)} clearer, a far peak with ${Math.round(least * 100)}% of its foot's haze; ${out.size} files with something out of the air, each for a reason` };
}

/** Every fog the game can set where there is air: [what, near, far]…, the numbers read from where they are set. */
async function fogs(errors) {
  const { WEATHER } = weatherOf(errors), { ERUPTION } = await load('config.js');
  const sky = source[join(SRC, 'sky.js')], game = source[join(SRC, 'game.js')], cross = source[join(SRC, 'far-crossing.js')];
  const get = (text, re, what) => { const m = text.match(re); if (!m) errors.push(`${what} can no longer be read (update this check)`); return m ? m.slice(1).map(Number) : [1, 1]; };
  const [, base] = get(sky, /fogFarBase = quality === 'low' \? (\d+) : (\d+);/, 'sky.js: fogFarBase');
  const [share, cap] = get(sky, /fog\.near = Math\.min\(fog\.far \* ([\d.]+), (\d+)\);/, 'sky.js: how near the fog starts');
  const [glass] = get(game, /this\.scene\.fog\.far \*= ([\d.]+);/, "game.js: the spyglass's share of the fog");
  const [hFar, hNear] = get(cross, /const HAZE = \{ far: (\d+), near: (\d+) \};/, 'far-crossing.js: HAZE');
  const WEATHER_FOG = (name) => { const far = base * WEATHER[name].fog; return [Math.min(far * share, cap), far]; };
  const seas = [];
  for (const name of Object.keys(WEATHER)) {
    const [near, far] = WEATHER_FOG(name);
    seas.push([name, near, far], [`${name}, through the glass`, near, far * glass]);
  }
  // (the ash brings in the far end of the fog of the weather it falls in, and leaves the near end: eruption.js, afterEnv)
  for (const T of ERUPTION.trips) if (T.seeing) for (const name of ['haze', 'ashfall']) seas.push([`the eruption in ${name}, ${T.seeing} m`, WEATHER_FOG(name)[0], T.seeing]);
  seas.push(['the crossing', hNear, hFar]);
  return { WEATHER_FOG, seas };
}

/** weather.js's table (it imports three.js, so it is read, not loaded). */
function weatherOf(errors) {
  const text = source[join(SRC, 'weather.js')], WEATHER = {};
  for (const m of text.matchAll(/^ {2}(\w+): \{ cloud: [^}]*\bfog: ([\d.]+)/gm)) WEATHER[m[1]] = { fog: Number(m[2]) };
  if (Object.keys(WEATHER).length < 8) errors.push('weather.js: its table can no longer be read (update this check)');
  return { WEATHER };
}
