// Boulders on a generated level (Phase 18.5b): on an island about boulders
// (island-moves.js), one boulder to push (boulders.js), where the plan has a
// place for it.
//   A step (boulderUp): a rock face about two metres tall, more than any jump,
//   with a groove on the flat hilltop at its foot. You push the boulder along
//   it to the foot of the face, hop onto it and on up. The plans lay a face
//   that tall for it: the crown on a hilltop (crownStep: Twin peaks, Cove,
//   Islets, the Gorge's far side) or one terrace's wall (Terraces, Falls).
//   A bridge (boulderOver, from cross in coast-links.js): over water from a
//   stone quay on each shore, with deep water between them too wide to jump
//   (BRIDGE: 5.6 m, and the far quay higher than the near). The groove runs
//   along the near quay's deck to its end; pushed off it, the boulder goes down
//   into the water and sits level with the deck for good, a stepping stone.
//   A bridge between two hilltops, over dry land, is coast-tor.js's.
// Each is held to boulders.js's own rules as it is laid (validateBoulders, with
// the real controller: no way up or over without it, two easy hops with it),
// so a spot that fails is passed over for the next. Its groove is kept clear
// of the walks laid before it and of everything after (solids, keepOut).
// Pure data (no three.js).
import { clamp, lerp } from '../../util.js';
import { ASHORE } from '../../config.js';
import { rectPiece, piecesColliders, polysOverlap, toWorld } from '../stairs.js';
import { validateBoulders, boulderPiece, grooveOf, grooveAt } from '../boulders.js';
import { nearPiece, NoRoom } from './coast.js';

const D = ASHORE.design, R = ASHORE.radius;
// A step: how tall its wall is (inside design.stepWall), the boulder's radius (a block of ice's) and height, and how
// far its seat stands off the face. Its grooves, tried in turn: `L` an L, along the face and then square into it
// ([square, along] m), `I` straight out from the face (m).
export const STEP = { wall: [1.85, 2.05], r: 0.8, ice: 0.75, top: 1, off: 0.2,
  grooves: [{ L: [2, 3.2] }, { I: 3.6 }, { L: [1.6, 2.6] }, { I: 2.8 }, { I: 2.2 }] };
// A bridge: the boulder (radius, height), the hop onto it and off it (each side of it), the near quay's deck
// height, how much higher the far one is, the quays' half-width, the groove along the deck (shortest, longest),
// how far either quay may reach over the water, how far onto the land the near one comes (from where the land is
// nearly as high as its deck), and the far one (from the water's edge), and where you step down off its end (m
// past it: a hop near home's at most).
export const BRIDGE = { r: 1, top: 1, hop: 1.8, deck: 0.9, up: 0.4, hz: 2.1, groove: [2.6, 5], over: 10, land: 0.6, edge: 0.3, down: 0.8 };
// The bearings tried round a face from the one nearest where you stand (rad).
const TURNS = [0, 0.2, -0.2, 0.4, -0.4, 0.65, -0.65, 0.9, -0.9, 1.2, -1.2, 1.5, -1.5];

/** What a boulder is made of on this island: basalt on a volcano, a block of ice in the cold (a step only), stone elsewhere. */
export const kindFor = (C, bridge) => (C.biome === 'volcanic' ? 'basalt' : C.look.snow && !bridge ? 'ice' : 'stone');

/** Is boulder b, on level-so-far C, within boulders.js's rules (with `extra` colliders besides the level's)? */
export function fair(C, b, extra = []) {
  const { T, B } = C;
  return !validateBoulders({ colliders: [...B.colliders, ...extra], boulders: [b], groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE).errors.length;
}

/** Points every `step` m along boulder b's groove: [{ x, z }]. */
function along(b, step = 0.5) {
  const G = grooveOf(b), out = [];
  for (let s = 0; s <= G.len + 1e-6; s += step) out.push(grooveAt(G, s, {}));
  out.push(grooveAt(G, G.len, {}));
  return out;
}

/** Rectangular piece d's footprint grown by `pad` all round. */
export const grown = (d, pad) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [x, z] = toWorld(i * (d.hx + pad), j * (d.hz + pad), d.rot); return [d.cx + x, d.cz + z]; });

