// Vines on a generated level (Phase 18.5): on an island about vines
// (island-moves.js), a way over water (cross, coast-links.js) is a swing from
// a jetty on one shore to a jetty on the other, wherever the water is a width
// vines fit. One vine for a short gap, two or three in a chain for a longer
// one, hung from a timber frame: a post on each shore, a beam along the gap
// over the swing and an arm out to each vine, all to one side of the way (the
// camera takes the other). Each is held to vines.js's own rules
// (validateVines, stopping at the first error: of a hundred or so tried on a
// wide pool, all but one fail) as it is hung, with the real controller: the jetties give
// you an edge to jump from (a shelving beach gives none) and a deck as high
// to land on, and a miss comes down in the water. Water no vine fits keeps
// its stones. (Not between hilltops: pumped hard, letting go over a dry notch
// comes down further than a safe drop.)
// Pure data (no three.js).
import { ASHORE } from '../../config.js';
import { cyl, obox } from '../shapes.js';
import { rectPiece, piecesColliders } from '../stairs.js';
import { vineFeet, validateVines } from '../vines.js';

const V = ASHORE.vine;
// How many vines a gap takes, by its width (m from the edge you jump from to the one you land on), and the knots tried.
// A chain's first and last vines hang `inset` m in from the edges and the rest evenly between, `apart` m or so (the
// test level's mere: three 4.5 m apart, 3 m in, knots 6.5 m down).
const CHAINS = [{ n: 1, gap: [2.6, 7.6], grips: [5, 4.5, 5.5, 4, 6, 6.5] }, { n: 2, gap: [8, 12.5], grips: [6, 6.5, 5.5, 7, 5] }, { n: 3, gap: [11.5, 18.5], grips: [6.5, 6, 7, 7.5] }];
const CHAIN = { inset: [3, 2.6, 3.4], apart: [3.2, 5.4] };
// the jetties over water: how high their decks stand, how wide they are (half), how far over the water they may reach
const JETTY = { top: 0.9, hz: 1.0, over: [0.4, 3.5], land: 0.6 };
// the frame: how far to one side of the way it stands, how thick its timbers are (half), how far past each edge its posts stand
const FRAME = { off: 2.2, t: 0.13, past: 0.7 };

/** Where a straight line from `a` along (ux, uz) is `s` m on. */
const at = (a, ux, uz, s) => ({ x: a.x + ux * s, z: a.z + uz * s });

/**
 * Vines over a gap on the line from `a` along (ux, uz): you jump from the
 * edge `e0` m along (standing at height y0) and land past the edge `e1` m
 * along (at y1). `solid`: colliders besides the level's own (a jetty's). Tries
 * each chain that fits the gap, its knots and its frame on either side, and
 * returns the first that vines.js passes: { vines, timbers, colliders, from,
 * to } (new to the level), or null.
 */
