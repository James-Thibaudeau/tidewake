// The drowned court (Phase 23.7): the half of the Sunken Temple that went
// under, laid out by hand, the same every time. Journal V's "every room, every
// carving, every coin" is about this place. In plan (the anchor line at 0, 0;
// z runs in from the sea, x to the right of somebody walking in):
//
//   the avenue    two rows of statues with weed for beards, up to the gate
//   the court     a walled square, a great column fallen across it to hop over,
//                 an air bell in the middle and the tallest statue looking down
//   the chapel    off the court to the left, away from the way: up two steps to
//                 an altar, and on it the chest with the carved fish
//   the hall      off the court to the right: carved fish in rows down both
//                 walls. A bell, and at its end a column of bubbles up onto
//                 the end wall. A door in its side is the way back in for
//                 whoever falls off what comes next
//   the capitals  the tops of three columns still standing, to hop between, a
//                 current blowing across the first two
//   the throne    a high terrace nobody can climb to from the sand: a seated
//                 statue, a bell, and the best chest under the sea. Step off
//                 it anywhere and the anchor line is straight back over the sand
//
// What you stand on is `pieces`, as at every site; what only stands there is
// level.court (walls, columns, statues, beams, the seated one), each with its
// collider marked `made`, which court-art.js draws and dive-art.js leaves alone.
// Pure data (no three.js), so tools/check.mjs lays it out and walks it in Node.
import { obox, cyl } from './shapes.js';
import { rectPiece, discPiece, resetPieceIds, gustOver, VENT } from './stairs.js';
import { DIVE } from '../config.js';
import { COURT } from '../dive-text.js';
import { startSite, seaFloor, gearOf, toFloor, hangBells, vaultBy } from './dive-bits.js';

/** The court's sizes (m): heights are over the sand. */
export const PLAN = {
  wall: 4.2, thick: 0.8, gate: 2.0,
  court: { x: 13, z0: 19.6, z1: 38 },
  hall: { x0: 13.8, x1: 31, z: 30, half: 2.6, wall: 4.6 },
  chapel: { x: -22, z: 28.5, half: 2.3, wall: 3.6 },
  walk: 4.5,            // the end wall's top, and about where the capitals stand
  throne: { x: 33, z: 13, hx: 4.5, hz: 2.6, top: 3.4 },
};

