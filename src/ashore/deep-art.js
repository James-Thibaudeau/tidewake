// How the lip of the Deep looks (Phase 23.7; laid out by deep-layout.js): the
// sand out to a ragged edge, turning to bare rock as it nears it, and the cliff
// going down from there in ledges, as far as your lamp finds it, into a dark that
// deepens the further down you look (lipFloor, buildAbyss); the tall rocks
// either side of the way (stackParts); and what is down there, which turns over
// and looks up once (buildWatcher: dive-life-art.js makes it for the eye's card
// and dive-creatures.js says what it is doing).
import * as THREE from 'three';
import { merge, part, jitter } from '../props.js';
import { noise2, smoothstep, clamp, TAU } from '../util.js';
import { solid } from './dive-kit.js';
import { KIND } from './dive-water.js';

const HALF = 126;
const ROCK = new THREE.Color('#5d6874');

/** Where the columns of the floor's grid stand: close together at the tongue, 3 m apart further off. */
function columns() {
  const xs = [];
  for (let x = -HALF; x <= HALF + 1e-6; x += Math.abs(x + 1e-6) < 15 ? 0.75 : 3) xs.push(x);
  return xs;
}

function grid(cols, rows, at) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, y, z] = at(i, j, c); pos.push(x, y, z); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The sand as far as the edge: `ground(x, z)` gives a height even over a crack (its walls are cut in the shader). */
export function lipFloor(L, color, ground) {
  const xs = columns(), sand = new THREE.Color(color), lip = L.deep.lipAt, zs = [];
  for (let z = -HALF; z < 36; z += 3) zs.push(z);
  const flat = zs.length, more = 14;
  return grid(xs.length, flat + more + 1, (i, j, c) => {
    const x = xs[i], end = lip(x) - 0.01, z = j < flat ? Math.min(zs[j], end) : 36 + (end - 36) * ((j - flat) / more);
    c.copy(sand).lerp(ROCK, smoothstep(5.5, 1.2, end - z + noise2(x * 0.4, z * 0.4, 5) * 1.4) * 0.9);
    return [x, ground(x, z) - (end - z < 0.4 ? 0.06 : 0), z];
  });
}

// the water below the lip: its own colour level with you, and next to nothing straight down
const BELOW = /* glsl */ `
uniform vec3 uWater;
vec3 dvBelow(vec3 dir) { return mix(uWater, uWater * vec3(0.06, 0.1, 0.17), smoothstep(0.02, 0.78, -dir.y)); }
`;
// how far out the rock stands at each depth below the edge: ledges, then a wall that falls back
const LEDGES = [[0, 0], [0.4, 0.12], [0.9, 0.7], [1.9, 1.0], [2.5, 1.9], [4.0, 2.2], [4.9, 3.3], [7.0, 3.6], [8.6, 4.4], [13, 4.5], [20, 3.8], [32, 2], [50, 0]];

/** The cliff, from the edge down past where any light goes. */
function cliffGeometry(L) {
  const xs = columns(), lip = L.deep.lipAt;
  return grid(xs.length, LEDGES.length, (i, j, c) => {
    const x = xs[i], [d, out] = LEDGES[j], e = lip(x) - 0.01, y0 = L.groundAt(x, e - 0.05);
    const rough = j ? (noise2(x * 0.35, d * 0.8, 17) - 0.2) * Math.min(1.1, d * 0.4) : 0;
    c.copy(ROCK).multiplyScalar(j % 2 ? 0.8 : 1.12);
    return [x, y0 - 0.06 - d + rough * 0.3, e + out + rough];
  });
}

/**
 * What is past the edge: the dark under you (a dome round the camera, behind everything) and the cliff going
 * down into it, lit by your lamp close to and by next to nothing further off. { group, update(eye, me), dispose() }
 */
