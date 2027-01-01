// Which of an island's trees, bushes and stones are drawn, and in which shape (pure; plants.js does it, before each picture; Phase 27.2).
//
//   in view      a plant is drawn if the ball round it is in the picture, or if its shadow may fall into it (where there are shadows)
//   near or far  a far one goes into the island's pool (plants.js). A kind with a light shape is far once it is a few dozen pixels high,
//                and near again only when it is a good deal taller (`TALL`), so that nothing flickers as you walk; a kind
//                without looks the same either way, and goes by the distance alone
//   never far    under NEAR metres: up there things have marks on them (render/surfaces.js, FADE), laid on by a shape's own space,
//                which a pool hasn't. On Low nothing has marks, and what has no light shape is always in the pool
//
// Planes are six in a row of twenty-four numbers, a, b, c, d each, facing in, as they come out of a camera's matrix.

/** Metres: nearer than this a plant is never far; and once near it stays so until it is `slack` times as far off. */
export const NEAR = 60, SLACK = 1.08;
/** How tall a tree is, as a share of the picture's height, when it turns light and when it is full again: 40 and 47 pixels of a phone's 1266. */
export const TALL = { light: 0.032, full: 0.037 };
/** Metres: how far off shadows are drawn (cel-shadows.js, its last cascade). */
export const SHADED = 700;

// What grows on an island at sea. `light`: it has a light shape (plant-shapes.js). `own`: so many points in it that its light ones are a draw of
// their own, or the pool would be mostly them. `ink`: its outline's width. `small`: its ink shows only from near by; `detail`: so does all of it.
// `loose`: never in the pool (its paint is the island's, and it is never seen from far off).
const TREE = { light: true, ink: 0.07 }, SMALL = { small: true, ink: 0.035 };
export const PLANTS = {
  palm: { ...TREE, own: true }, roundTree: TREE, maple: TREE, goldMaple: TREE, fruitTree: TREE, birch: TREE, pine: TREE, snowPine: TREE,
  deadTree: { ink: 0.07 }, rock: { ink: 0.07 }, darkRock: { ink: 0.07 }, snowRock: { ink: 0.07 },
  bush: SMALL, berryBush: SMALL, flower: { ...SMALL, detail: true }, pebble: { ...SMALL, detail: true }, grassTuft: { small: true, detail: true, ink: 0, loose: true },
};

/** Six planes from a matrix that takes a point to the picture (sixteen numbers, column by column). */
export function planesOf(e, out = new Float64Array(24)) {
  for (let i = 0; i < 6; i++) {
    const r = i >> 1, s = i & 1 ? -1 : 1; // (left, right, bottom, top, near, far)
    let l = 0;
    for (let k = 0; k < 4; k++) { const v = e[k * 4 + 3] + s * e[k * 4 + r]; out[i * 4 + k] = v; if (k < 3) l += v * v; }
    l = Math.sqrt(l) || 1;
    for (let k = 0; k < 4; k++) out[i * 4 + k] /= l;
  }
  return out;
}

/** Is any of a ball inside the planes? */
export function ballIn(P, x, y, z, r) {
  for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false;
  return true;
}
/** Is all of it? */
export function ballWhollyIn(P, x, y, z, r) {
  for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < r) return false;
  return true;
}

/** How far a ball's shadow goes before it is under the sea: `dy` is how fast the light falls (less than 0: down). */
export const shadowReach = (y, r, dy) => (dy > -1e-3 ? SHADED : Math.min(SHADED, Math.max(0, (y + r + 3) / -dy)));

/** May the shadow of a ball fall inside the planes? `d`: the way the light goes; it is followed for `reach` metres. */
export function shadowIn(P, x, y, z, r, dx, dy, dz, reach) {
  for (let i = 0; i < 24; i += 4) {
    const at = P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3], on = (P[i] * dx + P[i + 1] * dy + P[i + 2] * dz) * reach;
    if (at + Math.max(0, on) < -r) return false;
  }
  return true;
}

/** How tall something `h` metres high is at `dist`, as a share of the picture's height. `lens`: the camera's projection, down its height (cot of half its angle). */
export const tallOf = (h, dist, lens) => (h * lens) / (2 * Math.max(dist, 1e-3));

/** Is this kind always in the pool, however near? `marked`: things have marks on them (not on Low). */
export const alwaysPooled = (kind, marked) => !marked && !kind.light && !kind.loose;

/** Is a plant far now? `was`: it was so far. `kind`: its row in PLANTS. */
export function isFar(was, kind, dist, tall, marked = true) {
  if (alwaysPooled(kind, marked)) return true;
  if (kind.loose || dist < (was ? NEAR : NEAR * SLACK)) return false;
  return !kind.light || tall < (was ? TALL.full : TALL.light);
}
