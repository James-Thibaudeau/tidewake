// New Saltmarsh up close (Phase 26.2, docs/feature-plan.md, "Phase 26: New Saltmarsh on foot"): what the refugees' camp has
// that only shows on foot, and where it goes at each of its four looks, on the level ashore/camp-level.js makes of it. On top
// of what the sea draws (sea-camp.js), nothing modelled twice:
//   the tents    an open door, flaps, a patch; guy ropes and their pegs; what somebody saved, stood beside them
//   the fires    logs to sit on, firewood, pots; washing on lines between posts
//   the places   each keeper's sign, on a post by a tent and on the wall by a house's door, what they sell, the notice board
//   the work     at the frames sawhorses, boards and tools; by the tower blocks and mortar; in the gardens a spade, a barrow
//   the houses   doors' and windows' frames, sills and shutters
//   the bench    at the top of the way up (a plank on two stones before there is one), and the keepsake's parcel beside it
// And what the sea and the walk both draw from, so that what you see is what you walk on (sea-camp.js asks these):
//   meshPaths(paths, ground)     the trodden paths, as town-shapes.js's ground batches are
//   railRuns(way), stairRuns(way)   the scaffolding's rails and its flights of treads, each run as one straight line
//   nearCamp(level, { low })     every piece: { items, cords, ropes, solids }
//   meshCampNear(level, { low, parcel, lanterns })   its triangles: { things, near, solids, before (where the parcel begins) }
//   walkCamp(level, N)           the level with the furniture in it, to walk, and the logs by the fires as `seats`
//   CAMP_NEAR                    what it may cost
// Nothing stands on a path or within a body's width of one, in a place's spot, by the bench or its foot, or where you come ashore.
// Pure: no three.js, no DOM. The `campnear` check holds it to all of that; what each thing looks like is camp-things.js.
import { lotFloor, groundUnder, CAMP } from './camp-layout.js';
import { lotPoint, lotsOverlap } from './town-layout.js';
import { batch, emit, hexColor, stood, GROUND_TAGS } from './town-shapes.js';
import { nearPaint, hangWashing, partBox, seenOnLow, solidOf, NEAR_KITS, WASHING } from './town-near.js';
import { parcelItem } from './town-near-way.js';
import { groundMade, made, madeColor, makings, surfFor } from './town-made.js';
import { inPlan, spanOf } from './ashore/town-ways.js';
import { hash2, headingOf } from './util.js';
import { bar, benchParts, houseParts, ropesOf, signOnPost, tentParts, NOTICES, REACH_HERE, THINGS_HERE } from './camp-things.js';

/** What the near kit may come to, in triangles before its ink: with the sea's camp, and 26.4's people (town-people.js peopleCost), a camp stays inside NEAR_BUDGET. */
export const CAMP_NEAR = { triangles: 14000, low: 11000 };

const PATH = '#c0a070', LIFT = 0.04;   // (a path's colour, and how far it lies over the ground as it is drawn: nothing you would feel)
const LOG = 0.4;   // (how high the top of a log to sit on is: camp-things.js seat)
const LANTERN_LOW = 2;   // (on Low a lantern is its cap and its foot)
const SPEC = { style: 'camp', palette: 'camp' };
const COLORS = { sign: '#e6dabb', frame: '#8a6b45', cloth: ['#efe6d2', '#e8736a', '#7fb2d9', '#f4f1ea', '#e8c25a', '#9bc48f', '#8a9aa8'] };
/** What each keeper has out by their door: in a camp of tents, and in a house. */
const GOODS = { shipwright: ['planks', 'oars', 'rope'], chandler: ['rockets', 'crate', 'sack', 'barrel'], tailor: ['clothTable', 'trunk'], paint: ['pots', 'barrel', 'pots'] };
const SAVED = [['trunk', 'chair'], ['bundle'], ['crate', 'bundle'], ['chair', 'sack'], ['barrel', 'trunk'], ['bundle', 'crate']];
// how far from what a thing keeps: the middle of a place's spot, a path's edge (townsfolk need 0.45 m), and how far the ground under it may fall
const KEEP = { place: 1.65, seat: 1.8, path: 0.5, pier: 1, tilt: 0.42, dry: 0.85 };

