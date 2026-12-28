// Motion blur: each pixel of the finished frame smeared a little along the way the thing there is moving (ink.js,
// `flow`), before bloom. The numbers, and when it is wanted at all, are lens-rules.js's.
//
// It keeps the picture drawn. A pixel mixes only with those that move as it does, so a thing smears within its own outline and
// never over its neighbour: a rock's edge against a far cliff stays a line. You and your ship are left sharp, and nothing of theirs is
// smeared into the sea behind. Colours are mixed as the eye sees them, or ink would come out grey.
//
// How far each pixel has moved is in the picture's alpha, put there by TAA, which has it to hand: so a look is one look, at the
// colour and the speed together. Which way is asked once a pixel, of the flow. TAA's past is a picture of its own, so nothing smeared is carried
// into the next frame.
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { BLUR, shutterOf } from './lens-rules.js';

const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const FRAG = /* glsl */ `
uniform sampler2D uPicture; // colour, and in alpha how far (pixels); under 0: leave it
uniform sampler2D uFlow;
uniform vec4 uShutter; // how much of a frame's motion the shutter is open for; then in pixels: what is left off, the longest smear, the furthest anything moves
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;
float smear(float px) { return clamp(px * uShutter.x - uShutter.y, 0.0, uShutter.z); }
void main() {
  vec4 here = texelFetch(uPicture, ivec2(gl_FragCoord.xy), 0);
  outColor = vec4(here.rgb, 1.0);
  float l = smear(here.a);
  if (l < ${num(BLUR.least)} || here.a > uShutter.w) return;
  vec2 way = texture(uFlow, vUv).xy * (l / max(here.a, 1e-3));
  vec3 sum = sqrt(max(here.rgb, 0.0));
  float n = 1.0;
  // (its two ends, and in a long one half-way to them)
  for (int i = l < ${num(BLUR.short)} ? 2 : 1; i <= 2; i++) {
    for (float side = -0.25; side < 0.5; side += 0.5) {
      vec4 c = texture(uPicture, vUv + way * (float(i) * side));
      float w = c.a < 0.0 ? 0.0 : 1.0 - smoothstep(${num(BLUR.apart[0])}, ${num(BLUR.apart[1])}, abs(smear(c.a) - l));
      sum += sqrt(max(c.rgb, 0.0)) * w;
      n += w;
    }
  }
  sum /= n;
  outColor.rgb = sum * sum;
}`;

export class MotionBlur {
  constructor() {
    this.uniforms = { uPicture: { value: null }, uFlow: { value: null }, uShutter: { value: new THREE.Vector4() } };
    this.quad = new Quad(new THREE.ShaderMaterial({ name: 'motion-blur', glslVersion: THREE.GLSL3, uniforms: this.uniforms, vertexShader: QUAD_VERT, fragmentShader: FRAG }));
    this.to = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.to.texture.name = 'render:motion-blur';
    this.want = 0; // how much of it the moment asks for (fx.js), 0-1…
    this.k = 0;    // …and how much there is: it comes and goes gently
  }

  setSize(w, h) { this.to.setSize(w, h); }

  /** A frame of `dt` seconds is about to be blended: will it be smeared? `cut`: it has no frame before it. */
  ready(dt, cut) {
    this.k = cut ? this.want : this.want + (this.k - this.want) * Math.exp(-BLUR.ease * dt);
    return !cut && this.k > 0.02 && dt > 0;
  }

  /** Smear `picture` (its alpha: `speeds` in taa.js) by `flow` (a texture), and return the result. */
  draw(renderer, picture, flow, dt) {
    const U = this.uniforms, S = shutterOf(dt, this.to.height, this.k);
    U.uPicture.value = picture.texture; U.uFlow.value = flow;
    U.uShutter.value.set(S.open, S.quiet, S.most, S.jump);
    this.quad.draw(renderer, this.to);
    return this.to;
  }
}
