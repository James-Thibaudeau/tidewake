// How jumps and landings feel ashore, besides the sound (ashore.js plays that):
// a puff of dust at the feet on take-off and on landing, a little sand kicked
// up on a sharp turn at a run, a landing squash on every landing (not only hard
// ones), and a short buzz on a phone after a hard fall. Tuning is ASHORE.feel.
//
// The dust is one instanced mesh of small cel-shaded puffs, tinted by what you
// stood on (ctl.groundTag), that spread, rise a little and shrink to nothing.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from '../toon.js';
import { part, merge } from '../props.js';
import { ASHORE } from '../config.js';
import { clamp, lerp, mulberry32 } from '../util.js';

const MAX = 40;
// what a puff looks like on each surface (shapes.js's tags; 'water' is wading),
// paler than the ground itself so that it reads against it
const TINT = {
  sand: '#f6ecd0', grass: '#eef0d6', leaf: '#d3dba8', stone: '#ebe7df', paving: '#f1ede4', wood: '#e6d6b6',
  snow: '#fbfcfe', ice: '#eef7fc', water: '#f4fafc',
};
const PLAIN = '#ece6da';
export const SURFACES = Object.keys(TINT);

/** A small lumpy puff, white on top and grey underneath (tinted per puff). */
function dustGeometry() {
  const lumps = [[0, 0, 0, 1], [0.8, -0.1, 0.25, 0.68], [-0.7, -0.08, -0.3, 0.72], [0.1, 0.45, -0.1, 0.6]];
  return merge(lumps.map(([x, y, z, r]) => part(new THREE.IcosahedronGeometry(r, 1), '#ffffff', { x, y, z, sy: 0.8, c2: '#bdb7b2', split: 0.4, soft: 0.14 })));
}

/** Buzz a touch device for `ms` ms; nothing where it can't (desktops, iOS Safari). */
function buzz(ms) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(Math.round(ms));
  } catch { /* not allowed here: no buzz */ }
}

export class Feel {
  constructor(seed = 7) {
    this.geo = dustGeometry();
    this.mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.count = 0;
    this.mesh.setColorAt(0, new THREE.Color(PLAIN)); // makes instanceColor
    this.rng = mulberry32(seed);
    this.puffs = [];
    this.turnT = 0;
    this.lastSpeed = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(); this._c = new THREE.Color(); this._up = new THREE.Vector3(0, 1, 0);
  }

  /**
   * Kick up `n` puffs at (x, y, z) on ground tagged `tag`. power 0..1 makes them
   * bigger and faster; `dir` ({ x, z }, any length) throws them that way more
   * than round about; `sand` throws grains up that fall back instead of drifting.
   */
  kick(x, y, z, tag, { n = 5, power = 0.5, dir = null, sand = false } = {}) {
    const r = this.rng, col = TINT[tag] || PLAIN;
    let dx = 0, dz = 0;
    if (dir) { const l = Math.hypot(dir.x, dir.z); if (l > 1e-3) { dx = dir.x / l; dz = dir.z / l; } }
    for (let i = 0; i < n; i++) {
      if (this.puffs.length >= MAX) this.puffs.shift();
      // round about, evenly spaced with a little wobble, or fanned out along dir
      let a = ((i + r() * 0.6) / n) * Math.PI * 2;
      if (dir) a = Math.atan2(dx, dz) + (r() - 0.5) * 1.4;
      const sp = (sand ? 2.2 : 1.3) * (0.7 + 0.6 * r()) * (0.7 + 0.8 * power);
      const out = dir && !sand ? 0.3 : 0.15;
      this.puffs.push({
        x: x + Math.sin(a) * out, y: y + 0.06, z: z + Math.cos(a) * out,
        vx: Math.sin(a) * sp, vy: sand ? 1.4 + 1.2 * r() : 0.25 + 0.5 * r() + 0.4 * power, vz: Math.cos(a) * sp,
        age: 0, life: (sand ? 0.4 : 0.5) + 0.25 * r() + 0.2 * power,
        size: (sand ? 0.1 : 0.17) * (0.75 + 0.5 * r()) * (0.8 + 0.7 * power),
        g: sand ? 9 : -0.6, spin: r() * 6.3, col,
      });
    }
  }

