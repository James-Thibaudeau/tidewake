// The ice kit: what stands in the way on a run down a trough of ice (a run
// whose chaser is an avalanche: run.js), in place of run-art.js's trunks and
// lintels. By the obstacle's `look`:
//   log    drift     a ridge of wind-packed snow        column   a fallen column of ice
//   bar    arch      an arch of ice                     icicles  a snow bridge with a fringe of them
//   rock   serac     blocks of ice standing in the way  pillar   the great serac a fork goes round
//          horn      one of the two horns of rock the run ends between (the gate's posts)
// and what each looks like once the snow has gone over it (`buriedChunks`): a
// heap against it, with whatever is taller than the heap still standing out.
//
// Both give chunks: [{ s, u, parts }], each a list of parts (props.js) in a
// space of its own (x across the trough, y up, z the way you slide) that
// run-art.js stands `s` m down the path and `u` across. One chunk for most; a
// long serac is a chunk every few metres, so that it follows a bend.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { paints } from '../dress.js';

const SNOW = '#f6f9ff', SHADE = '#c9d8ec', ICE = '#a4d6ec', PALE = '#cdeef8', DEEP = '#74b0d2', ROCK = '#646b7a', ROCK2 = '#868d9b';
/** What the kit's paints are (dress.js), for whoever merges its chunks (snow half in the shade is still snow). */
export const ICE_MADE = paints({ snow: [SNOW, SHADE, '#dfe8f5'], ice: [ICE, PALE, DEEP], stone: [ROCK, ROCK2] });

/** A soft heap of snow: an ellipsoid `rx` by `ry` by `rz`, white on top and blue-grey under, its middle at (x, y, z). */
function heap(x, y, z, rx, ry, rz, seed = 1) {
  // (only a big one needs the finer ball: there are a great many small ones on a run)
  const g = jitter(new THREE.IcosahedronGeometry(1, Math.max(rx, ry, rz) >= 1.5 ? 2 : 1), 0.07, seed), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  // (round normals: it reads as one soft shape, not as facets)
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return part(g, SNOW, { x, y, z, sx: rx, sy: ry, sz: rz, c2: SHADE, split: 0.44, soft: 0.2 });
}

/** A block of ice: a prism of `sides` sides, `h` tall, `r` across at its foot and `top` of that at its head, deeper blue low down. */
function block(x, y, z, r, h, o = {}) {
  // (turned before it is stretched, so that `sz` is always along the trough)
  const g = jitter(new THREE.CylinderGeometry(r * (o.top ?? 0.7), r, h, o.sides || 5, 1), r * 0.07, o.seed || 3).rotateY(o.ry || 0);
  return part(g, o.color || PALE, { x, y: y + h / 2, z, rx: o.rx || 0, rz: o.rz || 0, sx: o.sx ?? 1, sz: o.sz ?? 1, c2: o.c2 || DEEP, split: 0.3, soft: 0.3 });
}

/** An icicle hanging from (x, y, z), `len` long. */
function icicle(x, y, z, len, r, i) {
  return part(new THREE.ConeGeometry(r, len, 5), i % 3 ? PALE : ICE, { x, y: y - len / 2, z, rx: Math.PI, ry: i });
}

