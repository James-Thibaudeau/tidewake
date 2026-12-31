// Swimming up a waterfall. A level lists its falls you can swim up, and
// nothing more (the Falls plan's first: plans/falls.js):
//   level.swims  [{ id, x, z, y0, y1, rot, w, top, way }]
// (x, z) is the foot of the rock face under the middle of the fall, and the
// water comes down it facing `rot` (out from the rock: (sin rot, cos rot)),
// `w` wide, from its lip at y1 to y0 where you stand at its foot; `top`
// { x, y, z } is where you stand once you are over the lip; `way` [[x, z]] is
// the way along the bank to its foot. The look (swim-art.js) also reads `back`,
// how far in on the ledge its water comes from (m from the foot of the face),
// and `rib`, the stones [{ x, z, r, top }] of the rock beside it.
//
// Walk into it with the stick pointing at it and you are swimming. Up on the
// stick swims, a stroke at a time; let go and the water carries you down,
// gently, and sets you on your feet; down dives; left and right cross it. Jump
// leaps, as a salmon does, and then you need a moment before the next. Every
// few seconds a surge of white water comes over the lip and runs down the
// fall: met swimming, it carries you back a little way; met in a leap, you go
// through it. Holding up always gets there in the end, and nothing here hurts.
//
// While you swim the controller rests: `Swims.update` carries it in the
// controller's place, as a ladder does (ladders.js), and leaves ctl.swim for
// the camera and the pose (explorer-swim.js) to read:
//   ctl.swim  { l (the fall), y (feet, over the sea), u (across it, m to your right), v (m/s up),
//               mode: 'take' | 'on' | 'over', leap (s left of one), knock (s left of a surge's), gait (strokes), yaw }
// Pure JS (no three.js, no DOM), so the game (ashore.js) and the test climber
// play by the same rules; the tuning is ASHORE.swim, the limits ASHORE.design.
import { overlaps } from './collide.js';
import { CharacterController } from './controller.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (u) => u * u * (3 - 2 * u);

/** A fall's own directions: out from the rock (nx, nz), to the right of somebody swimming up it (rx, rz), and the way they face (yaw). */
export function swimFrame(l, out = {}) {
  const s = Math.sin(l.rot), c = Math.cos(l.rot);
  out.nx = s; out.nz = c; out.rx = c; out.rz = -s; out.yaw = wrap(l.rot + Math.PI);
  return out;
}

/** Where a swimmer's feet are at height `y` in fall l, `u` m across it: fills `out` { x, y, z }. */
export function swimAt(l, y, u, P, out = {}) {
  const s = Math.sin(l.rot), c = Math.cos(l.rot);
  out.x = l.x + s * P.swim.hold + c * u; out.y = y; out.z = l.z + c * P.swim.hold - s * u;
  return out;
}

/** How high the surge in fall l is `t` s into the level's clock (above the lip before it comes over, below the foot once it has gone by). */
export function surgeAt(l, t, P) {
  const S = P.swim.surge;
  return l.y1 + S.from - S.speed * (((t % S.every) + S.every) % S.every);
}

export class Swims {
  /**
   * @param level  a level (its `swims`, if it has any)
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.list = level.swims || [];
    this.P = P;
    this.t = 0;      // the clock the surges run by
    this.rest = 0;   // s before the water can be taken to again
    this.ev = { held: true, took: false, stroke: false, leapt: false, surged: false, out: false, jumped: false, landed: 0, splashed: false, tag: null };
    this._f = {};
    this._g = {};
  }

  /** Not swimming: does `ctl` take to the water now? On the ground at a fall's foot with the stick pointing at it, or in the air going into it. */
  take(ctl, input) {
    const P = this.P.swim, p = ctl.pos, v = ctl.vel, wx = input.wishX || 0, wz = input.wishZ || 0, wl = Math.hypot(wx, wz);
    for (const l of this.list) {
      const f = swimFrame(l, this._f), dx = p.x - l.x, dz = p.z - l.z, out = dx * f.nx + dz * f.nz, u = dx * f.rx + dz * f.rz;
      if (out < 0 || out > P.hold + P.reach || Math.abs(u) > l.w / 2 - 0.1 || p.y < l.y0 - 0.5 || p.y > l.y1 - 0.6) continue;
      const toward = wl > 0.3 ? -(wx * f.nx + wz * f.nz) / wl : 0;
      if (ctl.grounded ? p.y > l.y0 + 0.5 || toward < P.cone : !(toward > 0.5 || -(v.x * f.nx + v.z * f.nz) > 0.5)) continue;
      // (the stick as it was when you walked in goes on meaning "up" until you move it, as on a ladder)
      const sx = input.stickX || 0, sy = input.stickY || 0, lead = toward > 0.5 && Math.hypot(sx, sy) > 0.3 ? { x: sx, y: sy } : null, m = l.w / 2 - P.edge;
      ctl.swim = { l, y: Math.max(l.y0, p.y), u: Math.max(-m, Math.min(m, u)), v: 0, mode: 'take', leap: 0, tired: 0, knock: 0, gait: 0, yaw: f.yaw, t: 0, dur: P.take, lead, from: { x: p.x, y: p.y, z: p.z, yaw: ctl.yaw } };
      ctl.vel.x = ctl.vel.y = ctl.vel.z = 0;
      ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
      return ctl.swim;
    }
    return null;
  }

