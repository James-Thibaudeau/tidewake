// The Falls plan (Phase 18): a hill in tiers with a waterfall down its front.
// A spring at the top runs over the edge of each tier in turn, into a pool on
// the tier below, and the last fall drops into a pool on the low ground, from
// which a stream runs out to the sea. The tiers stand close together under
// the falls and wider behind. You cross the stream from where you land (a
// footbridge near home; stepping stones, a log or planks further out) and
// climb the hill tier by tier beside the falls (near home by staircases;
// further out a wall is climbed by a ladder, and on a volcano the first by a
// steam vent), to the spring: the summit. The chest's tree stands down on the
// island, off the way. On an island about boulders, the second wall is about
// two metres tall, its ledge wider, and the way up it a boulder pushed along
// the ledge to its foot (coast-boulders.js). The pools up on the hill are
// water: once the way is laid (so nothing in it moves), each is sunk into its
// ledge as a bowl you wade in and walk out of (coast-ground.js, `dips`); in the
// cold they are ice and stay as they are. Away from home an island may have more
// than one move, its own first: vines over the stream, then a ladder up a wall
// and a boulder at another (18.5c). Away from home the first fall is the way up
// the first tier: you swim it (coast-swim.js, ../swim.js), except where it is
// ice or the way up is a steam vent; and behind a fall further up there is a cave with gold in
// it (coast-caves.js, caveBehind), behind the ice too.
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { lerp, smoothstep } from '../../util.js';
import { formSdf } from '../../island-forms.js';
import { NoRoom } from './coast.js';
import { cross } from './coast-links.js';
import { GROUND } from './coast-ground.js';
import { inlandPlan, up, ringPoint, streamOf, segDist, INLAND_MODULES, ALL_BIOMES } from './inland.js';
import { boulderUp, STEP } from './coast-boulders.js';
import { caveBehind, BEHIND_WALL } from './coast-caves.js';
import { swimUp, SWIM } from './coast-swim.js';

