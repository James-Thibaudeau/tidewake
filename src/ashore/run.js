// The boulder run: lift an idol off its plinth and a huge boulder breaks loose
// behind you; you run down a gully with it on your heels. Any level can have
// one, and a hand-built level only has to say where:
//   level.run  { path, half, idol: { x, y, z, r }, gate, obstacles, coins, boulder: { r, lag } }
// `path` is slidePath()'s (slide.js): the line down the gully's middle; `half`
// its half width; `idol` the plinth (stand within `r` of it to take the idol);
// `gate` how far down the path the gate stands (m); `lag` how far behind the
// boulder starts (s). Optional: `from` (where you set off: 1.5 m down from the
// plinth by default), `keep` (the posts that shut the gully until the idol is
// taken: 5 m on from there), `tag` (the floor's surface, for footfalls).
//   obstacles  [{ s, kind, len, u0, u1, h }]   from `s` m down the path for `len` m,
//              across the gully from u0 to u1 (all of it by default; u is metres
//              to the right of the middle as you run):
//              log   jump it (`h` tall)          gap   jump it (`len` wide)
//              bar   duck under it (`h` up)      rock  steer round it (`gate: true`:
//                                                      one of the gate's own posts)
//   coins      [{ id, s, u, h }]
//
// The run is a ride on rails, as an ice slide is: you are `s` m along the path,
// `u` across it and `h` above its floor, forward is automatic, the stick
// steers across, jump is the usual jump (always its full arc) and down on the
// stick ducks. A mistake is a stumble, never the end by itself: only the
// boulder ends a run, and it only gains while you stumble (ASHORE.chase).
//
// BoulderRun.update runs once a frame before the ladders and the controller,
// and while a run is on it moves the controller in their place, leaving
//   ctl.run  { state, s, u, h, heading, look, back, duck, stumble, fell, flat, close, boulder }
// for the camera, the explorer's pose and the art to read. Pure JS (no
// three.js, no DOM): the game (run-play.js) and the test runner
// (tools/check.mjs, and runPilot here) play by the same rules.
import { gravityScale, jumpArc } from './controller.js';
import { slideAt } from './slide.js';

export const RUN_KINDS = ['log', 'gap', 'bar', 'rock'];
const LEN = { log: 0.5, bar: 0.4, rock: 1.2 };   // how far along the path each is, unless it says
const TALL = { log: 0.6, bar: 1.1, rock: 2.6, gap: 0 };
const STEP = 1 / 120;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = {};

/**
 * The place `s` m down a run's path, `u` m to the right of its middle and `h`
 * above its floor: fills `out` { x, y, z, fx, fz (the way it runs, on the
 * flat), ty (how steeply), yaw }.
 */
export function runAt(R, s, u = 0, h = 0, out = {}) {
  const a = slideAt(R.path, s, _a), f = Math.hypot(a.tx, a.tz) || 1, fx = a.tx / f, fz = a.tz / f;
  out.x = a.x - fz * u; out.y = a.y + h; out.z = a.z + fx * u;
  out.fx = fx; out.fz = fz; out.ty = a.ty; out.yaw = Math.atan2(fx, fz);
  return out;
}

/** Where a point of the level is on a run: fills `out` { s, u, y (the floor's height there), d (how far from the path's own line) }. */
export function runWhere(R, x, z, out = {}) {
  const pts = R.path.pts;
  let best = 0, d2 = Infinity;
  for (let n = 0; n < pts.length; n++) {
    const e = (pts[n].x - x) * (pts[n].x - x) + (pts[n].z - z) * (pts[n].z - z);
    if (e < d2) { d2 = e; best = n; }
  }
  const p = pts[best], f = Math.hypot(p.tx, p.tz) || 1, fx = p.tx / f, fz = p.tz / f, dx = x - p.x, dz = z - p.z;
  out.s = clamp(p.s + (dx * fx + dz * fz) / f, 0, R.path.length);
  out.u = -dx * fz + dz * fx;
  out.y = p.y; out.d = Math.sqrt(d2);
  return out;
}

