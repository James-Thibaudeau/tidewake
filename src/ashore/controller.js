// The on-foot character controller: a kinematic capsule with a cozy-platformer
// feel (snappy acceleration, coyote time, jump buffering, variable jump height,
// a jump that hangs at the top and falls quickly, step-up and ground snapping,
// forgiveness at ledges (a jump a little short steps up onto the lip, a head
// that clips a ceiling's edge slides past it),
// a launch from a steam vent: launch(), a bump from a crab or a gull: knock(),
// ice that slides underfoot: a surface tagged 'ice', and wind that carries
// you: `wind`). On a ladder it rests, held to the ladder's line: `ladder`,
// ladders.js. Pushing a boulder it walks as usual, into a collider that moves
// ahead of it: `push`, boulders.js. On a vine it rests too, held to the
// swing: `vine`, vines.js; and on a boulder run, carried down the gully:
// `run`, run.js.
// Physics runs in fixed steps; drawn() gives the place between the last two to
// draw at, so a screen that refreshes at 90 or 144 Hz doesn't stutter. Pure JS
// so it can be tested in Node; the tuning constants (config.js ASHORE) are
// passed in.
import { moveCapsule, makeResult, overlaps } from './collide.js';

const STEP = 1 / 120; // fixed physics step (s)

/** How many physics steps every controller has taken, all told: what a check counts to hold how much work a layout's tests do. */
export const work = { steps: 0 };

/**
 * How much of gravity pulls at this moment. `jump` is the jump in progress:
 * 'held' (the button is still down), 'cut' (let go while rising) or null
 * (not jumping, or walked off a ledge). Rising pulls at 1; near the top of a
 * held jump less (hangGravity), so the apex is easy to steer; falling more
 * (fallGravity), so it isn't floaty; and rising after letting go more still
 * (cutGravity), which is how an early release makes a lower jump.
 */
export function gravityScale(P, vy, jump) {
  if (jump === 'cut' && vy > 0) return P.cutGravity;
  // (a launch from a vent hangs at the top like a held jump)
  if ((jump === 'held' || jump === 'launch') && Math.abs(vy) < P.hangSpeed) return P.hangGravity;
  return vy > 0 ? 1 : P.fallGravity;
}

