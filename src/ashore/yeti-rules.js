// The fight with the Yeti (Phase 20; docs/feature-plan.md, "Untying him" and
// "How he throws"): the knots and untying them, how angry he is by knots left,
// where he aims (where you are, where you'll be, over cover), a fan with a gap
// in it, the great snowball rolled along the ground, hits and the knock-out,
// and the gentler go after two knock-outs. Nobody is hurt: a hit is a mitten
// and a knock-back (controller.js knock).
//
// YetiFight runs on a level from yeti-layout.js (level.yeti, the plateau): call
// update(dt, ctl, input) each frame before the controller, and give the
// controller ev.input (while you kneel at a knot it holds you still). It keeps
// level.movers to the ropes still taut. yeti-pilot.js is the test runner.
//
// A snowball in the air is { x, y, z (where it lands), t (seconds until it does),
// T (its whole flight), born (when he let go), kind, high, blocked (it lands on a
// rock: no hit) }. A roller is { x, z, dx, dz, speed, r, born, live }.
//
// Always a way out (the eruption's volleys set the pattern): every throw shows
// its shadow ring a whole flight before it lands; no two snowballs land within
// YETI.apart s of each other in the same place; a fan's snowballs are YETI.fan
// apart, room for a runner between; a roller is only rolled at someone far
// enough off to jump it or step aside; and a knock-back is turned until it lands
// on plain snow (knockDir). `node tools/check.mjs yeti` proves it.
// The save's record (blankYeti, normalizeYeti) is here too.
// Pure JS (no three.js, no DOM).
import { ASHORE, YETI } from '../config.js';
import { mulberry32 } from '../util.js';
import { plateauLocal, ropeBoxes } from './yeti-layout.js';

// ---- the save's record (state.yeti; Phase 20, "Saves"). Nothing reads it yet: the quest, the freeing and the
// telling come with 20.3 and 20.4.
//   stage  'none' → 'heard' (the quest taken) → 'freed' → 'told' (handed in at Frostharbor)
//   tries  knock-outs this visit (for the gentler second go): reset on leaving the island, so never kept
//   best   the fewest hits taken in a try that freed him, or null
export const YETI_STAGES = ['none', 'heard', 'freed', 'told'];
export const blankYeti = () => ({ stage: 'none', tries: 0, best: null });

/** Whatever a save holds, as a whole and sensible state.yeti (a save from before him: never heard of). */
export function normalizeYeti(y) {
  const out = blankYeti();
  if (!y || typeof y !== 'object') return out;
  if (YETI_STAGES.includes(y.stage)) out.stage = y.stage;
  const freed = out.stage === 'freed' || out.stage === 'told';
  if (freed && Number.isFinite(y.best)) out.best = Math.min(YETI.hits, Math.max(0, Math.floor(y.best)));
  return out;
}

/** How far from your middle a splash still hits you (m). */
export const hitRadius = (Y = YETI) => Y.splash / 2 + Y.fight.body;

/** The stage (an index into YETI.stages) for this many knots left. */
export function stageOf(left, Y = YETI) {
  let s = 0;
  Y.stages.forEach((st, i) => { if (left <= st.knots) s = i; });
  return s;
}

/** (x, z) kept on plateau T: inside its rim and off his lap. */
export function keepOn(T, x, z) {
  const dx = x - T.c.x, dz = z - T.c.z, d = Math.hypot(dx, dz) || 1e-6;
  const r = Math.max(T.yeti.r + 0.3, Math.min(T.r - 0.5, d));
  return [T.c.x + (dx / d) * r, T.c.z + (dz / d) * r];
}

/**
 * The rock that shades (x, z) from him, or null: his line to it passes through
 * the rock, and (x, z) is within YETI.shade of its far side.
 */
export function coverOf(T, x, z, Y = YETI) {
  const dx = x - T.c.x, dz = z - T.c.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return null;
  for (const rock of T.rocks) {
    const rx = rock.x - T.c.x, rz = rock.z - T.c.z, along = (rx * dx + rz * dz) / d, off = Math.abs(rx * dz - rz * dx) / d;
    if (along <= 0 || off > rock.r - 0.05 || d < along || d - along > rock.r + Y.shade) continue;
    return rock;
  }
  return null;
}

/**
 * Where a throw of `aim` ('here', 'ahead' or 'fan') lands, thrown at `you`
 * ({ x, z, vx, vz }) with a flight of `flight` s: a list of { x, z, blocked }
 * (blocked: it lands on the face of a rock you are hiding behind; `high`: a
 * lob over cover, which nothing blocks).
 */
