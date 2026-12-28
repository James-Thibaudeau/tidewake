// The sea floor of a dive site as it is drawn (dive-art.js puts it in the
// water's sand; you walk on the level's own ground, never on this).
//   High   a grid of 3 m squares over the whole reach of the longest hose and as
//          far again as you see; at the lip of the Deep the rows close up to the
//          edge, and the columns to its tongue
//   Low    a quarter of that, and no further from the ground. The ground is noise that
//          bends only from one of its lattice lines to the next, 12.5 m apart
//          (seaFloor, dive-bits.js), so the squares here are the lattice's own, cut
//          where the noise bends most (CUT); past the longest hose, where nobody
//          walks, a square is left whole. A whole one beside a cut one takes the cut
//          one's points along their edge, so there is no crack or seam between them
// Pure data (no three.js), so tools/check.mjs counts it and measures it in Node.
import { noise2, smoothstep } from '../util.js';
import { DIVE } from '../config.js';

const HALF = 126, STEP = 3;
const CELL = 12.5, CUT = [0.22, 0.78];
/** As far from the anchor line as any gear lets you walk (m), and a step over. */
const WALKED = DIVE.gear[DIVE.gear.length - 1].reach + 1;

/** The ground's height at (x, z) for the drawn floor: in a crack, halfway between its two sides (its walls are cut in the shader). */
function fullHeight(L, x, z) {
  let y = L.groundAt(x, z);
  if (Number.isFinite(y)) return y;
  for (const k of L.cracks) for (const s of [-1, 1]) { const d = (x - k.x) * k.dx + (z - k.z) * k.dz, q = L.groundAt(x + k.dx * (s * (k.half + 0.05) - d), z + k.dz * (s * (k.half + 0.05) - d)); if (Number.isFinite(q)) y = Number.isFinite(y) ? (y + q) / 2 : q; }
  return Number.isFinite(y) ? y : L.T.y0 + 0.15;
}

/** The same for Low: in a crack, on the straight line from side to side (its triangles are large, and carry what a point is out by to where you walk). */
function lowHeight(L, x, z) {
  const y = L.groundAt(x, z);
  if (Number.isFinite(y)) return y;
  for (const k of L.cracks) {
    const px = x - k.x, pz = z - k.z, d = px * k.dx + pz * k.dz, h = k.half + 0.05;
    if (Math.abs(d) >= h || Math.abs(pz * k.dx - px * k.dz) >= k.len) continue;
    const [a, b] = [-h, h].map((s) => L.groundAt(x + k.dx * (s - d), z + k.dz * (s - d)));
    if (Number.isFinite(a) && Number.isFinite(b)) return a + (b - a) * (d + h) / (2 * h);
  }
  return fullHeight(L, x, z);
}

/** Where the columns of the lip's floor and its cliff stand: close together at the tongue, 3 m apart further off. */
export function lipColumns() {
  const xs = [];
  for (let x = -HALF; x <= HALF + 1e-6; x += Math.abs(x + 1e-6) < 15 ? 0.75 : 3) xs.push(x);
  return xs;
}

/** The triangles of a grid of `cols` by `rows` points, laid row by row from point `at`. */
export function gridIndex(cols, rows, idx = [], at = 0) {
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = at + j * cols + i, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
  return idx;
}

/** Points being laid: `add(x, z, end)` gives a point's number (`end`: where the lip is there: rock near it, and sunk a little at its edge). */
function points(L, height) {
  const pos = [], rock = L.deep ? [] : null;
  const add = (x, z, end = Infinity) => {
    pos.push(x, height(L, x, z) - (end - z < 0.4 ? 0.06 : 0), z);
    if (rock) rock.push(end < Infinity ? smoothstep(5.5, 1.2, end - z + noise2(x * 0.4, z * 0.4, 5) * 1.4) * 0.9 : 0);
    return pos.length / 3 - 1;
  };
  return { pos, rock, add };
}