/** Where you set off from, and where the posts stand that shut the gully until the idol is taken (m down the path). */
export function runFrom(R) { return R.from ?? runWhere(R, R.idol.x, R.idol.z).s + 1.5; }
export function runKeep(R) { return R.keep ?? runFrom(R) + 5; }

/**
 * A run's obstacles as the rules read them, in the order you meet them:
 * [{ o, kind, s0, s1, u0, u1, h, gate }], and gathered into rows (obstacles
 * that start within half a metre of each other are met together):
 * [{ s0, s1, kind: 'jump' | 'duck' | 'steer' | 'mixed', list, lanes: [[u0, u1]…] }],
 * `lanes` being the ways past a row of rocks (or past a log, a bar or a gap
 * that doesn't reach right across).
 */
export function runRows(R) {
  const list = (R.obstacles || []).map((o) => ({
    o, kind: o.kind, s0: o.s, s1: o.s + (o.len ?? LEN[o.kind] ?? 0.5), u0: o.u0 ?? -R.half, u1: o.u1 ?? R.half, h: o.h ?? TALL[o.kind] ?? 0, gate: !!o.gate,
  })).sort((a, b) => a.s0 - b.s0);
  const rows = [];
  for (const k of list) {
    let row = rows[rows.length - 1];
    if (!row || k.s0 - row.s0 > 0.5) rows.push(row = { s0: k.s0, s1: k.s1, list: [] });
    row.list.push(k); row.s1 = Math.max(row.s1, k.s1);
  }
  for (const row of rows) {
    const kinds = new Set(row.list.map((k) => (k.kind === 'rock' ? 'steer' : k.kind === 'bar' ? 'duck' : 'jump')));
    row.kind = kinds.size === 1 ? [...kinds][0] : 'mixed';
    // the ways past: what of the gully's width nothing in the row covers
    row.lanes = [];
    let at = -R.half;
    for (const k of [...row.list].sort((a, b) => a.u0 - b.u0)) {
      if (k.u0 - at > 0.05) row.lanes.push([at, k.u0]);
      at = Math.max(at, k.u1);
    }
    if (R.half - at > 0.05) row.lanes.push([at, R.half]);
    for (const k of row.list) k.row = row;
  }
  return { list, rows };
}

export class BoulderRun {
  /**
   * @param level  a level (its `run`, if it has one)
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.R = level.run || null;
    this.P = P;
    this.ev = { state: 'idle', began: false, go: false, jumped: false, landed: 0, ducked: false, hit: null, fell: null, out: false, coins: [], smashed: [], caught: false, over: false, through: false, jammed: false, done: false, tag: null };
    this.held = { state: 'idle', s: 0, u: 0, h: 0, heading: 0, look: 0, back: false, duck: false, stumble: 0, fell: false, flat: false, air: false, close: 0, lead: 0, speed: 0, boulder: { x: 0, y: 0, z: 0, r: 1, roll: 0, s: 0 } };
    this._p = {}; this._q = {}; this._w = {};
    if (!this.R) { this.state = 'idle'; return; }
    const { list, rows } = runRows(this.R);
    this.list = list; this.rows = rows;
    this.from = runFrom(this.R);
    this.keep = runKeep(this.R);
    this.arc = jumpArc(P);
    this.coins = (this.R.coins || []).map((c) => ({ c, taken: false }));
    this.reset();
  }

  /** Is a run on? (From the idol being lifted to control being handed back, or the fade after being caught.) */
  get active() { return !!this.R && this.state !== 'idle' && this.state !== 'done'; }

