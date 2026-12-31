// Frostspire's layout: where everything in the walkable level stands. Plain
// data and maths (no three.js), so tools/check.mjs can validate it and send a
// test climber up it in Node. frostspire.js turns it into meshes.
//
// The spire is one tower of rock and ice, climbed round and round the outside
// (docs/frostspire-level.md). Spire space: the spire's centre at the origin,
// y up, the sea at y = 0; the beach and the glacier are to the south (-z).
// Bearings are atan2(z, x), so south is -π/2 and they grow eastwards round
// the spire, the way the climb goes.
//
// The route: the beach → up the glacier and across the frozen pool → the
// spire's foot → the lower turn (steps cut in the snow, frost ledges, three
// shelves of ice, a gust) → the balcony → the upper turn (ice pillars, ice
// and ledges turn about, two hops in a gust) → the shoulder → the needle (a
// last gust) → the summit, where the journal is. Optional: from the balcony
// out along a bridge of ice to the Tooth, and up the column tops round it to
// the chest. The ice cave (the vault) opens off the pool. And the quick way
// down: an ice slide, a frozen fall off the summit's south side that lands by
// the pool and runs out across it and down the glacier (slide.js rides it).
//
// The avalanche run (Phase 19) rides the same fall and goes on round the
// mountain in a trough cut into the snow (frostspire-run.js: frostGround cuts
// it, and the layout hands back `run`, `troughSolids`, `horns` and `pile`).
//
// Ice slides because its colliders are tagged 'ice' (controller.js); the
// gusts are run by hazards.js from `gusts`.
import { ASHORE } from '../config.js';
import { noise2, smoothstep, lerp, TAU } from '../util.js';
import { obox, cyl } from './shapes.js';
import { footGap, nodeFoot, supportAt } from './grove-layout.js';
import { inGust } from './hazards.js';
import { gustOver } from './stairs.js';
import { slidePath, slideAt } from './slide.js';
import { buildTrough, troughSnow, troughGround, layTrough, validateTrough, TROUGH } from './frostspire-run.js';
import { validateRun } from './run-check.js';

const SOUTH = -Math.PI / 2;
export const FROST = {
  apron: 6, bench: 3.6, beach: 1.4,        // the snow round the spire's foot, the glacier's step below it, the shingle
  // the spire: [height, radius] from its foot to its flat top
  profile: [[0, 9.6], [6, 9.0], [17.2, 6.6], [29.2, 4.6], [38, 2.8]],
  balcony: 17.2, shoulder: 29.2, summit: 38, top: 2.7,
  south: SOUTH,
  start: SOUTH + 0.62,                     // where the climb leaves the ground
  pool: { x: 0, z: -26, r: 3.6 },          // the frozen pool, across the way up the glacier
  tooth: { r: 3.0, top: 25.3, bridge: 12 },
  // the ice slide: it leaves the summit `bearing` east of south and is `half` m to each side of its middle.
  // `fall`: [metres out from the spire's middle, height] down that bearing, clear of the ledges of all three
  // turns; `foot`: [x, y, z] where it swings in to land on the pool's bank; `run`: [x, z] on over the pool
  // and down the glacier to the beach
  slide: {
    bearing: 0.36, half: 1.0,
    fall: [[3.4, 38], [4.15, 38], [5.3, 37.6], [6.9, 36.9], [8.6, 35.2], [10.3, 31.6], [12.1, 27], [13.9, 22.1], [15.6, 17.4], [17.2, 13]],
    foot: [[6.2, 9.3, -17.9], [5.6, 6.6, -19.7], [4.6, 4.9, -21.2], [3.6, 4.0, -22.5], [2.7, 3.6, -23.5]],
    run: [[1.6, -25.2], [0.7, -27.5], [0.4, -30.2], [0.6, -33], [1.0, -36.5], [1.4, -40], [1.7, -42.8]],
  },
};
// Limits for required moves (the hardest of the five landmarks, by a little) and for the Tooth (optional, hardest).
export const FROST_LIMITS = {
  main: { up: 1.1, gap: 1.8 },
  tooth: { up: ASHORE.design.jumpUp, gap: 2.6 },
};
const THICK = { tread: 0.5, cut: 0.5, frost: 0.5, rest: 0.7, ice: 0.5, pillar: 1.0, balcony: 0.9, shoulder: 0.8, summit: 1.0, bridge: 0.7, landing: 0.7, cap: 0.5, tip: 0.8, tongue: 0.5 };
const TAG = { ice: 'ice', bridge: 'ice' };
const SLICE = 0.35;   // how tall each slice of the spire's own collider is (m)

