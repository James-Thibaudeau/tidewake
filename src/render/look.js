// The look of the finished picture, as numbers (docs/rendering-plan.md, "The finish"): how bright it is exposed, the
// curve that brings lights brighter than white back onto the screen, and a mood for each hour and weather. finish.js draws with it.
//
// Things lit by the sun come to about 1 at their brightest (white sails, snow, a pale sky), and only what is itself a light goes
// past 1.2: the sun, lamps, lava, sparks. So the curve leaves colours alone up to CURVE.knee, and a painted hull keeps
// its swatch's colour; and bloom, which starts at BLOOM.from, is for lights alone.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check). `finished` is the shader's sum, on the CPU.
import { clamp, lerp } from '../util.js';

/** The curves to compare (?tone=): ours, and three.js's two. */
export const TONES = ['film', 'neutral', 'agx'];

/**
 * `knee`: colours below this keep their brightness (less the mood's `deep`), and everything over it is eased in under white. `fade`: how fast a light
 * far brighter than white loses its colour, as a flame's heart does.
 */
export const CURVE = { knee: 0.74, fade: 0.16 };

/** What glows: from this bright (by its strongest colour, or lava and red lamps would never count), whole by `whole`, and how strongly. */
export const BLOOM = { from: 1.2, whole: 1.6, strength: 0.65, radius: 0.72 };

/**
 * exposure  how bright the picture is
 * light     the colour of the light itself, before the curve
 * deep      what is taken off the weakest part of a colour, so it is richer and its shade darker: more by day than at night or in a storm,
 *           whose darks would close up. Too much of it and dark paints and dark skin sink below their own colour
 * shade     what the dark half of the picture is tinted with, and `bright` the light half: a sunset's shade is violet, not brown
 * sat       how strong colours are
 * punch     how far dark and light are pulled apart
 */
export const MOODS = {
  noon:   { exposure: 1.02, light: [1, 1, 1],          deep: 0.022, shade: [0.98, 1.0, 1.02],  bright: [1.01, 1.0, 0.99],  sat: 1.07, punch: 0.02 },
  gold:   { exposure: 1.05, light: [1.02, 1.0, 0.97],  deep: 0.018, shade: [0.95, 0.94, 1.12], bright: [1.02, 1.0, 0.96],  sat: 1.02, punch: 0.12 },
  night:  { exposure: 1.14, light: [0.92, 0.98, 1.08], deep: 0.02,  shade: [0.93, 0.99, 1.07], bright: [1.02, 1.0, 0.97],  sat: 1.0,  punch: 0.1  },
  grey:   { exposure: 1.05, light: [0.99, 1.0, 1.01],  deep: 0.024, shade: [0.97, 1.0, 1.04],  bright: [1.0, 1.0, 1.0],    sat: 0.99, punch: 0.1 },
  storm:  { exposure: 1.2,  light: [0.96, 1.0, 1.02],  deep: 0.014, shade: [0.94, 1.0, 1.06],  bright: [0.99, 1.0, 1.0],   sat: 0.92, punch: 0.12 },
  ash:    { exposure: 1.12, light: [1.02, 0.99, 0.96], deep: 0.018, shade: [1.02, 0.97, 0.98], bright: [1.03, 1.0, 0.95],  sat: 0.94, punch: 0.12 },
  under:  { exposure: 1.03, light: [1, 1, 1],          deep: 0.034, shade: [0.96, 1.0, 1.05],  bright: [1.0, 1.01, 1.0],   sat: 1.04, punch: 0.12 },
  studio: { exposure: 1.0,  light: [1, 1, 1],          deep: 0.022, shade: [1, 1, 1],          bright: [1, 1, 1],          sat: 1.05, punch: 0.02 },
};
const PARTS = ['light', 'shade', 'bright'], ONES = ['exposure', 'deep', 'sat', 'punch'];

/** A mood to write into. */
export const freshMood = () => ({ exposure: 1, light: [1, 1, 1], deep: 0.001, shade: [1, 1, 1], bright: [1, 1, 1], sat: 1, punch: 0 });
function towards(out, M, k) {
  for (const n of ONES) out[n] = lerp(out[n], M[n], k);
  for (const n of PARTS) for (let i = 0; i < 3; i++) out[n][i] = lerp(out[n][i], M[n][i], k);
  return out;
}

