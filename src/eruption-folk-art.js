// How the townsfolk of the run look and move (eruption-folk.js says where they stand and
// where they walk). Each figure is a small person in the explorer's style, cut into
// instanced pieces so a crowd of seventy is still a couple of dozen draws: a coat with
// a belt, buttons and a collar; a head with eyes, a nose and ears; hair (short, long or
// in a bun), a hat or a headscarf; trousers and shoes or a dress; arms with cuffs and
// hands; some carry a pack, some are children. Legs and arms swing as they walk, and
// some wave at the boat. Every piece is toon shaded and inked; the look of each figure
// comes from its number, so it keeps it while it walks. A port town's people are cut from the
// same pieces (`pieces`, with fewer sides and none of the smallest bits), drawn another way:
// ashore/town-folk-art.js.
import * as THREE from 'three';
import { part, mergeParts, made } from './outfits.js';
import { toonMaterial, toonGradient, outlineMaterial } from './toon.js';
import { hash2 } from './util.js';

const W = '#ffffff';     // tinted per figure
const leather = (hex) => made('leather', hex);
export const HIP = 0.86, HIP_X = 0.1, SHOULDER = 1.39, SHOULDER_X = 0.25;
const COATS = ['#b5483c', '#3f6b8c', '#d0a347', '#5e7d4a', '#8a5a7a', '#e0d6c0', '#6b5444', '#2f5560', '#c47a3a', '#7d8a94', '#a33f5a', '#4f8f86'];
const LEGS = ['#3d3a46', '#5a4636', '#2f3f55', '#6f6352', '#454545', '#7a6a4a'];
const SKIN = ['#f0c9a4', '#d9a47a', '#b97f55', '#8d5a3a', '#f3d3b8', '#c98e64'];
const HAIR = ['#2a1d16', '#5a3a22', '#8a5a2e', '#c99a52', '#d8d2c8', '#7a2e1e', '#1d1d24'];
const HATS = ['#6b4a2e', '#3a3430', '#d8c48a', '#2f4a5e', '#8a3a2e'];
const STYLES = ['short', 'long', 'bun', 'hat', 'scarf'];

/**
 * The pieces, in figure space (feet at 0, facing +z). Limbs hang from their joint at 0. `q`: how round they are
 * (1: the crowd's own); under a half, only what shows from across a street is kept.
 */
