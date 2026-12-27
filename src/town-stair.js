// The stair a town's main street can be (Phase 14.3: Lanternfall's lantern stair), step by step: one set of
// numbers for what is drawn (town-shapes.js), what you walk on (ashore/town-level.js, ashore/town-ways.js) and where
// its lanterns' posts stand (town-layout.js), so none of them can come away from the others or from the hill.
//   a flight up a street   lies on the hill as paving does: its treads tilt across with the ground, each edge just
//                          over the ground at its back, so nothing under it shows
//   a flight to a `top`    (the chapel's terrace, the bull ring's) is built up: level treads from the lowest of the ground at its foot
//                          to the top at one slope, coming up out of the paving where the hill is higher
// Pure: no three.js, no DOM.
import { QUAY } from './town-layout.js';

/** How long the street's treads are (m), how high one may rise (ashore/town-ways.js's TOWN_WALK.rise), and how far one lies over the ground. */
const TREAD = { min: 0.3, max: 1.6 }, STEP = 0.25, LIFT = 0.08, LANDING = 1.0;
/** What is laid at a flight's foot stands this far over the ground: the square's paving, and the quay's. */
const FOOT = { square: 0.24, quay: 0.12 };

/**
 * Flight P (a ribbon of layoutTown's paving with `steps`; it runs straight) on `ground`. Returns {
 *   level    built up (a flight to a `top`), its treads level
 *   landing  how far a built-up flight runs on, level, under what it climbs to (which may face a little aside from it,
 *            so there is no gap between them; its own `landing` where it has one): the last of its steps, 0 for the street's
 *   steps    [{ t0, t1, was: [yl, yr], y: [yl, yr] }]: from t0 to t1 along it, the height of its left (-p) and right
 *            (+p) edges, and of the step before it
 *   half, length, point(t, e)   e: -1 the left edge, 0 the middle, 1 the right: { x, z }
 *   ux, uz, px, pz              the way up it, and across it to the right
 *   at(x, z)                    the top of the step over (x, z), -Infinity off the flight
 * }
 */
export function stairOf(P, ground) {
  const a = P.pts[0], b = P.pts[P.pts.length - 1], length = Math.hypot(b.x - a.x, b.z - a.z), half = P.w / 2, level = P.top != null;
  const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length, { px, pz } = a;
  const point = (t, e) => ({ x: a.x + ux * t + px * e * half, z: a.z + uz * t + pz * e * half });
  const g = (t, e) => { const p = point(t, e); return ground(p.x, p.z); };
  const foot = level ? [g(0, -1) + FOOT.square, g(0, 1) + FOOT.square] : [-1, 1].map((e) => Math.max(QUAY.top, g(0, e) + FOOT.quay));
  if (level) foot[0] = foot[1] = Math.min(...foot);
  const steps = [];
  let was = foot;
  const step = (t0, t1, y) => { steps.push({ t0, t1, was, y }); was = y; };
  if (level) {
    const n = Math.max(1, Math.ceil((P.top - foot[0]) / STEP));
    for (let j = 0; j < n; j++) { const y = foot[0] + ((P.top - foot[0]) * (j + 1)) / n; step((j * length) / n, ((j + 1) * length) / n, [y, y]); }
    // (a hair under the terrace, so the two don't show through each other)
    step(length, length + (P.landing ?? LANDING), [P.top - 0.02, P.top - 0.02]);
  } else {
    // a step from t0 to t1 lies over the ground at both its ends, and over any swell of it between its edges
    const over = (t0, t1) => {
      const y = [-1, 1].map((e) => Math.max(g(t0, e), g(t1, e)));
      let swell = 0;
      for (const t of [t0, (t0 + t1) / 2, t1]) for (const e of [-0.5, 0, 0.5]) swell = Math.max(swell, g(t, e) - (y[0] + ((y[1] - y[0]) * (e + 1)) / 2));
      return y.map((v) => Math.max(QUAY.top + 0.08, v + swell + LIFT));
    };
    // (each as long as it can be and rise no more than a step: long where the hill is gentle, short where it is steep)
    for (let t0 = 0; t0 < length - 1e-6;) {
      let t1 = Math.min(length, t0 + TREAD.min), y = over(t0, t1);
      for (let t = t1 + 0.05; t1 < length && t0 + TREAD.max >= t - 1e-9; t += 0.05) {
        const to = length - t < TREAD.min ? length : t, next = over(t0, to);
        if (Math.max(next[0] - was[0], next[1] - was[1]) > STEP) break;
        t1 = to; y = next;
      }
      // (and never more than a step at once, on ground too steep for one)
      step(t0, t1, y.map((v, k) => Math.min(v, was[k] + STEP)));
      t0 = t1;
    }
  }
  const end = steps[steps.length - 1].t1;
  const at = (x, z) => {
    const dx = x - a.x, dz = z - a.z, t = dx * ux + dz * uz, e = (dx * px + dz * pz) / half;
    if (t < 0 || t > end || e < -1 || e > 1) return -Infinity;
    let lo = 0, hi = steps.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (steps[mid].t1 < t) lo = mid + 1; else hi = mid; }
    const { y } = steps[lo];
    return y[0] + ((y[1] - y[0]) * (e + 1)) / 2;
  };
  return { level, landing: end - length, steps, half, length, point, ux, uz, px, pz, at };
}
