// The Yeti's island (Phase 20): where everything is. The plateau at the top,
// where the fight is (20.1): the low bank of snow round its rim, the gap in it
// where the path comes up, the lantern there (the checkpoint), him sitting in
// the middle, six stakes round him with a knot at the foot of each, the ropes
// from his shoulders down to the knots (as lines with heights, and the thin
// walls the controller bumps into), and three rocks for cover. And the climb
// from the beach (20.2): the whaler's wreck in the shallows and the rowboat
// beside it, four snow ledges up to the lower shelf, a ladder up a rock face
// to the upper one, a patch of ice, three rocks up to the rim across a gust,
// banks of snow along the path, what came loose on the way up (a torn net on
// a rock, a crate, the whaler's bell) and the flower on the plateau's rim.
// The level is the island (Lark Rest, YETI.was) turned half round, the
// plateau at its middle: YETI_COAST is its coast as laid out here, and
// yetiToSea puts a point of it back on the sea. yeti-rules.js is the fight;
// yeti.js builds and draws it.
//
// Angles are measured from the path: a point at angle a and r metres out is
// r × (sin(turn + a), cos(turn + a)) from the middle, so the path comes up at
// a = 0 and the stakes stand at YETI.stakes.first + k × 60°.
//
// Pure data (no three.js), so it runs in Node. Follows the level contract in
// shapes.js, plus `yeti` (the plateau, as below), `ladders` (ladders.js),
// `gusts` (hazards.js) and `flower` (as landmarks have it).
import { box, cyl, obox } from './shapes.js';
import { ASHORE, YETI } from '../config.js';
import { ladderGrip, ladderTop, validateLadders } from './ladders.js';
import { gustOver } from './stairs.js';
import { inGust } from './hazards.js';
import { footGap, nodeFoot } from './grove-layout.js';
import { CharacterController } from './controller.js';

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Where (x, z) is on plateau T: `r` from the middle, `a` round from the path,
 * `along` the path's line and `across` it (positive round the way angles go).
 */
export function plateauLocal(T, x, z, out = {}) {
  const dx = x - T.c.x, dz = z - T.c.z, s = Math.sin(T.turn), c = Math.cos(T.turn);
  out.r = Math.hypot(dx, dz);
  out.a = wrap(Math.atan2(dx, dz) - T.turn);
  out.along = dx * s + dz * c;
  out.across = dx * c - dz * s;
  return out;
}

/** A rope's height over the plateau `d` m from his middle (it runs straight from his shoulder to the knot). */
export function ropeHeight(rope, d) {
  const k = (d - rope.r0) / (rope.r1 - rope.r0);
  return rope.h0 + (rope.h1 - rope.h0) * Math.max(0, Math.min(1, k));
}

/** Where a rope's height comes down to `h` (m from his middle). */
export const ropeAt = (rope, h) => rope.r0 + ((rope.h0 - h) / (rope.h0 - rope.h1)) * (rope.r1 - rope.r0);

/**
 * The thin walls a taut rope is to the controller: from his body out to where
 * it is low enough to step over (`stepUp`: ASHORE.stepUp), in pieces half a
 * metre long, each as tall as the rope at its inner end. Under a rope there is
 * no room to stand, so a wall from the snow up is the same thing to a capsule.
 * No piece is less than 0.12 m over `stepUp`: a wall only just taller than a
 * step is one a round foot can still get onto, and nobody should stand on a
 * rope. Each carries `rope` (its index), so the fight can take a slack one away.
 */
export function ropeBoxes(T, rope, stepUp = ASHORE.stepUp) {
  const out = [], half = rope.thick / 2, end = ropeAt(rope, stepUp), step = 0.5, rot = T.turn + rope.a - Math.PI / 2;
  const s = Math.sin(T.turn + rope.a), c = Math.cos(T.turn + rope.a);
  for (let d0 = T.yeti.r - 0.2; d0 < end - 1e-6; d0 += step) {
    const d1 = Math.min(end, d0 + step), mid = (d0 + d1) / 2, top = Math.max(ropeHeight(rope, d0) + half, stepUp + 0.12), y0 = T.c.y - 0.2;
    const box = obox(T.c.x + s * mid, (y0 + T.c.y + top) / 2, T.c.z + c * mid, (d1 - d0) / 2 + 0.01, (T.c.y + top - y0) / 2, half, rot, 'wood');
    box.rope = rope.i;
    out.push(box);
  }
  return out;
}