function hang(C, a, ux, uz, e0, y0, e1, y1, solid = []) {
  const { T, B } = C, gap = e1 - e0;
  const from = { ...at(a, ux, uz, e0 - 0.6), y: y0 }, to = { ...at(a, ux, uz, e1 + 0.9), y: y1 };
  for (const ch of CHAINS) {
    if (gap < ch.gap[0] || gap > ch.gap[1]) continue;
    for (const side of [C.dir, -C.dir]) {
      const nx = -uz * side, nz = ux * side, off = FRAME.off;
      // the posts: past each edge, to one side, on ground (or standing in the water); on a hilltop well in from its
      // edge, and on the low ground clear of the rock faces, set further back from the gap where they must be
      const post = (s0, back) => {
        for (let k = 0; k <= 6; k++) {
          const p = at(a, ux, uz, s0 + back * k * 0.5), x = p.x + nx * off, z = p.z + nz * off, on = T.levelAt(x, z);
          if (C.blocked(x, z)) continue;
          if (on >= 0 ? T.within(T.hills[on], x, z) > 0.35 : !T.byFace(x, z, 0.5)) return { x, z };
        }
        return null;
      };
      const posts = [post(e0 - FRAME.past, -1), post(e1 + FRAME.past, 1)];
      if (!posts[0] || !posts[1]) continue;
      // where along the gap each vine hangs: one in the middle, a chain from `inset` in from each edge
      const spots = ch.n === 1 ? [[(e0 + e1) / 2]] : CHAIN.inset.map((q) => ({ q, apart: (gap - 2 * q) / (ch.n - 1) })).filter(({ apart }) => apart >= CHAIN.apart[0] && apart <= CHAIN.apart[1])
        .map(({ q, apart }) => Array.from({ length: ch.n }, (_, i) => e0 + q + apart * i));
      // (the feet at the bottom of the swing a little over the higher side; higher over a narrow gap, so as to be out of reach from the bank)
      for (const [grip, lift, s] of ch.grips.flatMap((g) => [0.2, 0.5, 0.8].flatMap((l) => spots.map((sp) => [g, l, sp])))) {
        const top = Math.max(y0, y1) + lift + V.hang + grip;
        const vines = s.map((si, i) => {
          const p = at(a, ux, uz, si);
          return { id: `v${C.vines.length + i}`, x: p.x, y: top, z: p.z, len: +(grip + 0.4).toFixed(2), grip, dx: ux, dz: uz, sway: 0.03 + 0.01 * i, view: -side };
        });
        vines.forEach((v, i) => { if (i < vines.length - 1) v.next = vines[i + 1].id; });
        vines[0].from = from;
        vines[vines.length - 1].to = to;
        // the frame's timbers ({ a, b } ends, t thick) and what you bump into
        const timbers = [], colliders = [];
        for (const p of posts) {
          // (into the ground it stands on, or down to the seabed)
          const g = T.groundAt(p.x, p.z), y = Number.isFinite(g) && g > 0 ? g - 0.2 : -2.4;
          timbers.push({ a: [p.x, y, p.z], b: [p.x, top + 0.3, p.z], t: FRAME.t + 0.02 });
          colliders.push(cyl(p.x, p.z, FRAME.t + 0.05, y, top + 0.3, 'wood'));
        }
        const rot = -Math.atan2(uz, ux), mid = { x: (posts[0].x + posts[1].x) / 2, z: (posts[0].z + posts[1].z) / 2 }, half = Math.hypot(posts[1].x - posts[0].x, posts[1].z - posts[0].z) / 2;
        timbers.push({ a: [posts[0].x, top + 0.15, posts[0].z], b: [posts[1].x, top + 0.15, posts[1].z], t: FRAME.t });
        colliders.push(obox(mid.x, top + 0.15, mid.z, half, FRAME.t, FRAME.t, rot, 'wood'));
        for (const v of vines) {
          timbers.push({ a: [v.x + nx * (off + 0.1), top + 0.12, v.z + nz * (off + 0.1)], b: [v.x - nx * 0.25, top + 0.12, v.z - nz * 0.25], t: FRAME.t * 0.8 });
          colliders.push(obox(v.x + nx * off * 0.5, top + 0.12, v.z + nz * off * 0.5, FRAME.t, FRAME.t, off * 0.5 + 0.3, rot, 'wood'));
        }
        const level = { colliders: [...B.colliders, ...solid, ...colliders], vines, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 };
        if (!validateVines(level, ASHORE, { first: true }).errors.length) return { vines, timbers, colliders, from, to };
      }
    }
  }
  return null;
}

/** The vines found by `hang`, made part of the level: the frame, the route (by the vines, to `to`), coins along the swings. `deck`: the piece `to` is on, if any. */
function put(C, got, deck = null) {
  const { B } = C, { route, modules, keepOut, coinAt } = B;
  C.vines.push(...got.vines);
  C.frames.push(...got.timbers);
  B.colliders.push(...got.colliders);
  got.vines.forEach((v, i) => {
    const next = got.vines[i + 1], f = vineFeet(next || v, 0, ASHORE);
    if (next) route.push({ type: 'ground', x: f.x, z: f.z, y: f.y, edge: 'vine', vine: v.id, air: true });
    else route.push({ ...(deck ? { type: 'piece', piece: deck } : { type: 'ground' }), x: got.to.x, z: got.to.z, y: got.to.y, edge: 'vine', vine: v.id });
    // (coins along the swing show the way)
    const c = vineFeet(v, 0, ASHORE);
    coinAt(c.x, c.y + 0.25, c.z, 1);
  });
  modules.push({ type: 'vine', vines: got.vines.length });
  // (the posts: nothing grows round them, and later walks go round them)
  for (const t of got.timbers) if (t.b[1] - t.a[1] > 2) { keepOut.push([t.a[0], t.a[2], 1.2]); C.solids.push([t.a[0], t.a[2], 0.7]); }
}

