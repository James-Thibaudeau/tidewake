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
import { drawing } from './drawing.js';
import { NOISE } from '../sea-noise.js';

export const MIRROR = {
  thing: [0.6, 0.78],    // how much of a thing's colour the water takes: on open water, and on still water
  tint: 0.16,            // …once this much of it has gone to the water's own
  lean: 0.13,            // how much of a wave's slope bends what is mirrored
  dash: [0.0085, 4.6],   // a dash: how tall (radians, through the helm's lens), and how many times longer than tall, more or less
  gaps: [3, 16, 0.5],    // dashes thin and begin to be left out this many rows up, and at this many, this share of them are
  sky: [0.11, 0.3],      // how much of the sky the band far off takes, and a glint
  glint: [90, 0.6, 40],  // a glint's length across: pixels, and the least and the most in metres
  rough: [1.2, 5.0],     // waves this high (m) begin to leave dashes out, and leave the fewest
  far: [1200, 2400],     // things are no longer looked for this far off (m): the haze has them
  reach: 2400,           // how far a mirrored line of sight is followed (m)
  graze: 0.25,           // a line this far behind a thing's edge (m) has missed it
  edge: 0.09,            // the share of the picture's width and height over which what it shows fades to sky
  most: 1.1,             // (bloom starts at 1.2: look.js)
};
const mirrorUniforms = {
  ...skyUniforms,
  uMirror: { value: 1 },                        // 0: as Low has it (effects switched off)
  uMirrorSeen: { value: 0 },                    // 1: there is a copy of the scene to look in
  uMirrorProj: { value: new THREE.Matrix4() },  // the camera's, as this frame is drawn
  uBehind: { value: null },
  uBehindDepth: { value: null },
};

const takers = [];
let steps = -1; // how many looks along the line of sight (tiers.js, `march`). 0: the sky only; -1: no mirror at all, Low

/** For a setting that has the effect `mirror` (fx.js). `behind`: the pipeline's copy of the scene, if it takes one; `march`: how many looks to take in it. */
export function installMirror({ behind = null, march = 0 } = {}) {
  steps = behind ? march : 0;
  mirrorUniforms.uBehind.value = behind?.texture || null;
  mirrorUniforms.uBehindDepth.value = behind?.depthTexture || null;
  for (const m of takers) cutFor(m);
}

/** `material` (a ShaderMaterial with MIRROR_GLSL in it) mirrors, once a setting that does is known. */
export function takeMirror(material) {
  takers.push(material);
  cutFor(material);
  return material;
}
function cutFor(material) {
  if (steps < 0 || material.defines.LOW_Q) return; // (Low's sea has no table of noise to cut the strokes with, and stays as it is)
  Object.assign(material.uniforms, mirrorUniforms);
  material.defines = { ...material.defines, SEA_MIRROR: steps };
  material.needsUpdate = true;
}

/** Effects switched on or off as the game runs. */
export function setMirror(on) { mirrorUniforms.uMirror.value = on ? 1 : 0; }

