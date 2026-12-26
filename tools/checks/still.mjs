// Still water ashore (still-water.js): the sea by every stepping stone, plank
// and floe that stands in it on a level following a coast is still, so a hop
// between islets or out to a lagoon's stack is never made over the swell. On
// every coast island of the game's own world, landed from four sides (the
// Islets and the Ring plans' above all), and on generated islands by every
// coast plan. The still water fades out to the swell over metres, not at a
// line, and the CPU (the rowboat) and the ocean's shaders read the same
// numbers.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { stillLook } from './lib/still-water.mjs';

export const parts = 2;
// (the game's own islands are laid out from four sides by the `plans` group, which looks at their water too: lib/still-water.mjs)
export const borrows = 'plans';

export default async function still(count = 6, part) {
  const errors = [];
  const { CALM, CALM_GLSL } = await load('ashore/still-water.js');
  const { PLANS } = await load('ashore/plans.js');
  const { layoutLevel } = await load('ashore/modules.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES } = await load('config.js');
  // ---- the shaders: one copy of the sums, built from CALM, in both of the ocean's shaders; the rowboat asks calmK
  if (part.first) {
    const g = CALM_GLSL.replace(/\s+/g, ' ');
    const num = (re) => Number(g.match(re)?.[1]);
    if (num(/smoothstep\(uCalm\.z, uCalm\.z \+ ([\d.]+),/) !== CALM.fade || num(/uStillR\[i\] \+ ([\d.]+),/) !== CALM.spread || num(/uStill\[(\d+)\]/) !== CALM.max || num(/i < (\d+);/) !== CALM.max) errors.push('still-water.js: CALM_GLSL does not read CALM as calmK does (its fade, its strips\' spread, how many)');
    if (!/k = min\(k, smoothstep\(uStillR\[i\], uStillR\[i\] \+ [\d.]+, stillSeg\(p, uStill\[i\]\)\)\)/.test(g)) errors.push('still-water.js: CALM_GLSL\'s strips are not written as this check reads them');
    const ocean = source[join(SRC, 'ocean.js')];
    if ((ocean.match(/\$\{CALM_GLSL\}/g) || []).length !== 2 || /uCalm\.z \+|uniform vec3 uCalm/.test(ocean) || !/waveHeightK\(wp\.xz, seaK\) \* calmK\(wp\.xz\)/.test(ocean) || !/float calm = calmK\(p\);/.test(ocean)) errors.push('ocean.js: both shaders should take the still water from CALM_GLSL (calmK), with no sums of their own');
    if (!/calmK\(calm, x, z\)/.test(source[join(SRC, 'ashore', 'rowboat.js')])) errors.push('rowboat.js: the rowboat should ride the still water by calmK');
    if (!/calm: T\.coast \? stillWater\(L\)/.test(source[join(SRC, 'ashore', 'levelgen.js')])) errors.push('levelgen.js: a coast level\'s calm should be stillWater(L)');
  }
  const look = await stillLook();
  // ---- generated islands by every plan that follows a coast
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    if (!PLANS[plan].kinds || !PLANS[plan].biomes.includes(biome)) continue;
    const rng = mulberry32(20261206);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan });
      if (L.T?.coast) look.hold(L, `${plan}: ${biome} island seed ${I.seed}`);
    }
  }
  return { errors: [...errors, ...look.errors], tally: { ...look.tally, made: look.tally.stones } };
}

export async function finish({ stones, made, levels, strips, steep: steeps, byPlan, seen }) {
  const { CALM } = await load('ashore/still-water.js');
  const errors = [], steep = Math.max(...steeps);
  if (!seen.islets || !seen.ring) errors.push(`the world has ${seen.islets} Islets and ${seen.ring} Ring islands: is the filter right?`);
  if (steep > 1.5 / CALM.spread + 0.01) errors.push(`the still water's edge is steeper than its fade: ${steep.toFixed(2)} of the swell in a metre (at most ${(1.5 / CALM.spread).toFixed(2)})`);
  if (!byPlan.islets || !byPlan.ring) errors.push(`no Islets or no Ring stepping stones in the sea to look at (${JSON.stringify(byPlan)})`);
  return { errors, note: `the water by every stepping stone in the sea is still: ${stones - made} in the world (on ${seen.islets} Islets and ${seen.ring} Ring islands from four sides) and ${made} on generated islands, ${Object.entries(byPlan).map(([p, n]) => `${n} ${p}`).join(', ')}; ${strips} strips on ${levels} levels, fading out at most ${steep.toFixed(2)} of the swell a metre` };
}
