// The scene as the sea mirrors it (docs/rendering-plan.md, 25.8): a small picture of the ship, the land and whatever else
// stands over the water, drawn before each frame from where the eye would be if it were under the sea looking up. sea-mirror.js paints with it.
//
// It is drawn, and not found in the picture on screen, because that comes and goes: what leaves the top of the screen, or goes
// behind the mast, would take its reflection with it. Here nothing depends on where you look.
//
// The colour is multiplied by the alpha, which says how much of a pixel has anything in it (0: only sky), so both can be blurred
// alike: its smaller sizes (mipmaps) are the blur. What lies on the water or is only the sky is left out, and so is what is
// under the water: the near side of the camera is laid along the sea.
import * as THREE from 'three';
import { drawing } from './drawing.js';
import { mirrorUniforms } from './sea-mirror.js';
import { showCast } from '../sea-shadow.js';
import { showInk } from '../toon.js';

const FAR = 1500;    // m: an island further off than this isn't drawn (what the sea mirrors has faded by then: MIRROR.far)
const SMALL = 0.7;   // m: a part of a ship smaller than this across its middle isn't drawn: a pixel or less of it would show, and they are half of her
const CLEAR = 0.06;  // m: what stands less than this out of the water is left out

export class SeaPicture {
  /** `width`: how many pixels across. A row of dashes is about three of them tall at 512. */
  constructor(renderer, width) {
    this.renderer = renderer;
    this.width = width;
    this.off = false; // (left out for now: debug-render.js)
    this.target = new THREE.WebGLRenderTarget(width, width, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.target.texture.name = 'render:mirrored';
    this.eye = new THREE.PerspectiveCamera();
    this.eye.matrixAutoUpdate = this.eye.matrixWorldAutoUpdate = false;
    this.hidden = [];
    mirrorUniforms.uMirrored.value = this.target.texture;
  }

  /** Before each picture of `view`: draw it, if there is a sea in it to mirror anything. */
  draw(view) {
    const { scene, camera: cam } = view, sea = scene.children.find((o) => o.name === 'ocean');
    mirrorUniforms.uMirrorSeen.value = 0;
    if (this.off || !sea?.visible) return;
    if (cam.parent) cam.updateWorldMatrix(true, false); else cam.updateMatrixWorld();
    // (the sea is mirrored in the level the ship floats at, so that a swell doesn't part her from her reflection)
    const at = _at.setFromMatrixPosition(cam.matrixWorld), level = scene.children.find((o) => o.name === 'boat' && o.visible)?.position.y || 0;
    if (at.y <= level + 0.1) return;
    this.aim(cam, level);
    this.leaveOut(scene, sea, at);
    const R = this.renderer, clears = R.autoClear, shadows = R.shadowMap.autoUpdate, back = scene.background, color = R.state.buffers.color;
    const height = Math.max(8, Math.round(this.width / cam.aspect));
    if (this.target.height !== height) this.target.setSize(this.width, height);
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
