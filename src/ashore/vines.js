// Vines: a swing across water or a drop. Any level can have them, and a
// hand-built level only has to list them:
//   level.vines  [{ id, x, y, z, len, dx, dz, grip, sway, from, to, next, view }]
// Hung from (x, y, z), `len` long, swinging in the plane along (dx, dz), a
// unit vector that points from the near side to the far one; `grip` is how
// far down it the knot is that you hang from; `sway` how much it stirs in the
// wind while nobody is on it (only the look: vine-art.js). `from` { x, y, z }
// is where you stand to jump at it and `to` where it takes you. In a chain
// the first vine has `from`, the last has `to`, and each but the last names
// the one you catch from it (`next`: its id). `view` (+1 or -1) is the side
// the camera takes when you come straight at it (camera.js): +1 looks at the
// swing from its right, as you face the far side.
//
// Jump at a vine and you catch it: in the air, within reach of its lower two
// thirds, you take hold and slide to the knot. It swings as a pendulum with
// the speed you came with, and never less than a fair swing (ASHORE.vine
// .least), which goes on for as long as you hang: nobody is left hanging over
// the water. The stick along the swing pumps it higher; what you pumped dies
// away. Jump lets go, with the swing's speed and a little lift. On your feet
// you never take hold: a vine is something you jump to.
//
// While you hang, the controller rests: `Vines.update` carries it along the
// swing, as a ladder carries it up its line (ladders.js), and leaves ctl.vine
// for the camera and the explorer's pose to read:
//   ctl.vine  { st, v, a, w, dir, yaw }   a: radians out along (dx, dz);
//             w: rad/s; dir: +1 facing the far side, -1 the near one
// The usual physics takes over the moment you let go. Nothing here hurts.
// Pure JS (no three.js, no DOM), so the game (ashore.js) and the checks
// (tools/check.mjs) play by the same rules; the tuning is ASHORE.vine and the
// limits ASHORE.design. The second half of the file is what the checks and
// the test climber ask: what letting go at a given moment does (vineFlight),
// how long the moment lasts (vineWindows), and a level's limits (validateVines).
import { overlaps } from './collide.js';
import { CharacterController } from './controller.js';

const STEP = 1 / 120; // the swing's own fixed step (s)
const smooth = (u) => u * u * (3 - 2 * u);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// where along a body a hand might meet a vine (m above the feet)
const REACH = [0.5, 1, 1.5, 1.95];

/** Where the knot is with vine v `a` radians out: fills `out` { x, y, z }. */
export function vineKnot(v, a, out = {}) {
  const s = Math.sin(a) * v.grip;
  out.x = v.x + v.dx * s; out.y = v.y - Math.cos(a) * v.grip; out.z = v.z + v.dz * s;
  return out;
}

/** Where your feet are, hanging from it: straight under the knot. */
export function vineFeet(v, a, P, out = {}) {
  vineKnot(v, a, out);
  out.y -= P.vine.hang;
  return out;
}

/** The swing nobody has to pump for: how far out it goes (radians) on vine v. */
export function vineBase(v, P) {
  return Math.acos(clamp(1 - (P.vine.least * P.vine.least) / (2 * P.vine.gravity * v.grip), -1, 1));
}

export class Vines {
  /**
   * @param level  a level (its `vines`, if it has any)
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.P = P;
    // a vine's state: a, radians out; w, rad/s; k, gravity over its length
    this.list = (level.vines || []).map((v) => ({ v, a: 0, w: 0, k: P.vine.gravity / v.grip }));
    this.last = null;   // the vine last let go of: not caught again until you land or catch another
    this.carry = null;  // in the air after letting go, the stick still held as it was: which way that is
    this.ev = { held: true, took: false, jumped: false, landed: 0, splashed: false, tag: null, creak: false, whoosh: 0, vine: null };
  }

  /** A vine's state by its id. */
  get(id) { return this.list.find((st) => st.v.id === id) || null; }

  /** Every vine hanging still, and nothing remembered. */
  reset() {
    for (const st of this.list) st.a = st.w = 0;
    this.last = this.carry = null;
  }

