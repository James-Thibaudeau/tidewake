// The shapes a dive site is drawn from (Phase 23.3; dive-art.js puts them
// together). Everything you can stand on or bump into is drawn on its own
// collider, so what you see is what is solid:
//   a round one   a coral head (lumps round its shoulder), dead coral that
//                 gives way, a rock stack, a cask on end, a drum of ice, the
//                 rim of a bubble column                          (headParts)
//   a square one  a wreck's planking, a crate, a terrace of reef, a table of
//                 rock, a block of ice                            (slabParts)
// (rock is a form of its own, rockForm: worn beds and splits up its sides, never
// more than a hand's width out from the collider and flat on top to its edge)
// and what only dresses a site: an iceberg's foot, a floe from below, an air
// bell on its chain, a crack's walls, a kelp stalk or an anchor chain to climb
// (a ladder's rungs where hands and feet go), an anchor, and what sways: kelp,
// sea grass, sea fans, anemones, weed on a wreck.
// Two helpers make the parts: solid() (with `aKind` and `aTurn`, the detail
// dive-water.js draws) and soft() (with `aSway`, how far a vertex sways).
import * as THREE from 'three';
import { part as plainPart, jitter } from '../props.js';
import { made, making } from '../made.js';
import { madeOf } from '../render/surface-geo.js';
import { TAU, mulberry32, clamp } from '../util.js';
import { DIVE } from '../config.js';
import { LADDER_STAND } from './ladders.js';
import { KIND } from './dive-water.js';

const fill = (g, name, v) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));

// What a part is made of (render/surfaces.js): iron goes by its kind, and a colour says the rest (made.js: the bells'
// bronze, a creature's wet hide). Wood, rock, coral, masonry, sand and ice say nothing: the water draws their boards, beds
// and joints itself (dive-water.js), and a surface would draw them a second time over; and ice would mirror a sky it can't see.
const part = making(plainPart);
const OF = { [KIND.metal]: 'iron' };

/** A solid part: part() with the detail's kind and which way the piece lies. `flat`: faceted. */
export function solid(geo, color, t = {}, kind = KIND.plain, turn = 0, flat = false) {
  const g = part(geo, OF[kind] && !color.surf ? made(OF[kind], color) : color, t);
  if (flat) g.computeVertexNormals();
  fill(g, 'aKind', kind); fill(g, 'aTurn', turn); fill(g, 'aSway', 0);
  return g;
}

/** A part that sways: `amp` m at `tall` m above `foot` (its root's height in the level; a negative `tall` hangs), less nearer it, none at the root. */
export function soft(geo, color, t = {}, { foot = 0, tall = 1, amp = 0.1 } = {}) {
  const g = part(geo, color, t), p = g.attributes.position, s = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) s[i] = amp * Math.min(1.4, Math.max(0, (p.getY(i) - foot) / tall)) ** 1.6;
  g.setAttribute('aSway', new THREE.BufferAttribute(s, 1));
  fill(g, 'aKind', 0); fill(g, 'aTurn', 0);
  return g;
}

