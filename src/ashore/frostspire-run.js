// Frostspire's avalanche run (Phase 19), on paper: the trough of ice round the
// mountain, its ground, what is in the way, the coins and the horns at the
// foot of the lower glacier. Plain data and maths (no three.js, no DOM), so
// tools/check.mjs can validate it, walk it and run it in Node.
// frostspire-layout.js calls buildTrough() for the path and the ground (its
// frostGround cuts the trough with troughGround()), and layTrough() for the
// rest; validateTrough() is the walker's rules, called by validateFrostspire.
//
// The way (spire space: south is -z, bearings atan2(z, x) grow eastwards): off
// the summit and down the frozen fall as the ice slide goes (the plunge), and
// from its foot on the pool's bank a hook to the right across the pool's ice,
// then once round the mountain on the bench the other way from the climb
// (clockwise from above: west, north, east), out past the Tooth's foot, and
// down the lower glacier in one last bend between two horns of rock onto the
// snow above the shingle. The plan had it go east off the pool, the way the
// climb goes; but the ice cave stands on the bench 7 m east of where the fall
// lands, and the Tooth 30 m on, so going east is a hook of 120° straight into
// the cave. Going west follows the fall's own swing (it comes down bending
// that way) and leaves the cave and the Tooth inside the last quarter.
//
// The run is level.run (run.js): `tune` is ASHORE.avalanche, it opens with
// `plunge` (the fall, ridden as an ice slide), sets off at a `mouth` (the
// tongue on the summit) and is chased by the `avalanche`. Its obstacles and
// coins are placed by the second of a clean run (T(t): `t` s after the
// plunge's foot). What stands in the trough is solid on foot as well
// (`solids`: seracs, arches, drifts, the horns) while the run is there to see.
//
// Until you stand on the summit it isn't: the trough lies snowed in, level from
// bank to bank (troughSnow), with nothing of the run in sight from the beach.
// `runSnow` in run.js says when, and frostspire.js does it.
import { slidePath } from './slide.js';
import { runAt, runRows } from './run.js';
import { obox, cyl } from './shapes.js';
import { ASHORE } from '../config.js';

// half: the trough's half width; bank: how high its banks of ploughed snow stand over its floor, reached `rise` m
// out from its edge, and back to the snow round about over `blend` m more; trench: how deep a crevasse is cut,
// and `ramp`: how far in from each of its ends its floor climbs back to the trough's (a way out at each end).
// lag, r: the avalanche's lead at the fall's foot (s: as the ice gully's, ice-gully notes in gully-layout.js) and
// how big it is (the gate's horns stand closer than 2r). way: after the fall's foot, the hook across the pool
// ([x, z]), the round on the bench ([bearing, r]) and the last bend down to the beach ([x, z]). floor: the
// trough's floor by metres past the fall's foot (it falls all the way); on: where the trough is cut (m past the
// foot: off the pool's ice); gate: where the horns stand (m past the foot).
export const TROUGH = {
  half: 3, bank: 1.0, rise: 1.6, blend: 3, trench: 1.0, ramp: 2.0, lag: 1.6, r: 2.2,
  hook: [[1.6, -25.2], [-1.2, -28.0], [-5.0, -30.0]],
  round: [[-1.92, 29.8], [-2.2, 28.8], [-2.52, 28.5], [-2.85, 28.7], [3.1, 29.3], [2.75, 30.2], [2.4, 31.2], [2.05, 32], [1.7, 32.4],
    [1.35, 32.4], [1.0, 32], [0.68, 31.8], [0.38, 32.2], [0.1, 33], [-0.2, 34], [-0.5, 34.8], [-0.78, 35.3]],
  tail: [[19.2, -31.2], [16.4, -35.6], [14.4, -40.2], [13.3, -44.6], [12.9, -49.2], [12.8, -54]],
  floor: [[0, 3.63], [13, 3.63], [24, 3.36], [60, 3.0], [100, 2.7], [130, 2.55], [145, 2.35], [160, 2.05], [172, 1.8], [184, 1.58], [198, 1.43]],
  on: 15, gate: 200,
};

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

