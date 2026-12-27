// The four quality settings (docs/rendering-plan.md), as data: what each one draws.
//
//   low      what phones run, and the fallback if anything goes wrong: no effects. It stays as it is.
//   medium   good phones and old laptops: SMAA, on a frame drawn at 75% and grown
//   high     the default on a desktop: TAA, which rebuilds the full size from 75%
//   ultra    strong graphics cards: TAA on a frame drawn whole
//
// `effects` are fx.js's names. `pixels` is the most the canvas draws for each CSS pixel, on a desktop and on
// touch, and `draw` the share of the canvas's width and height the scene itself is drawn at. `offered`: on the pause
// menu; a setting goes there once it looks different from its neighbours.
//
// Everything else in the game asks one question, `quality === 'low'`, so the three above Low are alike to it.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

/** Every effect there is (fx.js), in the order they are listed in `?fx=`. `mirror`: the sea mirrors the sky, and with `copy` (the scene as it stood before the sea was drawn)
 * what is on screen as well, by `march` looks along each line of sight (25.8). `skylight` is the light in the shade taken from the sky, `surfaces` what things are made of, and `bumps` how their highlights break up (25.5). */
export const EFFECTS = ['edges', 'bloom', 'grade', 'smaa', 'taa', 'copy', 'shadows', 'rim', 'air', 'skylight', 'surfaces', 'bumps', 'mirror'];
const ALWAYS = ['edges', 'bloom', 'grade', 'shadows', 'rim', 'air', 'skylight', 'surfaces', 'mirror'];

export const TIERS = {
  low: { name: 'Low', offered: true, effects: [], pixels: { desktop: 1, touch: 1 }, draw: 1 },
  medium: { name: 'Medium', offered: true, effects: [...ALWAYS, 'smaa'], pixels: { desktop: 2, touch: 1.5 }, draw: 0.75 },
  high: { name: 'High', offered: true, effects: [...ALWAYS, 'bumps', 'taa', 'copy'], pixels: { desktop: 2, touch: 1.5 }, draw: 0.75, march: 8 },
  ultra: { name: 'Ultra', offered: true, effects: [...ALWAYS, 'bumps', 'taa', 'copy'], pixels: { desktop: 2, touch: 1.5 }, draw: 1, march: 16 },
};

/** The setting called `quality`; a name nobody knows (a newer save's, a typo) is High, as it always was. */
export const tierOf = (quality) => (Object.hasOwn(TIERS, quality) ? TIERS[quality] : TIERS.high);

/** The next setting the pause menu offers after this one, round and round. */
export function nextQuality(quality) {
  const all = Object.keys(TIERS), at = Math.max(0, all.indexOf(quality));
  for (let k = 1; k <= all.length; k++) { const q = all[(at + k) % all.length]; if (TIERS[q].offered) return q; }
  return 'high';
}