export function shotsFor(T, aim, you, flight, { high = false } = {}, Y = YETI) {
  let ax = you.x, az = you.z;
  if (aim !== 'here') {
    let lx = (you.vx || 0) * flight, lz = (you.vz || 0) * flight;
    const l = Math.hypot(lx, lz);
    if (l > Y.lead) { lx *= Y.lead / l; lz *= Y.lead / l; }
    ax += lx; az += lz;
  }
  [ax, az] = keepOn(T, ax, az);
  const list = [[ax, az]];
  if (aim === 'fan') {
    // the other two `fan` m to each side, across his line to the middle one
    const dx = ax - T.c.x, dz = az - T.c.z, d = Math.hypot(dx, dz) || 1, ux = dz / d, uz = -dx / d;
    list.push([ax + ux * Y.fan, az + uz * Y.fan], [ax - ux * Y.fan, az - uz * Y.fan]);
  }
  return list.map(([x, z]) => {
    const rock = high ? null : coverOf(T, x, z, Y);
    if (!rock) return { x, z, blocked: false };
    // it splats on the face of the rock, on his side
    const dx = x - T.c.x, dz = z - T.c.z, d = Math.hypot(dx, dz), rx = rock.x - T.c.x, rz = rock.z - T.c.z;
    const along = (rx * dx + rz * dz) / d, off = Math.abs(rx * dz - rz * dx) / d, face = along - Math.sqrt(Math.max(0, rock.r * rock.r - off * off));
    return { x: T.c.x + (dx / d) * face, z: T.c.z + (dz / d) * face, blocked: true, rock };
  });
}

/** A great snowball rolled at `you` from his feet: { x, z, dx, dz, speed, r }. */
export function rollerFor(T, you, slow = 1, Y = YETI) {
  const dx = you.x - T.c.x, dz = you.z - T.c.z, d = Math.hypot(dx, dz) || 1, from = T.yeti.r + Y.roller.r + 0.1;
  return { x: T.c.x + (dx / d) * from, z: T.c.z + (dz / d) * from, dx: dx / d, dz: dz / d, speed: Y.roller.speed / slow, r: Y.roller.r };
}

/** Does a roller rolled now end at (x, z): the rim, a rock, a stake or the lantern's post? */
export function rollerStops(T, x, z, r) {
  if (Math.hypot(x - T.c.x, z - T.c.z) > T.r - 0.3) return true;
  for (const c of [...T.rocks, ...T.stakes, T.lantern.post]) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
  return false;
}

/** The distance from (px, pz) to the segment a → b. */
function toSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const s = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - ax - dx * s, pz - az - dz * s);
}

/** The least distance between the segments a0 → a1 and b0 → b1 (0 if they cross). */
function segments(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1x = bx - ax, d1z = bz - az, d2x = dx - cx, d2z = dz - cz, den = d1x * d2z - d1z * d2x;
  if (Math.abs(den) > 1e-9) {
    const s = ((cx - ax) * d2z - (cz - az) * d2x) / den, t = ((cx - ax) * d1z - (cz - az) * d1x) / den;
    if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return 0;
  }
  return Math.min(toSegment(ax, az, cx, cz, dx, dz), toSegment(bx, bz, cx, cz, dx, dz), toSegment(cx, cz, ax, az, bx, bz), toSegment(dx, dz, ax, az, bx, bz));
}

/**
 * Is a knock-back from (x, z) along (dx, dz) for `reach` m safe: all of it on
 * the plateau's flat snow (never out up the bank, nor out towards the gap where
 * the path goes down); never nearer than a hand's breadth to a stake, a rock, him
 * or the lantern's post; and across no rope still taut (`taut[i]`), which you'd
 * land on? (Nothing counts that you were already as near: inwards is always on the
 * flat, and away from a stake is fine when you're beside it.)
 */