  /** Everything as it was before the idol was lifted: the boulder in its door, every obstacle standing. */
  reset() {
    this.state = 'idle';
    this.t = 0;                 // seconds in this state
    this.time = 0;              // seconds since you set off
    this.s = this.from; this.u = 0; this.h = 0;
    this.v = 0; this.vu = 0; this.vh = 0;
    this.air = false;
    this.buffer = 0;            // a jump asked for, for this long yet
    this.duckT = -1;            // seconds into a slide (-1: not sliding)
    this.duckWant = 0; this.duckRest = 0; this.duckWas = false;
    this.stumble = 0;           // seconds of stagger left
    this.fall = null;           // in a gap: { k: the gap, t, s0 }
    this.over = 0;              // seconds over a gap's edge with nothing underfoot
    this.sb = this.start0();    // how far down the path the boulder is
    this.jam = -1;              // seconds since it jammed in the gate (-1: not yet)
    this.tally = 0;             // coins this run
    this.hits = 0; this.falls = 0;
    this.least = Infinity;      // the least lead it ever had (s)
    this.told = false; this.overTold = false;
    this.grab = null;
    for (const k of this.list) { k.hit = false; k.gone = false; }
    for (const c of this.coins) c.taken = false;
  }

  /** Where the boulder waits in its door: far enough back to be up to speed, `lag` s behind you, as you set off. */
  start0() { const Q = this.P.chase; return this.from - this.R.boulder.lag * Q.speed - (Q.speed * Q.start) / 2; }

  /** Standing by the plinth with the idol on it? (The prompt to take it.) */
  near(ctl) {
    const R = this.R, p = ctl.pos;
    return !!R && this.state === 'idle' && ctl.grounded && !ctl.ladder && !(ctl.reel > 0) &&
      Math.hypot(p.x - R.idol.x, p.z - R.idol.z) < R.idol.r && Math.abs(p.y - R.idol.y) < 1.5;
  }

  /** Take the idol: the boulder breaks loose. */
  begin(ctl) {
    if (!this.R || this.state !== 'idle') return false;
    const p = ctl.pos;
    this.state = 'start'; this.t = 0;
    this.grab = { x: p.x, y: p.y, z: p.z, yaw: ctl.yaw };
    ctl.ladder = null; ctl.push = null;
    return true;
  }

  /**
   * Once a frame, before the ladders and the controller. input: { stickX,
   * stickY, jumpPressed, duck, touch } (duck: the duck button held; down on
   * the stick ducks too). Returns null when no run is on (step the controller
   * as usual), or this frame's events:
   *   { state, began, go, jumped, landed, ducked, hit, fell, out, coins, smashed,
   *     caught, over, through, jammed, done, tag }
   * `hit` and `fell` are the obstacle; `coins` the coins picked up; `smashed`
   * what the boulder rolled over; `over`: lain flat long enough, time to put
   * everything back (reset); `done`: the controller has its feet again.
   */
  update(dt, ctl, input = {}) {
    if (!this.R) return null;
    if (this.state === 'idle' || this.state === 'done') { this.fence(ctl); return null; }
    const ev = this.ev, P = this.P;
    ev.began = !this.told; this.told = true;
    ev.go = ev.jumped = ev.ducked = ev.out = ev.caught = ev.over = ev.through = ev.jammed = ev.done = false;
    ev.landed = 0; ev.hit = ev.fell = null; ev.coins.length = 0; ev.smashed.length = 0; ev.tag = this.R.tag || 'stone';
    if (input.jumpPressed) this.buffer = (input.touch ? P.touch : P).buffer;
    const duck = !!input.duck || (input.stickY || 0) < -0.5;
    if (duck && !this.duckWas) this.duckWant = P.chase.duckBuffer;
    this.duckWas = duck;
    for (let left = Math.min(dt, 0.1); left > 1e-9;) {
      const h = Math.min(left, STEP);
      left -= h;
      this.step(h, input.stickX || 0, duck, ev);
      if (this.state === 'done') break;
    }
    ev.state = this.state;
    this.place(ctl);
    if (this.state === 'done') this.handBack(ctl, ev);
    return ev;
  }