export function pieces(q = 1) {
  const n = (k, least) => Math.max(Math.min(k, least), Math.round(k * q)), small = (parts) => (q < 0.5 ? [] : parts);
  const cyl = (a, b, h, k = 10) => (q < 0.5 ? new THREE.CylinderGeometry(a, b, h, Math.min(n(k, 4), 6), 1, true) : new THREE.CylinderGeometry(a, b, h, n(k, 5)));   // (far off, no ends)
  const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, n(w, 5), n(h, 3));
  const cap = (r) => new THREE.SphereGeometry(r, n(12, 6), n(6, 3), 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hair = (more) => [part(cap(0.162), W, { y: 1.64, z: -0.012, rx: -0.3 }), ...more];
  return {
    body: [
      part(cyl(0.2, 0.25, 0.72, 12), W, { y: 1.06, sz: 0.78 }),
      part(ball(0.2, 12, 6), W, { y: 1.41, sx: 1.22, sy: 0.42, sz: 0.8 }),
      ...small([part(cyl(0.245, 0.245, 0.06, 12), leather('#4a3a2e'), { y: 0.9, sz: 0.8 }), part(new THREE.BoxGeometry(0.07, 0.05, 0.03), made('brass', '#e3c46a'), { y: 0.9, z: 0.195 })]),
      ...small([1.03, 1.16, 1.29].map((y) => part(ball(0.017, 6, 4), '#3a3030', { y, z: 0.183 - (y - 1.03) * 0.06 }))),
      ...small([part(cyl(0.115, 0.14, 0.07, 12), '#f4efe6', { y: 1.47, sz: 0.85 })]),
    ],
    dress: [part(cyl(0.24, 0.42, 0.58, 14), W, { y: 0.56, sz: 0.86 })],
    skin: [
      ...small([part(cyl(0.06, 0.066, 0.1, 8), W, { y: 1.49 })]),
      part(ball(0.15, 14, 10), W, { y: 1.63, sx: 0.95, sz: 0.97 }),
      ...small([
        part(ball(0.034, 8, 6), W, { y: 1.61, z: 0.145 }),
        ...[1, -1].map((s) => part(ball(0.036, 8, 6), W, { x: s * 0.142, y: 1.62, sx: 0.5 })),
        ...[1, -1].map((s) => part(ball(0.02, 6, 4), '#1a1420', { x: s * 0.055, y: 1.665, z: 0.128 })),
        part(new THREE.BoxGeometry(0.06, 0.012, 0.01), '#7a3a32', { y: 1.565, z: 0.14 }),
      ]),
    ],
    arm: [
      part(cyl(0.078, 0.066, 0.54, 8), W, { y: -0.27 }),
      ...small([part(ball(0.082, 8, 6), W, { sy: 0.8 }), part(cyl(0.072, 0.072, 0.05, 8), '#ede7da', { y: -0.52 })]),
    ],
    hand: [part(ball(0.064, 8, 6), W, { y: -0.6, sz: 0.8 })],
    leg: [
      part(cyl(0.092, 0.075, 0.8, 8), W, { y: -0.4 }),
      part(ball(0.082, 8, 6), leather('#3a2c24'), { y: -0.82, z: 0.05, sy: 0.6, sz: 1.55 }),
    ],
    short: hair([]),
    long: hair([part(ball(0.15, 10, 8), W, { y: 1.5, z: -0.075, sx: 1.02, sy: 1.35, sz: 0.55 })]),
    bun: hair([part(ball(0.075, 10, 8), W, { y: 1.73, z: -0.12 })]),
    hat: [
      part(cyl(0.27, 0.27, 0.025, 16), W, { y: 1.74 }),
      part(cyl(0.135, 0.155, 0.15, 14), W, { y: 1.82 }),
      ...small([part(cyl(0.158, 0.158, 0.04, 14), leather('#3a2c24'), { y: 1.77 })]),
    ],
    scarf: [
      part(cap(0.168), W, { y: 1.635, z: -0.01, rx: -0.45 }),
      part(ball(0.05, 8, 6), W, { y: 1.53, z: -0.13 }),
    ],
    pack: [
      part(ball(0.17, 10, 8), made('cloth', '#a88a5a'), { y: 1.12, z: -0.25, sx: 1.1, sy: 1.25, sz: 0.75 }),
      part(ball(0.05, 8, 6), made('cloth', '#7a5a3a'), { y: 1.33, z: -0.26 }),
      ...[1, -1].map((s) => part(new THREE.BoxGeometry(0.045, 0.42, 0.03), leather('#5a4030'), { x: s * 0.12, y: 1.2, z: 0.17, rx: -0.1 })),
    ],
  };
}

/** What a figure looks like: picked from its number, the same every time. */
export function lookOf(i) {
  const h = (k) => hash2(i, k, 41);
  const style = STYLES[Math.floor(h(1) * STYLES.length)];
  const child = h(2) < 0.14;
  return {
    style,
    dress: style !== 'short' && style !== 'hat' && h(3) < 0.6,
    pack: !child && h(4) < 0.35,
    child,
    waver: h(5) < 0.45,
    size: child ? 0.62 + h(6) * 0.08 : 0.92 + h(6) * 0.16,
    coat: new THREE.Color(COATS[Math.floor(h(7) * COATS.length)]),
    legs: new THREE.Color(LEGS[Math.floor(h(8) * LEGS.length)]),
    skin: new THREE.Color(SKIN[Math.floor(h(9) * SKIN.length)]),
    hair: new THREE.Color(HAIR[Math.floor(h(10) * HAIR.length)]),
    hat: new THREE.Color(style === 'scarf' ? COATS[Math.floor(h(11) * COATS.length)] : HATS[Math.floor(h(11) * HATS.length)]),
  };
}

