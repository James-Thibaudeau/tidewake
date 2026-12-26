#!/usr/bin/env node
// The Climb plan's layouts as they were before Phase 18 (ashore/plans/climb.js):
// a fingerprint of every layout of a fixed set of made-up islands, every
// landable biome across the difficulty range. `node tools/check.mjs plans`
// holds Climb to tools/level-baseline.json, so moving code about can't move a
// coin, a piece or a crab on any island.
//
//   node tools/level-baseline.mjs     write tools/level-baseline.json again
//
// Only write it again when a change to Climb is meant to move islands, and
// then give the islands it moves a new `lv` (plans.js), or saves keep coins
// that are no longer where they were.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BASELINE = join(ROOT, 'tools', 'level-baseline.json');
const load = (f) => import(pathToFileURL(join(ROOT, 'src', f)).href);

/** Everything a layout holds, as text: numbers to a millionth, a piece in a route by its id, the ground on a grid. */
export function layoutText(L) {
  // (`plan`, which plan laid it out, is new with Phase 18, and `flower`, the pressed-flower book's (placed
  // last, with dice of its own: ashore/flowers.js), with Phase 15.2, and `moves`, the island's (18.5), and `piece`, its
  // set piece (18.4: placed after everything else, with no dice, ashore/set-pieces.js): the layout itself is what is held)
  const { T, validation, plan, flower, moves, piece, ...rest } = L;
  const grid = [];
  for (let x = -100; x <= 100; x += 4) for (let z = -100; z <= 100; z += 4) grid.push(T.heightAt(x, z), T.groundTag(x, z));
  const keep = (k, v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : String(v);
    if (k === 'piece' && v && typeof v === 'object') return v.id;
    return v;
  };
  return JSON.stringify({ ...rest, ok: validation.ok, T, grid }, keep);
}

export const fingerprint = (L) => createHash('sha1').update(layoutText(L)).digest('hex').slice(0, 16);

/** The made-up islands: `count` per landable biome, spread from Port Haven out to the far sea, each with a landing angle. */
export async function testIslands(count = 120) {
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES } = await load('config.js');
  const out = [];
  for (const biome of ASHORE_BIOMES) {
    const rng = mulberry32(18001);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, dist = 200 + (i + rng()) * (7000 / count);
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 40 + rng() * 190, biome, landmark: null };
      out.push({ key: `${biome}:${i}`, I, landingAngle: rng() * Math.PI * 2 });
    }
  }
  return out;
}

/** { key: fingerprint } for every test island laid out by `layout(I, opts)` (or those `mine(i)` says yes to). */
export async function prints(layout, count, mine = () => true) {
  const out = {};
  for (const [i, { key, I, landingAngle }] of (await testIslands(count)).entries()) if (mine(i)) out[key] = fingerprint(layout(I, { landingAngle, plan: 'climb' }));
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { layoutLevel } = await load('ashore/modules.js');
  const islands = await prints(layoutLevel);
  const about = 'Fingerprints of the Climb plan\'s layouts of made-up islands (tools/level-baseline.mjs), as the layer cake laid them out before Phase 18. tools/check.mjs plans holds Climb to these.';
  writeFileSync(BASELINE, JSON.stringify({ about, islands }, null, 0).replace(/","/g, '",\n"') + '\n');
  console.log(`wrote ${Object.keys(islands).length} layouts to ${BASELINE}`);
}
