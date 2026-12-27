// What the sea mirrors (docs/rendering-plan.md, 25.8). Laid over the sea as it always was, which shows wherever these leave off:
//
//   the sky      the live sky's cube (sky-light.js): a thin band far off and a few large glints. Medium has only this
//   the screen   the hull, the cliffs, a port's windows: found by following the mirrored line of sight through the copy of the
//                solid scene the pipeline takes just before the sea is drawn (`behind`, pipeline.js). High and Ultra
// Low compiles none of it.
//
// Painted, not mirrored: a copy of every window and roof edge reads as a photograph inside a drawing. So:
//   dashes    the mirrored line of sight is snapped to a grid of long low cells before it is followed, so all of a cell meets the same
//             thing and is one flat colour with clean round ends. The grid is laid on the directions of the world round the
//             eye: it stays put as the camera turns, and a dash is as large on the screen wherever it is
//   gaps      whole by the shore, dashes left out and thinner the higher the thing (the nearer to you its reflection lies), and in a rough sea
//   the sky   the horizon's one colour, as Low has it, a band of the sky far off, and a few large glints. The rest is left calm
//   limits    what is mirrored is never brighter than MIRROR.most, so a mirrored lamp shines and doesn't bloom
// How strongly is Fresnel's law: little where you look down into the water, most towards the horizon.
//
// Foam, glitter and the shadows on the sea are laid over it by ocean.js, by their own rules.
import * as THREE from 'three';
import { skyUniforms } from './sky-light.js';

export const MIRROR = {
  thing: [0.62, 0.78],   // how much of a thing's colour the water takes: on open water, and on still water
  tint: 0.16,            // …once this much of it has gone to the water's own
  lean: 0.13,            // how much of a wave's slope bends what is mirrored
  row: 0.0085,           // how tall a row of dashes is (radians)
  level: 0.4,            // how far a row is from taking all its colour at one height (1: it doesn't at all). Less, and rows change colour one by one as you look up and down
  bend: [0.3, 34, 0.25], // rows aren't ruled lines: how far they bow (rows), how many bows to a turn, and how fast they pass
  slide: [0.007, 61, 0.5], // each row is shifted to a side of its own: how far (radians), waves to a turn, and how fast
  gaps: [0.42, 97, 0.35], // where dashes thin: how much, how many times to a turn, and how fast that passes
  blur: [1.6, 3.2],      // how soft a thing is mirrored, in halvings of the picture: its colour, and the ends of a dash
  sky: 0.11,             // how much of the sky the band far off takes
  rough: [1.2, 5.0],     // waves this high (m) begin to thin the dashes, and thin them most
  far: [1000, 1500],     // things fade from water this far off (m): the haze has them
  most: 1.1,             // (bloom starts at 1.2: look.js)
};
export const mirrorUniforms = {
  ...skyUniforms,
  uMirror: { value: 1 },                        // 0: as Low has it (effects switched off)
  uMirrorSeen: { value: 0 },                    // 1: uMirrored is of the view being drawn (sea-picture.js)
  uMirrored: { value: null },                   // what stands over the water, seen from under it
  uMirrorView: { value: new THREE.Matrix4() },  // the world to that picture…
  uMirrorEye: { value: new THREE.Vector3() },   // …and where it was seen from
};

const takers = [];
let kind = -1; // 1: the sky and what stands over the water; 0: the sky only; -1: no mirror at all, Low

/** For a setting that has the effect `mirror` (fx.js). `things`: there is a picture of what stands over the water (sea-picture.js). */
export function installMirror(things) {
  kind = things ? 1 : 0;
  for (const m of takers) cutFor(m);
}

/** `material` (a ShaderMaterial with MIRROR_GLSL in it) mirrors, once a setting that does is known. */
export function takeMirror(material) {
  takers.push(material);
  cutFor(material);
  return material;
}
function cutFor(material) {
  if (kind < 0 || material.defines.LOW_Q) return; // (Low's sea has no table of noise to cut the strokes with, and stays as it is)
  Object.assign(material.uniforms, mirrorUniforms);
  material.defines = { ...material.defines, SEA_MIRROR: kind };
  material.needsUpdate = true;
}

