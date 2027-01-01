// The explorer's hair. Each style is a scalp (a shell with a real hairline: up
// over the forehead, down in front of the ear, over it, and down to the nape) and
// a few big clumps laid on it, each a tapered wedge swept along a curve. The
// clumps are shaded as one mass, not one by one, so the light falls across a head
// of hair and not a bundle of straps. Built round the plain 0.32 sphere;
// outfit-head.js reshapes it with the skull, after outfit-hats.js has pressed it
// inside whatever hat is worn, so a style never needs to know which hat that is
// (`fit` is there for the few that tie the hair elsewhere under one).
import * as THREE from 'three';
import { part, sph, tor, mix, PI, TAU, HC } from './outfit-kit.js';

/** A head-space point from (azimuth from the front toward +x, elevation, distance from the head centre). */
const sp = (az, el, r) => new THREE.Vector3(r * Math.cos(el) * Math.sin(az), HC + r * Math.sin(el), r * Math.cos(el) * Math.cos(az));
const v3 = (x, y, z) => new THREE.Vector3(x, HC + y, z);

/** The hair's tones: the hair, a shade for what lies underneath, and a lighter one for a clump or two on top. */
const tones = (c) => ({ base: c.hair, under: mix(c.hair, '#140a10', 0.3), top: mix(c.hair, c.hair2, 0.45) });

const _C = new THREE.Vector3(0, HC, 0), _T = new THREE.Vector3(), _O = new THREE.Vector3(), _S = new THREE.Vector3(), _U = new THREE.Vector3();

/** Turn a shape's normals toward straight out from the head by `k`, so what lies on it is lit as one mass. */
function massed(g, k, cy = HC - 0.04) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    _O.set(pos.getX(i), pos.getY(i) - cy, pos.getZ(i)).normalize();
    _T.set(nor.getX(i), nor.getY(i), nor.getZ(i)).lerp(_O, k).normalize();
    nor.setXYZ(i, _T.x, _T.y, _T.z);
  }
  return g;
}
function meshOf(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * A clump along the curve through `pts` (head-space points, root first).
 * w / th: half its width and half its thickness at the widest. It swells from the
 * root to `belly` of the way along, then draws in to a point (or, with `blunt`,
 * to a cut end that wide). `cup` bends its edges in round the head.
 */
function clump(col, pts, w, th, { belly = 0.35, root = 0.7, blunt = 0, cup = 0.3, seg = 10, sides = 8, mass = 0.6 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const P = curve.getPoint(t, new THREE.Vector3());
    curve.getTangent(t, _T);
    _O.subVectors(P, _C).normalize();
    _S.crossVectors(_T, _O);
    if (_S.lengthSq() < 1e-6) _S.set(1, 0, 0);
    _S.normalize();
    _U.crossVectors(_S, _T).normalize(); // away from the head
    const f = t < belly ? root + (1 - root) * Math.sin((t / belly) * PI / 2)
      : blunt + (1 - blunt) * (1 - ((t - belly) / (1 - belly)) ** 1.35);
    const W = w * Math.max(f, 0.02), H = th * Math.max(0.05, Math.min(1, f * 1.15));
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const u = sa * H - cup * W * ca * ca;
      pos.push(P.x + _S.x * ca * W + _U.x * u, P.y + _S.y * ca * W + _U.y * u, P.z + _S.z * ca * W + _U.z * u);
    }
  }
  for (let i = 0; i < seg; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + (k + 1) % sides;
    idx.push(a, a + sides, b, b, a + sides, b + sides);
  }
  // the ends
  for (const [t, ring, turn] of [[0, 0, false], [1, seg * sides, true]]) {
    const m = pos.length / 3, P = curve.getPoint(t, new THREE.Vector3());
    pos.push(P.x, P.y, P.z);
    for (let k = 0; k < sides; k++) { const a = ring + k, b = ring + (k + 1) % sides; if (turn) idx.push(m, b, a); else idx.push(m, a, b); }
  }
  return part(massed(meshOf(pos, idx), mass), col);
}
/** A clump through (azimuth, elevation, distance) points. */
const clumpS = (col, pts, w, th, o) => clump(col, pts.map(([a, e, r]) => sp(a, e, r)), w, th, o);

