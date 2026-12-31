// The ways between places on a level that follows a coast (coast.js): over
// water from one shore to another (cross: a footbridge near home, stepping
// stones, planks, sea stacks, tide pools or ice floes further out), from one
// hilltop to the next (span: a railed bridge near home, further out the tops
// of trees, palms, pines or rock stacks standing between them; on an island
// about vines the first is by vines: coast-vines.js; on one about boulders, the
// first that has room by a boulder bridge: coast-boulders.js), and straight
// up a rock face by a ladder (ladderUp; ladders.js). Each takes the level in
// hand (C, from startCoast) and goes on from where its walk has got to.
// Pure data (no three.js).
import { clamp } from '../../util.js';
import { ASHORE } from '../../config.js';
import { rectPiece, discPiece, pick, STAIRS, rr, polysOverlap } from '../stairs.js';
import { GROUND } from './coast-ground.js';
import { NoRoom } from './coast.js';
import { validateLadders } from '../ladders.js';
import { vinesOver } from './coast-vines.js';
import { boulderOver } from './coast-boulders.js';

const D = ASHORE.design;
// What stands between two hilltops, by biome: a staircase style's pieces (stairs.js), free of any wall.
const SPANS = { temperate: 'trees', rocky: 'stacks', tropical: 'palms', cold: 'pines' };

/** Does new piece p stand in (or within about half a metre of) a piece already laid? */
function clashes(B, p) {
  const e = p.r || Math.hypot(p.hx, p.hz), k = 1 + 0.5 / e, foot = p.foot.map(([x, z]) => [p.cx + (x - p.cx) * k, p.cz + (z - p.cz) * k]);
  return B.pieces.some((q) => Math.hypot(q.cx - p.cx, q.cz - p.cz) < e + (q.r || Math.hypot(q.hx, q.hz)) + 0.5 && polysOverlap(foot, q.foot));
}

/** The first point from `from` towards `to` where the land is under `deep` m from the shore. */
export function bank(T, from, to, deep = 2) {
  const L = Math.hypot(to.x - from.x, to.z - from.z) || 1;
  for (let t = 0; t <= L; t += 0.1) { const x = from.x + (to.x - from.x) * (t / L), z = from.z + (to.z - from.z) * (t / L); if (T.d(x, z) < deep) return { x, z }; }
  return { ...from };
}

/**
 * Over the water from the shore you are on to the shore at `to`: you walk to
 * the bank nearest it, cross, and stand on the far bank. `from`: a point on
 * your own shore to set out from (by default where you are).
 */
