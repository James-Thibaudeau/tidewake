// The ridge walk's ground as drawn (docs/feature-plan.md, "Ridge 4"): the
// toon material for its terrain and its tunnels' liners, with detail painted
// over the vertex colours (groundColour in ridge-art.js) in the shader, so the
// hillside has a texture at a walker's distance and not only colours that
// blend from one metre and a half to the next.
//   turf     heather in clumps and tufts, blades of grass, flecks of broom and
//            pale lichen, and bare red earth showing where it gets steep
//   rock     the old ash in level beds with dark lines between them, cracks
//            running down it, and scree: drawn on the face (across it and up
//            it), so a cliff is not the ground's pattern stretched down it
//   between  a ragged edge, not a blend: turf gives way to rock in patches
//   sand     the beach under the cloud: ripples and speckles
// Which is which comes from the ground itself (how steep it is, and the beach
// by where it lies), so the liners need nothing extra. The detail fades with
// distance before it can shimmer. To the renderer all of it is of the surface
// `drawn` (render/surfaces.js): rough, wetted by the rain, no marks of its own.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';

const GLSL = /* glsl */ `
uniform vec2 uRgBeach;   // the beach: south of x, below y
float rgHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float rgNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rgHash(i), rgHash(i + vec2(1.0, 0.0)), u.x), mix(rgHash(i + vec2(0.0, 1.0)), rgHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// a round dot in some of the cells of p (radius r of a cell, at most 0.5), its edge anti-aliased: 0..1
float rgDots(vec2 p, float density, float r) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 o = (vec2(rgHash(ci + 3.7), rgHash(ci + 9.1)) - 0.5) * (1.0 - 2.0 * r);
  float d = length(f - o), rr = r * (0.6 + 0.4 * rgHash(ci + 1.3)), fw = fwidth(d) + 1e-4;
  return step(rgHash(ci), density) * (1.0 - smoothstep(rr - fw, rr + fw, d));
}
// a short stroke at a random angle in some of the cells of p: 0..1
float rgStroke(vec2 p, float density, float len, float wid) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 q = f - (vec2(rgHash(ci + 3.7), rgHash(ci + 9.1)) - 0.5) * 0.4;
  float a = rgHash(ci + 5.3) * 3.14159;
  vec2 dir = vec2(cos(a), sin(a));
  float d = length(q - dir * clamp(dot(q, dir), -len, len)), fw = fwidth(d) + 1e-4;
  return step(rgHash(ci), density) * (1.0 - smoothstep(wid - fw, wid + fw, d));
}
vec3 ridgeDetail(vec3 c, vec3 wp, vec3 n, float dist) {
  float near = 1.0 - smoothstep(20.0, 70.0, dist);
  float mid = 1.0 - smoothstep(50.0, 240.0, dist);
  vec2 p = wp.xz;
  if (wp.z > uRgBeach.x && wp.y < uRgBeach.y) {
    // the beach: wind ripples and speckles
    float rip = sin(dot(p, vec2(0.8, 0.55)) * 2.2 + rgNoise(p * 0.3) * 5.0);
    float k = 1.0 + (step(0.8, rip) * 0.05 - step(rip, -0.85) * 0.05) * mid;
    k *= 1.0 - rgDots(p * 4.0, 0.35, 0.12) * 0.15 * near;
    return c * k;
  }
  // rock where it is steep, with a ragged edge to the turf
  float edge = smoothstep(0.76, 0.56, n.y) + (rgNoise(p * 0.9) - 0.5) * 0.45 + (rgNoise(p * 3.1) - 0.5) * 0.15;
  if (edge < 0.5) {
    // turf: heather in clumps, tufts and blades, flecks of broom and lichen
    float clump = rgNoise(p * 0.45) * 0.6 + rgNoise(p * 1.3 + 4.0) * 0.4;
    float k = mix(1.0, clump > 0.6 ? 1.1 : (clump < 0.38 ? 0.82 : 1.0), 0.4 + 0.6 * mid);
    k *= 1.0 - step(0.6, rgNoise(p * 0.95 + 1.7) * 0.75 + rgNoise(p * 2.6) * 0.25) * 0.12 * mid;   // (darker drifts of heather, seen from further off)
    k *= 1.0 - max(rgDots(p * 2.3, 0.55, 0.3), rgDots(p * 2.3 + 7.7, 0.3, 0.22)) * 0.3 * near;
    k *= 1.0 - max(rgStroke(p * 2.0, 0.5, 0.2, 0.035), rgStroke(p * 2.0 + 17.3, 0.4, 0.16, 0.03)) * 0.24 * near;
    k *= 1.0 + rgStroke(p * 1.4 + 5.0, 0.3, 0.14, 0.03) * 0.14 * near;
    vec3 col = c * k;
    col = mix(col, vec3(0.88, 0.78, 0.26), rgDots(p * 3.3 + 5.1, 0.1, 0.17) * 0.7 * near);
    col = mix(col, vec3(0.9, 0.88, 0.8), rgDots(p * 4.1 + 9.7, 0.07, 0.13) * 0.45 * near);
    // bare red earth, where the turf thins on the steeper ground
    float bare = step(0.74, rgNoise(p * 1.6 + 3.0) * 0.7 + rgNoise(p * 4.3) * 0.3) * smoothstep(0.86, 0.74, n.y);
    return mix(col, vec3(0.55, 0.36, 0.27), bare * 0.5 * mid);
  }
  // rock: (across the face, up it)
  vec2 h = normalize(n.xz + vec2(1e-4, 0.0)), q = vec2(dot(p, vec2(-h.y, h.x)), wp.y);
  float bed = wp.y * 1.3 + rgNoise(q * vec2(0.1, 0.25)) * 1.8;
  float tone = mod(floor(bed), 3.0);
  float k = mix(1.0, tone < 0.5 ? 0.84 : (tone < 1.5 ? 1.08 : 0.96), 0.5 + 0.5 * mid);
  float d = min(fract(bed), 1.0 - fract(bed)), fw = fwidth(bed) * 1.5 + 1e-4;
  k *= 1.0 - (1.0 - smoothstep(0.04, 0.04 + fw, d)) * 0.35 * mid;
  k *= 1.0 - rgStroke(q * vec2(1.3, 0.4), 0.45, 0.4, 0.04) * 0.4 * near;
  k *= 1.0 + rgDots(q * 3.0, 0.3, 0.14) * 0.16 * near;
  k *= 1.0 - rgDots(q * 1.7 + 2.0, 0.2, 0.2) * 0.1 * near;
  return c * k;
}
`;

/**
 * The ground's material. `beach`: { z, y } (the beach lies south of z and below y); `side`: THREE.DoubleSide for
 * the tunnels' liners, which are seen from inside and out.
 */
export function ridgeGroundMaterial({ beach = { z: Infinity, y: -Infinity }, side = THREE.FrontSide } = {}) {
  const uRgBeach = { value: new THREE.Vector2(beach.z, beach.y) };
  return toonMaterial({ vertexColors: true, gradientMap: toonGradient(), side }, { rim: false, cacheKey: 'tidewake-ridge-ground', onBeforeCompile: (shader) => {
    shader.uniforms.uRgBeach = uRgBeach;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRgPos;\nvarying vec3 vRgNrm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRgPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvRgNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRgPos;\nvarying vec3 vRgNrm;\n' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = ridgeDetail(diffuseColor.rgb, vRgPos, normalize(vRgNrm), length(cameraPosition - vRgPos));');
  } });
}
