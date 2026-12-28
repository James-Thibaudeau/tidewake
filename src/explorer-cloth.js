// The explorer's clothes that bend on their own, on the CPU: a few hundred points
// each, and only when what bends them has moved.
// `HemCloth` is what hangs below the hips (a skirt, a coat's tails, an apron, a
// parka's hem): the cloth in front of a thigh rides up with it and the cloth behind
// is pushed back by it, so a leg never swings through a hem. The shapes are the
// `hem` parts of outfits.js.
// `TailCloth` is a scarf's tail: one length of cloth in a curve, with no joint in it.
import * as THREE from 'three';
import { ownOutline } from './toon.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HIP = -0.01;          // the hip joints' height in the torso's space
const MOST = 1.9;           // no further than this (radians), however high the knee
const _d = new THREE.Vector3(), _q = new THREE.Quaternion();

export class HemCloth {
  /** `geo` is the cloth as drawn and `ink` the shape its outline is drawn from (often the same), both in torso space. */
  constructor(geo, ink) {
    this.outline = ownOutline(ink);
    this.sets = [this.keep(geo, geo.attributes.normal), this.keep(this.outline, this.outline.attributes.outlineNormal)];
    this.last = [0, 0, 0, 0];
    this.now = [0, 0, 0, 0];
  }

  keep(geo, dir) {
    const pos = geo.attributes.position, n = pos.count, w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      w[i * 4] = sstep(0.03, -0.07, y);          // how much of the leg's turn it takes
      w[i * 4 + 1] = sstep(-0.09, 0.0, x);       // how far it is the left leg's...
      w[i * 4 + 2] = sstep(0.09, 0.0, x);        // ...and the right's: both, in the middle
      w[i * 4 + 3] = sstep(-0.05, 0.05, z);      // in front of the legs (1) or behind (0)
    }
    return { pos, dir, w, rest: pos.array.slice(), turned: dir.array.slice() };
  }

  /** After the legs are posed. */
  update(ex) {
    const A = this.now;
    _q.copy(ex.torso.quaternion).invert();
    let k = 0, moved = false;
    for (const L of [ex.legs.left, ex.legs.right]) {
      _d.set(0, -1, 0).applyQuaternion(L.hip.quaternion).applyQuaternion(_q);
      A[k++] = Math.max(-MOST, Math.min(MOST, Math.atan2(_d.z, Math.max(-_d.y, Math.abs(_d.z) * 0.35))));
      A[k++] = Math.max(0, _d.x * L.side);       // out to the side
    }
    for (let i = 0; i < 4; i++) if (Math.abs(A[i] - this.last[i]) > 0.004) moved = true;
    if (!moved) return;
    for (let i = 0; i < 4; i++) this.last[i] = A[i];
    for (const S of this.sets) this.bend(S, A);
  }

  bend({ pos, dir, w, rest, turned }, [lt, lo, rt, ro]) {
    const P = pos.array, N = dir.array;
    for (let i = 0, j = 0, m = 0; j < P.length; i += 4, j += 3) {
      const a = w[i], l = w[i + 1], r = w[i + 2], f = w[i + 3];
      // in front it goes with whichever knee is further forward, behind with whichever is further back
      const fore = Math.max(0, l * lt, r * rt), aft = Math.min(0, l * lt, r * rt);
      m = a * (fore * f + aft * (1 - f));
      const c = Math.cos(m), s = Math.sin(m), y = rest[j + 1] - HIP, z = rest[j + 2];
      P[j] = rest[j] + a * -y * (l > r ? lo : -ro) * Math.min(1, Math.abs(l - r));
      P[j + 1] = HIP + y * c + z * s;
      P[j + 2] = z * c - y * s;
      const ny = turned[j + 1], nz = turned[j + 2];
      N[j + 1] = ny * c + nz * s;
      N[j + 2] = nz * c - ny * s;
    }
    pos.needsUpdate = true;
    dir.needsUpdate = true;
  }
}

export class TailCloth {
  /** `geo` is the tail as drawn and `ink` the shape its outline is drawn from, both lying straight along +z from the knot; `len` is how much of it curves (a fringe past that goes straight on). */
  constructor(geo, ink, len) {
    this.outline = ownOutline(ink);
    this.len = len;
    this.x = this.y = 0;             // how far its end is turned from its start, about x and about y (radians)
    this.drawn = [0, 0];             // ...as the points stand now
    this.sets = [this.keep(geo, geo.attributes.normal), this.keep(this.outline, this.outline.attributes.outlineNormal)];
  }

  // Its points come in rows, so what a row needs is worked out once: `row` is which one a point is in.
  keep(geo, dir) {
    const pos = geo.attributes.position, zs = new Map(), row = new Uint16Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      if (!zs.has(z)) zs.set(z, zs.size);
      row[i] = zs.get(z);
    }
    return { pos, dir, row, zs: [...zs.keys()], at: new Float32Array(zs.size * 4), rest: pos.array.slice(), turned: dir.array.slice() };
  }

  /** Turn its end by `x` and `y` from its start, the turn spread evenly along it. */
  turn(x, y) { this.x = x; this.y = y; }

  /** How the curve stands `z` along it: how far on, how far to the side it turns to, and the cosine and sine of its turn there. */
  curve(z, out, i) {
    const k = Math.hypot(this.x, this.y), on = Math.min(z, this.len), past = z - on, a = k * on / this.len, c = Math.cos(a), s = Math.sin(a), r = this.len / k;
    out[i] = (k > 1e-4 ? r * s : on) + past * c;
    out[i + 1] = (k > 1e-4 ? r * (1 - c) : 0) + past * s;
    out[i + 2] = c;
    out[i + 3] = s;
  }

  /** The middle of the cloth `u` (0-1) of the way along it. */
  point(u, out) {
    const k = Math.hypot(this.x, this.y) || 1, q = this.now ||= new Float32Array(4);
    this.curve(u * this.len, q, 0);
    return out.set(this.y / k * q[1], -this.x / k * q[1], q[0]);
  }

  /** Move the points to the curve as it is now. */
  bend() {
    const { x, y, drawn } = this;
    if (Math.abs(x - drawn[0]) < 0.002 && Math.abs(y - drawn[1]) < 0.002) return;
    drawn[0] = x; drawn[1] = y;
    // It turns about the axis (ax, ay) across it, towards the side (ay, -ax).
    const k = Math.hypot(x, y), ax = k > 1e-4 ? x / k : 1, ay = k > 1e-4 ? y / k : 0;
    for (const { pos, dir, row, zs, at, rest, turned } of this.sets) {
      const P = pos.array, N = dir.array;
      for (let r = 0; r < zs.length; r++) this.curve(zs[r], at, r * 4);
      for (let i = 0, j = 0; j < P.length; i++, j += 3) {
        const q = row[i] * 4, on = at[q], off = at[q + 1], c = at[q + 2], s = at[q + 3];
        const px = rest[j], py = rest[j + 1], nx = turned[j], ny = turned[j + 1], nz = turned[j + 2];
        const pa = px * ax + py * ay, ps = px * ay - py * ax, na = nx * ax + ny * ay, ns = nx * ay - ny * ax;
        const side = ps * c + off, face = ns * c + nz * s;
        P[j] = ax * pa + ay * side;
        P[j + 1] = ay * pa - ax * side;
        P[j + 2] = on - ps * s;
        N[j] = ax * na + ay * face;
        N[j + 1] = ay * na - ax * face;
        N[j + 2] = nz * c - ns * s;
      }
      pos.needsUpdate = true;
      dir.needsUpdate = true;
    }
  }
}