const KINDS = ['round', 'kidney', 'lobed', 'teardrop', 'long'];
// n: how many tiers (one more on a big island); rise: how tall each wall above the first is; ring: how wide a tier's
// ledge is at the sides (behind the falls half again, under them half)
const DIALS = { easy: { n: 3, rise: [2.2, 2.6], ring: 5 }, medium: { n: 3, rise: [2.8, 3.4], ring: 4.8 }, hard: { n: 4, rise: [3, 3.6], ring: 4.6 } };
// The stream: how far from the hill's middle it starts (m, more on a big island), half its width, the pool it starts
// from, how far round from the landing it runs out to the sea (rad), and how near its head the first tier's face comes
// (and where you swim up that face: nearer, so that you wade to its foot).
const STREAM = { head: 18, w: [1.2, 1.7], pool: 2.6, turn: [1.1, 1.6], face: 1.4, wade: 0.9 };
// How much wider the ledge a boulder is pushed along is (m), on an island about boulders.
const FALLS_STEP = 1.6;
// How much narrower a ledge is under the falls than at the sides (a share of it): as a rule, where you come out of the
// fall you swam up, and where there is a cave behind the next one. And how wide the fall before a cave is (m).
const NARROW = 0.5, OUT = 0.12, BEFORE = 0.25, CURTAIN = 1.7;
// A pool up on the hill, sunk into its ledge: how deep its bed is in the middle (m, at most; and at most `slope` times its
// radius, so its sides are never steeper than about 38° and you can always walk out), and how far below the ground round it
// its water stands.
export const POOL = { deep: 0.65, slope: 0.5, below: 0.05 };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier], S = C.stream, head = S.pts[0];
  // the hill: round the island's deepest point, and close to the stream's head under the falls
  // (the wall a boulder is the step up: the second, or the third where the island's own move is a ladder, which is
  // then on the second, so that it is met first: 18.5c)
  const p0 = S.hill, aF = Math.atan2(head[1] - p0.z, head[0] - p0.x), stepAt = !C.about('boulder') ? -1 : C.own('ladder') ? 2 : 1;
  // (away from home the first fall is swum up, unless it is ice, or a vent is the way up)
  const swim = !easy && C.biome !== 'cold' && C.biome !== 'volcanic';
  // (the face comes down to the pool under the falls, and stands back from the sea elsewhere, with no corner between)
  const room = (x, z) => lerp(swim ? STREAM.wade : STREAM.face, GROUND.room, smoothstep(STREAM.pool + 2, STREAM.pool + 14, Math.hypot(x - head[0], z - head[1])));
  // (a meadow left round it for the chest's tree)
  const first = C.addHill(p0, Math.max(26, T.d(p0.x, p0.z) * 0.8), C.faceHeight() * 0.62, { room, wobble: 0.04, crown: stepAt === 1 ? 0 : 0.1 });
  if (first < 0) throw new NoRoom('no room for the hill');
  const tiers = [first], want = K.n + (size > 0.5 ? 1 : 0);
  // (away from home there is a cave behind the second fall, or the third where the second wall is a boulder's step)
  const caveAt = easy ? -1 : stepAt === 1 ? 2 : 1;
  while (tiers.length < want) {
    const P = T.hills[tiers[tiers.length - 1]];
    // (narrow under the falls, wide behind)
    // (on an island about boulders, the ledge a boulder is pushed along is wider, and the wall above it a boulder's step)
    const step = tiers.length === stepAt, ring = K.ring + (step ? FALLS_STEP : 0);
    const front = tiers.length === 1 && swim ? OUT : tiers.length === caveAt ? BEFORE : NARROW, wall = step ? STEP.wall : tiers.length === caveAt ? BEHIND_WALL : K.rise;
    const room = (x, z) => ring * (1 - front * Math.cos(Math.atan2(z - P.z, x - P.x) - aF));
    const c = { x: P.x, z: P.z };
    const h = C.addHill(c, P.Rmax, lerp(...wall, rng()), { on: tiers[tiers.length - 1], room, least: 3.4, wobble: 0.04, crown: tiers.length === stepAt - 1 ? 0 : tiers.length === want - 1 ? 0.15 : 0.05 });
    if (h < 0) break;
    tiers.push(h);
  }
  if (tiers.length < 3) throw new NoRoom('room for only ' + tiers.length + ' tiers');
  // the water: a fall down each tier's face under the spring, a pool on each ledge where it lands, and the spring
  const falls = tiers.map((h, i) => fallOf(T.hills[h], aF, i === caveAt ? CURTAIN : 1.1 + size * 0.5));
  for (let i = 1; i < tiers.length; i++) {
    const L = T.hills[tiers[i - 1]], F = falls[i], back = L.Rf(aF) - T.W - (F.x - L.x) * Math.cos(aF) - (F.z - L.z) * Math.sin(aF);
    // (with dry ground between the pool and the lip where you come out of the water)
    const r = i === 1 && swim ? Math.min(1.4, (back - (SWIM.land - T.W) - 0.7) / 2) : Math.min(1.8, back / 2 - 0.15);
    if (r < 0.9) throw new NoRoom('no ledge under a fall');
    F.pool = pool(C, F.x + Math.cos(aF) * (r + 0.1), F.z + Math.sin(aF) * (r + 0.1), r, L.top);
  }
  const Ht = T.hills[tiers[tiers.length - 1]], sp = Ht.Rf(aF) - T.W - 1.5;
  pool(C, Ht.x + Math.cos(aF) * sp, Ht.z + Math.sin(aF) * sp, 1.2, Ht.top, true);
  pool(C, head[0], head[1], STREAM.pool, 0, false, true);
  C.inland.falls.push(...falls);
  // keep the stairs off the falls: their bearings from each tier's middle
  const avoid = (h) => { const H = T.hills[h], F = falls[tiers.indexOf(h)]; return [Math.atan2(F.z - H.z, F.x - H.x)]; };
  // over the stream from where you land, somewhere between the hill and the sea
  const near = crossStream(C, S);
  if (swim) Object.assign(falls[0], swimUp(C, first, aF, -near, falls[1].pool), { swim: true });
  else up(C, first, { parts: !easy && T.hills[first].top - 2 > 4.6 ? 2 : 1, vent: true, avoid: avoid(first) });
  C.lantern();
  // up beside the falls, each flight on the other side of them from the last; one wall by a ladder further out
  let ladderAt = easy ? -1 : 1 + Math.floor(rng() * (tiers.length - 1));
  // (on an island with both, the ladder's wall is not the boulder's: before it where the ladder is the island's own, after it otherwise)
  if (stepAt === 2) ladderAt = 1;
  else if (stepAt === 1 && ladderAt === 1) ladderAt = 2;
  let cave = null, ledge = null;
  for (let i = 1; i < tiers.length; i++) {
    const side = i % 2 ? 1 : -1;
    let walked = null;
    for (const t of [1.2, 0.9, 1.6, 0.6]) {
      const at = ringPoint(C, tiers[i], aF + side * C.dir * t);
      if (at && !C.blocked(at.x, at.z) && T.path(C.pos, at, { on: C.on, blocked: C.blocked })) { C.walkTo(at); walked = C.walked; break; }
    }
    // (the cave behind this tier's fall, from the ledge you are on: rolled again a few times where it has no room)
    if (i === caveAt) {
      const P = C.inland.pools.find((q) => !q.sea && Math.abs(q.y - T.hills[tiers[i]].top) < 0.01), icy = C.biome === 'cold';
      cave = caveBehind(C, tiers[i], aF, falls[i].pool, { deep: P && !icy ? Math.min(POOL.deep, P.r * POOL.slope) : 0 });
      if (!cave && C.attempt < 12) throw new NoRoom('no room for a cave behind the fall');
      if (cave) { falls[i].cave = cave.id; ledge = { on: C.on, way: C.paths[C.paths.length - 1] }; }
    }
    const pushed = i === stepAt && C.has('boulder') && boulderUp(C, tiers[i], { keep: walked, avoid: avoid(tiers[i]) });
    if (i === stepAt && !pushed && C.own('boulder')) throw new NoRoom('no room for the boulder');
    if (!pushed) up(C, tiers[i], { parts: 1, wall: i === tiers.length - 1 ? 'mesa' : 'cliff', ladder: i === ladderAt, avoid: avoid(tiers[i]), keep: walked });
    if (i === tiers.length >> 1) C.lantern();
  }
  C.summit();
  C.chest([...C.spare(), ...C.onTop(first)]);
  // (and the way along the ledge to the cave still open, with the next flight up standing on it)
  if (cave) { const [a, b] = [ledge.way[0], ledge.way[ledge.way.length - 1]].map(([x, z]) => ({ x, z })); if (!T.path(a, b, { on: ledge.on, blocked: C.blocked })) throw new NoRoom('the way to the cave is blocked'); }
  if (!cave) C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
  // the pools up on the hill made water, now that the way is laid
  if (C.biome !== 'cold') for (const P of C.inland.pools) if (!P.sea) sink(C.T, P);
  for (const F of falls) { if (F.pool?.water != null) F.into = F.pool.water; delete F.pool; }
}

