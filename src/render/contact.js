// Where things touch: the dark line under a barrel, a boot or an eave (docs/rendering-plan.md, 25.7). Two things, both
// looked for in the picture's own depth at half its size, and cut hard to two tones of the shade (contact-rules.js):
//
//   occlusion   how much of the sky a corner can't see for what stands round it
//   contact     a short march towards the sun: the last half metre, which the sun's shadow maps leave lit
//
// It is laid on in the middle of the draw, and that is what keeps it where it belongs. While a pipeline draws, everything
// solid and toon is sorted first, then the `mark`, an empty thing whose turn it is to do this work, then the rest: ink
// hulls, lamps, panes, the sea, and whatever is see-through. So those are never darkened, and ink casts no shade.
//
//   toon things → mark: how far off, the looks, evened and steadied (all at half size) → laid over the scene's colours → ink hulls, lights, the sea (→ `behind`) → see-through
//
// Nothing here is random: the same looks in every block of four pixels, made one before anything is laid on, so there is
// no grain. With TAA the looks are steadied by the last frame's (EVEN_FRAG), or a thin ledge's shade blinks far off. The
// scene's alpha is TAA's and isn't touched. Where the sun's shadow lies already is asked of its own maps, at full size, only where there is
// something to lay on (the maps are the ones sea-shadow.js holds for the sea).
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { drawing } from './drawing.js';
import { castUniforms } from '../sea-shadow.js';
import { LOOKS_TURN, LIFT } from './cel-shadows.js';
import { CONTACT, FINE, TONES_GLSL } from './contact-rules.js';

const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

// From a pixel of the scene to where it is, in the eye's space.
const EYE_GLSL = /* glsl */ `
uniform sampler2D uDepth;
uniform vec4 uLens;     // the projection: how much it widens, across and up, and how far it is off centre (the jitter)
uniform vec2 uNearFar;
uniform vec2 uSize;     // the scene's, in pixels
float ahead(float d) { return uNearFar.x * uNearFar.y / (uNearFar.y - (uNearFar.y - uNearFar.x) * d); }
vec3 eyeAt(ivec2 p, float z) { return vec3(((vec2(p) + 0.5) / uSize * 2.0 - 1.0 + uLens.zw) * z / uLens.xy, -z); }
float depthAt(ivec2 p) { return texelFetch(uDepth, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).r; }
// Which way the surface there faces, from its neighbours: on each axis from the side that is the same surface. Depth as it is kept runs
// straight across anything flat, so that is the side whose two next pixels point back at this one (the nearer in depth isn't, at a corner).
vec3 facing(ivec2 p, vec3 P) {
  ivec2 x = ivec2(1, 0), y = ivec2(0, 1);
  float d = depthAt(p), r = depthAt(p + x), l = depthAt(p - x), u = depthAt(p + y), b = depthAt(p - y);
  bool right = abs(2.0 * r - depthAt(p + 2 * x) - d) < abs(2.0 * l - depthAt(p - 2 * x) - d), up = abs(2.0 * u - depthAt(p + 2 * y) - d) < abs(2.0 * b - depthAt(p - 2 * y) - d);
  return normalize(cross(right ? eyeAt(p + x, ahead(r)) - P : P - eyeAt(p - x, ahead(l)), up ? eyeAt(p + y, ahead(u)) - P : P - eyeAt(p - y, ahead(b))));
}
`;

// How far off everything is, at half size: what the looks below go by. (They lie wide apart, and in the whole picture nearly every one would be fetched from far off in memory.)
const FAR_FRAG = /* glsl */ `
${EYE_GLSL}
layout(location = 0) out highp vec4 outFar;
void main() { outFar = vec4(ahead(texelFetch(uDepth, min(ivec2(gl_FragCoord.xy) * 2, ivec2(uSize) - 1), 0).r), 0.0, 0.0, 1.0); }`;

