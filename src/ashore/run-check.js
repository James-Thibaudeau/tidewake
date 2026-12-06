// The boulder run's tests (the rules are run.js): runPilot, a test runner that
// plays a run as a person would, reacting a moment late; and validateRun, what
// makes a level's run fair, by its own numbers (run.tune over ASHORE.chase).
// tools/check.mjs uses both, and debug.js lets the runner play in the game.
// Pure JS (no three.js, no DOM).
import { jumpArc } from './controller.js';
import { SlideRide } from './slide.js';
import { RUN_KINDS, runAt, runWhere, runTune, runFrom, runKeep, runStart, runRows } from './run.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * A test runner for a run `B` (a BoulderRun): call it each frame with dt and
 * give what it returns to B.update. It sees an obstacle `sight` s before it
 * would reach it and does nothing about it for `react` s more; then it
 * steers for the nearest way past a row of rocks, jumps logs and gaps and
 * ducks under bars. `miss`: (row, index) => true for the rows it gets wrong
 * (it runs into them). `coins`: it goes for the coins, where the obstacles
 * leave it the choice.
 */
export function runPilot(B, { react = B.Q.react, miss = null, coins = false } = {}) {
  const Q = B.Q, R = B.R, seen = new Map(), jumped = new Set();
  const inp = { stickX: 0, stickY: 0, jumpPressed: false, duck: false };
  let time = 0;
  return (dt) => {
    time += dt;
    inp.stickX = 0; inp.jumpPressed = false; inp.duck = false;
    if (B.state !== 'run') return inp;
    const s = B.s, v = Math.max(B.v, 1), air = B.arc.air;
    let first = null, steer = null;
    B.rows.forEach((row, i) => {
      if (row.s1 < s - 0.3 || row.s0 - s > Q.sight * Q.speed) return;
      if (!seen.has(row)) seen.set(row, time);
      if (time - seen.get(row) < react) return;
      row.i = i;
      first ||= row;
      if (!steer && (row.kind === 'steer' || row.lanes.length)) steer = row;
    });
    // ---- across: into the nearest way past (or the one with the coins)
    let lo = -R.half + B.P.radius, hi = R.half - B.P.radius, aim = null;
    if (steer && steer.kind === 'steer') {
      if (miss?.(steer, steer.i)) {
        const k = steer.list.reduce((a, b) => (Math.abs((a.u0 + a.u1) / 2 - B.u) < Math.abs((b.u0 + b.u1) / 2 - B.u) ? a : b));
        aim = clamp(B.u, k.u0 + 0.1, k.u1 - 0.1);
      } else {
        const has = (L) => coins && B.coins.some((c) => !c.taken && c.c.s > steer.s0 - 4 && c.c.s < steer.s1 + 4 && c.c.u > L[0] && c.c.u < L[1]);
        const far = (L) => Math.max(0, L[0] + 0.6 - B.u, B.u - (L[1] - 0.6));
        const L = steer.lanes.filter((l) => l[1] - l[0] >= Q.lane - 1e-6).sort((a, b) => (has(b) - has(a)) || far(a) - far(b))[0];
        if (L) { lo = L[0] + 0.6; hi = L[1] - 0.6; aim = clamp(B.u, lo, hi); }
      }
    }
    if (coins && !(steer && miss?.(steer, steer.i))) {
      const c = B.coins.find((k) => !k.taken && k.c.s > s + 0.4 && k.c.s < s + 14);
      // (a coin outside the way past is still worth going for, while there is time to get back from it)
      const spare = c && steer ? (steer.s0 - c.c.s) / v - Math.max(0, lo - c.c.u, c.c.u - hi) / Q.steer : 0;
      if (c) aim = spare > 0.5 ? c.c.u : clamp(c.c.u, lo, hi);
    }
    if (aim != null && Math.abs(aim - B.u) > 0.05) inp.stickX = clamp((aim - B.u) * 4, -1, 1);
    // ---- over and under
    if (first && !miss?.(first, first.i)) {
      const mid = (first.s0 + first.s1) / 2;
      if (first.kind === 'jump' && !jumped.has(first) && !B.air && s >= Math.min(first.s0 - 0.15, mid - (v * air) / 2)) { inp.jumpPressed = true; jumped.add(first); }
      if (first.kind === 'duck' && s >= first.s0 - v * 0.3 && s <= first.s1 + 0.3) inp.duck = true;
    }
    return inp;
  };
}

