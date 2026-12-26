// What a dive site's creatures do (Phase 23.5; who lives where and where each
// is put is dive-life.js, how they look dive-life-art.js). Pure JS, no three.js,
// so the game (dive-play.js) and the test diver (dive-pilot.js) play by the same
// rules; the art reads the state.
//
// DiveLife.update(dt, ctl, opts) runs after the controller each frame, as the
// crabs and gulls do, and hands back what happened (the same object each time):
//   seen     the kinds first seen close this frame: a card each (once a dive)
//   bumped   the jellyfish that bumped you
//   reared   the moray that has just come out to look at you: move
//   snapped  the moray that caught you standing; missed: the one that didn't
// opts: { quiet: nothing bumps (on a stalk, hauled up), overhead: a kind of the
// living sea's to pass over (dive-life.js, overheadFor) }.
//
// A jellyfish drifts up and down its line; two on a line mirror each other, so
// they pass in the middle and are at the two ends together. Touch one and it
// pushes you back from it. The moray watches its doorstep: stand there slower
// than a walk for DIVE.life.moray.wait s and it rears; `warn` s later it snaps
// at where you stood then, and if you are still there it pushes you straight
// out from its hole. Keep walking and it never so much as looks.
// The rest only look back. Each keeps what the art draws: `state`, `k` (0-1,
// how far through what it is doing), and for the ones that move `px, py, pz`
// and `face` (the way it heads, radians).
import { clamp, TAU } from '../util.js';
import { DIVE } from '../config.js';

const BAND = 1.2;   // a bumper leaves alone whoever is this far above or below its sand
const TURN = 3.2;   // seconds what is under the lip of the Deep takes to turn over
const PASS = 16;    // seconds one of the living sea's takes to pass overhead

/** Where along its line (0-1) a jellyfish is after `ahead` more seconds. */
export function jellyAt(j, ahead = 0) {
  const u = (((j.u + (ahead * j.speed) / j.len) % 2) + 2) % 2;
  return u < 1 ? u : 2 - u;
}

export class DiveLife {
  /** level: `life` (dive-life.js), groundAt; P: the DIVE constants. */
  constructor(level, P = DIVE) {
    this.level = level;
    this.P = P;
    const F = P.life, life = level.life || { list: [], jellies: [], morays: [] };
    this.lines = life.jellies.map((l) => ({ ...l, len: Math.hypot(l.bx - l.ax, l.bz - l.az) || 1 }));
    // a jellyfish: u, where on its round it is (0-2: out and back); s, how far along its line (0-1); puff (1 → 0), just after a bump
    this.jellies = this.lines.flatMap((l) => Array.from({ length: l.n || 1 }, (_, k) => {
      const j = { id: `${l.id}-${k}`, line: l, len: l.len, speed: F.jelly.speed, u: (l.start * 2 + k) % 2, s: 0, x: 0, y: l.y + F.jelly.float, z: 0, puff: 0 };
      this.placeJelly(j);
      return j;
    }));
    // the moray: state 'in' | 'rear' | 'snap' | 'back'; k, how far out of its hole it is (0-1); still, seconds you have stood on its doorstep
    this.morays = life.morays.map((m) => ({ ...m, state: 'in', k: 0, t: 0, still: 0, aim: { x: 0, z: 0 }, hit: false }));
    this.cards = life.list.map((c) => ({ ...c, state: 'rest', k: 0, t: 0, u: 0, cool: 0, seen: false, px: c.x, py: c.y, pz: c.z, face: c.yaw || 0, roll: 0, near: false }));
    for (const c of this.cards) if (c.kind === 'seal') { c.state = 'far'; c.a = 1; c.py = c.y + F.seal.high; c.px = c.x + (c.ring || F.seal.ring); }
    this.over = null;   // one of the living sea's passing overhead: { kind, u (0-1 across), a (its heading), off }
    this.overT = 6;
    this.passes = 0;
    this.grace = 0;
    this.ev = { seen: [], bumped: null, reared: null, snapped: null, missed: null };
  }

  placeJelly(j) {
    const l = j.line;
    j.s = jellyAt(j);
    j.x = l.ax + (l.bx - l.ax) * j.s; j.z = l.az + (l.bz - l.az) * j.s;
  }

