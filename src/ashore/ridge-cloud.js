// The ridge walk's cloud (docs/feature-plan.md, "After playing it: the
// look"): a sea of it at CLOUD_DECK, with the peaks standing out of it and
// the low parts of the path going down into it.
//   the sea      one mesh that rolls: long swells moved in the vertex shader,
//                ripples in its tones, three tones so the swells read from a
//                distance. It goes to the sky's haze at its edge, so it has
//                none, and thins to nothing where it meets the ground.
//   billows      heaps of it standing where it meets the mountain, in the
//                valley heads, rising and falling a little.
//   the fog      when the eye is under the cloud's top you are in it: the
//                scene's fog becomes the cloud (a few strides of sight), and a
//                grey shell round the eye hides the sky. The game's own fog is
//                read every frame and never changed: the scene is lent one
//                of this file's for as long as the level stands.
// ridge.js owns the level; this file only draws.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, smoothstep, lerp, TAU } from '../util.js';
import { CLOUD_DECK } from './ridge-layout.js';

const SPAN = 1500;                       // the rolling sea is this far across, centred on the ridge
const FAR = 9000;                        // …and the flat cloud beyond it this far
const SIGHT = { top: 34, deep: 13 };     // how far you see in it: just under its top, and 3 m down
const SWELL = `
float swell(vec2 p, float t) {
  return sin(p.x * 0.105 + t * 0.21) * 0.5 + sin(p.y * 0.128 - t * 0.17) * 0.42 + sin((p.x + p.y) * 0.071 + t * 0.12) * 0.6;
}`;
const VERT = `
attribute float aClear;
uniform float uTime;
varying vec3 vWorld;
varying float vClear;
${SWELL}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.y += swell(w.xz, uTime) * 0.8;
  vWorld = w.xyz;
  vClear = aClear;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform float uTime, uNight, uNear, uReach, uFade, uEdge;
uniform vec4 uHole;
uniform vec3 uHaze, uLit, uMid, uLow;
varying vec3 vWorld;
varying float vClear;
${SWELL}
void main() {
  // the swells, and ripples too small for the mesh, as three flat tones
  float far = length(vWorld.xz - cameraPosition.xz);
  if (uEdge < 0.5 && far < 560.0) discard;                     // (the flat part is only drawn beyond the rolling part: nothing is painted twice)
  float h = swell(vWorld.xz, uTime) + 0.16 * sin(vWorld.x * 0.52 + uTime * 0.5) * sin(vWorld.z * 0.47 - uTime * 0.4);
  vec3 c = mix(uLow, uMid, smoothstep(-0.75, -0.45, h));
  c = mix(c, uLit, smoothstep(0.5, 0.8, h));
  c = mix(c, uMid, smoothstep(160.0, 520.0, far));             // (far off the swells are too small to tell apart: one tone)
  if (!gl_FrontFacing) c = uLow * 0.86;                       // its underside, from the beach: a grey ceiling
  c *= mix(1.0, 0.3, uNight);
  c = mix(c, uHaze, smoothstep(uNear, uReach, length(vWorld - cameraPosition)));   // (the scene's fog, which this material doesn't get by itself)
  // when you are down in it, it opens over you: the eye is often above its top while you are below
  float hole = mix(1.0, smoothstep(4.0, 15.0, length(vWorld.xz - uHole.xy)), uHole.w);
  float a = smoothstep(0.0, 1.6, vClear) * uFade * hole * (1.0 - uEdge * smoothstep(uEdge * 600.0, uEdge * 740.0, far));
  if (a < 0.03) discard;                                      // (where there is none it hides nothing, and leaves no line)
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
  const shared = { uTime: { value: 0 }, uNight: { value: 0 }, uNear: { value: 300 }, uReach: { value: 2400 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uHaze: { value: new THREE.Color(0xd4dde3) },
    uLit: { value: new THREE.Color(0xffffff) }, uMid: { value: new THREE.Color(0xeef2f7) }, uLow: { value: new THREE.Color(0xc9d4e2) } };
  // (it writes depth: what is under the cloud is hidden, its ink too. `uEdge`: the rolling part fades out at its rim, over the flat part)
  const seaMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, uniforms: { ...shared, uFade: { value: 1 }, uEdge: { value: 1 } } });
  const sea = new THREE.Mesh(geo, seaMat);
  sea.name = 'ridge:cloud-sea';
  sea.renderOrder = 3;
  sea.frustumCulled = false;
  // …and beyond it the same cloud lying flat, out past where the haze takes it, so it has no edge and no sea shows beyond it
  const flatGeo = new THREE.PlaneGeometry(FAR, FAR, 1, 1).rotateX(-Math.PI / 2).translate(0, CLOUD_DECK - 1.0, 20);
  flatGeo.setAttribute('aClear', new THREE.BufferAttribute(new Float32Array(4).fill(99), 1));
  const flatMat = new THREE.ShaderMaterial({ vertexShader: VERT.replace('w.y += swell(w.xz, uTime) * 0.8;', ''), fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, uniforms: { ...shared, uFade: { value: 1 }, uEdge: { value: 0 } } });
  const flat = new THREE.Mesh(flatGeo, flatMat);
  flat.renderOrder = 2.5;
  flat.frustumCulled = false;
  group.add(flat, sea);
  own.push(geo, seaMat, flatGeo, flatMat);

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

  return {
    group,
    /** How far into the cloud the eye is, 0-1 (for the gallery's caption and the checks by eye). */
    get inside() { return inside; },
    update(dt, t, { eye = null, pos = null, night = 0 } = {}) {
      shared.uTime.value = t;
      shared.uNight.value = night;
      if (!low) place(t);
      // the scene the level stands in, the first time it is in one: lend it this file's fog
      if (!scene && group.parent) { let o = group.parent; while (o.parent) o = o.parent; if (o.isScene && o.fog) { scene = o; theirs = o.fog; o.fog = mine; } }
      if (!scene) return;
      // (how far down in it: the eye, or your head if that is deeper. The eye is often above the top while you are under it)
      const down = pos ? CLOUD_DECK - (pos.y + 1.5) : -9, depth = Math.max(eye ? CLOUD_DECK + 0.6 - eye.y : -9, down), want = smoothstep(-0.4, 1.4, depth);
      if (pos) shared.uHole.value.set(pos.x, pos.z, 0, smoothstep(-1.2, 0.3, down));
      inside += (want - inside) * (1 - Math.exp(-dt / 0.18));
      grey.setRGB(0.85, 0.87, 0.9).multiplyScalar(lerp(1, 0.28, night));
      mine.color.copy(theirs.color).lerp(grey, inside);
      mine.near = lerp(theirs.near, 0.5, inside);
      mine.far = lerp(theirs.far, lerp(SIGHT.top, SIGHT.deep, smoothstep(1, 4, depth)), inside);
      shared.uHaze.value.copy(mine.color);
      shared.uNear.value = mine.near;
      shared.uReach.value = mine.far;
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
