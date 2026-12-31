// Each port's way up to its feature, and how anything walked on in a town is laid (Phase 22.1,
// docs/feature-plan.md, "The way up"). A way is pieces (treads, landings, a gallery, a wall walk)
// in its lot's own space (x along its front, +z out of its door, y up from its floor); laid()
// turns a piece into a collider (a slab where there is room to walk under it, else built up from
// the ground), and railed() puts a rail along every side of one that falls more than
// TOWN_WALK.railOver, wherever nothing else stands there. At the top is a bench (bench()).
//   Port Haven, Saltmarsh   a stair round the tower's shaft, four flights to a gallery
//   Northwatch              a stair up the back of the battery, through a gap in its parapet
//   Coralgate               one long flight up the back of the gate, over the arch, to a tower's top
//   Lanternfall             the lantern stair itself (the main street), to the chapel's terrace
//   Brightwater             from the end of the path a flight up the side of the ring's terrace, a stair round its wall to the
//                           rim (and beside its foot the stair to the ring's gate, laid with the streets: town-layout.js)
//   Driftwood Landing       a stair up her ribs, along her side, to a lookout on her keel
//   Frostharbor             the path up the hill to the longhall's door
//   Windrest                a path along the ridge in front of all five mills
//   Rowanmouth              its own path up the hill, to a bench beside it, short of the house
//   Warmwell                a path from behind the drying racks past the hot springs (and a spur down to the water), to a bench above them
//   Lionhead                a causeway to the pagoda's door, and up inside it, two flights a storey, to a gallery round the side of the top one
// Pure: no three.js, no DOM.
import { lotPoint } from '../town-layout.js';
import { stairOf } from '../town-stair.js';
import { hullHalf, hullTop } from '../town-bits.js';
import { RING } from '../town-features.js';
import { STOREY, DOORWAY } from '../town-east-villages.js';
import { obox } from './shapes.js';

/**
 * How a town is walked. A way up's treads are `tread` long and rise `rise` at most, `stair` wide;
 * a side of anything walked on that falls more than `railOver` has a rail, its collider `rail`
 * high over what it guards and `railHop` over anything beside it you could stand on, or up to whatever
 * is over it (drawn lower: nobody hops it, even from a parapet or a stair beside it); a tread with `room` under it is a slab
 * `slab` thick, and with less is built up from the ground. A place stands `door` out from its
 * steps. The town's edge is `fence` past the farthest of it. `pier`: the pier's deck, as
 * world.js builds it (its top, half its width, the deck at its end). `bench`: half its width and
 * depth, its seat, and where you stand to sit, `sit` in front of its middle. `gallery`: how high a
 * tower's gallery is over its floor, and `galleryWide` how wide (wider than the stair, for the bench).
 */
export const TOWN_WALK = {
  tread: 0.4, rise: 0.25, stair: 1.5, rail: 3.2, railHop: 1.9, railOver: 0.8, slab: 0.5, room: 2.6, door: 0.9, fence: 12,
  pier: { top: 1.625, half: 2.1, end: { top: 1.7, hw: 2.5, hd: 2 } },
  bench: { hw: 0.8, hd: 0.225, h: 0.5, sit: 0.6 },
  gallery: 9, galleryWide: 2,
};

/** Is (x, z) inside collider c (in plan), grown by `grow`? */
export function inPlan(c, x, z, grow = 0) {
  if (c.type === 'box') return x >= c.min[0] - grow && x <= c.max[0] + grow && z >= c.min[2] - grow && z <= c.max[2] + grow;
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) <= c.r + grow;
  const cs = Math.cos(c.rot), sn = Math.sin(c.rot), rx = x - c.c[0], rz = z - c.c[2];
  return Math.abs(rx * cs - rz * sn) <= c.h[0] + grow && Math.abs(rx * sn + rz * cs) <= c.h[2] + grow;
}

/** Is (x, z) in the water of pool Q (a way's `pools`)? */
export function inPool(Q, x, z) {
  const c = Math.cos(Q.yaw), s = Math.sin(Q.yaw), dx = x - Q.x, dz = z - Q.z;
  return Math.hypot((dx * c - dz * s) / Q.rx, (dx * s + dz * c) / Q.rz) < 1;
}

/** A collider's bottom and top. */
export const spanOf = (c) => (c.type === 'box' ? [c.min[1], c.max[1]] : c.type === 'cyl' ? [c.y0, c.y1] : [c.c[1] - c.h[1], c.c[1] + c.h[1]]);

/**
 * A piece of something walked on, in frame F's space: its middle, the way along it (ax, az), half its
 * length and width, its top over F's floor. `rail`: which sides may take a rail ('sides', the two
 * along it; 'all'; a list of them, [u, v] each: [0, 1] is the one along it on its right; or none); `slab`: its thickness where there is room under it; `laid: false` for
 * one that stands on something already there (a wall's top) and only wants its rails; `solid`: built up from
 * the ground however much room there is.
 */