/** Effects switched on or off as the game runs. */
export function setMirror(on) { mirrorUniforms.uMirror.value = on ? 1 : 0; }

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export const MIRROR_GLSL = /* glsl */ `
#ifdef SEA_MIRROR
uniform samplerCube uSkyCube;
uniform float uSkyOn;
uniform float uMirror;
#if SEA_MIRROR > 0
uniform sampler2D uMirrored;
uniform mat4 uMirrorView;
uniform vec3 uMirrorEye;
uniform float uMirrorSeen;
// The dashes that lie the way of a mirrored line of sight r: their colour, and how much of it there is here. whole: 1 on a quiet sea; still: 1 on still water.
// Everything in it moves by degrees with r and with time: nothing is picked for a whole dash at once, or it would blink as you look round.
vec4 mirrorDash(vec3 r, float whole, float still) {
  float round_ = atan(r.x, r.z);
  float high = r.y / ${f(MIRROR.row)} + sin(round_ * ${f(MIRROR.bend[1])} + uTime * ${f(MIRROR.bend[2])}) * ${f(MIRROR.bend[0])};
  float row = floor(high), own = hash12(vec2(row, 5.0)) * 6.2831853, y = abs(high - row - 0.5) * 2.0;
  // nearly one line of the picture for the whole row, from a side of its own
  float to = round_ + sin(round_ * ${f(MIRROR.slide[1])} + own * 3.0 + uTime * ${f(MIRROR.slide[2])}) * ${f(MIRROR.slide[0])} * (1.0 - still * 0.6), up = (row + mix(0.5, high - row, ${f(MIRROR.level)})) * ${f(MIRROR.row)};
  up = max(up, 0.002);
  vec4 at = uMirrorView * vec4(uMirrorEye + vec3(vec2(sin(to), cos(to)) * sqrt(max(1.0 - up * up, 0.0)), up).xzy, 1.0);
  vec2 uv = at.xy / at.w * 0.5 + 0.5;
  // (blurred twice as far along the row as across it)
  vec2 by = vec2(exp2(${f(MIRROR.blur[0])}) / float(textureSize(uMirrored, 0).x), 0.0);
  vec4 c = (textureLod(uMirrored, uv - by, ${f(MIRROR.blur[0])}) + textureLod(uMirrored, uv + by, ${f(MIRROR.blur[0])})) * 0.5;
  if (c.a < 0.02) return vec4(0.0);
  // how thick the dash is here: drawn out thin where the thing ends, and thinner in places of its own
  float full = min(c.a, smoothstep(0.05, 0.75, textureLod(uMirrored, uv, ${f(MIRROR.blur[1])}).a));
  float thin = (0.5 + 0.5 * sin(round_ * ${f(MIRROR.gaps[1])} + own * 7.0 - uTime * ${f(MIRROR.gaps[2])})) * mix(${f(MIRROR.gaps[0])}, 0.25, still);
  float wide = smoothstep(0.1, 0.8, full) * (1.12 - thin) * mix(0.45, 1.0, whole), soft = clamp(fwidth(high) * 1.5, 0.04, 0.5);
  return vec4(c.rgb / c.a, smoothstep(wide + soft, wide - soft, y) * smoothstep(0.0, 0.12, wide));
}
#endif
// The water's colour with what it mirrors laid over it. F: Fresnel's share; sky: the horizon's colour; still: 1 on
// still water; high: how high the waves are here (m); px: metres of sea under this pixel.
vec3 seaMirror(vec3 lit, vec3 w, vec3 n, vec3 v, float F, vec3 sky, float still, float high, float dist, float px) {
  vec3 water = lit;
  lit = mix(lit, sky * 0.9, F * 0.24);
  if (uMirror < 0.5) return lit;
  float broken = smoothstep(${f(MIRROR.rough[0])}, ${f(MIRROR.rough[1])}, high) * (1.0 - still);
  float lean = ${f(MIRROR.lean)} * (1.0 - broken * 0.85); // (over a big wave rows would close into rings, like the grain of a plank)
  vec3 r = reflect(-v, normalize(vec3(n.x * lean, n.y, n.z * lean)));
  r.y = max(r.y, 0.004);
  // the sky: a band of it far off, with an uneven edge that lies on the water and drifts with it (never by the way you look, or it would come and go as you look round)
  if (F > 0.2) {
    float edge = vnoise(w.xz * 0.07 + vec2(uTime * 0.03, -uTime * 0.02) + 19.0) - 0.5, soft = clamp(px * 0.03, 0.004, 0.1);
    float band = smoothstep(0.42 - soft, 0.42 + soft, F + edge * 0.12) * ${f(MIRROR.sky)};
    if (band > 0.001) lit = mix(lit, (uSkyOn > 0.5 ? textureLod(uSkyCube, r, 2.0).rgb : sky) * 0.95, band);
  }
#if SEA_MIRROR > 0
  // …and what stands over the water, in flat dashes
  float near = 1.0 - smoothstep(${f(MIRROR.far[0])}, ${f(MIRROR.far[1])}, dist);
  float cover = mix(smoothstep(0.03, 0.12, F), 1.0, still) * near;
  if (uMirrorSeen > 0.5) { // (dashes ask fwidth, so all of a view works them out alike)
    vec4 dash = mirrorDash(normalize(r), 1.0 - broken * 0.6, still);
    if (dash.a > 0.0) {
      float bright = max(dash.r, max(dash.g, dash.b));
      vec3 c = mix(dash.rgb * min(1.0, ${f(MIRROR.most)} / max(bright, 1e-4)), water, ${f(MIRROR.tint)});
      lit = mix(lit, c, dash.a * cover * (1.0 - broken * 0.55) * mix(${f(MIRROR.thing[0])}, ${f(MIRROR.thing[1])}, still));
    }
  }
#endif
  return lit;
}
#endif
`;
