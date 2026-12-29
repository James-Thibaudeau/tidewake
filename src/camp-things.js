// What stands about New Saltmarsh, piece by piece (Phase 26.2): the refugees' own things and their tools, as parts in
// town-styles.js's notation, each in its own space (x along, +z its front, y up from where it stands). camp-near.js says
// where each goes and ashore/camp-art.js draws them. The home towns' own things (a crate, a barrel, planks, rope, paint
// pots, rockets: town-near.js) are used as they are; what is here is only a camp's.
//   bar(a, b, th, color)            a square timber, a rope or a handle from one point to another
//   log(len, r, at, color, axis)    a round timber lying down
//   THINGS_HERE                     every thing by name; REACH_HERE how far each reaches from its middle
//   signOnPost(sign), NOTICES       a keeper's sign hung from a post of its own; the notice board
//   tentParts, houseParts           what a tent and a finished house have that only shows from close by
//   ropesOf(tent)                   its guy ropes, each from where it is tied to where its peg wants to be
//   benchParts(kind)                the bench at the top of the way up, or the plank on two stones before there is one
// Every colour here is told what it is made of in town-made.js. Pure: no three.js, no DOM.
import { CAMP } from './camp-layout.js';
import { NEAR_KITS } from './town-near.js';
import { DARKWOOD, IRON, WOOD } from './town-bits.js';

const NEW = '#c79b62', OLD = '#a17a4e', BARK = '#7a5c40', CUT = '#d2b07a', ROPE = '#c2ad84', STRAW = '#dcc07a', GREENS = '#4f9a3c', STONE = '#b7ae9f', ROUGH = '#7c7670', SHEET = '#f4f1ea', DIM = '#3b2a20';
const CANVAS = ['#ebe4d2', '#d9cba9', '#cdb68e', '#e3d6b8', '#bca582'];   // (the tents' own cloths: sea-camp.js)

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Four (or three) corners as a 'face' that looks away from `from`. */
function face(color, from, ...p) {
  const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  return ['face', color, ...(dot(n, sub(p[0], from)) >= 0 ? p : p.reverse())];
}
export function bar(a, b, th, color, ends = th > 0.05) {
  const d = unit(sub(b, a)), u = unit(Math.abs(d[1]) > 0.95 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), v = cross(u, d), h = th / 2, mid = a.map((k, i) => (k + b[i]) / 2);
  const at = (p, s, t) => p.map((k, i) => k + (u[i] * s + v[i] * t) * h), ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], out = [];
  ring.forEach(([s, t], i) => { const [s1, t1] = ring[(i + 1) % 4]; out.push(face(color, mid, at(a, s, t), at(b, s, t), at(b, s1, t1), at(a, s1, t1))); });
  if (ends) for (const p of [a, b]) out.push(face(color, mid, ...ring.map(([s, t]) => at(p, s, t))));
  return out;
}
export function log(len, r, [x, y, z], color, axis = 'x', cut = CUT, sides = 6) {
  const out = [], mid = [x, y, z], at = (e, k) => { const a = ((k + 0.5) / sides) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return axis === 'x' ? [x + e * len / 2, y + s, z + c] : [x + c, y + s, z + e * len / 2]; };
  for (let k = 0; k < sides; k++) out.push(face(color, mid, at(-1, k), at(1, k), at(1, k + 1), at(-1, k + 1)));
  for (const e of [-1, 1]) for (let k = 1; k < sides - 1; k++) out.push(face(cut, mid, at(e, 0), at(e, k), at(e, k + 1)));
  return out;
}
/** A small boat upturned on two blocks, its keel along x and its bow at +x, painted `color` but for the last of the bottom strake. */
function dinghy(color) {
  // (rings from the stern to the bow: [x, half its beam, how high the keel is over its gunwale]; each up one side, over the keel and down the other)
  const Y = 0.16, ring = ([x, w, h]) => [[x, Y, w], [x, Y + h * 0.62, w * 0.82], [x, Y + h, 0], [x, Y + h * 0.62, -w * 0.82], [x, Y, -w]], R = [[-1.35, 0.4, 0.42], [-0.45, 0.6, 0.5], [0.55, 0.52, 0.48], [1.45, 0.04, 0.3]].map(ring), mid = [0, 0.3, 0], out = [];
  for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < 4; k++) out.push(face(i === 2 && k === 0 ? OLD : color, mid, R[i][k], R[i + 1][k], R[i + 1][k + 1], R[i][k + 1]));
  for (let k = 1; k < 4; k++) out.push(face(color, mid, R[0][0], R[0][k], R[0][k + 1]));   // (her transom)
  out.push(...bar([-1.42, Y + 0.42, 0], [-0.45, Y + 0.51, 0], 0.07, WOOD), ...bar([-0.45, Y + 0.51, 0], [0.55, Y + 0.49, 0], 0.07, WOOD), ...bar([0.55, Y + 0.49, 0], [1.5, Y + 0.3, 0], 0.07, WOOD));
  for (const x of [-0.8, 0.7]) out.push(['box', WOOD, 0.16, 0.16, 1.2, x, 0, 0]);
  return out;
}
const basket = (x, z, fill) => [['cyl', STRAW, 0.27, 0.3, 0.2, x, 0, z, 8], ...fill.map(([c, dx, dz, r = 0.13]) => ['ball', c, r, r * 0.85, r, x + dx, 0.32, z + dz])];