/** Turn parts built in a ladder's (or any) own space to stand at (x, y, z), turned `rot`. */
export function placed(parts, x, y, z, rot = 0) {
  for (const g of parts) { g.rotateY(rot); g.translate(x, y, z); }
  return parts;
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
/** A lump `r` m across its middle, of coral or stone: 80 triangles, or 32 on Low. */
export const lump = (r, seed, low = false) => jitter(low ? new THREE.OctahedronGeometry(r, 1) : new THREE.IcosahedronGeometry(r, 1), r * 0.16, seed);

// coral, as [side, top, growth]
export const CORALS = [
  ['#d9705c', '#f3a183', '#f6c35a'], ['#c9689f', '#eba0c8', '#f08a5d'], ['#e39a48', '#f6cf7a', '#d9705c'],
  ['#8f7fd6', '#bdb4f0', '#f3a183'], ['#e8c04f', '#f7e08e', '#c9689f'],
];
const HEADS = {
  dead: { side: '#b5aa9c', top: '#d9d0c4', kind: KIND.dead, segs: 10, taper: 0.8, lumps: 3, grow: '#c9c0b3' },
  ice: { side: '#9fcfe6', top: '#f1fbff', kind: KIND.ice, segs: 8, taper: 0.9, lumps: 0, cap: 0.16, flat: true },
  stone: { side: '#7d8288', top: '#9aa0a6', kind: KIND.rock, segs: 10, taper: 1, lumps: 0 },
};

/** The look a collider is drawn in, by its piece (dive-layout.js) or its tag. */
export function styleOf(c, piece) {
  if (piece?.crumble) return 'dead';
  if (piece?.kind === 'vent') return 'vent';
  if (piece?.look === 'wreck') return piece.dark ? 'hold' : 'deck';
  if (piece?.look) return piece.look;
  return c.tag === 'wood' ? 'hull' : c.tag === 'ice' ? 'ice' : 'stone';
}

const ROCK = { foot: '#5f6a68', side: '#8a9189', split: '#465357', top: '#a5af86' };
// a rock's side, from the sand to its top: [how far up, how far out from the collider (m)]
const ROCK_SIDE = [[0, 0.12], [0.2, 0.02], [0.42, -0.2], [0.62, -0.06], [0.82, -0.2], [0.93, 0.02], [1, 0.04]];

/**
 * A rock on its collider: `edge` is the way round it, [x, z, out x, out z] a point (the last two of length 1), from
 * `y0` under the sand at `ground` up to its top at `y1`. Beds stand out and sink in up its sides and splits run down
 * them; its top is flat and reaches the collider's edge all round, so what holds you is drawn, and nothing is that doesn't.
 */
function rockForm(x, z, edge, y0, ground, y1, rot = 0) {
  const rng = mulberry32(Math.round(Math.abs(x * 131 + z * 877) * 10) >>> 0), n = edge.length, h = y1 - ground, pos = [], col = [];
  const side = h > 2 ? ROCK_SIDE : ROCK_SIDE.filter((_, i) => i !== 1 && i !== 4), last = side.length - 1;
  const splits = new Set();
  for (let i = Math.floor(rng() * 3); i < n - 1; i += 3 + Math.floor(rng() * 3)) splits.add(i);
  const deep = Math.min(0.42, 0.12 + h * 0.08), C = Object.fromEntries(Object.entries(ROCK).map(([k, v]) => [k, new THREE.Color(v)])), c = new THREE.Color();
  const rings = side.map(([k, out], j) => edge.map(([ex, ez, ox, oz], i) => {
    const o = j === last ? out : clamp(out + (rng() - 0.5) * 0.2 - (splits.has(i) ? deep * (0.6 + rng() * 0.6) : 0), -0.6, 0.18), t = j < last - 1 ? (rng() - 0.5) * 0.36 : 0;
    const y = j === last ? y1 : j === 0 ? Math.max(y0, ground - 0.15) : ground + h * k + (j < last - 1 ? (rng() - 0.5) * Math.min(0.5, h * 0.12) : 0);
    return [ex + ox * o - oz * t, y, ez + oz * o + ox * t];
  }));
  const tri = (a, b, d, color, tone) => { pos.push(...a, ...b, ...d); c.copy(color).multiplyScalar(tone); for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b); };
  for (let j = 0; j < last; j++) for (let i = 0; i < n; i++) {
    const m = (i + 1) % n, split = splits.has(i), a = rings[j][i], b = rings[j][m], d = rings[j + 1][m], e = rings[j + 1][i];
    const color = j === last - 1 ? C.top : split ? C.split : j ? C.side : C.foot, tone = (j === last - 1 ? 0.8 : 0.92) + rng() * 0.16;
    tri(a, e, b, color, tone); tri(b, e, d, color, tone);
  }
  for (let i = 0; i < n; i++) tri([0, y1, 0], rings[last][(i + 1) % n], rings[last][i], C.top, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const r = solid(g, ROCK.side, { x, z, ry: rot }, KIND.rock, rot);
  r.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return madeOf(r, 'plain'); // (its beds and splits are its shape, and the water's: OF)
}

/** Stones at a rock's foot, bedded in it: `n` of them round `edge`, none further out than your boots come. */
function footStones(x, z, edge, ground, rng, n, rot = 0) {
  const P = [], cs = Math.cos(rot), sn = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const [ex, ez, ox, oz] = edge[Math.floor((i + rng() * 0.8) / n * edge.length) % edge.length], r = 0.3 + rng() * 0.35, k = 0.22 - r;
    const lx = ex + ox * k, lz = ez + oz * k;
    P.push(solid(jitter(new THREE.IcosahedronGeometry(r, 0), r * 0.3, i + 21), i % 2 ? ROCK.side : ROCK.foot, { x: x + lx * cs + lz * sn, y: ground + r * 0.35, z: z - lx * sn + lz * cs, ry: rot }, KIND.rock, 0, true));
  }
  return P;
}

