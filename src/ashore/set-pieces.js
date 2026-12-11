// Set pieces (Phase 18.4): the one thing you remember an island by. Each
// ordinary island has one (a windmill, a ruined lighthouse, a ring of standing
// stones…), standing where its plan puts the top, or down in the ravine or the
// hole on a Gorge or a Sinkhole. It is seen from the sea as a small model on
// the island (world.js, set-piece-art.js), and once you've been ashore the
// chart's card for the island says what it is (set-piece-text.js).
//
// Here are the rules, pure (no three.js) so tools/check.mjs runs them in Node:
// - SET_PIECES: each kit, the biomes and plans it fits, how much ground it
//   takes (`r`, and `keep`: what grows keeps this far off), and what you bump
//   into (`solids`, in its own space: +z is its front, which faces the way you
//   come up). set-piece-art.js draws each one to these numbers.
// - assignPieces: which kit each ordinary island of a sea has (`I.piece`), with
//   no dice: island by island, the ones with fewest kits to choose from first,
//   each taking a kit no island within APART has, the one its biome has least
//   of (its seed breaks a tie). world.js calls it once the world is made.
// - placePiece: where on a laid-out level it stands (layout.piece), called by
//   modules.js last of all, after the crabs, the gulls and the flower, and with
//   no dice: nothing else on the island moves, so no island needs a new `lv`.
//   It stands on level, dry ground near the top (or the floor), clear of the
//   way, the lanterns, the coins, the gold, the vault, the chest, the flower,
//   the crabs' lines and the gulls' patches, and a plain walk from the way
//   (`stand` and `from`: where you stand to look at it, and the point of the
//   way you walk there from).
import { TAU, clamp, lerp } from '../util.js';
import { cyl, obox } from './shapes.js';
import { toWorld } from './stairs.js';
import { colliderPlan, insidePoly, nearPlan } from './kit.js';
import { onCrabLine, clearGround } from './critters.js';
import { planFor } from './plans.js';
import { ordinaryIsland } from './island-moves.js';

// Every plan, for the kits that fit all of them.
const ALL = ['climb', 'ring', 'twin', 'islets', 'spine', 'horn', 'cove', 'tower', 'terraces', 'gorge', 'sinkhole', 'falls'];
const BUT = (...not) => ALL.filter((p) => !not.includes(p));
// Plans whose set piece stands halfway, down on the floor (in the ravine, in the hole), where there's room.
export const LOW = ['gorge', 'sinkhole'];

// A solid, in a kit's own space: cyl [x, z, r, h], or box [x, z, hx, hz, h, turn] (turn about y, radians).
const c = (x, z, r, h) => ({ cyl: [x, z, r, h] });
const b = (x, z, hx, hz, h, turn = 0) => ({ box: [x, z, hx, hz, h, turn] });

// The standing stones: five round a flat altar, the front left open.
const STONES = [0, 1, 2, 3, 4].map((i) => ({ a: Math.PI / 2 + ((i + 0.5) / 5.5) * TAU + 0.3, h: [2.2, 1.9, 2.5, 1.85, 2.05][i] }));
export const STONE_RING = 2.2;
// The basalt organ: columns in two rows across the back, tallest in the middle (x, z, r, h).
export const ORGAN = [
  [-1.6, -0.3, 0.36, 1.9], [-1.0, -0.55, 0.42, 2.7], [-0.35, -0.7, 0.45, 3.9], [0.3, -0.7, 0.45, 4.6], [0.95, -0.55, 0.42, 3.4], [1.55, -0.3, 0.38, 2.3],
  [-1.25, 0.25, 0.34, 1.95], [-0.6, 0.05, 0.4, 2.4], [0.05, 0.0, 0.4, 3.0], [0.7, 0.05, 0.38, 2.6], [1.3, 0.3, 0.34, 2.0],
];
// The whale's bones: rib pairs along the spine (x), their feet out to either side (z).
export const RIBS = [-1.35, -0.6, 0.15, 0.9];
export const RIB_SPAN = 1.15;
// The hot spring's rim: rocks round a pool.
export const RIM = { n: 9, r: 1.75, rock: 0.42, h: [0.55, 0.62, 0.5, 0.6, 0.66, 0.52, 0.58, 0.64, 0.5] };

/**
 * The kits. biomes, plans: what it fits. r: the ground it takes (a circle round
 * its middle, level and clear); keep: what grows stays outside this; tall: how
 * high it stands (m, ashore), for the camera and the gallery. solids: what you
 * bump into, in its own space (+z its front).
 */
