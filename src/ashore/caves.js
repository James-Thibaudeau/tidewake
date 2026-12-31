// Caves: a way under a hill (a Sinkhole's, through its ring to the floor of
// the hole: plans/coast-caves.js) or a hollow in the back of a rock face (the
// one behind a waterfall). A hill is one height at each spot (coast-ground.js),
// so a cave is kept beside it: a line down its middle with a width at every
// point, a floor (the ground the hill stands on) and a ceiling. The ground
// asks here when it is told how high you are (groundAt(x, z, y)): below a
// cave's roof the floor is the cave's, above it the hill's top is as it was,
// and anything that gives no height gets the top. Also here: the unseen walls
// and ceiling you bump into (caveColliders), the hole a cave's mouth makes in
// the hill's own wall (openWall), and the limits every cave is held to
// (validateCaves).
// Pure data (no three.js); cave-art.js draws one.
import { clamp, lerp } from '../util.js';
import { ASHORE } from '../config.js';
import { obox } from './shapes.js';
import { overlaps } from './collide.js';

// half: half the width of a passage, and least: the narrowest one may be. room: half the width of a chamber.
// tall: from the floor to the ceiling. low: the lowest a ceiling may be. roof: the least rock over it. skin: how far
// past its walls the floor still counts as the cave's (you are never there, but a push out of a wall must not find the
// hill's top). wall: half the thickness of its unseen walls. longest: the longest walk through one. step: how far apart
// the points of its line are, once it is made.
export const CAVE = { half: 1.45, least: 1.2, room: 2.9, tall: 3.1, low: 2.3, roof: 0.45, skin: 0.5, wall: 0.45, longest: 42, step: 0.5 };

const spot = { d: 0, w: 0, s: 0 };
/** Where (x, z) is by cave c's line: `d` m from it, where it is `w` half wide and `s` m from its first mouth (one object, used again), or null a long way off. */
export function caveSpot(c, x, z) {
  if (Math.abs(x - c.x) > c.reach + 4 || Math.abs(z - c.z) > c.reach + 4) return null;
  let best = Infinity;
  const P = c.pts;
  for (let i = 1; i < P.length; i++) {
    const A = P[i - 1], B = P[i], ux = B.x - A.x, uz = B.z - A.z, L2 = ux * ux + uz * uz || 1;
    const t = clamp(((x - A.x) * ux + (z - A.z) * uz) / L2, 0, 1);
    const d = Math.hypot(x - A.x - ux * t, z - A.z - uz * t), w = lerp(A.w, B.w, t);
    if (d - w < best) { best = d - w; spot.d = d; spot.w = w; spot.s = lerp(A.s ?? 0, B.s ?? 0, t); }
  }
  return spot;
}

/** How far (x, z) is outside cave c's walls (m; negative inside). */
export function caveDist(c, x, z) {
  const q = caveSpot(c, x, z);
  return q ? q.d - q.w : Infinity;
}

/** How high cave c's roof is drawn over its floor, a share `u` of the way from its middle to a wall: upright walls, and an arch from one to the other. */
export function archAt(c, u) {
  const tall = c.top - c.y, spring = tall * 0.56;
  return spring + (tall - spring) * (1 - Math.min(1, u) ** 2.6) ** (1 / 2.6);
}

/** How far (x, y, z) is outside the hollow of cave c as it is drawn (m, about; negative inside). */
export function hollowDist(c, x, y, z) {
  const q = caveSpot(c, x, z);
  return q ? Math.max(q.d - q.w, y - c.y - archAt(c, q.d / q.w)) : Infinity;
}

/** Is (x, y, z) inside one of `caves`, under its roof (where no rain or snow falls)? */
export function underRoof(T, caves, x, y, z) {
  return caves.some((c) => y > c.y - 1.5 && y < c.over && caveDist(c, x, z) < 0.2 && T.within(T.hills[c.hill], x, z) > -0.3);
}

/**
 * Is (x, y, z) in the rock over or beside one of `caves` as it is drawn, or within `pad` m of it? (The camera keeps out of
 * it: the unseen walls are in it, but not the lip of rock at a mouth, nor the curve of the roof.)
 */
export function inLining(T, caves, x, y, z, pad = 0.25) {
  return caves.some((c) => {
    const H = T.hills[c.hill], w = T.within(H, x, z);
    if (w < -T.W - pad || hollowDist(c, x, y, z) < -pad) return false;
    const face = w >= 0 ? H.top : lerp(c.y, H.top, clamp((w + T.W) / T.W, 0, 1));
    return y < face + pad && hollowDist(c, x, y, z) < 3;
  });
}