/**
 * Site L's floor: { pos (x, y, z a point), idx (three a triangle), rock (the lip
 * of the Deep only: how far each point has turned from sand to bare rock, 0-1) }.
 */
export function floorMesh(L, low = false) {
  return low ? (L.deep ? lowLip(L) : lowFloor(L)) : L.deep ? fullLip(L) : fullFloor(L);
}

function fullFloor(L) {
  const n = Math.round(2 * HALF / STEP), P = points(L, fullHeight);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.add(-HALF + i * STEP, -HALF + j * STEP);
  return { pos: P.pos, idx: gridIndex(n + 1, n + 1), rock: P.rock };
}

function fullLip(L) {
  const xs = lipColumns(), zs = [], more = 14, P = points(L, fullHeight);
  for (let z = -HALF; z < 36; z += STEP) zs.push(z);
  const flat = zs.length;
  for (let j = 0; j <= flat + more; j++) for (const x of xs) {
    const end = L.deep.lipAt(x) - 0.01;
    P.add(x, j < flat ? Math.min(zs[j], end) : 36 + (end - 36) * ((j - flat) / more), end);
  }
  return { pos: P.pos, idx: gridIndex(xs.length, flat + more + 1), rock: P.rock };
}

/** How near lattice square (i, j) comes to the anchor line (m). */
const nearest = (i, j) => Math.hypot(Math.max(i, -i - 1, 0) * CELL, Math.max(j, -j - 1, 0) * CELL);
const isCut = (i, j) => nearest(i, j) < WALKED;

/** The lattice's squares as far as row `to` (left out), cut where you walk and whole past it. Returns { P, idx, at(x, z) }. */
function lattice(L, to) {
  const P = points(L, lowHeight), idx = [], known = new Map(), far = Math.ceil(HALF / CELL);
  const at = (x, z) => { const k = `${x.toFixed(3)},${z.toFixed(3)}`; if (!known.has(k)) known.set(k, P.add(x, z)); return known.get(k); };
  const round = (ring, m) => ring.forEach((a, k) => idx.push(a, ring[(k + 1) % ring.length], m));
  for (let j = -far; j < Math.min(far, to); j++) for (let i = -far; i < far; i++) {
    if (nearest(i, j) >= HALF) continue;
    const x = (u) => (i + u) * CELL, z = (v) => (j + v) * CELL;
    if (isCut(i, j)) {
      const c = [0, ...CUT, 1], p = c.map((v) => c.map((u) => at(x(u), z(v))));
      for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (a !== 1 || b !== 1) idx.push(p[b][a], p[b + 1][a], p[b][a + 1], p[b][a + 1], p[b + 1][a], p[b + 1][a + 1]);
      // (its middle is the largest piece, and twists: a point in the middle of that takes most of the error out)
      round([p[1][1], p[2][1], p[2][2], p[1][2]], at(x(0.5), z(0.5)));
      continue;
    }
    // whole: round its edge, with the points of any cut square beside it, and in from there to its middle
    const ring = [], up = CUT, down = [...CUT].reverse();
    ring.push(at(x(0), z(0))); if (isCut(i - 1, j)) for (const v of up) ring.push(at(x(0), z(v)));
    ring.push(at(x(0), z(1))); if (isCut(i, j + 1)) for (const u of up) ring.push(at(x(u), z(1)));
    ring.push(at(x(1), z(1))); if (isCut(i + 1, j)) for (const v of down) ring.push(at(x(1), z(v)));
    ring.push(at(x(1), z(0))); if (isCut(i, j - 1)) for (const u of down) ring.push(at(x(u), z(0)));
    if (ring.length === 4) idx.push(ring[0], ring[1], ring[3], ring[3], ring[1], ring[2]);
    else round(ring, at(x(0.5), z(0.5)));
  }
  return { P, idx, at };
}