/** Sink pool P into the ground under it (T.dips): a bowl you wade in, its water a little below the ledge round it. */
function sink(T, P) {
  P.deep = Math.min(POOL.deep, P.r * POOL.slope);
  P.water = P.y - POOL.below;
  T.dips.push(P);
}

/** A fall down hill H's face at bearing a from its middle: { x, z (the lip), a, top, bottom, w }, and `into`: the water it falls into, where that is a pool sunk in a ledge. */
function fallOf(H, a, w) {
  const r = H.Rf(a) - 0.1;
  return { x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r, a, top: H.top, bottom: H.foot, w };
}

/**
 * A pool at (x, z) on ground `y` high (a walk goes round it); `spring`: where the water rises; `sea`: the stream's
 * head, which is the sea. Up on the hill, sink() makes it water once the way is laid. Returns it.
 */
function pool(C, x, z, r, y, spring = false, sea = false) {
  const P = { x, z, r, y, spring, sea };
  C.inland.pools.push(P);
  if (!sea) C.solids.push([x, z, r + 0.5]);
  return P;
}

/** Over the stream, square across it, between the hill and the sea, from the side you are on. Returns which side that was: 1 where bearings from the hill are greater than the stream's, or -1. */
function crossStream(C, S) {
  const { T } = C;
  const side = (p, i) => { const [ax, az] = S.pts[i], [bx, bz] = S.pts[i + 1]; return (bx - ax) * (p.z - az) - (bz - az) * (p.x - ax) > 0; };
  for (const f of [0.45, 0.6, 0.3, 0.75, 0.2]) {
    const q = along(S, f), i = q.i, [ax, az] = S.pts[i], [bx, bz] = S.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1;
    const nx = -(bz - az) / L, nz = (bx - ax) / L, mine = side(C.pos, i) ? 1 : -1;
    const bank = (sgn) => {
      for (let t = S.w + 1.5; t < S.w + 8; t += 0.25) { const p = { x: q.x + sgn * nx * t, z: q.z + sgn * nz * t }; if (T.walkable(p.x, p.z, -1) && T.levelAt(p.x, p.z) < 0 && T.d(p.x, p.z) >= GROUND.shore + 1.2 && !C.blocked(p.x, p.z)) return p; }
      return null;
    };
    const from = bank(mine), to = bank(-mine);
    if (!from || !to || C.B.pieces.some((p) => segDist(p.cx, p.cz, from, to) < (p.r || Math.hypot(p.hx, p.hz)) + 2.6)) continue;
    if (!T.path(C.pos, from, { on: C.on, blocked: C.blocked })) continue;
    C.walkTo(from);
    C.calm = { x: q.x, z: q.z, r: 12 };
    cross(C, to);
    return mine;
  }
  throw new NoRoom('nowhere to cross the stream');
}

