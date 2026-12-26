// Puts the air (air-rules.js: what it is, and why) into the one fog chunk everything in the game shares, so three's
// own materials, the ink and the shaders that include the chunk all stand in the same air.
//
//   fogUniforms()   what a shader of ours that includes three's fog chunks spreads into its uniforms
//   installAir()    fx.js calls it before anything is drawn, for a setting that has the effect `air`. Low hasn't,
//                   and compiles the chunk three ships: nothing here touches it
//   setAir(fog)     fx.js, before each picture: the air of the scene about to be drawn
//
// A fog has air when somebody gave it some (`fog.air`, sky.js). One without (the water of a dive) is drawn as it always
// was, and `fog.airK` (0-1) takes it away by degrees (inside the ridge's cloud).
//
// The numbers are one array that every material shares: three copies a material's uniforms when it first draws it, but
// an array of this kind it copies by reference.
import * as THREE from 'three';
import { AIR, AIR_VEC4S, AIR_PATCHES, clears } from './air-rules.js';

const numbers = new Float32Array(AIR_VEC4S * 4);
export const airUniform = { value: numbers };
let installed = false;

/** Is the air in the shaders? (Asked as a material is made: false on Low, and with ?fx= that leaves it out.) */
export const hasAir = () => installed;

/** The uniforms three's fog chunks read, the air's with them. */
export const fogUniforms = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uAir: airUniform });

export function installAir() {
  if (installed) return;
  const C = THREE.ShaderChunk;
  // (string patches against three's own chunks, so every match is looked for before any is made)
  if (AIR_PATCHES.some(([chunk, text]) => C[chunk]?.split(text).length !== 2)) {
    console.warn('render: three.js fog chunks changed; the air falls back to plain fog. Update AIR_PATCHES in render/air-rules.js.');
    return;
  }
  for (const [chunk, text, ours] of AIR_PATCHES) C[chunk] = C[chunk].replace(text, ours);
  for (const S of Object.values(THREE.ShaderLib)) if (S.uniforms?.fogColor) S.uniforms.uAir = airUniform;
  installed = true;
}

/** A sky's air, for it to keep up to date: colours as differences from the fog's (vectors: a three colour can't go below nothing). */
export const freshAir = () => ({ sun: new THREE.Vector2(), away: new THREE.Vector3(), toward: new THREE.Vector3(), tint: new THREE.Vector3() });

const _c = new THREE.Color(), _f = new THREE.Color();
/** `fog`'s air into the shaders. `screen`: drawn straight to the canvas, where three hands over the fog's colour ready for it. */
export function setAir(fog, on = true, screen = false) {
  if (!installed) return;
  const air = on && fog?.air, k = air ? fog.airK ?? 1 : 0;
  numbers.fill(0);
  if (!(k > 0)) return;
  numbers[0] = air.sun.x; numbers[1] = air.sun.y;
  const thin = clears(fog.far); // (in thick weather there is only the haze itself: no height, and no colour before it is thick)
  numbers[2] = 1 / (2 * AIR.haze); numbers[3] = thin * k;
  [air.away, air.toward, air.tint].forEach((c, i) => {
    let { x, y, z } = c;
    if (c === air.tint) { x *= thin; y *= thin; z *= thin; }
    if (screen) {
      _f.copy(fog.color); _c.setRGB(Math.max(_f.r + x, 0), Math.max(_f.g + y, 0), Math.max(_f.b + z, 0)).convertLinearToSRGB(); _f.convertLinearToSRGB();
      x = _c.r - _f.r; y = _c.g - _f.g; z = _c.b - _f.b;
    }
    numbers.set([x * k, y * k, z * k], 4 + i * 4);
  });
}
