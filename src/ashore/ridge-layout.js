// The ridge walk's layout (docs/feature-plan.md, "The ridge walk"): where
// everything in the level stands, on the baked data (ridge-data.js). Plain
// data and maths (no three.js), so tools/check.mjs can validate it and walk a
// test climber along it in Node. ridge.js turns it into meshes.
//
// Level space is the data's: x east and z south after the bake's turn, so
// the walk runs north (-z) from Pico do Areeiro to Pico Ruivo; y up, the sea
// at 0, the cloud deck at CLOUD_DECK. "Along" is metres of path from Areeiro.
//
// The way: the beach under the cloud → a zigzag up the island's south face,
// out of the cloud → Pico do Areeiro (the sign) → down, and up to the Ninho
// da Manta (a spur: the chest) → the crest → the Stairway to Heaven → Pedra
// Rija (the path has slipped: a stepping stone) → the tunnels (a fallen
// boulder between them) → Pico das Torres (a scramble down to gold) → the
// saddle → the Casa de Abrigo → Pico Ruivo (the report: `report`).
//
// The path is paving: flat slabs a metre long or less, each a step of no more
// than `riser` from the last, so a slope is walked as stairs. The ground is
// the baked grid with five cuts in it: the edges and the south face (so the
// level ends in cloud and a beach), the blade under the Stairway (the 30 m
// data rounds the knife edge off), a rib of rock across the path at each
// tunnel, a bench under the path, and flat pads.
//
// The cloud lies at CLOUD_DECK: the three peaks stand above it and the low
// parts of the path go down into it. Its limits are checked by
// ridge-validate.js.
import { ASHORE } from '../config.js';
import { clamp, lerp, smoothstep, noise2 } from '../util.js';
import { obox, cyl } from './shapes.js';
import { RIDGE } from './ridge-data.js';

// The height (m) the cloud's top lies at: the peaks are above it, the saddle and the path by the tunnels under it.
export const CLOUD_DECK = 29;

// ------------------------------------------------------------ the baked data
let grid = null;
/** The baked ground: { x0, z0, nx, nz, cell, y } with `y` the heights (m), row by row from the north-west corner. */
export function ridgeGrid() {
  if (grid) return grid;
  const G = RIDGE.grid, raw = atob(G.heights), y = new Float32Array(G.nx * G.nz);
  if (raw.length !== y.length * 2) throw new Error(`ridge-data.js: ${raw.length} bytes of heights for ${G.nx} × ${G.nz} cells`);
  for (let i = 0; i < y.length; i++) {
    const v = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8); // (little-endian Int16, in centimetres)
    y[i] = (v > 32767 ? v - 65536 : v) / 100;
  }
  grid = { x0: G.x0, z0: G.z0, nx: G.nx, nz: G.nz, cell: G.cell, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell, y };
  return grid;
}

/** The real ground's height at a point of the level (the edge's, beyond the grid). */
export function dataGroundAt(x, z) {
  const G = ridgeGrid();
  const u = Math.min(G.nx - 1, Math.max(0, (x - G.x0) / G.cell)), v = Math.min(G.nz - 1, Math.max(0, (z - G.z0) / G.cell));
  const i = Math.min(G.nx - 2, Math.floor(u)), j = Math.min(G.nz - 2, Math.floor(v)), fu = u - i, fv = v - j, at = j * G.nx + i;
  return (G.y[at] * (1 - fu) + G.y[at + 1] * fu) * (1 - fv) + (G.y[at + G.nx] * (1 - fu) + G.y[at + G.nx + 1] * fu) * fv;
}

/** The baked path `along` metres from Pico do Areeiro: { x, y, z, real, height } (the real metres along, the real height). */
export function routeAt(along) {
  const R = RIDGE.route, s = Math.min(R.length - 1, Math.max(0, along)), n = Math.min(R.length - 2, Math.floor(s)), f = s - n, a = R[n], b = R[n + 1];
  const mix = (k) => a[k] + (b[k] - a[k]) * f;
  return { x: mix(0), y: mix(1), z: mix(2), real: mix(3), height: mix(4) };
}

/** What the real path is at a metre of it: 'tunnel', 'stairs' or 'path'. */
export function routeKind(along) {
  const within = (list) => list.some(([from, to]) => along >= from && along < to);
  return within(RIDGE.tunnels) ? 'tunnel' : within(RIDGE.stairs) ? 'stairs' : 'path';
}

/** A stretch of the path that is drawn larger than the map, by id ('stairway': the Stairway to Heaven). */
export const stretch = (id) => RIDGE.stretches.find((S) => S.id === id);

// ------------------------------------------------------------------- dials
export const WALK = {
  width: 1.8,            // the paving, edge to edge
  pinch: 2.8,            // two legs of the path nearer than this (centre to point, each) have the ground between them graded straight
  grade: 0.58,           // the steepest the path is laid (rise over run): a 0.3 m riser on a tread of half a metre
  riser: 0.3,
  thick: 0.7,
  // a railing only where the ground `look` m to the side is `drop` m down (a fall you wouldn't walk away from), by the
  // Stairway and at the hops; laid in runs: gaps under `join` m are closed, and a run under `min` m is left out
  rail: { out: 0.98, high: 1.0, look: 3, drop: ASHORE.design.safeDrop, seg: 0.8, join: 3, min: 4 },
  face: { slope: 1.05, rise: 8, half: 10, plaza: 6.5 },           // the south face: its fall, a leg of the zigzag, the summit's paving
  beach: 1.6,            // the height of the top of the beach
  floor: -20,
  // in the cloud: you are lost `far` m from any paving (after `grace` s); lanterns no more than `lamps` m apart; a coin every `coins` m
  cloud: { far: 8, grace: 1.5, lamps: 25, coins: 4 },
  // a tunnel, and the rib of the mountain it goes through: `rib` m over the path (least, most), from `reach` m before its
  // mouth to as far after; the ground is cut to the path's floor within `clear` m of it, the rib stands at its full height
  // out to `half` m, and falls to the ground over `fall` m (least, most) beyond that
  tunnel: { min: 6, join: 3, head: 2.7, wall: 1.5, over: 1.5, rib: [5, 8], reach: 2, clear: 2.6, half: 4.6, fall: [8, 12] },
  washout: { after: 3, gap: 1.0, stone: 0.8, deep: 0.9 },         // past Pedra Rija: the gap either side of one stepping stone
  boulder: { at: 163, half: 0.9, up: 0.5 },
  bend: { turn: 1.3, flat: 1.8, r: 1.5 },                         // a hairpin: this much of a turn in 4 m; its landing
  lanternGap: 70,
};
// What a required move may ask (half of ASHORE.design: this is a walk), and what the two ways off the path may.
export const WALK_LIMITS = {
  main: { up: 0.5, gap: 1.2, wide: 1.5, hops: 3 },
  side: { up: ASHORE.design.jumpUp, gap: ASHORE.design.gapWalk },
};
const GRID = { cell: 1.5, pad: 16, south: 24 };   // (south: metres of beach and sea kept beyond the foot of the face)
const round2 = (v) => Math.round(v * 100) / 100;

