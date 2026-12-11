// Boulders to push: roll one along its groove into place, and it is the step
// up a wall too tall to jump, or a stepping stone in a gap. Any level can have
// them, and a hand-built level only has to list them:
//   level.boulders  [{ id, kind, track: [[x, z], …], y, r, top, at, seat, edge, sink, serves }]
// `track` is the groove: one straight line, or two with one bend; `y` the
// ground it is cut in; `r` the boulder's radius and `top` how tall it stands
// (its top is flat: something to stand on). `at` is where it starts and `seat`
// where it is needed, both in metres along the track; the seat is the track's
// end. `kind` is 'stone', 'basalt' or 'ice' (the look and the sound:
// boulder-art.js). `serves` { x, y, z } is the place the boulder at its seat
// lets you reach: the ledge above a step, the far bank of a gap.
//
// A *step* has its seat at the foot of a wall. A *bridge* has `edge`: metres
// along the track where the ground ends (a channel of water, a ditch, lava).
// Pushed that far, the boulder goes on by itself, down to its seat, and sits
// `sink` m lower (by default `top`: level with the ground) for good; you stop
// at the lip until you let go of the stick.
//
// Walk into one from behind and keep pushing: after ASHORE.boulder.lean s
// (so brushing past doesn't move it), with the stick within 40° of along the
// groove, it rolls ahead of you. Let go and it stops. You can't pull it, and
// it doesn't move while you stand on it. A block of ice, once pushed, slides
// on to the end of its groove by itself.
//
// A boulder is a moving collider: a cylinder in `level.movers`, which
// collide.js checks beside its grid. `Boulders.update` runs once a frame
// before the controller. It moves the boulders, and while you lean into one
// it hands back the stick to give the controller in place of yours (straight
// along the groove; pushing, at the boulder's pace) and leaves ctl.push for
// the camera and the explorer's pose to read:
//   ctl.push  { b, dx, dz, yaw }   the boulder, and the way it is going
// Nothing here hurts, and nothing is saved: a new visit finds every boulder
// back where it started. Pure JS (no three.js, no DOM), so the game
// (ashore.js) and the test climber (tools/check.mjs) play by the same rules;
// the tuning is ASHORE.boulder and the limits ASHORE.design.
import { overlaps } from './collide.js';
import { CharacterController } from './controller.js';
import { cyl } from './shapes.js';

export const BOULDER_KINDS = ['stone', 'basalt', 'ice'];
// What its top is to walk on (a block of ice has a cap of frost: it doesn't slide underfoot)
const TAG = { stone: 'stone', basalt: 'stone', ice: 'snow' };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => u * u * (3 - 2 * u);

/** A boulder's groove, measured: { segs: [{ x, z, dx, dz, len, from }], len }. */
export function grooveOf(b) {
  const segs = [];
  let from = 0;
  for (let i = 1; i < b.track.length; i++) {
    const [x, z] = b.track[i - 1], ex = b.track[i][0] - x, ez = b.track[i][1] - z, len = Math.hypot(ex, ez) || 1e-9;
    segs.push({ x, z, dx: ex / len, dz: ez / len, len, from });
    from += len;
  }
  return { segs, len: from };
}

/** The point `s` m along groove G: fills `out` { x, z }. */
export function grooveAt(G, s, out = {}) {
  let g = G.segs[0];
  for (const k of G.segs) if (s >= k.from) g = k;
  const u = clamp(s - g.from, 0, g.len);
  out.x = g.x + g.dx * u; out.z = g.z + g.dz * u;
  return out;
}

/** How far a boulder may be pushed: to its groove's edge (then it goes on by itself), or to its end. */
export const pushEnd = (b, G = grooveOf(b)) => (b.edge != null ? b.edge : G.len);

/** How much lower than its groove boulder b sits, `s` m along it (nothing, short of an edge). */
export function boulderSink(b, s, P, G = grooveOf(b)) {
  if (b.edge == null) return 0;
  const sink = b.sink != null ? b.sink : b.top;
  return sink * smooth(clamp((s - b.edge) / Math.min(P.boulder.drop, G.len - b.edge), 0, 1));
}

