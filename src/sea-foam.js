// The sea's foam: where there is any, and how it moves (the numbers are SEA_FOAM in config.js).
//
// Foam is where water breaks, and it stays in the water once it is made. So there are three
// places for it: the surf along a shore, the lace the surf leaves over the shallows, and
// the open sea's whitecaps with the short streaks they leave. Only a gale, or rough water,
// lays long lines of it over deep water. What moves it is the wind:
//   the drift   an offset the game keeps and moves each frame (stepFoam), so turning the
//               wind changes which way the foam goes from now on and never moves the foam
//               that is already there;
//   the frame   the lace is stretched along the wind, so its frame has to turn. It turns
//               round the camera (moveFoam rebases it as the camera moves), a long way
//               behind the wind and slowly, so nothing near you swings;
//   the caps    keep time by the waves themselves: a cell's lot is drawn each time a crest
//               of its wave goes by (waves.js counts them), so nothing reads a wrapped clock.
// The rules are here twice, from the same numbers: as functions for the CPU (and for
// tools/check.mjs, which holds the two together) and as FOAM_GLSL for the ocean's shader.
// Pure: no three.js and no DOM.
import { SEA_FOAM } from './config.js';
import { WAVES, WAVE_TURNS, waveUniforms } from './waves.js';
import { TAU, clamp, lerp, smoothstep, wrapAngle } from './util.js';

const C = SEA_FOAM, L = C.lace, CAP = C.cap, B = C.breaker;
const f = (v) => v.toFixed(6);

// ---- the rules: how much foam, by wind and by distance from a shore
/** How hard the sea is breaking: 0 in a calm, 1 in a gale. Rough water (0-1, sea-zones.js) breaks under any sky. */
export const foamState = (wind, rough = 0) => Math.max(clamp((wind - C.calm) / (C.gale - C.calm), 0, 1), clamp(rough * C.rough, 0, 1));

/**
 * How much lace lies on the water (0-1) where the shore map reads `off` (0 at a shore, 1 at
 * the shelf's edge and beyond), in a sea state `s`; `home` is how much of home waters is here.
 */
export function foamLace(off, s, home = 0) {
  const surf = (1 - smoothstep(0, L.surf + L.surfWide * s, off)) * lerp(L.surfCalm, 1, s);
  const reach = lerp(L.reach, 1, smoothstep(0.1, L.reachAt, s));
  const shelf = lerp(L.shelf[0], L.shelf[1], s) * (1 - smoothstep(0, reach, off)) * (1 - home * 0.7);
  const open = L.open * smoothstep(L.openFrom, 1, s) * (1 - home);
  return Math.max(surf, shelf, open);
}

/** The share of the caps' cells that break as a crest passes, in a sea state `s`: none below a light wind. */
export function foamCover(s) {
  const s0 = (C.light - C.calm) / (C.gale - C.calm);
  return C.cover * Math.pow(clamp((s - s0) / (1 - s0), 0, 1), C.coverPow);
}

/**
 * How high the sea has to stand, as a share of its height, for a crest to break white along its
 * length in a sea state `s`: higher than any sea stands until the wind is strong, lower the
 * stronger it blows, and higher in home waters.
 */
export function foamBreak(s, home = 0) {
  return lerp(B.top[0], B.top[1], smoothstep(B.from, 1, s)) + home * B.home + (1 - smoothstep(B.from, B.from + 0.1, s)) * 9;
}

/** How fast the foam drifts downwind, m/s; the gust bands run SEA_FOAM.gusts times as fast. */
export const foamSpeed = (wind) => C.drift * wind;

// ---- the drift and the frame
// Shared with every material that draws foam (the ocean, the shore's surf), as the waves are.
export const foamUniforms = {
  uFoamFrame: { value: new Float32Array([1, 0, 0, 0]) }, // the frame's downwind axis (x, z) and the point it turns round (x, z)
  uFoamDrift: { value: new Float32Array(2) },            // where the lace has got to, in the frame
  uGustDrift: { value: new Float32Array(2) },            // …and the gust bands
  uFoamSlip: { value: new Float32Array(2) },             // how far the wind has carried the water's foam, on the map's own axes (the caps' cells)
  uFoamWind: { value: new Float32Array([1, 0, C.calm]) }, // the way the wind blows (x, z) and its strength, smoothed
};

