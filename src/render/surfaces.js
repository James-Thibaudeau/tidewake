// What things are made of (docs/rendering-plan.md, 25.5): every surface there is, as data. A shape says which it is, point
// by point, in one number (`aSurf`); toon-light.js draws it from this table and surface-paint.js paints its marks.
//
//   rough    0 a mirror, 1 chalk: how big its highlight is, and past SHINE.none it has none
//   metal    1: its highlight and what it mirrors take its own colour
//   mirror   how much of the sky it shows (in three steps); 0 for all but what is smooth
//   bump     how far its marks break up a highlight and a mirrored sky. THE EDGE OF THE SHADE NEVER SEES IT
//   grain    metres one tile of its marks covers
//   mark     how dark its drawn marks are: seams, cracks, ripples (0 none, 1 black)
//   wash     how much darker or lighter its second tone is: every other plank, a drift of sand
//   wet      how much the rain darkens what faces up (0: rain leaves it alone, or runs off)
//   drift    1: its marks come in patches, with plain ground between (a big area would show the tile repeat)
//
// `plain` is 0, and a shape that says nothing is plain: it looks as it did before there were surfaces. Numbers are places in
// this list, so a new surface goes at the end.
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

export const SURFACES = {
  plain: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 1, mark: 0, wash: 0, wet: 0, drift: 0 },
  wood: { rough: 0.72, metal: 0, mirror: 0, bump: 0.5, grain: 1.1, mark: 0.34, wash: 0.1, wet: 0.3, drift: 0 },       // sawn boards: barrels, crates, stakes
  planed: { rough: 0.46, metal: 0, mirror: 0, bump: 0, grain: 1.0, mark: 0.3, wash: 0.05, wet: 0.24, drift: 0 },    // planks laid close and painted or varnished: a hull, a rail
  spar: { rough: 0.5, metal: 0, mirror: 0, bump: 0.35, grain: 0.9, mark: 0.24, wash: 0.06, wet: 0.22, drift: 0 },     // one round timber: a mast, a boom, a post
  sailcloth: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 1.2, mark: 0.08, wash: 0.02, wet: 0.12, drift: 0 },
  rope: { rough: 0.95, metal: 0, mirror: 0, bump: 0.4, grain: 0.22, mark: 0.36, wash: 0, wet: 0.2, drift: 0 },
  stone: { rough: 0.8, metal: 0, mirror: 0, bump: 0.6, grain: 2.6, mark: 0.3, wash: 0.1, wet: 0.34, drift: 0 },       // rocks and rock faces
  masonry: { rough: 0.82, metal: 0, mirror: 0, bump: 0.5, grain: 2.2, mark: 0.3, wash: 0.08, wet: 0.3, drift: 0 },
  sand: { rough: 0.96, metal: 0, mirror: 0, bump: 0.4, grain: 3.2, mark: 0.1, wash: 0.05, wet: 0.26, drift: 1 },
  wetSand: { rough: 0.3, metal: 0, mirror: 0.22, bump: 0.25, grain: 3.2, mark: 0.1, wash: 0.05, wet: 0.08, drift: 1 }, // …where the sea has just been
  earth: { rough: 0.95, metal: 0, mirror: 0, bump: 0.4, grain: 2.4, mark: 0.18, wash: 0.07, wet: 0.32, drift: 1 },
  grass: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 2.4, mark: 0.16, wash: 0.05, wet: 0.14, drift: 1 },
  leaf: { rough: 0.62, metal: 0, mirror: 0, bump: 0.3, grain: 0.8, mark: 0.16, wash: 0.05, wet: 0.1, drift: 0 },
  bark: { rough: 0.95, metal: 0, mirror: 0, bump: 0.5, grain: 0.9, mark: 0.36, wash: 0.08, wet: 0.3, drift: 0 },
  snow: { rough: 0.9, metal: 0, mirror: 0, bump: 0.3, grain: 3.0, mark: 0.06, wash: 0.03, wet: 0, drift: 1 },
  ice: { rough: 0.12, metal: 0, mirror: 0.5, bump: 0.25, grain: 2.4, mark: 0.14, wash: 0.05, wet: 0, drift: 0 },
  plaster: { rough: 0.95, metal: 0, mirror: 0, bump: 0.3, grain: 2.6, mark: 0.12, wash: 0.04, wet: 0.16, drift: 1 },
  tile: { rough: 0.42, metal: 0, mirror: 0, bump: 0.4, grain: 1.2, mark: 0.3, wash: 0.1, wet: 0.2, drift: 0 },
  brass: { rough: 0.24, metal: 1, mirror: 0.72, bump: 0.12, grain: 0.7, mark: 0, wash: 0, wet: 0, drift: 0 },         // brass, gold and copper: the colour says which
  iron: { rough: 0.55, metal: 1, mirror: 0.22, bump: 0.4, grain: 0.6, mark: 0.2, wash: 0.08, wet: 0.1, drift: 0 },
  glass: { rough: 0.06, metal: 0, mirror: 0.6, bump: 0, grain: 1, mark: 0, wash: 0, wet: 0, drift: 0 },
  skin: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 1, mark: 0, wash: 0, wet: 0, drift: 0 },
  cloth: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 0.5, mark: 0.08, wash: 0, wet: 0.12, drift: 0 },
  leather: { rough: 0.5, metal: 0, mirror: 0, bump: 0.2, grain: 0.34, mark: 0.14, wash: 0, wet: 0.14, drift: 0 },      // boots, belts, straps and bags
  hide: { rough: 0.34, metal: 0, mirror: 0, bump: 0.1, grain: 5, mark: 0.08, wash: 0, wet: 0, drift: 0 },            // wet skin: a whale's, a seal's, the kraken's
  shell: { rough: 0.4, metal: 0, mirror: 0, bump: 0.3, grain: 0.5, mark: 0.16, wash: 0.05, wet: 0.1, drift: 0 },       // a crab's, a turtle's, a clam's; horn, beak and hoof
  // (walls and roofs are flat and big: with a shine the whole of one would flash at once, and rain runs off them)
  thatch: { rough: 0.96, metal: 0, mirror: 0, bump: 0.4, grain: 1.7, mark: 0.24, wash: 0.08, wet: 0, drift: 0 },      // straw laid down a roof, in layers
  roof: { rough: 0.8, metal: 0, mirror: 0, bump: 0.4, grain: 1.2, mark: 0.3, wash: 0.1, wet: 0, drift: 0 },           // tiles and slates on a roof: as `tile`, but dull
  boards: { rough: 0.8, metal: 0, mirror: 0, bump: 0.5, grain: 1.1, mark: 0.32, wash: 0.09, wet: 0, drift: 0 },       // a wall of boards, and the timbers in one, painted, tarred or bare: as `wood`, but dull
  brick: { rough: 0.86, metal: 0, mirror: 0, bump: 0.4, grain: 1.0, mark: 0.24, wash: 0.09, wet: 0.28, drift: 0 },    // small courses: a chimney, setts in a street
  drawn: { rough: 0.9, metal: 0, mirror: 0, bump: 0, grain: 1, mark: 0, wash: 0, wet: 0.3, drift: 0 },               // ground and stone whose own shader draws the marks (ashore/town-ground.js, tumbledown-ground.js, ridge-ground.js): only the rain shows
  cliff: { rough: 0.8, metal: 0, mirror: 0, bump: 0.6, grain: 3.4, mark: 0.26, wash: 0.07, wet: 0.34, drift: 1 },     // stone on a big face: its cracks come in patches, so the tile doesn't show
  ash: { rough: 1, metal: 0, mirror: 0, bump: 0, grain: 2.8, mark: 0.2, wash: 0.08, wet: 0, drift: 1 },               // black sand and cinders: they drink the rain (a pool on black ground reads as ice)
};
export const SURFACE_NAMES = Object.keys(SURFACES);

