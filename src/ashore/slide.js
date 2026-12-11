// Ice slides: a chute of ice you ride down, not walk. A level that has one
// carries `slide` (Frostspire's frozen fall off the summit):
//   { path, half, from, until, land, end, mouth: { x, y, z, r }, prompt }
// `path` is slidePath()'s: the line down its middle, sampled evenly. From
// `from` to `land` (metres along it) the ice is in the air; as far as `until`
// (its toe, a step off the ground) you can't stand on it: touch it anywhere
// there and you are away, from where you touched it (slideTouch). After
// `land` the path runs along the ground, and only someone already sliding
// follows it. `end` (optional): the ride is over there, whatever its speed (a
// fall that a boulder run's rules take on from: run.js, `plunge`). `mouth` is
// where the prompt to set off shows.
//
// The ride is on rails: SlideRide moves a point down the path, faster the
// steeper it is (ASHORE.slide), and Sliding is the game's side of it: it holds
// the controller to that point, leans the explorer back, and hands them their
// feet and their speed back at the bottom. Pure maths and plain property
// access (no three.js, no DOM), so tools/check.mjs can ride it in Node.
import { ASHORE } from '../config.js';

/**
 * A slide's path from control points [[x, y, z]…]: a smooth curve through
 * them, sampled every `step` m. From control point `groundFrom` on, the path
 * lies on the ground (`ground(x, z)` is its height there). Returns
 * { pts: [{ x, y, z, s, tx, ty, tz }], step, length, at: [s of each control point] }.
 */
export function slidePath(ctrl, { step = 0.4, groundFrom = Infinity, ground = null } = {}) {
  // a Catmull-Rom curve, finely, with the control point each stretch starts from
  const P = (i) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i))], fine = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      const q = [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3));
      fine.push({ x: q[0], y: q[1], z: q[2], i, k });
    }
  }
  const last = ctrl[ctrl.length - 1];
  fine.push({ x: last[0], y: last[1], z: last[2], i: ctrl.length - 1, k: 0 });
  for (const q of fine) if (ground && q.i >= groundFrom) q.y = ground(q.x, q.z);
  // …then evenly along its length
  let s = 0;
  const at = [];
  for (let n = 0; n < fine.length; n++) {
    if (n) s += Math.hypot(fine[n].x - fine[n - 1].x, fine[n].y - fine[n - 1].y, fine[n].z - fine[n - 1].z);
    fine[n].s = s;
    if (fine[n].k === 0) at[fine[n].i] = s;
  }
  const pts = [], count = Math.floor(s / step);
  for (let n = 0, j = 0; n <= count; n++) {
    const want = n * step;
    while (j < fine.length - 2 && fine[j + 1].s < want) j++;
    const A = fine[j], B = fine[j + 1], f = (want - A.s) / Math.max(1e-9, B.s - A.s);
    pts.push({ x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, z: A.z + (B.z - A.z) * f, s: want });
  }
  for (let n = 0; n < pts.length; n++) {
    const A = pts[Math.max(0, n - 1)], B = pts[Math.min(pts.length - 1, n + 1)], l = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) || 1;
    pts[n].tx = (B.x - A.x) / l; pts[n].ty = (B.y - A.y) / l; pts[n].tz = (B.z - A.z) / l;
  }
  return { pts, step, length: count * step, at };
}

/** The point `s` metres down a path, and the way it runs there: fills `out` { x, y, z, tx, ty, tz }. */
export function slideAt(path, s, out = {}) {
  const f = Math.max(0, Math.min(path.pts.length - 1, s / path.step)), i = Math.min(path.pts.length - 2, Math.floor(f)), u = f - i;
  const A = path.pts[i], B = path.pts[i + 1];
  for (const k of ['x', 'y', 'z', 'tx', 'ty', 'tz']) out[k] = A[k] + (B[k] - A[k]) * u;
  return out;
}

/**
 * Is a foot at (x, y, z) on a slide's ice where it hangs in the air? Returns
 * how far down the path that is, or -1. On it means over its width, and from
 * just above its surface to a little under it.
 */
