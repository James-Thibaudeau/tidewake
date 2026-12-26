// What lives at a dive site (Phase 23.5): who lives at which kind of site, and
// where on a site each one is put. What they do is dive-creatures.js; how they
// look, dive-life-art.js. Pure: no three.js and no DOM, so tools/check.mjs lays
// them out in Node.
//
// Eight have a card in the Sightings log, made by walking close (CREATURES):
//   shoal         silver fish over the way, that part round you   reef, kelp, the court
//   ray           on the sand; it lifts off, flies a round and settles   reef, a wreck in warm water
//   octopus       on a rock, the rock's colour; then red, then gone   kelp, wreck, the court
//   seahorses     in a clump of weed                               reef
//   clam          a giant clam, which shuts                        reef
//   turtleAsleep  a turtle asleep under a ledge                    reef
//   seal          comes to look at you                             under the ice
//   eye           down the dark, at the lip of the Deep: hidden until seen
// Two get in the way, by the crabs' and gulls' rules (critters.js: a bump is
// ctl.knock() and nothing more):
//   jelly   jellyfish drifting up and down a line across the way: wait for the
//           gap, walk round the line's end, or jump over
//   moray   in a hole beside the way; it snaps only at whoever stands still on
//           its doorstep, and pushes them straight out from the hole
//
// level.life = { list, jellies, morays, solids }
//   list     [{ id, kind, x, y, z, yaw, gy, from: { x, y, z }, … }]: the eight;
//            gy the sand's height where you stand to see it, `from` a spot on
//            the way with plain sand between it and the creature
//   jellies  [{ id, ax, az, bx, bz, y, n, start }]: a line, and how many on it
//   morays   [{ id, x, y, z, fx, fz, dx, dz }]: the hole, the way it faces
//            (fx, fz), and the middle of its doorstep (dx, dz)
//   solids   colliders for what you can't walk through (the clam, the octopus's
//            rock, the turtle's ledge, the moray's rock): the level adds them
// placeLife runs after the site is laid out and validated, with dice of its
// own, so no site's layout moves. What keeps it gentle is where they are put:
// a bump can only happen with plain sand all round, further than it can carry
// you (DIVE.life.reach), clear of cracks, of everything you climb, of currents,
// bells and the hose's edge (clearSea). A site's own list (`site.life`: the
// test tank's) says what it has in place of its kind's.
import { mulberry32, TAU } from '../util.js';
import { DIVE } from '../config.js';
import { cyl } from './shapes.js';
import { colliderPlan, insidePoly } from './kit.js';
import { warmWater } from '../dive-rules.js';

// The eight with a card (the Sightings log's UNDER, sightings.js, in the same order): the kinds of site each lives
// at; `warm`: only in warm water (a reef garden's always is); `off`: how far from the way it is put (m); `solid`:
// the radius of what it sits in or under, if you can't walk through it; `keep`: how far others keep from it.
export const CREATURES = {
  shoal: { kinds: ['reef', 'kelp', 'court'], off: [0.4, 1.8], keep: 2.5 },
  ray: { kinds: ['reef', 'wreck'], warm: true, off: [2.2, 3.4], keep: 3 },
  octopus: { kinds: ['kelp', 'wreck', 'court'], off: [2.5, 3.6], solid: 0.55, keep: 2.5 },
  seahorses: { kinds: ['reef'], warm: true, off: [1.9, 2.8], keep: 2 },
  clam: { kinds: ['reef'], warm: true, off: [2.6, 3.6], solid: 0.7, keep: 2.5 },
  turtleAsleep: { kinds: ['reef'], warm: true, off: [2.9, 4], solid: 0.9, keep: 2.5 },
  seal: { kinds: ['ice'], off: [0, 1], keep: 2 },
  eye: { kinds: ['deep'], hidden: true, keep: 3 },
};
export const CARDS = Object.keys(CREATURES);
// The two that get in the way.
export const BUMPERS = { jelly: { kinds: ['reef', 'kelp', 'wreck', 'ice', 'court'] }, moray: { kinds: ['reef', 'kelp', 'wreck', 'court'], solid: 0.5 } };
// The living sea's kinds that may pass overhead (sightings.js EVENTS).
export const OVERHEAD = ['whale', 'dolphins', 'turtles'];
const MORAY_OFF = 1.55;   // the moray's hole is this far from the middle of the way
const SALT = 0x71fe5a;