  /**
   * Once a frame, before the controller; input as for Ladders.update. Returns null if `ctl` isn't swimming (step the
   * controller as usual), or this frame's events in the controller's shape, plus { took, stroke, leapt, surged, out }.
   */
  update(dt, ctl, input = {}) {
    this.t += dt;
    if (this.rest > 0) this.rest -= dt;
    if (!this.list.length) return null;
    const ev = this.ev, P = this.P.swim;
    ev.took = ev.stroke = ev.leapt = ev.surged = ev.out = ev.jumped = false; ev.landed = 0; ev.tag = 'water';
    let H = ctl.swim;
    if (H && ctl.reel > 0) { ctl.swim = H = null; }
    if (!H) {
      if (ctl.reel > 0 || this.rest > 0 || !(H = this.take(ctl, input))) return null;
      ev.took = true;
    }
    const l = H.l, f = swimFrame(l, this._f);
    let at, yaw = f.yaw;
    if (H.mode !== 'on') {
      // easing: into the water (take), or over its lip onto the ledge (over)
      H.t += dt;
      const q = Math.min(1, H.t / H.dur), k = smooth(q), over = H.mode === 'over', to = over ? l.top : swimAt(l, H.y, H.u, this.P, this._g), a = H.from;
      at = { x: a.x + (to.x - a.x) * k, y: a.y + (to.y - a.y) * k + (over ? 0.35 * Math.sin(Math.PI * q) : 0), z: a.z + (to.z - a.z) * k };
      yaw = a.yaw + wrap(f.yaw - a.yaw) * k;
      if (q >= 1) {
        if (over) { this.place(ctl, at, f.yaw, 0); ctl.swim = null; ctl.snapDown(0.5); ev.tag = ctl.groundTag; return ev; }
        H.mode = 'on';
      }
      this.place(ctl, at, yaw, 0);
      return ev;
    }
    let up = input.stickY || 0, side = input.stickX || 0;
    if (H.lead) {
      const m = Math.hypot(side, up), d = m > 0.25 ? (side * H.lead.x + up * H.lead.y) / (m * Math.hypot(H.lead.x, H.lead.y)) : -1;
      if (d > 0.5) { up = m; side = 0; } else H.lead = null;
    }
    // a leap
    H.tired = Math.max(0, H.tired - dt); H.leap = Math.max(0, H.leap - dt); H.knock = Math.max(0, H.knock - dt);
    if (input.jumpPressed && H.tired <= 0 && H.knock <= 0) { H.leap = P.leapFor; H.tired = P.leapFor + P.tired; ev.leapt = true; }
    // a surge going by (the one point it is at this frame and the last: your chest is where it takes you)
    const now = surgeAt(l, this.t, this.P), was = surgeAt(l, this.t - dt, this.P), chest = H.y + 1;
    if (was > chest && now <= chest && was - now < 2 && H.leap <= 0) { H.knock = P.surge.for; ev.surged = true; }
    // strokes: a push and a glide
    const n0 = Math.floor(H.gait);
    if (H.leap > 0) H.gait += dt * 0.5; else if (up > 0.3 && !H.knock) H.gait += (dt / P.stroke) * Math.min(1, up);
    ev.stroke = Math.floor(H.gait) !== n0;
    const beat = 1 + P.beat * Math.cos(2 * Math.PI * (H.gait % 1));
    const want = H.knock > 0 ? -P.surge.push : H.leap > 0 ? P.leap * Math.sqrt(H.leap / P.leapFor) : up > 0.3 ? P.up * Math.min(1, up) * beat : up < -0.3 ? -P.dive : -P.sink;
    H.v = H.leap > 0 ? want : H.v + (want - H.v) * (1 - Math.exp(-P.ease * dt));
    H.y += H.v * dt;
    const m = l.w / 2 - P.edge;
    H.u = Math.max(-m, Math.min(m, H.u + (Math.abs(side) > 0.3 ? side : 0) * P.side * dt));
    if (H.y >= l.y1 - P.lip) {
      // the lip: over it, onto the ledge
      H.mode = 'over'; H.t = 0; H.dur = P.over; H.v = 0; H.knock = 0;
      H.from = { ...swimAt(l, H.y, H.u, this.P), yaw: f.yaw };
      ev.out = true;
      at = H.from;
    } else if (H.y <= l.y0 && H.v < 0 && up <= 0.3) {
      // the foot: on your feet
      this.place(ctl, swimAt(l, l.y0, H.u, this.P, this._g), f.yaw, 0);
      ctl.swim = null; this.rest = P.rest;
      ctl.snapDown(0.6);
      ev.tag = ctl.groundTag;
      return ev;
    } else {
      H.y = Math.max(l.y0, H.y);
      at = swimAt(l, H.y, H.u, this.P, this._g);
    }
    this.place(ctl, at, yaw, H.v);
    return ev;
  }

