// What every town kit shares (docs/shipped-plans.md, "Port towns"): the few fixed
// colours, a door's lantern, the small things that stand round a town, and the shape
// of an upturned hull. Pure data in town-styles.js's notation (see the top of that
// file), no three.js: town-styles.js and town-north.js build their kits from it,
// town-features.js its features, and town-shapes.js draws the hull from `hullHalf`.

export const WOOD = '#6e4f33', DARKWOOD = '#4c3a2a', IRON = '#3b3b4a', BRASS = '#c9a24a';

/** A door's lantern: a bracket and a little glass box (the glass is lit by the lamps' own batch). */
export const lantern = (x, y, z) => [['box', IRON, 0.08, 0.08, 0.34, x, y + 0.3, z - 0.1], ['box', 'glass', 0.24, 0.3, 0.24, x, y, z + 0.05]];

/**
 * An upturned hull's half-width at `t` along it (-1 stern … 1 bow) and `u` up it
 * (0 the gunwale on the ground … 1 the keel), as a share of half its beam: full
 * amidships, drawn in to the stem and the stern, and rounding over to the keel.
 */
export function hullHalf(t, u) {
  const plan = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.5);
  return plan * Math.pow(Math.max(0, 1 - Math.pow(u, 1.7)), 0.62);
}

/** How high an upturned hull's keel is at `t` along it, as a share of its height amidships: it falls away to the ends. */
export const hullTop = (t) => 1 - 0.42 * t * t;

/**
 * An 'arena' part's measures (town-features.js), for whoever draws it and whoever walks in it: its walls and floor, `rr`
 * where the gallery ends and the stands begin, `tiers` of them down and in from there (from r0 in to r1, its seats y0
 * high, the next one's y1), to a shelf from `shelf` in to `ri` behind the barrier, `low` high. `gate`: the side with the way in (-1: none).
 */
export function arenaOf([, , ro, ri, h, x, y, z, sides = 18, gate = -1, gateH = 0]) {
  const rr = ro - 2.2, shelf = ri + 0.8, top = h - 1.4, low = 1.4, n = 5, r = (j) => rr + ((shelf - rr) * j) / n, up = (j) => top + ((low - top) * j) / n;
  return { ro, ri, h, x, y, z, sides, gate, gateH, rr, shelf, top, low, tiers: Array.from({ length: n }, (_, j) => ({ r0: r(j), r1: r(j + 1), y0: up(j), y1: up(j + 1) })) };
}