export function safeKnock(T, x, z, dx, dz, reach = YETI.knock.reach, A = ASHORE, taut = null) {
  const L = {}, pad = A.radius + 0.1, r0 = plateauLocal(T, x, z, L).r;
  const ropes = T.ropes.filter((r) => !taut || taut[r.i]).map((rope) => {
    const s = Math.sin(T.turn + rope.a), c = Math.cos(T.turn + rope.a), d0 = T.yeti.r, d1 = rope.r1;
    return [T.c.x + s * d0, T.c.z + c * d0, T.c.x + s * d1, T.c.z + c * d1, pad + rope.thick / 2];
  });
  const solid = [T.yeti, ...T.stakes, ...T.rocks, T.lantern.post];
  const near = (qx, qz) => [...solid.map((c) => Math.hypot(qx - c.x, qz - c.z) - c.r - pad), ...ropes.map((r) => toSegment(qx, qz, r[0], r[1], r[2], r[3]) - r[4])];
  const was = near(x, z), bx = x + dx * reach, bz = z + dz * reach;
  // (straight across a rope: never)
  if (ropes.some((r) => segments(x, z, bx, bz, r[0], r[1], r[2], r[3]) === 0)) return false;
  for (let s = 0.25; s <= reach + 1e-6; s += 0.25) {
    const qx = x + dx * s, qz = z + dz * s;
    plateauLocal(T, qx, qz, L);
    if (L.r > r0 && L.r > T.r - A.radius - 0.2) return false;
    if (L.r > r0 && L.along > 0 && L.r > T.r - 1.2 && Math.abs(L.across) < T.gap + 1.2) return false;
    if (near(qx, qz).some((d, i) => d < 0 && d < was[i] - 0.01)) return false;
  }
  return true;
}

/**
 * Which way a hit from a splash at (fx, fz) knocks you, standing at (x, z): away
 * from it if that is safe (safeKnock), else turned a little at a time, either way,
 * until it is. `taut`: which ropes are still taut (all, if not said). Returns
 * { dx, dz } (a unit vector), and `short` if nowhere was safe and it is a short
 * knock towards him.
 */
export function knockDir(T, x, z, fx, fz, Y = YETI, A = ASHORE, taut = null) {
  let ax = x - fx, az = z - fz;
  if (Math.hypot(ax, az) < 0.05) { ax = x - T.c.x; az = z - T.c.z; }
  const a0 = Math.atan2(ax, az);
  for (let k = 0; k <= 12; k++) {
    for (const side of k ? [1, -1] : [1]) {
      const a = a0 + side * k * (Math.PI / 12), dx = Math.sin(a), dz = Math.cos(a);
      if (safeKnock(T, x, z, dx, dz, Y.knock.reach, A, taut)) return { dx, dz };
    }
  }
  // (nowhere safe all the way: a short knock towards him, which the bank can't be on)
  const d = Math.hypot(T.c.x - x, T.c.z - z) || 1;
  return { dx: (T.c.x - x) / d, dz: (T.c.z - z) / d, short: true };
}

const STILL = { wishX: 0, wishZ: 0, run: false, jumpPressed: false, jumpHeld: false };

export class YetiFight {
  /**
   * level: from yeti-layout.js. seed: his dice (a second snowball now and then).
   * tries: knock-outs already this visit.
   */
  constructor(level, { Y = YETI, A = ASHORE, seed = 1, tries = 0 } = {}) {
    this.level = level; this.T = level.yeti; this.Y = Y; this.A = A;
    this.rnd = mulberry32(seed);
    this.tries = tries;
    this.time = 0;
    this.knots = this.T.knots.map((k) => ({ k, done: 0, untied: false }));
    this.boxes = this.T.ropes.map((r) => ropeBoxes(this.T, r, A.stepUp));
    this.log = [];        // every splash: { t, x, z, blocked }
    this.ev = { input: null, wind: null, threw: null, rolled: null, splashes: [], hit: null, out: false, back: false, untied: -1, freed: null, kneel: false, stood: false };
    this._L = {};
    this.reset(false);
  }

  /** A fresh try: three mittens, nothing in the air, and (unless `keep`) every knot tied again. */
  reset(keep) {
    this.state = 'wait';  // wait (not in the ring yet) | fight | out (knocked out) | freed
    this.mittens = this.Y.hits;
    this.balls = []; this.rollers = [];
    this.wind = null;     // a wind-up: { kind: 'throw' | 'roller', t (seconds left), T }
    this.second = null;   // when a second snowball follows the last
    this.kneel = null;    // the knot you're untying
    this.hidden = 0;      // seconds you've been behind a rock
    this.lastHit = -Infinity;
    this.next = 0;
    this.throws = 0;
    this.outT = 0;
    if (!keep) for (const k of this.knots) { k.done = 0; k.untied = false; }
    this.ropes();
  }

  /** Knots still tied. */
  get left() { return this.knots.filter((k) => !k.untied).length; }
  get stage() { return this.Y.stages[stageOf(this.left, this.Y)]; }
  /** How much slower he is: after YETI.gentle.after knock-outs, a little. */
  get slow() { return this.tries >= this.Y.gentle.after ? this.Y.gentle.slow : 1; }
  get windUp() { return this.Y.windUp * this.slow; }
  get flight() { return this.Y.flight * this.slow; }