/**
 * The plateau, its middle at (x, y, z), its path coming up on the side
 * (sin turn, cos turn). Returns T:
 *   c, r, turn        the middle (y: the snow's height), the radius, the turn
 *   yeti              { x, y, z, r, h }: him, sitting, as you bump into him
 *   stakes            [{ i, a, x, y, z, r, h }]
 *   knots             [{ i, a, x, y, z, spots }]: at the foot of each stake; `spots`, where you
 *                     kneel to untie it, either side of its rope
 *   ropes             [{ i, a, r0, h0, r1, h1, thick, from, to }]: from his shoulders (r0 m out, h0 m up)
 *                     to the knot (r1, h1), heights over the snow
 *   rocks             [{ x, y, z, r, h }]
 *   lantern           { x, y, z, yaw, post }: where you come round (facing in), and its post
 *   ring              { inner, outer }: the radii of the two ways round (a hop at each rope, and none)
 *   gap               the half width of the gap in the bank where the path comes up
 */
export function buildYetiPlateau({ x = 0, y = YETI.plateau.y, z = 0, turn = 0 } = {}, Y = YETI) {
  const P = Y.plateau, S = Y.stakes, R = Y.rocks;
  const at = (a, r, u = 0) => {
    const s = Math.sin(turn + a), c = Math.cos(turn + a);
    return { x: x + s * r + c * u, y, z: z + c * r - s * u };
  };
  const T = { c: { x, y, z }, r: P.r, turn, yeti: { x, y, z, r: Y.yeti.r, h: Y.yeti.h }, stakes: [], knots: [], ropes: [], rocks: [], ring: { ...Y.ring }, gap: P.gap / 2 };
  for (let i = 0; i < S.n; i++) {
    const a = wrap(S.first + (i * 2 * Math.PI) / S.n), r1 = S.at - S.in;
    T.stakes.push({ i, a, ...at(a, S.at), r: S.r, h: S.h });
    T.knots.push({ i, a, ...at(a, r1), y: y + S.knot, spots: [-1, 1].map((side) => at(a, r1 - 0.45, side * S.side)) });
    const from = at(a, S.sit), to = at(a, r1);
    T.ropes.push({ i, a, r0: S.sit, h0: S.shoulder, r1, h1: S.knot, thick: S.thick, from: { ...from, y: y + S.shoulder }, to: { ...to, y: y + S.knot } });
  }
  for (let i = 0; i < 3; i++) T.rocks.push({ ...at(wrap(R.first + (i * 2 * Math.PI) / 3), R.at), r: R.r, h: R.h });
  const spot = at(0, P.lantern), post = at(0, P.lantern, T.gap + 0.5);
  T.lantern = { ...spot, yaw: wrap(turn + Math.PI), post: { x: post.x, z: post.z, r: 0.12, h: 2.4 } };
  // where he sits once he's free (20.5): on the rim, facing out (yaw: the way he faces, as the explorer's)
  if (Y.rim) T.rim = { ...at(Y.rim.a, Y.rim.r), yaw: wrap(turn + Y.rim.a) };
  return T;
}


/**
 * The plateau's ground (20.1): flat snow out to the rim, then the bank, then a
 * fall; the path goes down out of the gap. Given an `end` (m out from the
 * middle), the path ends there in a face (3 m down for every metre on), and
 * past the foot of the fall there is no plateau: the level's own ground
 * (yetiGround) takes over. Without one, the fall's foot goes on for ever.
 */
export function plateauGround(T, Y = YETI, end = Infinity) {
  const P = Y.plateau, y0 = T.c.y, w = {}, open = end < Infinity;
  return (x, z) => {
    const L = plateauLocal(T, x, z, w), R = P.r;
    // the rim: the bank, its crest, and the fall beyond
    let rim = y0, gone = false;
    if (L.r > R) {
      const out = L.r - R - P.bankW - 0.5;
      rim = out < 0 ? y0 + P.bank * smooth((L.r - R) / P.bankW) : y0 + P.bank - (P.bank + P.drop) * smooth(out / 3);
      gone = open && out >= 3;
    }
    if (L.along <= 0) return gone ? -50 : rim;
    // the path, down out of the gap
    const path = y0 - P.pathDrop * smooth((L.along - R) / P.pathLen);
    const k = smooth((Math.abs(L.across) - T.gap) / 0.6);
    // (its sides go down the face with it: left at the foot of the fall they stood on as two walls, all the way to the sea)
    const face = L.along > end ? 3 * (L.along - end) : 0;
    return L.r <= R ? y0 : gone && k >= 1 ? -50 : path * (1 - k) + rim * k - face;
  };
}

