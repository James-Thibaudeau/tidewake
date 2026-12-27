// Stylised ocean: deep navy water with teal wave faces, foam where the water breaks (the
// lace by a shore and the open sea's whitecaps are sea-foam.js; this file keeps their drift),
// what the water mirrors (render/sea-mirror.js; on Low a little of the sky's colour) and a low-sun glitter path. One centre-weighted grid follows the camera.
// Three things larger than a wave give the eye something to read: paler water over the
// shallows round a shore (shoreMap), darker gust bands running downwind, and the shadows of
// the clouds. All three only colour the water; its shape, and how a boat rides it, is waves.js.
// The boat's and the cliffs' own shadows are sea-shadow.js, darkening the water by the clouds' rule.
// Home waters (sea-zones.js) are the shallows at their strongest: clear turquoise water
// with the sand showing through (SHALLOWS_GLSL below, kept in a block of its own).
// The zones also darken the open sea a shade, and rough water more, with whitecaps that
// still show from outside it as a pale broken line. A rogue wave (the ridge is waves.js)
// is drawn as a dark wall of water with a breaking top.
import * as THREE from 'three';
import { WAVE_GLSL, WAVE_LOD_GLSL, NOISE_GLSL, waveUniforms, followSea } from './waves.js';
import { ROGUE } from './config.js';
import { clamp, smoothstep } from './util.js';
import { CALM, CALM_GLSL } from './ashore/still-water.js';
import { SEA_CAST, CAST_GLSL, takeCast } from './sea-shadow.js';
import { drawing, quick, TRUST_ALL } from './render/drawing.js';
import { NOISE, NOISE_TABLE_GLSL, noiseTable } from './sea-noise.js';
import { fogUniforms } from './render/air.js';
import { MIRROR_GLSL, takeMirror, aimMirror } from './render/sea-mirror.js';
import { WAVE_AGO_GLSL, FOAM_RULES_GLSL, FOAM_GLSL, foamUniforms, freshFoam, stepFoam, moveFoam, showFoam } from './sea-foam.js';

// A firework's light on the sea (fireworks/sky.js writes it; every Ocean reads it, as the
// waves are shared): where the burst is, how far its light reaches and how strong it is now.
export const seaFlash = {
  uBurst: { value: new THREE.Vector4(0, 0, 1, 0) },
  uBurstCol: { value: new THREE.Color(1, 1, 1) },
};

/**
 * A map of how near a shore every piece of the sea is, for the depth tint: one byte a
 * texel, 0 at a shore and 255 in open water. `shores` is a list of
 * { x, z, reach, shelf, dist(x, z) }: `dist` is the metres from a point to that shore
 * (0 or less on land), `shelf` how far out its shallows run, `reach` its own radius.
 * The map covers -half..half on x and z.
 */
