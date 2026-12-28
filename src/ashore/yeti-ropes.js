// The whaler's ropes on the Yeti's plateau (Phase 20.3): the six stakes, each
// a split post with an iron band driven into a heap of snow; the knot lashed
// round its foot; and the rope from his shoulders down to it, taut with a little
// sag and humming when he tugs. Untied, the rope whips back across the snow to
// him, its end flying, and lies slack in loops. yeti-layout.js says where they
// are and how high (the walls you hop are the rules', yeti-rules.js); this
// draws them.
//
// stakeParts(T)          the stakes and their heaps, to merge with the plateau's still things
// buildRopes(T, groundAt) → { group, update(dt, t, knots, tug, snap), dispose() }
//   knots  [{ untied, done }] (the fight's, F.knots); done/YETI.untie is how far
//          a knot is worked loose
//   tug    0 → 1, how hard he is pulling on them (the ropes shiver)
//   snap   true: a rope just untied lies slack at once, with no whip (debug.js, the gallery)
import * as THREE from 'three';
import { part, jitter, thinOutline } from '../props.js';
import { toonMaterial, toonGradient } from '../toon.js';
import { YETI } from '../config.js';
import { clamp } from '../util.js';
import { dress } from '../dress.js';

const C = { rope: '#b08d5c', rope2: '#8a6b42', stake: '#6e4a2b', stake2: '#4e3420', iron: '#4a5058', snow: '#f4f8ff', shade: '#cfdcec' };
const N = 22, RAD = 6;          // points along a rope, and round it
const WHIP = 0.75;              // s for a rope to whip back
const SAG = 0.09;               // m a taut rope sags in its middle
const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/** The stakes: split posts with an iron band and a battered top, each in a small heap of snow. */
export function stakeParts(T) {
  const P = [], y0 = T.c.y;
  T.stakes.forEach((s, i) => {
    const h = s.h + 0.25;
    P.push(part(jitter(new THREE.CylinderGeometry(s.r * 0.95, s.r * 1.15, h, 6, 2), 0.025, 80 + i), C.stake, { x: s.x, y: y0 + h / 2 - 0.2, z: s.z, ry: i, c2: C.stake2, split: 0.5 }));
    P.push(part(new THREE.CylinderGeometry(s.r * 0.8, s.r * 0.95, 0.06, 6), C.stake2, { x: s.x, y: y0 + h - 0.17, z: s.z, ry: i }));
    P.push(part(new THREE.CylinderGeometry(s.r * 1.08, s.r * 1.08, 0.07, 8), C.iron, { x: s.x, y: y0 + s.h - 0.16, z: s.z }));
    P.push(part(new THREE.SphereGeometry(s.r * 3, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.snow, { x: s.x, y: y0 - 0.05, z: s.z, sy: 0.35, c2: C.shade, split: 0.3 }));
  });
  return P;
}

/** A rope as a tube through N points, its vertices rewritten whenever its points move. */
class Tube {
  constructor(mat, r, axis) {
    this.r = r;
    this.pts = Array.from({ length: N }, () => new THREE.Vector3());
    const g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * RAD * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * RAD * 3), 3));
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD;
      idx.push(a, b, c, b, d, c);
    }
    g.setIndex(idx);
    dress([g], 'rope', axis);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.ink = new THREE.Mesh(g, thinOutline);
    this.ink.frustumCulled = false;
  }
  /** Rewrite the tube round this.pts. */
  build() {
    const P = this.geo.attributes.position.array, Nm = this.geo.attributes.normal.array, t = _t, n = _n, b = _b;
    // a frame carried along the rope, so the tube doesn't twist
    n.set(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const p = this.pts[i];
      t.subVectors(this.pts[Math.min(N - 1, i + 1)], this.pts[Math.max(0, i - 1)]).normalize();
      b.crossVectors(t, n);
      if (b.lengthSq() < 1e-6) b.set(1, 0, 0).cross(t);
      b.normalize();
      n.crossVectors(b, t).normalize();
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), k = (i * RAD + j) * 3;
        const nx = n.x * cs + b.x * sn, ny = n.y * cs + b.y * sn, nz = n.z * cs + b.z * sn;
        P[k] = p.x + nx * this.r; P[k + 1] = p.y + ny * this.r; P[k + 2] = p.z + nz * this.r;
        Nm[k] = nx; Nm[k + 1] = ny; Nm[k + 2] = nz;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}
const _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3();

