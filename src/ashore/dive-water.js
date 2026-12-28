// The water of a dive (Phase 23.3): what makes a level look under water, apart
// from what stands in it (dive-art.js).
//   the colour    by the site's kind and how deep you look from: clear turquoise
//                 over a reef, green in the kelp, blue over a wreck, pale and
//                 steely under the ice; darker at night and under cloud. It is
//                 the level's fog, which starts behind the eye, so everything
//                 near takes a wash of it too (diveWater)
//   the sand      drifts of tone, ripples, shells and specks drawn in the shader,
//                 with the net of light the waves throw down moving over it;
//                 nothing is drawn in a crack (sandMaterial)
//   what stands   the props' toon look with detail by `aKind` (planks, coral,
//                 rock, ice, dead coral, iron, masonry, old carving) and the same net of light on what
//                 faces up (solidMaterial); weed and soft coral sway by `aSway`
//                 (softMaterial)
//   the surface   the sea's top from below: the bright window overhead where the
//                 sky shows through, the mirror of the deep beyond it, the sun's
//                 glare, rain's rings (buildSurface)
//   the light     shafts of sunlight slanting down from the surface, one that stays
//                 on the chest under the ice (buildBeam), and motes
//                 adrift in the water round the eye (buildShafts, buildMotes)
// Everything moves by one clock (`uniforms.uDvTime`), stepped by the level.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';
import { clamp } from '../util.js';
import { drawing, quick } from '../render/drawing.js';

// the water by kind: near the surface, far down, how far you see (m), and the light's net on the sand
const WATER = {
  reef: { shallow: '#5ccbd6', deep: '#1b7896', see: 54, net: '#d9fff2' },
  kelp: { shallow: '#52b89a', deep: '#16604f', see: 36, net: '#d8ffd9' },
  wreck: { shallow: '#52a5c9', deep: '#12406a', see: 42, net: '#d4f1ff' },
  ice: { shallow: '#8ac8dc', deep: '#1d5480', see: 50, net: '#e8fbff' },
  court: { shallow: '#62c0b4', deep: '#175a68', see: 50, net: '#e6ffdf' },
  // (`dim`: how much of the day gets down there; `dusk`: what is left of the light on all that lies there)
  deep: { shallow: '#2b7396', deep: '#04142a', see: 44, net: '#bfe4ff', dim: 0.5, dusk: '#8a9db0' },
};
const NIGHT = new THREE.Color('#04101c');
/** Solid kinds, as `aKind` numbers them. */
export const KIND = { plain: 0, wood: 1, coral: 2, rock: 3, ice: 4, dead: 5, metal: 6, block: 7, weedy: 8 };
const MAX_CRACKS = 4;

const NOISE = /* glsl */ `
uniform float uDvTime;
uniform float uDvNet;
uniform float uDvFill;
uniform float uDvNight;
uniform vec3 uDvDusk;
uniform vec3 uDvNetCol;
float dvHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float dvNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dvHash(i), dvHash(i + vec2(1.0, 0.0)), u.x), mix(dvHash(i + vec2(0.0, 1.0)), dvHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// the net of light the waves throw on what lies below: bright threads where two drifting fields cross
float dvNet(vec2 p) {
  vec2 w = p + vec2(dvNoise(p * 0.3 + uDvTime * 0.11), dvNoise(p * 0.3 + 7.0 - uDvTime * 0.09)) * 1.8;
  float d = abs(dvNoise(w * 0.8 + vec2(uDvTime * 0.2, 0.0)) - dvNoise(w * 0.8 + vec2(5.2, -uDvTime * 0.17)));
  return 1.0 - smoothstep(0.02, 0.07, d);
}
// a round dot in some of the cells of p: 0..1
float dvDots(vec2 p, float density, float r) {
  vec2 ci = floor(p), f = fract(p) - 0.5;
  vec2 o = (vec2(dvHash(ci + 3.7), dvHash(ci + 9.1)) - 0.5) * (1.0 - 2.0 * r);
  float d = length(f - o), rr = r * (0.6 + 0.4 * dvHash(ci + 1.3)), fw = fwidth(d) + 1e-4;
  return step(dvHash(ci), density) * (1.0 - smoothstep(rr - fw, rr + fw, d));
}
vec3 dvLit(vec3 c, vec3 wp, float up, float dist) {
  float k = dvNet(wp.xz + wp.y * 0.3) * uDvNet * up * (1.0 - smoothstep(22.0, 48.0, dist));
  return c * (1.0 + 0.5 * k) + uDvNetCol * (0.16 * k);
}
`;

