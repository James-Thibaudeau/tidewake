// Island shapes (docs/feature-plan.md, Phase 11): where an island's coast runs and how
// high its ground is at any point.
//
// A plain island is `round`: a lumpy circle, a radius for each angle (edgeFactor). It
// has no `I.form`, and its heights are the code the game has always had. A shaped island
// has `I.form` (shapeIsland): its coast is a signed distance built from a few primitives
// in the island's own units, and its ground rises with how far inland a point is, so the
// ridge follows the shape.
//
//   round      no form
//   cove       Archway Isle's bay (I.bay): a round harbour behind a narrow mouth
//   crescent   a disc with an offset disc taken out: two low horns round a sheltered bowl
//
//   formSdf(I, x, z)        metres to the coast: negative on land, 0 at the waterline
//   islandHeight(I, x, z)   the ground (or the seabed, to -40)
//   nearShore(I, x, z, r)   is a boat here close enough to land?
//   coastPoint(I, a)        the point of the coast that lies at angle `a` from the centre
//   traceLoops(...)         closed lines of equal value on a grid (the chart's coastline)
//
// A shaped island also carries what is traced from it once, at load: `coasts` (every
// loop of its waterline), `coast` (the longest), `bands` (the chart's halo and inner
// colours, as lines of equal inland depth) and `form.spots` (named places for props).
//
// Pure: no three.js and no DOM, so tools/check.mjs can run it in Node.
import { noise2, fbm2, clamp, smoothstep, lerp } from './util.js';