/** The ropes and their knots on plateau T. */
export function buildRopes(T, groundAt) {
  const group = new THREE.Group();
  group.name = 'yeti:ropes';
  const grad = toonGradient(), mat = toonMaterial({ color: C.rope, gradientMap: grad }), dark = toonMaterial({ color: C.rope2, gradientMap: grad });
  const own = [mat, dark];
  // the lashing round a stake's foot, and the knot itself: a lump with a loop and a tail
  const lashGeo = new THREE.TorusGeometry(YETI.stakes.r + 0.05, 0.045, 5, 12).rotateX(Math.PI / 2);
  const lumpGeo = jitter(new THREE.IcosahedronGeometry(0.11, 1), 0.03, 91), loopGeo = new THREE.TorusGeometry(0.1, 0.035, 5, 10), tailGeo = new THREE.CylinderGeometry(0.035, 0.02, 0.3, 5);
  own.push(...dress([lashGeo, lumpGeo, loopGeo, tailGeo], 'rope'));
  const ropes = T.ropes.map((r, i) => {
    const s = Math.sin(T.turn + r.a), c = Math.cos(T.turn + r.a), stake = T.stakes[i];
    const tube = new Tube(mat, YETI.stakes.thick / 2 + 0.012, Math.abs(s) > Math.abs(c) ? 0 : 2);
    const knot = new THREE.Group(), lump = new THREE.Mesh(lumpGeo, dark), loop = new THREE.Mesh(loopGeo, mat), tail = new THREE.Mesh(tailGeo, mat), lash = new THREE.Mesh(lashGeo, mat);
    // (the knot sits on the inner side of the stake, where the rope comes in)
    knot.position.set(r.to.x, r.to.y, r.to.z);
    knot.rotation.y = T.turn + r.a;
    lump.position.set(0, 0, 0);
    loop.position.set(0.1, 0.05, -0.04); loop.rotation.set(0.4, 0.6, 0);
    tail.position.set(-0.08, -0.1, -0.06); tail.rotation.set(0.5, 0, 0.9);
    lash.position.set(stake.x, r.to.y, stake.z);
    knot.add(lump, loop, tail);
    for (const m of [lump, loop, tail, lash]) m.castShadow = true;
    group.add(tube.mesh, tube.ink, knot, lash);
    own.push(tube.geo);
    // the rope taut: from his shoulder to the knot, sagging a little in the middle
    const taut = (k, out, shiver = 0, t = 0) => {
      out.lerpVectors(r.from, r.to, k);
      out.y -= SAG * 4 * k * (1 - k) + Math.sin(k * Math.PI) * shiver * Math.sin(t * 38 + i * 1.7) * 0.05;
      return out;
    };
    // the rope slack: down his side onto the snow, then out over it in lazy loops, its end a few metres out
    const R0 = T.yeti.r + 0.1, R1 = T.yeti.r + 3.6 + (i % 3) * 0.4;
    const slack = (k, out) => {
      if (k < 0.18) {
        const u = k / 0.18, d = r.r0 + (R0 - r.r0) * u, y = T.c.y + r.h0 + (0.05 - r.h0) * ease(u);
        return out.set(T.c.x + s * d, y, T.c.z + c * d);
      }
      const u = (k - 0.18) / 0.82, d = R0 + (R1 - R0) * u, w = Math.sin(u * Math.PI * 2.6 + i) * 0.45 * Math.min(1, u * 3);
      out.set(T.c.x + s * d + c * w, 0, T.c.z + c * d - s * w);
      out.y = groundAt(out.x, out.z) + 0.05;
      return out;
    };
    return { r, tube, knot, lump, loop, tail, lash, taut, slack, was: false, whip: -1 };
  });

  const update = (dt, t, knots, tug = 0, snap = false) => {
    ropes.forEach((R, i) => {
      const k = knots[i], untied = !!k?.untied;
      if (untied && !R.was) R.whip = snap ? WHIP : 0;
      if (!untied) R.whip = -1;
      R.was = untied;
      if (R.whip >= 0 && R.whip < WHIP) R.whip += dt;
      const w = R.whip < 0 ? 0 : R.whip / WHIP;
      // the knot worked loose: it wriggles and swells the further along it is
      const done = untied ? 1 : clamp((k?.done || 0) / YETI.untie, 0, 1), work = k?.done > 0 && !untied ? Math.sin(t * 17) * 0.25 * (0.3 + done) : 0;
      R.lash.visible = !untied;
      R.lump.scale.setScalar(1 + done * 0.5);
      R.lump.rotation.set(work, work * 0.7, 0);
      R.loop.scale.setScalar(1 + done * 1.2);
      R.loop.rotation.z = done * 1.1 + work;
      R.tail.rotation.z = 0.9 + done * 0.8 - work;
      for (let j = 0; j < N; j++) {
        const u = j / (N - 1), p = R.tube.pts[j];
        if (!untied) { R.taut(u, p, tug, t); continue; }
        if (w >= 1) { R.slack(u, p); continue; }
        // whipping back: the far end goes first, flung up in an arc, a wave running down the rope
        const e = ease(w * 1.5 - (1 - u) * 0.5);
        R.taut(u, _v);
        R.slack(u, p);
        p.lerpVectors(_v, p, e);
        p.y += Math.sin(Math.PI * e) * 1.8 * u;
        const side = Math.sin(u * 8 - w * 16) * 0.9 * Math.sin(Math.PI * e) * u;
        p.x += Math.cos(T.turn + R.r.a) * side; p.z -= Math.sin(T.turn + R.r.a) * side;
      }
      R.tube.build();
      // the knot goes with the rope's end once it's untied
      const end = R.tube.pts[N - 1];
      R.knot.position.copy(untied ? end : R.r.to);
    });
  };
  update(0, 0, T.knots.map(() => ({ untied: false, done: 0 })));
  return {
    group, update,
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
    },
  };
}
