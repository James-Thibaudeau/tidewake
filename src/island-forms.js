// Island shapes (docs/shipped-plans.md, Phase 11): where an island's coast runs and how
// high its ground is at any point.
//
// A plain island is `round`: a lumpy circle, a radius for each angle (edgeFactor). It
// has no `I.form`, and its heights are the code the game has always had. A shaped island
// has `I.form` (shapeIsland): its coast is a signed distance built from a few primitives
// in the island's own units, and its ground rises with how far inland a point is, so the
// ridge follows the shape.
//
//   round      no form
//   cove       a round harbour behind a narrow mouth (I.bay): Archway Isle's, with its
//              cliffs and its arms, and plainer ones with sandy banks
//   crescent   a disc with an offset disc taken out: two low horns round a sheltered bowl
//   ring       an atoll: a low ring round a lagoon, with a pass through it
//   hook       one long arm curving round a sheltered bight, open to the sea
//
//   kidney     a bean: the plain island pushed in on one side
//   twin, teardrop, point, long, lobed, cluster, bar
//              outlines of their own (OUTLINES): a few discs and fat lines joined up
//
// Crescent, ring, hook and kidney are `carved`: the plain island with water cut out of
// it (SHAPES); they and the coves only ever take land away. The outlines can put land
// where a plain island had sea, so a save is checked for a boat or a quest spot caught
// on new ground when it loads (world.js, nearestWater).
//
// assignForms() gives every island its form: a few by name (SHAPED), the rest by seed,
// spread so that neighbours differ.
//
//   formSdf(I, x, z)        metres to the coast: negative on land, 0 at the waterline
//   islandHeight(I, x, z)   the ground (or the seabed, to -40)
//   drawnHeight(I)          the ground as its mesh draws it, in the island's own space: (lx, lz) => height
//   nearShore(I, x, z, r)   is a boat here close enough to land?
//   sheltered(I, x, z, m)   is this point in the island's own water (bowl, lagoon, bay, pass)?
//   coastPoint(I, a)        the point of the coast that lies at angle `a` from the centre
//   traceLoops(...)         closed lines of equal value on a grid (the chart's coastline)
//
// A shaped island also carries what is traced from it once, at load: `coasts` (every
// loop of its waterline), `coast` (the longest), `bands` (the chart's halo and inner
// colours, as lines of equal inland depth) and `form.spots` (named places for props).
//
// Pure: no three.js and no DOM, so tools/check.mjs can run it in Node.
import { noise2, fbm2, clamp, smoothstep, lerp, mulberry32 } from './util.js';

/** A round island's coast: its radius at an angle, as a fraction of `I.r`. */
export function edgeFactor(I, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const f = 0.84 + 0.24 * noise2(c * 1.1 + I.ox, s * 1.1 + I.oz, I.seed) +
    0.1 * noise2(c * 2.7 + I.oz, s * 2.7 + I.ox, I.seed + 5);
  if (!I.bay || !I.bay.arms) return f;
  // the two arms reach out either side of the bay's mouth
  const off = Math.abs(Math.atan2(Math.sin(ang - I.bay.a), Math.cos(ang - I.bay.a)));
  return Math.max(f, lerp(f, 1.02, 1 - smoothstep(0.3, 0.8, off)));
}

// ------------------------------------------------------------------- the cove
/**
 * A bay carved into an island (Archway Isle): a round harbour inside the
 * island, open to the sea through a narrow mouth where the arch stands, so
 * the island is a U. `a`: the way the mouth faces (atan2(z, x)).
 */
const BAY = { at: 0.5, r: 0.36 }; // Archway Isle's bay: its centre and radius, as fractions of the island's
/**
 * Any other cove: a bay `r` of the island's radius across, set back from the shore it
 * opens through by a rim at least `rim` metres (or `rimR` radii) thick, so the arms
 * beside the mouth are wide enough to draw. The mouth is `half` metres to either side:
 * wide enough for a pass 36 across and 5 deep between its banks. The bay keeps `heart`
 * of the way from the island's centre to that shore clear, so it doesn't eat the summit.
 */