// ------------------------------------------------------------------ pieces
/** A flat-topped slab. Local x runs along `rot` (three.js rotation.y), z across. */
function rect(kind, cx, cz, top, hx, hz, rot, thick, extra = {}) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const foot = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([lx, lz]) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs]);
  return { kind, cx, cz, top, hx, hz, rot, thick, tag: 'stone', foot, ...extra };
}
function disc(kind, cx, cz, top, r, thick, extra = {}) {
  const foot = [];
  for (let i = 0; i < 12; i++) foot.push([cx + Math.cos((i / 12) * Math.PI * 2) * r, cz + Math.sin((i / 12) * Math.PI * 2) * r]);
  return { kind, cx, cz, top, r, thick, tag: 'stone', foot, ...extra };
}
const colliderOf = (p) => (p.r != null ? cyl(p.cx, p.cz, p.r, p.top - p.thick, p.top, p.tag) : obox(p.cx, p.top - p.thick / 2, p.cz, p.hx, p.thick / 2, p.hz, p.rot, p.tag));
/** The three.js rotation.y of something whose local x runs along the heading (tx, tz). */
const rotOf = (tx, tz) => Math.atan2(-tz, tx);

// ---------------------------------------------------------------- the path
/**
 * The path's hairpins, as metres along it. The real path's switchbacks are tighter here
 * than the paving is wide, so each gets a level landing, as a corner of the zigzag does.
 */
function hairpins() {
  const R = RIDGE.route, out = [];
  const heading = (a, b) => Math.atan2(R[b][0] - R[a][0], R[b][2] - R[a][2]);
  let last = null;
  for (let n = 2; n < R.length - 2; n++) {
    let turn = Math.abs(heading(n, n + 2) - heading(n - 2, n));
    if (turn > Math.PI) turn = Math.PI * 2 - turn;
    if (turn < WALK.bend.turn) continue;
    if (last && n - last.n <= 3) { if (turn > last.turn) { last.n = n; last.turn = turn; } } else out.push((last = { n, turn }));
  }
  return out.map((b) => b.n);
}
/**
 * The baked path's heights, level for a couple of strides either side of each hairpin and laid
 * no steeper than `grade`: halfway between the gentlest line over it and the gentlest under it.
 */
function gradedHeights(bends) {
  const R = RIDGE.route, n = R.length, g = WALK.grade, out = new Float64Array(n), at = new Float64Array(n), d = new Float64Array(n), y = R.map((p) => p[1]);
  for (let i = 1; i < n; i++) at[i] = at[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][2] - R[i - 1][2]);
  // (distance that doesn't count across a landing: every point of one comes out at one height)
  // (a landing takes in every metre of path that comes under its paving, from the first to the last)
  const zones = bends.map((b) => {
    const inside = [];
    for (let i = 0; i < n; i++) if (Math.abs(at[i] - at[b]) <= WALK.bend.flat || (Math.abs(at[i] - at[b]) < 8 && Math.hypot(R[i][0] - R[b][0], R[i][2] - R[b][2]) < WALK.bend.r + 0.5)) inside.push(i);
    return [inside[0], inside[inside.length - 1]];
  });
  const level = (i) => zones.some(([a, b]) => i >= a && i <= b);
  for (let i = 1; i < n; i++) d[i] = d[i - 1] + (level(i) && level(i - 1) ? 0 : at[i] - at[i - 1]);
  for (let i = 0; i < n; i++) {
    let hi = Infinity, lo = -Infinity;
    for (let j = 0; j < n; j++) { hi = Math.min(hi, y[j] + g * Math.abs(d[i] - d[j])); lo = Math.max(lo, y[j] - g * Math.abs(d[i] - d[j])); }
    out[i] = (hi + lo) / 2;
  }
  return out;
}
/** A line to walk, by metres along it: at(s) → { x, y, z, tx, tz } (the unit heading). */
function lineOf(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const length = at[at.length - 1];
  const point = (s) => {
    s = clamp(s, 0, length);
    let i = Math.min(pts.length - 2, Math.max(0, Math.floor((s / length) * (pts.length - 1))));
    while (i > 0 && at[i] > s) i--;
    while (i < pts.length - 2 && at[i + 1] < s) i++;
    const f = at[i + 1] > at[i] ? (s - at[i]) / (at[i + 1] - at[i]) : 0, a = pts[i], b = pts[i + 1];
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), z: lerp(a.z, b.z, f) };
  };
  return {
    length,
    at(s) {
      const p = point(s), a = point(s - 0.6), b = point(s + 0.6), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { ...p, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l };
    },
  };
}

