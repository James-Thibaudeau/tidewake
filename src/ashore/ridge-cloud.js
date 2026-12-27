// The ridge walk's cloud (docs/feature-plan.md, "After playing it: the
// look"): a sea of it at CLOUD_DECK, with the peaks standing out of it and
// the low parts of the path going down into it.
//   the sea      one mesh that rolls: long swells, and heaps on them (round
//                tops, creases between, drifting on the wind) that hang down
//                from the top and never stand over it. The big heaps move the
//                mesh; the smaller ones only its light: lit by the sun in
//                three tones, held low so every heap has a lit side and a
//                shaded one. It goes to the sky's haze at its edge, so it has
//                none, and thins to nothing where it meets the ground.
//   billows      heaps of it standing where it meets the mountain, in the
//                valley heads, rising and falling a little.
//   the fog      when the eye is under the cloud's top you are in it: the
//                scene's fog becomes the cloud (a few strides of sight), and a
//                grey shell round the eye hides the sky. The game's own fog
//                is read every frame and never changed: the scene is lent one
//                of this file's for as long as the level stands.
//   you in it    the eye is often above its top while you are under it: the
//                cloud is clear where it stands between the eye and you, so
//                you see yourself in it. Not a hole cut in it: from there one
//                is seen edge on, and the ink draws a ring round it.
// ridge.js owns the level; this file only draws.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, smoothstep, lerp, TAU } from '../util.js';
import { CLOUD_DECK } from './ridge-layout.js';
import { NOISE_GLSL } from '../waves.js';
import { airUniform, hasAir } from '../render/air.js';
import { AIR_GLSL } from '../render/air-rules.js';

