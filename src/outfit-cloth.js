// The surface the clothes make, and cloth that lies on it. The body is a barrel
// (a radius at each height and angle, `R(y, a)`) narrowed into a figure by one
// smooth field (`bodyAt`). A `Cloth` is such a surface as it is worn, after the
// narrowing: it knows where its points are and which way they face, so whatever
// is laid on it (a garment, a strap, a patch, a cord, a pendant) stands the same
// distance off it everywhere, and its edges are cut where they are drawn.
//
// Nothing on the clothes is placed by a number: ask the surface.
import * as THREE from 'three';
import { part, group, flat, thin, sph, PI, TAU } from './outfit-kit.js';

// ------------------------------------------------------------- body shape
//   [torso height, width factor, depth factor]: hips, a waist, a chest that is
//   wider than it is deep, and shoulders
const BODY = [
  [-0.3, 0.8, 0.64], [-0.04, 0.74, 0.58], [0.07, 0.72, 0.56], [0.18, 0.65, 0.5],
  [0.3, 0.76, 0.56], [0.42, 0.87, 0.61], [0.5, 0.9, 0.6], [0.58, 0.86, 0.66], [0.66, 0.8, 0.8],
];
const _bk = { kx: 1, kz: 1 };
function bodyAt(y) {
  let i = 1;
  while (i < BODY.length - 1 && y > BODY[i][0]) i++;
  const a = BODY[i - 1], b = BODY[i];
  const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), e = t * t * (3 - 2 * t);
  _bk.kx = a[1] + (b[1] - a[1]) * e;
  _bk.kz = a[2] + (b[2] - a[2]) * e;
  return _bk;
}
/** Depth factor of the body field at torso height `y` (for things placed behind the back). */
export const bodyDepth = (y) => bodyAt(y).kz;
/** Width factor of the body field at torso height `y` (for things hung at the side). */
export const bodyWidth = (y) => bodyAt(y).kx;

/** Mark a torso part as rigid: it is where it belongs on the figure already, and isn't narrowed again. */
export const rigid = (g) => { g.userData.rigid = true; return g; };

