// The test gully: a boulder run (run.js) on a ridge of its own, which nothing
// in the game leads to (tidewake.debug.run() lands you on it, and
// tools/check.mjs runs it). A walled court at the top with the idol on its
// plinth and the boulder's door behind it; a gully winding 300 m down the
// ridge's back with one of everything in it (logs, streams and cracks, low
// lintels, rocks to one side and the other, a fork round a pillar with the
// coins down one arm of it); and the gate onto the beach, where the rowboat
// waits. About 41 s at a run.
//
// The ice gully (`buildGullyLayout('ice')`, tidewake.debug.run('ice')) is the
// same idea in another kind of run (Phase 19): no idol and no court, but a
// ledge with a mouth at its edge; over it a plunge down a steep fall, ridden
// as an ice slide; at its foot a trough of ice winding 240 m down to the
// beach at 10 m/s, with an avalanche (`chaser`) behind you and one of
// everything in the way. About 27 s. Its numbers are its own (`ICE_TUNE`).
//
// This file says where everything is; gully.js draws it. Pure data (no
// three.js), so it runs in Node. Follows the level contract in shapes.js,
// plus `run` (run.js) and `gully` (what gully.js draws from: `kind`, too).
import { slidePath } from './slide.js';
import { box } from './shapes.js';
import { ASHORE } from '../config.js';

// half: the gully's half width (m): on a phone the lanes past a rock are a thumb's nudge apart at this, no less.
// wall: how high its banks stand over its floor, rising over `bank` m; beyond their crest the ridge falls away at `fall`.
// top, beach: the court's height and the beach's at the gate; door, gate: where they are (z); court: how long the
// level court is; sway, wave: how far and how often the gully swings from side to side; trench: how deep a gap is cut.
export const GULLY = { half: 3, wall: 3.2, bank: 2.5, crest: 3, fall: 0.5, top: 36, beach: 1.4, bed: -3, door: -150, gate: 150, end: 180, court: 40,
  sway: 15, wave: 125, trench: 1.1, r: 2.2, lag: 2.4, idol: 28.5, shore: 200 };
// The ice gully, as GULLY where it doesn't say. ledge: the flat at the top, from `door` to `lip` (z), with the
// mouth `mouth` m short of the lip; drop: [z, y] down from the lip to its foot (the last), where the trough
// starts at `trough` m high and swings (`sway`, `wave`) on down to the beach. `lag`: the snow is 1.6 s behind at
// the plunge's foot, not 2.4: you come off it faster than you slide, and 2.4 would still be 2 s back at the first
// obstacles (the chaser closes to its 1.4 s only slowly), where two mistakes in a row should be the end.
export const ICE_GULLY = { ...GULLY, lag: 1.6, door: -136, lip: -114, mouth: 3, top: 34, trough: 6.5, sway: 10, wave: 160,
  drop: [[-110, 32.6], [-106, 28.4], [-102, 22.4], [-98, 16.4], [-94, 11.4], [-90, 8.4], [-86, 7.1]] };
// The ice gully's numbers over ASHORE.chase (run.js, `tune`): quicker than a run on foot, so a crevasse may be
// wider, and shorter for opening with a plunge. (19.2 gives Frostspire its own, ASHORE.avalanche.)
export const ICE_TUNE = { speed: 10, gap: 4, length: [22, 40] };

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

const built = {};