/** A round island's coast: its radius at an angle, as a fraction of `I.r`. */
export function edgeFactor(I, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const f = 0.84 + 0.24 * noise2(c * 1.1 + I.ox, s * 1.1 + I.oz, I.seed) +
    0.1 * noise2(c * 2.7 + I.oz, s * 2.7 + I.ox, I.seed + 5);
  if (!I.bay) return f;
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
const BAY = { at: 0.5, r: 0.36 }; // the bay's centre and radius, as fractions of the island's
function bayFor(I, a) {
  const dx = Math.cos(a), dz = Math.sin(a), c = BAY.at * I.r;
  return { a, dx, dz, x: I.x + dx * c, z: I.z + dz * c, r: BAY.r * I.r, half: 16, len: I.r * 1.6 };
}
/** Signed distance to a bay's water (negative inside the bay or its mouth). */
function baySdf(B, x, z) {
  const px = x - B.x, pz = z - B.z;
  const t = clamp(px * B.dx + pz * B.dz, 0, B.len);
  return Math.min(Math.hypot(px, pz) - B.r, Math.hypot(px - B.dx * t, pz - B.dz * t) - B.half);
}
/** Is (x, z) in the island's bay (or its mouth)? */
const inBay = (I, x, z) => !!I.bay && baySdf(I.bay, x, z) < 0;

// --------------------------------------------------------------- the crescent
/**
 * A crescent, in fractions of the island's radius: a disc of radius `r` is taken out,
 * its centre `at` from the island's along the way the horns open. A horn would taper to
 * nothing, so it stops where it is `end` wide, its corners rounded by `tip`; what is
 * left of its point is a sand bar just under water (`bar`: its depth for each metre off
 * the end). `wobble` keeps the
 * inner shore from looking drawn with a compass. The bowl is a shelf `floor` deep that
 * shoals over `shelf` metres to its shore; `horn` is how much of the hill is left out
 * at the horns, and `beach` how far inland the beach runs.
 */
export const CRESCENT = { at: 0.42, r: 0.72, end: 0.1, tip: 0.03, bar: 0.1, wobble: 0.05, floor: 8, shelf: 28, horn: 0.2, beach: 0.085 };

/** How far inside the crescent's cut a point is (positive in the bowl, 0 on its edge). */
function cutSdf(I, x, z) {
  const F = I.form, px = x - F.x, pz = z - F.z, d = Math.hypot(px, pz) || 1e-6;
  return F.r * (1 + CRESCENT.wobble * noise2((px / d) * 1.6 + I.oz, (pz / d) * 1.6 + I.ox, I.seed + 11)) - d;
}
/** max(a, b) with the corner where they meet rounded off by `k` (a point of land becomes a round end). */
function roundMax(a, b, k) {
  const ua = a + k, ub = b + k;
  return Math.min(Math.max(ua, ub), 0) + Math.hypot(Math.max(ua, 0), Math.max(ub, 0)) - k;
}

/**
 * A crescent's coast from `outer` (metres outside the island's outer shore) and `inner`
 * (metres inside the cut): land is inside the one and outside the other, and only where
 * the arc between them is at least `F.end` wide. (The last term falls twice as fast as
 * the width grows, so it only matters near a horn's end.)
 */
const crescentSdf = (F, outer, inner) => roundMax(Math.max(outer, inner), 2 * (F.end + outer + inner), F.tip);

function crescentHeight(I, x, z, dx, dz, d) {
  const F = I.form, ang = Math.atan2(dz, dx), edge = I.r * edgeFactor(I, ang);
  const outer = d - edge, inner = cutSdf(I, x, z), sd = crescentSdf(F, outer, inner);
  if (sd >= 0) {
    // the open seabed as it always was; the bowl, a shallow shelf; a sand bar off each horn
    const open = outer > 0 ? (outer / edge) * I.slopeOut : 0;
    const bowl = inner > 0 ? CRESCENT.floor * (1 - Math.exp(-inner / CRESCENT.shelf)) : 0;
    return -Math.min(40, Math.max(open, bowl, Math.min(sd * CRESCENT.bar, CRESCENT.floor)));
  }
  // a and b: metres in from the outer shore and from the bowl's. Between them the hill
  // is a smooth arch (1 along the middle of the arc), lower where the arc is thin.
  const a = -outer, b = -inner, w = a + b, p = (4 * a * b) / (w * w), thick = Math.min(1, w / (2 * F.depth));
  const off = Math.abs(Math.atan2(Math.sin(ang - F.face - Math.PI), Math.cos(ang - F.face - Math.PI)));
  const hill = thick * lerp(1, CRESCENT.horn, smoothstep(0.7, 2, off));
  let h = I.peak * hill * Math.pow(p, I.exp) + fbm2(x * I.nf, z * I.nf, 4, I.seed) * I.rough * hill * smoothstep(0.12, 0.6, p);
  h = h * smoothstep(0, 10, -sd) + 1.3 * smoothstep(0, CRESCENT.beach * I.r, -sd);
  return h;
}

// ------------------------------------------------------------ coast and height
/** Metres from (x, z) to island I's coast: negative on land, 0 at the waterline. */
export function formSdf(I, x, z) {
  const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz);
  const outer = d - I.r * edgeFactor(I, Math.atan2(dz, dx));
  const F = I.form;
  if (!F) return outer;
  if (F.kind === 'cove') return Math.max(outer, -baySdf(I.bay, x, z));
  return crescentSdf(F, outer, cutSdf(I, x, z));
}