/** A boulder at its seat, as something the test climber stands on: a piece with a footprint. */
export function boulderPiece(b) {
  const G = grooveOf(b), c = grooveAt(G, G.len), top = b.y + b.top - (b.edge != null ? (b.sink != null ? b.sink : b.top) : 0), foot = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; foot.push([c.x + Math.cos(a) * b.r, c.z + Math.sin(a) * b.r]); }
  return { id: 'boulder:' + b.id, kind: 'boulder', tag: TAG[b.kind] || 'stone', top, cx: c.x, cz: c.z, r: b.r, hx: b.r, hz: b.r, foot };
}

export class Boulders {
  /**
   * @param level  a level (its `boulders`, if it has any). Their colliders
   *               become `level.movers`: one Boulders per level at a time.
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.level = level;
    this.P = P;
    this.list = (level.boulders || []).map((b) => {
      const G = grooveOf(b);
      return { b, G, s: b.at, x: 0, y: b.y, z: 0, col: Object.assign(cyl(0, 0, b.r, b.y, b.y + b.top, TAG[b.kind] || 'stone'), { boulder: b.id }),
        sliding: 0, falling: false, sunk: false, home: false, heat: 0, roll: 0, dx: G.segs[0].dx, dz: G.segs[0].dz, moved: 0 };
    });
    level.movers = this.list.map((st) => st.col);
    this.lean = { st: null, dir: 0, t: 0 };
    this.over = null;     // the boulder just pushed over its edge, while the stick is still held (update)
    this.ev = { pushing: null, rolled: 0, slid: 0, tipped: null, seated: null, sunk: null, stopped: null, input: null };
    this._t = { x: 0, z: 0 };
    this._c = { x: 0, z: 0 };
    for (const st of this.list) this.put(st);
  }

  /** The state of boulder `id`: { b, s, x, y, z, sliding, falling, sunk, home, … }, or undefined. */
  get(id) { return this.list.find((st) => st.b.id === id); }

  /** Its collider (and x, y, z) to where `st.s` says. */
  put(st) {
    const c = grooveAt(st.G, st.s, this._c), b = st.b;
    st.x = c.x; st.z = c.z; st.y = b.y - boulderSink(b, st.s, this.P, st.G);
    st.col.x = st.x; st.col.z = st.z;
    // (sunk, it stands on the bed: nothing gets under it)
    st.col.y0 = st.y - (st.sunk ? 4 : 0); st.col.y1 = st.y + b.top;
  }

  /** Stand boulder `st` at `s` m along its groove, at rest (the checks and tidewake.debug). */
  place(st, s) {
    st.s = clamp(s, 0, st.G.len);
    st.sliding = 0; st.falling = false; st.heat = 0; st.moved = 0;
    st.home = st.s >= st.G.len - 1e-6;
    st.sunk = st.home && st.b.edge != null;
    if (!st.home && st.b.edge != null && st.s >= st.b.edge) st.falling = true;
    this.put(st);
  }

  /** Every boulder back where it started. */
  reset() {
    for (const st of this.list) this.place(st, st.b.at);
    this.lean.st = null; this.lean.t = 0;
  }

  /**
   * The way boulder `st` goes when pushed on (dir 1) or back (dir -1): fills
   * `out` { x, z }, a unit vector; null if it can't go that way from where it is.
   */
  heading(st, dir, out = this._t) {
    if (st.sunk || st.falling) return null;
    const G = st.G;
    if (dir > 0) {
      if (st.s >= pushEnd(st.b, G) - 1e-6) return null;
      const g = G.segs.find((k) => k.from + k.len > st.s + 1e-6);
      out.x = g.dx; out.z = g.dz;
    } else {
      if (st.s <= 1e-6) return null;
      let g = G.segs[0];
      for (const k of G.segs) if (k.from < st.s - 1e-6) g = k;
      out.x = -g.dx; out.z = -g.dz;
    }
    return out;
  }