/**
 * Hold a level's run to its limits (P.chase, with the run's `tune` over it): the
 * gully wide enough; room behind the plinth for the boulder to roll out (or a
 * plunge that goes down to where the rules take over), and past the gate to stop
 * in; the run neither too short nor too long; every obstacle a kind and a size the
 * rules allow, every way past one wide enough or shut; obstacles far enough
 * apart (more between a jump and a duck), with time to get across to the way
 * past; each in plain sight `sight` s before you reach it (no blind bends, no
 * crests); every coin where a runner can be. Returns { errors, stats }
 * (stats.plunge: { metres, seconds, speed } at its foot, for a run with one).
 */
export function validateRun(level, P) {
  const errors = [], R = level.run, Q = runTune(R, P);
  const stats = { metres: 0, seconds: 0, rows: 0, obstacles: {}, coins: 0, tightest: Infinity, lane: Infinity, bend: 0 };
  if (!R) return { errors: ['the level has no run'], stats };
  if (!R.path?.pts?.length || !(R.idol || R.mouth) || !R.boulder || !(R.gate > 0)) return { errors: ['run: it needs a path, an idol or a mouth, a gate and a boulder'], stats };
  const from = runFrom(R), keep = runKeep(R), start = runStart(R), B = R.boulder, arc = jumpArc(P);
  if (!(R.half >= Q.half[0] && R.half <= Q.half[1])) errors.push(`run: the gully is ${(2 * R.half).toFixed(1)} m wide (${2 * Q.half[0]} to ${2 * Q.half[1]})`);
  if (!(B.r <= R.half && B.r >= 1)) errors.push(`run: a boulder of radius ${B.r} m in a gully ${(2 * R.half).toFixed(1)} m wide (1 m to the gully's half width)`);
  if (R.idol && R.mouth) errors.push('run: an idol or a mouth, not both');
  if (R.plunge) {
    // the plunge: ridden as an ice slide from where you set off to its foot, where the rules take over
    const D = new SlideRide(R.path, P.slide, Infinity, R.plunge.to).start(from, 0);
    for (let n = 0; n < 6000 && D.step(1 / 120); n++);
    stats.plunge = { metres: R.plunge.to - from, seconds: D.t, speed: D.v };
    if (!(R.plunge.to > from + 2) || D.on) errors.push(`run: the plunge should go on down from where you set off (${from.toFixed(1)} m) to its foot (${R.plunge.to} m)`);
    if (!(D.v >= Q.speed)) errors.push(`run: the plunge comes to its foot at ${D.v.toFixed(1)} m/s, slower than the run (${Q.speed})`);
  } else {
    const back = from - B.lag * Q.speed - (Q.speed * Q.start) / 2 - B.r;
    if (back < 0) errors.push(`run: the boulder needs ${(-back).toFixed(1)} m more of path behind the plinth to roll out of its door`);
  }
  if (R.gate + Q.out + 1 > R.path.length) errors.push(`run: ${Q.out + 1} m of path is needed past the gate to stop in (there is ${(R.path.length - R.gate).toFixed(1)})`);
  if (keep != null && !(keep > from && keep < from + Q.speed * Q.sight)) errors.push('run: the posts that shut the gully should stand a little way down from the plinth');
  stats.metres = R.gate - from; stats.seconds = stats.plunge ? stats.plunge.seconds + (R.gate - start) / Q.speed : stats.metres / Q.speed + Q.ramp / 2;
  if (!(stats.seconds >= Q.length[0] && stats.seconds <= Q.length[1])) errors.push(`run: it lasts ${stats.seconds.toFixed(0)} s (${Q.length[0]} to ${Q.length[1]})`);
  // the bends: how tightly the path turns (the sight lines below are what must hold)
  const pts = R.path.pts;
  for (let n = 1; n < pts.length; n++) stats.bend = Math.max(stats.bend, Math.abs(wrap(Math.atan2(pts[n].tx, pts[n].tz) - Math.atan2(pts[n - 1].tx, pts[n - 1].tz))) / R.path.step);

  const { list, rows } = runRows(R), w = {}, a = {}, b = {};
  for (const k of list) {
    const what = `run, ${k.kind} at ${k.s0.toFixed(0)} m`;
    if (!RUN_KINDS.includes(k.kind)) { errors.push(`${what}: kind "${k.kind}" (${RUN_KINDS.join(', ')})`); continue; }
    stats.obstacles[k.kind] = (stats.obstacles[k.kind] || 0) + 1;
    if (!(k.s1 > k.s0) || !(k.u1 > k.u0) || k.u0 < -R.half - 1e-6 || k.u1 > R.half + 1e-6) errors.push(`${what}: it should lie within the gully (u ${k.u0} to ${k.u1}, ${k.s1 - k.s0} m along)`);
    if (k.kind === 'gap' && !(k.s1 - k.s0 <= Q.gap + 1e-6 && k.s1 - k.s0 >= 1)) errors.push(`${what}: ${(k.s1 - k.s0).toFixed(1)} m wide (1 to ${Q.gap})`);
    if (k.kind === 'log' && !(k.h <= Q.log + 1e-6 && k.h >= 0.3)) errors.push(`${what}: ${k.h} m tall (0.3 to ${Q.log})`);
    if (k.kind === 'log' && k.s1 - k.s0 > 1) errors.push(`${what}: ${(k.s1 - k.s0).toFixed(1)} m through (at most 1)`);
    if (k.kind === 'bar' && !(k.h >= Q.bar[0] - 1e-6 && k.h <= Q.bar[1] + 1e-6)) errors.push(`${what}: ${k.h} m up (${Q.bar[0]} to ${Q.bar[1]})`);
    if (k.kind === 'bar' && k.s1 - k.s0 > 1.5) errors.push(`${what}: ${(k.s1 - k.s0).toFixed(1)} m through (at most 1.5: a slide lasts ${Q.duck[0]} s)`);
    if (k.kind === 'rock' && !(k.h > arc.up + 0.3)) errors.push(`${what}: ${k.h} m tall: a rock is to steer round, so taller than a jump (${(arc.up + 0.3).toFixed(1)} m)`);
    if (k.s0 < start + Q.speed * Q.sight) errors.push(`${what}: too near the start to be seen coming (${((k.s0 - start) / Q.speed).toFixed(1)} s from ${R.plunge ? "the plunge's foot" : 'the plinth'}; ${Q.sight})`);
    if (!k.gate && k.s1 > R.gate - Q.speed * Q.apart) errors.push(`${what}: too near the gate`);
  }
  stats.rows = rows.length;
  let prev = null;
  for (const row of rows) {
    const what = `run, the ${row.kind} at ${row.s0.toFixed(0)} m`;
    if (row.kind === 'mixed') errors.push(`${what}: a row is all rocks, or one log, bar or gap`);
    for (const L of row.lanes) {
      const wide = L[1] - L[0];
      if (wide < Q.lane - 1e-6) errors.push(`${what}: the way past it between ${L[0].toFixed(1)} and ${L[1].toFixed(1)} is ${wide.toFixed(1)} m wide (at least ${Q.lane}, or shut)`);
      else stats.lane = Math.min(stats.lane, wide);
    }
    if (row.kind === 'steer' && !row.lanes.length) errors.push(`${what}: no way past it`);
    if (row.kind === 'steer' && row.s1 - row.s0 > 3 && row.lanes.length < 2) errors.push(`${what}: a pillar this long should have a way past on both sides (a fork)`);
    if (prev) {
      const t = (row.s0 - prev.s1) / Q.speed, both = new Set([row.kind, prev.kind]), need = both.has('jump') && both.has('duck') ? Q.apartMixed : Q.apart;
      stats.tightest = Math.min(stats.tightest, t);
      if (t < need - 1e-6) errors.push(`${what}: ${t.toFixed(2)} s after the ${prev.kind} before it (at least ${need})`);
      // time to get across to the way past, from wherever the row before left you
      if (row.lanes.length) {
        const starts = prev.lanes.length ? prev.lanes : [[-R.half, R.half]];
        let worst = 0;
        for (const S of starts) for (const u of [S[0] + P.radius, S[1] - P.radius]) worst = Math.max(worst, Math.min(...row.lanes.map((L) => Math.max(0, L[0] + Q.hit + 0.1 - u, u - (L[1] - Q.hit - 0.1)))));
        const have = Math.min(Q.sight - Q.react, t), needs = worst / Q.steer + Q.steer / Q.steerAccel;
        if (needs > have) errors.push(`${what}: ${worst.toFixed(1)} m across to its way past takes ${needs.toFixed(2)} s, and there is ${have.toFixed(2)}`);
      }
    }
    prev = row;
    // in plain sight from `sight` s up the gully: the line from the eye to it stays between the walls and above the floor
    const solid = row.list[0], eye = runAt(R, Math.max(0, row.s0 - Q.sight * Q.speed), 0, 1.5, a), it = runAt(R, row.s0, (solid.u0 + solid.u1) / 2, 0.4, b);
    for (let i = 1; i < 12; i++) {
      const k = i / 12, x = eye.x + (it.x - eye.x) * k, y = eye.y + (it.y - eye.y) * k, z = eye.z + (it.z - eye.z) * k;
      runWhere(R, x, z, w);
      if (Math.abs(w.u) <= R.half && y >= w.y + 0.05) continue;
      errors.push(`${what}: it can't be seen ${Q.sight} s before you reach it (${Math.abs(w.u) > R.half ? 'a bend' : 'a crest'} is in the way)`);
      break;
    }
  }
  if (!rows.some((r) => r.list.some((k) => k.gate))) errors.push('run: the gate needs its posts (rocks marked `gate`), narrower than the boulder');
  for (const row of rows) {
    if (!row.list.some((k) => k.gate)) continue;
    if (Math.abs(row.s1 - R.gate) > 2) errors.push(`run: the gate's posts stand at ${row.s0.toFixed(0)} m and the gate at ${R.gate.toFixed(0)}`);
    if (row.lanes.some((L) => L[1] - L[0] >= 2 * B.r)) errors.push(`run: the gate is wide enough for the boulder (${(2 * B.r).toFixed(1)} m) to roll through`);
  }
  // coins
  const ids = new Set();
  for (const c of R.coins || []) {
    const what = `run, coin ${c.id}`;
    if (c.id == null || ids.has(c.id)) errors.push(`${what}: every coin needs an id of its own`);
    ids.add(c.id);
    if (!(c.s > from && c.s < R.gate + Q.out) || Math.abs(c.u) > R.half - P.radius || !((c.h || 0) >= 0 && (c.h || 0) <= arc.up)) errors.push(`${what}: out of a runner's reach (${c.s.toFixed(0)} m along, ${c.u} across, ${c.h || 0} up)`);
    if (list.some((k) => k.kind === 'rock' && c.s > k.s0 - 0.3 && c.s < k.s1 + 0.3 && c.u > k.u0 - Q.hit && c.u < k.u1 + Q.hit)) errors.push(`${what}: inside a rock`);
  }
  stats.coins = ids.size;
  return { errors, stats };
}