  /** Is someone with their feet at p within reach of the lower two thirds of vine st? */
  touches(st, p) {
    const v = st.v, s = Math.sin(st.a), ux = v.dx * s, uy = -Math.cos(st.a), uz = v.dz * s, near = this.P.vine.catch;
    for (const h of REACH) {
      const qx = p.x - v.x, qy = p.y + h - v.y, qz = p.z - v.z;
      const t = clamp(qx * ux + qy * uy + qz * uz, v.len / 3, v.len);
      if (Math.hypot(qx - ux * t, qy - uy * t, qz - uz * t) < near) return true;
    }
    return false;
  }

  /** In the air: does `ctl` take hold of a vine now? Returns the hold, or null. */
  take(ctl, input) {
    for (const st of this.list) {
      if (st === this.last || !this.touches(st, ctl.pos)) continue;
      return this.hold(ctl, st, input);
    }
    return null;
  }

  /** Take hold of vine st from where `ctl` is, with the speed it has along the swing. */
  hold(ctl, st, input = {}) {
    const v = st.v, V = this.P.vine, p = ctl.pos;
    const s = (p.x - v.x) * v.dx + (p.z - v.z) * v.dz, along = ctl.vel.x * v.dx + ctl.vel.z * v.dz;
    // which way you face: the way you were going; with no speed to speak of, away from the bank you are nearer
    const dir = Math.abs(along) > 0.3 ? Math.sign(along) : s > 0.05 ? -1 : 1;
    st.a = Math.asin(clamp(s / v.grip, -Math.sin(V.max), Math.sin(V.max)));
    st.w = dir * Math.max(Math.abs(along), V.least) / v.grip;
    this.cap(st, dir);
    // the stick as it is held now goes on meaning "the way I'm going" until it moves (the camera comes round side-on)
    const sx = input.stickX || 0, sy = input.stickY || 0, wl = Math.hypot(input.wishX || 0, input.wishZ || 0);
    const lead = this.carry?.lead || (Math.hypot(sx, sy) > 0.3 && wl > 0.3 && ((input.wishX * v.dx + input.wishZ * v.dz) * dir) / wl > 0.5 ? { x: sx, y: sy, dir } : null);
    const f = vineFeet(v, st.a, this.P), far = Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z);
    ctl.vine = { st, v, a: st.a, w: st.w, dir, yaw: Math.atan2(v.dx * dir, v.dz * dir), t: 0, dur: clamp(far / V.slide, V.take, 0.4), acc: 0, lead,
      from: { x: p.x - f.x, y: p.y - f.y, z: p.z - f.z, yaw: ctl.yaw } };
    ctl.vel.x = ctl.vel.y = ctl.vel.z = 0;
    ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
    this.last = this.carry = null;
    return ctl.vine;
  }

  /** Straight onto vine st as it would be `a` out at `w` rad/s, facing dir: no reaching for it (the checks, debug). */
  hang(ctl, st, a, w, dir = 1) {
    st.a = a; st.w = w;
    ctl.vine = { st, v: st.v, a, w, dir, yaw: Math.atan2(st.v.dx * dir, st.v.dz * dir), t: 1, dur: 0, acc: 0, lead: null, from: { x: 0, y: 0, z: 0, yaw: 0 } };
    this.last = this.carry = null;
    this.place(ctl, ctl.vine);
    return ctl.vine;
  }

  /** Let go: off with the swing's speed and a little lift, and the controller's own physics from here. */
  letGo(ctl, lift = this.P.vine.lift) {
    const H = ctl.vine, st = H.st, v = st.v, sp = st.w * v.grip, c = Math.cos(st.a);
    this.place(ctl, H);
    ctl.vel.x = v.dx * sp * c; ctl.vel.z = v.dz * sp * c; ctl.vel.y = sp * Math.sin(st.a) + lift;
    if (Math.abs(sp * c) > 0.5) ctl.prevYaw = ctl.yaw = Math.atan2(ctl.vel.x, ctl.vel.z);
    this.carry = H.lead ? { lead: H.lead, x: v.dx * H.lead.dir, z: v.dz * H.lead.dir } : null;
    this.last = st;
    ctl.vine = null;
  }

  /** No more swing than the most a vine may have (V.max out). */
  cap(st, dir) {
    const V = this.P.vine, U = st.k * (1 - Math.cos(st.a)), top = st.k * (1 - Math.cos(V.max));
    if (0.5 * st.w * st.w + U > top) st.w = Math.sign(st.w || dir) * Math.sqrt(Math.max(0, 2 * (top - U)));
  }

  /**
   * One step of a held vine. `m`: the stick along the swing (-1 to 1). With
   * the swing it pumps; left alone, what was pumped dies away, down to the
   * fair swing and no further; a swing short of that is fed up to it.
   */
  swing(st, dir, m, h) {
    const V = this.P.vine, base = 0.5 * (V.least / st.v.grip) ** 2;
    st.w -= st.k * Math.sin(st.a) * h;
    const pump = Math.abs(m) > 0.3 && m * st.w > 0;
    if (pump) st.w += Math.sign(st.w) * V.pump * Math.min(1, Math.abs(m)) * h;
    st.a += st.w * h;
    const U = st.k * (1 - Math.cos(st.a)), E = 0.5 * st.w * st.w + U;
    const set = (e) => { st.w = Math.sign(st.w || dir) * Math.sqrt(Math.max(0, 2 * (e - U))); };
    if (E > st.k * (1 - Math.cos(V.max))) this.cap(st, dir);
    else if (!pump && E > base) { st.w *= Math.exp(-V.damp * h); if (0.5 * st.w * st.w + U < base) set(base); }
    else if (E < base) { st.w += Math.sign(st.w || dir) * V.feed * h; if (0.5 * st.w * st.w + U > base) set(base); }
  }

  /** A vine nobody holds swings on by itself and comes to rest. */
  settle(st, dt) {
    const V = this.P.vine;
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left);
      st.w = (st.w - st.k * Math.sin(st.a) * h) * Math.exp(-V.still * h);
      st.a += st.w * h;
    }
    if (Math.abs(st.a) < 0.004 && Math.abs(st.w) < 0.01) st.a = st.w = 0;
  }

  /** The stick along the swing: by where it points in the world, or (still held as when you caught it) the way you face. */
  stick(H, input) {
    const sx = input.stickX || 0, sy = input.stickY || 0, m = Math.hypot(sx, sy), L = H.lead;
    if (L) {
      if (m > 0.25 && (sx * L.x + sy * L.y) / (m * Math.hypot(L.x, L.y)) > 0.5) return L.dir * Math.min(1, m);
      H.lead = null;
    }
    return (input.wishX || 0) * H.v.dx + (input.wishZ || 0) * H.v.dz;
  }

  /**
   * Once a frame, before the controller (and the ladders). input: the
   * controller's, plus { stickX, stickY }, the stick as it is held. Returns
   * null if `ctl` isn't on a vine (step the controller as usual; in the air
   * after letting go, with the stick still held as it was, input's wish is
   * turned to mean what it meant on the vine), or this frame's events in the
   * controller's shape, { jumped, landed, splashed, tag }, plus { took, creak,
   * whoosh, vine }.
   */
  update(dt, ctl, input = {}) {
    if (!this.list.length) return null;
    let H = ctl.vine;
    // knocked off (a bump): the bump runs its course
    if (H && ctl.reel > 0) { this.letGo(ctl, 0); H = null; }
    for (const st of this.list) if (st !== H?.st && (st.a || st.w)) this.settle(st, dt);
    const ev = this.ev;
    ev.took = ev.jumped = ev.creak = false; ev.whoosh = 0; ev.landed = 0; ev.tag = ctl.groundTag;
    if (!H) {
      if (ctl.grounded) this.last = this.carry = null;
      if (ctl.grounded || ctl.reel > 0 || ctl.ladder || !(H = this.take(ctl, input))) { this.steer(input); return null; }
      ev.took = true;
    }
    const st = H.st, v = st.v;
    ev.vine = v;
    if (input.jumpPressed && !ev.took) {
      this.letGo(ctl);
      ev.jumped = true;
      return ev;
    }
    const m = this.stick(H, input);
    H.acc += Math.min(dt, 0.1);
    while (H.acc >= STEP) {
      const a0 = st.a, w0 = st.w;
      this.swing(st, H.dir, m, STEP);
      if (w0 * st.w < 0 && Math.abs(st.a) > 0.12) ev.creak = true;
      if (a0 * st.a <= 0 && a0 !== st.a && Math.abs(st.w) * v.grip > 3) ev.whoosh = Math.abs(st.w) * v.grip;
      H.acc -= STEP;
    }
    H.t += dt;
    H.a = st.a + st.w * H.acc; H.w = st.w; // (drawn between its steps, so a fast screen sees no stutter)
    this.place(ctl, H);
    return ev;
  }

  /** In the air after letting go, the stick not moved since you caught the vine: it still means the way you were going. */
  steer(input) {
    const C = this.carry;
    if (!C) return;
    const sx = input.stickX || 0, sy = input.stickY || 0, m = Math.hypot(sx, sy), L = C.lead;
    if (m > 0.25 && (sx * L.x + sy * L.y) / (m * Math.hypot(L.x, L.y)) > 0.5) { input.wishX = C.x * Math.min(1, m); input.wishZ = C.z * Math.min(1, m); }
    else this.carry = null;
  }

  /** Put the controller where the hold has it: under the knot (still sliding to it, at first), moving with it. */
  place(ctl, H) {
    const st = H.st, v = st.v, p = ctl.pos, a = H.a, f = vineFeet(v, a, this.P, p);
    const u = H.dur > 0 ? Math.min(1, H.t / H.dur) : 1, k = 1 - smooth(u), sp = st.w * v.grip;
    p.x = f.x + H.from.x * k; p.y = f.y + H.from.y * k; p.z = f.z + H.from.z * k;
    ctl.prev.x = p.x; ctl.prev.y = p.y; ctl.prev.z = p.z;
    const turn = Math.atan2(Math.sin(H.yaw - H.from.yaw), Math.cos(H.yaw - H.from.yaw));
    ctl.prevYaw = ctl.yaw = k > 0 ? H.yaw - turn * k : H.yaw;
    ctl.vel.x = v.dx * sp * Math.cos(a); ctl.vel.y = sp * Math.sin(a); ctl.vel.z = v.dz * sp * Math.cos(a);
    ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
  }
}

