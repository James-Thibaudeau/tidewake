// What the lens does to a finished frame (docs/rendering-plan.md, 25.9), as numbers: how far things smear as they
// move (motion-blur.js), when a low sun throws shafts (light-shafts.js), and where the background goes soft (soft-focus.js).
//
// Lengths are pixels of a picture `AT` pixels high, and grow and shrink with the picture.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check). `smearOf` is the shader's sum, on the CPU.
import { clamp, smoothstep } from '../util.js';

/** The height of the picture every length here is told for. */
export const AT = 1536;

/**
 * Motion blur. A turn of the helm moves the middle of the picture 28 pixels a frame and its edges 57, a boulder run 12 and 27,
 * sailing straight on at 6 m/s 3 and 8. (At 60 frames a second. A walk to one side brings the view round at 270 degrees a second, 75 and
 * 145: no length can tell that from a slide, so on foot it is asked for by what you are doing: `blurFor`.)
 */
export const BLUR = {
  shutter: 0.25,     // how long the shutter is open, in frames…
  frame: 1 / 60,     // …of this long (s). So a smear is as long at 30 frames a second as at 144
  quiet: 1,          // this much of every smear is left off: what hardly moves stays as it was
  most: 12,          // no smear is longer
  least: 0.5,        // and one shorter than this isn't drawn
  jump: 0.5,         // a thing that crossed more of the picture's height than this in a 60th of a second was put there: no smear
  short: 4,          // a smear is looked at in its middle and at both ends, and from this long half-way to them too: never more than 3 pixels apart
  apart: [1, 3],     // two smears this far apart (pixels) are of two things, and don't mix: from doubt to certainty
  ease: 5,           // how fast it comes and goes with what you are doing (1/s)
};

/** How long the smear is of a thing that moved `px` pixels in a frame of `dt` seconds, in a picture `height` pixels high (pixels). `k`: 0-1, how much of it is wanted. */
export function smearOf(px, dt, height = AT, k = 1) {
  const S = shutterOf(dt, height, k);
  return px > S.jump ? 0 : clamp(px * S.open - S.quiet, 0, S.most);
}

/** The same as the shader is told it: the share of a frame's motion the shutter is open for, and the three limits in pixels of this picture. */
export function shutterOf(dt, height, k = 1) {
  const frames = Math.max(dt, 1e-3) / BLUR.frame, size = height / AT;
  return { open: (BLUR.shutter * k) / frames, quiet: BLUR.quiet * size, most: BLUR.most * size, jump: BLUR.jump * height * Math.max(frames, 1) };
}

/** Is this a moment for motion blur (0 or 1)? At the helm, and on foot only when you are carried along: down a slide, or on a run (a boulder's or an avalanche's). `s`: { mode, spyglass, ride, run }. */
export function blurFor({ mode, spyglass = false, ride = null, run = null }) {
  if (mode === 'sailing' || mode === 'crossing') return spyglass ? 0 : 1;
  return mode === 'ashore' && (ride || run) ? 1 : 0;
}

/** Shafts of light, when the sun is low. */
export const SHAFTS = {
  low: [-0.03, 0.03, 0.09, 0.2], // the sun's height (its sine): nothing, all of it, still all, nothing (any higher, and the open sky by it is
                                 // under `sky`: it would pass for hidden, and lay a veil over everything)
  strength: 0.6,     // how much light they add at most…
  reach: 0.8,        // …and how far from the sun they go, in heights of the picture
  round: 0.24,       // they come from the sky this near the sun, in heights of the picture…
  sky: [0.8, 1.05],  // …where it is this bright (its strongest colour): a cloud's shaded side isn't
  hid: [0.12, 0.5],  // how much of that sky must have something before it: for any shafts, and for all of them
  off: 0.24,         // how far out of the picture the sun may be, in heights, and still throw them in
  air: 90,           // m: how much air there must be before a thing for a shaft to show on it
  size: 0.25,        // the size they are worked out at, a share of the scene's
};

/** How strong the shafts are (0-1) for a sun this high (`up`, the sine) under this sky. `fixed`: a place with a light of its own (under water, the studio). */
export function shaftsFor({ up, overcast = 0, storm = 0, ash = 0, fog = 1, fixed = null }) {
  if (fixed) return 0;
  const [a, b, c, d] = SHAFTS.low;
  return smoothstep(a, b, up) * (1 - smoothstep(c, d, up)) * (1 - clamp(overcast, 0, 1)) * (1 - clamp(storm, 0, 1)) * (1 - clamp(ash, 0, 1)) * smoothstep(0.3, 0.8, fog);
}

/** The soft background. A view asks for it by its name in `view.soft`: { at, from, whole, k }, and `soft` in tiers.js says which names a setting has. */
export const SOFT = {
  radius: { creator: 7, bench: 3.5 }, // how far the softest of it is spread (pixels)
  taps: 12,          // looks round each point
  creator: [1.3, 2.0],   // m behind the middle of the turntable: still sharp (its rim), and as soft as it gets
  bench: [30, 420],      // m beyond your ship: the same
};

/** How soft a thing `z` metres off is (0-1), for a view's `soft`. */
export const softAt = (z, S) => smoothstep(S.from, S.whole, z) * (S.k ?? 1);