export function cross(C, to, from = C.pos) {
  const { T, B, rng, diff, pool, tier, look } = C, { route, modules, keepOut, groundNode, pieceNode, addPieces, coinAt } = B;
  const po = bank(T, from, to), pi = bank(T, to, from);
  const span = Math.hypot(pi.x - po.x, pi.z - po.z);
  // (shores that nearly touch: walk over, where there is a way on foot; where the neck between them is too
  // narrow to walk, a short footbridge over it, from where the shore is two metres off on each side)
  const neck = span < 1.2;
  if (neck && C.T.path(C.pos, to, { on: C.on, blocked: C.blocked })) { C.walkTo(to); return; }
  // (on an island about vines, by vines from a jetty on each shore, where the water is a width they fit: coast-vines.js)
  if (!neck && C.has('vine') && vinesOver(C, po, pi)) return;
  // (on an island about boulders, its one boulder bridges the first crossing with room for it: coast-boulders.js)
  if (!neck && C.has('boulder') && !C.boulders.length && boulderOver(C, po, pi)) return;
  if (neck) { const m = { x: (po.x + pi.x) / 2, z: (po.z + pi.z) / 2 }, L = Math.hypot(to.x - from.x, to.z - from.z) || 1, ex = (to.x - from.x) / L, ez = (to.z - from.z) / L; po.x = m.x - ex; po.z = m.z - ez; pi.x = m.x + ex; pi.z = m.z + ez; }
  const ux = (pi.x - po.x) / (neck ? 2 : span), uz = (pi.z - po.z) / (neck ? 2 : span), rot = -Math.atan2(uz, ux);
  let style = neck ? (look.palm ? 'ropeBridge' : 'bridge') : pick(rng, pool.moat);
  // (a frozen moat is Climb's; over lava nobody goes here)
  if (style === 'frozen' || style === 'causeway' || tier === 'easy') style = look.palm ? 'ropeBridge' : 'bridge';
  if (style === 'basalt' || style === 'basaltCrumble') style = 'stacks';
  if (style === 'log' && span > 11) style = 'planks';
  const list = [];
  const row = (r, gapNom, make) => {
    const n = Math.max(1, Math.round((span + 0.4) / (2 * r + gapNom))), g = (span - n * 2 * r) / (n + 1);
    for (let i = 0; i < n; i++) { const t = g * (i + 1) + r * (2 * i + 1), j = (rng() - 0.5) * 0.4; list.push(make(po.x + ux * t - uz * j, po.z + uz * t + ux * j, r, i, n)); }
  };
  if (style === 'bridge' || style === 'ropeBridge') {
    // a railed footbridge from bank to bank: walk on, walk off (its ends rest where the bank is about 0.55 m high)
    const endAt = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z); for (let t = 0; t <= L; t += 0.1) { const x = a.x + (b.x - a.x) * (t / L), z = a.z + (b.z - a.z) * (t / L); if (T.groundAt(x, z) <= 0.55) return { x, z }; } return a; };
    const far = { x: po.x - ux * 4, z: po.z - uz * 4 }, near = { x: pi.x + ux * 4, z: pi.z + uz * 4 };
    const eo = endAt(far, near), ei = endAt(near, far), Lb = Math.hypot(ei.x - eo.x, ei.z - eo.z);
    list.push(rectPiece('bridge', (eo.x + ei.x) / 2, (eo.z + ei.z) / 2, 0.85, Lb / 2 + 0.35, 1.15, rot, { tag: 'wood', base: -2.4, route: 'main', style, posts: true, rails2: true }));
    po.x = eo.x - ux * 0.4; po.z = eo.z - uz * 0.4; pi.x = ei.x + ux * 0.4; pi.z = ei.z + uz * 0.4;
  } else if (style === 'log') {
    list.push(rectPiece('log', (po.x + pi.x) / 2, (po.z + pi.z) / 2, 0.7, span / 2 - 0.25, 0.65, rot, { tag: 'wood', base: -2, route: 'main', style }));
  } else if (style === 'planks') {
    row(0.75, 0.7 + diff * 0.4, (x, z, r) => rectPiece('plank', x, z, 0.65, r, r, rot, { tag: 'wood', base: -2.4, route: 'main', style, posts: true }));
  } else if (style === 'stacks') {
    let top = 0.75 + rng() * 0.25;
    row(0.88 + rng() * 0.1, 1.1 + diff * 0.4, (x, z, r) => { const p = discPiece('stack', x, z, top, r, { tag: 'stone', base: -2.4, route: 'main', style }); top = clamp(top + (rng() < 0.55 ? 1 : -1) * (0.3 + rng() * 0.35), 0.7, 1.7); return p; });
  } else if (style === 'floes') {
    // ice floes: flat, wide and slippery, and close enough to hop from a standstill (inside design.iceGap)
    const gMax = Math.min(D.iceGap - 0.1, 0.75 + diff * 0.25);
    let r = 1.22 - diff * 0.2 + rng() * 0.06;
    const n = Math.max(1, Math.ceil((span - gMax) / (2 * r + gMax)));
    r = Math.min(r, (span - (n + 1) * 0.25) / (2 * n));
    const g = (span - n * 2 * r) / (n + 1);
    for (let i = 0; i < n; i++) { const t = g * (i + 1) + r * (2 * i + 1), j = (rng() - 0.5) * 0.3; list.push(discPiece('floe', po.x + ux * t - uz * j, po.z + uz * t + ux * j, 0.28 + rng() * 0.05, r, { tag: 'ice', base: -2.4, route: 'main', style })); }
  } else {
    // stepping stones (in the tropics, each a rock rim holding a tide pool)
    const pools = style === 'pools';
    style = pools ? 'pools' : 'stones';
    row(pools ? 0.9 + rng() * 0.08 : 0.8, 1.0 + diff * 0.4, (x, z, r) => discPiece('stone', x, z, (pools ? 0.45 : 0.4) + rng() * 0.2, r, { tag: 'stone', base: -2.4, route: 'main', style }));
  }
  C.walkTo(po);
  if (list.some((p) => clashes(B, p))) throw new NoRoom('a crossing runs into something');
  addPieces(list);
  for (const p of list) { route.push(pieceNode(p)); if (p.kind !== 'bridge') coinAt(p.cx, p.top, p.cz, 1); }
  if (list[0].kind === 'bridge') for (const f of [0.3, 0.7]) coinAt(po.x + (pi.x - po.x) * f, 0.85, po.z + (pi.z - po.z) * f, 1);
  route.push(groundNode(pi.x, pi.z, 'jump'));
  modules.push({ type: 'cross:' + style, pieces: list.length });
  keepOut.push([(po.x + pi.x) / 2, (po.z + pi.z) / 2, span / 2 + 2.5]);
  C.pos = { x: pi.x, z: pi.z };
  C.on = -1;
}