export function buildAbyss(L, water) {
  const group = new THREE.Group(), U = { uWater: { value: water.fog.color }, uLamp: { value: new THREE.Vector3(0, 1e4, 0) }, uSee: { value: water.fog.far } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vDir; ${BELOW}
void main() {
  gl_FragColor = vec4(dvBelow(normalize(vDir)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  dome.name = 'dive:below';
  dome.renderOrder = -20;
  dome.frustumCulled = false;
  const cliff = new THREE.Mesh(cliffGeometry(L), new THREE.ShaderMaterial({
    uniforms: U, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vCol; varying vec3 vW; void main() { vCol = color; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vCol; varying vec3 vW; uniform vec3 uLamp; uniform float uSee; ${BELOW}
void main() {
  // flat faces in three tones, as the rest of the rock
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float up = floor(abs(n.y) * 2.99) / 2.0, d = distance(vW, cameraPosition), lamp = distance(vW, uLamp);
  vec3 col = vCol * uWater * (1.3 + 1.5 * up);
  col += vCol * vec3(1.0, 0.82, 0.5) * (0.35 + 0.4 * up) * (step(lamp, 6.5) * 0.5 + step(lamp, 4.2) * 0.5) * smoothstep(9.0, 2.0, lamp);
  gl_FragColor = vec4(mix(col, dvBelow(normalize(vW - cameraPosition)), smoothstep(5.0, uSee * 0.62, d)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  cliff.name = 'dive:cliff';
  dome.userData.noCast = cliff.userData.noCast = true;
  group.add(dome, cliff);
  return {
    group,
    update(eye, me) {
      if (eye) dome.position.set(eye.x, eye.y, eye.z);
      if (me) U.uLamp.value.set(me.x, me.y + 0.4, me.z + 0.8);
    },
    dispose() { for (const o of [dome, cliff]) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

/** A tall rock on its collider: beds of stone, narrowing, with boulders at its foot. */
export function stackParts(k, rng) {
  const P = [], n = Math.max(3, Math.round(k.h / 1.7)), top = k.y + k.h;
  for (let i = 0; i < n; i++) {
    const y0 = k.y - 0.6 + ((k.h + 0.6) * i) / n, h = (k.h + 0.6) / n + 0.12, r = k.r * (1.04 - 0.3 * (i / n) ** 1.5) * (i % 2 ? 0.93 : 1);
    P.push(solid(jitter(new THREE.CylinderGeometry(r * 0.9, r, h, 9, 1), 0.12, i + Math.round(k.x * 3)), i % 2 ? '#54606b' : '#616e78', { x: k.x + (rng() - 0.5) * 0.2, y: Math.min(y0 + h / 2, top - h / 2), z: k.z + (rng() - 0.5) * 0.2, ry: rng() * TAU }, KIND.rock));
  }
  for (let i = 0; i < 5; i++) { const a = rng() * TAU, r = 0.35 + rng() * 0.5; P.push(solid(jitter(new THREE.IcosahedronGeometry(r, 1), r * 0.16, i), '#4e5963', { x: k.x + Math.cos(a) * k.r, y: k.y + r * 0.2, z: k.z + Math.sin(a) * k.r, sy: 0.7 }, KIND.rock)); }
  return P;
}

// the body's thickness along its length, from its tail (0) to its blunt head (1)
const GIRTH = [[0, 0.02], [0.08, 0.1], [0.2, 0.3], [0.35, 0.62], [0.5, 0.9], [0.62, 1], [0.75, 0.98], [0.86, 0.84], [0.94, 0.58], [0.985, 0.28], [1, 0.02]];

/**
 * What is under the lip: a body so long that you never see both ends of it, a
 * little paler than the dark, dissolving into it at its edges, with rows of
 * small lights down its flanks, so that you see it turn; and the one eye. c is
 * its card's state (dive-creatures.js): `u` how far it has turned over, `k` how
 * far the eye is open, `t` how long it has been gone. No fog reaches it, or
 * you would see nothing at all. { root, update(c, p, t), dispose() }
 */
export function buildWatcher(c) {
  const root = new THREE.Group(), roll = new THREE.Group(), own = [], R = 7.5, LONG = 66, HEAD = 0.76;
  const mat = (o) => { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, fog: false, depthWrite: false, ...o }); own.push(m); return m; };
  const mesh = (g, m, order) => { own.push(g); const o = new THREE.Mesh(g, m); o.userData.noCast = true; o.renderOrder = order; return o; };
  // it lies along x, its eye HEAD of the way along; the eye looks up and back at the lip once it has turned over
  const tilt = Math.atan2(Math.hypot(c.watch.x - c.x, c.watch.z - c.z), c.gy - c.y);
  root.position.set(c.x, c.y - Math.cos(tilt) * R, c.z + Math.sin(tilt) * R);
  root.add(roll);
  const body = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uHere: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uHere;
void main() {
  vec3 n = normalize(vN);
  float face = max(dot(n, normalize(vV)), 0.0), top = max(n.y, 0.0);
  // long folds down its sides, close together round the eye's side of the head
  float a = atan(vP.z, vP.y), fold = step(0.82, abs(sin(a * 9.0 + sin(vP.x * 0.22) * 0.7)));
  vec3 col = mix(vec3(0.007, 0.030, 0.060), vec3(0.018, 0.078, 0.125), floor((0.35 * face + 0.75 * top) * 4.0) / 4.0);
  col *= 1.0 - 0.3 * fold;
  gl_FragColor = vec4(col, uHere * smoothstep(0.08, 0.5, face));
  #include <colorspace_fragment>
}`,
  });
  own.push(body);
  const hull = new THREE.LatheGeometry(GIRTH.map(([u, r]) => new THREE.Vector2(r * R, (u - HEAD) * LONG)), 36).rotateZ(-Math.PI / 2);
  roll.add(mesh(hull, body, 1));
  const spark = mat({ color: '#7fe6e0' }), white = mat({ color: '#e2c33c' }), iris = mat({ color: '#86a52e' }), dark = mat({ color: '#01060d' }), glint = mat({ color: '#fff8c8' });
  // the lights, in rows that keep clear of the eye
  const girth = (u) => { const k = GIRTH.findIndex(([v]) => v >= u), [u0, r0] = GIRTH[Math.max(0, k - 1)], [u1, r1] = GIRTH[k]; return u1 > u0 ? r0 + ((r1 - r0) * (u - u0)) / (u1 - u0) : r1; };
  const dots = [];
  for (const row of [-1.2, -0.85, 0.85, 1.2, 2.1, 2.5, -2.1, -2.5]) for (let i = 0; i < 34; i++) {
    const u = 0.05 + (i / 33) * 0.88, r = girth(u) * R * 1.01, a = row * (0.75 + 0.25 * girth(u)) - tilt;
    dots.push(part(new THREE.SphereGeometry(0.07 + 0.06 * ((i * 7 + 3) % 3), 5, 4), '#ffffff', { x: (u - HEAD) * LONG, y: Math.cos(a) * r, z: Math.sin(a) * r }));
  }
  roll.add(mesh(merge(dots), spark, 3));
  for (const g of dots) g.dispose();
  const eye = new THREE.Group(), lids = new THREE.Group(), S = 1.6;
  eye.position.set(0, Math.cos(tilt) * R * 1.03, -Math.sin(tilt) * R * 1.03);
  eye.rotation.x = -tilt;
  roll.add(eye);
  eye.add(lids);
  const disc = (r, m, y, sx, sz, order) => { const o = mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2).scale(sx * S, 1, sz * S), m, order); o.position.y = y; return o; };
  // the dark round it: a seam while it is shut, a socket when it opens
  const socket = disc(1, dark, 0.02, 2.75, c.w * 1.25, 4);
  eye.add(socket);
  lids.add(disc(1, white, 0.06, 2.35, c.w, 5), disc(1, iris, 0.1, c.w * 0.92, c.w * 0.92, 6));
  const pupil = disc(1, dark, 0.14, c.w * 0.24, c.w * 0.86, 7), light = disc(0.17, glint, 0.18, 1, 1, 8);
  lids.add(pupil, light);
  return {
    root,
    update(q, p, t) {
      const here = q.state === 'gone' ? clamp(1 - q.t / 5, 0, 1) : q.state === 'rest' ? 0 : clamp(q.u * 2.2, 0, 1);
      root.visible = here > 0.003;
      if (!root.visible) return;
      const u = q.state === 'gone' ? 1 : q.u;
      roll.rotation.x = -(1 - u * u * (3 - 2 * u)) * 2.6;   // from its eye far under it to its eye on you
      root.position.y = c.y - Math.cos(tilt) * R - 2.5 * (1 - u) + Math.sin(t * 0.7) * 0.15 - (q.state === 'gone' ? q.t * 1.5 : 0);
      body.uniforms.uHere.value = here;
      spark.opacity = here * (0.55 + 0.3 * Math.sin(t * 1.3));
      dark.opacity = white.opacity = iris.opacity = glint.opacity = here;
      socket.scale.z = 0.12 + 0.88 * q.k;
      lids.scale.z = Math.max(0.001, q.k);
      lids.visible = q.k > 0.01;
      // the slit follows you along the edge
      const look = p ? clamp((p.x - c.x) / 6, -1, 1) * 0.8 : 0;
      pupil.position.x = look; light.position.set(look + 0.6, 0.18, -0.4 * c.w);
    },
    dispose() { root.removeFromParent(); for (const o of own) o.dispose(); },
  };
}
