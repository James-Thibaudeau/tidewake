// The crossing's scene (Phase 24.2: docs/feature-plan.md, "Crossing"): about a minute at sea in a long
// swell with nothing in sight, while the days go by on the calendar and the crew say a line or two.
// It is a scene, not a loading screen, and it is where the other sea is made live.
//
// The ship holds her course under full sail (nothing at the helm to do but look about). The haze closes
// in over the first seconds; once nothing can be seen the other sea is made live (far.js useSea) and the
// ship put on her run in to it: out, to the far sea's way in, arriving as the haze lifts on a smudge of
// land; home, in open water past the home sea's edge, and the scene ends in a fade at Port Haven's quay
// (far.js arrive). The calendar moves on by what far-rules.js says the crossing takes (crossingEnds).
// `at` is the edge it left: a voyage saved mid-crossing is saved there, in the sea it left.
import { FAR, WORLD_HALF, DAY_LENGTH } from './config.js';
import { damp, dampAngle, smoothstep, lerp } from './util.js';
import { outward, crossingEnds } from './far-rules.js';
import { FAR_TEXT } from './far-text.js';

// how close the haze comes in (metres to where it is thick, and where it starts)
const HAZE = { far: 240, near: 15 };

export class Crossing {
  /** `to`: 'far' | 'home'; `why`: 'turn' (you chose to) | 'stores' (the provisions ran out). */
  constructor(game, far, to, why) {
    const b = game.boat, st = game.state, C = FAR.crossing;
    this.game = game; this.far = far; this.to = to; this.why = why;
    this.at = { from: far.live, x: b.pos.x, z: b.pos.z, heading: b.heading };
    this.t = 0;
    // out: straight across the edge she is at; home: west, for the edge the far sea was come in by
    this.course = to === 'far' ? outward(b.pos.x, b.pos.z) : -Math.PI / 2;
    // the days the calendar is moved on by, besides the minute's own share of a day
    const end = crossingEnds(to, st.day, st.dayT);
    this.days = Math.max(0, end.day + end.dayT - (st.day + st.dayT) - C.seconds / DAY_LENGTH);
    this.added = 0;
    this.lines = [...FAR_TEXT.crossing[to === 'far' ? 'out' : 'home']];
    this.first = !st.far.trips; // (the first time over: land is a surprise)
    this.swapped = false; this.called = false; this.done = false;
  }

  /** Every frame of the scene (game.js, in place of the helm). */
  update(dt) {
    if (this.done) return;
    const g = this.game, b = g.boat, st = g.state, C = FAR.crossing;
    const t = (this.t += dt);
    // she holds her course across the swell, under full sail
    b.sailLevel = 2;
    b.rudder = damp(b.rudder, 0, 6, dt);
    b.heading = dampAngle(b.heading, this.course, 0.8, dt);
    b.speed = damp(b.speed, C.speed, 0.5, dt);
    b.push.set(0, 0);
    b.atEdge = false;
    b.pos.x += Math.sin(b.heading) * b.speed * dt;
    b.pos.z += Math.cos(b.heading) * b.speed * dt;
    // the days go by while nothing is in sight
    const want = this.days * smoothstep(C.close, C.seconds - C.lift, t);
    if (want > this.added) {
      st.dayT += want - this.added;
      this.added = want;
      while (st.dayT >= 1) { st.dayT -= 1; st.day++; }
    }
    // once the haze has closed in, the other sea
    if (!this.swapped && t >= C.close) this.swap();
    while (this.lines.length && t >= this.lines[0].at) {
      const l = this.lines.shift();
      if (l.sub) g.ui.banner(l.text, l.sub); else g.ui.toast(l.text, 'info');
    }
    if (this.to === 'far') this.far.crew.crossing(t, dt, C.seconds - C.lift); // (what his crew say on the way: far-crew.js)
    if (this.to === 'far' && !this.called && t >= C.seconds - C.lift + 3) {
      this.called = true;
      const wren = this.far.crew.has('wren'), land = FAR_TEXT.crossing[this.first ? 'first' : 'again'];
      g.ui.banner(land.text, land.sub);
      if (wren) this.far.crew.landfall(); else g.ui.toast(FAR_TEXT.crossing.land, 'info');
    }
    if (t >= C.seconds) { this.done = true; this.far.arrive(this); }
  }

  /** The other sea made live, and the ship put on her run in: she reaches it as the scene ends. */
  swap() {
    const g = this.game, b = g.boat, C = FAR.crossing, run = Math.max(0, C.seconds - this.t) * C.speed;
    this.swapped = true;
    if (this.to === 'far') {
      const W = FAR.wayIn;
      this.far.useSea('far');
      this.course = W.heading;
      b.pos.set(W.x - Math.sin(W.heading) * run, 0, W.z - Math.cos(W.heading) * run);
    } else {
      // open water past the home sea's west edge: the scene ends in a fade at Port Haven's quay
      this.far.useSea('home');
      this.course = Math.PI / 2;
      b.pos.set(-WORLD_HALF - 400 - run, 0, 0);
    }
    b.heading = this.course;
    b.speed = C.speed;
    b.wake.reset();
    g.streamer.buildAll(b.pos.x, b.pos.z);
  }

  /** The haze, after the sky has set the fog for the weather (game.js): in over the first seconds; out, it lifts at the end. */
  haze(fog) {
    const C = FAR.crossing, t = this.t;
    const k = smoothstep(0, C.close, t) * (this.to === 'far' ? 1 - smoothstep(C.seconds - C.lift, C.seconds, t) : 1);
    fog.far = lerp(fog.far, HAZE.far, k);
    fog.near = lerp(fog.near, HAZE.near, k);
  }
}
