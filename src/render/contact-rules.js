// Where things touch, as numbers (contact.js draws it): how far occlusion and contact shadows reach, how fine each
// setting looks, and the two tones they are cut to.
//
// The tones are made of the light the scene has now, never a colour of their own: `shadeOf` is what the toon material's
// shaded band is, as a share of its lit one, so a contact shadow in the sun is the very colour of the sun's own shadow,
// and follows if the light is changed. Where there is little sun to take away (night, a storm) the shade is nearly as
// light as the rest, and a dark corner would vanish: so the deep tone is never lighter than `deep`.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

export const CONTACT = {
  reach: 0.45,          // m: how far off a thing may stand and still darken a corner…
  wider: 0.006,         // …and this much more for each metre from the eye, up to `most`: a house's foot from the sea
  most: 1.2,
  pixels: 88,           // …but never more of the picture than this (pixels, of one 1152 high): close to, a line and not a pool
  lean: 0.12,           // how far a thing must stand up from a surface to count: the facets of a hillside don't
  rise: [0.02, 0.06],   // m: …and how far it must stand out from it: a shutter or a door's panel is too flat to have a corner
  march: 0.5,           // m: how far towards the sun a contact shadow is looked for (the sun's shadow maps miss the last 0.42)
  stride: 14,           // …in steps of no more than this (pixels, of one 1152 high): close to, it goes less far
  thick: 0.3,           // m: how thick a thing is taken to be, as only its near side is in the picture
  graze: [0.12, 0.2],  // how squarely the sun must fall on a surface (its cosine) before a shadow on it is looked for: on what it only skims, the shadow map has the say
  cut: [0.13, 0.27],    // how much of the sky must be hidden for the first tone, and for the second
  keep: 0.88,           // with TAA: how much of the last frame's looks each frame keeps…
  loose: 0.08,          // …however far outside of what is round about now, in shares of the sky
  deep: 0.72,           // how light the deep tone may be at most, as a share of what it lies on
  half: 0.5,            // how much of it the first tone is
  shaded: 0.6,          // …and how much of it lies in what is in the shade already (the second tone there; the first is left out)
  gone: [45, 110],      // m: where it all thins out, and is gone
};
/** How finely each setting looks (`touch` in tiers.js): which ways round, how many looks each way, and steps towards the sun. */
export const FINE = { 1: { ways: 4, looks: 3, steps: 14 }, 2: { ways: 8, looks: 4, steps: 22 } };
/** The shaded band of the toon gradient (toon.js): the share of the sun it still gets. */
export const BAND = 110 / 255;

const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** What is left of a lit surface's light once the sun is taken off it: `ambient` and `sun`, [r, g, b]. */
export const shadeOf = (ambient, sun) => ambient.map((a, i) => (a + BAND * sun[i]) / Math.max(a + sun[i], 1e-5));

/** The tones, as what is left of the light: [first, second] in the sun, [none, second] in the shade. The same sums as TONES_GLSL. */
export function tonesOf(ambient, sun, lit) {
  const s = shadeOf(ambient, sun), l = lum(s), deep = s.map((v) => v * Math.min(1, CONTACT.deep / l)), part = (k) => deep.map((v) => 1 + (v - 1) * k);
  return lit ? [part(CONTACT.half), deep] : [[1, 1, 1], part(CONTACT.shaded)];
}

const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(+n.toFixed(5)));
/** `first`, `second`: how far each tone is on (0-1, a pixel's soft edge between); `sunny`: a contact shadow, which is nothing where there is no sun. */
export const TONES_GLSL = /* glsl */ `
vec3 touchTone(vec3 ambient, vec3 sun, float first, float second, float sunny, float lit) {
  vec3 s = (ambient + ${num(BAND)} * sun) / max(ambient + sun, vec3(1e-5));
  vec3 deep = s * min(1.0, ${num(CONTACT.deep)} / dot(s, vec3(0.2126, 0.7152, 0.0722)));
  // (a shadow is the sun's own shade, whatever is left of it, and the corner's deep tone goes over it and not on top of it)
  vec3 inSun = min(mix(vec3(1.0), deep, max(${num(CONTACT.half)} * first, second)), mix(vec3(1.0), s, sunny));
  return mix(mix(vec3(1.0), deep, ${num(CONTACT.shaded)} * second), inSun, lit);
}
`;