  /** Put the controller at `at`, facing `yaw`, going up at `vy`: held, not falling. */
  place(ctl, at, yaw, vy) {
    const p = ctl.pos;
    ctl.prev.x = p.x = at.x; ctl.prev.y = p.y = at.y; ctl.prev.z = p.z = at.z;
    ctl.prevYaw = ctl.yaw = yaw;
    ctl.vel.x = 0; ctl.vel.y = vy; ctl.vel.z = 0;
    ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
  }
}

/**
 * Hold a level's swims to their limits (P.design), by the real controller:
 * no taller than `swim` nor shorter than `swimMin`; its foot a place to stand,
 * got to along `way` without a splash; nothing in the swimmer's way, all the
 * way across; a place to stand over the lip; with the stick held up, over the
 * lip within `swimFor` s whenever you start; and let go anywhere, on your feet
 * at its foot. Returns { errors, stats: { swims, tallest, slowest } }.
 */
export function validateSwims(level, P) {
  const errors = [], D = P.design, stats = { swims: 0, tallest: 0, slowest: 0 }, ctl = new CharacterController(level, P);
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  for (const l of level.swims || []) {
    const what = `swim ${l.id}`, tall = l.y1 - l.y0, f = swimFrame(l), foot = swimAt(l, l.y0, 0, P);
    stats.swims++; stats.tallest = Math.max(stats.tallest, tall);
    if (!(tall <= D.swim + 1e-6 && tall >= D.swimMin - 1e-6)) errors.push(`${what}: ${tall.toFixed(1)} m tall (${D.swimMin} to ${D.swim})`);
    for (const d of [0, 0.5]) if (Math.abs(stand(foot.x + f.nx * d, l.y0, foot.z + f.nz * d) - l.y0) > 0.45) { errors.push(`${what}: nowhere to stand at its foot`); break; }
    if (Math.abs(stand(l.top.x, l.top.y, l.top.z) - l.top.y) > 0.15 || Math.abs(l.top.y - l.y1) > 0.3) errors.push(`${what}: nowhere to stand over its lip`);
    const m = l.w / 2 - P.swim.edge;
    for (let y = l.y0 + 0.3; y < l.y1; y += 0.4) if ([-m, 0, m].some((u) => overlaps(level, swimAt(l, y, u, P), P.radius - 0.02, P.height))) { errors.push(`${what}: something is in the swimmer's way ${(y - l.y0).toFixed(1)} m up`); break; }
    if (errors.length) continue;
    // along the bank to it
    if (l.way?.length) {
      ctl.teleport(l.way[0][0], level.groundAt(...l.way[0], l.y0 + 1) + 0.05, l.way[0][1], 0);
      let k = 1, wet = false, t = 0;
      for (; k < l.way.length && t < 20 && !wet; t += 1 / 60) {
        const dx = l.way[k][0] - ctl.pos.x, dz = l.way[k][1] - ctl.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.25) { k++; continue; }
        wet = ctl.update(1 / 60, { wishX: dx / d, wishZ: dz / d }).splashed;
      }
      if (wet || k < l.way.length) { errors.push(`${what}: the bank to its foot ${wet ? 'is under deep water' : 'is blocked'}`); continue; }
    }
    // up it, setting off at every point of a surge's round
    for (let n = 0; n < 6; n++) {
      const S = new Swims(level, P); S.t = (n / 6) * P.swim.surge.every;
      ctl.teleport(foot.x + f.nx * 0.3, l.y0 + 0.05, foot.z + f.nz * 0.3, f.yaw);
      let t = 0;
      for (; t < 30 && (t < 0.1 || !ctl.grounded || ctl.pos.y < l.y1 - 0.5); t += 1 / 60) { const input = { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1 }; if (!S.update(1 / 60, ctl, input)) ctl.update(1 / 60, input); }
      stats.slowest = Math.max(stats.slowest, t);
      if (t > D.swimFor) { errors.push(`${what}: not over its lip in ${D.swimFor} s with the stick held up`); break; }
    }
    // let go halfway and at either side: down on your feet at its foot, dry enough to stand
    for (const u of [-m, 0, m]) {
      const S = new Swims(level, P);
      ctl.teleport(foot.x + f.nx * 0.2, l.y0 + 0.05, foot.z + f.nz * 0.2, f.yaw);
      let wet = false;
      for (let t = 0; t < 14; t += 1 / 60) {
        const input = t < 1.6 ? { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1 } : {};
        if (ctl.swim?.mode === 'on') ctl.swim.u = u;
        if (!S.update(1 / 60, ctl, input)) wet = wet || ctl.update(1 / 60, input).splashed;
      }
      if (wet || !ctl.grounded || ctl.swim) { errors.push(`${what}: letting go ${u ? 'at its side ' : ''}doesn't set you on your feet`); break; }
    }
  }
  return { errors, stats };
}
