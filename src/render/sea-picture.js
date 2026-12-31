// The scene as the sea mirrors it (docs/rendering-plan.md, 25.8): a small picture of the ship, the land and whatever else
// stands over the water, drawn before each frame from where the eye would be if it were under the sea looking up. sea-mirror.js paints with it.
//
// It is drawn, and not found in the picture on screen, because that comes and goes: what leaves the top of the screen, or goes
// behind the mast, would take its reflection with it. Here nothing depends on where you look.
//
// The colour is multiplied by the alpha, which says how much of a pixel has anything in it (0: only sky), so both can be blurred
// alike. What lies on the water or is only the sky is left out, and so is what is under the water: the near side of the camera is laid along the sea.
//
// It has to be steady as well as small: as you look round, its pixels pass over what is in it, and nothing the sea shows may tell. So a pixel is looked
// at in SAMPLES places, and it is softened by a true blur, along and then across. (Its smaller sizes, mipmaps, were the blur once. Their pixels stand on
// a grid, so a light was strong in the middle of one and weak between four, and flickered: docs/rendering-plan.md, 25.8b.)
// A pixel that is no number (a shader's sum gone wrong at the edge of a face) would be spread by any blur into a patch that comes and goes, so it is left out
// and its place filled from its neighbours. Whatever draws into the picture, nothing past the blur has one.
import * as THREE from 'three';
import { drawing } from './drawing.js';
import { Quad, QUAD_VERT } from './quad.js';
import { HERS, MIRROR, mirrorUniforms } from './sea-mirror.js';
import { showCast } from '../sea-shadow.js';
import { showInk } from '../toon.js';

const FAR = 1500;    // m: an island further off than this isn't drawn (what the sea mirrors has faded by then: MIRROR.far)
const SMALL = 0.7;   // m: a part of a ship smaller than this across its middle isn't drawn: a pixel or less of it would show, and they are half of her
const CLEAR = 0.06;  // m: what stands less than this out of the water is left out

/** What the eye under the water is called: whatever draws less for it than for the picture on screen goes by this (plants.js). */
export const MIRRORED = 'mirrored';
const SAMPLES = 8;   // places a pixel is looked at, where the card can (the renderer takes fewer where it can't)

/** One way of the blur, `way` pixels at a time: `soft` deviations for the colour (rgb and alpha), `ends` for the alpha alone, which comes from `from`. */
const blurry = (way, soft, ends, from) => {
  const f = (v) => v.toFixed(6), reach = Math.ceil(ends * 2.5), bell = (s) => { const w = []; for (let i = 0; i <= reach; i++) w.push(i > Math.ceil(s * 2.5) ? 0 : Math.exp((-i * i) / (2 * s * s))); const all = w.reduce((n, v, i) => n + (i ? 2 * v : v), 0); return w.map((v) => v / all); };
  const C = bell(soft), E = bell(ends), at = (i) => `clamp(p + ivec2(${way[0] * i}, ${way[1] * i}), ivec2(0), last)`;
  let sum = '';
  for (let i = -reach; i <= reach; i++) {
    const c = C[Math.abs(i)], e = E[Math.abs(i)];
    sum += from === 'uSoft' ? `  k = texelFetch(uSoft, ${at(i)}, 0); if (sound(k)) { soft += k * ${f(c)}; ends += k.a * ${f(e)}; } else lost += vec2(${f(c)}, ${f(e)});\n`
      : `${c ? `  soft += texelFetch(uSoft, ${at(i)}, 0) * ${f(c)};` : ' '} ends += texelFetch(uEnds, ${at(i)}, 0).r * ${f(e)};\n`;
  }
  return new Quad(new THREE.ShaderMaterial({ name: 'sea-picture', glslVersion: THREE.GLSL3, uniforms: { uSoft: { value: null }, uEnds: { value: null } }, vertexShader: QUAD_VERT, fragmentShader: /* glsl */ `
uniform sampler2D uSoft, uEnds;
layout(location = 0) out highp vec4 outSoft;
layout(location = 1) out highp vec4 outEnds;
bool sound(vec4 k) { return all(lessThan(floatBitsToUint(k) & 0x7fffffffu, uvec4(0x7f800000u))); } // (by its bits: a compiler may take isnan for never)
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(uSoft, 0) - 1;
  vec4 soft = vec4(0.0), k;
  float ends = 0.0;
  vec2 lost = vec2(0.0);
${sum}  outSoft = soft / max(1.0 - lost.x, 0.01); outEnds = vec4(ends / max(1.0 - lost.y, 0.01));
}` }));
};