/** Narrow a torso-space part made round the barrel into the body's shape, in place. */
export function shapeBody(geo) {
  if (geo.userData.rigid) return geo;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const { kx, kz } = bodyAt(pos.getY(i));
    pos.setX(i, pos.getX(i) * kx);
    pos.setZ(i, pos.getZ(i) * kz);
    if (nor) {
      const nx = nor.getX(i) / kx, ny = nor.getY(i), nz = nor.getZ(i) / kz, l = Math.hypot(nx, ny, nz) || 1;
      nor.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  return geo;
}

// ---------------------------------------------------------------- garments
/**
 * Every garment's outline, the one place it is written down: its body from `hem` (radius `r1`) up to
 * `top` (`r0`), then a dome `up` high over the shoulders to the neck; `open`, half the angle left open
 * down the front; `flare`, [height, radius] where its skirts end below the hem.
 */
export const SHAPE = {
  shirt: { hem: 0.13, r1: 0.235, top: 0.5, r0: 0.205, up: 0.113 },
  vest: { hem: 0.135, r1: 0.256, top: 0.465, r0: 0.229, up: 0.16, open: 0.5 },
  coat: { hem: -0.01, r1: 0.268, top: 0.49, r0: 0.233, up: 0.138, open: 0.45, flare: [-0.25, 0.335] },
  poncho: { hem: 0.1, r1: 0.35, top: 0.52, r0: 0.218, up: 0.107 },
  jumper: { hem: 0.068, r1: 0.246, top: 0.51, r0: 0.215, up: 0.118 },
  parka: { hem: -0.15, r1: 0.292, top: 0.5, r0: 0.248, up: 0.13 },
  smock: { hem: -0.09, r1: 0.294, top: 0.5, r0: 0.236, up: 0.118 },
  quilted: { hem: -0.1, r1: 0.292, top: 0.5, r0: 0.244, up: 0.122 },
};
/** A garment's radius at torso height `y`. */
export function radiusOf(S, y) {
  if (y > S.top) return S.r0 * Math.sqrt(Math.max(0, 1 - ((y - S.top) / S.up) ** 2));
  if (S.flare && y < S.hem) return S.r1 + (S.flare[1] - S.r1) * (S.hem - y) / (S.hem - S.flare[0]);
  return S.r0 + (S.r1 - S.r0) * (S.top - y) / (S.top - S.hem);
}

// ----------------------------------------------------------------- a tail
/**
 * A scarf's tail, `len` long and all one piece: straight along +z from the knot, `w0` wide there and `w1` at its end.
 * `bands`, [from, to, colour] in order, are knitted into it rather than laid on it. It has rows enough to curve
 * (TailCloth in explorer-cloth.js), and its two faces are a little rounded, so that light goes over it as over cloth.
 */
export function tailStrip(len, w0, w1, th, base, bands) {
  const runs = [], parts = [];
  let z = 0;
  for (const [a, b, col] of bands) { if (a > z) runs.push([z, a, base]); runs.push([a, b, col]); z = b; }
  if (z < len) runs.push([z, len, base]);
  const ACROSS = 4, ring = [];   // round it: [across -1 to 1, thickness -1 to 1, normal x, normal y]
  for (const f of [1, -1]) {
    const face = [];
    for (let i = 0; i <= ACROSS; i++) { const u = (1 - 2 * i / ACROSS) * f, l = Math.hypot(0.42 * u, 1); face.push([u, f * (1 - 0.3 * u * u), 0.42 * u / l, f / l]); }
    ring.push(face, [[-f, f * 0.7, -f, 0], [-f, -f * 0.7, -f, 0]]);
  }
  for (const [from, to, col] of runs) {
    const pos = [], nor = [], idx = [], n = Math.max(1, Math.ceil((to - from) / 0.022));
    const add = ([u, v, nx, ny], at, nz) => { pos.push(u * (w0 + (w1 - w0) * at / len) / 2, v * th / 2, at); nor.push(nz ? 0 : nx, nz ? 0 : ny, nz); return pos.length / 3 - 1; };
    for (const side of ring) {
      const k = pos.length / 3, m = side.length;
      for (let r = 0; r <= n; r++) for (const q of side) add(q, from + (to - from) * r / n, 0);
      for (let r = 0; r < n; r++) for (let i = 0; i < m - 1; i++) { const a = k + r * m + i, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    for (const [at, nz] of [[0, -1], [len, 1]]) {
      if (at < from || at > to) continue;
      const rim = [...ring[0], ...ring[2]].map((q) => add(q, at, nz));
      for (let i = 1; i < rim.length - 1; i++) idx.push(rim[0], rim[nz > 0 ? i : i + 1], rim[nz > 0 ? i + 1 : i]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    parts.push(part(g, col));
  }
  return parts;
}

// ------------------------------------------------------------- the surface
/** The highest most surfaces are asked about, where the clothes meet the neck: above it the domes close. */
export const NECK_TOP = 0.606;
/** The same for one garment by itself: where it has closed in to the neck (0.05 round), with no hole left beside it. */
const neckTop = (S) => S.top + S.up * Math.sqrt(1 - (0.066 / S.r0) ** 2);
/** Where what hangs below the hips begins: above it cloth keeps to the torso, below it it moves with the legs (explorer-cloth.js). */
export const HEM_Y = 0.03;
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3();
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A smooth line through [angle, height] points, a step about every 0.1 rad or 3 cm. */
export function smooth(pts) {
  const C = new THREE.CatmullRomCurve3(pts.map(([a, y]) => new THREE.Vector3(a * 0.2, y, 0)), false, 'centripetal');
  const n = Math.max(2, Math.ceil(C.getLength() / 0.02));
  return C.getSpacedPoints(n).map((v) => [v.x / 0.2, v.y]);
}
/** The same points with more between them, in straight lines. */
function divided(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, y] = pts[i], [b, z] = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(b - a) / 0.1, Math.abs(z - y) / 0.03)));
    for (let k = 0; k < n; k++) out.push([a + (b - a) * k / n, y + (z - y) * k / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export class Cloth {
  /** `R(y, a)`: the barrel's radius at a height and an angle (0 = front, toward +x). */
  constructor(R, top = NECK_TOP) { this.R = R; this.top = top; }

  /** The point `off` outside the surface at angle `a`, height `y`, on the figure. */
  point(a, y, off = 0, out = new THREE.Vector3()) {
    const h = Math.min(this.top, y), r = this.R(h, a), { kx, kz } = bodyAt(h);
    out.set(r * Math.sin(a) * kx, y, r * Math.cos(a) * kz);
    return off ? out.addScaledVector(this.normal(a, y, _u), off) : out;
  }

  /** Which way the surface faces there. */
  normal(a, y, out = new THREE.Vector3()) {
    y = Math.min(this.top, y);
    const h = 0.012, e = 0.05;
    _t.subVectors(this.point(a + e, y, 0, _p), this.point(a - e, y, 0, _q));
    out.subVectors(this.point(a, Math.min(this.top, y + h), 0, _p), this.point(a, y - h, 0, _q));
    return out.crossVectors(_t, out).normalize();
  }

  /** Where something solid sits, as a part's transform: `off` outside the surface, its z facing out from it. */
  seat(a, y, off = 0) {
    const n = this.normal(a, y), p = this.point(a, y, off);
    return { x: p.x, y: p.y, z: p.z, ry: Math.atan2(n.x, n.z), rx: -Math.asin(n.y), order: 'YXZ' };
  }

  /**
   * A piece of cloth cut to a shape: `at(u, v)` gives its [angle, height] for u and v 0..1. Its face stands
   * `off` outside the surface and it is `th` thick (as thick as it takes to reach into what it lies on,
   * unless told). `edges` says which sides are cut (`l` u = 0, `r` u = 1, `t` v = 0, `b` v = 1) and so have an
   * edge and a line; leave out one that joins another piece. `lining` is the colour of its inside, for cloth
   * that hangs free. `ink` is how wide its line is (1 the usual; 0 none), and `rim` along its cut edges.
   */
  sheet(col, at, { nu = 12, nv = 6, us = null, vs = null, off = 0.01, th = off + 0.007, edges = 'lrtb', lining = null, ink = 1, rim = ink } = {}) {
    us ||= Array.from({ length: nu + 1 }, (_, i) => i / nu);
    vs ||= Array.from({ length: nv + 1 }, (_, j) => j / nv);
    const w = us.length, h = vs.length, P = [], N = [];
    for (const v of vs) for (const u of us) {
      const [a, y] = at(u, v), n = this.normal(a, y);
      N.push(n);
      P.push(this.point(a, y).addScaledVector(n, off));
    }
    // (a shape drawn from right to left is wound the other way round)
    const m = Math.floor((h - 1) / 2) * w + Math.floor((w - 1) / 2);
    _t.subVectors(P[m + 1], P[m]).cross(_p.subVectors(P[m + w], P[m]));
    const turned = _t.dot(N[m]) > 0;
    const pos = [], nor = [], idx = [];
    const put = (p, n) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
    const quad = (a, b, c, d) => (turned ? idx.push(a, b, c, c, b, d) : idx.push(a, c, b, b, c, d));
    for (let i = 0; i < P.length; i++) put(P[i], N[i]);
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; quad(k, k + 1, k + w, k + w + 1); }
    const under = P.map((p, i) => p.clone().addScaledVector(N[i], -th));
    // the cut edges: down from the face to the underside, each facing away from the cloth
    const side = (list, inner) => {
      const row = list.map((k, i) => {
        const along = _t.subVectors(P[list[Math.min(i + 1, list.length - 1)]], P[list[Math.max(i - 1, 0)]]);
        const n = new THREE.Vector3().crossVectors(along, N[k]).normalize();
        if (n.dot(_q.subVectors(P[k], P[inner[i]])) < 0) n.negate();
        return [put(P[k], n), put(under[k], n), n];
      });
      for (let i = 0; i < row.length - 1; i++) {
        const [a, b, n] = row[i], [c, d] = row[i + 1];
        _p.fromArray(pos, c * 3).sub(_q.fromArray(pos, a * 3)).cross(_u.fromArray(pos, b * 3).sub(_q));
        if (_p.dot(n) > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, c, b, d);
      }
    };
    const cols = [...Array(w).keys()], rows = [...Array(h).keys()];
    if (edges.includes('t')) side(cols, cols.map((i) => i + w));
    if (edges.includes('b')) side(cols.map((i) => (h - 1) * w + i), cols.map((i) => (h - 2) * w + i));
    if (edges.includes('l')) side(rows.map((j) => j * w), rows.map((j) => j * w + 1));
    if (edges.includes('r')) side(rows.map((j) => j * w + w - 1), rows.map((j) => j * w + w - 2));
    const cut = (k) => { const i = k % w, j = Math.floor(k / w); return k >= P.length || (j === 0 && edges.includes('t')) || (j === h - 1 && edges.includes('b')) || (i === 0 && edges.includes('l')) || (i === w - 1 && edges.includes('r')); };
    const piece = (p, n, ix, c) => {
      let g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setIndex(ix);
      g = part(g, c);
      if (rim !== ink) g.setAttribute('aInk', new THREE.Float32BufferAttribute(ix.map((k) => (cut(k) ? rim : ink)), 1));
      return g;
    };
    const line = (g) => rigid(ink === 0 ? flat(g) : ink === 1 || rim !== ink ? g : thin(g, ink));
    const face = piece(pos, nor, idx, col);
    if (!lining) return line(face);
    // (its inside: the same shape seen from behind)
    const lp = [], ln = [], li = [];
    under.forEach((p, i) => { lp.push(p.x, p.y, p.z); ln.push(-N[i].x, -N[i].y, -N[i].z); });
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      if (turned) li.push(a, c, b, b, c, d); else li.push(a, b, c, c, b, d);
    }
    return line(group([face, piece(lp, ln, li, lining)], {}));
  }

  /** The surface itself, from height `y0` (the neck, unless told) down to `y1`, all the way round or from angle `a0` to `a1`: a garment, or a stripe round one. */
  shell(col, { y0 = this.top, y1, a0 = 0, a1 = TAU, ys = null, seg, rows, ...o } = {}) {
    seg ??= Math.max(1, Math.round((a1 - a0) / 0.21));
    rows ??= Math.max(1, Math.ceil((y0 - y1) / 0.035));
    const round = a1 - a0 > TAU - 1e-6, vs = ys && ys.map((y) => (y0 - y) / (y0 - y1));
    // (closer rows over the shoulders, where it curves most)
    const bend = !ys && y0 > 0.55 ? Array.from({ length: rows + 5 }, (_, i) => { const t = i / (rows + 4); return t * (0.45 + 0.55 * t); }) : null;
    return this.sheet(col, (u, v) => [a0 + (a1 - a0) * u, y0 + (y1 - y0) * v], { nu: seg, nv: rows, vs: vs || bend, off: 0, edges: round ? '' : 'lr', ...o });
  }

  /**
   * A flat band along a path of [angle, height] points: straps, seams, lapels. `w` wide, standing `th` proud,
   * and lying on the surface across its width as well as along it. `curve` rounds the path's corners.
   */
  band(col, pts, w, th, { curve = false, ...o } = {}) {
    const L = curve ? smooth(pts) : divided(pts), n = L.length, across = w > 0.05 ? 4 : 2;
    const C = L.map(([a, y]) => this.point(a, y)), rows = [];
    for (let i = 0; i < n; i++) {
      const along = new THREE.Vector3().subVectors(C[Math.min(i + 1, n - 1)], C[Math.max(i - 1, 0)]).normalize();
      const side = this.normal(L[i][0], L[i][1]).cross(along).normalize(), row = [];
      for (let k = 0; k <= across; k++) {
        const p = _p.copy(C[i]).addScaledVector(side, (k / across - 0.5) * w), { kx, kz } = bodyAt(Math.min(this.top, p.y));
        row.push([Math.atan2(p.x / kx, p.z / kz), p.y]);
      }
      rows.push(row);
    }
    return this.sheet(col, (u, v) => rows[Math.round(v * (n - 1))][Math.round(u * across)], { nu: across, nv: n - 1, off: th, ...o });
  }

  /**
   * A cord (or, thicker, a roll of cloth) worn round the neck: down the chest to height `low` in front, over
   * the shoulders and round behind the neck at `high`. `off` is how far its middle is from the surface.
   */
  cord(col, low, th, { high = 0.562, off = th * 0.7, ink = 1, seg = 60, sides = 6 } = {}) {
    let pts = [];
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU - PI; pts.push(this.point(a, cordY(a, low, high), off)); }
    // (it bends round a step in what is under it, the thicker the more gently: a kink creases it)
    for (let k = 0; k < 2 + th * 100; k++) pts = pts.map((p, i) => p.clone().multiplyScalar(2).add(pts[(i + 43) % 44]).add(pts[(i + 1) % 44]).multiplyScalar(0.25));
    const g = rigid(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), seg, th, sides, true), col));
    return ink === 1 ? g : thin(g, ink);
  }

  /** A rolled collar, a ruff: a ring of cloth `th` thick sitting on the surface round the neck, at height `y`. */
  collar(col, y, th, { ink = 0.8, sides = 8 } = {}) { return this.cord(col, y, th, { high: y, off: th * 0.45, ink, sides, seg: 40 }); }

  /** A button, a stud, a knot: a round thing pressed onto the surface. */
  stud(col, a, y, r, { off = r * 0.25, sx = 1, sy = 1, sz = 0.6, ink = 0, seg = 9 } = {}) {
    const g = rigid(part(sph(r, seg, 7), col, { ...this.seat(a, y, off), sx, sy, sz }));
    return ink === 0 ? flat(g) : thin(g, ink);
  }

  /**
   * Something solid pinned on: its parts are made facing +z with their back at z = 0. `s` its size; its line is
   * as wide as its parts say.
   */
  pin(parts, a, y, { off = 0.002, s = 1, rz = 0 } = {}) { return rigid(group([group(parts, { s, rz })], this.seat(a, y, off))); }

  /**
   * How a pendant hangs from height `low`, `half` wide to either side and `drop` long: how far it `lean`s out over the
   * chest under it, and how far `out` it and its cord are held where more than a little lean wouldn't clear what is
   * there (a strap right under the knot would tip it up flat).
   */
  stance(low, { half, drop, s = 1, gap = 0.004, off = 0.007 }) {
    const MOST = 0.14, from = this.point(0, low, off).z, near = [];
    for (let j = 0; j <= 12; j++) for (let i = -4; i <= 4; i++) {
      const y = low - (j / 12) * drop * s, x = (i / 4) * half * s, { kx } = bodyAt(y);
      // (the surface straight behind that point of it: a few steps find the angle)
      let a = 0;
      for (let k = 0; k < 6; k++) a = Math.asin(Math.max(-0.95, Math.min(0.95, x / (this.R(y, a) * kx))));
      near.push([low - y, this.point(a, y).z + gap - from]);
    }
    const out = Math.max(0, ...near.map(([d, z]) => z - MOST * d));
    return { out, lean: Math.max(0, ...near.map(([d, z]) => (d ? (z - out) / d : 0))) };
  }

  /** A pendant: its parts are made facing +z, their backs at z = 0 and the knot at the origin; `size` as for `stance`. */
  hang(parts, low, size) {
    const { out, lean } = this.stance(low, size), from = this.point(0, low, size.off ?? 0.007);
    return rigid(group([group(parts, { s: size.s ?? 1 })], { x: from.x, y: from.y, z: from.z + out, rx: -Math.atan(lean) }));
  }

  /** What the cord of such a pendant lies on: this, but held out with it at the front. */
  held(low, size) {
    const { out } = this.stance(low, size), k = out / bodyAt(low).kz;
    return out ? new Cloth((y, a = PI) => this.R(y, a) + k * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.42) ** 2)), this.top) : this;
  }
}