/** Does `kind` of creature live at site `s` ({ kind, x?, z? })? */
export function livesAt(kind, s) {
  const C = CREATURES[kind] || BUMPERS[kind];
  if (!C || !C.kinds.includes(s.kind)) return false;
  return !C.warm || s.kind === 'reef' || (s.x != null && warmWater(s.x, s.z));
}

/** What site `s` has: { cards: [kinds], jelly: lines, each: jellyfish on a line, moray: holes }. Its own list (`s.life`), or its kind's. */
export function lifeFor(s, P = DIVE) {
  if (s.life) return s.life;
  const F = P.life, band = F.jelly.lines[s.band] != null ? s.band : 'medium';
  return {
    cards: CARDS.filter((k) => livesAt(k, s)),
    jelly: livesAt('jelly', s) ? F.jelly.lines[band] : 0, each: F.jelly.each[band],
    moray: livesAt('moray', s) ? F.moray.count[band] : 0,
  };
}

/**
 * Which of the living sea's creatures passes overhead on a dive: the one out
 * there (`live`: { kind, x, z }, sea-events.js) if it is a whale, dolphins or
 * turtles within DIVE.life.ship m of the ship as you go over; else null.
 */
export function overheadFor(live, boat, P = DIVE) {
  if (!live || !OVERHEAD.includes(live.kind) || !boat) return null;
  return Math.hypot(live.x - boat.x, live.z - boat.z) <= P.life.ship ? live.kind : null;
}

/** How far round a jellyfish's line, and the moray's doorstep, the sand has to be clear. */
export const jellyClear = (P = DIVE) => P.life.jelly.touch + P.life.reach + P.life.margin;
export const morayClear = (P = DIVE) => P.life.moray.r + P.life.margin;

// ------------------------------------------------------------------ geometry
function toSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
/** How far (x, z) is from footprint `foot` (0 inside it). */
function footDist(foot, x, z) {
  if (insidePoly(foot, x, z)) return 0;
  let d = Infinity;
  for (let i = 0, j = foot.length - 1; i < foot.length; j = i++) d = Math.min(d, toSeg(x, z, foot[j][0], foot[j][1], foot[i][0], foot[i][1]));
  return d;
}

/** What placing needs to know of a site, worked out once. */
function survey(L, P) {
  const R = L.route, plans = L.colliders.map(colliderPlan), segs = [];
  for (let i = 1; i < R.length; i++) segs.push([R[i - 1], R[i]]);
  for (const b of L.branches || []) for (let i = 1; i < b.nodes.length; i++) segs.push([b.nodes[i - 1], b.nodes[i]]);
  const S = {
    L, P, plans, segs,
    /** The distance from (x, z) to the way (and the branch to the cosmetic chest). */
    way: (x, z) => segs.reduce((d, [a, b]) => Math.min(d, toSeg(x, z, a.x, a.z, b.x, b.z)), Infinity),
    /** Is anything solid within `r` of (x, z), between `lo` and `hi` m above the sand at `y`? */
    solid: (x, z, r, y, lo = -0.5, hi = 2.5) => plans.some((pl) => pl.y1 > y + lo && pl.y0 < y + hi && x > pl.x0 - r && x < pl.x1 + r && z > pl.z0 - r && z < pl.z1 + r && footDist(pl.foot, x, z) < r),
    /** Is the sand within `r` of (x, z) there, and level with `y`? */
    flat: (x, z, r, y) => {
      for (let k = 0, n = Math.max(6, Math.ceil(r * 5)); k <= n; k++) {
        const a = (k / n) * TAU, q = k === n ? 0 : r, g = L.groundAt(x + Math.cos(a) * q, z + Math.sin(a) * q);
        if (!Number.isFinite(g) || Math.abs(g - y) > 0.45) return false;
      }
      return true;
    },
    crack: (x, z, r) => (L.cracks || []).some((c) => Math.abs((x - c.x) * c.dx + (z - c.z) * c.dz) < c.half + r && Math.abs(-(x - c.x) * c.dz + (z - c.z) * c.dx) < c.len + r),
    hose: (x, z, r) => Math.hypot(x - L.line.x, z - L.line.z) + r <= L.hose.reach - P.hose.edge,
    bell: (x, z, r) => (L.bells || []).some((b) => Math.hypot(b.x - x, b.z - z) < r + (b.r ?? P.bell.r)),
    coin: (x, z, r) => [...(L.coins || []), ...(L.chests || []), L.chest, L.vault].some((c) => c && Math.hypot(c.x - x, c.z - z) < r),
    gust: (x, z, r, y) => (L.gusts || []).some((g) => g.y - 1 < y + 2.5 && g.y + g.up > y - 0.5 && Math.hypot(g.x - x, g.z - z) < r + Math.hypot(g.along, g.across) + 0.5),
    climb: (x, z, r, y) => (L.ladders || []).some((l) => Math.abs(l.y0 - y) < 2.5 && Math.hypot(l.x - x, l.z - z) < r + 1.2),
  };
  return S;
}

