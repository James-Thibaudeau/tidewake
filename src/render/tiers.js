// The four quality settings (docs/rendering-plan.md), as data: what each one draws.
//
//   low      what phones run, and the fallback if anything goes wrong: no effects. It stays as it is.
//   medium   good phones and old laptops       (not on the menu yet: it draws what High does)
//   high     the default on a desktop
//   ultra    strong graphics cards             (not on the menu yet: it draws what High does)
//
// `effects` are fx.js's names. `pixels` is the most the canvas draws for each CSS pixel, on a desktop and on
// touch. `offered`: on the pause menu; a setting goes there once it looks different from its neighbours.
//
// Everything else in the game asks one question, `quality === 'low'`, so the three above Low are alike to it.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

/** Every effect there is (fx.js), in the order they are listed in `?fx=`. */
export const EFFECTS = ['edges', 'bloom', 'grade', 'smaa', 'shadows', 'rim'];

export const TIERS = {
  low: { name: 'Low', offered: true, effects: [], pixels: { desktop: 1, touch: 1 } },
  medium: { name: 'Medium', offered: false, effects: EFFECTS, pixels: { desktop: 2, touch: 1.5 } },
  high: { name: 'High', offered: true, effects: EFFECTS, pixels: { desktop: 2, touch: 1.5 } },
  ultra: { name: 'Ultra', offered: false, effects: EFFECTS, pixels: { desktop: 2, touch: 1.5 } },
};

/** The setting called `quality`; a name nobody knows (a newer save's, a typo) is High, as it always was. */
export const tierOf = (quality) => (Object.hasOwn(TIERS, quality) ? TIERS[quality] : TIERS.high);

/** The next setting the pause menu offers after this one, round and round. */
export function nextQuality(quality) {
  const all = Object.keys(TIERS), at = Math.max(0, all.indexOf(quality));
  for (let k = 1; k <= all.length; k++) { const q = all[(at + k) % all.length]; if (TIERS[q].offered) return q; }
  return 'high';
}
