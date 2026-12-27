// What the far sea's two fishing villages alone have of the eastern kit (Phase 24.7): Warmwell's
// hot springs on the shore (`HOT_SPRINGS`, the feature: three pools in a rim of rocks, one spilling
// into another, and an open bath house over the biggest) with the small pools along the beach
// (`HOT_POOL`), and Lionhead's pagoda on its headland (`PAGODA`: five storeys, a red roof to each
// and a big paper lantern under each roof; it is the village's lighthouse, its lamp in the top
// storey). Pure data in town-styles.js's notation, put together from town-east-parts.js;
// town-styles.js's `specOf` gives each to the town that has it, and town-layout.js stands it.
//
// Both are walked (Phase 24.7, on foot): the biggest pool's ring is open on the landward side, so you can wade in
// (`waters`: the pools' water, [x, z, rx, rz]; `walk`: the way past them up to the bench, and `spur`, down to the
// water, where the island's trees keep out: ashore/town-ways.js lays both); and the pagoda is hollow (`STOREY`:
// each storey's floor and walls, that its stair is laid by; `shell`: its walls as you walk into them, in place of
// its solid blocks; `cuts`: the height of each floor, that it is cut open
// at while you are inside, and how many of its parts are never cut away: ashore/town-inside.js).
//
// Two notes past the notation: a template's or a thing's `steam` is where steam rises, [x, y, z, k]
// each, k how thick (sea-town.js draws it with the chimney smoke, thickest on a cold night); and
// `light` is where the pagoda's lamp burns, as the northern fort's (town-features.js).
//
// Like everything in the kit neither has any writing on it.
import { DARKWOOD, BRASS } from './town-bits.js';
import { LOOKS, V, roof, roofSpace, skirt, ribs, walls, screen, framed, door, lionDog, high } from './town-east-parts.js';

// ------------------------------------------------------------------ the hot springs

/** Parts moved by (dx, dy, dz): those with a place of their own (boxes, balls, cylinders, pyramids). */
const moved = (parts, dx, dy, dz) => parts.map((p) => { const q = [...p]; q[5] += dx; q[6] += dy; q[7] += dz; return q; });

// how big each rock round a pool is, by turns, so no two beside each other are alike
const ROCKS = [0.62, 0.48, 0.74, 0.42, 0.56, 0.68, 0.45];

/**
 * A pool: its water flat at `y`, rx × rz round (x, z), and a ring of `n` rocks standing round it from the ground up, one in
 * two with snow on it. `gap`: the way the ring is open ([from, to] of a turn, 0 along +x and on towards the sea).
 */
function pool(x, y, z, rx, rz, n, { gap = null, k = 1 } = {}) {
  const out = [], m = 12, at = (i, r) => { const a = (i / m) * Math.PI * 2; return V(x + Math.cos(a) * rx * r, y, z + Math.sin(a) * rz * r); };
  for (let i = 0; i < m; i++) out.push(['face', 'spring', V(x, y, z), at(i + 1, 1.08), at(i, 1.08)]);
  for (let i = 0; i < n; i++) {
    const t = i / n, a = t * Math.PI * 2, r = ROCKS[(i * 3) % ROCKS.length] * k;
    if (gap && t > gap[0] && t < gap[1]) continue;
    const px = x + Math.cos(a) * (rx + r * 0.55), pz = z + Math.sin(a) * (rz + r * 0.55), h = y * 0.5 + r * 0.55;
    out.push(['ball', 'stone', r * 1.15, h, r, px, y * 0.5, pz]);
    if (i % 2) out.push(['ball', 'snow', r * 0.85, r * 0.26, r * 0.72, px, y * 0.5 + h * 0.9, pz]);
  }
  return out;
}

const BATH = roof(LOOKS.snow, { w: 4.8, d: 2.6, y: 2.75, x: -3.6, z: -2.0, over: 0.55 });
const LANTERN = [
  ['cyl', 'stone', 0.34, 0.2, 0.42, 0, 0, 0, 6], ['cyl', 'stone', 0.14, 0.9, 0.19, 0, 0.2, 0, 6], ['box', 'stone', 0.6, 0.16, 0.6, 0, 1.1, 0],
  ['box', 'glass', 0.38, 0.36, 0.38, 0, 1.26, 0], ['hip', 'stoneCap', 0.98, 0.42, 0.98, 0, 1.62, 0],
];