export function slideTouch(S, x, y, z) {
  const pts = S.path.pts, n1 = Math.min(pts.length - 1, Math.ceil(S.land / S.path.step));
  let best = -1, d2 = S.half * S.half;
  if (y < pts[n1].y - 1 || y > pts[0].y + 1) return -1;
  for (let n = 0; n <= n1; n++) {
    const p = pts[n], e = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (e < d2) { d2 = e; best = n; }
  }
  if (best < 0 || pts[best].s < S.from || pts[best].s > S.until) return -1;
  const dy = y - pts[best].y;
  return dy > -0.9 && dy < 0.35 ? pts[best].s : -1;
}

/**
 * Does the straight line from `a` (the eye) to `b` pass through a slide's ice where it hangs in the air, so
 * the ice hides b? Someone on the ice, or above it, isn't behind it. Also true if the eye is within `near` m
 * of the ice (it would fill the view).
 */
export function slideBetween(S, a, b, near = 0) {
  const pts = S.path.pts, st = S.path.step, n1 = Math.min(pts.length - 1, Math.ceil((S.land + 1.5) / st));
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  for (let n = 0; n <= n1; n++) {
    const p = pts[n], f = Math.hypot(p.tx, p.tz) || 1;
    if (near && p.s >= S.from && Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < near && Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z) > near + 2) return true;
    // the ice's own up here (square to it), and where the line meets that plane
    const nx = (-p.tx * p.ty) / f, ny = f, nz = (-p.tz * p.ty) / f;
    const da = (a.x - p.x) * nx + (a.y - p.y) * ny + (a.z - p.z) * nz, db = da + dx * nx + dy * ny + dz * nz;
    if (da * db >= 0) continue;
    const k = da / (da - db);
    if (k > 0.97) continue;   // (it meets the ice at b's own feet: b is on it)
    const qx = a.x + dx * k - p.x, qy = a.y + dy * k - p.y, qz = a.z + dz * k - p.z;
    if (Math.abs(qx * p.tx + qy * p.ty + qz * p.tz) <= st * 0.6 && Math.abs((qx * -p.tz + qz * p.tx) / f) <= S.half + 0.9) return true;
  }
  return false;
}

/**
 * One ride down a path: a point that gathers speed where it is steep and loses it on the flat (P: ASHORE.slide).
 * Past `land` (where the path is on the ground) it goes on only while it is still quick: slower than P.stall,
 * the ride is over there, so getting on near the bottom isn't a slow crawl to the end of the run. It is over at
 * `end` m down the path (its end, unless it says), at whatever speed it has.
 */
export class SlideRide {
  constructor(path, P, land = Infinity, end = Infinity) {
    this.path = path; this.P = P; this.land = land; this.end = Math.min(path.length, end);
    this.s = 0; this.v = 0; this.t = 0; this.top = 0; this.on = false;
    this.at = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1 };
  }

  /** Set off from `s` metres down the path at `v` m/s (at least a push). */
  start(s = 0, v = 0) {
    this.s = s; this.v = Math.max(this.P.push, Math.min(this.P.max, v)); this.t = 0; this.top = this.v; this.on = true;
    slideAt(this.path, s, this.at);
    return this;
  }

  /** How steep it is here: 0 on the flat, 1 straight down. */
  get steep() { return Math.max(0, -this.at.ty); }

  /** Move on by `dt` s. Returns false once the bottom is reached. */
  step(dt) {
    const P = this.P;
    for (let left = dt; left > 1e-9 && this.on;) {
      const h = Math.min(left, 1 / 120);
      left -= h;
      const down = -this.at.ty, flat = Math.hypot(this.at.tx, this.at.tz);
      this.v = Math.max(P.min, Math.min(P.max, this.v + (P.gravity * (down - P.grip * flat) - P.drag * this.v * this.v) * h));
      this.s += this.v * h; this.t += h;
      this.top = Math.max(this.top, this.v);
      if (this.s >= this.end) { this.s = this.end; this.on = false; }
      else if (this.s > this.land && this.v < P.stall) this.on = false;
      slideAt(this.path, this.s, this.at);
    }
    return this.on;
  }
}

