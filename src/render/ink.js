// The ink pass: lines where depth breaks, on the frame just drawn (before TAA, so they settle with everything else).
// It is the first thing to read that frame, so it does two more jobs on the way past:
//
//   guard   one NaN or Inf pixel from any shader is invisible on a plain canvas, but the bloom blur spreads it into
//           big black blocks. They are scrubbed here, before anything else reads them. (Tested on the raw bits, all-ones
//           exponent: GPU compilers may fold isnan() and isinf() away under fast math.)
//   flow    for TAA, a second picture (`textures[1]`): how far what is at each pixel has moved since the last frame, in
//           shares of the picture (x, y); how far to trust the new frame there (z: drawing.js); and 1 in w if it was
//           nowhere to be seen. Movers say so themselves (motion.js); the rest stood still, and only the camera moved.
//           (-1 in w is you or your ship, which motion blur leaves sharp; TAA takes it as it takes a 0.)
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { TRUST_ALL } from './drawing.js';
import { STILL } from './motion.js';

/** How colours are held while frames are blended (taa.js): ink.js hands its picture over this way when there is TAA. */
export const SQUASH_GLSL = /* glsl */ `
// Blended squashed, so one bright sample (a lamp, a glint) can't outweigh all the rest, and as the eye sees light, or
// ink that covers half a pixel would come out pale grey.
vec3 squash(vec3 c) { return sqrt(max(c, 0.0) / (1.0 + max(c.r, max(c.g, c.b)))); }
vec3 unsquash(vec3 c) { c *= c; return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.01); }
vec3 toY(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 fromY(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
`;

const FRAG = /* glsl */ `
uniform sampler2D uScene;
uniform sampler2D uDepth;
uniform vec2 uTexel;
uniform vec2 uNearFar;
uniform vec3 uInk;
uniform float uStrength;
uniform float uThickness;
uniform float uThreshold;
uniform vec2 uFade;
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;
#ifdef FLOW
${SQUASH_GLSL}
uniform sampler2D uMotion;
uniform mat4 uBack;  // from where a thing is on this picture to where it was on the last
uniform vec2 uShift; // this frame's jitter, in shares of the picture
layout(location = 1) out highp vec4 outFlow;
#endif
bool badFloat(const in float x) { return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }
float viewZ(const in float d) { return uNearFar.x * uNearFar.y / (uNearFar.y - (uNearFar.y - uNearFar.x) * d); }
void main() {
  vec4 c = texture(uScene, vUv);
  // Second difference of 1/depth: 1/z is linear across any flat surface in screen space, so it stays ~0 on
  // planes at any angle and spikes at silhouettes and creases. Lines are drawn on the near side only.
  vec2 o = uTexel * uThickness;
  float d = texture(uDepth, vUv).r;
  float dr = texture(uDepth, vUv + vec2(o.x, 0.0)).r, dl = texture(uDepth, vUv - vec2(o.x, 0.0)).r;
  float du = texture(uDepth, vUv + vec2(0.0, o.y)).r, dd = texture(uDepth, vUv - vec2(0.0, o.y)).r;
#ifdef EDGES
  float z = viewZ(d), w0 = 1.0 / z;
  float s = 1.0 / viewZ(dr) + 1.0 / viewZ(dl) + 1.0 / viewZ(du) + 1.0 / viewZ(dd);
  float e = smoothstep(uThreshold, uThreshold * 2.5, (4.0 * w0 - s) / w0);
  e *= 1.0 - smoothstep(uFade.x, uFade.y, z);
  // ink darkens what is under it rather than painting a flat colour
  c.rgb = mix(c.rgb, c.rgb * uInk, 0.85 * e * uStrength);
#endif
  bool bad = badFloat(c.r) || badFloat(c.g) || badFloat(c.b) || badFloat(c.a);
  if (bad) c = vec4(0.0);
  c.rgb = min(c.rgb, vec3(64.0));
#ifdef FLOW
  outColor = vec4(toY(squash(c.rgb)), 1.0);
#else
  outColor = vec4(c.rgb, 1.0);
#endif
#ifdef FLOW
  // an edge moves with whatever is nearer, so its soft side goes along with it
  vec2 at = vUv;
  float n = d;
  if (dr < n) { n = dr; at = vUv + vec2(o.x, 0.0); }
  if (dl < n) { n = dl; at = vUv - vec2(o.x, 0.0); }
  if (du < n) { n = du; at = vUv + vec2(0.0, o.y); }
  if (dd < n) { n = dd; at = vUv - vec2(0.0, o.y); }
  vec3 moved = texture(uMotion, at).xyz;
  vec2 m = moved.xy;
  float lost = 0.0;
  if (m.x > ${(STILL / 2).toFixed(1)}) {
    vec2 now = at - uShift;
    vec4 was = uBack * vec4(now * 2.0 - 1.0, n * 2.0 - 1.0, 1.0);
    if (was.w > 1e-5) m = now - (was.xy / was.w * 0.5 + 0.5); else lost = 1.0;
  }
  outFlow = vec4(lost > 0.5 ? vec2(0.0) : m, clamp(c.a / ${TRUST_ALL}, 0.0, 1.0), moved.z > 0.5 ? -1.0 : lost);
#endif
}`;

export class Ink {
  /** `edges`: draw the lines (without, it only guards). `flow`: write what TAA needs as well. */
  constructor({ edges, flow }) {
    const U = this.uniforms = {
      uScene: { value: null }, uDepth: { value: null },
      uTexel: { value: new THREE.Vector2() }, uNearFar: { value: new THREE.Vector2(0.5, 6000) },
      uInk: { value: new THREE.Color(0.16, 0.2, 0.32) }, uStrength: { value: 1 }, uThickness: { value: 1 },
      uThreshold: { value: 0.12 }, uFade: { value: new THREE.Vector2(120, 420) },
    };
    if (flow) Object.assign(U, { uMotion: { value: null }, uBack: { value: new THREE.Matrix4() }, uShift: { value: new THREE.Vector2() } });
    this.quad = new Quad(new THREE.ShaderMaterial({
      name: 'ink', glslVersion: THREE.GLSL3, uniforms: U, vertexShader: QUAD_VERT, fragmentShader: FRAG,
      defines: { ...(edges ? { EDGES: 1 } : {}), ...(flow ? { FLOW: 1 } : {}) },
    }));
  }

  draw(renderer, from, to, camera) {
    const U = this.uniforms;
    U.uScene.value = from.texture;
    U.uDepth.value = from.depthTexture;
    U.uTexel.value.set(1 / from.width, 1 / from.height);
    U.uNearFar.value.set(camera.near, camera.far);
    this.quad.draw(renderer, to);
  }
}
