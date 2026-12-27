// Ocean waves. The same function runs on the CPU (boat physics) and the GPU
// (ocean + shore foam shaders), so the boat always sits exactly on the water.
// How big they are changes with place as well as weather: sea-zones.js says by how
// much at each point (half as big in home waters, and a swell that never drops below a
// floor in rough water), to the CPU and the GPU alike.
// A rogue wave (rogue.js) is one more thing added to the sum: a single tall ridge that
// runs across the sea, written out for the CPU and the GPU from the same numbers
// (ROGUE in config.js), so a boat rides it like any other wave.
// Which sea's zones the waves follow is the live sea's (Phase 24.2): the home sea's until the
// crossing says otherwise (setWaveSea), on the CPU and in every shader that follows the sea.
import { WAVE_DEFS, ROGUE } from './config.js';
import { TAU, smoothstep } from './util.js';
import { SEA_ZONE_GLSL, ZONE_AT, ASH_AT, ASH_K, HOME_SEA } from './sea-zones.js';

// Long, tall storm swells: only present when uSwellScale > 0 (rain/storms).
const SWELL_DEFS = [
  [150, 2.6, 0.9],
  [105, 1.7, 1.75],
  [72, 0.9, 0.2],
];

export const WAVES = [
  ...WAVE_DEFS.map(([L, a, ang]) => ({ L, a, ang, swell: false })),
  ...SWELL_DEFS.map(([L, a, ang]) => ({ L, a, ang, swell: true })),
].map(({ L, a, ang, swell }, i) => {
  const k = TAU / L;
  return { k, a, swell, dx: Math.cos(ang), dz: Math.sin(ang), omega: Math.sqrt(9.8 * k), phase: i * 1.7 };
});

// A wave's phase is kept to one turn for the shaders; its whole turns are counted beside it
// and wrap at this many, so anything that counts crests sees the count run on unbroken.
export const WAVE_TURNS = 1024;

// Shared uniform objects: every wave-aware material references these same objects.
export const waveUniforms = {
  uWavePhase: { value: new Float32Array(WAVES.length) },
  uWaveTurn: { value: new Float32Array(WAVES.length) }, // how many crests of each wave have gone by (updateWaves), for what keeps time by them (sea-foam.js)
  uWaveScale: { value: 0.3 },
  uSwellScale: { value: 0 },
  uTime: { value: 0 },
  uSeaOrigin: { value: new Float32Array(2) }, // where the drawn space's origin is in the world (setSeaOrigin)
  uSeaZone: { value: ZONE_AT },               // the sea zones' centres (sea-zones.js)
  uSeaFloor: { value: 1 },                    // how much of rough water's swell floor is let through (updateWaves)
  uAshAt: { value: ASH_AT },                  // the ashfall's middle and its two docks (sea-zones.js)
  uAsh: { value: ASH_K },                     // how strong it is, its floor, how rough it is drawn (setAshfall)
  uRogue: { value: new Float32Array([0, 0, 1, 0]) }, // a rogue wave's crest (setRogueWave): its middle on the map (x, z) and the way it runs (x, z)
  uRogueH: { value: 0 },                      // its height now, in metres; 0 = there is none
};

// ---- the live sea (Phase 24): the home sea, or the far sea past the chart's edge
let liveSea = HOME_SEA;
const seaMaterials = new Set();

/** A shader's text with one sea's zone code (sea-zones.js, `S.glsl`) put in place of another's. */
export const seaText = (text, from, to) => (from === to ? text : String(text).split(from.glsl).join(to.glsl));

/**
 * Keep a material that draws the waves (its shaders include WAVE_GLSL) on the live sea: its zone
 * code is swapped whenever the sea changes (setWaveSea). Returns the material.
 */
export function followSea(m) {
  seaMaterials.add(m);
  if (liveSea !== HOME_SEA) swapSea(m, HOME_SEA, liveSea);
  return m;
}
function swapSea(m, from, to) {
  m.vertexShader = seaText(m.vertexShader, from, to);
  m.fragmentShader = seaText(m.fragmentShader, from, to);
  m.needsUpdate = true;
}

/**
 * Which sea the waves are those of (sea-zones.js: HOME_SEA or FAR_SEA): the CPU's waves ask its
 * zones from now on, the shaders get its zones' centres, and every material that follows the sea
 * (followSea) is given its zone code, to compile again before it next draws.
 */
export function setWaveSea(S) {
  if (!S || S === liveSea) return;
  const was = liveSea;
  liveSea = S;
  waveUniforms.uSeaZone.value = S.at;
  for (const m of seaMaterials) swapSea(m, was, S);
}