/**
 * Over the water from `po` (on your shore, about 2 m from the water) to `pi`
 * (the far one's) by vines, from a jetty on each shore: false where the water
 * is too narrow or too wide for them, or nothing fits; otherwise you stand on
 * the far jetty's end, `C.pos` on the shore behind it.
 */
export function vinesOver(C, po, pi) {
  const { T, B } = C, { route, keepOut, addPieces, pieceNode, groundNode } = B;
  const L = Math.hypot(pi.x - po.x, pi.z - po.z), ux = (pi.x - po.x) / L, uz = (pi.z - po.z) / L, rot = -Math.atan2(uz, ux);
  // where each shore is (the water's edge), and where the land is low enough to step onto a deck from
  let s0 = 0, s1 = L;
  while (s0 < L && T.groundAt(po.x + ux * s0, po.z + uz * s0) > 0) s0 += 0.1;
  while (s1 > s0 && T.groundAt(po.x + ux * s1, po.z + uz * s1) > 0) s1 -= 0.1;
  let l0 = s0, l1 = s1;
  while (l0 > -4 && T.groundAt(po.x + ux * l0, po.z + uz * l0) < JETTY.top - 0.3) l0 -= 0.1;
  while (l1 < L + 4 && T.groundAt(po.x + ux * l1, po.z + uz * l1) < JETTY.top - 0.3) l1 += 0.1;
  const water = s1 - s0;
  if (water < CHAINS[0].gap[0] + 2 * JETTY.over[0] || water > CHAINS[CHAINS.length - 1].gap[1] + 2 * JETTY.over[1]) return false;
  // each jetty reaches as far over the water as leaves a gap a chain fits, from its foot on the land
  for (const over of [1.4, 1, 1.8, 2.2, 0.8, 2.6, 0.6, 3, 0.4, 3.5]) {
    const e0 = s0 + over, e1 = s1 - over;
    const deck = (a, b) => { const m = (a + b) / 2, p = at(po, ux, uz, m); return rectPiece('plank', p.x, p.z, JETTY.top, Math.abs(b - a) / 2, JETTY.hz, rot, { tag: 'wood', base: -2.4, route: 'main', style: 'jetty', posts: true }); };
    const d0 = deck(l0 - JETTY.land, e0), d1 = deck(e1, l1 + JETTY.land);
    if ([d0, d1].some((d) => B.pieces.some((q) => Math.hypot(q.cx - d.cx, q.cz - d.cz) < (q.r || Math.hypot(q.hx, q.hz)) + Math.hypot(d.hx, d.hz) + 0.3))) continue;
    const got = hang(C, po, ux, uz, e0, JETTY.top, e1, JETTY.top, [...piecesColliders(d0), ...piecesColliders(d1)]);
    if (!got) continue;
    const foot0 = at(po, ux, uz, l0 - JETTY.land - 0.5);
    C.walkTo(foot0);
    addPieces([d0, d1]);
    route.push(pieceNode(d0), { type: 'piece', piece: d0, x: got.from.x, z: got.from.z, y: JETTY.top, edge: 'walk' });
    put(C, got, d1);
    const off = at(po, ux, uz, l1 + JETTY.land + 0.6);
    route.push(groundNode(off.x, off.z, 'jump'));
    keepOut.push([(po.x + pi.x) / 2, (po.z + pi.z) / 2, L / 2 + 2.5]);
    C.pos = off;
    C.on = -1;
    return true;
  }
  return false;
}