/** The foam's state: nothing has drifted, and the frame takes the first wind it is given. */
export function freshFoam() {
  return { angle: null, wind: C.calm, wx: 1, wz: 0, cx: 0, cz: 0, drift: [0, 0], gust: [0, 0], slip: [0, 0] };
}

/**
 * One frame: the wind blows towards (wx, wz), any length, at `strength`. The foam moves
 * downwind by the wind's pace, and the frame turns a little further towards the wind's line
 * (it is an axis, not an arrow: the lace looks the same turned half way round).
 */
export function stepFoam(F, wx, wz, strength, dt) {
  const l = Math.hypot(wx, wz);
  if (l > 1e-6) { F.wx = wx / l; F.wz = wz / l; }
  const want = Math.atan2(F.wz, F.wx);
  if (F.angle == null) { F.angle = want; F.wind = strength; }
  F.wind += (strength - F.wind) * (1 - Math.exp(-dt / C.ease));
  const off = wrapAngle((want - F.angle) * 2) / 2;
  F.angle = wrapAngle(F.angle + clamp(off * (1 - Math.exp(-dt / C.lag)), -C.turn * dt, C.turn * dt));
  const v = foamSpeed(F.wind) * dt, dx = F.wx * v, dz = F.wz * v, c = Math.cos(F.angle), s = Math.sin(F.angle);
  const ax = dx * c + dz * s, az = dz * c - dx * s; // the step, along and across the frame
  F.drift[0] -= ax; F.drift[1] -= az;
  F.gust[0] -= ax * C.gusts; F.gust[1] -= az * C.gusts;
  F.slip[0] += dx; F.slip[1] += dz;
  return F;
}

/** The frame turns round (cx, cz), the camera: moving that point moves no foam. */
export function moveFoam(F, cx, cz) {
  const c = Math.cos(F.angle || 0), s = Math.sin(F.angle || 0), dx = cx - F.cx, dz = cz - F.cz;
  const ax = dx * c + dz * s, az = dz * c - dx * s;
  F.drift[0] += ax; F.drift[1] += az;
  F.gust[0] += ax; F.gust[1] += az;
  F.cx = cx; F.cz = cz;
  return F;
}

/** Where on the sea the piece of lace (or, with `gust`, of a gust band) at (qx, qz) in the frame lies now. */
export function foamPlace(F, qx, qz, gust = false, out = [0, 0]) {
  const o = gust ? F.gust : F.drift, c = Math.cos(F.angle || 0), s = Math.sin(F.angle || 0), ax = qx - o[0], az = qz - o[1];
  out[0] = F.cx + ax * c - az * s; out[1] = F.cz + ax * s + az * c;
  return out;
}

/** The other way: where in the frame the point (x, z) of the sea is now. */
export function foamCoord(F, x, z, gust = false, out = [0, 0]) {
  const o = gust ? F.gust : F.drift, c = Math.cos(F.angle || 0), s = Math.sin(F.angle || 0), dx = x - F.cx, dz = z - F.cz;
  out[0] = dx * c + dz * s + o[0]; out[1] = dz * c - dx * s + o[1];
  return out;
}

/** Hand the state to the shaders. */
export function showFoam(F) {
  const U = foamUniforms, c = Math.cos(F.angle || 0), s = Math.sin(F.angle || 0);
  U.uFoamFrame.value.set([c, s, F.cx, F.cz]);
  U.uFoamDrift.value.set(F.drift);
  U.uGustDrift.value.set(F.gust);
  U.uFoamSlip.value.set(F.slip);
  U.uFoamWind.value.set([F.wx, F.wz, F.wind]);
}

// ---- the caps' clock
// The two waves the caps keep time by: the biggest two of the wave set (not the storm's swell).
export const CAP_WAVES = [0, 1];
/** The longest a cap and its lace last, in seconds: less than the shortest period of its waves. */
export const CAP_LIFE = CAP.white + CAP.fade[1];
/**
 * A cell of wave `i` whose cap is born `along` metres along that wave's way: `n` counts the
 * crests that have passed it (wrapped at WAVE_TURNS: its lot is drawn anew at each), and
 * `part` is how far the last one has got, in wavelengths. As the shader's capLayer.
 */
export function capCycle(i, along, out = {}) {
  const s = (Math.PI / 2 - WAVES[i].k * along - waveUniforms.uWavePhase.value[i]) / TAU + waveUniforms.uWaveTurn.value[i];
  const n = Math.floor(s);
  out.n = ((n % WAVE_TURNS) + WAVE_TURNS) % WAVE_TURNS; out.part = s - n;
  return out;
}