/** The sea whose zones the waves are following now. */
export const waveSea = () => liveSea;

/**
 * The sea is drawn (and asked about) in the world's own space, except ashore, where a
 * level is built round its own island at (0, 0), and in the gallery. Say where that
 * space's origin is in the world and the waves there are the waves of that place.
 */
export function setSeaOrigin(x = 0, z = 0) {
  waveUniforms.uSeaOrigin.value[0] = x;
  waveUniforms.uSeaOrigin.value[1] = z;
}

/**
 * Once a frame: the sea's clock, and the weather's wave scale and swell. `floor` is how
 * much of rough water's own swell to let through (1 at sea; less ashore, where the sea
 * is kept gentle so it doesn't wash over the beach).
 */
export function updateWaves(time, scale, swell = 0, floor = 1) {
  waveUniforms.uSwellScale.value = swell;
  waveUniforms.uSeaFloor.value = floor;
  const ph = waveUniforms.uWavePhase.value;
  const turn = waveUniforms.uWaveTurn.value;
  for (let i = 0; i < WAVES.length; i++) {
    const at = WAVES[i].phase - WAVES[i].omega * time;
    ph[i] = at % TAU;
    // the turns the line above drops, counted up and wrapped where a count of crests may wrap (WAVE_TURNS)
    turn[i] = -Math.trunc(at / TAU) % WAVE_TURNS;
  }
  waveUniforms.uWaveScale.value = scale;
  waveUniforms.uTime.value = time % 3600;
}

/**
 * The rogue wave, if there is one: the middle of its crest on the map, the way it runs
 * (a unit vector) and how tall it stands now, in metres. No arguments = there is none.
 */
export function setRogueWave(x = 0, z = 0, dx = 1, dz = 0, height = 0) {
  const r = waveUniforms.uRogue.value;
  r[0] = x; r[1] = z; r[2] = dx; r[3] = dz;
  waveUniforms.uRogueH.value = height;
}

/**
 * A rogue wave's shape: its height, as a share of its full height, `a` metres ahead of
 * its crest line (behind it if negative) and `b` metres along the crest from its middle.
 * The face it runs behind is the steeper; along the crest it tapers to nothing.
 */
export function rogueShape(a, b) {
  const e = a / (a > 0 ? ROGUE.front : ROGUE.back);
  return Math.exp(-e * e) * (1 - smoothstep(ROGUE.reach[0], ROGUE.reach[1], Math.abs(b)));
}

/** How high the rogue wave stands at a point on the map, in metres (0 if there is none). */
export function rogueHeight(wx, wz) {
  const h = waveUniforms.uRogueH.value;
  if (!(h > 0)) return 0;
  const r = waveUniforms.uRogue.value, qx = wx - r[0], qz = wz - r[1];
  return h * rogueShape(qx * r[2] + qz * r[3], qz * r[2] - qx * r[3]);
}

const zoneK = [1, 1, 0];
export function waveHeight(x, z) {
  const ph = waveUniforms.uWavePhase.value, o = waveUniforms.uSeaOrigin.value;
  let h = 0, hs = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const s = (Math.sin((w.dx * x + w.dz * z) * w.k + ph[i]) + 1) * 0.5;
    const v = w.a * (2 * s * s - 0.75);
    if (w.swell) hs += v; else h += v;
  }
  liveSea.waveFactors(x + o[0], z + o[1], zoneK);
  return h * waveUniforms.uWaveScale.value * zoneK[0] + hs * Math.max(waveUniforms.uSwellScale.value * zoneK[1], zoneK[2] * waveUniforms.uSeaFloor.value)
    + rogueHeight(x + o[0], z + o[1]);
}

/**
 * How a hull lies on the waves: `len` metres from bow to stern and `beam` across, its bow
 * towards (sin yaw, cos yaw), its middle at (x, z). Asks the water at the bow, the stern,
 * both sides and the middle, and lays the hull along them: `y` is the water's height under
 * the middle, as high as any of the five asks (so a crest amidships doesn't come aboard),
 * `pitch` and `roll` the angles that follow it (Euler 'YXZ' with the yaw, as the player's
 * boat: pitch > 0 puts the bow down, roll > 0 the hull's +x side up). Fills `out`.
 */
export function rideWaves(x, z, yaw, len, beam, out = {}) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx, a = len / 2, b = beam / 2;
  const hb = waveHeight(x + fx * a, z + fz * a), hs = waveHeight(x - fx * a, z - fz * a);
  const hr = waveHeight(x + rx * b, z + rz * b), hl = waveHeight(x - rx * b, z - rz * b);
  out.y = Math.max((hb + hs) * 0.5, (hr + hl) * 0.5, waveHeight(x, z));
  out.pitch = -Math.atan2(hb - hs, len);
  out.roll = Math.atan2(hr - hl, beam);
  return out;
}

