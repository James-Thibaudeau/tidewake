// How High keeps up when frames run slow: the scene is drawn a little smaller, a step at a time, and comes back
// slowly (docs/rendering-plan.md, 25.10). This is the rule, as sums over how long frames take; fx.js feeds it the running game's
// frames (keepPace) and pipeline.js draws at the size it says (drawAt). Only a setting with a `least` in tiers.js has it.
//
// It never sees what a frame costs, only how long it was until the next one, and a screen shows a new picture only so often. So:
//
//   slow     is a second and a half in which frames took over PACE.slow times the goal, twice running. A step down. While it stays slow, another
//            each second and a half, to the least size
//   a hitch  (one long frame among short ones), a gap (a hidden tab, a level being built), a cut and a resize are not slow: they are left out
//   back up  is a try, as nothing says beforehand how much room there is: a step after PACE.calm seconds without trouble. If it runs slow within a
//            minute it goes back down, and the next try waits twice as long, up to PACE.most. So it can't go to and fro
//   no use   a screen that shows 30 or 50 pictures a second, or a page that is busy with something other than drawing, is no quicker for a smaller
//            picture. If the least size hasn't helped, the whole size comes straight back, and that pace is taken as it is for a while (PACE.take)
//
// No three.js here: tools/check.mjs plays it against made-up machines and screens (the `render` check).

export const PACE = {
  goal: 1 / 60,   // s a frame: a faster screen is no reason to draw less
  slow: 1.12,     // over this many times the goal is slow (54 frames a second)…
  fine: 1.05,     // …and up to this many is no trouble at all: between the two it stays as it is
  step: 0.05,     // of the canvas's width and height: an eighth of the pixels or so
  look: 1.5,      // s of frames a judgement is made on…
  frames: 20,     // …and at least this many
  rest: 1,        // s left out after a cut, a resize, a gap or a step
  gap: 0.5,       // s: longer than this isn't a frame
  hitch: 2.5,     // nor is one this many times as long as most of those round it (and over a twentieth of a second)
  calm: 20, trial: 60, most: 320, // s: without trouble before a try; how soon after one trouble is its fault; the longest wait
  use: 0.93,      // the least size has to bring a frame's time down to this much of what it was, or it was no use
  take: 120,      // s a pace nothing helps is taken as it is; twice as long each time
};

/** The sizes there are between a setting's own and its least, largest first. */
export function sizesOf(whole, least, step = PACE.step) {
  const out = [whole];
  while (out[out.length - 1] - step > least - 1e-6) out.push(+(out[out.length - 1] - step).toFixed(4));
  return out;
}

/** How long a frame takes in a run of them, s: the mean, without the hitches. */
export function steady(times) {
  const s = [...times].sort((a, b) => a - b), top = Math.max(s[s.length >> 1] * PACE.hitch, 0.05 + 1e-3);
  let sum = 0, n = 0;
  for (const t of s) if (t <= top) { sum += t; n++; }
  return sum / n;
}

export class Pace {
  /** `whole`: the setting's own share of the canvas; `least`: as small as it may get. */
  constructor(whole, least) {
    this.sizes = sizesOf(whole, least);
    this.at = 0;          // which of them
    this.where = null;    // the scene it is about
    this.wait = PACE.calm; // s without trouble before the next try up
    this.tried = 0;       // s since the last try up, while it is still on trial (0: none is)
    this.calm = 0;
    this.slow = 0;        // slow looks running
    this.from = 0;        // how long frames took when it left the whole size, until it is known whether that helped
    this.taken = 0; this.takenFor = 0; this.takeNext = PACE.take; // a pace nothing helps, and for how long yet
    this.times = []; this.sum = 0; this.rest = PACE.rest;
  }

  /** The share of the canvas to draw at. */
  get draw() { return this.sizes[this.at]; }

  /** What has been seen so far is of something else: begin the look again. */
  cut() { this.times.length = 0; this.sum = 0; this.rest = PACE.rest; }

  /** A frame of the running game came `dt` seconds after the last; `where`: the scene in view. Returns the size to draw at. */
  frame(dt, where = null) {
    if (where !== this.where) { this.where = where; this.wait = PACE.calm; this.tried = 0; this.slow = 0; this.calm = 0; this.from = 0; this.cut(); return this.draw; }
    if (!(dt > 0) || dt > PACE.gap) { this.cut(); return this.draw; }
    if (this.rest > 0) { this.rest -= dt; return this.draw; }
    this.times.push(dt); this.sum += dt;
    if (this.sum >= PACE.look && this.times.length >= PACE.frames) {
      const spent = this.sum, mean = steady(this.times);
      this.times.length = 0; this.sum = 0;
      this.judge(mean, spent);
    }
    return this.draw;
  }

  judge(mean, spent) {
    if (this.taken && ((this.takenFor -= spent) <= 0 || mean < this.taken * 0.8)) this.taken = 0;
    const goal = Math.max(PACE.goal, this.taken), last = this.sizes.length - 1;
    if (mean <= goal * PACE.slow) {
      this.slow = 0; this.from = 0;
      if (this.tried && (this.tried += spent) > PACE.trial) { this.tried = 0; this.wait = PACE.calm; } // (it has held)
      this.calm = mean <= goal * PACE.fine ? this.calm + spent : 0;
      if (this.at > 0 && this.calm >= this.wait) { this.tried = 1e-6; this.go(this.at - 1); }
      return;
    }
    this.calm = 0;
    if (++this.slow < 2) return;
    if (this.at < last) {
      if (this.at === 0) this.from = mean;
      if (this.tried) { this.tried = 0; this.wait = Math.min(this.wait * 2, PACE.most); }
      this.go(this.at + 1);
      this.slow = 1; // (one more slow look is enough now)
    } else if (this.from) {
      if (mean > this.from * PACE.use) {
        this.taken = mean; this.takenFor = this.takeNext; this.takeNext = Math.min(this.takeNext * 2, PACE.take * 16);
        this.go(0); this.slow = 0;
      }
      this.from = 0; // (it helped: it stays, slow or not)
    }
  }

  go(at) { this.at = at; this.calm = 0; this.cut(); }
}
