// How a town's people move (Phase 22.4): the walks of town-people.js walked there and back, everybody easing
// aside for you, looking up as you come near, and going in at dusk. Pure: no three.js, no DOM, so
// tools/check.mjs can walk them all day in Node. ashore/town-folk-art.js draws what it says.
//   new Crowd(level, people)      people: placePeople's
//   crowd.settle(night, me)       as you step ashore: whoever is out at this hour, nobody seen going in
//   crowd.update(dt, me, night, sees)   each frame. `me`: { x, y, z }; `sees(P)`: is that person in your view
//                                 (they come out and go in only where you aren't looking)
//   crowd.beside(me)               the nearest person you could speak to, or null
//   crowd.hold(P, s)              P stops and faces you for `s` seconds (they are talking)
// Each person P (crowd.list) keeps its place in P.now: { x, y, z, yaw, head (turned toward you), stride (the
// walk's phase), go (0 standing … 1 walking), wave, lamp (0 … 1), out, window, late (where they are after dark),
// sit (how high what they sit on is; 0: on their feet) }. `turns` counts who has come, gone or changed places.
// Nobody has a collider (but the two in the bull ring: town-people.js bodiesOf): they step round you, and a walk that has no room to is stood still until you move on.
import { damp, dampAngle, headingOf, wrapAngle, clamp, smoothstep } from '../util.js';
import { BODY, roomAt } from '../town-people.js';

/**
 * How near you they notice (`look`), how near you may speak to them (`talk`; `hail`: to somebody in a pool or up on a roof), how far a walker goes round you
 * (`round`, from `ahead` before to past), how near is too near (`touch`), how far off you must be for anyone to come out or
 * go in (`change`; `far`: even while you look), the hour they do (`dusk`: how dark, on and off), and how fast a lamp comes up.
 */
export const CROWD = { look: 5, talk: 2.3, hail: 3.6, round: 0.78, ahead: 2.0, touch: 0.62, change: 16, arrive: 3, far: 45, dusk: [0.45, 0.55], right: 0.3, wave: 9 };
const SHOULDER = 0.46; // a walker keeps this far from you, whatever happens
const STRIDE = 7.2;   // the walk's phase a metre (a child's shorter legs go by their size)