/** A round collider, drawn: a head of coral, rock or ice, a cask, a vent's rim. `ground`: the sand's height there. */
export function headParts(c, style, rng, ground = c.y0, low = false) {
  const P = [], h = c.y1 - c.y0, at = (y) => ({ x: c.x, y, z: c.z });
  if (style === 'vent') {
    P.push(solid(new THREE.CylinderGeometry(c.r * 0.9, c.r * 1.12, h, 10), '#474d55', at(c.y0 + h / 2), KIND.rock, 0, true));
    P.push(solid(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 10), '#12181f', at(c.y1 + 0.005)));
    for (let i = 0; i < 5; i++) { const a = rng() * TAU, r = 0.16 + rng() * 0.16; P.push(solid(lump(r, i + 3, low), '#565d66', { x: c.x + Math.cos(a) * (c.r + 0.15), y: ground + r * 0.3, z: c.z + Math.sin(a) * (c.r + 0.15), sy: 0.7 }, KIND.rock)); }
    return P;
  }
  if (style === 'crate') {
    // a cask on end: staves, three hoops and a lid set in
    P.push(solid(new THREE.CylinderGeometry(c.r, c.r, h - 0.05, 14, 1), '#8a6238', at(c.y0 + (h - 0.05) / 2), KIND.plain, 0, true));
    P.push(solid(new THREE.CylinderGeometry(c.r * 0.93, c.r * 0.93, 0.05, 14), '#a8804c', at(c.y1 - 0.025), KIND.wood));
    for (const k of [0.12, 0.5, 0.88]) { const y = ground + (c.y1 - ground) * k; P.push(solid(new THREE.CylinderGeometry(c.r * 1.02, c.r * 1.02, 0.09, 14, 1, true), '#3f464f', at(y), KIND.metal)); }
    return P;
  }
  if (style === 'rock') {
    const n = 11, edge = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a), z = Math.sin(a); return [x * c.r, z * c.r, x, z]; });
    return [rockForm(c.x, c.z, edge, c.y0, Math.max(c.y0, ground), c.y1), ...footStones(c.x, c.z, edge, ground, rng, 3)];
  }
  const coral = style === 'coral' ? pick(rng, CORALS) : null;
  const S = coral ? { side: coral[0], top: coral[1], kind: KIND.coral, segs: 12, taper: 0.86, lumps: 6, grow: coral[2] } : HEADS[style] || HEADS.stone;
  const cap = S.cap || 0.07;
  if (coral || style === 'dead') {
    // a head of coral swells out of the sand: narrow at its foot, fullest under its top
    const g0 = Math.max(c.y0, ground - 0.2), hh = c.y1 - cap - g0;
    const prof = [[0.62, 0], [0.8, 0.18], [0.97, 0.5], [1.04, 0.78], [1.0, 1]].map(([r, y]) => new THREE.Vector2(c.r * r, y * hh));
    P.push(solid(jitter(new THREE.LatheGeometry(prof, S.segs), 0.05, Math.round(c.x * 31 + c.z * 17)), S.side, at(g0), S.kind));
  } else P.push(solid(new THREE.CylinderGeometry(c.r, c.r * S.taper, h - cap, S.segs, 1), S.side, at(c.y0 + (h - cap) / 2), S.kind, 0, !!S.flat));
  P.push(solid(new THREE.CylinderGeometry(c.r, c.r, cap, S.segs), S.top, at(c.y1 - cap / 2), S.kind, 0, !!S.flat));
  // lumps round its shoulder, never above its top
  for (let i = 0; i < S.lumps; i++) {
    const a = (i + rng() * 0.6) / S.lumps * TAU, r = c.r * (0.3 + rng() * 0.16), y = c.y1 - 0.1 - r * 0.8 - rng() * Math.max(0, c.y1 - ground - r * 2) * 0.5;
    P.push(solid(lump(r, i + 11, low), i % 2 ? S.grow : S.side, { x: c.x + Math.cos(a) * c.r * 0.8, y, z: c.z + Math.sin(a) * c.r * 0.8, sy: 0.8 }, S.kind));
  }
  return P;
}