  /** Will the spot `s` (0-1) along line `l` stay more than `gap` m from every jellyfish on it for the next `secs` s? */
  lineClear(l, s, secs, gap) {
    for (const j of this.jellies) {
      if (j.line.id !== l.id) continue;
      for (let t = 0; t <= secs + 1e-6; t += 0.1) if (Math.abs(jellyAt(j, t) - s) * j.len < gap) return false;
    }
    return true;
  }

  /** The card of `kind` here, if the site has one. */
  card(kind) { return this.cards.find((c) => c.kind === kind) || null; }

  update(dt, ctl, opts = {}) {
    const ev = this.ev, p = ctl?.pos || null, quiet = !!opts.quiet;
    ev.seen.length = 0; ev.bumped = ev.reared = ev.snapped = ev.missed = null;
    this.grace -= dt;
    for (const j of this.jellies) this.stepJelly(j, dt, ctl, p, quiet);
    for (const m of this.morays) this.stepMoray(m, dt, ctl, p, quiet);
    for (const c of this.cards) this.stepCard(c, dt, p);
    this.stepOver(dt, opts.overhead || null);
    return ev;
  }

  stepJelly(j, dt, ctl, p, quiet) {
    const J = this.P.life.jelly, F = this.P.life;
    j.u = (j.u + (j.speed * dt) / j.len) % 2;
    this.placeJelly(j);
    j.puff = Math.max(0, j.puff - dt * 1.4);
    if (!ctl || quiet || this.grace > 0) return;
    const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz), y = j.line.y;
    if (d > J.touch || p.y > y + J.over || p.y < y - BAND) return;
    // straight back from it; from right on top of it, back the way you face
    let kx = dx, kz = dz, kl = d;
    if (kl < 0.05) { kx = -Math.sin(ctl.yaw); kz = -Math.cos(ctl.yaw); kl = 1; }
    ctl.knock(kx / kl, kz / kl, F.push, F.hop, F.reel);
    this.grace = F.grace;
    j.puff = 1;
    this.ev.bumped = j;
  }

  /** Is someone at p on moray m's doorstep (`pad` m more of it)? */
  onStep(m, p, pad = 0) { return Math.hypot(p.x - m.dx, p.z - m.dz) < this.P.life.moray.r + pad && Math.abs(p.y - m.y) < BAND; }

  stepMoray(m, dt, ctl, p, quiet) {
    const M = this.P.life.moray, F = this.P.life;
    const here = !!p && !quiet && this.onStep(m, p);
    if (m.state === 'in') {
      m.k += (0 - m.k) * Math.min(1, dt * 6);
      m.still = here && Math.hypot(ctl.vel.x, ctl.vel.z) < M.still ? m.still + dt : 0;
      if (m.still >= M.wait) { m.state = 'rear'; m.t = 0; m.still = 0; m.aim.x = p.x; m.aim.z = p.z; this.ev.reared = m; }
    } else if (m.state === 'rear') {
      m.k += (0.55 - m.k) * Math.min(1, dt * 8);
      if ((m.t += dt) < M.warn) return;
      // it snaps at where you stood when it came out: still there, and you are pushed straight out from the hole
      m.state = 'snap'; m.t = 0;
      m.hit = !!p && !quiet && this.grace <= 0 && this.onStep(m, p, 0.2) && Math.hypot(p.x - m.aim.x, p.z - m.aim.z) < M.touch;
      if (m.hit) { ctl.knock(m.fx, m.fz, F.push, F.hop, F.reel); this.grace = F.grace; this.ev.snapped = m; } else this.ev.missed = m;
    } else if (m.state === 'snap') {
      m.k += (1 - m.k) * Math.min(1, dt * 22);
      if ((m.t += dt) > 0.3) { m.state = 'back'; m.t = 0; }
    } else {
      m.k += (0 - m.k) * Math.min(1, dt * 3);
      if ((m.t += dt) > 2.5) m.state = 'in';
    }
  }

  /** One of the eight: what it does as you come near, and whether that is seeing it. */
  stepCard(c, dt, p) {
    const F = this.P.life, N = F.near[c.kind];
    const d = p ? Math.hypot(p.x - c.x, p.z - c.z) : Infinity, level = !!p && Math.abs(p.y - c.gy) < F.tall;
    // (`watch`: seen only from one spot, however far off it is itself: the eye at the lip of the Deep)
    const near = (c.near = level && (c.watch ? Math.hypot(p.x - c.watch.x, p.z - c.watch.z) < c.watch.r : d < N));
    const see = () => { if (!c.seen) { c.seen = true; this.ev.seen.push(c.kind); } };
    c.cool = Math.max(0, c.cool - dt);
    switch (c.kind) {
      case 'shoal':
        // it parts round you and closes behind (the art moves the fish: k is how far it has parted)
        c.k += ((level && d < c.r + 0.7 ? 1 : 0) - c.k) * Math.min(1, dt * 4);
        if (near) see();
        break;
      case 'seahorses': case 'turtleAsleep':
        // they stay where they are: the seahorses turn away, the turtle opens one eye if you come very close
        c.k += ((level && d < N * 0.6 ? 1 : 0) - c.k) * Math.min(1, dt * 3);
        if (near) see();
        break;
      case 'clam':
        // it shuts, quickly, and opens again slowly once you have gone
        if (near) { c.state = 'shut'; c.t = 0; }
        else if (c.state === 'shut' && d > N + 1.5 && (c.t += dt) > 2) c.state = 'rest';
        c.k = clamp(c.k + (c.state === 'shut' ? dt / 0.22 : -dt / 1.6), 0, 1);
        if (c.state === 'shut' && c.k >= 1) see();
        break;
      case 'ray':
        // it lifts off the sand, flies a round and settles where it lay
        if (c.state === 'rest' && near && c.cool <= 0) { c.state = 'fly'; c.u = 0; see(); }
        if (c.state === 'fly') {
          c.u += dt / 5;
          if (c.u >= 1) { c.u = 0; c.state = 'rest'; c.cool = 3; }
        }
        this.placeRay(c);
        break;
      case 'octopus':
        // the colour of its rock; then it isn't (k: how red), and then it is gone, and back when you have been away a while
        if (c.state === 'rest' && near) c.state = 'flush';
        if (c.state === 'flush') { c.k = Math.min(1, c.k + dt / 0.9); if (c.k >= 1) { see(); c.state = 'jet'; c.u = 0; } }
        else if (c.state === 'jet') { c.u = Math.min(1, c.u + dt / 1.5); if (c.u >= 1) { c.state = 'gone'; c.t = 14; } }
        else if (c.state === 'gone') { if ((c.t -= dt) <= 0 && d > 6) { c.state = 'rest'; c.k = 0; c.u = 0; } }
        // (it jets away from the way, and up)
        c.px = c.x + (c.sx || 0) * c.u * 7; c.pz = c.z + (c.sz || 0) * c.u * 7; c.py = c.y + 0.55 + c.u * (2 - c.u) * 1.6;
        c.face = Math.atan2(c.sx || 0, c.sz || 1);
        break;
      case 'seal': this.stepSeal(c, dt, p, d); break;
      case 'eye':
        // down the dark it opens, rising to just under the lip, looks, and sinks shut again
        // (at the lip of the Deep it is a long way down and stays there: something enormous turns over (u, 0-1), one eye
        // opens, looks, and closes, once: then it is gone)
        if (c.state === 'rest' && near && c.cool <= 0) c.state = c.deep ? 'turn' : 'open';
        if (c.state === 'turn') { c.u = Math.min(1, c.u + dt / TURN); if (c.u >= 1) c.state = 'open'; }
        if (c.state === 'open') { c.k = Math.min(1, c.k + dt / 1.5); if (c.k >= 1) { see(); c.state = 'look'; c.t = 2.2; } }
        else if (c.state === 'look') { if ((c.t -= dt) <= 0) c.state = 'close'; }
        else if (c.state === 'close') { c.k = Math.max(0, c.k - dt / 0.8); if (c.k <= 0) { c.state = c.once ? 'gone' : 'rest'; c.cool = 25; } }
        else if (c.state === 'gone') c.t += dt;
        c.py = c.deep ? c.y : c.y + (c.gy - 0.7 - c.y) * c.k * (2 - c.k);
        break;
      default: break;
    }
  }

  /** A ray on its round: a circle from where it lies, out on the side away from the way and back. */
  placeRay(c) {
    const a = c.u * TAU, R = c.round || 2.2, sx = c.sx || 1, sz = c.sz || 0;
    c.px = c.x + sx * R * (1 - Math.cos(a)) + sz * R * Math.sin(a);
    c.pz = c.z + sz * R * (1 - Math.cos(a)) - sx * R * Math.sin(a);
    c.py = c.y + 0.06 + Math.sin(Math.PI * c.u) ** 0.7 * 1.3;
    // (it heads along the circle; at rest, as it was laid)
    c.face = c.state === 'fly' ? Math.atan2(sx * Math.sin(a) + sz * Math.cos(a), sz * Math.sin(a) - sx * Math.cos(a)) : c.yaw;
    c.k = c.state === 'fly' ? Math.min(1, Math.min(c.u, 1 - c.u) * 8) : 0;
  }

  /**
   * The seal: round its ring of open water until you come under it; then down to
   * your helmet to look (that is seeing it), a turn round you to show off, and
   * away again for a while.
   */
  stepSeal(c, dt, p, d) {
    const S = this.P.life.seal, ring = c.ring || S.ring;
    let tx = c.px, ty = c.py, tz = c.pz, speed = 3.2;
    if (!p) c.state = 'far';
    if (c.state === 'far') {
      c.a += (dt * 2.4) / ring;
      tx = c.x + Math.cos(c.a) * ring; tz = c.z + Math.sin(c.a) * ring; ty = c.y + S.high + Math.sin(c.a * 3) * 0.5;
      if (p && c.cool <= 0 && d < this.P.life.near.seal && p.y < c.gy + this.P.life.tall) c.state = 'come';
    }
    if (c.state === 'come' || c.state === 'look') {
      // a little way off your faceplate, on the side it came from
      let ox = c.px - p.x, oz = c.pz - p.z;
      const ol = Math.hypot(ox, oz) || 1;
      ox /= ol; oz /= ol;
      tx = p.x + ox * 1.3; tz = p.z + oz * 1.3; ty = p.y + 1.45; speed = 5;
      if (c.state === 'come' && Math.hypot(tx - c.px, ty - c.py, tz - c.pz) < 0.3) { c.state = 'look'; c.t = S.look; if (!c.seen) { c.seen = true; this.ev.seen.push('seal'); } }
      else if (c.state === 'look' && (c.t -= dt) <= 0) { c.state = 'show'; c.u = 0; c.a0 = Math.atan2(oz, ox); }
    }
    if (c.state === 'show') {
      // once round you, rolling over as it goes
      c.u += dt / 3.2;
      const a = c.a0 + c.u * TAU;
      tx = p.x + Math.cos(a) * 1.9; tz = p.z + Math.sin(a) * 1.9; ty = p.y + 1.3 + Math.sin(c.u * TAU) * 0.7; speed = 6;
      if (c.u >= 1) { c.state = 'far'; c.cool = S.rest; c.a = Math.atan2(c.pz - c.z, c.px - c.x); }
    }
    const dx = tx - c.px, dy = ty - c.py, dz = tz - c.pz, dl = Math.hypot(dx, dy, dz), step = Math.min(dl, speed * dt);
    if (dl > 1e-4) { c.px += (dx / dl) * step; c.py += (dy / dl) * step; c.pz += (dz / dl) * step; }
    // it looks where it swims; looking at you, at you
    const fx = c.state === 'look' ? p.x - c.px : dx, fz = c.state === 'look' ? p.z - c.pz : dz;
    c.speed = dt > 0 ? step / dt : 0;
    if (Math.hypot(fx, fz) > 0.05) { const want = Math.atan2(fx, fz); c.face += Math.atan2(Math.sin(want - c.face), Math.cos(want - c.face)) * Math.min(1, dt * 6); }
    c.roll = c.state === 'show' ? c.u * TAU : c.roll * Math.max(0, 1 - dt * 4);
    c.k = c.state === 'look' ? 1 : 0;
  }

  /** One of the living sea's, overhead: across the site every so often while you are down. */
  stepOver(dt, kind) {
    if (!kind) { this.over = null; return; }
    if (this.over) {
      this.over.u += dt / PASS;
      if (this.over.u >= 1) { this.over = null; this.overT = 30 + (this.passes % 3) * 9; }
    } else if ((this.overT -= dt) <= 0) {
      this.passes++;
      this.over = { kind, u: 0, a: this.passes * 2.4, off: ((this.passes * 7) % 5) - 2 };
    }
  }
}