/** The bearing from hill `a`'s middle to hill `b`'s (where a span between them leaves a, for `avoid`). */
export const bearing = (C, a, b) => Math.atan2(C.T.hills[b].z - C.T.hills[a].z, C.T.hills[b].x - C.T.hills[a].x);

/**
 * From the hilltop you are on to the top of hill `h`: near home, and
 * wherever the two tops are level and `bridge` asks for it, a railed bridge;
 * otherwise a row of tree tops (palms, pines, rock stacks) to hop along,
 * each a little higher or lower than the last as the tops differ.
 */
export function span(C, h, { bridge = C.tier === 'easy' } = {}) {
  const { T, B, rng, diff, lim, biome } = C, { route, modules, keepOut, groundNode, pieceNode, addPieces, coinAt } = B;
  const A = T.hills[C.on], Z = T.hills[h], W = GROUND.face;
  const L0 = Math.hypot(Z.x - A.x, Z.z - A.z), ux = (Z.x - A.x) / L0, uz = (Z.z - A.z) / L0, a = Math.atan2(uz, ux);
  const rA = A.Rf(a), rZ = Z.Rf(a + Math.PI);
  // (the ground nodes at each end stand just inside the top's edge: the rock face under them is solid)
  const eA = { x: A.x + ux * (rA - W - 0.1), z: A.z + uz * (rA - W - 0.1) }, eZ = { x: Z.x - ux * (rZ - W - 0.1), z: Z.z - uz * (rZ - W - 0.1) };
  const gapAt = L0 - rA - rZ, rise = Z.top - A.top, rot = -a;
  const base = (x, z) => { const g = T.groundAt(x, z); return Number.isFinite(g) ? g : -2.4; };
  const list = [];
  let from = eA, to = eZ, style;
  if (bridge && Math.abs(rise) < 0.06) {
    style = biome === 'tropical' ? 'ropeBridge' : 'bridge';
    const s0 = rA - W - 0.5, s1 = L0 - rZ + W + 0.5, mid = (s0 + s1) / 2;
    list.push(rectPiece('bridge', A.x + ux * mid, A.z + uz * mid, A.top + 0.3, (s1 - s0) / 2, 1.15, rot, { tag: 'wood', base: base(A.x + ux * mid, A.z + uz * mid), route: 'main', style, posts: true, rails2: true }));
    from = { x: A.x + ux * (s0 - 0.4), z: A.z + uz * (s0 - 0.4) }; to = { x: A.x + ux * (s1 + 0.4), z: A.z + uz * (s1 + 0.4) };
  } else {
    style = SPANS[biome] || 'trees';
    const S = STAIRS[style], edge = W + 0.1;
    let r = rr(rng, S.r);
    // the gaps between them (gi), and from each top's edge to the nearest (ge: the ground node stands `edge` back
    // from the rock face's foot, so that much is part of the hop)
    const gT = Math.min(lim.gap - 0.25, rr(rng, S.gap, 0.3 + diff * 0.5)), ge0 = clamp(gT - edge, 0.25, 0.7);
    let n = 0, gi = 0, ge = ge0;
    for (const m of [0, 1, -1, 2]) {
      const k = Math.max(1, Math.round((gapAt - 2 * ge0 + gT) / (2 * r + gT)) + m);
      const g2 = k > 1 ? (gapAt - 2 * ge0 - 2 * r * k) / (k - 1) : gT, e2 = k > 1 ? ge0 : (gapAt - 2 * r) / 2;
      if (g2 >= 0.3 && g2 <= lim.gap - 0.15 && e2 >= 0.2 && e2 + edge <= lim.gap - 0.15) { n = k; gi = g2; ge = e2; break; }
    }
    // (or tops of whatever size fits the gap, within what the style allows)
    for (let k = 1; !n && k <= 4; k++) {
      const r2 = (gapAt - 2 * ge0 - gT * (k - 1)) / (2 * k);
      if (k > 1 && r2 >= S.r[0] * 0.85 && r2 <= S.r[1] * 1.15) { n = k; r = r2; gi = gT; ge = ge0; }
    }
    // (or, where a gap falls between those, k tops of any size the style allows, the room left shared out evenly)
    for (let k = 2; !n && k <= 5; k++) for (let i = 0; !n && i <= 4; i++) {
      const r2 = S.r[0] * 0.85 + (S.r[1] * 1.15 - S.r[0] * 0.85) * (i / 4), rest = gapAt - 2 * r2 * k;
      const e2 = clamp(rest / (k + 1), 0.25, lim.gap - 0.15 - edge), g2 = (rest - 2 * e2) / (k - 1);
      if (g2 >= 0.3 && g2 <= lim.gap - 0.15) { n = k; r = r2; gi = g2; ge = e2; }
    }
    if (!n && gapAt <= 7 && Math.abs(rise) / 2 <= lim.up - 0.25) {
      // a notch too narrow for a tree: one long plank across it, a step up (or down) at each end
      const s0 = rA + 0.3, s1 = L0 - rZ - 0.3, mid = (s0 + s1) / 2, x = A.x + ux * mid, z = A.z + uz * mid;
      style = 'plank';
      list.push(rectPiece('plank', x, z, A.top + rise / 2 + (Math.abs(rise) < 0.3 ? 0.3 : 0), (s1 - s0) / 2, 0.8, rot, { tag: 'wood', base: base(x, z), route: 'main', style: 'scaffold', posts: true }));
    } else if (!n || Math.abs(rise) / (n + 1) > lim.up - 0.25) throw new NoRoom(`the tops are too far apart to span (${gapAt.toFixed(1)} m, ${rise.toFixed(1)} up)`);
    for (let i = 0; i < n; i++) {
      const t = rA + ge + r * (2 * i + 1) + gi * i, j = (rng() - 0.5) * 0.3, x = A.x + ux * t - uz * j, z = A.z + uz * t + ux * j;
      const top = A.top + (rise * (i + 1)) / (n + 1) + (n > 2 && i > 0 && i < n - 1 ? (rng() - 0.5) * 0.24 : 0);
      list.push(discPiece(S.kind, x, z, top, r, { tag: S.tag, base: base(x, z), route: 'main', style, joined: false, landing: false, rail: false, carved: false, ...(S.kind === 'disc' ? { trunk: 0.42 } : {}) }));
    }
  }
  C.walkTo(from);
  if (list.some((p) => clashes(B, p))) throw new NoRoom('a span runs into the stairs');
  addPieces(list);
  list.forEach((p, i) => { route.push(pieceNode(p)); if (p.kind !== 'bridge' && i % 2 === 0) coinAt(p.cx, p.top, p.cz, 2); });
  if (list[0].kind === 'bridge') for (const f of [0.25, 0.5, 0.75]) coinAt(from.x + (to.x - from.x) * f, A.top + 0.3, from.z + (to.z - from.z) * f, 1);
  route.push({ ...groundNode(to.x, to.z, 'jump'), y: Z.top });
  modules.push({ type: 'span:' + style, pieces: list.length });
  keepOut.push([(from.x + to.x) / 2, (from.z + to.z) / 2, Math.hypot(to.x - from.x, to.z - from.z) / 2 + 2]);
  C.pos = { x: to.x, z: to.z };
  C.on = h;
}