/** A box collider as { cx, cy, cz, hx, hy, hz, rot } (the half sizes positive, however it was made). */
export function boxOf(c) {
  if (c.type === 'obox') return { cx: c.c[0], cy: c.c[1], cz: c.c[2], hx: Math.abs(c.h[0]), hy: Math.abs(c.h[1]), hz: Math.abs(c.h[2]), rot: c.rot || 0 };
  return { cx: (c.min[0] + c.max[0]) / 2, cy: (c.min[1] + c.max[1]) / 2, cz: (c.min[2] + c.max[2]) / 2, hx: (c.max[0] - c.min[0]) / 2, hy: (c.max[1] - c.min[1]) / 2, hz: (c.max[2] - c.min[2]) / 2, rot: 0 };
}

const SLABS = {
  hull: { side: '#8a6238', top: '#a27847', kind: KIND.wood },
  deck: { side: '#8f683c', top: '#b08a55', kind: KIND.wood },
  hold: { side: '#4a3626', top: '#6a4e34', kind: KIND.wood },
  crate: { side: '#9a743f', top: '#bd955a', kind: KIND.wood, frame: '#6e5029' },
  ice: { side: '#9fcfe6', top: '#f1fbff', kind: KIND.ice, cap: 0.16 },
  stone: { side: '#7d8288', top: '#9aa0a6', kind: KIND.rock, cap: 0.08 },
  // the drowned court's steps and terraces (its columns are court-art.js's own)
  temple: { side: '#b7b28f', top: '#c9c3a0', kind: KIND.block, cap: 0.22 },
};

/** A square collider, drawn: planking, a crate, a terrace of reef, a table of rock, a block of ice. */
export function slabParts(c, style, rng, ground = -Infinity, low = false) {
  const B = boxOf(c), P = [];
  if (style === 'rock') {
    // round the box, a point every metre or so, its corners standing out both ways
    const edge = [], nx = Math.max(3, Math.round(B.hx * 2 / 1.1)), nz = Math.max(3, Math.round(B.hz * 2 / 1.1));
    const run = (m, ax, az, bx, bz, ox, oz) => { for (let i = 0; i < m; i++) { const k = i / m, e = i ? 1 : Math.SQRT1_2; edge.push([ax + (bx - ax) * k, az + (bz - az) * k, i ? ox : Math.sign(ax) * e, i ? oz : Math.sign(az) * e]); } };
    run(nx, -B.hx, -B.hz, B.hx, -B.hz, 0, -1); run(nz, B.hx, -B.hz, B.hx, B.hz, 1, 0); run(nx, B.hx, B.hz, -B.hx, B.hz, 0, 1); run(nz, -B.hx, B.hz, -B.hx, -B.hz, -1, 0);
    const y0 = B.cy - B.hy, foot = Number.isFinite(ground) ? Math.max(y0, ground) : y0;
    return [rockForm(B.cx, B.cz, edge, y0, foot, B.cy + B.hy, B.rot), ...footStones(B.cx, B.cz, edge, foot, rng, Math.round((B.hx + B.hz) * 1.2), B.rot)];
  }
  const coral = style === 'coral' ? pick(rng, CORALS) : null;
  const S = coral ? { side: '#8f8275', top: coral[1], kind: KIND.rock, topKind: KIND.coral, cap: 0.14, lumps: coral[0], grow: coral[2] } : SLABS[style] || SLABS.stone;
  const cap = Math.min(S.cap || 0.06, B.hy), cs = Math.cos(B.rot), sn = Math.sin(B.rot);
  const at = (lx, y, lz) => ({ x: B.cx + lx * cs + lz * sn, y, z: B.cz - lx * sn + lz * cs, ry: B.rot });
  P.push(solid(new THREE.BoxGeometry(2 * B.hx, Math.max(0.02, 2 * B.hy - cap), 2 * B.hz), S.side, at(0, B.cy - cap / 2, 0), S.kind, B.rot));
  // (a terrace's cap hangs over its face a little)
  const over = S.cap ? 0.1 : 0;
  P.push(solid(new THREE.BoxGeometry(2 * (B.hx + over), cap, 2 * (B.hz + over)), S.top, at(0, B.cy + B.hy - cap / 2, 0), S.topKind ?? S.kind, B.rot));
  if (S.frame) {
    // a crate: corner posts and a band round its top, proud of the boards
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(solid(new THREE.BoxGeometry(0.14, 2 * B.hy, 0.14), S.frame, at(a * (B.hx - 0.04), B.cy, b * (B.hz - 0.04)), KIND.plain, B.rot));
    for (const s of [-1, 1]) {
      P.push(solid(new THREE.BoxGeometry(2 * B.hx + 0.06, 0.12, 0.1), S.frame, at(0, B.cy + B.hy - 0.07, s * B.hz), KIND.plain, B.rot));
      P.push(solid(new THREE.BoxGeometry(0.1, 0.12, 2 * B.hz + 0.06), S.frame, at(s * B.hx, B.cy + B.hy - 0.07, 0), KIND.plain, B.rot));
    }
  }
  if (S.lumps && Number.isFinite(ground)) {
    // boulders (or coral) heaped against its faces, and growth under its lip
    const n = Math.round((B.hx + B.hz) * 1.6);
    for (let i = 0; i < n; i++) {
      const side = i % 4, u = (rng() * 2 - 1) * 0.9, r = 0.35 + rng() * 0.4, high = S.grow && rng() < 0.5;
      const lx = side < 2 ? u * B.hx : (side === 2 ? 1 : -1) * B.hx, lz = side < 2 ? (side ? 1 : -1) * B.hz : u * B.hz;
      const y = high ? ground + (B.cy + B.hy - ground) * (0.35 + rng() * 0.5) : ground + r * 0.3;
      P.push(solid(lump(r, i + 21, low), high ? (i % 2 ? S.grow : S.lumps) : S.lumps, { ...at(lx, y, lz), sy: 0.75, sx: 1, sz: 1 }, high ? KIND.coral : S.kind));
    }
  }
  return P;
}

