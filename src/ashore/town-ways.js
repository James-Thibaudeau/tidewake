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
//   Brightwater             a flight up the side of the ring's terrace, a stair round its wall to the rim
//   Driftwood Landing       a stair up her ribs, along her side, to a lookout on her keel
//   Frostharbor             the path up the hill to the longhall's door
//   Windrest                a path along the ridge in front of all five mills
// Pure: no three.js, no DOM.
import { lotPoint, QUAY } from '../town-layout.js';
import { hullHalf, hullTop } from '../town-bits.js';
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

/** A collider's bottom and top. */
export const spanOf = (c) => (c.type === 'box' ? [c.min[1], c.max[1]] : c.type === 'cyl' ? [c.y0, c.y1] : [c.c[1] - c.h[1], c.c[1] + c.h[1]]);

/**
 * A piece of something walked on, in frame F's space: its middle, the way along it (ax, az), half its
 * length and width, its top over F's floor. `rail`: which sides may take a rail ('sides', the two
 * along it; 'all'; or none); `slab`: its thickness where there is room under it; `laid: false` for
 * one that stands on something already there (a wall's top) and only wants its rails.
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
  const bottom = top - hi >= TOWN_WALK.room ? top - (P.slab ?? TOWN_WALK.slab) : Math.min(top - (P.slab ?? TOWN_WALK.slab), lo - 0.3);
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
    const sides = [[0, 1], [0, -1]];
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

/** A tower: a stair round its shaft (inner edge `a` from its middle), four flights to a gallery on three sides. */
function towerWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, a = 1.95, w = W.stair, c = a + w / 2, G = W.gallery, gw = W.galleryWide, cg = a + gw / 2;
  // the stair starts on the courses at the tower's foot that stand out past its shaft, and a flight comes up to it
  const base = Math.max(0, ...T.spec.kit.templates[L.kind].parts.filter((q) => q[0] === 'box' && Math.max(q[2], q[4]) / 2 > a + 0.01 && q[6] < G).map((q) => q[6] + q[3]));
  const dy = (G - base) / 4;
  // start at the back corner where the hill is higher; mirror round the other way if that is the right one
  const m = ground(...lotPoint(L, c, -c)) > ground(...lotPoint(L, -c, -c)) ? -1 : 1;
  const P = [], n = Math.round(dy / W.rise), len = (2 * a) / (n - 1);
  const corners = [[-c, -c], [-c, c], [c, c], [c, -c]].map(([x, z]) => [m * x, z]);
  for (let k = 0; k < 4; k++) {
    const [x0, z0] = corners[k], [x1, z1] = corners[(k + 1) % 4], ux = Math.sign(x1 - x0), uz = Math.sign(z1 - z0);
    P.push(piece(x0, z0, 0, 1, w / 2, w / 2, base + k * dy, { rail: 'all' }));
    for (let j = 0; j < n - 1; j++) {
      const s = -a + len * (j + 0.5);
      P.push(piece(x0 + ux * (w / 2 + a + s), z0 + uz * (w / 2 + a + s), ux, uz, len / 2, w / 2, base + k * dy + (j + 1) * (dy / n)));
    }
  }
  const up = flightDown(L, ground, corners[0][0], corners[0][1] - w / 2, base, 0, -1);
  // the gallery: three sides at the top and the corners between (the back side is the last flight, and
  // the corner it starts from is left open over it, and the end of the side before it held back, for headroom)
  const gal = { rail: 'all', slab: 0.3 }, short = 0.6;
  for (const [x, z] of corners.slice(0, 3)) P.push(piece(Math.sign(x) * cg, Math.sign(z) * cg, 0, 1, gw / 2, gw / 2, G, gal));
  for (const [x, z, ax, az, cut] of [[-m * cg, 0, 0, 1, 0], [0, cg, 1, 0, 0], [m * cg, 0, 0, 1, short]]) P.push(piece(x, z + cut / 2, ax, az, a - cut / 2, gw / 2, G, gal));
  const foot = up.length ? [up[up.length - 1].cx, up[up.length - 1].cz] : corners[0];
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
/** The fort's parts with a gap in the back parapet where the stair comes up. */
function fortParts(parts) {
  return parts.flatMap((p) => {
    if (!(p[0] === 'box' && p[2] === 20 && p[3] === 0.9 && p[7] === -6.55)) return [p];
    const gap = [0.5, 2.0], half = p[2] / 2;
    return [['box', p[1], gap[0] + half, p[3], p[4], (-half + gap[0]) / 2, p[6], p[7]], ['box', p[1], half - gap[1], p[3], p[4], (gap[1] + half) / 2, p[6], p[7]]];
  });
}