  /**
   * Move boulder `st` by `ds` m along its groove (`to`: no further than this).
   * Never into whoever is there, and never from under them. Returns whether
   * it moved; what happened on the way goes into this.ev.
   */
  move(st, ds, ctl, to) {
    const G = st.G, b = st.b, ev = this.ev, P = this.P;
    const s = clamp(st.s + ds, 0, to);
    if (Math.abs(s - st.s) < 1e-9) return false;
    const c = grooveAt(G, s, this._c), y = b.y - boulderSink(b, s, P, G);
    if (ctl) {
      const p = ctl.pos, far = Math.hypot(p.x - c.x, p.z - c.z);
      if (ctl.grounded && ctl.groundOn === st.col) return false;
      if (far < b.r + P.radius - 0.02 && far < Math.hypot(p.x - st.x, p.z - st.z) && p.y < y + b.top - 0.02 && p.y + P.height > y) return false;
    }
    const d = s - st.s, sx = c.x - st.x, sz = c.z - st.z, sl = Math.hypot(sx, sz);
    if (sl > 1e-9) { st.dx = sx / sl; st.dz = sz / sl; }
    st.roll += Math.abs(d); st.moved += Math.abs(d);
    st.s = s;
    if (b.edge != null && !st.falling && s >= b.edge - 1e-6) { st.falling = true; st.sliding = 0; ev.tipped = st; }
    if (s >= G.len - 1e-6) {
      if (!st.home) ev.seated = st;
      st.home = true; st.sliding = 0;
      if (b.edge != null) { st.sunk = true; st.falling = false; st.heat = b.kind === 'basalt' ? 1 : 0; ev.sunk = st; }
    } else if (s < G.len - 0.05) st.home = false;
    if (s <= 1e-6 && st.sliding) { st.sliding = 0; ev.stopped = st; }
    this.put(st);
    return true;
  }

  /**
   * The boulder `ctl` is leaning into, and which way: stood behind it, on
   * the groove's level, the stick along the groove. Fills `out` { st, dir, x, z };
   * null if there is none.
   */
  leaning(ctl, input, out) {
    const P = this.P, B = P.boulder, p = ctl.pos;
    if (!ctl.grounded || ctl.ladder || ctl.ride || ctl.reel > 0) return null;
    const wx = input.wishX || 0, wz = input.wishZ || 0, wl = Math.hypot(wx, wz);
    if (wl < 0.3) return null;
    for (const st of this.list) {
      if (st.sliding || ctl.groundOn === st.col || Math.abs(p.y - st.y) > 0.3) continue;
      const rx = st.x - p.x, rz = st.z - p.z, d = Math.hypot(rx, rz);
      if (d > st.b.r + P.radius + B.reach || d < 1e-6) continue;
      for (const dir of [1, -1]) {
        const t = this.heading(st, dir);
        if (!t || (rx * t.x + rz * t.z) / d < B.behind || (wx * t.x + wz * t.z) / wl < B.cone) continue;
        out.st = st; out.dir = dir; out.x = t.x; out.z = t.z;
        return out;
      }
    }
    return null;
  }

  /**
   * Once a frame, before the controller (and before a ladder's turn). input:
   * the controller's. `hands`: false while something else holds the explorer
   * (an ice slide), so nothing is pushed. Returns this frame's events, the
   * same object each time: { pushing: the boulder pushed, rolled: m it rolled
   * under your hands, slid: m boulders went by themselves, tipped: one that
   * went over its groove's edge, seated: one that reached its seat, sunk: one
   * that settled in a gap, stopped: a block of ice back at its groove's
   * start, input: what to give the controller (yours, unless you push) }.
   */
  update(dt, ctl, input = {}, hands = true) {
    const ev = this.ev, B = this.P.boulder;
    ev.pushing = ev.tipped = ev.seated = ev.sunk = ev.stopped = null; ev.rolled = ev.slid = 0; ev.input = input;
    ctl.push = null;
    if (!this.list.length) return ev;
    // those that go by themselves: over the edge and down to the seat, or a block of ice sliding on
    for (const st of this.list) {
      st.moved = 0;
      if (st.heat > 0) st.heat = Math.max(0, st.heat - dt / B.cool);
      if (st.falling) { if (this.move(st, B.tip * dt, ctl, st.G.len)) ev.slid += st.moved; }
      else if (st.sliding) { if (this.move(st, st.sliding * B.slide * dt, ctl, pushEnd(st.b, st.G))) ev.slid += st.moved; else st.sliding = 0; }
    }
    // one you have just pushed over its edge: you stop at the lip and watch it go, until you
    // let go of the stick (still pushing, you would walk off after it)
    if (this.over) {
      if (Math.hypot(input.wishX || 0, input.wishZ || 0) < 0.3 || !ctl.grounded) this.over = null;
      else { ev.input = { ...input, wishX: 0, wishZ: 0 }; return ev; }
    }
    // the one you lean into
    const L = this.lean, now = hands ? this.leaning(ctl, input, this._now || (this._now = {})) : null;
    if (!now) { L.st = null; L.t = 0; return ev; }
    // the stick, while you lean and while you push: straight along the groove and onto its line, so you
    // don't slide off round the boulder (`k`: how hard; pushing, the boulder's pace)
    const st = now.st, p = ctl.pos;
    const steer = (k) => {
      const off = clamp(((p.x - st.x) * -now.z + (p.z - st.z) * now.x) * 2.5, -0.35, 0.35);
      ev.input = { ...input, wishX: now.x * k + now.z * off, wishZ: now.z * k - now.x * off, run: false };
    };
    steer(1);
    if (L.st !== st || L.dir !== now.dir) { L.st = st; L.dir = now.dir; L.t = 0; return ev; }
    if ((L.t += dt) < B.lean) return ev;
    if (st.b.kind === 'ice') {
      // a shove, and it slides on by itself
      if (this.move(st, now.dir * B.slide * dt, ctl, pushEnd(st.b, st.G))) { if (!st.falling && !st.home) st.sliding = now.dir; ev.slid += st.moved; ev.pushing = st; }
      return ev;
    }
    if (!this.move(st, now.dir * B.speed * dt, ctl, pushEnd(st.b, st.G))) return ev;
    ev.pushing = st; ev.rolled = st.moved;
    if (st.falling) this.over = st;
    ctl.push = { b: st.b, dx: now.x, dz: now.z, yaw: Math.atan2(now.x, now.z) };
    steer(Math.min(1, (B.speed * 1.3) / this.P.walk));
    return ev;
  }
}