// the boulders its ledge is banked with, along the sea's side and both ends: [x, z, how big]
const LEDGE = [[-7.4, 3.9, 1.3], [-5.6, 4.3, 1.0], [-3.9, 4.2, 1.35], [-2.0, 4.4, 0.95], [0.3, 4.2, 1.25], [2.2, 4.4, 1.0], [4.1, 4.2, 1.3], [5.9, 4.3, 1.05], [7.4, 3.8, 1.35], [7.8, 1.6, 1.1], [7.6, -0.6, 1.2], [7.7, -2.9, 1.15], [-7.8, 1.8, 1.05], [-7.6, -0.5, 1.2], [-7.8, -3.0, 1.1]];

/**
 * Warmwell's hot springs, on the shore past the end of the quay: a big pool before an open bath house of dark posts under
 * thatch, and beside it the hottest one, up in the rocks, spilling over into a third.
 */
export const HOT_SPRINGS = {
  size: [15.4, 8.4, high(BATH.top)],
  footing: 'shore',
  parts: [
    // the ledge they lie on: snow over it, and rock all down its sides
    ['quad', 'snow', 15.3, 8.3, 'u', 0, 0.03, 0],
    ...LEDGE.flatMap(([x, z, r], i) => [['ball', 'stone', r * 1.05, r * 1.25, r, x, -0.95, z], ...(i % 3 ? [['ball', 'snow', r * 0.78, r * 0.3, r * 0.74, x, r * 0.98 - 0.95, z]] : [])]),
    ...pool(-3.6, 0.34, 1.0, 3.3, 2.2, 17, { gap: [0.83, 0.98] }), ...pool(3.3, 1.35, -1.9, 2.3, 1.5, 13, { gap: [0.18, 0.32], k: 1.12 }), ...pool(3.4, 0.34, 1.9, 2.3, 1.3, 13, { gap: [0.68, 0.82] }),
    // the spill from the one down into the other, over its lip
    ['face', 'springFall', V(2.7, 0.3, 0.75), V(4.1, 0.3, 0.75), V(3.95, 1.36, -0.35), V(2.75, 1.36, -0.35)],
    ['ball', 'stone', 0.7, 0.75, 0.7, 2.2, 0.3, 0.1], ['ball', 'stone', 0.75, 0.8, 0.7, 4.65, 0.3, 0.1],
    // the bath house: four posts, a reed screen at its back, a bench, and its lantern over the water
    ...[[-5.8, -0.9], [-1.4, -0.9], [-5.8, -3.1], [-1.4, -3.1]].map(([x, z]) => ['box', 'timber', 0.24, 2.75, 0.24, x, 0, z]),
    ['box', 'timber', 4.7, 0.22, 0.2, -3.6, 2.45, -0.9], ['box', 'reed', 4.4, 1.9, 0.1, -3.6, 0.2, -3.1], ['box', 'board', 3.8, 0.4, 0.5, -3.6, 0, -2.6],
    ...BATH.parts,
    ['box', DARKWOOD, 0.3, 0.07, 0.3, -3.6, 2.4, -0.7], ['box', 'paper2', 0.46, 0.6, 0.46, -3.6, 1.8, -0.7, true],
    ...moved(LANTERN, 0, 0, 3.4), ...moved(LANTERN, -7.0, 0, -2.4), ...moved(LANTERN, 6.7, 0, -0.2),
  ],
  panes: [],
  block: [['ball', 'stone', 4.2, 0.5, 2.9, -3.6, 0, 1.0], ['ball', 'stone', 3.2, 1.4, 2.4, 3.3, 0, -1.5], ...BATH.block],
  solid: [['box', 'stone', 5.8, 1.3, 3.6, 3.3, 0, -2.0]],
  smoke: [], door: 0,
  waters: [[-3.6, 1.0, 3.3, 2.2], [3.4, 1.9, 2.3, 1.3]],
  walk: [[-4.1, -11.3], [-5.9, -8.0], [-9.0, -9.6], [-9.9, -14.0], [-11.0, -17.8], [-11.5, -20.5]],
  spur: [[-5.9, -8.0], [-2.6, -6.3], [-0.45, -4.5]],
  steam: [[-5.0, 0.5, 1.0, 1.5], [-3.4, 0.5, 1.9, 1.7], [-1.9, 0.5, 0.6, 1.4], [2.6, 1.5, -2.0, 1.9], [4.2, 1.5, -1.7, 1.7], [3.3, 0.6, 1.6, 1.4]],
};