/** An iceberg's foot on its collider: the wall, and great lumps of ice on and behind it, up through the sea's top. */
export function bergParts(c, rng) {
  const B = boxOf(c), P = slabParts(c, 'ice', rng), cs = Math.cos(B.rot), sn = Math.sin(B.rot), n = Math.max(4, Math.round(B.hx / 1.7));
  for (let i = 0; i < n; i++) {
    const lx = ((i + 0.5) / n * 2 - 1) * B.hx, r = 2.4 + rng() * 1.2, y = -1.2 - rng() * 2.5;
    const g = jitter(new THREE.IcosahedronGeometry(1, 0), 0.22, i + 5);
    P.push(solid(g, i % 2 ? '#b4dcee' : '#a3d1e6', { x: B.cx + lx * cs, y, z: B.cz - lx * sn, ry: B.rot + rng(), sx: r, sy: r * 1.3, sz: B.hz * 0.95 }, KIND.ice, 0, true));
  }
  return P;
}

/** A floe seen from below: a slab of ice at the sea's top, thick in the middle, with a few teeth of ice hanging from it. */
export function floeParts(f, rng) {
  const P = [], g = jitter(new THREE.CylinderGeometry(f.r, f.r * 0.7, 0.9, 7, 1), 0.3, Math.round(f.x * 7 + f.z));
  P.push(solid(g, '#a9d3e6', { x: f.x, y: -0.5, z: f.z, ry: rng() * TAU }, KIND.ice, 0, true));
  for (let i = 0; i < 3; i++) { const a = rng() * TAU, d = rng() * f.r * 0.6, h = 0.5 + rng() * 0.9; P.push(solid(new THREE.ConeGeometry(0.22, h, 5), '#c9e7f4', { x: f.x + Math.cos(a) * d, y: -0.95 - h / 2, z: f.z + Math.sin(a) * d, rx: Math.PI }, KIND.ice, 0, true)); }
  return P;
}

/** A crack's walls, down into the dark, and its bottom far below. */
export function crackParts(k, top) {
  // (a box's x runs along the crack's length: (-dz, dx); its long walls stand ±half along (dx, dz))
  const P = [], bot = top - 10, h = top - bot, t = 0.5, nx = -k.dz, nz = k.dx, ry = Math.atan2(-k.dx, -k.dz);
  for (const s of [-1, 1]) {
    P.push(solid(new THREE.BoxGeometry(2 * k.len + 2 * t, h, t), '#4d4a4f', { x: k.x + k.dx * s * (k.half + t / 2), y: bot + h / 2, z: k.z + k.dz * s * (k.half + t / 2), ry, c2: '#15191f', split: 0.75, soft: 0.25 }, KIND.rock));
    P.push(solid(new THREE.BoxGeometry(t, h, 2 * k.half), '#4d4a4f', { x: k.x + nx * s * (k.len + t / 2), y: bot + h / 2, z: k.z + nz * s * (k.len + t / 2), ry, c2: '#15191f', split: 0.75, soft: 0.25 }, KIND.rock));
  }
  P.push(solid(new THREE.BoxGeometry(2 * k.len, 0.3, 2 * k.half), '#080c12', { x: k.x, y: bot, z: k.z, ry }));
  return P;
}