const FIELD_FRAG = /* glsl */ `
${EYE_GLSL}
uniform vec3 uSun; // the way to it, in the eye's space
uniform highp sampler2D uFar;
float farAt(ivec2 h) { return texelFetch(uFar, clamp(h, ivec2(0), textureSize(uFar, 0) - 1), 0).r; }
layout(location = 0) out highp vec4 outField; // the sky hidden, the sun hidden, how far off
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2;
  float z = farAt(p / 2);
  outField = vec4(0.0, 0.0, z, 1.0);
  if (z > ${num(CONTACT.gone[1])}) return;
  vec3 P = eyeAt(p, z), N = facing(p, P);
  // each pixel of a block of four looks in places of its own, and EVEN_FRAG makes one of the four: that many more looks
  ivec2 half_ = ivec2(gl_FragCoord.xy) & 1;
  float turn = float(half_.x + 2 * half_.y) * 0.25, shift = float((half_.x ^ half_.y) + 2 * half_.y) * 0.25;
  float perMetre = 0.5 * uLens.y * uSize.y / z; // pixels
#ifdef OCCLUSION
  float reach = min(min(${num(CONTACT.reach)} + ${num(CONTACT.wider)} * z, ${num(CONTACT.most)}), ${num(CONTACT.pixels)} * uSize.y / 1152.0 / perMetre);
  float hid = 0.0;
  vec2 rise = vec2(${num(CONTACT.rise[0])}, ${num(CONTACT.rise[1])}) * max(1.0, 14.0 / perMetre * 8.0);
  for (int i = 0; i < WAYS; i++) {
    float a = (float(i) + turn) * 6.2831853 / float(WAYS), most = 0.0;
    vec2 way = vec2(cos(a), sin(a)) * reach * perMetre;
    for (int k = 1; k <= LOOKS; k++) {
      float t = (float(k) - 0.75 * shift) / float(LOOKS);
      ivec2 q = p / 2 + ivec2(round(way * (t * t * 0.5)));
      vec3 v = eyeAt(q * 2, farAt(q)) - P;
      float far = length(v), high = dot(v, N);
      most = max(most, clamp((high / max(far, 1e-4) - ${num(CONTACT.lean)}) * ${num(+(1 / (1 - CONTACT.lean)).toFixed(4))}, 0.0, 1.0) * (1.0 - smoothstep(0.35, 1.0, far / reach)) * smoothstep(rise.x, rise.y, high));
    }
    hid += most;
  }
  outField.r = hid / float(WAYS);
#endif
#ifdef CONTACT
  float up = dot(N, uSun);
  if (up > ${num(CONTACT.graze[0])}) {
    // (off the surface by what a pixel of it may be wrong by)
    float off = 0.012 + 1.5 / perMetre;
    vec3 from = P + N * off;
    float far = min(${num(CONTACT.march)}, float(STEPS) * ${num(CONTACT.stride)} * uSize.y / 1152.0 / perMetre);
    // (no more steps than there are pixels to look at: far off, a few)
    int steps = clamp(int(ceil(far * perMetre * 0.4)), 4, STEPS);
    for (int k = 1; k <= steps; k++) {
      float t = (float(k) - shift) / float(steps);
      vec3 at = from + uSun * (far * t * mix(t, 1.0, 0.4));
      if (at.z > -uNearFar.x) break;
      vec2 uv = ((at.xy * uLens.xy) / -at.z - uLens.zw) * 0.5 + 0.5;
      if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) break;
      float behind = -at.z - farAt(ivec2(uv * uSize * 0.5));
      if (behind > off * 0.5 && behind < ${num(CONTACT.thick)}) { outField.g = 1.0; break; }
    }
  }
#endif
}`;

