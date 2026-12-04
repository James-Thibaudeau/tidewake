// The northern lights (Phase 16): on a clear night in the cold north the sky
// lights up for about three minutes, green at the foot and violet at the top.
// Nothing to do but look. It is an actor for the event director
// (sea-events.js) like the others, start(), update(dt, ctx), leave(), stop(),
// pos, size, done, but it has no place on the sea: it is the sky, so it
// stays with the boat, and it is seen as soon as it is bright (`bright`).
//
// It draws nothing itself. Each frame it tells the director how bright it is:
//   ctx.lights(k)   0-1: the sky dome's curtains (sky.js) and the green on the water (ocean.js)
// and `wake` is how far the boat's wake takes the light, in `wakeColor`.
//
// The rules for when it can begin and when it has to go are here too
// (auroraWeight, auroraHolds), so sightings.js only asks. Pure: no three.js
// and no DOM, so tools/check.mjs can run a whole display in Node.
import { AURORA } from './config.js';
import { smoothstep } from './util.js';

/** The green a wake takes under the lights: linear r, g, b. */
export const AURORA_WAKE = [0.35, 1.0, 0.62];

const fine = (weather) => AURORA.weather.includes(weather);

/** How likely the lights are (0 = can't happen): region 'cold' | 'temperate' | 'tropical', night 0-1, the weather's name. */
export function auroraWeight(region, night, weather) {
  return region === 'cold' && night > AURORA.begins && fine(weather) ? 0.8 : 0;
}

/** Can lights that are out stay out? They go with the night, with the weather, and when you sail south out of the cold. */
export function auroraHolds(region, night, weather) {
  return region === 'cold' && night >= AURORA.night && fine(weather);
}

export class Aurora {
  constructor() {
    this.pos = { x: 0, z: 0 };
    this.size = 0;
    this.done = true;
    this.k = 0;      // how bright, 0-1
    this.wake = 0;   // how much of it the boat's wake takes
    this.wakeColor = AURORA_WAKE;
    this.phase = 'dark';
  }

  /** Bright enough that nobody could miss it. */
  get bright() { return !this.done && this.k >= AURORA.seen; }

  start({ at, rng }) {
    this.pos.x = at.x; this.pos.z = at.z;
    this.life = AURORA.life[0] + rng() * (AURORA.life[1] - AURORA.life[0]);
    this.age = 0;
    this.k = 0; this.wake = 0;
    this.phase = 'swell';
    this.done = false;
  }

  leave() { if (!this.done) this.phase = 'fade'; }
  stop() { this.done = true; this.k = 0; this.wake = 0; this.phase = 'dark'; }

  /** ctx: { boat: { x, z }, region, night, weather, lights(k) } */
  update(dt, ctx) {
    if (this.done) return;
    // it is the sky: wherever the boat is, it is overhead
    this.pos.x = ctx.boat.x; this.pos.z = ctx.boat.z;
    this.age += dt;
    if (this.phase !== 'fade') {
      this.k = smoothstep(0, AURORA.swell, this.age);
      if (this.k >= 1) this.phase = 'ripple';
      if (this.age >= this.life - AURORA.fade || !auroraHolds(ctx.region, ctx.night, ctx.weather)) this.leave();
    } else {
      this.k -= dt / AURORA.fade;
      if (this.k <= 0) { ctx.lights(0); this.stop(); return; }
    }
    this.wake = this.k * AURORA.wake;
    ctx.lights(this.k);
  }
}