// (reaches: two take-offs this close, m and m/s, are the same jump)
const TOOK = 1e-3;

/**
 * Can someone get from `from` to `to` { x, y, z } with a walk or a run and
 * jumps? Tries the real controller both ways, jumping from each of a row of
 * places on the way (and again each time it lands). For the limits below:
 * what it can't do, no player does in one go. Lava (level.pools) stops it.
 */
export function reaches(level, P, from, to) {
  const far = Math.hypot(to.x - from.x, to.z - from.z), pools = level.pools || [];
  for (const run of [false, true]) {
    // (every take-off so far at this pace, in this try or an earlier one: a try that takes off from one of them, as
    // fast, makes a jump already made, and goes where it went: it is over. And a try that never got far enough to jump
    // goes as every later one will. Most calls are meant to fail, so this is most of what they cost)
    const took = [];
    for (let at = 0; at <= Math.min(far, 5); at += 0.2) {
      const ctl = new CharacterController(level, P);
      ctl.teleport(from.x, from.y + 0.05, from.z, 0);
      let jumped = false;
      for (let i = 0; i < 360; i++) {
        const p = ctl.pos, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1e-9;
        if (ctl.grounded && d < 0.55 && Math.abs(p.y - to.y) < 0.3) return true;
        // (down a hole, or in lava: hazards.js, level.pools)
        if (p.y < Math.min(from.y, to.y) - 3 || pools.some((q) => p.y < q.y - 0.3 && Math.hypot(p.x - q.x, p.z - q.z) < q.r)) break;
        const gone = Math.hypot(p.x - from.x, p.z - from.z), there = d < 0.55 && p.y > to.y - 0.3;
        const ev = ctl.update(1 / 60, { wishX: dx / d, wishZ: dz / d, run, jumpPressed: gone >= at && !there, jumpHeld: true });
        if (gone >= at) jumped = true;
        if (ev.jumped) {
          const now = [p.x, p.y, p.z, ctl.vel.x, ctl.vel.z];
          if (took.some((t) => now.every((v, j) => Math.abs(v - t[j]) < TOOK))) break;
          took.push(now);
        }
      }
      if (!jumped) break;
    }
  }
  return false;
}

/**
 * Hold a level's boulders to their limits (P.design). Each has a groove of
 * one line or two, no longer than `groove` nor bent more than `grooveBend`,
 * flat ground all the way to its seat (or its edge) with nothing standing in
 * it; room to stand behind it everywhere short of its seat, so it can always
 * be pushed on, and ahead of it everywhere but the last stretch, so it can be
 * pushed back; a way round it where it starts. A step's wall is within
 * `stepWall` (more than any jump, no more than two hops with the boulder); a
 * bridge's hops are within `gapWalk`. And each is a real puzzle: with the
 * boulder at its seat you get to what it serves, without it you don't.
 * Returns { errors, stats: { boulders, steps, bridges, longest } }.
 */
