// The Horn plan (Phase 18): out along the arm of a crescent, a hook or a
// teardrop to a lookout at its tip. You land on the island's broad end and
// walk the length of the arm on the ground, the shore closing in on both
// sides; near the tip you climb a first knoll (by a ladder on an island about
// ladders), cross to the last one, higher
// and further out (a railed bridge near home; tree tops or stacks further
// out), and the lookout on it is the summit, over the bay. The chest's tree
// stands back on the broad end, off the way. On an island about vines first
// (18.5c) the arm is broken: a channel of the sea runs through it from side to
// side, and you swing over it by vines from a jetty on each bank
// (coast-vines.js) before the knolls; away from home an island may also have a
// boulder pushed to the foot of a low lookout (coast-boulders.js).
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { lerp } from '../../util.js';
import { formSdf } from '../../island-forms.js';
import { coastPlan, NoRoom } from './coast.js';
import { span, bearing, climbOrLadder, cross } from './coast-links.js';
import { crownOrStep } from './coast-boulders.js';
import { GROUND } from './coast-ground.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'span:bridge', 'span:ropeBridge', 'span:trees', 'span:stacks', 'span:palms', 'span:pines', 'span:plank', 'ladder',
  'cross:bridge', 'cross:ropeBridge', 'cross:stones', 'cross:pools', 'cross:log', 'cross:planks', 'cross:stacks', 'cross:floes', 'vine', 'boulder'];
// R: the widest a knoll may be; up: how much higher the lookout's knoll is than the first; look: how tall the lookout on it is
const DIALS = { easy: { R: 12, up: 0, look: 3 }, medium: { R: 11.5, up: 1.8, look: 4 }, hard: { R: 11, up: 2.6, look: 5 } };

// The break in the arm, on an island whose own move is the vine (18.5c): half the channel's width (m), how far along
// the arm from the island's broad end it is cut (a share of the way to the tip), how far past the shore on each side
// it runs, the widest arm it is cut through, and how near it the rowboat may put in.
const BREAK = { w: [2, 2.4], at: [0.3, 0.74], past: 5, widest: 52, clear: 13, room: GROUND.room + 5.2 };

/**
 * The break as a water cut (coast-ground.js), from the island's own coast alone: the way over the land from its
 * deepest point to the place furthest from it on foot is the arm, and the channel is cut square across that, from sea
 * to sea. [{ pts, w, q: its middle, t: the way along the arm there }], or [] on an island not about vines first.
 */
function cuts(I, toLevel, k, rng, opts) {
  if (opts.moves?.[0] !== 'vine') return [];
  const sea = (x, z) => -formSdf(I, I.x + x / k, I.z + z / k) * k;
  const E = I.r * 1.34 * k, st = 2.5, n = Math.round((2 * E) / st) + 1, at = (i) => -E + i * st;
  const deep = new Float32Array(n * n);
  let from = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i; deep[o] = sea(at(i), at(j)); if (deep[o] > deep[from]) from = o; }
  const dist = new Int32Array(n * n).fill(-1), prev = new Int32Array(n * n).fill(-1), queue = [from];
  let far = from;
  dist[from] = 0;
  for (let h = 0; h < queue.length; h++) {
    const c = queue[h], i = c % n, j = (c - i) / n;
    if (dist[c] > dist[far]) far = c;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj, o = q * n + p;
      if (p < 0 || q < 0 || p >= n || q >= n || dist[o] >= 0 || deep[o] < 2.5) continue;
      dist[o] = dist[c] + 1; prev[o] = c; queue.push(o);
    }
  }
  const way = [];
  for (let c = far; c >= 0; c = prev[c]) way.unshift({ x: at(c % n), z: at((c - (c % n)) / n) });
  const w = lerp(BREAK.w[0], BREAK.w[1], rng()), pickAt = rng();
  if (way.length < 20) return [];
  // every place along the arm it could be cut: square across, where the arm is no wider than a channel may be long
  // and each piece of land it leaves has room for a knoll (the rowboat may put in on either)
  const found = [];
  for (let i0 = Math.round((way.length - 1) * BREAK.at[0]); i0 <= (way.length - 1) * BREAK.at[1]; i0 += 2) {
    const a = way[Math.max(0, i0 - 4)], b = way[Math.min(way.length - 1, i0 + 4)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const t = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, nx = -t.z, nz = t.x, P = way[i0];
    // (to the shore on each side of the arm, and a little past it)
    const reach = (sg) => { let r = 0; while (r < BREAK.widest && sea(P.x + nx * sg * r, P.z + nz * sg * r) > -1) r += 0.5; return r; };
    const r1 = reach(1), r0 = reach(-1);
    if (r0 + r1 > BREAK.widest) continue;
    const q = { x: P.x + nx * (r1 - r0) / 2, z: P.z + nz * (r1 - r0) / 2 }, room = [0, 0];
    for (let o = 0; o < n * n; o++) {
      if (deep[o] < BREAK.room) continue;
      const s = (at(o % n) - q.x) * t.x + (at((o - (o % n)) / n) - q.z) * t.z, side = s > 0 ? 1 : 0;
      room[side] = Math.max(room[side], Math.min(deep[o], Math.abs(s) - w - 1));
    }
    if (Math.min(...room) < BREAK.room) continue;
    found.push({ pts: [[P.x - nx * (r0 + BREAK.past), P.z - nz * (r0 + BREAK.past)], [q.x, q.z], [P.x + nx * (r1 + BREAK.past), P.z + nz * (r1 + BREAK.past)]], w, q, t, wide: r0 + r1 });
  }
  // (one of the three narrowest, by the dice)
  found.sort((a, b) => a.wide - b.wide);
  const X = found[Math.floor(pickAt * Math.min(3, found.length))];
  return X ? [X] : [];
}