// ------------------------------------------------------------------ layout
let built = null;
/** Build the whole level. The same every time: nothing is random. */
export function buildRidgeLayout() {
  if (built) return built;
  const W = WALK, D = RIDGE.grid, P = RIDGE.places, star = stretch('stairway'), crest = stretch('crest');
  const bends = hairpins(), gy = gradedHeights(bends);
  const main = lineOf(RIDGE.route.map((p, n) => ({ x: p[0], y: gy[n], z: p[2] })));
  const A0 = main.at(0), y0 = round2(A0.y), xa = A0.x;
  // the south face: the summit's paving, the rim of the face behind it, the foot of the face, the beach
  const plaza = { x: xa, z: A0.z + W.face.plaza - 0.3, r: W.face.plaza, y: y0 };   // (the path leaves from its north edge)
  const zc = plaza.z + W.face.plaza + 0.5, zb = zc + (y0 - W.beach) / W.face.slope;
  const faceZ = (y) => zc + (y0 - y) / W.face.slope;

  // ---- the zigzag, from the rim down to the beach (it is walked the other way)
  const legs = Math.round((y0 - W.beach) / W.face.rise), corners = [];
  for (let k = 0; k <= legs; k++) { const y = k === legs ? W.beach + 0.3 : y0 - k * W.face.rise; corners.push({ x: xa + (k % 2 ? -1 : 1) * W.face.half, y: round2(y), z: faceZ(y) }); }
  // (each leg is level for a couple of strides at its ends, so a corner's landing lies flush with both)
  const zigPts = [];
  for (let k = 0; k <= legs; k++) {
    const c = corners[k], flat = (o) => { const l = Math.hypot(o.x - c.x, o.z - c.z); return { x: c.x + ((o.x - c.x) / l) * 1.7, y: c.y, z: c.z + ((o.z - c.z) / l) * 1.7 }; };
    if (k) zigPts.push(flat(corners[k - 1]));
    zigPts.push(c);
    if (k < legs) zigPts.push(flat(corners[k + 1]));
  }
  const zig = lineOf(zigPts);
  const rim = lineOf([{ x: xa + 3.6, y: y0, z: plaza.z + 1.2 }, { x: corners[0].x, y: y0, z: corners[0].z - 0.6 }]);

  // ---- tunnels: the real ones, two that all but touch made one, a short one run out until it reads as a tunnel
  const tunnels = [];
  for (const [from, to] of RIDGE.tunnels) {
    const last = tunnels[tunnels.length - 1];
    if (last && from - last[1] <= W.tunnel.join) last[1] = to;
    else tunnels.push([from, to]);
  }
  for (const t of tunnels) if (t[1] - t[0] < W.tunnel.min) { const mid = (t[0] + t[1]) / 2; t[0] = mid - W.tunnel.min / 2; t[1] = mid + W.tunnel.min / 2; }
  const inTunnel = (s) => tunnels.some(([a, b]) => s >= a && s <= b);
  const TU = W.tunnel;
  /** How high the rib of tunnel k stands over the path, `s` m along: never the same twice, and down to nothing just past each mouth. */
  const ribAt = (k, s) => {
    const [a, b] = tunnels[k];
    return lerp(TU.rib[0], TU.rib[1], 0.5 + 0.5 * noise2(s * 0.13, k * 7.1, 21)) * smoothstep(a - TU.reach, a - 0.2, s) * smoothstep(b + TU.reach, b + 0.2, s);
  };

  // ---- the hops: past Pedra Rija the path has slipped away, and one stone is left; a boulder lies on it by the tunnels
  const w0 = P.rija.at + W.washout.after, w1 = w0 + 2 * W.washout.gap + 2 * W.washout.stone;
  const washed = (s) => s > w0 && s < w1;
  const B = W.boulder;

  // ---- paving. `samples` are points of every line you walk, for the bench in the ground
  const treads = [], samples = [], pieces = [];
  const add = (p) => { p.id = 'p' + pieces.length; pieces.push(p); return p; };
  /** Slabs along a line from s0 to s1; `short`: is this a place for stairs' short treads whatever the slope? */
  const pave = (line, s0, s1, name, short = () => false) => {
    for (let s = s0; s < s1 - 1e-6;) {
      // (as short as the steepest half metre near it asks, so no step to the next slab is over a riser)
      let slope = 0;
      for (const k of [-0.75, -0.25, 0.25, 0.75, 1.25]) slope = Math.max(slope, Math.abs(line.at(clamp(s + k + 0.25, s0, s1)).y - line.at(clamp(s + k - 0.25, s0, s1)).y) / 0.5);
      const left = s1 - s;
      let len = short(s) ? 0.5 : clamp((W.riser - 0.03) / Math.max(slope, 1e-6), 0.45, 1);
      if (left - len < 0.3) len = left;
      const m = line.at(s + len / 2);
      treads.push(rect('tread', m.x, m.z, round2(m.y), len / 2 + 0.03, W.width / 2, rotOf(m.tx, m.tz), W.thick, { line: name, s: s + len / 2, tag: 'paving' }));
      s += len;
    }
    // (`floor`: the top of the slab that lies here, which is level, where the line climbs through it: on a slope the
    // slab's uphill end is up to half a riser under the line, and the ground cut to just under the line showed through)
    for (let s = s0; s <= s1 + 1e-6; s += 0.5) {
      const q = line.at(s), rise = Math.abs(line.at(Math.min(s1, s + 0.25)).y - line.at(Math.max(s0, s - 0.25)).y) * 2;
      samples.push({ x: q.x, y: q.y, z: q.z, line: name, s, floor: q.y - Math.min(W.riser / 2, rise / 2) });
    }
  };
  pave(main, 0, w0, 'main', (s) => s >= star.from && s <= star.to);
  pave(main, w1, main.length, 'main');
  for (let s = w0 + 0.5; s < w1; s += 0.5) { const q = main.at(s), y = q.y - W.washout.deep + 0.15; samples.push({ x: q.x, y, z: q.z, line: 'main', s, floor: y }); }
  pave(zig, 0, zig.length, 'zig');
  pave(rim, 0, rim.length, 'rim');
  const stoneAt = main.at((w0 + w1) / 2);
  const stone = add(disc('stone', stoneAt.x, stoneAt.z, round2(stoneAt.y), W.washout.stone, W.washout.deep + 0.6));
  const bAt = main.at(B.at);
  const boulder = add(rect('boulder', bAt.x, bAt.z, round2(bAt.y + B.up), B.half, W.width / 2 + 0.12, rotOf(bAt.tx, bAt.tz), B.up + 1.2, { s: B.at }));
  // the summits' paving, and a landing at each corner of the zigzag
  const E = main.at(main.length), top = { x: E.x + E.tx * 2.9, z: E.z + E.tz * 2.9, y: round2(E.y), r: 3.2 };   // (…and arrives at the south edge of Ruivo's)
  const plazaPiece = add(disc('plaza', plaza.x, plaza.z, y0, plaza.r, W.thick, { tag: 'paving' }));
  const topPiece = add(disc('plaza', top.x, top.z, top.y, top.r, W.thick, { tag: 'paving' }));
  for (const c of corners) add(disc('landing', c.x, c.z, c.y, 1.5, W.thick, { tag: 'paving' }));
  const turns = bends.map((b) => { const q = main.at(b); return add(disc('landing', q.x, q.z, round2(q.y), W.bend.r, W.thick, { s: b, tag: 'paving' })); });

  // ---- the Ninho da Manta: a pinnacle off the path, one stepping stone out to it
  let sj = 40;
  for (let s = 40; s <= crest.from + 2; s += 0.5) if (Math.hypot(main.at(s).x - P.nest.x, main.at(s).z - P.nest.z) < Math.hypot(main.at(sj).x - P.nest.x, main.at(sj).z - P.nest.z)) sj = s;
  const J = main.at(sj), jl = Math.hypot(P.nest.x - J.x, P.nest.z - J.z), jd = [(P.nest.x - J.x) / jl, (P.nest.z - J.z) / jl];
  const out = (d) => [J.x + jd[0] * d, J.z + jd[1] * d];
  const nestStone = disc('stone', ...out(2.45), round2(J.y - 0.3), 0.7, 3, { spur: true }), nest = disc('nest', ...out(6.0), round2(J.y - 0.6), 2.0, 3, { spur: true });
  // ---- the scramble below Pico das Torres: two ledges down the low side of the path, gold on the second
  const sT = P.torres.at - 1, T = main.at(sT);

  // ---- the Casa de Abrigo: the rest hut below Pico Ruivo, beside the path
  const sH = P.abrigo.at - 2, H = main.at(sH), hutSide = (P.abrigo.x - H.x) * -H.tz + (P.abrigo.z - H.z) * H.tx >= 0 ? 1 : -1;
  const hut = { x: H.x - H.tz * hutSide * 3.3, z: H.z + H.tx * hutSide * 3.3, rot: rotOf(H.tx, H.tz), hx: 1.7, hz: 1.25, high: 2.2, side: hutSide, s: sH };
  hut.y = round2(H.y);

  // ---- the ground
  const hash = new Map(), cellOf = (x, z) => `${Math.floor(x / 5)},${Math.floor(z / 5)}`;
  for (const q of samples) { const k = cellOf(q.x, q.z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(q); }
  const nearest = (x, z) => {
    let best = null, bd = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of hash.get(cellOf(x + i * 5, z + j * 5)) || []) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; } }
    return best && { q: best, d: bd };
  };
  /** The nearest sample of another stretch of path than `q` (another line, or more than 4 m along this one). */
  const nearestOther = (x, z, q0) => {
    let best = null, bd = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of hash.get(cellOf(x + i * 5, z + j * 5)) || []) {
      if (q.line === q0.line && Math.abs(q.s - q0.s) < 4) continue;
      const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; }
    }
    return best && { q: best, d: bd };
  };
  const ribbed = [];
  for (const [k, [a, b]] of tunnels.entries()) for (const q of samples) if (q.line === 'main' && q.s >= a - TU.reach && q.s <= b + TU.reach) ribbed.push({ ...q, k, fall: lerp(TU.fall[0], TU.fall[1], 0.5 + 0.5 * noise2(k * 3.3, 1, 17)) });
  const underRib = (q) => q.line === 'main' && tunnels.some(([a, b]) => q.s >= a - 0.25 && q.s <= b + 0.25);
  const blade = samples.filter((q) => q.line === 'main' && q.s >= crest.from + 4 && q.s <= star.to), other = samples.filter((q) => q.line === 'main' && (q.s < crest.from + 2 || q.s > star.to + 2));
  const pads = [{ ...plaza, r: plaza.r + 0.6 }, { ...top, r: top.r + 0.4 }, { x: hut.x, z: hut.z, r: 2.6, y: hut.y + 0.15 }];
  const X0 = D.x0, X1 = D.x0 + (D.nx - 1) * D.cell, Z0 = D.z0;
  const ground = (x, z) => {
    // the baked ground, falling away into the cloud at the level's edges
    const edge = Math.min(x - X0, X1 - x, z - Z0) + 5 * noise2(x * 0.05, z * 0.05, 5);
    let h = lerp(W.floor, dataGroundAt(x, z), smoothstep(2, GRID.pad, edge));
    // the south face and the beach at its foot, in place of the plateau behind Pico do Areeiro
    const south = smoothstep(zc - 4, zc + 3, z);
    if (south > 0) {
      const face = z < zb ? y0 - (z - zc) * W.face.slope + 0.5 * noise2(x * 0.2, z * 0.2, 9) * smoothstep(zc, zc + 5, z) : Math.max(-4, W.beach - (z - zb) * 0.19);
      h = lerp(h, lerp(face, W.floor, smoothstep(28, 48, Math.abs(x - xa))), south);
    }
    // the blade under the crest and the Stairway to Heaven: sheer on both sides, down to the cloud
    let bd = Infinity, bq = null;
    for (const q of blade) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; bq = q; } }
    if (bd < 26) {
      let od = Infinity;
      for (const q of other) od = Math.min(od, Math.hypot(q.x - x, q.z - z));
      const ends = smoothstep(crest.from + 4, crest.from + 9, bq.s) * smoothstep(star.to, star.to - 5, bq.s);
      const sheer = Math.min(2.2 * Math.max(0, bd - 1.2), 12) * (1 - smoothstep(13, 26, bd)) * ends * smoothstep(-1, 3, od - bd);
      h = bq.y - Math.max(bq.y - h, sheer);
    }
    for (const p of pads) h = lerp(p.y - 0.15, h, smoothstep(p.r, p.r + 3, Math.hypot(x - p.x, z - p.z)));
    // a rib of the mountain across the path at each tunnel: the same ground, in the same colours, standing over it
    let rd = Infinity, rq = null;
    for (const q of ribbed) { const d = Math.hypot(q.x - x, q.z - z); if (d < rd) { rd = d; rq = q; } }
    const up = rq ? ribAt(rq.k, rq.s) : 0;   // (where a rib has dwindled to nothing it lifts nothing)
    if (up > 0 && rd < TU.half + rq.fall) h = Math.max(h, rq.y + up * (1 - smoothstep(TU.half - 0.6, TU.half - 0.6 + rq.fall, rd)) - 20 * (1 - smoothstep(0, 1.5, up)));
    // the bench: the ground is cut down to just under the paving and banked up beside it, and built up under it where it falls away
    // (through a rib it is cut to the floor of the tunnel and no wider: the tunnel's liner stands in the cut, ridge-art.js)
    const n = nearest(x, z);
    if (n && underRib(n.q)) { if (n.d < TU.clear) h = Math.min(h, n.q.floor - 0.15); } else if (n && n.d < 4.6) {
      h = Math.min(h, n.q.floor - 0.15 + Math.max(0, n.d - 2.3) * 1.8);
    }
    if (n && n.d < 3) h = Math.max(h, n.q.y - 0.9 - Math.max(0, n.d - 1.3) * 2.5);
    // between two legs of the path close together (the bend by the Ninho da Manta), graded straight from one's paving to
    // the other's: the bench beside each left a slot at the foot of the bank, under the lower one's edge, that you slid
    // into and could not jump out of (`traps` in tools/check.mjs)
    const o = n && n.d < W.pinch && !underRib(n.q) && nearestOther(x, z, n.q);
    if (o && o.d < W.pinch && !underRib(o.q) && n.d + o.d < Math.hypot(n.q.x - o.q.x, n.q.z - o.q.z) + 0.6) {
      const e1 = Math.max(0, n.d - W.width / 2), e2 = Math.max(0, o.d - W.width / 2);
      h = Math.max(h, lerp(n.q.floor, o.q.floor, e1 / Math.max(1e-6, e1 + e2)) - 0.15);
    }
    return h;
  };
  // the ground as drawn: ridge.js builds the terrain mesh from this grid, and you walk on the same triangles
  const gx0 = X0 - 3, gz0 = Z0 - 1.5, nx = Math.ceil((Math.max(X1, xa + 50) - gx0) / GRID.cell) + 1, nz = Math.ceil((zb + GRID.south - gz0) / GRID.cell) + 1;
  const hs = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = ground(gx0 + i * GRID.cell, gz0 + j * GRID.cell);
  const groundH = (x, z) => {
    const fx = (x - gx0) / GRID.cell, fz = (z - gz0) / GRID.cell, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return W.floor;
    const u = fx - i, v = fz - j, a = hs[j * nx + i], b = hs[j * nx + i + 1], c = hs[(j + 1) * nx + i], d = hs[(j + 1) * nx + i + 1];
    return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
  };
  const groundAt = (x, z) => { const h = groundH(x, z); return h < -0.55 ? -Infinity : h; };
  const steep = (x, z) => Math.hypot(groundH(x + 0.8, z) - groundH(x - 0.8, z), groundH(x, z + 0.8) - groundH(x, z - 0.8)) / 1.6;
  const groundTag = (x, z) => (z > zb - 1.5 && groundH(x, z) < W.beach + 1 ? 'sand' : steep(x, z) > 0.9 ? 'stone' : 'grass');

  // ---- the two ways off the path, now that there is ground under them
  const tall = (p) => { p.thick = Math.max(1.5, p.top - Math.max(W.floor, groundH(p.cx, p.cz)) + 1); return add(p); };
  tall(nestStone); tall(nest);
  const lowSide = groundH(T.x - T.tz * 4, T.z + T.tx * 4) < groundH(T.x + T.tz * 4, T.z - T.tx * 4) ? 1 : -1;
  const offT = (d) => [T.x - T.tz * lowSide * d, T.z + T.tx * lowSide * d];
  const ledges = [tall(disc('ledge', ...offT(2.1), round2(T.y - 0.9), 1.0, 2, { spur: true })), tall(disc('ledge', ...offT(4.25), round2(T.y - 1.85), 1.05, 2, { spur: true }))];

  // ---- railings: thin, a metre high, only where a slip would cost you, and in runs (`runs`: each one's line, for drawing it)
  const rails = [], runs = [], open = [];   // (`open`: where a railing is left out on purpose: [line, from, to, side])
  open.push(['main', sj - 1.3, sj + 1.3, Math.sign((P.nest.x - J.x) * -J.tz + (P.nest.z - J.z) * J.tx) || 1], ['main', sT - 1.6, sT + 1.6, lowSide], ['main', sH - 2.5, sH + 2.5, hutSide]);
  const always = (s) => (s >= crest.from + 4 && s <= star.to) || (s > w0 - 2 && s < w1 + 2) || Math.abs(s - B.at) < 3;
  const landingsAt = [...corners, ...turns.map((t) => ({ x: t.cx, z: t.cz }))];
  const rail = (line, name) => {
    const n = Math.floor(line.length / W.rail.seg), at = (i) => line.at((i + 0.5) * W.rail.seg), sOf = (i) => (i + 0.5) * W.rail.seg;
    for (const side of [-1, 1]) {
      const may = [], want = [], must = [];
      for (let i = 0; i < n; i++) {
        const q = at(i), s = sOf(i), drop = q.y - groundH(q.x - q.tz * side * W.rail.look, q.z + q.tx * side * W.rail.look);
        may[i] = !(name === 'main' && inTunnel(s)) && ![plaza, top].some((p) => Math.hypot(q.x - p.x, q.z - p.z) < p.r + 1) && !landingsAt.some((c) => Math.hypot(q.x - c.x, q.z - c.z) < 2.2)
          && !open.some(([l, a, b, sd]) => l === name && s > a && s < b && sd === side);
        // (the zigzag keeps one all the way down its outer side: the face is steep, if not sheer)
        must[i] = may[i] && (name === 'main' ? always(s) : drop > 2);
        want[i] = may[i] && (must[i] || drop > W.rail.drop);
      }
      // close the short gaps, then drop the short runs
      const gap = Math.round(W.rail.join / W.rail.seg);
      for (let i = 0; i < n; i++) {
        if (want[i] || !want[i - 1]) continue;
        let j = i;
        while (j < n && !want[j] && may[j]) j++;
        if (j < n && want[j] && j - i <= gap) for (let k = i; k < j; k++) want[k] = true;
      }
      for (let i = 0; i < n; i++) {
        if (!want[i]) continue;
        let j = i;
        while (j + 1 < n && want[j + 1]) j++;
        if ((j - i + 1) * W.rail.seg >= W.rail.min || must.slice(i, j + 1).some(Boolean)) {
          const id = runs.length, pts = [];
          for (let k = i; k <= j + 1; k++) { const q = line.at(k * W.rail.seg); pts.push({ x: q.x - q.tz * side * W.rail.out, y: q.y, z: q.z + q.tx * side * W.rail.out }); }
          for (let k = i; k <= j; k++) {
            const q = at(k), s = sOf(k);
            rails.push({ x: q.x - q.tz * side * W.rail.out, z: q.z + q.tx * side * W.rail.out, y: q.y, rot: rotOf(q.tx, q.tz), line: name, s, side, floor: name === 'main' && washed(s) ? W.washout.deep : 0, run: id });
          }
          runs.push({ line: name, side, from: sOf(i) - W.rail.seg / 2, to: sOf(j) + W.rail.seg / 2, pts, deep: name === 'main' && washed(sOf(i) + 1) ? W.washout.deep : 0 });
        }
        i = j;
      }
    }
  };
  rail(main, 'main');
  rail(zig, 'zig');
  // round the outside of a landing, where the ground falls away and no path leaves it
  for (const p of pieces.filter((q) => q.kind === 'landing')) {
    const count = Math.round((2 * Math.PI * (p.r + 0.08)) / W.rail.seg), ring = [];
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), x = p.cx + cx * (p.r + 0.08), z = p.cz + cz * (p.r + 0.08);
      ring[k] = p.top - groundH(p.cx + cx * (p.r + W.rail.look), p.cz + cz * (p.r + W.rail.look)) >= (p.s == null ? 2 : W.rail.drop)
        && !samples.some((q) => Math.abs(q.y - p.top) < 2 && Math.hypot(q.x - x, q.z - z) < W.width / 2 + 0.35);
    }
    const start = ring.indexOf(false);
    if (start < 0) continue;   // (a landing has a way on and a way off: never railed all round)
    for (let o = 1; o <= count; o++) {
      const k = (start + o) % count;
      if (!ring[k]) continue;
      let len = 1;
      while (ring[(k + len) % count]) len++;
      if (len >= 3) {
        const id = runs.length, pts = [], point = (f) => { const a = (f / count) * Math.PI * 2; return { x: p.cx + Math.cos(a) * (p.r + 0.08), y: p.top, z: p.cz + Math.sin(a) * (p.r + 0.08) }; };
        for (let m = 0; m <= len; m++) pts.push(point(k - 0.5 + m));
        for (let m = 0; m < len; m++) { const a = ((k + m) / count) * Math.PI * 2, q = point(k + m); rails.push({ x: q.x, z: q.z, y: p.top, rot: rotOf(-Math.sin(a), Math.cos(a)), line: 'ring', s: p.s ?? -1, side: 0, floor: 0, run: id }); }
        runs.push({ line: 'ring', side: 0, from: p.s ?? -1, to: p.s ?? -1, pts, deep: 0 });
      }
      o += len - 1;
    }
  }

  // ---- colliders
  const colliders = [...treads.map(colliderOf), ...pieces.map(colliderOf)];
  for (const r of rails) colliders.push({ ...obox(r.x, r.y + (W.rail.high - 0.3 - r.floor) / 2, r.z, W.rail.seg / 2 + 0.02, (W.rail.high + 0.3 + r.floor) / 2, 0.04, r.rot, 'wood'), rail: true });
  // a tunnel: rock on both sides and over the top, a metre at a time. Never drawn: it is inside the rib and the liner
  const rock = [];
  for (const [k, [a, b]] of tunnels.entries()) {
    for (let s = a; s < b - 1e-6; s += 1) {
      const q = main.at(s + 0.5), rot = rotOf(q.tx, q.tz), wide = TU.wall, high = TU.head + TU.over;
      for (const side of [-1, 1]) rock.push({ x: q.x - q.tz * side * (W.width / 2 + wide), z: q.z + q.tx * side * (W.width / 2 + wide), y0: q.y - 3, y1: q.y + high, hx: 0.53, hz: wide, rot, tunnel: k });
      rock.push({ x: q.x, z: q.z, y0: q.y + W.tunnel.head, y1: q.y + high, hx: 0.53, hz: W.width / 2 + 0.05, rot, tunnel: k, roof: true });
    }
  }
  for (const r of rock) colliders.push(obox(r.x, (r.y0 + r.y1) / 2, r.z, r.hx, (r.y1 - r.y0) / 2, r.hz, r.rot, 'stone'));
  // the things that stand on it: the radar dome and the trig pillars, the sign, the hut, the rowboat
  // the radar station on Pico do Areeiro: the ball on its tower, the low building beside it, the mast; and round the
  // summit's southern half a low wall, where people stand to look (it leaves the way to the zigzag open), a fence to the west
  const station = { x: plaza.x - 3.1, y: y0, z: plaza.z + 1.5, r: 2.2, tower: { r: 1.7, high: 3 },
    annex: { x: plaza.x - 3.5, z: plaza.z + 4.5, hx: 1.5, hz: 1.0, high: 2.2, rot: 0 }, mast: { x: plaza.x - 5.4, z: plaza.z - 0.4, high: 5.5 }, wall: [], fence: [] };
  const wayOut = Math.atan2(rim.at(rim.length / 2).z - plaza.z, rim.at(rim.length / 2).x - plaza.x);
  for (let a = 0.2; a < 4.2; a += 0.84 / (plaza.r - 0.25)) {
    const x = plaza.x + Math.cos(a) * (plaza.r - 0.25), z = plaza.z + Math.sin(a) * (plaza.r - 0.25);
    if (Math.abs(Math.atan2(Math.sin(a - wayOut), Math.cos(a - wayOut))) < 0.34) continue;
    // (the wall stops at the low building, which stands on the summit's edge, and goes on past it)
    if (Math.abs(x - station.annex.x) < station.annex.hx + 0.5 && Math.abs(z - station.annex.z) < station.annex.hz + 0.6) continue;
    (a < 3.3 ? station.wall : station.fence).push({ x, z, y: y0, rot: rotOf(-Math.sin(a), Math.cos(a)) });
  }
  const pillars = [{ x: plaza.x + 2.6, y: y0, z: plaza.z + 3.4 }, { x: top.x + E.tx * 1.2 + E.tz * 1.1, y: top.y, z: top.z + E.tz * 1.2 - E.tx * 1.1 }];
  // the welcome sign: beside the path where it comes up off the zigzag onto the summit, on the uphill side (away from
  // the face), its board turned half towards you as you come up, so it is read from the path and stands clear of it
  const sAt = rim.at(rim.length * 0.5), sn = { x: -sAt.tz, z: sAt.tx };   // (sn: across the path, to the uphill side)
  if (groundH(sAt.x + sn.x * 2.4, sAt.z + sn.z * 2.4) < groundH(sAt.x - sn.x * 2.4, sAt.z - sn.z * 2.4)) { sn.x = -sn.x; sn.z = -sn.z; }
  const sFace = { x: (sAt.tx - sn.x) / Math.SQRT2, z: (sAt.tz - sn.z) / Math.SQRT2 };   // (half down the path, half across it)
  const sign = { x: sAt.x + sn.x * 2.4, z: sAt.z + sn.z * 2.4, rot: Math.atan2(sFace.x, sFace.z), km: Math.round(RIDGE.realLength / 100) / 10, from: { x: sAt.x, y: round2(sAt.y), z: sAt.z } };
  sign.y = groundH(sign.x, sign.z);
  const rowboat = { x: corners[legs].x + 6, z: zb + 7.6, rot: 0.4 };
  rowboat.y = Math.max(0, groundH(rowboat.x, rowboat.z));
  colliders.push(cyl(station.x, station.z, station.tower.r, y0 - 0.5, y0 + station.tower.high + 0.4, 'stone'));
  colliders.push(obox(station.annex.x, y0 + station.annex.high / 2, station.annex.z, station.annex.hx, station.annex.high / 2, station.annex.hz, station.annex.rot, 'stone'));
  for (const w of station.wall) colliders.push(obox(w.x, y0 + 0.28, w.z, 0.42, 0.28, 0.16, w.rot, 'stone'));
  for (const w of station.fence) colliders.push(obox(w.x, y0 + 0.7, w.z, 0.42, 0.7, 0.04, w.rot, 'wood'));
  for (const p of pillars) colliders.push(cyl(p.x, p.z, 0.24, p.y - 0.3, p.y + 1.25, 'stone'));
  colliders.push(obox(sign.x, sign.y + 1, sign.z, 1.15, 1, 0.08, sign.rot, 'wood'));   // (its posts and board: SIGN in ridge-art.js)
  colliders.push(obox(hut.x, hut.y + hut.high / 2 - 0.3, hut.z, hut.hx, hut.high / 2 + 0.3, hut.hz, hut.rot, 'stone'));
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));

  // ---- the way, for the test climber and for placing things: points on the paving, a couple of metres apart
  const L = { pieces, groundAt };
  const onPath = (line, s, side = 0) => { const q = line.at(s); return { x: q.x - q.tz * side, z: q.z + q.tx * side, y: round2(q.y), s }; };
  // (`walk`: a place the test climber must reach on foot, without a jump: everything on the way but the three hops)
  const walked = (list, from = 0) => { for (let i = from; i < list.length; i++) if (!list[i].hop) list[i].walk = true; };
  const spawn = { x: rowboat.x - 1.2, z: rowboat.z - 3.6, yaw: Math.PI };
  spawn.y = groundH(spawn.x, spawn.z);
  const route = [{ x: spawn.x, z: spawn.z, y: spawn.y }];
  const foot = corners[legs];
  route.push({ x: foot.x + 2.5, z: foot.z + 2.2, y: groundH(foot.x + 2.5, foot.z + 2.2) });
  // (up the zigzag: each leg a couple of metres at a time, and round each corner by its landing)
  const landings = pieces.filter((p) => p.kind === 'landing'), legLen = zig.length / legs;
  for (let k = legs; k >= 1; k--) {
    route.push({ x: corners[k].x, z: corners[k].z, y: corners[k].y, piece: landings[k] });
    for (let d = 2.2; d < legLen - 1.8; d += 2) route.push(onPath(zig, k * legLen - d));
  }
  route.push({ x: corners[0].x, z: corners[0].z, y: corners[0].y, piece: landings[0] });
  for (let s = rim.length; s >= 0; s -= 2) route.push(onPath(rim, Math.max(0, s)));
  route.push({ x: plaza.x + 1, z: plaza.z, y: y0, piece: plazaPiece }, { ...onPath(main, 0), mark: 'start' });
  const mainFrom = route.length - 1;
  // (along the path a couple of metres at a time; a hairpin by its landing; the three hops: onto the stone, off it, onto the boulder)
  const stops = [];
  for (let k = 2; k < main.length; k += 2) if (!(k > w0 - 0.4 && k < w1 + 0.4) && Math.abs(k - B.at) >= B.half + 0.5 && !bends.some((b) => Math.abs(b - k) < 1.2)) stops.push(onPath(main, k));
  for (const t of turns) stops.push({ x: t.cx, z: t.cz, y: t.top, piece: t, s: t.s });
  stops.push(onPath(main, w0 - 0.35), { x: stone.cx, z: stone.cz, y: stone.top, piece: stone, hop: true, s: (w0 + w1) / 2 }, { ...onPath(main, w1 + 0.4), hop: true });
  stops.push(onPath(main, B.at - B.half - 0.45), { x: boulder.cx, z: boulder.cz, y: boulder.top, piece: boulder, hop: true, s: B.at }, onPath(main, B.at + B.half + 0.6));
  route.push(...stops.sort((a, b) => a.s - b.s));
  route.push(onPath(main, main.length), { x: top.x, z: top.z, y: top.y, piece: topPiece });
  walked(route);
  const node = (p) => ({ x: p.cx, z: p.cz, y: p.top, piece: p });
  const nestWay = [onPath(main, sj, 0.6 * open[0][3]), node(nestStone), node(nest)];
  const scramble = [onPath(main, sT, 0.6 * lowSide), node(ledges[0]), node(ledges[1])];

  // ---- lanterns: no more than `lanternGap` m of path apart; Ruivo's offers the way back down
  const lamp = (id, s, side = 0.62) => ({ id, ...onPath(main, s, side) });
  const midCorner = corners[Math.round(legs / 2)];
  const checkpoints = [
    { id: 'gully', x: midCorner.x + Math.sign(midCorner.x - xa) * 0.9, y: midCorner.y, z: midCorner.z, s: -zig.length / 2 },
    { id: 'areeiro', x: plaza.x + 1.3, y: y0, z: plaza.z - 4.9, s: 0 },
    lamp('nest', crest.from + 1), lamp('rija', P.rija.at - 1), lamp('gato', tunnels[0][0] - TU.reach - 3), lamp('torres', sT + 4), lamp('abrigo', sH + 4),
    { id: 'ruivo', x: top.x - E.tx * 2.0 - E.tz * 1.5, y: top.y, z: top.z - E.tz * 2.0 + E.tx * 1.5, s: main.length },
  ];
  // in the cloud: a lantern where the path goes under, where it comes out, and between (never more than `lamps` m apart);
  // they burn by day (`beacon`), so there is always one in sight. One that would stand in a tunnel's rib stands just clear of it
  const under = [];
  for (let k = 0; k <= main.length; k++) {
    if (!(main.at(k).y < CLOUD_DECK)) continue;
    const last = under[under.length - 1];
    if (last && k - last[1] <= 1) last[1] = k; else under.push([k, k]);
  }
  for (let i = under.length - 1; i >= 0; i--) if (under[i][1] - under[i][0] < 4) under.splice(i, 1);
  const clearOfRib = (k) => { for (const [a, b] of tunnels) if (k > a - TU.reach - 1.5 && k < b + TU.reach + 1.5) return k - (a - TU.reach - 1.5) < b + TU.reach + 1.5 - k ? a - TU.reach - 1.5 : b + TU.reach + 1.5; return k; };
  for (const [u, [a, b]] of under.entries()) {
    const count = Math.max(1, Math.ceil((b - a) / W.cloud.lamps));
    for (let k = 0; k <= count; k++) checkpoints.push({ ...lamp(`cloud${u}-${k}`, clamp(clearOfRib(a + ((b - a) * k) / count), a, b + 1)), beacon: true });
  }
  // ---- gold: a trail along the path, not a challenge; a cache on Ruivo and one at the foot of the scramble; the chest at the nest
  const coins = [], caches = [];
  const coin = (q, value = 1) => coins.push({ id: 'r-c' + coins.length, x: q.x, y: q.y, z: q.z, value });
  for (let s = 6; s < main.length - 3; s += 8) if (!washed(s) && Math.abs(s - B.at) > 2) coin(onPath(main, s, (Math.round(s / 8) % 2 ? 0.25 : -0.25)));
  const extra = [];   // (in the cloud the trail is twice as thick, to follow; added last, so the others keep their ids)
  for (let s = 6 + W.cloud.coins; s < main.length - 3; s += 8) if (under.some(([a, b]) => s >= a && s <= b) && Math.abs(s - B.at) > 2 && !inTunnel(s)) extra.push(onPath(main, s));
  for (let k = 0; k < legs; k++) coin(onPath(zig, (k + 0.5) * (zig.length / legs)));
  coin({ x: stone.cx, y: stone.top, z: stone.cz }, 2);
  coin({ x: nestStone.cx, y: nestStone.top, z: nestStone.cz }, 2);
  caches.push({ id: 'r-g0', x: top.x + E.tz * 1.8, y: top.y, z: top.z - E.tx * 1.8, value: 60 });
  caches.push({ id: 'r-g1', x: ledges[1].cx, y: ledges[1].top, z: ledges[1].cz, value: 30 });
  for (const q of extra) coin(q);
  const chest = { id: 'r-chest', x: nest.cx + jd[0] * 1.0, y: nest.top, z: nest.cz + jd[1] * 1.0, yaw: Math.atan2(-jd[0], -jd[1]), cosmetic: 'hat:barrete' };
  const vault = { x: top.x + E.tx * 1.9 - E.tz * 0.9, y: top.y, z: top.z + E.tz * 1.9 + E.tx * 0.9 };

  // ---- things to look at, by their real names. The sign's line shows itself the first time you come out of the cloud
  const look = (id, q, r, prompt, extra = {}) => ({ id, x: q.x, y: q.y, z: q.z, r, prompt, text: id, ...extra });
  const looks = [
    look('sign', sign.from, 2.6, 'Read the sign', { once: true }),
    look('nest', { x: nest.cx, y: nest.top, z: nest.cz }, 1.6, 'Look out from the Ninho da Manta'),
    look('stair', onPath(main, star.from + 0.5), 1.4, 'Look down the stairs', { once: true }),
    look('rija', onPath(main, P.rija.at + 1), 1.3, 'Look out from Pedra Rija'),
    look('gato', onPath(main, tunnels[0][0] - 1.5), 1.3, 'Look at the tunnel'),
    look('torres', onPath(main, sT - 3), 1.3, 'Look up at Pico das Torres'),
    look('abrigo', onPath(main, sH, hutSide * 0.5), 1.5, 'Look at the hut'),
    look('ruivo', { x: pillars[1].x, y: top.y, z: pillars[1].z }, 1.3, 'Look at the pillar'),
  ];

  /** Is any paving within d metres of this point? */
  const pavingWithin = (x, z, d) => {
    const reach = Math.ceil(d / 5);
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const q of hash.get(cellOf(x + i * 5, z + j * 5)) || []) if (Math.hypot(q.x - x, q.z - z) < d) return true;
    return false;
  };
  /** Lost in the cloud: under its top and far from any paving (the beach is under it too, but nobody is lost on a beach). */
  const lostAt = (x, y, z) => y < CLOUD_DECK && !(z > zb - 6 && y < W.beach + 5) && !pavingWithin(x, z, W.cloud.far);
  /** Is this a spot where heather or a rock may stand: on ground you could stand on, clear of the paving and of what is built? */
  const clear = (x, z, pad = 1.7) => {
    const n = nearest(x, z);
    if ((n && n.d < pad) || steep(x, z) > 0.8 || groundH(x, z) < W.beach + 0.4) return false;
    return ![plaza, top, { x: hut.x, z: hut.z, r: 2 }, ...pieces.filter((q) => q.r != null).map((q) => ({ x: q.cx, z: q.cz, r: q.r }))].some((q) => Math.hypot(x - q.x, z - q.z) < q.r + pad);
  };
  const down = { x: spawn.x + 1.2, z: spawn.z - 1.6, yaw: Math.PI };
  down.y = groundH(down.x, down.z);
  const far = Math.max(...[[gx0, gz0], [gx0 + (nx - 1) * GRID.cell, gz0], [xa - 48, zb + 14], [xa + 48, zb + 14]].map(([x, z]) => Math.hypot(x, z)));
  built = {
    ...L, treads, bends, colliders, groundTag, waterY: 0, lostAt, pavingWithin, under,
    bounds: { r: Math.ceil(far) },
    grid: { x0: gx0, z0: gz0, nx, nz, cell: GRID.cell, hs }, groundH,
    main, zig, rim, corners, route, mainFrom, nestWay, scramble,
    spawn, exit: { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 }, rowboat,
    checkpoints, coins, caches, chests: [chest], vault,
    summit: { x: top.x, y: top.y, z: top.z },
    // the walk's end: the first time you stand on Pico Ruivo, it becomes news for the cartographer (reports.js)
    report: { kind: 'ridge', x: top.x, y: top.y, z: top.z, r: top.r, from: { x: round2(E.x - E.tx * 1.5), z: round2(E.z - E.tz * 1.5) } },   // (from: the path, just short of it)
    spots: { looks },
    plaza, top, station, pillars, sign, hut, rails, runs, open, rock, tunnels, ribAt, stone, boulder, nest, nestStone, ledges,
    washout: { from: w0, to: w1 }, stairway: { from: star.from, to: star.to }, crest: { from: crest.from + 4, to: star.from },
    face: { zc, zb, y0, xa },
    hubs: [], clear, steep,
    altitude: { base: W.beach, top: top.y },
    shoal: { x: 0, z: 20, r: Math.ceil(far) * 0.94, fade: 300 },
    // a long fall puts you back at your last lantern; Ruivo's offers the quick way back to the beach
    fallBack: { drop: ASHORE.design.safeDrop, below: 3, safe: [], down, from: ['ruivo'], label: 'Climb down to the beach' },
  };
  return built;
}
