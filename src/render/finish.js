// The finish: bloom, the colour grade by the time of day, and the tone curve, in one pass over the full picture; and
// SMAA after it, for the settings without TAA. (The passes are the postprocessing library's.)
import * as THREE from 'three';
import { EffectPass, Effect, BlendFunction, BloomEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode } from 'postprocessing';
import { isTouch } from '../config.js';

const GRADE_FRAG = /* glsl */ `
uniform vec3 uTint;
uniform float uSat;
uniform float uVignette;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * uTint;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, uSat), 0.0);
  vec2 d = uv - 0.5;
  c *= 1.0 - dot(d, d) * uVignette;
  outputColor = vec4(c, inputColor.a);
}`;

class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', GRADE_FRAG, {
      uniforms: new Map([
        ['uTint', new THREE.Uniform(new THREE.Color(1, 1, 1))],
        ['uSat', new THREE.Uniform(1.08)],
        ['uVignette', new THREE.Uniform(0.55)],
      ]),
    });
  }
}

/** A library pass outside the library's composer: given what the composer would have given it. */
function ready(renderer, pass) {
  pass.renderer = renderer;
  pass.initialize(renderer, true, THREE.HalfFloatType);
  return pass;
}

/** { pass, grade }: the pass that finishes a picture, null if there is nothing to do; `grade` holds its uniforms. */
export function buildFinish(renderer, camera, { bloom, grade }) {
  const effects = [], G = grade ? new GradeEffect() : null;
  if (bloom) {
    effects.push(new BloomEffect({
      blendFunction: BlendFunction.ADD, mipmapBlur: true,
      luminanceThreshold: 1.0, luminanceSmoothing: 0.3, intensity: 1.3, radius: 0.75,
    }));
  }
  if (grade) effects.push(G, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }));
  return { pass: effects.length ? ready(renderer, new EffectPass(camera, ...effects)) : null, grade: G };
}

/** SMAA is a convolution, so it gets a pass of its own. */
export const buildSmaa = (renderer, camera) => ready(renderer, new EffectPass(camera, new SMAAEffect({ preset: isTouch ? SMAAPreset.MEDIUM : SMAAPreset.HIGH })));