  step(dt, stick, duck, ev) {
    const Q = this.P.chase, R = this.R, B = R.boulder;
    this.t += dt;
    if (this.state === 'start') {
      // the boulder rolls out of its door, gathering speed; you stand and look
      const k = Math.min(1, this.t / Q.start);
      this.sb = this.start0() + (Q.speed * Q.start) / 2 * k * k;
      if (this.t >= Q.start) { this.state = 'run'; this.t = 0; this.time = 0; this.v = 0; ev.go = true; }
      return;
    }
    if (this.state === 'caught') {
      // it rolls on over you, and on down the gully a way
      this.sb += Q.speed * 0.7 * dt;
      this.v = 0; this.vu = 0;
      if (this.h > 0) this.h = Math.max(0, this.h - 12 * dt);
      if (this.t >= Q.flat && !this.overTold) { this.overTold = true; ev.over = true; }
      return;
    }
    const s0 = this.s;
    this.time += dt;
    this.buffer -= dt; this.duckWant -= dt; this.duckRest -= dt;
    if (this.stumble > 0) this.stumble -= dt;

    if (this.state === 'out') {
      // through the gate: you come to a stop on the sand, and it jams behind you
      this.v = Math.max(0, this.v - (Q.speed * Q.speed) / (2 * Q.out) * dt);
      this.vu *= Math.exp(-6 * dt);
      this.duckT = -1;
    } else if (this.fall) {
      // in a gap: down, across and out its far side
      const F = this.fall, k = (F.t += dt) / Q.scramble;
      this.s = F.s0 + (F.k.s1 + 0.35 - F.s0) * smooth(k);
      this.h = -Q.sink * (k < 0.25 ? k / 0.25 : 1 - smooth((k - 0.25) / 0.75));
      this.v = 0; this.vu = 0;
      if (k >= 1) { this.fall = null; this.h = 0; this.v = Q.speed * Q.slow; ev.out = true; }
    } else {
      // forward by itself: up to speed over the first second, at a stagger's pace after a hit
      const top = Q.speed * (this.stumble > 0 ? Q.slow : 1);
      this.v = this.v > top ? top : Math.min(top, this.v + (Q.speed / Q.ramp) * dt);
      // the stick steers across
      const want = clamp(stick, -1, 1) * Q.steer * (this.stumble > 0 ? 0.6 : 1), dv = want - this.vu, m = Q.steerAccel * dt;
      this.vu += Math.abs(dv) > m ? Math.sign(dv) * m : dv;
    }
    if (!this.fall) {
      const grounded = !this.air;
      // a slide under things: it lasts a moment whatever you do, longer if held
      if (this.state === 'run') {
        if (this.duckT >= 0) {
          this.duckT += dt;
          if (this.duckT >= Q.duck[1] || (this.duckT >= Q.duck[0] && !duck)) { this.duckT = -1; this.duckRest = Q.duckRest; }
        } else if (this.duckWant > 0 && grounded && this.duckRest <= 0) { this.duckT = 0; this.duckWant = 0; ev.ducked = true; }
        // the usual jump, always its whole arc
        if (this.buffer > 0 && grounded && this.duckT < 0) {
          this.vh = this.P.jumpVel; this.air = true; this.buffer = 0; this.over = 0; ev.jumped = true;
        }
      }
      if (this.air) {
        this.vh = Math.max(-this.P.maxFall, this.vh - this.P.gravity * gravityScale(this.P, this.vh, 'held') * dt);
        this.h += this.vh * dt;
      }
      this.s += this.v * dt;
      this.u = clamp(this.u + this.vu * dt, -R.half + this.P.radius, R.half - this.P.radius);
      if (this.state === 'run') this.meet(s0, dt, ev);
      if (this.air && this.h <= 0 && this.vh < 0 && !this.fall) {
        ev.landed = Math.max(ev.landed, -this.vh);
        this.h = 0; this.vh = 0; this.air = false;
      }
      for (const c of this.coins) {
        if (c.taken || Math.abs(c.c.s - this.s) > Q.coin[0] || Math.abs(c.c.u - this.u) > Q.coin[1] || Math.abs((c.c.h || 0) - this.h) > Q.coin[2]) continue;
        c.taken = true; this.tally++; ev.coins.push(c.c);
      }
      if (this.state === 'run' && this.s >= R.gate) { this.state = 'out'; this.t = 0; ev.through = true; }
    }

    // ---- the boulder: a set lead behind you, gaining only while you lose time
    if (this.jam >= 0) {
      this.jam += dt;
      if (this.jam >= Q.after && this.v <= 0 && !this.air) this.state = 'done';
      return;
    }
    const lead = (this.s - this.sb) / Q.speed;
    if (this.state === 'run') this.least = Math.min(this.least, lead);
    this.sb += Q.speed * (1 + clamp((lead - Q.close) * 3, -Q.forgive, Q.gain)) * dt;
    for (const k of this.list) {
      if (k.gone || k.gate || this.sb + B.r * 0.7 < k.s0) continue;
      k.gone = true; ev.smashed.push(k.o);
    }
    if (this.state === 'run' && this.s - this.sb <= B.r + Q.touch) {
      this.state = 'caught'; this.t = 0; this.overTold = false; this.fall = null; this.duckT = -1; ev.caught = true;
    } else if (this.state === 'out' && this.sb >= R.gate - B.r * 0.6) {
      // (wedged between the gate's posts, a little way into the opening)
      this.sb = R.gate - B.r * 0.6; this.jam = 0; ev.jammed = true;
    }
  }