/** A boulder laid: the route over it (to `stand`, pushing; onto its seat; to what it serves, `to`), a coin over its seat, its groove kept clear. */
export function put(C, b, stand, to, kind) {
  const { B } = C, { route, modules, keepOut, coinAt } = B, seat = boulderPiece(b);
  route.push({ ...stand, edge: 'push', boulder: b.id });
  route.push({ type: 'piece', piece: seat, x: seat.cx, z: seat.cz, y: seat.top, edge: 'jump', boulder: b.id });
  route.push({ ...to, edge: 'jump', boulder: b.id });
  // (a coin where its top will be shows where it goes)
  coinAt(seat.cx, seat.top + 0.3, seat.cz, 2);
  for (const p of along(b, 1)) { keepOut.push([p.x, p.z, b.r + 1.2]); C.solids.push([p.x, p.z, b.r + 0.35]); }
  C.boulders.push(b);
  modules.push({ type: 'boulder', kind });
}

/**
 * Up hill `h`'s face from the hilltop it stands on, where you are, by a
 * boulder: the face must be about two metres tall (STEP.wall) and the top it
 * stands on flat (a hill laid with no crown). Tries the face round from the
 * side you come from, and each groove in STEP at each bearing; false where
 * none fits (or on the bearings in `avoid`, nor across the way in `keep`).
 * Laid, you stand on hill h's top past its edge.
 */
export function boulderUp(C, h, { keep = null, avoid = [] } = {}) {
  const { T, B } = C, H = T.hills[h], on = H.on, P = T.hills[on], W = T.W;
  if (!P) return false;
  const kind = kindFor(C, false), r = kind === 'ice' ? STEP.ice : STEP.r, reach = r + R + 0.05;
  const edgeAt = (b) => ({ x: H.x + Math.cos(b) * H.Rf(b), z: H.z + Math.sin(b) * H.Rf(b) });
  const a0 = Math.atan2(C.pos.z - H.z, C.pos.x - H.x);
  // the walks already on this hilltop (a groove keeps clear of them), and where you stand
  const walked = B.walks.filter((w, i) => C.surfaces[i] === on).flat();
  for (const turn of TURNS) {
    const a = a0 + turn, p0 = edgeAt(a - 0.06), p1 = edgeAt(a + 0.06), tl = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (avoid.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.6)) continue; // (not under a waterfall)
    // outwards, square to the face there
    const nx = (p1.z - p0.z) / tl, nz = -(p1.x - p0.x) / tl;
    if (nx * Math.cos(a) + nz * Math.sin(a) < 0.9) continue;
    const F = edgeAt(a), S = { x: F.x + nx * (r + STEP.off), z: F.z + nz * (r + STEP.off) }, V = { x: F.x - nx * (W + 0.3), z: F.z - nz * (W + 0.3) };
    if (T.levelAt(S.x, S.z) !== on || T.levelAt(V.x, V.z) !== h) continue;
    const y = T.groundAt(S.x, S.z), vy = T.groundAt(V.x, V.z), wall = vy - y;
    if (!(wall >= D.stepWall[0] + 0.02 && wall <= D.stepWall[1] - 0.02)) continue;
    for (const g of STEP.grooves) {
      if (g.L && kind === 'ice') continue; // (a block of ice slides: one straight line)
      for (const side of g.L ? [C.dir, -C.dir] : [0]) {
        const sq = g.L ? g.L[0] : g.I, bend = { x: S.x + nx * sq, z: S.z + nz * sq };
        const track = g.L ? [{ x: bend.x - nz * side * g.L[1], z: bend.z + nx * side * g.L[1] }, bend, S] : [bend, S];
        const b = { id: 'b' + C.boulders.length, kind, track: track.map((p) => [p.x, p.z]), y, r, top: STEP.top, at: 0, serves: { x: V.x, y: vy, z: V.z } };
        b.seat = grooveOf(b).len;
        // (behind its start, where you push it from)
        const u = { x: track[1].x - track[0].x, z: track[1].z - track[0].z }, ul = Math.hypot(u.x, u.z);
        const behind = { x: track[0].x - (u.x / ul) * (reach + 0.35), z: track[0].z - (u.z / ul) * (reach + 0.35) };
        // cheap first: on the flat of this hilltop, well in from its edge, clear of what is laid and of the walks
        const pts = [...along(b, 0.4), behind];
        if (!pts.every((p, i) => {
          const rad = i === pts.length - 1 ? R + 0.15 : r;
          if (T.levelAt(p.x, p.z) !== on || T.within(P, p.x, p.z) < rad + 0.6 || Math.abs(T.groundAt(p.x, p.z) - y) > 0.05) return false;
          if (B.pieces.some((q) => nearPiece(q, p.x, p.z, rad + 0.5)) || C.solids.some(([x, z, sr]) => Math.hypot(x - p.x, z - p.z) < sr + rad)) return false;
          if (keep && keep.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < rad + 0.9)) return false;
          return !walked.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < rad + 0.7) && Math.hypot(C.pos.x - p.x, C.pos.z - p.z) > rad + 0.6;
        })) continue;
        // a way to behind it, round its groove; then the rules, with the real controller
        const n0 = C.solids.length;
        for (const p of along(b, 0.7)) C.solids.push([p.x, p.z, r + 0.35]);
        // (and the walk there laid round it too)
        if (!T.path(C.pos, behind, { on, blocked: C.blocked }) || !fair(C, b)) { C.solids.length = n0; continue; }
        C.walkTo(behind);
        C.solids.length = n0;
        const stand = { type: 'ground', x: S.x + nx * (r + R + 0.15), z: S.z + nz * (r + R + 0.15), y };
        put(C, b, stand, { type: 'ground', x: V.x, z: V.z, y: vy }, 'step');
        for (const f of [0.35, 0.65]) { const q = edgeAt(a + (f - 0.5) * 0.5); B.coinAt(lerp(V.x, q.x - nx * (W + 1.6), f), vy, lerp(V.z, q.z - nz * (W + 1.6), f), 1); }
        const inner = { x: F.x - nx * (W + 1.1), z: F.z - nz * (W + 1.1) };
        C.pos = T.levelAt(inner.x, inner.z) === h ? inner : V;
        C.on = h;
        return true;
      }
    }
  }
  return false;
}

