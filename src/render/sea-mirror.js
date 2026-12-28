// What the sea mirrors (docs/rendering-plan.md, 25.8). Laid over the sea as it always was, which shows wherever these leave off:
//
//   the sky      a thin band of the live sky's cube (sky-light.js), far off. Medium has only this
//   the scene    the ship, the cliffs, a port and its lights: looked up in a small picture of them as seen from under the
//                water, drawn before each frame (sea-picture.js). High and Ultra
// Low compiles none of it.
//
// Painted, not mirrored: a copy of every window and roof edge reads as a photograph inside a drawing. So:
//   dashes    the picture is cut into low rows, each taking nearly one line of it, pushed to a side of its own, bowed, and drawn out
//             thin at its ends. They are as tall on the screen wherever they are
//   gaps      each dash is thinner in places of its own, more so in a rough sea and least on still water
//   limits    what is mirrored is never brighter than MIRROR.most, so a mirrored lamp shines and doesn't bloom
// How strongly is Fresnel's law: little where you look down into the water, most towards the horizon.
//
// Nothing blinks: a dash hangs on what it mirrors, and its place, colour and thickness change only by degrees as the camera, the sea and the
// clock move. No choice is made for a whole dash at once, and nothing depends on what is on the screen. Keep it so (the first two tries didn't).
// Three things made the third flicker (25.8b): the rows kept their places in the world, and as the camera went round the ship they raced through her
// reflection (they are hers now, round her: HERS); the picture was blurred by its smaller sizes, whose pixels stand on a grid, so a window's light swelled and
// sank as it crossed them (sea-picture.js blurs it now); and far off, where a whole wave is thinner on the screen than a row, its slope threw the
// dashes several rows up and down (`lean`: they lean there no more).
//
// Foam, glitter and the shadows on the sea are laid over it by ocean.js, by their own rules.
import * as THREE from 'three';
import { skyUniforms } from './sky-light.js';

export const MIRROR = {
  thing: [0.62, 0.78],   // how much of a thing's colour the water takes: on open water, and on still water
  tint: 0.16,            // …once this much of it has gone to the water's own
  lean: [0.08, 400],     // how much of a wave's slope bends what is mirrored (every wave that passes throws the rows up and down by it: more, and they race), and from where on less and less of it: by how many metres of sea there are to a radian of the view (about 60 m off from the usual camera)
  row: 0.0085,           // how tall a row of dashes is (radians)
  level: 0.4,            // how far a row is from taking all its colour at one height (1: it doesn't at all). Less, and rows change colour one by one as you look up and down
  bend: [0.3, 34, 0.25], // rows aren't ruled lines: how far they bow (rows), how many bows to a turn, and how fast they pass
  slide: [0.007, 61, 0.5], // each row is shifted to a side of its own: how far (radians), waves to a turn, and how fast
  gaps: [0.42, 97, 0.35], // where dashes thin: how much, how many times to a turn, and how fast that passes
  blur: [2.6, 1.15, 3.5], // how soft a thing is mirrored (pixels of the picture, one deviation): its colour along a row and across it, and the ends of a dash
  sky: 0.11,             // how much of the sky the band far off takes…
  skyLean: 0.13,         // …and how much of a wave's slope bends that
  rough: [1.2, 5.0],     // waves this high (m) begin to thin the dashes, and thin them most
  far: [1000, 1500],     // things fade from water this far off (m): the haze has them
  most: 1.1,             // (bloom starts at 1.2: look.js)
};
export const mirrorUniforms = {
  ...skyUniforms,
  uMirror: { value: 1 },                        // 0: as Low has it (effects switched off)
  uMirrorSeen: { value: 0 },                    // 1: uMirrored is of the view being drawn (sea-picture.js)
  uMirrored: { value: null },                   // what stands over the water, seen from under it, softened: its colour, and how much of a pixel has anything in it…
  uMirrorEnds: { value: null },                 // …and that alone, softer: where a dash ends
  uMirrorView: { value: new THREE.Matrix4() },  // the world to that picture…
  uMirrorEye: { value: new THREE.Vector3() },   // …and where it was seen from
  uMirrorShip: { value: new THREE.Vector4() },  // your ship from there: which way (radians), how much steeper than RISE her waterline is seen, how far off, and how wide to each side (m; far below 0: she isn't there)
};

