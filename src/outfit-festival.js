// The prizes of a festival's three games (Phase 28.4), as wardrobe geometry: the paper crown (ring toss), the
// festival mask (three cups) and the flower garland (the lantern dash). All three are made by hand for one evening:
// folded paper, painted papier mâché and cut flowers, so nothing on them is brass or glass, and in no town's colours.
// outfit-hats.js seats the crown, outfit-head.js puts the mask on the face (under whatever hat is worn) and
// outfit-worn.js lays the garland on the clothes.
import * as THREE from 'three';
import { part, flat, thin, group, sph, made, PI, TAU, HC } from './outfit-kit.js';
import { cordY, rigid, sstep } from './outfit-cloth.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const between = (a, b, k) => new THREE.Vector3().lerpVectors(a, b, k);

/** A shape of flat faces, each of them [a, b, c] or [a, b, c, d] going round it anticlockwise as seen from outside. */
function faces(list) {
  const pos = [];
  for (const f of list) for (const k of f.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) pos.push(f[k].x, f[k].y, f[k].z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
/** The same faces, each turned round where it must be to face along `way(its first corner)`. */
const facing = (list, way) => list.map((f) => (_a.subVectors(f[1], f[0]).cross(_b.subVectors(f[2], f[0])).dot(way(f[0])) < 0 ? [...f].reverse() : f));
/** …and out from the middle of the head, for what lies on it. */
const outward = (list) => facing(list, (p) => V(p.x, p.y - HC, p.z));

// ----------------------------------------------------------------- the crown
/** Its points, from the front round: how high each is cut, and how far its tip leans to one side (nobody measured). */
const CUTS = [[0.232, 0.01], [0.208, -0.02], [0.222, 0.03], [0.2, 0.01], [0.214, -0.03], [0.197, 0.02], [0.216, -0.01], [0.206, 0.03], [0.224, -0.02]];

/** A paper crown's parts, in the hat's own space: a strip of yellow paper cut in points, each creased down its middle, painted, and pasted where its ends meet at the back. */
export function paperCrown() {
  const PAPER = '#ffcf33', INSIDE = '#fff3cf', RED = '#e0402f', BLUE = '#2f7fc4', TH = 0.012;
  const n = CUTS.length, step = TAU / n, NOTCH = 0.112;
  const at = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  // each half of a point is one flat face, the crease standing out a little and the folds between two points in
  const outer = [], inner = [], rims = [], paint = { [RED]: [], [BLUE]: [] };
  for (let i = 0; i < n; i++) {
    const [h, lean] = CUTS[i], a = i * step, tip = at(a + lean, 0.392, h), foot = at(a, 0.374, -0.022);
    for (const s of [-1, 1]) {
      const b = a + s * step / 2, low = at(b, 0.358, -0.022), notch = at(b, 0.366, NOTCH);
      const back = (p) => { const r = Math.hypot(p.x, p.z), k = (r - TH) / r; return V(p.x * k, p.y, p.z * k); };
      const q = s > 0 ? [foot, low, notch, tip] : [low, foot, tip, notch];
      outer.push(q);
      inner.push([...q].reverse().map(back));
      // its cut edges, along the top and along the bottom
      const edge = (p, r) => rims.push([p, r, back(r), back(p)]);
      if (s > 0) { edge(tip, notch); edge(low, foot); } else { edge(notch, tip); edge(foot, low); }
      // the paint lies on the face: a place on it is `u` from the crease to the fold and `v` up from the foot
      const on = (u, v) => {
        const p = between(between(foot, tip, v), between(low, notch, v), u), r = Math.hypot(p.x, p.z), k = (r + 0.0035) / r;
        return V(p.x * k, p.y, p.z * k);
      };
      const face = (col, pts) => paint[col].push(s > 0 ? pts : [...pts].reverse());
      const wob = 0.02 * Math.sin(i * 2.4 + s);   // (a brush held freehand)
      face(RED, [on(0, 0.07), on(1, 0.12), on(1, 0.34 + wob), on(0, 0.2 + wob)]);
      // half a diamond, the other half across the crease
      face(i % 2 ? BLUE : RED, [on(0, 0.38), on(0.34, 0.56), on(0, 0.76)]);
    }
  }
  const parts = [part(faces(outer), PAPER), part(faces(inner), INSIDE), part(faces(rims), INSIDE)];
  for (const [col, list] of Object.entries(paint)) if (list.length) parts.push(flat(part(faces(list), col)));
  // one end of the strip lapped over the other at the back, a little crooked
  const lap = [[PI - 0.13, 0.376, -0.03], [PI + 0.1, 0.381, -0.022], [PI + 0.13, 0.384, 0.104], [PI - 0.1, 0.381, 0.112]].map(([a, r, y]) => at(a, r, y));
  parts.push(thin(part(faces([lap, lap.map((p) => V(p.x * 0.97, p.y, p.z * 0.97)).reverse()]), '#ffdc62'), 0.5));
  return parts;
}

// ------------------------------------------------------------------ the mask
// In hundredths of the head's units as the face is painted (outfit-face.js): x from the nose, y down from the middle
// of the head. Its left half; the right is the same turned over.
const EYE = { x: 10.5, y: 3.0, w: 6.5, h: 5.5, tilt: -0.1 };
const EDGE = [[0, -5.6], [3.2, -8.2], [8, -10.6], [14, -11.2], [19, -12.6], [25.4, -17.4], [25.2, -8], [23.6, 1], [20.4, 9.4], [15.4, 14.6], [9.6, 14.8], [5.4, 11.6], [2.6, 8], [0, 6.8]];
/** Its paints, and the ribbon's colour. */
const MASK = { base: '#2b73ba', rim: '#ffc93a', eye: '#fff4dc', stroke: '#fff4dc', spot: '#e0402f', ribbon: '#e0402f' };

const OFF = 0.0125;   // how far the mask stands off the face
/** A place on the head, in the face's hundredths, `off` outside the skin. */
const head = (X, Y, off = OFF) => { const az = X / 27.84, el = -Y / 32, r = 0.32 + off; return V(r * Math.cos(el) * Math.sin(az), HC + r * Math.sin(el), r * Math.cos(el) * Math.cos(az)); };

/** The festival mask, in head space before the head is shaped: round the eyes only, so the smile under it shows. */
export function festivalMask() {
  const C = MASK, N = 44, parts = [];
  // the edge as a smooth line, sharp at the corner by the temple and at the middle
  const line = [], corner = EDGE.findIndex(([x]) => x > 25.2);
  for (const run of [EDGE.slice(0, corner + 1), EDGE.slice(corner)]) line.push(...new THREE.CatmullRomCurve3(run.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(40));
  // out from the middle of the eye at angle f: where the eye's hole ends, and where the mask does
  const hole = (f) => { const c = Math.cos(f) * EYE.w, s = Math.sin(f) * EYE.h, k = Math.cos(EYE.tilt), t = Math.sin(EYE.tilt); return [EYE.x + c * k - s * t, EYE.y + c * t + s * k]; };
  const reach = (x, y) => {
    const dx = x - EYE.x, dy = y - EYE.y;
    let best = Infinity;
    for (let i = 0; i <= line.length; i++) {
      const p = line[i % line.length], q = line[(i + 1) % line.length], ex = q.x - p.x, ey = q.y - p.y, d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-9) continue;
      const k = ((p.x - EYE.x) * ey - (p.y - EYE.y) * ex) / d, u = ((p.x - EYE.x) * dy - (p.y - EYE.y) * dx) / d;
      if (k > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, k);
    }
    return [EYE.x + dx * best, EYE.y + dy * best];
  };
  // (one of the rays goes to the very corner, which would be cut off between two)
  const fs = Array.from({ length: N }, (_, i) => (i / N) * TAU), tip = (() => { let b = 0, d = Infinity; for (let i = 0; i < 4000; i++) { const f = (i / 4000) * TAU, [x, y] = reach(...hole(f)), l = Math.hypot(x - EDGE[corner][0], y - EDGE[corner][1]); if (l < d) { d = l; b = f; } } return b; })();
  fs[fs.reduce((m, f, i) => (Math.abs(f - tip) < Math.abs(fs[m] - tip) ? i : m), 0)] = tip;
  const rays = fs.map((f) => { const a = hole(f); return [a, reach(...a)]; });
  for (const s of [-1, 1]) {
    /** A ring of it, from `k0` to `k1` of the way from the eye to the edge. */
    const ring = (k0, k1, rows, off, o = {}) => {
      const pos = [], nor = [], idx = [], at = (i, k) => { const [a, b] = rays[i % N]; return head((a[0] + (b[0] - a[0]) * k) * s, a[1] + (b[1] - a[1]) * k, off); };
      for (let j = 0; j <= rows; j++) for (let i = 0; i < N; i++) {
        const p = at(i, k0 + (k1 - k0) * j / rows), m = V(p.x, p.y - HC, p.z).normalize();
        pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z);
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
        const a = j * N + i, b = j * N + (i + 1) % N;
        if (s > 0) idx.push(a, b, a + N, b, b + N, a + N); else idx.push(a, a + N, b, b, a + N, b + N);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return part(g, o.col);
    };
    /** Its thickness, down to the skin, along the hole (k = 0) or the edge (k = 1, but not where the halves meet). */
    const side = (k, col) => {
      const list = [];
      for (let i = 0; i < N; i++) {
        const [p, q] = [rays[i], rays[(i + 1) % N]].map(([a, b]) => (k ? b : a));
        if (k && p[0] < 0.05 && q[0] < 0.05) continue;
        list.push([head(p[0] * s, p[1]), head(q[0] * s, q[1]), head(q[0] * s, q[1], -0.006), head(p[0] * s, p[1], -0.006)]);
      }
      const eye = head(EYE.x * s, EYE.y);
      return part(faces(facing(list, (p) => V(p.x - eye.x, p.y - eye.y, p.z - eye.z).multiplyScalar(k ? 1 : -1))), col);
    };
    parts.push(
      thin(ring(0, 1, 6, OFF, { col: C.base }), 0.7), thin(side(1, C.rim), 0.7), thin(side(0, C.eye), 0.35),
      flat(ring(0, 0.1, 1, OFF + 0.002, { col: C.eye })),
    );
    // the painted edge, as wide everywhere as a brush, whatever the way from the eye
    const rim = [];
    for (let i = 0; i < N; i++) {
      const [[a, b], [c, d]] = [rays[i], rays[(i + 1) % N]];
      if (b[0] < 0.05 && d[0] < 0.05) continue;
      const draw = (from, to, w) => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]), k = Math.max(0.3, 1 - w / l); return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]; };
      const u = draw(a, b, 1.7), v = draw(c, d, 1.7);
      rim.push([u, b, d, v].map(([x, y]) => head(x * s, y, OFF + 0.002)));
    }
    parts.push(flat(part(smoothed(faces(outward(rim))), C.rim)));
    // three strokes of the brush fanning out to the temple
    for (const [x, y, l, t] of [[20.1, -8.4, 3.3, -0.72], [20.6, -2.6, 2.7, -0.2], [18.4, 4.6, 2.6, 0.5], [13.4, 11, 2.3, 1.25]]) parts.push(flat(part(smoothed(faces(outward(leaf(x, y, l, 0.95, t).map((f) => f.map(([X, Y]) => head(X * s, Y, OFF + 0.0025)))))), C.stroke)));
  }
  // a diamond between the brows
  parts.push(flat(part(smoothed(faces(outward([[[0, -4.2], [1.7, -0.9], [0, 2.6]], [[0, -4.2], [0, 2.6], [-1.7, -0.9]]].map((f) => f.map(([x, y]) => head(x, y, OFF + 0.003)))))), C.spot)));
  return parts;
}
/** A brush stroke pointed at both ends, as faces of [x, y]: its middle, half its length and width, its tilt. */
function leaf(x, y, l, w, t) {
  const c = Math.cos(t), s = Math.sin(t), p = (u, v) => [x + u * l * c - v * w * s, y + u * l * s + v * w * c], out = [], M = 6;
  const wide = (u) => 1 - Math.abs(u) ** 2.2;
  for (let i = 0; i < M; i++) { const a = (i / M) * 2 - 1, b = ((i + 1) / M) * 2 - 1; out.push([p(a, -wide(a)), p(b, -wide(b)), p(b, wide(b)), p(a, wide(a))]); }
  return out;
}
/** What lies on the head lit as the head is, not face by face. */
function smoothed(g) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) - HC, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** The ribbon it is tied with, from temple to temple round the back. Most hair lies over it; `tight`: hair scraped back, which it goes over; `bow`: nothing hides the knot. */
export function maskRibbon({ tight = false, bow = false } = {}) {
  const C = MASK, parts = [], M = 28, X0 = 24, top = (k) => -12.4 + 9 * Math.sin(k * PI), list = [];
  const at = (i, d) => { const k = i / M, X = X0 + (TAU * 27.84 - 2 * X0) * k; return head(X, top(k) + d, 0.0155 + (tight ? 0.018 : 0.006) * Math.sin(k * PI)); };
  for (let i = 0; i < M; i++) list.push([at(i, 1.9), at(i + 1, 1.9), at(i + 1, -1.9), at(i, -1.9)]);
  parts.push(thin(part(smoothed(faces(outward(list))), C.ribbon), 0.5));
  if (bow) {
    // a bow at the back: two loops, a knot and two ends
    const y = HC + 0.1, z = -0.352;
    parts.push(thin(part(sph(0.03, 9, 7), C.ribbon, { y, z: z - 0.012, sz: 0.8 }), 0.6));
    for (const s of [-1, 1]) parts.push(
      thin(part(sph(0.052, 10, 7), C.ribbon, { x: s * 0.06, y: y + 0.012, z: z - 0.006, sy: 0.62, sz: 0.34, rz: s * 0.3 }), 0.6),
      thin(part(sph(0.07, 8, 7), C.ribbon, { x: s * 0.038, y: y - 0.085, z: z + 0.002, sx: 0.3, sz: 0.2, rz: s * 0.32 }), 0.6),
    );
  }
  return parts;
}

