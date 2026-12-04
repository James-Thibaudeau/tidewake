// Ladders: a way straight up a wall. Any level can have them, and a
// hand-built level only has to list them:
//   level.ladders  [{ id, x, z, y0, y1, rot, w, kind, top }]
// The foot is at (x, y0, z), on the wall's face; the ladder faces `rot` (out
// from the wall: (sin rot, cos rot)); its head is at y1; `top` { x, y, z } is
// the place you step onto at the head (by default 0.7 m in from it); `w` is
// its width; `kind` is 'wood', 'rope' or 'iron' (the look and the sound:
// ladder-art.js; `frost: true` is a cold island's iron).
//
// Walk into the foot with the stick pointing at it and you take hold; a jump
// or a fall into a ladder catches it. Up on the stick climbs, down slides,
// letting go of the stick hangs still, and jump kicks you off backwards (with
// the stick to one side, sideways: to a ladder beside this one). At the head
// you climb over onto the ledge by yourself; from the ledge the game offers
// to climb down (headAt, mount). Walking to the edge never takes hold.
//
// While you hold on, the controller rests: `Ladders.update` carries it along
// the ladder's line, as an ice slide carries it down its path (slide.js), and
// leaves ctl.ladder for the camera and the explorer's pose to read:
//   ctl.ladder  { l, h, v, mode, sliding, yaw }   h: feet above the foot (m);
//               v: m/s up; mode: 'take' | 'mount' | 'on' | 'over'
// The usual physics takes over the moment you let go. Nothing here hurts:
// the worst a ladder does is set you down. Pure JS (no three.js, no DOM), so
// the game (ashore.js) and the test climber (tools/check.mjs) play by the
// same rules; the tuning is ASHORE.ladder and the limits ASHORE.design.
import { overlaps } from './collide.js';
import { CharacterController } from './controller.js';

export const LADDER_KINDS = ['wood', 'rope', 'iron'];
// How far a ladder's rungs stand off the wall (m): where it is drawn (ladder-art.js), and where hands and feet go (explorer-ladder.js).
export const LADDER_STAND = 0.1;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (u) => u * u * (3 - 2 * u);

/**
 * A ladder's own directions: out from the wall (nx, nz), to the right of
 * someone climbing it (rx, rz), and the way a climber faces (yaw).
 */
export function ladderFrame(l, out = {}) {
  const s = Math.sin(l.rot), c = Math.cos(l.rot);
  out.nx = s; out.nz = c; out.rx = c; out.rz = -s; out.yaw = wrap(l.rot + Math.PI);
  return out;
}

/** Where a climber's feet are `h` m up ladder l: fills `out` { x, y, z }. */
export function ladderGrip(l, h, P, out = {}) {
  out.x = l.x + Math.sin(l.rot) * P.ladder.hold; out.y = l.y0 + h; out.z = l.z + Math.cos(l.rot) * P.ladder.hold;
  return out;
}

/** The place you step onto at a ladder's head. */
export function ladderTop(l) {
  return l.top || { x: l.x - Math.sin(l.rot) * 0.7, y: l.y1, z: l.z - Math.cos(l.rot) * 0.7 };
}

/**
 * Two ladders side by side on one wall, near enough that a jump with the
 * stick to one side reaches from one to the other (design.ladderPair between
 * their rails)? Returns the gap between them (m), or -1 if they aren't a pair.
 */
export function ladderPair(a, b, P) {
  if (a === b || Math.abs(wrap(a.rot - b.rot)) > 0.2 || Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 1.5) return -1;
  const f = ladderFrame(a), dx = b.x - a.x, dz = b.z - a.z;
  if (Math.abs(dx * f.nx + dz * f.nz) > 0.4) return -1;
  const gap = Math.abs(dx * f.rx + dz * f.rz) - (a.w + b.w) / 2;
  return gap <= P.design.ladderPair ? gap : -1;
}

