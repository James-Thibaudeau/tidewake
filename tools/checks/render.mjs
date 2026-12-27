// The renderer (docs/rendering-plan.md): the quality settings, Low as it always was; every kind of material,
// every file with shaders of its own and every file that colours shapes by hand is one the plan knows of
// (tools/render-kinds.json), so nothing is missed when the light changes.
import { join, relative, sep } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, GALLERY, rel, load, files, source, lineOf } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

// ---- the finish (render/look.js): what the picture's exposure, curve and moods may do to a colour
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** As the eye sees a colour (CIE Lab): how light it is (0-100), and two numbers for its hue and strength. */
function lab([r, g, b]) {
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const SWATCH = { most: 17.5, mean: 8, skin: 5.2 }; // (how far a sunlit paint may be from its swatch, all of them and on average; how much darker a skin may look)

async function finish(errors) {
  const { MOODS, BLOOM, CURVE, EASE, moodOf, finished } = await load('render/look.js');
  const { PAINTS } = await load('paints.js'), { SKIN_TONES } = await load('cosmetics.js');
  const say = (text) => errors.push(`render/look.js: ${text}`), light = (c, M) => lab(finished(c, M))[0], grey = (v) => [v, v, v];
  if (!(BLOOM.from >= 1.15 && BLOOM.whole > BLOOM.from)) say(`bloom starts at ${BLOOM.from}: white sails and snow come to 1, and only lights may glow`);
  if (!(CURVE.knee > 0.5 && CURVE.knee < 0.9) || !(EASE.darker > 0 && EASE.lighter > 0)) say('the curve or the easing is out of bounds');
  for (const [name, M] of Object.entries(MOODS)) {
    if (!(M.exposure >= 0.9 && M.exposure <= 1.3)) say(`${name} is exposed at ${M.exposure} (0.9 to 1.3)`);
    if (light([0, 0, 0], M) > 0.01) say(`${name}: black is no longer black`);
    let last = -1;
    for (let v = 0; v <= 8; v += v < 1.5 ? 0.01 : 0.25) { const l = light(grey(v), M); if (!(l >= last - 1e-6)) { say(`${name}: a light of ${v.toFixed(2)} comes out darker than a weaker one`); break; } last = l; }
    if (light(grey(1), M) < 88) say(`${name}: white comes out grey (${light(grey(1), M).toFixed(0)} of 100)`);
  }
  // a painted hull in the sun is its swatch's colour, and nobody's face sinks into the dark
  const noon = moodOf({}), off = PAINTS.filter((p) => p.kind === 'paint' || p.kind === 'cloth').map((p) => [p.name, apart(lab(linear(p.color)), lab(finished(linear(p.color), noon)))]);
  for (const [name, d] of off) if (d > SWATCH.most) say(`${name} in the sun is ${d.toFixed(1)} from its swatch (${SWATCH.most} at most)`);
  const mean = off.reduce((n, [, d]) => n + d, 0) / off.length;
  if (mean > SWATCH.mean) say(`paints in the sun are ${mean.toFixed(1)} from their swatches on average (${SWATCH.mean} at most)`);
  for (const M of [noon, moodOf({ fixed: 'studio' })]) for (const S of SKIN_TONES) {
    const c = linear(Object.values(S).find((v) => /^#[0-9a-f]{6}$/i.test(v))), sunk = lab(c)[0] - light(c, M);
    if (sunk > SWATCH.skin) say(`the skin tone ${S.name} looks ${sunk.toFixed(1)} darker than it is (${SWATCH.skin} at most)`);
  }
  // you can see in the dark: nothing dim is darker at night or in a storm for the mood of it
  for (const [name, s] of Object.entries({ night: { night: 1 }, storm: { overcast: 1, storm: 1 }, 'a storm at night': { night: 1, overcast: 1, storm: 1 }, ashfall: { overcast: 1, ash: 1 } }))
    for (const v of [0.01, 0.03, 0.08]) if (light(grey(v), moodOf(s)) < light(grey(v), noon)) say(`${name} makes a dim grey (${v}) darker than noon does`);
  // and one mood turns into the next without a jump, whatever the hour and the weather
  const keys = ['golden', 'night', 'overcast', 'storm', 'ash'], steps = 10;
  for (let n = 0; n < 2 ** keys.length; n++) for (const k of keys) {
    const s = Object.fromEntries(keys.map((q, i) => [q, (n >> i) & 1]));
    let was = null;
    for (let i = 0; i <= steps; i++) { const l = lab(finished([0.3, 0.25, 0.2], moodOf({ ...s, [k]: i / steps }))); if (was && !(apart(l, was) < 2)) say(`the mood jumps as ${k} comes on`); was = l; }
  }
  return `${Object.keys(MOODS).length} moods, paints ${mean.toFixed(1)} from their swatches`;
}

export default async function render() {
  const errors = [];
  const { TIERS, EFFECTS, tierOf, nextQuality } = await load('render/tiers.js');
  const names = Object.keys(TIERS), low = TIERS.low, high = TIERS.high;
  if (names.join() !== 'low,medium,high,ultra') errors.push(`render/tiers.js: the settings are ${names.join(', ')} (saves hold low and high: neither may go)`);
  if (low.effects.length || low.pixels.desktop !== 1 || low.pixels.touch !== 1) errors.push('render/tiers.js: Low must stay as it is: no effects, one pixel for each of the screen\'s');
  for (const [q, T] of Object.entries(TIERS)) for (const e of T.effects) if (!EFFECTS.includes(e)) errors.push(`render/tiers.js: ${q} asks for "${e}", which is no effect`);
  for (const q of [undefined, 'best', 'toString']) if (tierOf(q) !== high) errors.push(`render/tiers.js: a save with quality ${q} should get High`);
  const offered = names.filter((q) => TIERS[q].offered), round = [];
  for (let q = 'low', k = 0; k < offered.length; k++) round.push(q = nextQuality(q));
  if (!low.offered || !high.offered || [...round].sort().join() !== [...offered].sort().join()) errors.push(`render/tiers.js: the pause menu goes round ${round.join(', ')}, and ${offered.join(', ')} are offered`);
  for (const q of names) if (!TIERS[nextQuality(q)].offered) errors.push(`render/tiers.js: from ${q} the menu goes to ${nextQuality(q)}, which isn't offered`);
  if (low.draw !== 1) errors.push('render/tiers.js: Low draws at the size of the canvas');
  for (const [q, T] of Object.entries(TIERS)) {
    if (!(T.draw >= 0.5 && T.draw <= 1)) errors.push(`render/tiers.js: ${q} draws at ${T.draw} of the canvas (0.5 to 1)`);
    if (T.effects.includes('taa') && T.effects.includes('smaa')) errors.push(`render/tiers.js: ${q} has both TAA and SMAA: the one replaces the other`);
  }
  const fx = source[join(SRC, 'fx.js')] + source[join(SRC, 'render', 'pipeline.js')] + source[join(SRC, 'render', 'finish.js')];
  for (const e of EFFECTS) if (!new RegExp(`\\bf\\.${e}\\b|\\{[^}]*\\b${e}\\b[^}]*\\}\\) \\{`).test(fx)) errors.push(`fx.js, render/pipeline.js: nothing asks for the effect "${e}"`);

  const file = 'tools/render-kinds.json', K = JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
  const made = new Set(), shaders = {}, painted = [];
  for (const f of files) {
    if (f.startsWith(GALLERY)) continue;
    const text = source[f], name = relative(SRC, f).split(sep).join('/');
    for (const m of text.matchAll(/new THREE\.(\w+Material)\b/g)) { made.add(m[1]); if (!K.materials[m[1]]) errors.push(`${rel(f)}:${lineOf(text, m.index)}: a ${m[1]}, a kind the renderer has no answer for: use another, or say in docs/rendering-plan.md what light, air and TAA do with it and add it to ${file}`); }
    for (const m of text.matchAll(/quality\s*[!=]==\s*'(\w+)'/g)) if (m[1] !== 'low') errors.push(`${rel(f)}:${lineOf(text, m.index)}: asks whether quality is "${m[1]}": ask render/tiers.js, or whether it is 'low'`);
    if (/colorWrite: false/.test(text) && !/\bunseen\(/.test(text)) errors.push(`${rel(f)}: a material with colorWrite: false opens alpha for what is drawn after it, and TAA reads alpha: wrap its mesh in unseen() (render/drawing.js)`);
    const own = (text.match(/new THREE\.ShaderMaterial\b/g) || []).length;
    if (own) shaders[name] = { makes: own, sharedAir: text.includes('#include <fog_fragment>') };
    if (text.includes("setAttribute('color'")) painted.push(name);
  }
  for (const k of Object.keys(K.materials)) if (!made.has(k)) errors.push(`${file}: nothing makes a ${k} any more: take it out`);
  for (const f of new Set([...Object.keys(shaders), ...Object.keys(K.shaders)])) {
    const is = JSON.stringify(shaders[f] || null), was = JSON.stringify(K.shaders[f] || null);
    if (is !== was) errors.push(`src/${f}: its own shaders are ${is}, and ${file} has ${was}: bring the list up to date, and see that the air reaches a new one`);
  }
  for (const f of painted) if (!K.noSurface.includes(f)) errors.push(`src/${f}: colours shapes by hand and isn't in noSurface in ${file}: add it, so its surfaces aren't forgotten`);
  for (const f of K.noSurface) if (!painted.includes(f)) errors.push(`${file}: src/${f} colours no shapes any more: take it out of noSurface`);
  const look = await finish(errors);
  // debug.views(): the islands its fixed views are of are in the world by those names
  const { world } = await realWorld(), views = source[join(SRC, 'debug-render.js')];
  const places = [...views.matchAll(/(?:atSea|api\.ashore|api\.town)\('([^']+)'/g)].map((m) => m[1]);
  if (places.length < 8) errors.push('debug-render.js: its fixed views can no longer be read (update this check)');
  for (const p of new Set(places)) if (!world.islands.some((I) => I.name === p)) errors.push(`debug-render.js: a fixed view is of "${p}", and no island is called that`);
  return { errors, note: `${names.length} settings (${offered.join(' and ')} on the menu); ${made.size} kinds of material, ${Object.keys(shaders).length} files with shaders of their own (${Object.values(shaders).filter((x) => x.sharedAir).length} in the shared air); ${painted.length} files still to say what things are made of; ${look}` };
}
