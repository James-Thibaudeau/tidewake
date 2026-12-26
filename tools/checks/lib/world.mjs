// The game's own world, laid out in Node for the checks that ask for it, and its islands' levels.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from '../../check-runner.mjs';
import { SRC, load, source, ROOT } from './source.mjs';

/**
 * The game's own world, built in Node. world.js needs three.js for what it draws, but
 * the half that lays the archipelago out (everything above its "rendering" line) only
 * needs config.js, util.js, island-forms.js, sea-zones.js, island-names.js, far-rules.js, ashore/island-moves.js (each island's moves), ashore/set-pieces.js (its set piece)
 * and numbers from the art files; so that half
 * is loaded on its own, with the art's names stood in for (they only move a landmark's
 * own rocks). Returns { World, world } and everything island-forms.js exports.
 */
let builtWorld = null;

export async function realWorld() {
  if (builtWorld) return builtWorld;
  let text = source[join(SRC, 'world.js')];
  const cut = text.indexOf('// ---------------------------------------------------------------- rendering');
  if (cut < 0) throw new Error('world.js: the "rendering" line that ends its layout half has gone (update realWorld in tools/checks/lib/world.mjs)');
  const stubs = [];
  text = text.slice(0, cut).replace(/^import (.*) from '(.*)';$/gm, (m, clause, spec) => {
    if (/^\.\/(config|util|island-forms|sea-zones|island-names|far-rules|far-text|far-harbour|ashore\/island-moves|ashore\/set-pieces)\.js$/.test(spec)) return `import ${clause} from '${pathToFileURL(join(SRC, spec)).href}';`;
    for (const n of clause.replace(/\* as /, '').replace(/[{}]/g, '').split(',')) if (n.trim()) stubs.push(n.trim());
    return '';
  });
  const head = `const __stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : __stub), apply: () => __stub });\nconst ${stubs.map((n) => `${n} = __stub`).join(', ')};\n`;
  const M = await import('data:text/javascript;base64,' + Buffer.from(head + text).toString('base64'));
  const { WORLD_SEED } = await load('config.js');
  return (builtWorld = { ...M, ...(await load('island-forms.js')), world: new M.World(WORLD_SEED) });
}

/**
 * An island of the game's own world laid out from one landing, once for every group that asks (plans, flowers
 * and ladders all lay out the islands facing home, and plans lays the coastal ones out facing home twice). Keyed
 * by what the island is now, so one changed since (the eruption) is laid out again. Every caller gets its own
 * copy of the colliders, which the test climber's crumbling rock moves; nothing else in a layout is changed by
 * a check. `work`: the controller's steps the layout took (its tests of vines, boulders and the rest), as first laid out.
 */
const laidOut = new Map();

export async function worldLayout(I, landingAngle) {
  const { layoutLevel } = await load('ashore/modules.js'), { work } = await load('ashore/controller.js');
  const key = JSON.stringify([landingAngle, I.form?.kind, Object.entries(I).filter(([, v]) => v === null || (typeof v !== 'object' && typeof v !== 'function'))]);
  let L = laidOut.get(key);
  if (!L) { const s0 = work.steps; laidOut.set(key, (L = layoutLevel(I, { landingAngle }))); L.work = work.steps - s0; }
  return { ...L, colliders: L.colliders.map((c) => ({ ...c, ...(c.c && { c: [...c.c] }), ...(c.min && { min: [...c.min], max: [...c.max] }) })) };
}

/** The world as main built it before any island had a shape (Phase 11.1): what `forms` holds it to. */
export const worldBaseline = () => JSON.parse(readFileSync(join(ROOT, 'tools', 'world-baseline.json'), 'utf8'));
