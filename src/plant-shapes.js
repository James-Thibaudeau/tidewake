// The shapes of the trees that grow on the islands (pure): each kind as a list of parts, full (`treeParts(kind)`: what you stand under,
// built by props.js with three.js's own shapes) and light (`treeParts(kind, true)`: the same tree with far fewer faces, for where it is a few
// dozen pixels high: plants.js). Both are written in the same lines, so what is changed on one is changed on the other.
// `meshOf(parts)` lays a list out as plain numbers, for the light trees in the game and for the `trees` check, which holds each light one to
// its full one's height, spread and paint.
import { landSurface } from './land-surfaces.js';
import { surfOf } from './render/surfaces.js';

const TAU = Math.PI * 2;
/** What a frond is (it colours itself, so it is told), and its two greens, at the stem and out from there. */
export const FROND = { surf: 'leaf', along: 1 };
export const FROND_PAINT = ['#2c8a3c', '#72d35c'];

// A part is a shape, its paint and where it stands (`t`: props.js, part). A light tree's tubes and cones may be left `open` where nobody sees in.
const tube = (top, bottom, h, sides, color, t = {}, more = {}) => ({ is: 'tube', top, bottom, h, sides, color, t, ...more });
const blob = (r, detail, color, t) => ({ is: 'blob', r, detail, color, t });
const skirt = (r, h, segs, color, t, more = {}) => ({ is: 'skirt', r, h, segs, color, t, ...more });
const frond = (len, droop, lift, segs, t) => ({ is: 'frond', len, droop, lift, segs, color: null, t: { ...FROND, ...t } });

// A ball with 20 faces for one with 80: drawn out a little, so that what it covers is the same.
const FEWER = 1.07;
const ball = (light, r, detail, color, t) => (light && detail ? blob(r * FEWER, 0, color, t) : blob(r, detail, color, t));

function palm(light) {
  const parts = [], segs = 8, H = 6.6, sides = light ? 3 : 7;
  // ringed, curving trunk built from short frustums
  let px = 0, py = 0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs, x0 = t0 * t0 * 1.5, x1 = t1 * t1 * 1.5;
    const dy = H / segs, dx = x1 - x0, len = Math.hypot(dx, dy), r0 = 0.38 - t0 * 0.17, r1 = 0.38 - t1 * 0.17;
    parts.push(tube(r1 * 0.92, r0 * 1.06, len * 1.02, sides, i % 2 ? '#9b7650' : '#87653f', { x: (x0 + x1) / 2, y: py + dy / 2, rz: -Math.atan2(dx, dy) }, { open: light }));
    px = x1; py += dy;
  }
  // fronds, and a couple of upright young ones
  for (let i = 0; i < 9; i++) parts.push(frond(3.4 + (i % 3) * 0.35, 2.2 + (i % 2) * 0.6, 0.9, light ? 4 : 8, { x: px, y: py - 0.1, ry: (i / 9) * Math.PI * 2 + (i % 2) * 0.2, rz: (i % 3 - 1) * 0.12 }));
  for (let i = 0; i < 3; i++) parts.push(frond(2.0, 0.4, 1.3, light ? 3 : 8, { x: px, y: py, ry: i * 2.1 + 0.5, rz: 0.7 }));
  parts.push(blob(0.32, 0, '#5a3f26', { x: px, y: py - 0.05, sy: 0.7 }));
  if (!light) for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    parts.push(blob(0.24, 0, i % 2 ? '#6b4a2a' : '#7d5a32', { x: px + Math.cos(a) * 0.32, y: py - 0.35, z: Math.sin(a) * 0.32 }));
  }
  return parts;
}

function trunkWithBranches(light, h, r, color) {
  const S = light ? 4 : 7, B = light ? 3 : 5, o = { open: light };
  return [
    tube(r * 0.7, r, h, S, color, { y: h / 2, surf: 'bark' }, o),
    tube(0.08, 0.14, 1.4, B, color, { x: 0.45, y: h * 0.8, rz: -0.9, surf: 'bark' }, o),
    tube(0.07, 0.12, 1.2, B, color, { x: -0.4, y: h * 0.72, z: 0.2, rz: 0.95, surf: 'bark' }, o),
  ];
}