// ----------------------------------------------------------------- the scalp
// The hairline, from the middle of the forehead round to the nape: [azimuth, elevation].
const HAIRLINE = [[0, 0.66], [0.5, 0.62], [0.95, 0.42], [1.12, 0.12], [1.2, -0.12], [1.34, -0.12], [1.42, 0.2], [1.6, 0.3], [1.8, 0.16], [2.0, -0.32], [2.4, -0.62], [PI, -0.72]];
function hairline(az) {
  const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az)));
  let i = 1;
  while (i < HAIRLINE.length - 1 && a > HAIRLINE[i][0]) i++;
  const [a0, e0] = HAIRLINE[i - 1], [a1, e1] = HAIRLINE[i], t = Math.min(1, (a - a0) / (a1 - a0));
  return e0 + (e1 - e0) * t * t * (3 - 2 * t);
}
/** The shell of hair that lies on the skull, `r` from its centre, thinning into the skin at the hairline. */
function scalp(col, r, line = hairline) {
  const N = 72, M = 9, pos = [], idx = [];
  for (let j = 0; j <= M + 1; j++) for (let i = 0; i < N; i++) {
    const az = (i / N) * TAU, e = line(az), v = Math.min(1, j / M);
    const el = PI / 2 + (e - PI / 2) * v, P = j > M ? sp(az, e - 0.03, 0.312) : sp(az, el, v > 0.8 ? r - 0.006 * (v - 0.8) / 0.2 : r);
    pos.push(P.x, P.y, P.z);
  }
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + (i + 1) % N;
    idx.push(a, a + N, b, b, a + N, b + N);
  }
  return part(massed(meshOf(pos, idx), 0.85), col);
}

// ------------------------------------------------------------ shared pieces
/** A fringe parted a little to one side and swept across the brow both ways, clear of the eyes. */
function sweptFringe(H, k, side = 1) {
  // [azimuth at the root, half way, at the tip, the tip's elevation, half width]
  const F = [
    [0.02, -0.66, -1.04, -0.2, 0.085], [0.06, -0.42, -0.78, 0.02, 0.085], [0.12, -0.14, -0.46, 0.13, 0.085],
    [0.34, 0.68, 1.0, -0.16, 0.085], [0.28, 0.4, 0.66, 0.08, 0.085],
  ];
  F.forEach(([a, b, d, el, w], i) => H.push(clumpS(i === 2 ? k.top : k.base, [
    [a * side, 1.2, 0.325], [(a * 0.6 + b * 0.4) * side, 0.95, 0.352], [b * side, 0.58, 0.363], [(b * 0.35 + d * 0.65) * side, el * 0.62 + 0.2, 0.36], [d * side, el, 0.345],
  ], w, 0.032, { belly: 0.45, root: 0.55 })));
}
/** A lock in front of each ear, down past the cheekbone. */
function sideLocks(H, k, end = -0.62) {
  for (const s of [-1, 1]) H.push(clumpS(k.base, [[s * 1.12, 0.62, 0.328], [s * 1.22, 0.3, 0.35], [s * 1.25, -0.08, 0.352], [s * 1.19, end + 0.22, 0.343], [s * 1.1, end, 0.33]], 0.062, 0.028, { belly: 0.4 }));
}

