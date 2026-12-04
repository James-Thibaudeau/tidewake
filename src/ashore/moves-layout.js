// The test level: every move of Phase 17 in a row, on a flat round island
// nothing in the game leads to (tidewake.debug.moves() lands you on it, and
// tools/check.mjs walks it). So far it has the ladders (17.1): a wooden one
// up a block and an iron one down its far side; a tower climbed by two with
// a ledge to rest on between them, and a perch behind the second to kick off
// backwards onto; a pair side by side down the tower's far side, and a rope
// ladder from the ledge below them to the ground. East of that are the
// boulders (17.2): a stone rolled round a bend to the foot of a shelf, a step;
// a millstone pushed off the bank of a pond, a stepping stone out to its
// islet; a block of basalt pushed into a channel of lava, the same; and a
// block of ice that slides down its groove to the foot of a frosted shelf.
// West of all that are the vines (17.3). South of the ladders' row: one over
// a creek, then steps up to a platform and one across to the next, over a
// short drop. North of it: three in a row over a mere, caught one from the
// other. Each hangs from a timber frame that stands to one side of its swing.
//
// This file says where everything stands; moves.js draws it. Pure data (no
// three.js), so it runs in Node. Follows the level contract in shapes.js,
// plus `blocks` (what moves.js draws), `pieces` (what the test climber
// stands on: a boulder's seat is one, for when the boulder is there) and
// `route` (its way through: an `edge: 'ladder'` node is reached by the ladder
// it names, up or down; an `edge: 'push'` node by pushing the boulder it
// names to its seat; an `edge: 'vine'` node by swinging on the vine it names:
// onto the next vine, or to its far side), `channels` (the gaps cut in the
// ground: moves.js) and `timbers` (the frames the vines hang from: moves.js).
import { box, cyl } from './shapes.js';
import { ASHORE } from '../config.js';
import { ladderGrip, ladderTop } from './ladders.js';
import { boulderPiece } from './boulders.js';
import { vineFeet } from './vines.js';

// G: the flat ground's height; flat: how far out it is flat; shore: where the beach meets the sea bed
export const MOVES = { G: 1.2, flat: 34, shore: 46, bed: -3 };
// The gaps cut in the flat ground, each with an islet in it: the pond (the sea comes into it), and the
// channel of lava (`y`: its surface). `bed` is the ground's height inside one.
export const CHANNELS = [
  { id: 'pond', kind: 'water', x0: 18, z0: -5.5, x1: 29, z1: 5.5, bed: MOVES.bed },
  { id: 'lava', kind: 'lava', x0: 8, z0: -14, x1: 17.4, z1: -8, bed: MOVES.G - 1.6, y: MOVES.G - 0.45 },
  // (the vines': a creek 6 m across, and a mere 13.4 m across with three over it)
  { id: 'creek', kind: 'water', x0: -24.5, z0: -13.5, x1: -18.5, z1: -8.5, bed: MOVES.bed },
  { id: 'mere', kind: 'water', x0: -23.4, z0: 8.5, x1: -10, z1: 13.5, bed: MOVES.bed },
];