const SAND = /* glsl */ `
uniform vec4 uDvCrack[${MAX_CRACKS}];
uniform vec2 uDvCrackSize[${MAX_CRACKS}];
uniform float uDvPale;
vec3 dvSand(vec3 c, vec3 wp, float dist) {
  vec2 p = wp.xz;
  float lip = 0.0;
  for (int i = 0; i < ${MAX_CRACKS}; i++) {
    vec2 s = uDvCrackSize[i];
    if (s.x <= 0.0) continue;
    vec2 d = p - uDvCrack[i].xy, a = uDvCrack[i].zw;
    // (a ragged lip: the edge wanders a hand's width)
    float across = abs(dot(d, a)) + (dvNoise(p * 1.7) - 0.5) * 0.16, along = abs(dot(d, vec2(-a.y, a.x)));
    if (across < s.x - 0.04 && along < s.y) discard;
    lip = max(lip, (1.0 - smoothstep(s.x, s.x + 1.1, across)) * (1.0 - smoothstep(s.y - 0.4, s.y + 0.8, along)));
  }
  float near = 1.0 - smoothstep(14.0, 40.0, dist), mid = 1.0 - smoothstep(30.0, 70.0, dist);
  float t = 0.97 + (dvNoise(p * 0.07) - 0.5) * 0.28 + (dvNoise(p * 0.33 + 5.0) - 0.5) * 0.14;
  // ripples the swell leaves, in bands that wander
  float rip = sin(dot(p, vec2(0.75, 0.6)) * 3.1 + dvNoise(p * 0.2) * 8.0);
  t *= 1.0 + (step(0.55, rip) * 0.06 - smoothstep(-0.4, -0.75, rip) * 0.15) * mid;
  t *= 1.0 - dvDots(p * 4.1, 0.4, 0.13) * 0.3 * near;
  vec3 col = c * t;
  // shells, pale and pink, and dark pebbles (none on snow-pale sand under the ice)
  col = mix(col, vec3(1.0, 0.97, 0.9), dvDots(p * 2.3 + 1.7, 0.08, 0.13) * 0.85 * near);
  col = mix(col, vec3(0.95, 0.62, 0.56), dvDots(p * 1.9 + 6.3, 0.04 * (1.0 - uDvPale), 0.11) * 0.8 * near);
  col = mix(col, vec3(0.36, 0.37, 0.4), dvDots(p * 1.5 + 3.1, 0.06, 0.17) * 0.75 * near);
  // rock shows through at a crack's lip
  col = mix(col, vec3(0.34, 0.33, 0.36) * (0.8 + 0.4 * dvNoise(p * 2.3)), lip * 0.85);
  return dvLit(col, wp, 1.0, dist);
}
`;