/** The trodden paths as triangles, on `ground` as it is drawn: `position`, `normal`, `color`, `tags`, `surf` and `turn` (town-shapes.js batch). Their edges wander a little, and each has ends worn narrower. */
export function meshPaths(paths, ground) {
  const B = batch(false, true), tag = GROUND_TAGS.indexOf('lane'), col = madeColor(hexColor(PATH), groundMade(SPEC, 'lane')), e = 0.5;
  const up = (x, z) => { const nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e), l = Math.hypot(nx, 2 * e, nz); return [nx / l, (2 * e) / l, nz / l]; };
  paths.forEach((P, n) => {
    const row = [];
    for (let i = 0; i < P.pts.length; i++) for (let j = 0; j < (i < P.pts.length - 1 ? 2 : 1); j++) {
      const a = P.pts[i], b = P.pts[Math.min(i + 1, P.pts.length - 1)], t = j / 2, k = i * 2 + j, end = Math.min(1, 0.55 + 0.25 * Math.min(k, (P.pts.length - 1) * 2 - k));
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, px = a.px + (b.px - a.px) * t, pz = a.pz + (b.pz - a.pz) * t, half = [0, 1].map((s) => (P.w / 2) * end * (0.88 + 0.24 * hash2(k, s, 41 + n)));
      row.push([-half[0], -half[0] / 3, half[1] / 3, half[1]].map((o) => { const X = x + px * o, Z = z + pz * o; return { p: [X, ground(X, Z) + LIFT + n * 0.002, Z], n: up(X, Z) }; }));
    }
    for (let i = 1; i < row.length; i++) {
      const dx = row[i][1].p[0] - row[i - 1][1].p[0], dz = row[i][1].p[2] - row[i - 1][1].p[2], l = Math.hypot(dx, dz) || 1;
      B.mark(tag, dx / l, dz / l);
      B.of(surfFor(col.made, 0, 1, 0, 2, 2));
      for (let k = 0; k < 3; k++) {
        const q = [row[i - 1][k], row[i][k], row[i][k + 1], row[i - 1][k + 1]], [a, b, , d] = q.map((c) => c.p), upward = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0;
        for (const c of upward ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]) B.put(...c.p, ...c.n, col);
      }
    }
  });
  return B.done();
}

// boxes end to end in one line, each the same step up from the last, as runs of [box, …] (`along(c)`: the way c runs, and half its length)
function runsOf(list, along, reach) {
  const S = list.map((c) => { const [ux, uz, half] = along(c), y = c.c[1] + (c.tag === 'rail' ? -c.h[1] : c.h[1]); return { c, ux, uz, half, y, used: false }; }), out = [];
  const next = (A, s, dy) => S.find((B) => {
    if (B.used || Math.abs(B.half - A.half) > 0.01 || Math.abs(A.ux * B.uz - A.uz * B.ux) > 0.02 || Math.abs(B.y - A.y) > 0.34 || (dy != null && Math.abs(B.y - A.y - dy) > 0.02)) return false;
    return Math.hypot(B.c.c[0] - A.c.c[0] - A.ux * s * 2 * A.half, B.c.c[2] - A.c.c[2] - A.uz * s * 2 * A.half) < reach;
  });
  for (const A of S) {
    if (A.used) continue;
    A.used = true;
    const run = [A];
    let dy = null;
    for (const s of [1, -1]) for (;;) {
      const E = s > 0 ? run[run.length - 1] : run[0], B = next(E, s, dy == null ? null : s * dy);
      if (!B) break;
      if (dy == null) dy = s * (B.y - E.y);
      B.used = true;
      if (s > 0) run.push(B); else run.unshift(B);
    }
    out.push({ run, dy: dy || 0 });
  }
  return out.map(({ run, dy }) => {
    const a = run[0], b = run[run.length - 1], end = (E, s) => [E.c.c[0] + a.ux * s * E.half, E.y + (s * dy) / 2, E.c.c[2] + a.uz * s * E.half];
    return { a: end(a, -1), b: end(b, 1), n: run.length, boxes: run.map((E) => E.c) };
  });
}
const wayOf = (c, own) => (own ? [Math.sin(c.rot), Math.cos(c.rot), c.h[2]] : [Math.cos(c.rot), -Math.sin(c.rot), c.h[0]]);