export const SET_PIECES = {
  windmill: { biomes: ['temperate', 'rocky'], plans: BUT('gorge', 'sinkhole'), r: 1.7, keep: 3.8, tall: 7.4,
    solids: [c(0, 0, 1.45, 5.7)] },
  lighthouse: { biomes: ['temperate', 'rocky', 'cold', 'tropical'], plans: BUT('gorge', 'sinkhole'), r: 1.9, keep: 2.8, tall: 6.6,
    solids: [c(0, 0, 1.5, 6.4)] },
  stones: { biomes: ['temperate', 'rocky', 'cold', 'volcanic'], plans: ALL, r: 2.75, keep: 3.2, tall: 2.5,
    solids: [...STONES.map((s) => b(Math.cos(s.a) * STONE_RING, Math.sin(s.a) * STONE_RING, 0.26, 0.4, s.h, -s.a)), b(0, 0, 0.75, 0.45, 0.42)] },
  bones: { biomes: ['tropical', 'cold', 'rocky', 'temperate'], plans: BUT('tower'), r: 2.6, keep: 3.1, tall: 2.6,
    solids: [b(1.95, 0, 0.5, 0.45, 0.85), ...RIBS.flatMap((x) => [c(x, RIB_SPAN, 0.17, 2.2), c(x, -RIB_SPAN, 0.17, 2.2)])] },
  bell: { biomes: ['temperate', 'tropical', 'rocky', 'cold'], plans: BUT('sinkhole'), r: 1.45, keep: 2.2, tall: 3.1,
    solids: [c(-1.05, 0, 0.17, 2.9), c(1.05, 0, 0.17, 2.9)] },
  spring: { biomes: ['volcanic', 'cold'], plans: ALL, r: 2.3, keep: 2.8, tall: 0.7,
    solids: RIM.h.map((h, i) => c(Math.cos((i / RIM.n) * TAU) * RIM.r, Math.sin((i / RIM.n) * TAU) * RIM.r, RIM.rock, h)) },
  organ: { biomes: ['volcanic', 'rocky', 'cold'], plans: ALL, r: 2.2, keep: 2.8, tall: 4.6,
    solids: ORGAN.map(([x, z, r, h]) => c(x, z, r, h)) },
  clam: { biomes: ['tropical'], plans: BUT('tower'), r: 1.8, keep: 2.4, tall: 1.6,
    solids: [c(0, 0.15, 1.3, 0.6), b(0, -0.95, 1.2, 0.28, 1.55)] },
};
export const PIECE_KINDS = Object.keys(SET_PIECES);

/** Does kit `k` fit an island of this biome on this plan? */
export const fits = (k, biome, plan) => !!SET_PIECES[k] && SET_PIECES[k].biomes.includes(biome) && SET_PIECES[k].plans.includes(plan);

// ------------------------------------------------------------- who has what
// No two islands within this many metres have the same set piece.
export const APART = 1500;
const hashOf = (I) => Math.imul((I.seed | 0) ^ 0x2c1b3c6d, 2246822519) >>> 0;

/** The kits that fit island I (by its biome and its plan). */
export function piecesFor(I, plan = planFor(I).plan) {
  return PIECE_KINDS.filter((k) => fits(k, I.biome, plan));
}

/**
 * Every ordinary island's set piece, as `I.piece` (null on any other island).
 * `planOf(I)` is its plan's name. Changes the islands in place; draws no dice.
 */
export function assignPieces(islands, planOf = (I) => planFor(I).plan) {
  const list = islands.filter((I) => { I.piece = null; return ordinaryIsland(I); });
  const open = new Map(list.map((I) => [I, piecesFor(I, planOf(I))]));
  const used = {};
  const order = list.slice().sort((a, b) => open.get(a).length - open.get(b).length || a.id - b.id);
  for (const I of order) {
    const ways = open.get(I);
    if (!ways.length) continue;
    const near = list.filter((J) => J !== I && J.piece && Math.hypot(J.x - I.x, J.z - I.z) < APART);
    let free = ways.filter((k) => !near.some((J) => J.piece === k));
    // (none free: the one whose nearest twin is furthest off; tools/check.mjs says so)
    if (!free.length) {
      const gap = (k) => Math.min(...list.filter((J) => J !== I && J.piece === k).map((J) => Math.hypot(J.x - I.x, J.z - I.z)));
      free = [ways.reduce((a, k) => (gap(k) > gap(a) ? k : a), ways[0])];
    }
    const count = (k) => used[I.biome + ':' + k] || 0, least = Math.min(...free.map(count)), tied = free.filter((k) => count(k) === least);
    I.piece = tied[hashOf(I) % tied.length];
    used[I.biome + ':' + I.piece] = count(I.piece) + 1;
  }
  return islands;
}