// ------------------------------------------------------------------ the island
// The level is in the plateau's space: its middle at the origin, the path
// coming up on +z. A point at bearing `a` and r m out is r × (sin a, cos a).
// At sea that is the Yeti's island (Lark Rest as the dice placed it) turned
// half round, its plateau YETI.at from the island's centre (yetiToSea).
//
// YETI_COAST: how far the coast is from the plateau's middle (m) at 48
// bearings, every 7.5° from +z round towards +x. Baked from island-forms.js
// (formSdf) for the island in the game's own world; the `yeti` check holds it
// to that. The round head is about 41 m out all round; the low tail runs out
// to 97 m on the +z side, which is where you land.
export const YETI_COAST = [84, 68, 58, 52, 48, 46, 44, 43, 43, 43, 43, 44, 44, 43, 43, 43, 44, 45, 45, 44, 44, 43, 43, 42, 41, 41, 42, 42, 41, 41, 41, 41, 42, 42, 42, 41, 39, 37, 37, 37, 39, 41, 45, 51, 59, 70, 84, 97];

// The climb. Heights: the beach, the sea bed, the top of the fan of snow up
// the tail, the lower shelf, the upper shelf (all m). Out from the middle:
// the upper shelf to rB, the second cliff to rA0, the lower shelf to rA, the
// first cliff to rLow. The fan is flat out to fanR[0] and down to the beach
// by fanR[1]; all of it within fanA[0] of bearing 0, none of it fanA[1]
// further round. `ledges`: up the face of the first cliff, from r[0] to r[1]
// out, `len` long, at these bearings with these tops; `landing`: the last,
// level with the lower shelf. `ladder`: the bearing of the ladder up the
// second cliff. `ice`: the bearings between which the upper shelf is ice.
// `rim`: a rest and two ledges beside the path's end ([x0, z0, x1, z1, top]),
// a gust across the two hops from the rest. `end`: the path's end. `boat`,
// `wreck`: the bearings of the rowboat and the whaler's wreck, on the tail's
// east shore.
export const CLIMB = {
  beach: 1.4, bed: -4, fan: 8, shelfA: 12, shelfB: 19.5,
  rB: 25, rA0: 26.5, rA: 31, rLow: 33,
  fanR: [36, 50], fanA: [0.35, 0.25],
  ledges: { r: [31.5, 34.8], len: 2.2, at: [0.3, 0.215, 0.13, 0.045], tops: [8.8, 9.6, 10.4, 11.2] },
  landing: { at: -0.04, r: [29, 34.8], len: 2.4 },
  ladder: -0.8,
  ice: [-0.68, -0.5],
  rim: [[-9.6, 19.6, -7.0, 22.6, 19.8], [-6.2, 21.8, -4.4, 23.8, 20.7], [-3.6, 22.7, -1.45, 24.6, 21.6]],
  end: 24.5,
  boat: 0.12, wreck: 0.3,
};

/** The coast's distance from the plateau's middle at bearing a. */
export function coastR(a) {
  const n = YETI_COAST.length, f = (((a / (2 * Math.PI)) % 1) + 1) % 1 * n, i = Math.floor(f) % n, k = f - Math.floor(f);
  return YETI_COAST[i] + (YETI_COAST[(i + 1) % n] - YETI_COAST[i]) * k;
}

/** How much of the fan of snow there is at bearing a (0 to 1). */
const fanAt = (a) => 1 - smooth((Math.abs(wrap(a)) - CLIMB.fanA[0]) / CLIMB.fanA[1]);

/** Below the first cliff, r m out at bearing a: the sea bed, the beach, the fan. */
function lowGround(r, a) {
  const C = CLIMB, sd = coastR(a) - r;
  if (sd < 0) return Math.max(C.bed, sd * 0.5);
  return Math.min(C.beach, sd * 0.2) + fanAt(a) * (C.fan - C.beach) * smooth((C.fanR[1] - r) / (C.fanR[1] - C.fanR[0])) * smooth(sd / 4);
}

