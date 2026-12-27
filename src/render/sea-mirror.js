// What the sea mirrors (docs/rendering-plan.md, 25.8), drawn and not photographed. Three layers, each where the one before finds nothing:
//
//   the screen   the hull, the cliffs, a port's windows: found by following the mirrored line of sight through the copy of the
//                solid scene the pipeline takes just before the sea is drawn (`behind`, pipeline.js). High and Ultra
//   the sky      the live sky's cube (sky-light.js), where that line leaves the picture or meets nothing. Medium has only this
//   the horizon  one colour, as Low has it: this file compiles nothing in there
//
// How strongly is Fresnel's law: little where you look down into the water, most towards the horizon. How it stays drawn:
//   strokes   what is mirrored is cut into hard-edged strokes by ripples too small for the waves (waves.js) to have: how far
//             each leans to the eye. That lies flat across the view from wherever you look, as a real ripple's glint
//             does. They are about as many pixels long everywhere (the ripples are taken larger as a pixel covers more
//             sea). The more the water mirrors, the more of it they cover, so a reflection is whole far off and on
//             still water, and breaks into dashes near you and in a rough sea
//   bends     the waves' own slopes, held down, lean the line of sight, so an outline wobbles and never turns to noise
//   limits    what is mirrored is never brighter than MIRROR.most, so a mirrored lamp shines and doesn't bloom
//
// Foam, glitter and the shadows on the sea are laid over it by ocean.js, by their own rules.
import * as THREE from 'three';
import { skyUniforms } from './sky-light.js';
import { drawing } from './drawing.js';
import { NOISE } from '../sea-noise.js';

export const MIRROR = {
  sky: 0.34,             // the most of the sky's colour the water takes
  thing: [0.42, 0.74],   // …and of a thing's: on open water, and on still water
  lean: 0.34,            // how much of a wave's slope bends what is mirrored
  stroke: [14, 0.45, 48],// a stroke's length across: pixels, and the least and the most in metres
  cut: 0.45,             // how much of a stroke a ripple's lean makes
  rough: [1.2, 5.0],     // waves this high (m) begin to break a reflection up, and leave the least of it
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
// Follow the line from w along r (in the world) over the picture, where it is straight. xyz: what it meets; a: how surely.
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
      for (int k = 0; k < 5; k++) {
        float m = (lo + hi) * 0.5;
        vec3 e = q + along * m;
        float there = textureLod(uBehindDepth, e.xy * 0.5 + 0.5, 0.0).r * 2.0 - 1.0;
        if (e.z > there) { hi = m; z = there; } else lo = m;
      }
      // (closed in on: a thing it meets is right there, and one it only passes behind is still in front of it by as much as before)
      float met = mirrorOff((q + along * hi).z);
      if (met - mirrorOff(z) > ${f(MIRROR.graze)} + met * 0.004 + abs(off - offWas) * 0.06) { was = s; offWas = off; continue; }
      vec2 at = (q + along * hi).xy, in_ = smoothstep(vec2(0.0), vec2(${f(MIRROR.edge * 2)}), 1.0 - abs(at));
      return vec4(textureLod(uBehind, at * 0.5 + 0.5, 0.0).rgb, in_.x * in_.y);
    }
    was = s; offWas = off;
  }
  return vec4(0.0);
}
#endif
// The water's colour with what it mirrors laid over it. F: Fresnel's share; sky: the horizon's colour; still: 1 on
// still water; high: how high the waves are here (m); px: metres of sea under this pixel.
vec3 seaMirror(vec3 lit, vec3 w, vec3 n, vec3 v, float F, vec3 sky, float still, float high, float dist, float px) {
  if (uMirror < 0.5) return mix(lit, sky * 0.9, F * 0.24);
  float broken = smoothstep(${f(MIRROR.rough[0])}, ${f(MIRROR.rough[1])}, high) * (1.0 - still);
  // the ripples: two sizes of them, melting from one into the other as a pixel covers more
  float size = clamp(px * ${f(MIRROR.stroke[0])}, ${f(MIRROR.stroke[1])}, ${f(MIRROR.stroke[2])}), l = log2(size), i = floor(l), t = smoothstep(0.2, 0.8, l - i);
  vec2 q = w.xz * exp2(-i);
  vec2 a = ripple(q + vec2(uTime * 0.11, -uTime * 0.07) + 19.0), b = ripple(vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8) * 0.5 - vec2(uTime * 0.05, uTime * 0.09) + 71.0);
  b = vec2(b.x * 0.8 + b.y * 0.6, b.y * 0.8 - b.x * 0.6);
  vec2 lay = mix(a, b, t) / sqrt(t * t + (1.0 - t) * (1.0 - t));
  float stroke = 0.5 + dot(lay, normalize(v.xz + 1e-5)) * ${f(MIRROR.cut)};
  float soft = clamp(px / size * 2.0, 0.04, 0.5);
  // the sky, in three steps of strength
  float lean = ${f(MIRROR.lean)} * (1.0 - broken * 0.4);
  vec3 r = reflect(-v, normalize(vec3(n.x * lean + lay.x * 0.02, n.y, n.z * lean + lay.y * 0.02)));
  r.y = max(r.y, 0.03);
  vec3 up = uSkyOn > 0.5 ? textureLod(uSkyCube, r, 1.0 + broken * 2.0).rgb : sky;
  float g = sqrt(F) + (stroke - 0.5) * 0.3;
  float k = smoothstep(0.3 - soft * 0.3, 0.3 + soft * 0.3, g) * 0.2 + smoothstep(0.55 - soft * 0.3, 0.55 + soft * 0.3, g) * 0.35 + smoothstep(0.8 - soft * 0.3, 0.8 + soft * 0.3, g) * 0.45;
  lit = mix(lit, up * 0.95, k * ${f(MIRROR.sky)});
#if SEA_MIRROR > 0
  // …and what stands over the water, in strokes of its own
  float near = 1.0 - smoothstep(${f(MIRROR.far[0])}, ${f(MIRROR.far[1])}, dist);
  float cover = mix(smoothstep(0.005, 0.2, F), 1.0, still * 0.7) * mix(1.0, 0.45, broken) * near;
  if (uMirrorSeen > 0.5 && cover > 0.02) {
    float on = smoothstep(-soft, soft, stroke - (0.95 - cover * 0.9));
    if (on > 0.0) {
      vec4 seen = mirrorSeen(w, normalize(r));
      float bright = max(seen.r, max(seen.g, seen.b));
      lit = mix(lit, seen.rgb * min(1.0, ${f(MIRROR.most)} / max(bright, 1e-4)), on * seen.a * mix(${f(MIRROR.thing[0])}, ${f(MIRROR.thing[1])}, max(still, F * 0.6)));
    }
  }
#endif
  return lit;
}
#endif
`;