const COVE = { r: 0.3, rim: 22, rimR: 0.13, half: 24, halfCliff: 22, heart: 0.2 };
function bayFor(I, a, arch) {
  const dx = Math.cos(a), dz = Math.sin(a);
  if (arch) { const c = BAY.at * I.r; return { a, dx, dz, x: I.x + dx * c, z: I.z + dz * c, r: BAY.r * I.r, half: 16, len: I.r * 1.6, steep: 3.5, arms: true }; }
  // cliffs only on rocky islands; elsewhere sandy banks, and a beach at the bay's head
  const cliffs = I.biome === 'rocky', edge = I.r * edgeFactor(I, a), rim = Math.max(COVE.rim, COVE.rimR * I.r);
  // the coast wobbles, so the rim is measured all round the bay: step the bay inland, and
  // shrink it when it reaches the island's heart, until the rim is whole everywhere
  let r = Math.min(COVE.r * I.r, (edge * (1 - COVE.heart) - rim) / 2), c = edge - r - rim;
  const thinnest = () => { let m = Infinity; for (let k = 0; k < 48; k++) { const t = (k / 48) * Math.PI * 2, px = dx * c + Math.cos(t) * r, pz = dz * c + Math.sin(t) * r, d = Math.hypot(px, pz); m = Math.min(m, I.r * edgeFactor(I, Math.atan2(pz, px)) - d); } return m; };
  for (let n = 0; n < 60 && thinnest() < rim; n++) { if (c - r > edge * COVE.heart) c -= 2; else r -= 2; }
  return { a, dx, dz, x: I.x + dx * c, z: I.z + dz * c, r, half: cliffs ? COVE.halfCliff : COVE.half, len: I.r * 1.6, steep: cliffs ? 3.5 : 1, arms: false };
}
/** Signed distance to a bay's water (negative inside the bay or its mouth). */
function baySdf(B, x, z) {
  const px = x - B.x, pz = z - B.z;
  const t = clamp(px * B.dx + pz * B.dz, 0, B.len);
  return Math.min(Math.hypot(px, pz) - B.r, Math.hypot(px - B.dx * t, pz - B.dz * t) - B.half);
}
/** Is (x, z) in the island's bay (or its mouth)? */
const inBay = (I, x, z) => !!I.bay && baySdf(I.bay, x, z) < 0;

// ------------------------------------------------------------- carved islands
/**
 * What every carved island shares. Land between the outer shore and the water cut out
 * of it would taper to nothing (a crescent's horn), so it stops where it is `end` of
 * the radius wide, its corners rounded by `tip`; what is left of its point is a sand
 * bar just under water (`bar`: its depth for each metre off the end). `wobble` keeps a
 * cut's shore from looking drawn with a compass. Cut water is a shelf `floor` deep that
 * shoals to its shore; `beach` is how far inland the beach runs. The hill is at most
 * `steep` times as high as its land is wide from shore to crest.
 */
export const CARVED = { end: 0.1, tip: 0.03, bar: 0.1, wobble: 0.05, floor: 8, beach: 0.085, steep: 0.6 };
/**
 * The carved forms, in fractions of the island's radius, x along the way the form faces.
 * `cuts`: discs ({ at, r }) and passes ({ at, to, w: metres to either side }) of water,
 * each a shelf that shoals over `shelf` metres (a pass shoals fast, so it is 5 deep for
 * 36 across). The hill is whole on the side away from the facing and `low` of itself on
 * the facing side. `mouth`: where the sheltered water meets the open sea.
 */
const SHAPES = {
  // two low horns round a bowl
  crescent: { cuts: [{ at: [0.42, 0], r: 0.72, shelf: 28 }], low: 0.2, mouth: [0.9, 0] },
  // an atoll: a lagoon a little off-centre, and one pass through the ring to it
  ring: { cuts: [{ at: [0.05, 0], r: 0.42, shelf: 16 }, { at: [0.3, 0], to: [1.4, 0], w: 30, shelf: 8 }], low: 0.45, mouth: [1.1, 0] },
  // a bean: a bite out of one side, open to the sea (no water of its own to sail into)
  kidney: { cuts: [{ at: [1.04, 0], r: 0.5, shelf: 28 }], low: 0.6, open: true },
  // a bight like a crescent's bowl, with most of one horn taken away: what is left is one long arm
  hook: { cuts: [{ at: [0.4, -0.08], r: 0.52, shelf: 20 }, { at: [0.8, 0.85], r: 0.62, shelf: 20 }], low: 0.3, mouth: [0.9, 0.5] },
};

/**
 * How far inside a carved island's cut water a point is (positive in the water, 0 on
 * its edge), and in `cutShelf` how deep that water's shelf is there.
 */
let cutShelf = 0;
function cutSdf(I, x, z) {
  const cuts = I.form.cuts;
  let inner = -Infinity;
  cutShelf = 0;
  for (let k = 0; k < cuts.length; k++) {
    const C = cuts[k], px = x - C.x, pz = z - C.z;
    let v;
    if (C.len === undefined) {
      const d = Math.hypot(px, pz) || 1e-6;
      v = C.r * (1 + CARVED.wobble * noise2((px / d) * 1.6 + I.oz, (pz / d) * 1.6 + I.ox, I.seed + 11 + k)) - d;
    } else {
      const t = clamp(px * C.ux + pz * C.uz, 0, C.len);
      v = C.r - Math.hypot(px - C.ux * t, pz - C.uz * t);
    }
    if (v > inner) inner = v;
    if (v > 0) cutShelf = Math.max(cutShelf, CARVED.floor * (1 - Math.exp(-v / C.shelf)));
  }
  return inner;
}
/** max(a, b) with the corner where they meet rounded off by `k` (a point of land becomes a round end). */
function roundMax(a, b, k) {
  const ua = a + k, ub = b + k;
  return Math.min(Math.max(ua, ub), 0) + Math.hypot(Math.max(ua, 0), Math.max(ub, 0)) - k;
}

