// Tumbledown Key's surfaces as drawn: detail painted in the shader over the
// vertex colours (tumbledown-art.js), so the level has a texture at a
// walker's distance and not only flat colour.
//   the ground   by `aKind`, which the ground's geometry carries: sand (wind
//                ripples, a damp band and a tide line by the water, shells,
//                pebbles and specks), earth (beds, stones and roots), the
//                jungle floor (clumps, leaf litter, flecks of flowers) and the
//                gully's paving (flagstones with dark joints, cracks, moss)
//   the stone    the ruin's masonry: dressed blocks in staggered courses on
//                its faces, slabs on its tops, each a shade of its own, rain
//                streaks, lichen and moss. Only on stone-coloured parts, so
//                the moss, gold and dark parts merged with it stay plain
//   the water    the river's fall, unlit and moving: streaks of foam running
//                down it, ragged sides, rings of foam spreading on the pool
// The detail fades with distance before it can shimmer. To the renderer both the ground and the stone are of the surface
// `drawn` (render/surfaces.js): rough, wetted by the rain, and with no marks of its own over what is drawn here.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';
import { fogUniforms } from '../render/air.js';

const NOISE = /* glsl */ `
float tdHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tdNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tdHash(i), tdHash(i + vec2(1.0, 0.0)), u.x), mix(tdHash(i + vec2(0.0, 1.0)), tdHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

const SHAPES = /* glsl */ `
// a round dot in some of the cells of p (radius r of a cell, at most 0.5), its edge anti-aliased: 0..1
float tdDots(vec2 p, float density, float r) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 o = (vec2(tdHash(ci + 3.7), tdHash(ci + 9.1)) - 0.5) * (1.0 - 2.0 * r);
  float d = length(f - o), rr = r * (0.6 + 0.4 * tdHash(ci + 1.3)), fw = fwidth(d) + 1e-4;
  return step(tdHash(ci), density) * (1.0 - smoothstep(rr - fw, rr + fw, d));
}
// a short stroke at a random angle in some of the cells of p: 0..1
float tdStroke(vec2 p, float density, float len, float wid) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 q = f - (vec2(tdHash(ci + 3.7), tdHash(ci + 9.1)) - 0.5) * 0.4;
  float a = tdHash(ci + 5.3) * 3.14159;
  vec2 dir = vec2(cos(a), sin(a));
  float d = length(q - dir * clamp(dot(q, dir), -len, len)), fw = fwidth(d) + 1e-4;
  return step(tdHash(ci), density) * (1.0 - smoothstep(wid - fw, wid + fw, d));
}
// stones laid in rows: p in stones (x along the row, y the row). Returns (how near a joint: 1 on it, the stone's own number 0..1)
vec2 tdBond(vec2 p, float lineW) {
  float row = floor(p.y);
  p.x += tdHash(vec2(row, 7.0)) * 0.6 + mod(row, 2.0) * 0.5;
  vec2 ci = vec2(floor(p.x), row), f = fract(p);
  float d = min(min(f.x, 1.0 - f.x) * 1.0, min(f.y, 1.0 - f.y)), fw = fwidth(d) + 1e-4;
  return vec2(1.0 - smoothstep(lineW, lineW + fw * 1.5, d), tdHash(ci));
}
`;

const GROUND = /* glsl */ `
vec3 tdGround(vec3 c, vec3 wp, float kind, float dist) {
  float near = 1.0 - smoothstep(16.0, 55.0, dist), mid = 1.0 - smoothstep(60.0, 260.0, dist);
  vec2 p = wp.xz;
  float k = kind + (tdNoise(p * 0.8) - 0.5) * 0.5 + (tdNoise(p * 2.7) - 0.5) * 0.16;
  if (kind > 2.6) {
    // the gully's paving: flagstones, each a shade of its own, dark joints with moss in some, a crack here and there
    vec2 b = tdBond(p / vec2(1.7, 1.25), 0.035);
    vec3 col = c * (1.0 + (b.y - 0.5) * 0.2 * (0.4 + 0.6 * mid));
    col *= 1.0 - tdStroke(p * 0.9 + 3.0, 0.3, 0.42, 0.02) * 0.3 * near;
    col *= 1.0 - tdDots(p * 3.5, 0.3, 0.14) * 0.1 * near;
    float moss = b.x * step(0.5, tdNoise(p * 0.35 + 11.0));
    col = mix(col, col * 0.62, b.x * mid);
    return mix(col, vec3(0.2, 0.36, 0.13), moss * 0.6 * mid);
  }
  if (k > 1.5) {
    // the jungle floor: clumps, darker under the trees, leaf litter and flecks of flowers
    float clump = tdNoise(p * 0.5) * 0.6 + tdNoise(p * 1.4 + 4.0) * 0.4;
    float t = mix(1.0, clump > 0.6 ? 1.12 : (clump < 0.4 ? 0.8 : 1.0), 0.4 + 0.6 * mid);
    t *= 1.0 - step(0.56, tdNoise(p * 0.13 + 2.0)) * 0.1;
    t *= 1.0 - max(tdDots(p * 2.2, 0.5, 0.3), tdDots(p * 2.2 + 7.7, 0.3, 0.22)) * 0.26 * near;
    t *= 1.0 + tdStroke(p * 1.6 + 5.0, 0.35, 0.16, 0.035) * 0.16 * near;
    vec3 col = c * t;
    col = mix(col, vec3(0.5, 0.36, 0.15), max(tdStroke(p * 2.1, 0.3, 0.14, 0.05), tdStroke(p * 2.1 + 13.0, 0.22, 0.12, 0.045)) * 0.7 * near);
    col = mix(col, vec3(0.95, 0.85, 0.3), tdDots(p * 3.1 + 5.1, 0.07, 0.14) * 0.8 * near);
    return mix(col, vec3(0.93, 0.5, 0.6), tdDots(p * 2.9 + 9.7, 0.04, 0.13) * 0.8 * near);
  }
  if (k > 0.5) {
    // bare earth: level beds, stones in it, roots across it
    float bed = wp.y * 1.6 + tdNoise(p * 0.25) * 1.6;
    float tone = mod(floor(bed), 3.0);
    float t = mix(1.0, tone < 0.5 ? 0.86 : (tone < 1.5 ? 1.07 : 0.97), 0.5 + 0.5 * mid);
    t *= 1.0 + tdDots(p * 2.4, 0.3, 0.2) * 0.2 * near;
    t *= 1.0 - tdDots(p * 3.6 + 2.0, 0.3, 0.14) * 0.18 * near;
    t *= 1.0 - tdStroke(vec2(p.x + p.y, wp.y * 1.5) * 0.8, 0.4, 0.4, 0.03) * 0.3 * near;
    return c * t;
  }
  // sand: drifts of tone, wind ripples, a damp band and a tide line by the water, shells, pebbles and specks
  float t = 0.97 + (tdNoise(p * 0.06) - 0.5) * 0.3 + (tdNoise(p * 0.31 + 5.0) - 0.5) * 0.16;
  float rip = sin(dot(p, vec2(0.8, 0.55)) * 2.4 + tdNoise(p * 0.22) * 7.0);
  t *= 1.0 + (step(0.6, rip) * 0.07 - smoothstep(-0.45, -0.75, rip) * 0.2) * mid;
  t *= 1.0 - tdDots(p * 4.3, 0.45, 0.13) * 0.4 * near;
  t *= 1.0 - tdDots(p * 0.9 + 4.0, 0.3, 0.34) * 0.08 * mid;
  t *= 1.0 - tdStroke(p * 1.3 + 8.0, 0.14, 0.2, 0.02) * 0.2 * near;
  vec3 col = c * t;
  float line = 0.62 + tdNoise(p * 0.2) * 0.3 + tdNoise(p * 1.1) * 0.06;
  float damp = 1.0 - smoothstep(line - 0.06, line + 0.02, wp.y);
  col = mix(col, col * vec3(0.76, 0.73, 0.66), damp);
  // (the tide line: a ragged thread of weed and bits, just above the damp sand)
  col = mix(col, vec3(0.36, 0.3, 0.2), (1.0 - smoothstep(0.0, 0.05, abs(wp.y - line - 0.07))) * step(0.42, tdNoise(p * 1.7)) * 0.55 * mid);
  col = mix(col, vec3(1.0, 0.97, 0.9), tdDots(p * 2.6 + 1.7, 0.09, 0.13) * 0.9 * near);
  col = mix(col, vec3(0.95, 0.66, 0.6), tdDots(p * 2.1 + 6.3, 0.05, 0.11) * 0.85 * near);
  return mix(col, vec3(0.5, 0.48, 0.45), tdDots(p * 1.7 + 3.1, 0.07, 0.16) * 0.8 * near);
}
`;

const STONE = /* glsl */ `
vec3 tdStone(vec3 c, vec3 wp, vec3 n, float dist) {
  // (only stone: grey enough and not dark, so moss, gold, bark and shadowed doorways keep their colour)
  float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b));
  if (hi < 0.1 || (hi - lo) / hi > 0.5) return c;
  float near = 1.0 - smoothstep(14.0, 50.0, dist), mid = 1.0 - smoothstep(70.0, 240.0, dist);
  vec2 p = wp.xz;
  if (abs(n.y) > 0.7) {
    // a top: slabs, worn, with lichen and stains, moss in some joints
    vec2 b = tdBond(p / vec2(1.9, 1.5), 0.03);
    vec3 col = c * (1.0 + (b.y - 0.5) * 0.16 * (0.4 + 0.6 * mid));
    col *= 1.0 - step(0.6, tdNoise(p * 0.3 + 3.0)) * 0.08;
    col *= 1.0 - tdStroke(p * 0.8 + 3.0, 0.25, 0.4, 0.02) * 0.28 * near;
    col = mix(col, col * 0.66, b.x * mid);
    col = mix(col, vec3(0.24, 0.4, 0.16), b.x * step(0.55, tdNoise(p * 0.4 + 6.0)) * 0.55 * mid);
    col = mix(col, vec3(0.8, 0.8, 0.68), tdDots(p * 1.6 + 2.0, 0.12, 0.3) * 0.3 * near);
    // moss in patches with ragged edges, a darker rim to each
    float m = tdNoise(p * 0.2 + 4.0) * 0.62 + tdNoise(p * 0.9 + 1.0) * 0.28 + tdNoise(p * 3.3) * 0.1;
    col = mix(col, vec3(0.2, 0.36, 0.14), smoothstep(0.625, 0.64, m) * 0.8);
    return mix(col, vec3(0.22, 0.38, 0.15) * (1.0 + (tdNoise(p * 2.0) - 0.5) * 0.35), smoothstep(0.65, 0.665, m) * 0.9);
  }
  // a face: (along it, up it) in dressed blocks, rain streaks down it, moss where it stays wet
  vec2 h = normalize(n.xz + vec2(1e-4, 0.0)), q = vec2(dot(p, vec2(-h.y, h.x)), wp.y);
  vec2 b = tdBond(q / vec2(1.3, 0.62), 0.045);
  vec3 col = c * (1.0 + (b.y - 0.5) * 0.24 * (0.4 + 0.6 * mid));
  col *= 1.0 - smoothstep(0.56, 0.8, tdNoise(vec2(q.x * 1.5, q.y * 0.1))) * 0.2;
  col *= 1.0 - tdDots(q * 3.0, 0.3, 0.14) * 0.12 * near;
  col *= 1.0 - tdStroke(q * 1.1 + 4.0, 0.12, 0.3, 0.02) * 0.3 * near;
  col = mix(col, col * 0.62, b.x * mid);
  float moss = smoothstep(0.6, 0.7, tdNoise(q * vec2(0.3, 0.45) + 9.0) * 0.75 + tdNoise(q * 1.9) * 0.25);
  return mix(col, vec3(0.26, 0.42, 0.17), moss * 0.5 * (0.5 + 0.5 * mid));
}
`;

function patched(key, detail, call, side) {
  return toonMaterial({ vertexColors: true, gradientMap: toonGradient(), side }, { rim: false, cacheKey: key, onBeforeCompile: (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind;\nvarying float vTdKind;\nvarying vec3 vTdPos;\nvarying vec3 vTdNrm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTdKind = aKind;\nvTdPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTdNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTdKind;\nvarying vec3 vTdPos;\nvarying vec3 vTdNrm;\n' + NOISE + SHAPES + detail)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + call);
  } });
}

/** Ground kinds, as the ground's geometry numbers them (`aKind`). */
export const KIND = { sand: 0, earth: 1, jungle: 2, floor: 3 };

/** The ground's material: needs `aKind` on the geometry. */
export function tumbleGroundMaterial() {
  return patched('tidewake-tumble-ground', GROUND, 'diffuseColor.rgb = tdGround(diffuseColor.rgb, vTdPos, vTdKind, length(cameraPosition - vTdPos));', THREE.FrontSide);
}

/** The ruin's material: the props' toon material with masonry drawn on what is stone-coloured. */
export function tumbleStoneMaterial() {
  return patched('tidewake-tumble-stone', STONE, 'diffuseColor.rgb = tdStone(diffuseColor.rgb, vTdPos, normalize(vTdNrm), length(cameraPosition - vTdPos));', THREE.FrontSide);
}

const WATER_VERT = /* glsl */ `
attribute float aFoam;
varying vec2 vUv;
varying float vFoam;
#include <common>
#include <fog_pars_vertex>
void main() {
  vUv = uv; vFoam = aFoam;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;
const WATER_FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying float vFoam;
#include <common>
#include <fog_pars_fragment>
${NOISE}
void main() {
  vec3 col;
  if (vFoam < -0.5) {
    // the pool: rings of foam spreading from where the fall lands, breaking up as they go (uv: metres from there)
    float r = length(vUv), a = atan(vUv.y, vUv.x);
    float ring = sin(r * 3.4 - uTime * 3.0 + tdNoise(vec2(a * 2.0, r)) * 2.5);
    float churn = 1.0 - smoothstep(0.6, 1.7, r + tdNoise(vUv * 2.0 + uTime * 0.7) * 0.7);
    float foam = max(churn, step(0.55 + r * 0.09, ring) * step(tdNoise(vec2(a * 3.0 + r, r * 1.5 - uTime * 0.5)), 0.72 - r * 0.07));
    if (foam < 0.5) discard;
    col = churn > 0.5 ? vec3(1.0) : vec3(0.88, 0.96, 0.99);
  } else {
    // the fall: (across it -1..1, metres down it). Streaks of foam run down, faster ones over slower; the sides are ragged
    float edge = abs(vUv.x);
    if (edge > 0.82 + 0.18 * tdNoise(vec2(vUv.y * 1.4 - uTime * 3.2, sign(vUv.x) * 7.0))) discard;
    float s = tdNoise(vec2(vUv.x * 4.5, vUv.y * 0.42 - uTime * 2.2)) * 0.6 + tdNoise(vec2(vUv.x * 11.0 + 3.0, vUv.y * 0.9 - uTime * 3.6)) * 0.4;
    s += smoothstep(0.5, 1.0, edge) * 0.22 + vFoam * vFoam * 0.55;
    col = s > 0.74 ? vec3(1.0) : (s > 0.56 ? vec3(0.84, 0.95, 0.99) : (s > 0.4 ? vec3(0.62, 0.86, 0.95) : vec3(0.42, 0.74, 0.9)));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

/** The fall's material: { material, uniforms } (set uniforms.uTime each frame). Geometry: `uv`, and `aFoam` (0 at the lip to 1 at the foot; -1 for the pool). */
export function tumbleWaterMaterial() {
  const uniforms = { ...fogUniforms(), uTime: { value: 0 } };
  const material = new THREE.ShaderMaterial({ vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, uniforms, fog: true, side: THREE.DoubleSide });
  return { material, uniforms };
}