export const HAIR = {
  /** Short and tousled: swept back over the crown in big tufts, layered down to the nape with the ends flicked out. */
  spiky(H, c) {
    const k = tones(c);
    H.push(scalp(k.under, 0.334));
    // the back, from the nape up: each layer lies over the tips of nothing but the one below
    for (let i = 0; i < 7; i++) {
      const u = i / 6 * 2 - 1, az = PI + u * 1.12, low = -0.78 + Math.abs(u) * 0.2 + (i % 2) * 0.07;
      H.push(clumpS(k.under, [[az, 0.3, 0.325], [az, 0.02, 0.35], [az, -0.36, 0.352], [az + u * 0.06, low, 0.352], [az + u * 0.14, low - 0.13, 0.385]], 0.088, 0.034, { belly: 0.4 }));
    }
    for (let i = 0; i < 6; i++) {
      const u = (i / 5) * 2 - 1, az = PI + u * 1.32, low = -0.24 - (1 - Math.abs(u)) * 0.12 + (i % 2) * 0.08;
      H.push(clumpS(k.base, [[az, 1.0, 0.325], [az, 0.62, 0.362], [az, 0.2, 0.37], [az + u * 0.05, low + 0.1, 0.372], [az + u * 0.16, low - 0.06, 0.408]], 0.112, 0.04, { belly: 0.45 }));
    }
    sideLocks(H, k);
    sweptFringe(H, k);
    // over the crown: each tuft keeps to its own side and lifts at the end
    const back = (x, th, r) => { const R = Math.sqrt(Math.max(0, r * r - x * x)); return v3(x, R * Math.sin(th), R * Math.cos(th)); };
    for (const [x, t0, t1, up, w, top] of [[-0.24, 0.85, 2.35, 0.03, 0.1, 0], [0.25, 0.85, 2.3, 0.035, 0.1, 0], [-0.1, 0.98, 2.5, 0.05, 0.105, 1], [0.12, 0.95, 2.4, 0.045, 0.105, 0], [0.01, 1.2, 2.2, 0.06, 0.09, 0]]) {
      const d = t1 - t0;
      H.push(clump(top ? k.top : k.base, [back(x * 0.8, t0, 0.325), back(x, t0 + d * 0.28, 0.362), back(x * 1.05, t0 + d * 0.58, 0.374), back(x * 1.12, t0 + d * 0.84, 0.378 + up * 0.4), back(x * 1.25, t1, 0.385 + up)], w, 0.042, { belly: 0.42 }));
    }
  },
  /** A smooth bob to the jaw with a straight-cut fringe. */
  bob(H, c) {
    const k = tones(c);
    // One shell: over the crown, then hanging straight round the sides and back and turned under at the
    // jaw, with a lining behind it. In front it stops at the hairline, and between the two its edge
    // sweeps down past the cheek.
    const N = 84, M = 16, IN = 4, pos = [], idx = [], fall = [];
    for (let i = 0; i <= 10; i++) { const e = PI / 2 - (i / 10) * 1.42; fall.push(new THREE.Vector2(0.35 * Math.cos(e), 0.35 * Math.sin(e))); }
    for (const [r, y] of [[0.357, -0.04], [0.359, -0.13], [0.35, -0.21], [0.326, -0.262]]) fall.push(new THREE.Vector2(r, y));
    const line = new THREE.SplineCurve(fall), len = line.getLength(), Q = new THREE.Vector2();
    for (let j = 0; j <= M + IN; j++) for (let i = 0; i < N; i++) {
      const az = (i / N) * TAU, a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az)));
      const u = Math.min(1, Math.max(0, (a - 0.72) / 0.3)), hang = u * u * (3 - 2 * u), brow = (0.35 * (PI / 2 - hairline(az))) / len;
      line.getPointAt(Math.min(1, (brow + (1 - brow) * hang) * Math.min(1, j / M)), Q);
      let r = Q.x, y = Q.y;
      const wave = Math.cos(a * 7), k2 = Math.max(0, -Q.y / 0.26) * hang;
      r += 0.007 * wave * k2; y -= 0.012 * wave * k2 * k2;
      if (j > M) { const d = j - M; r = Math.max(0.3, r - 0.028 - 0.006 * d); y += hang * [0, 0.012, 0.1, 0.2, 0.3][d]; }
      pos.push(r * Math.sin(az), HC + y, r * Math.cos(az));
    }
    for (let j = 0; j < M + IN; j++) for (let i = 0; i < N; i++) {
      const p = j * N + i, q = j * N + (i + 1) % N;
      idx.push(p, p + N, q, q, p + N, q + N);
    }
    H.push(part(massed(meshOf(pos, idx), 0.5), k.base));
    // the fringe, cut straight across above the eyes
    for (let i = 0; i < 5; i++) {
      const az = (i - 2) * 0.335;
      H.push(clumpS(i === 3 ? k.top : k.base, [[az * 0.55, 1.2, 0.33], [az * 0.9, 0.82, 0.358], [az, 0.48, 0.366], [az * 1.02, 0.17 + (i % 2) * 0.02, 0.352]], 0.092, 0.03, { belly: 0.6, blunt: 0.72, cup: 0.22 }));
    }
  },
  /** Drawn back and tied at the back of the head, the tail swinging clear of the neck. */
  ponytail(H, c, fit) {
    const k = tones(c), low = !!fit && (!fit.open || fit.low);
    H.push(scalp(k.base, 0.34));
    const el = low ? -0.12 : 0.42, tie = sp(PI, el, 0.375);
    // drawn back over each ear to the tie
    for (const s of [-1, 1]) H.push(clump(k.base, [sp(s * 1.05, 0.72, 0.325), sp(s * 1.5, 0.56, 0.352), sp(s * 2.1, (0.5 + el) / 2, 0.358), sp(s * 2.7, el + 0.02, 0.358), sp(s * 3.02, el, 0.35)], 0.105, 0.036, { belly: 0.4, blunt: 0.45, mass: 0.75 }));
    sideLocks(H, k, -0.5);
    sweptFringe(H, k, -1);
    H.push(part(tor(0.05, 0.026, 7, 14), c.hairTie, { x: tie.x, y: tie.y, z: tie.z - 0.018, rx: low ? -0.1 : -0.45 }));
    // the tail: out from the tie, over and down, in three clumps that end apart
    const n = low ? 0.82 : 1, q = (x, dy, dz) => new THREE.Vector3(tie.x + x, tie.y + dy * n, tie.z + dz);
    for (const [x, col, w, end, out] of [[-0.045, k.under, 0.062, -0.4, -0.03], [0.05, k.base, 0.066, -0.44, -0.07], [0, k.base, 0.088, -0.5, -0.09]]) {
      H.push(clump(col, [q(0, 0, 0.01), q(x * 0.6, 0.02, -0.08), q(x, -0.08, -0.15), q(x * 1.25, -0.25, -0.15), q(x * 1.4, end + 0.1, -0.105 + out * 0.3), q(x * 1.9, end, -0.1 + out)], w, w * 0.72, { belly: 0.45, root: 0.45, cup: 0, mass: 0.35, seg: 12 }));
    }
  },
  /** Parted in the middle with two buns; under a hat they sit low, behind the ears. */
  buns(H, c, fit) {
    const k = tones(c), low = !!fit && !fit.open;
    H.push(scalp(k.base, 0.342));
    // a curtain fringe, parted in the middle
    for (const s of [-1, 1]) {
      H.push(
        clumpS(k.base, [[s * 0.02, 1.25, 0.33], [s * 0.3, 0.92, 0.355], [s * 0.7, 0.5, 0.364], [s * 0.94, 0.1, 0.36], [s * 1.02, -0.18, 0.345]], 0.092, 0.032, { belly: 0.45, root: 0.5 }),
        clumpS(s > 0 ? k.top : k.base, [[s * 0.02, 1.15, 0.33], [s * 0.14, 0.85, 0.354], [s * 0.36, 0.52, 0.363], [s * 0.62, 0.2, 0.352]], 0.088, 0.03, { belly: 0.4, root: 0.5 }),
      );
    }
    sideLocks(H, k, -0.7);
    for (const s of [-1, 1]) {
      const at = low ? sp(s * 2.25, -0.42, 0.4) : sp(s * 2.1, 0.95, 0.42), r = low ? 0.088 : 0.112;
      const out = at.clone().sub(_C).normalize(), rx = Math.atan2(out.z, out.y), rz = -Math.asin(out.x);
      const put = (d) => ({ x: at.x + out.x * d, y: at.y + out.y * d, z: at.z + out.z * d });
      H.push(
        part(massed(sph(r, 16, 12).translate(at.x, at.y, at.z), 0), k.base),
        // a coil wound round it, and the band it is tied with
        part(tor(r * 0.62, r * 0.36, 7, 16), k.base, { ...put(r * 0.42), rx: rx + PI / 2, rz, order: 'ZXY' }),
        part(tor(r * 0.72, 0.02, 6, 16), c.hairTie, { ...put(-r * 0.78), rx: rx + PI / 2, rz, order: 'ZXY' }),
      );
    }
  },
  /** Clipped close, with a clean hairline. */
  buzz(H, c) { H.push(scalp(c.hair, 0.33)); },
  /** A full head of big soft curls. */
  curly(H, c) {
    const k = tones(c), N = 66;
    H.push(scalp(k.under, 0.338));
    for (let i = 0; i < N; i++) {
      // curls spread evenly over the head, wherever the scalp is, and a little over its edge
      const y = 1 - (i + 0.5) / N * 2, az = i * 2.39996, el = Math.asin(y), over = Math.cos(az) > 0.45 ? 0.1 : 0.0;
      if (el < hairline(az) - 0.02 + (Math.cos(az) > 0.45 ? -0.04 : 0.1) - over * 0.5) continue;
      const big = 0.5 + 0.5 * Math.sin(i * 5.3), r = 0.082 + 0.026 * big, P = sp(az, el, 0.335 + 0.022 * big);
      const g = sph(r, 9, 7);
      g.translate(P.x, P.y, P.z);
      H.push(part(massed(g, 0.45), i % 5 === 0 ? k.top : k.base));
    }
  },
};