/**
 * An air bell over spot b: a bronze bell, green with the sea, hung on a chain; its lip is the helmet's height up.
 * { solid, shell, lining }: the shell is taken away while you are in it, and the lining (no ink: it would show from
 * outside) is seen through where the near side was, so you look into the bell (dive-art.js, seeBells).
 */
export function bellParts(b, chainTo = 0) {
  const P = [], r = (b.r ?? DIVE.bell.r) * 1.08, y0 = b.y + 1.35, at = (y) => ({ x: b.x, y, z: b.z });
  const prof = [[1.0, 0], [0.97, 0.14], [0.86, 0.5], [0.7, 0.84], [0.44, 1.06], [0.16, 1.14], [0.001, 1.15]].map(([x, y]) => new THREE.Vector2(x * r, y));
  const shell = [solid(new THREE.LatheGeometry(prof, 14), made('brass', '#c08a45'), { ...at(y0), c2: '#5fa594', split: 0.3, soft: 0.2 })];
  // (the inside, seen from below as you come up into it)
  const lining = [solid(new THREE.LatheGeometry(prof.map((v) => new THREE.Vector2(v.x * 0.94, v.y * 0.96)).reverse(), 14), '#5b4226', at(y0 + 0.02))];
  P.push(solid(new THREE.TorusGeometry(r, 0.07, 6, 14), '#3c434c', { ...at(y0 + 0.03), rx: Math.PI / 2 }, KIND.metal));
  P.push(solid(new THREE.TorusGeometry(0.16, 0.04, 5, 8), '#3c434c', at(y0 + 1.27), KIND.metal));
  const top = Math.min(chainTo, y0 + 9), len = Math.max(0.1, top - y0 - 1.4);
  P.push(solid(new THREE.CylinderGeometry(0.035, 0.035, len, 5), '#3c434c', at(y0 + 1.4 + len / 2), KIND.metal));
  return { solid: P, shell, lining };
}

/**
 * Something to climb, in a ladder's own space (ladder-art.js: the foot at the
 * origin, y up, z out from the wall, rungs every DIVE.ladder.rung where hands
 * and feet go): an anchor chain (`look: 'chain'`: great links, a stud across
 * each for a rung), pillar coral (`'reef'`: two branching stems, a pale plate of
 * coral out from between them for each rung) or a kelp stalk (two stems twined,
 * a bladder across them for each rung). Returns { solid, soft }.
 */