  /** What is in the way between `s0` and where you are now. */
  meet(s0, dt, ev) {
    const Q = this.P.chase, s = this.s, u = this.u;
    let gap = null;
    for (const k of this.list) {
      if (k.gone || s < k.s0 || s0 > k.s1) continue;
      if (u + Q.hit <= k.u0 || u - Q.hit >= k.u1) continue;
      if (k.kind === 'gap') {
        // (its edges forgive: a step over the near one, a landing a little short of the far one)
        if (s > k.s0 + 0.05 && s < k.s1 - Q.lip && this.h <= 0) gap = k;
        continue;
      }
      if (k.kind === 'rock') {
        if (this.h >= k.h) continue;
        // into its face: a stumble. Either way you are shouldered out to the nearer side of it
        if (!k.hit && s0 < k.s0 + 0.3) this.trip(k, ev);
        const left = u - (k.u0 - Q.hit), right = k.u1 + Q.hit - u;
        const way = (left < right && k.u0 - Q.hit > -this.R.half + this.P.radius) || k.u1 + Q.hit > this.R.half - this.P.radius ? -1 : 1;
        this.u += way * Math.min(way < 0 ? left : right, 9 * dt);
        if (this.vu * way < 0) this.vu = 0;
        continue;
      }
      if (k.hit) continue;
      if (k.kind === 'log' ? this.h < k.h - 0.05 : this.duckT < 0) this.trip(k, ev);
    }
    // nothing underfoot: a moment's grace to jump, then down you go
    if (gap && !this.air) {
      this.over += dt;
      if (this.over > Q.coyote) {
        this.fall = { k: gap, t: 0, s0: s }; this.falls++; this.over = 0; this.duckT = -1; this.stumble = 0;
        ev.fell = gap.o;
      }
    } else if (gap && this.air && this.vh < 0) {
      // came down in it
      this.air = false; this.vh = 0; this.h = 0;
      this.fall = { k: gap, t: 0, s0: s }; this.falls++; this.over = 0; this.duckT = -1; this.stumble = 0;
      ev.fell = gap.o;
    } else this.over = 0;
  }

  /** Hit something: a stagger. */
  trip(k, ev) {
    const Q = this.P.chase;
    k.hit = true; this.hits++;
    this.stumble = Q.stumble; this.v = Math.min(this.v, Q.speed * Q.slow);
    this.duckT = -1;
    ev.hit = k.o;
  }