/**
 * A carved island's coast from `outer` (metres outside the island's outer shore) and
 * `inner` (metres inside its cut water): land is inside the one and outside the other,
 * and only where the land between them is at least `F.end` wide. (The last term falls
 * twice as fast as the width grows, so it only matters near a horn's end.)
 */
const carvedSdf = (F, outer, inner) => roundMax(Math.max(outer, inner), 2 * (F.end + outer + inner), F.tip);

function carvedHeight(I, x, z, dx, dz, d) {
  const F = I.form, ang = Math.atan2(dz, dx), edge = I.r * edgeFactor(I, ang);
  const outer = d - edge, inner = cutSdf(I, x, z), sd = carvedSdf(F, outer, inner);
  if (sd >= 0) {
    // the open seabed as it always was; the cut water, a shallow shelf; a sand bar off each end
    const open = outer > 0 ? (outer / edge) * I.slopeOut : 0;
    return -Math.min(40, Math.max(open, cutShelf, Math.min(sd * CARVED.bar, CARVED.floor)));
  }
  // a and b: metres in from the outer shore and from the cut water's. Between them the
  // hill is a smooth arch (1 along the middle of the land), lower where the land is thin.
  const a = -outer, b = -inner, w = a + b, p = (4 * a * b) / (w * w), thick = Math.min(1, w / (2 * F.depth));
  const off = Math.abs(Math.atan2(Math.sin(ang - F.face - Math.PI), Math.cos(ang - F.face - Math.PI)));
  const hill = thick * lerp(1, F.low, smoothstep(0.7, 2, off));
  let h = F.peak * hill * Math.pow(p, I.exp) + fbm2(x * I.nf, z * I.nf, 4, I.seed) * I.rough * hill * smoothstep(0.12, 0.6, p);
  h = h * smoothstep(0, 10, -sd) + 1.3 * smoothstep(0, CARVED.beach * I.r, -sd);
  return h;
}

// ------------------------------------------------------------ outline islands
/**
 * Islands with an outline of their own, in fractions of the island's radius, x along the
 * way the form faces. Each is a few pieces joined up: a disc [x, z, r] or a fat line that
 * may taper [x, z, r, x2, z2, r2]. `blend`: how far the pieces melt into each other where
 * they meet. `flat`: the most its hill may rise, whatever the island's peak was (a sand bar).
 * Nothing reaches past 1.22 radii, so with the coast's wobble a form stays inside the
 * island's bound (1.32).
 */
const OUTLINES = {
  // two hills joined by a low sand neck
  twin: { blend: 0.1, pieces: [[-0.5, 0, 0.5], [0.56, 0.06, 0.4], [-0.2, 0, 0.13, 0.45, 0.05, 0.13]] },
  // round at one end, tapering to a tail
  teardrop: { blend: 0.1, pieces: [[-0.36, 0, 0.62, 0.92, 0, 0.1]] },
  // a round island with a long headland running out to a point
  point: { blend: 0.16, pieces: [[-0.22, 0, 0.66], [0.3, 0, 0.26, 1.08, 0.08, 0.09]] },
  // about three times as long as it is wide, with a bend
  long: { blend: 0.1, pieces: [[-0.88, 0.12, 0.3, 0, -0.1, 0.34], [0, -0.1, 0.34, 0.88, 0.14, 0.28]] },
  // five broad lobes round a middle
  lobed: { blend: 0.2, pieces: [[0, 0, 0.46], ...[0, 1, 2, 3, 4].map((k) => [Math.cos(k * 1.2566 + 0.3) * 0.58, Math.sin(k * 1.2566 + 0.3) * 0.58, 0.3])] },
  // three to five rocky knobs, joined under water or only just above it (placed by the island's seed)
  cluster: { blend: 0.1, knobs: true },
  // a low sand bar in a gentle arc, with a tail of sand
  bar: { blend: 0.06, flat: 4.5, pieces: [[-0.96, 0.22, 0.15, -0.3, -0.04, 0.2], [-0.3, -0.04, 0.2, 0.4, -0.04, 0.17], [0.4, -0.04, 0.17, 1.02, 0.26, 0.09]] },
};
/** What every outline shares: its coast's wobble (in radii), the thinnest a piece may be (metres to either side), how steep its hill may be. */
const OUTLINE = { wobble: 0.055, thin: 10, steep: 0.7, beach: 0.085 };