  /** A small puff where you leave the ground, thrown back from the way you go (vx, vz). */
  takeOff(x, y, z, tag, vx = 0, vz = 0) {
    this.kick(x, y, z, tag, { n: 4, power: 0.15, dir: Math.hypot(vx, vz) > 1 ? { x: -vx, z: -vz } : null });
  }

  /** A ring of dust round a landing at `speed` m/s (none below ASHORE.feel.dust). */
  landing(x, y, z, tag, speed) {
    const F = ASHORE.feel, k = clamp((speed - F.dust) / 15, 0, 1);
    if (speed > F.dust) this.kick(x, y, z, tag, { n: 5 + Math.round(4 * k), power: k });
  }

  /** Feet digging in on a sharp turn: a little thrown up the way you were going (vx, vz). */
  skid(x, y, z, tag, vx, vz) {
    this.kick(x, y, z, tag, { n: 3, power: 0.4, dir: { x: vx, z: vz }, sand: true });
  }

  /**
   * Once a frame, after the controller has stepped. ev: its events; at: where the
   * explorer is drawn; wasGrounded: on the ground before this step; wish: the
   * stick in the world; groundY: the last ground stood on; touch: a touch screen.
   */
  update(dt, { ev = {}, ctl, explorer, wasGrounded = false, wish = null, riding = false, groundY = 0, touch = false } = {}) {
    const F = ASHORE.feel;
    if (ctl && !riding) {
      const p = ctl.pos, v = ctl.vel, tag = ctl.groundTag, hs = Math.hypot(v.x, v.z);
      // off the ground: a puff where you left it
      if (ev.jumped && wasGrounded) this.takeOff(p.x, groundY, p.z, tag, v.x, v.z);
      if (ev.landed) {
        // every landing sinks the explorer a little; a hard one more (and a phone buzzes)
        explorer?.land(clamp(ev.landed / 18, F.squash, 1));
        this.landing(p.x, p.y, p.z, tag, ev.landed);
        if (touch && ev.landed > F.buzz) buzz(lerp(F.buzzMs[0], F.buzzMs[1], clamp((ev.landed - F.buzz) / 12, 0, 1)));
      }
      // a sharp turn at a run: the feet dig in and throw a little up the way you were going
      // (at the speed before this step: a reversal brakes hard from its first step)
      this.turnT -= dt;
      const wl = wish ? Math.hypot(wish.x, wish.z) : 0;
      if (ctl.grounded && !ev.landed && this.turnT <= 0 && wl > 0.5 && hs > 0.5 && Math.max(hs, this.lastSpeed) > F.turn * ASHORE.run
        && tag !== 'ice' && tag !== 'water' && (wish.x * v.x + wish.z * v.z) / (wl * hs) < F.turnCos) {
        this.skid(p.x, p.y, p.z, tag, v.x, v.z);
        this.turnT = F.turnGap;
      }
      this.lastSpeed = hs;
    } else this.lastSpeed = 0;
    this.step(dt);
  }

  /** Move the puffs on and write them into the mesh. */
  step(dt) {
    const m = this.mesh, live = [];
    for (const d of this.puffs) {
      d.age += dt;
      if (d.age >= d.life) continue;
      const drag = Math.exp(-(d.g > 0 ? 1.5 : 4.5) * dt);
      d.vx *= drag; d.vz *= drag;
      d.vy = d.g > 0 ? d.vy - d.g * dt : d.vy * Math.exp(-3 * dt) - d.g * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      live.push(d);
    }
    this.puffs = live;
    let n = 0;
    for (const d of live) {
      const k = d.age / d.life;
      // swells quickly, then shrinks away to nothing
      const s = d.size * (0.45 + 0.55 * Math.min(1, k * 5)) * (1 + 0.9 * k) * (1 - k * k);
      this._q.setFromAxisAngle(this._up, d.spin + k);
      m.setMatrixAt(n, this._m.compose(this._v.set(d.x, d.y, d.z), this._q, this._s.set(s, s * 0.85, s)));
      m.setColorAt(n, this._c.set(d.col));
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  clear() { this.puffs = []; this.step(0); }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.geo.dispose();
    this.mat.dispose();
  }
}
