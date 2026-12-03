// The townsfolk during the run (docs/feature-plan.md, Phase 13), so the two docks are not
// empty: at Saltmarsh, a queue down the pier of those still waiting, who walk out to the
// boat as she takes them aboard and shuffle up behind; at Saffron Reach, a crowd on the
// beach by the jetty of those already safe, and each boatload walking ashore along it.
// One figure stands for a few people (`EACH`), so the crowds stay light. This file says
// where they stand and walk; eruption-folk-art.js draws them; eruption-run.js says how
// many and when.
import { ERUPTION } from './config.js';
import { islandHeight } from './island-forms.js';
import { FolkArt, lookOf } from './eruption-folk-art.js';
import { hash2, clamp, smoothstep } from './util.js';

const EACH = 2.5;            // people a figure stands for
const MAX = 36;              // figures at most on either side
const DECK = 1.63;           // the pier's planks over the sea
const WALK = 2.6;            // m/s
const STRIDE = 11.5;         // radians of the stride's phase per second, at that pace
const SIZE = 1.15;           // a little over life size, so a crowd reads from the sea
const WAVE_NEAR = 90;        // how close the boat comes before they wave

export class Folk {
  constructor(game) {
    this.game = game;
    this.art = null;     // built the first time the run starts
    this.A = null;       // the two piers' lines (pier()), while the run is on
    this.waiting = [];   // at Saltmarsh: { x, z, tx, tz, i, gone } (gone: walking out to the boat)
    this.safe = [];      // at Saffron Reach: the same
    this.taken = 0;      // figures gone aboard in this load so far
    this.id = 0;         // each figure's own number, for its colours and its sway
  }

  /** The pier's line at island I: where it starts and ends along the dock's bearing. */
  pier(I) {
    const D = I.dock, ux = Math.cos(D.angle), uz = Math.sin(D.angle);
    return { I, ux, uz, start: D.coastR * 0.9, end: D.endR - 2 };
  }
  /** A point `along` the dock's bearing from the island's centre and `across` it (+ to the side the boat lies). */
  spot(P, along, across) { return { x: P.I.x + P.ux * along - P.uz * across, z: P.I.z + P.uz * along + P.ux * across }; }
  /** What a figure stands on: the planks, or the ground. */
  floor(P, x, z) {
    const dx = x - P.I.x, dz = z - P.I.z, along = dx * P.ux + dz * P.uz, across = -dx * P.uz + dz * P.ux;
    const ground = islandHeight(P.I, x, z);
    return along > P.start - 1 && along < P.end + 3 && Math.abs(across) < 2.2 ? Math.max(DECK, ground) : ground;
  }

  /** Where the k-th of those waiting stands: three abreast down the pier from its end, then ashore round its root. */
  queueAt(P, k) {
    const row = Math.floor(k / 3), col = (k % 3) - 1, rows = Math.floor((P.end - P.start - 4) / 1.25);
    if (row < rows) return this.spot(P, P.end - 1.5 - row * 1.25, col * 1.15 + (hash2(k, 1, 5) - 0.5) * 0.3);
    return this.ashore(P, k - rows * 3, 2);
  }
  /** The k-th place in a crowd on the shore either side of the pier's root, on ground that is dry and not steep. */
  ashore(P, k, salt) {
    const I = P.I, out = [];
    for (let ring = 0; out.length <= k && ring < 14; ring++) for (let j = 0; j < 16 && out.length <= k; j++) {
      const side = j % 2 ? 1 : -1, across = side * (3.2 + Math.floor(j / 2) * 1.5 + hash2(ring, j, salt) * 0.6);
      const p = this.spot(P, P.start + 3 - ring * 1.6 - hash2(j, ring, salt + 1) * 0.7, across), h = islandHeight(I, p.x, p.z);
      if (h > 0.5 && h < 9 && Math.abs(islandHeight(I, p.x + 1, p.z) - islandHeight(I, p.x - 1, p.z)) < 1.4) out.push(p);
    }
    return out[Math.min(k, out.length - 1)] || this.spot(P, P.start, 0);
  }

  /** Everyone where they belong now, no walking (the run starting, or taken up after a load). */
  reset(run) {
    if (!this.art) this.art = new FolkArt(this.game.scene, MAX * 2 + 8);
    this.A = this.pier(run.A); this.B = this.pier(run.B);
    this.places = new Map();
    this.waiting = []; this.safe = []; this.taken = 0;
    this.target(run, true);
  }
  clear() { this.waiting = []; this.safe = []; this.A = null; this.art?.clear(); }