/** Just before the sea is drawn by `camera`. */
export function aimMirror(camera) {
  mirrorUniforms.uMirrorSeen.value = steps > 0 && drawing.beforeSea ? 1 : 0;
  mirrorUniforms.uMirrorProj.value.copy(camera.projectionMatrix);
}

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export const MIRROR_GLSL = /* glsl */ `
#ifdef SEA_MIRROR
uniform samplerCube uSkyCube;
uniform float uSkyOn;
uniform float uMirror;
// Which way the water leans at p, on ripples one unit long: the slope of vnoise() (sea-noise.js), by one look at its table.
vec2 ripple(vec2 p) {
  vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f);
  vec4 h = texelFetch(uNoise, ivec2(i) & ${NOISE.cells - 1}, 0);
  float k = h.x - h.y - h.z + h.w;
  return d * vec2(h.y - h.x + k * u.y, h.z - h.x + k * u.x);
}
#if SEA_MIRROR > 0
uniform sampler2D uBehind;
uniform sampler2D uBehindDepth;
uniform mat4 uMirrorProj;
uniform float uMirrorSeen;
// How far ahead of the eye a depth is (both as they stand in the picture, -1 to 1).
float mirrorOff(float z) { return uMirrorProj[3][2] / (z + uMirrorProj[2][2]); }
// Follow the line from w along r (in the world) over the picture, where it is straight. xy: where in the picture it meets something
// (-1 to 1), z: how far ahead of the eye that is, a: how surely (0: it meets nothing).
vec4 mirrorSeen(vec3 w, vec3 r) {
  vec3 p = (viewMatrix * vec4(w, 1.0)).xyz, d = mat3(viewMatrix) * r;
  float len = ${f(MIRROR.reach)};
  if (d.z > 0.0) len = min(len, (-1.0 - p.z) / d.z); // (coming back past the eye)
  if (len <= 0.0) return vec4(0.0);
  vec4 a = uMirrorProj * vec4(p, 1.0), b = uMirrorProj * vec4(p + d * len, 1.0);
  vec3 q = a.xyz / a.w, along = b.xyz / b.w - q;
  // only as far as the picture goes
  vec2 to = vec2(along.x < 0.0 ? -1.0 : 1.0, along.y < 0.0 ? -1.0 : 1.0), rim = (1.0 - to * q.xy) / (abs(along.xy) + 1e-6);
  along *= min(1.0, min(rim.x, rim.y));
  float was = 0.0, offWas = mirrorOff(q.z);
  for (int i = 1; i <= SEA_MIRROR; i++) {
    float s = float(i) / float(SEA_MIRROR);
    s *= s; // (close together at first: a hull's reflection starts at its own waterline)
    vec3 c = q + along * s;
    float z = textureLod(uBehindDepth, c.xy * 0.5 + 0.5, 0.0).r * 2.0 - 1.0, off = mirrorOff(c.z);
    // behind something, and not so far behind that the line only passes at the back of it
    if (c.z > z && off - mirrorOff(z) < abs(off - offWas) + 1.5) {
      float lo = was, hi = s;
      for (int k = 0; k < 4; k++) {
        float m = (lo + hi) * 0.5;
        vec3 e = q + along * m;
        float there = textureLod(uBehindDepth, e.xy * 0.5 + 0.5, 0.0).r * 2.0 - 1.0;
        if (e.z > there) { hi = m; z = there; } else lo = m;
      }
      // (closed in on: a thing it meets is right there, and one it only passes behind is still in front of it by as much as before)
      float met = mirrorOff((q + along * hi).z);
      if (met - mirrorOff(z) > ${f(MIRROR.graze)} + met * 0.004 + abs(off - offWas) * 0.06) { was = s; offWas = off; continue; }
      vec2 at = (q + along * hi).xy, in_ = smoothstep(vec2(0.0), vec2(${f(MIRROR.edge * 2)}), 1.0 - abs(at));
      return vec4(at, met, in_.x * in_.y);
    }
    was = s; offWas = off;
  }
  return vec4(0.0);
}
// The dash that a mirrored line of sight r lies in: its one colour, and how much of it there is here. whole: 1 on a quiet sea; still: 1 on still water, where dashes are long and close.
vec4 mirrorDash(vec3 r, float whole, float still) {
  still = step(0.5, still); // (one grid or the other, never one stretched between them)
  // (as large on the screen through a longer lens, in steps, so a lens that eases never slides the grid; and a whole number of them
  // to a turn, or the grid would show a cut where it meets itself)
  vec2 size = vec2(${f(MIRROR.dash[0] * MIRROR.dash[1])} * (1.0 + still * 1.4), ${f(MIRROR.dash[0])}) * exp2(floor(log2(1.73 / uMirrorProj[1][1]) + 0.85));
  float round_ = floor(6.2831853 / size.x + 0.5), sway = floor(round_ * 0.3) * 6.2831853 / round_;
  size.x = 6.2831853 / round_;
  vec2 q = vec2(atan(r.x, r.z), r.y) / size; // (how far up it looks as its sine: near enough an angle down here)
  float row = floor(q.y), slip = hash12(vec2(row, 5.0));
  q.x += slip + sin(q.x * sway + row * 2.4) * 0.36; // (some long, some short)
  vec2 c = vec2(floor(q.x), row), in_ = (q - c) * 2.0 - 1.0;
  float h = hash12(vec2(mod(c.x, round_), row) + 31.0);
  float d = abs(in_.y) + pow(abs(in_.x), 5.0) * mix(0.8, 0.2, still);
  if (h < 1.0 - whole || d > 1.14) return vec4(0.0);
  // the line through its middle, from where that meets flat water
  vec2 mid = c + 0.5 - vec2(slip, 0.0);
  float x = mid.x;
  for (int k = 0; k < 3; k++) mid.x = x - sin(mid.x * sway + row * 2.4) * 0.36;
  mid *= size;
  vec3 way = vec3(vec2(sin(mid.x), cos(mid.x)) * sqrt(max(1.0 - mid.y * mid.y, 0.0)), mid.y).xzy;
  vec3 from = cameraPosition + vec3(way.x, -way.y, way.z) * (max(cameraPosition.y, 0.1) / way.y);
  vec4 seen = mirrorSeen(from, way);
  if (seen.a <= 0.0) return vec4(0.0);
  float up = max(mid.y - cameraPosition.y / max(seen.z, 1.0), 0.0) / size.y; // rows above its own waterline
  float gone = smoothstep(${f(MIRROR.gaps[0])}, ${f(MIRROR.gaps[1])}, up);
  if (h < gone * ${f(MIRROR.gaps[2])}) return vec4(0.0);
  // its shape: a stroke of a brush, drawn out to its ends; rows touch by the shore and thin further up
  float wide = mix(1.06, 0.5, smoothstep(2.0, 12.0, (up + h * 4.0) * (1.0 - still * 0.5) + (1.0 - whole) * 6.0));
  float here = smoothstep(wide + 0.08, wide - 0.12, d);
  // the brighter of two looks, so that ink is not what gives a dash its colour
  vec2 uv = seen.xy * 0.5 + 0.5;
  vec2 by = uv + vec2(4.0, 3.0) / vec2(textureSize(uBehind, 0));
  vec3 a = textureLod(uBehind, uv, 0.0).rgb, b = textureLod(uBehind, by, 0.0).rgb;
  bool other = dot(b, vec3(1.0)) > dot(a, vec3(1.0)) && abs(mirrorOff(textureLod(uBehindDepth, by, 0.0).r * 2.0 - 1.0) - seen.z) < 1.0 + seen.z * 0.05;
  return vec4(other ? b : a, here * seen.a);
}
#endif
// The water's colour with what it mirrors laid over it. F: Fresnel's share; sky: the horizon's colour; still: 1 on
// still water; high: how high the waves are here (m); px: metres of sea under this pixel; open: 0 over clear shallows, where no glint lies.
vec3 seaMirror(vec3 lit, vec3 w, vec3 n, vec3 v, float F, vec3 sky, float still, float high, float dist, float px, float open) {
  vec3 water = lit;
  lit = mix(lit, sky * 0.9, F * 0.24);
  if (uMirror < 0.5) return lit;
  float broken = smoothstep(${f(MIRROR.rough[0])}, ${f(MIRROR.rough[1])}, high) * (1.0 - still), lean = ${f(MIRROR.lean)};
  vec3 r = reflect(-v, normalize(vec3(n.x * lean, n.y, n.z * lean)));
  r.y = max(r.y, 0.004);
  // the sky: a band of it far off, and a few large glints where a slow ripple leans to the eye (two sizes, melting from one into the other as a pixel covers more)
  if (F > 0.06) {
    float size = clamp(px * ${f(MIRROR.glint[0])}, ${f(MIRROR.glint[1])}, ${f(MIRROR.glint[2])}), l = log2(size), i = floor(l), t = smoothstep(0.2, 0.8, l - i);
    vec2 q = w.xz * exp2(-i);
    vec2 a = ripple(q + vec2(uTime * 0.05, -uTime * 0.03) + 19.0), b = ripple(q * 0.5 - vec2(uTime * 0.02, uTime * 0.04) + 71.0);
    float glint = dot(mix(a, b, t) / sqrt(t * t + (1.0 - t) * (1.0 - t)), normalize(v.xz + 1e-5)), soft = clamp(px / size * 3.0, 0.02, 0.3);
    float band = smoothstep(0.42 - soft * 0.3, 0.42 + soft * 0.3, F + glint * 0.06) * ${f(MIRROR.sky[0])};
    float k = max(band, smoothstep(1.05 - soft, 1.05 + soft, glint + F * 0.3) * smoothstep(0.06, 0.16, F) * ${f(MIRROR.sky[1])} * (1.0 - broken) * open);
    if (k > 0.001) lit = mix(lit, (uSkyOn > 0.5 ? textureLod(uSkyCube, r, 2.0).rgb : sky) * 0.95, k);
  }
#if SEA_MIRROR > 0
  // …and what stands over the water, in flat dashes
  float near = 1.0 - smoothstep(${f(MIRROR.far[0])}, ${f(MIRROR.far[1])}, dist);
  float cover = mix(smoothstep(0.03, 0.12, F), 1.0, still) * near;
  if (uMirrorSeen > 0.5 && cover > 0.02) {
    vec4 dash = mirrorDash(normalize(r), 1.0 - broken * 0.6, still);
    if (dash.a > 0.0) {
      float bright = max(dash.r, max(dash.g, dash.b));
      vec3 c = mix(dash.rgb * min(1.0, ${f(MIRROR.most)} / max(bright, 1e-4)), water, ${f(MIRROR.tint)});
      lit = mix(lit, c, dash.a * cover * mix(${f(MIRROR.thing[0])}, ${f(MIRROR.thing[1])}, still));
    }
  }
#endif
  return lit;
}
#endif
`;