/**
 * The game's side (ashore.js): `begin()` from the mouth's prompt, `watch()`
 * each frame you are on foot (touching the ice sets you off), `update()` each
 * frame in place of the controller while you slide.
 */
export class Sliding {
  constructor(ashore) {
    this.ashore = ashore;
    this.ride = null;
    this.lean = 0;      // how far the explorer lies back (radians), eased
  }

  get active() { return !!this.ride; }

  /** Set off down the level's slide from `s` metres along it. */
  begin(s = 0) {
    const A = this.ashore, S = A.level?.slide, ctl = A.ctl;
    if (!S || this.ride || !ctl) return;
    const first = slideAt(S.path, s);
    this.ride = new SlideRide(S.path, ASHORE.slide, S.land, S.end).start(s, Math.max(0, ctl.vel.x * first.tx + ctl.vel.z * first.tz));
    A.game.audio.play('gust', { volume: 0.7 });
  }

  /** On foot: have they stepped onto the ice? (Off the top of a boulder run's plunge it is the run that starts: run-play.js, offTop.) */
  watch() {
    const A = this.ashore, S = A.level?.slide, p = A.ctl?.pos;
    if (!S || this.ride || !p) return;
    const s = slideTouch(S, p.x, p.y, p.z);
    if (s >= 0 && !A.running?.offTop(s)) this.begin(s);
  }

  /** While sliding: carry the controller down the path. Returns true if this frame was the slide's. */
  update(dt) {
    const A = this.ashore, ctl = A.ctl, R = this.ride;
    this.lean += ((R ? -Math.max(0.2, Math.min(0.95, Math.acos(Math.min(1, R.steep)) - 0.25)) : 0) - this.lean) * (1 - Math.exp(-(R ? 7 : 12) * dt));
    if (!R || !ctl) return false;
    const on = R.step(dt), at = R.at, p = ctl.pos;
    ctl.prev.x = p.x = at.x; ctl.prev.y = p.y = at.y; ctl.prev.z = p.z = at.z;
    ctl.vel.x = at.tx * R.v; ctl.vel.y = at.ty * R.v; ctl.vel.z = at.tz * R.v;
    ctl.prevYaw = ctl.yaw = Math.atan2(at.tx, at.tz);
    ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
    ctl.ride = { heading: ctl.yaw, steep: R.steep };   // (the camera reads this: camera.js)
    A.lastGroundY = p.y;
    if (!on) this.end();
    return true;
  }

  /** At the bottom: on your feet again, with what speed the snow leaves you. */
  end() {
    const A = this.ashore, ctl = A.ctl, R = this.ride, L = A.level;
    this.ride = null;
    if (!ctl || !R) return;
    const v = Math.min(R.v, ASHORE.slide.exit), flat = Math.hypot(R.at.tx, R.at.tz) || 1;
    ctl.vel.x = (R.at.tx / flat) * v; ctl.vel.y = 0; ctl.vel.z = (R.at.tz / flat) * v;
    ctl.ride = null;
    ctl.snapDown(0.6);
    A.lastGroundY = ctl.pos.y;
    // the bottom is where you'd come back to now, not a lantern you left far above
    const d = L.fallBack?.down || L.spawn;
    if (A.checkpoint.y - ctl.pos.y > 3) { A.checkpoint = { x: d.x, y: d.y, z: d.z, yaw: d.yaw }; A.checkpointId = null; }
    A.game.audio.play('land', { surface: ctl.groundTag, volume: 0.5 });
    A.game.boat.explorer.land(0.5);
  }

  /** Forget a ride in progress (leaving the island, or sent back to a lantern). */
  stop() {
    this.ride = null; this.lean = 0;
    if (this.ashore.ctl) this.ashore.ctl.ride = null;
    const root = this.ashore.game.boat.explorer?.root;
    if (root) { root.rotation.order = 'XYZ'; root.rotation.x = 0; }
  }
}
