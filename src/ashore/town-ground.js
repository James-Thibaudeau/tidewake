// A town's ground on foot (Phase 22.3): detail painted in the shader over the vertex colours
// of the same ground the sea draws (town-shapes.js's ground batch, every triangle tagged), so
// the quay, the streets and the plinths have a texture at a walker's distance and stay flat
// colour from the deck. What each tag is drawn as is the near kit's (town-near.js, `ground`):
//   flags     the quay: big flagstones in courses along it, each a shade of its own, dark
//             joints, worn hollows, cracks, lichen
//   cobbles   the main street and the square: rounded stones in rows across the way, each
//             catching the light on its crown, moss in some joints
//   setts     a stair's treads: small squared stones
//   earth     the lanes: packed earth, darker where it is trodden, pebbles, a few weeds
//   path      the path up the hill: lighter earth, grass creeping in, stones
//   boards    a boardwalk or a deck: planks across it with gaps, grain, nail heads
//   masonry   plinths, kerbs, the quay's wall: dressed blocks on a face, slabs on a top; a
//             wet band and weed at the waterline, barnacles under it
//   timber    piles: grain up them, weed and wet at the waterline
//   snow      Frostharbor's lanes, its path and the banks: trodden snow, footprints, a glint of frost
//   swept     its quay, main street and square: flagstones swept clear, snow left in the joints and in drifts
//   ice       its pond: blue and clear with white cracks, skates' curves over it, snow blown in from the edge
// The detail fades with distance before it can shimmer. The geometry carries `aKind` (an index
// into GROUND_LOOKS) and `aDir` (the way the paving runs, in the plane).
import { toonGradient, toonMaterial } from '../toon.js';

/** The looks the shader draws, by index (`aKind`). */
export const GROUND_LOOKS = ['flags', 'cobbles', 'setts', 'earth', 'path', 'boards', 'masonry', 'timber', 'snow', 'swept', 'ice'];

const NOISE = /* glsl */ `
float tgHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tgNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tgHash(i), tgHash(i + vec2(1.0, 0.0)), u.x), mix(tgHash(i + vec2(0.0, 1.0)), tgHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// a round dot in some cells of p (radius r of a cell): 0..1
float tgDots(vec2 p, float density, float r) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 o = (vec2(tgHash(ci + 3.7), tgHash(ci + 9.1)) - 0.5) * (1.0 - 2.0 * r);
  float d = length(f - o), rr = r * (0.6 + 0.4 * tgHash(ci + 1.3)), fw = fwidth(d) + 1e-4;
  return step(tgHash(ci), density) * (1.0 - smoothstep(rr - fw, rr + fw, d));
}
// a short stroke at a random angle in some cells of p: 0..1
float tgStroke(vec2 p, float density, float len, float wid) {
  vec2 ci = floor(p), f = fract(p) - 0.5, q = f - (vec2(tgHash(ci + 3.7), tgHash(ci + 9.1)) - 0.5) * 0.4;
  float a = tgHash(ci + 5.3) * 3.14159;
  vec2 dir = vec2(cos(a), sin(a));
  float d = length(q - dir * clamp(dot(q, dir), -len, len)), fw = fwidth(d) + 1e-4;
  return step(tgHash(ci), density) * (1.0 - smoothstep(wid - fw, wid + fw, d));
}
// stones laid in courses: p in stones (x along the course, y across). (how near a joint: 1 on it, the stone's own number, where in it 0..1)
vec4 tgBond(vec2 p, float lineW) {
  float row = floor(p.y);
  p.x += tgHash(vec2(row, 7.0)) * 0.6 + mod(row, 2.0) * 0.5;
  vec2 ci = vec2(floor(p.x), row), f = fract(p);
  float d = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)), fw = fwidth(d) + 1e-4;
  return vec4(1.0 - smoothstep(lineW, lineW + fw * 1.5, d), tgHash(ci), f);
}
`;