/** How high a cord round the neck lies at angle `a`. */
export function cordY(a, low, high = 0.562) {
  const k = Math.min(1, Math.abs(a) / 1.45);
  return low + (high - low) * k * k * (3 - 2 * k);
}

/** A garment's own surface. */
export const layer = (S) => new Cloth((y) => radiusOf(S, y), neckTop(S));

/**
 * The surface a strap pulled tight lies on: straight across the hollows (an open front, the step at a hem) that cloth
 * would follow down into. `rise` is how far up and down it looks for something to rest on: 0 for what is tied round
 * the neck, which would be held off it by the shoulders.
 */
export const taut = (W, rise = 0.045) => new Cloth((y, a = PI) => {
  let r = 0;
  for (let i = -3; i <= 3; i++) for (let j = rise ? -1 : 0; j <= (rise ? 1 : 0); j++) r = Math.max(r, W.R(Math.min(W.top, y + j * rise), a + i * 0.11) - 0.0028 * i * i - 0.02 * j * j);
  return Math.max(r, W.R(y, a));
}, W.top);

/** A garment that hangs loose past the belt: its body, and from the hips down cloth that moves with the legs, lined. Its surface. */
export function looseBody(T, hem, S, col, lining) {
  const G = layer(S);
  T.push(G.shell(col, { y1: HEM_Y }));
  hem.push(G.shell(col, { y0: HEM_Y, y1: S.hem, edges: 'b', lining, th: 0.008 }));
  return G;
}