/** The waves long enough for a crest to be seen breaking along its length, and how long that is, m. */
export const CREST_FROM = 55;
export const CREST_WAVES = WAVES.map((w, i) => i).filter((i) => TAU / WAVES[i].k >= CREST_FROM);

// ---- the same for the shaders
// The waves as they were `ago` seconds back (waves.js keeps each one's phase now, and they
// turn at a steady pace). Include after WAVE_GLSL.
export const WAVE_AGO_GLSL = /* glsl */ `
float waveAgo(vec2 p, vec3 k, float ago) {
  float h = 0.0; float hs = 0.0; float s;
${WAVES.map((w, i) => `  s = (sin(dot(p, vec2(${f(w.dx * w.k)}, ${f(w.dz * w.k)})) + uWavePhase[${i}] + ${f(w.omega)} * ago) + 1.0) * 0.5; ${w.swell ? 'hs' : 'h'} += ${f(w.a)} * (2.0 * s * s - 0.75);`).join('\n')}
  return h * uWaveScale * k.x + hs * swellAt(k);
}
// How far the long waves (the ones a crest is seen on: ${CREST_FROM} m and longer) have fallen at p in the last
// ago seconds: nothing where one of their crests is passing, more behind it, less than nothing ahead.
float crestFall(vec2 p, vec3 k, float ago) {
  float h = 0.0; float hs = 0.0; float th; float s; float t;
${CREST_WAVES.map((i) => { const w = WAVES[i]; return `  th = dot(p, vec2(${f(w.dx * w.k)}, ${f(w.dz * w.k)})) + uWavePhase[${i}]; s = (sin(th + ${f(w.omega)} * ago) + 1.0) * 0.5; t = (sin(th) + 1.0) * 0.5; ${w.swell ? 'hs' : 'h'} += ${f(w.a * 2)} * (s * s - t * t);`; }).join('\n')}
  return h * uWaveScale * k.x + hs * swellAt(k);
}
`;

// The rules above, line for line (tools/check.mjs works each one out and compares), and the
// frame. Any material that draws foam includes this and takes foamUniforms.
export const FOAM_RULES_GLSL = /* glsl */ `
uniform vec4 uFoamFrame;
uniform vec2 uFoamDrift;
uniform vec2 uGustDrift;
uniform vec2 uFoamSlip;
uniform vec3 uFoamWind;
float foamState(float wind, float rough) {
  return max(clamp((wind - ${f(C.calm)}) / ${f(C.gale - C.calm)}, 0.0, 1.0), clamp(rough * ${f(C.rough)}, 0.0, 1.0));
}
float foamLace(float off, float s, float home) {
  float surf = (1.0 - smoothstep(0.0, ${f(L.surf)} + ${f(L.surfWide)} * s, off)) * mix(${f(L.surfCalm)}, 1.0, s);
  float reach = mix(${f(L.reach)}, 1.0, smoothstep(0.1, ${f(L.reachAt)}, s));
  float shelf = mix(${f(L.shelf[0])}, ${f(L.shelf[1])}, s) * (1.0 - smoothstep(0.0, reach, off)) * (1.0 - home * 0.7);
  float open = ${f(L.open)} * smoothstep(${f(L.openFrom)}, 1.0, s) * (1.0 - home);
  return max(surf, max(shelf, open));
}
float foamCover(float s) {
  return ${f(C.cover)} * pow(clamp((s - ${f((C.light - C.calm) / (C.gale - C.calm))}) / ${f(1 - (C.light - C.calm) / (C.gale - C.calm))}, 0.0, 1.0), ${f(C.coverPow)});
}
float foamBreak(float s, float home) {
  return mix(${f(B.top[0])}, ${f(B.top[1])}, smoothstep(${f(B.from)}, 1.0, s)) + home * ${f(B.home)} + (1.0 - smoothstep(${f(B.from)}, ${f(B.from + 0.1)}, s)) * 9.0;
}
// A point of the sea in the foam's frame: x downwind and y across, from the point the frame turns round.
vec2 foamFrame(vec2 p) {
  vec2 r = p - uFoamFrame.zw;
  return vec2(dot(r, uFoamFrame.xy), dot(r, vec2(-uFoamFrame.y, uFoamFrame.x)));
}
`;

