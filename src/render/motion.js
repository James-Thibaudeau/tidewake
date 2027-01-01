// The motion buffer: how far each thing that moves has moved on the picture since the last frame. TAA reads it to
// find where a pixel was (taa.js, by way of ink.js), and motion blur which way to smear it (motion-blur.js).
//
// What stands still isn't in it (`STILL`): its motion is the camera's, which the depth says well enough. Movers are
// found, not listed: anything solid drawn this frame whose place has changed since the last, with nothing to tag and
// nothing to forget. They are drawn again here, inside the depth the scene left, with a shader that knows
// where each point is and where it was: by the thing's own place, its bones (people, creatures), its instance's
// (the kraken's arms) or its points, where the page itself moves them (sails, flags, clothes). What a shader of its own
// moves (the sea) counts as standing still; TAA's own care takes up what is left. So does an instanced mesh that says `userData.still`: its
// list is another one from frame to frame, and nothing in it moves (plants.js).
//
// `yours`: you and your ship, which motion blur leaves sharp. While it wants them (null otherwise) everything under those is drawn here, moved or
// not, and says so in the third channel.
import * as THREE from 'three';
import { drawing, INK_WIDTH_GLSL, INK_TO_EYE } from './drawing.js';

/** What the buffer holds where nothing moves: no motion is this big (a whole picture's width is 1). */
export const STILL = 8;

