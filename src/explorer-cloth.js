// What hangs below the explorer's hips (a skirt, a coat's tails, an apron, a
// parka's hem) and how it moves: the cloth in front of a thigh rides up with it and
// the cloth behind is pushed back by it, so a leg never swings through a hem. It
// is bent by the thighs' own angles each frame, on the CPU: a few hundred points,
// and only when a leg has moved. The shapes are the `hem` parts of outfits.js.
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