export const piece = (cx, cz, ax, az, hl, hw, top, o = {}) => ({ cx, cz, ax, az, hl, hw, top, rail: 'sides', ...o });

/** The frame of island space itself, for pieces laid there (the lantern stair). */
export const ISLAND = { x: 0, z: 0, yaw: 0, floor: 0 };

// a point of a piece (u along it, v across it) in the island's space
const corner = (F, P, u, v) => lotPoint(F, P.cx + P.ax * u + P.az * v, P.cz + P.az * u - P.ax * v);

/** Piece P of frame F as a collider: a slab with room under it, else built up from the ground. */
export function laid(F, P, ground) {
  const top = F.floor + P.top, [x, z] = corner(F, P, 0, 0);
  let lo = Infinity, hi = -Infinity;
  for (const [u, v] of [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]]) { const g = ground(...corner(F, P, u * P.hl, v * P.hw)); lo = Math.min(lo, g); hi = Math.max(hi, g); }
  const bottom = !P.solid && top - hi >= TOWN_WALK.room ? top - (P.slab ?? TOWN_WALK.slab) : Math.min(top - (P.slab ?? TOWN_WALK.slab), lo - 0.3);
  return obox(x, (top + bottom) / 2, z, P.hw, (top - bottom) / 2, P.hl, F.yaw + Math.atan2(P.ax, P.az), P.tag || 'stone');
}

/**
 * What is beside a piece at (x, z), for a piece whose top is `top`: the ground, or the top of whatever
 * stands there that reaches up near it (a wall beside it counts as high as it goes).
 */
function beside(x, z, top, ground, colliders) {
  let y = ground(x, z);
  for (const c of colliders) {
    if (!inPlan(c, x, z)) continue;
    const [b, t] = spanOf(c);
    if (b < top + 1.0 && t > y) y = t;
  }
  return y;
}

// the top of the highest thing within reach of (x, z) that stands up from about `top` (a battlement, a parapet)
function near(x, z, top, colliders) {
  let y = -Infinity;
  for (const c of colliders) { if (c.tag === 'air' || !inPlan(c, x, z, 1.2)) continue; const [b, t] = spanOf(c); if (b < top + 1.0 && t > y) y = t; }
  return y;
}

// the bottom of the lowest thing over (x, z) that is higher than `top` + 1.8 (a rail stops under it)
function over(x, z, top, colliders) {
  let y = Infinity;
  for (const c of colliders) { if (!inPlan(c, x, z, 0.1)) continue; const b = spanOf(c)[0]; if (b > top + 1.8 && b < y) y = b; }
  return y - 0.02;
}

/**
 * Rails along the sides of the pieces of frame F where they fall more than TOWN_WALK.railOver: each side
 * looked at every half metre, 0.3 m out, and a rail laid along it in runs (inside its edge, `rail` high).
 */
export function railed(F, pieces, ground, colliders) {
  const W = TOWN_WALK, out = [];
  for (const P of pieces) {
    if (!P.rail) continue;
    const sides = Array.isArray(P.rail) ? P.rail : [[0, 1], [0, -1]];
    if (P.rail === 'all') sides.push([1, 0], [-1, 0]);
    const top = F.floor + P.top;
    for (const [su, sv] of sides) {
      // along a side: u runs its length, the side is at v = ±hw (or u = ±hl)
      const half = sv ? P.hl : P.hw, edge = sv ? P.hw : P.hl, n = Math.max(1, Math.round((2 * half) / 0.5));
      const along = (t, v) => (sv ? corner(F, P, t, sv * v) : corner(F, P, su * v, t));
      // a rail is laid in runs: each as high as it must be over its walk and over anything near it you might
      // stand on (a battlement, a parapet: out of reach of a hop from either), and stopped under whatever is
      // over it; a run ends where the rail does, or where what is over it changes
      let run = null;
      const flush = () => {
        if (!run) return;
        const [a, b, reach, cap] = run, mid = (a + b) / 2, l = (b - a) / 2, [x, z] = along(mid, edge - 0.06), hi = Math.min(reach, cap);
        out.push(obox(x, (top + hi) / 2, z, sv ? 0.06 : l, (hi - top) / 2, sv ? l : 0.06, F.yaw + Math.atan2(P.ax, P.az), 'rail'));
        run = null;
      };
      for (let i = 0; i < n; i++) {
        const t0 = -half + (2 * half * i) / n, t1 = -half + (2 * half * (i + 1)) / n, tm = (t0 + t1) / 2;
        if (!(beside(...along(tm, edge + 0.3), top, ground, colliders) < top - W.railOver)) { flush(); continue; }
        const [x, z] = along(tm, edge - 0.06), cap = over(x, z, top, colliders), reach = Math.max(top + W.rail, near(x, z, top, colliders) + W.railHop);
        if (run && Math.abs(run[3] - cap) > 0.05) flush();
        run = run ? [run[0], t1, Math.max(run[2], reach), Math.min(run[3], cap)] : [t0, t1, reach, cap];
      }
      flush();
    }
  }
  return out;
}