/** Island I's set piece: the world's (I.piece), or for a made-up island one that fits, by its seed. */
export function pieceOf(I, plan = planFor(I).plan) {
  if (I.piece !== undefined) return I.piece;
  const ways = piecesFor(I, plan);
  return ways.length ? ways[hashOf(I) % ways.length] : null;
}

// ------------------------------------------------------------- where it stands
/** Kit k's solids at (x, y, z), turned by rot (its +z towards (sin rot, cos rot)), as colliders. */
export function pieceSolids(k, x, y, z, rot) {
  return SET_PIECES[k].solids.map((s) => {
    if (s.cyl) { const [lx, lz, r, h] = s.cyl, [wx, wz] = toWorld(lx, lz, rot); return cyl(x + wx, z + wz, r, y - FOOTING, y + h, 'stone'); }
    const [lx, lz, hx, hz, h, turn] = s.box, [wx, wz] = toWorld(lx, lz, rot);
    return obox(x + wx, y + (h - FOOTING) / 2, z + wz, hx, (h + FOOTING) / 2, hz, rot + turn, 'stone');
  });
}

// How far a kit's footing goes down into the ground (it stands on the lowest ground under it, so the ground under its
// highest side may stand this much over its foot), and how far the ground under it may rise and fall.
export const FOOTING = 1;
const SLOPE = 0.8;
// Walking to it: the grid the walk is looked for on (m), and the most a cell's step of it may rise or fall.
const CELL = 1, STEP = 0.5;

