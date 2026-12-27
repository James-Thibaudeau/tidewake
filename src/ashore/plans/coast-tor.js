// A boulder bridge from one hilltop to the next (18.5's last move for Twin
// peaks). The two hills stand far further apart than any boulder could bridge,
// so a small hill, a tor, stands in the neck between them, one boulder's gap
// from the first (torSite), and the tree tops go on from there to the second.
//   The gap is over dry land, five metres down, so there is something in it for
// the boulder to come to rest on: a broken stump of rock. The stump is no way
// over by itself: its top is a metre down from the first hill and two below the
// tor's, more than any jump. With the boulder on it, it is a hop across and a hop
// up (GAP; held to boulders.js's rules as it is laid).
//   Whoever misses falls no further than design.safeDrop onto the plain, which
// leads back to the rowboat and the first hill's staircase from every side of
// the gap and of the tor (torSite passes over an island where it doesn't).
//   What you stand on at each lip is a stone quay built out over the rock face
// (as at a bridge over water: coast-boulders.js), so the edge you see is the
// edge there is, and nothing nearer than the quays juts into the gap.
// Pure data (no three.js).
import { ASHORE } from '../../config.js';
import { rectPiece, discPiece, piecesColliders, polysOverlap } from '../stairs.js';
import { nearPiece, NoRoom } from './coast.js';
import { bearing } from './coast-links.js';
import { put, fair, grown, kindFor } from './coast-boulders.js';

const D = ASHORE.design, R = ASHORE.radius;
// The boulder (radius, height), the hop onto it and off it; how far down the stump's top is (`sink`: the boulder's height,
// so that it sits level with the near quay) and how much higher the far quay is than the near one: together more than any
// jump (a held jump's 1.56 m, and what the feet's round and a last step in the air add: 1.9). The quays: how far the decks
// stand above the hilltops (a step), how far they reach out past the rock faces, their half-width, how far the far one
// comes in; the groove on the near one. stump: its radius (the boulder's, and a little: it stands on all of it).
export const GAP = { r: 1, top: 1.1, hop: 1.8, sink: 1.1, up: 0.95, deck: 0.22, out: 0.3, hz: 2.1, back: 2.2, groove: 3.6, stump: 1.08 };
// The tor: how wide (tried in turn), the least it may be, how far its foot keeps from the shore (room to walk by on both
// sides) and from the rowboat and where you stand beside it, and the bearings tried from the first hill's, off the straight
// way to the second (rad); `rise`: the tallest the first hill may be above the plain for a fall from its quay to be a safe one.
export const TOR = { R: [6.2, 5.2], least: 3.8, room: 3.2, landing: 3, turns: [0, 0.06, -0.06, 0.12, -0.12, 0.2, -0.2, 0.3, -0.3], rise: 4.95 };
const WIDE = 2 * (GAP.hop + GAP.r); // m, from lip to lip

/**
 * A tor on the way from hill `a` to hill `b`, one boulder's gap from a's rock
 * face: its hill number, or -1 where there is no room for one (then nothing
 * is left of it). As near the straight way between them as the neck has room
 * for it (TOR.turns), and as wide (TOR.R). Put in before anything else is
 * laid, so that every walk on the low ground goes round it.
 */
export function torSite(C, a, b) {
  for (const R of TOR.R) for (const turn of TOR.turns) {
    const h = torAt(C, a, bearing(C, a, b) + turn, R);
    if (h < 0) continue;
    C.B.colliders.push(...C.T.hillWalls(C.T.hills[h]));
    // (and the walks on the low ground go round where the stump will stand)
    const t = bearing(C, a, h), s = C.T.hills[a].Rf(t) + GAP.out + GAP.hop + GAP.r;
    C.solids.push([C.T.hills[a].x + Math.cos(t) * s, C.T.hills[a].z + Math.sin(t) * s, GAP.stump + 0.9]);
    return h;
  }
  return -1;
}