/**
 * A bench in frame F at (lx, lz) on top `y`, looking the way `yaw` (in F's space: 0 = +z). Returns its
 * collider and where you stand to sit on it ({ x, y, z, yaw }: in front of it, looking the way it does).
 */
export function bench(F, lx, lz, y, yaw = 0) {
  const B = TOWN_WALK.bench, s = Math.sin(yaw), c = Math.cos(yaw), [x, z] = lotPoint(F, lx, lz), [sx, sz] = lotPoint(F, lx + s * B.sit, lz + c * B.sit);
  return { collider: obox(x, F.floor + y + B.h / 2, z, B.hw, B.h / 2, B.hd, F.yaw + yaw, 'wood'), sit: { x: sx, y: F.floor + y, z: sz, yaw: F.yaw + yaw } };
}

/**
 * A flight down from (lx, lz) on top `y`, the way (ux, uz), `w` wide: a tread every TOWN_WALK.tread, each
 * TOWN_WALK.rise lower, until one is on the ground under it (or `to` is reached). Returns its pieces, the
 * highest first.
 */
export function flightDown(F, ground, lx, lz, y, ux, uz, { w = TOWN_WALK.stair, to = -Infinity } = {}) {
  const W = TOWN_WALK, out = [];
  for (let j = 0; j < 200; j++) {
    const cx = lx + ux * W.tread * (j + 0.5), cz = lz + uz * W.tread * (j + 0.5), top = y - W.rise * (j + 1);
    out.push(piece(cx, cz, ux, uz, W.tread / 2, w / 2, top));
    const [x, z] = lotPoint(F, cx, cz);
    if (top <= ground(x, z) - F.floor + W.rise * 0.5 || top <= to) break;
  }
  return out;
}

// ------------------------------------------------------------------ each feature's way up
// Each returns { pieces, extra, bench: [lx, lz, y, yaw], keepsake: [lx, lz, y], foot: [lx, lz] } in the
// feature lot's space; `extra` are pieces for rails only (laid: false), `paving` ribbons in the island's.

/**
 * A stair round a square shaft: `flights` of it (up to four), from the back corner on the side `m` picks (1: the left one
 * as you look out of its door) round by the front, up from `base` to a gallery at `top` (over the frame's floor), each
 * flight `n` risers. Its inner edge is `a` from the shaft's middle. The gallery goes along every side the stair has come
 * past and the front: three sides of it over four flights, the front alone over one. `o` is what every piece is besides
 * (a `tag`). Returns { pieces, foot (the middle of its first landing), c (the stair's middle from the shaft's) }: Port
 * Haven's and Saltmarsh Harbor's clock towers', and the scaffolding of New Saltmarsh's (camp-level.js).
 */
export function roundShaft({ a, base, top: G, n, m = 1, flights = 4, o = {} }) {
  const W = TOWN_WALK, w = W.stair, c = a + w / 2, gw = W.galleryWide, cg = a + gw / 2, dy = (G - base) / flights, len = (2 * a) / (n - 1), P = [];
  const corners = [[-c, -c], [-c, c], [c, c], [c, -c]].map(([x, z]) => [m * x, z]);
  for (let k = 0; k < flights; k++) {
    const [x0, z0] = corners[k], [x1, z1] = corners[(k + 1) % 4], ux = Math.sign(x1 - x0), uz = Math.sign(z1 - z0);
    P.push(piece(x0, z0, 0, 1, w / 2, w / 2, base + k * dy, { rail: 'all', ...o }));
    for (let j = 0; j < n - 1; j++) {
      const s = -a + len * (j + 0.5);
      P.push(piece(x0 + ux * (w / 2 + a + s), z0 + uz * (w / 2 + a + s), ux, uz, len / 2, w / 2, base + k * dy + (j + 1) * (dy / n), o));
    }
  }
  // the gallery: its sides at the top and the corners between (over four flights the back side is the last flight, and
  // the corner it starts from is left open over it, and the end of the side before it held back, for headroom)
  const gal = { rail: 'all', slab: 0.3, ...o }, short = 0.6, all = flights > 1;
  for (const [x, z] of corners.slice(all ? 0 : 1, 3)) P.push(piece(Math.sign(x) * cg, Math.sign(z) * cg, 0, 1, gw / 2, gw / 2, G, gal));
  for (const [x, z, ax, az, cut] of all ? [[-m * cg, 0, 0, 1, 0], [0, cg, 1, 0, 0], [m * cg, 0, 0, 1, short]] : [[0, cg, 1, 0, 0]]) P.push(piece(x, z + cut / 2, ax, az, a - cut / 2, gw / 2, G, gal));
  return { pieces: P, foot: corners[0], c };
}