/** The island's ground at (x, z), the plateau aside: the shelves, the cliffs, the fan, the beach and the sea bed. */
export function yetiGround(x, z) {
  const C = CLIMB, r = Math.hypot(x, z);
  if (r <= C.rB) return C.shelfB;
  if (r <= C.rA0) return C.shelfA + (C.shelfB - C.shelfA) * smooth((C.rA0 - r) / (C.rA0 - C.rB));
  if (r <= C.rA) return C.shelfA;
  const a = Math.atan2(x, z);
  if (r <= C.rLow) { const l = lowGround(C.rLow, a); return l + (C.shelfA - l) * smooth((C.rLow - r) / (C.rLow - C.rA)); }
  return lowGround(r, a);
}

/** Level space to the sea's, on island I (world.js gives it `yeti`: where the plateau is, and the turn). */
export function yetiToSea(I, x, z) {
  const Y = I.yeti, s = Math.sin(Y.turn), c = Math.cos(Y.turn);
  return { x: Y.x + x * c + z * s, z: Y.z - x * s + z * c };
}

/**
 * The level: the beach on the tail with the whaler's wreck and the rowboat,
 * the climb, and the plateau (yeti: as buildYetiPlateau). `level.movers` holds
 * the taut ropes (yeti-rules.js keeps it so). Besides the level contract in
 * shapes.js: `ladders` (ladders.js), `gusts` (hazards.js), `pieces` and
 * `route` (the test climber's way from the beach to the plateau's lantern, as
 * moves-layout.js's nodes read), `flower` (with `after` and `way`, as the
 * landmarks'), and what yeti.js draws: `ledges` (the pieces to draw as snowy
 * rock), `banks` (of snow along the path, [x0, z0, x1, z1, top]), `face` (the
 * rock the ladder is on), `wreck`, `loose` (what came
 * loose on the way up: the net on its rock, a crate, the bell).
 */