/** The point a share `f` of the way along the stream's line, with its segment `i`. */
function along(S, f) {
  const lens = [];
  let total = 0;
  for (let i = 1; i < S.pts.length; i++) { const l = Math.hypot(S.pts[i][0] - S.pts[i - 1][0], S.pts[i][1] - S.pts[i - 1][1]); lens.push(l); total += l; }
  let s = f * S.dry;
  for (let i = 0; i < lens.length; i++) {
    if (s <= lens[i] || i === lens.length - 1) { const t = Math.min(1, s / lens[i]), [ax, az] = S.pts[i], [bx, bz] = S.pts[i + 1]; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, i }; }
    s -= lens[i];
  }
  return null;
}

/**
 * The stream as a water cut (coast-ground.js), from a pool near the island's
 * deepest point out to the sea some way round from where you land: [{ pts, w }, pool].
 */
function cuts(I, toLevel, k, rng, opts) {
  const sea = (x, z) => -formSdf(I, I.x + x / k, I.z + z / k) * k;
  let best = { x: 0, z: 0, d: -Infinity };
  for (let x = -I.r * k; x <= I.r * k; x += 3) for (let z = -I.r * k; z <= I.r * k; z += 3) {
    const d = sea(x, z) - Math.hypot(x, z) * 0.15;
    if (d > best.d) best = { x, z, d };
  }
  const size = Math.min(1, Math.max(0, ((I.r || 100) - 45) / 210)), turn = lerp(STREAM.turn[0], STREAM.turn[1], rng()) * (rng() < 0.5 ? -1 : 1);
  const a = opts.landingAngle + turn, hd = STREAM.head + size * 8, L = I.r * k * 1.5, bend = (rng() - 0.5) * 0.5;
  const pts = [0, 0.25, 0.5, 0.75, 1].map((s) => { const r = hd + (L - hd) * s, b = a + bend * s; return [best.x + Math.cos(b) * r, best.z + Math.sin(b) * r]; });
  // (how far along it the land runs out: where along the line the coast is)
  let dry = 0;
  for (let s = 0; s < L - hd; s += 1) { const r = hd + s, b = a + bend * (s / (L - hd)); if (sea(best.x + Math.cos(b) * r, best.z + Math.sin(b) * r) < 0) break; dry = s; }
  return [{ pts, w: lerp(STREAM.w[0], STREAM.w[1], rng()), hill: { x: best.x, z: best.z }, dry }, { x: pts[0][0], z: pts[0][1], r: STREAM.pool }];
}

const layout = inlandPlan({ salt: 0xfa11, kinds: KINDS, deep: 32, cuts }, (C) => {
  C.stream = streamOf(C.T.cuts[0]);
  build(C);
});

/** The Falls plan (plans.js). */
export const FALLS = { name: 'falls', lv: 11, can: ['ladder', 'vine', 'boulder'], more: { vine: ['ladder', 'boulder'], ladder: ['boulder'], boulder: ['ladder'] }, kinds: KINDS, biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES, layout };