export class SeaPicture {
  /** `width`: how many pixels across. A row of dashes is about two of them tall at 384. */
  constructor(renderer, width) {
    this.renderer = renderer;
    this.width = width;
    this.off = false; // (left out for now: debug-render.js)
    this.target = new THREE.WebGLRenderTarget(width, width, { type: THREE.HalfFloatType, samples: SAMPLES });
    this.target.texture.name = 'render:mirrored';
    const soft = () => { const t = new THREE.WebGLRenderTarget(width, width, { type: THREE.HalfFloatType, depthBuffer: false, count: 2 }), E = t.textures[1]; E.format = THREE.RedFormat; E.type = THREE.UnsignedByteType; return t; };
    this.along = soft(); this.soft = soft(); // (blurred one way, and both)
    const [row, across, ends] = MIRROR.blur;
    this.blurs = [blurry([1, 0], row, ends, 'uSoft'), blurry([0, 1], across, ends, 'uEnds')];
    this.eye = new THREE.PerspectiveCamera();
    this.eye.name = MIRRORED;
    this.eye.matrixAutoUpdate = this.eye.matrixWorldAutoUpdate = false;
    this.hidden = [];
    this.show();
  }

  /** The sea mirrors this one. */
  show() { [mirrorUniforms.uMirrored.value, mirrorUniforms.uMirrorEnds.value] = this.soft.textures; }

  /** Before each picture of `view`: draw it, if there is a sea in it to mirror anything. */
  draw(view) {
    const { scene, camera: cam } = view, sea = scene.children.find((o) => o.name === 'ocean');
    mirrorUniforms.uMirrorSeen.value = 0;
    if (this.off || !sea?.visible) return;
    if (cam.parent) cam.updateWorldMatrix(true, false); else cam.updateMatrixWorld();
    // (the sea is mirrored in the level the ship floats at, so that a swell doesn't part her from her reflection)
    const at = _at.setFromMatrixPosition(cam.matrixWorld), ship = scene.children.find((o) => o.name === 'boat' && o.visible), level = ship?.position.y || 0;
    if (at.y <= level + 0.1) return;
    this.aim(cam, level);
    this.find(ship, level);
    this.leaveOut(scene, sea, at);
    const R = this.renderer, clears = R.autoClear, shadows = R.shadowMap.autoUpdate, back = scene.background, color = R.state.buffers.color;
    const height = Math.max(8, Math.round(this.width / cam.aspect));
    if (this.target.height !== height) for (const t of [this.target, this.along, this.soft]) t.setSize(this.width, height);
    scene.background = null; R.autoClear = false; R.shadowMap.autoUpdate = false;
    drawing.drawn.value = this.width / R.getDrawingBufferSize(_size).x;
    showCast(false);
    showInk(false);
    try {
      R.setRenderTarget(this.target);
      color.setMask(true);
      color.setClear(0, 0, 0, 0);
      R.clear(true, true, false);
      R.render(scene, this.eye);
      this.blur(R);
      mirrorUniforms.uMirrorSeen.value = 1;
    } finally {
      R.setRenderTarget(null);
      showCast(true);
      showInk(true);
      for (const o of this.hidden) o.visible = true;
      this.hidden.length = 0;
      drawing.drawn.value = 1;
      scene.background = back; R.autoClear = clears; R.shadowMap.autoUpdate = shadows;
    }
  }