/** The small things that stand round a town (the same notation; `s` scales the whole thing). */
export const THINGS = {
  barrel: [['cyl', '#9a6b3f', 0.42, 0.95, 0.42, 0, 0, 0, 7], ['cyl', IRON, 0.44, 0.1, 0.44, 0, 0.62, 0, 7]],
  crate: [['box', '#b98a56', 0.9, 0.8, 0.9, 0, 0, 0]],
  bollard: [['cyl', IRON, 0.16, 0.6, 0.22, 0, 0, 0, 6], ['cyl', IRON, 0.26, 0.12, 0.26, 0, 0.6, 0, 6]],
  lampPost: [['cyl', DARKWOOD, 0.07, 3.3, 0.1, 0, 0, 0, 5], ['box', DARKWOOD, 0.08, 0.08, 0.8, 0, 3.2, 0.35], ['box', 'glass', 0.3, 0.36, 0.3, 0, 2.75, 0.7], ['hip', IRON, 0.44, 0.2, 0.44, 0, 3.11, 0.7]],
  fishRack: [
    ['box', DARKWOOD, 0.14, 2.3, 0.14, -1.8, 0, 0], ['box', DARKWOOD, 0.14, 2.3, 0.14, 1.8, 0, 0], ['box', WOOD, 3.9, 0.1, 0.1, 0, 2.2, 0],
    ['quad', '#c9d4d8', 0.26, 0.8, 'f', -1.2, 1.35, 0.06], ['quad', '#b9c7cc', 0.26, 0.8, 'f', -0.6, 1.3, 0.06], ['quad', '#c9d4d8', 0.26, 0.8, 'f', 0, 1.35, 0.06],
    ['quad', '#b9c7cc', 0.26, 0.8, 'f', 0.6, 1.3, 0.06], ['quad', '#c9d4d8', 0.26, 0.8, 'f', 1.2, 1.35, 0.06],
  ],
  netRack: [
    ['box', DARKWOOD, 0.14, 2.4, 0.14, -2.2, 0, 0], ['box', DARKWOOD, 0.14, 2.4, 0.14, 2.2, 0, 0], ['box', WOOD, 4.7, 0.1, 0.1, 0, 2.35, 0],
    ['box', '#a9cfc4', 4.2, 1.7, 0.06, 0, 0.6, 0.12], ['hip', '#e8b23a', 0.32, 0.32, 0.32, -1.4, 0.34, 0.3], ['hip', '#e8413a', 0.32, 0.32, 0.32, 0.9, 0.34, 0.3],
  ],
  stall: [
    ['box', WOOD, 0.1, 2.2, 0.1, -1.2, 0, -0.8], ['box', WOOD, 0.1, 2.2, 0.1, 1.2, 0, -0.8], ['box', WOOD, 0.1, 1.9, 0.1, -1.2, 0, 0.8], ['box', WOOD, 0.1, 1.9, 0.1, 1.2, 0, 0.8],
    ['box', '#b98a56', 2.5, 0.1, 1.4, 0, 0.9, 0], ['box', 'awning', 2.9, 0.1, 2.2, 0, 2.1, 0],
    ['hip', '#e8413a', 0.4, 0.3, 0.4, -0.7, 1.0, 0.1], ['hip', '#e8b23a', 0.4, 0.34, 0.4, -0.2, 1.0, -0.2], ['hip', '#7fb24a', 0.4, 0.3, 0.4, 0.4, 1.0, 0.2],
  ],
  cross: [                                        // the market cross
    ['cyl', 'stone', 1.5, 0.3, 1.6, 0, 0, 0, 8], ['cyl', 'stone', 1.05, 0.3, 1.1, 0, 0.3, 0, 8], ['cyl', 'stone', 0.6, 0.3, 0.65, 0, 0.6, 0, 8],
    ['cyl', 'stone', 0.16, 2.6, 0.22, 0, 0.9, 0, 6], ['box', 'stone', 0.9, 0.2, 0.2, 0, 3.0, 0], ['box', 'stone', 0.2, 0.9, 0.2, 0, 3.3, 0],
  ],
  fence: [['box', '#efe8d8', 0.12, 0.8, 0.12, -1.0, 0, 0], ['box', '#efe8d8', 0.12, 0.8, 0.12, 1.0, 0, 0], ['box', '#efe8d8', 2.1, 0.09, 0.07, 0, 0.6, 0], ['box', '#efe8d8', 2.1, 0.09, 0.07, 0, 0.3, 0]],
  washing: [
    ['box', DARKWOOD, 0.1, 2.1, 0.1, -2.0, 0, 0], ['box', DARKWOOD, 0.1, 2.1, 0.1, 2.0, 0, 0], ['box', '#d9c79a', 4.0, 0.04, 0.04, 0, 2.0, 0],
    ['quad', '#f4f1ea', 0.8, 0.9, 'f', -1.2, 1.1, 0.03], ['quad', '#e8736a', 0.55, 0.7, 'f', -0.3, 1.3, 0.03], ['quad', '#7fb2d9', 0.7, 0.8, 'f', 0.5, 1.2, 0.03], ['quad', '#f4f1ea', 0.5, 0.6, 'f', 1.3, 1.4, 0.03],
  ],
  bench: [['box', WOOD, 1.6, 0.1, 0.45, 0, 0.42, 0], ['box', WOOD, 1.6, 0.5, 0.08, 0, 0.5, -0.2], ['box', DARKWOOD, 0.1, 0.42, 0.4, -0.65, 0, 0], ['box', DARKWOOD, 0.1, 0.42, 0.4, 0.65, 0, 0]],
  flowers: [
    ['box', '#6b4a32', 1.8, 0.2, 0.7, 0, 0, 0], ['hip', '#e8413a', 0.36, 0.36, 0.36, -0.6, 0.2, 0], ['hip', '#f4d35e', 0.36, 0.4, 0.36, -0.15, 0.2, 0.1],
    ['hip', '#e88ac0', 0.36, 0.36, 0.36, 0.3, 0.2, -0.1], ['hip', '#f4f1ea', 0.36, 0.4, 0.36, 0.7, 0.2, 0.05],
  ],
  fruitTree: [
    ['cyl', '#7a5636', 0.16, 1.7, 0.24, 0, 0, 0, 5], ['ball', '#4f9a3c', 1.25, 1.05, 1.25, 0, 2.3, 0], ['ball', '#5fae46', 0.9, 0.8, 0.9, 0.7, 2.75, 0.3], ['ball', '#448a35', 0.85, 0.75, 0.85, -0.65, 2.6, -0.35],
    ['hip', '#e8413a', 0.24, 0.24, 0.24, 0.5, 1.9, 0.95], ['hip', '#e8413a', 0.24, 0.24, 0.24, -0.7, 2.1, 0.75], ['hip', '#e8413a', 0.24, 0.24, 0.24, 0.1, 2.8, 1.0],
  ],
  steps: [['box', 'stone', 1.5, 0.5, 0.6, 0, -0.5, 0.3], ['box', 'stone', 1.5, 0.5, 0.6, 0, -1.0, 0.9]],
  // a salt pan on the beach flats (Saltmarsh): a shallow basin of brine in low banks, a heap of salt raked up at one end
  saltPan: [
    ['box', '#8c7d62', 6.0, 0.3, 0.4, 0, 0, 1.9], ['box', '#8c7d62', 6.0, 0.3, 0.4, 0, 0, -1.9], ['box', '#8c7d62', 0.4, 0.3, 3.4, 2.8, 0, 0], ['box', '#8c7d62', 0.4, 0.3, 3.4, -2.8, 0, 0],
    ['box', '#bcd9de', 5.2, 0.16, 3.4, 0, 0, 0], ['hip', '#f7f6f0', 1.3, 0.7, 1.1, -1.9, 0.12, 0.4], ['hip', '#eeece4', 0.8, 0.45, 0.7, -1.0, 0.12, -0.7],
  ],
};