const CLUMPS = [
  [0, 0.2, 0, 1.7, 1], [1.15, -0.25, 0.45, 1.15, 1], [-1.05, -0.2, -0.35, 1.2, 1],
  [0.2, -0.35, 1.1, 1.05, 0], [-0.35, -0.3, -1.1, 1.0, 0], [0.35, 1.05, -0.15, 1.05, 1],
];
const canopy = (light, cy, scale, dark, mid, pale) => CLUMPS.map(([x, y, z, r, detail]) => {
  const top = y > 0.5;
  return ball(light, r * scale, detail, top ? pale : mid, { x: x * scale, y: cy + y * scale, z: z * scale, sy: 0.88, c2: dark, split: top ? 0.3 : 0.45 });
});

const roundTree = (light) => [...trunkWithBranches(light, 2.9, 0.38, '#7a5a3a'), ...canopy(light, 3.9, 1.0, '#3a8f38', '#55b546', '#7fd35f')];

// a maple in autumn, for the russet isles past the edge of the chart (24.4): a wide, low crown, red or gold
const maple = (light) => [...trunkWithBranches(light, 2.6, 0.34, '#5e4030'), ...canopy(light, 3.6, 1.0, '#9a2a20', '#c9452c', '#ec7442')];
const goldMaple = (light) => [...trunkWithBranches(light, 2.6, 0.34, '#5e4030'), ...canopy(light, 3.6, 1.0, '#b06a1c', '#dc9a2c', '#f4c64a')];

const FRUIT = [[0.9, 3.0, 0.9], [-0.8, 3.3, 0.7], [0.3, 2.9, -1.0], [-1.0, 3.6, -0.5], [1.2, 3.7, -0.2], [0.1, 4.5, 0.9], [-0.4, 2.8, 1.1]];
const fruitTree = (light) => [
  ...trunkWithBranches(light, 2.5, 0.32, '#80603d'), ...canopy(light, 3.4, 0.85, '#3f9a3a', '#5fbf4a', '#86d865'),
  ...FRUIT.map(([x, y, z], i) => blob(0.2, light ? -1 : 0, i % 3 ? '#e8473a' : '#ff9a2e', { x, y, z })),
];

const birch = (light) => [
  // (a birch's marks go round it, not up it)
  tube(0.16, 0.24, 4.6, light ? 4 : 7, '#efeae0', { y: 2.3, along: 2 }, { open: light }),
  ...[[0.8, 0.5], [1.7, 0.35], [2.6, 0.45], [3.4, 0.3]].map(([y, w]) => tube(0.235 - y * 0.015, 0.24 - y * 0.015, 0.09, light ? 3 : 7, '#3b3633', { y }, { open: true, from: w * 6, round: 2.2 })),
  ball(light, 1.1, 1, '#a3d860', { y: 4.4, sy: 1.35, c2: '#6fb54a', split: 0.4 }),
  blob(0.8, 0, '#b4e070', { x: 0.6, y: 5.3, z: 0.2, sy: 1.3, c2: '#79bd50' }),
  blob(0.75, 0, '#94cf58', { x: -0.55, y: 3.8, z: -0.3, sy: 1.3, c2: '#64a843' }),
];

const TIERS = [[1.9, 2.0, 2.0], [1.55, 1.9, 3.0], [1.2, 1.8, 3.95], [0.8, 1.6, 4.85]];
const pine = (light, snow = false) => [
  tube(0.18, 0.3, 1.8, light ? 3 : 6, '#6e4f33', { y: 0.9 }, { open: light }),
  ...TIERS.flatMap(([r, h, y], i) => [
    skirt(r, h, 10, snow ? '#3f7d5a' : '#2f8a4c', { y, ry: i * 0.3, c2: snow ? '#2b5c44' : '#1f6a3a', split: 0.3 }, { spare: light }),
    ...(snow ? [skirt(r * 0.62, h * 0.45, 10, '#f4f8ff', { y: y + h * 0.3, ry: i * 0.3 + 0.3 }, { open: light })] : []),
  ]),
];

const TREES = { palm, roundTree, maple, goldMaple, fruitTree, birch, pine, snowPine: (light) => pine(light, true) };
/** The kinds with a light shape. (A dead tree is few faces as it is.) */
export const TREE_KINDS = Object.keys(TREES);
/** Tree `kind` as parts, full or light. */
export const treeParts = (kind, light = false) => TREES[kind](light);