/** A tower: a stair round its shaft (inner edge `a` from its middle), four flights to a gallery on three sides. */
function towerWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, a = 1.95, w = W.stair, c = a + w / 2, G = W.gallery;
  // the stair starts on the courses at the tower's foot that stand out past its shaft, and a flight comes up to it
  const base = Math.max(0, ...T.spec.kit.templates[L.kind].parts.filter((q) => q[0] === 'box' && Math.max(q[2], q[4]) / 2 > a + 0.01 && q[6] < G).map((q) => q[6] + q[3]));
  // start at the back corner where the hill is higher; mirror round the other way if that is the right one
  const m = ground(...lotPoint(L, c, -c)) > ground(...lotPoint(L, -c, -c)) ? -1 : 1;
  const { pieces: P, foot: at } = roundShaft({ a, base, top: G, n: Math.round((G - base) / 4 / W.rise), m });
  const up = flightDown(L, ground, at[0], at[1] - w / 2, base, 0, -1);
  const foot = up.length ? [up[up.length - 1].cx, up[up.length - 1].cz] : at;
  return { pieces: [...up.reverse(), ...P], bench: [0, a + W.bench.hd + 0.02, G, 0], keepsake: [m * 1.3, c + 0.2, G], foot, door: c + w / 2 + 0.6 };
}

/** Northwatch's fort: a stair up the back of the battery to a gap in its parapet, the bench behind the guns. */
function fortWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, top = 4.8, x0 = 0.5, x1 = x0 + W.stair, zb = -7.0;
  const land = piece((x0 + x1) / 2, zb - W.stair / 2, 0, 1, W.stair / 2, W.stair / 2, top, { rail: 'all' });
  const flight = flightDown(L, ground, x1, zb - W.stair / 2, top, 1, 0);
  // the wall walk: the battery's whole top, railed round its outer edge (over the parapets, which you
  // could otherwise hop onto and off) but for where the stair comes up
  const walk = piece(0, 0, 0, 1, 7, 10, top, { laid: false, rail: 'all' });
  return { pieces: [land, ...flight], extra: [walk], bench: [0, 3.4, top, 0], keepsake: [1.4, 3.0, top], foot: [flight[flight.length - 1].cx, flight[flight.length - 1].cz] };
}
/** Coralgate's gate: one long flight up the back of the gate, over the arch, to the top of a tower. */
function gateWay(T, ground) {
  // (two metres wide: the battlements along the top's back edge stand over the inside of its last treads)
  const W = TOWN_WALK, L = T.feature, top = 13.1, w = 2, zb = -3.25 - w / 2, lx = -7.3;
  const land = piece(lx, zb, 1, 0, W.stair / 2, w / 2, top, { rail: 'all' });
  const flight = flightDown(L, ground, lx + W.stair / 2, zb, top, 1, 0, { w, to: 0 });
  // the tops of the two towers and the span between: their own stone, with rails where they fall away
  const tops = [[-6.2, 0, 2.95, 3.5, top], [6.2, 0, 2.95, 3.5, top], [0, 0, 3.25, 3.4, 12.6]].map(([x, z, hl, hw, y]) => piece(x, z, 1, 0, hl, hw, y, { laid: false, rail: 'all' }));
  return { pieces: [land, ...flight], extra: tops, bench: [-5.1, 1.2, top, 0], keepsake: [-7.3, 1.0, top], foot: [flight[flight.length - 1].cx, flight[flight.length - 1].cz] };
}

/**
 * Brightwater's bull ring: from the end of the path a flight up the side of its terrace, then a stair round the outside of
 * its wall to the rim, all of it built up from the ground. The stair to its gate starts at the same place: the layout's.
 */
function ringWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, { ro, rr, h, z: rz } = RING, R = ro + 0.15 + W.stair / 2, [fx, fz] = T.spec.kit.templates[L.kind].approach.foot, built = { solid: true };
  const ringAt = (th, r) => [Math.cos(th) * r, rz - Math.sin(th) * r];
  // the flight's foot is where the path ends: so many treads up from there to a landing level with the terrace
  let side = [], z0 = fz;
  for (let j = 1; j < 60; j++) { side = flightDown(L, ground, fx, (z0 = fz - W.tread * j), 0, 0, 1).map((P) => ({ ...P, ...built })); if (side.length <= j) break; }
  const land = piece(fx, z0 - W.stair / 2, 0, 1, W.stair / 2, W.stair / 2, 0, { rail: 'all', ...built });
  // round the wall, from that landing on by the right side to the back, to a landing at the rim
  // (its treads are longer than a straight flight's, so a step onto one at a slant meets no second riser)
  const P = [...builtUp(T, ground), land, ...side], n = Math.ceil(h / W.rise), th0 = Math.asin((rz - (z0 - W.stair)) / R), tl = 0.6, dth = tl / R;
  for (let j = 0; j < n; j++) {
    const th = th0 + dth * (j + 0.5), [x, z] = ringAt(th, R);
    P.push(piece(x, z, -Math.sin(th), -Math.cos(th), tl / 2 + 0.03, W.stair / 2, Math.min(h, W.rise * (j + 1)), built));
  }
  { const th = th0 + dth * n + W.stair / 2 / R, [x, z] = ringAt(th, R); P.push(piece(x, z, -Math.sin(th), -Math.cos(th), W.stair / 2, W.stair / 2, h, { rail: 'all', ...built })); }
  // the rim: the gallery's roof round the top of the wall, railed on both sides
  const rim = [];
  for (let i = 0; i < 36; i++) { const th = ((i + 0.5) / 36) * Math.PI * 2, [x, z] = ringAt(th, (ro + rr) / 2); rim.push(piece(x, z, -Math.sin(th), -Math.cos(th), ro * Math.tan(Math.PI / 36) + 0.02, (ro - rr) / 2, h, { laid: false, rail: 'sides' })); }
  // the terrace it stands on: railed round where it falls away, but for where the flight comes up
  const terrace = piece(0, 0, 0, 1, L.hd + 0.15, L.hw + 0.15, 0, { laid: false, rail: 'all' });
  const bth = -1.05, [bx, bz] = ringAt(bth, rr + 0.4), out = Math.atan2(Math.cos(bth), -Math.sin(bth));
  return { pieces: P, extra: [...rim, terrace], bench: [bx, bz, h, out], keepsake: [...ringAt(bth - 0.25, rr + 0.9), h], foot: [side[side.length - 1].cx, side[side.length - 1].cz], ring: true };
}

/** The bull ring's floor of sand ({ x, y, z, r, yaw }: its middle, how far it goes and the way its gate faces) and where you stand before its gate, in the island's space. */
export function ringOf(L) {
  const [x, z] = lotPoint(L, 0, RING.z), [gx, gz] = lotPoint(L, 0, L.hd + 1.1);
  return { x, y: L.floor + 0.05, z, r: RING.ri, yaw: L.yaw, gate: { x: gx, y: L.floor, z: gz } };
}

/** Driftwood Landing's upturned hull: a stair up her ribs along her landward side, to a lookout on her keel. */
function hullWay(T, ground) {
  const L = T.feature;
  // (two metres wide: near her keel it is railed on both sides)
  const W = TOWN_WALK, len = 22, beam = 9, H = 7.6, n = Math.ceil(7.75 / W.rise), x0 = -8, w = 2, P = [];
  const side = (x, y) => { const t = x / (len / 2); return (beam / 2) * hullHalf(t, Math.min(1, y / (H * hullTop(t)))) + w / 2 + 0.05; };
  const pts = [];
  // (up her landward side: her porch and its roof are on the other)
  for (let j = 0; j < n; j++) { const x = x0 + W.tread * (j + 0.5), y = W.rise * (j + 1); pts.push([x, -side(x, y), y]); }
  pts.forEach(([x, z, y], j) => {
    const [px, pz] = pts[Math.max(0, j - 1)], [qx, qz] = pts[Math.min(n - 1, j + 1)], l = Math.hypot(qx - px, qz - pz) || 1;
    P.push(piece(x, z, (qx - px) / l, (qz - pz) / l, Math.max(W.tread / 2, l / 4) + 0.03, w / 2, y, { tag: 'wood' }));
  });
  // the lookout: across her keel from where the stair comes up, 3 m along her
  const [ex, ez, top] = pts[n - 1], z0 = ez - w / 2, z1 = 1.5, lx = ex + W.tread / 2 + 1.5;
  P.push(piece(lx, (z0 + z1) / 2, 1, 0, 1.5, (z1 - z0) / 2, top, { rail: 'all', tag: 'wood' }));
  // and a step up from the quay onto her deck before the stair: it is two steps' height there
  P.push(piece(-L.hw - 0.45, -L.hd + 2.1, 0, 1, 1.9, 0.3, -0.3, { tag: 'wood', rail: false }));
  // (the bench in its far corner, turned to the harbour and the way in past her stem)
  return { pieces: P, bench: [lx + 0.75, z0 + 0.85, top, -0.8], keepsake: [lx + 1.1, 0.1, top], foot: [pts[0][0], pts[0][1]] };
}

/** The flights of the streets that are built up to a feature's terrace, a piece a step, as town-stair.js lays them: drawn with the streets. */
function builtUp(T, ground) {
  return T.paving.filter((P) => P.steps && P.top != null).flatMap((Pv) => {
    const F = stairOf(Pv, ground), last = F.steps.length - 1;
    return F.steps.map(({ t0, t1, y }, i) => { const c = F.point((t0 + t1) / 2, 0); return piece(c.x, c.z, F.ux, F.uz, (t1 - t0) / 2 + 0.02, F.half, y[0], { frame: ISLAND, drawn: true, solid: true, ...(i === last && Pv.landing ? { rail: 'all' } : {}) }); });
  });
}