/**
 * Is everything within `reach` m of the line from a to b (a point, if they are
 * the same) plain sand at about y0: no crack, nothing solid, no current, bell,
 * stalk or chain, inside the hose and not where you arrive? This is what makes
 * a bump there safe (as critters.js's clearGround does ashore).
 */
export function clearSea(L, ax, az, bx, bz, reach, y0, P = DIVE, S = survey(L, P)) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 0.5));
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
    if (!S.hose(x, z, reach) || S.solid(x, z, reach, y0) || S.gust(x, z, reach, y0) || S.bell(x, z, reach) || S.climb(x, z, reach, y0) || S.crack(x, z, reach)) return false;
    if (Math.hypot(x - L.spawn.x, z - L.spawn.z) < reach + 1.5) return false;
  }
  const x0 = Math.min(ax, bx) - reach, x1 = Math.max(ax, bx) + reach, z0 = Math.min(az, bz) - reach, z1 = Math.max(az, bz) + reach;
  for (let x = x0; x <= x1 + 1e-6; x += 0.5) for (let z = z0; z <= z1 + 1e-6; z += 0.5) {
    if (toSeg(x, z, ax, az, bx, bz) > reach) continue;
    const g = L.groundAt(x, z);
    if (!Number.isFinite(g) || Math.abs(g - y0) > 0.5) return false;
  }
  return true;
}

// -------------------------------------------------------------------- placing
/**
 * Where site L's creatures go (level.life), from its layout. Jellyfish first
 * (they are the ones in your way), then the moray, then the eight, each where
 * there is room. Its own dice: nothing else about the site changes.
 */