export function islandHeight(I, x, z) {
  const dx = x - I.x, dz = z - I.z;
  const d2 = dx * dx + dz * dz;
  if (d2 > I.bound2) return -40;
  const d = Math.sqrt(d2);
  if (I.form && I.form.kind === 'crescent') return crescentHeight(I, x, z, dx, dz, d);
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
    // sheer cliffs round the bay, except a shingle beach at its head with a
    // low basin rising behind it
    const B = I.bay, sd = baySdf(B, x, z), px = x - B.x, pz = z - B.z;
    const head = smoothstep(0.55, 0.85, -(px * B.dx + pz * B.dz) / Math.max(1, Math.hypot(px, pz)));
    const cliff = sd * 3.5, beach = sd < 22 ? sd * 0.45 : 9.9 + (sd - 22) * 2.5;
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
  const [L, k] = best, [x, z] = L[k], P = L[(k + L.length - 1) % L.length], N = L[(k + 1) % L.length];
  // a traced loop keeps the sea at (tz, -tx) of its direction (traceLoops)
  const tx = N[0] - P[0], tz = N[1] - P[1], tl = Math.hypot(tx, tz) || 1;
  return { x, z, nx: tz / tl, nz: -tx / tl };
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
  if (I.form.kind === 'crescent') {
    // half the arc's width where it is widest: the hill's crest is that far from both shores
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
  const step = clamp(I.r / 50, 3, 6), n = Math.ceil((half * 2) / step) + 3, x0 = I.x - half - step, z0 = I.z - half - step;
  const vals = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) vals[j * n + i] = formSdf(I, x0 + i * step, z0 + j * step);
  const trace = (level) => traceLoops(vals, n, x0, z0, step, level);
  I.coasts = trace(0);
  I.coast = I.coasts[0];
  // the chart draws a plain island's coast at these scales about its centre; a shaped
  // one's are lines of equal inland depth, which also work round a bowl or a lagoon
  I.bands = { 1.12: trace(halo), 1: I.coasts, 0.72: trace(-0.28 * F.depth), 0.4: trace(-0.6 * F.depth) };
}

/** Named places on a crescent: the middle of the bowl's shore, the bowl, the two horns' tips. */
function crescentSpots(I) {
  const F = I.form, dx = Math.cos(F.face), dz = Math.sin(F.face);
  let d = 0;
  while (d < I.r * 2 && formSdf(I, F.x - dx * d, F.z - dz * d) > 0) d += 1;
  const shore = { x: F.x - dx * d, z: F.z - dz * d };
  const horns = [null, null];
  for (const [x, z] of I.coast) {
    const px = x - I.x, pz = z - I.z, along = px * dx + pz * dz, side = px * -dz + pz * dx > 0 ? 1 : 0;
    if (!horns[side] || along > horns[side].along) horns[side] = { x, z, along };
  }
  const mouth = { x: (horns[0].x + horns[1].x) / 2, z: (horns[0].z + horns[1].z) / 2 };
  F.spots = { shore, horns: horns.map((H) => ({ x: H.x, z: H.z })), mouth, bowl: { x: (shore.x + mouth.x) / 2, z: (shore.z + mouth.z) / 2 } };
  // the treasure lies in the bowl: out from the middle of its shore to water 2.6 deep
  let t = 0;
  while (t < d && islandHeight(I, shore.x + dx * t, shore.z + dz * t) > -2.6) t += 1;
  F.spots.treasure = { x: shore.x + dx * (t + 2), z: shore.z + dz * (t + 2) };
}

/**
 * Give island I a shape. `kind`: 'cove' or 'crescent'; `face`: the way its mouth or its
 * horns open (atan2(z, x)). Draws nothing from the world's rng(), and never reaches
 * past the island's bound, so nothing else in the world moves.
 */
export function shapeIsland(I, kind, face) {
  if (kind === 'cove') {
    I.bay = bayFor(I, face);
    I.form = { kind, face, rings: true };   // its shallows and foam are still rings round the outer shore
  } else if (kind === 'crescent') {
    const dx = Math.cos(face), dz = Math.sin(face);
    I.form = { kind, face, x: I.x + dx * CRESCENT.at * I.r, z: I.z + dz * CRESCENT.at * I.r, r: CRESCENT.r * I.r, end: CRESCENT.end * I.r, tip: CRESCENT.tip * I.r, depth: 1 };
  } else throw new Error(`no island form called '${kind}'`);
  I.form.depth = inlandDepth(I);
  traceIsland(I);
  if (kind === 'crescent') crescentSpots(I);
}

/**
 * The islands with a shape, by name: the form, and the way it faces. Moon Island's horns
 * open east, where the moon rises (sky.js, moonDir), so from the bowl it comes up between
 * them. (Archway Isle is given its cove where it is placed, in world.js.)
 */
export const SHAPED = { 'Moon Island': { form: 'crescent', face: 0, moonflowers: true } };