export function validateBoulders(level, P) {
  const errors = [], D = P.design, list = level.boulders || [], ids = new Set();
  const stats = { boulders: list.length, steps: 0, bridges: 0, longest: 0 };
  const was = level.movers;
  level.movers = [];
  const ctl = new CharacterController(level, P), R = P.radius;
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  const room = (x, y, z) => Math.abs(stand(x, y, z) - y) <= 0.15 && !overlaps(level, { x, y: y + 0.05, z }, R, P.height);
  const c = {};
  for (const b of list) {
    const what = `boulder ${b.id}`, n0 = errors.length;
    if (b.id == null || ids.has(b.id)) errors.push(`${what}: every boulder needs an id of its own`);
    ids.add(b.id);
    if (!BOULDER_KINDS.includes(b.kind)) errors.push(`${what}: kind "${b.kind}" (${BOULDER_KINDS.join(', ')})`);
    if (!(b.r >= D.boulderR[0] && b.r <= D.boulderR[1])) errors.push(`${what}: radius ${b.r} m (${D.boulderR[0]} to ${D.boulderR[1]})`);
    if (!(b.top >= 0.6 && b.top <= D.jumpUp + 1e-6)) errors.push(`${what}: ${b.top} m tall (0.6 to ${D.jumpUp}: a hop onto it)`);
    if (!(b.track?.length === 2 || b.track?.length === 3)) { errors.push(`${what}: its groove is one line, or two with one bend`); continue; }
    if (!b.serves) { errors.push(`${what}: it needs the place it serves`); continue; }
    const G = grooveOf(b), end = pushEnd(b, G), bridge = b.edge != null;
    stats.longest = Math.max(stats.longest, G.len);
    if (bridge) stats.bridges++; else stats.steps++;
    if (G.len > D.groove + 1e-6) errors.push(`${what}: a groove ${G.len.toFixed(1)} m long (at most ${D.groove})`);
    if (G.segs.some((g) => g.len < 1)) errors.push(`${what}: each line of its groove should be at least 1 m`);
    if (G.segs.length === 2) {
      const bend = Math.acos(clamp(G.segs[0].dx * G.segs[1].dx + G.segs[0].dz * G.segs[1].dz, -1, 1));
      if (bend > D.grooveBend + 1e-3) errors.push(`${what}: its groove bends ${(bend * 180 / Math.PI).toFixed(0)}° (at most ${(D.grooveBend * 180 / Math.PI).toFixed(0)}°)`);
      if (b.kind === 'ice') errors.push(`${what}: a block of ice slides, so its groove is one straight line`);
    }
    if (Math.abs(b.seat - G.len) > 1e-3) errors.push(`${what}: its seat (${b.seat} m along) should be its groove's end (${G.len.toFixed(2)} m)`);
    if (!(b.at >= 0 && b.at < end - 0.5)) errors.push(`${what}: it should start on its groove, short of its ${bridge ? 'edge' : 'seat'}`);
    if (bridge && !(b.edge > 0.5 && G.len - b.edge >= b.r + 0.05)) errors.push(`${what}: its edge should be on its groove, at least its radius short of its seat`);
    if (errors.length > n0) continue;
    // the groove: flat ground with nothing standing in it, and room to push
    const reach = b.r + R + 0.05, body = Math.max(b.top, 2 * b.r + 0.02);
    for (let i = 0, n = Math.ceil(end / 0.25); i <= n; i++) {
      const s = Math.min(end, i * 0.25), last = s >= end - 1e-6;
      if (bridge && last) break;
      grooveAt(G, s, c);
      const at = `${s.toFixed(1)} m along`;
      const gy = stand(c.x, b.y, c.z);
      if (Math.abs(gy - b.y) > 0.12) { errors.push(`${what}: its groove isn't on flat ground ${at} (${Number.isFinite(gy) ? `the ground is at ${gy.toFixed(2)} m, the groove at ${b.y.toFixed(2)}` : 'nothing under it'})`); break; }
      if (overlaps(level, { x: c.x, y: b.y + 0.06, z: c.z }, b.r - 0.01, body)) { errors.push(`${what}: something stands in its groove ${at}`); break; }
      // on from here (the line ahead: stand behind it), and back (the line behind: stand ahead of it)
      const fwd = G.segs.find((g) => g.from + g.len > s + 1e-6), rev = s > 1e-6 ? G.segs.filter((g) => g.from < s - 1e-6).pop() : null;
      let stuck = null;
      if (!last && !room(c.x - fwd.dx * reach, b.y, c.z - fwd.dz * reach)) stuck = 'behind it, to push it on';
      else if (rev && s <= end - (b.r + 2 * R + 0.3) && !room(c.x + rev.dx * reach, b.y, c.z + rev.dz * reach)) stuck = 'ahead of it, to push it back';
      if (stuck) { errors.push(`${what}: ${at} there is no room to stand ${stuck}`); break; }
    }
    // where it starts: a way round it
    grooveAt(G, b.at, c);
    const g0 = G.segs.find((g) => g.from + g.len > b.at + 1e-6) || G.segs[0], flank = b.r + R + 0.1;
    if (!room(c.x - g0.dz * flank, b.y, c.z + g0.dx * flank) && !room(c.x + g0.dz * flank, b.y, c.z - g0.dx * flank)) errors.push(`${what}: where it starts it blocks the way round it`);
    // no two grooves so close that their boulders could meet
    for (const o of list) {
      if (!(o.id < b.id) || !(o.track?.length >= 2)) continue;
      const Go = grooveOf(o), q = {};
      let near = Infinity;
      for (let s = 0; s <= G.len; s += 0.25) for (let u = 0; u <= Go.len; u += 0.25) { grooveAt(G, s, c); grooveAt(Go, u, q); near = Math.min(near, Math.hypot(c.x - q.x, c.z - q.z)); }
      if (near < b.r + o.r + 0.1) errors.push(`${what}: its groove comes within ${near.toFixed(2)} m of boulder ${o.id}'s`);
    }
    // what it is for
    const seat = grooveAt(G, G.len, {}), sink = bridge ? (b.sink != null ? b.sink : b.top) : 0, topY = b.y + b.top - sink, V = b.serves;
    const away = Math.hypot(V.x - seat.x, V.z - seat.z) - b.r;
    if (bridge) {
      if (Math.abs(topY - b.y) > 0.4 || Math.abs(V.y - topY) > D.jumpUp) errors.push(`${what}: sunk, its top (${topY.toFixed(2)} m) should be about level with the banks (${b.y.toFixed(2)} and ${V.y.toFixed(2)} m)`);
      const near = G.len - b.edge - b.r;
      if (near > D.gapWalk + 1e-6) errors.push(`${what}: the hop onto it is ${near.toFixed(2)} m (at most ${D.gapWalk})`);
      if (away > D.gapWalk + 0.6) errors.push(`${what}: what it serves is ${away.toFixed(2)} m from it (a hop of at most ${D.gapWalk} m, and a step in)`);
      if (!(level.groundAt(seat.x, seat.z) < b.y - sink + 0.05)) errors.push(`${what}: there is no gap at its seat for it to sink into`);
    } else {
      const wall = V.y - b.y;
      if (!(wall >= D.stepWall[0] - 1e-6 && wall <= D.stepWall[1] + 1e-6)) errors.push(`${what}: its wall is ${wall.toFixed(2)} m (${D.stepWall[0]} to ${D.stepWall[1]}: more than a jump, two hops with the boulder)`);
      if (V.y - topY > D.jumpUp + 1e-6) errors.push(`${what}: from its top the ledge is ${(V.y - topY).toFixed(2)} m up (at most ${D.jumpUp})`);
      if (away > 1.4) errors.push(`${what}: what it serves is ${away.toFixed(2)} m from it (at most 1.4)`);
    }
    if (errors.length > n0) continue;
    // …and that it is a puzzle: not without the boulder, easily with it
    const back = (m) => { const q = grooveAt(G, Math.max(0, end - m), {}); return { x: q.x, y: b.y, z: q.z }; };
    const from = bridge ? back(1.2) : back(reach + 0.9);
    for (const f of [from, back(3.2)]) if (reaches(level, P, f, V)) { errors.push(`${what}: what it serves can be reached without it`); break; }
    const bo = new Boulders({ ...level, boulders: [b] }, P), st = bo.list[0];
    bo.place(st, G.len);
    const withIt = { ...level, movers: [st.col] }, on = { x: seat.x, y: topY, z: seat.z };
    if (Math.abs(st.y + b.top - topY) > 1e-6) errors.push(`${what}: at its seat its top is at ${(st.y + b.top).toFixed(2)} m, not ${topY.toFixed(2)}`);
    else if (!reaches(withIt, P, from, on)) errors.push(`${what}: at its seat, you can't get onto it`);
    else if (!reaches(withIt, P, on, V)) errors.push(`${what}: from its top you can't get to what it serves`);
  }
  level.movers = was;
  return { errors, stats };
}
