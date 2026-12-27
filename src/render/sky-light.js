// Light from the sky. The sky dome (sky.js) is drawn into a small cube, one face a frame, and two things are made of it:
//
//   the ambient      the light in the shade, as nine numbers on a LightProbe that stands in for the sky's hemisphere
//                    light: each side of a thing takes the colour of the sky it faces (sky-rules.js: how much, how bright)
//   the reflections  what is smooth mirrors the cube, in steps (toon-light.js reads it: `skyUniforms`)
//
// The sun and the moon are left out of the cube, as each is a light already; so are the stars and lightning. Below the
// horizon is the sea's colour, or the ground's ashore. A view with no sky (under water, the creator, the paint yard's
// preview) has fixed light of its own: a cube painted once from that light, and an ambient that comes to exactly what it was.
//
// fx.js builds one for a setting with the effect `skylight`. Low hasn't, and keeps its hemisphere light.
import * as THREE from 'three';
import { Quad } from './quad.js';
import { SKY, project, fromHemi, ambientOf, belowOf, lum } from './sky-rules.js';

/** What the toon material reads: the cube, how bright it is on the whole (what a reflection's steps are measured by), and whether there is one. */
export const skyUniforms = { uSkyCube: { value: null }, uSkyMean: { value: 1 }, uSkyOn: { value: 0 } };