/**
 * Up hill `h` from where you stand: by a ladder on an island about ladders
 * (C.has) away from home, where its face is one a ladder fits; otherwise by
 * a staircase round it (C.climb, with `opts`). Returns 'ladder' | 'stair'.
 */
export function climbOrLadder(C, h, opts = {}) {
  const H = C.T.hills[h], tall = H.top - (H.on >= 0 ? C.T.hills[H.on].top : C.T.groundAt(C.pos.x, C.pos.z));
  if (C.tier !== 'easy' && C.has('ladder') && tall > D.ladderMin + 0.2 && tall < D.ladder - 0.3) {
    try { ladderUp(C, h, { at: opts.at ?? null }); return 'ladder'; } catch (e) { if (!(e instanceof NoRoom)) throw e; }
  }
  C.climb(h, opts);
  return 'stair';
}

/**
 * Straight up hill `h`'s rock face by a ladder, on the side nearest where
 * you stand (or at bearing `at` from its middle): you walk to its foot and
 * climb. The face must be no taller than a ladder may be (design.ladder).
 * `down`: from its top instead, where you stand, down to the ground at its
 * foot (at bearing `at`): you walk to its head and go down. `floor`: the hill
 * its foot stands on, where that isn't the one `h` does (a notch's saddle:
 * coast-notch.js). `inner`: up the inside of a ring from the floor of its hole.
 */