// ------------------------------------------------------------------ ground
const F = FROST;
const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const round2 = (v) => Math.round(v * 100) / 100;
const xz = ([x, z]) => ({ x, z });
/** The spire's radius at height y. */
export function spireR(y) {
  const P = F.profile;
  if (y <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
  return P[P.length - 1][1];
}
/** Where the sea meets the land at bearing a: further out to the south, where the beach is. */
export const shoreR = (a) => 52 + 2.5 * noise2(Math.cos(a) * 2 + 7, Math.sin(a) * 2, 3) + 7 * (1 - smoothstep(0.5, 1.3, angDist(a, SOUTH)));

/** The snow before the trough is cut: in two broad steps down to a shingle beach. */
function snowGround(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), sd = shoreR(a) - r;
  if (sd < 0) return { h: Math.max(-4, sd * 0.45), tag: 'sand' };
  let h;
  if (r <= 16) h = F.apron;
  else if (r <= 21) h = lerp(F.apron, F.bench, (r - 16) / 5);
  else if (r <= 31) h = F.bench;
  else if (r <= 36) h = lerp(F.bench, F.beach, (r - 31) / 5);
  else h = Math.min(F.beach, sd * 0.17);
  // drifts: the snow rolls a little, away from the way up the glacier
  const off = smoothstep(0.3, 0.75, angDist(a, SOUTH));
  if (r > 17) h += 0.4 * noise2(x * 0.13, z * 0.13, 13) * off * smoothstep(17, 20, r) * smoothstep(0, 5, sd);
  return { h, tag: r > 36 && sd < 9 ? 'sand' : 'snow' };
}
// The avalanche's trough (frostspire-run.js): the run's path, from the summit down the frozen fall (the ice
// slide's own control points, below) and round the mountain; built once, before the ground it is cut into.
let trough = null;
/** The trough the avalanche run follows: { path, land, gate, near, cut } (cached). */
export function frostTrough() {
  if (trough) return trough;
  const aS = SOUTH + F.slide.bearing, fall = F.slide.fall.map(([r, yy]) => [pol(r, aS)[0], yy, pol(r, aS)[1]]);
  trough = buildTrough([...fall, ...F.slide.foot], (x, z) => snowGround(x, z).h);
  // (what is in it, now: the crevasses are cut into the ground. You set off from the tongue's end, as the slide does)
  trough.laid = layTrough(trough, { mouth: { ...xz(pol(3.3, aS)), y: F.summit, r: 1.1 }, from: trough.path.at[1] });
  return trough;
}
/** Terrain height and surface at a point (spire space): snow in two broad steps down to a shingle beach, with the avalanche's trough cut round the bench. */
export function frostGround(x, z) {
  const g = snowGround(x, z);
  g.h = troughGround(frostTrough(), x, z, g.h);
  return g;
}
// The ground as drawn. frostspire.js builds the terrain mesh from this grid,
// and you walk on the same triangles, so where you stand is what you see.
export const GRID = { E: 66, S: 1.1 };
let grid = null;
/** The terrain sampled on the mesh's grid: { E, S, n, hs, tags } (cached). */
export function frostGrid() {
  if (grid) return grid;
  const { E, S } = GRID, n = Math.round((2 * E) / S) + 1, hs = new Float32Array(n * n), tags = new Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const g = frostGround(-E + i * S, -E + j * S);
    hs[j * n + i] = g.h; tags[j * n + i] = g.tag;
  }
  grid = { E, S, n, hs, tags };
  return grid;
}
let snowed = null;
/** The same grid's heights while the trough is snowed in, as it is until you stand on the summit (cached). */
export function snowedGrid() {
  if (snowed) return snowed;
  const { E, S, n, hs } = frostGrid(), W = frostTrough();
  return (snowed = hs.map((h, k) => troughSnow(W, -E + (k % n) * S, -E + Math.floor(k / n) * S, h, groundH)));
}
/** The height of the ground as drawn (the mesh's triangles, split corner to corner as frostspire.js splits them), by the grid's own heights or others for it. */
export function groundH(x, z, hs = frostGrid().hs) {
  const { E, S, n } = frostGrid();
  const fx = (x + E) / S, fz = (z + E) / S, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return -4;
  const u = fx - i, v = fz - j, a = hs[j * n + i], b = hs[j * n + i + 1], c = hs[(j + 1) * n + i], d = hs[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
}
export const groundOn = (x, z, hs) => { const h = groundH(x, z, hs); return h < -0.55 ? -Infinity : h; };
const groundAt = (x, z) => groundOn(x, z);
function groundTag(x, z) {
  if (Math.hypot(x - F.pool.x, z - F.pool.z) < F.pool.r) return 'ice';
  const { E, S, n, tags } = frostGrid();
  const i = Math.round((x + E) / S), j = Math.round((z + E) / S);
  return i < 0 || j < 0 || i >= n || j >= n ? 'sand' : tags[j * n + i];
}

// ------------------------------------------------------------------ pieces
/** A flat-topped slab. Local x runs along `rot` (three.js rotation.y), z across. */
function rect(kind, cx, cz, top, hx, hz, rot = 0, extra = {}) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const foot = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([lx, lz]) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs]);
  return { kind, cx, cz, top, hx, hz, rot, thick: THICK[kind], tag: TAG[kind] || 'snow', minWidth: 2 * Math.min(hx, hz), foot, ...extra };
}
function disc(kind, cx, cz, top, r, extra = {}) {
  const foot = [];
  for (let i = 0; i < 12; i++) foot.push([cx + Math.cos((i / 12) * TAU) * r, cz + Math.sin((i / 12) * TAU) * r]);
  return { kind, cx, cz, top, r, thick: THICK[kind], tag: TAG[kind] || 'snow', minWidth: 2 * r, foot, ...extra };
}
/**
 * A ledge on a tower's wall: round (ox, oz) at bearing a, `len` along the
 * wall, from 0.35 m inside the rock at radius R out `depth` m. Local +x runs
 * the way the bearings grow (the way you climb), +z into the rock.
 */
const onWall = (kind, ox, oz, R, a, len, depth, top, extra) => {
  const rc = R + (depth - 0.35) / 2;
  return rect(kind, ox + rc * Math.cos(a), oz + rc * Math.sin(a), top, len / 2, (depth + 0.35) / 2, -a - Math.PI / 2, { a, ...extra });
};
function colliderOf(p) {
  return p.r != null ? cyl(p.cx, p.cz, p.r, p.top - p.thick, p.top, p.tag) : obox(p.cx, p.top - p.thick / 2, p.cz, p.hx, p.thick / 2, p.hz, p.rot, p.tag);
}