const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * One obstacle of the run (run.js's runRows: `k`), in ice: [{ s, u, parts }].
 * `half`: the trough's half width, so that what stands against a bank stands into it.
 */
export function iceChunks(k, half) {
  const w = k.u1 - k.u0, len = k.s1 - k.s0, o = k.o, u = (k.u0 + k.u1) / 2, seed = Math.round(k.s0 * 3) + 1, P = [];
  const one = () => [{ s: k.s0, u, parts: P }];
  if (k.kind === 'gap') {
    // a crevasse or a stream: the level cuts the hole; this is its lips of ice, and a little snow at their ends
    for (const z of [0, len]) {
      const n = Math.max(3, Math.round(w / 1.4)), each = w / n;
      for (let i = 0; i < n; i++) P.push(part(jitter(new THREE.BoxGeometry(each + 0.05, 0.14, 0.2 + 0.16 * rnd(seed + i + z)), 0.03, seed + i), i % 2 ? ICE : PALE, { x: -w / 2 + (i + 0.5) * each, y: 0, z: z + (z ? 0.06 : -0.06), ry: (rnd(seed + i, 2) - 0.5) * 0.12 }));
      for (const s of [-1, 1]) P.push(heap(s * (w / 2 + 0.1), 0, z, 0.5, 0.24, 0.45, seed + 3 + s + z));
    }
    return one();
  }
  if (k.kind === 'log') {
    if (o.look === 'column') {
      // a fallen column of ice: its drums lying in a row, snow along their tops
      const r = k.h / 2, n = Math.max(2, Math.round(w / 1.5)), each = w / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * each, skew = (rnd(seed + i) - 0.5) * 0.22;
        P.push(part(jitter(new THREE.CylinderGeometry(r, r * 0.96, each - 0.1, 6), 0.03, seed + i), i % 2 ? ICE : PALE, { x, y: r, z: len / 2 + skew * 0.6, rz: Math.PI / 2, ry: skew }));
        P.push(heap(x, 2 * r - 0.03, len / 2 + skew * 0.6, each * 0.4, 0.1, r * 0.62, seed + i));
      }
      for (const s of [-1, 1]) P.push(heap(s * (w / 2 + 0.2), 0, len / 2, 0.6, 0.5, 0.7, seed + 9 + s));
    } else {
      // a drift: a ridge of packed snow across the trough, its crest uneven
      const n = Math.max(3, Math.round(w / 1.05)), each = w / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * each, top = k.h * (0.9 + 0.16 * rnd(seed + i));
        P.push(heap(x, 0, len / 2 + (rnd(seed + i, 2) - 0.5) * 0.2, each * 0.78, top, Math.max(0.5, len * 0.9), seed + i));
      }
      // (the wind's side of it: a lower skirt up the trough)
      for (let i = 0; i < n - 1; i++) P.push(heap(-w / 2 + (i + 1) * each, 0, len / 2 - 0.55, each * 0.6, k.h * 0.45, 0.5, seed + 20 + i));
    }
    return one();
  }
  if (k.kind === 'bar') {
    const mid = len / 2, legs = w / 2 + 0.4;
    if (o.look === 'icicles') {
      // a bridge of snow from bank to bank, with a fringe of icicles under it down to head height
      const y0 = k.h + 0.42, n = Math.max(4, Math.round(w / 1.2)), each = (w + 1.4) / n;
      P.push(part(new THREE.BoxGeometry(w + 1.2, 0.16, len + 0.5), SHADE, { y: y0 + 0.06, z: mid }));
      for (let i = 0; i < n; i++) P.push(heap(-(w + 1.4) / 2 + (i + 0.5) * each, y0 + 0.3 + 0.08 * rnd(seed + i), mid, each * 0.74, 0.42, len * 0.5 + 0.42, seed + i));
      for (const s of [-1, 1]) {
        P.push(heap(s * (legs + 0.25), 0.2, mid, 0.95, y0 + 0.5, len * 0.5 + 0.7, seed + 30 + s));
        P.push(heap(s * (legs - 0.1), 0, mid, 0.6, y0 * 0.6, len * 0.5 + 0.5, seed + 40 + s));
      }
      const m = Math.round(w / 0.3);
      for (let i = 0; i <= m; i++) {
        const x = -w / 2 + (i / m) * w, L = 0.2 + 0.24 * rnd(seed + i, 3) + (i % 4 === 0 ? 0.12 : 0);
        P.push(icicle(x, y0, mid + (i % 2 ? 0.22 : -0.2) * Math.min(1, len), Math.min(L, y0 - k.h + 0.04), 0.055 + 0.03 * rnd(seed + i, 4), i));
      }
    } else {
      // an arch of ice: a leg in each bank and a low span of blocks between, snow along its back
      const t = 0.5, n = 7, each = (w + 0.9) / n;
      for (let i = 0; i < n; i++) {
        const a = (i - (n - 1) / 2) / ((n - 1) / 2), x = a * (w + 0.9 - each) / 2, y = k.h + t / 2 + 0.2 * (1 - a * a);
        P.push(part(jitter(new THREE.BoxGeometry(each + 0.16, t + 0.1 * rnd(seed + i), len + 0.25), 0.035, seed + i), i % 2 ? ICE : PALE, { x, y, z: mid, rz: -a * 0.2, c2: DEEP, split: 0.25, soft: 0.25 }));
        P.push(heap(x, y + t / 2 + 0.02, mid, each * 0.56, 0.13, len * 0.5 + 0.1, seed + i));
        if (i > 0 && i < n - 1) P.push(icicle(x + each * 0.3, y - t / 2 + 0.02, mid + (i % 2 ? 0.2 : -0.15), 0.14 + 0.1 * rnd(seed + i, 5), 0.05, i));
      }
      for (const s of [-1, 1]) {
        P.push(block(s * legs, -0.6, mid, 0.62, k.h + 0.95, { sides: 6, top: 0.8, seed: seed + 5 + s, rz: -s * 0.07, sz: Math.max(1, (len + 0.3) / 1.1), color: ICE }));
        P.push(heap(s * (legs + 0.15), 0, mid, 0.85, 0.5, len * 0.5 + 0.6, seed + 50 + s));
      }
    }
    return one();
  }
  if (k.gate) {
    // a horn of rock: a tusk leaning in over the way through, snow on its shoulder and round its foot
    const side = Math.sign(u) || 1, x0 = -side * w / 2 + side * 1.6, tall = Math.max(5.2, k.h + 1.6);
    const R = [1.6, 1.38, 1.1, 0.8, 0.5], n = R.length;
    for (let i = 0; i < n; i++) {
      const f = i / n, y = f * tall, lean = -side * 0.8 * f * f, top = i === n - 1 ? 0.3 : R[i + 1] / R[i] * 1.04;
      // (one stone, not a stack: each length of it the next one's width where they meet, darker on its underside)
      const g = jitter(new THREE.CylinderGeometry(R[i] * top, R[i], tall / n + 0.2, 7, 1), 0.13, seed + i + (side > 0 ? 0 : 11)).rotateY(i * 0.9);
      P.push(part(g, ROCK2, { x: x0 + lean, y: y + tall / n / 2, z: len / 2 + 0.25 * f, rz: -side * 0.2 * f, c2: ROCK, split: 0.5, soft: 0.5 }));
      // snow on its back, away from the way through
      P.push(heap(x0 + lean + side * R[i] * 0.55, y + tall / n * 0.55, len / 2 + 0.1, R[i] * 0.5, 0.3, R[i] * 0.62, seed + i));
    }
    P.push(heap(x0 - side * 0.72, tall + 0.1, len / 2 + 0.3, 0.3, 0.2, 0.3, seed + 6));
    P.push(heap(x0 + side * 0.9, 0, len / 2, 1.5, 0.8, 1.7, seed + 7), heap(x0 - side * 0.4, 0, len / 2 - 1.2, 1.2, 0.5, 1.0, seed + 8));
    return one();
  }
  if (len > 3) {
    // the great serac a fork goes round: blocks of ice in a row, a chunk every few metres so that it follows a bend
    const chunks = [], n = Math.max(2, Math.round(len / 2.6)), each = len / n;
    for (let j = 0; j < n; j++) {
      const Q = [], end = j === 0 || j === n - 1, m = end ? 2 : 3;
      for (let i = 0; i < m; i++) {
        const z = (i + 0.5) * (each / m), prow = (j === 0 && i === 0) || (j === n - 1 && i === m - 1);
        const h = prow ? 1.5 : k.h * (0.88 + 0.42 * rnd(seed + j * 3 + i)), r = (w / 2) * (prow ? 0.72 : 1.08);
        Q.push(block((rnd(seed + j + i, 2) - 0.5) * 0.25, -0.5, z, r, h + 0.5, { sides: 5 + ((i + j) % 2), top: prow ? 0.45 : 0.62, seed: seed + j * 7 + i, rz: (rnd(seed + j, 3) - 0.5) * 0.16, rx: (rnd(seed + i, 4) - 0.5) * 0.14, ry: i + j, sz: each / m / r * 0.6, color: (i + j) % 2 ? PALE : ICE }));
        Q.push(heap((rnd(seed + j + i, 5) - 0.5) * 0.2, h - 0.04, z, r * 0.5, 0.16, r * 0.5, seed + j + i));
      }
      if (j === 0) Q.push(heap(0, 0, -0.5, w * 0.6, 0.55, 0.9, seed + 3));
      chunks.push({ s: k.s0 + j * each, u, parts: Q });
    }
    return chunks;
  }
  // seracs: blocks of ice standing across what they block, a little snow on each and at their feet
  const into = 1.1, x0 = -w / 2 - (k.u0 <= -half + 0.01 ? into : 0), x1 = w / 2 + (k.u1 >= half - 0.01 ? into : 0), n = Math.max(1, Math.round((x1 - x0) / 1.2)), each = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * each, h = k.h * (0.8 + 0.34 * rnd(seed + i)), r = each * 0.6;
    P.push(block(x, -0.5, len / 2 + (rnd(seed + i, 2) - 0.5) * 0.25, r, h + 0.5, { sides: 5 + (i % 2), top: 0.55 + 0.2 * rnd(seed + i, 3), seed: seed + i, rz: (rnd(seed + i, 4) - 0.5) * 0.22, rx: (rnd(seed + i, 5) - 0.5) * 0.16, ry: i * 1.3, sz: Math.max(0.8, len * 0.5 / r), color: i % 2 ? ICE : PALE }));
    P.push(heap(x, h - 0.05, len / 2, r * 0.46, 0.15, r * 0.5, seed + i));
    P.push(heap(x + each * 0.2, 0, len / 2 - 0.55, each * 0.5, 0.32, 0.55, seed + 10 + i));
  }
  return one();
}