/** The nearest distance from (x, z) to the line from a to b. */
function toSeg(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
const toLine = (w, x, z) => { let d = Infinity; for (let i = 1; i < w.length; i++) d = Math.min(d, toSeg(x, z, w[i - 1][0], w[i - 1][1], w[i][0], w[i][1])); return w.length === 1 ? Math.hypot(x - w[0][0], z - w[0][1]) : d; };

/**
 * Where on the floor a Gorge's or a Sinkhole's set piece is wanted: the way's
 * lowest point after it has climbed (the ravine, the hole), or null.
 */
export function floorOf(L) {
  let top = -Infinity, best = null, deep = 2;
  for (const n of L.route) {
    if (!Number.isFinite(n.y)) continue;
    top = Math.max(top, n.y);
    if (n.type === 'ground' && top - n.y > deep) { deep = top - n.y; best = { x: n.x, y: n.y, z: n.z }; }
  }
  return best;
}

/**
 * The ground you can walk to from the way: a grid of CELL m over the whole
 * level, flooded from every point of its walks, a step at a time on dry open
 * ground that rises or falls no more than STEP a cell, never beside water or a
 * drop, nor in anything standing. `reach(x, z)` is the way there, [[x, z], …]
 * from a point of the walks to (x, z) (pulled straight where it can be), or null.
 */
function walkable(L, plans, pools) {
  const T = L.T, half = (T.Rt || 120) * 1.05, n = Math.ceil((2 * half) / CELL) + 1, x0 = -half, z0 = -half;
  const at = (i, j) => [x0 + i * CELL, z0 + j * CELL];
  const H = new Float32Array(n * n), ok = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [x, z] = at(i, j); H[j * n + i] = T.groundAt(x, z); }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i, h = H[k];
    if (!(h >= 0.6)) continue;
    // (nothing beside it lower than a step, or water)
    let edge = false;
    for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) if (!(H[k + d] >= h - 1)) edge = true;
    if (!edge) ok[k] = 1;
  }
  // anything standing over a cell (a wall, a trunk, a rock), with room for you round it
  const cellOf = (x, z) => { const i = Math.round((x - x0) / CELL), j = Math.round((z - z0) / CELL); return i > 0 && j > 0 && i < n - 1 && j < n - 1 ? j * n + i : -1; };
  const pad = 0.6;
  for (const pl of plans) {
    for (let i = Math.max(1, Math.floor((pl.x0 - pad - x0) / CELL)); i <= Math.min(n - 2, Math.ceil((pl.x1 + pad - x0) / CELL)); i++) {
      for (let j = Math.max(1, Math.floor((pl.z0 - pad - z0) / CELL)); j <= Math.min(n - 2, Math.ceil((pl.z1 + pad - z0) / CELL)); j++) {
        const k = j * n + i, h = H[k], [x, z] = at(i, j);
        if (!ok[k] || pl.y1 <= h + 0.15 || pl.y0 >= h + 1.7) continue;
        if ([[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]].some(([a, b]) => insidePoly(pl.foot, x + a, z + b))) ok[k] = 0;
      }
    }
  }
  for (let k = 0; k < n * n; k++) {
    if (!ok[k]) continue;
    const [x, z] = at(k % n, Math.floor(k / n));
    if ((L.snow && T.groundTag(x, z) === 'ice') || pools.some((P) => (P.r != null ? Math.hypot(P.x - x, P.z - z) < P.r + 0.6 : x > P.x0 - 0.6 && x < P.x1 + 0.6 && z > P.z0 - 0.6 && z < P.z1 + 0.6))) ok[k] = 0;
  }
  // flood from the walks
  const from = new Int32Array(n * n).fill(-1), seed = new Map(), queue = [];
  for (const w of L.walks || []) for (let s = 1; s < w.length; s++) {
    const len = Math.hypot(w[s][0] - w[s - 1][0], w[s][1] - w[s - 1][1]), m = Math.max(1, Math.ceil(len / (CELL * 0.5)));
    for (let t = 0; t <= m; t++) {
      const x = lerp(w[s - 1][0], w[s][0], t / m), z = lerp(w[s - 1][1], w[s][1], t / m), k = cellOf(x, z);
      if (k < 0 || !ok[k] || from[k] >= 0 || Math.abs(T.groundAt(x, z) - H[k]) > 0.3) continue;
      from[k] = k; seed.set(k, [x, z]); queue.push(k);
    }
  }
  // (no ledge inside a step: the ground between two cells, a little at a time, never rises more than a stair's step)
  const gentle = (k, m) => {
    const [ax, az] = at(k % n, Math.floor(k / n)), [bx, bz] = at(m % n, Math.floor(m / n));
    let last = H[k];
    for (let t = 1; t <= 4; t++) { const h = T.groundAt(lerp(ax, bx, t / 4), lerp(az, bz, t / 4)); if (!(Math.abs(h - last) <= 0.3)) return false; last = h; }
    return true;
  };
  const STEPS = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [1, 1, 1.42]];
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    for (const [di, dj, len] of STEPS) {
      const m = k + di + dj * n;
      if (!ok[m] || from[m] >= 0 || Math.abs(H[m] - H[k]) > STEP * len || !gentle(k, m)) continue;
      if (di && dj && (!ok[k + di] || !ok[k + dj * n])) continue; // (a corner cut only between two open cells)
      from[m] = k; queue.push(m);
    }
  }
  const clear = (x, z, avoid) => !avoid || Math.hypot(x - avoid.x, z - avoid.z) > avoid.r + 0.45;
  /** A straight line between two points, a little at a time on ground you walk to and round `avoid`: you can walk it. */
  const straight = (a, b, avoid) => {
    const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * 0.4)));
    let last = T.groundAt(a[0], a[1]);
    for (let t = 1; t <= m; t++) {
      const x = lerp(a[0], b[0], t / m), z = lerp(a[1], b[1], t / m), k = cellOf(x, z), h = T.groundAt(x, z);
      if (k < 0 || from[k] < 0 || !clear(x, z, avoid) || !(Math.abs(h - last) <= 0.25)) return false;
      last = h;
    }
    return true;
  };
  return {
    /**
     * The way on foot from the walks to (x, z), round the circle `avoid` ({ x, z, r }: the set piece, which isn't
     * there yet as the ground is flooded): back from there to the nearest point of the walks, then pulled straight.
     */
    reach(x, z, avoid = null) {
      const end = cellOf(x, z);
      if (end < 0 || from[end] < 0) return null;
      const back = new Map([[end, end]]), queue = [end];
      let hit = -1;
      for (let q = 0; q < queue.length && hit < 0; q++) {
        const k = queue[q];
        if (seed.has(k)) { hit = k; break; }
        for (const [di, dj, len] of STEPS) {
          const m = k + di + dj * n;
          if (from[m] < 0 || back.has(m) || Math.abs(H[m] - H[k]) > STEP * len || !gentle(m, k)) continue;
          const [mx, mz] = at(m % n, Math.floor(m / n));
          if (!clear(mx, mz, avoid) || (di && dj && (!ok[k + di] || !ok[k + dj * n]))) continue;
          back.set(m, k); queue.push(m);
        }
      }
      if (hit < 0) return null;
      const cells = [seed.get(hit)];
      for (let k = back.get(hit); k !== end; k = back.get(k)) cells.push(at(k % n, Math.floor(k / n)));
      cells.push([x, z]);
      const way = [cells[0]];
      for (let i = 0; i < cells.length - 1;) {
        let j = cells.length - 1;
        while (j > i + 1 && !straight(cells[i], cells[j], avoid)) j--;
        way.push(cells[j]); i = j;
      }
      return way;
    },
  };
}