/**
 * A cave under hill `hill` of ground T along `line` ([{ x, z, w }], w half its
 * width there), `tall` from its floor to its ceiling. `blind`: it ends in the
 * rock (else it has a mouth at each end). `over`: the lowest ground over it
 * (the bed of a pool, say; the hill's top otherwise). Returns { id, hill, pts (the line
 * every CAVE.step m, with its way tx, tz and how far along it is, s), len, y
 * (its floor), top (its ceiling), mid (above this you are on the hill, not in
 * the cave: nobody's feet are ever that near its ceiling), over, x, z, reach (a circle round it), blind }.
 */
export function makeCave(T, hill, line, { id = 'cave0', tall = CAVE.tall, blind = false, over = T.hills[hill].top } = {}) {
  const pts = [];
  for (let i = 1; i < line.length; i++) {
    const A = line[i - 1], B = line[i], l = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(1, Math.round(l / CAVE.step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push({ x: lerp(A.x, B.x, k / n), z: lerp(A.z, B.z, k / n), w: lerp(A.w, B.w, k / n) });
  }
  let s = 0, floor = -Infinity;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l;
    if (i) s += Math.hypot(p.x - a.x, p.z - a.z);
    p.s = s;
    floor = Math.max(floor, T.heightUnder(p.x, p.z, hill));
  });
  const x = pts.reduce((q, p) => q + p.x, 0) / pts.length, z = pts.reduce((q, p) => q + p.z, 0) / pts.length;
  const top = floor + tall;
  return { id, hill, pts, len: s, y: floor, top, over, mid: top - 0.3, x, z, reach: Math.max(...pts.map((p) => Math.hypot(p.x - x, p.z - z) + p.w)), blind };
}

/** The point of cave c's line `s` m from its first mouth: { x, z, w, tx, tz }. */
export function caveAt(c, s) {
  const i = clamp(Math.round((s / c.len) * (c.pts.length - 1)), 0, c.pts.length - 1);
  return c.pts[i];
}

/** Is (x, z) inside hill H of ground T, or on its rock face (its foot at the furthest)? */
const inRock = (T, H, x, z) => T.within(H, x, z) > -T.W + 0.02;

/** Cave c's unseen walls, the end of a blind one, and its ceiling: solid, inside the hill only. */
export function caveColliders(T, c) {
  const H = T.hills[c.hill], out = [], W = CAVE.wall, y0 = c.y - 1.5, y1 = Math.min(c.top + 0.4, c.over - 0.04);
  /** A wall from a to b, its face on that line and its thickness on the side (nx, nz) points to. */
  const wall = (a, b, nx, nz) => {
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 0.05) return;
    const w = obox((a.x + b.x) / 2 + nx * W, (y0 + y1) / 2, (a.z + b.z) / 2 + nz * W, l / 2 + 0.1, (y1 - y0) / 2, W, -Math.atan2(b.z - a.z, b.x - a.x), 'stone');
    w.cave = c.id;
    out.push(w);
  };
  for (const side of [-1, 1]) {
    let from = null, last = null, n = 0;
    const end = () => { if (from && last && from !== last) wall(from, last, side * -(from.tz + last.tz) / 2, side * (from.tx + last.tx) / 2); from = last = null; n = 0; };
    for (const p of c.pts) {
      const q = { x: p.x - p.tz * side * p.w, z: p.z + p.tx * side * p.w, tx: p.tx, tz: p.tz };
      if (!inRock(T, H, q.x, q.z)) { end(); continue; }
      if (!from) { from = last = q; n = 0; continue; }
      last = q;
      if (++n >= 3) { const k = last; end(); from = last = k; }
    }
    end();
  }
  if (c.blind) {
    // round the end, wall to wall
    const e = c.pts[c.pts.length - 1], a0 = Math.atan2(e.tz, e.tx), at = (i) => { const a = a0 + ((i - 4) / 8) * Math.PI; return { x: e.x + Math.cos(a) * e.w, z: e.z + Math.sin(a) * e.w, a }; };
    for (let i = 0; i < 8; i++) { const a = at(i), b = at(i + 1), m = (a.a + b.a) / 2; wall(a, b, Math.cos(m), Math.sin(m)); }
  }
  // the ceiling, a slab every few points, kept under the ground over it and inside its face
  const y2 = Math.min(c.top + 0.6, c.over - 0.06), S = c.pts;
  for (let i = 0; i < S.length - 1; i += 3) {
    let a = i, b = Math.min(S.length - 1, i + 3);
    while (a < b && T.within(H, S[a].x, S[a].z) < 0.15) a++;
    while (b > a && T.within(H, S[b].x, S[b].z) < 0.15) b--;
    if (a === b) continue;
    const A = S[a], B = S[b], l = Math.hypot(B.x - A.x, B.z - A.z), w = Math.max(...S.slice(a, b + 1).map((p) => p.w)) + 0.45, over = c.blind && b === S.length - 1 ? B.w : 0.3;
    const ux = (B.x - A.x) / l, uz = (B.z - A.z) / l, m = (over - 0.3) / 2;
    const slab = obox((A.x + B.x) / 2 + ux * m, (c.top + y2) / 2, (A.z + B.z) / 2 + uz * m, l / 2 + (over + 0.3) / 2, (y2 - c.top) / 2, w, -Math.atan2(uz, ux), 'stone');
    slab.cave = c.id;
    out.push(slab);
  }
  return out;
}