// What foam can't do, whatever its noise says (noise is 0 to 1), so that a pixel it can't reach is left out: the most the
// noise adds to a crest's height (`high`) and to how far it has fallen (`fell`), the widest a crest's line gets (`wide`), and
// how far a cap's white reaches in its own sizes (`cap`). The `foam` check holds these to the sums in FOAM_GLSL.
export const FOAM_MOST = { high: B.rag * 0.5 + B.rag * 1.6 * 0.5, fell: (0.75 + 0.4) * B.line, wide: B.line * 1.3, cap: 1.66 };
const MOST = FOAM_MOST, CAP_SMALL = 0.45; // (how small a cap is whose crest only just made it)

const capWave = (i) => `vec4(${f(WAVES[i].dx)}, ${f(WAVES[i].dz)}, ${f(WAVES[i].k)}, ${f(TAU / WAVES[i].omega)}), uWavePhase[${i}], uWaveTurn[${i}]`;

// The ocean's foam (ocean.js includes it after the waves, the noise, WAVE_AGO_GLSL and
// FOAM_RULES_GLSL, and calls seaFoam once a pixel). Foam is most of what the sea costs and most of the sea has none,
// so each kind is worked out only where it can show, and the picture is the one it would be if all of it were worked
// out everywhere: a test that leaves something out must be one that something would have come to nothing by.
export const FOAM_GLSL = /* glsl */ `
#ifdef LOW_Q
  #define FOAM_OCT 2
#else
  #define FOAM_OCT 4
#endif
#define LACE_FROM 0.02 // how much lace there has to be, near the camera, before any shows (seen, not proved: compare pictures if the lace's sums change)
#define LACE_FAR 0.015 // metres of sea under a pixel, from which its soft edge can show some where there is none (with TAA; without, any)
float fbmF(vec2 x) {
  float s = 0.0, a = 0.5, norm = 0.0;
  for (int i = 0; i < FOAM_OCT; i++) { s += a * vnoise(x); norm += a; x = x * 2.03 + 17.1; a *= 0.5; }
  return s / norm;
}
uniform float uFine; // how big a pixel is, against the frame's own (render/drawing.js)
// Crisp, anti-aliased threshold of a scalar field (cel-style edge).
float cel(float field, float thr) {
  float w = fwidth(field) * uFine * 1.6 + 0.004; // crisp, just anti-aliased
  return smoothstep(thr - w, thr + w, field);
}
// The noise every kind of foam shares, worked out when the first of them at a pixel asks: the lace's
// winding (foamWarp) and its ragged edges and holes (foamRag). foamAt() says where the pixel is, in the lace's pattern.
vec2 gFoamP; vec2 gFoamWarp; float gFoamRag; bool gWarped; bool gRagged;
void foamAt(vec2 fp) { gFoamP = fp; gWarped = false; gRagged = false; }
vec2 foamStretch() { return gFoamP * vec2(0.08, 0.22); } // stretched along the wind
vec2 foamWarp() {
  if (!gWarped) {
    vec2 q = foamStretch() * 0.55;
    gFoamWarp = vec2(vnoise(q + 3.7), vnoise(q + 9.2)) - 0.5;
    gWarped = true;
  }
  return gFoamWarp;
}
float foamRag() {
  if (!gRagged) {
    gFoamRag = vnoise(gFoamP * vec2(0.22, 0.55) + foamWarp() * 3.0 + 5.0) * 0.5 + vnoise(gFoamP * vec2(0.6, 1.3) + 11.0) * 0.32
             + vnoise(gFoamP * vec2(1.5, 2.6) + 2.0) * 0.18;
    gRagged = true;
  }
  return gFoamRag;
}
// One layer of whitecaps. The sea is cut into cells ${CAP.along} m long the way one wave runs (wv: its
// direction, wave number and period) and ${CAP.across} m across, drifting with the wind. Each time a crest
// of that wave passes the spot in a cell where its cap is born, the cell draws its lot
// against cover; if it wins, and the whole sea stood high there at that moment, a white
// crescent rides the crest for ${CAP.white} s and leaves lace in the water behind it.
// size: how many times a light wind's cap it is; pw: the point, as the colouring bends it; norm: what turns a wave height into the share of
// the sea's height the colouring calls hn. Returns (the white, the lace it left).
// (It gives up as soon as it can: too far to see, no cap young enough, the lot lost, or the pixel outside what this cell's cap could cover.)
vec2 capLayer(vec2 pw, vec4 wv, float ph, float turn, float seed, float cover, float size, vec3 seaK, float norm, float hn) {
  vec2 dir = wv.xy, across = vec2(-wv.y, wv.x);
  float slipA = dot(uFoamSlip, dir), slipB = dot(uFoamSlip, across);
  vec2 m = vec2(dot(pw, dir) - slipA, dot(pw, across) - slipB); // metres along and across, in the drifting water
  vec2 wpx = fwidth(m) * uFine;
  float we0 = max(wpx.x * ${f(1 / CAP.thick[1])}, wpx.y * ${f(2 / CAP.wide[1])});
  float seen = 1.0 - smoothstep(${f(CAP.see[0])}, ${f(CAP.see[1])}, we0);
  if (seen <= 0.0) return vec2(0.0);
  float row = floor(m.y / ${f(CAP.across)});
  float shift = hash12(vec2(row, seed)) * ${f(CAP.along)}; // rows are staggered, so the cells are no grid
  float col = floor((m.x + shift) / ${f(CAP.along)});
  vec2 id = vec2(col, row + seed * 61.0);
  float len = ${f(TAU)} / wv.z, speed = len / wv.w, run = speed * ${f(CAP.white)};
  float x0 = ${f(CAP.thick[1] * CAP.grow)} + hash12(id + 1.7) * (${f(CAP.along - 2 * CAP.thick[1] * CAP.grow - 1)} - run);
  // where its cap is born, along the wave's way, on the sea as drawn: the crests that have passed it, and how far the last has got
  float along0 = col * ${f(CAP.along)} - shift + x0 + slipA;
  float s = (${f(Math.PI / 2)} - wv.z * along0 - ph) / ${f(TAU)} + turn;
  float n = floor(s), part = s - n, age = part * wv.w;
  if (age > ${f(CAP.white + CAP.fade[1])}) return vec2(0.0);
  float nm = mod(n, ${f(WAVE_TURNS)});
  float won = smoothstep(0.0, 0.04, cover - hash12(id + vec2(nm * 0.37, nm * 1.13 + 3.0)));
  if (won <= 0.0) return vec2(0.0);
  float fadeFor = mix(${f(CAP.fade[0])}, ${f(CAP.fade[1])}, hash12(id + 2.9));
  if (age > ${f(CAP.white)} + fadeFor) return vec2(0.0);
  float big = hash12(id + 5.3); // how big a one it is
  float halfW = mix(${f(CAP.wide[0] / 2)}, ${f(CAP.wide[1] / 2)}, big) * size, thickest = mix(${f(CAP.thick[0])}, ${f(CAP.thick[1])}, big) * size;
  float y0 = mix(halfW + 0.4, ${f(CAP.across - 0.4)} - halfW, hash12(id + 9.1));
  float x = m.x + shift - col * ${f(CAP.along)} - x0, y = m.y - row * ${f(CAP.across)} - y0; // from where it was born: along, and across from its middle
  float front = min(part * len, run);
  // is this pixel anywhere near it? The noise pushes the white's edge out to ${MOST.cap} times its size at most, the lace stays between where it was born and the crest
  vec2 most = (vec2(thickest, halfW) + wpx * 0.6) * ${f(MOST.cap)};
  float back = y / (halfW * ${f(CAP_SMALL)}); // (as far back as the crescent bows here)
  if (abs(y) > most.y || x > front + most.x || x < min(-thickest, front - most.x - ${f(CAP.bow)} * thickest * back * back)) return vec2(0.0);
  float born = 1.0;
#ifndef LOW_Q
  // was the sea a crest there then? (the cell has drifted with the wind since)
  vec2 b = dir * along0 + across * (row * ${f(CAP.across)} + y0 + slipB) - uFoamWind.xy * (${f(C.drift)} * uFoamWind.z * age);
  born = smoothstep(${f(CAP.crest - 0.12)}, ${f(CAP.crest + 0.08)}, waveAgo(b, seaK, age) * norm);
  if (born <= 0.0) return vec2(0.0);
  halfW *= mix(${f(CAP_SMALL)}, 1.0, born); // (a crest that only just made it breaks small)
#endif
  float ny = y / halfW;
  // the white crescent on the crest: it bursts, holds, and breaks up into lace where it stops
  float grow = smoothstep(0.0, ${f(CAP.burst)}, age), thin = smoothstep(${f(CAP.white - 0.15)}, ${f(CAP.white + CAP.dissolve)}, age);
  float thick = thickest * mix(0.45, 1.0, grow) * mix(0.6, 1.0, born);
  float hw = halfW * mix(0.4, 1.0, grow);
  // (drawn a pixel's share bigger and that much fainter, so one too small to see is a faint dash and never a flicker)
  vec2 rad = vec2(thick, hw) + wpx * 0.6;
  vec2 at = vec2(x - front + ${f(CAP.bow)} * thick * ny * ny, y) / rad;
  // (the same question again, now that its size is known)
  if (dot(at, at) > ${f(MOST.cap * MOST.cap)} && (x < -thick || x > front || abs(ny) > 1.2)) return vec2(0.0);
  float rag = foamRag();
  float ragged = (rag - 0.5) * mix(0.8, 1.8, thin) + (vnoise(m * 1.7 + id) - 0.5) * 0.5;
  float e = length(at) + ragged + thin * 0.9;
  float soft = clamp(max(wpx.x / rad.x, wpx.y / rad.y) * 1.2, 0.05, 1.0);
  float white = (1.0 - smoothstep(1.0 - soft, 1.0, e)) * (thick * hw) / (rad.x * rad.y) * smoothstep(-0.15, 0.2, hn);
  // the lace it leaves: a net of threads from where it was born to where the crest has got to, older and thinner at the start
  float since = age - max(x, 0.0) / speed;
  float gone = clamp(since / fadeFor, 0.0, 1.0);
  vec2 lq = m * vec2(0.55, 0.85) + id * 3.7;
  float net = 1.0 - abs(vnoise(lq) * 0.65 + vnoise(lq * 2.3 + 5.0) * 0.35 - 0.5) * 2.0; // 1 along a thread
  float lw = clamp(max(wpx.x, wpx.y) * 1.4, 0.03, 0.6);
  float thr = mix(0.62, 0.93, gone);
  float lace = smoothstep(thr - lw, thr + lw, net + (rag - 0.5) * 0.35) * (1.0 - gone) * (1.0 - gone) * step(0.0, since)
             * (1.0 - smoothstep(0.2, 0.6, lw) * 0.7); // (threads too fine to draw fade out; they don't smear into a pale patch)
  float track = smoothstep(-thick, 0.0, x) * (1.0 - smoothstep(front - thick, front, x)) * (1.0 - smoothstep(0.45, 0.95, abs(ny) + (rag - 0.5) * 0.5));
  return vec2(white, lace * track) * (smoothstep(0.0, 0.3, born) * won * seen);
}
// The sea's foam at a pixel. Returns (foam, the far lightening): foam is crisp and near,
// the lightening is what foam too far off to draw does to the water's colour.
//   p, pw      the point, and the point as the colouring bends it (where its waves are read)
//   n, hn      the surface's normal, and how high the water stands there as a share of the sea's height (amp)
//   waveK      how lively the colouring draws the waves here
//   off        the shore map: 0 at a shore, 1 at the shelf's edge and beyond
//   look       what the sea zones say (how much of home waters, of rough water)
//   gust, calm a gust on the water; still water has no foam
//   dist, px   metres to the camera, and of sea under the pixel; vy: how steeply it is looked down on
// Afterwards foamRag() is the lace's ragged noise here, for whoever draws more foam on top (a rogue wave's breaking top).
vec2 seaFoam(vec2 p, vec2 pw, vec3 n, float hn, float amp, float waveK, vec3 seaK, float off, vec2 look, float gust, float calm, float dist, float px, float vy) {
  float s = foamState(uFoamWind.z, look.y);
  float a = clamp(foamLace(off, s, look.x) + gust * 0.08 * s, 0.0, 1.0) * calm;
  float cover = foamCover(s) * (1.0 - uRain * ${f(C.rain)} * (1.0 - s)) * (1.0 - look.x * ${f(1 - C.home)}) * calm; // (rain flattens a breeze's caps, not a gale's)
  float detail = 1.0 - smoothstep(260.0, 700.0, dist);
  vec2 fx = uFoamFrame.xy, fy = vec2(-uFoamFrame.y, uFoamFrame.x);
  vec2 ws = foamFrame(p) + uFoamDrift;
  // (the pattern leans a little with the surface, so a streak bends over each wave without sloshing on it)
  foamAt(ws + vec2(dot(n.xz, fx), dot(n.xz, fy)) * 1.6);
  // ---- breaking crests: in a strong wind the highest crests break white along their length, as a
  // rogue wave's top does. The line is where a crest of the long waves is passing and the whole sea
  // stands high, and behind it the crest leaves lace on its back
  float norm = waveK / amp, top = foamBreak(s, look.x), crest = 0.0, left = 0.0;
  if (top < 4.0 && calm > 0.0 && dist < 1100.0) {
    // (by the long waves alone, so the band is as wide on a small sea as on a big one; the short ones
    // still say where along the crest the sea stands high enough to break)
    float fall = crestFall(pw, seaK, ${f(B.ago)}) * norm;
    float e = max(0.012, px * 0.03);
    // (could there be a line here, or lace behind one, whatever the noise says?)
    if ((abs(fall) < ${f(MOST.wide * 1.3 + MOST.fell)} + e && hn > top - ${f(0.08 + MOST.high)})
      || (fall > ${f(B.line * 0.5 - MOST.fell)} && fall < ${f(B.trail + MOST.fell)} && hn + fall > top - ${f(0.45 + MOST.high + MOST.fell)})) {
      float rag = foamRag();
      float lump = vnoise(gFoamP * 0.06 + 17.0) - 0.5; // (it breaks in stretches, in the drifting water)
      float fell = fall + ((rag - 0.5) * 1.5 + lump * 0.8) * ${f(B.line)};
      float high = hn + (rag - 0.5) * ${f(B.rag)} + lump * ${f(B.rag * 1.6)};
      // (the band sits astride the crest, a little more of it down the face the wave is coming by)
      float wide = ${f(B.line)} * mix(0.35, 1.3, smoothstep(top - 0.05, top + 0.45, high)); // (widest where the sea stands highest: its ends taper)
      crest = smoothstep(top - 0.08, top + 0.02, high) * (1.0 - smoothstep(wide - e, wide + e, abs(fell + wide * 0.3)))
            * calm * (1.0 - smoothstep(500.0, 1100.0, dist)) * (1.0 - smoothstep(1.5, 4.0, px));
      left = smoothstep(top - 0.45, top - 0.1, high + fell) * smoothstep(${f(B.line * 0.5)}, ${f(B.line)}, fell) * (1.0 - smoothstep(${f(B.line)}, ${f(B.trail)}, fell)) * calm;
    }
  }
  // ---- the lace: winding streaks in the foam's frame (x downwind, y across), draped over the swell.
  // It lies in patches: thick here, gone there, more evenly the more of it there is
  float much = 0.0;
  if (a >= 0.004) {
    vec2 fq = foamStretch() + foamWarp() * 2.6;
    float patchy = vnoise(fq * 0.21 + 47.0) * 0.6 + vnoise(fq * 0.5 + 13.0) * 0.4;
    float lies = mix(0.82, 0.18, a);
    much = smoothstep(lies - 0.1, lies + 0.1, patchy) * mix(0.6, 1.0, a);
  }
#ifdef LOW_Q
  much = max(much, left * 0.5); // (its lace has fewer octaves, and fills in where there is a lot of it)
#else
  much = max(much, left * 0.85);
#endif
  float foam = crest;
  // Up close, less than LACE_FROM of it never comes to a streak, so there is nothing to work out. Further off a pixel
  // takes in more sea than one streak, and its soft edge finds a little foam even there: that much is worked out everywhere.
  // (so is all of it without TAA: near the camera a lone pixel here and there has some as well, and nothing would average it away)
  // (the streaks' edges go by how the pattern changes from pixel to pixel, so a block of four works it out together or not at all)
  bool wide = px > LACE_FAR * uTrust;
  float ask = detail > 0.0 && (wide || much > LACE_FROM) ? 1.0 : 0.0;
  ask = max(ask, abs(dFdx(ask))); ask = max(ask, abs(dFdy(ask)));
  if (ask > 0.0) {
    vec2 fp = gFoamP, fq = foamStretch() + foamWarp() * 2.6;
    float rag = foamRag();
    // winding veins (ridged noise) that swell into lacy patches where the body field is high
    float veinN = fbmF(fq) + (rag - 0.5) * 0.05;
    // Where the noise is nearly flat a ridge would fill in as one big slab, so narrow it by
    // the noise's own gradient (taken in pattern space from screen derivatives).
    vec2 qx = dFdx(fq), qy = dFdy(fq);
    float det = qx.x * qy.y - qx.y * qy.x;
    float gx = dFdx(veinN), gy = dFdy(veinN);
    float grad = length(vec2(gx * qy.y - gy * qx.y, gy * qx.x - gx * qy.x)) / max(abs(det), 1e-9);
    float flatK = clamp(0.5 / max(grad, 0.05), 1.0, 5.0);
    float vein = 1.0 - clamp(abs(veinN - 0.5) * 5.0 * flatK, 0.0, 1.0);
    float body = vnoise(fq * 0.45 + 21.0) * 0.65 + vnoise(fq * 1.3 + 5.0) * 0.35;
    float field = vein * 0.7 + body * 0.25 + (rag - 0.5) * 0.55 + smoothstep(-0.2, 0.9, hn) * 0.07;
#ifdef LOW_Q
    float lace = cel(field, mix(1.3, 0.83, sqrt(much))) * detail;
#else
    float lace = cel(field, mix(1.3, 0.83, sqrt(much)) - left * 0.05) * detail;
#endif
    if (!wide) lace *= smoothstep(LACE_FROM, LACE_FROM * 2.0, much); // (no edge where the working-out starts)
    foam = max(foam, lace);

#ifndef LOW_Q
    // scattered flecks trailing off the streaks
    if (much > 0.03 && dist < 190.0) {
      vec2 sc = fp * vec2(0.55, 0.9);
      vec2 si = floor(sc);
      vec2 sf = fract(sc) - 0.5 - (vec2(hash12(si + 4.0), hash12(si + 6.0)) - 0.5) * 0.5;
      float sl = length(sf * vec2(0.6, 1.0)) + (vnoise(sc * 6.0) - 0.5) * 0.06;
      float speck = (1.0 - cel(sl, 0.06 + hash12(si + 2.0) * 0.1))
                  * step(1.05 - much * 0.17, hash12(si) * 0.45 + field * 0.6) * smoothstep(0.03, 0.25, much)
                  * (1.0 - smoothstep(60.0, 190.0, dist));
      foam = max(foam, speck);
    }
#endif
  }

  // ---- whitecaps: the open sea's whole foam in fair weather
  if (cover > 0.001) {
    float size = mix(1.0, ${f(CAP.grow)}, s);
    vec2 cap = capLayer(pw, ${capWave(CAP_WAVES[0])}, 0.0, cover, size, seaK, norm, hn);
#ifndef LOW_Q
    cap = max(cap, capLayer(pw, ${capWave(CAP_WAVES[1])}, 1.0, cover, size, seaK, norm, hn));
#endif
    foam = max(foam, max(cap.x, cap.y * 0.85));
  }

  // ---- far away, foam too small to draw lightens the water by how much of it there is:
  // a calm sea stays plain blue to the horizon, a storm's goes a streaky grey
  float farFoam = (1.0 - detail) * a * 0.2 + smoothstep(0.6, 3.0, px) * cover * 0.22;
  if (farFoam > 0.0) {
    float streaky = vnoise(ws * vec2(0.006, 0.03) + 3.0) * 0.6 + vnoise(ws * vec2(0.017, 0.07) + 19.0) * 0.4;
    farFoam *= mix(0.45, 1.4, smoothstep(0.3, 0.7, streaky));
  }
  // ...and rough water's whitecaps show from well outside it: pale dashes lying
  // across the wind, a broken line once distance flattens them against the horizon
  if (look.y > 0.01 && detail < 1.0) {
    vec2 cq = ws * vec2(0.16, 0.03) + foamWarp() * 1.5;
    float dash = smoothstep(0.57, 0.65, vnoise(cq + 9.0) * 0.6 + vnoise(cq * 2.3 + 41.0) * 0.4);
    // Far off a pixel covers too much sea to tell one dash from the next, and gets their
    // average. Seen nearly edge-on from a deck, though, they still break up from side to
    // side, so near the horizon the line is cut by bearing instead.
    vec2 away = (p - cameraPosition.xz) / max(dist, 1.0);
    float cut = smoothstep(0.4, 0.56, vnoise(away * 34.0 + dist * 0.004 + uGustDrift.x * 0.004));
    float farDash = mix(0.22, cut * 0.85, 1.0 - smoothstep(0.015, 0.06, vy));
    dash = mix(dash, farDash, smoothstep(5.0, 30.0, px));
    farFoam = max(farFoam, (1.0 - detail) * pow(look.y, 0.6) * dash * 0.9);
  }
  return vec2(foam, farFoam);
}
`;
