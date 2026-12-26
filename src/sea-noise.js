// The sea's noise, looked up instead of worked out. A pixel of water asks for some thirty values of vnoise()
// (waves.js), and each is four hashes: that was most of what the sea cost. The table holds those hashes ready,
// the four corners of a cell in one texel, so a value is one look and the same blend between them as before.
//
// The numbers are hash12()'s own, so within `NOISE.cells / 2` cells of the noise's origin the pattern is the very
// one it was; beyond that it comes round again. The blend is worked out in the shader, not by the graphics card's
// filter, which only has 256 steps from one cell to the next and would show them in the slow patterns.
//
// Low keeps the worked-out noise (it stays as it is), and so does everything that isn't the sea.
// No three.js here: tools/check.mjs reads it in Node (the `foam` check).

export const NOISE = { cells: 512 };

const f = Math.fround, fract = (x) => f(x - Math.floor(x));

/** waves.js's hash12, in the shader's own 32-bit numbers. */
export function hash12(x, y) {
  let a = fract(f(f(x) * f(0.1031))), b = fract(f(f(y) * f(0.1031))), c = a;
  const d = f(f(f(a * f(b + f(33.33))) + f(b * f(c + f(33.33)))) + f(c * f(a + f(33.33))));
  a = f(a + d); b = f(b + d); c = f(c + d);
  return fract(f(f(a + b) * c));
}

/** The table: RGBA bytes, `cells` square. The texel for cell (i, j) holds its corners (i, j), (i+1, j), (i, j+1) and (i+1, j+1). */
export function noiseTable(cells = NOISE.cells) {
  const at = new Uint8Array(cells * cells), out = new Uint8Array(cells * cells * 4), half = cells / 2, last = cells - 1;
  // (cell -1 is kept at the table's far end, as `& last` finds it)
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) at[j * cells + i] = Math.round(hash12(i < half ? i : i - cells, j < half ? j : j - cells) * 255);
  for (let j = 0, k = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const i1 = (i + 1) & last, j1 = (j + 1) & last;
      out[k++] = at[j * cells + i]; out[k++] = at[j * cells + i1]; out[k++] = at[j1 * cells + i]; out[k++] = at[j1 * cells + i1];
    }
  }
  return out;
}

/** In place of NOISE_GLSL (waves.js), with the same two names. The material takes `uNoise`, the table as a texture. */
export const NOISE_TABLE_GLSL = /* glsl */ `
uniform sampler2D uNoise;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = p - i; vec2 u = f * f * (3.0 - 2.0 * f);
  vec4 h = texelFetch(uNoise, ivec2(i) & ${NOISE.cells - 1}, 0);
  vec2 x = mix(h.xz, h.yw, u.x);
  return mix(x.x, x.y, u.y);
}
`;