/**
 * The snow lying over an obstacle once the avalanche has passed: [{ s, u, parts }],
 * heaps against it and over its foot. Whatever is taller than them still stands
 * out: the tips of the seracs, the back of an arch.
 */
export function buriedChunks(k, half) {
  const w = k.u1 - k.u0, len = k.s1 - k.s0, u = (k.u0 + k.u1) / 2, seed = Math.round(k.s0 * 5) + 2, P = [];
  if (k.kind === 'gap' || k.gate) return [];
  if (k.kind === 'rock' && len > 3) {
    const chunks = [], n = Math.max(2, Math.round(len / 3));
    for (let j = 0; j < n; j++) {
      const Q = [];
      for (const s of [-1, 1]) Q.push(heap(s * (w / 2 + 0.5), 0, 1.5, 1.3, 1.25 + 0.3 * rnd(seed + j + s), 2.2, seed + j * 2 + s));
      if (j === 0) Q.push(heap(0, 0, -0.9, w * 0.9, 1.7, 1.6, seed));
      chunks.push({ s: k.s0 + j * (len / n), u, parts: Q });
    }
    return chunks;
  }
  const full = k.kind === 'rock' ? k.h * 0.7 : k.kind === 'bar' ? k.h + 0.2 : k.h + 0.3, n = Math.max(2, Math.round(w / 1.5)), each = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * each, top = full * (0.85 + 0.25 * rnd(seed + i));
    // (heaped higher up the trough, where it came from, and trailing off down it)
    P.push(heap(x, 0, len / 2 - 0.5, each * 0.8, top, 1.5 + len * 0.5, seed + i));
    P.push(heap(x + each * 0.3, 0, len / 2 + 1.3, each * 0.65, top * 0.55, 1.2, seed + 10 + i));
  }
  // (against a bank: up onto it)
  if (k.u0 <= -half + 0.01) P.push(heap(-w / 2 - 0.5, 0, len / 2, 1.0, full, 1.6, seed + 20));
  if (k.u1 >= half - 0.01) P.push(heap(w / 2 + 0.5, 0, len / 2, 1.0, full, 1.6, seed + 21));
  return [{ s: k.s0, u, parts: P }];
}