export function buildYetiLayout(Y = YETI) {
  const T = buildYetiPlateau({}, Y), P = Y.plateau, y0 = T.c.y, C = CLIMB;
  const plat = plateauGround(T, Y, C.end);
  const groundAt = (x, z) => Math.max(plat(x, z), yetiGround(x, z));
  const at = (r, a, y) => ({ x: r * Math.sin(a), z: r * Math.cos(a), y: y ?? groundAt(r * Math.sin(a), r * Math.cos(a)) });
  const colliders = [
    cyl(T.yeti.x, T.yeti.z, T.yeti.r, y0 - 0.2, y0 + T.yeti.h, 'snow'),
    ...T.stakes.map((s) => cyl(s.x, s.z, s.r, y0 - 0.2, y0 + s.h, 'wood')),
    ...T.rocks.map((r) => cyl(r.x, r.z, r.r, y0 - 0.2, y0 + r.h, 'stone')),
    cyl(T.lantern.post.x, T.lantern.post.z, T.lantern.post.r, y0 - 0.2, y0 + T.lantern.post.h, 'wood'),
  ];
  const pieces = [];
  /** A block to stand on: `hx` along local x (round the island, for a ledge), `hz` along local z, turned `rot`. A piece for the climber too. */
  const block = (id, kind, cx, cz, hx, hz, rot, top, bottom, tag = 'snow') => {
    const s = Math.sin(rot), c = Math.cos(rot), corner = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
    const p = { id, kind, cx, cz, hx, hz, rot, top, bottom, tag, foot: [corner(-hx, -hz), corner(hx, -hz), corner(hx, hz), corner(-hx, hz)] };
    pieces.push(p);
    colliders.push(obox(cx, (top + bottom) / 2, cz, hx, (top - bottom) / 2, hz, rot, tag));
    return p;
  };
  /** A ledge round the island at bearing a, from r0 to r1 out. */
  const ledge = (id, a, r0, r1, len, top, bottom) => { const m = at((r0 + r1) / 2, a, 0); return block(id, 'ledge', m.x, m.z, len / 2, (r1 - r0) / 2, a, top, bottom); };

  // ---- the beach: the rowboat drawn up on the tail's east shore, the whaler's wreck on its side in the shallows beside it
  const boatR = coastR(C.boat) - 0.6, rowboat = { ...at(boatR, C.boat, 0), rot: C.boat - Math.PI / 2 };
  rowboat.y = Math.max(0, groundAt(rowboat.x, rowboat.z));
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));
  const spawn = { ...at(boatR - 3, C.boat), yaw: wrap(C.boat + Math.PI) };
  const wr = coastR(C.wreck) + 1.5, wc = at(wr, C.wreck);
  const wreck = { x: wc.x, y: wc.y, z: wc.z, rot: C.wreck, len: 13, beam: 4, h: 3.4 };
  colliders.push(obox(wreck.x, wreck.y + 1.1, wreck.z, wreck.len / 2, 1.7, wreck.beam / 2, wreck.rot, 'wood'));

  // ---- the first cliff: four snowy ledges up its face, sideways, and the landing onto the shelf
  const L = C.ledges, ledges = L.at.map((a, i) => ledge(`y-ledge${i}`, a, L.r[0], L.r[1], L.len, L.tops[i], C.fan - 1));
  const landing = ledge('y-landing', C.landing.at, C.landing.r[0], C.landing.r[1], C.landing.len, C.shelfA, C.fan - 1);

  // ---- the second cliff: a face of rock with an iron ladder up it, and the upper shelf at its head
  const fc = at(C.rA0 + 0.1 - 2, C.ladder, 0);
  const face = block('y-face', 'face', fc.x, fc.z, 2.5, 2, C.ladder, C.shelfB, C.shelfA - 0.5, 'stone');
  const lf = at(C.rA0 + 0.1, C.ladder, 0);
  const ladder = { id: 'y-ladder', x: lf.x, z: lf.z, y0: C.shelfA, y1: C.shelfB, rot: C.ladder, w: 0.6, kind: 'iron', frost: true };
  ladder.top = ladderTop(ladder);

  // ---- the rim: a rest, and two ledges in a gust to the path's end
  const rim = C.rim.map(([x0, z0, x1, z1, top], i) => block(['y-rest', 'y-rim0', 'y-rim1'][i], i ? 'ledge' : 'rest', (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, top, C.shelfB - 1));
  const gusts = [{ ...gustOver(rim[0], rim[2], 'y-gust'), hops: 2, phase: 0 }];
  // banks of snow along the path's sides over the shelf, and across its end: from the shelf it is a wall, not a jump.
  // The one on the rim's side stops where the last ledge meets the path.
  const g = T.gap, bankTop = (z0, z1) => Math.max(groundAt(0, z0), groundAt(0, z1)) + 0.6, banks = [];
  for (let z = 20; z < C.end - 1e-6; z += 1.1) {
    const z1 = Math.min(C.end, z + 1.1);
    banks.push([g, z, g + 0.5, z1, bankTop(z, z1)]);
    if (z1 <= C.rim[2][1] + 1e-6) banks.push([-g - 0.5, z, -g, z1, bankTop(z, z1)]);
  }
  banks.push([C.rim[2][2] + 0.05, C.end, g + 0.5, C.end + 0.5, bankTop(C.end - 0.5, C.end)]);
  for (const [x0, z0, x1, z1, top] of banks) colliders.push(box(x0, C.shelfB - 1, z0, x1, top, z1, 'snow'));

  // ---- what came loose on the way up: the torn net on a rock on the fan, a crate on the shelf, the bell by the ladder's head
  const net = at(40, 0.12), crate = at(30.3, -0.3), bell = at(23.2, -0.95);
  const loose = { net: { ...net, r: 0.9, h: 1.1 }, crate: { ...crate, s: 0.9, rot: 0.4 }, bell: { ...bell, r: 0.45, rot: 1.2 } };
  colliders.push(
    cyl(net.x, net.z, 0.9, net.y - 0.3, net.y + 1.1, 'stone'),
    obox(crate.x, crate.y + 0.45, crate.z, 0.45, 0.45, 0.45, 0.4, 'wood'),
    cyl(bell.x, bell.z, 0.45, bell.y - 0.1, bell.y + 0.7, 'wood'),
  );

  // ---- the lanterns: on the lower shelf by the landing, at the ladder's head, and the plateau's
  const l0 = at(28.6, -0.14), l1 = at(23.6, C.ladder + 0.04);
  const checkpoints = [{ id: 'y-l0', ...l0 }, { id: 'y-l1', ...l1 }, { id: 'y-lantern', x: T.lantern.x, y: T.lantern.y, z: T.lantern.z }];

  // ---- the climber's way, from the beach to the plateau's lantern
  const ground = (r, a) => ({ ...at(r, a), walk: true });
  const on = (p) => ({ x: p.cx, y: p.top, z: p.cz, piece: p });
  const pathY = (z) => groundAt(0, z);
  const route = [
    { x: spawn.x, y: spawn.y, z: spawn.z },
    ground(56, 0.17), ground(44, 0.27), ground(36.3, L.at[0]),
    ...ledges.map(on), on(landing),
    ground(28.7, -0.1), ground(28.7, -0.45),
    { ...ladderGrip(ladder, 0, ASHORE), walk: true }, { ...ladder.top, piece: face, walk: true, edge: 'ladder', ladder: ladder.id },
    ground(22.8, -0.72), ground(22.8, -0.45),
    ...rim.map(on),
    { x: 0, y: pathY(23.6), z: 23.6, walk: true }, { x: 0, y: pathY(19), z: 19, walk: true }, { x: 0, y: y0, z: 15.6, walk: true },
    { x: T.lantern.x, y: y0, z: T.lantern.z, walk: true },
  ];

  // ---- the flower: the cold biome's poppy, at the foot of the bank on the far side of the plateau, round the outer ring
  const fl = at(P.r - 0.55, Math.PI, y0);
  const flower = { x: fl.x, y: y0, z: fl.z, after: route.length - 1, way: [0.6, 1.2, 1.8, 2.4, 3].map((a) => [14 * Math.sin(a), 14 * Math.cos(a)]) };

  const vault = at(29.8, -0.18);
  return {
    yeti: T,
    colliders,
    movers: T.ropes.flatMap((r) => ropeBoxes(T, r)),
    groundAt,
    groundTag: (x, z) => yetiTag(x, z, groundAt),
    waterY: 0,
    bounds: { r: 100 },
    shoal: { x: 0, z: 20, r: 86, fade: 260 },
    spawn,
    exit: { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 },
    rowboat,
    checkpoints,
    coins: [], caches: [], chests: [],
    summit: { x: T.c.x, y: y0, z: T.c.z },
    vault,
    ladders: [ladder],
    gusts,
    pieces, route, flower,
    ledges: [...ledges, landing, ...rim], banks, face, wreck, loose,
  };
}