/**
 * Lanternfall: the lantern stair itself, as town-stair.js lays it. The flight up the street lies on the hill and is
 * walked as paving is (town-level.js's groundAt); the one built up to the chapel is solid, a piece a step.
 */
function stairWay(T, ground) {
  const L = T.feature, P = builtUp(T, ground), footAt = P.length ? stairOf(T.paving.find((Pv) => Pv.steps && Pv.top != null), ground).point(0, 0) : null;
  // the chapel's terrace: its plinth, railed where it falls away
  const terrace = piece(0, 0, 0, 1, L.hd + 0.15, L.hw + 0.15, 0, { laid: false, rail: 'all' });
  return { pieces: P, extra: [terrace], bench: [-5.4, 3.6, 0, 0], keepsake: [-6.8, 3.7, 0], footAt };   // (on the terrace, looking out over its balustrade under the lanterns)
}

/** Frostharbor: the path up the hill (layoutTown's) to the longhall's door, the bench beside it. */
function hallWay(T) {
  const L = T.feature;
  // (turned a little toward the path: down it, between the roofs, is the sea)
  return { pieces: [], bench: [-2.9, L.hd + 1.3, null, 0.08], keepsake: [-4.7, L.hd + 1.1, null], foot: null };
}

/** Windrest: a path along the ridge in front of all five mills, the bench past the last of them. */
function ridgeWay(T) {
  const L = T.feature, mills = T.lots.filter((K) => K === L || K.role === 'mill'), d = L.d - L.hd - 1.4;
  const s0 = Math.min(...mills.map((K) => K.s)) - 6, s1 = Math.max(...mills.map((K) => K.s)) + 8, pts = [];
  for (let s = s0; s <= s1 + 1e-6; s += 2) { const P = T.at(s, d); pts.push({ x: P.x, z: P.z, px: P.nx, pz: P.nz }); }
  const end = T.at(s1 - 1, d - 1.6), F = { x: end.x, z: end.z, yaw: Math.atan2(end.nx, end.nz), floor: 0 };
  return { pieces: [], paving: [{ kind: 'path', w: 1.7, pts }], frame: F, bench: [0, 0, null, 0], keepsake: [1.4, -0.4, null], foot: null };
}

/** Points along `route` ([x, z] each, in frame F's space) as a ribbon of paving, its corners rounded off. */
export function trail(F, route, w) {
  const P = route.map(([x, z]) => lotPoint(F, x, z)), at = (i) => P[Math.max(0, Math.min(P.length - 1, i))], pts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.4));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, u = [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
      pts.push({ x: u[0], z: u[1] });
    }
  }
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.px = (b.z - a.z) / l; p.pz = -(b.x - a.x) / l; });
  return { kind: 'path', w, pts };
}

/** Warmwell: from the end of the lane, behind the drying racks, past the hot springs and on up the hill to a bench above them; and a spur down to the water. */
function springsWay(T) {
  const L = T.feature, { walk, spur, waters } = T.spec.kit.templates[L.kind], main = trail(L, walk, 1.7), end = main.pts[main.pts.length - 1];
  // (looking down over the springs' steam to the pier)
  const F = { x: end.x, z: end.z, yaw: L.yaw + SPRINGS_LOOK, floor: 0 };
  const pools = waters.map(([x, z, rx, rz]) => { const [px, pz] = lotPoint(L, x, z); return { x: px, z: pz, rx, rz, yaw: L.yaw, y: L.floor }; });
  return { pieces: [], paving: [main, trail(L, spur, 1.4)], frame: F, bench: [0, -1.3, null, 0], keepsake: [1.5, -1.1, null], foot: null, pools };
}
const SPRINGS_LOOK = 0.72; // (rad) which way that bench is turned from the way the springs face: at the pier

/**
 * Lionhead's pagoda, up the inside: two flights a storey, the one along its back up from the right to a landing on the
 * left, the one along its front on up to the right, to the floor of the next. Nothing of it stands clear of the walls, so
 * there is nowhere to fall, and one rail between the two flights does for both. At the top a door on the right leads out
 * onto a gallery that lies on the roof below. Its front door stands over the sea: a causeway comes round to it from the quay's end.
 */