/** The trough's floor `d` m past the fall's foot (before the snow round about takes over, past the gate). */
function floorAt(d) {
  const F = TROUGH.floor;
  if (d <= F[0][0]) return F[0][1];
  for (let i = 1; i < F.length; i++) if (d <= F[i][0]) return F[i - 1][1] + (F[i][1] - F[i - 1][1]) * smooth((d - F[i - 1][0]) / (F[i][0] - F[i - 1][0]));
  return F[F.length - 1][1];
}

/**
 * The run's path: the fall as the ice slide has it (the same control points, so the plunge rides the same
 * ice to the centimetre), then the trough. `fall`: the slide's control points down to where it lands (the
 * last); `natural(x, z)`: the snow before any trough is cut. Returns { path, land (m: the fall's foot),
 * gate (m), near(x, z) → { s, u, d2 } on the trough past the foot, cut: [the crevasses] (filled by layTrough) }.
 */
export function buildTrough(fall, natural) {
  const T = TROUGH, landAt = fall.length - 1;
  // (the first point after the foot is the slide's own first point on the pool, as the slide has it: it shapes the fall's last stretch)
  const after = [...T.hook, ...T.round.map(([a, r]) => pol(r, a)), ...T.tail];
  const ctrl = [...fall, ...after.map(([x, z]) => [x, 0, z])];
  // the trough's floor by how far along it is: measured on the curve as laid flat, which runs where the final one does
  const flat = slidePath(ctrl, { step: 0.4, groundFrom: landAt, ground: () => 0 }), land0 = flat.at[landAt];
  const fp = flat.pts.filter((p) => p.s >= land0 - 1e-6);
  const along = (x, z) => {
    let best = 0, d2 = Infinity;
    for (let n = 0; n < fp.length; n++) { const e = (fp[n].x - x) ** 2 + (fp[n].z - z) ** 2; if (e < d2) { d2 = e; best = n; } }
    return fp[best].s - land0;
  };
  const gateD = T.gate;
  const path = slidePath(ctrl, { step: 0.4, groundFrom: landAt, ground: (x, z) => {
    const d = along(x, z), k = smooth((d - gateD - 1) / 4);
    return floorAt(d) + (natural(x, z) + 0.03 - floorAt(d)) * k;
  } });
  const land = path.at[landAt];
  const pts = path.pts.filter((p) => p.s >= land - 1e-6).map((p) => { const f = Math.hypot(p.tx, p.tz) || 1; return { x: p.x, y: p.y, z: p.z, s: p.s, fx: p.tx / f, fz: p.tz / f }; });
  const near = (x, z, out = {}) => {
    let best = 0, d2 = Infinity;
    for (let n = 0; n < pts.length; n++) { const e = (pts[n].x - x) ** 2 + (pts[n].z - z) ** 2; if (e < d2) { d2 = e; best = n; } }
    const p = pts[best], dx = x - p.x, dz = z - p.z;
    out.s = p.s + dx * p.fx + dz * p.fz; out.u = -dx * p.fz + dz * p.fx; out.y = p.y; out.d2 = d2;
    return out;
  };
  // (the gate by the floor's own measure: where the path has come `gate` m on from the foot, laid flat)
  const gate = path.pts.find((p) => p.s > land && along(p.x, p.z) >= gateD).s;
  return { path, land, gate, near, cut: [], pts };
}

/** How much of the trough is cut at `s` m along the path: none on the pool's ice, all of it round the bench, none past the horns. */
const strength = (W, s) => smooth((s - W.land - TROUGH.on) / 4) * (1 - smooth((s - W.gate - 1) / 4));

/**
 * The ground at (x, z) with the trough cut into it: `g0` is the snow there before. On the trough, its floor
 * (and a crevasse's cut, deepest in its middle and climbing to the floor at each side); out from its edge, a
 * bank of ploughed snow `bank` m high, and then the snow round about. Where the slope stands higher than the
 * bank, the bank is the cut's own wall.
 */