/** Over the break in the arm by the island's vines, from the side you landed on: from then on you are on the far piece of land. */
function overBreak(C, X) {
  const { T } = C, lands = T.lands(40), here = lands.of(C.spawn.x, C.spawn.z);
  const bankAt = (sg) => { for (let s = X.w + 2; s < X.w + 9; s += 0.5) { const p = { x: X.q.x + X.t.x * sg * s, z: X.q.z + X.t.z * sg * s }; if (T.walkable(p.x, p.z, -1) && T.d(p.x, p.z) >= GROUND.shore + 1.2) return p; } return null; };
  const a = bankAt(-1), b = bankAt(1), la = a ? lands.of(a.x, a.z) : -1, lb = b ? lands.of(b.x, b.z) : -1;
  if (la < 0 || lb < 0 || la === lb || (here !== la && here !== lb)) throw new NoRoom('the break does not part the arm where you landed');
  const [from, to] = here === la ? [a, b] : [b, a];
  if (!T.path(C.pos, from, { on: C.on, blocked: C.blocked })) throw new NoRoom('no way to the break');
  C.walkTo(from);
  C.calm = { x: X.q.x, z: X.q.z, r: 14 };
  cross(C, to);
  C.lantern();
}

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier];
  const H1 = C.faceHeight() * 0.9;
  // (on an island about vines first, over the break in the arm: the knolls are on the piece of land across it)
  const broken = T.cuts[0];
  if (broken) overBreak(C, broken);
  const sites = C.sites(6, 0.14, broken ? C.pos : C.spawn), roomy = sites.filter((s) => s.deep >= GROUND.room + 4.6);
  if (!roomy.length) throw new NoRoom('no room for a knoll');
  // the lookout's knoll as far out as there is room for one, and the first knoll the next place back
  const tip = roomy[roomy.length - 1], back = roomy.length > 1 ? roomy[roomy.length - 2] : null;
  // …about 26 m back towards the island's broad end, wherever the land is widest
  let before = null;
  if (back) for (let x = -T.E; x <= T.E; x += 2) for (let z = -T.E; z <= T.E; z += 2) {
    const far = Math.hypot(x - tip.x, z - tip.z), deep = T.d(x, z);
    if (far < 22 || far > 31 || deep < GROUND.room + 4.6 || Math.hypot(x - back.x, z - back.z) > Math.hypot(tip.x - back.x, tip.z - back.z)) continue;
    if (!before || deep > before.deep) before = { x, z, deep };
  }
  const gap = before ? Math.hypot(tip.x - before.x, tip.z - before.z) : 0;
  const R1 = Math.min(K.R, (gap - 8) * 0.48), R2 = before ? Math.min(K.R + 2.5, (gap - 8) * 0.52) : K.R + 2.5;
  const first = before ? C.addHill(before, R1, H1) : -1;
  // (the lookout's knoll no higher over the first than the hops between them can climb)
  const up = first >= 0 ? Math.min(K.up + rng() * 0.6 * (easy ? 0 : 1), Math.max(0, gap - R1 - R2) * 0.19) : 0;
  // (flat on top on an island about boulders: the boulder's groove is up there)
  const last = C.addHill(tip, R2, H1 + up, C.about('boulder') ? { crown: 0 } : {});
  if (last < 0) throw new NoRoom('no room for the lookout');
  // the walk out along the arm, by way of the places before the knolls
  const near = before || tip, off = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
  const way = sites.filter((s) => T.walkable(s.x, s.z, -1) && off(s, near) > K.R + 6 && off(s, tip) > off(s, near));
  if (way.length) { C.walkTo(way[way.length >> 1]); C.lantern(); }
  const tall = !easy && H1 > 4.6;
  if (first >= 0) {
    climbOrLadder(C, first, { parts: tall ? 2 : 1, avoid: [bearing(C, first, last)] });
    C.lantern();
    span(C, last);
  } else climbOrLadder(C, last, { parts: tall ? 2 : 1 });
  C.lantern();
  crownOrStep(C, last, K.look + size * 1.5, { parts: 1 });
  C.summit();
  C.chest([...C.spare(), ...(first >= 0 ? C.onTop(first) : [])]);
  C.cache([C.farEnd(4), ...C.spare(6).slice(3)]);
}

/** The Horn plan (plans.js). */
export const HORN = { name: 'horn', lv: 2, can: ['ladder'], too: ['vine'], more: { vine: ['ladder', 'boulder'], ladder: ['boulder'] }, kinds: ['crescent', 'hook', 'teardrop', 'long', 'point'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0x40a1, kinds: ['crescent', 'hook', 'teardrop', 'long', 'point'], deep: 17, cuts,
    // (never beside the break)
    landOff: (C, S) => C.T.cuts.some((X) => Math.abs((S.x - X.q.x) * X.t.x + (S.z - X.q.z) * X.t.z) < BREAK.clear && Math.hypot(S.x - X.q.x, S.z - X.q.z) < BREAK.widest) }, build) };