export class Crowd {
  constructor(level, people) {
    this.level = level;
    this.t = 0;
    this.list = people.map((P, i) => {
      const Q = { ...P, i, at: 0, dir: 1, wait: P.route ? (i * 1.7) % (P.rest || 1) : 0, side: 0, off: 0, dx: 0, dz: 0, held: 0, len: 0, legs: null };
      if (P.route) {
        Q.legs = [];
        for (let k = 1; k < P.route.length; k++) { const a = P.route[k - 1], b = P.route[k], l = Math.hypot(b.x - a.x, b.z - a.z); if (l > 1e-3) { Q.legs.push({ a, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l, l, s: Q.len }); Q.len += l; } }
        Q.at = (Q.len * ((i * 0.37) % 1));
        if (i % 2) Q.dir = -1;
        Q.wait = 0;
      }
      Q.now = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, head: 0, stride: i, go: 0, wave: 0, lamp: 0, out: true, window: false, late: false, sit: P.sit || 0 };
      return Q;
    });
  }

  settle(night, me) {
    this.dark = night > CROWD.dusk[0];
    for (const P of this.list) { this.turn(P); P.now.lamp = this.dark ? 1 : 0; if (P.route) { this.walk(P, 0, me); P.now.yaw = P.want; } }
  }

  /** P as this hour has them: out or in, Grandma at her step or her window, and whoever goes to a fire after dark (`eve`) there or where they are by day. */
  turn(P) {
    P.now.out = P.night || !this.dark;
    this.turns = (this.turns || 0) + 1;
    if (!P.window && !P.eve) return;
    const S = this.dark ? P.window || P.eve : P;
    P.now.window = this.dark && !!P.window;
    P.dx = P.dz = 0;
    Object.assign(P.now, { x: S.x, y: S.y, z: S.z, yaw: S.yaw, head: 0, late: this.dark, sit: S.sit || 0 });
  }

  update(dt, me, night, sees = () => true) {
    this.t += dt;
    // (nobody goes, or comes, while you would see it: not where they are, nor, for whoever sits by a fire after dark, where they turn up)
    const unseen = (S, near) => { const r = Math.hypot(S.x - me.x, S.z - me.z); return r > CROWD.far || (r > near && !sees({ now: S })); };
    if (this.dark ? night < CROWD.dusk[0] : night > CROWD.dusk[1]) this.dark = !this.dark;
    for (const P of this.list) {
      const N = P.now, d = Math.hypot(N.x - me.x, N.z - me.z), level = Math.abs(N.y - me.y) < 2.5;
      if ((N.out !== (P.night || !this.dark) || ((P.window || P.eve) && N.late !== this.dark)) && unseen(N, CROWD.change) && (!P.eve || unseen(this.dark ? P.eve : P, CROWD.arrive))) this.turn(P);
      N.lamp = damp(N.lamp, this.dark ? 1 : 0, 1.2, dt);
      if (!N.out) continue;
      P.held = Math.max(0, P.held - dt);
      if (P.route) this.walk(P, dt, me); else this.stand(P, dt, me, d);
      // they look up as you come near, no further round than a neck goes
      const to = level && d < CROWD.look ? wrapAngle(headingOf(me.x - N.x, me.z - N.z) - N.yaw) : 0;
      N.head = damp(N.head, Math.abs(to) < 1.9 ? clamp(to, -1.05, 1.05) : 0, 6, dt);
      N.wave = damp(N.wave, P.wave && level && d < CROWD.wave && d > CROWD.talk ? 1 : 0, 4, dt);
    }
  }

  /** Somebody standing: a step back if you walk into them, where there is room, and round to you while they talk. */
  stand(P, dt, me, d) {
    const N = P.now, S = N.late && P.eve ? P.eve : P;
    if (N.window) return;
    N.go = damp(N.go, 0, 8, dt);
    // (where they'd be if you weren't there, pushed out of your way)
    let wx = 0, wz = 0;
    const px = S.x - me.x, pz = S.z - me.z, pd = Math.hypot(px, pz);
    if (pd < CROWD.touch && Math.abs(S.y - me.y) < 1.5 && P.kind !== 'grandma' && !P.perch && !N.sit) {   // (nobody steps back off a wall, or gets up from a log)
      const a = pd > 0.05 ? headingOf(px, pz) : S.yaw;
      for (const t of [0, 0.7, -0.7, 1.4, -1.4]) {
        const x = me.x + Math.sin(a + t) * CROWD.touch, z = me.z + Math.cos(a + t) * CROWD.touch;
        if (P.kind !== 'sable' && !roomAt(this.level, x, z, BODY.r - 0.06)) continue;
        wx = x - S.x; wz = z - S.z;
        break;
      }
    }
    const was = [P.dx, P.dz];
    P.dx = damp(P.dx, wx, 9, dt); P.dz = damp(P.dz, wz, 9, dt);
    if ((P.dx || P.dz) && P.kind !== 'sable' && !roomAt(this.level, S.x + P.dx, S.z + P.dz, BODY.r - 0.1)) { P.dx = was[0]; P.dz = was[1]; }
    N.x = S.x + P.dx; N.z = S.z + P.dz;
    N.y = P.dx || P.dz ? (P.kind === 'sable' ? S.y : this.level.groundAt(N.x, N.z)) : S.y;
    const moved = Math.hypot(P.dx - was[0], P.dz - was[1]);
    if (moved > 1e-4) { N.stride += (moved * STRIDE) / (P.look.size || 1); N.go = Math.max(N.go, Math.min(0.7, moved / Math.max(dt, 1e-4))); }
    const to = headingOf(me.x - N.x, me.z - N.z), far = N.sit ? 0.3 : 1.2;
    N.yaw = dampAngle(N.yaw, P.held > 0 && d < CROWD.look && !P.still ? S.yaw + clamp(wrapAngle(to - S.yaw), -far, far) : S.yaw, 4, dt);
  }

  /** Where P's walk is at `s` along it: the point, which way it runs, and the leg. */
  point(P, s) {
    let L = P.legs[0];
    for (const K of P.legs) if (s >= K.s) L = K;
    const k = clamp(s - L.s, 0, L.l);
    return { x: L.a.x + L.ux * k, z: L.a.z + L.uz * k, ux: L.ux, uz: L.uz };
  }

  walk(P, dt, me) {
    const N = P.now, A = this.point(P, P.at), ux = A.ux * P.dir, uz = A.uz * P.dir, rx = -uz, rz = ux;   // (rx, rz: their right hand)
    let pace = 0;
    if (P.held > 0) { /* talking */ } else if (P.wait > 0) P.wait -= dt; else pace = P.pace;
    // you, as they see you: how far ahead along their way, and how far to their right
    const mx = me.x - A.x, mz = me.z - A.z, on = mx * ux + mz * uz, over = mx * rx + mz * rz, close = Math.abs(on) < CROWD.ahead && Math.abs(over) < 1.7 && Math.abs(N.y - me.y) < 1.5;
    let want = this.room(P, A, CROWD.right, rx, rz) && this.level.paveAt(A.x + rx * CROWD.right, A.z + rz * CROWD.right) ? CROWD.right : 0;   // (round you they may step on the grass)
    if (close) {
      const k = 1 - smoothstep(0.5, CROWD.ahead, Math.abs(on)), sides = over > want ? [-1, 1] : [1, -1];
      if (P.side && Math.abs(over) < 0.5) sides.sort((a) => (a === P.side ? -1 : 1));   // (having picked a side, keep to it)
      P.side = 0;
      for (const s of sides) {
        const o = over + s * CROWD.round;
        if ((s > 0 ? o <= want : o >= want)) { P.side = s; break; }           // (already past you on that side)
        if (Math.abs(o) < 1.7 && this.room(P, A, o, rx, rz) && this.room(P, this.point(P, clamp(P.at + P.dir * 0.8, 0, P.len)), o, rx, rz)) { want += (o - want) * k; P.side = s; break; }
      }
      // no room to go round: they wait for you, unless they are already past
      if (!P.side && on > -0.2 && on < 1.3) pace = 0;
      if (Math.hypot(me.x - N.x, me.z - N.z) < CROWD.touch && on > 0) pace = 0;
    } else P.side = 0;
    const off = damp(P.off, want, 5, dt);
    if (this.room(P, A, off, rx, rz)) P.off = off; else P.off = damp(P.off, 0, 8, dt);
    N.go = damp(N.go, pace ? 1 : 0, 7, dt);
    P.at += pace * N.go * dt * P.dir;
    if (P.at <= 0 || P.at >= P.len) { P.at = clamp(P.at, 0, P.len); if (pace) { P.dir *= -1; P.off *= -1; P.wait = P.rest; } }
    const B = this.point(P, P.at), sx = -B.uz * P.dir, sz = B.ux * P.dir, x = B.x + sx * P.off, z = B.z + sz * P.off, step = Math.hypot(x - N.x, z - N.z);
    // (round a corner their shoulder's width swings with the way: no faster than a quick step, so nobody jumps)
    const move = dt ? Math.min(step * (1 - Math.exp(-14 * dt)), (P.pace + 1.2) * dt) : step, k = step > 1e-6 ? move / step : 0;
    let nx = N.x + (x - N.x) * k, nz = N.z + (z - N.z) * k;
    // (and never through you: what would bring them nearer than a shoulder's width slides round instead)
    const ox = nx - me.x, oz = nz - me.z, od = Math.hypot(ox, oz);
    if (dt && od < SHOULDER && Math.abs(N.y - me.y) < 1.5) {
      const px = od > 1e-3 ? me.x + (ox / od) * SHOULDER : N.x, pz = od > 1e-3 ? me.z + (oz / od) * SHOULDER : N.z, out = Math.hypot(px - N.x, pz - N.z), g = Math.min(1, (5.6 * dt) / Math.max(out, 1e-6));
      nx = N.x + (px - N.x) * g; nz = N.z + (pz - N.z) * g;
      if (!roomAt(this.level, nx, nz, BODY.r - 0.06)) { nx = N.x; nz = N.z; }
    }
    if (dt) N.stride += (move * STRIDE) / Math.sqrt(P.look.size || 1);
    N.x = nx; N.z = nz; N.y = this.level.groundAt(nx, nz);
    P.want = P.held > 0 ? headingOf(me.x - N.x, me.z - N.z) : headingOf(B.ux * P.dir, B.uz * P.dir);
    N.yaw = dampAngle(N.yaw, P.want, 6, dt);
  }

  /** Is there room `o` to the right of their way at A? (Nobody steps off the paving into a wall, or off the quay.) */
  room(P, A, o, rx, rz) { return Math.abs(o) < 0.02 || roomAt(this.level, A.x + rx * o, A.z + rz * o, BODY.r - 0.06); }

  hold(P, s) { P.held = Math.max(P.held, s); }

  /** The nearest of them you could speak to where you stand: out, near enough and on your level. `ok(P)`: who counts. */
  beside(me, ok = null) {
    let best = null, bd = Infinity;
    for (const P of this.list) {
      const N = P.now, d = Math.hypot(N.x - me.x, N.z - me.z);
      if (N.out && d < bd && d < (P.fixed ? CROWD.hail : CROWD.talk) && Math.abs(N.y - me.y) < (P.fixed ? 5 : 1.8) && (!ok || ok(P))) { best = P; bd = d; }
    }
    return best;
  }
}