export const THINGS_HERE = {
  ...NEAR_KITS.home.things,
  // ---- by the fires
  seat: log(1.7, 0.21, [0, 0.19, 0], BARK),
  firewood: [...log(0.85, 0.12, [0, 0.11, -0.26], BARK, 'x', CUT, 5), ...log(0.8, 0.12, [0.05, 0.11, 0], BARK, 'x', CUT, 5), ...log(0.9, 0.12, [-0.03, 0.11, 0.26], BARK, 'x', CUT, 5), ...log(0.82, 0.12, [0.02, 0.32, -0.13], BARK, 'x', CUT, 5), ...log(0.86, 0.12, [-0.04, 0.32, 0.13], BARK, 'x', CUT, 5)],
  cooking: [['cyl', IRON, 0.24, 0.3, 0.2, -0.22, 0, 0, 8], ['cyl', IRON, 0.1, 0.05, 0.25, -0.22, 0.3, 0, 8], ...bar([-0.02, 0.16, 0], [0.12, 0.28, 0], 0.05, IRON), ['cyl', '#b8643e', 0.13, 0.08, 0.08, 0.26, 0, 0.12, 7], ['cyl', '#b8643e', 0.13, 0.08, 0.08, 0.26, 0.05, 0.12, 7], ['cyl', '#b8643e', 0.13, 0.08, 0.08, 0.24, 0.1, 0.12, 7], ['cyl', '#9a5836', 0.12, 0.34, 0.16, 0.2, 0, -0.26, 7]],
  // ---- what they brought with them (the boat is grey till there is blue to be had: camp-near.js)
  dinghy: dinghy('#8a8f94'),
  dinghyBlue: dinghy('#3d6a8a'),
  trunk: [['box', '#7a4a32', 0.9, 0.42, 0.5, 0, 0, 0], ['box', '#8a5a3e', 0.94, 0.14, 0.54, 0, 0.42, 0], ['box', IRON, 0.07, 0.58, 0.56, -0.28, 0, 0], ['box', IRON, 0.07, 0.58, 0.56, 0.28, 0, 0], ['box', '#c9a24a', 0.12, 0.13, 0.06, 0, 0.34, 0.26]],
  bundle: [['ball', '#c9b48a', 0.36, 0.28, 0.3, 0, 0.26, 0], ['ball', '#8a9aa8', 0.28, 0.22, 0.25, 0.42, 0.2, 0.12], ['box', ROPE, 0.09, 0.57, 0.62, 0, 0, 0], ['ball', '#c9b48a', 0.1, 0.09, 0.09, 0, 0.57, 0]],
  chair: [['box', WOOD, 0.46, 0.06, 0.44, 0, 0.42, 0], ...[[-0.2, 0.18], [0.2, 0.18]].map(([x, z]) => ['box', WOOD, 0.06, 0.42, 0.06, x, 0, z]), ...[-0.2, 0.2].map((x) => ['box', WOOD, 0.06, 1.0, 0.06, x, 0, -0.19]), ['box', WOOD, 0.4, 0.1, 0.04, 0, 0.84, -0.19], ['box', WOOD, 0.4, 0.08, 0.04, 0, 0.62, -0.19]],
  // (a trestle with bolts of cloth on it: the Tailor's shop, until there is one)
  clothTable: [['box', OLD, 1.5, 0.07, 0.6, 0, 0.74, 0], ...[-0.6, 0.6].flatMap((x) => [...bar([x, 0, -0.24], [x, 0.75, 0.06], 0.07, WOOD), ...bar([x, 0, 0.24], [x, 0.75, -0.06], 0.07, WOOD)]), ...log(0.52, 0.09, [-0.44, 0.89, 0.02], '#e8736a', 'z', SHEET), ...log(0.52, 0.09, [-0.24, 0.89, 0], '#7fb2d9', 'z', SHEET), ['box', '#e6dabb', 0.36, 0.12, 0.42, 0.14, 0.81, 0], ['box', '#a8483e', 0.34, 0.07, 0.4, 0.14, 0.93, 0], ['box', '#c9a24a', 0.05, 0.05, 0.24, 0.55, 0.81, 0.02]],
  // ---- at the frames and the tower
  sawhorse: [...[-0.62, 0.62].flatMap((x) => [...bar([x, 0, -0.3], [x, 0.68, 0], 0.08, WOOD), ...bar([x, 0, 0.3], [x, 0.68, 0], 0.08, WOOD), ['box', WOOD, 0.1, 0.1, 0.5, x, 0.64, 0]]), ['box', NEW, 2.1, 0.08, 0.28, 0.1, 0.74, 0], ['box', '#c9d4d8', 0.6, 0.13, 0.02, 0.62, 0.82, 0.03], ['box', WOOD, 0.14, 0.17, 0.05, 0.98, 0.82, 0.03]],
  toolbox: [['box', '#8a6b45', 0.72, 0.24, 0.34, 0, 0, 0], ['box', WOOD, 0.05, 0.42, 0.3, -0.33, 0, 0], ['box', WOOD, 0.05, 0.42, 0.3, 0.33, 0, 0], ...bar([-0.33, 0.39, 0], [0.33, 0.39, 0], 0.05, WOOD), ...bar([-0.18, 0.2, 0.05], [0.02, 0.47, 0.09], 0.05, NEW), ['box', IRON, 0.18, 0.08, 0.08, 0.03, 0.44, 0.09], ...bar([0.12, 0.2, -0.04], [0.2, 0.42, -0.06], 0.05, '#b23a34')],
  boards: [['box', NEW, 2.3, 0.09, 0.62, 0, 0.1, 0], ['box', '#bd9869', 2.25, 0.09, 0.6, 0.05, 0.19, 0.01], ['box', NEW, 2.3, 0.09, 0.58, -0.05, 0.28, -0.01], ['box', '#bd9869', 2.1, 0.09, 0.3, 0.04, 0.37, 0.1], ['box', WOOD, 0.12, 0.1, 0.66, -0.75, 0, 0], ['box', WOOD, 0.12, 0.1, 0.66, 0.75, 0, 0]],
  mortar: [['box', OLD, 1.1, 0.26, 0.62, 0, 0, 0], ['box', '#d3c8b0', 0.98, 0.02, 0.5, 0, 0.25, 0], ['ball', '#d3c8b0', 0.24, 0.1, 0.18, -0.15, 0.27, 0.02], ...bar([0.15, 0.24, 0.05], [0.62, 0.95, 0.2], 0.05, NEW), ['cyl', '#6e5d44', 0.2, 0.32, 0.16, 0.8, 0, -0.16, 8], ...bar([0.62, 0.34, -0.16], [0.98, 0.34, -0.16], 0.04, IRON)],
  bucket: [['cyl', '#6e5d44', 0.22, 0.34, 0.17, 0, 0, 0, 8], ...bar([-0.2, 0.36, 0], [0.2, 0.36, 0], 0.04, IRON), ['cyl', '#6e5d44', 0.2, 0.32, 0.16, 0.46, 0, 0.14, 8], ['cyl', '#d3c8b0', 0.18, 0.02, 0.18, 0.46, 0.31, 0.14, 8]],
  blocks: [['box', STONE, 0.62, 0.36, 0.42, -0.36, 0, 0], ['box', '#a89f8f', 0.6, 0.36, 0.42, 0.3, 0, 0.03], ['box', STONE, 0.58, 0.36, 0.42, -0.32, 0, -0.47], ['box', '#a89f8f', 0.62, 0.36, 0.42, 0.34, 0, -0.45], ['box', STONE, 0.6, 0.36, 0.42, -0.02, 0.36, -0.2], ['box', '#a89f8f', 0.44, 0.34, 0.4, 0.92, 0, 0.12]],
  // (what a lantern hangs in, round the block of light sea-camp.js draws: its middle is the light's)
  lantern: [['box', IRON, 0.4, 0.06, 0.4, 0, 0.18, 0], ['box', IRON, 0.36, 0.06, 0.36, 0, -0.24, 0], ['box', IRON, 0.22, 0.07, 0.22, 0, 0.24, 0], ['box', IRON, 0.05, 0.14, 0.05, 0, 0.31, 0], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ['box', IRON, 0.05, 0.36, 0.05, x * 0.15, -0.18, z * 0.15])],
  // ---- in the gardens
  spade: [...bar([0, 0, 0], [0.06, 1.1, -0.1], 0.05, NEW), ['box', IRON, 0.22, 0.22, 0.03, 0, 0, 0.01], ['box', NEW, 0.22, 0.05, 0.05, 0.06, 1.08, -0.1], ...bar([0.34, 0, 0.02], [0.22, 1.25, -0.12], 0.045, NEW), ['box', IRON, 0.05, 0.05, 0.24, 0.35, 0.05, 0.1]],
  watering: [['cyl', '#5a6f8a', 0.17, 0.32, 0.2, 0, 0, 0, 8], ...bar([0.16, 0.1, 0], [0.46, 0.4, 0], 0.05, '#5a6f8a'), ['box', '#5a6f8a', 0.05, 0.12, 0.13, 0.47, 0.35, 0], ...bar([-0.16, 0.08, 0], [-0.32, 0.26, 0], 0.035, '#5a6f8a'), ...bar([-0.32, 0.26, 0], [-0.14, 0.36, 0], 0.035, '#5a6f8a')],
  greens: [...basket(-0.28, 0, [[GREENS, -0.1, 0.05], [GREENS, 0.1, -0.06], ['#5fae46', 0.02, 0.1], ['#5fae46', 0, -0.1]]), ...basket(0.32, 0.08, [['#d8402f', -0.09, 0.03, 0.09], ['#d8402f', 0.08, 0.08, 0.09], ['#e2762e', 0.05, -0.09, 0.1], ['#e2762e', -0.07, -0.08, 0.09]])],
  barrow: [['box', OLD, 0.7, 0.3, 0.95, 0, 0.32, 0], ['box', '#5a4030', 0.6, 0.06, 0.84, 0, 0.6, 0], ['ball', '#5a4030', 0.26, 0.16, 0.34, 0, 0.64, 0.02], ...[-0.3, 0.3].flatMap((x) => [...bar([x, 0.36, 0.5], [x * 1.05, 0.55, -1.05], 0.06, WOOD), ['box', WOOD, 0.07, 0.36, 0.07, x, 0, -0.36]]), ...log(0.09, 0.25, [0, 0.25, 0.68], WOOD, 'x', '#8a6b45', 8), ...[-0.16, 0.16].flatMap((x) => bar([x * 1.6, 0.34, 0.42], [x, 0.25, 0.7], 0.05, WOOD))],
};
/** How far each reaches from its middle (m). */
export const REACH_HERE = {
  seat: 0.85, firewood: 0.55, cooking: 0.45, trunk: 0.55, bundle: 0.6, chair: 0.35, dinghy: 1.35, clothTable: 0.85, sawhorse: 1.1, toolbox: 0.4, boards: 1.15, mortar: 0.9, blocks: 0.95, spade: 0.35, watering: 0.45, greens: 0.6, barrow: 0.95,
  crate: 0.6, barrel: 0.45, planks: 1.0, rope: 0.4, pots: 0.55, rockets: 0.7, sack: 0.6, flowerPot: 0.3, sign: 0.35, board: 1.05, post: 0.15,
};

