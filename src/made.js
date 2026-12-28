// Colours that say what a thing is made of (render/surfaces.js), for people, creatures and what they carry, where most of
// a figure is skin, hair, fur or cloth and says nothing, and only a buckle, a boot, a wet hide or a shell does.
//   const BRASS = made('brass', '#c9973a');   the colour, wherever a colour is given to `part`
//   const part = making(plainPart);           a `part` (props.js's, dive-kit.js's) that takes them. outfit-kit.js's does already
// A plain colour says nothing: that part is `plain`, and is drawn as it always was.
import { madeOf } from './render/surface-geo.js';

export const made = (surf, hex) => ({ hex, surf });

/** `part`, taking a made colour wherever it takes a colour. `t.along` is the way its grain runs (0 x, 1 y, 2 z), or the way it is longest (a second colour, `t.c2`, is only a colour). */
export const making = (part) => (geo, color, t = {}, ...more) => {
  const { hex = color, surf } = color, g = part(geo, hex, t.c2?.hex ? { ...t, c2: t.c2.hex } : t, ...more);
  return surf ? madeOf(g, surf, t.along) : g;
};
