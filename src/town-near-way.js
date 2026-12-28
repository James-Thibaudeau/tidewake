// The way up a town's feature, drawn (Phase 22.6): what the sea never had to draw (ashore/town-ways.js: the
// stair round the clock tower, its gallery and rails, the bench at the top, the step up to a boardwalk), as parts in
// town-styles.js's notation, from the way's own colliders, so what you see is what you walk on. They go in the
// near kit's batch (town-near.js meshNear), so the way up costs no draw of its own and is counted in NEAR_BUDGET.
//   wayItems(level, kit, { low })   its treads, landings and gallery in stone, the bench in timber, the rails:
//                                   [{ M, parts, slot colours by the palette }], as nearTown's items are
//   parcelItem(level, color)        the keepsake waiting by the bench (town-tops.js), done up in a cloth
// Rails are drawn waist high: their colliders are taller so nobody hops one. A kit's `rail` says how: posts and
// bars, or 'wall', a low whitewashed wall (the southern towns'). A face of a tread that another covers, or that is in the ground,
// is left out. On Low the rails have half the posts and no middle bar.
// Pure: no three.js, no DOM.
import { WOOD } from './town-bits.js';
import { DOORWAY } from './town-east-villages.js';
import { inPlan, spanOf } from './ashore/town-ways.js';

const INSIDE = '#4a2f22'; // what shows through an open doorway: a dim room

// a rail: its posts this far apart at most, its top bar this high over the walk; a wall in place of one, its height and thickness
const RAIL = { gap: 1.2, low: 3.2, high: 1.0, post: 0.09, bar: 0.08, wall: 0.8, thick: 0.17 };
const FACES = { f: [0, 0, 1], b: [0, 0, -1], r: [1, 0, 0], l: [-1, 0, 0], t: [0, 1, 0], u: [0, -1, 0] };

/** The faces of box collider c that nobody sees (each in `among`, or in the ground, at `most` or more of nine points on it), as emit()'s `bare`. */
function hidden(c, among, groundAt, most = 9) {
  const s = Math.sin(c.rot), k = Math.cos(c.rot);
  let out = '';
  for (const [name, n] of Object.entries(FACES)) {
    const spots = [];
    for (const u of [-0.92, 0, 0.92]) for (const v of [-0.92, 0, 0.92]) {
      // (a point a finger's width out from the face; its two other ways are u and v)
      const p = n.map((e, i) => (e ? e * (c.h[i] + 0.02) : null));
      const free = [0, 1, 2].filter((i) => p[i] === null);
      p[free[0]] = u * c.h[free[0]]; p[free[1]] = v * c.h[free[1]];
      spots.push([c.c[0] + p[0] * k + p[2] * s, c.c[1] + p[1], c.c[2] - p[0] * s + p[2] * k]);
    }
    if (spots.filter(([x, y, z]) => y < groundAt(x, z) - 0.02 || among.some((o) => { if (o === c || !inPlan(o, x, z)) return false; const [b, t] = spanOf(o); return y > b && y < t; })).length >= most) out += name;
  }
  return out;
}

/**
 * Level's way up as items for the near kit's batch (`kit`: town-near.js nearKit's). What the sea has drawn already
 * (`drawn`: Lanternfall's lantern stair) is left out.
 */