/** Coralgate's gate: one long flight up the back of the gate, over the arch, to the top of a tower. */
function gateWay(T, ground) {
  // (two metres wide: the battlements along the top's back edge stand over the inside of its last treads)
  const W = TOWN_WALK, L = T.feature, top = 13.1, w = 2, zb = -3.25 - w / 2, lx = -7.3;
  const land = piece(lx, zb, 1, 0, W.stair / 2, w / 2, top, { rail: 'all' });
  const flight = flightDown(L, ground, lx + W.stair / 2, zb, top, 1, 0, { w, to: 0 });
  // the tops of the two towers and the span between: their own stone, with rails where they fall away
  const tops = [[-6.2, 0, 2.95, 3.5, top], [6.2, 0, 2.95, 3.5, top], [0, 0, 3.25, 3.4, 12.6]].map(([x, z, hl, hw, y]) => piece(x, z, 1, 0, hl, hw, y, { laid: false, rail: 'all' }));
  return { pieces: [land, ...flight], extra: tops, bench: [-6.2, 1.2, top, 0], keepsake: [-4.6, 1.0, top], foot: [flight[flight.length - 1].cx, flight[flight.length - 1].cz] };
}

/** Brightwater's bull ring: a flight up to its terrace, then a stair round the outside of its wall to the rim. */
function ringWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, ro = 10, rr = 7.8, h = 7.8, rz = -0.6, R = ro + 0.15 + W.stair / 2;
  // up to the terrace: a landing beside its front corner, and a flight down from it along its side, back
  // into the hill (its front has the ring's own door steps)
  const sx = L.hw + 0.15 + W.stair / 2, lz = L.hd - W.stair / 2;
  const land = piece(sx, lz, 0, 1, W.stair / 2, W.stair / 2, 0, { rail: 'all' });
  const front = flightDown(L, ground, sx, lz - W.stair / 2, 0, 0, -1);
  // round the wall: from the terrace at the front, rising the way round to the right side, to a landing at the rim
  // (its treads are longer than a straight flight's, so a step onto one at a slant meets no second riser)
  const P = [land, ...front], n = Math.ceil(h / W.rise), th0 = -0.9, tl = 0.6, dth = tl / R;
  const ringAt = (th, r) => [Math.cos(th) * r, rz - Math.sin(th) * r];
  for (let j = 0; j < n; j++) {
    const th = th0 + dth * (j + 0.5), [x, z] = ringAt(th, R);
    P.push(piece(x, z, -Math.sin(th), -Math.cos(th), tl / 2 + 0.03, W.stair / 2, Math.min(h, W.rise * (j + 1))));
  }
  { const th = th0 + dth * (n + 0.5) + W.stair / 2 / R, [x, z] = ringAt(th, R); P.push(piece(x, z, -Math.sin(th), -Math.cos(th), W.stair / 2, W.stair / 2, h, { rail: 'all' })); }
  // the rim: the gallery's roof round the top of the wall, railed on both sides
  const rim = [];
  for (let i = 0; i < 36; i++) { const th = ((i + 0.5) / 36) * Math.PI * 2, [x, z] = ringAt(th, (ro + rr) / 2); rim.push(piece(x, z, -Math.sin(th), -Math.cos(th), ro * Math.tan(Math.PI / 36) + 0.02, (ro - rr) / 2, h, { laid: false, rail: 'sides' })); }
  // the terrace it stands on: railed round where it falls away, but for where the flight comes up
  const terrace = piece(0, 0, 0, 1, L.hd + 0.15, L.hw + 0.15, 0, { laid: false, rail: 'all' });
  const bth = -1.05, [bx, bz] = ringAt(bth, rr + 0.4), out = Math.atan2(Math.cos(bth), -Math.sin(bth));
  return { pieces: P, extra: [...rim, terrace], bench: [bx, bz, h, out], keepsake: [...ringAt(bth - 0.25, rr + 0.9), h], foot: [front[front.length - 1].cx, front[front.length - 1].cz] };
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
  return { pieces: P, bench: [lx, 0.9, top, Math.PI], keepsake: [lx + 1.0, -0.6, top], foot: [pts[0][0], pts[0][1]] };
}