/** A cluster's knobs, from the island's seed: one in the middle of things and the rest round it. */
function knobs(I) {
  const rng = mulberry32(I.seed * 7919 + 31), n = 3 + Math.floor(rng() * 3), out = [], a0 = rng() * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    const a = a0 + (k / n) * Math.PI * 2 + (rng() - 0.5) * 0.5, d = k === 0 ? 0.12 : 0.5 + rng() * 0.22;
    out.push([Math.cos(a) * d, Math.sin(a) * d, k === 0 ? 0.36 : 0.22 + rng() * 0.12]);
  }
  return out;
}

/** Metres to an outline island's coast (negative on land): its pieces, melted together, with a lumpy edge. */
function outlineSdf(I, x, z) {
  const F = I.form, P = F.prims, k = F.blend;
  let sd = Infinity;
  for (let i = 0; i < P.length; i++) {
    const C = P[i], px = x - C.x, pz = z - C.z;
    const t = C.len ? clamp((px * C.ux + pz * C.uz) / C.len, 0, 1) : 0;
    const d = Math.hypot(px - C.ux * C.len * t, pz - C.uz * C.len * t) - (C.r + (C.r2 - C.r) * t);
    if (sd === Infinity) sd = d;
    else { const h = Math.max(k - Math.abs(sd - d), 0) / k; sd = Math.min(sd, d) - h * h * k * 0.25; }
  }
  return sd + F.wob * (noise2(x * F.wf + I.ox, z * F.wf + I.oz, I.seed) + 0.4 * noise2(x * F.wf * 2.6 + I.oz, z * F.wf * 2.6 + I.ox, I.seed + 5));
}

function outlineHeight(I, x, z) {
  const F = I.form, sd = outlineSdf(I, x, z);
  // the seabed falls away as steeply as a plain island's
  if (sd >= 0) return Math.max(-40, -sd * F.drop);
  // the ground rises with how far inland a point is, so the ridge runs down the middle of the shape
  const s = Math.min(1, -sd / F.depth);
  // (its lumps can lower the hill, but never by more than two thirds: no pond below the waterline)
  const hill = F.peak * Math.pow(s, I.exp), lumps = fbm2(x * I.nf, z * I.nf, 4, I.seed) * F.rough * smoothstep(0.06, 0.35, s);
  return 1.3 * smoothstep(0, OUTLINE.beach * I.r, -sd) + Math.max(hill + lumps, hill * 0.35);
}

// ------------------------------------------------------------ coast and height
/** Metres from (x, z) to island I's coast: negative on land, 0 at the waterline. */
export function formSdf(I, x, z) {
  const F = I.form;
  if (F && F.prims) return outlineSdf(I, x, z);
  const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz);
  const outer = d - I.r * edgeFactor(I, Math.atan2(dz, dx));
  if (!F) return outer;
  if (F.kind === 'cove') return Math.max(outer, -baySdf(I.bay, x, z));
  return carvedSdf(F, outer, cutSdf(I, x, z));
}

export function islandHeight(I, x, z) {
  const dx = x - I.x, dz = z - I.z;
  const d2 = dx * dx + dz * dz;
  if (d2 > I.bound2) return -40;
  const d = Math.sqrt(d2);
  if (I.form && I.form.prims) return outlineHeight(I, x, z);
  if (I.form && I.form.cuts) return carvedHeight(I, x, z, dx, dz, d);
  const edge = I.r * edgeFactor(I, Math.atan2(dz, dx));
  const s = 1 - d / edge;
  let h;
  if (s <= 0) h = Math.max(-40, s * I.slopeOut);
  else {
    h = I.peak * Math.pow(s, I.exp) + 1.3 * smoothstep(0, 0.1, s);
    h += fbm2(x * I.nf, z * I.nf, 4, I.seed) * I.rough * smoothstep(0.06, 0.35, s);
    if (I.crater) h -= smoothstep(0.8, 0.92, s) * I.peak * 0.3;
  }
  if (I.bay) {
    // sheer cliffs round the bay (sandy banks, where `steep` is gentle), except a
    // shingle beach at its head with a low basin rising behind it
    const B = I.bay, sd = baySdf(B, x, z), px = x - B.x, pz = z - B.z;
    const head = smoothstep(0.55, 0.85, -(px * B.dx + pz * B.dz) / Math.max(1, Math.hypot(px, pz)));
    const cliff = sd * B.steep, beach = sd < 22 ? sd * 0.45 : 9.9 + (sd - 22) * 2.5;
    h = Math.min(h, Math.max(-7, lerp(cliff, beach, head)));
  }
  return h;
}