/** The rails of a way up as straight runs at the height you walk: [{ a, b, n }]. (A rail is a collider a tread: town-ways.js railed. A post at each tread would be a palisade.) */
export const railRuns = (way) => runsOf(way.colliders.filter((c) => c.tag === 'rail'), (c) => wayOf(c, c.h[2] >= c.h[0]), 0.16);
/** …and its flights of treads: [{ a, b, n, w (half its width), boxes }], from foot to head or head to foot, along the treads' middles at their tops. */
export const stairRuns = (way) => runsOf(way.colliders.filter((c) => c.tag !== 'rail' && c !== way.seat && c.h[2] < 0.4), (c) => wayOf(c, true), 0.16).filter((R) => R.n > 2).map((R) => ({ ...R, w: R.boxes[0].h[0] }));

/**
 * Everything the camp has up close, on `level` (ashore/camp-level.js buildCampLevel): { items: [{ kind, parts, M, seed, solid,
 * reach }] as town-near.js's are, cords (washing), ropes: [{ a, b }] (guy ropes, in the island's space), solids (the
 * furniture you'd walk into, as colliders: none are in the level by themselves), signs (each hung sign's item) }.
 */
export function nearCamp(level, { low = false } = {}) {
  const L = level.town.layout, st = L.stage, items = [], cords = [], ropes = [], taken = [], G = level.groundAt, seed = 2602 + st;
  const spots = [...level.places, { ...level.way.foot, seat: true }, { ...level.way.bench, seat: true }, { ...level.way.keepsake }, level.spawn];
  const onPath = (x, z, r) => { for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; if (level.paveAt(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true; } return !!level.paveAt(x, z) || (r > 0.9 && onPath(x, z, r * 0.5)); };
  // (`rc`: how near the level's colliders it may stand; `own`: the place it belongs to, whose spot it may stand a little nearer)
  const free = (x, z, r, { own = null, rc = Math.min(r, 0.5) } = {}) => {
    if (spots.some((Q) => Math.hypot(Q.x - x, Q.z - z) < Math.min(r, 0.8) + (Q === own ? 1.15 : Q.seat ? KEEP.seat : KEEP.place))) return false;
    if (onPath(x, z, r + KEEP.path) || lotsOverlap({ x, z, yaw: 0, hw: r, hd: r }, level.pier, KEEP.pier)) return false;
    const y = G(x, z), w = Math.max(0.25, r * 0.7), at = [[w, 0], [-w, 0], [0, w], [0, -w]].map(([dx, dz]) => G(x + dx, z + dz));
    if (Math.min(y, ...at) < KEEP.dry || Math.max(...at) - Math.min(...at) > KEEP.tilt * Math.max(1, w * 2)) return false;
    if (level.colliders.some((c) => { const [b, t] = spanOf(c); return t > y + 0.15 && b < y + 2.4 && inPlan(c, x, z, rc); })) return false;
    return taken.every(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) > tr + r * 0.85);
  };
  const put = (kind, x, z, yaw, o = {}) => {
    const r = REACH_HERE[kind] ?? 0.5, parts = o.parts || THINGS_HERE[kind], w = Math.min(r * 0.6, 0.6), low4 = Math.min(...[[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]].map(([dx, dz]) => G(x + dx, z + dz)));
    const I = { kind, parts, M: { x, y: (o.y ?? low4) - 0.02, z, yaw }, seed: items.length, solid: o.solid ?? true, reach: r };
    items.push(I);
    if (I.solid) taken.push([x, z, r]);
    return I;
  };
  /** `kind` at the first of `cands` ([x, z, yaw]) with room for it. */
  const first = (kind, cands, o = {}) => { for (const [x, z, yaw] of cands) if (free(x, z, o.r ?? REACH_HERE[kind] ?? 0.5, o)) return put(kind, x, z, yaw, o); return null; };
  // spots about piece P, in its own space: [[lx, lz, turn], …] as cands
  const by = (P, list) => list.map(([lx, lz, turn = 0]) => { const [x, z] = lotPoint(P, lx, lz); return [x, z, P.yaw + turn]; });
  const facade = (P, y, parts) => items.push({ kind: 'facade', parts, M: { x: P.x, y, z: P.z, yaw: P.yaw }, seed: items.length, solid: false, reach: 0 });
  const side = Math.PI / 2;

  // ---- the places, before anything else takes their room: a sign, the board, what each has to sell
  const board = level.places.find((Q) => Q.id === 'board');
  { const f = [Math.sin(board.yaw), Math.cos(board.yaw)], cands = [2.1, 1.7, 2.5, 1.2, 0.4].flatMap((d) => [0, 1.9, -1.9, 2.6, -2.6, 3.3, -3.3].map((s) => [board.x + f[0] * d + f[1] * s, board.z + f[1] * d - f[0] * s, board.yaw + Math.PI])); first('board', cands, { parts: NOTICES, own: board, r: 0.9, rc: 0.3 }); }
  for (const Q of level.places) {
    const sign = NEAR_KITS.home.signs[Q.id], P = Q.lot, goods = GOODS[Q.id];
    if (!sign) continue;
    if (P.state !== 'house') {
      // (beside a tent's door, or at the end of the stack of timber nearer whoever stands there)
      const [hw, hd] = [P.w ? P.w * 0.54 : P.hw, P.hd], mine = Q.id === 'shipwright', at = Math.sign((Q.x - P.x) * Math.cos(P.yaw) - (Q.z - P.z) * Math.sin(P.yaw)) || 1;
      const cands = mine ? [1, -1].flatMap((e) => [0.5, 0.9, 0.1].map((o) => [at * (hw + 0.45), e * (hd + o), at * side])) : [[0.25, 0.55, -0.1], [-0.5, -0.9, 0.8]].flatMap((vs) => [1, -1].flatMap((e) => [0.5, 0.2, 0.9, 1.3].flatMap((o) => vs.map((v) => [e * (hw + o), hd + v, 0]))));
      first('sign', by(P, cands), { parts: signOnPost(sign), own: Q, r: 0.3, rc: 0.12 });
    }
    // what they sell: along the front, else round the sides
    const w = (P.state === 'house' ? P.hw + 0.2 : P.w ? P.w * 0.54 : P.hw), slots = [];
    for (let u = 0.7; u < 3; u += 0.3) for (const e of [1, -1]) slots.push([e * (w + u), P.hd - 0.2, 0], [e * (w + 0.3 + u), P.hd - 1.5, e * side]);
    for (let u = 1.5; u < w + 2; u += 0.3) for (const e of [1, -1]) slots.push([e * u, P.hd + 1.1, 0]);
    if (Q.id === 'shipwright') slots.unshift(...[1.2, 2, 2.8].flatMap((o) => [1, -1].map((e) => [0, e * (P.hd + o), side])));
    for (const kind of goods) first(kind, by(P, slots.sort((a, b) => Math.hypot(a[0], a[1] - P.hd) - Math.hypot(b[0], b[1] - P.hd))), { own: Q });
  }

  // ---- the tents: a door, guy ropes where there is room for a peg, and what was saved
  for (const [i, P] of L.tents.entries()) {
    const y = groundUnder({ h: G }, { ...P, hw: P.w * 0.54, hd: P.len / 2 }).lo;
    facade(P, y, tentParts(P));
    for (const [a, b] of ropesOf(P)) {
      const [ax, az] = lotPoint(P, a[0], a[2]), [bx, bz] = lotPoint(P, b[0], b[2]), by2 = G(bx, bz), line = [0.35, 0.65, 1].map((t) => [ax + (bx - ax) * t, az + (bz - az) * t]);
      if (by2 < 0.5 || by2 > y + a[1] - 0.3 || line.some(([x, z]) => onPath(x, z, 0.25) || taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r * 0.8) || spots.some((Q) => Math.hypot(Q.x - x, Q.z - z) < 1.3)) || level.colliders.some((c) => c.tag !== 'air' && inPlan(c, bx, bz, 0.15) && spanOf(c)[1] > by2 + 0.1)) continue;
      ropes.push({ a: [ax, y + a[1], az], b: [bx, by2 + 0.12, bz], out: [bx - ax, bz - az] });
      taken.push([bx, bz, 0.2]);
    }
    if (level.places.some((Q) => Q.lot === P)) continue;
    const w = P.w * 0.54, slots = [1, -1].flatMap((e) => [0.4, -0.6, -1.6].map((v) => [e * (w + 0.75), P.hd + v, -e * side * 0.6])).concat([1, -1].map((e) => [e * w * 0.9, P.hd + 0.9, -e * 0.4]));
    if (hash2(i, 3, seed) < 0.5) slots.reverse();
    for (const kind of SAVED[P.cloth % SAVED.length]) first(kind, by(P, slots));
  }

  // ---- the fires: logs round them, firewood, pots
  for (const [i, P] of L.fires.entries()) {
    const ring = (r, n, turn, off) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + off, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; return [x, z, headingOf(P.x - x, P.z - z) + turn]; });
    for (let k = 0; k < 3; k++) first('seat', ring(2.35, 14, 0, k * 2.1 + i));
    first('cooking', ring(1.85, 16, 0, 1 + i), { rc: 0.12 });
    first('firewood', ring(2.7, 16, 0.5, 4 + i));
  }

  // ---- the frames: what they are being built with, on each one's own new floor (it is flat, and nobody goes in), and before it where there is room
  const work = [['sawhorse', 'boards', 'toolbox'], ['boards', 'sawhorse', 'bucket'], ['mortar', 'boards', 'toolbox'], ['sawhorse', 'toolbox', 'boards']];
  for (const P of L.lots) {
    const f = P.hd + CAMP.house.footing, fl = lotFloor(groundUnder({ h: G }, P));
    if (P.state === 'frame') {
      const [a, b, c] = work[P.n % work.length], turn = (k) => (hash2(P.n, k, 9) - 0.5) * 0.4, m = P.n % 2 ? -1 : 1, on = (kind, lx, lz, t) => { const [x, z] = lotPoint(P, lx, lz); put(kind, x, z, P.yaw + t, { y: fl + 0.15, solid: false }); };
      on(a, -m * P.hw * 0.42, P.hd * 0.1, turn(1)); on(b, m * P.hw * 0.42, -P.hd * 0.45, turn(2)); on(c, m * P.hw * 0.3, P.hd * 0.5, turn(3));
      first(P.n % 3 ? 'boards' : 'barrel', by(P, [1.6, 2.1, 2.7, 3.3].flatMap((v) => [-0.55, -0.1, 0.9, -1.1, 1.4].map((u) => [u * P.hw, f + v, turn(4)]))));
      continue;
    }
    // ---- the houses: its door and windows, a pot of flowers by the steps, firewood along a side
    const Q = level.places.find((R) => R.lot === P);
    facade(P, fl, houseParts(P, !!Q, low));
    if (Q) { const [dw] = CAMP.house.doorway, [x, z] = lotPoint(P, CAMP.house.door * P.hw - P.hand * (dw / 2 + 0.5), P.hd); items.push({ kind: 'sign', parts: NEAR_KITS.home.signs[Q.id], M: { x, y: fl, z, yaw: P.yaw }, seed: P.n, solid: false, reach: 0 }); }
    for (const kind of Q ? ['flowerPot'] : ['flowerPot', 'firewood', 'chair', 'flowerPot']) first(kind, by(P, [0.55, 0.9, 1.3].flatMap((v) => [0.85, 0.6, 0.35, 1.1].flatMap((u) => [-P.hand, P.hand].map((e) => [e * u * P.hw, f + v, 0])))), { own: Q, rc: 0.25 });
  }

  // ---- the tower: stone and mortar while it goes up, and what is left over once it has
  if (st) {
    const T = L.tower, o = T.hw + CAMP.scaffold.poles, about = [1, -1].flatMap((e) => [1.6, 0.2, -1.4, 2.6].flatMap((v) => [1.3, 1.9, 2.6].map((u) => [e * (o + u), v, e * side])));
    for (const kind of st < 3 ? ['blocks', 'mortar', 'blocks', 'barrow'] : ['blocks', 'flowerPot', 'flowerPot']) first(kind, by(T, about));
  }

  // ---- the gardens: at the beds' ends
  for (const [i, P] of L.beds.entries()) {
    const ends = [1, -1].flatMap((e) => [0.5, 0, -0.5, 0.9].flatMap((v) => [0.7, 1.1].map((u) => [e * (P.hw + u), v * P.hd, e * side])));
    if (i % 2) ends.reverse();
    for (const kind of [['spade', 'greens'], ['watering'], ['barrow'], ['greens', 'watering'], ['spade'], ['greens']][i % 6]) first(kind, by(P, ends));
  }

  // ---- come off the ships, by the pier; and rope and a crate or two by the crane
  for (const [kind, s, d] of [['crate', 5.4, 8.6], ['barrel', 6.6, 9.4], ['sack', 4.6, 10], ['trunk', -4.6, 9], ['crate', -9, 11.4], ['bundle', 8.6, 9.8]]) first(kind, [[0, 0], [1, 0], [-1, 0], [0, 1.2], [1.4, 1.2], [-1.4, 1.2]].map(([a, b]) => { const p = L.frame.at(s + a, d + b); return [p.x, p.z, L.frame.sea + hash2(s * 10, a * 10, seed) * 1.2]; }));

  // ---- washing, on a line between two posts: by the tents that have room, above every head, and never across a door you come to
  const doors = [...L.lots.filter((P) => P.state === 'house').map((P) => [P, P.hw + 0.8, 6]), ...L.tents.filter((P) => level.places.some((Q) => Q.lot === P)).map((P) => [P, P.w * 0.54, 5])];
  const before = (x, z) => doors.some(([P, w, far]) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = x - P.x, dz = z - P.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w && lz > 0 && lz < P.hd + far; });
  const along = [...L.tents, ...L.lots.filter((P) => P.state === 'house')].map((P) => ({ P, s: L.frame.sd(P.x, P.z).s })).sort((a, b) => a.s - b.s);
  for (let i = 0; i + 1 < along.length && cords.length < 3; i++) {
    const [A, B] = [along[i], along[i + 1]].map(({ P }) => L.frame.sd(P.x, P.z)), s = (A.s + B.s) / 2;
    if (B.s - A.s > 26 || (cords.length && i % 2)) continue;
    find: for (const dd of [1.5, 3, 0, 4.5, -1.5, 6]) for (const ds of [0, 1.5, -1.5, 3, -3]) for (const [len, turn] of [[5, 0], [4.2, 0.35], [4.2, -0.35], [3.6, 0.7]]) {
      const d = (A.d + B.d) / 2 + dd, half = len / 2, a = L.frame.at(s + ds - Math.cos(turn) * half, d - Math.sin(turn) * half), b = L.frame.at(s + ds + Math.cos(turn) * half, d + Math.sin(turn) * half);
      if (![a, b].every((p) => free(p.x, p.z, 0.2))) continue;
      if ([0, 0.5, 1].some((u) => before(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u))) continue;
      const pts = [0.1, 0.3, 0.5, 0.7, 0.9].map((u) => [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u]), hi = Math.max(G(a.x, a.z), G(b.x, b.z), ...pts.map(([x, z]) => G(x, z)));
      const y = hi + WASHING.clear + WASHING.sag;
      if ([a, b].some((p) => y - G(p.x, p.z) > 4) || pts.some(([x, z]) => level.colliders.some((c) => inPlan(c, x, z, 0.4) && spanOf(c)[1] > y - 1.2 && spanOf(c)[0] < y + 0.3 && c.tag !== 'air'))) continue;
      for (const p of [a, b]) { const h = y - G(p.x, p.z); put('post', p.x, p.z, L.frame.sea, { parts: [['box', '#5a4636', 0.11, h + 0.2, 0.11, 0, 0, 0], ['box', '#5a4636', 0.36, 0.08, 0.08, 0, h, 0]] }); }
      const cloths = [];
      for (let u = 0.13; u < 0.88; u += 0.13 + hash2(i, u * 100, seed) * 0.09) {
        const w = 0.4 + hash2(i, u * 31, seed) * 0.45, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, top = y - WASHING.sag * 4 * u * (1 - u), h = Math.min(WASHING.cloth[0] + hash2(i, u * 57, seed) * 0.4, top - G(x, z) - WASHING.headroom - 0.02);
        if (h > 0.25 && u * len + w / 2 < len - 0.25) cloths.push({ u, w: w / len, h, c: Math.floor(hash2(i, u * 77, seed) * COLORS.cloth.length) });
      }
      cords.push({ a: [a.x, y, a.z], b: [b.x, y, b.z], sag: WASHING.sag, cloths });
      break find;
    }
  }

  // ---- the bench: its collider is the level's own (way.seat)
  const S = level.way.seat;
  items.push({ kind: 'seat', parts: benchParts(level.way.feature, S.h[0] * 2, S.h[1] * 2, S.h[2] * 2), M: { x: S.c[0], y: S.c[1] - S.h[1], z: S.c[2], yaw: S.rot }, seed: 0, solid: false, reach: 0 });
  // ---- a boat out of the water, being painted (camp-people.js: somebody stands by it with a brush): grey, and blue from the third look on.
  // Last, so that nothing else has to move for it
  first('dinghy', [0, 1, -1, 2, -2, 3, -3].flatMap((a) => [0, -0.8, 0.8].map((b) => { const p = L.frame.at(-12.5 + a, 10.2 + b); return [p.x, p.z, L.frame.sea + 0.2]; })), { parts: THINGS_HERE[st < 2 ? 'dinghy' : 'dinghyBlue'] });

  const solids = items.filter((I) => I.solid).map(solidOf).filter(Boolean);
  return { items, cords, ropes, solids };
}