/**
 * The mood of a moment, written to `out`. `s`: { golden, night, overcast, storm, ash } (each 0-1, as the sky has them), or
 * { fixed: 'under' | 'studio' } for a picture with light of its own.
 */
export function moodOf(s, out = freshMood()) {
  towards(out, MOODS[s.fixed] || MOODS.noon, 1);
  if (s.fixed) return out;
  const at = (v) => clamp(v || 0, 0, 1), storm = at(s.storm), ash = at(s.ash);
  towards(out, MOODS.gold, at(s.golden));
  towards(out, MOODS.grey, at(s.overcast));
  towards(out, MOODS.storm, storm);
  towards(out, MOODS.ash, ash);
  return towards(out, MOODS.night, at(s.night) * (1 - 0.4 * Math.max(storm, ash))); // (a storm at night keeps some of the storm)
}

/** How fast the exposure follows, a second: slower into the dark than out of it, as eyes do, so a storm breaking is bright for a moment. */
export const EASE = { darker: 0.5, lighter: 0.3 };

const LUMA = [0.2126, 0.7152, 0.0722];
const number = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v)), vec = (v) => `vec3(${v.map(number).join(', ')})`;

/** The same sum as `finished`: `uLight` has the exposure in it. */
export const LOOK_GLSL = /* glsl */ `
uniform vec3 uLight;
uniform float uDeep;
uniform vec3 uShade;
uniform vec3 uBright;
uniform float uSat;
uniform float uPunch;
vec3 filmCurve(vec3 c) {
  const float K = ${number(CURVE.knee)};
  float weak = min(c.r, min(c.g, c.b));
  c -= weak < 2.0 * uDeep ? weak - weak * weak / (4.0 * uDeep) : uDeep;
  float peak = max(c.r, max(c.g, c.b));
  if (peak <= K) return c;
  float to = 1.0 - (1.0 - K) * (1.0 - K) / (peak + 1.0 - 2.0 * K);
  return mix(c * (to / peak), vec3(to), 1.0 - 1.0 / (${number(CURVE.fade)} * (peak - to) + 1.0));
}
vec3 inMood(vec3 c) {
  vec3 e = sqrt(clamp(c, 0.0, 1.0)); // (near enough as the eye sees it)
  e += uPunch * e * (1.0 - e) * (2.0 * e - 1.0);
  float l = dot(e, ${vec(LUMA)});
  e = mix(vec3(l), e, uSat) * mix(uShade, uBright, smoothstep(0.15, 0.75, l));
  e = clamp(e, 0.0, 1.0);
  return e * e;
}
`;

/** A colour (linear, [r, g, b]) as the finish leaves it in a mood: linear, 0-1. Without bloom, and in the middle of the picture. */
export function finished(rgb, M) {
  const lit = rgb.map((v, i) => Math.max(0, v) * M.light[i] * M.exposure), weak = Math.min(...lit), D = M.deep;
  const c = lit.map((v) => v - (weak < 2 * D ? weak - (weak * weak) / (4 * D) : D)), K = CURVE.knee, peak = Math.max(...c);
  let t = c;
  if (peak > K) {
    const to = 1 - ((1 - K) * (1 - K)) / (peak + 1 - 2 * K), pale = 1 - 1 / (CURVE.fade * (peak - to) + 1);
    t = c.map((v) => lerp((v * to) / peak, to, pale));
  }
  const e = t.map((v) => { const x = Math.sqrt(clamp(v, 0, 1)); return x + M.punch * x * (1 - x) * (2 * x - 1); });
  const l = e[0] * LUMA[0] + e[1] * LUMA[1] + e[2] * LUMA[2], q = clamp((l - 0.15) / 0.6, 0, 1), k = q * q * (3 - 2 * q);
  return e.map((v, i) => clamp(lerp(l, v, M.sat) * lerp(M.shade[i], M.bright[i], k), 0, 1) ** 2);
}