  blur(R) {
    const [a, b] = this.blurs, U = b.material.uniforms;
    a.material.uniforms.uSoft.value = this.target.texture;
    a.draw(R, this.along);
    [U.uSoft.value, U.uEnds.value] = this.along.textures;
    b.draw(R, this.soft);
  }

  /** The eye under the water: `cam` turned over in the level of the sea. Its picture is upside down, which keeps every face the right way round. */
  aim(cam, level) {
    const eye = this.eye, W = eye.matrixWorld.copy(cam.matrixWorld), w = W.elements;
    for (const c of [0, 4, 8]) w[c + 1] *= -1;
    w[13] = 2 * level - w[13];
    for (const r of [4, 5, 6]) w[r] *= -1;
    eye.matrixWorldInverse.copy(W).invert();
    eye.near = cam.near; eye.far = cam.far; eye.fov = cam.fov; eye.aspect = cam.aspect;
    const P = eye.projectionMatrix.copy(cam.projectionMatrix), p = P.elements;
    p[9] *= -1;
    mirrorUniforms.uMirrorView.value.multiplyMatrices(P, eye.matrixWorldInverse);
    mirrorUniforms.uMirrorEye.value.setFromMatrixPosition(W);
    // its near side laid along the water (Lengyel's oblique near plane, as three's own Reflector has it)
    _plane.setComponents(0, 1, 0, -level - CLEAR).applyMatrix4(eye.matrixWorldInverse);
    const c = _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    _q.set((Math.sign(c.x) + p[8]) / p[0], (Math.sign(c.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    c.multiplyScalar(2 / c.dot(_q));
    p[2] = c.x; p[6] = c.y; p[10] = c.z + 1; p[14] = c.w;
    eye.projectionMatrixInverse.copy(P).invert();
  }

  /** Where `ship` is, seen from there: the rows round her are hers (sea-mirror.js, HERS). */
  find(ship, level) {
    const E = mirrorUniforms.uMirrorEye.value, x = ship ? ship.position.x - E.x : 0, z = ship ? ship.position.z - E.z : 0, far = Math.hypot(x, z);
    if (far < 2) { mirrorUniforms.uMirrorShip.value.set(0, 0, 1, -1e3); return; } // (none, or you are aboard her)
    const w = ship.matrixWorld.elements, across = Math.abs(w[8] * z - w[10] * x) / (Math.hypot(w[8], w[10]) * far); // (0: end on; 1: broadside on)
    mirrorUniforms.uMirrorShip.value.set(Math.atan2(x, z), (level - E.y) / far - HERS.rise, far, HERS.wide[0] + HERS.wide[1] * across);
  }

  /** What isn't mirrored: the sea, the sky and its clouds, rain and sparks, what lies on the water, outlines, land too far off, a ship's small parts, and what an island says isn't (`userData.unmirrored`). */
  leaveOut(scene, sea, at) {
    const hide = (o) => { if (o.visible) { o.visible = false; this.hidden.push(o); } };
    for (const o of scene.children) {
      if (!o.visible) continue;
      const m = o.material, far = o.name === 'island' && Math.hypot(o.position.x - at.x, o.position.z - at.z) > FAR;
      if (o === sea || far || (m && (m.transparent || m.isShaderMaterial || !o.isMesh))) hide(o);
      else if (o.name === 'boat') o.traverseVisible((it) => { if (it.isMesh && size(it) < SMALL) hide(it); });
      else if (o.name === 'island') for (const part of o.children) for (const it of part.children) if (it.userData.unmirrored) hide(it);
    }
  }
}
/** The radius of a mesh as it stands in the world. */
function size(mesh) {
  const geo = mesh.geometry, w = mesh.matrixWorld.elements;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  return geo.boundingSphere.radius * Math.hypot(w[0], w[1], w[2]);
}
const _at = new THREE.Vector3(), _size = new THREE.Vector2(), _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _q = new THREE.Vector4();