// ------------------------------------------------------------ what the checks ask
const _sims = new WeakMap();
/** Stand-ins to try things with, kept per level: someone to fly, someone to hang, someone to feel for the ground. */
function sims(level, P) {
  let S = _sims.get(level);
  if (!S) {
    const one = () => ({ ctl: new CharacterController(level, P), vs: new Vines(level, P) });
    _sims.set(level, S = { fly: one(), hang: one(), probe: new CharacterController(level, P) });
  }
  return S;
}

/**
 * Let go of vine v as it is `a` out at `w` rad/s, facing dir, with the stick
 * held the way you face (`stick`: how hard, 0 to 1; walking, not running).
 * Returns what happens: { caught: the vine you catch, a, w, dir } |
 * { grounded, x, y, z, drop: m below where you let go } | { splashed } |
 * { lost } (still in the air after 6 s).
 */
export function vineFlight(level, P, v, a, w, dir, stick = 1) {
  const { ctl, vs } = sims(level, P).fly;
  vs.reset();
  ctl.teleport(v.x, v.y, v.z, 0);
  vs.hang(ctl, vs.get(v.id), a, w, dir);
  const push = { wishX: v.dx * dir * stick, wishZ: v.dz * dir * stick, jumpPressed: true };
  vs.update(1 / 60, ctl, push);
  push.jumpPressed = false;
  const y0 = ctl.pos.y;
  for (let i = 0; i < 360; i++) {
    if (vs.update(1 / 60, ctl, push)) { const H = ctl.vine; return { caught: H.v, a: H.st.a, w: H.st.w, dir: H.dir }; }
    if (ctl.update(1 / 60, push).splashed) return { splashed: true };
    if (ctl.grounded) return { grounded: true, x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, drop: y0 - ctl.pos.y };
  }
  return { lost: true };
}