export function placeLife(L, P = DIVE) {
  const s = L.site, want = lifeFor(s, P), F = P.life, S = survey(L, P), R = L.route;
  const rng = mulberry32(((s.seed >>> 0) ^ SALT) >>> 0);
  const life = { list: [], jellies: [], morays: [], solids: [], want };
  const kept = []; // [ax, az, bx, bz, r]: where something lives already, or may bump you to (a line and how far round it)
  const taken = (x, z, r) => kept.some(([ax, az, bx, bz, kr]) => toSeg(x, z, ax, az, bx, bz) < kr + r);
  // the stretches of the way walked on the sand, longest first, then by the dice
  const walks = [];
  for (let i = 1; i < R.length; i++) {
    const A = R[i - 1], B = R[i], len = Math.hypot(B.x - A.x, B.z - A.z);
    if (A.type !== 'ground' || B.type !== 'ground' || A.crack || B.crack || B.edge !== 'walk' || len < 2.5 || Math.abs(A.y - B.y) > 0.5) continue;
    walks.push({ i, A, B, len, ux: (B.x - A.x) / len, uz: (B.z - A.z) / len, k: rng() });
  }
  const order = (list) => [...list].sort((a, b) => a.k - b.k);
  const at = (w, t, side = 0) => ({ x: w.A.x + w.ux * w.len * t - w.uz * side, z: w.A.z + w.uz * w.len * t + w.ux * side });

  // ---- jellyfish: a line across a walk, with clear sand all round it
  const J = F.jelly, jr = jellyClear(P);
  for (const w of [...walks].sort((a, b) => b.len - a.len)) {
    if (life.jellies.length >= (want.jelly || 0)) break;
    if (w.len < 2 * (J.touch + 1.1)) continue; // (the ends of the walk are where you stop: out of a jellyfish's reach)
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) {
      const m = at(w, t), a = at(w, t, -J.half), b = at(w, t, J.half), y = L.groundAt(m.x, m.z);
      if (Math.min(t, 1 - t) * w.len < J.touch + 1.1 || taken(m.x, m.z, J.half + 2)) continue;
      if (!clearSea(L, a.x, a.z, b.x, b.z, jr, y, P, S)) continue;
      life.jellies.push({ id: 'jelly' + life.jellies.length, ax: a.x, az: a.z, bx: b.x, bz: b.z, y, n: want.each || 1, start: rng(), at: w.i });
      kept.push([a.x, a.z, b.x, b.z, jr]);
      break;
    }
  }

  // ---- the moray: a hole beside a walk, its doorstep on the way, the sand it pushes you onto clear
  const M = F.moray, mr = BUMPERS.moray.solid;
  for (const w of order(walks)) {
    if (life.morays.length >= (want.moray || 0)) break;
    if (w.len < 2 * (M.r + 0.9)) continue; // (the ends of the walk, where you may stop, are off its doorstep)
    for (const side of rng() < 0.5 ? [1, -1] : [-1, 1]) {
      const h = at(w, 0.5, side * MORAY_OFF), y = L.groundAt(h.x, h.z), fx = w.uz * side, fz = -w.ux * side;
      if (!Number.isFinite(y)) continue;
      const dx = h.x + fx * (MORAY_OFF - 0.35), dz = h.z + fz * (MORAY_OFF - 0.35);
      if (taken(h.x, h.z, 5) || S.coin(h.x, h.z, mr + 0.5) || !S.flat(h.x, h.z, mr + 0.3, y) || S.solid(h.x, h.z, mr + 0.7, y)) continue;
      if (R.some((n) => Math.hypot(n.x - dx, n.z - dz) < M.r + 0.5)) continue;
      if (!clearSea(L, dx, dz, dx + fx * F.reach, dz + fz * F.reach, morayClear(P), y, P, S)) continue;
      life.morays.push({ id: 'moray' + life.morays.length, x: h.x, y, z: h.z, fx, fz, dx, dz, at: w.i });
      life.solids.push({ ...cyl(h.x, h.z, mr, y - 0.3, y + 0.55, 'stone'), life: 'moray' });
      kept.push([dx, dz, dx + fx * F.reach, dz + fz * F.reach, morayClear(P)], [h.x, h.z, h.x, h.z, 2.5]);
      break;
    }
  }

  // ---- the eight: beside a walk (or over it), on level sand clear of everything, with a straight walk to it
  const walkTo = (p, q, stop) => {
    const d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(d / 0.4);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
      if (d * (1 - t) < stop) break;
      if (!Number.isFinite(L.groundAt(x, z)) || S.solid(x, z, 0.45, L.groundAt(x, z))) return false;
    }
    return true;
  };
  // (and beside any spot on the sand the way passes: round it, as if a walk ran through it each way)
  const spots = [];
  R.forEach((n, i) => { if (n.type === 'ground' && !n.crack && i) for (let k = 0; k < 4; k++) { const a = rng() * TAU; spots.push({ i, A: n, B: n, len: 0, ux: Math.cos(a), uz: Math.sin(a), k: rng() }); } });
  const places = [...order(walks), ...order(spots)];
  const beside = (kind, fits) => {
    const C = CREATURES[kind], r = C.solid || 0;
    for (const w of places) for (const t of w.len ? [0.5, 0.25, 0.75] : [0]) for (const side of rng() < 0.5 ? [1, -1] : [-1, 1]) {
      const off = C.off[0] + rng() * (C.off[1] - C.off[0]), p = at(w, t, side * off), y = L.groundAt(p.x, p.z), on = at(w, t);
      if (!Number.isFinite(y) || taken(p.x, p.z, r + 0.4) || !S.hose(p.x, p.z, 2)) continue;
      if (Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z) < 4 || S.bell(p.x, p.z, 1.5) || S.crack(p.x, p.z, r + 1) || !S.flat(p.x, p.z, r + 0.6, y)) continue;
      if (r && (S.way(p.x, p.z) < r + 1.5 || S.solid(p.x, p.z, r + 0.7, y) || S.coin(p.x, p.z, r + 0.6) || S.gust(p.x, p.z, r, y))) continue;
      if (!walkTo(on, p, r + F.near[kind] * 0.5)) continue;
      const c = { id: kind, kind, x: p.x, y, z: p.z, gy: y, yaw: Math.atan2(on.x - p.x, on.z - p.z), sx: -w.uz * side, sz: w.ux * side, from: { x: on.x, y: L.groundAt(on.x, on.z), z: on.z }, at: w.i };
      if (fits && !fits(c)) continue;
      return c;
    }
    return null;
  };
  const makers = {
    // (a shoal hangs over the way: nothing solid among the fish)
    shoal: () => beside('shoal', (c) => { c.r = 1.5; c.y += 1.3; return !S.solid(c.x, c.z, c.r + 0.4, c.gy, 0.2, 3.2); }),
    // (a ray's round, when it lifts off: a circle beside it, away from the way, with nothing solid in it)
    ray: () => beside('ray', (c) => {
      c.round = 2.2;
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, x = c.x + c.sx * c.round * (1 - Math.cos(a)) + c.sz * c.round * Math.sin(a), z = c.z + c.sz * c.round * (1 - Math.cos(a)) - c.sx * c.round * Math.sin(a); if (S.solid(x, z, 0.9, c.gy, 0, 2.6)) return false; }
      return true;
    }),
    octopus: () => beside('octopus'),
    seahorses: () => beside('seahorses', (c) => !S.solid(c.x, c.z, 0.8, c.gy)),
    clam: () => beside('clam'),
    turtleAsleep: () => beside('turtleAsleep'),
    // (a seal keeps a ring of open water over the way: the widest that clears the berg)
    seal: () => beside('seal', (c) => {
      for (const ring of [F.seal.ring, 5.5, 4, 3]) {
        let ok = true;
        for (let k = 0; k < 16 && ok; k++) { const a = (k / 16) * TAU; ok = !S.solid(c.x + Math.cos(a) * ring, c.z + Math.sin(a) * ring, 0.8, c.gy, F.seal.high - 1, F.seal.high + 1); }
        if (ok) { c.ring = ring; return true; }
      }
      return false;
    }),
    // (the eye is down the dark: the lip of the Deep lays its own (L.eye); the test tank's is down its first crack, seen from the edge)
    eye: () => {
      if (L.eye) return { ...L.eye };
      const k = (L.cracks || [])[0], i = R.findIndex((n) => n.crack);
      if (!k || i < 1) return null;
      const A = R[i - 1];
      return { id: 'eye', kind: 'eye', x: k.x, y: A.y - 3.4, z: k.z, gy: A.y, yaw: Math.atan2(A.x - k.x, A.z - k.z), w: Math.min(1.5, k.half * 1.5), from: { x: A.x, y: A.y, z: A.z }, at: i - 1 };
    },
  };
  // (what needs most room first; the list keeps the order asked for)
  const first = ['eye', 'turtleAsleep', 'clam', 'octopus', 'ray', 'seal', 'seahorses', 'shoal'];
  for (const kind of [...(want.cards || [])].sort((a, b) => first.indexOf(a) - first.indexOf(b))) {
    const c = makers[kind]?.();
    if (!c) continue;
    life.list.push(c);
    kept.push([c.x, c.z, c.x, c.z, CREATURES[kind].keep]);
    const r = CREATURES[kind].solid;
    if (r) life.solids.push({ ...cyl(c.x, c.z, r, c.gy - 0.3, c.gy + (kind === 'turtleAsleep' ? 0.95 : 0.6), 'stone'), life: kind });
  }
  life.list.sort((a, b) => CARDS.indexOf(a.kind) - CARDS.indexOf(b.kind));
  return life;
}
