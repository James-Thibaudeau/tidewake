// The finish, in one pass over the full picture: bloom, the exposure, the tone curve and the mood of the hour and the
// weather (look.js has the numbers); and SMAA after it, for the settings without TAA. (The passes are the postprocessing
// library's.) On Ultra a low sun's shafts of light are added here too, after the bloom (light-shafts.js). Whatever pass is last on the way to the screen dithers: by half of the smallest step a screen can show, which ends the
// bands in a night sky.
import * as THREE from 'three';
import { EffectPass, Effect, BlendFunction, BloomEffect, SMAAEffect, SMAAPreset } from 'postprocessing';
import { isTouch } from '../config.js';
import { damp } from '../util.js';
import { BLOOM, EASE, LOOK_GLSL, freshMood, moodOf } from './look.js';
import { SHAFTS_GLSL, shaftUniforms } from './light-shafts.js';

const GRADE_FRAG = /* glsl */ `
${LOOK_GLSL}
uniform float uVignette;
#ifdef SHAFTS
${SHAFTS_GLSL}
#endif
#ifdef TONE
#include <tonemapping_pars_fragment>
#endif
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 d = uv - 0.5;
  vec3 c = max(inputColor.rgb, 0.0);
#ifdef SHAFTS
  c = withShafts(c, uv);
#endif
  c = c * uLight * (1.0 - dot(d, d) * uVignette);
#ifdef TONE
  c = TONE(c);
#else
  c = filmCurve(c);
#endif
  outputColor = vec4(inMood(c), inputColor.a);
}`;
const THREES = { neutral: 'NeutralToneMapping', agx: 'AgXToneMapping' }; // (to compare with: ?tone=)

/** Exposure, curve and mood. aim() says what the moment asks for, ease() goes there. */
class GradeEffect extends Effect {
  constructor(tone, shafts) {
    const U = { ...(shafts ? shaftUniforms() : {}), uLight: new THREE.Vector3(1, 1, 1), uShade: new THREE.Vector3(1, 1, 1), uBright: new THREE.Vector3(1, 1, 1), uDeep: 0.022, uSat: 1, uPunch: 0, uVignette: 0.55 };
    super('GradeEffect', GRADE_FRAG, {
      uniforms: new Map(Object.entries(U).map(([k, v]) => [k, new THREE.Uniform(v)])),
      defines: new Map([...(THREES[tone] ? [['TONE', THREES[tone]]] : []), ...(shafts ? [['SHAFTS', '1']] : [])]),
    });
    this.mood = freshMood();
    this.exposure = 1;
  }

  /** `s`: the hour and the weather (look.js, moodOf). */
  aim(s) { moodOf(s, this.mood); }

  /** The mood changes as the sky does; the exposure comes after it, as eyes do. `cut`: another place altogether, so there at once. */
  ease(dt, cut) {
    const M = this.mood, U = this.uniforms;
    this.exposure = cut ? M.exposure : damp(this.exposure, M.exposure, M.exposure < this.exposure ? EASE.darker : EASE.lighter, dt);
    U.get('uLight').value.fromArray(M.light).multiplyScalar(this.exposure);
    U.get('uShade').value.fromArray(M.shade);
    U.get('uBright').value.fromArray(M.bright);
    U.get('uDeep').value = M.deep;
    U.get('uSat').value = M.sat;
    U.get('uPunch').value = M.punch;
  }
}

/** Bloom for lights alone: the library asks how bright a colour looks, and red-hot lava looks dark; ask for its strongest colour. */
function lightsOnly(bloom) {
  const M = bloom.luminanceMaterial, text = M.fragmentShader.replace('luminance(texel.rgb)', 'max(texel.r,max(texel.g,texel.b))');
  if (text === M.fragmentShader) console.warn("finish.js: the bloom's shader has changed, so red lights won't glow");
  M.fragmentShader = text;
  return bloom;
}

/** A library pass outside the library's composer: given what the composer would have given it. */
function ready(renderer, pass) {
  pass.renderer = renderer;
  pass.initialize(renderer, true, THREE.HalfFloatType);
  return pass;
}

/** { pass, grade }: the pass that finishes a picture, null if there is nothing to do; `grade` (null without one) is told the hour and the weather. */
export function buildFinish(renderer, camera, { bloom, grade, tone, smaa, shafts }) {
  const effects = [], G = grade ? new GradeEffect(tone, shafts) : null;
  if (bloom) {
    effects.push(lightsOnly(new BloomEffect({
      blendFunction: BlendFunction.ADD, mipmapBlur: true,
      luminanceThreshold: BLOOM.from, luminanceSmoothing: BLOOM.whole - BLOOM.from, intensity: BLOOM.strength, radius: BLOOM.radius,
    })));
  }
  if (G) effects.push(G);
  const pass = effects.length ? ready(renderer, new EffectPass(camera, ...effects)) : null;
  if (pass) pass.dithering = !smaa;
  return { pass, grade: G };
}

/** SMAA is a convolution, so it gets a pass of its own. `last`: it goes straight to the screen. */
export function buildSmaa(renderer, camera, last) {
  const pass = ready(renderer, new EffectPass(camera, new SMAAEffect({ preset: isTouch ? SMAAPreset.MEDIUM : SMAAPreset.HIGH })));
  pass.dithering = last;
  return pass;
}