/** Lay out the drowned court for site `s` (dive-rules.js). */
export function layoutCourt(s) {
  resetPieceIds();
  const T = seaFloor(s), G = gearOf(s.tier), B = startSite(T), F = T.y0 + 0.15;
  const C = { s, T, B, G, x: 0, z: 0 };
  const K = PLAN, court = { floor: F, walls: [], columns: [], statues: [], beams: [], seat: null };
  const made = (c) => { c.made = true; B.colliders.push(c); return c; };
  // a wall from (x0, z0) to (x1, z1), `top` m high; `fish`: the sides carved with rows of them ('x+', 'x-', 'z+', 'z-')
  const wall = (x0, z0, x1, z1, top, fish = '', ruin = 0) => {
    made(obox((x0 + x1) / 2, F + (top - 0.8) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (top + 0.8) / 2, (z1 - z0) / 2, 0, 'stone'));
    court.walls.push({ x0, z0, x1, z1, top, fish, ruin });
  };
  const column = (x, z, top, broken = false) => { made(cyl(x, z, 0.75, F - 0.8, F + top, 'stone')); court.columns.push({ x, z, r: 0.7, top, broken }); };
  const statue = (x, z, a, k = 1, broken = false) => { made(cyl(x, z, 0.72 * k, F - 0.8, F + (broken ? 1.3 : 3.4) * k, 'stone')); court.statues.push({ x, z, a, k, broken }); };
  const slab = (kind, x, z, top, hx, hz, look, extra = {}) => rectPiece(kind, x, z, F + top, hx, hz, extra.rot || 0, { tag: 'stone', base: F, route: 'main', look, ...extra });

  // ---- the avenue, the statues looking across it at you
  for (const [i, z] of [5, 10, 15].entries()) for (const side of [-1, 1]) statue(side * 3.4, z, -side * Math.PI / 2, 1, i === 1 && side > 0);
  // ---- the court
  const Q = K.court, t = K.thick, g = K.gate;
  wall(-Q.x - t, Q.z0 - t, -7, Q.z0, 2.6, '', 0.9);
  wall(-7, Q.z0 - t, -g, Q.z0, K.wall, 'z-');
  wall(g, Q.z0 - t, Q.x + t, Q.z0, K.wall, 'z-', 0.3);
  wall(-Q.x - t, Q.z0, -Q.x, 26.9, 3.2, 'x+', 0.6);
  wall(-Q.x - t, 30.1, -Q.x, Q.z1, K.wall, 'x+', 0.3);
  wall(Q.x, Q.z0, Q.x + t, 28.4, K.wall, 'x-');
  wall(Q.x, 31.6, Q.x + t, Q.z1, K.wall, 'x-', 0.3);
  wall(-Q.x - t, Q.z1, Q.x + t, Q.z1 + t, 3.8, 'z-', 0.8);
  const beam = (x0, z0, x1, z1, y0, y1) => { made(obox((x0 + x1) / 2, F + (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, 'stone')); court.beams.push({ x0, z0, x1, z1, y0, y1 }); };
  beam(-g - 0.8, Q.z0 - t - 0.1, g + 0.8, Q.z0 + 0.1, K.wall, K.wall + 0.8);
  for (const [x, z, top, broken] of [[-9.5, 21.8, 2.4, true], [10.4, 21.8, 4.6], [-9.5, 36, 4.6], [9.5, 36, 3.1, true], [-4.6, 36.2, 1.7, true], [4.6, 36.2, 4.6]]) column(x, z, top, !!broken);
  statue(0, 36, Math.PI, 1.35);
  // ---- the hall
  const H = K.hall, hz0 = H.z - H.half, hz1 = H.z + H.half;
  wall(H.x0, hz1, H.x1, hz1 + 0.6, H.wall, 'z-');
  wall(H.x0, hz0 - 0.6, 26.2, hz0, H.wall, 'z+');
  wall(28.4, hz0 - 0.6, H.x1, hz0, H.wall, 'z+');
  for (const x of [16.6, 20.4]) beam(x - 0.35, hz0 - 0.6, x + 0.35, hz1 + 0.6, H.wall, H.wall + 0.6);
  // ---- the chapel
  const P = K.chapel, pz0 = P.z - P.half, pz1 = P.z + P.half;
  wall(P.x, pz0 - 0.6, -Q.x - t, pz0, P.wall, 'z+', 0.3);
  wall(P.x, pz1, -Q.x - t, pz1 + 0.6, P.wall, 'z-');
  wall(P.x - 0.6, pz0 - 0.6, P.x, pz1 + 0.6, P.wall + 0.6, 'x+');

  // ---- what you stand on
  const fallen = slab('block', 1, 23.9, 1.35, 7, 0.8, 'column');
  const th = K.throne, endX = H.x1 + 2;
  const vent = discPiece('vent', H.x1 - 1, H.z, T.groundAt(H.x1 - 1, H.z) + VENT.rise, VENT.r, { tag: 'stone', base: F, route: 'main', look: 'temple' });
  // (its long side runs along z, the way on: the current's box is measured by a piece's hx)
  const end = slab('shelf', endX, H.z, K.walk, H.half, 2, 'temple', { rot: Math.PI / 2 });
  vent.lift = end.top - vent.top + DIVE.vent.over;
  // (a capital is a slab on its column: the shaft under it is made, like the rest)
  const cap = (z, top) => { made(cyl(endX, z, 0.72, F - 0.8, F + top - 0.5, 'stone')); return slab('ledge', endX, z, top, 0.95, 0.95, 'capital', { rot: Math.PI / 2 }); };
  const caps = [cap(24.95, 4.7), cap(21.5, 4.3), cap(18.3, 4.6)];
  const throne = slab('shelf', th.x, th.z, th.top, th.hx, th.hz, 'temple');
  const step = slab('block', -17.6, P.z, 1.0, 0.9, 1.3, 'temple', { route: 'chest' });
  const altar = slab('block', -20.2, P.z, 2.0, 1.3, 1.3, 'temple', { route: 'chest' });
  B.addPieces([fallen, vent, end, ...caps, throne, step, altar]);
  const vents = [{ id: vent.id, x: vent.cx, y: vent.top, z: vent.cz, r: VENT.mouth, lift: vent.lift }];
  // the seated one, on the terrace's back, and the wall behind it
  made(obox(th.x, F + 3.7, 9.0, 1.7, 4.5, 1.4, 0, 'stone'));
  court.seat = { x: th.x, z: 9.0, y: th.top, a: 0 };
  made(obox(th.x, F + (th.top - 0.8) / 2, 9.0, th.hx, (th.top + 0.8) / 2, 1.4, 0, 'stone'));
  court.walls.push({ x0: th.x - th.hx, z0: 7.6, x1: th.x + th.hx, z1: 10.4, top: th.top, fish: '', ruin: 0 });
  wall(th.x - th.hx, 6.8, th.x + th.hx, 7.6, 7.2, 'z+', 0.6);
  for (const side of [-1, 1]) column(th.x + side * 5.6, 14.2, side < 0 ? 6.4 : 5.0, side > 0);

  // ---- the way
  const R = B.route, on = (p, x, z, edge) => R.push({ ...B.pieceNode(p, edge), x, z });
  R.push(B.groundNode(0, 0, 'walk'));
  toFloor(C, 0, 9); toFloor(C, 0, 17); toFloor(C, 0, 21.9);
  on(fallen, 0, 23.9, 'jump');
  toFloor(C, 0, 26, 'drop');
  toFloor(C, 0, H.z);
  const mid = R.length - 1;
  toFloor(C, 10.6, H.z); toFloor(C, 24.6, H.z);
  const inHall = R.length - 1;
  toFloor(C, vent.cx - VENT.r - 0.9, H.z);
  R.push(B.pieceNode(vent, 'walk'));
  on(end, H.x1 + 0.9, H.z, 'launch');
  on(end, endX, H.z - H.half + 0.8, 'walk');
  R.push(B.pieceNode(caps[0], 'jump'), { ...B.pieceNode(caps[1], 'jump'), current: true }, B.pieceNode(caps[2], 'jump'));
  on(throne, th.x, 14.8, 'jump');
  on(throne, th.x + 3, 13.2, 'walk');
  const high = R.length - 1;
  on(throne, th.x, 11.7, 'walk');
  hangBells(C, [mid, inHall, high]);
  const gust = gustOver(end, caps[1], 'g0');
  gust.phase = 2;
  // the way to the chapel, off the court
  const nodes = [{ ...R[mid] }, B.groundNode(-9.5, P.z), B.groundNode(-15.6, P.z), B.pieceNode(step), B.pieceNode(altar)];
  B.branches.push({ name: 'chest', from: mid, nodes });
  B.chests.push({ id: 'chest', x: altar.cx - 0.3, y: altar.top, z: P.z, yaw: Math.PI / 2, cosmetic: 'neck:carvedfish', text: COURT.chest });
  B.chestAt = { x: th.x, y: throne.top, z: 11.7 };

  // ---- the coins: in the rooms, by the carvings
  const sand = (x, z, n) => B.coinAt(x, T.groundAt(x, z), z, n);
  for (const z of [3.5, 7.5, 12.5]) for (const side of [-1, 1]) sand(side * 1.9, z, 1);
  for (const x of [-4, 4, 7]) B.coinAt(x, fallen.top, 23.9, 2);
  for (const [x, z] of [[-11.5, 21.2], [-11.5, 36.4], [11.6, 36.4], [11.6, 23.6], [-2, 34], [2, 34], [-6.5, 33]]) sand(x, z, 2);
  for (const x of [16, 18.5, 21]) for (const side of [-1, 1]) sand(x, H.z + side * 1.7, 2);
  for (const side of [-1, 1]) sand(-19.4, P.z + side * 1.8, 2);
  B.coinAt(step.cx, step.top, step.cz, 3);
  for (const c of caps) B.coinAt(c.cx, c.top, c.cz, 3);
  for (const [x, z] of [[-3.6, 11.4], [-3.6, 14.6], [-2, 11.2], [2, 11.2]]) B.coinAt(th.x + x, throne.top, z, 5);
  B.coins.forEach((c, i) => { c.id = 'c' + i; });
  B.modules.push(...['avenue', 'court', 'chapel', 'hall', 'column', 'capitals', 'throne'].map((type) => ({ type })));

  const y = T.groundAt(0, 0);
  return {
    site: s, kind: s.kind, tier: s.tier, depth: s.depth, T, groundAt: T.groundAt, groundTag: T.groundTag, waterY: -Infinity,
    colliders: B.colliders, pieces: B.pieces, route: R, branches: B.branches, coins: B.coins, chests: B.chests,
    chest: { id: 'treasure', ...B.chestAt, yaw: 0 }, bells: C.bells, checkpoints: C.bells,
    ladders: [], vents, gusts: [gust], crumbles: [], cracks: T.cracks, floes: [], hull: [], berg: null,
    modules: B.modules, keepOut: B.keepOut, line: { x: 0, y, z: 0 }, spawn: { x: 0, y, z: 0, yaw: 0 }, exit: { x: 0, y, z: 0, r: 1.2 },
    vault: vaultBy(C), hose: { reach: G.reach, depth: G.depth }, bounds: { r: G.reach }, court,
  };
}