/** The near kit as triangles: { things (a batch: town-shapes.js), near (nearCamp's), solids, before (triangles before the parcel, last in the batch, so it can be left off once it is yours) }. */
export function meshCampNear(level, { low = false, parcel = null, lanterns = [] } = {}) {
  const N = nearCamp(level, { low }), B = batch(), K = { colors: COLORS }, of = makings(SPEC), paint = (s) => nearPaint(K, {}, s, 2602, of), cloth = (hex) => madeColor(hexColor(hex), made('cloth'));
  for (const I of N.items) emit(B, I.M, (I.solid ? I.parts.map(stood) : I.parts).filter((p) => !low || seenOnLow(p)), paint(I.seed));
  // (a guy rope and its peg, leaning away from what pulls on it)
  const O = { x: 0, y: 0, z: 0, yaw: 0 }, rope = paint(0);
  for (const R of N.ropes) {
    const l = Math.hypot(...R.out) || 1, [ux, uz] = R.out.map((v) => v / l);
    emit(B, O, [...bar(R.a, R.b, low ? 0.05 : 0.035, '#c2ad84', false), ...bar([R.b[0] - ux * 0.05, R.b[1] - 0.3, R.b[2] - uz * 0.05], [R.b[0] + ux * 0.06, R.b[1] + 0.12, R.b[2] + uz * 0.06], 0.07, '#6e4f33')], rope);
  }
  for (const l of lanterns) emit(B, { x: l.x, y: l.y, z: l.z, yaw: l.ry }, low ? THINGS_HERE.lantern.slice(0, LANTERN_LOW) : THINGS_HERE.lantern, rope);
  hangWashing(B, N.cords, (k) => cloth(COLORS.cloth[k]));
  const before = B.triangles;
  if (parcel) { const I = parcelItem(level, parcel); emit(B, I.M, I.parts, cloth); }
  return { things: B.done(), near: N, solids: N.solids, before };
}

/** The level with near kit `N` (meshCampNear's) in it: its furniture among the colliders, and the signs over your head in a camera's way but not in yours. `seats`: the logs round each
 * fire, by fire ({ x, y, z, yaw, sit }: the ground there, facing the fire, and how high its top is), for whoever sits there (town-people.js). `level` is left as it was. */
export function walkCamp(level, N) {
  const seats = level.town.layout.fires.map((F) => N.near.items.filter((I) => I.kind === 'seat' && I.solid && Math.hypot(I.M.x - F.x, I.M.z - F.z) < 4).map(({ M }) => ({ x: M.x, y: level.groundAt(M.x, M.z), z: M.z, yaw: M.yaw, sit: M.y + LOG - level.groundAt(M.x, M.z) })));
  const signs = N.near.items.filter((I) => I.kind === 'sign' && !I.solid).map((I) => partBox(['box', '', 0.24, 0.9, 1.1, 0, 1.93, 0.53], I.M));
  return { ...level, seats, screens: [...(level.screens || []), ...signs], colliders: [...level.colliders, ...N.solids] };
}