const GROUND = /* glsl */ `
// the waterline on anything that stands in the sea: wet and darker up to it, weed in a ragged band, barnacles below
vec3 tgWater(vec3 col, vec3 wp, vec2 q, float near) {
  float line = 0.35 + tgNoise(q * vec2(1.3, 0.2)) * 0.35;
  float wet = 1.0 - smoothstep(line, line + 0.25, wp.y);
  col = mix(col, col * vec3(0.62, 0.66, 0.6), wet);
  col = mix(col, vec3(0.2, 0.3, 0.16), (1.0 - smoothstep(line - 0.25, line - 0.05, wp.y)) * step(0.45, tgNoise(q * vec2(4.0, 1.2))) * 0.75);
  return mix(col, vec3(0.86, 0.85, 0.78), tgDots(q * 7.0, 0.35, 0.18) * (1.0 - smoothstep(-0.2, 0.0, wp.y)) * 0.7 * near);
}

vec3 tgGround(vec3 c, vec3 wp, vec3 n, float kind, vec2 dir, float dist) {
  float near = 1.0 - smoothstep(14.0, 48.0, dist), mid = 1.0 - smoothstep(50.0, 220.0, dist);
  vec2 p = wp.xz, along = normalize(dir + vec2(1e-5, 0.0)), side = vec2(-along.y, along.x);
  // on a face: (along it, up it); on a top: (along the paving, across it)
  bool face = abs(n.y) < 0.6;
  vec2 h = normalize(n.xz + vec2(1e-4, 0.0)), fq = vec2(dot(p, vec2(-h.y, h.x)), wp.y), tq = vec2(dot(p, along), dot(p, side));
  int k = int(kind + 0.5);
  if (k == 6) {
    if (face) {
      // dressed blocks in courses, each its own shade, dark joints, a few cracks; the waterline at the foot
      vec4 b = tgBond(fq / vec2(1.1, 0.5), 0.05);
      vec3 col = c * (1.0 + (b.y - 0.5) * 0.22 * (0.4 + 0.6 * mid));
      col *= 1.0 - tgStroke(fq * 1.3 + 4.0, 0.12, 0.3, 0.02) * 0.25 * near;
      col *= 1.0 - smoothstep(0.55, 0.85, tgNoise(vec2(fq.x * 1.4, fq.y * 0.15))) * 0.15;
      col = mix(col, col * 0.6, b.x * mid);
      return tgWater(col, wp, fq, near);
    }
    // a top: long slabs along it
    vec4 b = tgBond(tq / vec2(1.4, 0.7), 0.04);
    vec3 col = c * (1.0 + (b.y - 0.5) * 0.16 * (0.4 + 0.6 * mid));
    col *= 1.0 - tgDots(tq * 3.0, 0.25, 0.12) * 0.12 * near;
    return mix(col, col * 0.66, b.x * mid);
  }
  if (k == 7) {
    // a pile: grain up it, each a shade
    vec3 col = c * (0.9 + 0.2 * tgNoise(vec2(fq.x * 9.0, fq.y * 0.6)));
    col *= 1.0 - smoothstep(0.6, 0.9, tgNoise(vec2(fq.x * 30.0, fq.y * 0.8))) * 0.25 * near;
    return tgWater(col, wp, fq, near);
  }
  if (k == 8) {
    // snow: soft hollows in blue, trodden greyer down the middle of a way, footprints, a glint here and there
    float soft = tgNoise(p * 0.8) * 0.6 + tgNoise(p * 2.7 + 4.0) * 0.4;
    vec3 col = mix(c, vec3(0.84, 0.9, 0.97), 0.55);
    col = mix(col, vec3(0.62, 0.72, 0.86), smoothstep(0.45, 0.85, soft) * 0.4 * (0.4 + 0.6 * mid));
    if (face) return col;
    col = mix(col, col * vec3(0.76, 0.8, 0.87), tgStroke(tq * vec2(2.1, 3.0) + 1.0, 0.34, 0.14, 0.09) * 0.6 * near);
    return mix(col, vec3(1.0), tgDots(p * 9.0, 0.06, 0.1) * 0.9 * near);
  }
  if (face) return c;   // (the open side of a stair, a step: plain)
  if (k == 9) {
    // swept flags: snow packed in the joints, a dusting in the hollows, drifts with a soft edge, a broom's strokes
    vec4 b = tgBond(tq / vec2(1.2, 0.85), 0.045);
    vec3 snow = vec3(0.86, 0.91, 0.97), col = c * (1.0 + (b.y - 0.5) * 0.2 * (0.4 + 0.6 * mid));
    col *= 1.0 - tgStroke(tq * 0.9 + 2.0, 0.2, 0.36, 0.018) * 0.25 * near;
    col = mix(col, snow, b.x * (0.55 + 0.45 * tgNoise(p * 1.3)) * mid);
    float drift = tgNoise(p * 0.32 + 2.0) * 0.65 + tgNoise(p * 1.6 + 6.0) * 0.35;
    col = mix(col, snow, smoothstep(0.56, 0.62, drift) * 0.9);
    return mix(col, snow, smoothstep(0.62, 0.8, tgNoise(tq * vec2(0.8, 7.0))) * 0.3 * near);
  }
  if (k == 10) {
    // ice: deep and shallow in broad patches, long white cracks, the curves skates have cut, snow blown over
    float deep = tgNoise(p * 0.45 + 1.0), crack = abs(tgNoise(p * 0.6 + 11.0) - 0.5), fw = fwidth(crack) + 1e-4;
    vec3 col = mix(c * vec3(0.72, 0.86, 0.95), c * 1.12, smoothstep(0.3, 0.7, deep));
    col = mix(col, vec3(0.9, 0.96, 1.0), (1.0 - smoothstep(0.006, 0.006 + fw * 1.5, crack)) * 0.8 * (0.3 + 0.7 * mid));
    for (int i = 0; i < 3; i++) {
      vec2 o = p + vec2(float(i) * 3.7, float(i) * 1.9);
      float d = abs(length(fract(o / 5.2) * 5.2 - 2.6) - (1.1 + 0.45 * float(i))), w = fwidth(d) + 1e-4;
      col = mix(col, vec3(0.88, 0.94, 0.98), (1.0 - smoothstep(0.012, 0.012 + w, d)) * 0.6 * near);
    }
    return mix(col, vec3(0.88, 0.93, 0.98), smoothstep(0.6, 0.68, tgNoise(p * 0.7 + 21.0)) * 0.7);
  }
  if (k == 0) {
    // the quay: flagstones in courses along it, each a shade; dark joints; worn hollows; cracks; lichen and salt
    vec4 b = tgBond(tq / vec2(1.35, 0.95), 0.03);
    vec3 col = c * (1.0 + (b.y - 0.5) * 0.2 * (0.4 + 0.6 * mid));
    col *= 1.0 - step(0.62, tgNoise(p * 0.35 + b.y * 9.0)) * 0.07;
    col *= 1.0 - tgStroke(tq * 0.9 + 2.0, 0.2, 0.36, 0.018) * 0.3 * near;
    col = mix(col, col * 0.58, b.x * mid);
    col = mix(col, vec3(0.78, 0.76, 0.6), tgDots(p * 1.9 + 3.0, 0.1, 0.25) * 0.35 * near);
    return mix(col, col * vec3(0.86, 0.9, 0.82), smoothstep(0.62, 0.72, tgNoise(p * 0.22 + 7.0)) * 0.5);
  }
  if (k == 1 || k == 2) {
    // cobbles (setts on a stair): stones in rows across the way, round on top so each catches the light, dark between
    vec2 size = k == 1 ? vec2(0.3, 0.24) : vec2(0.24, 0.2);
    vec2 q = vec2(dot(p, side), dot(p, along)) / size;
    float row = floor(q.y);
    q.x += mod(row, 2.0) * 0.5 + tgHash(vec2(row, 3.0)) * 0.3;
    vec2 ci = floor(q), f = fract(q) - 0.5;
    float r = k == 1 ? 0.2 : 0.1, d = length(max(abs(f) - (0.5 - r - 0.07), 0.0)) - r, fw = fwidth(d) + 1e-4;
    float stone = 1.0 - smoothstep(-fw, fw, d), shade = tgHash(ci);
    vec3 col = c * (1.0 + (shade - 0.5) * 0.26 * (0.4 + 0.6 * mid));
    col *= 1.0 + (0.12 - dot(f, f) * 0.5) * near * stone;
    col = mix(col * 0.55, col, mix(1.0, stone, mid));
    col = mix(col, vec3(0.3, 0.42, 0.2), (1.0 - stone) * step(0.6, tgNoise(p * 0.5 + 3.0)) * 0.5 * near);
    return mix(col, col * 0.88, smoothstep(0.6, 0.8, tgNoise(p * 0.15)) * 0.6);
  }
  if (k == 3 || k == 4) {
    // packed earth: tones, trodden smoother and darker, pebbles, specks; the path has grass creeping in
    float t = 0.95 + (tgNoise(p * 0.12) - 0.5) * 0.24 + (tgNoise(p * 0.7 + 5.0) - 0.5) * 0.12;
    t *= 1.0 - tgDots(p * 4.0, 0.35, 0.12) * 0.22 * near;
    t *= 1.0 + tgDots(p * 2.3 + 2.0, 0.2, 0.16) * 0.18 * near;
    t *= 1.0 - tgStroke(p * 1.1 + 6.0, 0.18, 0.3, 0.02) * 0.22 * near;
    vec3 col = c * t;
    col = mix(col, vec3(0.52, 0.5, 0.46), tgDots(p * 1.6 + 8.0, 0.12, 0.2) * 0.7 * near);
    float grass = k == 4 ? smoothstep(0.55, 0.62, tgNoise(p * 0.45 + 2.0) * 0.7 + tgNoise(p * 2.2) * 0.3) : step(0.72, tgNoise(p * 0.6 + 9.0)) * tgDots(p * 3.0, 0.5, 0.2);
    return mix(col, vec3(0.36, 0.55, 0.24) * (0.9 + 0.2 * tgNoise(p * 3.0)), grass * 0.75 * (0.4 + 0.6 * mid));
  }
  // boards: planks across the walk, each a shade, gaps between, grain along each, nail heads at its ends
  vec2 q = vec2(dot(p, side), dot(p, along) / 0.26);
  float plank = floor(q.y), f = fract(q.y), gap = 1.0 - smoothstep(0.04, 0.04 + fwidth(q.y) * 1.5, min(f, 1.0 - f));
  vec3 col = c * (0.88 + 0.24 * tgHash(vec2(plank, 1.0)));
  col *= 1.0 - smoothstep(0.6, 0.9, tgNoise(vec2(q.x * 2.5, q.y * 14.0 + plank * 3.0))) * 0.18 * near;
  col = mix(col, vec3(0.2, 0.18, 0.16), tgDots(vec2(q.x * 3.0, q.y), 0.3, 0.06) * 0.6 * near);
  return mix(col, col * 0.4, gap * mid);
}
`;

/** The town's ground on foot: the toon ground with its texture. Needs `aKind` and `aDir` on the geometry. */
export function townGroundMaterial() {
  return toonMaterial({ vertexColors: true, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { rim: false, cacheKey: 'tidewake-town-ground', onBeforeCompile: (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind;\nattribute vec2 aDir;\nvarying float vTgKind;\nvarying vec2 vTgDir;\nvarying vec3 vTgPos;\nvarying vec3 vTgNrm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTgKind = aKind;\nvTgDir = (mat3(modelMatrix) * vec3(aDir.x, 0.0, aDir.y)).xz;\nvTgPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTgNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTgKind;\nvarying vec2 vTgDir;\nvarying vec3 vTgPos;\nvarying vec3 vTgNrm;\n' + NOISE + GROUND)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = tgGround(diffuseColor.rgb, vTgPos, normalize(vTgNrm), vTgKind, vTgDir, length(cameraPosition - vTgPos));');
  } });
}