/**
 * Is a boat at (x, z) close enough to island I's shore to land (within `range` of it,
 * from the sea or from inside a crescent's bowl)? Anywhere in a cove counts.
 */
export function nearShore(I, x, z, range) {
  const sd = formSdf(I, x, z);
  return (sd > -5 && sd < range) || inBay(I, x, z);
}

/**
 * Is (x, z) in island I's own water: a crescent's bowl, a lagoon or its pass, a hook's
 * bight, a cove or its mouth (or within `m` metres of it)? Not the open sea round it.
 */
export function sheltered(I, x, z, m = 0) {
  if (!I.form) return false;
  return I.form.cuts ? cutSdf(I, x, z) > -m : !!I.bay && baySdf(I.bay, x, z) < m;
}

/**
 * The point of island I's coast that lies at angle `a` from its centre, and the way out
 * to sea from there: { x, z, nx, nz }. On a plain island that is straight out along
 * the ray. On a shaped one the ray may start in the water (a crescent's centre is in its
 * bowl), so it is the traced coast's point nearest that bearing, the outermost if the ray
 * crosses the shore more than once.
 */
export function coastPoint(I, a) {
  if (!I.coasts) {
    const d = I.r * edgeFactor(I, a), nx = Math.cos(a), nz = Math.sin(a);
    return { x: I.x + nx * d, z: I.z + nz * d, nx, nz };
  }
  let best = null, score = Infinity;
  for (const L of I.coasts) for (let k = 0; k < L.length; k++) {
    const [x, z] = L[k], d = Math.hypot(x - I.x, z - I.z);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(z - I.z, x - I.x) - a), Math.cos(Math.atan2(z - I.z, x - I.x) - a)));
    const s = off * I.r - d * 0.15;
    if (s < score) { score = s; best = [L, k]; }
  }
  // the way out to sea: up the slope of the signed distance there
  const [x, z] = best[0][best[1]], gx = formSdf(I, x + 2, z) - formSdf(I, x - 2, z), gz = formSdf(I, x, z + 2) - formSdf(I, x, z - 2), gl = Math.hypot(gx, gz) || 1;
  return { x, z, nx: gx / gl, nz: gz / gl };
}

// ------------------------------------------------------------------- tracing
/**
 * Closed loops where a field crosses `level` (marching squares). `vals` holds the field
 * at the nodes of an n × n grid whose first node is (x0, z0) and whose squares are `step`
 * wide. Each loop is a list of [x, z] that keeps the higher side (the sea, for a signed
 * distance) at (tz, -tx) of its direction (tx, tz). So an island's shore and a lagoon's
 * inside it run opposite ways, and filling them together leaves the lagoon open. The
 * field must be above `level` all round the grid's edge. Biggest loop first.
 */
export function traceLoops(vals, n, x0, z0, step, level = 0) {
  const at = (i, j) => vals[j * n + i] - level;
  // a crossing on the edge from node (i, j) towards +x (side 0) or +z (side 1)
  const key = (i, j, side) => (j * n + i) * 2 + side;
  const point = (k) => {
    const side = k & 1, node = k >> 1, i = node % n, j = (node - i) / n;
    const a = at(i, j), b = side ? at(i, j + 1) : at(i + 1, j), t = a / (a - b);
    return [x0 + (i + (side ? 0 : t)) * step, z0 + (j + (side ? t : 0)) * step];
  };
  const next = new Map(); // crossing → the two crossings it joins
  const join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); } };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const c = (at(i, j) < 0 ? 1 : 0) | (at(i + 1, j) < 0 ? 2 : 0) | (at(i + 1, j + 1) < 0 ? 4 : 0) | (at(i, j + 1) < 0 ? 8 : 0);
    if (c === 0 || c === 15) continue;
    const B = key(i, j, 0), T = key(i, j + 1, 0), Lf = key(i, j, 1), R = key(i + 1, j, 1);
    if (c === 1 || c === 14) join(Lf, B);
    else if (c === 2 || c === 13) join(B, R);
    else if (c === 4 || c === 11) join(R, T);
    else if (c === 8 || c === 7) join(Lf, T);
    else if (c === 3 || c === 12) join(Lf, R);
    else if (c === 6 || c === 9) join(B, T);
    else if (c === 5) { join(Lf, T); join(B, R); }
    else { join(Lf, B); join(R, T); }
  }
  const loops = [], seen = new Set();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const ks = [];
    for (let k = start, from = -1; k !== undefined && !seen.has(k);) {
      seen.add(k); ks.push(k);
      const [a, b] = next.get(k), to = a !== from && !seen.has(a) ? a : b;
      from = k; k = seen.has(to) ? undefined : to;
    }
    if (ks.length < 6) continue;
    const pts = ks.map(point);
    let area = 0;
    for (let k = 0; k < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % pts.length]; area += ax * bz - bx * az; }
    // the higher side (the sea) belongs at (tz, -tx) of a step (tx, tz): look half a
    // square that way from the first step, and turn the loop round if that is land
    const [ax, az] = pts[0], [bx, bz] = pts[1], tl = Math.hypot(bx - ax, bz - az) || 1;
    const sx = (ax + bx) / 2 + ((bz - az) / tl) * step * 0.5, sz = (az + bz) / 2 - ((bx - ax) / tl) * step * 0.5;
    const fi = clamp((sx - x0) / step, 0, n - 1.001), fj = clamp((sz - z0) / step, 0, n - 1.001), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    if (lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) < 0) pts.reverse();
    loops.push(Object.assign(pts, { area: Math.abs(area) / 2 }));
  }
  return loops.sort((a, b) => b.area - a.area);
}

