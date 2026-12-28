// The soft background: in the creator, and in the view from the bench at the top of a town. Never in play. What
// lies beyond a distance goes gently out of focus, and everything nearer stays exactly as it was drawn.
//
// A view that wants it says so in `view.soft`: { at (its name in SOFT, lens-rules.js), from, whole (m: still sharp, and as soft as it gets), k (0-1) }.
// Two passes, and only while a view asks: the background alone at half size, spread (looks that land on something
// sharp don't count, so nothing near bleeds into what is far); then laid under the sharp things by how far off each pixel is.
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { AT, SOFT } from './lens-rules.js';

const SHARED = /* glsl */ `
uniform sampler2D uPicture;
uniform highp sampler2D uDepth;
uniform vec2 uNearFar;
uniform vec3 uSoft; // from, whole (m), and how much
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;
float softAt(vec2 uv) {
  float d = texture(uDepth, uv).r, z = uNearFar.x * uNearFar.y / (uNearFar.y - (uNearFar.y - uNearFar.x) * d);
  return smoothstep(uSoft.x, uSoft.y, z) * uSoft.z;
}
`;
const SPREAD_FRAG = /* glsl */ `
${SHARED}
uniform vec2 uReach; // the widest it is spread, in shares of the picture
void main() {
  float here = softAt(vUv);
  // (beside something soft, a sharp point is filled in from it: the half-size picture is read between its points)
  float r = here > 0.02 ? here : 1.0;
  vec3 sum = texture(uPicture, vUv).rgb * (here + 1e-4);
  float n = here + 1e-4;
  for (int i = 0; i < ${SOFT.taps}; i++) {
    float a = float(i) * 2.399963229728653, q = sqrt((float(i) + 0.5) / ${SOFT.taps.toFixed(1)});
    vec2 at = vUv + vec2(cos(a), sin(a)) * (q * r) * uReach;
    float w = softAt(at);
    sum += texture(uPicture, at).rgb * w;
    n += w;
  }
  outColor = vec4(sum / n, 1.0);
}`;
const LAY_FRAG = /* glsl */ `
${SHARED}
uniform sampler2D uSpread;
void main() {
  vec4 here = texelFetch(uPicture, ivec2(gl_FragCoord.xy), 0);
  float k = softAt(vUv);
  outColor = k > 0.0 ? vec4(mix(here.rgb, texture(uSpread, vUv).rgb, smoothstep(0.0, 0.35, k)), here.a) : here;
}`;

export class SoftFocus {
  /** `where`: the names of the views that have it (`soft` in tiers.js). */
  constructor(where) {
    this.where = where;
    this.out = false; // left out, to see what it costs (pipeline.js, parts)
    const shared = this.uniforms = { uPicture: { value: null }, uDepth: { value: null }, uNearFar: { value: new THREE.Vector2(0.5, 6000) }, uSoft: { value: new THREE.Vector3() } };
    const make = (name, uniforms, fragmentShader) => new Quad(new THREE.ShaderMaterial({ name, glslVersion: THREE.GLSL3, uniforms: { ...shared, ...uniforms }, vertexShader: QUAD_VERT, fragmentShader }));
    const target = (name) => { const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.name = `render:${name}`; return t; };
    this.half = target('soft-half'); this.to = target('soft');
    this.reach = { value: new THREE.Vector2() };
    this.spread = make('soft-spread', { uReach: this.reach }, SPREAD_FRAG);
    this.lay = make('soft-lay', { uSpread: { value: this.half.texture } }, LAY_FRAG);
    this.size = { x: 1, y: 1 };
  }

  setSize(w, h) { this.size = { x: w, y: h }; }

  /** `picture` with what is far off in `view` out of focus, or `picture` itself where nobody asks for that. `scene`: the target with the frame's depth. */
  draw(renderer, picture, view, cam, scene) {
    const S = view.soft;
    if (!S || this.out || !(S.k > 0.004) || !this.where.includes(S.at)) return picture;
    // (sized the first time they are wanted: most of a voyage they aren't)
    const { x: w, y: h } = this.size, U = this.uniforms;
    this.to.setSize(w, h); this.half.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    U.uPicture.value = picture.texture; U.uDepth.value = scene.depthTexture;
    U.uNearFar.value.set(cam.near, cam.far);
    U.uSoft.value.set(S.from, S.whole, S.k);
    this.reach.value.set(((SOFT.radius[S.at] / AT) * h) / w, SOFT.radius[S.at] / AT);
    this.spread.draw(renderer, this.half);
    this.lay.draw(renderer, this.to);
    return this.to;
  }
}