const MOST_PARTS = 1024; // instances: a bigger crowd counts as standing still
const MOST_POINTS = 20000; // …and so does a bigger shape whose points move

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform mat4 uNow; // from the thing's own space to the picture, now and a frame ago, without the jitter
uniform mat4 uWas;
varying vec4 vNow;
varying vec4 vWas;
#ifdef INK_HULL
${INK_WIDTH_GLSL}
uniform float uOutline;
attribute vec3 outlineNormal;
#endif
#ifdef OWN_POINTS
attribute vec3 wasPosition;
#endif
#if defined(USE_SKINNING) || defined(USE_INSTANCING)
uniform highp sampler2D uParts; // each bone's or instance's matrix, a frame ago
mat4 wasPart(int i) {
  int w = textureSize(uParts, 0).x, k = i * 4;
  ivec2 at = ivec2(k % w, k / w);
  return mat4(texelFetch(uParts, at, 0), texelFetch(uParts, at + ivec2(1, 0), 0), texelFetch(uParts, at + ivec2(2, 0), 0), texelFetch(uParts, at + ivec2(3, 0), 0));
}
#endif
void main() {
  vec4 now = vec4(position, 1.0);
#ifdef INK_HULL
${INK_TO_EYE}
  now.xyz += (dot(outlineNormal, outlineNormal) > 1e-8 ? outlineNormal : normalize(normal)) * inkWidth(uOutline, inkToEye, position);
#endif
  vec4 was = now;
#ifdef OWN_POINTS
  was.xyz += wasPosition - position;
#endif
#ifdef USE_SKINNING
  vec4 rest = bindMatrix * now;
  now = bindMatrixInverse * (getBoneMatrix(skinIndex.x) * rest * skinWeight.x + getBoneMatrix(skinIndex.y) * rest * skinWeight.y
      + getBoneMatrix(skinIndex.z) * rest * skinWeight.z + getBoneMatrix(skinIndex.w) * rest * skinWeight.w);
  was = bindMatrixInverse * (wasPart(int(skinIndex.x)) * rest * skinWeight.x + wasPart(int(skinIndex.y)) * rest * skinWeight.y
      + wasPart(int(skinIndex.z)) * rest * skinWeight.z + wasPart(int(skinIndex.w)) * rest * skinWeight.w);
#endif
#ifdef USE_INSTANCING
  now = instanceMatrix * now;
  was = wasPart(gl_InstanceID) * was;
#endif
  vNow = uNow * vec4(now.xyz, 1.0);
  vWas = uWas * vec4(was.xyz, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(now.xyz, 1.0);
}`;
const FRAG = /* glsl */ `
uniform float uYours;
varying vec4 vNow;
varying vec4 vWas;
void main() {
  if (vWas.w <= 1e-4) discard;
  gl_FragColor = vec4((vNow.xy / vNow.w - vWas.xy / vWas.w) * 0.5, uYours, 1.0);
}`;

const under = (o, roots) => { for (let p = o; p; p = p.parent) if (roots.includes(p)) return true; return false; };
const same = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-7) return false; return true; };

/** A copy of a list of matrices as a texture, four texels to each. */
function partsTexture(array) {
  const w = Math.min(256, array.length / 4), h = Math.ceil(array.length / 4 / w), data = new Float32Array(w * h * 4);
  data.set(array);
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return tex;
}

export class Motion {
  constructor() {
    this.was = new WeakMap();   // a thing drawn → where it was, and on which frame
    this.parts = new WeakMap(); // its skeleton, or its instances' matrices → the same for them
    this.points = new WeakMap(); // a shape whose points the page moves → where they were
    this.kinds = new Map();     // the shader for each kind of thing
    this.movers = [];           // this frame's: { o, geometry, m (its material), now, was, parts, own (its points moved too), yours }
    this.yours = null;          // the things motion blur leaves sharp, with all they hold (fx.js), or null
    this.frame = 0;
    // three only draws inside a render: one thing that draws the rest when its turn comes
    const all = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial());
    all.frustumCulled = false;
    all.geometry.setDrawRange(0, 0);
    all.onBeforeRender = (renderer, scene, camera) => this.drawAll(renderer, scene, camera);
    this.scene = new THREE.Scene();
    this.scene.add(all);
  }

  /** The parts a thing is made of: { tex (as they were on the last frame), moved }, null if it has none, false if there are too many to follow. */
  partsOf(o) {
    const key = o.isSkinnedMesh ? o.skeleton : o.isInstancedMesh ? o.instanceMatrix : null;
    if (!key || o.userData.still) return null;
    if (o.isInstancedMesh && key.count > MOST_PARTS) return false;
    const list = o.isSkinnedMesh ? key.boneMatrices : key.array;
    let P = this.parts.get(key);
    if (!P || P.last.length !== list.length) this.parts.set(key, P = { last: list.slice(), tex: null, frame: this.frame, moved: false, version: key.version });
    if (P.frame !== this.frame) { // (once a frame, however many draw with them: a body and its ink)
      const seen = P.frame === this.frame - 1;
      P.moved = seen && (o.isSkinnedMesh ? P.last.some((v, i) => v !== list[i]) : P.version !== key.version);
      if (!seen) P.last.set(list);
      if (P.moved && !P.tex) P.tex = partsTexture(P.last);
      else if (P.tex) { P.tex.image.data.set(P.last); P.tex.needsUpdate = true; }
      if (P.moved) P.last.set(list);
      P.version = key.version; P.frame = this.frame;
    }
    return P;
  }

  /**
   * Has the page moved this shape's points since the last frame? Where they were is an attribute of the shape,
   * `wasPosition`. three sends it to the graphics card as it goes through the scene, at the start of the next frame: so
   * what is put in it now is, by then, a frame old, which is what it is for.
   */
  pointsMoved(geometry) {
    const at = geometry.attributes.position;
    let G = this.points.get(geometry);
    if (!G) { this.points.set(geometry, G = { version: at.version, was: null, frame: this.frame, moved: false }); return false; }
    if (G.frame === this.frame) return G.moved; // (another thing of the same shape)
    const changed = G.version !== at.version, big = at.isInterleavedBufferAttribute || at.itemSize !== 3 || at.count > MOST_POINTS;
    G.moved = changed && G.frame === this.frame - 1 && G.was?.count === at.count;
    if (changed && !big) {
      if (G.was?.count !== at.count) geometry.setAttribute('wasPosition', G.was = new THREE.BufferAttribute(new Float32Array(at.count * 3), 3));
      G.was.array.set(at.array.length === G.was.array.length ? at.array : at.array.subarray(0, G.was.array.length));
      G.was.needsUpdate = true;
    }
    G.version = at.version; G.frame = this.frame;
    return G.moved;
  }

  /** Go through what the frame just drawn had in it (three's own list), and note what has moved. `now`, `was`: the camera's matrices, unjittered. */
  look(renderer, scene, now, was, cut) {
    this.movers.length = 0;
    this.frame++;
    for (const { object: o, geometry, material: m } of renderer.renderLists.get(scene, 0).opaque) {
      // (a shader of its own is the sky, the sea and such, which go with the camera and don't move with it)
      if (!o.isMesh || (m.isShaderMaterial && !m.isMeshToonMaterial)) continue;
      const at = o.matrixWorld.elements, P = this.partsOf(o), own = this.pointsMoved(geometry);
      let R = this.was.get(o);
      if (!R) { this.was.set(o, { at: Float64Array.from(at), frame: this.frame }); continue; }
      const moved = !same(R.at, at), yours = !!this.yours && under(o, this.yours);
      if (!cut && R.frame === this.frame - 1 && (moved || own || P?.moved || yours) && P !== false) {
        R.now ||= new THREE.Matrix4(); R.before ||= new THREE.Matrix4();
        R.now.multiplyMatrices(now, o.matrixWorld);
        R.before.multiplyMatrices(was, _m.fromArray(R.at));
        if (P) P.tex ||= partsTexture(P.last);
        this.movers.push({ o, geometry, m, now: R.now, was: R.before, parts: P, own, yours });
      }
      if (moved) R.at.set(at);
      R.frame = this.frame;
    }
    return this.movers.length;
  }

  materialFor({ o, m, own }) {
    const ink = m.userData.width !== undefined, key = `${o.isSkinnedMesh ? 'bones' : o.isInstancedMesh ? 'crowd' : 'thing'}${ink ? ' ink' : ''}${m.userData.oneBone ? ' joined' : ''}${own ? ' cloth' : ''}${m.side}`;
    let K = this.kinds.get(key);
    if (!K) {
      const uniforms = { uNow: { value: null }, uWas: { value: null }, uYours: { value: 0 } };
      if (ink) { uniforms.uOutline = { value: 0 }; uniforms.uInkPixel = drawing.ink; }
      if (o.isSkinnedMesh || o.isInstancedMesh) uniforms.uParts = { value: null };
      // (drawn at the depth it already has: a hair nearer, so rounding can't lose it)
      K = new THREE.ShaderMaterial({ name: 'motion', uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: { ...(ink ? { INK_HULL: 1 } : {}), ...(m.userData.oneBone ? { ONE_BONE: 1 } : {}), ...(own ? { OWN_POINTS: 1 } : {}) }, side: m.side,
        depthWrite: false, blending: THREE.NoBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      this.kinds.set(key, K);
    }
    return K;
  }

  drawAll(renderer, scene, camera) {
    for (const M of this.movers) {
      const K = this.materialFor(M), U = K.uniforms;
      U.uNow.value = M.now; U.uWas.value = M.was; U.uYours.value = M.yours ? 1 : 0;
      if (U.uOutline) U.uOutline.value = M.m.userData.width;
      if (U.uParts) U.uParts.value = M.parts.tex;
      K.uniformsNeedUpdate = true;
      renderer.renderBufferDirect(camera, scene, M.geometry, K, M.o, null);
    }
  }

  /** Fill `target` (which has the scene's depth): STILL everywhere, and the movers over it. */
  draw(renderer, target, camera) {
    renderer.setRenderTarget(target);
    renderer.state.buffers.color.setClear(STILL, 0, 0, 1); // (three sets its own again at its next draw)
    renderer.clear(true, false, false);
    if (this.movers.length) renderer.render(this.scene, camera);
  }
}
const _m = new THREE.Matrix4();