// ------------------------------------------------------------------ layout
/** Build the whole level (spire space). The same every time: nothing is random. */
export function buildFrostspireLayout() {
  const pieces = [], route = [], tooth = [], coins = [], caches = [], gusts = [], ropes = [];
  const add = (p) => { p.id = 'p' + pieces.length; pieces.push(p); return p; };
  const node = (list, p, x = p.cx, z = p.cz) => { const n = { x, z, y: p.top, piece: p }; list.push(n); return n; };
  const walkTo = (list, x, z) => list.push({ x, z, y: groundH(x, z) });
  const coin = (x, y, z, value = 1) => coins.push({ id: 'c' + coins.length, x, y, z, value });
  const coinAt = ([x, z], y, value) => coin(x, y, z, value);
  /** On a ledge: a point `along` it (m from its middle, the way you climb) and `inw` (m from its middle, towards the rock). */
  const on = (p, along = 0, inw = 0) => [p.cx + along * Math.cos(p.rot) + inw * Math.sin(p.rot), p.cz - along * Math.sin(p.rot) + inw * Math.cos(p.rot)];

  // ---- the beach: the rowboat, grandfather's camp
  const aBoat = SOUTH + 0.24;
  const rowboat = { ...xz(pol(shoreR(aBoat) - 0.4, aBoat)), rot: Math.PI / 2 - aBoat + Math.PI / 2 + 0.3 };
  rowboat.y = Math.max(0, groundH(rowboat.x, rowboat.z));
  const spawn = { x: rowboat.x - 1.4, z: rowboat.z + 4.4, yaw: 0 };
  spawn.y = groundH(spawn.x, spawn.z);
  const exit = { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 };
  const camp = { x: -9.5, z: -43, rot: 0.7 };   // a small tent half under the snow, his sledge beside it, snowshoes stuck upright
  camp.y = groundH(camp.x, camp.z);
  const sledge = { x: camp.x + 3.1, z: camp.z + 1.2, rot: -0.5 };
  sledge.y = groundH(sledge.x, sledge.z);
  const snowshoes = { x: camp.x + 2.0, z: camp.z - 1.3, rot: 0.5 };   // (planted in a drift, on the snow where they stand)
  snowshoes.y = groundH(snowshoes.x, snowshoes.z);
  walkTo(route, spawn.x, spawn.z);
  walkTo(route, 2.5, -45);
  for (const [x, z] of [[8, -49], [5.2, -47]]) coin(x, groundH(x, z), z);

  // ---- up the glacier: the step, the frozen pool right across the way, the rise to the spire's foot
  const P0 = F.pool;
  walkTo(route, 0, -38);
  walkTo(route, 0, -30.6);
  walkTo(route, 0, P0.z - 0.4);
  walkTo(route, 0, -21.4);
  walkTo(route, 0.6, -14.2);
  for (const z of [-40.5, -35, -33]) coin(0.3 * Math.sin(z), groundH(0, z), z);
  for (const z of [-28, -26, -24]) coin(0, F.bench, z, 2);
  const pool = { x: P0.x, z: P0.z, r: P0.r, y: F.bench };
  // the ice cave (the vault): a hollow in the glacier's side, off the pool's east bank
  const cave = { x: 9.6, z: -23.4, rot: -1.25, y: F.bench };
  /** A point in the cave: `lx` m along its mouth, `lz` m in from it (the pillars stand at lz 0.6, the back wall at 2.3). */
  const inCave = (lx, lz) => [cave.x + lx * Math.cos(cave.rot) + lz * Math.sin(cave.rot), cave.z - lx * Math.sin(cave.rot) + lz * Math.cos(cave.rot)];
  // (both under its roof: what a quest leaves just inside the mouth, the gold at the back)
  const vault = { ...xz(inCave(-0.4, 0.3)) };
  vault.y = groundH(vault.x, vault.z);
  const hoard = xz(inCave(0.3, 1.2));
  caches.push({ id: 'g0', ...hoard, y: groundH(hoard.x, hoard.z), value: 30 });

  // ---- the spire: round and round. `a` is the bearing the last piece ends at, `y` its top
  let a = F.start, y = F.apron, n = 0;
  const walkR = (yy) => spireR(yy) + 0.9;                // the line you walk, 0.9 m out from the rock
  const turn = (len, yy = y) => len / walkR(yy);
  const peg = (p) => ropes.push({ x: (spireR(p.top) + 0.12) * Math.cos(p.a), y: p.top + 1.15, z: (spireR(p.top) + 0.12) * Math.sin(p.a), a: p.a });
  const placed = (p, list = route) => {
    // walk in along a long ledge and out again; a short one (and ice, which you slide across) is a single stride
    if (p.r == null && p.hx > 1.5 && p.tag !== 'ice') { node(list, p, ...pol(walkR(p.top), p.a - turn(p.hx - 0.8, p.top))); node(list, p, ...pol(walkR(p.top), p.a + turn(p.hx - 0.8, p.top))); }
    else node(list, p, ...(p.r == null ? pol(walkR(p.top), p.a) : [p.cx, p.cz]));
    if (n++ % 2 === 0 && p.tag !== 'ice') coinAt(pol(walkR(p.top), p.a), p.top);
    peg(p);
    return p;
  };
  /** The next ledge round the wall: `gap` on from the last (along the line you walk), `rise` above it. */
  const ledge = (kind, len, depth, gap, rise, extra) => {
    a += turn(gap); y = round2(y + rise);
    const ac = a + turn(len / 2);
    const p = placed(add(onWall(kind, 0, 0, spireR(y), ac, len, depth, y, extra)));
    a = ac + turn(len / 2);
    return p;
  };
  /** …and the top of an ice pillar standing against the wall. */
  const pillar = (gap, rise, r = 0.95) => {
    a += turn(gap); y = round2(y + rise);
    const ac = a + turn(r);
    const p = placed(add(disc('pillar', ...pol(spireR(y) + r + 0.05, ac), y, r, { a: ac })));
    a = ac + turn(r);
    return p;
  };
  /** Steps cut in the snow: joined, each a walk up from the last. The first is `rise` above what came before, `gap` on. */
  const treads = (count, gap = 0, rise = 0.3) => {
    for (let i = 0; i < count; i++) ledge('tread', 1.02, 1.9, i ? -0.02 : gap, i ? 0.3 : rise);
  };
  /** A gust across the `hops` hops after the rest `from` (the last of them lands on `to`): it blows back the way you came. */
  const gust = (from, to, hops) => gusts.push({ ...gustOver(from, to, 'w' + gusts.length), hops, phase: gusts.length * 2.3 });

  walkTo(route, ...pol(walkR(F.apron) + 0.5, F.start - 0.16));
  // the lower turn: steps, frost ledges, the first ice (low over the snow), steps, ledges, the first gust
  treads(6);
  for (const gap of [1.2, 1.3]) ledge('frost', 2.3, 1.9, gap, 0.9);
  const R0 = ledge('rest', 3.4, 2.3, 1.3, 0.9);   // (a lantern here: from above it a long fall brings you back to it, not to the foot)
  for (const gap of [0.8, 0.8, 0.8]) ledge('ice', 3.2, 2.1, gap, 0.4);
  treads(5, 0.8, 0.4);
  for (const gap of [1.3, 1.3]) ledge('frost', 2.3, 1.9, gap, 0.9);
  const R1 = ledge('rest', 3.4, 2.3, 1.2, 0.7);
  gust(R1, ledge('frost', 2.3, 1.9, 1.4, 0.7), 1);
  const balcony = ledge('balcony', 8, 3.2, 1.2, round2(F.balcony - y));
  // (his high camp is in the balcony's far outer corner, clear of the way on; the bridge to the Tooth leaves from its middle)
  const highCamp = { ...xz(on(balcony, 2.6, -1.0)), y: balcony.top, rot: -balcony.a };
  caches.push({ id: 'g1', ...xz(on(balcony, 1.5, -1.1)), y: balcony.top, value: 25 });

  // the upper turn: ice pillars, ice and ledges turn about, a lantern on a rest, two hops in a gust, steps, pillars
  for (const gap of [1.25, 1.25, 1.25, 1.25]) pillar(gap, 0.9);
  ledge('frost', 2.3, 1.9, 1.2, 0.6);
  ledge('ice', 3.0, 2.1, 0.85, 0.4);
  ledge('frost', 2.3, 1.9, 0.85, 0.6);
  ledge('ice', 3.0, 2.1, 0.85, 0.4);
  ledge('frost', 2.3, 1.9, 0.85, 0.7);
  const R2 = ledge('rest', 3.6, 2.3, 1.2, 0.8);
  ledge('frost', 2.3, 1.9, 1.35, 0.8);
  gust(R2, ledge('frost', 2.3, 1.9, 1.35, 0.8), 2);
  treads(5, 1.1, 0.7);
  pillar(1.2, 0.5);
  pillar(1.25, 0.5);
  const shoulder = ledge('shoulder', 5, 2.6, 1.2, round2(F.shoulder - y));

  // the needle: the last turn, short ledges, the last gust, pillars, a step cut into the top
  for (const gap of [1.3, 1.3, 1.3]) ledge('frost', 2.0, 1.7, gap, 0.9);
  const R3 = ledge('rest', 2.9, 2.0, 1.2, 0.8);
  gust(R3, ledge('frost', 2.0, 1.7, 1.4, 0.8), 1);
  for (const gap of [1.25, 1.25, 1.25]) pillar(gap, 0.9, 0.9);
  ledge('frost', 2.0, 1.7, 1.2, 0.7);
  const cut = ledge('cut', 1.6, 1.7, 0.9, 0.55);
  const top = add(disc('summit', 0, 0, F.summit, F.top));
  const aTop = cut.a + 0.25;
  node(route, top, ...pol(1.5, aTop));
  // the summit: his cairn and its flag, and beside it the journal in a block of clear ice
  const cairn = { ...xz(pol(1.7, aTop + 2.3)), y: F.summit };
  const block = { ...xz(pol(1.6, aTop + 4.0)), y: F.summit, rot: aTop + 0.6 };
  const journal = { id: 'VII', x: block.x, y: F.summit, z: block.z, r: 1.2 };
  node(route, top, ...pol(0.8, aTop + 4.0));
  caches.push({ id: 'g2', ...xz(pol(1.9, aTop + 3.15)), y: F.summit, value: 60 });   // (between the cairn and the block, clear of the slide's mouth)
  for (const k of [0.4, 5.3]) coinAt(pol(2.0, aTop + k), F.summit, 2);
  // the pressed-flower book's flower (flowers.js): purple saxifrage at the summit, between the coins and
  // the cairn, clear of the slide's mouth (`after`: the route's node where you step up onto the top)
  const saxifrage = { ...xz(pol(1.5, aTop + 1.5)), y: F.summit, after: route.findIndex((n) => n.piece === top), way: [] };

  // ---- the Tooth (optional): out from the balcony along a bridge of ice, then up the column tops round it
  const TT = F.tooth, aB = balcony.a, rB0 = spireR(F.balcony) + 3.2 - 0.3, rB1 = rB0 + TT.bridge;
  const bridge = add(rect('bridge', ...pol((rB0 + rB1) / 2, aB), F.balcony, (rB1 - rB0) / 2, 1.0, -aB, { a: aB }));
  const tc = pol(rB1 - 0.2 + 2.0 + TT.r, aB), phi0 = aB + Math.PI;   // the Tooth's centre, and the bearing from it back to the spire
  const landing = add(onWall('landing', tc[0], tc[1], TT.r, phi0, 4, 2.0, F.balcony, {}));
  node(tooth, balcony, ...on(balcony, 0, -0.8));
  node(tooth, bridge, ...pol(rB0 + 1.2, aB));
  node(tooth, bridge, ...pol(rB1 - 1.0, aB));
  node(tooth, landing, ...on(landing, 0, -0.2));
  for (const k of [0.25, 0.5, 0.75]) coinAt(pol(lerp(rB0, rB1, k), aB), F.balcony, 2);
  const orbit = TT.r + 0.9, caps = [];
  let phi = phi0 + 2.0 / orbit, ty = F.balcony;
  const cap = (gap, rise, r = 0.9) => {
    phi += (gap + r) / orbit; ty = round2(ty + rise);
    const p = add(disc('cap', tc[0] + orbit * Math.cos(phi), tc[1] + orbit * Math.sin(phi), ty, r, { phi }));
    phi += r / orbit;
    caps.push(p); node(tooth, p); coin(p.cx, p.top, p.cz, 2);
    return p;
  };
  cap(1.6, 1.0); cap(1.9, 1.05);
  // a rest on the Tooth's wall, with a pennant: the gust blows across the two hops after it
  phi += 1.5 / orbit; ty = round2(ty + 1.0);
  const RT = add(onWall('rest', tc[0], tc[1], TT.r, phi + 1.5 / orbit, 3.0, 2.0, ty, {}));
  phi += 3.0 / orbit;
  node(tooth, RT, ...on(RT, -0.7, -0.2)); node(tooth, RT, ...on(RT, 0.7, -0.2));
  cap(1.7, 1.05);
  gust(RT, cap(1.9, 1.05), 2);
  gusts[gusts.length - 1].up = TT.top - 0.6 - gusts[gusts.length - 1].y;   // (it stops short of the Tooth's top)
  cap(1.9, 1.0); cap(1.9, 0.95);
  const tip = add(disc('tip', tc[0], tc[1], TT.top, TT.r));
  const lastPhi = caps[caps.length - 1].phi;
  node(tooth, tip, tc[0] + Math.cos(lastPhi) * 1.9, tc[1] + Math.sin(lastPhi) * 1.9);
  node(tooth, tip, tc[0], tc[1] + 0.2);
  // the fur hood is found here and nowhere else
  const chest = { id: 'chest', x: tc[0] + Math.cos(lastPhi + 2.2) * 1.5, y: TT.top, z: tc[1] + Math.sin(lastPhi + 2.2) * 1.5, yaw: lastPhi + 2.2 + Math.PI / 2, cosmetic: 'hat:furHood' };
  caches.push({ id: 'g3', x: tc[0] + Math.cos(lastPhi - 2.0) * 1.7, y: TT.top, z: tc[1] + Math.sin(lastPhi - 2.0) * 1.7, value: 40 });

  // ---- the ice slide (the quick way down): a tongue of packed snow out from the summit's south side, and from
  // its end the fall: out and down past all three turns, in to land on the pool's bank, then its run across
  // the pool and down the glacier. The fall can't be stood on: touch it and you are away (slide.js)
  const aS = SOUTH + F.slide.bearing, SL = F.slide;
  const tongue = add(rect('tongue', ...pol(3.25, aS), F.summit, 0.85, SL.half, -aS, { a: aS }));
  const fall = SL.fall.map(([r, yy]) => [pol(r, aS)[0], yy, pol(r, aS)[1]]), landAt = fall.length + SL.foot.length - 1;
  const path = slidePath([...fall, ...SL.foot, ...SL.run.map(([x, z]) => [x, 0, z])], { step: 0.4, groundFrom: landAt, ground: (x, z) => groundH(x, z) + 0.03 });
  const slide = { path, half: SL.half, from: path.at[1], until: 0, land: path.at[landAt], mouth: { ...xz(pol(3.3, aS)), y: F.summit, r: 1.1 }, a: aS };
  // Under its low end a heap of fallen ice, so nobody walks in beneath the last of it; and under its toe, where
  // it comes down to the pool's bank, low blocks you can step up: the ice carries you off from `until` up, knee
  // high and more, so brushing its toe as you cross the pool doesn't
  const heap = [], over = (d) => { const q = slideAt(path, d); return q.y - groundH(q.x, q.z); };
  for (let d = slide.land - 0.3; d > slide.from && over(d) < 3.5; d -= over(d) < 0.9 ? 0.6 : 1.3) {
    const q = slideAt(path, d), g = groundH(q.x, q.z), toe = q.y - g < 0.9;
    if (toe) slide.until = d;
    if (q.y - g > 0.2) heap.push({ x: q.x, z: q.z, rot: Math.atan2(-q.tz, q.tx), y0: g - 0.5, y1: q.y - (toe ? 0.08 : 0.55), hx: toe ? 0.34 : 0.7, hz: SL.half + 0.15, toe });
  }
  slide.until -= 0.3;
  // (gold down the fall, for whoever rides it; added last, so the other coins keep their ids)
  for (let d = slide.from + 5; d < slide.land - 2; d += 5.5) { const q = slideAt(path, d); coins.push({ id: 'c' + coins.length, x: q.x, y: q.y, z: q.z, value: 2, slide: true }); }

  // ---- colliders
  const colliders = pieces.map(colliderOf);
  for (const s of [-1, 1]) colliders.push(cyl(...on(tongue, tongue.hx - 0.14, s * (tongue.hz + 0.06)), 0.15, F.summit, F.summit + 0.95, 'ice'));   // (the horns at its end)
  for (const h of heap) colliders.push(obox(h.x, (h.y0 + h.y1) / 2, h.z, h.hx, (h.y1 - h.y0) / 2, h.hz, h.rot, 'ice'));
  // the spire itself, a thin slice at a time (each as wide as its foot), up to under the summit: thin enough
  // that the lip each one leaves round the next is too narrow to stand on (SLICE); and the Tooth
  for (let y0 = -2; y0 < F.summit - THICK.summit - 1e-6; y0 += SLICE) colliders.push({ ...cyl(0, 0, spireR(Math.max(0, y0)), y0, Math.min(y0 + SLICE, F.summit - THICK.summit), 'stone'), spire: true });
  colliders.push(cyl(tc[0], tc[1], TT.r, -2, TT.top - THICK.tip, 'stone'));
  // the cairn and the block of ice at the summit, his windbreak on the balcony, the camp, the cave's walls, the rowboat
  colliders.push(cyl(cairn.x, cairn.z, 0.42, F.summit, F.summit + 0.9, 'stone'));
  colliders.push(obox(block.x, F.summit + 0.35, block.z, 0.42, 0.35, 0.34, block.rot, 'ice'));
  const wb = on(balcony, 3.4, -1.0);
  colliders.push(obox(wb[0], balcony.top + 0.45, wb[1], 0.3, 0.45, 0.65, balcony.rot, 'snow'));
  colliders.push(cyl(camp.x, camp.z, 1.3, camp.y - 1, camp.y + 1.3, 'snow'));
  colliders.push(obox(sledge.x, sledge.y + 0.25, sledge.z, 0.95, 0.25, 0.4, sledge.rot, 'wood'));
  // (the cave is shut on three sides: its two pillars, the wall of ice behind them, and the slab across the top)
  for (const s of [-1, 1]) colliders.push(cyl(...inCave(1.9 * s, 0.6), 0.8, cave.y - 1, cave.y + 2.4, 'ice'));
  colliders.push(obox(inCave(0, 2.3)[0], cave.y + 0.8, inCave(0, 2.3)[1], 2.5, 1.8, 0.4, cave.rot, 'ice'));
  colliders.push(obox(inCave(0, 1.1)[0], cave.y + 2.75, inCave(0, 1.1)[1], 2.7, 0.35, 1.3, cave.rot, 'ice'));
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));

  const checkpoints = [
    { id: 'foot', x: 1.9, y: groundH(1.9, -13.4), z: -13.4 },
    { id: 'low', ...xz(on(R0, -1.0, 0.7)), y: R0.top },
    { id: 'balcony', ...xz(on(balcony, -2.9, 0.9)), y: balcony.top },
    { id: 'half', ...xz(on(R2, -1.1, 0.7)), y: R2.top },
    { id: 'shoulder', ...xz(on(shoulder, -1.6, 0.6)), y: shoulder.top },
    { id: 'summit', ...xz(pol(1.9, aTop - 1.0)), y: F.summit },
    { id: 'toothFoot', ...xz(on(landing, -1.3, 0.5)), y: landing.top },
    { id: 'tooth', x: tc[0] + Math.cos(lastPhi + 3.9) * 1.4, y: TT.top, z: tc[1] + Math.sin(lastPhi + 3.9) * 1.4 },
  ];
  const down = { x: spawn.x + 1.4, y: groundH(spawn.x + 1.4, spawn.z + 1.6), z: spawn.z + 1.6, yaw: 0 };

  // ---- the story: the note on his sledge, Journal VII in the ice, and two things to look at
  const sd = [Math.sin(sledge.rot), Math.cos(sledge.rot)];
  const note = { id: 'note', x: sledge.x + sd[0] * 1.3, z: sledge.z + sd[1] * 1.3, r: 1.7 };
  note.y = groundH(note.x, note.z);
  const looks = [
    { id: 'view', ...xz(on(shoulder, 1.5, -0.8)), y: shoulder.top, r: 1.3, prompt: 'Look at the view', text: 'view' },
    { id: 'cairn', x: cairn.x, z: cairn.z, y: F.summit, r: 1.0, prompt: 'Look at the cairn', text: 'cairn' },
  ];
  const spots = { note, journal, looks };

  // ---- the avalanche run (frostspire-run.js): the trough round the mountain, what is in it, the horns at the
  // glacier's foot. Solid on foot (troughSolids: frostspire.js adds them to the colliders it hands the game; the
  // climb's own checks are run without them, as it was laid). The slide ends where the run's plunge does: a ride
  // got on lower down is a plain ride to the fall's foot, and only going off the top brings the snow down
  const TR = frostTrough(), { run, solids: troughSolids, horns, pile } = TR.laid, tw = {};
  slide.end = run.plunge.to;

  /** Is this a spot where a snow pine or a boulder may stand (on the snow, clear of the way up, the camps, the Tooth and the trough)? */
  const clear = (x, z, pad = 0) => {
    const r = Math.hypot(x, z), g = frostGround(x, z);
    if (r > 18) {
      const w = TR.near(x, z, tw);
      if (Math.abs(w.u) < TROUGH.half + TROUGH.rise + 1 + pad && w.s > TR.land + TROUGH.on - 3 && w.s < TR.gate + 6) return false;
      if (horns.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + 2 + pad) || Math.hypot(x - pile.x, z - pile.z) < pile.r + pad) return false;
    }
    if (r < 13 + pad || g.h < 0.7 + pad * 0.2) return false;
    if (Math.abs(x) < 6 + pad && z < 0) return false;                                  // the glacier
    if (Math.hypot(x - tc[0], z - tc[1]) < TT.r + 2.5 + pad) return false;
    if (Math.hypot(x - camp.x, z - camp.z) < 5.5 || Math.hypot(x - cave.x, z - cave.z) < 6 || Math.hypot(x - rowboat.x, z - rowboat.z) < 5.5) return false;
    if (heap.some((h) => Math.hypot(x - h.x, z - h.z) < 3 + pad)) return false;
    return !route.some((q) => !q.piece && Math.hypot(q.x - x, q.z - z) < 2.6 + pad);
  };

  return {
    pieces, colliders, route, tooth, groundAt, groundTag, waterY: 0,
    bounds: { r: 62 },
    spawn, exit, rowboat, camp, sledge, snowshoes, cave, pool, highCamp, checkpoints, coins, caches,
    chests: [chest],
    summit: { x: journal.x, y: journal.y, z: journal.z }, vault,
    flower: saxifrage,
    spots, cairn, block, ropes, gusts, clear, shoreR, slide, heap, tongue,
    run, trough: TR, troughSolids, horns, pile,
    balcony, shoulder, top, bridge, landing, tip, caps, rests: [R0, R1, R2, R3, RT], toothAt: { x: tc[0], z: tc[1] },
    // how high you are, for the music: 0 at the spire's foot, 1 on the summit
    altitude: { base: F.apron, top: F.summit },
    hubs: [
      { x: 0, z: 0, orbit: 10.6, base: F.apron + 0.2, top: F.summit - 0.6 },
      { x: tc[0], z: tc[1], orbit: orbit, base: F.balcony + 0.6, top: TT.top - 0.6 },
    ],
    // a long fall puts you back at your last lantern; the high lanterns offer the quick way back to the beach
    fallBack: { drop: ASHORE.design.safeDrop, below: 3, safe: [], down, from: ['balcony', 'shoulder', 'summit', 'tooth'], label: 'Climb down to the beach' },
  };
}