const SPAN = 1500;                       // the rolling sea is this far across, centred on the ridge
const FAR = 9000;                        // …and the flat cloud beyond it this far
const SIGHT = { top: 34, deep: 13 };     // how far you see in it: just under its top, and 3 m down
const THIN = { eye: 0.5, you: 1.6, soft: 2.0 };   // between the eye and you it is clear: this wide (m) at the eye, at you, and then whole this much further out
const HEAP = 2.4;                        // how deep the creases between the big heaps go (m)
const RELIEF = 2.2;                      // how much steeper than they are their slopes are lit
const NOON = [2.66, 2.61, 2.62];         // the sun's light (at 0.8) and the sky's at noon in clear weather (sky.js): the light the tones are set for
const WHITE = new THREE.Color(1, 1, 1);
const SHAPE = `
${NOISE_GLSL}
float swell(vec2 p, float t) {
  return sin(p.x * 0.105 + t * 0.21) * 0.5 + sin(p.y * 0.128 - t * 0.17) * 0.42 + sin((p.x + p.y) * 0.071 + t * 0.12) * 0.6;
}
float billow(vec2 p) { return abs(vnoise(p) * 2.0 - 1.0); }
// the top's height over the deck: the swells, and the heaps hanging from them. k: how much of the smaller heaps (0: the big ones only)
float cloudTop(vec2 p, float t, float k) {
  p += vec2(0.55, 0.22) * t;
  float h = billow(p * 0.026) - 1.0;
  h += (billow(p * 0.067 + 7.3) - 1.0) * 0.42 * k;
  h += (billow(p * 0.15 + 3.1) - 1.0) * 0.16 * k * k;
  return swell(p, t) * 0.8 + h * ${HEAP.toFixed(1)};
}`;
const VERT = `
attribute float aClear;
uniform float uTime;
varying vec3 vWorld;
varying float vClear;
${SHAPE}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.y += cloudTop(w.xz, uTime, 0.0);
  vWorld = w.xyz;
  vClear = aClear;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform float uTime, uNear, uReach, uEdge;
uniform vec4 uYou;
uniform vec3 uHaze, uLit, uMid, uLow, uLight, uTint;
#ifdef AIR
${AIR_GLSL}
#endif
varying vec3 vWorld;
varying float vClear;
${SHAPE}
void main() {
  float far = length(vWorld.xz - cameraPosition.xz);
  if (uEdge < 0.5 && far < 560.0) discard;                     // (the flat part is only drawn beyond the rolling part: nothing is painted twice)
  // the heaps in three tones, by the slope of the top under the light (worked out here, finer than the mesh); the
  // small heaps fade with distance, and far off the heaps are too small to tell apart: one tone
  vec3 c = uMid;
  if (far < 520.0) {
    float k = 1.0 - smoothstep(60.0, 260.0, far), e = 0.5 + far * 0.004;
    float h0 = cloudTop(vWorld.xz, uTime, k), hx = cloudTop(vWorld.xz + vec2(e, 0.0), uTime, k), hz = cloudTop(vWorld.xz + vec2(0.0, e), uTime, k);
    // (its slopes drawn steeper than they are, as a painter would, so the heaps read from the peaks)
    float l = dot(normalize(vec3((h0 - hx) * ${RELIEF.toFixed(1)}, e, (h0 - hz) * ${RELIEF.toFixed(1)})), uLight);
    vec3 lit = mix(uLow, uMid, smoothstep(0.3, 0.37, l));
    lit = mix(lit, uLit, smoothstep(0.53, 0.59, l));
    // (and a soft line down in the creases between the heaps, so each one reads)
    vec2 q = vWorld.xz + vec2(0.55, 0.22) * uTime;
    lit *= mix(0.88, 1.0, smoothstep(0.0, 0.1, billow(q * 0.026))) * mix(1.0 - 0.07 * k, 1.0, smoothstep(0.0, 0.1, billow(q * 0.067 + 7.3)));
    c = mix(lit, uMid, smoothstep(160.0, 520.0, far));
  }
  c *= uTint;
  if (!gl_FrontFacing) c = uLow * 0.86;                       // its underside, from the beach: a grey ceiling
  float thick = smoothstep(uNear, uReach, length(vWorld - cameraPosition));   // (the scene's fog, which this material doesn't get by itself…)
#ifdef AIR
  // (…and the air the peaks round it stand in: render/air-rules.js)
  vec2 air = airAlong(vWorld - cameraPosition);
  thick = airThick(thick, air.x);
  c = mix(c, airColor(uHaze, thick, air.y), thick);
#else
  c = mix(c, uHaze, thick);
#endif
  float a = smoothstep(0.0, 1.6, vClear) * (1.0 - uEdge * smoothstep(uEdge * 600.0, uEdge * 740.0, far));
  if (a < 0.03) discard;                                      // (where there is none it hides nothing, and leaves no line)
  // thin where it stands between the eye and you, so you can see yourself in it: a soft cone from the eye to your
  // chest, and only cloud over your feet (what is under them can't hide you). Never cut away, only made clear, so
  // the depth it leaves has no edge for the ink to ring. (And clear right at the eye, should a swell come up to it)
  vec3 v = vWorld - cameraPosition, to = uYou.xyz - cameraPosition;
  float d = length(v), reach = max(length(to), 0.01), t = dot(v, to) / reach, side = length(v - to * (t / reach));
  float r = mix(${THIN.eye.toFixed(1)}, ${THIN.you.toFixed(1)}, clamp(t / reach, 0.0, 1.0));
  float cone = (1.0 - smoothstep(r, r + ${THIN.soft.toFixed(1)}, side)) * (1.0 - smoothstep(reach + 0.3, reach + 1.5, t)) * step(0.0, t);
  a *= 1.0 - uYou.w * cone * smoothstep(uYou.y - 1.2, uYou.y - 0.2, vWorld.y);
  a *= smoothstep(0.3, 1.5, d);
  gl_FragColor = vec4(c, a);
}`;

