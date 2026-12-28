// The order a frame is drawn in, and the pictures it goes through:
//
//   scene    everything, drawn at `draw` of the canvas's size (with TAA, a fraction of a pixel off each time)
//    ├ contact  …once its toon things are drawn and before anything else is: where they touch, laid over them (contact.js)
//    └ behind   …a copy of it as it stood before the sea was drawn, colour and depth, for the sea to mirror (25.8;
//               `copy`: nothing reads it yet, so no setting asks for it)
//   motion   where the things that move were a frame ago (motion.js)
//   inked    the scene with its ink, and how everything has moved (ink.js)
//   full     the frames so far, blended into one steady picture at the canvas's size (taa.js)
//    ├ soft     …with what is far off out of focus, in the creator and from a town's bench (soft-focus.js)
//    └ smeared  …and smeared along the way things move, in a hard turn, a slide or a run (motion-blur.js)
//   screen   bloom, a low sun's shafts of light (light-shafts.js), exposure, tone and mood (finish.js), then SMAA for a setting without TAA
//
// fx.js builds one for a setting that has any effect on a picture and calls render() each frame; settle() is for a
// picture drawn once (the gallery, debug.frame()). After a cut (another scene or camera, a jump, a resize) nothing of the frames before
// is any use: it is noticed here, so nobody has to say.
import * as THREE from 'three';
import { Quad, QUAD_VERT } from './quad.js';
import { drawing, INK_PIXELS, INK_FROM } from './drawing.js';
import { Ink } from './ink.js';
import { Motion } from './motion.js';
import { Taa, jitter, JITTERS } from './taa.js';
import { buildFinish, buildSmaa } from './finish.js';
import { Contact } from './contact.js';
import { MotionBlur } from './motion-blur.js';
import { SoftFocus } from './soft-focus.js';
import { LightShafts } from './light-shafts.js';

// A camera that has gone further than this in one frame (m, or the cosine of how far it has turned) has been moved, not steered.
const JUMP = { metres: 12, turn: Math.cos((35 * Math.PI) / 180), fov: 12 };

const COPY_FRAG = /* glsl */ `
#include <common>
#include <dithering_pars_fragment>
uniform sampler2D uFrom;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(uFrom, vUv).rgb, 1.0); 
#include <colorspace_fragment>
#include <dithering_fragment>
}`;

/** A picture to draw the scene into: HDR colour, and its depth as a texture. */
function sceneTarget(name) {
  const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
  t.texture.name = `render:${name}`;
  return t;
}