/** Hill wall `w` (an obox) with cave c's mouth cut out of it: what is left of it either side, and the lintel over the mouth. Itself alone where the cave doesn't meet it. */
export function openWall(w, c) {
  const cs = Math.cos(w.rot), sn = Math.sin(w.rot), [hx, hy, hz] = w.h, at = (u, v) => [w.c[0] + u * cs + v * sn, w.c[2] - u * sn + v * cs];
  let a = Infinity, b = -Infinity;
  for (let u = -hx; u <= hx + 1e-6; u += 0.05) if ([-hz, 0, hz].some((v) => { const [x, z] = at(u, v); return caveDist(c, x, z) < 0; })) { a = Math.min(a, u); b = Math.max(b, u); }
  if (a > b) return [w];
  const y0 = w.c[1] - hy, y1 = w.c[1] + hy, out = [];
  const part = (u0, u1, lo) => {
    if (u1 - u0 < 0.06 || y1 - lo < 0.05) return;
    const [x, z] = at((u0 + u1) / 2, 0);
    out.push({ ...w, c: [x, (lo + y1) / 2, z], h: [(u1 - u0) / 2, (y1 - lo) / 2, hz] });
  };
  part(-hx, a, y0);
  part(b, hx, y0);
  part(a, b, c.top);
  return out;
}

/**
 * Is each cave of layout L one you can walk through, with room for the camera
 * behind you: wide and high enough, rock over it all the way, nothing
 * standing in it, its mouths on open ground? Returns a list of what is wrong.
 */
export function validateCaves(L) {
  const { T } = L, bad = [];
  for (const c of L.caves || []) {
    const H = T.hills[c.hill], what = `cave ${c.id}`, level = { colliders: L.colliders.filter((q) => q.cave !== c.id), groundAt: T.groundAt }; // (all but its own walls)
    if (c.len > CAVE.longest) bad.push(`${what}: ${c.len.toFixed(1)} m long (at most ${CAVE.longest})`);
    if (c.top - c.y < CAVE.low) bad.push(`${what}: its ceiling is ${(c.top - c.y).toFixed(2)} m up (at least ${CAVE.low})`);
    if (c.over - c.top < CAVE.roof - 0.15 * !!c.blind) bad.push(`${what}: only ${(c.over - c.top).toFixed(2)} m of rock over it (at least ${CAVE.roof})`);
    for (const p of c.pts) {
      if (p.w < CAVE.least) { bad.push(`${what}: ${(p.w * 2).toFixed(2)} m wide at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} (at least ${CAVE.least * 2})`); break; }
      if (Math.abs(T.groundAt(p.x, p.z, c.y + 0.5) - c.y) > 1.1) { bad.push(`${what}: its floor is not level at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); break; }
      // (nothing in it, from one wall to the other)
      const m = p.w - ASHORE.radius - 0.1, at = (u) => ({ x: p.x - p.tz * u, y: Math.max(c.y, T.groundAt(p.x - p.tz * u, p.z + p.tx * u, c.y + 0.5)) + 0.05, z: p.z + p.tx * u });
      if ([-m, 0, m].some((u) => inRock(T, H, at(u).x, at(u).z) && overlaps(level, at(u), ASHORE.radius, ASHORE.height))) { bad.push(`${what}: something stands in it at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); break; }
    }
    for (const p of c.blind ? [c.pts[0]] : [c.pts[0], c.pts[c.pts.length - 1]]) if (inRock(T, H, p.x, p.z)) bad.push(`${what}: its mouth at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} is inside the rock`);
    if (ASHORE.height + 0.5 > c.top - c.y) bad.push(`${what}: no room for your head`);
  }
  return bad;
}