const SOLID = /* glsl */ `
// planks, coral, rock, ice and dead coral drawn over the vertex colour, by kind; turn: which way a piece lies
vec3 dvSolid(vec3 c, vec3 wp, vec3 n, float kind, float turn, float dist) {
  float near = 1.0 - smoothstep(9.0, 28.0, dist), top = step(0.6, n.y);
  vec2 p = wp.xz;
  vec3 col = c;
  if (kind > 7.5) {
    // old carving: worn pale where it stands out, weed creeping up it from the sand
    col *= 0.9 + 0.18 * step(0.5, dvNoise(vec2(p.x + p.y, wp.y * 1.4) * 1.1));
    col = mix(col, vec3(0.27, 0.42, 0.27), step(0.6, dvNoise(vec2(p.x - p.y, wp.y * 0.8) * 1.3 + 6.0)) * 0.42);
  } else if (kind > 6.5) {
    // masonry: courses of blocks, each a shade of its own, dark joints, weed in patches
    vec2 q = top > 0.5 ? p : vec2(abs(n.x) > abs(n.z) ? p.y : p.x, wp.y);
    float row = floor(q.y / 0.62), f = fract(q.y / 0.62), u = q.x / 1.25 + mod(row, 2.0) * 0.5, e = fract(u);
    float joint = max(1.0 - smoothstep(0.03, 0.07, min(f, 1.0 - f)), 1.0 - smoothstep(0.012, 0.035, min(e, 1.0 - e)));
    col *= 0.88 + 0.2 * dvHash(vec2(row, floor(u)) + 0.5);
    col *= 1.0 - joint * 0.38 * (0.35 + 0.65 * near);
    col = mix(col, vec3(0.25, 0.41, 0.28), step(0.57, dvNoise(q * vec2(0.55, 0.8) + 2.0)) * 0.45);
  } else if (kind > 5.5) {
    // old iron: rust in patches
    col = mix(c, vec3(0.5, 0.27, 0.16), step(0.55, dvNoise(p * 1.4 + wp.y * 1.4)) * 0.5);
  } else if (kind > 4.5) {
    // dead coral: bone, pitted and cracked
    col *= 1.0 - dvDots(vec2(p.x + wp.y, p.y - wp.y) * 3.2, 0.55, 0.2) * 0.4 * near;
    col *= 0.9 + 0.2 * dvNoise(p * 1.1 + wp.y);
  } else if (kind > 3.5) {
    // ice: pale veins through it, bluer the deeper into the block
    float v = abs(dvNoise(p * 0.9 + wp.y * 0.7) - dvNoise(p * 0.9 + 4.0 - wp.y * 0.5));
    col = mix(col, vec3(0.95, 1.0, 1.0), (1.0 - smoothstep(0.015, 0.04, v)) * 0.6 * near * (1.0 - top));
    col *= 0.9 + 0.2 * step(0.5, dvNoise(vec2(p.x + p.y, wp.y) * 0.45));
  } else if (kind > 2.5) {
    // rock: beds across its faces, lichen and weed on its tops
    float bed = wp.y * 1.7 + dvNoise(p * 0.3) * 1.5, tone = mod(floor(bed), 3.0);
    col *= mix(1.0, tone < 0.5 ? 0.84 : (tone < 1.5 ? 1.08 : 0.96), 1.0 - top);
    col *= 1.0 - dvDots(vec2(p.x + wp.y, p.y) * 2.6, 0.3, 0.16) * 0.16 * near;
    col = mix(col, vec3(0.2, 0.36, 0.25), top * step(0.52, dvNoise(p * 0.8 + 3.0)) * 0.45);
  } else if (kind > 1.5) {
    // coral: a brain's furrows on top, pores down its sides, paler blotches
    float fur = abs(sin(dvNoise(p * 1.5) * 13.0 + dvNoise(p * 4.0) * 2.0));
    col *= 1.0 - top * (1.0 - smoothstep(0.1, 0.3, fur)) * 0.3 * near;
    col *= 1.0 - (1.0 - top) * dvDots(vec2(p.x + p.y, wp.y) * 4.0, 0.6, 0.16) * 0.28 * near;
    col *= 0.9 + 0.22 * step(0.5, dvNoise(p * 0.9 + wp.y * 0.8));
  } else if (kind > 0.5) {
    // wood: planks along the piece, each a shade of its own, dark seams, weed creeping up from the sand
    float cs = cos(turn), sn = sin(turn);
    vec2 l = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
    vec2 q = top > 0.5 ? l : vec2(abs(n.x * cs - n.z * sn) > 0.5 ? l.y : l.x, wp.y);
    float row = floor(q.y / 0.34), f = fract(q.y / 0.34);
    float end = fract((q.x + dvHash(vec2(row, 3.0)) * 7.0) / 2.7);
    float seam = max(1.0 - smoothstep(0.0, 0.07, min(f, 1.0 - f)), 1.0 - smoothstep(0.0, 0.012, min(end, 1.0 - end)));
    col *= 0.86 + 0.26 * dvHash(vec2(row, floor((q.x + dvHash(vec2(row, 3.0)) * 7.0) / 2.7)));
    col *= 1.0 - seam * 0.42 * (0.4 + 0.6 * near);
    col = mix(col, vec3(0.2, 0.34, 0.27), step(0.55, dvNoise(q * vec2(0.5, 0.9) + 2.0)) * 0.4);
  }
  return dvLit(col, wp, smoothstep(0.25, 0.7, n.y), dist);
}
`;