export class Pipeline {
  /** `f`: which parts to run (fx.js, fxFlags), and `f.draw`, the share of the canvas's width and height the scene is drawn at (drawAt changes it). */
  constructor(renderer, camera, f) {
    this.renderer = renderer;
    this.f = f;
    this.out = new Set(); // parts left out for now, by name (parts(): what each one costs)
    this.scene = sceneTarget('scene');
    this.behind = f.copy ? sceneTarget('behind') : null;
    this.contact = f.occlusion || f.contact ? new Contact(f) : null;
    this.ink = new Ink({ edges: f.edges, flow: f.taa });
    const inked = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, count: f.taa ? 2 : 1 });
    this.inked = inked();
    if (f.taa) {
      this.taa = new Taa();
      this.mover = new Motion();
      // (the scene's own depth, to draw the movers inside; a third channel for what motion blur leaves sharp)
      this.motion = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: f.blur ? THREE.RGBAFormat : THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: this.scene.depthTexture });
      this.before = inked(); // (the last frame's: they take turns)
      for (const t of [this.inked, this.before]) t.textures[1].minFilter = t.textures[1].magFilter = THREE.NearestFilter;
    }
    const F = buildFinish(renderer, camera, f);
    this.finish = F.pass; this.grade = F.grade;
    this.blur = f.blur ? new MotionBlur() : null;
    this.soft = f.soft ? new SoftFocus(f.softAt) : null;
    this.shafts = f.shafts ? new LightShafts(F.grade) : null;
    if (f.smaa) {
      this.smaa = buildSmaa(renderer, camera, f.draw === 1);
      this.toned = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
      this.edged = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    }
    this.copy = new Quad(new THREE.ShaderMaterial({ name: 'copy', dithering: true, uniforms: { uFrom: { value: null } }, vertexShader: QUAD_VERT, fragmentShader: COPY_FRAG }));
    this.shift = [0, 0];
    this.frame = 0;         // since the last cut
    this.last = null;       // the scene and camera of the last frame…
    this.eye = new THREE.Vector3(); this.way = new THREE.Vector3(); // …and where the camera was, which way it looked
    this.now = new THREE.Matrix4(); this.was = new THREE.Matrix4(); // world to picture, this frame and the last, without the jitter
    this.setSize();
  }

  /** The canvas has a new size. */
  setSize() {
    const full = this.renderer.getDrawingBufferSize(_size), w = Math.max(1, full.x), h = Math.max(1, full.y);
    const sw = Math.max(1, Math.round(w * this.f.draw)), sh = Math.max(1, Math.round(h * this.f.draw));
    if (this.full?.x === w && this.full.y === h) return;
    this.full = { x: w, y: h };
    for (const t of [this.scene, this.behind, this.motion, this.inked, this.before, this.toned, this.edged]) t?.setSize(sw, sh);
    this.contact?.setSize(sw, sh, true);
    this.taa?.setSize(w, h);
    this.blur?.setSize(w, h);
    this.soft?.setSize(w, h);
    this.shafts?.setSize(sw, sh);
    // (with TAA the picture is finished at the canvas's size; without, at the size it was drawn, so SMAA sees its own pixels)
    const [fw, fh] = this.smaa ? [sw, sh] : [w, h];
    this.finish?.setSize(fw, fh); this.smaa?.setSize(fw, fh);
    this.cut();
  }

  /**
   * Draw the scene at this share of the canvas from now on (fx.js: High, while frames run slow). It is no cut: the full picture so far is at the
   * canvas's size and stays, and what the last frame left at the old size is kept until the next has read it (`fit`, in render and in contact.js).
   */
  drawAt(share) {
    if (share === this.f.draw) return;
    this.f.draw = share;
    const sw = Math.max(1, Math.round(this.full.x * share)), sh = Math.max(1, Math.round(this.full.y * share));
    for (const t of [this.scene, this.behind, this.motion]) t?.setSize(sw, sh);
    this.contact?.setSize(sw, sh, false);
    this.shafts?.setSize(sw, sh);
  }

  /** Forget the frames so far. */
  cut() { this.frame = 0; this.last = null; }

  /** Is this view the last one carried on? */
  carriesOn(view, cam) {
    const L = this.last, e = cam.matrixWorld.elements;
    _at.set(e[12], e[13], e[14]); _to.set(-e[8], -e[9], -e[10]).normalize();
    const on = !!L && L.scene === view.scene && L.camera === cam && Math.abs(L.fov - cam.fov) < JUMP.fov
      && _at.distanceTo(this.eye) < JUMP.metres && _to.dot(this.way) > JUMP.turn;
    this.eye.copy(_at); this.way.copy(_to);
    this.last = { scene: view.scene, camera: cam, fov: cam.fov };
    return on;
  }

  drawScene(view, cam) {
    const R = this.renderer, gl = R.getContext(), color = R.state.buffers.color;
    R.setRenderTarget(this.scene);
    color.setMask(true);
    color.setClear(0, 0, 0, 0); // (three sets its own again at its next draw)
    R.clear(true, true, false);
    drawing.drawn.value = this.f.draw;
    if (this.taa) { drawing.fine.value = this.f.draw; drawing.trust.value = 1; drawing.gl = gl; gl.colorMask(true, true, true, false); }
    if (this.behind) drawing.beforeSea = () => this.copyBehind(gl);
    const draw = () => R.render(view.scene, cam);
    try { if (this.contact && !this.out.has('contact')) this.contact.during(R, view.scene, this.scene, draw); else draw(); } finally {
      if (this.taa) gl.colorMask(true, true, true, true);
      drawing.drawn.value = 1; drawing.fine.value = 1; drawing.trust.value = 0; drawing.gl = null; drawing.beforeSea = null;
    }
  }

  /** The scene as it stands, solid things all drawn and the sea not yet: into `behind`, in the middle of the draw. */
  copyBehind(gl) {
    const R = this.renderer, B = this.behind;
    if (!R.properties.get(B).__webglFramebuffer) R.initRenderTarget(B);
    const from = R.properties.get(this.scene).__webglFramebuffer, to = R.properties.get(B).__webglFramebuffer;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    if (drawing.gl) gl.colorMask(true, true, true, true);
    gl.blitFramebuffer(0, 0, B.width, B.height, 0, 0, B.width, B.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    if (drawing.gl) gl.colorMask(true, true, true, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, from); // (as three left it, so what it remembers is still true)
  }

  /** Draw a frame. `quiet`: one that only TAA will see (settle). */
  render(view, dt, quiet = false) {
    const R = this.renderer, cam = view.camera, P = cam.projectionMatrix.elements, clears = R.autoClear;
    const taa = this.taa && !this.out.has('taa');
    R.autoClear = false;
    if (cam.parent) cam.updateWorldMatrix(true, false); else cam.updateMatrixWorld();
    const cut = !this.carriesOn(view, cam);
    if (cut) this.frame = 0;
    this.grade?.ease(dt, cut);
    if (taa) {
      this.was.copy(this.now);
      this.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      jitter(this.frame, this.shift);
      // (what is ahead has a negative z, so this moves the picture by `shift` pixels, up and to the right)
      P[8] -= (2 * this.shift[0]) / this.scene.width; P[9] -= (2 * this.shift[1]) / this.scene.height;
    }
    // (kept until what has moved is drawn as well: the ink there has to be as wide as the ink in the scene)
    drawing.ink.value = this.taa ? (INK_PIXELS * 2) / (P[5] * Math.max(this.full.y, INK_FROM)) : 0;
    if (this.contact) this.contact.keep = !!taa && !cut;
    try {
      this.drawScene(view, cam);
      if (taa) {
        if (!this.out.has('motion')) this.mover.look(R, view.scene, this.now, this.was, cut); else this.mover.movers.length = 0;
        this.mover.draw(R, this.motion, cam);
      }
    } finally {
      drawing.ink.value = 0;
      if (taa) { P[8] += (2 * this.shift[0]) / this.scene.width; P[9] += (2 * this.shift[1]) / this.scene.height; }
    }
    let picture = this.scene;
    if (taa || !this.out.has('ink')) {
      if (taa) {
        [this.inked, this.before] = [this.before, this.inked];
        const U = this.ink.uniforms;
        U.uMotion.value = this.motion.texture;
        U.uBack.value.multiplyMatrices(cut ? this.now : this.was, _inv.copy(this.now).invert());
        U.uShift.value.set(this.shift[0] / this.scene.width, this.shift[1] / this.scene.height);
      }
      if (this.inked.width !== this.scene.width || this.inked.height !== this.scene.height) this.inked.setSize(this.scene.width, this.scene.height); // (drawAt)
      this.ink.draw(R, this.scene, this.inked, cam);
      picture = this.inked;
    }
    // (asked before the frames are blended: TAA then says how far each pixel has moved, in alpha)
    const smears = !!this.blur && !quiet && taa && !this.out.has('blur') && this.blur.ready(dt, cut);
    if (taa) picture = this.taa.draw(R, this.inked, this.before, this.shift, cut, smears);
    if (!quiet) {
      this.shafts?.draw(R, picture, this.scene, cam);
      if (this.soft) picture = this.soft.draw(R, picture, view, cam, this.scene);
      if (smears) picture = this.blur.draw(R, picture, this.inked.textures[1], dt);
      this.show(picture, cam, dt);
    }
    this.frame++;
    R.autoClear = clears;
  }

  /** Finish a picture and put it on the screen. */
  show(picture, cam, dt) {
    const R = this.renderer, smaa = this.smaa && !this.out.has('smaa');
    const run = (pass, from, to) => { pass.mainCamera = cam; pass.renderToScreen = !to; pass.render(R, from, to, dt); };
    let done = false;
    if (this.finish && !this.out.has('finish')) {
      const to = this.smaa ? this.toned : null; // (SMAA left out: the picture still has to grow to the canvas)
      run(this.finish, picture, to);
      picture = to; done = !to;
    }
    if (smaa) {
      // SMAA works on its own pixels, so a smaller picture is smoothed first and grown after
      const to = this.f.draw < 1 ? this.edged : null;
      run(this.smaa, picture, to);
      picture = to; done = !to;
    }
    if (!done) { this.copy.material.uniforms.uFrom.value = picture.texture; this.copy.draw(R, null); }
    R.setRenderTarget(null);
  }

  /** One picture of a view that is standing still, as it looks once TAA has come to rest: the same every time. */
  settle(view, dt) {
    this.cut();
    const shadows = this.renderer.shadowMap, was = shadows.autoUpdate;
    for (let k = 0; k < JITTERS; k++) {
      this.render(view, dt, k < JITTERS - 1);
      shadows.autoUpdate = false; // (they are drawn once)
    }
    shadows.autoUpdate = was;
  }

  /** The parts that can be left out, for what each one costs (debug-render.js): by name, what leaves it out and hands back what puts it back. (The colours are wrong without TAA: the picture is still as the ink pass hands it over. It is for the clock, not the eye.) */
  parts() {
    const C = this.contact;
    let short = C?.lookShort && { 'contact shadows': () => { C.short = true; return () => { C.short = false; }; } };
    const names = { 'where things touch': C && 'contact', 'motion buffer': this.taa && 'motion', taa: this.taa && 'taa', ink: !this.taa && 'ink', 'bloom + grade + tone': this.finish && 'finish', smaa: this.smaa && 'smaa' };
    const lens = (P) => () => { P.out = true; return () => { P.out = false; }; };
    if (this.blur?.want) names['motion blur'] = 'blur';
    if (this.soft) short = { ...short, 'soft background': lens(this.soft) };
    if (this.shafts) short = { ...short, 'light shafts': lens(this.shafts) };
    return { ...Object.fromEntries(Object.entries(names).filter(([, k]) => k).map(([name, k]) => [name, () => { this.out.add(k); return () => { this.out.delete(k); }; }])), ...short };
  }
}
const _size = new THREE.Vector2(), _at = new THREE.Vector3(), _to = new THREE.Vector3(), _inv = new THREE.Matrix4();