export class Ladders {
  /**
   * @param level  a level (its `ladders`, if it has any)
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.list = level.ladders || [];
    this.P = P;
    this.last = null;    // the ladder last let go of…
    this.rest = 0;       // …which can't be taken again for this long (s)
    this.jumped = null;  // the ladder jumped from, while still in the air: the one beside it (ladderPair) catches you whichever way you go
    this.ev = { held: true, took: false, jumped: false, landed: 0, splashed: false, tag: null, rung: false, sliding: false, kind: null };
    this._f = {};
    this._g = {};
  }

  /** The ladder whose head `ctl` stands at, for the prompt to climb down; or null. */
  headAt(ctl) {
    if (!ctl.grounded || ctl.ladder || ctl.reel > 0) return null;
    const p = ctl.pos, P = this.P.ladder;
    for (const l of this.list) {
      if (Math.abs(p.y - l.y1) > 0.5) continue;
      const f = ladderFrame(l, this._f), dx = p.x - l.x, dz = p.z - l.z, out = dx * f.nx + dz * f.nz;
      if (out < 0.35 && out > -P.head && Math.abs(dx * f.rx + dz * f.rz) < l.w / 2 + 0.5) return l;
    }
    return null;
  }

  /** From the ledge at its head, onto ladder l (the prompt's action): turn round and step down onto it. */
  mount(ctl, l) {
    if (ctl.ladder) return;
    this.hold(ctl, l, l.y1 - l.y0 - this.P.ladder.mount, 'mount', this.P.ladder.over);
  }

  /** Take hold of ladder l with the feet `h` m up it, easing there over `dur` s. */
  hold(ctl, l, h, mode, dur, lead = null) {
    const p = ctl.pos;
    ctl.ladder = { l, h, v: 0, mode, sliding: false, yaw: ladderFrame(l, this._f).yaw, t: 0, dur, lead, from: { x: p.x, y: p.y, z: p.z, yaw: ctl.yaw } };
    ctl.vel.x = ctl.vel.y = ctl.vel.z = 0;
    ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = null;
    this.jumped = null;
    return ctl.ladder;
  }

  /** Let go: the controller's own physics from here. */
  letGo(ctl, rest = this.P.ladder.rest) {
    this.last = ctl.ladder?.l || null; this.rest = rest;
    ctl.ladder = null;
  }

  /**
   * Not holding on: does `ctl` take hold now? From the ground, at a foot,
   * with the stick pointing at the ladder; in the air, anywhere up one, going
   * into it. Returns the hold, or null.
   */
  take(ctl, input) {
    const P = this.P.ladder, p = ctl.pos, v = ctl.vel;
    const wx = input.wishX || 0, wz = input.wishZ || 0, wl = Math.hypot(wx, wz);
    for (const l of this.list) {
      if (l === this.last && this.rest > 0) continue;
      const f = ladderFrame(l, this._f), dx = p.x - l.x, dz = p.z - l.z;
      const out = dx * f.nx + dz * f.nz, side = Math.abs(dx * f.rx + dz * f.rz);
      // how squarely the stick points at it (1: straight at it)
      const toward = wl > 0.3 ? -(wx * f.nx + wz * f.nz) / wl : 0;
      // (the stick as it was when you took hold goes on meaning "up" until you move it: update)
      const sx = input.stickX || 0, sy = input.stickY || 0, lead = toward > 0.5 && Math.hypot(sx, sy) > 0.3 ? { x: sx, y: sy } : null;
      if (ctl.grounded) {
        if (Math.abs(p.y - l.y0) > 0.4 || out < 0 || out > P.hold + P.reach || side > l.w / 2 + 0.15 || toward < P.cone) continue;
        return this.hold(ctl, l, 0, 'take', P.take, lead);
      }
      const h = p.y - l.y0;
      if (h < -0.2 || h > l.y1 - l.y0 - 0.05 || out < -0.2 || out > P.hold + P.catch || side > l.w / 2 + P.catch) continue;
      const into = -(v.x * f.nx + v.z * f.nz);
      if (!(into > 0.5 || toward > 0.5 || (this.jumped && ladderPair(this.jumped, l, this.P) >= 0))) continue;
      return this.hold(ctl, l, Math.max(0, h), 'take', P.take, lead);
    }
    return null;
  }