// The four looks of each block made one (and in alpha, whether there is anything here at all): of the nine round a pixel, each of the four kinds counts the same (1 2 1 each way), and only what is at its own depth.
// With TAA it is steadied as well: each frame is drawn a fraction of a pixel off, and under a thin ledge that is the difference between a row of
// looks that find it and one that doesn't. So what was here a frame ago (found by where it is in the world, and only if the same thing
// was there) has most of the say, held to near what is round about now, so that the shade under a running boot keeps up with it.
const EVEN_FRAG = /* glsl */ `
${EYE_GLSL}
uniform sampler2D uField;
uniform sampler2D uPast;
uniform mat4 uBefore; // from the eye's space now to the last frame's picture
uniform float uKeep;  // how much of the past is kept (0: there is none)
layout(location = 0) out highp vec4 outField;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(uField, 0) - 1;
  vec4 c = texelFetch(uField, p, 0);
  vec3 sum = vec3(0.0);
  vec2 lo = vec2(1.0), hi = vec2(0.0);
  float any = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 f = texelFetch(uField, clamp(p + ivec2(x, y), ivec2(0), last), 0).rgb;
    any = max(any, max(f.r / ${num(CONTACT.cut[0])}, f.g * 9.0));
    float same = 1.0 - smoothstep(0.015, 0.06, abs(f.b - c.b) / c.b);
    if (same > 0.5) { lo = min(lo, f.rg); hi = max(hi, f.rg); }
    sum += vec3(f.rg, 1.0) * (float((2 - abs(x)) * (2 - abs(y))) * same);
  }
  vec2 now = sum.rg / max(sum.b, 1e-4);
  if (uKeep > 0.0 && c.b < ${num(CONTACT.gone[1])}) {
    vec4 b = uBefore * vec4(eyeAt(p * 2, c.b), 1.0);
    vec2 uv = b.xy / b.w * 0.5 + 0.5;
    if (min(uv.x, uv.y) > 0.0 && max(uv.x, uv.y) < 1.0) {
      vec4 was = textureLod(uPast, uv, 0.0);
      now = mix(now, clamp(was.rg, lo - ${num(CONTACT.loose)}, hi + ${num(CONTACT.loose)}), uKeep * (1.0 - smoothstep(0.01, 0.03, abs(was.b - b.w) / b.w)));
      any = max(any, max(max(now.r / ${num(CONTACT.cut[0])}, now.g * 2.0), min(was.a, 1.0) * uKeep));
    }
  }
  outField = vec4(now, c.b, any);
}`;

const LAY_FRAG = /* glsl */ `
#include <common>
${EYE_GLSL}
${TONES_GLSL}
uniform sampler2D uField;
uniform vec3 uSun;
uniform vec3 uSunLight;
uniform vec3 uAbove; // the light in the shade, on what faces up and on what faces down
uniform vec3 uBelow;
uniform vec2 uFog;
uniform mat4 uToWorld;
#ifdef MAPS
uniform highp sampler2DShadow uCastMap[MAPS];
uniform mat4 uCastMat[MAPS];
uniform float uBias[MAPS];
uniform float uSpread[MAPS]; // how far apart the looks at it lie
float lookAt(sampler2DShadow map, vec3 c, float spread) {
  float sum = 0.0;
  for (int i = 0; i < 5; i++) { float a = float(i) * 2.399963229728653 + ${num(LOOKS_TURN)}; sum += textureLod(map, vec3(c.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 5.0) * spread, c.z), 0.0); }
  return sum * 0.2;
}
uniform float uMapped; // 1: the sun's shadow maps are of this view
#define MAP_FROM(i) if (!found) { vec4 c = uCastMat[i] * w; vec3 e = min(c.xyz, 1.0 - c.xyz); if (min(e.x, min(e.y, e.z)) > 0.002) { found = true; sunny = lookAt(uCastMap[i], vec3(c.xy, c.z + uBias[i]), uSpread[i]); } }
#endif
layout(location = 0) out highp vec4 outColor;
void main() {
  outColor = vec4(1.0);
  ivec2 p = ivec2(gl_FragCoord.xy);
  // (nothing within reach of this block of four: most of the picture)
  if (texelFetch(uField, min(p / 2, textureSize(uField, 0) - 1), 0).a < 0.8) discard;
  // the field's four nearest, those at this depth only
  vec2 at = (vec2(p) - 0.5) * 0.5 + 0.25;
  ivec2 c = ivec2(floor(at)), last = textureSize(uField, 0) - 1;
  vec2 f = at - vec2(c);
  vec4 a = texelFetch(uField, clamp(c, ivec2(0), last), 0), b = texelFetch(uField, clamp(c + ivec2(1, 0), ivec2(0), last), 0);
  vec4 e = texelFetch(uField, clamp(c + ivec2(0, 1), ivec2(0), last), 0), g = texelFetch(uField, clamp(c + 1, ivec2(0), last), 0);
  float z = ahead(texelFetch(uDepth, p, 0).r);
  vec4 w4 = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) / (0.004 + abs(vec4(a.b, b.b, e.b, g.b) - z) / z);
  // (what none of the four lies on has no word from them: a ledge thinner than they are)
  w4 *= vec4(lessThan(abs(vec4(a.b, b.b, e.b, g.b) - z), vec4(0.06 * z)));
  w4 /= max(dot(w4, vec4(1.0)), 1e-3);
  float hid = dot(w4, vec4(a.r, b.r, e.r, g.r)), shadow = dot(w4, vec4(a.g, b.g, e.g, g.g));
  // cut hard, a pixel wide (and a little softer the further off: a strip that lies just at the cut would blink as you walk)
  float soft = 0.008 + 0.0012 * z, aa = clamp(fwidth(hid), soft, 0.2), ab = clamp(fwidth(shadow) * 0.7, min(0.05 + 0.02 * z, 0.45), 0.45);
  float first = smoothstep(${num(CONTACT.cut[0])} - aa, ${num(CONTACT.cut[0])} + aa, hid), second = smoothstep(${num(CONTACT.cut[1])} - aa, ${num(CONTACT.cut[1])} + aa, hid);
  float thrown = smoothstep(0.5 - ab, 0.5 + ab, shadow);
  float on = (1.0 - smoothstep(${num(CONTACT.gone[0])}, ${num(CONTACT.gone[1])}, z)) * (1.0 - smoothstep(uFog.x, uFog.y, z));
  if (max(first, thrown) * on < 0.004) discard;
  vec3 P = eyeAt(p, z), N = facing(p, P);
  float sunny = 1.0;
#ifdef MAPS
  if (uMapped > 0.5) { bool found = false; vec4 w = uToWorld * vec4(P + N * ${num(LIFT)}, 1.0); MAP_FROM(0) MAP_FROM(1)
  #if MAPS > 2
    MAP_FROM(2)
  #endif
  }
#endif
  float lit = smoothstep(0.5, 0.62, sunny) * smoothstep(0.0, 0.04, dot(N, uSun)), square = smoothstep(${num(CONTACT.graze[0])}, ${num(CONTACT.graze[1])}, dot(N, uSun));
  vec3 ambient = mix(uBelow, uAbove, (uToWorld * vec4(N, 0.0)).y * 0.5 + 0.5);
  outColor.rgb = mix(vec3(1.0), touchTone(ambient, uSunLight, first, second, thrown * square, lit), on);
}`;