  /** level.movers: the taut ropes (and whatever else moves). */
  ropes() {
    const keep = (this.level.movers || []).filter((c) => c.rope == null);
    this.level.movers = keep.concat(...this.knots.map((k, i) => (k.untied ? [] : this.boxes[i])));
  }

  /** On the plateau and far enough from the lantern for him to throw at you? */
  inRing(x, z) {
    const L = plateauLocal(this.T, x, z, this._L), n = this.T.lantern;
    return L.r < this.T.r + 0.3 && Math.hypot(x - n.x, z - n.z) > this.Y.fight.ring;
  }

  /** The taut knot within reach of a controller that could kneel at it, or -1. */
  nearKnot(ctl) {
    if (this.state !== 'fight' && this.state !== 'wait') return -1;
    if (!ctl.grounded || ctl.reel > 0) return -1;
    let best = -1, near = this.Y.reach;
    this.knots.forEach((k, i) => {
      if (k.untied) return;
      const d = Math.hypot(ctl.pos.x - k.k.x, ctl.pos.z - k.k.z);
      if (d < near) { near = d; best = i; }
    });
    return best;
  }

  /** Where you are, as he sees it. */
  you(ctl) { return { x: ctl.pos.x, z: ctl.pos.z, vx: ctl.vel.x, vz: ctl.vel.z }; }

  update(dt, ctl, input = STILL) {
    const ev = this.ev, Y = this.Y, T = this.T, p = ctl.pos;
    ev.input = input; ev.wind = null; ev.threw = null; ev.rolled = null; ev.splashes.length = 0; ev.hit = null;
    ev.out = false; ev.back = false; ev.untied = -1; ev.freed = null; ev.kneel = false; ev.stood = false;
    this.time += dt;
    if (this.state === 'freed') return ev;
    if (this.state === 'out') {
      ev.input = STILL;
      if ((this.outT -= dt) > 0) return ev;
      // coming round by the lantern: three mittens, and the knots as tangled as before
      this.tries++;
      this.reset(this.tries >= Y.gentle.keep);
      ctl.teleport(T.lantern.x, T.lantern.y + 0.2, T.lantern.z, T.lantern.yaw);
      ev.back = true;
      return ev;
    }

    // ---- untying: press once and you kneel; moving, jumping or a hit stops it, and the knot keeps what you'd done
    if (this.kneel != null) {
      const moved = Math.hypot(input.wishX || 0, input.wishZ || 0) > 0.1 || input.jumpPressed || !ctl.grounded || ctl.reel > 0;
      if (moved) { this.kneel = null; ev.stood = true; }
    } else if (input.action) {
      const i = this.nearKnot(ctl);
      if (i >= 0 && ctl.speed < 2.5) { this.kneel = i; ev.kneel = true; }
    }
    if (this.kneel != null) {
      ev.input = STILL;
      const k = this.knots[this.kneel];
      if ((k.done += dt) >= Y.untie) {
        k.untied = true; ev.untied = this.kneel; this.kneel = null;
        this.ropes();
        if (!this.left) {
          // free: what's in the air falls harmlessly, and he stops
          this.state = 'freed'; this.balls.length = 0; this.rollers.length = 0; this.wind = null;
          ev.freed = { hits: Y.hits - this.mittens, time: this.time };
          return ev;
        }
      }
    }

    // ---- in the ring: he starts once you're 3 m in from the lantern
    const ring = this.inRing(p.x, p.z);
    if (this.state === 'wait' && ring) { this.state = 'fight'; this.next = this.time + Y.fight.first; }
    this.hidden = ring && coverOf(T, p.x, p.z, Y) ? this.hidden + dt : 0;

    // ---- what's in the air lands, what's rolling rolls
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if ((b.t -= dt) > 0) continue;
      this.balls.splice(i, 1);
      this.log.push({ t: this.time, x: b.x, z: b.z, blocked: b.blocked });
      ev.splashes.push(b);
      if (!b.blocked && this.hits(p, b.x, b.y, b.z, hitRadius(Y), Y.fight.tall)) this.hit(ctl, b.x, b.z);
    }
    for (let i = this.rollers.length - 1; i >= 0; i--) {
      const r = this.rollers[i];
      r.x += r.dx * r.speed * dt; r.z += r.dz * r.speed * dt;
      if (rollerStops(T, r.x, r.z, r.r)) { this.rollers.splice(i, 1); continue; }
      if (!r.done && this.hits(p, r.x, T.c.y, r.z, r.r + Y.fight.body, 2 * r.r - 0.1)) { r.done = true; this.hit(ctl, r.x - r.dx, r.z - r.dz); }
    }
    if (this.state === 'out') return ev;

