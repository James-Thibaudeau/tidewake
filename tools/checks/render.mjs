// The renderer (docs/rendering-plan.md): the quality settings, Low as it always was; every kind of material,
// every file with shaders of its own and every file that colours shapes by hand is one the plan knows of
// (tools/render-kinds.json), so nothing is missed when the light changes.
import { join, relative, sep } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, GALLERY, rel, load, files, source, lineOf } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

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
  // debug.views(): the islands its fixed views are of are in the world by those names
  const { world } = await realWorld(), views = source[join(SRC, 'debug-render.js')];
  const places = [...views.matchAll(/(?:atSea|api\.ashore|api\.town)\('([^']+)'/g)].map((m) => m[1]);
  if (places.length < 8) errors.push('debug-render.js: its fixed views can no longer be read (update this check)');
  for (const p of new Set(places)) if (!world.islands.some((I) => I.name === p)) errors.push(`debug-render.js: a fixed view is of "${p}", and no island is called that`);
  return { errors, note: `${names.length} settings (${offered.join(' and ')} on the menu); ${made.size} kinds of material, ${Object.keys(shaders).length} files with shaders of their own (${Object.values(shaders).filter((x) => x.sharedAir).length} in the shared air); ${painted.length} files still to say what things are made of` };
}
