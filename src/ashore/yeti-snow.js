// The Yeti's snow (Phase 20.3): what he throws and what it does. Snowballs
// lobbed from his hand, spinning, each with a shadow ring on the snow where it
// will land that darkens and grows as it falls; the splash (a burst of lumps,
// a puff, and a splat left lying on the snow a while); the great snowball he
// pats together in front of him and rolls, kicking up snow and bursting on a
// rock, a stake or the bank; and the snow on the screen when one gets you.
// The fight's rules (yeti-rules.js) say where everything is; this draws it.
//
// buildSnow(T, groundAt) → { group, update(dt, t, F, { hand, pos }), hit(), dispose() }
//   F      the fight (YetiFight): its balls, rollers, wind-up and this frame's ev
//   hand   his right hand (yeti-art.js), where a snowball leaves from
//   pos    where you are (the great snowball is made on your side of him)
//   hit()  snow on the screen, as a hit does (update does it on F.ev.hit)
import * as THREE from 'three';
import { part, merge, jitter, propMaterial, thinOutline } from '../props.js';
import { toonMaterial, toonGradient } from '../toon.js';
import { YETI } from '../config.js';
import { mulberry32, clamp, TAU } from '../util.js';
import { HELD } from './yeti-art.js';
import { dress } from '../dress.js';

const SNOW = '#ffffff', SHADE = '#c9d6e8';
const GRAV = 14;
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/** The shadow ring's picture: a soft dark disc with a crisp ring round its edge. */
function ringTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.86, 'rgba(255,255,255,0.3)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,1)';
  x.lineWidth = 7;
  x.beginPath(); x.arc(64, 64, 54, 0, TAU); x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A splat of snow left lying: a flat lump with lobes thrown out round it. */
function splatGeo(seed) {
  const rnd = mulberry32(seed), P = [part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.12, seed), SNOW, { sx: 0.42, sy: 0.09, sz: 0.42, c2: SHADE, split: 0.4 })];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd() * 0.5, d = 0.4 + rnd() * 0.25, r = 0.08 + rnd() * 0.1;
    P.push(part(new THREE.IcosahedronGeometry(1, 0), SNOW, { x: Math.sin(a) * d, z: Math.cos(a) * d, sx: r * 1.4, sy: 0.05, sz: r, ry: a, c2: SHADE, split: 0.4 }));
  }
  return merge(dress(P, 'snow'));
}

// the snow on the screen: blobs of it slapped on the glass that slide down and off. Drawn in clip space, opaque, and
// at the near plane in the depth buffer, so the ink edges (fx.js, from depth) outline it and draw nothing through it
const SCREEN_VERT = `
varying vec2 vUv;
varying float vAspect;
void main() {
  vUv = position.xy;
  vAspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  gl_Position = vec4(position.xy, -1.0, 1.0);
}`;
const SCREEN_FRAG = `
uniform float uT;
uniform vec2 uAt;
uniform float uSeed;
varying vec2 vUv;
varying float vAspect;
float h(float n) { return fract(sin(n * 91.345 + uSeed * 17.13) * 43758.5453); }
float field(vec2 p) {
  float pop = smoothstep(0.0, 0.07, uT), slide = max(0.0, uT - 0.5), f = 0.0;
  for (int i = 0; i < 12; i++) {
    float fi = float(i), a = h(fi) * 6.2832, d = i == 0 ? 0.0 : 0.06 + h(fi + 3.1) * 0.17;
    float r = (i == 0 ? 0.13 : 0.03 + h(fi + 7.7) * 0.065) * mix(0.6, 1.0, pop);
    vec2 c = uAt + vec2(cos(a), sin(a)) * d * pop;
    c.y -= slide * slide * (0.5 + h(fi + 11.0) * 0.5);
    f += r * r / max(1e-4, dot(p - c, p - c));
  }
  // a few drops flung further out
  for (int i = 0; i < 7; i++) {
    float fi = float(i) + 20.0, a = h(fi) * 6.2832, d = 0.3 + h(fi + 1.0) * 0.3;
    vec2 c = uAt + vec2(cos(a), sin(a)) * d * pop;
    c.y -= slide * slide * 0.9;
    float r = 0.01 + h(fi + 2.0) * 0.018;
    f += r * r / max(1e-4, dot(p - c, p - c));
  }
  return f;
}
void main() {
  vec2 p = vec2(vUv.x * vAspect, vUv.y);
  // a lumpy edge
  float f = field(p) * (1.0 + 0.12 * sin(p.x * 70.0 + uSeed) * sin(p.y * 63.0 - uSeed));
  if (f < 1.0) discard;
  // the underside of each lump in blue shade, the rest white, a crisp dark edge, a glint on the thickest
  float under = clamp((field(p + vec2(0.0, 0.03)) - field(p)) / max(0.2, f) * 3.0, 0.0, 1.0);
  vec3 shade = vec3(0.72, 0.8, 0.92), snow = vec3(0.97, 0.98, 1.0), ink = vec3(0.24, 0.29, 0.4);
  vec3 col = mix(snow, shade, under * 0.85);
  col = mix(ink, col, smoothstep(1.0, 1.15, f));
  col += vec3(0.04) * smoothstep(8.0, 14.0, f);
  // gone by thinning out (a dither, so it stays opaque for the ink)
  float fade = 1.0 - smoothstep(1.5, 2.1, uT);
  if (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > fade) discard;
  gl_FragColor = vec4(col, 1.0);
}`;