/** One of the little pools along Warmwell's beach (a small thing of its own: town-layout.js puts them past the ends of the quay). */
export const HOT_POOL = pool(0, 0.3, 0, 1.35, 1.0, 9, { k: 0.8 });
/** … and its steam. */
export const HOT_POOL_STEAM = [[-0.2, 0.4, 0, 1.35]];

// ------------------------------------------------------------------ the pagoda

// each storey's walls, and how much narrower the next is; how high they are (the lowest is taller, for the way in under
// its lantern, and the top one, whose eave is over the gallery); how far its roof stands out; and its first floor
const STOREYS = 5, WIDE = 5.8, IN = 0.5, TALL = 2.55, OUT = 1.7, FOOT = 0.9, WALL = 0.12;

/** Its storeys, from the ground up: { y (its floor), w (how wide, wall to wall outside), in (half of it inside), h (its walls), eave, over (how far its roof stands out), rise (how far that climbs) }. */
export const STOREY = (() => {
  const out = [];
  for (let i = 0, y = FOOT; i < STOREYS; i++) {
    const w = WIDE - i * IN, top = i === STOREYS - 1, over = OUT - i * 0.09, h = TALL - i * 0.08 + (i ? (top ? 0.4 : 0) : 0.6), eave = y + h - 0.32, hu = w / 2 + over;
    const inner = top ? 0 : (w - IN) / 2 + 0.05, rise = top ? hu * 0.62 : (hu - inner) * 0.5;
    out.push({ y, w, in: w / 2 - WALL, h, eave, over, inner, rise });
    y = eave + rise + (i === STOREYS - 2 ? 0.05 : -0.06);   // (the top floor a little higher: its gallery lies on the roof under it)
  }
  return out;
})();
/** Its two doorways: the front one, [half its width, its height], and the one onto the gallery from the top storey, on its right side. */
export const DOORWAY = { front: [0.75, 1.95], side: [0.7, 2.1] };

/** Its walls as you walk into them, a storey at a time, with the two doorways left open. */
function shell() {
  const out = [], wall = (w, h, d, x, y, z) => out.push(['box', 'hall', w, h, d, x, y, z]);
  STOREY.forEach((S, i) => {
    const high = (STOREY[i + 1]?.y ?? S.eave + 0.4) - S.y, m = S.w / 2 - WALL / 2;
    // (a wall with a doorway in it: what is either side of it, and over it)
    for (const [side, door] of [['f', i ? null : DOORWAY.front], ['b', null], ['l', null], ['r', i === STOREYS - 1 ? DOORWAY.side : null]]) {
      const across = side === 'f' || side === 'b', o = side === 'f' || side === 'r' ? m : -m, put = (l, h, u, y) => (across ? wall(l, h, WALL, u, y, o) : wall(WALL, h, l, o, y, u));
      if (!door) { put(S.w, high, 0, S.y); continue; }
      const l = S.w / 2 - door[0];
      for (const e of [-1, 1]) put(l, high, e * (door[0] + l / 2), S.y);
      put(door[0] * 2, high - door[1], 0, S.y + door[1]);
    }
  });
  return out;
}