export function climbParts(l, rng) {
  const H = l.y1 - l.y0, R = DIVE.ladder.rung, S = LADDER_STAND, w = l.w, hard = [], sway = [];
  if (l.look === 'chain') {
    for (let y = 0.1, i = 0; y < H + 0.3; y += 0.3, i++) hard.push(solid(new THREE.TorusGeometry(0.17, 0.045, 5, 8), '#4b535d', { y, z: S, ry: i % 2 ? Math.PI / 2 : 0, sy: 1.25 }, KIND.metal));
    for (let k = 1; k * R < H - 0.05; k++) hard.push(solid(new THREE.CylinderGeometry(0.03, 0.03, w, 5), '#5a626d', { y: k * R, z: S, rz: Math.PI / 2 }, KIND.metal));
    // over the rail and made fast on deck
    hard.push(solid(new THREE.BoxGeometry(0.12, 0.12, S + 0.5), '#4b535d', { y: H + 0.08, z: (S - 0.5) / 2 }, KIND.metal));
    hard.push(solid(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 7), '#3c434c', { y: H + 0.2, z: -0.5 }, KIND.metal));
    return { solid: hard, soft: sway };
  }
  if (l.look === 'reef') {
    // the stems: knuckle on knuckle up the face, a stub off to the side here and there, and fingers spread over the top
    const knuckle = 0.75, n = Math.ceil((H + 0.25) / knuckle), step = (H + 0.25) / n;
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) hard.push(solid(new THREE.CylinderGeometry(0.07, 0.1, step + 0.04, 6, 1), i % 2 ? '#e8745a' : '#d9604c', { x: s * (w / 2 + 0.05), y: (i + 0.5) * step, z: S - 0.02, rz: s * (i % 2 ? 0.05 : -0.05) }, KIND.coral));
      for (let y = 0.8 + (s > 0 ? 0.6 : 0); y < H - 0.3; y += 1.2) hard.push(solid(new THREE.CylinderGeometry(0.035, 0.06, 0.4, 5), '#f0906e', { x: s * (w / 2 + 0.2), y, z: S, rz: -s * 0.8 }, KIND.coral));
      for (const [a, len] of [[-0.35, 0.5], [0.15, 0.7], [0.65, 0.5]]) hard.push(solid(new THREE.CylinderGeometry(0.03, 0.065, len, 5).translate(0, len / 2, 0), '#f0906e', { x: s * (w / 2 + 0.05), y: H + 0.15, z: S - 0.02, rz: -s * a }, KIND.coral));
    }
    for (let k = 1; k * R < H - 0.05; k++) hard.push(solid(new THREE.CylinderGeometry(w / 2 + 0.02, w / 2 - 0.08, 0.07, 6, 1, false, -Math.PI / 2, Math.PI), k % 2 ? '#ffe0a3' : '#f9cf86', { y: k * R - 0.03, z: 0, sz: 0.6 }, KIND.coral));
    return { solid: hard, soft: sway };
  }
  const over = 2.6;
  for (const s of [-1, 1]) {
    hard.push(solid(new THREE.CylinderGeometry(0.045, 0.075, H + 0.2, 6), '#5d7a30', { x: s * w / 2, y: (H + 0.2) / 2, z: S }));
    // above the shelf the stalk goes on up, and sways
    sway.push(soft(new THREE.CylinderGeometry(0.02, 0.045, over, 5, 4), '#6a8a36', { x: s * w / 2, y: H + 0.2 + over / 2, z: S }, { foot: H + 0.2, tall: over, amp: 0.3 }));
    for (let y = 0.9 + (s > 0 ? 0 : 0.5); y < H + over; y += 1.0) {
      const len = 0.9 + rng() * 0.7, a = s * (0.5 + rng() * 0.5);
      sway.push(soft(blade(len, 0.26), y > H ? '#7fae45' : '#6e9e3e', { x: s * w / 2, y, z: S, ry: a - Math.PI / 2 * s, rz: -s * 0.5 }, { foot: y - 0.2, tall: len, amp: 0.1 + (y > H ? 0.25 : 0) }));
    }
  }
  for (let k = 1; k * R < H - 0.05; k++) hard.push(solid(new THREE.CylinderGeometry(0.04, 0.04, w + 0.1, 6), k % 2 ? '#8a9a3c' : '#77893a', { y: k * R, z: S, rz: Math.PI / 2 }));
  return { solid: hard, soft: sway };
}

/** A blade of weed `len` long and `wid` wide, lying along +x from the origin, pointed at its tip. */
function blade(len, wid) {
  const g = new THREE.PlaneGeometry(len, wid, 3, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / len + 0.5; p.setXYZ(i, u * len, p.getY(i) * (1 - u * u) + Math.sin(u * 2.6) * 0.12 * len, 0); }
  return g;
}

/** A kelp stalk `tall` m, rooted at (x, y, z): a stem that sways, blades off it all the way up. */
export function kelpParts(x, y, z, tall, rng, low = false) {
  const P = [], W = { foot: y, tall, amp: 0.25 + tall * 0.035 };
  P.push(soft(new THREE.CylinderGeometry(0.025, 0.07, tall, 5, 6), '#57732e', { x, y: y + tall / 2, z }, W));
  P.push(soft(lump(0.16, 3, low), '#4c5f2c', { x, y: y + 0.05, z, sy: 0.5 }, { foot: y, tall, amp: 0 }));
  for (let h = 0.7 + rng() * 0.5; h < tall; h += 0.75 + rng() * 0.3) {
    const len = 0.8 + rng() * 0.9, a = rng() * TAU;
    P.push(soft(blade(len, 0.24 + rng() * 0.1), pick(rng, ['#6e9e3e', '#7fae45', '#5f8f3a', '#8a9a3c']), { x, y: y + h, z, ry: a, rz: 0.35 + rng() * 0.5 }, W));
  }
  return P;
}

/** A tuft of sea grass (or weed hanging, with `hang`), `tall` m. */
export function grassParts(x, y, z, tall, rng, color = '#5fa05a', hang = false) {
  const P = [];
  for (let i = 0; i < 5; i++) {
    const h = tall * (0.6 + rng() * 0.5), a = rng() * TAU, g = new THREE.PlaneGeometry(0.09, h, 1, 2).translate(0, h / 2, 0);
    P.push(soft(g, color, { x: x + Math.cos(a) * 0.12, y, z: z + Math.sin(a) * 0.12, ry: a, rx: hang ? Math.PI - 0.15 + rng() * 0.3 : (rng() - 0.5) * 0.4 }, { foot: y, tall: hang ? -h : h, amp: hang ? 0.08 : 0.12 }));
  }
  return P;
}