/** Lanternfall: the lantern stair itself, as town-shapes.js lays its treads, each split to rise no more than a step. */
function stairWay(T, ground) {
  const W = TOWN_WALK, L = T.feature, P = [];
  for (const Pv of T.paving) {
    if (!Pv.steps) continue;
    const pts = Pv.pts, half = Pv.w / 2, lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const total = lens[lens.length - 1], n = Math.max(1, Math.round(total / 1.0));   // (town-shapes.js's TREAD)
    const along = (t) => {
      let i = 1;
      while (i < pts.length - 1 && lens[i] < t) i++;
      const a = pts[i - 1], b = pts[i], k = Math.min(1, Math.max(0, (t - lens[i - 1]) / Math.max(1e-6, lens[i] - lens[i - 1]))), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, px: b.px, pz: b.pz, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l };
    };
    const ys = [];
    for (let j = 0; j < n; j++) {
      const c = along(((j + 0.5) * total) / n);
      let g = -Infinity;
      for (const e of [-1, 0, 1]) g = Math.max(g, ground(c.x + c.px * e * half, c.z + c.pz * e * half));
      ys.push(Math.max(QUAY.top + 0.08, g + 0.2, Pv.top != null ? Pv.top - (total - ((j + 1) * total) / n) * 0.5 : -Infinity));
    }
    for (let j = 0; j < n; j++) {
      const prev = j ? ys[j - 1] : ys[0] - 0.2, k = Math.max(1, Math.ceil(Math.abs(ys[j] - prev) / W.rise - 1e-9));
      for (let i = 0; i < k; i++) {
        const t0 = ((j + i / k) * total) / n, t1 = ((j + (i + 1) / k) * total) / n, c = along((t0 + t1) / 2);
        P.push(piece(c.x, c.z, c.ux, c.uz, (t1 - t0) / 2 + 0.02, half, prev + ((ys[j] - prev) * (i + 1)) / k, { frame: ISLAND }));
      }
    }
  }
  // the chapel's terrace: its plinth, railed where it falls away
  const terrace = piece(0, 0, 0, 1, L.hd + 0.15, L.hw + 0.15, 0, { laid: false, rail: 'all' });
  return { pieces: P, extra: [terrace], bench: [2.6, 3.4 + W.bench.hd + 0.05, 0, 0], keepsake: [-2.6, 4.0, 0], foot: null };
}

/** Frostharbor: the path up the hill (layoutTown's) to the longhall's door, the bench beside it. */
function hallWay(T) {
  const L = T.feature;
  return { pieces: [], bench: [3.6, L.hd + 2.4, null, 0], keepsake: [5.2, L.hd + 2.0, null], foot: null };
}

/** Windrest: a path along the ridge in front of all five mills, the bench past the last of them. */
function ridgeWay(T) {
  const L = T.feature, mills = T.lots.filter((K) => K === L || K.role === 'mill'), d = L.d - L.hd - 1.4;
  const s0 = Math.min(...mills.map((K) => K.s)) - 6, s1 = Math.max(...mills.map((K) => K.s)) + 8, pts = [];
  for (let s = s0; s <= s1 + 1e-6; s += 2) { const P = T.at(s, d); pts.push({ x: P.x, z: P.z, px: P.nx, pz: P.nz }); }
  const end = T.at(s1 - 1, d - 1.6), F = { x: end.x, z: end.z, yaw: Math.atan2(end.nx, end.nz), floor: 0 };
  return { pieces: [], paving: [{ kind: 'path', w: 1.7, pts }], frame: F, bench: [0, 0, null, 0], keepsake: [1.4, -0.4, null], foot: null };
}

const WAYS = { clockTower: towerWay, bellTower: towerWay, fort: fortWay, gate: gateWay, bullRing: ringWay, upturnedHull: hullWay, lanternStair: stairWay, longhall: hallWay, windmills: ridgeWay };

/** A feature's parts as its colliders take them (the fort's parapet has a gap where its stair comes up). */
export const featureParts = (kind, parts) => (kind === 'fort' ? fortParts(parts) : parts);

/**
 * Town T's way up, laid: its pieces as colliders (pushed into `colliders`, which it reads for what is
 * beside them), its rails, its bench. Returns { feature, pieces, colliders, paving, foot, bench, keepsake }
 * (`bench`: where you stand to sit; foot, bench and keepsake in the island's space, y filled in by the level).
 */
export function wayFor(T, ground, colliders) {
  const kind = T.spec.feature, make = WAYS[kind];
  if (!make) throw new Error(`town-ways.js: no way up for a ${kind}`);
  const L = T.feature, F = { x: L.x, z: L.z, yaw: L.yaw, floor: L.floor }, W = make(T, ground);
  const B = W.frame || F, out = [];
  for (const P of W.pieces) if (P.laid !== false) out.push(laid(P.frame || F, P, ground));
  // a bench on the ground where the way's top is: at the height of the ground there
  const by = W.bench[2] ?? ground(...lotPoint(B, W.bench[0], W.bench[1])) - B.floor;
  const b = bench(B, W.bench[0], W.bench[1], by, W.bench[3]);
  out.push(b.collider);
  const all = [...colliders, ...out];
  const rails = [];
  for (const P of [...W.pieces, ...(W.extra || [])]) rails.push(...railed(P.frame || F, [P], ground, all));
  out.push(...rails);
  const at = (p, y) => { if (!p) return null; const [x, z] = lotPoint(B, p[0], p[1]); return { x, z, y: y ?? (p[2] != null ? B.floor + p[2] : undefined) }; };
  const footAt = W.foot ? (() => { const [x, z] = lotPoint(F, W.foot[0], W.foot[1]); return { x, z }; })() : null;
  return {
    feature: kind, pieces: W.pieces.length, colliders: out, rails: rails.length, paving: W.paving || [],
    treads: W.pieces.map((P) => { const G = P.frame || F, [x, z] = lotPoint(G, P.cx, P.cz); return { x, z, y: G.floor + P.top }; }),
    foot: footAt, bench: b.sit, keepsake: at(W.keepsake), door: W.door ?? null,
  };
}