/**
 * Where island I's set piece stands on its laid-out level L: { kind, x, y, z,
 * rot, place ('top' | 'low' | 'way'), stand: { x, y, z } (where you look at it
 * from), way: [[x, z], …] (from a point of the way on foot to `stand`), r, keep,
 * colliders }, or null where it can't (tools/check.mjs finds none in the world).
 */
export function placePiece(L, kind) {
  const K = SET_PIECES[kind];
  if (!K) return null;
  const T = L.T, R = K.r;
  const walks = (L.walks || []).filter((w) => w.length);
  const nodes = [...L.route, ...L.branches.flatMap((br) => br.nodes)].filter((n) => Number.isFinite(n.x));
  const plans = L.colliders.map(colliderPlan);
  const F = L.flower, way = F ? (F.from ? [F.from, [F.x, F.z]] : [[F.x, F.z]]) : null;
  const pools = [...(L.pools || []), ...(L.inland?.pools || [])];
  // is a circle of the kit's at (x, z) on dry, open ground, near enough level, clear of everything on the island? Its foot's height, or null
  const room = (x, z) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 12) * TAU, rr = i === 24 ? 0 : i < 12 ? R : R * 0.55, h = T.groundAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr);
      if (!Number.isFinite(h)) return null;
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    if (lo < 0.9 || hi - lo > SLOPE) return null;
    if (walks.some((w) => toLine(w, x, z) < R + 0.9)) return null;
    if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < R + 1 + (n.piece?.r || 0))) return null;
    if (L.pieces.some((p) => Math.hypot(p.cx - x, p.cz - z) < R + 0.6 + (p.r || Math.hypot(p.hx, p.hz)))) return null;
    if (L.keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + R)) return null;
    if (L.coins.some((q) => Math.hypot(q.x - x, q.z - z) < R + 0.7)) return null;
    if ([...L.caches, ...L.checkpoints, ...L.chests].some((q) => Math.hypot(q.x - x, q.z - z) < R + 1.2)) return null;
    if (L.vault && Math.hypot(L.vault.x - x, L.vault.z - z) < R + 1.2) return null;
    if (Math.hypot(L.spawn.x - x, L.spawn.z - z) < R + 5 || Math.hypot(L.exit.x - x, L.exit.z - z) < L.exit.r + R + 2) return null;
    if (way && toLine(way, x, z) < R + 1.2) return null;
    if (onCrabLine(L.critters, x, z, R + 2.6) || L.critters?.gulls.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + R + 0.6)) return null;
    if (pools.some((P) => (P.r != null ? Math.hypot(P.x - x, P.z - z) < P.r + R + 0.8 : x > P.x0 - R - 0.8 && x < P.x1 + R + 0.8 && z > P.z0 - R - 0.8 && z < P.z1 + R + 0.8))) return null;
    for (const l of L.ladders || []) if (Math.hypot(l.x - x, l.z - z) < R + 2) return null;
    for (const v of L.vines || []) if ([v, v.from, v.to].some((q) => q && Math.hypot(q.x - x, q.z - z) < R + 2.5)) return null;
    for (const bo of L.boulders || []) if (bo.track.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < R + bo.r + 1)) return null;
    // nothing standing there: a wall, a trunk, a rock
    for (const pl of plans) {
      if (pl.y1 < lo + 0.1 || pl.y0 > hi + 3) continue;
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * TAU, rr = i === 12 ? 0 : R + 0.2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
        if (nearPlan(pl, px, pz) && insidePoly(pl.foot, px, pz)) return null;
      }
    }
    // nothing round it to fall off or into, no ice and no gust (what makes a crab's bump safe: critters.js)
    if (!clearGround(L, x, z, x, z, R + 0.3, lo)) return null;
    return lo;
  };
  // where you stand to look at it, in front of it facing `to`, on the ground you walk to from the way
  const settle = (x, z, y, to, place, foot) => {
    const d = Math.hypot(to.x - x, to.z - z) || 1, ux = (to.x - x) / d, uz = (to.z - z) / d;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const cx = Math.cos(turn) * ux - Math.sin(turn) * uz, cz = Math.sin(turn) * ux + Math.cos(turn) * uz;
      const s = { x: x + cx * (R + 0.9), z: z + cz * (R + 0.9) }, w = foot.reach(s.x, s.z, { x, z, r: R });
      if (!w) continue;
      const rot = Math.atan2(s.x - x, s.z - z);
      return { kind, x, y, z, rot, place, stand: { x: s.x, y: T.groundAt(s.x, s.z), z: s.z }, way: w, r: R, keep: K.keep, colliders: pieceSolids(kind, x, y, z, rot) };
    }
    return null;
  };
  // round a point, nearest first: rings out to `far`, starting on the side away from where you land
  let flood = null;
  const foot = () => (flood ||= walkable(L, plans, pools));
  const around = (A, place, near, far) => {
    const a0 = Math.atan2(A.z - L.spawn.z, A.x - L.spawn.x);
    for (let d = near; d <= far; d += 0.75) {
      const n = Math.max(12, Math.round((TAU * d) / 1.4));
      for (let k = 0; k < n; k++) {
        const a = a0 + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * TAU) / n, x = A.x + Math.cos(a) * d, z = A.z + Math.sin(a) * d;
        const y = room(x, z);
        if (y == null) continue;
        const got = settle(x, z, y, A, place, foot());
        if (got) return got;
      }
    }
    return null;
  };
  const top = L.summit, low = LOW.includes(L.plan) ? floorOf(L) : null;
  let got = (low && around(low, 'low', R + 1.5, R + 10)) || (top && around(top, 'top', R + 2.4, R + 16));
  if (got) return got;
  // no room up there (a ridge's crown is narrow): the open ground beside the way nearest the top (or the floor)
  const A = low || top || L.spawn, spots = [];
  for (const w of walks) for (let i = 1; i < w.length; i++) for (const t of [0.5, 1]) {
    const x = lerp(w[i - 1][0], w[i][0], t), z = lerp(w[i - 1][1], w[i][1], t), dx = w[i][0] - w[i - 1][0], dz = w[i][1] - w[i - 1][1], l = Math.hypot(dx, dz) || 1;
    for (const s of [1, -1]) for (const off of [R + 1.6, R + 2.6, R + 4]) {
      const p = { x: x - (dz / l) * off * s, z: z + (dx / l) * off * s, on: { x, z } };
      p.d = Math.hypot(p.x - A.x, p.z - A.z);
      spots.push(p);
    }
  }
  spots.sort((p, q) => p.d - q.d);
  for (const p of spots) {
    const y = room(p.x, p.z);
    if (y == null) continue;
    got = settle(p.x, p.z, y, p.on, 'way', foot());
    if (got) return got;
  }
  return null;
}