/**
 * A crown on top of hill `h` about two metres high, climbed by a boulder
 * pushed to its foot (boulderUp): the island's crown on one about boulders.
 * Hill h's top should be flat (laid with no crown). Returns the crown's
 * number, or -1 where it has no room (then nothing is laid).
 */
export function crownStep(C, h) {
  const { T, B } = C, P = T.hills[h];
  if (P.Rmin < 8.6) return -1;
  const n0 = T.hills.length, c0 = B.colliders.length;
  const top = C.addHill({ x: P.x, z: P.z }, Math.max(3.2, P.Rmin - T.W - 5.6), lerp(STEP.wall[0], STEP.wall[1], C.rng()), { on: h, room: 4.8, least: 3, wobble: 0.05 });
  if (top < 0) return -1;
  if (boulderUp(C, top)) return top;
  T.hills.length = n0;
  B.colliders.splice(c0);
  return -1;
}

/**
 * The island's crown on hill `h` (18.5c): where the island may lay a boulder
 * now (C.has) and has none yet, a step a boulder is pushed to (crownStep; hill
 * h's top laid flat); otherwise, and where the boulder is not the island's own
 * move and the step has no room, a hill climbed by a staircase (C.crown, with
 * `rise` and `opts`). An island whose own move is the boulder must have the
 * step: NoRoom where it has no room. Returns the crown's number, or -1 (C.crown's).
 */
export function crownOrStep(C, h, rise, opts = {}) {
  if (C.has('boulder') && !C.boulders.length) {
    const top = crownStep(C, h);
    if (top >= 0) return top;
    if (C.own('boulder')) throw new NoRoom('no room for the boulder at the crown');
  }
  return C.crown(h, rise, opts);
}

/**
 * Over the water on the line from `po` (on your shore, about 2 m from the
 * water) to `pi` (the far one's) by a boulder bridge between two stone quays:
 * false where the deep water there is too narrow for one, or too wide, or
 * anything else doesn't fit. `dry`: only say whether it fits. Laid, you stand
 * on the far shore behind its quay.
 */