/** A frond's teeth on its upper side, one side and the other from the stem out: { points: [[x, y, z] × 3], k: 0-1 from the first green to the second }. `segs`: how many a side. */
export function frondTeeth(len, droop, lift, segs = 8) {
  const spine = (u) => [u * len, Math.sin(u * Math.PI * 0.8) * lift - u * u * droop, 0];
  const width = (u) => 0.85 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)), 0.7);
  // (eight teeth a side as it grows, the first three dark; fewer take the paint of those they stand for)
  const pale = (i) => { let k = 0; for (let j = 0; j < 8; j++) k += Math.max(0, Math.min((i + 1) / segs, (j + 1) / 8) - Math.max(i / segs, j / 8)) * segs * (j > 2 ? 1 : 0.25); return k; };
  const out = [];
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs, u1 = (i + 1) / segs, s0 = spine(u0), s1 = spine(u1), sm = spine(Math.min(1, u1 + 0.06));
    for (const side of [1, -1]) {
      const w = width((u0 + u1) / 2) * (i % 2 ? 1 : 0.85), L = [sm[0], sm[1] - 0.25 * w, side * w];
      out.push({ k: segs === 8 ? (i > 2 ? 1 : 0.25) : pale(i), points: side > 0 ? [s0, s1, L] : [s0, L, s1] });
    }
  }
  return out;
}
/** How a skirt's rim goes in and out: a corner's share of the radius, and how much it is lifted. */
export const scallop = (k) => (k % 2 ? [0.72, 0.18] : [1, 0]);

// ------------------------------------------------------------------ as plain numbers
const channel = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const paint = (hex) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const G = (1 + Math.sqrt(5)) / 2;
const ICO = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(unit);
const ICO_FACES = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCT_FACES = [0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2];

/** A ball of 8 faces (detail -1), 20 (0) or 80 (1), lit as round. */
function ballMesh(detail) {
  let at = detail < 0 ? OCT : ICO, faces = detail < 0 ? OCT_FACES : ICO_FACES;
  if (detail > 0) {
    const points = [...at], mids = new Map(), next = [];
    const mid = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!mids.has(k)) { mids.set(k, points.length); points.push(unit([0, 1, 2].map((i) => at[a][i] + at[b][i]))); } return mids.get(k); };
    for (let i = 0; i < faces.length; i += 3) { const [a, b, c] = faces.slice(i, i + 3), ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
    at = points; faces = next;
  }
  return { at, normal: at, index: faces };
}