/** A keeper's sign (a home port's, hung from a wall) on a post of its own, beside a tent or a stack of timber. */
export const signOnPost = (sign) => [['box', DARKWOOD, 0.13, 3.0, 0.13, 0, 0, -0.06], ...bar([0, 2.4, -0.02], [0, 2.76, 0.36], 0.06, DARKWOOD), ...sign];
/** The notice board: boards off a wreck on two poles, a strip of canvas over them, sheets pinned up. */
export const NOTICES = [
  ['box', DARKWOOD, 0.12, 2.2, 0.12, -0.8, 0, 0], ['box', DARKWOOD, 0.12, 2.05, 0.12, 0.8, 0, 0], ['box', OLD, 1.8, 0.33, 0.07, 0, 0.92, 0], ['box', '#8a6b45', 1.72, 0.33, 0.07, 0.03, 1.26, 0.01], ['box', OLD, 1.78, 0.33, 0.07, -0.02, 1.6, 0],
  ['gable', CANVAS[1], 2.0, 0.24, 0.5, 0, 2.02, 0, 'x', CANVAS[1], 0.02],
  ['quad', SHEET, 0.34, 0.4, 'f', -0.55, 1.4, 0.052], ['quad', '#efe2c4', 0.3, 0.36, 'f', -0.1, 1.46, 0.052], ['quad', SHEET, 0.36, 0.3, 'f', 0.42, 1.56, 0.052], ['quad', '#f8ecd0', 0.32, 0.34, 'f', 0.25, 1.08, 0.052], ['quad', SHEET, 0.3, 0.3, 'f', -0.45, 1.02, 0.052],
];