/** The clock, the light's net and the cracks, shared by a level's materials. */
function makeUniforms(look, cracks = []) {
  const list = cracks.slice(0, MAX_CRACKS);
  return {
    uDvTime: { value: 0 }, uDvNet: { value: 1 }, uDvFill: { value: 0.3 }, uDvNight: { value: 0 }, uDvDusk: { value: new THREE.Color(look.dusk || '#ffffff') }, uDvNetCol: { value: new THREE.Color(look.net) }, uDvPale: { value: 0 },
    uDvCrack: { value: Array.from({ length: MAX_CRACKS }, (_, i) => (list[i] ? new THREE.Vector4(list[i].x, list[i].z, list[i].dx, list[i].dz) : new THREE.Vector4())) },
    uDvCrackSize: { value: Array.from({ length: MAX_CRACKS }, (_, i) => (list[i] ? new THREE.Vector2(list[i].half, list[i].len) : new THREE.Vector2())) },
  };
}

// Rain wets nothing down here. (On deck a thing dries over most of a minute: it would come down with you, in pools.)
const DRY = { value: 0 };

function patched(U, key, params, pars, call, sway = false) {
  const m = toonMaterial({ vertexColors: true, gradientMap: toonGradient(), ...params }, { rim: false, cacheKey: key, onBeforeCompile: (shader) => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind;\nattribute float aTurn;\nattribute float aSway;\nuniform float uDvTime;\nvarying vec2 vDvKind;\nvarying vec3 vDvPos;\nvarying vec3 vDvNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (sway ? `
        float dvPh = position.x * 0.35 + position.z * 0.27;
        transformed.x += aSway * (sin(uDvTime * 1.1 + dvPh) + 0.4 * sin(uDvTime * 2.3 + dvPh * 1.7));
        transformed.z += aSway * cos(uDvTime * 0.9 + dvPh * 1.3) * 0.7;` : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        vDvKind = vec2(aKind, aTurn);
        vec4 dvAt = vec4(transformed, 1.0);
        vec3 dvTo = objectNormal;
        #ifdef USE_INSTANCING
          // (one of many, a shoal's fish: the light's net falls where it is, not where the shoal is drawn from)
          dvAt = instanceMatrix * dvAt; dvTo = mat3(instanceMatrix) * dvTo;
        #endif
        vDvPos = (modelMatrix * dvAt).xyz;
        vDvNrm = normalize(mat3(modelMatrix) * dvTo);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDvKind;\nvarying vec3 vDvPos;\nvarying vec3 vDvNrm;\n' + NOISE + pars)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + call)
      // (under water the light comes from all round: what the sun doesn't reach is filled, not black)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) * vec3(0.5, 0.7, 1.0), uDvNight) * uDvDusk;\ntotalEmissiveRadiance += diffuseColor.rgb * uDvFill;');
  } });
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => { compile.call(m, shader, renderer); shader.uniforms.uWet = DRY; };
  return m;
}

/**
 * The water of site `L` (its kind, its depth, its cracks): { fog, background,
 * uniforms, sand(), solid(), soft(), tint(eyeY, night, dim), step(dt), dispose() }.
 */