const FACE_VERT = /* glsl */ `
uniform vec3 uAcross;
uniform vec3 uUp;
uniform vec3 uOut;
varying vec3 vDir;
void main() { vDir = uOut + uAcross * position.x + uUp * position.y; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
// (which way each face's texture runs: faceDir in sky-rules.js)
const FACES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
// The fixed cubes, each from the hemisphere light of the view it is for: above, at the horizon, below.
const FIXED = { studio: ['#dcefff', '#ffffff', '#47607a'], yard: ['#fff4e0', '#ffffff', '#50607a'], under: ['#9fe4ee', '#3f9fb4', '#12485c'] };
const half = THREE.DataUtils.fromHalfFloat;

const newCube = () => new THREE.WebGLCubeRenderTarget(SKY.size, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

export class SkyLight {
  constructor(renderer) {
    this.renderer = renderer;
    this.cube = newCube();
    this.fixed = {};               // the cubes painted once, by name
    this.probe = new THREE.LightProbe();
    this.probe.name = 'sky-light';
    this.faces = Array.from({ length: 6 }, () => new Float64Array(27)); // each face's nine, as last read back
    this.sky = new Float64Array(27);  // the six together…
    this.now = new Float64Array(27);  // …and eased: what is on the probe, but for its brightness
    this.hemi = new Float64Array(27); this.out = new Float64Array(27);
    this.pixels = new Uint16Array(SKY.size * SKY.size * 4);
    this.face = 0;
    this.scene = null;             // the scene of the last frame
    this.reading = false;
    this.off = false;              // (left out for now: debug-render.js)
    this.below = new THREE.Color();
    this.night = 0;
  }

  /** The dome's own shader and numbers, looked at from the middle of a cube (`CUBE` in sky.js), or a fixed light's. */
  painter(env, fixed = null) {
    const own = { uBelow: { value: fixed ? new THREE.Color(fixed[2]) : this.below }, uAcross: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uOut: { value: new THREE.Vector3() } };
    const uniforms = fixed ? THREE.UniformsUtils.clone(env.uniforms) : { ...env.uniforms };
    if (fixed) { uniforms.uTop.value.set(fixed[0]); uniforms.uHorizon.value.set(fixed[1]); for (const k of ['uGolden', 'uNight', 'uCover', 'uFlash', 'uAurora']) uniforms[k].value = 0; uniforms.uOvercast.value = 1; }
    return new Quad(new THREE.ShaderMaterial({ name: 'sky-cube', uniforms: { ...uniforms, ...own }, vertexShader: FACE_VERT, fragmentShader: env.sky.material.fragmentShader, defines: { OCT: 3, BANDS: 2, CUBE: 1 } }));
  }

  paint(quad, cube, face) {
    const U = quad.material.uniforms, [a, u, o] = FACES[face];
    U.uAcross.value.set(...a); U.uUp.value.set(...u); U.uOut.value.set(...o);
    this.renderer.setRenderTarget(cube, face);
    this.renderer.render(quad.scene, quad.eye);
    this.renderer.setRenderTarget(null);
  }

  /** The cube for a fixed light, painted the first time it is asked for. */
  fixedCube(name, env) {
    if (this.fixed[name]) return this.fixed[name];
    const cube = this.fixed[name] = newCube(), quad = this.painter(env, FIXED[name]);
    for (let f = 0; f < 6; f++) this.paint(quad, cube, f);
    quad.dispose();
    return cube;
  }

  /** Read by whatever is drawn next: the live sky's cube, or a fixed one. */
  use(name, env) {
    skyUniforms.uSkyCube.value = (name ? this.fixedCube(name, env) : this.cube).texture;
    skyUniforms.uSkyOn.value = 1;
    if (name) { const [a, b, c] = FIXED[name].map((h) => { _c.set(h); return lum(_c.r, _c.g, _c.b); }); skyUniforms.uSkyMean.value = (a + b + c) / 3; }
    else skyUniforms.uSkyMean.value = Math.max(lum(this.sky[0], this.sky[1], this.sky[2]) * 0.282095, 1e-3);
  }

  /** Take the nine of a face from `pixels`. */
  take(face) {
    const P = this.pixels, n = SKY.size;
    project(face, (col, row) => { const i = (row * n + col) * 4; return [half(P[i]), half(P[i + 1]), half(P[i + 2])]; }, this.faces[face]);
    this.sky.fill(0);
    for (const F of this.faces) for (let i = 0; i < 27; i++) this.sky[i] += F[i];
  }

  /**
   * Before each picture. `fixed`: the view has no sky, and which light it has instead. `ashore`: land is below the
   * horizon. `whole`: all six faces at once, and no easing: the first picture of a view, and one drawn only once.
   */
  update(env, scene, { fixed = null, ashore = false, dt = 1 / 60, whole = false } = {}) {
    if (this.off) return;
    const R = this.renderer, H = env.hemi, n = SKY.size;
    if (H.parent && this.probe.parent !== H.parent) H.parent.add(this.probe);
    H.visible = false; this.probe.visible = true; // (the probe is the hemisphere light now)
    if (fixed !== 'studio') {
      const I = H.intensity, s = H.color, g = H.groundColor;
      fromHemi([s.r * I, s.g * I, s.b * I], [g.r * I, g.g * I, g.b * I], this.hemi);
      if (fixed) this.out.set(this.hemi);
      else {
        const t = env.uniforms.uTop.value, z = env.uniforms.uHorizon.value;
        belowOf([g.r, g.g, g.b], [s.r, s.g, s.b], (lum(t.r, t.g, t.b) + lum(z.r, z.g, z.b)) / 2, ashore, _b); this.below.setRGB(..._b);
        this.quad ||= this.painter(env);
        whole ||= scene !== this.scene;
        if (whole) {
          for (let f = 0; f < 6; f++) { this.paint(this.quad, this.cube, f); R.readRenderTargetPixels(this.cube, 0, 0, n, n, this.pixels, f); this.take(f); }
          this.now.set(this.sky); this.night = env.night;
        } else {
          const f = this.face = (this.face + 1) % 6;
          this.paint(this.quad, this.cube, f);
          if (!this.reading) {
            this.reading = true;
            R.readRenderTargetPixelsAsync(this.cube, 0, 0, n, n, this.pixels, f).then(() => this.take(f), () => {}).finally(() => { this.reading = false; });
          }
          const k = 1 - Math.exp((-3 * dt) / SKY.ease);
          for (let i = 0; i < 27; i++) this.now[i] += (this.sky[i] - this.now[i]) * k;
          this.night += (env.night - this.night) * k;
        }
        this.scene = scene;
        // (its brightness isn't eased: a flash of lightning is on everything at once)
        ambientOf(this.now, this.hemi, this.night, this.out);
      }
      const C = this.probe.sh.coefficients;
      for (let i = 0; i < 9; i++) C[i].set(this.out[i * 3], this.out[i * 3 + 1], this.out[i * 3 + 2]);
    }
    this.use(fixed, env);
  }

  /** Give the hemisphere light its work back (effects switched off). */
  rest(env) {
    env.hemi.visible = true; this.probe.visible = false;
    skyUniforms.uSkyOn.value = 0;
    this.scene = null;
  }
}
const _c = new THREE.Color(), _b = [0, 0, 0];