/** A tent, close by: its door open and tied back either side of the pole, a seam, a patch. In its own space over its foot (sea-camp.js stands it 0.2 m into the ground). */
export function tentParts(P) {
  const w = P.w, z = P.len / 2, cloth = CANVAS[(P.cloth + 1) % CANVAS.length], back = [0, 0.3, z - 3], top = w * 0.93 - 0.2, side = (t, dz, o = 0.02) => [1, -1].map((e) => [e * (w * 0.537 * (1 - t) + o), top * t - 0.2 * (1 - t) + o * 0.6, dz]);
  const out = [face(DIM, back, [-w * 0.24, -0.2, z + 0.02], [w * 0.24, -0.2, z + 0.02], [0, w * 0.6, z + 0.02])];
  for (const e of [-1, 1]) out.push(face(cloth, back, [e * w * 0.015, w * 0.62, z + 0.05], [e * w * 0.2, -0.2, z + 0.05], [e * w * 0.36, -0.2, z + 0.16]), face(cloth, back, [e * w * 0.015, w * 0.62, z + 0.05], [e * w * 0.36, -0.2, z + 0.16], [e * w * 0.2, w * 0.3, z + 0.05]));
  // (a tie round each flap; the patch on the slope: a square of another cloth)
  const a = side(0.3, -z * 0.35), b = side(0.62, -z * 0.35), c = side(0.62, -z * 0.35 + 0.8), d = side(0.3, -z * 0.35 + 0.8), k = P.cloth % 2;
  out.push(face(cloth, [0, 0, 0], a[k], b[k], c[k], d[k]));
  return out;
}
/** Its guy ropes: three a side, [from (on the slope), to (where the peg goes)] in the tent's own space, over its foot. */
export const ropesOf = (P) => [1, -1].flatMap((e) => [-0.82, 0, 0.82].map((k) => [[e * P.w * 0.537 * 0.42, P.w * 0.93 * 0.58 - 0.18, (k * P.len) / 2], [e * (P.w * 0.537 + 0.85), 0, (k * P.len) / 2 * 1.12]]));