export function boulderOver(C, po, pi, { dry = false } = {}) {
  const { T, B } = C, { addPieces, groundNode, coinAt, keepOut, route } = B, K = BRIDGE;
  const L = Math.hypot(pi.x - po.x, pi.z - po.z), ux = (pi.x - po.x) / L, uz = (pi.z - po.z) / L, rot = -Math.atan2(uz, ux);
  const at = (s) => ({ x: po.x + ux * s, z: po.z + uz * s }), g = (s) => T.groundAt(po.x + ux * s, po.z + uz * s);
  // (and a quay's width either side of the line: nothing to stand on in the gap, the whole width of it)
  const wide = (s) => Math.max(...[-K.hz, 0, K.hz].map((o) => T.groundAt(po.x + ux * s - uz * o, po.z + uz * s + ux * o)));
  const gap = 2 * (K.hop + K.r), y0 = K.deck, y1 = K.deck + K.up;
  // the deep water on the way over, where nobody can stand: from q0 to q1, and nothing standing in it
  let q0 = 0, q1 = L;
  while (q0 < L && g(q0) > -Infinity) q0 += 0.1;
  while (q1 > q0 && g(q1) > -Infinity) q1 -= 0.1;
  if (q1 - q0 < gap + 0.2) return false;
  // the near quay's land end: where the land is nearly as high as its deck, and no higher under it from there on
  let a = q0;
  while (a > -6 && g(a) < y0 - 0.3) a -= 0.1;
  a -= K.land;
  while (a < q0 && !(g(a) < y0 - 0.05)) a += 0.1;
  // (the gap in the middle of the water, or as near it as leaves room for the groove on the near quay)
  const need = K.groove[0] + K.r + R + 0.9;
  const e0 = Math.max(q0 + 0.2, a + need, (q0 + q1 - gap) / 2), e1 = e0 + gap;
  if (e0 - q0 > K.over || q1 - e1 > K.over || e1 > q1 - 0.2) return false;
  for (let s = e0 + 0.1; s < e1 - 0.05; s += 0.2) if (wide(s) > -Infinity) return false;
  // the far quay ends at the water's edge, where you step down off it onto the shore (up the beach it would stand in the
  // way of what is laid round there: a stack's staircase, a gorge's)
  let f = q1;
  while (f < L + 6 && !(g(f) >= 0)) f += 0.1;
  f += K.edge;
  const off = at(f + K.down), foot = at(a - 0.5);
  if (!(g(f + K.down) >= 0) || !Number.isFinite(g(a - 0.5))) return false;
  // the groove along the near deck to its end, and the boulder's seat in the water beyond
  const Lg = clamp(e0 - a - (K.r + R + 0.9), K.groove[0], K.groove[1]), P0 = at(e0 - Lg), seatAt = at(e0 + K.hop + K.r), V = at(e1 + 0.6);
  const b = { id: 'b' + C.boulders.length, kind: kindFor(C, true), track: [[P0.x, P0.z], [seatAt.x, seatAt.z]], y: y0, r: K.r, top: K.top, at: 0, edge: Lg, seat: Lg + K.hop + K.r, serves: { x: V.x, y: y1, z: V.z } };
  const quay = (s0, s1, top) => { const m = at((s0 + s1) / 2); return rectPiece('block', m.x, m.z, top, (s1 - s0) / 2, K.hz, rot, { tag: 'stone', base: -2.4, route: 'main', style: 'quay', carved: true }); };
  const d0 = quay(a, e0, y0), d1 = quay(e1, f, y1);
  // (clear of every piece by half a metre, and of the rowboat, the trees and the rest of what a walk goes round)
  const clear = (d) => !B.pieces.some((q) => polysOverlap(grown(d, 0.5), q.foot)) && !C.solids.some(([x, z, sr]) => nearPiece(d, x, z, sr));
  if (!clear(d0) || !clear(d1) || !T.path(C.pos, foot, { on: C.on, blocked: C.blocked })) return false;
  if (!fair(C, b, [...piecesColliders(d0), ...piecesColliders(d1)])) return false;
  if (dry) return true;
  // ---- it fits: lay it
  C.walkTo(foot);
  addPieces([d0, d1]);
  const behind = at(e0 - Lg - (K.r + R + 0.35)), lip = at(e0 - 0.8);
  route.push({ type: 'piece', piece: d0, x: behind.x, z: behind.z, y: y0, edge: 'walk' });
  put(C, b, { type: 'piece', piece: d0, x: lip.x, z: lip.z, y: y0 }, { type: 'piece', piece: d1, x: V.x, z: V.z, y: y1 }, 'bridge');
  for (const s of [e1 + 1.6, e1 + 2.6]) if (s < f - 0.4) { const p = at(s); coinAt(p.x, y1, p.z, 1); }
  route.push(groundNode(off.x, off.z, 'jump'));
  keepOut.push([(po.x + pi.x) / 2, (po.z + pi.z) / 2, L / 2 + 2.5]);
  C.pos = off;
  C.on = -1;
  return true;
}
