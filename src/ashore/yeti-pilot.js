// The test runner for the fight with the Yeti (the rules are yeti-rules.js):
// yetiPilot plays it as a person would, on the real controller. It only knows
// of a snowball once its shadow ring has been on the snow `react` s, and of a
// roller once it has been rolling that long. It goes round the knots, nearest
// first; it kneels when nothing it knows of is coming at it, so it unties just
// after a throw lands (the knot keeps what it had done, so it stands to dodge
// and comes back); it dodges to the nearest clear snow it can reach in time,
// hops the ropes in its way, and jumps a roller or steps aside from it.
// `masher: true` is the one that doesn't look: it unties as fast as it can and
// never dodges. tools/check.mjs plays both, and debug.js can let it play in the
// game. Pure JS (no three.js, no DOM).
import { ASHORE } from '../config.js';
import { hitRadius } from './yeti-rules.js';
import { plateauLocal, ropeAt, ropeHeight } from './yeti-layout.js';

/** The distance from (px, pz) to the segment a → b. */
function toSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const s = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - ax - dx * s, pz - az - dz * s);
}

/**
 * The taut ropes the line from (x, z) along the unit (dx, dz) crosses within
 * `max` m, nearest first: [{ s (m along), h (its height over the snow), i }].
 * Only where a rope is a wall (taller than `stepUp`: yeti-layout.js ropeBoxes),
 * and `pad` m past its end (a capsule's radius: it bumps the end of the wall).
 */
export function ropesAcross(T, taut, x, z, dx, dz, max, stepUp = ASHORE.stepUp, pad = ASHORE.radius) {
  const out = [];
  for (const rope of T.ropes) {
    if (!taut[rope.i]) continue;
    const s = Math.sin(T.turn + rope.a), c = Math.cos(T.turn + rope.a), den = dx * c - dz * s;
    if (Math.abs(den) < 1e-6) continue;
    const ox = T.c.x - x, oz = T.c.z - z, t = (ox * c - oz * s) / den, d = (ox * dz - oz * dx) / den;
    if (t > 0 && t <= max && d >= T.yeti.r - 0.2 && d <= ropeAt(rope, stepUp) + pad) out.push({ s: t, h: ropeHeight(rope, d), i: rope.i });
  }
  return out.sort((a, b) => a.s - b.s);
}

/**
 * A test runner for fight F (a YetiFight) on controller `ctl`: call it each
 * frame with dt and give what it returns to F.update (and ev.input to the
 * controller).
 */