function pagoda() {
  const L = LOOKS.redTile, parts = [], block = [], panes = [];
  let light = null;
  STOREY.forEach(({ y, w, h, eave, over, inner, rise }, i) => {
    const top = i === STOREYS - 1;
    // its walls, white between red posts, a screen on every side: lit before anything else in the village, and all night
    parts.push(...walls('hall', w, h, w, y, { frame: 'lacquer' }));
    const sh = i ? 1.15 : 1.4, sw = w * (i ? 0.5 : 0.24), sy = y + (i ? 0.62 : 0.6);
    if (!i) {
      parts.push(...door(0, y, 1.5, 1.95, w / 2), framed(-1.75, sy, sw, sh, w / 2), framed(1.75, sy, sw, sh, w / 2));
      panes.push(screen('f', -1.75, sy, sw, sh, w / 2, 'early'), screen('f', 1.75, sy, sw, sh, w / 2, 'early'));
    } else { parts.push(framed(0, sy, sw, sh, w / 2)); panes.push(screen('f', 0, sy, sw, sh, w / 2, 'early')); }
    for (const f of ['l', 'r', 'b']) panes.push(screen(f, 0, sy, w * 0.5, sh, w / 2, 'early'));
    if (top) light = { x: 0, y: sy + sh / 2, z: 0 };
    // its roof, up to the walls of the next, or to a point; the lantern hung under the front of it
    const S = roofSpace(0, eave, 0, 'x'), hu = w / 2 + over;
    parts.push(...skirt(L, S, hu, hu, inner, inner, rise, { turn: 0.42, flare: 0.16 }));
    // (white mortar down it, as on every roof here)
    for (const way of ['x', 'z']) parts.push(...ribs({ ribs: { ...L.ribs, every: 1.15 } }, roofSpace(0, eave, 0, way), top ? 0.75 : inner, hu, 0, top ? 0.75 : inner, top ? rise * (1 - 0.75 / hu) : rise));
    block.push(['box', 'hall', w, h, w, 0, y, 0], ...skirt(L, S, hu, hu, inner, inner, rise, { block: true }));
    const lz = w / 2 + over * 0.62;
    parts.push(['box', DARKWOOD, 0.5, 0.1, 0.5, 0, eave - 0.16, lz], ['box', 'paper2', 0.78, 0.86, 0.78, 0, eave - 1.02, lz, true], ['box', DARKWOOD, 0.5, 0.1, 0.5, 0, eave - 1.12, lz]);
  });
  // the spire: a brass mast with rings on it, smaller as they go up
  const T = STOREY[STOREYS - 1], y = T.eave + T.rise - 0.06;
  parts.push(['cyl', 'ridge', 0.3, 0.4, 0.42, 0, y - 0.1, 0, 6], ['cyl', BRASS, 0.06, 2.3, 0.08, 0, y + 0.2, 0, 5]);
  for (let k = 0; k < 4; k++) parts.push(['cyl', BRASS, 0.34 - k * 0.055, 0.1, 0.34 - k * 0.055, 0, y + 0.6 + k * 0.36, 0, 6]);
  const tip = y + 2.5;
  // what it stands on: two steps of coral stone, and a clay lion-dog either side of the way in
  const base = [['box', 'stone', 7.6, 0.45, 7.6, 0, 0, 0], ['box', 'stone', 6.6, 0.45, 6.6, 0, 0.45, 0], ['box', 'stone', 2.2, 0.45, 0.6, 0, 0.45, 3.5]];
  for (const e of [-1, 1]) base.push(['box', 'stone', 0.8, 0.7, 1.2, e * 1.9, 0.45, 3.2], ...lionDog(roofSpace(e * 1.9, 1.15, 3.2, 'z'), 0, 0));
  return { size: [7.6, 7.6, high(tip)], footing: 'shore', light, parts: [...base, ...parts], panes, block: [['box', 'stone', 7.4, 0.9, 7.4, 0, 0, 0], ...block], shell: shell(), cuts: { at: STOREY.map((S) => S.y), keep: base.length }, smoke: [], door: 0 };
}

/** Lionhead's pagoda, on the headland past the end of the quay: its light. */
export const PAGODA = pagoda();