const _w = {};
export function troughGround(W, x, z, g0) {
  const T = TROUGH, r = Math.hypot(x, z);
  if (r < 18 || r > 56) return g0;
  const w = W.near(x, z, _w), k = strength(W, w.s);
  if (k <= 0) return g0;
  const e = Math.abs(w.u) - T.half;
  if (e > T.rise + T.blend) return g0;
  const yf = w.y - 0.03;
  let h;
  if (e <= 0) h = yf;
  else {
    const C = Math.max(yf + T.bank, g0);
    h = e <= T.rise ? yf + (C - yf) * smooth(e / T.rise) : C + (g0 - C) * smooth((e - T.rise) / T.blend);
  }
  for (const c of W.cut) {
    if (w.s < c.s0 || w.s > c.s1 || w.u < c.u0 || w.u > c.u1) continue;
    // deepest in the middle, climbing to the floor at each end (the trough's sides, if it runs right across)
    h -= T.trench * smooth(Math.min(w.u - c.u0, c.u1 - w.u) / T.ramp);
  }
  return g0 + (h - g0) * k;
}

/**
 * The snow at (x, z) while the trough is snowed in: level from the top of one bank to the top of the other, a
 * little proud in the middle. `h` is the ground there with the trough cut into it, `ground(x, z)` the same
 * anywhere. Off the trough, and past the horns, it is `h`.
 */
const _l = {}, _r = {};
export function troughSnow(W, x, z, h, ground) {
  const T = TROUGH, r = Math.hypot(x, z), edge = T.half + T.rise;
  if (r < 18 || r > 56) return h;
  const w = W.near(x, z, _w), k = strength(W, w.s), u = w.u / edge;
  if (k <= 0 || Math.abs(u) >= 1) return h;
  const a = runAt(W, w.s, -edge, 0, _l), b = runAt(W, w.s, edge, 0, _r), ha = ground(a.x, a.z), hb = ground(b.x, b.z);
  return Math.max(h, ha + (hb - ha) * (u + 1) / 2 + 0.15 * k * (1 - u * u));
}

/**
 * The run itself on the trough `W`: its obstacles and coins by the second, the solids, the horns, where the
 * snow piles up. `mouth`: the tongue's end on the summit; `from`: where the slide sets off (m down the path).
 * Returns { run, solids, horns, pile }.
 */