/** A jump held all the way, on the flat: its height (m) and time in the air (s), stepped as the controller steps it. */
export function jumpArc(P) {
  let vy = P.jumpVel, y = 0, up = 0, air = 0;
  do {
    vy = Math.max(-P.maxFall, vy - P.gravity * gravityScale(P, vy, 'held') * STEP);
    y += vy * STEP; air += STEP;
    up = Math.max(up, y);
  } while (y > 0);
  return { up, air };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class CharacterController {
  /**
   * @param level  a level from levelgen (colliders, groundAt, waterY, ...)
   * @param P      the ASHORE constants
   */
  constructor(level, P) {
    this.level = level;
    this.P = P;
    this.opts = { r: P.radius, h: P.height, cosSlope: Math.cos(P.slopeMax) };
    this.pos = { x: 0, y: 0, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.grounded = false;
    this.groundTag = null;
    this.groundNormalY = 1;
    this.coyote = 0;
    this.buffer = 0;
    this.jump = null;         // the jump in progress: 'held', 'cut', 'launch' (from a vent) or null (gravityScale)
    this.groundOn = null;     // the collider we stand on (null on the terrain or in the air)
    this.wind = { x: 0, z: 0 }; // the air's own speed here (m/s): a gust, set each frame by hazards.js
    this.reel = 0;            // seconds left off balance after a bump (knock): no steering, no jumping
    this.ride = null;         // on an ice slide: { heading, steep }, set by slide.js, which moves us then (the camera reads it)
    this.swim = null;         // swimming up a waterfall: { l, y, u, v, mode, leap, yaw }, set by swim.js, the same way as
    this.ladder = null;       // on a ladder: { l, h, v, mode, sliding, yaw }, set by ladders.js, which moves us then (the camera and the pose read it)
    this.push = null;         // pushing a boulder: { b, dx, dz, yaw }, set by boulders.js (the camera and the pose read it)
    this.vine = null;         // on a vine: { st, v, a, w, dir, yaw }, set by vines.js, which moves us then (the camera and the pose read it)
    this.run = null;          // on a boulder run: { state, s, u, h, heading, look, back, duck, stumble, flat, close, boulder }, set by run.js, which moves us then
    this.splashed = false;    // fired once per fall into the water
    this.acc = 0;
    this.prev = { x: 0, y: 0, z: 0 }; // where the step before the last one left us (drawn)
    this.prevYaw = 0;
    this._drawn = { x: 0, y: 0, z: 0, yaw: 0 };
    this._res = makeResult();
    this._probe = makeResult();
    this._d = { x: 0, y: 0, z: 0 };
  }

  teleport(x, y, z, yaw = this.yaw) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.yaw = yaw;
    this.grounded = false; this.coyote = 0; this.buffer = 0; this.jump = null; this.splashed = false;
    this.groundOn = null;
    this.reel = 0;
    this.ladder = null; this.swim = null;
    this.push = null;
    this.vine = null;
    this.run = null;
    this.wind.x = this.wind.z = 0;
    this.acc = 0;
    // settle onto whatever is below so we start grounded
    this.snapDown(1.0);
    this.prev.x = this.pos.x; this.prev.y = this.pos.y; this.prev.z = this.pos.z;
    this.prevYaw = this.yaw;
  }

  /**
   * Thrown straight up at `vy` m/s by a steam vent. The sideways speed goes,
   * and until the climb slows to P.vent.steerAbove you only drift, so you
   * rise in the vent's column instead of into the rock beside it.
   */
  launch(vy) {
    this.vel.y = vy;
    this.vel.x = 0; this.vel.z = 0;
    this.grounded = false; this.groundOn = null; this.coyote = 0; this.buffer = 0; this.jump = 'launch';
  }

  /**
   * Bumped by a crab or a gull (critters.js): off your feet along (dx, dz), a
   * unit vector, at `speed` m/s, with a hop of `up` m/s. The speed you had
   * goes, and for `reel` s you can't steer or jump: the bump runs its course,
   * the same distance whatever you were doing (a jump would carry its speed
   * on a long way).
   */
  knock(dx, dz, speed, up, reel = 0) {
    this.vel.x = dx * speed; this.vel.z = dz * speed; this.vel.y = up;
    this.grounded = false; this.groundOn = null; this.coyote = 0; this.buffer = 0; this.jump = null;
    this.reel = reel;
  }

  /** Standing on ice? (It slides: P.ice.) */
  get onIce() { return this.grounded && this.groundTag === 'ice'; }

  /** Horizontal speed (m/s). */
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  /**
   * Where to draw the explorer: between the last two steps, by how far the
   * clock has run into the next one. Without it a frame that falls between
   * steps shows the same place twice. Costs one step (8 ms) of lag.
   */
  drawn() {
    const a = Math.min(1, this.acc / STEP), p = this.pos, q = this.prev, o = this._drawn;
    o.x = q.x + (p.x - q.x) * a; o.y = q.y + (p.y - q.y) * a; o.z = q.z + (p.z - q.z) * a;
    o.yaw = this.prevYaw + wrap(this.yaw - this.prevYaw) * a;
    return o;
  }

  /**
   * input: { wishX, wishZ, run, jumpPressed, jumpHeld, touch } (touch: on a
   * touch screen, where coyote time and the jump buffer are longer: ASHORE.touch)
   * returns { jumped, landed, splashed, tag }
   */
  update(dt, input) {
    const ev = { jumped: false, landed: 0, splashed: false, tag: this.groundTag };
    if (input.jumpPressed) this.buffer = (input.touch ? this.P.touch : this.P).buffer;
    this.acc += Math.min(dt, 0.1);
    let steps = 0;
    while (this.acc >= STEP && steps < 24) {
      this.prev.x = this.pos.x; this.prev.y = this.pos.y; this.prev.z = this.pos.z;
      this.prevYaw = this.yaw;
      this.step(STEP, input, ev);
      this.acc -= STEP;
      steps++;
    }
    ev.tag = this.groundTag;
    return ev;
  }

  step(dt, input, ev) {
    const P = this.P, v = this.vel;
    work.steps++;
    // ---- wish direction & speed
    // (reeling from a bump, knock(): no steering until it has run its course)
    const reeling = this.reel > 0;
    let wx = reeling ? 0 : input.wishX || 0, wz = reeling ? 0 : input.wishZ || 0;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    const amt = Math.min(1, wl);
    // rising fast from a vent: only a drift (launch)
    const rising = this.jump === 'launch' && v.y > P.vent.steerAbove;
    const top = (input.run ? P.run : P.walk) * amt * (rising ? P.vent.steer : 1);
    const tx = amt > 1e-3 ? (wx / Math.max(wl, 1e-6)) * top : 0;
    const tz = amt > 1e-3 ? (wz / Math.max(wl, 1e-6)) * top : 0;

    // ---- horizontal acceleration (toward the target velocity)
    // (on ice both are a fraction of what they are elsewhere: you slide)
    const ice = this.onIce;
    let rate = this.grounded ? (amt > 0.05 ? (ice ? P.ice.accel : P.accel) : (ice ? P.ice.friction : P.friction)) : P.airAccel * (rising ? P.vent.steer : 1);
    // turning back on yourself: brake harder so reversals feel crisp, not skiddy
    if (amt > 0.05 && v.x * tx + v.z * tz < 0) rate *= this.grounded ? 1.6 : 1.3;
    let dvx = tx - v.x, dvz = tz - v.z;
    const dl = Math.hypot(dvx, dvz), maxDv = rate * dt * (this.grounded ? Math.max(1, top / P.walk) : 1);
    if (dl > maxDv) { dvx *= maxDv / dl; dvz *= maxDv / dl; }
    // in the air with no input, keep momentum (only a little drag)
    if (!this.grounded && amt < 0.05) { dvx = -v.x * 0.4 * dt; dvz = -v.z * 0.4 * dt; }
    v.x += dvx; v.z += dvz;

    // ---- timers, jump
    if (this.grounded) this.coyote = (input.touch ? P.touch : P).coyote; else this.coyote -= dt;
    this.buffer -= dt;
    if (reeling) { this.reel -= dt; this.buffer = 0; } // …and no jumping
    if (this.buffer > 0 && this.coyote > 0) {
      v.y = P.jumpVel;
      this.grounded = false; this.coyote = 0; this.buffer = 0; this.jump = 'held';
      ev.jumped = true;
    }
    if (this.jump === 'held' && !input.jumpHeld) this.jump = 'cut';

    // ---- gravity
    if (!this.grounded) v.y = Math.max(-P.maxFall, v.y - P.gravity * gravityScale(P, v.y, this.jump) * dt);
    else if (v.y < 0) v.y = 0;

    // ---- move
    const wasGrounded = this.grounded;
    const fallSpeed = -v.y;
    const p = this.pos, d = this._d;
    const x0 = p.x, z0 = p.z, y0 = p.y;
    d.x = v.x * dt; d.y = v.y * dt; d.z = v.z * dt;
    // a gust carries you with it: all of it in the air, less while your feet grip
    const w = this.wind;
    if (w.x || w.z) { const k = (wasGrounded ? (ice ? P.gust.ice : P.gust.ground) : 1) * dt; d.x += w.x * k; d.z += w.z * k; }
    if (wasGrounded) d.y -= 0.01; // keep in contact with the ground we're standing on
    let res = moveCapsule(this.level, p, d, this.opts, this._res);

    // ---- step up onto low ledges we walked into
    // "Blocked" is measured along the way the player is steering, not along the
    // velocity: a riser met at a slant (steps round a trunk) turns the velocity
    // into a slide along its face, which would otherwise count as getting on.
    const want = Math.hypot(d.x, d.z);
    if (wasGrounded && res.walls.length) {
      if (amt > 0.05) {
        const along = ((p.x - x0) * tx + (p.z - z0) * tz) / top;
        if (along < top * dt * 0.6) { this.tryStepUp(x0, y0, z0, { x: tx * dt, y: 0, z: tz * dt }); res = this._res; }
      } else if (want > 1e-4 && Math.hypot(p.x - x0, p.z - z0) < want * 0.6) {
        this.tryStepUp(x0, y0, z0, d);
        res = this._res;
      }
    } else if (!wasGrounded && res.walls.length && amt > 0.05 && v.y < P.hangSpeed &&
      res.walls.some((w) => w.nx * tx + w.nz * tz < -0.3 * top)) {
      // ---- …and in the air: a jump a few centimetres short, near its top or
      // falling, steps up onto the lip it is pushed into instead of sliding
      // down its face
      if (this.tryStepUp(x0, y0, z0, { x: tx * dt, y: 0, z: tz * dt }, P.airStep, 0)) { res = this._res; v.y = Math.min(v.y, 0); }
    }

    // ---- a head that clips the edge of a ceiling (or a ledge's underside)
    // while rising is nudged aside and rises on, instead of the jump ending
    if (res.ceiling && v.y > 0 && this.clearHead(x0, y0, z0, d, res)) res = this._res;

    // ---- velocity response to contacts
    for (const w of res.walls) {
      const vn = v.x * w.nx + v.z * w.nz;
      if (vn < 0) { v.x -= w.nx * vn; v.z -= w.nz * vn; }
    }
    // a head against a ceiling: no hanging under it
    if (res.ceiling && v.y > 0) { v.y = 0; this.jump = 'cut'; }
    if (res.steepN) {
      // sliding on a slope too steep to stand on: keep the motion in its plane
      const n = res.steepN, vn = v.x * n.x + v.y * n.y + v.z * n.z;
      if (vn < 0) { v.x -= n.x * vn; v.y -= n.y * vn; v.z -= n.z * vn; }
    }

    let grounded = res.grounded && v.y <= 0.01;
    // stay glued to the ground when walking down slopes and steps
    if (!grounded && wasGrounded && !ev.jumped && v.y <= 0.01) grounded = this.snapDown(P.stepUp + 0.05);
    else if (grounded) { this.groundTag = res.tag; this.groundNormalY = res.normalY; this.groundOn = res.onCollider; }

    if (grounded) {
      if (!wasGrounded && fallSpeed > 0.5) ev.landed = Math.max(ev.landed, fallSpeed);
      if (v.y < 0) v.y = 0;
      if (!ev.jumped) this.jump = null;
    }
    this.grounded = grounded;
    if (!grounded) this.groundOn = null;

    // ---- facing: turn smoothly toward where we're going
    // Face where the player is steering (not where momentum still carries us),
    // so a sharp change of direction turns the explorer almost at once.
    const sp = Math.hypot(v.x, v.z);
    if (amt > 0.1 && (sp > 0.2 || this.grounded)) {
      const target = Math.atan2(tx, tz);
      let dyaw = target - this.yaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      const turnRate = Math.abs(dyaw) > 1.2 ? 40 : 20;
      this.yaw += dyaw * (1 - Math.exp(-turnRate * dt));
    }

    // ---- water
    if (!this.splashed && p.y < this.level.waterY - 0.6) { this.splashed = true; ev.splashed = true; }
  }

  /**
   * Lift by `up`, retry the move, then settle down. Keeps it only if we got
   * further and at least `rise` higher; returns whether it did. A short reach
   * is tried first, so a low step is taken almost in stride (no lurch
   * forward); a tall one needs the longer reach to land the capsule's rounded
   * bottom on the flat top rather than the corner. The reach is measured
   * square to the step's face: a step met at a slant (`_res.walls`, the move
   * just made) is reached for further along the way you are going, so the
   * foot gets as far over its edge as it would head-on. Before, a stair
   * climbed at 35° or more landed the foot on the corner, too steep to stand
   * on, and you slid along the riser until you turned square to it.
   */
  tryStepUp(x0, y0, z0, d, up = this.P.stepUp, rise = 0.02) {
    const p = this.pos;
    const bx = p.x, by = p.y, bz = p.z;
    const len = Math.hypot(d.x, d.z);
    if (len < 1e-6) return false;
    // (the most slanted of the walls in the way: in a corner between a riser and a railing, the riser)
    let square = 1;
    for (const w of this._res.walls) { const k = -(w.nx * d.x + w.nz * d.z) / len; if (k > 0.3) square = Math.min(square, k); }
    const slant = 1 / Math.max(0.5, square);
    const lifted = { x: x0, y: y0 + up, z: z0 };
    if (overlaps(this.level, lifted, this.opts.r, this.opts.h)) return;
    for (const f of [0.2, 0.6]) {
      const trial = { x: lifted.x, y: lifted.y, z: lifted.z };
      const reach = Math.max(len, this.opts.r * f * slant);
      moveCapsule(this.level, trial, { x: (d.x / len) * reach, y: 0, z: (d.z / len) * reach }, this.opts, this._probe);
      // settle back down onto the ledge
      const down = moveCapsule(this.level, trial, { x: 0, y: -(up + 0.02), z: 0 }, this.opts, this._probe);
      const progressed = Math.hypot(trial.x - x0, trial.z - z0) > Math.hypot(bx - x0, bz - z0) + 1e-3;
      // it must be a real step up: on the flat beside a wall this would otherwise
      // succeed every tick and carry the player forward `reach` at a time
      if (down.grounded && down.normalY >= this.opts.cosSlope && progressed && trial.y >= y0 + rise) {
        p.x = trial.x; p.y = trial.y; p.z = trial.z;
        Object.assign(this._res, down, { walls: [], ceiling: false });
        return true;
      }
    }
    p.x = bx; p.y = by; p.z = bz;
    return false;
  }

  /**
   * The head met a ceiling while rising. If it only clipped an edge (the push
   * has a sideways part), try the step again from up to P.corner further out
   * that way; keep the first that rises without touching it. Under a flat
   * ceiling, or one too far over the head, the jump ends as before.
   */
  clearHead(x0, y0, z0, d, res) {
    const nl = Math.hypot(res.ceilX, res.ceilZ);
    if (nl < 0.3) return false;
    const ux = res.ceilX / nl, uz = res.ceilZ / nl, p = this.pos, o = this.opts;
    for (let s = 0.03; s <= this.P.corner + 1e-6; s += 0.03) {
      const trial = { x: x0 + ux * s, y: y0, z: z0 + uz * s };
      if (overlaps(this.level, trial, o.r, o.h)) return false; // (something there: no room to slide aside)
      const m = moveCapsule(this.level, trial, d, o, this._probe);
      if (m.ceiling) continue;
      p.x = trial.x; p.y = trial.y; p.z = trial.z;
      Object.assign(this._res, m);
      return true;
    }
    return false;
  }

  /**
   * Move down up to `dist` looking for walkable ground; snaps there if found.
   * Only straight down: if settling would push you sideways (onto the top edge
   * of a deck or ledge you're walking down to), don't snap, and let the step
   * fall normally. Snapping there carried you back up the slope every tick.
   */
  snapDown(dist) {
    const p = this.pos;
    const trial = { x: p.x, y: p.y, z: p.z };
    const res = moveCapsule(this.level, trial, { x: 0, y: -dist, z: 0 }, this.opts, this._probe);
    if (res.grounded && res.normalY >= this.opts.cosSlope && Math.hypot(trial.x - p.x, trial.z - p.z) < 0.02) {
      p.x = trial.x; p.y = trial.y; p.z = trial.z;
      this.groundTag = res.tag; this.groundNormalY = res.normalY; this.groundOn = res.onCollider;
      this.grounded = true;
      return true;
    }
    return false;
  }
}