// --------------------------------------------------------------- the garland
const LEAF = made('leaf', '#4f9a45'), LEAF2 = made('leaf', '#3b7d3a');
/** The flowers in it, in the order they were threaded: [petals, heart, how many petals, size]. */
const BLOOMS = [['#ff8a1f', '#ffc12e', 9, 1.06], ['#fff7e6', '#ffc12e', 6, 0.94], ['#ec4a72', '#ffe08a', 7, 1], ['#ffc12e', '#e2701c', 9, 0.98], ['#fff7e6', '#ffc12e', 6, 0.9], ['#e23f34', '#ffd24a', 7, 1]];

/** One flower facing +z, its back at z = 0: a low dome with petals cut into its edge, and a heart. */
function bloom([col, heart, petals, size], r) {
  const n = petals * 2, pos = [V(0, 0, r * 0.52)], idx = [], rows = [[0.55, 0.5], [1, 0.2], [0.72, 0]];
  for (const [f, z] of rows) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = r * size * f * (i % 2 ? 1 - 0.24 * f : 1.06); pos.push(V(Math.cos(a) * k, Math.sin(a) * k, r * z)); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(0, 1 + i, 1 + j);
    for (let m = 0; m < 2; m++) { const a = 1 + m * n + i, b = 1 + m * n + j; idx.push(a, a + n, b, b, a + n, b + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return [thin(part(g, col), 0.55), flat(part(sph(r * 0.3, 8, 5), heart, { z: r * 0.5, sz: 0.55 }))];
}

/**
 * The garland: flowers and leaves threaded on a string, round behind the neck, over the shoulders and low on the chest.
 * `W` is the surface of all that is worn under it, a strap included; `roll`, how thick a scarf, a kerchief or a ruff
 * lies round the neck, [how far out it comes, how low on the chest], which it goes over. Torso space.
 */
export function flowerGarland(T, W, roll = null) {
  const LOW = 0.335, HIGH = 0.578, N = 72, R = 0.043, OFF = 0.013;
  // the string: down the front as any cord, held out over whatever is rolled round the neck
  let line = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU - PI, y = cordY(a, LOW, HIGH), lift = roll ? roll[0] * sstep(roll[1] - 0.05, roll[1] + 0.02, y) : 0;
    line.push({ p: W.point(a, y, OFF + lift), n: W.normal(a, y).clone() });
  }
  for (let k = 0; k < 5; k++) line = line.map((q, i) => { const b = line[(i + N - 1) % N], c = line[(i + 1) % N]; return { p: q.p.clone().multiplyScalar(2).add(b.p).add(c.p).multiplyScalar(0.25), n: q.n.clone().multiplyScalar(2).add(b.n).add(c.n).normalize() }; });
  const way = new THREE.CatmullRomCurve3(line.map((q) => q.p), true), long = way.getLength(), count = Math.round(long / (R * 1.52));
  T.push(rigid(thin(part(new THREE.TubeGeometry(way, 64, 0.011, 5, true), LEAF2), 0.4)));
  const out = V(0, 0, 0), M = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    // (the middle of the front is half way along)
    const u = (i / count + 0.5) % 1, t = way.getUtoTmapping(u), p = way.getPoint(t), along = way.getTangent(t), f = t * N, j = Math.floor(f) % N;
    out.copy(line[j].n).lerp(line[(j + 1) % N].n, f - Math.floor(f));
    out.addScaledVector(along, -out.dot(along)).normalize();
    const put = (parts, roll2, side, lean) => {
      // each turned a little its own way, to one side of the string or the other
      const x = along.clone(), y = V(0, 0, 0).crossVectors(out, x).normalize(), z = out.clone().addScaledVector(y, lean).normalize();
      x.crossVectors(y, z).normalize(); y.crossVectors(z, x);
      const g = group(parts, { rz: roll2 });
      g.applyMatrix4(M.makeBasis(x, y, z).setPosition(p.x + y.x * side, p.y + y.y * side, p.z + y.z * side));
      T.push(rigid(g));
    };
    const k = i % 2 ? 1 : -1;
    put(bloom(BLOOMS[i % BLOOMS.length], i === 0 ? R * 1.2 : R), i * 1.3, k * 0.006, k * 0.16);
    // a leaf out from under every other one, to either side
    if (i % 2 === 0) for (const s of [-1, 1]) put([thin(part(sph(0.03, 7, 5), s > 0 ? LEAF : LEAF2, { y: s * 0.04, z: 0.004, sx: 0.5, sz: 0.24, rz: s * -0.35 }), 0.45)], 0, 0, s * 0.1);
  }
}