  /**
   * Once a frame, before the controller. input: the controller's, plus
   * { stickX, stickY }, the stick as it is held (up is up, whichever way the
   * camera looks). Returns null if `ctl` isn't on a ladder (step the
   * controller as usual), or this frame's events in the controller's shape,
   * { jumped, landed, splashed, tag }, plus { took, rung, sliding, kind }.
   */
  update(dt, ctl, input = {}) {
    if (this.rest > 0) this.rest -= dt;
    if (ctl.grounded) this.jumped = null;
    if (!this.list.length) return null;
    let H = ctl.ladder;
    // knocked off (a bump): the bump runs its course
    if (H && ctl.reel > 0) { this.letGo(ctl); H = null; }
    const ev = this.ev;
    ev.took = ev.jumped = ev.rung = ev.sliding = false; ev.landed = 0; ev.tag = ctl.groundTag;
    if (!H) {
      if (ctl.reel > 0 || !(H = this.take(ctl, input))) return null;
      ev.took = true;
    }
    const l = H.l, P = this.P.ladder, f = ladderFrame(l, this._f), top = l.y1 - l.y0, p = ctl.pos;
    ev.kind = l.kind;
    let yaw = f.yaw, at = null;
    if (H.mode !== 'on') {
      // easing: onto the ladder (take, mount), or over its head onto the ledge (over)
      H.t += dt;
      const u = Math.min(1, H.t / H.dur), k = smooth(u), over = H.mode === 'over';
      const to = over ? ladderTop(l) : ladderGrip(l, H.h, this.P, this._g), a = H.from;
      at = { x: a.x + (to.x - a.x) * k, y: a.y + (to.y - a.y) * k + (over ? 0.1 * Math.sin(Math.PI * u) : 0), z: a.z + (to.z - a.z) * k };
      yaw = a.yaw + wrap(f.yaw - a.yaw) * k;
      if (u >= 1) {
        if (over) { this.place(ctl, at, f.yaw, 0); this.letGo(ctl, 0); ctl.snapDown(0.5); ev.tag = ctl.groundTag; return ev; }
        H.mode = 'on';
      }
    } else {
      let up = input.stickY || 0, side = input.stickX || 0;
      if (H.lead) {
        // still pushing the way you walked up to it: that is "up", until the stick moves or is let go
        const m = Math.hypot(side, up), d = m > 0.25 ? (side * H.lead.x + up * H.lead.y) / (m * Math.hypot(H.lead.x, H.lead.y)) : -1;
        if (d > 0.5) { up = m; side = 0; } else H.lead = null;
      }
      if (input.jumpPressed) {
        // kicked off: straight back, or with the stick to one side, that way (to a ladder beside this one)
        const s = Math.abs(side) > 0.5 ? Math.sign(side) : 0, back = s ? P.kick * 0.2 : P.kick;
        ctl.vel.x = f.nx * back + f.rx * s * P.side; ctl.vel.z = f.nz * back + f.rz * s * P.side; ctl.vel.y = P.hop;
        ctl.grounded = false; ctl.groundOn = null; ctl.coyote = 0; ctl.buffer = 0; ctl.jump = 'held';
        this.jumped = l;
        this.letGo(ctl);
        ev.jumped = true;
        return ev;
      }
      const was = H.h;
      if (up > 0.3) { H.v = P.up * Math.min(1, up); H.sliding = false; }
      else if (up < -0.3) { H.v = Math.max(-P.slide, Math.min(H.v, 0) - P.drop * dt); H.sliding = true; }
      else { H.v = H.v < 0 ? Math.min(0, H.v + P.brake * dt) : 0; if (!H.v) H.sliding = false; }
      H.h += H.v * dt;
      ev.rung = H.v > 0 && Math.floor(H.h / (2 * P.rung)) !== Math.floor(was / (2 * P.rung));
      ev.sliding = H.sliding && H.v < -1;
      if (H.h >= top) {
        // the head: over onto the ledge
        H.h = top; H.v = 0; H.mode = 'over'; H.t = 0; H.dur = P.over;
        H.from = { ...ladderGrip(l, top, this.P), yaw: f.yaw };
      } else if ((H.h <= 0 && H.v < 0) || (was < 0.1 && H.h < 0.1 && Math.abs(side) > 0.5 && Math.abs(up) <= 0.3)) {
        // the foot: on your feet (down the stick, the end of a slide, or stepping aside)
        const fell = -H.v;
        this.place(ctl, ladderGrip(l, 0, this.P, this._g), f.yaw, 0);
        this.letGo(ctl);
        ctl.snapDown(0.4);
        ev.landed = fell > 1 ? fell : 0; ev.tag = ctl.groundTag;
        return ev;
      }
      at = ladderGrip(l, H.h, this.P, this._g);
    }
    this.place(ctl, at, yaw, H.mode === 'on' ? H.v : 0);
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
 * Hold a level's ladders to their limits (P.design): none taller than
 * `ladder` nor shorter than `ladderMin`; its foot on ground you can stand
 * on; nothing in the climber's way from the foot to the head, nor over the
 * step onto the ledge; a flat place `ladderHead` deep at the head, and `top`
 * on it. Returns { errors, stats: { ladders, tallest, pairs } }.
 */
export function validateLadders(level, P) {
  const errors = [], D = P.design, list = level.ladders || [], ids = new Set();
  const stats = { ladders: list.length, tallest: 0, pairs: 0 };
  const ctl = new CharacterController(level, P);
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  for (const l of list) {
    const what = `ladder ${l.id}`, H = l.y1 - l.y0, f = ladderFrame(l);
    if (l.id == null || ids.has(l.id)) errors.push(`${what}: every ladder needs an id of its own`);
    ids.add(l.id);
    if (!LADDER_KINDS.includes(l.kind)) errors.push(`${what}: kind "${l.kind}" (${LADDER_KINDS.join(', ')})`);
    if (!(l.w >= 0.5 && l.w <= 1.2)) errors.push(`${what}: ${l.w} m wide (0.5 to 1.2)`);
    if (!(H <= D.ladder + 1e-6)) errors.push(`${what}: ${H.toFixed(1)} m tall (at most ${D.ladder}: two ladders and a ledge to rest on climb a taller wall)`);
    if (!(H >= D.ladderMin - 1e-6)) errors.push(`${what}: ${H.toFixed(1)} m tall (at least ${D.ladderMin})`);
    stats.tallest = Math.max(stats.tallest, H);
    // the foot
    const g = ladderGrip(l, 0, P), fy = stand(g.x, l.y0, g.z);
    if (Math.abs(fy - l.y0) > 0.15) errors.push(`${what}: its foot isn't on ground you can stand on (${Number.isFinite(fy) ? `the ground there is at ${fy.toFixed(2)} m, the foot at ${l.y0.toFixed(2)}` : 'nothing under it'})`);
    // the way up, and standing room as you come over the head
    for (let h = 0.06; h <= H + 1e-6; h += 0.2) {
      if (!overlaps(level, ladderGrip(l, Math.min(h, H), P), P.radius, P.height)) continue;
      errors.push(`${what}: something is in the climber's way ${h.toFixed(1)} m up`);
      break;
    }
    // the head: a flat place, deep enough to stand well clear of the edge
    const t = ladderTop(l);
    for (let d = P.radius + 0.05; d <= D.ladderHead + 1e-6; d += 0.29) {
      const y = stand(l.x - f.nx * d, l.y1, l.z - f.nz * d);
      if (Math.abs(y - l.y1) <= 0.2) continue;
      errors.push(`${what}: no flat place ${D.ladderHead} m deep at its head (${d.toFixed(2)} m in, ${Number.isFinite(y) ? `the ground is at ${y.toFixed(2)} m, the head at ${l.y1.toFixed(2)}` : 'there is nothing to stand on'})`);
      break;
    }
    const ty = stand(t.x, t.y, t.z);
    if (Math.abs(ty - t.y) > 0.1 || Math.abs(t.y - l.y1) > 0.2 || Math.hypot(t.x - l.x, t.z - l.z) > D.ladderHead + 0.3) errors.push(`${what}: its top should be a place to stand at its head (within ${D.ladderHead + 0.3} m of it, at its height)`);
    for (const k of [0.35, 0.7]) {
      if (overlaps(level, { x: g.x + (t.x - g.x) * k, y: l.y1 + 0.06, z: g.z + (t.z - g.z) * k }, P.radius, P.height)) { errors.push(`${what}: something is in the way of the step over its head`); break; }
    }
    for (const m of list) if (m.id < l.id && ladderPair(l, m, P) >= 0) { stats.pairs++; if (ladderPair(l, m, P) < 0.3) errors.push(`${what}: it overlaps ladder ${m.id} beside it`); }
  }
  return { errors, stats };
}