/** The snow on the screen: a quad drawn in clip space over everything. */
function screenSnow() {
  const mat = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true,
    uniforms: { uT: { value: 9 }, uAt: { value: new THREE.Vector2(0.3, 0.2) }, uSeed: { value: 1 } },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.name = 'yeti:screen-snow';
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  let n = 0;
  return {
    mesh,
    hit() {
      n++;
      const r = mulberry32(n * 31 + 7);
      mat.uniforms.uT.value = 0;
      mat.uniforms.uSeed.value = n;
      // (off to one side of the middle, where you are)
      mat.uniforms.uAt.value.set((r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.35), -0.15 + r() * 0.55);
      mesh.visible = true;
    },
    update(dt) {
      if (!mesh.visible) return;
      mat.uniforms.uT.value += dt;
      if (mat.uniforms.uT.value > 2.2) mesh.visible = false;
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); },
  };
}

/** Everything he throws on plateau T (groundAt: the level's ground). */
export function buildSnow(T, groundAt) {
  const group = new THREE.Group();
  group.name = 'yeti:snow';
  const own = [];
  const inked = (geo, mat = propMaterial) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, thinOutline));
    m.visible = false;
    group.add(m);
    return m;
  };
  const pool = (n, make) => Array.from({ length: n }, make);

  // ---- snowballs, and their rings on the snow
  const ballGeo = merge(dress([part(jitter(new THREE.IcosahedronGeometry(0.22, 1), 0.035, 7), SNOW, { c2: SHADE, split: 0.35 })], 'snow'));
  const ringTex = ringTexture(), ringGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#25304a', map: ringTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  own.push(ballGeo, ringTex, ringGeo, ringMat);
  const balls = pool(10, () => inked(ballGeo));
  const rings = pool(10, () => { const m = new THREE.Mesh(ringGeo, ringMat.clone()); m.visible = false; own.push(m.material); group.add(m); return m; });
  const from = new WeakMap(), hand = new THREE.Vector3();

  // ---- the great snowball: rolled, or being patted together in front of him
  const bigGeo = merge(dress([part(jitter(new THREE.IcosahedronGeometry(1, 2), 0.07, 13), SNOW, { c2: SHADE, split: 0.3 }), part(jitter(new THREE.IcosahedronGeometry(0.35, 1), 0.05, 14), SNOW, { x: 0.75, y: 0.3, z: 0.2, c2: SHADE, split: 0.3 })], 'snow'));
  own.push(bigGeo);
  const bigs = pool(3, () => inked(bigGeo)), forming = inked(bigGeo);
  const rolling = new Map(), axis = new THREE.Vector3(), spin = new THREE.Quaternion();

  // ---- splashes: lumps flying out, a puff, and a splat left lying
  const [lumpGeo] = dress([new THREE.IcosahedronGeometry(1, 0)], 'snow'), lumpMat = toonMaterial({ color: SNOW, gradientMap: toonGradient() });
  const lumps = new THREE.InstancedMesh(lumpGeo, lumpMat, 96);
  lumps.count = 0; lumps.frustumCulled = false; lumps.castShadow = true;
  group.add(lumps);
  const puffGeo = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2);
  own.push(lumpGeo, lumpMat, puffGeo);
  const puffs = pool(8, () => { const mat = toonMaterial({ color: '#dfe8f5', transparent: true, opacity: 0, depthWrite: false, gradientMap: toonGradient() }); own.push(mat); const m = new THREE.Mesh(puffGeo, mat); m.visible = false; group.add(m); return m; });
  const splatGeos = [1, 2, 3].map(splatGeo);
  own.push(...splatGeos);
  const splats = pool(8, (_, i) => inked(splatGeos[i % 3]));
  const bits = [], clouds = [], lying = [];
  let nextPuff = 0, nextSplat = 0, kick = 0;
  const rnd = mulberry32(5);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), at = new THREE.Vector3();

  /** A splash at (x, y, z): `big` for the great snowball bursting; `onRock` leaves no splat on the snow. */
  const splash = (x, y, z, { big = false, onRock = false } = {}) => {
    const n = big ? 22 : 14, sp = big ? 4.5 : 3.2;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, out = sp * (0.4 + rnd() * 0.6);
      bits.push({ x, y: y + 0.1, z, vx: Math.sin(a) * out, vy: 2.5 + rnd() * (big ? 4 : 3), vz: Math.cos(a) * out, s: (big ? 0.13 : 0.09) * (0.6 + rnd() * 0.8), life: 0.9 + rnd() * 0.5, age: 0 });
    }
    while (bits.length > lumps.instanceMatrix.count) bits.shift();
    clouds.push({ m: puffs[nextPuff++ % puffs.length], x, y, z, t: 0, s: big ? 1.6 : 1 });
    if (clouds.length > puffs.length) clouds.shift();
    if (onRock) return;
    const m = splats[nextSplat++ % splats.length];
    const old = lying.findIndex((l) => l.m === m);
    if (old >= 0) lying.splice(old, 1);
    lying.push({ m, x, y: groundAt(x, z), z, t: 0, s: (YETI.splash / 1.2) * (big ? 1.5 : 1), ry: rnd() * TAU });
  };
  const screen = screenSnow();
  group.add(screen.mesh);

  const update = (dt, t, F, { hand: H = null, pos = null } = {}) => {
    // snowballs: from his hand up over and down on a lob to where they land, spinning; their rings darkening as they fall
    F.balls.forEach((b, i) => {
      if (i >= balls.length) return;
      let s = from.get(b);
      if (!s) {
        if (H) H.localToWorld(hand.set(...HELD));
        else hand.set(T.c.x, T.c.y + T.yeti.h + 0.6, T.c.z);
        from.set(b, s = { x: hand.x, y: hand.y, z: hand.z, spin: rnd() * TAU });
      }
      const k = clamp(1 - b.t / b.T, 0, 1), top = (b.high ? 7 : 4.5) * 4 * k * (1 - k), B = balls[i];
      B.position.set(s.x + (b.x - s.x) * k, s.y + (b.y - s.y) * k + top, s.z + (b.z - s.z) * k);
      B.rotation.set(s.spin + k * 9, k * 5, 0);
      B.visible = true;
      const R = rings[i], gy = b.blocked ? groundAt(b.x, b.z) : b.y;
      R.position.set(b.x, gy + 0.05, b.z);
      R.scale.setScalar((YETI.splash / 2) * (0.4 + 0.6 * ease(k)));
      R.material.opacity = 0.45 + 0.5 * k;
      R.visible = true;
    });
    for (let i = F.balls.length; i < balls.length; i++) balls[i].visible = rings[i].visible = false;
    for (const b of F.ev.splashes) splash(b.x, b.y, b.z, { onRock: b.blocked });

    // the great snowball patted together in front of him while he winds up to roll it
    const w = F.wind;
    if (w && w.kind === 'roller' && pos) {
      const dx = pos.x - T.c.x, dz = pos.z - T.c.z, d = Math.hypot(dx, dz) || 1, r = YETI.roller.r, k = ease((1 - w.t / w.T) * 1.3), along = T.yeti.r + r + 0.1;
      forming.position.set(T.c.x + (dx / d) * along, T.c.y + r * k, T.c.z + (dz / d) * along);
      forming.scale.setScalar(Math.max(0.05, r * k));
      forming.rotation.y = t * 0.8;
      forming.visible = true;
    } else forming.visible = false;
    // rolled: turning as far as it has gone, kicking up snow; burst where it stops
    const live = new Set(F.rollers);
    for (const [r, o] of rolling) {
      if (live.has(r)) continue;
      o.m.visible = false;
      rolling.delete(r);
      if (F.state === 'fight') splash(o.x, T.c.y + 0.3, o.z, { big: true });
    }
    F.rollers.forEach((r) => {
      let o = rolling.get(r);
      if (!o) {
        const m = bigs.find((b) => ![...rolling.values()].some((v) => v.m === b));
        if (!m) return;
        rolling.set(r, o = { m, x: r.x, z: r.z });
        m.quaternion.identity();
      }
      const moved = Math.hypot(r.x - o.x, r.z - o.z);
      o.x = r.x; o.z = r.z;
      axis.set(r.dz, 0, -r.dx).normalize();
      o.m.quaternion.premultiply(spin.setFromAxisAngle(axis, moved / r.r));
      o.m.position.set(r.x, groundAt(r.x, r.z) + r.r, r.z);
      o.m.scale.setScalar(r.r);
      o.m.visible = true;
      if ((kick -= dt) < 0) {
        kick = 0.05;
        bits.push({ x: r.x - r.dx * r.r, y: T.c.y + 0.05, z: r.z - r.dz * r.r, vx: -r.dx * 1.5 + (rnd() - 0.5) * 2, vy: 1.5 + rnd() * 1.5, vz: -r.dz * 1.5 + (rnd() - 0.5) * 2, s: 0.05 + rnd() * 0.04, life: 0.5, age: 0 });
      }
    });

    // the lumps: thrown out, falling, rolling to a stop and melting away
    let n = 0;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.vy -= GRAV * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const g = groundAt(b.x, b.z) + b.s * 0.6;
      if (b.y < g) { b.y = g; b.vy = 0; b.vx *= 0.8; b.vz *= 0.8; }
    }
    for (const b of bits) {
      const s = b.s * (1 - ease((b.age - b.life * 0.6) / (b.life * 0.4)));
      lumps.setMatrixAt(n++, m4.compose(at.set(b.x, b.y, b.z), q.setFromAxisAngle(axis.set(0.3, 1, 0.2).normalize(), b.age * 6 + b.x), sc.set(s, s * 0.8, s)));
    }
    lumps.count = n;
    lumps.instanceMatrix.needsUpdate = true;
    // the puff, and the splat on the snow (sinking away after a few seconds)
    for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i];
      c.t += dt;
      const k = c.t / 0.45;
      if (k >= 1) { c.m.visible = false; clouds.splice(i, 1); continue; }
      c.m.visible = true;
      c.m.position.set(c.x, c.y, c.z);
      c.m.scale.set(c.s * (0.35 + k * 1.3), c.s * (0.25 + k * 0.7), c.s * (0.35 + k * 1.3));
      c.m.material.opacity = 0.9 * (1 - k);
    }
    for (let i = lying.length - 1; i >= 0; i--) {
      const l = lying[i];
      l.t += dt;
      if (l.t > 4) { l.m.visible = false; lying.splice(i, 1); continue; }
      const pop = ease(l.t / 0.08), sink = ease((l.t - 2.8) / 1.2);
      l.m.visible = true;
      l.m.position.set(l.x, l.y + 0.02 - sink * 0.12, l.z);
      l.m.rotation.y = l.ry;
      l.m.scale.set(l.s * pop, l.s * (1 - sink * 0.6), l.s * pop);
    }
    // snow on the screen when one gets you
    if (F.ev.hit) screen.hit();
    screen.update(dt);
  };
  return {
    group, update, splash,
    hit: () => screen.hit(),
    /** The snow on the screen, held `t` s after a hit (the gallery). */
    holdScreen(tt) { screen.hit(); screen.update(tt); },
    dispose() {
      group.removeFromParent();
      lumps.dispose();
      screen.dispose();
      for (const o of own) o.dispose();
    },
  };
}