/** The furthest inland a point of island I gets, in metres. */
function inlandDepth(I) {
  let deep = 1;
  if (I.form.cuts) {
    // half the land's width where it is widest: the hill's crest is that far from both shores
    for (let k = 0; k < 240; k++) {
      const a = (k / 240) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), edge = I.r * edgeFactor(I, a);
      for (let d = edge; d > 0; d -= 3) {
        const b = -cutSdf(I, I.x + c * d, I.z + s * d);
        if (b > 0) deep = Math.max(deep, Math.min(edge - d, b));
      }
    }
    return deep;
  }
  for (let k = 0; k < 3000; k++) {
    const a = k * 2.399963, d = I.r * 1.2 * Math.sqrt((k + 0.5) / 3000);
    deep = Math.max(deep, -formSdf(I, I.x + Math.cos(a) * d, I.z + Math.sin(a) * d));
  }
  return deep;
}

/** Trace a shaped island's coast and the chart's bands from its signed distance. */
function traceIsland(I) {
  const F = I.form, halo = I.r * 0.1, half = I.bound + halo + 8;
  const step = clamp(I.r / 50, 2, 6), n = Math.ceil((half * 2) / step) + 3, x0 = I.x - half - step, z0 = I.z - half - step;
  const vals = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) vals[j * n + i] = formSdf(I, x0 + i * step, z0 + j * step);
  const trace = (level) => traceLoops(vals, n, x0, z0, step, level);
  I.coasts = trace(0);
  I.coast = I.coasts[0];
  // the chart draws a plain island's coast at these scales about its centre; a shaped
  // one's are lines of equal inland depth, which also work round a bowl or a lagoon
  I.bands = { 1.12: trace(halo), 1: I.coasts, 0.72: trace(-0.28 * F.depth), 0.4: trace(-0.6 * F.depth) };
}

/** Out from `shore` along (dx, dz) to water 2.6 deep, and a little further: where a treasure lies. */
function treasureOff(I, shore, dx, dz, far) {
  let t = 0;
  while (t < far && islandHeight(I, shore.x + dx * t, shore.z + dz * t) > -2.6) t += 1;
  return { x: shore.x + dx * (t + 2), z: shore.z + dz * (t + 2) };
}

/**
 * Named places on an island with water of its own, for props, the gallery and the check:
 * `bowl` (the middle of that water), `shore` (the middle of its far shore), `mouth` (where
 * it meets the open sea) and `treasure` (in it, just off that shore). A crescent also has
 * `horns`, the tips of its two.
 */
function findSpots(I) {
  const F = I.form, dx = Math.cos(F.face), dz = Math.sin(F.face);
  if (I.bay) {
    const B = I.bay, shore = { x: B.x - dx * B.r, z: B.z - dz * B.r };
    F.spots = { shore, bowl: { x: B.x, z: B.z }, mouth: { x: I.x + dx * I.r * 1.1, z: I.z + dz * I.r * 1.1 } };
    F.spots.treasure = treasureOff(I, shore, dx, dz, B.r);
    return;
  }
  // from the first cut's centre back to its far shore
  let d = 0;
  while (d < I.r * 2 && formSdf(I, F.x - dx * d, F.z - dz * d) > 0) d += 1;
  const shore = { x: F.x - dx * d, z: F.z - dz * d };
  if (F.kind === 'crescent') {
    const horns = [null, null];
    for (const [x, z] of I.coast) {
      const px = x - I.x, pz = z - I.z, along = px * dx + pz * dz, side = px * -dz + pz * dx > 0 ? 1 : 0;
      if (!horns[side] || along > horns[side].along) horns[side] = { x, z, along };
    }
    const mouth = { x: (horns[0].x + horns[1].x) / 2, z: (horns[0].z + horns[1].z) / 2 };
    F.spots = { shore, horns: horns.map((H) => ({ x: H.x, z: H.z })), mouth, bowl: { x: (shore.x + mouth.x) / 2, z: (shore.z + mouth.z) / 2 } };
  } else {
    const [mx, mz] = SHAPES[F.kind].mouth;
    F.spots = { shore, bowl: { x: F.x, z: F.z }, mouth: { x: I.x + (mx * dx - mz * dz) * I.r, z: I.z + (mx * dz + mz * dx) * I.r } };
  }
  F.spots.treasure = treasureOff(I, shore, dx, dz, d);
}