/** A gully's path, where its gate is along it, and the ground's height anywhere: built once for each kind. */
function gully(kind = 'stone') {
  if (built[kind]) return built[kind];
  const M = kind === 'ice' ? ICE_GULLY : GULLY, ctrl = [];
  let foot = null, lip = null;
  if (kind === 'ice') {
    // the ledge, the fall, and the trough down to the gate and on onto the beach
    for (let z = M.door; z <= M.lip + 1e-6; z += 6) ctrl.push([0, M.top, z]);
    if (ctrl[ctrl.length - 1][2] < M.lip) ctrl.push([0, M.top, M.lip]);
    lip = ctrl.length - 1;
    for (const [z, y] of M.drop) ctrl.push([0, y, z]);
    foot = ctrl.length - 1;
    const z0 = M.drop[M.drop.length - 1][0];
    for (let z = z0 + 6; z <= M.end + 1e-6; z += 6) {
      const sway = smooth((z - z0) / 30) * (1 - smooth((z - (M.gate - 50)) / 30));
      const down = smooth((z - z0) / (M.gate - z0));
      const y = z > M.gate ? M.beach - ((z - M.gate) / (M.end - M.gate)) * 0.5 : M.trough + (M.beach - M.trough) * down;
      ctrl.push([M.sway * sway * Math.sin(((z - z0) / M.wave) * Math.PI * 2), y, z]);
    }
  } else {
    for (let z = M.door; z <= M.end + 1e-6; z += 6) {
      // straight through the court and out through the gate, swinging in between
      const sway = smooth((z - (M.door + M.court)) / 30) * (1 - smooth((z - (M.gate - 50)) / 30));
      const down = smooth((z - (M.door + M.court - 4)) / (M.gate - (M.door + M.court - 4)));
      const y = z > M.gate ? M.beach - ((z - M.gate) / (M.end - M.gate)) * 0.5 : M.top + (M.beach - M.top) * down;
      ctrl.push([M.sway * sway * Math.sin(((z - M.door - M.court) / M.wave) * Math.PI * 2), y, z]);
    }
  }
  const path = slidePath(ctrl, { step: 0.4 }), pts = path.pts;
  const gate = pts.find((p) => p.z >= M.gate).s;
  /** The path's sample nearest (x, z) (the path never turns back on itself, so the search is along z). */
  const near = (x, z) => {
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].z < z) lo = m; else hi = m; }
    let best = lo, d2 = Infinity;
    for (let n = Math.max(0, lo - 45); n <= Math.min(pts.length - 1, lo + 45); n++) {
      const e = (pts[n].x - x) * (pts[n].x - x) + (pts[n].z - z) * (pts[n].z - z);
      if (e < d2) { d2 = e; best = n; }
    }
    return best;
  };
  built[kind] = { M, path, gate, near, gaps: [], foot: foot == null ? null : path.at[foot], lip: lip == null ? null : path.at[lip] };
  return built[kind];
}

/**
 * The ground's height at (x, z): the gully's floor along the path, its banks,
 * and the ridge falling away from their crests to the sea; a wall behind the
 * court (or the ledge); a beach past the gate. `kind`: 'stone' or 'ice'.
 */
export function gullyGround(x, z, kind = 'stone') {
  const G = gully(kind), M = G.M, pts = G.path.pts, n = G.near(x, z), p = pts[n];
  if (Math.hypot(x, z) > M.shore + 6) return -Infinity;
  const f = Math.hypot(p.tx, p.tz) || 1, fx = p.tx / f, fz = p.tz / f, dx = x - p.x, dz = z - p.z;
  const along = dx * fx + dz * fz, u = -dx * fz + dz * fx, side = Math.max(0, Math.abs(u) - M.half);
  // past the path's end: the beach, down into the sea
  if (n === pts.length - 1 && along > 0) return Math.max(M.bed, p.y - along * 0.12 - side * 0.04);
  // (behind the court the wall closes it: the distance out is from the path's first point)
  const e = n === 0 && along < 0 ? Math.hypot(side, -along) : side;
  const open = smooth((p.s - (G.gate - 1)) / 9), wall = M.wall * (1 - open);
  let y = p.y + wall * smooth(e / M.bank) - Math.max(0, e - M.bank - M.crest) * (M.fall + (0.1 - M.fall) * open);
  if (e === 0) for (const g of G.gaps) if (p.s + along > g.s0 && p.s + along < g.s1 && u > g.u0 && u < g.u1) y -= M.trench;
  return Math.max(M.bed, y);
}