/** The ground's surface at (x, z): snow, ice across the upper shelf, rock on the cliffs, sand on the beach. */
function yetiTag(x, z, groundAt) {
  const C = CLIMB, r = Math.hypot(x, z), a = Math.atan2(x, z);
  if (r < C.rB + 0.2 && r > YETI.plateau.r + 4.6 && a > C.ice[0] && a < C.ice[1]) return 'ice';
  if ((r > C.rB + 0.2 && r < C.rA0 - 0.1) || (r > C.rA + 0.1 && r < C.rLow - 0.1)) return 'stone';
  return r > C.rLow && groundAt(x, z) < C.beach + 0.05 ? 'sand' : 'snow';
}

/**
 * Hold the level to its limits (ASHORE.design): its ladder (ladders.js); every
 * lantern, the beach, the vault and the flower on ground you can stand on;
 * nothing of the plateau's ground standing on the island below it;
 * each hop on the way up within a jump; the gust across no more hops than a
 * gust may be, over no ice and no lantern; and nowhere up a cliff, onto the
 * path or onto the plateau but the way that is meant (running and jumping at
 * them all the way round). Returns { errors, stats }.
 */
export function validateYeti(L, P = ASHORE) {
  const C = CLIMB, D = P.design, errors = [...validateLadders(L, P).errors];
  const ctl = new CharacterController(L, P);
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  for (const [what, c] of [['the beach', L.spawn], ['the vault', L.vault], ['the flower', L.flower], ...L.checkpoints.map((c) => [`lantern ${c.id}`, c])]) {
    const y = stand(c.x, c.y, c.z);
    if (Math.abs(y - c.y) > 0.15) errors.push(`${what}: not on ground you can stand on (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}: ${Number.isFinite(y) ? y.toFixed(2) : 'nothing'})`);
  }
  // past the foot of the path's end the plateau has nothing standing: a wall too thin to feel is walked through, by the test climber too
  let stray = 0, worst = null;
  for (let z = -100; z <= 100; z += 0.5) for (let x = -100; x <= 100; x += 0.1) {
    if (Math.hypot(x, z) < C.end + (C.shelfB + 2 - C.shelfA) / 3 + 0.5) continue;
    const up = L.groundAt(x, z) - yetiGround(x, z);
    if (up > stray) { stray = up; worst = [x, z]; }
  }
  if (stray > 0.05) errors.push(`the plateau's ground stands ${stray.toFixed(1)} m over the island at (${worst.map((v) => v.toFixed(1)).join(', ')}), past the foot of the path`);
  // the hops: up no more than a jump, across no more than a walking one
  let hops = 0, up = 0, gap = 0;
  for (let i = 1; i < L.route.length; i++) {
    const A = L.route[i - 1], B = L.route[i];
    if (B.edge || !(A.piece || B.piece)) continue;
    // (onto a piece from the ground, or off one, the way across is a walk: only the rise counts)
    const rise = B.y - A.y, across = A.piece && B.piece ? footGap(nodeFoot(A), nodeFoot(B)) : 0;
    if (rise <= P.stepUp && across < 0.3) continue;
    hops++; up = Math.max(up, rise); gap = Math.max(gap, across);
    if (rise > D.jumpUp - 0.15) errors.push(`the hop onto ${B.piece?.id || 'the ground'} is ${rise.toFixed(2)} m up (a jump is ${D.jumpUp})`);
    if (across > D.gapWalk - 0.4) errors.push(`the hop onto ${B.piece?.id || 'the ground'} is ${across.toFixed(2)} m across (a walking jump is ${D.gapWalk})`);
  }
  // the gust: across the hops it was laid out for, over no ice and no lantern
  for (const g of L.gusts) {
    let n = 0;
    for (let i = 1; i < L.route.length; i++) {
      const A = L.route[i - 1], B = L.route[i];
      if (!inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2)) continue;
      n++;
      if (L.groundTag(A.x, A.z) === 'ice' || L.groundTag(B.x, B.z) === 'ice') errors.push(`gust ${g.id}: blows over ice`);
    }
    if (n !== g.hops || n > D.gustHops) errors.push(`gust ${g.id}: blows across ${n} hops (laid out for ${g.hops}, at most ${D.gustHops})`);
    if (L.checkpoints.some((c) => inGust(g, c.x, c.y + 0.5, c.z))) errors.push(`gust ${g.id}: blows over a lantern`);
  }
  // nowhere up but the way: from below each cliff, away from the way up it, running in and jumping
  const highest = (x, z, dx, dz) => {
    ctl.teleport(x, L.groundAt(x, z) + 0.05, z, 0);
    let high = -Infinity;
    for (let i = 0; i < 60 * 5; i++) {
      ctl.update(1 / 60, { wishX: dx, wishZ: dz, run: true, jumpPressed: i % 40 === 0, jumpHeld: true });
      if (ctl.grounded) high = Math.max(high, ctl.pos.y);
    }
    return high;
  };
  const near = (a, b, w) => Math.abs(wrap(a - b)) < w;
  const climbs = [
    { what: 'the first cliff', r: C.rLow + 2.5, below: C.shelfA - 1, skip: (a) => a > -0.12 && a < 0.4 },
    { what: 'the second cliff', r: (C.rA0 + C.rA) / 2, below: C.shelfB - 1, skip: (a) => near(a, C.ladder, 0.2) },
    { what: 'the plateau or the path', r: (YETI.plateau.r + 4.6 + C.rB) / 2, below: C.shelfB + 1.2, skip: (a) => a > -0.5 && a < 0.15 },
  ];
  let runs = 0;
  for (const c of climbs) {
    for (let k = 0; k < 64; k++) {
      const a = -Math.PI + (k / 64) * 2 * Math.PI, s = Math.sin(a), co = Math.cos(a);
      if (c.skip(a) || coastR(a) - c.r < 2) continue;
      runs++;
      const high = highest(s * c.r, co * c.r, -s, -co);
      if (high > c.below) { errors.push(`${c.what} can be climbed at bearing ${a.toFixed(2)} (up to ${high.toFixed(1)} m)`); break; }
    }
  }
  // …and the path from its far side and its end
  for (const [x, z, dx, dz] of [[5, 22, -1, 0], [0, 26.6, 0, -1]]) {
    runs++;
    const high = highest(x, z, dx, dz);
    if (high > C.shelfB + 1.2) errors.push(`the path's end can be climbed from (${x}, ${z}) (up to ${high.toFixed(1)} m)`);
  }
  return { errors, stats: { hops, up, gap, runs, ladder: C.shelfB - C.shelfA } };
}