/**
 * Give island I a shape. `kind`: a form's name (FORMS); `face`: the way
 * its mouth, horns or pass open (atan2(z, x); from the island's seed if it isn't given).
 * `arch`: Archway Isle's own cove. Draws nothing from the world's rng(), and never
 * reaches past the island's bound, so nothing else in the world moves.
 */
export function shapeIsland(I, kind, face, arch = false) {
  face ??= ((I.seed * 0.6180339887) % 1) * Math.PI * 2;
  if (kind === 'cove') {
    I.bay = bayFor(I, face, arch);
    // Archway's shallows and foam are still rings round its outer shore, and its treasure stays where it was
    I.form = { kind, face, rings: arch };
  } else if (SHAPES[kind]) {
    const S = SHAPES[kind], dx = Math.cos(face), dz = Math.sin(face);
    const at = ([lx, lz]) => [I.x + (lx * dx - lz * dz) * I.r, I.z + (lx * dz + lz * dx) * I.r];
    const cuts = S.cuts.map((C) => {
      const [x, z] = at(C.at);
      if (!C.to) return { x, z, r: C.r * I.r, shelf: C.shelf };
      const [x2, z2] = at(C.to), len = Math.hypot(x2 - x, z2 - z);
      return { x, z, r: C.w, shelf: C.shelf, ux: (x2 - x) / len, uz: (z2 - z) / len, len };
    });
    // (x, z, r: the first cut, the form's main water)
    I.form = { kind, face, cuts, x: cuts[0].x, z: cuts[0].z, r: cuts[0].r, low: S.low, end: CARVED.end * I.r, tip: CARVED.tip * I.r, depth: 1, peak: I.peak };
  } else if (OUTLINES[kind]) {
    const O = OUTLINES[kind], dx = Math.cos(face), dz = Math.sin(face), thin = OUTLINE.thin;
    const prims = (O.knobs ? knobs(I) : O.pieces).map(([lx, lz, r, lx2 = lx, lz2 = lz, r2 = r]) => {
      const x = I.x + (lx * dx - lz * dz) * I.r, z = I.z + (lx * dz + lz * dx) * I.r, x2 = I.x + (lx2 * dx - lz2 * dz) * I.r, z2 = I.z + (lx2 * dz + lz2 * dx) * I.r;
      const len = Math.hypot(x2 - x, z2 - z);
      return { x, z, r: Math.max(thin, r * I.r), r2: Math.max(thin, r2 * I.r), len, ux: len ? (x2 - x) / len : 0, uz: len ? (z2 - z) / len : 0 };
    });
    I.form = { kind, face, prims, blend: O.blend * I.r, wob: OUTLINE.wobble * I.r, wf: 1 / (0.5 * I.r), drop: I.slopeOut / (0.84 * I.r), depth: 1, peak: I.peak, rough: I.rough, adds: true };
  } else throw new Error(`no island form called '${kind}'`);
  I.form.depth = inlandDepth(I);
  if (I.form.prims) {
    // a hill no steeper than its land is wide, and a sand bar stays a sand bar
    I.form.peak = Math.min(I.peak, OUTLINE.steep * I.form.depth, OUTLINES[kind].flat ?? Infinity);
    I.form.rough = 2 + I.form.peak * 0.12;
  }
  // a hill no steeper than its land is wide: a thin ring is a low one, whatever the island's peak was
  if (I.form.cuts) I.form.peak = Math.min(I.peak, CARVED.steep * I.form.depth);
  traceIsland(I);
  if (!arch && !I.form.prims && !SHAPES[kind]?.open) findSpots(I);
}

/**
 * An island's terrain as its mesh draws it (world.js buildTerrain's grid, each square
 * split corner to corner the same way), in island space: what is laid on the
 * ground has to follow the triangles, not the smooth height they sample.
 */
export function drawnHeight(I) {
  const B = I.r * 1.3, seg = clamp(Math.round((B * 2) / (I.r > 200 ? 5 : 4)), 40, 160), S = (2 * B) / seg, memo = new Map();
  const at = (i, j) => {
    const k = j * (seg + 1) + i;
    let h = memo.get(k);
    if (h === undefined) memo.set(k, (h = Math.max(-8, islandHeight(I, I.x - B + i * S, I.z - B + j * S))));
    return h;
  };
  return (lx, lz) => {
    const fx = (lx + B) / S, fz = (lz + B) / S, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= seg || j >= seg) return -8;
    const u = fx - i, v = fz - j, a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
  };
}

