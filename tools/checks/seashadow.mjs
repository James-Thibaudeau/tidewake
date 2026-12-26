// Shadows on the sea (sea-shadow.js): whole by day, none by dusk, at night or under cloud; gone before the
// shadow maps end; and every material that draws them is cut for the maps there are, and for none on Low.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function seashadow() {
  const errors = [];
  const S = await load('sea-shadow.js');
  const cel = source[join(SRC, 'render', 'cel-shadows.js')];
  if (S.castStrength(0.9, 0, 0) !== S.SEA_CAST.most) errors.push('no whole shadow under a high sun in a clear sky');
  for (const [what, ...a] of [['at night', 0.9, 1, 0], ['under an overcast sky', 0.9, 0, 1], ['with the sun on the horizon', 0.05, 0, 0]]) if (S.castStrength(...a) !== 0) errors.push(`there is a shadow on the sea ${what}`);
  for (let y = 0.02; y <= 1; y += 0.02) if (S.castStrength(y, 0, 0) < S.castStrength(y - 0.02, 0, 0)) { errors.push(`a shadow gets fainter as the sun climbs past ${y.toFixed(2)}`); break; }
  const splits = cel.match(/const SHADOW_SPLITS = \{ desktop: \[(.*?)\], touch: \[(.*?)\] \};/);
  if (!splits) errors.push('render/cel-shadows.js: SHADOW_SPLITS has gone (update this check)');
  for (const list of splits?.slice(1) || []) { const reach = Number(list.split(',').at(-1)), [from, to] = S.castEnds(reach); if (!(from > 0 && from < to && to < reach)) errors.push(`shadows on the sea end at ${to} m, not short of where the maps do (${reach} m)`); }
  // Low: nothing compiled in. Then the maps come (fx.js), to a material made before them and one made after
  const mat = () => ({ uniforms: {}, defines: { LOW_Q: 1 } }), early = S.takeCast(mat());
  if ('SEA_CAST' in early.defines) errors.push('with no shadow maps, the sea is still compiled to read them');
  const C = (v) => ({ r: v, g: v, b: v });
  const csm = { maxFar: 700, shadowMapSize: 2048, lights: [1, 2, 3].map((i) => ({ shadow: { matrix: i, map: { depthTexture: i } } })) };
  S.castFrom(csm);
  for (const [m, when] of [[early, 'before'], [S.takeCast(mat()), 'after']]) if (m.defines.SEA_CAST !== 3 || m.defines.LOW_Q !== 1 || m.uniforms.uCast !== S.castUniforms.uCast) errors.push(`a material made ${when} the shadow maps isn't cut for them`);
  S.stepCast(csm, { lightDir: { y: 0.9 }, night: 0, overcast: 0, oceanAmbient: C(0.6), oceanLight: C(0.6) });
  const U = S.castUniforms, left = 1 - S.SEA_CAST.dark / 2;
  if (U.uCast.value[0] !== S.SEA_CAST.most || U.uCastMap.value.join() !== '1,2,3' || U.uCastLeft.value.some((v) => Math.abs(v - left) > 1e-9)) errors.push("stepCast doesn't hand over the day's shadows");
  S.stepCast(null);
  if (U.uCast.value[0] !== 0) errors.push('effects turned off leave shadows on the sea');
  // a shadow's edge is a pixel wide by looking at its neighbours, so it must be asked for before any pixel is dropped
  if (/\buTime\b/.test(S.CAST_GLSL)) errors.push('shadows on the sea read the clock');
  for (const f of ['ocean.js', 'wake.js', 'world.js']) {
    const text = source[join(SRC, f)];
    if (!/\$\{CAST_GLSL\}/.test(text) || !/takeCast\(/.test(text)) errors.push(`${f}: it should draw the shadows on the sea (CAST_GLSL and takeCast)`);
    for (const m of text.matchAll(/void main\(\) \{([\s\S]*?)\n\}`/g)) { const at = m[1].search(/cast(?:Shade|Tint)\(/), drop = m[1].indexOf('discard;'); if (at >= 0 && drop >= 0 && drop < at) errors.push(`${f}: a shader asks for the shadow after dropping pixels`); }
  }
  return { errors, note: `whole above a sun of ${S.SEA_CAST.sun[1]}, gone ${Math.round(S.castEnds(700)[1])} m off on desktop` };
}