function pagodaWay(T) {
  const W = TOWN_WALK, L = T.feature, P = [], rails = [], n5 = STOREY.length - 1, slab = 0.2, flights = [];
  const put = (x0, x1, z0, z1, top, o = {}) => P.push(piece((x0 + x1) / 2, (z0 + z1) / 2, 1, 0, (x1 - x0) / 2, (z1 - z0) / 2, top, { rail: false, slab, tag: 'inside', ...o }));
  const rail = (x0, x1, z0, z1, y0, y1) => rails.push([x0, x1, z0, z1, y0, y1]);
  for (let i = 0; i < n5; i++) {
    const S = STOREY[i], U = STOREY[i + 1], n = Math.ceil((U.y - S.y) / 2 / W.rise), dy = (U.y - S.y) / 2 / n, tl = Math.min(W.tread, (2 * (U.in - 0.95)) / (n - 1), 2.7 / (n - 1)), a = (tl * (n - 1)) / 2;
    // (on the ground the front flight keeps back from the door, and has a rail on that side too)
    const front = i ? S.in : S.in / 2, mid = S.y + (U.y - S.y) / 2;
    for (let j = 1; j < n; j++) put(a - tl * j, a - tl * (j - 1), -S.in, 0, S.y + dy * j);
    put(-S.in, -a, -S.in, front, mid);
    for (let j = 1; j < n; j++) put(-a + tl * (j - 1), -a + tl * j, 0, front, mid + dy * j);
    put(a, U.in, -U.in, U.in, U.y);
    rail(-a + tl, a - tl, -0.03, 0.03, S.y, U.y + 1.6);
    if (!i) { rail(-S.in, a, front, front + 0.06, mid - slab, U.y + 1.2); rail(a - 0.06, a, front, U.in, U.y, U.y + 2.2); }
    flights.push({ a, tl, n, dy, front, mid });
  }
  // the top floor: a little way out over the back flight, as far as leaves room for your head on it
  const S = STOREY[n5], { a, tl } = flights[n5 - 1], out = S.w / 2;
  const back = a - tl * 1.4;
  put(back, a, -S.in, 0, S.y);
  rail(back, a - tl, -0.06, 0, S.y, S.eave); rail(back, back + 0.06, -S.in, 0, S.y, S.eave);
  // the gallery, and out to it through the wall
  const x1 = out + 1.65;
  put(S.in, out, -DOORWAY.side[0], DOORWAY.side[0], S.y);
  P.push(piece((out + x1) / 2, GALLERY.z, 1, 0, (x1 - out) / 2, GALLERY.half, S.y, { rail: 'all', slab, tag: 'wood' }));
  // the way in: along the front from the quay's end, up three steps, to a landing before the door
  const z0 = L.hd + 0.12, z1 = z0 + W.stair + 0.2, zc = (z0 + z1) / 2, hw = (z1 - z0) / 2, sx = 1.15, up = 4, st = 0.4, door = STOREY[0], sea = [[0, 1], [0, -1]];
  const land = piece(0, (door.w / 2 + z1) / 2, 1, 0, sx, (z1 - door.w / 2) / 2, door.y, { rail: [[0, 1], [0, -1], [-1, 0]], solid: true }), way = [];
  for (let j = 1; j < up; j++) way.push(piece(sx + st * (j - 0.5), zc, 1, 0, st / 2, hw, door.y * (1 - j / up), { rail: sea, solid: true }));
  const x2 = sx + st * (up - 1), end = causewayEnd(T, zc);
  way.push(piece((x2 + end) / 2, zc, 1, 0, (end - x2) / 2, hw, 0, { rail: sea, solid: true }));
  const inside = { storeys: STOREY, flights, top: { x0: back, x1: a }, gallery: { x0: out, x1, z0: GALLERY.z - GALLERY.half, z1: GALLERY.z + GALLERY.half } };
  // (the view straight in at its front, all the way up, so left and right on the stick run along the flights)
  const face = (w, base, top) => ({ path: [[-w, 0], [w, 0]].map(([x, z]) => lotPoint(L, x, z)), base: L.floor + base, top: L.floor + top, reach: door.w / 2 + 0.1, pitch: 0.24, extra: 1.2 });
  return { pieces: [...way.reverse(), land, ...P], rails, inside, faces: [face(1.6, door.y - 0.2, S.eave)], bench: [out + W.bench.hd + 0.03, -1.55, S.y, Math.PI / 2], keepsake: [out + 0.8, 1.35, S.y], foot: [end - 0.6, zc] };
}
const GALLERY = { z: -0.35, half: 2.35 }; // the pagoda's: its middle along the wall and half how long it is

/** How far along from the pagoda the quay's end is, by its paving, on the line `z` in front of it. */
function causewayEnd(T, z) {
  const L = T.feature, quay = T.paving.find((P) => P.kind === 'quay'), c = Math.cos(L.yaw), s = Math.sin(L.yaw);
  const ends = [quay.pts[0], quay.pts[quay.pts.length - 1]].map((p) => [-1, 1].map((e) => { const dx = p.x + (p.px * e * quay.w) / 2 - L.x, dz = p.z + (p.pz * e * quay.w) / 2 - L.z; return [dx * c - dz * s, dx * s + dz * c]; }));
  const [[ax, az], [bx, bz]] = ends.sort((p, q) => Math.hypot(...p[0]) - Math.hypot(...q[0]))[0];
  return ax + ((bx - ax) * (z - az)) / (bz - az) + 0.5;
}