/** One part in its own space: { at: points, normal, index, color (a point; else the part's) }. */
function solidOf(p) {
  const at = [], normal = [], index = [];
  if (p.is === 'blob') { const B = ballMesh(p.detail); return { at: B.at.map((q) => q.map((v) => v * p.r)), normal: B.normal, index: B.index }; }
  if (p.is === 'frond') {
    const [stem, out] = FROND_PAINT.map(paint), color = [];
    for (const { k, points: [a, b, c] } of frondTeeth(p.len, p.droop, p.lift, p.segs)) for (const T of [[a, b, c], [a, c, b]]) { // (and its back)
      const n = unit(cross(minus(T[1], T[0]), minus(T[2], T[0])));
      for (const q of T) { index.push(at.length); at.push(q); normal.push(n); color.push(stem.map((v, i) => v + (out[i] - v) * k)); }
    }
    return { at, normal, index, color };
  }
  if (p.is === 'tube') {
    const n = p.sides, from = p.from || 0, round = p.round || TAU, slope = (p.bottom - p.top) / p.h, ring = [];
    for (let i = 0; i <= n; i++) { const a = from + (i / n) * round; ring.push([Math.sin(a), Math.cos(a)]); }
    for (const [r, y] of [[p.top, p.h / 2], [p.bottom, -p.h / 2]]) for (const [s, c] of ring) { at.push([r * s, y, r * c]); normal.push(unit([s, slope, c])); }
    for (let i = 0; i < n; i++) { const a = i, b = i + n + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    if (!p.open) for (const [r, y, up] of [[p.top, p.h / 2, 1], [p.bottom, -p.h / 2, -1]]) {
      const o = at.length;
      for (let i = 0; i < n; i++) { at.push([r * ring[i][0], y, r * ring[i][1]]); normal.push([0, up, 0]); }
      for (let i = 1; i < n - 1; i++) index.push(o, ...(up > 0 ? [o + i, o + i + 1] : [o + i + 1, o + i]));
    }
    return { at, normal, index };
  }
  // a skirt: a cone whose rim goes in and out. (`spare`: its underside in as few faces as will do; `open`: none)
  const n = p.segs, rim = [], tip = [0, p.h / 2, 0], faces = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, z = Math.cos(a), x = Math.sin(a), [f, up] = scallop(((Math.round(Math.atan2(z, x) / (TAU / n)) % 2) + 2) % 2); rim.push([p.r * x * f, -p.h / 2 + up, p.r * z * f]); }
  for (let i = 0; i < n; i++) faces.push(cross(minus(rim[i + 1], rim[i]), minus(tip, rim[i])));
  rim.forEach((q, i) => { const a = faces[i - 1] || [0, 0, 0], b = faces[i] || [0, 0, 0]; at.push(q); normal.push(unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]])); });
  for (let i = 0; i < n; i++) { index.push(i, i + 1, at.length); at.push(tip); normal.push(unit(faces[i])); }
  if (!p.open) {
    const o = at.length, inner = rim.findIndex((q) => q[1] > -p.h / 2 + 0.1) % 2;
    for (let i = 0; i < n; i++) { at.push(rim[i]); normal.push([0, -1, 0]); }
    if (p.spare) {
      const ins = [...Array(n / 2).keys()].map((i) => i * 2 + inner);
      for (const i of ins) index.push(o + i, o + (i + 2) % n, o + (i + 1) % n);
      for (let k = 1; k < ins.length - 1; k++) index.push(o + ins[0], o + ins[k + 1], o + ins[k]);
    } else { at.push([0, -p.h / 2, 0]); normal.push([0, -1, 0]); for (let i = 0; i < n; i++) index.push(o + n, o + (i + 1) % n, o + i); }
  }
  return { at, normal, index };
}

/** The turn of a part (three.js's own order, XYZ), as three rows. */
function turnOf({ rx = 0, ry = 0, rz = 0 }) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]];
}
const dot = (r, q) => r[0] * q[0] + r[1] * q[1] + r[2] * q[2];
const ease = (v, a, b) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** `parts` as one shape: { position, normal, color (linear), surf (surfaces.js), index }, plain arrays. */
export function meshOf(parts) {
  const M = { position: [], normal: [], color: [], surf: [], index: [] };
  for (const p of parts) {
    const S = solidOf(p), t = p.t, scale = [t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.s ?? 1], R = turnOf(t), o = M.position.length / 3;
    const ys = S.at.map((q) => q[1]), low = Math.min(...ys), tall = Math.max(1e-6, Math.max(...ys) - low), top = p.color && paint(p.color), under = t.c2 && paint(t.c2), split = t.split ?? 0.42, soft = t.soft ?? 0.08;
    const put = S.at.map((q) => { const v = q.map((c, i) => c * scale[i]); return [dot(R[0], v) + (t.x || 0), dot(R[1], v) + (t.y || 0), dot(R[2], v) + (t.z || 0)]; });
    const span = [0, 1, 2].map((i) => Math.max(...put.map((q) => q[i])) - Math.min(...put.map((q) => q[i]))), longest = span[1] >= span[0] && span[1] >= span[2] ? 1 : span[2] > span[0] ? 2 : 0;
    const [name, axis] = landSurface(p.color, t) || ['plain', 0];
    put.forEach((q, i) => {
      const n = S.normal[i].map((c, k) => c / scale[k]);
      M.position.push(...q);
      M.normal.push(...unit([dot(R[0], n), dot(R[1], n), dot(R[2], n)]));
      const k = under ? ease((S.at[i][1] - low) / tall, split - soft, split + soft) : 1;
      M.color.push(...(S.color ? S.color[i] : under ? top.map((v, c) => under[c] + (v - under[c]) * k) : top));
      M.surf.push(surfOf(name, axis ?? longest));
    });
    for (const i of S.index) M.index.push(o + i);
  }
  return M;
}