/** Toon things first, then the mark, then the rest; within each, as three.js has it. (What asks to be drawn before everything, the sky, still is.) */
const rankOf = (r) => (r.renderOrder < 0 ? 0 : r.object.userData.contactMark ? 2 : r.material.isMeshToonMaterial ? 1 : 3);
function inTurn(a, b) {
  return a.groupOrder - b.groupOrder || rankOf(a) - rankOf(b) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
}

export class Contact {
  /** `occlusion`, `contact`: which of the two; `touch`: how finely (FINE). */
  constructor({ occlusion, contact, touch = 1 }) {
    this.occlusion = occlusion; this.contact = contact;
    [this.field, this.even, this.past] = [0, 1, 2].map((k) => { const filter = k ? THREE.LinearFilter : THREE.NearestFilter, t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: filter, magFilter: filter }); t.texture.name = `render:contact${k}`; return t; });
    const eye = { uDepth: { value: null }, uLens: { value: new THREE.Vector4(1, 1, 0, 0) }, uNearFar: { value: new THREE.Vector2(0.5, 6000) }, uSize: { value: new THREE.Vector2(1, 1) }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
    this.far = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.far.texture.name = 'render:contact-far';
    this.uniforms = { ...eye, uField: { value: this.even.texture }, uSunLight: { value: new THREE.Color(1, 1, 1) }, uAbove: { value: new THREE.Color(1, 1, 1) }, uBelow: { value: new THREE.Color(1, 1, 1) },
      uFog: { value: new THREE.Vector2(1e5, 2e5) }, uToWorld: { value: new THREE.Matrix4() }, uBias: { value: [] }, uSpread: { value: [] }, uMapped: { value: 0 }, uCastMap: castUniforms.uCastMap, uCastMat: castUniforms.uCastMat };
    const F = FINE[touch] || FINE[1];
    const shader = (name, uniforms, fragmentShader, defines = {}) => new Quad(new THREE.ShaderMaterial({ name, glslVersion: THREE.GLSL3, uniforms, vertexShader: QUAD_VERT, fragmentShader, defines }));
    const looks = (both) => shader('contact', { ...eye, uFar: { value: this.far.texture } }, FIELD_FRAG, { WAYS: F.ways, LOOKS: F.looks, STEPS: F.steps, ...(occlusion ? { OCCLUSION: 1 } : {}), ...(both ? { CONTACT: 1 } : {}) });
    this.fars = shader('contact-far', eye, FAR_FRAG);
    this.look = looks(contact);
    this.lookShort = occlusion && contact ? looks(false) : null; // (without the march: what each costs, debug-render.js)
    this.evens = shader('contact-even', { ...eye, uField: { value: this.field.texture }, uPast: { value: null }, uBefore: { value: new THREE.Matrix4() }, uKeep: { value: 0 } }, EVEN_FRAG);
    this.lay = shader('contact-lay', this.uniforms, LAY_FRAG);
    // over what is there, colour by colour; alpha stays as it is
    Object.assign(this.lay.material, { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
    this.mark = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial());
    this.mark.geometry.setDrawRange(0, 0);
    this.mark.frustumCulled = false;
    this.mark.name = 'contact-mark';
    this.mark.userData.contactMark = true;
    this.mark.onBeforeRender = (renderer, scene, camera) => this.now?.(renderer, scene, camera);
    this.now = null;
    this.short = false;
    this.keep = false; // is the last frame any use (pipeline.js: with TAA, and no cut)
    this.last = new THREE.Matrix4(); // world to picture, as the last frame was drawn
  }

  /** The scene is drawn at this size. `all`: and nothing of the last frame is any use (else it is kept until this one has read it: `run`). */
  setSize(w, h, all) { for (const t of all ? [this.far, this.field, this.even, this.past] : [this.far, this.field]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }

  /** The light it is all a shade of (fx.js, each frame): the way to the sun and its light, the light in the shade from above and from below, and the view's own shadow maps (three's CSM) if it has any. */
  light(toSun, sun, above, below, csm) {
    const U = this.uniforms;
    (this.toSun ||= new THREE.Vector3()).copy(toSun);
    U.uSunLight.value.copy(sun); U.uAbove.value.setRGB(...above); U.uBelow.value.setRGB(...below);
    U.uMapped.value = csm ? 1 : 0;
    if (!csm) return;
    U.uBias.value = csm.lights.map((L) => L.shadow.bias);
    U.uSpread.value = csm.lights.map((L) => L.shadow.radius / csm.shadowMapSize);
    if (this.lay.material.defines.MAPS !== csm.lights.length) { this.lay.material.defines.MAPS = csm.lights.length; this.lay.material.needsUpdate = true; }
  }

  /** Draw a scene (`draw`) into `target` with this in the middle of it. */
  during(renderer, scene, target, draw) {
    if (this.mark.parent !== scene) scene.add(this.mark);
    renderer.setOpaqueSort(inTurn);
    this.now = (R, S, camera) => { this.now = null; this.run(R, S, camera, target); };
    try { draw(); } finally { this.now = null; renderer.setOpaqueSort(null); }
  }

  run(R, scene, camera, target) {
    const U = this.uniforms, P = camera.projectionMatrix.elements, gl = R.getContext(), fog = scene.fog;
    U.uDepth.value = target.depthTexture;
    U.uLens.value.set(P[0], P[5], P[8], P[9]);
    U.uNearFar.value.set(camera.near, camera.far);
    U.uSize.value.set(target.width, target.height);
    if (this.toSun) U.uSun.value.copy(this.toSun).transformDirection(camera.matrixWorldInverse);
    U.uToWorld.value.copy(camera.matrixWorld);
    if (fog) U.uFog.value.set(Math.max(fog.near, 0), fog.far * 0.8); else U.uFog.value.set(1e5, 2e5);
    if (drawing.gl) gl.colorMask(true, true, true, true); // (three thinks it is: the scene's alpha is shut behind its back)
    this.fars.draw(R, this.far);
    (this.short && this.lookShort ? this.lookShort : this.look).draw(R, this.field);
    [this.even, this.past] = [this.past, this.even]; // (they take turns)
    if (this.even.width !== this.field.width || this.even.height !== this.field.height) this.even.setSize(this.field.width, this.field.height);
    const E = this.evens.material.uniforms;
    E.uPast.value = this.past.texture; E.uKeep.value = this.keep ? CONTACT.keep : 0;
    E.uBefore.value.multiplyMatrices(this.last, camera.matrixWorld);
    this.last.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.evens.draw(R, this.even);
    U.uField.value = this.even.texture;
    // The scene's depth is read as its colours are written, and a picture can't be both: its depth is let go of meanwhile.
    R.setRenderTarget(target);
    const depth = R.properties.get(target.depthTexture).__webglTexture;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, null, 0);
    try { this.lay.draw(R, target); } finally {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      if (drawing.gl) gl.colorMask(true, true, true, false);
    }
  }
}