// -------------------------------------------------------------- validation
/** Check the layout against the design limits. Returns { ok, errors, stats }. */
export function validateFrostspire(L) {
  const errors = [], D = ASHORE.design;
  const HEAD = ASHORE.height + 0.2;
  const icy = (q) => q.piece?.tag === 'ice';
  const check = (nodes, lim, label) => {
    let jumps = 0, ice = 0, above = 0;
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i];
      if (!A.piece && !B.piece) continue;   // a walk over open ground isn't a jump (the climber checks it)
      const where = `${label}[${i}] ${A.piece?.kind || 'ground'}→${B.piece?.kind || 'ground'}`;
      const dy = B.y - A.y, gap = A.piece && B.piece ? footGap(nodeFoot(A), nodeFoot(B)) : 0;
      if (dy > lim.up + 1e-6) errors.push(`${where}: jump up ${dy.toFixed(2)} > ${lim.up}`);
      if (gap > lim.gap + 1e-6) errors.push(`${where}: gap ${gap.toFixed(2)} > ${lim.gap}`);
      if (gap > 0.05 || dy > ASHORE.stepUp) jumps++;
      // onto or off ice: a short hop, and ice wide enough to stop on
      if (A.piece !== B.piece && (icy(A) || icy(B))) {
        if (icy(B)) ice++;
        if (gap > D.iceGap + 1e-6) errors.push(`${where}: gap ${gap.toFixed(2)} onto or off ice > ${D.iceGap}`);
        // high up, never from one shelf of ice straight onto the next
        if (icy(A) && icy(B) && A.piece.kind === 'ice' && B.y > FROST.balcony) errors.push(`${where}: two shelves of ice in a row above the balcony`);
      }
      // a miss should cost seconds: something to land on within a safe drop, or a long fall back to a lantern
      if (gap > 0.05 || icy(A) || icy(B)) {
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, low = Math.min(A.y, B.y);
        const sup = supportAt(L, mx, mz, low - 0.5);
        if (Number.isFinite(sup) && low - sup > D.safeDrop) {
          const lantern = Math.max(-Infinity, ...L.checkpoints.filter((c) => c.y <= A.y + 0.01).map((c) => c.y));
          // (landing beside that lantern costs no more than being sent back to it)
          if (!(lantern - sup > L.fallBack.below) && sup < lantern - 0.5) errors.push(`${where}: a miss drops ${(low - sup).toFixed(1)} m (max ${D.safeDrop})`);
          else above = Math.max(above, A.y - lantern);
        }
      }
    }
    return { jumps, ice, above };
  };
  const main = check(L.route, FROST_LIMITS.main, 'main');
  const tooth = check(L.tooth, FROST_LIMITS.tooth, 'tooth');
  // a long fall never costs more than a stretch: a lantern within 9 m below every hop
  if (main.above > 9) errors.push(`a fall on the way up can cost ${main.above.toFixed(1)} m of climbing (at most 9)`);
  for (const p of L.pieces) if (p.tag === 'ice' && p.minWidth < D.iceWidth - 1e-6) errors.push(`${p.id} ${p.kind}: ice only ${p.minWidth.toFixed(2)} m wide (at least ${D.iceWidth})`);
  // headroom: nothing hangs low over a place you stand
  for (const P of L.pieces) {
    for (const Q of L.pieces) {
      const under = Q.top - Q.thick;
      if (Q === P || under <= P.top + 0.05 || under >= P.top + HEAD) continue;
      if (under < P.top + 0.45 && Q.top <= P.top + 1) continue;   // the face of a step up, not a ceiling
      if (Q.kind === 'summit' || Q.kind === 'tip') continue;       // a tower's top is no wider than the rock every ledge is set into
      if (footGap(P.foot, Q.foot) < 0.01) { errors.push(`${P.id} ${P.kind}: only ${(under - P.top).toFixed(2)} m under ${Q.id} ${Q.kind}`); break; }
    }
  }
  // the spire's own collider is a stack of slices: the lip each leaves must be too narrow to stand on
  // (the capsule rests on a rim only within radius × sin(slopeMax) of it, and the slice above keeps it a radius out)
  const slices = L.colliders.filter((c) => c.spire);
  for (let i = 1; i < slices.length; i++) {
    const lip = slices[i - 1].r - slices[i].r;
    if (lip > ASHORE.radius * (1 - Math.sin(ASHORE.slopeMax)) - 0.01) { errors.push(`the spire's wall has a lip ${lip.toFixed(2)} m wide at ${slices[i].y0.toFixed(1)} m: wide enough to stand on`); break; }
  }
  if (L.coins.length < 40 || L.coins.length > 80) errors.push(`coins ${L.coins.length} not in 40..80`);
  for (const c of [...L.coins, ...L.caches, ...L.checkpoints, L.vault, L.spots.note, L.spots.journal, ...L.spots.looks, ...L.chests]) {
    if (c.slide) continue;   // (gold down the slide hangs over its ice: checked with the slide)
    const sup = supportAt(L, c.x, c.z, c.y + 0.05);
    if (Math.abs(sup - c.y) > 0.3) errors.push(`${c.id || 'vault'}: floating or buried (${c.y.toFixed(2)} vs ${sup.toFixed(2)})`);
  }
  // a gust: across the hop or two after a rest to wait on, never over ice or a lantern
  const byId = Object.fromEntries(L.pieces.map((p) => [p.id, p]));
  for (const g of L.gusts) {
    let hops = 0;
    for (const way of [L.route, L.tooth]) {
      for (let i = 1; i < way.length; i++) {
        const A = way[i - 1], B = way[i];
        if (A.piece === B.piece || !inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2)) continue;
        hops++;
        if (icy(A) || icy(B)) errors.push(`gust ${g.id}: blows over ice`);
      }
    }
    if (hops !== g.hops) errors.push(`gust ${g.id}: blows across ${hops} hops, laid out for ${g.hops}`);
    if (hops > D.gustHops) errors.push(`gust ${g.id}: blows across ${hops} hops (at most ${D.gustHops})`);
    if (byId[g.from]?.kind !== 'rest') errors.push(`gust ${g.id}: no rest to wait on before it`);
    if (L.checkpoints.some((c) => inGust(g, c.x, c.y + 0.5, c.z))) errors.push(`gust ${g.id}: blows over a lantern`);
  }
  // the story: the journal waits where the climb ends, by the summit's lantern
  const J = L.spots.journal, K = L.checkpoints.find((c) => c.id === 'summit');
  if (Math.abs(J.y - FROST.summit) > 0.01) errors.push('story: the journal is not on the summit');
  if (!K || !L.route.some((q) => Math.hypot(q.x - K.x, q.z - K.z) < 2.2 && Math.abs(q.y - K.y) < 1)) errors.push("story: the way to the journal doesn't pass the summit's lantern");
  for (const sp of L.spots.looks) if (Math.hypot(sp.x - J.x, sp.z - J.z) < sp.r + J.r && Math.abs(sp.y - J.y) < 1.2) errors.push(`story: the ${sp.id} spot overlaps the journal's`);
  if (!L.chests[0]?.cosmetic) errors.push("the Tooth's chest has no cosmetic of its own");
  for (const id of L.fallBack.from) if (!L.checkpoints.some((c) => c.id === id)) errors.push(`fallBack: no lantern "${id}"`);
  // every lantern is lit by walking the way it stands on (ashore.js lights one within 2 m)
  for (const c of L.checkpoints) {
    const way = c.id.startsWith('tooth') ? L.tooth : L.route;
    if (!way.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 1.9 && Math.abs(q.y - c.y) < 1.5)) errors.push(`lantern ${c.id}: the way doesn't pass within reach of it`);
  }
  // the Tooth stands clear of the way up the glacier, the pool, the cave and the camp
  const T = L.toothAt;
  for (const [what, q, far] of [['the pool', L.pool, 12], ['the ice cave', L.cave, 10], ['the camp', L.camp, 10]]) {
    if (Math.hypot(T.x - q.x, T.z - q.z) < far) errors.push(`the Tooth stands ${Math.hypot(T.x - q.x, T.z - q.z).toFixed(1)} m from ${what} (at least ${far})`);
  }
  if (Math.abs(T.x) < 9 && T.z < 0) errors.push('the Tooth stands on the way up the glacier');
  // the ice slide: its fall only ever goes down, stands clear of everything you climb (over a ledge by more than
  // a jump reaches, or well out from it), with no gust across it, and meets the ground where it says it lands
  const S = L.slide, slideStats = { length: S.path.length, steepest: 0, clear: Infinity };
  const bad = new Set();
  for (const q of S.path.pts) {
    if (q.s < S.from || q.s > S.land) continue;
    const high = q.y - L.groundAt(q.x, q.z);
    slideStats.steepest = Math.max(slideStats.steepest, Math.asin(Math.min(1, -q.ty)));
    if (q.ty > 0.02) bad.add('the ice slide climbs on its way down');
    if (q.s < S.land - 1.5 && high < 0.3) bad.add(`the ice slide meets the ground ${(S.land - q.s).toFixed(1)} m before it lands`);
    if (L.gusts.some((g) => inGust(g, q.x, q.y + 0.9, q.z))) bad.add('a gust blows across the ice slide');
    for (const p of L.pieces) {
      if (p.kind === 'tongue' || p.kind === 'summit') continue;
      const d = footGap([[q.x, q.z]], p.foot) - S.half;
      if (q.y >= p.top + 3.3 || q.y + HEAD + 0.3 <= p.top - p.thick) continue;   // well over it, or well under
      slideStats.clear = Math.min(slideStats.clear, d);
      if (d < 1.5) bad.add(`the ice slide passes ${Math.max(0, d).toFixed(1)} m from ${p.id} ${p.kind} at ${q.y.toFixed(1)} m (at least 1.5)`);
    }
  }
  const landed = S.path.pts[Math.round(S.land / S.path.step)];
  if (Math.abs(landed.y - L.groundAt(landed.x, landed.z)) > 0.15) bad.add('the ice slide lands above or below the ground');
  if (slideStats.steepest > 1.3) bad.add(`the ice slide is ${(slideStats.steepest * 57.3).toFixed(0)}° at its steepest (at most 75°)`);
  if (supportAt(L, S.mouth.x, S.mouth.z, S.mouth.y + 0.05) !== FROST.summit) bad.add("the ice slide's mouth is not on the summit");
  for (const c of L.coins) if (c.slide && !S.path.pts.some((q) => Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) < 0.3)) bad.add(`${c.id}: not on the ice slide`);
  if (L.heap.filter((h) => !h.toe).length < 2) bad.add('nothing stands under the low end of the ice slide');
  if (!(S.until > S.from && S.until < S.land) || S.land - S.until > 5) bad.add(`the ice slide carries you off as far down as ${S.until.toFixed(1)} m of ${S.land.toFixed(1)}`);
  errors.push(...bad);
  // the avalanche run: within the run's limits by its own numbers (ASHORE.avalanche), and the trough to a walker
  const ran = validateRun(L, ASHORE), walked = validateTrough(L);
  errors.push(...ran.errors.map((e) => `avalanche ${e}`), ...walked.errors);
  const stats = { run: ran.stats, trough: walked.stats, slide: slideStats, pieces: L.pieces.length, colliders: L.colliders.length, coins: L.coins.length, jumps: main.jumps, ice: main.ice, gusts: L.gusts.length, toothJumps: tooth.jumps, toothAt: Math.atan2(T.z, T.x) };
  return { ok: errors.length === 0, errors, stats };
}