/** Did letting go (a vineFlight) take you where vine v goes: onto the next vine, or the far side (facing back, the near one)? */
export function vineLands(v, dir, res) {
  if (dir > 0 && v.next != null) return !!res.caught && res.caught.id === v.next;
  const to = dir > 0 ? v.to : v.from;
  if (!to || !res.grounded) return false;
  const along = ((res.x - to.x) * v.dx + (res.z - to.z) * v.dz) * dir, side = Math.abs((res.x - to.x) * v.dz - (res.z - to.z) * v.dx);
  return Math.abs(res.y - to.y) < 0.5 && along > -1 && side < 1.5;
}

/** Is what letting go came to safe: across, on another vine, in the water, or on your feet no more than a safe drop below? */
function harmless(P, res) {
  return !!res.caught || !!res.splashed || (!!res.grounded && res.drop <= P.design.safeDrop);
}

/**
 * Hang on vine v from (a, w), facing dir, and never touch the stick (or with
 * `pump`, lean on it all the time). For each of `swings` swings: the longest
 * stretch (s) in which letting go lands you across. Returns { windows: [s…],
 * arrive: [the first swing's good moments' ends, as vineFlight gives them],
 * unsafe: a moment whose letting go ends badly, or null }. `need` (s, or
 * null for never): stop at the first bad moment or swing shorter than that.
 */