/**
 * The islands whose form is chosen by hand, by name: the form, and the way it faces (from
 * the island's seed where none is given). Moon Island's horns open east, where the moon
 * rises (sky.js, moonDir), so from the bowl it comes up between them. The eight after it
 * were picked to judge the forms with water (Phase 11.2). Saffron Reach is where
 * Saltmarsh's town will go (Phase 13): a long island, laid so that one long shore, and
 * the fishing jetty on it, faces Saltmarsh Harbor (`toward`: the island it lies across
 * the way to). (Archway Isle is given its cove where it is placed, in world.js.)
 */
export const SHAPED = {
  'Moon Island': { form: 'crescent', face: 0, moonflowers: true },
  'Rook Isle': { form: 'crescent' },
  'Pumice Atoll': { form: 'ring' },
  'Lagoon Atoll': { form: 'ring' },
  'Shell Heights': { form: 'cove' },
  'Saffron Cove': { form: 'cove' },
  'Cobalt Isle': { form: 'cove' },
  'Tern Crag': { form: 'hook' },
  'Kelp Island': { form: 'hook' },
  'Saffron Reach': { form: 'long', across: 'Saltmarsh Harbor' },
};

/**
 * Every form but `round`, and how often the spread reaches for it. About a quarter of
 * the islands stay round (the ports, the landmarks and the islands with a crater among
 * them), about one in six has water to sail into, and the rest are spread over the
 * others.
 */
export const FORMS = { crescent: 12, ring: 10, cove: 9, hook: 10, twin: 9, kidney: 8, teardrop: 9, point: 9, long: 8, lobed: 9, cluster: 8, bar: 6 };
/** The forms with water of their own to sail into: only for islands this big, and only in plain sea. */
export const WATER_FORMS = ['crescent', 'ring', 'cove', 'hook'];
/** A name that fits can pick its form, when the size and the spread allow it. */
const NAME_HINTS = { Moon: 'crescent', Atoll: 'ring', Lagoon: 'ring', Cove: 'cove', Point: 'point', Reach: 'long' };
/** The spread's rules: no two islands this close share a form; the sizes forms need; how often a free island stays round. */
export const SPREAD = { apart: 1500, small: 60, smallForms: ['twin', 'teardrop', 'cluster', 'bar'], water: 105, round: 2, roundSmall: 8 };

/**
 * Give every island its form (Phase 11). Ports, landmarks and islands with a crater
 * keep the plain round shape; the islands in SHAPED take theirs; the rest go in id
 * order, each taking a form from its seed, skipping any already used within 1.5 km, so
 * wherever you sail the islands in sight differ. `calm(I)`: is the sea round island I
 * plain (a form with water of its own isn't put in rough water)? Draws nothing from the
 * world's rng(), so nothing in the world moves.
 */
export function assignForms(islands, calm) {
  const free = (I) => !I.port && !I.landmark && !I.crater && !I.form;
  for (const I of islands) {
    const S = SHAPED[I.name];
    if (!S || !free(I)) continue;
    let face = S.face;
    if (S.across) { const T = islands.find((K) => K.name === S.across); if (T) face = Math.atan2(T.z - I.z, T.x - I.x) + Math.PI / 2; }
    shapeIsland(I, S.form, face);
    if (S.moonflowers) I.moonflowers = true;
  }
  for (const I of islands) {
    if (!free(I)) continue;
    const taken = new Set(islands.filter((K) => K !== I && K.form && Math.hypot(K.x - I.x, K.z - I.z) < SPREAD.apart).map((K) => K.form.kind));
    const small = I.r < SPREAD.small, wet = I.r >= SPREAD.water && calm(I);
    const can = (kind) => !taken.has(kind) && (small ? SPREAD.smallForms.includes(kind) : wet || !WATER_FORMS.includes(kind));
    const hint = NAME_HINTS[(I.name || '').split(' ').find((w) => NAME_HINTS[w])];
    let kind = hint && can(hint) ? hint : null;
    if (!kind) {
      const kinds = Object.keys(FORMS).filter(can);
      let roll = ((I.seed * 0.7548776662) % 1) * (kinds.reduce((t, k) => t + FORMS[k], 0) + (small ? SPREAD.roundSmall : SPREAD.round));
      for (const k of kinds) { roll -= FORMS[k]; if (roll < 0) { kind = k; break; } }
    }
    if (kind) shapeIsland(I, kind);
  }
}