const SHUTTERS = ['#3d6a8a', '#4f7a4a', '#8a2f2a'], PANE = '#efe8d8';
/** A finished house, close by, over its floor: its door's frame and handle, its windows' frames, sills and shutters; `sign`: its keeper's, on the side of the door away from the steps. */
export function houseParts(P, sign = null, low = false) {
  const H = CAMP.house, [dw, dh] = H.doorway, { y, w, h } = H.sash, dx = H.door * P.hw, z = P.hd, out = [], y0 = y - h / 2, paint = SHUTTERS[P.n % 3], sx = dx - P.hand * (dw / 2 + 0.5);
  for (const e of [-1, 1]) out.push(['box', NEW, 0.13, dh + 0.14, 0.12, dx + e * (dw / 2 + 0.065), 0, z + 0.05, 'bu']);
  out.push(['box', NEW, dw + 0.4, 0.15, 0.2, dx, dh, z + 0.06, 'b'], ['box', '#c9a24a', 0.07, 0.07, 0.07, dx - P.hand * 0.34, 0.95, z + 0.08]);
  for (const s of H.windows) {
    const x = s * P.hw, f = z + 0.075;
    out.push(['box', NEW, w + 0.22, 0.08, 0.18, x, y0 - 0.08, z + 0.09, 'b'], ['box', NEW, w + 0.18, 0.09, 0.1, x, y0 + h, z + 0.05, 'b']);
    if (!low) out.push(['box', PANE, 0.05, h, 0.03, x, y0, f, 'b'], ['box', PANE, w, 0.05, 0.03, x, y - 0.025, f, 'b']);
    for (const e of [-1, 1]) { const at = x + e * (w / 2 + 0.23); if (Math.abs(at - dx) > dw / 2 + 0.36 && !(sign && Math.abs(at - sx) < 0.3) && Math.abs(at) < P.hw - 0.2) out.push(['box', paint, 0.4, h + 0.06, 0.05, at, y0 - 0.03, z + 0.035, 'b']); }
  }
  out.push(['box', NEW, 0.18, 0.08, w + 0.22, P.hw + 0.09, y0 - 0.08, 0, 'l'], ['box', NEW, 0.1, 0.09, w + 0.18, P.hw + 0.05, y0 + h, 0, 'l']);
  if (!low) out.push(['box', PANE, 0.03, h, 0.05, P.hw + 0.075, y0, 0, 'l'], ['box', PANE, 0.03, 0.05, w, P.hw + 0.075, y - 0.025, 0, 'l']);
  return out;
}

/** The bench at the top, in the middle of its collider's foot (TOWN_WALK.bench: `w`, `h`, `d` its size): sawn boards on two legs; `posts`, a plank on two stones. */
export const benchParts = (kind, w, h, d) => (kind === 'posts'
  ? [['box', OLD, w + 0.2, 0.09, d + 0.02, 0, h - 0.09, 0], ['cyl', ROUGH, 0.2, h - 0.03, 0.25, -w / 2 + 0.2, -0.06, 0, 6], ['cyl', ROUGH, 0.22, h - 0.03, 0.23, w / 2 - 0.22, -0.06, 0, 7]]
  : [['box', NEW, w, 0.09, d, 0, h - 0.09, 0], ['box', WOOD, 0.12, h - 0.09, d - 0.08, -w / 2 + 0.22, 0, 0, 'tu'], ['box', WOOD, 0.12, h - 0.09, d - 0.08, w / 2 - 0.22, 0, 0, 'tu'], ...bar([-w / 2 + 0.22, 0.12, 0], [w / 2 - 0.22, 0.12, 0], 0.07, WOOD)]);