export function vineWindows(level, P, v, a, w, dir, swings = 3, pump = false, need = null) {
  const { ctl, vs } = sims(level, P).hang, st = vs.get(v.id), every = 2, input = pump ? { wishX: v.dx * dir, wishZ: v.dz * dir } : {};
  vs.reset();
  vs.hang(ctl, st, a, w, dir);
  const out = { windows: [], arrive: [], unsafe: null };
  let run = [], best = [], was = st.w * dir;
  for (let i = 0; out.windows.length < swings && i < 60 * 40; i++) {
    if (i % every === 0) {
      const res = vineFlight(level, P, v, st.a, st.w, dir);
      if (vineLands(v, dir, res)) { run.push(res); if (run.length > best.length) best = run; }
      else { run = []; if (!harmless(P, res)) { out.unsafe = { a: st.a, w: st.w, res }; if (need != null) return out; } }
    }
    if (pump) { input.wishX = v.dx * Math.sign(st.w || dir); input.wishZ = v.dz * Math.sign(st.w || dir); }
    vs.update(1 / 60, ctl, input);
    const now = st.w * dir;
    // (a swing is from the start of one way forward to the start of the next)
    if (was < 0 && now >= 0) {
      if (!out.windows.length) out.arrive = best;
      out.windows.push(best.length * every / 60);
      if (need != null && out.windows[out.windows.length - 1] < need - 1e-6) return out;
      run = []; best = [];
    }
    was = now;
  }
  return out;
}

/**
 * Set off from vine v's `from` straight at it: walking or running (`run`),
 * jumping where the ground ends (`tap`: the button let go at once, the
 * lowest jump there is) or (`jump: false`) walking off. Returns
 * { caught, a, w, dir } | { grounded, x, y, z, drop } | { splashed } | { lost }.
 * `level`: with the vines, or (to see what a miss comes to) the same level without.
 */