const f = (v) => v.toFixed(6);
export const WAVE_GLSL = /* glsl */ `
uniform float uWavePhase[${WAVES.length}];
uniform float uWaveTurn[${WAVES.length}];
uniform float uWaveScale;
uniform float uSwellScale;
uniform float uTime;
${SEA_ZONE_GLSL}
// k is seaWaveK(p), what the sea zones make of the waves there: a shader that samples the
// waves more than once works it out once (a vertex, a pixel) and passes it in.
// The swell there: the weather's, as the zones scale it, or rough water's floor if that is more.
float swellAt(vec3 k) { return max(uSwellScale * k.y, k.z); }
// The rogue wave at p, if there is one (uRogueH > 0). x: how high it stands there, in
// metres; yz: its slope there, for the colouring. As rogueShape() above.
uniform vec4 uRogue;
uniform float uRogueH;
vec3 rogueWave(vec2 p) {
  if (uRogueH <= 0.0) return vec3(0.0);
  vec2 q = p + uSeaOrigin - uRogue.xy;
  float a = dot(q, uRogue.zw); float b = dot(q, vec2(-uRogue.w, uRogue.z));
  float w = a > 0.0 ? ${f(ROGUE.front)} : ${f(ROGUE.back)};
  float h = uRogueH * exp(-a * a / (w * w)) * (1.0 - smoothstep(${f(ROGUE.reach[0])}, ${f(ROGUE.reach[1])}, abs(b)));
  return vec3(h, uRogue.zw * (-2.0 * a * h / (w * w)));
}
float waveHeightK(vec2 p, vec3 k) {
  float h = 0.0; float hs = 0.0; float s;
${WAVES.map((w, i) => `  s = (sin(dot(p, vec2(${f(w.dx * w.k)}, ${f(w.dz * w.k)})) + uWavePhase[${i}]) + 1.0) * 0.5; ${w.swell ? 'hs' : 'h'} += ${f(w.a)} * (2.0 * s * s - 0.75);`).join('\n')}
  return h * uWaveScale * k.x + hs * swellAt(k) + rogueWave(p).x;
}
float waveHeight(vec2 p) { return waveHeightK(p, seaWaveK(p)); }
`;

export const NOISE_GLSL = /* glsl */ `
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

// Colouring-only version of waveHeight for the ocean's fragment shader (include after
// WAVE_GLSL): the height and its slope in one pass, so a pixel pays for each wave once.
// Each wave is weighted by gWaveK, set once per pixel by setWaveLod(): a wave fades out as
// a pixel grows to cover a good part of its length (so far water can't shimmer into
// stripes), and loses most of its contrast with distance, short waves first.
// The boat and the water's shape still use the full waveHeight. `k` is the sea zones'
// factor for the pixel, as for waveHeightK.
// (lodSum writes out the sum over the waves, or over the storm swells, which are left out where there are none.)
const lodSum = (swell) => WAVES.map((w, i) => (w.swell !== swell ? '' : `  th = dot(p, vec2(${f(w.dx * w.k)}, ${f(w.dz * w.k)})) + uWavePhase[${i}]; s = sin(th) * 0.5 + 0.5; a = ${f(w.a)} * gWaveK[${i}]; ${swell ? 'hs' : 'h'} += a * (2.0 * s * s - 0.75); ${swell ? 'gs' : 'g'} += vec2(${f(w.dx * w.k)}, ${f(w.dz * w.k)}) * (2.0 * a * s * cos(th));`)).filter(Boolean).join('\n');
export const WAVE_LOD_GLSL = /* glsl */ `
float gWaveK[${WAVES.length}];
float waveLodK(float len, float px, float dist) {
  return (1.0 - smoothstep(0.22, 0.6, px / len)) * mix(1.0, 0.08, smoothstep(3.0, 12.0, dist / len));
}
void setWaveLod(float px, float dist) {
${WAVES.map((w, i) => `  gWaveK[${i}] = waveLodK(${f(TAU / w.k)}, px, dist);`).join('\n')}
}
float waveLod(vec2 p, vec3 k, out vec2 slope) {
  float h = 0.0; float hs = 0.0; vec2 g = vec2(0.0); vec2 gs = vec2(0.0); float th; float s; float a; float swell = swellAt(k);
${lodSum(false)}
  if (swell > 0.0) { // (most of the time there is none)
${lodSum(true)}
  }
  slope = g * (uWaveScale * k.x) + gs * swell;
  return h * uWaveScale * k.x + hs * swell;
}
`;