function lowFloor(L) {
  const { P, idx } = lattice(L, Infinity);
  return { pos: P.pos, idx, rock: P.rock };
}

// the lip on Low: the lattice as far as LAST rows of it, lines across as far as LINE, and then rows that follow the edge, this far back from it (m)
const LAST = 2, LINE = 34.3, BACK = [7, 5, 3.2, 1.6, 0], BETWEEN = 3;

function lowLip(L) {
  const { P, idx, at } = lattice(L, LAST), far = Math.ceil(HALF / CELL);
  // (the lattice's own points along a line across, those of its squares that are cut at `cut`)
  const across = (cut) => { const xs = []; for (let i = -far; i < far; i++) if (nearest(i, LAST - 1) < HALF) { xs.push(i * CELL); if (isCut(i, LAST)) for (const u of cut) xs.push((i + u) * CELL); } return [...xs, -xs[0]]; };
  let row = across(CUT).map((x) => at(x, LAST * CELL));
  for (const z of [(LAST + CUT[0]) * CELL, (LAST + 0.5) * CELL, LINE]) { const next = across([CUT[0], 0.5, CUT[1]]).map((x) => at(x, z)); zip(P.pos, row, next, idx); row = next; }
  // the rows along the edge stand on the cliff's columns, which the edge has to meet
  const cols = lipColumns(), ends = cols.map((x) => L.deep.lipAt(x) - 0.01);
  const lines = [...Array.from({ length: BETWEEN - 1 }, (_, k) => (end) => LINE + (end - BACK[0] - LINE) * ((k + 1) / BETWEEN)), ...BACK.map((b) => (end) => end - b)];
  for (const z of lines) { const next = cols.map((x, i) => P.add(x, z(ends[i]), ends[i])); zip(P.pos, row, next, idx); row = next; }
  return { pos: P.pos, idx, rock: P.rock };
}

/** Triangles between two rows of points, each in order of x, the second further along z: every point of both is used, so neither has a gap. */
function zip(pos, a, b, idx) {
  const x = (p) => pos[p * 3];
  for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
    // (the shorter way across next)
    if (j === b.length - 1 || (i < a.length - 1 && Math.abs(x(a[i + 1]) - x(b[j])) <= Math.abs(x(b[j + 1]) - x(a[i])))) { idx.push(a[i], b[j], a[i + 1]); i++; }
    else { idx.push(a[i], b[j], b[j + 1]); j++; }
  }
}

/**
 * How far floor `F` lies from the ground you walk on, wherever the longest hose lets you walk: { over (the
 * most it stands above it: feet sunk), under (the most below: feet off the sand), edge (either, along the last
 * 1.7 m before the lip of the Deep, where it is sunk on purpose) } in m, measured every `step` m or closer.
 */
export function floorGap(L, F, step = 0.7) {
  let over = 0, under = 0, edge = 0;
  const { pos, idx } = F;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const long = Math.max(Math.hypot(pos[a] - pos[b], pos[a + 2] - pos[b + 2]), Math.hypot(pos[b] - pos[c], pos[b + 2] - pos[c + 2]), Math.hypot(pos[c] - pos[a], pos[c + 2] - pos[a + 2])), n = Math.ceil(long / step);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, v = j / n, w = 1 - u - v, x = pos[a] * u + pos[b] * v + pos[c] * w, z = pos[a + 2] * u + pos[b + 2] * v + pos[c + 2] * w;
      if (Math.hypot(x, z) > WALKED - 1) continue;
      const g = L.groundAt(x, z), d = pos[a + 1] * u + pos[b + 1] * v + pos[c + 1] * w - g;
      if (!Number.isFinite(g)) continue;
      if (L.deep && L.deep.lipAt(x) - z < 1.7) edge = Math.max(edge, Math.abs(d));
      else { over = Math.max(over, d); under = Math.max(under, -d); }
    }
  }
  return { over, under, edge };
}
