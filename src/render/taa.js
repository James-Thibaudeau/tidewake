// Steady edges: TAA, which also rebuilds the full size from a smaller frame.
//
// Every frame is drawn a fraction of a pixel off (`jitter`), and each pixel of the full picture blends what this frame
// says about it with what the frames before did, found by how far the thing there has moved (ink.js, `flow`). A frame's
// sample counts for more the nearer it lies to the pixel's middle, so over a few frames a picture drawn at 75% fills in
// at 100%: an edge or a line of ink comes to rest smooth, where one frame has a staircase.
//
// What stops the past from smearing: a pixel that was behind something else a frame ago (what stood there moved another
// way: `other`) has no past; the rest is held to the colours its neighbourhood has now, loosely where the
// thing stands still (a rope thinner than a pixel is missing from some frames and must not flicker) and tightly
// where it says it changes (the sea), and left out where the new frame is to be trusted whole (drawing.js, `quick`).
// How much past a pixel has is kept beside it (alpha: the sum of its samples' weights), so a cut, the picture's rim and
// anything new start fresh and settle in a few frames.
//
// Two pictures come out: the finished one, and the past as the next frame reads it, still squashed. (It is looked up between
// its pixels wherever things move, and averaging ink with sky as light would thin the ink a little every frame.) On a frame
// that motion blur is about to smear (`speeds`), the finished one's alpha is how far each pixel has moved, and under 0 what it is to leave sharp.
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { SQUASH_GLSL } from './ink.js';

/** How many places the jitter goes round: enough for each full pixel to be hit near its middle at 60% size and up. */
export const JITTERS = 16;

const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
/** Where frame `k` is drawn, in pixels off centre (-0.5 to 0.5 each way): evenly spread, and the same every time. */
export const jitter = (k, out = [0, 0]) => { const i = (k % JITTERS) + 1; out[0] = halton(i, 2) - 0.5; out[1] = halton(i, 3) - 0.5; return out; };

/** Alpha, for motion blur: what is to be left sharp (so far under 0 that a look which only touches it is under 0 as well). */
export const YOURS = -4096;

export const TAA = {
  past: [5, 9],     // the most a pixel remembers, in samples' weights: what moves, and what stands still (about 20 frames)
  sea: 2.2,         // …and where the thing there changes as it stands (a trust of `uneasy` or more)
  uneasy: 0.08,
  other: [0.3, 1.0, 0.1],   // two frames' motions this far apart (pixels, and a share of the motion itself) are of two things: from doubt to certainty
  hold: [1.0, 2.2], // how far from its neighbourhood's middle the past may be, in deviations: what changes, and what stands still
  curve: [0.5, 0.75], // how sharply the past is read between its pixels: what changes, and what doesn't
  sharp: 2.29,      // how fast a sample's weight falls off, for a full pixel (a Blackman-Harris window, near enough)
  fresh: 0.5,       // …and that much slower where a pixel has no past
};