export function ladderUp(C, h, { at = null, kind = null, down = false, inner = false, floor = inner ? -1 : C.T.hills[h].on } = {}) {
  const { T, B, look } = C, { route, modules, keepOut } = B;
  const H = T.hills[h];
  const a0 = at ?? Math.atan2(C.pos.z - H.z, C.pos.x - H.x);
  for (const off of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5, 0.8, -0.8]) {
    const a = a0 + off, Rw = inner ? H.Rhf : H.Rf, side = inner ? -1 : 1;
    // (square to the rock face there, which need not be square to the hill's middle)
    const at = (b) => ({ x: H.x + Math.cos(b) * Rw(b), z: H.z + Math.sin(b) * Rw(b) }), p0 = at(a - 0.06), p1 = at(a + 0.06), tl = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    const c = side * (p1.z - p0.z) / tl, s = side * -(p1.x - p0.x) / tl, F = at(a);
    if (side * (c * Math.cos(a) + s * Math.sin(a)) < 0.9) continue;
    const foot = { x: F.x + c * 0.9, z: F.z + s * 0.9 }, y0 = T.groundAt(foot.x, foot.z);
    if (!Number.isFinite(y0) || T.levelAt(foot.x, foot.z) !== floor || C.blocked(foot.x, foot.z) || (floor < 0 && T.d(foot.x, foot.z) < GROUND.shore + 0.4)) continue;
    const tall = H.top - y0;
    if (tall > D.ladder || tall < D.ladderMin) continue;
    if (B.pieces.some((p) => Math.hypot(p.cx - foot.x, p.cz - foot.z) < (p.r || Math.hypot(p.hx, p.hz)) + 2)) continue;
    const l = { id: 'l' + C.ladders.length, x: F.x + c * 0.02, z: F.z + s * 0.02, y0, y1: H.top, rot: Math.atan2(c, s), w: 0.8,
      kind: kind || (look.snow ? 'iron' : look.palm ? 'rope' : 'wood'), ...(look.snow ? { frost: true } : {}) };
    // (you step off past the rock face, onto the top itself; going down, you stand nearer the edge, where the way down is offered)
    { const back = down ? 0.95 : 1.15, x = F.x - c * back, z = F.z - s * back; l.top = { x, y: T.groundAt(x, z), z }; }
    // (held to the ladders' own limits here, so a spot where the climber can't stand at the head, where two
    // of the face's unseen walls meet, is passed over for the next one along: no ladder that passed moves)
    if (validateLadders({ colliders: B.colliders, ladders: [l], groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE).errors.length) continue;
    if (down) {
      if (!T.path(C.pos, l.top, { on: C.on, blocked: C.blocked })) continue;
      C.walkTo(l.top);
      C.ladders.push(l);
      route.push({ type: 'ground', x: foot.x, z: foot.z, y: y0, edge: 'ladder', ladder: l.id });
      modules.push({ type: 'ladder' });
      keepOut.push([foot.x, foot.z, 1.8]);
      C.pos = { x: foot.x, z: foot.z };
      C.on = floor;
      return l;
    }
    C.walkTo(foot);
    C.ladders.push(l);
    route.push({ type: 'ground', x: l.top.x, z: l.top.z, y: l.top.y, edge: 'ladder', ladder: l.id });
    modules.push({ type: 'ladder' });
    keepOut.push([foot.x, foot.z, 1.8]);
    C.pos = { x: l.top.x, z: l.top.z };
    C.on = h;
    return l;
  }
  throw new NoRoom('nowhere for a ladder');
}