    // ---- winding up, and letting go
    if (this.wind) {
      if ((this.wind.t -= dt) <= 0) this.release(ctl, ring);
    } else if (this.second != null && this.time >= this.second) {
      this.second = null;
      if (ring) this.throwAt(ctl, 'ahead', false);
    } else if (this.state === 'fight' && ring && this.time >= this.next) {
      const st = this.stage, d = Math.hypot(p.x - T.c.x, p.z - T.c.z);
      const roll = st.roller && (this.throws + 1) % st.roller === 0 && d >= Y.roller.min && !coverOf(T, p.x, p.z, Y);
      const t = (roll ? Y.roller.windUp : Y.windUp) * this.slow;
      this.wind = { kind: roll ? 'roller' : 'throw', t, T: t };
      ev.wind = this.wind.kind;
    }
    return ev;
  }

  /** Within `r` across of (x, z), and no more than `tall` over the ground at `y`? (A hit, unless one landed lately.) */
  hits(p, x, y, z, r, tall) {
    if (this.time - this.lastHit < this.Y.grace || this.state !== 'fight') return false;
    return Math.hypot(p.x - x, p.z - z) < r && p.y - y < tall && p.y - y > -1;
  }

  /** A hit: a mitten gone and a knock-back; the third is a knock-out. */
  hit(ctl, fx, fz) {
    const Y = this.Y, K = Y.knock, d = knockDir(this.T, ctl.pos.x, ctl.pos.z, fx, fz, Y, this.A, this.knots.map((k) => !k.untied));
    this.mittens--; this.lastHit = this.time; this.kneel = null;
    ctl.knock(d.dx, d.dz, d.short ? K.push * 0.5 : K.push, K.hop, K.reel);
    this.ev.hit = { x: fx, z: fz, mittens: this.mittens };
    if (this.mittens > 0) return;
    this.state = 'out'; this.outT = Y.out; this.ev.out = true;
    this.balls.length = 0; this.rollers.length = 0; this.wind = null; this.second = null;
  }

  /** The wind-up is over: the throw (or the roll), unless you've gone back by the lantern. */
  release(ctl, ring) {
    const Y = this.Y, kind = this.wind.kind, st = this.stage;
    this.wind = null;
    if (!ring) { this.next = this.time + 0.2; return; }   // (he holds it, and waits)
    this.throws++;
    this.next = this.time + (st.gap - Y.windUp) * this.slow;
    const p = ctl.pos;
    if (kind === 'roller' && Math.hypot(p.x - this.T.c.x, p.z - this.T.c.z) >= Y.roller.min) {
      const r = rollerFor(this.T, this.you(ctl), this.slow, Y);
      this.rollers.push({ ...r, born: this.time, live: true, done: false });
      this.ev.rolled = r;
      return;
    }
    this.throwAt(ctl, st.aim, true);
    if (st.double && this.rnd() < st.double) this.second = this.time + st.after * this.slow;
  }

  /** Snowballs thrown at the controller, aimed by `aim`; spaced from those already in the air. */
  throwAt(ctl, aim, main) {
    const Y = this.Y, high = main && this.hidden >= Y.hide, T0 = this.flight * (high ? Y.high : 1);
    if (high) this.hidden = 0;
    const shots = shotsFor(this.T, aim, this.you(ctl), T0, { high }, Y);
    for (const s of shots) {
      // no two land within `apart` s of each other in the same place: nudged across his line
      for (const b of this.balls) {
        if (Math.abs(b.t - T0) >= Y.apart || Math.hypot(b.x - s.x, b.z - s.z) >= Y.splash) continue;
        const dx = s.x - this.T.c.x, dz = s.z - this.T.c.z, d = Math.hypot(dx, dz) || 1, side = (s.x - b.x) * (dz / d) - (s.z - b.z) * (dx / d) >= 0 ? 1 : -1;
        s.x += (dz / d) * side * (Y.splash + 0.1); s.z -= (dx / d) * side * (Y.splash + 0.1);
      }
      const y = s.blocked ? this.T.c.y + s.rock.h * 0.7 : this.level.groundAt(s.x, s.z);
      this.balls.push({ x: s.x, y, z: s.z, t: T0, T: T0, born: this.time, kind: aim, high, blocked: s.blocked });
    }
    this.ev.threw = shots;
  }
}
