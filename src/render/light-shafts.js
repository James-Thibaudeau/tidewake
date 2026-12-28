// Shafts of light, when the sun is low: past sails, ropes, roofs and hills, and through the gaps in the cloud. Ultra only. When they
// show and how strongly is lens-rules.js's.
//
// Where the bright sky close round the sun can be seen is drawn small (`mask`), and each pixel then asks how much of such sky lies the way it looks
// towards the sun: two passes of eight looks, the second over the first, so sixty-four. So what stands before the sun throws a dark ray across the
// picture, and a gap a bright one. The sun in an open sky throws none (`vHid`): that would only be a veil over the ship's colours. The finish
// adds them (finish.js, SHAFTS_GLSL), so no pass over the full picture is spent on them; and after bloom, or the light would glow for being
// light. Near things have little air before them, and show little of it.
//
// With the sun high, hidden, behind you or gone there is nothing to draw, and nothing is drawn.
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { SHAFTS } from './lens-rules.js';
import { smoothstep } from '../util.js';

const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const MASK_FRAG = /* glsl */ `
uniform sampler2D uPicture;
uniform highp sampler2D uDepth;
uniform vec2 uSun;   // where it is in the picture (0-1 across it)
uniform float uAspect;
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;
void main() {
  float near = 1.0 - smoothstep(0.0, ${num(SHAFTS.round)}, length((vUv - uSun) * vec2(uAspect, 1.0))), sum = 0.0;
  if (near > 0.0) {
    vec2 o = vec2(dFdx(vUv.x), dFdy(vUv.y)) * 0.25;
    for (int i = 0; i < 4; i++) {
      vec2 at = vUv + o * vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0);
      vec3 c = texture(uPicture, at).rgb;
      sum += step(0.99999, texture(uDepth, at).r) * smoothstep(${num(SHAFTS.sky[0])}, ${num(SHAFTS.sky[1])}, max(c.r, max(c.g, c.b)));
    }
  }
  outColor = vec4(sum * 0.25 * near, 0.0, 0.0, 1.0);
}`;
const RAYS_VERT = /* glsl */ `
uniform sampler2D uFrom;
uniform vec2 uSun;
uniform float uAspect;
uniform float uFirst;
uniform float uHorizon; // its height in the picture under the sun
out vec2 vUv;
flat out float vHid;    // how much of the sky round the sun something stands before: with nothing there, there are no shafts, only a bright sky
void main() {
  float open = 0.0, all = 1e-4;
  for (int i = 0; i < 32 && uFirst < 0.5; i++) {
    float a = float(i) * 2.399963229728653, q = sqrt((float(i) + 0.5) / 32.0);
    vec2 at = uSun + vec2(cos(a) / uAspect, sin(a)) * (q * ${num(SHAFTS.round)});
    float w = (1.0 - smoothstep(0.0, 1.0, q)) * step(uHorizon, at.y) * step(0.0, min(at.x, at.y)) * step(max(at.x, at.y), 1.0);
    open += textureLod(uFrom, at, 0.0).r * step(1e-3, w);
    all += w;
  }
  vHid = all > 0.01 ? smoothstep(${num(SHAFTS.hid[0])}, ${num(SHAFTS.hid[1])}, 1.0 - open / all) : 0.0;
  vUv = uv;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;
const RAYS_FRAG = /* glsl */ `
uniform sampler2D uFrom;
uniform vec2 uSun;
uniform float uAspect;
uniform float uFirst; // 1: the first pass, 0: the second
in vec2 vUv;
flat in float vHid;
layout(location = 0) out highp vec4 outColor;
void main() {
  vec2 out_ = vUv - uSun;
  float far = length(out_ * vec2(uAspect, 1.0)), sum = 0.0;
  // the first smears the sky's light an eighth of the way along each ray; the second adds up eight of those, from the sun out
  vec2 ray = out_ * (${num(SHAFTS.round)} / max(far, 1e-3)), from = uFirst > 0.5 ? vUv - ray / 16.0 : uSun;
  ray *= uFirst > 0.5 ? 0.125 : min(far / ${num(SHAFTS.round)}, 1.0);
  for (int i = 0; i < 8; i++) {
    vec2 at = from + ray * ((float(i) + 0.5) / 8.0);
    sum += texture(uFrom, at).r * step(0.0, min(at.x, at.y)) * step(max(at.x, at.y), 1.0);
  }
  sum /= 8.0;
  // (a ray through clear sky comes to a half: from there down to nothing, steeply, so that they have edges)
  if (uFirst < 0.5) sum = smoothstep(0.0, 0.5, sum) * vHid * (1.0 - smoothstep(0.0, ${num(SHAFTS.reach)}, far));
  outColor = vec4(sum, 0.0, 0.0, 1.0);
}`;

/** For the finish: the picture's colour with the shafts in it. */
export const SHAFTS_GLSL = /* glsl */ `
uniform sampler2D uShafts;
uniform sampler2D uShaftDepth;
uniform vec2 uShaftNearFar;
uniform vec3 uShaftLight; // 0: none
vec3 withShafts(vec3 c, vec2 uv) {
  if (uShaftLight.r <= 0.0) return c;
  float z = uShaftNearFar.x * uShaftNearFar.y / (uShaftNearFar.y - (uShaftNearFar.y - uShaftNearFar.x) * texture2D(uShaftDepth, uv).r);
  return c + uShaftLight * (texture2D(uShafts, uv).r * (1.0 - exp(-z * ${num(+(1 / SHAFTS.air).toFixed(5))}))) * max(1.0 - 0.6 * c, 0.0);
}
`;
/** The uniforms it reads. */
export const shaftUniforms = () => ({ uShafts: null, uShaftDepth: null, uShaftNearFar: new THREE.Vector2(0.5, 6000), uShaftLight: new THREE.Vector3() });

const _v = new THREE.Vector3(), _w = new THREE.Vector3();

export class LightShafts {
  /** `grade`: the finish's effect (finish.js), which adds them to the picture. */
  constructor(grade) {
    this.grade = grade;
    this.out = false; // left out, to see what it costs (pipeline.js, parts)
    this.k = 0;       // how strong the hour and the weather have them (fx.js), 0-1
    this.dir = new THREE.Vector3(0, 1, 0);
    this.color = new THREE.Color(1, 1, 1);
    const target = (name) => { const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false }); t.texture.name = `render:${name}`; return t; };
    this.mask = target('shafts-mask'); this.half = target('shafts-half'); this.rays = target('shafts');
    this.sun = { value: new THREE.Vector2() }; this.aspect = { value: 1 }; this.horizon = { value: 0 };
    const make = (name, uniforms, fragmentShader, vertexShader = QUAD_VERT) => new Quad(new THREE.ShaderMaterial({ name, glslVersion: THREE.GLSL3, uniforms: { uSun: this.sun, uAspect: this.aspect, ...uniforms }, vertexShader, fragmentShader }));
    this.seen = make('shafts-mask', { uPicture: { value: null }, uDepth: { value: null } }, MASK_FRAG);
    this.look = make('shafts', { uFrom: { value: null }, uFirst: { value: 1 }, uHorizon: this.horizon }, RAYS_FRAG, RAYS_VERT);
  }

  /** The scene is drawn at this size. */
  setSize(w, h) { for (const t of [this.mask, this.half, this.rays]) t.setSize(Math.max(1, Math.ceil(w * SHAFTS.size)), Math.max(1, Math.ceil(h * SHAFTS.size))); }

  /** How strong they are in this view: less as the sun goes out of the picture. Puts where it is in `sun`. */
  inView(cam) {
    if (this.out || !(this.k > 0.01)) return 0;
    if (_w.set(0, 0, -1).transformDirection(cam.matrixWorld).dot(this.dir) < 0.1) return 0;
    _v.setFromMatrixPosition(cam.matrixWorld).addScaledVector(this.dir, 1000).project(cam);
    const x = _v.x * 0.5 + 0.5, y = _v.y * 0.5 + 0.5, beyond = (v) => Math.max(0, -v, v - 1);
    this.sun.value.set(x, y);
    this.horizon.value = _v.setFromMatrixPosition(cam.matrixWorld).addScaledVector(_w.copy(this.dir).setY(0), 1000).project(cam).y * 0.5 + 0.5;
    return this.k * (1 - smoothstep(0, SHAFTS.off, Math.max(beyond(x) * cam.aspect, beyond(y))));
  }

  /** Work them out for `picture` (`scene`: the target with the frame's depth) and hand them to the finish. */
  draw(renderer, picture, scene, cam) {
    const k = this.inView(cam), U = this.grade.uniforms, light = U.get('uShaftLight').value;
    if (!(k > 0.01)) { light.set(0, 0, 0); return; }
    this.aspect.value = cam.aspect;
    const M = this.seen.material.uniforms, L = this.look.material.uniforms;
    M.uPicture.value = picture.texture; M.uDepth.value = scene.depthTexture;
    this.seen.draw(renderer, this.mask);
    L.uFrom.value = this.mask.texture; L.uFirst.value = 1;
    this.look.draw(renderer, this.half);
    L.uFrom.value = this.half.texture; L.uFirst.value = 0;
    this.look.draw(renderer, this.rays);
    U.get('uShafts').value = this.rays.texture;
    U.get('uShaftDepth').value = scene.depthTexture;
    U.get('uShaftNearFar').value.set(cam.near, cam.far);
    light.set(this.color.r, this.color.g, this.color.b).multiplyScalar((SHAFTS.strength * k) / Math.max(this.color.r, this.color.g, this.color.b, 1e-3));
  }
}