export function vineApproach(level, P, v, { run = false, jump = true, tap = false } = {}) {
  const S = sims(level, P), { ctl, vs } = S.hang, f = v.from;
  vs.reset();
  ctl.teleport(f.x, f.y + 0.05, f.z, Math.atan2(v.dx, v.dz));
  const input = { wishX: v.dx, wishZ: v.dz, run, jumpHeld: !tap };
  let jumped = false, air = false;
  for (let i = 0; i < 600; i++) {
    if (jump && !jumped && ctl.grounded) {
      // the ground ends a step ahead: now
      S.probe.teleport(ctl.pos.x + v.dx * 0.4, ctl.pos.y + 0.3, ctl.pos.z + v.dz * 0.4, 0);
      if (!S.probe.grounded || Math.abs(S.probe.pos.y - ctl.pos.y) > 0.4) input.jumpPressed = jumped = true;
    }
    if (vs.update(1 / 60, ctl, input)) { const H = ctl.vine; return { caught: H.v, a: H.st.a, w: H.st.w, dir: H.dir }; }
    const ev = ctl.update(1 / 60, input);
    input.jumpPressed = false;
    if (ev.splashed) return { splashed: true };
    if (!ctl.grounded) air = true;
    else if (air) return { grounded: true, x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, drop: f.y - ctl.pos.y };
  }
  return { lost: true };
}

/** A level's vines in their chains: [[first, next, …], …]; a vine nothing leads to starts one. */
export function vineChains(level) {
  const list = level.vines || [], led = new Set(list.map((v) => v.next).filter((id) => id != null));
  return list.filter((v) => !led.has(v.id)).map((v) => {
    const chain = [v];
    for (let n = v; n.next != null && chain.length <= list.length;) { n = list.find((k) => k.id === n.next); if (!n) break; chain.push(n); }
    return chain;
  });
}

/**
 * Hold a level's vines to their limits (P.design): each no shorter or longer
 * than `vine`, its knot in its lower two thirds; room all the way along its
 * widest swing (`vineClear` under the feet and round you, and above the
 * water); no chain longer than `vineChain`; `from` and `to` places you can
 * stand. And fair, by the real controller: walking off the bank never catches
 * it, a walking jump and a running one both do, and from either, never
 * touching the stick, every swing has `vineWindow` s in which letting go
 * lands you across (or on the next vine, and so on down the chain, where
 * letting go the moment you catch on must not reach the next); whenever
 * you let go, however hard you pumped, and if you miss it altogether, you
 * (a vine with `pump: true` is the other way about: a plain swing must not
 * get you across, and leaning on the stick must, within `vinePump` swings)
 * come down in the water or on your feet no more than `safeDrop` below.
 * Returns { errors, stats: { vines, chains, longest, window: the shortest, s } }.
 */
export function validateVines(level, P, { first = false } = {}) {
  try { return judge(level, P, first); } catch (e) { if (e === STOP) return STOP.got; throw e; }
}