export function yetiPilot(F, ctl, { react = F.Y.react, masher = false, A = ASHORE } = {}) {
  const T = F.T, Y = F.Y, hitR = hitRadius(Y), body = Y.fight.body, L = {};
  const inp = { wishX: 0, wishZ: 0, run: true, jumpPressed: false, jumpHeld: true, action: false };
  const solid = [T.yeti, ...T.stakes, ...T.rocks, T.lantern.post];
  let goal = -1, dodge = null, seen = 0, stuck = 0;
  const banned = [];
  const taut = () => F.knots.map((k) => !k.untied);
  const onFlat = (x, z) => { plateauLocal(T, x, z, L); return L.r < T.r - 0.9 && !(L.along > 0 && L.r > T.r - 3 && Math.abs(L.across) < T.gap + 1.2); };
  const clear = (x0, z0, x1, z1, pad) => !solid.some((c) => toSegment(c.x, c.z, x0, z0, x1, z1) < c.r + A.radius + pad);
  const hops = (x0, z0, x1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0);
    return d < 1e-6 ? [] : ropesAcross(T, taut(), x0, z0, (x1 - x0) / d, (z1 - z0) / d, d, A.stepUp);
  };
  const go = (x, z, slow = 0) => {
    const dx = x - ctl.pos.x, dz = z - ctl.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.12) return;
    const amt = slow ? Math.min(1, d / slow) : 1;
    inp.wishX = (dx / d) * amt; inp.wishZ = (dz / d) * amt;
  };
  // what it knows of: snowballs whose ring has been on the snow `react` s, rollers that long on the way
  const balls = () => F.balls.filter((b) => !b.blocked && F.time - b.born >= react);
  const rollers = () => F.rollers.filter((r) => F.time - r.born >= react);
  /** How far along (dx, dz) from p until clear of every ball in `list` (m). */
  const exitAlong = (p, dx, dz, list) => {
    let s = 0;
    for (const b of list) {
      const bx = b.x - p.x, bz = b.z - p.z, along = bx * dx + bz * dz, perp2 = bx * bx + bz * bz - along * along, R = hitR + 0.15;
      if (perp2 < R * R) s = Math.max(s, along + Math.sqrt(R * R - perp2));
    }
    return s;
  };
  /** Where to get clear to from the balls in `near`, all of `known` considered: the reachable spot nearest the goal. */
  const pickDodge = (near, known, roll) => {
    // (a way it already tried and got stuck on is out)
    const p = ctl.pos, land = Math.min(...near.map((b) => b.t)), spot = goalSpot();
    let best = null;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      if (banned.some((b) => dx * b[0] + dz * b[1] > 0.9)) continue;
      const against = Math.max(0, -(ctl.vel.x * dx + ctl.vel.z * dz));
      for (const d of [1.2, 1.8, 2.5, 3.3, 4.2]) {
        const x = p.x + dx * d, z = p.z + dz * d;
        if (!onFlat(x, z) || !clear(p.x, p.z, x, z, 0.05)) continue;
        if (known.some((b) => Math.hypot(x - b.x, z - b.z) < hitR + 0.4)) continue;
        if (roll.some((r) => inPath(r, x, z, 0.4))) continue;
        const across = hops(p.x, p.z, x, z);
        if (across.some((h) => h.h > 0.8)) continue;
        const t = exitAlong(p, dx, dz, near) / A.run + 0.14 + against / 40 + across.length * 0.06;
        const score = (t <= land - 0.04 ? 0 : 100 + t) + (spot ? Math.hypot(x - spot.x, z - spot.z) * 0.3 : 0) + across.length * 0.6 + d * 0.05;
        if (!best || score < best.score) best = { x, z, score, dx, dz };
      }
    }
    return best;
  };
  /** Is (x, z) in roller r's way, ahead of it? */
  const inPath = (r, x, z, pad) => {
    const rx = x - r.x, rz = z - r.z, ahead = rx * r.dx + rz * r.dz, off = rx * r.dz - rz * r.dx;
    return ahead > -(r.r + 0.3) && Math.abs(off) < r.r + body + pad;
  };
  const goalSpot = () => {
    if (goal < 0 || F.knots[goal].untied) {
      goal = -1;
      let near = Infinity;
      F.knots.forEach((k, i) => {
        if (k.untied) return;
        const d = Math.min(...k.k.spots.map((s) => Math.hypot(s.x - ctl.pos.x, s.z - ctl.pos.z)));
        if (d < near) { near = d; goal = i; }
      });
    }
    if (goal < 0) return null;
    const spots = F.knots[goal].k.spots;
    return spots.reduce((a, b) => (Math.hypot(a.x - ctl.pos.x, a.z - ctl.pos.z) <= Math.hypot(b.x - ctl.pos.x, b.z - ctl.pos.z) ? a : b));
  };
  /**
   * The way to (x, z): round whatever stands between; and where a rope in the way is too high to hop,
   * round by the inner ring, a step at a time.
   */
  const route = (x, z) => {
    const p = ctl.pos;
    if (hops(p.x, p.z, x, z).some((h) => h.h > 0.8)) {
      const a0 = Math.atan2(p.x - T.c.x, p.z - T.c.z), a1 = Math.atan2(x - T.c.x, z - T.c.z);
      const diff = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), d = Math.hypot(p.x - T.c.x, p.z - T.c.z);
      // (out to the ring first if well inside it, else on round it)
      const a = d < T.ring.inner - 1 ? a0 : a0 + Math.sign(diff) * Math.min(Math.abs(diff), 0.7);
      return { x: T.c.x + Math.sin(a) * T.ring.inner, z: T.c.z + Math.cos(a) * T.ring.inner };
    }
    for (const c of solid) {
      if (toSegment(c.x, c.z, p.x, p.z, x, z) >= c.r + A.radius + 0.1) continue;
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
      const cx = c.x - p.x, cz = c.z - p.z, off = cx * uz - cz * ux, side = off >= 0 ? -1 : 1, R = c.r + A.radius + 0.5;
      return { x: c.x + uz * side * R, z: c.z - ux * side * R };
    }
    return { x, z };
  };

  return (dt) => {
    inp.wishX = inp.wishZ = 0; inp.jumpPressed = false; inp.action = false;
    if (F.state === 'out' || F.state === 'freed' || ctl.reel > 0) { dodge = null; if (F.state === 'out') goal = -1; return inp; }
    const p = ctl.pos, known = masher ? [] : balls(), roll = masher ? [] : rollers();
    const near = known.filter((b) => Math.hypot(p.x - b.x, p.z - b.z) < hitR + 0.35);
    const rolling = roll.filter((r) => inPath(r, p.x, p.z, 0.35));
    const spot = goalSpot();

    // ---- a roller coming: step aside if there's time, else jump it as it comes
    if (rolling.length) {
      const r = rolling[0], rx = p.x - r.x, rz = p.z - r.z, ahead = rx * r.dx + rz * r.dz, off = rx * r.dz - rz * r.dx;
      const arrive = (ahead - r.r - body) / r.speed;
      let aside = null;
      if (arrive > 0.45) {
        for (const side of [Math.sign(off) || 1, -(Math.sign(off) || 1)]) {
          const need = r.r + body + 0.6 - side * off, x = p.x + r.dz * side * need, z = p.z - r.dx * side * need;
          if (need / A.run + 0.16 < arrive && onFlat(x, z) && clear(p.x, p.z, x, z, 0.05) && !hops(p.x, p.z, x, z).length && !known.some((b) => Math.hypot(x - b.x, z - b.z) < hitR + 0.4)) { aside = { x, z }; break; }
        }
      }
      if (aside) go(aside.x, aside.z);
      else if (ctl.grounded && ahead - r.r - body <= r.speed * (0.12 + dt)) inp.jumpPressed = true;
      return inp;
    }
    // (out of a roller's way, and it hasn't gone by yet: stay out of it)
    const coming = roll.some((r) => (p.x - r.x) * r.dx + (p.z - r.z) * r.dz > -(r.r + 0.5));

    // ---- a snowball coming down on it: get clear, to the spot nearest the knot it can reach in time
    if (near.length) {
      // getting nowhere (up against something): another way
      stuck = dodge && ctl.speed < 1 ? stuck + dt : 0;
      if (stuck > 0.1) { banned.push([dodge.dx, dodge.dz]); dodge = null; stuck = 0; }
      if (!dodge || near.length !== seen || known.some((b) => Math.hypot(dodge.x - b.x, dodge.z - b.z) < hitR + 0.3)) dodge = pickDodge(near, known, roll);
      seen = near.length;
    } else { dodge = null; seen = 0; banned.length = 0; }
    let target = dodge;
    if (!target && spot) {
      const at = Math.hypot(p.x - spot.x, p.z - spot.z);
      if (at < 0.3 && F.nearKnot(ctl) >= 0) {
        // at the knot: kneel (or keep kneeling) while nothing is coming at it
        if (F.kneel == null) inp.action = true;
        return inp;
      }
      // on the way: wait where it stands rather than walk under a ball about to land
      const w = route(spot.x, spot.z), dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1;
      const under = known.some((b) => { for (let s = 0.3; s <= Math.min(d, 3); s += 0.3) if (s / A.run < b.t + 0.1 && Math.hypot(p.x + (dx / d) * s - b.x, p.z + (dz / d) * s - b.z) < hitR + 0.3) return true; return false; });
      if (under || coming) return inp;
      target = w;
      go(target.x, target.z, w === spot || (w.x === spot.x && w.z === spot.z) ? 0.9 : 0);
    } else if (target) go(target.x, target.z);
    // ---- hop the ropes in the way
    const wl = Math.hypot(inp.wishX, inp.wishZ);
    if (ctl.grounded && wl > 0.2) {
      const v = Math.max(ctl.speed, 1), ux = inp.wishX / wl, uz = inp.wishZ / wl, r = ropesAcross(T, taut(), p.x, p.z, ux, uz, 2, A.stepUp)[0];
      if (r && r.s <= 0.45 + v * 0.13 && r.s >= Math.min(0.35, 0.25 + v * 0.05)) inp.jumpPressed = true;
      else if (r && r.s < 0.45 && ctl.speed < 1) inp.jumpPressed = true; // (up against it)
    }
    return inp;
  };
}