  /** Put the controller where the run has you, and say how for the camera, the pose and the art (ctl.run). */
  place(ctl) {
    const Q = this.P.chase, R = this.R, H = this.held, p = ctl.pos;
    const at = runAt(R, this.s, this.u, this.h, this._p);
    let x = at.x, y = at.y, z = at.z, yaw = at.yaw + Math.atan2(this.vu, Math.max(3, this.v)) * 0.6;
    H.back = false;
    if (this.state === 'start') {
      // step to the mark, looking back up at what is coming; then turn and go
      const g = this.grab, k = smooth(this.t / 0.5), turn = smooth((this.t - (Q.start - 0.45)) / 0.4);
      x = g.x + (x - g.x) * k; y = g.y + (y - g.y) * k; z = g.z + (z - g.z) * k;
      const back = g.yaw + wrap(at.yaw + Math.PI - g.yaw) * smooth(this.t / 0.35);
      yaw = back + wrap(at.yaw - back) * turn;
      H.back = this.t < Q.start - 0.55;
    } else if (this.state === 'out') {
      // on the sand: turn to see it jam in the gate
      const k = smooth((this.t - 0.5) / 0.6);
      yaw = at.yaw + Math.PI * k;
      H.back = this.t > 0.45;
    }
    ctl.prev.x = p.x = x; ctl.prev.y = p.y = y; ctl.prev.z = p.z = z;
    ctl.prevYaw = ctl.yaw = yaw;
    ctl.vel.x = at.fx * this.v - at.fz * this.vu; ctl.vel.y = this.vh; ctl.vel.z = at.fz * this.v + at.fx * this.vu;
    ctl.grounded = !this.air && !this.fall; ctl.groundOn = null; ctl.groundTag = R.tag || 'stone';
    ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null; ctl.reel = 0;
    const lead = (this.s - this.sb) / Q.speed, least = (R.boulder.r + Q.touch) / Q.speed;
    H.state = this.state; H.s = this.s; H.u = this.u; H.h = this.h;
    H.heading = at.yaw;
    // (where the gully is `look` s on: the view turns into a bend before you do)
    const far = runAt(R, Math.min(R.path.length, this.s + Q.look * Q.speed), 0, 0, this._q);
    H.look = Math.hypot(far.x - at.x, far.z - at.z) > 1 ? Math.atan2(far.x - (at.x + at.fz * this.u), far.z - (at.z - at.fx * this.u)) : at.yaw;
    H.duck = this.duckT >= 0; H.stumble = Math.max(0, this.stumble) / Q.stumble; H.fell = !!this.fall;
    H.flat = this.state === 'caught'; H.air = this.air; H.speed = this.v;
    H.lead = lead;
    H.close = this.state === 'run' || this.state === 'caught' ? 1 - smooth((lead - least) / (Q.close - least)) : 0;
    this.boulder(H.boulder);
    ctl.run = H;
  }

  /** Where the boulder is, and how far it has rolled: fills `out` { x, y, z, r, roll (radians), s }. */
  boulder(out = {}) {
    const R = this.R, r = R.boulder.r, at = runAt(R, clamp(this.sb, 0, R.path.length), 0, 0, this._w);
    out.x = at.x; out.y = at.y + r; out.z = at.z; out.r = r; out.yaw = at.yaw; out.s = this.sb;
    out.roll = (this.sb - this.start0()) / r;
    return out;
  }

  /** The run is over and you are through: the usual physics from here. */
  handBack(ctl, ev) {
    ctl.run = null;
    ctl.vel.x = ctl.vel.y = ctl.vel.z = 0;
    ctl.snapDown(0.8);
    ev.done = true; ev.tag = ctl.groundTag;
  }