export function layTrough(W, { mouth, from }) {
  const T = TROUGH, path = W.path, V = ASHORE.avalanche.speed, half = T.half, to = W.land;
  const T_ = (t) => to + t * V;   // (t: seconds after the fall's foot on a clean run)
  const obstacles = [], coins = [];
  const add = (t, kind, o = {}) => { const k = { s: T_(t), kind, ...o }; obstacles.push(k); return k; };
  const coin = (s, u = 0, h = 0) => coins.push({ id: 'av-' + coins.length, s, u, h, value: 1 });
  const line = (t0, t1, n, u0 = 0, u1 = u0) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; coin(T_(t0 + (t1 - t0) * k), u0 + (u1 - u0) * k); } };
  /** Three coins in an arc over something: they say "jump". */
  const arc = (k, u = 0) => { const mid = k.s + (k.len ?? 0.5) / 2; coin(mid - 2, u, 0.9); coin(mid, u, 1.35); coin(mid + 2, u, 0.9); };
  /** Three coins under a bar: they say "duck". */
  const under = (k, u = 0) => { for (const d of [-2, 0.2, 2.6]) coin(k.s + d, u); };

  // ---- the hook across the pool and round onto the west side: nothing in the way for the first five seconds but one drift
  line(1.2, 2.4, 4);
  line(2.8, 3.1, 2, 0, 0.6);
  arc(add(3.6, 'log', { h: 0.5, look: 'drift' }), 0.6);
  line(4.2, 4.6, 3, 0.6, 0);
  // ---- the west side, the open sea on your left: the first arch, a way between two seracs, a fallen column
  under(add(5.2, 'bar', { h: 1.2, len: 0.8, look: 'arch' }));
  line(6.0, 6.3, 3, 0, 0);
  add(6.5, 'rock', { u0: -half, u1: -1, look: 'serac' });
  add(6.5, 'rock', { u0: 1, u1: half, look: 'serac' });
  line(6.8, 7.1, 2, 0, 0);
  arc(add(7.7, 'log', { h: 0.7, look: 'column' }));
  // ---- the north side: the crevasse field, and the fork round a great serac with the coins down its outer arm
  arc(add(8.8, 'gap', { len: 2.5, look: 'crack' }));
  arc(add(10.1, 'gap', { len: 3.5, look: 'crack' }), 0.4);
  arc(add(11.5, 'gap', { len: 3, look: 'crack' }), -0.4);
  line(12.1, 12.5, 3, -0.4, -1.95);
  add(12.9, 'rock', { u0: -0.9, u1: 0.9, len: 16, look: 'pillar' });
  line(13.0, 14.4, 6, -1.95);
  // ---- the east side, under the Tooth: a meltwater stream, icicles under a snow bridge
  arc(add(15.6, 'gap', { len: 2.5, look: 'stream' }));
  under(add(17.1, 'bar', { h: 1.0, len: 1.0, look: 'icicles' }));
  // ---- a breather past the Tooth's foot, and the last bend down between the horns: their two posts, with less
  // between them than the snow is wide
  line(17.8, 18.4, 3, 0, 0.8);
  line(18.8, 19.6, 4, 0.8, 0);
  const lane = 1.3;
  obstacles.push({ s: W.gate - 1.2, kind: 'rock', len: 1.2, u0: -half, u1: -lane, h: 3.4, gate: true, look: 'horn' }, { s: W.gate - 1.2, kind: 'rock', len: 1.2, u0: lane, u1: half, h: 3.4, gate: true, look: 'horn' });
  coin(W.gate + 2.5); coin(W.gate + 4.5);
  // (the crevasses and the stream are cut into the ground)
  W.cut.length = 0;
  for (const o of obstacles) if (o.kind === 'gap') W.cut.push({ s0: o.s, s1: o.s + o.len, u0: o.u0 ?? -half, u1: o.u1 ?? half });

  // ---- solid on foot too: drifts and fallen columns low enough to hop, seracs and arches you go round by the banks
  const at = (s, u = 0) => runAt({ path }, s, u, 0, {});
  const solids = [], rowsOf = runRows({ half, obstacles }).list;
  const block = (s0, s1, u0, u1, y0, y1, tag, o) => {
    const m = at((s0 + s1) / 2, (u0 + u1) / 2);
    solids.push({ ...obox(m.x, (y0 + y1) / 2, m.z, (s1 - s0) / 2, (y1 - y0) / 2, (u1 - u0) / 2, Math.atan2(-m.fz, m.fx), tag), of: o });
  };
  for (const k of rowsOf) {
    if (k.gate) continue;
    const y = at(k.s0).y;
    if (k.kind === 'log') block(k.s0, k.s1, k.u0 - (k.u0 <= -half ? 0.8 : 0), k.u1 + (k.u1 >= half ? 0.8 : 0), y - 0.4, y + k.h, 'snow', k.o);
    else if (k.kind === 'rock') {
      // (a long one, a stretch at a time, so it follows the bend; one against a side stands into the bank)
      const u0 = k.u0 <= -half ? -half - 1.4 : k.u0, u1 = k.u1 >= half ? half + 1.4 : k.u1;
      for (let s = k.s0; s < k.s1 - 1e-6; s += 2.5) block(s, Math.min(k.s1, s + 2.5), u0, u1, y - 0.6, y + k.h, 'ice', k.o);
    } else if (k.kind === 'bar') {
      // an arch: its lintel over the trough at `h`, on two legs at the foot of the banks
      block(k.s0, k.s1, -half - 0.5, half + 0.5, y + k.h, y + k.h + 0.6, 'ice', k.o);
      for (const side of [-1, 1]) { const p = at((k.s0 + k.s1) / 2, side * (half + 0.5)); solids.push({ ...cyl(p.x, p.z, 0.45, y - 0.6, y + k.h + 0.6, 'ice'), of: k.o }); }
    }
  }
  // the horns: two tall stones either side of the glacier's foot, the gate's posts
  const horns = [-1, 1].map((side) => {
    const p = at(W.gate - 0.6, side * (lane + 1.6));
    return { x: p.x, y: p.y, z: p.z, r: 1.6, h: 5.2, side };
  });
  for (const h of horns) solids.push({ ...cyl(h.x, h.z, h.r, h.y - 1, h.y + h.h, 'stone'), horn: true });
  // where the snow piles up against them (run.js jams the chaser `0.6 r` short of the gate) and stops
  const ps = W.gate - T.r * 0.6, pp = at(ps);
  const pile = { s: ps, x: pp.x, y: pp.y, z: pp.z, r: T.r + 2.5 };

  const run = {
    path, half, mouth, from, prompt: 'Slide down', plunge: { to }, gate: W.gate, obstacles, coins,
    boulder: { r: T.r, lag: T.lag }, chaser: 'avalanche', cue: 'avalanche', tune: ASHORE.avalanche, tag: 'snow',
  };
  return { run, solids, horns, pile };
}