/** A sea fan `r` m across on a short stem, facing `a`. */
export function fanParts(x, y, z, r, a, color) {
  const W = { foot: y, tall: r * 1.6, amp: 0.07 };
  return [
    soft(new THREE.CircleGeometry(r, 7, 0, Math.PI), color, { x, y: y + r * 0.35, z, ry: a }, W),
    soft(new THREE.CylinderGeometry(0.03, 0.05, r * 0.4, 5), '#5a3f3a', { x, y: y + r * 0.2, z }, W),
  ];
}

/** A cluster of small coral on the sand: tubes, a knob or branching fingers. Solid parts, but nothing to stand on. */
export function coralBits(x, y, z, rng, low = false) {
  const P = [], C = pick(rng, CORALS), kind = Math.floor(rng() * 3);
  if (kind === 0) for (let i = 0; i < 4; i++) { const h = 0.25 + rng() * 0.4, a = rng() * TAU; P.push(solid(new THREE.CylinderGeometry(0.09, 0.06, h, 6), i % 2 ? C[0] : C[2], { x: x + Math.cos(a) * 0.14, y: y + h / 2, z: z + Math.sin(a) * 0.14, rx: (rng() - 0.5) * 0.3, rz: (rng() - 0.5) * 0.3 }, KIND.coral)); }
  else if (kind === 1) P.push(solid(lump(0.28 + rng() * 0.2, 7, low), C[0], { x, y: y + 0.1, z, sy: 0.7 }, KIND.coral));
  else for (let i = 0; i < 5; i++) { const h = 0.3 + rng() * 0.35, a = rng() * TAU; P.push(solid(new THREE.ConeGeometry(0.06, h, 5), C[1], { x: x + Math.cos(a) * 0.1, y: y + h / 2, z: z + Math.sin(a) * 0.1, rx: Math.sin(a) * 0.45, rz: -Math.cos(a) * 0.45 }, KIND.coral)); }
  return P;
}

/** An anemone: a stub with a ring of arms that sway. Returns { solid, soft }. */
export function anemoneParts(x, y, z, rng) {
  const C = pick(rng, ['#f08a5d', '#eba0c8', '#f6cf7a', '#b3adea']), sway = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sway.push(soft(new THREE.ConeGeometry(0.035, 0.3, 4).translate(0, 0.15, 0), C, { x: x + Math.cos(a) * 0.1, y: y + 0.16, z: z + Math.sin(a) * 0.1, rx: Math.sin(a) * 0.6, rz: -Math.cos(a) * 0.6 }, { foot: y + 0.16, tall: 0.3, amp: 0.05 })); }
  return { solid: [solid(new THREE.CylinderGeometry(0.13, 0.16, 0.18, 8), '#8a4a55', { x, y: y + 0.09, z }, KIND.coral)], soft: sway };
}

/** A small stone or lump of ice on the sand. */
export function stoneParts(x, y, z, r, rng, ice = false, low = false) {
  return [solid(lump(r, Math.round(x * 13 + z * 7), low), ice ? '#b4dcee' : pick(rng, ['#66737a', '#59646b', '#74807f']), { x, y: y + r * 0.25, z, sy: 0.65, ry: rng() * TAU }, ice ? KIND.ice : KIND.rock)];
}

/** An old anchor lying at (x, y, z), its shank along `ry`. */
export function anchorParts(x, y, z, ry, s = 1) {
  const cs = Math.cos(ry), sn = Math.sin(ry), at = (l, h, t = {}) => ({ x: x + l * cs * s, y: y + h * s, z: z - l * sn * s, ry, ...t });
  return [
    solid(new THREE.BoxGeometry(1.7 * s, 0.14 * s, 0.14 * s), '#3c434c', at(0, 0.12, { rz: 0.08 }), KIND.metal),
    solid(new THREE.BoxGeometry(0.12 * s, 0.12 * s, 1.0 * s), '#3c434c', at(-0.7, 0.2), KIND.metal),
    solid(new THREE.TorusGeometry(0.5 * s, 0.07 * s, 5, 10, Math.PI), '#3c434c', at(0.85, 0.1, { rx: Math.PI / 2, rz: -Math.PI / 2 }), KIND.metal),
    solid(new THREE.TorusGeometry(0.14 * s, 0.035 * s, 5, 8), '#4b535d', at(-0.95, 0.22, { rx: Math.PI / 2 }), KIND.metal),
  ];
}
