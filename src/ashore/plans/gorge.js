// The Gorge plan (Phase 18): the island is split by a ravine with a stream at
// the bottom, running across it from sea to sea, square to the way you came
// in. A tableland stands either side, its rock face dropping sheer into the
// ravine and, at the ravine's mouths, nearly into the sea, so the floor can
// only be got at from above. You climb the near tableland from the beach,
// cross its top to the rim, go down into the ravine (a staircase near home; a
// ladder further out), cross the stream (a footbridge near home; stepping
// stones, a log or planks further out), and climb the far side, which is the
// higher (a ladder where it isn't too tall), to the crown on it: the summit.
// The chest's tree stands on the near tableland. On an island about vines
// the stream is crossed by vines (coast-vines.js); on one about boulders it is
// wider, and crossed by a boulder bridge between two quays, or where that has
// no room the crown is a step a boulder is pushed to (coast-boulders.js). Away
// from home an island may have more than one of these, its own first: a ladder
// down, vines over, a boulder at the crown (18.5c).
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { ASHORE } from '../../config.js';
import { lerp, smoothstep } from '../../util.js';
import { formSdf } from '../../island-forms.js';
import { NoRoom } from './coast.js';
import { cross, ladderUp } from './coast-links.js';
import { descend } from './coast-down.js';
import { crownOrStep } from './coast-boulders.js';
import { GROUND } from './coast-ground.js';
import { inlandPlan, up, relax, streamOf, segDist, INLAND_MODULES, ALL_BIOMES } from './inland.js';

const KINDS = ['round', 'kidney', 'lobed', 'teardrop', 'point', 'long'];
// floor: how far each tableland's face stands back from the stream; up: how much higher the far side is; crown: how tall the crown on it is
const D = ASHORE.design;
const DIALS = { easy: { floor: 5.6, up: 1.2, crown: 3 }, medium: { floor: 5.4, up: 2, crown: 4 }, hard: { floor: 5.2, up: 2.6, crown: 4.8 } };
const STAIR_FLOOR = 2;
// how much lower the far side's top is than the tallest ladder, where a ladder may go up it from the ravine's floor (which lies under the sea's level)
const LADDER_FLOOR = 1.8;
// The ravine: how far past the island's middle it runs (as a share of the island's size), how far round it bends, half the
// stream's width (m; `wide` on an island about boulders, deep enough over a width a boulder bridge fits), and how near
// the mouths (m) the tablelands come to the sea (`sea`, m from it).
const RAVINE = { off: 0.14, bend: 0.12, w: [1.7, 2.4], wide: 4, mouth: 15, sea: 0.8 };

/** The ravine's line across the island, square to the way you land (level metres), from the landing's bearing. */
function ravine(I, k, a, rng) {
  const ax = Math.cos(a), az = Math.sin(a), tx = -az, tz = ax, L = I.r * k * 1.6, depth = I.r * k * 0.8;
  const off = -RAVINE.off * depth, bend = (rng() - 0.5) * 2 * RAVINE.bend * depth;
  return [-1, -0.5, 0, 0.5, 1].map((s) => {
    const o = off + bend * (1 - s * s);
    return [ax * o + tx * s * L, az * o + tz * s * L];
  });
}