const BESIDE = 2.6; // how far from the middle of the path that bench is

/** A town with no feature to climb (the far sea's, Phase 24.6: the harbour's stands in the water): the path it has up the hill (layoutTown's), and a bench at the end of it, looking back down to the sea. */
function pathWay(T) {
  const { pts } = T.paving.find((P) => P.kind === 'path');
  // (with a house at the end of it, the bench is beside the path, short of the terrace)
  const H = T.house, reach = H ? Math.max(H.hw, H.hd) + 3 : 0, last = pts.findLastIndex((p) => !H || Math.hypot(p.x - H.x, p.z - H.z) > reach), end = pts[last], from = pts[last - 1];
  if (H) return { pieces: [], frame: { x: end.x, z: end.z, yaw: Math.atan2(from.x - end.x, from.z - end.z), floor: 0 }, bench: [BESIDE, 0, null, 0], keepsake: [BESIDE + 1.4, 0.1, null], foot: null };
  return { pieces: [], frame: { x: end.x, z: end.z, yaw: Math.atan2(from.x - end.x, from.z - end.z), floor: 0 }, bench: [0, -1.1, null, 0], keepsake: [1.4, -1.0, null], foot: null };
}

const WAYS = { clockTower: towerWay, bellTower: towerWay, fort: fortWay, gate: gateWay, bullRing: ringWay, upturnedHull: hullWay, lanternStair: stairWay, longhall: hallWay, windmills: ridgeWay, greatGate: pathWay, hotSprings: springsWay, pagoda: pagodaWay };

/**
 * Town T's way up, laid: its pieces as colliders (pushed into `colliders`, which it reads for what is
 * beside them), its rails, its bench. Returns { feature, pieces, colliders, paving, foot, bench, seat, keepsake, and where it has them
 * `inside` (a way up inside a building: its storeys, flights and frame), `faces` (camera.js's) and `pools` (water to wade into) }
 * (`bench`: where you stand to sit; `seat`: the bench's own collider; foot, bench and keepsake in the island's space, y filled in by the level).
 */
export function wayFor(T, ground, colliders) {
  const kind = T.spec.feature, make = WAYS[kind];
  if (!make) throw new Error(`town-ways.js: no way up for a ${kind}`);
  const L = T.feature, F = L ? { x: L.x, z: L.z, yaw: L.yaw, floor: L.floor } : ISLAND, W = make(T, ground);
  return { ...layWay(kind, W, F, ground, colliders), ...(W.ring ? { ring: ringOf(L) } : {}) };
}

/**
 * …and any other way up told as those above are (`W`: its pieces, extra, rails, bench, keepsake and foot, in frame F's
 * space), laid the same: what wayFor returns. `rails` are ones given outright: [x0, x1, z0, z1, y0, y1, tag].
 */
export function layWay(kind, W, F, ground, colliders) {
  const B = W.frame || F, out = [];
  for (const P of W.pieces) if (P.laid !== false) out.push(P.drawn ? { ...laid(P.frame || F, P, ground), drawn: true } : laid(P.frame || F, P, ground));
  // a bench on the ground where the way's top is: at the height of the ground there
  const by = W.bench[2] ?? ground(...lotPoint(B, W.bench[0], W.bench[1])) - B.floor;
  const b = bench(B, W.bench[0], W.bench[1], by, W.bench[3]);
  out.push(b.collider);
  const all = [...colliders, ...out];
  const rails = [];
  for (const P of [...W.pieces, ...(W.extra || [])]) rails.push(...railed(P.frame || F, [P], ground, all));
  for (const [x0, x1, z0, z1, y0, y1, tag = 'inside'] of W.rails || []) { const [x, z] = lotPoint(F, (x0 + x1) / 2, (z0 + z1) / 2); rails.push(obox(x, F.floor + (y0 + y1) / 2, z, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, F.yaw, tag)); }
  out.push(...rails);
  const at = (p, y) => { if (!p) return null; const [x, z] = lotPoint(B, p[0], p[1]); return { x, z, y: y ?? (p[2] != null ? B.floor + p[2] : undefined) }; };
  const footAt = W.footAt || (W.foot ? (() => { const [x, z] = lotPoint(F, W.foot[0], W.foot[1]); return { x, z }; })() : null);
  return {
    feature: kind, pieces: W.pieces.length, colliders: out, rails: rails.length, paving: W.paving || [],
    treads: W.pieces.map((P) => { const G = P.frame || F, [x, z] = lotPoint(G, P.cx, P.cz); return { x, z, y: G.floor + P.top }; }),
    foot: footAt, bench: b.sit, seat: b.collider, keepsake: at(W.keepsake), door: W.door ?? null,
    ...(W.inside ? { inside: { ...W.inside, frame: F, rails: W.rails } } : {}), ...(W.faces ? { faces: W.faces } : {}), ...(W.pools ? { pools: W.pools } : {}),
  };
}
