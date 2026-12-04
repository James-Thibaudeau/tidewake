// The test level: every move of Phase 17 in a row, on a flat round island
// nothing in the game leads to (tidewake.debug.moves() lands you on it, and
// tools/check.mjs walks it). So far it has the ladders (17.1): a wooden one
// up a block and an iron one down its far side; a tower climbed by two with
// a ledge to rest on between them, and a perch behind the second to kick off
// backwards onto; a pair side by side down the tower's far side, and a rope
// ladder from the ledge below them to the ground. Boulders (17.2) and vines
// (17.3) go on to the east of that, where there is room left for them.
//
// This file says where everything stands; moves.js draws it. Pure data (no
// three.js), so it runs in Node. Follows the level contract in shapes.js,
// plus `blocks` (what moves.js draws), `pieces` (what the test climber
// stands on) and `route` (its way through: an `edge: 'ladder'` node is
// reached by the ladder it names, up or down).
import { box, cyl } from './shapes.js';
import { ASHORE } from '../config.js';
import { ladderGrip, ladderTop } from './ladders.js';

// G: the flat ground's height; flat: how far out it is flat; shore: where the beach meets the sea bed
export const MOVES = { G: 1.2, flat: 34, shore: 46, bed: -3 };

/** The ground's height at (x, z): flat, then a beach down into the sea. */
export function movesGround(x, z) {
  const M = MOVES, r = Math.hypot(x, z);
  if (r > M.shore + 1) return -Infinity;
  return r <= M.flat ? M.G : Math.max(M.bed, M.G - ((r - M.flat) * (M.G - M.bed)) / (M.shore - M.flat));
}

/** Build the test level's layout. The same every time: nothing is random. */
export function buildMovesLayout() {
  const G = MOVES.G, W = -Math.PI / 2, E = Math.PI / 2; // (a ladder facing west, facing east)
  const blocks = [], pieces = [], colliders = [], coins = [];
  /** A block of stone you climb onto: a collider, something to draw, and a piece for the climber. */
  const block = (id, x0, z0, x1, z1, top, y0 = 0, tag = 'stone') => {
    const b = { id, kind: 'block', tag, x0, z0, x1, z1, y0, top, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, foot: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] };
    blocks.push(b); pieces.push(b);
    colliders.push(box(x0, y0, z0, x1, top, z1, tag));
    return b;
  };
  const coin = (x, y, z) => coins.push({ id: 'm-c' + coins.length, x, y, z, value: 1 });

  // ---- the ladders (17.1)
  const first = block('first', -20, -3, -14, 3, G + 4);            // one ladder up, one down
  const rest = block('rest', -8, -3, -6, 3, G + 5);                // the ledge between the tower's two
  const tower = block('tower', -6, -3, -2, 3, G + 11);
  const ledge = block('ledge', -2, -3, 0.5, 3, G + 3.5);           // under the pair, over the rope ladder
  // a perch 1.5 m behind the tower's ladder: kick off backwards and you land on it
  const perch = block('perch', -8.7, 0.5, -7.3, 1.9, G + 8, G + 7.7, 'wood');
  const post = { x: -8.45, z: 1.2, r: 0.14, y0: 0, y1: perch.y0 };
  colliders.push(cyl(post.x, post.z, post.r, post.y0, post.y1, 'wood'));
  const ladders = [
    { id: 'l1', x: first.x0, z: 0, y0: G, y1: first.top, rot: W, w: 0.6, kind: 'wood' },
    { id: 'l2', x: first.x1, z: 0, y0: G, y1: first.top, rot: E, w: 0.6, kind: 'iron' },
    { id: 'l3', x: rest.x0, z: -1.2, y0: G, y1: rest.top, rot: W, w: 0.6, kind: 'wood' },
    { id: 'l4', x: tower.x0, z: 1.2, y0: rest.top, y1: tower.top, rot: W, w: 0.6, kind: 'iron', frost: true },
    { id: 'l5', x: tower.x1, z: -0.8, y0: ledge.top, y1: tower.top, rot: E, w: 0.6, kind: 'wood' },
    { id: 'l6', x: tower.x1, z: 0.8, y0: ledge.top, y1: tower.top, rot: E, w: 0.6, kind: 'wood' },
    { id: 'l7', x: ledge.x1, z: 0, y0: G, y1: ledge.top, rot: E, w: 0.6, kind: 'rope' },
  ];
  for (const l of ladders) l.top = ladderTop(l);
  const L = Object.fromEntries(ladders.map((l) => [l.id, l]));
  for (const x of [-8.4, -8, -7.6]) coin(x, perch.top, 1.2);
  for (const y of [2, 3.2, 4.4]) coin(first.x0 - ASHORE.ladder.hold, G + y - 0.5, 0);

  // ---- the climber's way through, in the order you meet them
  const foot = (l, piece) => ({ ...ladderGrip(l, 0, ASHORE), piece, walk: true });
  const head = (l, piece) => ({ ...l.top, piece, walk: true });
  const by = (n, l) => ({ ...n, edge: 'ladder', ladder: l.id });
  const route = [
    { x: -29, y: G, z: 0 },
    foot(L.l1), by(head(L.l1, first), L.l1),
    head(L.l2, first), by(foot(L.l2), L.l2),
    foot(L.l3), by(head(L.l3, rest), L.l3),
    foot(L.l4, rest), by(head(L.l4, tower), L.l4),
    head(L.l5, tower), by(foot(L.l5, ledge), L.l5),
    head(L.l7, ledge), by(foot(L.l7), L.l7),
    { x: 5, y: G, z: 0, walk: true },
  ];

  return {
    colliders, blocks, pieces, post, ladders, route,
    groundAt: movesGround,
    groundTag: (x, z) => (Math.hypot(x, z) > MOVES.flat - 3 ? 'sand' : 'grass'),
    waterY: 0,
    bounds: { r: MOVES.shore - 2 },
    spawn: { x: -29, y: G, z: 0, yaw: Math.PI / 2 },
    exit: { x: -32.5, y: G, z: 0, r: 1.8 },
    checkpoints: [{ id: 'm-l0', x: -11, y: G, z: -2.5 }, { id: 'm-l1', x: 3, y: G, z: -2.5 }],
    coins,
    caches: [{ id: 'm-g0', x: tower.cx, y: tower.top, z: tower.cz, value: 25 }],
    chests: [],
    summit: { x: tower.cx, y: tower.top, z: tower.cz },
    vault: null,
  };
}