/** Build the test gully's layout ('stone', or 'ice': gullyIce). The same every time: nothing is random. */
export function buildGullyLayout(kind = 'stone') {
  if (kind === 'ice') return gullyIce();
  const M = GULLY, G = gully(), path = G.path, V = ASHORE.chase.speed, half = M.half;
  const at = (s, u = 0, out = {}) => {
    const k = Math.min(path.pts.length - 1, Math.round(s / path.step)), p = path.pts[k], f = Math.hypot(p.tx, p.tz) || 1;
    out.x = p.x - (p.tz / f) * u; out.y = p.y; out.z = p.z + (p.tx / f) * u; out.yaw = Math.atan2(p.tx, p.tz);
    return out;
  };
  const from = M.idol + 1.5, T = (t) => from + t * V; // (t: seconds into a clean run)
  const obstacles = [], coins = [];
  const add = (t, kind, o = {}) => { const k = { s: T(t), kind, ...o }; obstacles.push(k); return k; };
  const coin = (s, u = 0, h = 0) => coins.push({ id: 'g-r' + coins.length, s, u, h, value: 1 });
  /** Coins in a row from t0 to t1 s, across from u0 to u1. */
  const line = (t0, t1, n, u0 = 0, u1 = u0) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; coin(T(t0 + (t1 - t0) * k), u0 + (u1 - u0) * k); } };
  /** Three coins in an arc over something: they say "jump". */
  const arc = (k, u = 0) => { const mid = k.s + (k.len ?? 0.5) / 2; coin(mid - 1.5, u, 0.9); coin(mid, u, 1.35); coin(mid + 1.5, u, 0.9); };
  /** Three coins under a bar: they say "duck". */
  const under = (k, u = 0) => { for (const d of [-1.6, 0.2, 2]) coin(k.s + d, u); };

  line(1.2, 2.4, 4);
  arc(add(3, 'log', { h: 0.5, look: 'trunk' }));
  line(3.8, 4.5, 3);
  arc(add(5, 'log', { h: 0.8, look: 'column' }));
  line(6.2, 7.6, 4, 0.5, 1.7);
  add(7.5, 'rock', { u0: -half, u1: 0.2 });
  line(8.4, 9.6, 4, 0.6, -1.7);
  add(9.5, 'rock', { u0: -0.4, u1: half });
  line(10.3, 10.9, 3, -1.4, -1);
  under(add(11.5, 'bar', { h: 1.2, look: 'lintel' }), -1);
  arc(add(13.5, 'gap', { len: 2, look: 'stream' }), -0.5);
  line(14.4, 15, 3, -0.3, 0);
  arc(add(15.5, 'log', { h: 0.6, look: 'trunk' }));
  under(add(17, 'bar', { h: 1.0, look: 'roots' }));
  // the fork: a pillar down the middle, and the coins down its left arm
  line(18.1, 19.2, 4, -0.4, -1.95);
  add(19.5, 'rock', { u0: -0.9, u1: 0.9, len: 15, look: 'pillar' });
  line(19.6, 21.4, 7, -1.95);
  arc(add(23, 'gap', { len: 3, look: 'crack' }), -0.8);
  line(24.3, 25.3, 4, 1.4, 2.05);
  add(25, 'rock', { u0: -1.1, u1: 1.1 });
  arc(add(26.5, 'log', { h: 0.8, look: 'column' }), 1);
  under(add(28.2, 'bar', { h: 1.1, look: 'lintel' }), 0.4);
  // a way through the middle of two
  add(30, 'rock', { u0: -half, u1: -1 });
  add(30, 'rock', { u0: 1, u1: half });
  line(29.5, 30.5, 4, 0);
  arc(add(31.5, 'gap', { len: 2.5, look: 'stream' }));
  arc(add(33, 'log', { h: 0.7, look: 'trunk' }));
  under(add(34.5, 'bar', { h: 1.2, look: 'roots' }));
  line(35.9, 36.8, 3, -1, -1.5);
  add(36.5, 'rock', { u0: 0, u1: half });
  line(37.5, 38.3, 3, 0.8, 1.5);
  add(38, 'rock', { u0: -half, u1: 0 });
  line(39, 39.9, 4, 0.9, 0);
  // the gate: its two posts, with less between them than the boulder is wide
  const lane = 1.3;
  obstacles.push({ s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: -half, u1: -lane, h: 3.4, gate: true }, { s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: lane, u1: half, h: 3.4, gate: true });
  coin(G.gate + 2.5); coin(G.gate + 4.5);
  // (the gaps are cut into the ground)
  G.gaps = obstacles.filter((o) => o.kind === 'gap').map((o) => ({ s0: o.s, s1: o.s + o.len, u0: o.u0 ?? -half, u1: o.u1 ?? half }));

  const idol = at(M.idol), spawn = at(from - 7.5, 0.8), out = at(G.gate + 15, 2.2), g0 = at(G.gate - 0.6), lamp0 = at(from - 9, -2.2), lamp1 = at(G.gate + 11, -2.4);
  return {
    // the gate's posts are solid on foot too (the path runs straight down z there)
    colliders: [box(g0.x - half - 1.5, g0.y - 1, g0.z - 0.6, g0.x - lane, g0.y + 3.4, g0.z + 0.6), box(g0.x + lane, g0.y - 1, g0.z - 0.6, g0.x + half + 1.5, g0.y + 3.4, g0.z + 0.6)],
    run: { path, half, idol: { x: idol.x, y: idol.y, z: idol.z, r: 2.4 }, gate: G.gate, obstacles, coins, boulder: { r: M.r, lag: M.lag }, tag: 'stone' },
    gully: { path, gate: G.gate, from, door: at(0) },
    groundAt: gullyGround,
    groundTag: (x, z) => (z > M.gate + 1 ? 'sand' : 'stone'),
    waterY: 0,
    bounds: { r: M.shore },
    spawn: { x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw },
    exit: { x: out.x, y: gullyGround(out.x, out.z), z: out.z, r: 1.8 },
    checkpoints: [{ id: 'g-l0', x: lamp0.x, y: lamp0.y, z: lamp0.z }, { id: 'g-l1', x: lamp1.x, y: gullyGround(lamp1.x, lamp1.z), z: lamp1.z }],
    coins: [], caches: [], chests: [],
    summit: { x: idol.x, y: idol.y, z: idol.z },
    vault: null,
  };
}