export class FolkArt {
  /** Room for `n` figures, added to `scene`. */
  constructor(scene, n) {
    const P = pieces(), mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
    const ink = outlineMaterial(0.02, 0x1a1420);
    this.meshes = {};
    for (const [name, parts] of Object.entries(P)) {
      const limbs = name === 'arm' || name === 'hand' || name === 'leg', cap = limbs ? n * 2 : n;
      const geo = mergeParts(parts);
      const m = new THREE.InstancedMesh(geo, mat, cap);
      if (name !== 'pack') { const c = new THREE.Color(); for (let i = 0; i < cap; i++) m.setColorAt(i, c); }
      const o = new THREE.InstancedMesh(geo, ink, cap);
      o.instanceMatrix = m.instanceMatrix;
      for (const x of [m, o]) { x.frustumCulled = false; x.count = 0; scene.add(x); }
      this.meshes[name] = { m, o, k: 0 };
    }
    this._r = new THREE.Matrix4(); this._l = new THREE.Matrix4(); this._w = new THREE.Matrix4();
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }

  begin() { for (const M of Object.values(this.meshes)) M.k = 0; }
  end() {
    for (const M of Object.values(this.meshes)) {
      M.m.count = M.o.count = M.k;
      M.m.instanceMatrix.needsUpdate = true;
      if (M.m.instanceColor) M.m.instanceColor.needsUpdate = true;
    }
  }
  clear() { this.begin(); this.end(); }

  put(name, matrix, color) {
    const M = this.meshes[name];
    M.m.setMatrixAt(M.k, matrix);
    if (color) M.m.setColorAt(M.k, color);
    M.k++;
  }

  /** A limb hung from its joint at (x, y), swung forward by `ax` and out to its side by `az`. */
  limb(name, x, y, ax, az, color) {
    this._l.makeRotationFromEuler(this._e.set(ax, 0, az)).setPosition(x, y, 0);
    this.put(name, this._w.multiplyMatrices(this._r, this._l), color);
  }

  /**
   * One figure at (x, y, z), facing `yaw`. `L`: its look (lookOf); `scale` on top of its size
   * (shrinking as it steps aboard); `walk`: its stride's phase while walking, or null standing;
   * `wave`: 0..1 how far its arm is up waving; `time` for the wave and the sway.
   */
  draw(L, x, y, z, yaw, scale, walk, wave, time, i) {
    const s = L.size * scale;
    if (s < 0.01) return;
    const step = walk == null ? 0 : Math.sin(walk), bob = walk == null ? 0 : Math.abs(Math.cos(walk)) * 0.05 * s;
    const sway = walk == null ? Math.sin(time * 1.3 + i * 1.7) * 0.03 : step * 0.04;
    this._q.setFromEuler(this._e.set(0, yaw, sway));
    this._r.compose(this._v.set(x, y + bob, z), this._q, this._s.set(s, s, s));
    this.put('body', this._r, L.coat);
    this.put('skin', this._r, L.skin);
    if (L.dress) this.put('dress', this._r, L.coat);
    if (L.pack) this.put('pack', this._r);
    if (L.style === 'hat') { this.put('short', this._r, L.hair); this.put('hat', this._r, L.hat); }
    else if (L.style === 'scarf') this.put('scarf', this._r, L.hat);
    else this.put(L.style, this._r, L.hair);
    const swing = L.dress ? 0.3 : 0.45;
    for (const side of [1, -1]) {
      this.limb('leg', side * HIP_X, HIP, step * swing * side, side * 0.03, L.legs);
      // the right arm waves: up and out, swaying side to side over the head
      const up = side < 0 ? wave : 0, wag = Math.sin(time * 9 + i) * 0.35;
      const ax = -step * 0.4 * side * (1 - up) + (walk == null ? Math.sin(time * 1.1 + i) * 0.04 : 0);
      const az = side * (0.12 + up * (2.45 + wag));
      this.limb('arm', side * SHOULDER_X, SHOULDER, ax, az, L.coat);
      this.limb('hand', side * SHOULDER_X, SHOULDER, ax, az, L.skin);
    }
  }
}
