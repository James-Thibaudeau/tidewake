// A notch between two hilltops crossed on foot (18.5's last move for a Spine):
// down a ladder on the first hill's rock face, over the floor of the notch
// and up a ladder on the second's. The floor is a low saddle of rock that
// joins the two hills (addSaddle, coast-ground.js), and not the plain they
// stand on: its open sides are higher than any jump, so nobody walks round
// the first hill and in at the bottom, while from the floor it is a short
// drop to the plain on either side, and back round to the first ladder.
// `notchSites` says which of a row of hills have a notch between them that
// takes one, the best first; `openNotches` puts the saddles in (before anything
// is laid, so every walk goes round them) and `crossNotch` lays the way over.
// Pure data (no three.js).
import { clamp, TAU } from '../../util.js';
import { ASHORE } from '../../config.js';
import { GROUND } from './coast-ground.js';
import { NoRoom } from './coast.js';
import { bearing, ladderUp } from './coast-links.js';

const D = ASHORE.design;
// gap: how wide a notch may be between the feet of its two faces (m); half: how far its floor runs to either side of
// the way over; wall: how far the floor stands above the plain (a held jump's 1.56 m, and the explorer's radius more: with
// their feet that near its edge they'd scrape up over it);
// aside: how far to one side of the way each ladder stands, so that they don't face each other; clear: how far its
// open sides keep from the shore, another hill and the landing
export const NOTCH = { gap: [3.2, 13], best: [5, 9], half: 4, wall: 2.05, aside: 1.2, clear: { shore: GROUND.shore + 2, hill: 1.5, landing: 4 } };

/**
 * A saddle between hills `a` and `b`, if there is room for one there and its
 * floor is a ladder's height below both tops: its hill number, or -1 (and
 * then nothing is left of it). Its unseen walls are up to openNotches.
 */
function saddle(C, a, b) {
  const { T } = C, A = T.hills[a], Z = T.hills[b], n0 = T.hills.length, N = NOTCH.clear;
  const S = T.addSaddle(a, b, 0, NOTCH.half), H = T.hills[S], drop = () => { T.hills.length = n0; return -1; };
  const t = bearing(C, a, b), gap = Math.hypot(Z.x - A.x, Z.z - A.z) - A.Rf(t) - Z.Rf(t + Math.PI);
  if (gap < NOTCH.gap[0] || gap > NOTCH.gap[1]) return drop();
  let high = -Infinity;
  for (let i = 0; i < 96; i++) {
    const q = (i / 96) * TAU, r = H.Rf(q) + 0.3, x = H.x + Math.cos(q) * r, z = H.z + Math.sin(q) * r;
    if (T.within(A, x, z) > -T.W || T.within(Z, x, z) > -T.W) continue; // (run in under one of the two)
    // (an open side: along the way over, not round an end of it)
    if (Math.abs(Math.sin(q - t)) * r < NOTCH.half * 0.6) return drop();
    if (T.d(x, z) < N.shore || T.hills.some((K, k) => k !== a && k !== b && k !== S && T.within(K, x, z) > -T.W - N.hill)) return drop();
    if (Math.hypot(C.spawn.x - x, C.spawn.z - z) < N.landing || Math.hypot(C.rowboat.x - x, C.rowboat.z - z) < N.landing) return drop();
    high = Math.max(high, T.base(x, z));
  }
  H.top = high + NOTCH.wall;
  const down = A.top - H.top, up = Z.top - H.top, tallest = Math.min(D.ladder - 0.3, D.safeDrop);
  return Math.min(down, up) < D.ladderMin + 0.1 || Math.max(down, up) > tallest ? drop() : S;
}

/**
 * The notches along a row of hills `row` (their numbers, in the order you
 * cross them) that a saddle fits, the best first: deep, and wide enough to
 * see across. [{ i (from row[i - 1] to row[i]), gap, deep }].
 */
export function notchSites(C, row) {
  const { T } = C, out = [];
  for (let i = 1; i < row.length; i++) {
    const S = saddle(C, row[i - 1], row[i]);
    if (S < 0) continue;
    const A = T.hills[row[i - 1]], Z = T.hills[row[i]], t = bearing(C, row[i - 1], row[i]), gap = Math.hypot(Z.x - A.x, Z.z - A.z) - A.Rf(t) - Z.Rf(t + Math.PI);
    out.push({ i, gap, deep: A.top - T.hills[S].top });
    T.hills.length = S;
  }
  const worth = (s) => s.deep - Math.abs(clamp(s.gap, ...NOTCH.best) - s.gap);
  return out.sort((p, q) => worth(q) - worth(p) || p.i - q.i);
}

/**
 * Saddles in the notches `sites` (notchSites) along the row of hills `row`:
 * a Map of each one's `i` to its hill number. The plain on both sides of
 * every one must still lead back to the rowboat, so that nobody who drops
 * off a floor is shut in between the rock and the sea.
 */
export function openNotches(C, row, sites) {
  const { T, B } = C, out = new Map();
  for (const { i } of sites) {
    const S = saddle(C, row[i - 1], row[i]);
    if (S < 0) throw new NoRoom('no room for a notch');
    out.set(i, S);
  }
  for (const [i, S] of out) {
    const H = T.hills[S], t = bearing(C, row[i - 1], row[i]);
    for (const q of [t + Math.PI / 2, t - Math.PI / 2]) {
      const at = (r) => ({ x: H.x + Math.cos(q) * r, z: H.z + Math.sin(q) * r });
      let r = H.Rf(q) + 0.8;
      while (r < H.Rf(q) + 3 && !T.walkable(at(r).x, at(r).z)) r += 0.2;
      if (!T.path(at(r), C.spawn, { blocked: C.blocked })) throw new NoRoom('a side of the notch is cut off');
    }
    B.colliders.push(...T.hillWalls(H));
  }
  return out;
}

/** From the hilltop you are on, down into the notch whose floor is saddle `S` by a ladder, across it, and up another to the top of hill `h`. */
export function crossNotch(C, h, S) {
  const { T, B } = C, H = T.hills[S], a = C.on, t = bearing(C, a, h), off = (K, q) => (C.dir * NOTCH.aside) / K.Rf(q);
  ladderUp(C, a, { at: t + off(T.hills[a], t), down: true, floor: S });
  B.coinAt(H.x, H.top, H.z, 2);
  ladderUp(C, h, { at: t + Math.PI + off(T.hills[h], t + Math.PI), floor: S });
  B.modules.push({ type: 'notch' });
}