export function diveWater(L) {
  const look = WATER[L.kind] || WATER.reef, U = makeUniforms(look, L.cracks), made = [];
  U.uDvPale.value = L.kind === 'ice' ? 1 : 0;
  const depths = look.dim ?? 1;
  const shallow = new THREE.Color(look.shallow), deep = new THREE.Color(look.deep);
  // (the fog starts behind the eye: a wash of the water's colour over everything near, more the deeper the site)
  const far = look.see - clamp(L.depth - 8, 0, 20) * 0.35, wash = 0.03 + clamp(L.depth / 35, 0, 1) * 0.15;
  const fog = new THREE.Fog(shallow.clone(), -far * wash, far), background = shallow.clone();
  const keep = (m) => { made.push(m); return m; };
  return {
    fog, background, uniforms: U, look,
    sand: () => keep(patched(U, 'tidewake-dive-sand', {}, SAND, 'diffuseColor.rgb = dvSand(diffuseColor.rgb, vDvPos, length(cameraPosition - vDvPos));')),
    solid: () => keep(patched(U, 'tidewake-dive-solid', {}, SOLID, 'diffuseColor.rgb = dvSolid(diffuseColor.rgb, vDvPos, normalize(vDvNrm), vDvKind.x, vDvKind.y, length(cameraPosition - vDvPos));')),
    soft: () => keep(patched(U, 'tidewake-dive-soft', { side: THREE.DoubleSide }, '', '', true)),
    /** The colour from where the eye is (y), by the hour (night 0-1) and the weather (dim: 1 clear, 0.5 at its worst). Returns the daylight left (0-1). */
    tint(eyeY, night = 0, dim = 1) {
      const n = clamp(night, 0, 1), day = (1 - n * 0.92) * clamp(dim * 1.5 - 0.5, 0.25, 1) * depths;
      fog.color.copy(shallow).lerp(deep, clamp(-eyeY / 40, 0, 1)).multiplyScalar(0.35 + 0.65 * clamp(dim * 1.5 - 0.5, 0.25, 1)).lerp(NIGHT, n * 0.88);
      background.copy(fog.color);
      U.uDvNet.value = day * clamp(1.25 - L.depth / 40, 0.35, 1);
      U.uDvFill.value = 0.06 + 0.3 * day;
      U.uDvNight.value = n * 0.7;   // moonlight takes the warmth out of the sand
      return day;
    },
    step(dt) { U.uDvTime.value += dt; },
    dispose() { for (const m of made) m.dispose(); },
  };
}