/** A tor `R` m wide on bearing `t` from hill `a`'s middle, if it is a fair place for one: its hill number, or -1. */
function torAt(C, a, t, R) {
  const { T } = C, A = T.hills[a], ux = Math.cos(t), uz = Math.sin(t), n0 = T.hills.length;
  const at = (s, o = 0) => ({ x: A.x + ux * s - uz * o, z: A.z + uz * s + ux * o }), foot = A.Rf(t) + GAP.out + WIDE + GAP.out;
  const no = () => { T.hills.length = n0; return -1; };
  // (its face where the gap ends, whatever the dice make of its outline: moved along until it is)
  let h = -1, r = R;
  for (let i = 0; i < 4; i++) {
    T.hills.length = n0;
    const p = at(foot + r);
    h = T.addHill(p.x, p.z, R, A.top + GAP.up, { room: TOR.room, least: TOR.least, wobble: 0.05, crown: 0.1 });
    if (h < 0) return -1;
    r = T.hills[h].Rf(t + Math.PI);
  }
  const H = T.hills[h], mid = at(foot - GAP.out - WIDE / 2);
  if (Math.abs(Math.hypot(H.x - A.x, H.z - A.z) - r - foot) > 0.1) return no();
  if ([C.spawn, C.rowboat].some((p) => T.within(H, p.x, p.z) > -T.W - TOR.landing || Math.hypot(mid.x - p.x, mid.z - p.z) < TOR.landing + GAP.r)) return no();
  // no fall in the gap further than a safe one, and from both sides of it and of the tor a way back to the rowboat
  const deck = A.top + GAP.deck;
  for (let s = A.Rf(t) + 0.2; s < foot; s += 0.5) for (let o = -4; o <= 4; o += 1) { const p = at(s, o); if (!(deck - T.groundAt(p.x, p.z) <= D.safeDrop)) return no(); }
  for (const [s, o] of [[foot - GAP.out - WIDE / 2, 3], [foot - GAP.out - WIDE / 2, -3], [foot + r, H.Rf(t + Math.PI / 2) + 1.4], [foot + r, -H.Rf(t - Math.PI / 2) - 1.4], [foot + r + H.Rf(t) + 1.6, 0]]) {
    const p = at(s, o);
    if (!T.walkable(p.x, p.z) || !T.path(p, C.spawn, { blocked: C.blocked })) return no();
  }
  return h;
}

/** From the hilltop you are on over the gap to the tor `h` (torSite) by a boulder pushed off the edge: you stand on the tor behind its quay. */
export function boulderSpan(C, h) {
  const { T, B } = C, { addPieces, coinAt, keepOut, route, groundNode } = B, K = GAP, a = C.on, A = T.hills[a], H = T.hills[h];
  const t = bearing(C, a, h), ux = Math.cos(t), uz = Math.sin(t), at = (s) => ({ x: A.x + ux * s, z: A.z + uz * s });
  const y0 = A.top + K.deck, y1 = y0 + K.up, e0 = A.Rf(t) + K.out, e1 = e0 + WIDE, back = K.groove + K.r + R + 0.9, low = (s) => { const p = at(s); return T.base(p.x, p.z); };
  const quay = (s0, s1, top, base) => { const m = at((s0 + s1) / 2); return rectPiece('block', m.x, m.z, top, (s1 - s0) / 2, K.hz, -t, { tag: 'stone', base, route: 'main', style: 'quay', carved: true }); };
  const d0 = quay(e0 - back, e0, y0, low(e0)), d1 = quay(e1, e1 + K.out + K.back, y1, low(e1));
  const seat = at(e0 + K.hop + K.r), start = at(e0 - K.groove), V = at(e1 + 0.6), foot = at(e0 - back - 0.7), off = at(e1 + K.out + K.back + 0.7);
  const stump = discPiece('stack', seat.x, seat.z, y0 - K.sink, K.stump, { tag: 'stone', base: T.base(seat.x, seat.z), route: 'main', style: 'stump' });
  const b = { id: 'b' + C.boulders.length, kind: kindFor(C, true), track: [[start.x, start.z], [seat.x, seat.z]], y: y0, r: K.r, top: K.top, at: 0, edge: K.groove, seat: K.groove + K.hop + K.r, sink: K.sink, serves: { x: V.x, y: y1, z: V.z } };
  const list = [d0, stump, d1];
  if (T.levelAt(foot.x, foot.z) !== a || T.levelAt(off.x, off.z) !== h) throw new NoRoom('no room for the quays of a gap');
  if (list.some((d) => B.pieces.some((q) => polysOverlap(d.r ? d.foot : grown(d, 0.5), q.foot)) || C.solids.some(([x, z, sr]) => d !== stump && nearPiece(d, x, z, sr)))) throw new NoRoom('something stands where the boulder goes');
  if (!fair(C, b, list.flatMap(piecesColliders))) throw new NoRoom('the gap between the hilltops is not a fair one');
  C.walkTo(foot);
  addPieces(list);
  const behind = at(e0 - K.groove - (K.r + R + 0.35)), lip = at(e0 - 0.8);
  route.push({ type: 'piece', piece: d0, x: behind.x, z: behind.z, y: y0, edge: 'walk' });
  put(C, b, { type: 'piece', piece: d0, x: lip.x, z: lip.z, y: y0 }, { type: 'piece', piece: d1, x: V.x, z: V.z, y: y1 }, 'hilltops');
  { const p = at(e1 + 1.7); coinAt(p.x, y1, p.z, 1); }
  route.push(groundNode(off.x, off.z, 'walk'));
  { const p = at((e0 + e1) / 2); keepOut.push([p.x, p.z, WIDE / 2 + 2.5]); }
  C.pos = off;
  C.on = h;
}