  /** The k-th place in a queue or crowd, worked out once. */
  place(kind, k) {
    const key = kind + k;
    if (!this.places.has(key)) this.places.set(key, kind === 'q' ? this.queueAt(this.A, k) : this.ashore(this.B, k, 9));
    return this.places.get(key);
  }

  /** How many figures each side should have, and where each should be heading. */
  target(run, now = false) {
    const E = run.E, S = run.sable, people = ERUPTION.people;
    const hers = S && (S.phase === 'toB' || (S.phase === 'landB' && !S.counted)) ? ERUPTION.carry : 0;
    const wait = clamp(Math.ceil((people - E.you - E.sable - run.aboard - hers) / EACH), 0, MAX) - this.taken;
    // those still waiting: drop from the back (Sable's people go from her own berth), join at the back
    let live = this.waiting.filter((f) => !f.gone);
    while (live.length > Math.max(0, wait)) this.waiting.splice(this.waiting.indexOf(live.pop()), 1);
    while (live.length < wait) { const p = this.place('q', live.length), f = this.figure(p, p); live.push(f); this.waiting.push(f); }
    live.forEach((f, k) => { const p = this.place('q', k); f.tx = p.x; f.tz = p.z; if (now) { f.x = p.x; f.z = p.z; } });
    // the safe: a new boatload walks ashore from the jetty's end
    const safe = clamp(Math.ceil((E.you + E.sable) / EACH), 0, MAX);
    while (this.safe.length > safe) this.safe.pop();
    while (this.safe.length < safe) {
      const k = this.safe.length, p = this.place('s', k), from = now ? p : this.spot(this.B, this.B.end - 1 - (k % 6) * 0.9, ((k % 3) - 1) * 1.1);
      this.safe.push(this.figure(from, p));
    }
  }

  /** A new figure at `from`, heading for `to`, with a look of its own. */
  figure(from, to) {
    const i = this.id++;
    return { x: from.x, z: from.z, tx: to.x, tz: to.z, i, gone: false, look: lookOf(i), walk: hash2(i, 3, 7) * 6.3, wave: 0 };
  }

  update(dt, time, run) {
    if (!this.A) return;
    const op = run.op, end = this.spot(this.A, this.A.end, 0);
    // taking them aboard: the front of the queue walks out to the end of the pier, one after another
    if (op?.kind === 'board') {
      const n = Math.ceil(ERUPTION.carry / EACH), due = Math.min(n, Math.ceil(((1 - op.t / ERUPTION.board.hold) / 0.6) * n));
      for (const f of this.waiting) if (this.taken < due && !f.gone) { f.gone = true; f.tx = end.x; f.tz = end.z; this.taken++; }
    } else this.taken = 0;
    // …and are gone once they get there
    this.waiting = this.waiting.filter((f) => !f.gone || Math.hypot(f.x - f.tx, f.z - f.tz) > 0.3);
    this.target(run);
    const boat = this.game.boat.pos, sea = this.spot(this.B, this.B.end + 60, 0), art = this.art;
    const draw = (f, P, look) => {
      const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz), step = Math.min(d, WALK * dt);
      if (d > 0.01) { f.x += (dx / d) * step; f.z += (dz / d) * step; }
      const walking = d > 0.2, yaw = walking ? Math.atan2(dx, dz) : Math.atan2(look.x - f.x, look.z - f.z);
      if (walking) f.walk += STRIDE * dt;
      // wavers wave at the boat while she is near, now and then, and not while walking
      const near = Math.hypot(boat.x - f.x, boat.z - f.z) < WAVE_NEAR;
      const want = !walking && f.look.waver && near && Math.sin(time * 0.5 + f.i * 2.3) > -0.2 ? 1 : 0;
      f.wave += clamp(want - f.wave, -dt * 3, dt * 3);
      const s = SIZE * (f.gone ? smoothstep(0.2, 1.4, d) : 1);
      art.draw(f.look, f.x, this.floor(P, f.x, f.z), f.z, yaw, s, walking ? f.walk : null, f.wave, time, f.i);
    };
    art.begin();
    for (const f of this.waiting) draw(f, this.A, boat);
    for (const f of this.safe) draw(f, this.B, sea);
    art.end();
  }
}