function build(C) {
  const { T, I, k, tier, size, rng } = C, easy = tier === 'easy', G = C.gorge, ease = relax(C.attempt);
  // (away from home on an island not about ladders, the floor is wider: room for a staircase down into the ravine;
  // a little less beside the wider stream on an island about boulders, away from home)
  const K = { ...DIALS[tier], floor: DIALS[tier].floor + (easy || C.has('ladder') ? 0 : STAIR_FLOOR) - (C.has('boulder') && !easy ? 0.5 : 0) };
  // which side of the ravine a point is on: the near side is the rowboat's
  const sideOf = (x, z) => (x - G.cx) * G.nx + (z - G.cz) * G.nz > 0, home = sideOf(C.spawn.x, C.spawn.z);
  const near = (x, z) => sideOf(x, z) === home;
  // how far a point is from the stream, and from the sea (the island's own coast)
  const chan = (x, z) => G.dist(x, z);
  const sea = (x, z) => -formSdf(I, I.x + x / k, I.z + z / k) * k;
  // each tableland: its face stands `floor` back from the stream, and comes nearly to the sea at the ravine's
  // mouths (but never over where you land), with no corner in it between the one and the other
  const room = (x, z) => {
    if (Math.hypot(x - C.spawn.x, z - C.spawn.z) < 9) return 99;
    const c = chan(x, z), s = sea(x, z), other = lerp(RAVINE.sea, GROUND.room, smoothstep(RAVINE.mouth - 2.5, RAVINE.mouth + 2.5, c));
    return lerp(other, K.floor, smoothstep(-2, 2, s - c));
  };
  const deepest = (side) => {
    let best = null;
    for (let x = -T.E; x <= T.E; x += 2) for (let z = -T.E; z <= T.E; z += 2) {
      if (near(x, z) !== side) continue;
      const deep = Math.min(sea(x, z), chan(x, z) - K.floor + GROUND.room);
      if (!best || deep > best.deep) best = { x, z, deep };
    }
    return best;
  };
  const pa = deepest(true), pb = deepest(false);
  if (!pa || !pb || pa.deep < GROUND.room + 5 - 2 * ease || pb.deep < GROUND.room + 5 - 2 * ease) throw new NoRoom('no room for a tableland each side');
  // (lower, try by try, where the far side's face is too tall to find room for its staircase)
  const H1 = C.faceHeight() * 0.8 * (1 - 0.25 * ease);
  const A = C.addHill(pa, 40, H1, { room, least: 4, wobble: 0.05 });
  // (on an island about boulders the far side's top is flat: a boulder's groove may be on it)
  // (and where a ladder may come after the island's own move, its face no taller than a ladder may be)
  const HB = H1 + (K.up + (easy ? 0 : rng() * 0.8)) * (1 - 0.5 * ease), low = !easy && C.about('ladder') && !C.own('ladder');
  const B = C.addHill(pb, 40, low ? Math.min(HB, D.ladder - LADDER_FLOOR) : HB, { room, least: 4, wobble: 0.05, ...(C.about('boulder') && { crown: 0 }) });
  if (A < 0 || B < 0) throw new NoRoom('no room for a tableland each side');
  // up the near side
  up(C, A, { parts: !easy && H1 > 4.6 ? 2 : 1, vent: true });
  C.lantern();
  // across its top to the rim, and down: where the stream is nearest the tableland's middle
  const HA = T.hills[A], q = G.nearest(HA.x, HA.z), aDown = Math.atan2(q.z - HA.z, q.x - HA.x);
  let down = false;
  if (!easy && C.has('ladder')) for (const off of [0, 0.25, -0.25, 0.5, -0.5]) {
    try { ladderUp(C, A, { at: aDown + off, down: true }); down = true; break; } catch (e) { if (!(e instanceof NoRoom)) throw e; }
  }
  if (!down) descend(C, A, { at: aDown, parts: 1 });
  C.lantern();
  // over the stream, square across it, a little way along from where you came down (clear of the way down)
  const here = G.nearest(C.pos.x, C.pos.z), [p0, p1] = [G.pts[1], G.pts[3]], tl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
  // (square across the stream, towards the far side: from the foot of a staircase that came down round the face, the
  // way from where you stand to the stream runs slantwise into the rock)
  const tx = (p1[0] - p0[0]) / tl, tz = (p1[1] - p0[1]) / tl, sg = Math.sign(tz * (here.x - C.pos.x) - tx * (here.z - C.pos.z)) || 1, ux = tz * sg, uz = -tx * sg, ul = 1;
  const bankAt = (x, z, sgn) => {
    for (let t = G.w + 1.5; t < G.w + K.floor + 1; t += 0.25) { const p = { x: x + sgn * (ux / ul) * t, z: z + sgn * (uz / ul) * t }; if (T.walkable(p.x, p.z, -1) && T.d(p.x, p.z) >= GROUND.shore + 1.4 && !C.blocked(p.x, p.z)) return p; }
    return null;
  };
  let way = null;
  // (further along where the way down came out near a mouth of the ravine)
  for (const along of [4, -4, 6.5, -6.5, 9, -9, 12, -12, 2, -2, 15, -15, 18, -18, 21, -21, 24, -24]) {
    const s = G.nearest(here.x + tx * along, here.z + tz * along), from = bankAt(s.x, s.z, -1), to = bankAt(s.x, s.z, 1);
    if (!from || !to || C.B.pieces.some((p) => segDist(p.cx, p.cz, from, to) < (p.r || Math.hypot(p.hx, p.hz)) + 2.6)) continue;
    if (!T.path(C.pos, from, { on: C.on, blocked: C.blocked })) continue;
    way = { s, from, to };
    break;
  }
  if (!way) throw new NoRoom('nowhere to cross the stream');
  C.walkTo(way.from);
  C.calm = { x: way.s.x, z: way.s.z, r: 14 };
  cross(C, way.to);
  // up the far side, and the crown on it
  up(C, B, { parts: easy ? 1 : 2, ladder: true, vent: true });
  C.lantern();
  if (crownOrStep(C, B, K.crown + size * 1.5, { parts: 1 }) < 0 && T.hills[B].top - T.hills[A].top < 1) throw new NoRoom('the far side is no higher');
  C.summit();
  C.chest([...C.onTop(A), ...C.spare()]);
  C.cache([...C.onTop(B).slice(10), C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** The ravine's stream as a water cut (coast-ground.js): build() finds it again as `C.gorge`. */
function cuts(I, toLevel, k, rng, opts) {
  const pts = ravine(I, k, opts.landingAngle, rng), w = lerp(RAVINE.w[0], RAVINE.w[1], rng());
  // (wide where the boulder is the island's own move: its bridge is the way over)
  return [{ pts, w: opts.moves?.[0] === 'boulder' ? RAVINE.wide : w, a: opts.landingAngle }];
}

const layout = inlandPlan({ salt: 0x6062, kinds: KINDS, deep: 34, cuts: (I, toLevel, k, rng, opts) => cuts(I, toLevel, k, rng, opts) }, (C) => {
  const X = C.T.cuts[0];
  C.gorge = { ...streamOf(X), cx: X.pts[2][0], cz: X.pts[2][1], nx: Math.cos(X.a), nz: Math.sin(X.a) };
  build(C);
});

/** The Gorge plan (plans.js). */
export const GORGE = { name: 'gorge', lv: 4, can: ['ladder', 'vine', 'boulder'], more: { ladder: ['vine', 'boulder'], vine: ['ladder', 'boulder'], boulder: ['ladder'] }, kinds: KINDS, biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES, layout };