// (validateVines with `first`: the first error ends it)
const STOP = { got: null };
function judge(level, P, first) {
  const errors = [], D = P.design, V = P.vine, list = level.vines || [], ids = new Set();
  const stats = { vines: list.length, chains: 0, longest: 0, window: Infinity };
  const err = (m) => { errors.push(m); if (first) { STOP.got = { errors, stats }; throw STOP; } };
  if (!list.length) return { errors, stats };
  const probe = sims(level, P).probe;
  const stand = (q) => { probe.teleport(q.x, q.y + 0.3, q.z, 0); return probe.grounded ? probe.pos.y : -Infinity; };
  for (const v of list) {
    const what = `vine ${v.id}`;
    if (v.id == null || ids.has(v.id)) err(`${what}: every vine needs an id of its own`);
    ids.add(v.id);
    if (Math.abs(Math.hypot(v.dx, v.dz) - 1) > 1e-6) err(`${what}: (dx, dz) should be a unit vector`);
    if (!(v.len >= D.vine[0] && v.len <= D.vine[1])) err(`${what}: ${v.len} m long (${D.vine[0]} to ${D.vine[1]})`);
    if (!(v.grip >= v.len / 3 && v.grip <= v.len - 0.2)) err(`${what}: its knot is ${v.grip} m down a vine of ${v.len} (in the lower two thirds, 0.2 m or more from the end)`);
    if (v.next != null && !list.some((k) => k.id === v.next)) err(`${what}: no vine "${v.next}" to catch from it`);
    if (v.next != null && v.to) err(`${what}: it leads to another vine, so it has no far side of its own (to)`);
    if (v.next == null && !v.to) err(`${what}: it needs the place it takes you (to)`);
    if (v.pump && v.next != null) err(`${what}: a vine you have to pump leads to the far side, not to another vine`);
    for (const [k, q] of [['from', v.from], ['to', v.to]]) {
      if (q && Math.abs(stand(q) - q.y) > 0.15) err(`${what}: its "${k}" isn't a place you can stand`);
    }
    if (v.to && v.from && (v.to.x - v.from.x) * v.dx + (v.to.z - v.from.z) * v.dz <= 0) err(`${what}: (dx, dz) should point from its near side to its far one`);
    // room along the widest swing
    const f = {};
    for (let a = -V.max; a <= V.max + 1e-6; a += V.max / 16) {
      vineFeet(v, a, P, f);
      const g = level.groundAt(f.x, f.z), low = Math.max(Number.isFinite(g) ? g + D.vineClear : -Infinity, (level.waterY ?? -Infinity) + 0.3);
      if (f.y < low) { err(`${what}: ${(a * 57.3).toFixed(0)}° out, your feet are ${(low - f.y).toFixed(2)} m too low over what is under it`); break; }
      if (overlaps(level, f, P.radius + D.vineClear, P.height + 0.3)) { err(`${what}: something is in the way of the swing ${(a * 57.3).toFixed(0)}° out`); break; }
    }
  }
  const chains = vineChains(level), bare = { ...level, vines: [] };
  if (chains.reduce((n, c) => n + c.length, 0) !== list.length) err('the vines lead round in a ring: a chain needs a first vine, one that nothing leads to');
  stats.chains = chains.filter((c) => c.length > 1).length;
  for (const chain of chains) {
    stats.longest = Math.max(stats.longest, chain.length);
    if (chain.length > D.vineChain) err(`vine ${chain[0].id}: a chain of ${chain.length} (at most ${D.vineChain} in a row)`);
  }
  if (errors.length) return { errors, stats };
  /** Hanging on v from an arrival: a window in every swing, and no bad moment to let go; then at its hardest pumped. Returns the first swing's catches. */
  const fair = (v, at, how) => {
    // (a chain is swung along: letting go the moment you catch on mustn't carry you to the next vine)
    if (v.next != null && vineLands(v, at.dir, vineFlight(level, P, v, at.a, at.w, at.dir))) err(`vine ${v.id}, ${how}: letting go the moment you catch it reaches vine ${v.next} (hang them further apart: a chain should need the swing)`);
    if (v.pump) {
      // a vine you have to pump: left alone it never gets you across; leaning on the stick does, within a few swings, and from then on in every one
      const idle = vineWindows(level, P, v, at.a, at.w, at.dir, 3), hard = vineWindows(level, P, v, at.a, at.w, at.dir, D.vinePump + 2, true);
      const ok = hard.windows.findIndex((s) => s >= D.vineWindow - 1e-6), after = ok < 0 ? [] : hard.windows.slice(ok);
      if (Math.max(...idle.windows) > 0) err(`vine ${v.id}, ${how}: it is meant to be pumped, but never touching the stick gets you across (move its far side further off)`);
      if (ok < 0 || ok >= D.vinePump) err(`vine ${v.id}, ${how}: leaning on the stick all the time, the moment to let go lasts ${hard.windows.map((s) => s.toFixed(2)).join(', ')} s swing by swing (at least ${D.vineWindow} within ${D.vinePump} swings)`);
      else if (Math.min(...after) < D.vineWindow - 1e-6) err(`vine ${v.id}, ${how}: once pumped far enough, a later swing has only ${Math.min(...after).toFixed(2)} s to let go in (at least ${D.vineWindow} in each)`);
      else { stats.window = Math.min(stats.window, ...after); stats.pumps = Math.max(stats.pumps || 0, ok + 1); }
      const bad = idle.unsafe || hard.unsafe;
      if (bad) err(`vine ${v.id}, ${how}: letting go ${(bad.a * 57.3).toFixed(0)}° out ends badly (${bad.res.lost ? 'never comes down' : `a drop of ${bad.res.drop?.toFixed(1)} m`})`);
      return [];
    }
    const W = vineWindows(level, P, v, at.a, at.w, at.dir, 3, false, first ? D.vineWindow : null), least = Math.min(...W.windows);
    stats.window = Math.min(stats.window, least);
    if (!(least >= D.vineWindow - 1e-6)) err(`vine ${v.id}, ${how}: never touching the stick, the moment to let go lasts ${W.windows.map((s) => s.toFixed(2)).join(', ')} s in its first swings (at least ${D.vineWindow} in each)`);
    if (W.unsafe) err(`vine ${v.id}, ${how}: letting go ${(W.unsafe.a * 57.3).toFixed(0)}° out ends badly (${W.unsafe.res.lost ? 'never comes down' : `a drop of ${W.unsafe.res.drop?.toFixed(1)} m`})`);
    return W.arrive;
  };
  for (const chain of chains) {
    const v0 = chain[0];
    if (!v0.from) { err(`vine ${v0.id}: it needs the place you jump from (from)`); continue; }
    for (const v of chain.slice(1)) if (v.from) err(`vine ${v.id}: it is caught from another vine, so it has no near side of its own (from)`);
    // out of reach from the bank
    const reach = () => {
      for (const run of [false, true]) {
        if (vineApproach(level, P, v0, { run, jump: false }).caught) err(`vine ${v0.id}: ${run ? 'running' : 'walking'} off the bank catches it (it should hang out of reach: you jump to it)`);
        // a miss: the same jump with no vine there
        const miss = vineApproach(bare, P, v0, { run });
        if (!harmless(P, miss)) err(`vine ${v0.id}: a ${run ? 'running' : 'walking'} jump that misses it ends badly (${miss.lost ? 'never comes down' : `a drop of ${miss.drop?.toFixed(1)} m`})`);
      }
    };
    // the jump, walking or running; and with no more than the least speed a vine gives (returns the first swing's catches)
    const jump = (run) => {
      const how = run ? 'a running jump' : 'a walking jump', got = vineApproach(level, P, v0, { run });
      if (got.caught !== v0) { err(`vine ${v0.id}: ${how} from its near side doesn't catch it`); return []; }
      return fair(v0, got, how);
    };
    // …and each vine after it, from the first, the middle and the last moment that reaches it
    const along = (arrivals) => {
      for (const v of chain.slice(1)) {
        if (!arrivals.length) break;
        const picks = [...new Set([arrivals[0], arrivals[arrivals.length >> 1], arrivals[arrivals.length - 1]])], got = [];
        // (looking for the first error, the late catch first: it is the one that fails most)
        for (const i of first ? picks.map((_, i) => picks.length - 1 - i) : picks.keys()) got[i] = fair(v, picks[i], `caught from the vine before (${['early', 'in the middle', 'late'][i]})`);
        arrivals = got[picks.length >> 1] || [];
      }
    };
    // (looking for the first error, the checks that fail most come first; the answer, yes or no, is the same)
    if (first) { along(jump(false)); jump(true); reach(); }
    else { reach(); const arrivals = jump(false); jump(true); along(arrivals); }
    // pumped as hard as it goes: wherever you let go, you come down safely
    for (const v of chain) {
      const W = vineWindows(level, P, v, 0, Math.sqrt(2 * (V.gravity / v.grip) * (1 - Math.cos(V.max))), 1, 2, true, first ? 0 : null);
      if (W.unsafe) err(`vine ${v.id}, pumped as high as it goes: letting go ${(W.unsafe.a * 57.3).toFixed(0)}° out ends badly (${W.unsafe.res.lost ? 'never comes down' : `a drop of ${W.unsafe.res.drop?.toFixed(1)} m`})`);
    }
  }
  if (!Number.isFinite(stats.window)) stats.window = 0;
  return { errors, stats };
}
