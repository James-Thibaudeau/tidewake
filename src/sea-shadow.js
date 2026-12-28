// The shadows the boat, the cliffs and the towns throw on the sea: one hard-edged band of
// darker water. The sun's shadow maps are drawn already, for the land (fx.js: the cascades);
// the sea only reads them, so a shadow costs the water a few samples and the frame no draws.
//
// This file owns the uniforms fx.js fills each frame, when there is a shadow at all
// (`castStrength`), how far off they go (`castEnds`) and the GLSL that ocean.js calls:
// `castShade(world)` is 0 in the sun and up to 1 in shadow. The point asked about is the
// water's own surface with its waves, so a shadow bends over them. The sea throws none, so
// it needs no bias and has no acne. What lies on the water in a layer of its own (the surf and
// the pale ring round a shore, world.js; the wake, wake.js) asks `castTint(world)`, what is left
// of its light. With no shadow maps (Low, ?fx=0) none of it is compiled.
//
// No three.js here: tools/check.mjs reads the rules in Node.
import { clamp, smoothstep } from './util.js';

export const SEA_CAST = {
  most: 1,             // how dark at noon under a clear sky (a cloud's darkest shadow is 0.8; both darken by the same rule: ocean.js)
  sun: [0.06, 0.2],    // the sun's height (its direction's y) where shadows on the sea begin, and where they are whole
  dark: 0.75,          // how much of the sun's light a whole shadow takes, a cloud's or a cliff's
  fade: [0.7, 0.95],   // how far off they thin out and are gone, as shares of how far the shadow maps reach
};

// uCastMap, uCastMat: each cascade's shadow map and the matrix from the world to it, finest first.
// uCast: (how dark; the distance ahead where shadows start to go; where they are gone; one texel).
// uCastLeft: the share of the sea's light, colour by colour, that a whole shadow leaves.
export const castUniforms = {
  uCastMap: { value: [] },
  uCastMat: { value: [] },
  uCast: { value: [0, 0, 1, 1 / 2048] },
  uCastLeft: { value: [1, 1, 1] },
};
const takers = []; // every material that draws these shadows

/** How dark a shadow on the sea is: none by dusk, at night or under an overcast sky. `sunY` is the light's height. */
export function castStrength(sunY, night, overcast) {
  return SEA_CAST.most * (1 - clamp(overcast, 0, 1)) * (1 - clamp(night, 0, 1)) * smoothstep(SEA_CAST.sun[0], SEA_CAST.sun[1], sunY);
}

/** Where shadows start to go and where they are gone (m ahead of the camera), for shadow maps that end at `reach`. */
export function castEnds(reach) {
  return [reach * SEA_CAST.fade[0], reach * SEA_CAST.fade[1]];
}

/** The sun's cascades (three's CSM) are the ones to read. Called once: the shaders are cut for their number. */
export function castFrom(csm) {
  castUniforms.uCastMat.value = csm.lights.map((L) => L.shadow.matrix); // (three rewrites these in place)
  castUniforms.uCastMap.value = csm.lights.map(() => null);
  const [from, to] = castEnds(csm.maxFar);
  castUniforms.uCast.value = [0, from, to, 1 / csm.shadowMapSize];
  for (const m of takers) cutFor(m);
}

/** `material` (a ShaderMaterial with CAST_GLSL in it) draws the shadows, once there are maps to read. */
export function takeCast(material) {
  Object.assign(material.uniforms, castUniforms);
  takers.push(material);
  cutFor(material);
  return material;
}
function cutFor(material) {
  const n = castUniforms.uCastMat.value.length;
  if (n) { material.defines = { ...material.defines, SEA_CAST: n }; material.needsUpdate = true; }
}

/** Show what lies on the water, or leave it out (the sea's own mirror picture: render/sea-picture.js). */
export function showCast(on) { for (const m of takers) m.visible = on; }

/** Each frame: how dark, and the maps themselves (three makes them the first time it draws one). `csm` null: no shadows now. */
export function stepCast(csm, env) {
  castUniforms.uCast.value[0] = csm ? castStrength(env.lightDir.y, env.night, env.overcast) : 0;
  if (!csm) return;
  csm.lights.forEach((L, i) => { castUniforms.uCastMap.value[i] = L.shadow.map?.depthTexture || null; });
  const A = env.oceanAmbient, S = env.oceanLight, left = castUniforms.uCastLeft.value;
  ['r', 'g', 'b'].forEach((c, i) => { left[i] = 1 - (SEA_CAST.dark * S[c]) / Math.max(A[c] + S[c], 1e-4); });
}

export const CAST_GLSL = /* glsl */ `
#ifdef SEA_CAST
uniform sampler2DShadow uCastMap[SEA_CAST];
uniform mat4 uCastMat[SEA_CAST];
uniform vec4 uCast;
uniform vec3 uCastLeft;
// How much of the sun is hidden at c, by five looks at the map; castShade cuts it to a hard edge
// at the middle, so three of the five must agree: an edge stays where the middle one has it, and
// what is too thin to draw cleanly (a rope, a ratline) throws nothing instead of a line of crumbs.
float castTap(sampler2DShadow map, vec3 c) {
  vec2 a = vec2(0.8, 2.0) * uCast.w, b = vec2(2.0, -0.8) * uCast.w;
  return 1.0 - 0.2 * (textureLod(map, c, 0.0) + textureLod(map, vec3(c.xy + a, c.z), 0.0) + textureLod(map, vec3(c.xy - a, c.z), 0.0)
                    + textureLod(map, vec3(c.xy + b, c.z), 0.0) + textureLod(map, vec3(c.xy - b, c.z), 0.0));
}
// How well inside a map c is: 0 at its rim, 1 a little way in.
float castIn(vec3 c) {
  vec3 e = min(c, 1.0 - c);
  return clamp(min(min(e.x, e.y) * 20.0, e.z * 50.0) - 0.1, 0.0, 1.0);
}
#define CAST_FROM(i) if (left > 0.0) { c = (uCastMat[i] * vec4(w, 1.0)).xyz; k = left * castIn(c); if (k > 0.0) { hid += k * castTap(uCastMap[i], c); left -= k; } }
float castShade(vec3 w) {
  // the finest map that holds this place, melting into the next at its rim
  float hid = 0.0, left = 1.0, k = 0.0, off = -(viewMatrix * vec4(w, 1.0)).z;
  if (uCast.x > 0.001 && off < uCast.z) {
    vec3 c;
    CAST_FROM(0)
    CAST_FROM(1)
    #if SEA_CAST > 2
    CAST_FROM(2)
    #endif
  }
  // one band: the soft ramp is cut at its middle, a pixel wide
  float aa = clamp(fwidth(hid) * 0.7, 0.02, 0.5);
  return smoothstep(0.5 - aa, 0.5 + aa, hid) * uCast.x * (1.0 - smoothstep(uCast.y, uCast.z, off));
}
vec3 castTint(vec3 w) { return mix(vec3(1.0), uCastLeft, castShade(w)); }
#else
float castShade(vec3 w) { return 0.0; }
vec3 castTint(vec3 w) { return vec3(1.0); }
#endif
`;