/** The ice gully's layout: a mouth on the ledge, the plunge, and the trough with one of everything in it. */
function gullyIce() {
  const M = ICE_GULLY, G = gully('ice'), path = G.path, V = ICE_TUNE.speed, half = M.half, ground = (x, z) => gullyGround(x, z, 'ice');
  const at = (s, u = 0, out = {}) => {
    const k = Math.min(path.pts.length - 1, Math.round(s / path.step)), p = path.pts[k], f = Math.hypot(p.tx, p.tz) || 1;
    out.x = p.x - (p.tz / f) * u; out.y = p.y; out.z = p.z + (p.tx / f) * u; out.yaw = Math.atan2(p.tx, p.tz);
    return out;
  };
  const from = G.lip - M.mouth, to = G.foot, T = (t) => to + t * V; // (t: seconds after the plunge's foot)
  const obstacles = [], coins = [];
  const add = (t, kind, o = {}) => { const k = { s: T(t), kind, ...o }; obstacles.push(k); return k; };
  const coin = (s, u = 0, h = 0) => coins.push({ id: 'gi-r' + coins.length, s, u, h, value: 1 });
  const line = (t0, t1, n, u0 = 0, u1 = u0) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; coin(T(t0 + (t1 - t0) * k), u0 + (u1 - u0) * k); } };
  const arc = (k, u = 0) => { const mid = k.s + (k.len ?? 0.5) / 2; coin(mid - 2, u, 0.9); coin(mid, u, 1.35); coin(mid + 2, u, 0.9); };
  const under = (k, u = 0) => { for (const d of [-2, 0.2, 2.6]) coin(k.s + d, u); };

  // down the fall: a line of coins on the ice
  for (let s = from + 6; s < to - 3; s += 5) coin(s);
  line(0.6, 1.8, 4);
  arc(add(2.5, 'log', { h: 0.5, look: 'drift' }));
  line(3.2, 3.9, 3, 0.4, 1.6);
  add(4, 'rock', { u0: -half, u1: 0.2, look: 'serac' });
  line(4.6, 5.5, 3, 0.6, -1.6);
  add(5.5, 'rock', { u0: -0.4, u1: half, look: 'serac' });
  under(add(7, 'bar', { h: 1.2, look: 'arch' }), -1);
  arc(add(8.5, 'gap', { len: 3, look: 'crack' }), -0.5);
  arc(add(10, 'log', { h: 0.7, look: 'column' }));
  // the fork: a great serac down the middle, and the coins down its left arm
  line(11.05, 11.4, 3, -1, -1.95);
  add(11.5, 'rock', { u0: -0.9, u1: 0.9, len: 18, look: 'pillar' });
  line(11.7, 13.1, 6, -1.95);
  arc(add(14.5, 'gap', { len: 4, look: 'crack' }));
  under(add(16.3, 'bar', { h: 1.0, look: 'icicles' }), 0.4);
  // a way through the middle of two
  add(17.6, 'rock', { u0: -half, u1: -1, look: 'serac' });
  add(17.6, 'rock', { u0: 1, u1: half, look: 'serac' });
  line(17.2, 18, 3, 0);
  arc(add(19, 'gap', { len: 2.5, look: 'stream' }));
  arc(add(20.5, 'log', { h: 0.6, look: 'drift' }));
  line(21.3, 22.3, 4, 0.9, 0);
  // the gate: its two posts, with less between them than the chaser is wide
  const lane = 1.3;
  obstacles.push({ s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: -half, u1: -lane, h: 3.4, gate: true }, { s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: lane, u1: half, h: 3.4, gate: true });
  coin(G.gate + 2.5); coin(G.gate + 4.5);
  G.gaps = obstacles.filter((o) => o.kind === 'gap').map((o) => ({ s0: o.s, s1: o.s + o.len, u0: o.u0 ?? -half, u1: o.u1 ?? half }));

  const mouth = at(from), spawn = at(from - 9, 0.8), out = at(G.gate + 15, 2.2), g0 = at(G.gate - 0.6), lamp0 = at(from - 11, -2.2), lamp1 = at(G.gate + 11, -2.4);
  return {
    colliders: [box(g0.x - half - 1.5, g0.y - 1, g0.z - 0.6, g0.x - lane, g0.y + 3.4, g0.z + 0.6), box(g0.x + lane, g0.y - 1, g0.z - 0.6, g0.x + half + 1.5, g0.y + 3.4, g0.z + 0.6)],
    run: { path, half, mouth: { x: mouth.x, y: mouth.y, z: mouth.z, r: 2.4 }, prompt: 'Slide down', plunge: { to }, gate: G.gate, obstacles, coins,
      boulder: { r: M.r, lag: M.lag }, chaser: 'avalanche', tune: ICE_TUNE, tag: 'snow' },
    gully: { kind: 'ice', path, gate: G.gate, from, foot: to, door: at(0) },
    groundAt: ground,
    groundTag: (x, z) => (z > M.gate + 1 ? 'sand' : 'snow'),
    waterY: 0,
    bounds: { r: M.shore },
    spawn: { x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw },
    exit: { x: out.x, y: ground(out.x, out.z), z: out.z, r: 1.8 },
    checkpoints: [{ id: 'gi-l0', x: lamp0.x, y: lamp0.y, z: lamp0.z }, { id: 'gi-l1', x: lamp1.x, y: ground(lamp1.x, lamp1.z), z: lamp1.z }],
    coins: [], caches: [], chests: [],
    summit: { x: mouth.x, y: mouth.y, z: mouth.z },
    vault: null,
  };
}