export function wayItems(level, kit, { low = false } = {}) {
  const colors = level.town.spec.colors, timber = colors.timber ? 'timber' : WOOD, walls = kit.rail === 'wall', out = [], posts = [];
  const boxes = level.way.colliders.filter((c) => c.type === 'obox' && !c.drawn && c.tag !== 'inside'), solid = boxes.filter((c) => c.tag !== 'rail');
  const put = (c, y, parts) => out.push({ kind: 'way', M: { x: c.c[0], y, z: c.c[2], yaw: c.rot }, parts, seed: 0, solid: false, reach: 0 });
  const endOf = (c, along, e) => { const l = e * (along ? c.h[0] : c.h[2]); return [c.c[0] + (along ? Math.cos(c.rot) : Math.sin(c.rot)) * l, c.c[1] - c.h[1], c.c[2] + (along ? -Math.sin(c.rot) : Math.cos(c.rot)) * l]; };
  const rails = boxes.filter((c) => c.tag === 'rail').map((c) => { const along = c.h[0] >= c.h[2]; return { c, ends: [endOf(c, along, 1), endOf(c, along, -1)] }; });
  const joined = (c, along) => [1, -1].map((e) => { const p = endOf(c, along, e); return rails.some((R) => R.c !== c && R.ends.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.35 && Math.abs(q[1] - p[1]) < 0.4)) ? (along ? { 1: 'r', '-1': 'l' } : { 1: 'f', '-1': 'b' })[e] : ''; }).join('');
  for (const c of boxes) {
    const foot = c.c[1] - c.h[1], w = 2 * c.h[0], h = 2 * c.h[1], d = 2 * c.h[2], along = c.h[0] >= c.h[2];
    if (c.tag !== 'rail') {
      const bare = hidden(c, solid, level.groundAt, low ? 3 : 9);
      // (the bench at the top, as the ones in the streets there: whitewashed, a slab of tiles on it)
      if (c.tag === 'wood' && walls) put(c, foot, [['box', 'white', w, h - 0.08, d, 0, 0, 0, 't' + bare], ['box', 'tile', w + 0.1, 0.08, d + 0.08, 0, h - 0.07, 0]]);
      else if (c === level.way.seat) put(c, foot, [['box', timber, w, 0.09, d, 0, h - 0.09, 0], ['box', timber, 0.12, h - 0.09, d - 0.08, -w / 2 + 0.22, 0, 0, 'tu'], ['box', timber, 0.12, h - 0.09, d - 0.08, w / 2 - 0.22, 0, 0, 'tu']]);
      else put(c, foot, [['box', c.tag === 'wood' ? timber : 'stone', w, h, d, 0, 0, 0, bare]]);
      continue;
    }
    // (on Low an end of a wall that runs on into the next one isn't drawn)
    if (walls) { put(c, foot, [['box', 'white', along ? w : RAIL.thick, RAIL.wall, along ? RAIL.thick : d, 0, 0, 0, 'u' + (low ? joined(c, along) : '')]]); continue; }
    // posts (none so near another that one does for both) and a top bar, and a middle one
    const len = along ? w : d, n = Math.max(1, Math.ceil(len / (low ? RAIL.low : RAIL.gap))), parts = [], ends = along ? 'lr' : 'fb';
    for (let i = 0; i <= n; i++) {
      const s = -len / 2 + (len * i) / n, x = c.c[0] + (along ? Math.cos(c.rot) : Math.sin(c.rot)) * s, z = c.c[2] + (along ? -Math.sin(c.rot) : Math.cos(c.rot)) * s;
      if (posts.some((p) => Math.abs(p[1] - foot) < 0.9 && Math.hypot(p[0] - x, p[2] - z) < (low ? RAIL.low : RAIL.gap) * 0.55)) continue;
      posts.push([x, foot, z]);
      parts.push(['box', timber, RAIL.post, RAIL.high, RAIL.post, along ? s : 0, 0, along ? 0 : s, 'tu']);
    }
    for (const [y, t] of low ? [[RAIL.high, RAIL.bar]] : [[RAIL.high, RAIL.bar], [RAIL.high * 0.5, RAIL.bar * 0.7]]) parts.push(['box', timber, along ? len : t, t, along ? t : len, 0, y - t / 2, 0, ends + (low ? 'u' : '')]);
    put(c, foot, parts);
  }
  // a building you go up inside (town-near-inside.js draws that): its two doorways, standing open; only ever seen from outside
  const I = level.inside;
  if (I) {
    const F = I.frame, lo = I.storeys[0], hi = I.storeys[I.storeys.length - 1], [f, r] = [DOORWAY.front, DOORWAY.side];
    out.push({ kind: 'way', M: { x: F.x, y: F.floor, z: F.z, yaw: F.yaw }, seed: 0, solid: false, reach: 0, parts: [['quad', INSIDE, f[0] * 2, f[1], 'f', 0, lo.y, lo.w / 2 + 0.045], ['quad', INSIDE, r[0] * 2, r[1], 'r', hi.w / 2 + 0.045, hi.y, 0]] });
  }
  return out;
}

/** The keepsake by the bench, before it is yours: something done up in a cloth and tied, `color` the cloth's. */
export function parcelItem(level, color) {
  const K = level.way.keepsake;
  return { kind: 'parcel', M: { x: K.x, y: K.y, z: K.z, yaw: level.way.bench.yaw + 0.35 }, parts: parcelParts(color), seed: 0, solid: false, reach: 0 };
}

/** …its parts (Old Saltmarsh draws one of its own: ashore/town-bench.js). */
export const parcelParts = (color) => [
  ['box', color, 0.44, 0.24, 0.36, 0, 0, 0, 'u'], ['box', '#f4ead2', 0.45, 0.25, 0.07, 0, 0, 0, 'ulr'], ['box', '#f4ead2', 0.07, 0.25, 0.37, 0, 0, 0, 'ufb'],
  ['hip', '#f4ead2', 0.2, 0.1, 0.12, -0.08, 0.25, 0], ['hip', '#f4ead2', 0.2, 0.1, 0.12, 0.08, 0.25, 0],
];