const FRAG = /* glsl */ `
${SQUASH_GLSL}
uniform sampler2D uNow;   // this frame, inked, at the size it was drawn (squashed already: SQUASH_GLSL)
uniform sampler2D uFlow;
uniform sampler2D uFlowWas; // the last frame's
uniform sampler2D uPast;  // the last full picture, squashed, and how much past each pixel has
uniform vec2 uSmall;      // the two sizes, in pixels
uniform vec2 uFull;
uniform vec2 uJitter;     // this frame's, in its own pixels
uniform vec2 uJitterWas;  // the last frame's, in this one's pixels (it may have been drawn at another size)
uniform float uSharp;
uniform float uCut;       // 1: there is no past
uniform float uSpeeds;    // 1: alpha is for motion blur (below)
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;
layout(location = 1) out highp vec4 outPast;
// The past at a point between its pixels, by a curve that keeps it sharp (a cubic in five looks; k: how sharp).
vec4 pastAt(vec2 uv, float k) {
  vec2 p = uv * uFull, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f;
  vec2 w0 = k * (f3 - 2.0 * f2 + f), w1 = (k + 2.0) * f3 - (k + 3.0) * f2 + 1.0, w2 = -(k + 2.0) * f3 + (2.0 * k + 3.0) * f2 - k * f, w3 = k * (f2 - f3);
  vec2 w12 = w1 + w2, t0 = (c - 1.0) / uFull, t12 = (c + w2 / w12) / uFull, t3 = (c + 2.0) / uFull;
  float a = w12.x * w0.y, b = w0.x * w12.y, m = w12.x * w12.y, d = w3.x * w12.y, e = w12.x * w3.y;
  vec4 mid = texture(uPast, t12);
  vec3 sum = texture(uPast, vec2(t12.x, t0.y)).rgb * a + texture(uPast, vec2(t0.x, t12.y)).rgb * b + mid.rgb * m
           + texture(uPast, vec2(t3.x, t12.y)).rgb * d + texture(uPast, vec2(t12.x, t3.y)).rgb * e;
  return vec4(sum / (a + b + m + d + e), mid.a);
}
void main() {
  // the nearest of this frame's samples to the middle of this pixel
  vec2 c = vUv * uSmall;
  ivec2 s = ivec2(floor(c + uJitter)), last = ivec2(uSmall) - 1;
  // what this pixel has of a past: where it was, and how much of that is still to be believed
  vec4 flow = texelFetch(uFlow, clamp(s, ivec2(0), last), 0);
  vec2 from = vUv - flow.xy;
  float trust = flow.z, uneasy = smoothstep(0.0, ${TAA.uneasy.toFixed(3)}, trust), far = length(flow.xy * uFull), go = smoothstep(0.1, 1.0, far);
  float has = (1.0 - uCut) * (1.0 - flow.w) * step(0.0, min(from.x, from.y)) * step(max(from.x, from.y), 1.0);
  vec4 P = vec4(0.0);
  float past = 0.0;
  if (has > 0.0) {
    P = pastAt(from, mix(-${TAA.curve[1].toFixed(2)}, -${TAA.curve[0].toFixed(2)}, uneasy));
    past = min(P.a * (1.0 - trust), mix(mix(${TAA.past[1].toFixed(2)}, ${TAA.past[0].toFixed(2)}, go), ${TAA.sea.toFixed(2)}, uneasy));
    past *= 1.0 - smoothstep(${TAA.other[0].toFixed(2)}, ${TAA.other[1].toFixed(2)}, length((flow.xy - texture(uFlowWas, from + uJitterWas / uSmall).xy) * uFull) - ${TAA.other[2].toFixed(2)} * far);
  }
  // this frame's word on it, from that sample and the eight round it: how much each counts is a curve of how far off it is
  // (across times down), a softer one where there is little past to smooth what one frame says
  float sharp = uSharp * mix(${TAA.fresh.toFixed(2)}, 1.0, min(past, 1.0));
  vec2 d = vec2(s) + 0.5 - uJitter - c;
  vec3 ax = d.x + vec3(-1.0, 0.0, 1.0), ay = d.y + vec3(-1.0, 0.0, 1.0), wx = exp(-sharp * ax * ax), wy = exp(-sharp * ay * ay);
  vec3 now = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), lo = vec3(1e4), hi = vec3(-1e4);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 k = texelFetch(uNow, clamp(s + ivec2(x, y), ivec2(0), last), 0).rgb;
      now += k * wx[x + 1] * wy[y + 1];
      m1 += k; m2 += k * k; lo = min(lo, k); hi = max(hi, k);
    }
  }
  now /= max((wx.x + wx.y + wx.z) * (wy.x + wy.y + wy.z), 1e-5);
  float near = wx.y * wy.y;
  vec3 mean = m1 / 9.0, dev = sqrt(max(m2 / 9.0 - mean * mean, 0.0)) * mix(${TAA.hold[1].toFixed(2)}, ${TAA.hold[0].toFixed(2)}, uneasy) + 1e-4;
  vec3 a = max(mean - dev, lo), b = min(mean + dev, hi), mid = 0.5 * (a + b), off = abs(P.rgb - mid) / max(0.5 * (b - a), vec3(1e-4));
  float out_ = max(max(off.x, max(off.y, off.z)), 1.0);
  vec3 was = mid + (P.rgb - mid) / out_;
  past /= 1.0 + (out_ - 1.0) * 0.25; // (a past that had to be pulled a long way was some other thing's)
  vec3 col = mix(was, now, near / (near + past));
  outColor = vec4(unsquash(clamp(fromY(col), 0.0, 0.995)), uSpeeds > 0.5 ? (flow.w < -0.5 ? ${YOURS.toFixed(1)} : far) : 1.0);
  outPast = vec4(col, near + past);
}`;

export class Taa {
  constructor() {
    this.uniforms = {
      uNow: { value: null }, uFlow: { value: null }, uFlowWas: { value: null }, uPast: { value: null },
      uSmall: { value: new THREE.Vector2(1, 1) }, uFull: { value: new THREE.Vector2(1, 1) }, uJitter: { value: new THREE.Vector2() }, uJitterWas: { value: new THREE.Vector2() },
      uSharp: { value: TAA.sharp }, uCut: { value: 1 }, uSpeeds: { value: 0 },
    };
    this.quad = new Quad(new THREE.ShaderMaterial({ name: 'taa', glslVersion: THREE.GLSL3, uniforms: this.uniforms, vertexShader: QUAD_VERT, fragmentShader: FRAG }));
    const make = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, count: 2 });
    this.now = make(); this.past = make(); // (they take turns)
  }

  setSize(w, h) { this.now.setSize(w, h); this.past.setSize(w, h); }

  /** Blend this frame (`inked`: its picture and its flow; `before`: the last one's) into the full picture, and return that. `speeds`: motion blur is next. */
  draw(renderer, inked, before, shift, cut, speeds = false) {
    [this.now, this.past] = [this.past, this.now];
    const U = this.uniforms;
    U.uNow.value = inked.textures[0]; U.uFlow.value = inked.textures[1]; U.uFlowWas.value = before.textures[1]; U.uPast.value = this.past.textures[1];
    U.uSmall.value.set(inked.width, inked.height); U.uFull.value.set(this.now.width, this.now.height);
    U.uJitterWas.value.copy(U.uJitter.value).multiplyScalar(inked.width / before.width); U.uJitter.value.set(shift[0], shift[1]);
    U.uSharp.value = TAA.sharp * (this.now.width / inked.width) ** 2;
    U.uCut.value = cut ? 1 : 0;
    U.uSpeeds.value = speeds ? 1 : 0;
    this.quad.draw(renderer, this.now);
    return this.now;
  }
}