/** The cloud for the layout L: { group, update(dt, t, { eye, pos, night }), dispose }. `pos`: your feet. */
export function buildRidgeCloud(L, quality) {
  const low = quality === 'low', group = new THREE.Group(), own = [];
  group.name = 'ridge:cloud';
  // ---- the sea
  const cells = low ? 56 : 120, geo = new THREE.PlaneGeometry(SPAN, SPAN, cells, cells).rotateX(-Math.PI / 2).translate(0, CLOUD_DECK, 20);
  const P = geo.attributes.position, clear = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) clear[i] = CLOUD_DECK - L.groundH(P.getX(i), P.getZ(i));   // (how far over the ground: nothing where the mountain is)
  geo.setAttribute('aClear', new THREE.BufferAttribute(clear, 1));
  const shared = { uAir: airUniform, uTime: { value: 0 }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) }, uNear: { value: 300 }, uReach: { value: 2400 }, uHaze: { value: new THREE.Color(0xd4dde3) },
    uLit: { value: new THREE.Color(0xffffff) }, uMid: { value: new THREE.Color(0xe9eef6) }, uLow: { value: new THREE.Color(0xc6cee3) }, uLight: { value: new THREE.Vector3(0.48, 0.57, 0.66) }, uTint: { value: new THREE.Color(1, 1, 1) } };
  // (it writes depth: what is under the cloud is hidden, its ink too. `uEdge`: the rolling part fades out at its rim, over the flat part)
  const seaMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, defines: hasAir() ? { AIR: 1 } : {}, uniforms: { ...shared, uEdge: { value: 1 } } });
  const sea = new THREE.Mesh(geo, seaMat);
  sea.name = 'ridge:cloud-sea';
  sea.renderOrder = 3;
  sea.frustumCulled = false;
  // …and beyond it the same cloud lying flat, out past where the haze takes it, so it has no edge and no sea shows beyond it
  const flatGeo = new THREE.PlaneGeometry(FAR, FAR, 1, 1).rotateX(-Math.PI / 2).translate(0, CLOUD_DECK - HEAP * 0.5, 20);
  flatGeo.setAttribute('aClear', new THREE.BufferAttribute(new Float32Array(4).fill(99), 1));
  const flatMat = new THREE.ShaderMaterial({ vertexShader: VERT.replace('w.y += cloudTop(w.xz, uTime, 0.0);', ''), fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, defines: hasAir() ? { AIR: 1 } : {}, uniforms: { ...shared, uEdge: { value: 0 } } });
  const flat = new THREE.Mesh(flatGeo, flatMat);
  flat.renderOrder = 2.5;
  flat.frustumCulled = false;
  group.add(flat, sea);
  own.push(geo, seaMat, flatGeo, flatMat);
  // the light and the fog, read as it is drawn (so it is this frame's, whatever ran first): the fog the scene draws
  // with (this material doesn't get it by itself); the sun's bearing (the moon's by night), but never high, so every
  // heap has a lit side; and how bright and what colour, as the sky lights the billows: the sun and the sky's light, over noon's
  let sun = null, sky = null;
  const toSun = new THREE.Vector3(), sunAt = new THREE.Vector3(), lightOf = new THREE.Color();
  const atDraw = (renderer, drawn) => {
    if (drawn.fog) { shared.uHaze.value.copy(drawn.fog.color); shared.uNear.value = drawn.fog.near; shared.uReach.value = drawn.fog.far; }
    if (!sun) drawn.traverse((o) => { if (!sun && o.isDirectionalLight) sun = o; if (!sky && o.isHemisphereLight) sky = o; });
    if (!sun) return;
    sun.getWorldPosition(toSun).sub(sun.target.getWorldPosition(sunAt));
    const level = Math.hypot(toSun.x, toSun.z);
    if (level > 1e-3) shared.uLight.value.set((toSun.x / level) * 0.82, 0.57, (toSun.z / level) * 0.82);
    const tint = shared.uTint.value.copy(sun.color).multiplyScalar(sun.intensity * 0.8);
    if (sky) tint.add(lightOf.copy(sky.color).multiplyScalar(sky.intensity));
    tint.setRGB(tint.r / NOON[0], tint.g / NOON[1], tint.b / NOON[2]).lerp(WHITE, 0.2);
  };
  flat.onBeforeRender = atDraw;
  sea.onBeforeRender = atDraw;

  // ---- billows: clumps where the cloud meets the mountain, clear of anywhere you walk
  const rng = mulberry32(1818), want = low ? 24 : 60;
  const lumps = [[0, 0, 0, 1], [0.8, -0.1, 0.25, 0.72], [-0.7, -0.15, 0.4, 0.66], [0.15, -0.2, -0.75, 0.6], [-0.35, 0.3, -0.2, 0.55]]
    .map(([x, y, z, s]) => new THREE.IcosahedronGeometry(s, 2).translate(x, y, z));
  const clump = mergeGeometries(lumps);
  for (const l of lumps) l.dispose();
  const billowMat = toonMaterial({ color: 0xf8fafc, gradientMap: toonGradient() }, { rim: false });
  const billows = new THREE.InstancedMesh(clump, billowMat, want), at = [];
  const G = L.grid, wide = (G.nx - 1) * G.cell, deep = (G.nz - 1) * G.cell;
  for (let n = 0; n < want * 400 && at.length < want; n++) {
    const x = G.x0 + rng() * wide, z = G.z0 + rng() * deep, over = CLOUD_DECK - L.groundH(x, z);
    if (over < 0.4 || over > 5 || L.pavingWithin(x, z, 11) || at.some((b) => Math.hypot(b.x - x, b.z - z) < 9)) continue;
    at.push({ x, z, s: 2.2 + rng() * 2.6, sy: 0.42 + rng() * 0.16, turn: rng() * TAU, ph: rng() * TAU });
  }
  billows.count = at.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const place = (t) => {
    at.forEach((b, i) => {
      q.setFromAxisAngle(up, b.turn);
      m.compose(v.set(b.x, CLOUD_DECK - b.s * b.sy * 0.25 + Math.sin(t * 0.35 + b.ph) * 0.3, b.z), q, sc.set(b.s, b.s * b.sy, b.s));
      billows.setMatrixAt(i, m);
    });
    billows.instanceMatrix.needsUpdate = true;
  };
  place(0);
  billows.frustumCulled = false;
  billows.name = 'ridge:cloud-billows';
  // (they cast no shadow, as the sea of cloud doesn't: they rise and fall, and their shadows crawled over the slopes
  // under the peaks. fx.js still lights them as it does any toon mesh)
  billows.userData.noCast = true;
  group.add(billows);
  own.push(clump, billowMat);

  // ---- in it: the scene's fog, and a shell round the eye that hides the sky
  const shellMat = new THREE.MeshBasicMaterial({ color: 0xd9dee5, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(420, 16, 10), shellMat);
  shell.renderOrder = 2;
  shell.frustumCulled = false;
  shell.visible = false;
  group.add(shell);
  own.push(shell.geometry, shellMat);
  const mine = new THREE.Fog(0xffffff, 1, 1000), grey = new THREE.Color();
  let scene = null, theirs = null, inside = 0;
  const wrote = { color: new THREE.Color(), near: -1, far: -1 };   // what this file last wrote into its fog

  return {
    group,
    /** How far into the cloud the eye is, 0-1 (for the gallery's caption and the checks by eye). */
    get inside() { return inside; },
    update(dt, t, { eye = null, pos = null, night = 0 } = {}) {
      shared.uTime.value = t;
      if (!low) place(t);
      // the scene the level stands in, the first time it is in one: lend it this file's fog
      if (!scene && group.parent) { let o = group.parent; while (o.parent) o = o.parent; if (o.isScene && o.fog) { scene = o; theirs = o.fog; o.fog = mine; } }
      // (where the sky writes into whatever fog the scene has, as in the gallery, what it wrote over this one is its latest)
      if (wrote.near >= 0 && (mine.near !== wrote.near || mine.far !== wrote.far || !mine.color.equals(wrote.color))) { theirs.color.copy(mine.color); theirs.near = mine.near; theirs.far = mine.far; }
      if (!scene) return;
      // (how far down in it: the eye, or your head if that is deeper. The eye is often above the top while you are under it)
      const down = pos ? CLOUD_DECK - (pos.y + 1.5) : -9, depth = Math.max(eye ? CLOUD_DECK + 0.6 - eye.y : -9, down), want = smoothstep(-0.4, 1.4, depth);
      inside += (want - inside) * (1 - Math.exp(-dt / 0.18));
      if (pos) shared.uYou.value.set(pos.x, pos.y + 1, pos.z, 1);
      grey.setRGB(0.85, 0.87, 0.9).multiplyScalar(lerp(1, 0.28, night));
      mine.color.copy(theirs.color).lerp(grey, inside);
      mine.near = lerp(theirs.near, 0.5, inside);
      // (by ratios, not metres: halfway in, the sight is a few hundred metres, not half the sky's, so the cloud's top
      // fading out above shows mist through it and not the sea far below)
      mine.far = theirs.far * (lerp(SIGHT.top, SIGHT.deep, smoothstep(1, 4, depth)) / theirs.far) ** inside;
      mine.air = theirs.air; mine.airK = 1 - inside;   // (render/air.js: in the cloud it is thick every way you look, as it always was)
      wrote.color.copy(mine.color); wrote.near = mine.near; wrote.far = mine.far;
      shell.visible = inside > 0.01;
      shellMat.opacity = inside;
      shellMat.color.copy(grey);
      if (eye) shell.position.set(eye.x, eye.y, eye.z);
    },
    dispose() {
      if (scene && scene.fog === mine) scene.fog = theirs;
      for (const o of own) o.dispose();
      billows.dispose();
    },
  };
}