// ------------------------------------------------------------- at sea
// At sea a set piece is a small model on the island (world.js), this many times its size ashore so it reads from the deck.
export const SEA_SCALE = 2.6;

/**
 * Where kit `kind` stands on island I at sea, in island space: { x, y, z, rot }
 * on the flattest of its high ground (`ground(lx, lz)`: the island as drawn),
 * on the lowest ground under it (its footing and a little of it go into the
 * rest), facing Port Haven. Null where nothing is high and flat enough.
 */
export function seaSpot(I, kind, ground) {
  const K = SET_PIECES[kind];
  if (!K) return null;
  const r = K.r * SEA_SCALE, step = Math.max(3, I.r / 24);
  let best = null, flattest = null;
  for (let x = -I.r; x <= I.r; x += step) for (let z = -I.r; z <= I.r; z += step) {
    const h = ground(x, z);
    if (!(h > 2.5)) continue;
    let lo = h, hi = h;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, g = ground(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    if (lo < 1) continue;
    if (!flattest || hi - lo < flattest.spread) flattest = { x, z, y: lo, spread: hi - lo };
    // (on the lowest ground under it: the ground on its high side may stand over its foot, by its footing and a third of it)
    if (hi - lo > FOOTING * SEA_SCALE + K.tall * SEA_SCALE * 0.3) continue;
    const score = h - 3 * (hi - lo);
    if (!best || score > best.score) best = { x, z, y: lo, score };
  }
  // (an island all steep slopes: the flattest of it)
  best ||= flattest;
  if (!best) return null;
  const wx = I.x + best.x, wz = I.z + best.z;
  return { x: best.x, y: best.y, z: best.z, rot: Math.atan2(-wx, -wz) };
}
