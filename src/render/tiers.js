// The four quality settings (docs/rendering-plan.md), as data: what each one draws.
//
//   low      what phones run, and the fallback if anything goes wrong: no effects. It stays as it is.
//   medium   good phones and old laptops: SMAA, on a frame drawn at 75% and grown
//   high     the default on a desktop: TAA, which rebuilds the full size from 75%, or from less while frames run slow
//   ultra    strong graphics cards: TAA on a frame drawn whole
//
// `effects` are fx.js's names. `pixels` is the most the canvas draws for each CSS pixel, on a desktop and on
// touch, and `draw` the share of the canvas's width and height the scene itself is drawn at (`least`: as small as that may get
// while frames run slow; pace.js has the rule, and a setting without one always draws at its `draw`). `touch`: how
// finely the lines where things touch are looked for (FINE in contact-rules.js), and `softAt` the views whose
// background goes soft (SOFT in lens-rules.js). `offered`: on the pause
// menu; a setting goes there once it looks different from its neighbours.
//
// Everything else in the game asks one question, `quality === 'low'`, so the three above Low are alike to it.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

/** Every effect there is (fx.js), in the order they are listed in `?fx=`. `copy` (the solid scene as it is before the sea) no setting has: nothing wants it yet.
 * `skylight` is the light in the shade taken from the sky, `surfaces` what things are made of, and `bumps` how their highlights break up (25.5).
 * `occlusion` and `contact` are the dark line where things touch (25.7): corners, and the last half metre of the sun's shadows.
 * `mirror` (25.8): the sea mirrors the sky, and what stands over the water too where a setting says how many pixels across that is drawn (`mirrored`).
 * `blur`, `shafts` and `soft` are the lens (25.9): motion blur, shafts of light from a low sun, and a soft background, never in play. They work on TAA's picture. */
export const EFFECTS = ['edges', 'bloom', 'grade', 'smaa', 'taa', 'copy', 'shadows', 'rim', 'air', 'skylight', 'surfaces', 'bumps', 'occlusion', 'contact', 'mirror', 'blur', 'shafts', 'soft'];
const ALWAYS = ['edges', 'bloom', 'grade', 'shadows', 'rim', 'air', 'skylight', 'surfaces', 'occlusion', 'mirror'];

export const TIERS = {
  low: { name: 'Low', offered: true, effects: [], pixels: { desktop: 1, touch: 1 }, draw: 1 },
  medium: { name: 'Medium', offered: true, effects: [...ALWAYS, 'smaa'], pixels: { desktop: 2, touch: 1.5 }, draw: 0.75, touch: 1 },
  high: { name: 'High', offered: true, effects: [...ALWAYS, 'bumps', 'contact', 'taa', 'blur', 'soft'], pixels: { desktop: 2, touch: 1.5 }, draw: 0.75, least: 0.6, touch: 1, mirrored: 384, softAt: ['creator'] },
  ultra: { name: 'Ultra', offered: true, effects: [...ALWAYS, 'bumps', 'contact', 'taa', 'blur', 'shafts', 'soft'], pixels: { desktop: 2, touch: 1.5 }, draw: 1, touch: 2, mirrored: 768, softAt: ['creator', 'bench'] },
};

/** The setting called `quality`; a name nobody knows (a newer save's, a typo) is High, as it always was. */
export const tierOf = (quality) => (Object.hasOwn(TIERS, quality) ? TIERS[quality] : TIERS.high);

/** The next setting the pause menu offers after this one, round and round. */
export function nextQuality(quality) {
  const all = Object.keys(TIERS), at = Math.max(0, all.indexOf(quality));
  for (let k = 1; k <= all.length; k++) { const q = all[(at + k) % all.length]; if (TIERS[q].offered) return q; }
  return 'high';
}