// The rows of your ship's reflection are hers: the camera goes round her, so rows that kept their places in the world would race through her as you look round
// or up. Only hers: behind her and beside her the land keeps its own, or those would race through it.
export const HERS = {
  rise: 0.28,          // how steeply her waterline is seen from the usual camera (a slope): her rows are as tall as the world's there
  wide: [3.5, 4.5],    // how far she reaches to each side, end on, and how much further broadside on (m)…
  tall: 20,            // …how high…
  fade: [4, 2.5],      // …and in how many metres past her side, and under her waterline, the rows become the world's again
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
uniform sampler2D uMirrorEnds;
uniform mat4 uMirrorView;
uniform vec3 uMirrorEye;
uniform float uMirrorSeen;
uniform vec4 uMirrorShip;
// The dashes that lie the way of a mirrored line of sight (way: which way round it goes, in radians, and how steeply it climbs): their colour, and how much of it
// there is here. from: whose rows they are, by the way that is 0, 0 to them (0, 0 itself: the world's). soft: a pixel, in rows. whole: 1 on a quiet sea; still: 1 on still water.
// Everything in it moves by degrees with way and with time: nothing is picked for a whole dash at once, or it would blink as you look round.
vec4 mirrorDash(vec2 way, vec2 from, float soft, float whole, float still) {
  float round_ = way.x - from.x, rise = way.y - from.y;
  float high = rise * inversesqrt(1.0 + rise * rise) / ${f(MIRROR.row)} + sin(round_ * ${f(MIRROR.bend[1])} + uTime * ${f(MIRROR.bend[2])}) * ${f(MIRROR.bend[0])};
  float row = floor(high), own = hash12(vec2(row, 5.0)) * 6.2831853, y = abs(high - row - 0.5) * 2.0;
  // nearly one line of the picture for the whole row, from a side of its own
  float to = way.x + sin(round_ * ${f(MIRROR.slide[1])} + own * 3.0 + uTime * ${f(MIRROR.slide[2])}) * ${f(MIRROR.slide[0])} * (1.0 - still * 0.6), up = (row + mix(0.5, high - row, ${f(MIRROR.level)})) * ${f(MIRROR.row)};
  up = max(up * inversesqrt(max(1.0 - up * up, 1e-3)) + from.y, 0.002);
  vec4 at = uMirrorView * vec4(uMirrorEye + vec3(sin(to), up, cos(to)), 1.0);
  vec2 uv = at.xy / at.w * 0.5 + 0.5;
  vec4 c = textureLod(uMirrored, uv, 0.0);
  if (c.a < 0.02) return vec4(0.0);
  // how thick the dash is here: drawn out thin where the thing ends, and thinner in places of its own
  float full = min(c.a, smoothstep(0.05, 0.75, textureLod(uMirrorEnds, uv, 0.0).r));
  float thin = (0.5 + 0.5 * sin(round_ * ${f(MIRROR.gaps[1])} + own * 7.0 - uTime * ${f(MIRROR.gaps[2])})) * mix(${f(MIRROR.gaps[0])}, 0.25, still);
  float wide = smoothstep(0.1, 0.8, full) * (1.12 - thin) * mix(0.45, 1.0, whole);
  return vec4(c.rgb / c.a, smoothstep(wide + soft, wide - soft, y) * smoothstep(0.0, 0.12, wide));
}
// How much of what lies that way is your ship (1), and how much is behind her or beside her (0).
float mirrorShip(vec2 way) {
  float side = way.x - uMirrorShip.x;
  side = abs(side - 6.2831853 * floor(side / 6.2831853 + 0.5)) * uMirrorShip.z;
  float up = (way.y - uMirrorShip.y - ${f(HERS.rise)}) * uMirrorShip.z;
  return (1.0 - smoothstep(uMirrorShip.w, uMirrorShip.w + ${f(HERS.fade[0])}, side)) * smoothstep(${f(-HERS.fade[1])}, 0.0, up) * (1.0 - smoothstep(${f(HERS.tall)}, ${f(HERS.tall * 1.3)}, up));
}
#endif
// The water's colour with what it mirrors laid over it. F: Fresnel's share; sky: the horizon's colour; still: 1 on
// still water; high: how high the waves are here (m); px: metres of sea under this pixel.
vec3 seaMirror(vec3 lit, vec3 w, vec3 n, vec3 v, float F, vec3 sky, float still, float high, float dist, float px) {
  vec3 water = lit;
  lit = mix(lit, sky * 0.9, F * 0.24);
  if (uMirror < 0.5) return lit;
  float broken = smoothstep(${f(MIRROR.rough[0])}, ${f(MIRROR.rough[1])}, high) * (1.0 - still);
  float bends = 1.0 - broken * 0.85; // (over a big wave rows would close into rings, like the grain of a plank)
  // the sky: a band of it far off, with an uneven edge that lies on the water and drifts with it (never by the way you look, or it would come and go as you look round)
  if (F > 0.2) {
    float lean = ${f(MIRROR.skyLean)} * bends;
    vec3 r = reflect(-v, normalize(vec3(n.x * lean, n.y, n.z * lean)));
    r.y = max(r.y, 0.004);
    float edge = vnoise(w.xz * 0.07 + vec2(uTime * 0.03, -uTime * 0.02) + 19.0) - 0.5, soft = clamp(px * 0.03, 0.004, 0.1);
    float band = smoothstep(0.42 - soft, 0.42 + soft, F + edge * 0.12) * ${f(MIRROR.sky)};
    if (band > 0.001) lit = mix(lit, (uSkyOn > 0.5 ? textureLod(uSkyCube, r, 2.0).rgb : sky) * 0.95, band);
  }
#if SEA_MIRROR > 0
  // …and what stands over the water, in flat dashes
  if (uMirrorSeen > 0.5) {
    float off = dist / (max(v.y, 0.01) * ${f(MIRROR.lean[1])}), lean = ${f(MIRROR.lean[0])} * bends / (1.0 + off * off);
    vec3 r = reflect(-v, normalize(vec3(n.x * lean, n.y, n.z * lean)));
    r.y = max(r.y, 0.004);
    float soft = clamp(fwidth(r.y) * ${f(1.5 / MIRROR.row)}, 0.04, 0.5); // (asked before anything is left out: four pixels work it out together)
    float cover = mix(smoothstep(0.03, 0.12, F), 1.0, still) * (1.0 - smoothstep(${f(MIRROR.far[0])}, ${f(MIRROR.far[1])}, dist));
    if (cover > 0.002) {
      vec2 way = vec2(atan(r.x, r.z), r.y / max(length(r.xz), 1e-3));
      float hers = mirrorShip(way), whole = 1.0 - broken * 0.6;
      vec4 dash = hers < 1.0 ? mirrorDash(way, vec2(0.0), soft, whole, still) : vec4(0.0);
      if (hers > 0.0) { // (where they meet, one lot of rows thins out as the other comes)
        vec4 ship = mirrorDash(way, uMirrorShip.xy, soft, whole, still);
        float a = mix(dash.a, ship.a, hers);
        dash = vec4(mix(dash.rgb * dash.a, ship.rgb * ship.a, hers) / max(a, 1e-4), a);
      }
      if (dash.a > 0.0) {
        float bright = max(dash.r, max(dash.g, dash.b));
        vec3 c = mix(dash.rgb * min(1.0, ${f(MIRROR.most)} / max(bright, 1e-4)), water, ${f(MIRROR.tint)});
        lit = mix(lit, c, dash.a * cover * (1.0 - broken * 0.55) * mix(${f(MIRROR.thing[0])}, ${f(MIRROR.thing[1])}, still));
      }
    }
  }
#endif
  return lit;
}
#endif
`;