  /**
   * No run on: nobody walks into the gully. Until the idol is taken its posts
   * stand across it (`keep`); the gate at the bottom is shut, and afterwards
   * has a boulder in it. A walker who reaches either is turned back.
   */
  fence(ctl) {
    const R = this.R, p = ctl.pos, w = runWhere(R, p.x, p.z, this._w);
    if (Math.abs(w.u) > R.half + 1.5 || Math.abs(p.y - w.y) > 4) return;
    let to = null;
    if (this.state === 'idle' && w.s > this.keep - 0.45 && w.s < this.keep + 2.5) to = this.keep - 0.45;
    else if (w.s > R.gate - 3.5 && w.s < R.gate + 0.7) to = R.gate + 0.7;
    if (to == null) return;
    const at = runAt(R, w.s, 0, 0, this._p), d = to - w.s;
    p.x += at.fx * d; p.z += at.fz * d;
    const vn = ctl.vel.x * at.fx + ctl.vel.z * at.fz;
    if (vn * d < 0) { ctl.vel.x -= at.fx * vn; ctl.vel.z -= at.fz * vn; }
  }
}

/**
 * A test runner for a run `B` (a BoulderRun): call it each frame with dt and
 * give what it returns to B.update. It sees an obstacle `sight` s before it
 * would reach it and does nothing about it for `react` s more; then it
 * steers for the nearest way past a row of rocks, jumps logs and gaps and
 * ducks under bars. `miss`: (row, index) => true for the rows it gets wrong
 * (it runs into them). `coins`: it goes for the coins, where the obstacles
 * leave it the choice.
 */
export function runPilot(B, { react = B.P.chase.react, miss = null, coins = false } = {}) {
  const Q = B.P.chase, R = B.R, seen = new Map(), jumped = new Set();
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
 * Hold a level's run to its limits (P.chase): the gully wide enough; room behind
 * the plinth for the boulder to roll out, and past the gate to stop in; the
 * run neither too short nor too long; every obstacle a kind and a size the
 * rules allow, every way past one wide enough or shut; obstacles far enough
 * apart (more between a jump and a duck), with time to get across to the way
 * past; each in plain sight `sight` s before you reach it (no blind bends, no
 * crests); every coin where a runner can be. Returns { errors, stats }.
 */
export function validateRun(level, P) {
  const errors = [], R = level.run, Q = P.chase;
  const stats = { metres: 0, seconds: 0, rows: 0, obstacles: {}, coins: 0, tightest: Infinity, lane: Infinity, bend: 0 };
  if (!R) return { errors: ['the level has no run'], stats };
  if (!R.path?.pts?.length || !R.idol || !R.boulder || !(R.gate > 0)) return { errors: ['run: it needs a path, an idol, a gate and a boulder'], stats };
  const from = runFrom(R), keep = runKeep(R), B = R.boulder, arc = jumpArc(P);
  if (!(R.half >= Q.half[0] && R.half <= Q.half[1])) errors.push(`run: the gully is ${(2 * R.half).toFixed(1)} m wide (${2 * Q.half[0]} to ${2 * Q.half[1]})`);
  if (!(B.r <= R.half && B.r >= 1)) errors.push(`run: a boulder of radius ${B.r} m in a gully ${(2 * R.half).toFixed(1)} m wide (1 m to the gully's half width)`);
  const back = from - B.lag * Q.speed - (Q.speed * Q.start) / 2 - B.r;
  if (back < 0) errors.push(`run: the boulder needs ${(-back).toFixed(1)} m more of path behind the plinth to roll out of its door`);
  if (R.gate + Q.out + 1 > R.path.length) errors.push(`run: ${Q.out + 1} m of path is needed past the gate to stop in (there is ${(R.path.length - R.gate).toFixed(1)})`);
  if (!(keep > from && keep < from + Q.speed * Q.sight)) errors.push('run: the posts that shut the gully should stand a little way down from the plinth');
  stats.metres = R.gate - from; stats.seconds = stats.metres / Q.speed + Q.ramp / 2;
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
    if (k.s0 < from + Q.speed * Q.sight) errors.push(`${what}: too near the start to be seen coming (${((k.s0 - from) / Q.speed).toFixed(1)} s from the plinth; ${Q.sight})`);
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
