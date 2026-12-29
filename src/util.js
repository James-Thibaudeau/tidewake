// Small math + deterministic noise helpers shared by everything.

export const TAU = Math.PI * 2;

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Smooth value noise in [-1, 1]
export function noise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

export function fbm2(x, y, oct = 4, seed = 0) {
  let s = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    s += amp * noise2(x * f, y * f, seed + i * 17);
    norm += amp; amp *= 0.5; f *= 2.03;
  }
  return s / norm;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
// Frame-rate independent exponential approach
export const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
export const dampAngle = (a, b, rate, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-rate * dt));
// Heading convention: forward = (sin h, cos h) in (x, z)
export const headingOf = (vx, vz) => Math.atan2(vx, vz);
// Compass bearing in degrees (0 = north = -z, 90 = east = +x)
export const bearingDeg = (h) => {
  let d = ((Math.PI - h) * 180) / Math.PI;
  d %= 360; if (d < 0) d += 360;
  return d;
};
const POINT_NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** The way (dx, dz) points, in words: one of the eight points. */
export const dirWord = (dx, dz) => POINT_NAMES[Math.round(bearingDeg(headingOf(dx, dz)) / 45) % 8];

/**
 * Copy the methods and getters of each part class onto `target`. The big
 * classes (UI, Boat) are written as several part classes in their own files
 * and joined here, so every method is still called as this.method().
 * Two parts (or a part and the core) may not share a name: the later one
 * would quietly replace the other, so that throws instead.
 */
export function mixin(target, ...parts) {
  for (const part of parts) {
    const props = Object.getOwnPropertyDescriptors(part.prototype);
    delete props.constructor;
    for (const name of Object.keys(props)) {
      if (Object.hasOwn(target.prototype, name)) throw new Error(`mixin: ${part.name}.${name} would replace ${target.name}.${name}`);
    }
    Object.defineProperties(target.prototype, props);
  }
}

/** What `table` ({ 0: …, 2: … }) says at `n`: the latest entry that has come, or undefined. */
export const latest = (table, n = 0) => table && table[Math.max(...Object.keys(table).map(Number).filter((k) => k <= (n || 0)))];