/** A highlight is one hard shape: `least` and `most` are how wide it is (radians from the middle), at 0 and at `none` roughness, past which there is none. */
export const SHINE = { least: 0.09, most: 0.24, none: 0.74, strength: 0.42 };
/** What is mirrored comes in three steps of brightness, by how bright the sky is there against the whole of it: [under this, …, the steps]. */
export const STEPS = { at: [0.7, 1.35], light: [0.62, 0.98, 1.45] };
/** Nothing a surface adds goes over this: bloom starts at 1.2, and only lights glow. */
export const MOST = 1.12;
/** Marks fade out between these distances from the eye, m: past the second a thing is its plain colour. */
export const FADE = [15, 55];
/** Sand is wet up to this far above the sea, m, and half a metre more where the line wanders up. */
export const SHORE = 0.12;
/** How a wet thing looks: this rough, this much of a mirror, in patches this big (m); and how long rain takes to wet it and the air to dry it, s. */
export const WET = { rough: 0.16, mirror: 0.24, patch: 5.5, on: 6, off: 40 };

/** Which way a surface's grain runs is told with its number: this many for each axis of the shape's own space (x, y, z). */
export const AXIS = 64;
/** The number a point carries: which surface, and the axis its grain runs along (0 x, 1 y, 2 z). */
export function surfOf(name, axis = 0) {
  const i = SURFACE_NAMES.indexOf(name);
  if (i < 0) throw new Error(`no surface is called "${name}" (render/surfaces.js)`);
  return i === 0 ? 0 : i + axis * AXIS;
}
/** …and back: { name, axis }. */
export const surfaceAt = (n) => ({ name: SURFACE_NAMES[n % AXIS], axis: Math.floor(n / AXIS) });

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
/** The table as the shader reads it: three vec4s a surface. */
export function surfacesGlsl() {
  const rows = Object.values(SURFACES), list = (name, pick) => `const vec4 ${name}[${rows.length}] = vec4[${rows.length}](${rows.map((S) => `vec4(${pick(S).map(f).join(', ')})`).join(', ')});`;
  return [list('SURF_A', (S) => [S.rough, S.metal, S.mirror, S.bump]), list('SURF_B', (S) => [+(1 / S.grain).toFixed(5), S.mark, S.wash, S.wet]), list('SURF_C', (S) => [S.drift, 0, 0, 0])].join('\n');
}