export function shoreMap(shores, half, res = 1024) {
  const data = new Uint8Array(res * res).fill(255);
  const cell = (half * 2) / res;
  const at = (i) => (i + 0.5) * cell - half;
  const idx = (v) => clamp(Math.floor((v + half) / cell), 0, res - 1);
  for (const S of shores) {
    const R = S.reach + S.shelf;
    for (let j = idx(S.z - R); j <= idx(S.z + R); j++) {
      for (let i = idx(S.x - R); i <= idx(S.x + R); i++) {
        const v = Math.round(clamp(S.dist(at(i), at(j)) / S.shelf, 0, 1) * 255);
        if (v < data[j * res + i]) data[j * res + i] = v;
      }
    }
  }
  const tex = new THREE.DataTexture(data, res, res, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function oceanGeometry(size, segs) {
  const n = segs + 1;
  const pos = new Float32Array(n * n * 3);
  const map = (u) => Math.sign(u) * size * (0.07 * Math.abs(u) + 0.93 * Math.abs(u) ** 3);
  let k = 0;
  for (let j = 0; j < n; j++) {
    const z = map((j / segs) * 2 - 1);
    for (let i = 0; i < n; i++) {
      pos[k++] = map((i / segs) * 2 - 1); pos[k++] = 0; pos[k++] = z;
    }
  }
  const idx = new Uint32Array(segs * segs * 6);
  k = 0;
  for (let j = 0; j < segs; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx[k++] = a; idx[k++] = c; idx[k++] = b;
      idx[k++] = b; idx[k++] = c; idx[k++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

const vertexShader = /* glsl */ `
${WAVE_GLSL}
${NOISE_GLSL}
varying vec3 vWorld;
varying float vH;
varying float vCloud;
varying vec3 vSeaK;
varying vec3 vSea;
uniform vec4 uCloud;
uniform vec2 uCloudDir;
// Ashore, the level's still water (a moat, a lagoon, the sea by its stepping stones) has no swell.
${CALM_GLSL}
// How thick the cloud between a point on the water and the sun is: the sky's own cloud
// pattern (sky.js: the same frame, drift and warp), with fewer octaves. Clouds are hundreds
// of metres across, so this is worked out at each corner of the grid, not at every pixel.
float cloudAt(vec2 p) {
  vec2 w = p + uCloud.xy;
  vec2 q = vec2(dot(w, uCloudDir), dot(w, vec2(-uCloudDir.y, uCloudDir.x))) * vec2(0.00085, 0.0027);
  mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
  vec2 a = q * 1.6 + 3.1, b = q * 1.6 - 5.7;
  q += vec2(vnoise(a) * 0.5 + vnoise(r * a) * 0.25, vnoise(b) * 0.5 + vnoise(r * b) * 0.25) * 0.9;
  vec2 q2 = r * q;
  return (vnoise(q) * 0.5 + vnoise(q2) * 0.25 + vnoise(r * q2) * 0.125) * 1.107;
}
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vCloud = uCloud.w > 0.001 ? cloudAt(wp.xz) : 0.0;
  // what the sea zones say here (vSeaK: the wave factor, the swell factor and the swell's
  // floor; vSea: how much of the clear shallows, of rough water and of the open sea), worked
  // out at each corner of the grid: the fades are hundreds of metres wide, so a pixel needn't ask
  vec3 seaK, seaLook;
  seaZones(wp.xz, seaK, seaLook);
  vSeaK = seaK; vSea = seaLook;
  float h = waveHeightK(wp.xz, seaK) * calmK(wp.xz);
  wp.y += h;
  vWorld = wp.xyz;
  vH = h;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

// ---- home waters: the clear shallows -------------------------------------------------
// A block of its own: one function, called once from the fragment shader's main(), after
// the water's body colour and before the foam, so foam and wave faces stay on top.
// `k` is how much of home waters is here (vSea.z, from sea-zones.js) and `off` the shore
// map's reading (0 at a shore, 1 in open water): the nearer a shore, the less water over
// the sand. There is no seabed: the pattern is drawn where the line of sight would meet
// one a little way down, so it slides under the surface like real depth, and it fades
// with distance and at a shallow angle, where water only shows the sky.
const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const SHALLOWS_GLSL = /* glsl */ `
vec3 clearShallows(vec3 col, vec2 p, vec3 v, vec3 n, float hn, float off, float dist, float k, float inCast) {
  if (k <= 0.001) return col;
  // the edge is a lumpy bank, not a ring: the fade is pushed in and out, most at its middle
  // (and the bank drops off quickly there, with a paler lip of sand just inside it)
  float e = k, lip = 0.0;
  if (k < 0.999) {
    vec2 pr = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6); // turned, so the lumps don't line up
    float lump = vnoise(p * 0.0045 + 61.0) * 0.5 + vnoise(pr * 0.011 + 17.0) * 0.32 + vnoise(pr.yx * 0.037 + 5.0) * 0.18 - 0.5;
    float kk = k + lump * 3.2 * k * (1.0 - k);
    e = smoothstep(0.46, 0.54, kk);
    lip = e * (1.0 - smoothstep(0.54, 0.74, kk));
  }
  float day = 1.0 - uLantern.w * 0.8;
  // the water itself turns turquoise, paler up a wave's face
  vec3 water = mix(${lin('#178a9e')}, ${lin('#43c6bf')}, max(smoothstep(-0.5, 0.8, hn), lip * 0.8));
  col = mix(col, water, e * (0.62 + lip * 0.2) * mix(0.3, 1.0, day));
  // the bed shows where you look down into the water near you, by day, and less under rain
  float see = e * (1.0 - smoothstep(60.0, 240.0, dist)) * smoothstep(0.06, 0.32, v.y) * day * (1.0 - uRain * 0.6);
  if (see > 0.004) {
    float deep = smoothstep(0.0, 0.6, off);
    float depth = mix(1.6, 5.5, deep);
    // where this line of sight meets the bed; each wave bends it a little
    vec2 bp = p - v.xz / max(v.y, 0.3) * depth + n.xz * depth * 2.0;
    float aa = 0.03 + dist * 0.0012;
    // sand, with darker beds of weed
    float weed = vnoise(bp * 0.035 + 7.0) * 0.65 + vnoise(bp * 0.11 + 23.0) * 0.35;
    vec3 bed = mix(${lin('#9fe0c8')}, ${lin('#2a9a8c')}, smoothstep(0.58 - aa, 0.58 + aa, weed) * 0.75);
    // ripple bands in the sand
    float rip = sin((bp.x * 0.5 + bp.y * 0.85 + vnoise(bp * 0.09 + 3.0) * 9.0) * 1.4);
    bed *= 1.0 - smoothstep(0.35 - aa, 0.35 + aa, rip) * 0.11 * (1.0 - smoothstep(50.0, 150.0, dist));
    // slow caustic lines, where two drifting patterns agree; fainter without the sun on the water, and in a ship's or a cliff's shadow
    vec2 cq = bp * 0.28;
    float ca = vnoise(cq + vec2(uTime * 0.05, uTime * 0.03));
    float cb = vnoise(cq * 1.31 + 11.0 - vec2(uTime * 0.04, -uTime * 0.045));
    bed += ${lin('#e9fff2')} * (1.0 - smoothstep(0.015, 0.04 + aa * 0.5, abs(ca - cb))) * mix(0.1, 0.3, clamp(uCloud.w * 1.25, 0.0, 1.0)) * (1.0 - inCast * 0.75);
    col = mix(col, bed, see * mix(0.7, 0.42, deep));
  }
  return col;
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uTrough;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uFace;
uniform vec3 uCrest;
uniform vec3 uSkyColor;
uniform vec3 uSunDir;
uniform vec3 uLightCol;
uniform vec3 uAmbient;
uniform vec4 uLantern;
uniform float uLanternR;
uniform float uRain;
uniform vec4 uBloom; // (x, z, radius, strength): a patch of glowing sea; strength 0 = off
uniform float uAurora; // 0-1: the northern lights overhead (sky.js): green on the water that mirrors the northern sky
uniform vec4 uBurst; // (x, z, radius, strength): a firework's light on the water under it; strength 0 = off
uniform vec3 uBurstCol;
uniform float uWindStr;
uniform vec3 uShallow;
uniform sampler2D uShoreMap;
uniform float uShore;
uniform vec2 uShoreAt;
uniform vec3 uBig;
uniform vec4 uShoal;
uniform vec4 uCloud;
uniform float uTrust; // 1: alpha says how far TAA should trust the new frame (render/drawing.js)
varying vec3 vWorld;
varying float vH;
varying float vCloud;
varying vec3 vSeaK;
varying vec3 vSea;
${WAVE_GLSL}
${WAVE_LOD_GLSL}
#ifdef LOW_Q
${NOISE_GLSL}
#else
${NOISE_TABLE_GLSL}
#endif
#include <fog_pars_fragment>
${WAVE_AGO_GLSL}
${FOAM_RULES_GLSL}
${FOAM_GLSL}
${SHALLOWS_GLSL}
${CALM_GLSL}
${CAST_GLSL}
${MIRROR_GLSL}
void main() {
  vec2 p = vWorld.xz;
  // the weather's wave scale and swell as the sea zones leave them here (half in home
  // waters; in rough water a swell that never drops below its floor)
  float seaWave = uWaveScale * vSeaK.x, seaSwell = swellAt(vSeaK);
  // how much of rough water and of the open sea's darker water is here
  float rough = vSea.y * uBig.x, openK = vSea.z * uBig.x;
  float calm = calmK(p);
  float dist = length(cameraPosition - vWorld);
  // Far water: waves too small for a pixel drop out, and the rest lose contrast with distance.
  float px = max(length(dFdx(p)), length(dFdy(p))) * uFine; // metres of sea under this pixel
  setWaveLod(px, dist);
  // The waves are a few fixed sines, so on their own they tile into a grid. Away from the
  // boat, bend where the colouring samples them so the grid never lines up across the view...
  vec2 drift = vec2(uTime * 0.003, -uTime * 0.002);
  vec2 pw = p;
  if (dist > 50.0) {
    vec2 bend = (vec2(vnoise(p * 0.0065 + 31.0 + drift), vnoise(p * 0.0065 + 77.0 - drift)) - 0.5) * 45.0
              + (vec2(vnoise(p.yx * 0.0019 + 5.0 - drift), vnoise(p.yx * 0.0019 + 53.0 + drift)) - 0.5) * 90.0;
    pw += bend * smoothstep(50.0, 300.0, dist);
  }
  // ...and let the sea run livelier in some stretches and flatter in others.
  float lively = vnoise(p * 0.0052 + 11.0 + drift * 2.0) * 0.6 + vnoise(p.yx * 0.0127 + 3.0 - drift * 2.0) * 0.4;
  float waveK = calm * mix(0.3, 1.35, smoothstep(0.25, 0.75, lively));
  vec2 tilt;
  float hC = waveLod(pw, vSeaK, tilt) * waveK;
  vec3 n = normalize(vec3(-tilt.x * waveK, 1.0, -tilt.y * waveK));
  // a rogue wave: its slope leans the light with the rest. rogueTop is how near its crest
  // line this is (0 anywhere else, and always when there is none), rogueUp how far it has
  // grown, and rogueDark the dark band it draws on the sea: there from the moment it
  // starts to rise, so it is seen coming while it is still low
  vec3 rogue = rogueWave(p);
  float rogueTop = 0.0, rogueDark = 0.0, rogueUp = uRogueH * ${(1 / ROGUE.height).toFixed(6)};
  if (rogue.x > 0.0) {
    n = normalize(vec3(-tilt.x * waveK - rogue.y, 1.0, -tilt.y * waveK - rogue.z));
    rogueTop = rogue.x / uRogueH;
    rogueDark = smoothstep(0.12, 0.7, rogueTop) * smoothstep(0.0, 0.18, rogueUp);
  }
  float amp = max(seaWave * 1.25 + seaSwell * 3.2, 0.05);
  float hn = hC / amp;
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 sd = normalize(uSunDir);

  // ---- larger than a wave: the shallows, gusts and cloud shadows
  // 0 at a shore, 1 in open water: from the shore map at sea, or round the island you are on
  float off = uShoal.z > 0.0 ? clamp((distance(p, uShoal.xy) - uShoal.z) / uShoal.w, 0.0, 1.0)
                             : texture2D(uShoreMap, (p + uShoreAt) * uShore + 0.5).r;
  // (a ragged edge: sandbars and channels, not a ring drawn with compasses)
  if (off < 0.999) off += (vnoise(p * 0.021 + 13.0) * 0.6 + vnoise(p * 0.057 + 29.0) * 0.4 - 0.5) * 0.2 * smoothstep(0.0, 0.1, off);
  float shoal = (1.0 - smoothstep(0.02, 0.24, off)) * uBig.x;
  float shelf = (1.0 - smoothstep(0.08, 1.0, off)) * uBig.x;
  // gusts: darker, ruffled bands running downwind in the foam's frame, faster than the foam drifts
  float gust = smoothstep(0.6, 1.15, uWindStr) * calm * uBig.y;
  if (gust > 0.0) {
    vec2 gq = foamFrame(p) + uGustDrift;
    gust *= smoothstep(0.52, 0.66, vnoise(gq * vec2(0.0042, 0.013) + 40.0) * 0.65 + vnoise(gq * vec2(0.011, 0.031) + 7.0) * 0.35);
  }
  // cloud shadows: only the thick of a cloud throws one, its thin edges let the sun through
  float cloudThr = mix(0.66, 0.34, uCloud.z);
  float shade = smoothstep(cloudThr + 0.05, cloudThr + 0.17, vCloud) * uCloud.w * uBig.z;
  // ...and the boat's, the cliffs' and the towns': where a cloud has the sun already, they take only what is left of it
  float inCast = castShade(vWorld);
  shade = max(shade, inCast);

  // ---- water body: deep navy troughs rising smoothly to blue, teal where a face catches the light
  float slope = length(n.xz);
  vec3 col = mix(uTrough, uDeep, smoothstep(-0.5, 0.05, hn));
  col = mix(col, uMid, smoothstep(0.0, 0.7, hn) * 0.7);
  // wave faces turned toward the viewer or the sun glow teal (light through the crest)
  vec2 nh = n.xz / max(slope, 1e-4);
  vec2 vh = normalize(v.xz + vec2(1e-5));
  vec2 sh = normalize(sd.xz + vec2(1e-5));
  float facing = max(dot(nh, vh), dot(nh, sh) * 0.8) * slope * 7.0;
  // slow-drifting large patches where the teal comes through more readily
  float big = vnoise(p * 0.0025 + vec2(uTime * 0.004, -uTime * 0.003)) * 0.6
            + vnoise(p * 0.0011 + vec2(17.0 - uTime * 0.002, 4.0)) * 0.4;
  float patchK = smoothstep(0.35, 0.65, big);
  float glow = smoothstep(0.04 - patchK * 0.1, 0.5, facing) * smoothstep(-0.35, 0.55, hn);
  glow = max(glow, patchK * smoothstep(-0.1, 0.8, hn) * 0.45);
  glow *= 1.0 - uLantern.w * 0.85; // no sunlight to shine through the crests at night (w = nightness)
  // far off, where single waves no longer read, broad soft patches carry the colour instead
  float farK = smoothstep(150.0, 700.0, dist) * (1.0 - uLantern.w * 0.85);
  glow = max(glow, farK * (0.1 + smoothstep(0.3, 0.7, big) * 0.3 + smoothstep(0.35, 0.8, lively) * 0.22));
  // the wide shallows round an island are a paler blue, and a gust darkens the water it ruffles
  col = mix(col, uMid, shelf * 0.32);
  col *= 1.0 - gust * 0.28;
  glow *= (1.0 - gust * 0.7) * (1.0 - shade * 0.55);
  // no light comes through a rogue wave: it is a dark wall
  glow *= 1.0 - rogueDark * 0.85;
  col = mix(col, uFace, glow * 0.9);
  col = mix(col, uCrest, smoothstep(0.55, 1.0, hn) * glow * 0.6);
  // back slopes fall off into shade
  float rel = dot(n, sd) - sd.y;
  col *= 1.0 + clamp(rel * 1.6, -0.16, 0.08);
  // the open sea is a shade darker than the coast's, and rough water darker again
  col *= 1.0 - openK * 0.1 - rough * 0.2;
  col *= 1.0 - rogueDark * 0.5;
  // close to a shore the sand shows through: turquoise, fading with the daylight
  col = mix(col, uShallow, shoal * 0.5 * (1.0 - uLantern.w * 0.7));
  // home waters: clear water over sand (SHALLOWS_GLSL)
  col = clearShallows(col, p, v, n, hn, off, dist, vSea.x * uBig.x, inCast);

  // ---- foam (sea-foam.js): the lace by a shore, the whitecaps, and what foam does to far water
  vec2 foams = seaFoam(p, pw, n, hn, amp, waveK, vSeaK, off, vec2(vSea.x * uBig.x, rough), gust, calm, dist, px, v.y);
  float foam = foams.x, farFoam = foams.y;
  // ...and a rogue wave's top breaks white along its crest: a ragged line, wider as it grows
  if (rogueTop > 0.5) foam = max(foam, cel(rogueTop + (foamRag() - 0.5) * 0.12, mix(1.03, 0.94, smoothstep(0.1, 0.9, rogueUp))) * (1.0 - smoothstep(500.0, 1100.0, dist)));

  // rain dimples
  float rd = 0.0;
  if (uRain > 0.0 && dist < 60.0) {
    vec2 rc = p * 1.2;
    rd = step(0.94, hash12(floor(rc) + floor(uTime * 6.0))) * (1.0 - step(0.18, length(fract(rc) - 0.5)))
      * uRain * (1.0 - smoothstep(20.0, 60.0, dist));
    foam = max(foam, rd * 0.6);
  }

  // ---- lighting
  vec3 light = uAmbient + uLightCol * (1.0 - shade * ${SEA_CAST.dark});
  float ld = length(vWorld - uLantern.xyz);
  light += vec3(1.0, 0.72, 0.38) * uLantern.w * (step(ld, uLanternR * 0.45) * 0.35 + step(ld, uLanternR) * 0.35);
  // a firework overhead colours the water under it for a moment, in two bands like the lantern's
  float burst = (step(distance(vWorld.xz, uBurst.xy), uBurst.z * 0.5) * 0.55 + step(distance(vWorld.xz, uBurst.xy), uBurst.z) * 0.45) * uBurst.w;
  light += uBurstCol * burst;
  vec3 lit = col * light + uBurstCol * burst * 0.07; // (and a little of it straight off the surface: red light is lost on blue water)
  // what it mirrors, more toward grazing angles: the sky and what stands over the water (render/sea-mirror.js);
  // on Low only the horizon's colour, a hazy grey-teal
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
#ifdef SEA_MIRROR
  lit = seaMirror(lit, vWorld, n, v, clamp(F, 0.0, 1.0), uSkyColor, 1.0 - calm, amp, dist, px, 1.0 - max(vSea.x * uBig.x, shoal));
#else
  lit = mix(lit, uSkyColor * 0.9, clamp(F, 0.0, 1.0) * 0.24);
#endif
  // off-white, slightly sea-tinted foam that doesn't glare
  vec3 foamCol = vec3(0.9, 0.95, 0.97) * min(light, vec3(1.05));
  lit = mix(lit, foamCol, max(foam, farFoam) * 0.94);

  // ---- sun (or moon) glitter path, widening and warming as the sun drops
  float spec = dot(reflect(-v, n), sd);
  float low = 1.0 - smoothstep(0.12, 0.55, sd.y);
  float noFoam = (1.0 - foam) * (1.0 - shade);
  lit += uLightCol * smoothstep(0.985 - low * 0.05, 1.0, spec) * (0.08 + low * 0.6) * noFoam;
  float glit = step(0.996, spec), glitAt = mix(0.994, 0.94, low);
  if (spec > glitAt - 0.011 && dist < 1200.0) { // (only where a glint could be: its own noise moves the line by 0.01)
    vec2 gc = p * 1.4 + n.xz * 2.0;
    vec2 gi = floor(gc);
    float twinkle = step(0.8, hash12(gi + floor(uTime * 1.2 + hash12(gi) * 4.0)));
    glit = max(glit, step(glitAt, spec + (hash12(gi + 9.0) - 0.5) * 0.02) * twinkle
             * (1.0 - step(0.22, length(fract(gc) - 0.5))) * (1.0 - smoothstep(250.0, 1200.0, dist)));
  }
  lit += glit * uLightCol * (0.25 + low * 1.1) * noFoam;

  // ---- the glowing bloom (sea-events.js): blue light in drifting patches, brightest in the
  // foam and on the crests, with motes that wink on and off near the boat
  if (uBloom.w > 0.001) {
    float bd = distance(p, uBloom.xy) + (vnoise(p * 0.03) - 0.5) * 50.0;
    float bk = (1.0 - smoothstep(uBloom.z * 0.6, uBloom.z, bd)) * uBloom.w;
    float bn = vnoise(p * 0.045 + vec2(uTime * 0.02, -uTime * 0.015)) * 0.6 + vnoise(p * 0.19 - uTime * 0.04) * 0.4;
    vec2 bc = p * 0.9;
    vec2 bi = floor(bc);
    float mote = step(0.9, hash12(bi + floor(uTime * 0.8 + hash12(bi) * 5.0))) * (1.0 - step(0.2, length(fract(bc) - 0.5)))
               * (1.0 - smoothstep(40.0, 160.0, dist));
    lit += vec3(0.08, 0.5, 0.95) * bk * (cel(bn, 0.5) * 0.45 + smoothstep(0.2, 0.9, hn) * 0.35 + foam * 1.1 + mote * 1.4);
  }

  // ---- the northern lights: the water takes their green where it mirrors the northern sky
  // (north is -z), in slow patches, and a little of it everywhere. Gentler than the bloom.
  if (uAurora > 0.001) {
    vec3 ar = reflect(-v, n);
    float an = smoothstep(0.05, 0.85, -ar.z) * smoothstep(-0.05, 0.3, ar.y);
    float patchy = 0.55 + 0.45 * vnoise(p * 0.02 + vec2(uTime * 0.015, -uTime * 0.01));
    lit += vec3(0.07, 0.5, 0.3) * uAurora * (0.02 + an * patchy * 0.2 + smoothstep(0.3, 0.9, hn) * 0.04) * (1.0 - foam * 0.8);
  }

  // the sea is never still, and a glint or a raindrop's ring is gone by the next frame
  // (glitter, rain and foam finer than a pixel are taken from the new frame: averaged, they would fade away)
  float fine = max(max(glit * noFoam * 2.5, rd), min(foam * 5.0, 1.0) * smoothstep(0.2, 0.6, px));
  gl_FragColor = vec4(lit, mix(1.0, (0.03 + 0.97 * min(1.0, fine)) * ${TRUST_ALL}, uTrust));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export const SEA_FEATURES = ['shallows', 'gusts', 'shade'];
// A shore map of nothing but open water, until the world's own is set.
const OPEN_SEA = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat);
OPEN_SEA.needsUpdate = true;
// The noise the water is drawn with, ready worked out (sea-noise.js); Low works it out as it goes.
let noise = null;
function noiseTexture() {
  if (noise) return noise;
  noise = new THREE.DataTexture(noiseTable(), NOISE.cells, NOISE.cells, THREE.RGBAFormat);
  noise.needsUpdate = true; // (read texel by texel: no filter, no wrap)
  return noise;
}

export class Ocean {
  constructor(scene, quality) {
    const segs = quality === 'low' ? 140 : 220;
    this.uniforms = {
      ...fogUniforms(),
      ...waveUniforms,
      ...seaFlash,
      ...foamUniforms,
      uTrough: { value: new THREE.Color('#0d2f5e') },
      uDeep: { value: new THREE.Color('#114b7a') },
      uMid: { value: new THREE.Color('#1b6492') },
      uFace: { value: new THREE.Color('#2a9a96') },
      uCrest: { value: new THREE.Color('#58bfae') },
      uSkyColor: { value: new THREE.Color('#bfe4ff') },
      uWindStr: { value: 0.9 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uLightCol: { value: new THREE.Color(1, 1, 1) },
      uAmbient: { value: new THREE.Color(0.3, 0.3, 0.3) },
      uLantern: { value: new THREE.Vector4(0, 0, 0, 0) },
      uLanternR: { value: 30 },
      uRain: { value: 0 },
      uCalm: { value: new THREE.Vector3(0, 0, 0) }, // (x, z, radius): still water inside; radius 0 = off
      uStill: { value: Array.from({ length: CALM.max }, () => new THREE.Vector4()) }, // strips of still water (still-water.js): (ax, az, bx, bz)…
      uStillR: { value: new Array(CALM.max).fill(0) },                               // …how far each reaches…
      uStills: { value: 0 },                                                         // …and how many there are
      uBloom: { value: new THREE.Vector4(0, 0, 0, 0) }, // (x, z, radius, strength): the glowing bloom; strength 0 = off
      uAurora: { value: 0 },                              // 0-1: the northern lights overhead (set by the game from the sky's)
      uShallow: { value: new THREE.Color('#2fb3ab') },
      uShoreMap: { value: OPEN_SEA },
      uShore: { value: 0 },                                // 1 / the map's width in metres
      uShoreAt: { value: new THREE.Vector2() },            // where the drawn space's origin lies on the map (the gallery shows an island at its own middle)
      uBig: { value: new THREE.Vector3(1, 1, 1) },         // how much of the shallows, the gusts and the cloud shadows to draw
      uShoal: { value: new THREE.Vector4(0, 0, 0, 1) },    // ashore: (x, z, radius, falloff) of the island's own shallows; radius 0 = use the map
      uCloud: { value: new THREE.Vector4(0, 0, 0.3, 0) },  // (drift x, drift z, sky cover, how dark a shadow is)
      uCloudDir: { value: new THREE.Vector2(1, 0) },
      uTrust: drawing.trust,
      uFine: drawing.fine,
    };
    if (quality !== 'low') this.uniforms.uNoise = { value: noiseTexture() };
    this.material = followSea(takeMirror(takeCast(new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader, fragmentShader, fog: true,
      defines: quality === 'low' ? { LOW_Q: 1 } : {},
    })))); // (drawn with the live sea's zones: waves.js, setWaveSea; the shadows on it: sea-shadow.js; and what it mirrors)
    this.mesh = new THREE.Mesh(oceanGeometry(4200, segs), this.material);
    this.mesh.name = 'ocean';
    this.mesh.frustumCulled = false;
    // Drawn after everything else that is solid: its shader is the dearest thing on screen,
    // and this way it only runs for water you can see, not for the sea under an island or
    // behind the hull. (The sea's see-through layers, wake and shore foam, still come later.)
    this.mesh.renderOrder = 20;
    quick(this.mesh); // (it says for itself how far: the shader's alpha)
    const { onBeforeRender } = this.mesh;
    this.mesh.onBeforeRender = function (...args) { drawing.beforeSea?.(); aimMirror(args[2]); onBeforeRender.apply(this, args); };
    scene.add(this.mesh);
    this.foam = freshFoam(); // where the foam has drifted to (sea-foam.js)
  }
  /**
   * The world's shallows (a shoreMap texture covering -half..half). Without one, it is all
   * open sea. (x, z): where on the map the drawn space's origin lies, if not at its middle.
   */
  setShoreMap(texture, half = 1, x = 0, z = 0) {
    this.uniforms.uShoreMap.value = texture || OPEN_SEA;
    this.uniforms.uShore.value = texture ? 1 / (half * 2) : 0;
    this.uniforms.uShoreAt.value.set(x, z);
  }
  /**
   * Which of the large features to draw, for comparing with and without: nothing (or
   * null) = all three, '0' = none, 'gusts,shade' = just those. In the URL: ?sea=0.
   */
  setFeatures(spec) {
    const on = spec == null || spec === '' ? SEA_FEATURES : String(spec).split(',');
    this.uniforms.uBig.value.set(...SEA_FEATURES.map((f) => (on.includes(f) ? 1 : 0)));
  }
  /**
   * Ashore, the level's still water (its `calm`: still-water.js), in its own space; null for none.
   */
  setCalm(calm) {
    const U = this.uniforms, S = calm?.strips || [];
    U.uCalm.value.set(calm?.x || 0, calm?.z || 0, calm?.r || 0);
    U.uStills.value = Math.min(S.length, CALM.max);
    for (let i = 0; i < U.uStills.value; i++) { U.uStill.value[i].set(S[i].ax, S[i].az, S[i].bx, S[i].bz); U.uStillR.value[i] = S[i].r; }
  }
  /**
   * Ashore the sea is drawn in the level's own space, where the map doesn't fit: the
   * shallows are a ring round the island instead. `null` goes back to the map.
   */
  setShoal(shoal) {
    if (shoal) this.uniforms.uShoal.value.set(shoal.x, shoal.z, shoal.r, shoal.fade || 90);
    else this.uniforms.uShoal.value.set(0, 0, 0, 1);
  }
  /**
   * Called every frame with the sky (sky.js) and the weather's numbers: cloud shadows lie
   * where the sun would throw the clouds, and fade under an overcast sky, at night and as
   * the sun gets low.
   */
  setSky(env, weather) {
    const c = env.cloudUniforms, sun = env.sunDir, u = this.uniforms.uCloud.value;
    const reach = env.clouds.position.y / Math.max(sun.y, 0.25);
    u.set(c.uOffset.value.x + sun.x * reach, c.uOffset.value.y + sun.z * reach, weather.cloud,
      (1 - env.overcast) * (1 - env.night) * smoothstep(0.05, 0.3, sun.y) * 0.8);
    this.uniforms.uCloudDir.value.copy(c.uWindDir.value);
  }
  /**
   * Called every frame with the weather's wind (the way it blows, any length, and its
   * strength) and the frame's seconds: the foam and the gust bands drift downwind by it.
   */
  setWind(x, z, strength, dt = 0) {
    this.uniforms.uWindStr.value = strength;
    showFoam(stepFoam(this.foam, x, z, strength, dt));
  }
  /** The same sea every time (the gallery): nothing has drifted, and the foam's frame takes the next wind as it is. */
  resetFoam() {
    this.foam = freshFoam();
  }
  /** A change of weather with no time between (the gallery, a test): the foam is that wind's at once. */
  settleFoam() {
    this.foam.angle = null;
  }
  update(camera) {
    // Follow the camera, snapped so vertices don't swim.
    this.mesh.position.set(Math.round(camera.position.x / 8) * 8, 0, Math.round(camera.position.z / 8) * 8);
    // the foam's frame turns round the camera, so nothing near it swings when the wind turns
    showFoam(moveFoam(this.foam, camera.position.x, camera.position.z));
  }
}