// ------------------------------------------------------------------ the surface
const SURF_VERT = /* glsl */ `
varying vec3 vPos;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const SURF_FRAG = /* glsl */ `
uniform vec3 uSky;
uniform vec3 uDeep;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform float uRain;
uniform float uSee;
varying vec3 vPos;
${NOISE}
void main() {
  vec3 v = normalize(vPos - cameraPosition);
  vec2 p = vPos.xz;
  float d = length(vPos - cameraPosition);
  // the waves from below: two fields sliding over each other, in bands
  float n = dvNoise(p * 0.22 + uDvTime * vec2(0.16, 0.1)) * 0.6 + dvNoise(p * 0.6 - uDvTime * vec2(0.1, 0.2)) * 0.4;
  float band = n > 0.62 ? 1.0 : (n > 0.45 ? 0.55 : 0.0);
  // the window overhead, where the sky shows through, its rim wobbling with the waves; past it the surface mirrors the deep
  float rim = 0.66 + (n - 0.5) * 0.3;
  float win = smoothstep(rim - 0.015, rim + 0.015, v.y);
  float net = dvNet(p * 0.55);
  vec3 sky = uSky * (0.78 + 0.22 * band) + vec3(0.2) * net * uDvNet;
  vec3 mirror = mix(uDeep, uSky, 0.1 + 0.14 * band + 0.1 * net * uDvNet);
  vec3 col = mix(mirror, sky, win);
  // the sun (or the moon), broken up by the waves
  float glare = dot(v, uSunDir) + (n - 0.5) * 0.06;
  col += uSun * (smoothstep(0.985, 0.992, glare) + 0.35 * smoothstep(0.93, 0.97, glare) * band);
  // rain: rings that come and go
  vec2 cell = floor(p * 1.3), f = fract(p * 1.3) - 0.5;
  float born = dvHash(cell + floor(uDvTime * 3.0 + dvHash(cell) * 7.0));
  float age = fract(uDvTime * 3.0 + dvHash(cell) * 7.0);
  col += vec3(0.25) * uRain * step(0.7, born) * (1.0 - smoothstep(0.0, 0.05, abs(length(f) - age * 0.45))) * (1.0 - age);
  // the water between: it goes to the water's own colour, further off than things do (it is the brightest thing there)
  col = mix(col, uDeep, smoothstep(uSee * 0.4, uSee * 3.2, d) * 0.92);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * The sea's top from below: { mesh, update(water, day, sun, rain), dispose() }.
 * `sun` is the light's direction above the water; under it, it stands nearer overhead.
 */
export function buildSurface(water) {
  const U = water.uniforms, uniforms = {
    uDvTime: U.uDvTime, uDvNet: U.uDvNet, uDvFill: U.uDvFill, uDvNight: U.uDvNight, uDvNetCol: U.uDvNetCol,
    uSky: { value: new THREE.Color() }, uDeep: { value: water.fog.color }, uSun: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uRain: { value: 0 }, uSee: { value: water.fog.far },
  };
  const geo = new THREE.PlaneGeometry(900, 900).rotateX(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ vertexShader: SURF_VERT, fragmentShader: SURF_FRAG, uniforms, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dive:surface';
  mesh.userData.noCast = true;
  const pale = new THREE.Color('#d6f6ff'), moon = new THREE.Color('#4a6a8c'), warm = new THREE.Color('#fff6d8');
  return {
    mesh, under: new THREE.Vector3(0, 1, 0),
    update(day, sun, rain = 0, night = 0) {
      uniforms.uSky.value.copy(water.fog.color).lerp(pale, 0.25 + 0.6 * day).lerp(moon, night * 0.5 * (1 - day));
      uniforms.uSun.value.copy(night > 0.5 ? moon : warm).multiplyScalar(night > 0.5 ? 0.5 : 0.8 * day);
      uniforms.uRain.value = rain;
      // (Snell: the light bends towards straight down as it comes in)
      if (sun) { this.under.set(sun.x * 0.75, 0, sun.z * 0.75); this.under.y = Math.sqrt(Math.max(0.05, 1 - this.under.lengthSq())); this.under.normalize(); }
      uniforms.uSunDir.value.copy(this.under);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// --------------------------------------------------------------- shafts of light
const SHAFT_VERT = /* glsl */ `
attribute vec2 aShaft;   // (which shaft, 0-1; its width)
uniform vec2 uTilt;
varying vec2 vUv;
varying float vWho;
varying vec3 vPos;
void main() {
  vUv = uv; vWho = aShaft.x;
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.xz += uTilt * (-w.y);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const SHAFT_FRAG = /* glsl */ `
uniform float uDvTime;
uniform float uGlow;
uniform vec3 uCol;
uniform float uSee;
uniform float uHold;
varying vec2 vUv;
varying float vWho;
varying vec3 vPos;
void main() {
  float d = length(vPos - cameraPosition);
  // soft at its sides, strong under the surface and gone by the sand; each comes and goes in its own time
  float side = 1.0 - abs(vUv.x * 2.0 - 1.0);
  // (uHold: one that reaches what it falls on, and stays)
  float a = smoothstep(0.0, 0.7, side) * mix(pow(vUv.y, 1.6), smoothstep(0.0, 0.25, vUv.y), uHold);
  a *= mix(0.45 + 0.55 * sin(uDvTime * (0.5 + vWho * 0.7) + vWho * 40.0), 0.9 + 0.1 * sin(uDvTime * 0.8), uHold);
  a *= smoothstep(1.5, 6.0, d) * (1.0 - smoothstep(uSee * 0.5, uSee * 1.15, d));
  gl_FragColor = vec4(uCol * max(a, 0.0) * uGlow, 1.0);
  #include <colorspace_fragment>
}
`;

const shaftMaterial = (water, color, see, hold) => new THREE.ShaderMaterial({
  vertexShader: SHAFT_VERT, fragmentShader: SHAFT_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  uniforms: { uDvTime: water.uniforms.uDvTime, uGlow: { value: 0 }, uCol: { value: new THREE.Color(color) }, uTilt: { value: new THREE.Vector2() }, uSee: { value: see }, uHold: { value: hold } },
});

/**
 * The one shaft that stays, through a hole in the ice onto `at` ({ x, y, z }: the chest under the ice), `r` m either side
 * of it: seen from twice as far as things are, warm among the blue, and by the moon at night: { mesh, update(day), dispose() }.
 */
export function buildBeam(water, at, r) {
  const pos = [], uv = [], who = [], idx = [], top = -0.6;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI, cx = Math.cos(a) * r, cz = Math.sin(a) * r, k = i * 4;
    pos.push(-cx * 0.6, top, -cz * 0.6, cx * 0.6, top, cz * 0.6, cx, at.y + 0.03, cz, -cx, at.y + 0.03, -cz);
    uv.push(0, 1, 1, 1, 1, 0, 0, 0);
    for (let q = 0; q < 4; q++) who.push(0.5, r);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aShaft', new THREE.Float32BufferAttribute(who, 2));
  geo.setIndex(idx);
  const mat = shaftMaterial(water, '#ffe7ae', water.fog.far * 2, 1), mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dive:beam';
  mesh.position.set(at.x, 0, at.z);
  mesh.renderOrder = 3;
  mesh.userData.noCast = true;
  return {
    mesh,
    update(day) { mat.uniforms.uGlow.value = 0.07 + 0.08 * day; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

/**
 * Shafts of light from the surface to the sand `depth` m down, `n` of them
 * scattered within `r` m (two crossed sheets each): { mesh, update(day, under), dispose() }.
 */
export function buildShafts(water, depth, n = 14, r = 40, rng = Math.random) {
  const pos = [], uv = [], who = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, d = 5 + rng() * (r - 5), x = Math.cos(a) * d, z = Math.sin(a) * d, w = 0.7 + rng() * 1.6, turn = rng() * Math.PI;
    for (const t of [turn, turn + Math.PI / 2]) {
      const k = pos.length / 3, cx = Math.cos(t) * w, cz = Math.sin(t) * w;
      pos.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + cx * 1.5, -depth, z + cz * 1.5, x - cx * 1.5, -depth, z - cz * 1.5);
      uv.push(0, 1, 1, 1, 1, 0, 0, 0);
      for (let q = 0; q < 4; q++) who.push(i / n, w);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aShaft', new THREE.Float32BufferAttribute(who, 2));
  geo.setIndex(idx);
  const mat = shaftMaterial(water, water.look.net, water.fog.far, 0), uniforms = mat.uniforms;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dive:shafts';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.userData.noCast = true;
  return {
    mesh,
    update(day, under) {
      uniforms.uGlow.value = 0.2 * day * clamp(1.3 - depth / 40, 0.4, 1);
      // (the light comes down along -under; a shaft leans that way, never flatter than 40°)
      const k = Math.min(0.85, Math.hypot(under.x, under.z) / Math.max(0.2, under.y)) / (Math.hypot(under.x, under.z) || 1);
      uniforms.uTilt.value.set(-under.x * k, -under.z * k);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// ------------------------------------------------------------------------ motes
const MOTE_VERT = /* glsl */ `
uniform float uDvTime;
uniform vec3 uBox;
uniform float uSize;
uniform float uDrawn; // (render/drawing.js)
varying float vFade;
void main() {
  // adrift, sinking a little; the cloud of them goes with the eye, each wrapping round as it leaves the box
  vec3 p = position * uBox + vec3(uDvTime * 0.12, -uDvTime * 0.05, uDvTime * 0.07) + sin(uDvTime * 0.6 + position.yzx * 40.0) * 0.15;
  p = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
  vec4 mv = viewMatrix * vec4(cameraPosition + p, 1.0);
  vFade = smoothstep(0.6, 2.5, -mv.z) * (1.0 - smoothstep(uBox.x * 0.3, uBox.x * 0.5, length(p)));
  // (none above the sea's top)
  vFade *= step(cameraPosition.y + p.y, -0.3);
  gl_PointSize = uDrawn * uSize * (0.6 + fract(position.x * 91.0) * 0.9) / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;
const MOTE_FRAG = /* glsl */ `
uniform vec3 uCol;
uniform float uGlow;
varying float vFade;
void main() {
  if (length(gl_PointCoord - 0.5) > 0.5) discard;
  gl_FragColor = vec4(uCol, vFade * uGlow);
  #include <colorspace_fragment>
}
`;

/** Motes adrift round the eye, `n` of them: { points, update(day, height), dispose() }. */
export function buildMotes(water, n = 260, rng = Math.random) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = rng();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const uniforms = { uDvTime: water.uniforms.uDvTime, uBox: { value: new THREE.Vector3(26, 14, 26) }, uSize: { value: 40 }, uCol: { value: new THREE.Color('#eafcff') }, uGlow: { value: 0.5 }, uDrawn: drawing.drawn };
  const mat = new THREE.ShaderMaterial({ vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms, transparent: true, depthWrite: false, fog: false });
  const points = new THREE.Points(geo, mat);
  points.name = 'dive:motes';
  quick(points);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return {
    points,
    update(day, height = 800) { uniforms.uGlow.value = 0.18 + 0.4 * day; uniforms.uSize.value = height * 0.05; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