/** The ground's height at (x, z): flat (but for the channels), then a beach down into the sea. */
export function movesGround(x, z) {
  const M = MOVES, r = Math.hypot(x, z);
  for (const c of CHANNELS) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return c.bed;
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

  // ---- the boulders (17.2)
  // a channel's banks are walls under the ground's edge: the ground is a field of heights, and would lift
  // whoever walked into a bank from below straight up onto it
  for (const c of CHANNELS) {
    const t = 0.6, y0 = c.bed - 0.5, y1 = G - 0.02;
    colliders.push(box(c.x0 - t, y0, c.z0 - t, c.x0, y1, c.z1 + t, 'grass'), box(c.x1, y0, c.z0 - t, c.x1 + t, y1, c.z1 + t, 'grass'));
    colliders.push(box(c.x0, y0, c.z0 - t, c.x1, y1, c.z0, 'grass'), box(c.x0, y0, c.z1, c.x1, y1, c.z1 + t, 'grass'));
  }
  const shelf = block('shelf', 11, 4, 15, 10, G + 2);                       // a wall 2 m tall: the stone is its step
  const islet = block('islet', 23.6, -1.5, 26.6, 1.5, G, MOVES.bed);        // in the pond, 5.6 m from the bank
  const rock = block('rock', 13.6, -12.2, 16, -9.8, G, G - 1.8);            // in the lava, the same
  const frost = block('frost', 19, 9, 23, 15, G + 2, 0, 'snow');            // the block of ice is its step
  rock.look = 'basalt';
  const boulders = [
    { id: 'b1', kind: 'stone', track: [[7.6, 2.4], [7.6, 7], [shelf.x0 - 0.78, 7]], y: G, r: 0.75, top: 1, at: 1, serves: { x: shelf.x0 + 0.8, y: shelf.top, z: 7 } },
    { id: 'b2', kind: 'stone', track: [[12.5, 0], [20.8, 0]], y: G, r: 1, top: 1, at: 1.4, edge: 5.5, serves: { x: islet.x0 + 0.6, y: G, z: 0 } },
    { id: 'b3', kind: 'basalt', track: [[4.4, -11], [10.8, -11]], y: G, r: 1, top: 1, at: 1, edge: 3.6, serves: { x: rock.x0 + 0.6, y: G, z: -11 } },
    { id: 'b4', kind: 'ice', track: [[11.5, 12], [frost.x0 - 0.78, 12]], y: G, r: 0.75, top: 1, at: 1, serves: { x: frost.x0 + 0.8, y: frost.top, z: 12 } },
  ];
  // (the seat is the groove's end)
  for (const b of boulders) b.seat = b.track.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - b.track[i][0], q[1] - b.track[i][1]), 0);
  const seats = Object.fromEntries(boulders.map((b) => [b.id, boulderPiece(b)]));
  pieces.push(...Object.values(seats));
  const lava = CHANNELS.find((c) => c.kind === 'lava');
  const pools = [{ x: (lava.x0 + lava.x1) / 2, z: (lava.z0 + lava.z1) / 2, r: Math.hypot(lava.x1 - lava.x0, lava.z1 - lava.z0) / 2 + 0.1, y: lava.y }];
  for (const x of [12.2, 13, 13.8]) coin(x, shelf.top, 7);

  // ---- the vines (17.3)
  const creek = CHANNELS.find((c) => c.id === 'creek'), mere = CHANNELS.find((c) => c.id === 'mere');
  const step1 = block('step1', -15.5, -12.5, -14, -9.5, G + 1), step2 = block('step2', -14, -12.5, -12.5, -9.5, G + 2);
  const deck = block('deck', -12.5, -12.5, -9.5, -9.5, G + 3);              // …and 5 m across from it, 3 m up:
  const far = block('far', -4.5, -12.5, -1.5, -9.5, G + 3);
  const timbers = [], vines = [];
  /**
   * A vine over a gap from x = a to x = b at height `y`, in the plane z: hung so your feet clear the banks by
   * 0.2 m at the bottom of the swing, from a frame that stands `off` m to one side (the camera takes the other). `xs`: where along x (one
   * for each vine); `dir`: +1 swinging east, -1 west.
   */
  const hang = (ids, xs, a, b, y, z, grip, dir, off) => {
    const top = y + 0.2 + ASHORE.vine.hang + grip, t = 0.15, zf = z + off;
    for (const x of [a - 0.7, b + 0.7]) {
      const g = movesGround(x, zf);
      timbers.push({ x0: x - t, y0: g, z0: zf - t, x1: x + t, y1: top + 0.3, z1: zf + t });
      colliders.push(box(x - t, g, zf - t, x + t, top + 0.3, zf + t, 'wood'));
    }
    timbers.push({ x0: a - 1, y0: top, z0: zf - t, x1: b + 1, y1: top + 0.3, z1: zf + t });
    ids.forEach((id, i) => {
      timbers.push({ x0: xs[i] - 0.1, y0: top + 0.02, z0: Math.min(z, zf) - 0.2, x1: xs[i] + 0.1, y1: top + 0.22, z1: Math.max(z, zf) + 0.2 });
      vines.push({ id, x: xs[i], y: top, z, len: grip + 0.4, grip, dx: dir, dz: 0, sway: 0.03 + 0.01 * i, view: -dir * Math.sign(off) });
    });
    return ids.map((id) => vines.find((v) => v.id === id));
  };
  const [v1] = hang(['v1'], [-21.5], creek.x0, creek.x1, G, -11, 5, 1, 2.2);
  v1.from = { x: creek.x0 - 1, y: G, z: -11 }; v1.to = { x: creek.x1 + 1, y: G, z: -11 };
  const [v5] = hang(['v5'], [-7], deck.x1, far.x0, deck.top, -11, 3.5, 1, 2.2);
  v5.from = { x: deck.x1 - 1, y: deck.top, z: -11 }; v5.to = { x: far.x0 + 1, y: far.top, z: -11 };
  const [v2, v3, v4] = hang(['v2', 'v3', 'v4'], [-13, -16.7, -20.4], mere.x0, mere.x1, G, 11, 4.5, -1, -2);
  v2.from = { x: mere.x1 + 1, y: G, z: 11 }; v2.next = 'v3'; v3.next = 'v4'; v4.to = { x: mere.x0 - 1, y: G, z: 11 };
  // coins along the swings: they show the way
  for (const a of [-0.35, 0, 0.35]) { const f = vineFeet(v1, a, ASHORE); coin(f.x, f.y + 0.2, f.z); }
  for (const v of [v2, v3, v4]) { const f = vineFeet(v, 0, ASHORE); coin(f.x, f.y + 0.2, f.z); }
  for (const x of [-3.6, -3, -2.4]) coin(x, far.top, -11);

  // ---- the climber's way through, in the order you meet them
  const foot = (l, piece) => ({ ...ladderGrip(l, 0, ASHORE), piece, walk: true });
  const head = (l, piece) => ({ ...l.top, piece, walk: true });
  const by = (n, l) => ({ ...n, edge: 'ladder', ladder: l.id });
  const swing = (n, v) => ({ ...n, edge: 'vine', vine: v.id });
  const route = [
    { x: -29, y: G, z: 0 },
    // the vines first: over the creek, up the steps and across to the far platform, round to the mere and over it
    { x: -27, y: G, z: -8, walk: true }, { ...v1.from, walk: true }, swing(v1.to, v1),
    { x: -16.6, y: G, z: -11, walk: true },
    { x: step1.cx, y: step1.top, z: -11, piece: step1 }, { x: step2.cx, y: step2.top, z: -11, piece: step2 }, { ...v5.from, piece: deck },
    swing({ ...v5.to, piece: far }, v5),
    { x: -0.3, y: G, z: -11, walk: true }, { x: 2, y: G, z: -6, walk: true }, { x: 2, y: G, z: 7, walk: true }, { x: -6, y: G, z: 11, walk: true },
    { ...v2.from, walk: true }, swing(vineFeet(v3, 0, ASHORE), v2), swing(vineFeet(v4, 0, ASHORE), v3), swing(v4.to, v4),
    { x: -25.5, y: G, z: 5, walk: true },
    foot(L.l1), by(head(L.l1, first), L.l1),
    head(L.l2, first), by(foot(L.l2), L.l2),
    foot(L.l3), by(head(L.l3, rest), L.l3),
    foot(L.l4, rest), by(head(L.l4, tower), L.l4),
    head(L.l5, tower), by(foot(L.l5, ledge), L.l5),
    head(L.l7, ledge), by(foot(L.l7), L.l7),
    { x: 5, y: G, z: 0, walk: true },
  ];
  // …then the boulders: each pushed to its seat, and used
  const on = (id) => ({ x: seats[id].cx, y: seats[id].top, z: seats[id].cz, piece: seats[id] });
  const push = (id, x, z) => ({ x, y: G, z, edge: 'push', boulder: id });
  route.push(
    { x: 7.6, y: G, z: 2, walk: true },
    push('b1', 9.1, 7), on('b1'), { ...boulders[0].serves, piece: shelf },
    { x: 12.2, y: shelf.top, z: 4.6, piece: shelf, walk: true }, { x: 12.2, y: G, z: 2.4, walk: true }, { x: 12.6, y: G, z: 0, walk: true },
    push('b2', 17.1, 0), on('b2'), { ...boulders[1].serves, piece: islet }, on('b2'), { x: 17.3, y: G, z: 0 },
    { x: 6, y: G, z: -6, walk: true }, { x: 4.2, y: G, z: -11, walk: true },
    push('b3', 7.1, -11), on('b3'), { ...boulders[2].serves, piece: rock }, on('b3'), { x: 7.3, y: G, z: -11 },
    { x: 6, y: G, z: -6, walk: true }, { x: 6, y: G, z: 1, walk: true }, { x: 9, y: G, z: 11.6, walk: true }, { x: 11.3, y: G, z: 12, walk: true },
    push('b4', 17.2, 12), on('b4'), { ...boulders[3].serves, piece: frost },
  );

  return {
    colliders, blocks, pieces, post, ladders, boulders, vines, timbers, pools, route, channels: CHANNELS,
    groundAt: movesGround,
    groundTag: (x, z) => (Math.hypot(x, z) > MOVES.flat - 3 ? 'sand' : 'grass'),
    waterY: 0,
    bounds: { r: MOVES.shore - 2 },
    spawn: { x: -29, y: G, z: 0, yaw: Math.PI / 2 },
    exit: { x: -32.5, y: G, z: 0, r: 1.8 },
    checkpoints: [{ id: 'm-v0', x: -26.8, y: G, z: -9.2 }, { id: 'm-v1', x: -17, y: G, z: -8 }, { id: 'm-v2', x: -7.6, y: G, z: 9.4 }, { id: 'm-l0', x: -11, y: G, z: -2.5 }, { id: 'm-l1', x: 3, y: G, z: -2.5 }, { id: 'm-b0', x: 16.5, y: G, z: -2.5 }, { id: 'm-b1', x: 3, y: G, z: -7 }, { id: 'm-b2', x: 9.5, y: G, z: 14 }],
    coins,
    caches: [
      { id: 'm-g0', x: tower.cx, y: tower.top, z: tower.cz, value: 25 },
      { id: 'm-g1', x: islet.x1 - 0.9, y: G, z: 0, value: 15 }, { id: 'm-g2', x: rock.x1 - 0.8, y: G, z: -11, value: 15 }, { id: 'm-g3', x: frost.cx + 0.6, y: frost.top, z: frost.cz, value: 15 },
      { id: 'm-g4', x: far.x1 - 0.7, y: far.top, z: far.cz + 0.8, value: 15 }, { id: 'm-g5', x: mere.x0 - 2.2, y: G, z: 11, value: 15 },
    ],
    chests: [],
    summit: { x: tower.cx, y: tower.top, z: tower.cz },
    vault: null,
  };
}