/**
 * The trough to a walker, when no avalanche is running (L: Frostspire's layout): the run falls all the way;
 * every crevasse has a way out at its ends no steeper than can be walked, and lies 4 m or more from the way
 * up; nothing of the run stands within 2 m of the way up, which crosses the trough once, where nothing is cut;
 * nothing solid shuts the trough (a way through, or round by the banks); drifts low enough to hop; the horns
 * on the snow above the shingle, and the snow's pile clear of the camp. Returns { errors, stats }.
 */
export function validateTrough(L) {
  const errors = [], W = L.trough, R = L.run, T = TROUGH, P = ASHORE;
  const stats = { metres: W.gate - W.land, crossings: 0, rise: 0, way: Infinity, crevasse: Infinity, camp: 0, radius: Infinity };
  // the way up: the route's walks over open ground (the beach, the glacier, the pool, the spire's foot)
  const walks = [];
  for (let i = 1; i < L.route.length; i++) { const A = L.route[i - 1], B = L.route[i]; if (!A.piece && !B.piece) walks.push([A, B]); }
  const toWay = (x, z) => {
    let d = Infinity;
    for (const [A, B] of walks) {
      const dx = B.x - A.x, dz = B.z - A.z, k = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(x - A.x - dx * k, z - A.z - dz * k));
    }
    return d;
  };
  // it falls all the way, from the fall's foot to the beach
  for (const p of R.path.pts) if (p.s > W.land && p.s < W.gate + 2 && p.ty > 0.002) { errors.push(`trough: it climbs ${(p.s - W.land).toFixed(0)} m past the fall's foot`); break; }
  // how tightly it turns where something is in the way (the sight lines themselves are validateRun's)
  const rows = runRows(R).rows, pts = R.path.pts;
  for (const row of rows) for (let s = row.s0 - 20; s < row.s0; s += 2) {
    const a = pts[Math.min(pts.length - 1, Math.round(s / R.path.step))], b = pts[Math.min(pts.length - 1, Math.round((s + 4) / R.path.step))];
    const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(b.tz, b.tx) - Math.atan2(a.tz, a.tx)), Math.cos(Math.atan2(b.tz, b.tx) - Math.atan2(a.tz, a.tx))));
    stats.radius = Math.min(stats.radius, 4 / Math.max(turn, 1e-6));
  }
  // the way up: it crosses the trough once, where nothing is cut, and passes nothing of the run
  let was = false;
  for (const [A, B] of walks) {
    for (let k = 0; k <= 40; k++) {
      const x = A.x + (B.x - A.x) * (k / 40), z = A.z + (B.z - A.z) * (k / 40), w = W.near(x, z);
      const on = Math.abs(w.u) < T.half && w.s > W.land - 1 && w.s < W.gate + 2;
      if (on && !was) stats.crossings++;
      if (on && strength(W, w.s) > 0) errors.push(`trough: the way up crosses it where it is cut, at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      was = on;
    }
  }
  if (stats.crossings !== 1) errors.push(`trough: the way up crosses it ${stats.crossings} times (once)`);
  for (const k of R.obstacles) {
    if (k.gate) continue;
    for (let s = k.s; s <= k.s + (k.len ?? 0.5); s += 0.5) for (const u of [k.u0 ?? -T.half, k.u1 ?? T.half]) {
      const p = runAt(R, s, u), d = toWay(p.x, p.z);
      stats.way = Math.min(stats.way, d);
      if (d < (k.kind === 'gap' ? 4 : 2)) { errors.push(`trough: the ${k.look || k.kind} at ${(k.s - W.land).toFixed(0)} m stands ${d.toFixed(1)} m from the way up (at least ${k.kind === 'gap' ? 4 : 2})`); break; }
    }
  }
  for (const c of L.troughSolids) {
    const d = c.type === 'cyl' ? toWay(c.x, c.z) - c.r : toWay(c.c[0], c.c[2]) - Math.hypot(c.h[0], c.h[2]);
    stats.way = Math.min(stats.way, d);
    if (d < 2) errors.push(`trough: something of the run stands ${d.toFixed(1)} m from the way up (at least 2)`);
  }
  // a crevasse: deepest in the middle, with a walk out at each end, and no wider than a run may jump
  for (const c of W.cut) {
    const mid = (c.s0 + c.s1) / 2, depth = runAt(R, mid).y - L.groundAt(runAt(R, mid).x, runAt(R, mid).z);
    stats.crevasse = Math.min(stats.crevasse, depth);
    if (depth < T.trench * 0.6) errors.push(`trough: the crevasse at ${(c.s0 - W.land).toFixed(0)} m is only ${depth.toFixed(2)} m deep`);
    // (the walk out, along the middle of the crevasse to each of its ends, where it meets the trough's floor: no
    // steeper than can be walked, by the ground as drawn)
    for (const side of [-1, 1]) {
      const end = side < 0 ? c.u0 : c.u1;
      let worst = 0;
      for (let u = end - side * T.ramp; side * u < side * end - 1e-6; u += side * 0.25) {
        const a = runAt(R, mid, u), b = runAt(R, mid, u + side * 0.5);
        worst = Math.max(worst, (L.groundAt(b.x, b.z) - L.groundAt(a.x, a.z)) / 0.5);
      }
      stats.rise = Math.max(stats.rise, Math.atan(worst));
      if (Math.atan(worst) > P.slopeMax - 0.05) errors.push(`trough: the crevasse at ${(c.s0 - W.land).toFixed(0)} m has no walk out at its ${side < 0 ? 'left' : 'right'} end (${(Math.atan(worst) * 57.3).toFixed(0)}°)`);
    }
  }
  // drifts and columns: a hop at most
  for (const k of R.obstacles) if (k.kind === 'log' && k.h > P.design.jumpUp - 0.2) errors.push(`trough: the ${k.look} at ${(k.s - W.land).toFixed(0)} m is ${k.h} m tall: more than a hop`);
  // nothing solid shuts the trough: in each row, a way through at the floor two capsules wide, or round by a bank
  for (const row of rows) {
    if (row.kind === 'jump') continue;
    const solid = row.list.filter((k) => k.kind !== 'gap');
    const through = row.lanes.some((l) => l[1] - l[0] >= 4 * P.radius);
    const round = solid.every((k) => k.kind === 'bar') || solid.every((k) => k.u0 > -T.half - 1e-6 && k.u1 < T.half + 1e-6 && (k.u0 > -T.half + 4 * P.radius || k.u1 < T.half - 4 * P.radius));
    if (!through && !round) errors.push(`trough: the ${row.kind} at ${(row.s0 - W.land).toFixed(0)} m shuts it to a walker`);
  }
  // the horns, on the snow above the shingle; the snow's pile clear of the camp and the rowboat
  for (const h of L.horns) {
    const g = L.groundAt(h.x, h.z), tag = L.groundTag(h.x, h.z);
    if (tag !== 'snow' || Math.abs(g - h.y) > 0.5) errors.push(`trough: a horn stands on ${tag} at ${g.toFixed(1)} m (on the snow, by the trough's floor)`);
  }
  stats.camp = Math.min(Math.hypot(L.pile.x - L.camp.x, L.pile.z - L.camp.z), Math.hypot(L.pile.x - L.rowboat.x, L.pile.z - L.rowboat.z)) - L.pile.r;
  if (stats.camp < 4) errors.push(`trough: the snow piles up ${stats.camp.toFixed(1)} m from the camp or the rowboat (at least 4)`);
  return { errors, stats };
}
