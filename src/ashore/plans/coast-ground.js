// The ground under the plans that follow a coast (Ring, Twin peaks, Islets,
// Spine, Horn, Cove): the island's own shape at sea (island-forms.js, formSdf)
// brought ashore at the level's scale, not rings round the middle. The land is
// a beach and a plain that follow the coast; on it stand hills, flat-topped
// with a rock face all round, each a radius for every angle about its own
// middle, held back from the shore so there is room to walk round it. A plan
// may add land of its own (a stack in a lagoon). Also here: finding a way over
// the ground from one place to another (path), how far everything is from
// where you land on foot (geodesic), and the separate pieces of land (lands).
// Pure data (no three.js); coast-art.js builds the mesh from it, coast.js lays
// a level on it.
import { noise2, clamp, lerp, smoothstep, TAU } from '../../util.js';
import { formSdf, shapeIsland } from '../../island-forms.js';
import { obox } from '../shapes.js';

// step: the grid the coast is sampled on (m). beach: how far inland the sand
// climbs, to beachTop; the plain behind it rises to plainHi. face: how wide a
// hill's rock face is. shore: the nearest the water a walk goes. room: how far
// a hill's foot keeps from the shore, so a staircase fits round it.
export const GROUND = { step: 2, cell: 1, beach: 5, beachTop: 1.2, plainLo: 1.5, plainHi: 2.0, face: 0.8, shore: 2.2, room: 6.5, rays: 96 };

/**
 * Island I if its shape is one of `kinds`; otherwise a stand-in of the same
 * size, seed and place with a shape that is (a plan can be tried on any
 * island: tools/check.mjs, the gallery, tidewake.debug).
 */
export function shapedFor(I, kinds) {
  if (I.form && kinds.includes(I.form.kind)) return I;
  // (the same stand-in for the same island, kept: a layout rolled again asks for it each try, and shaping is
  // dear. Keyed by everything the stand-in is made from, so an island changed since gets a new one)
  const key = [I.id, I.name, I.x, I.z, I.r, I.seed, I.biome, I.peak, I.exp, I.ox, I.oz, I.rough, I.nf, I.slopeOut, kinds].join('|');
  let S = standIns.get(key);
  if (!S) {
    if (standIns.size >= 32) standIns.delete(standIns.keys().next().value);
    standIns.set(key, (S = standIn(I, kinds)));
  }
  return S;
}
const standIns = new Map();
function standIn(I, kinds) {
  const r = Math.max(I.r || 100, kinds.includes('ring') || kinds.includes('cove') ? 90 : 0), seed = I.seed | 0, peak = I.peak ?? 12 + (seed % 23);
  const S = { id: I.id, name: I.name, x: I.x || 0, z: I.z || 0, r, seed, biome: I.biome, peak, exp: I.exp ?? 1.4,
    ox: I.ox ?? seed % 50, oz: I.oz ?? (seed * 7) % 50, rough: I.rough ?? 2 + peak * 0.12, nf: I.nf ?? 1 / (25 + r * 0.15),
    slopeOut: I.slopeOut ?? 28 + r * 0.05, bound: r * 1.32, bound2: (r * 1.32) ** 2 };
  shapeIsland(S, kinds[seed % kinds.length]);
  return S;
}

/**
 * The ground of island I at `k` level metres to each of the island's own.
 * opts: { seed, snow (a cold island: snow on the hills), sandy (a sand bar:
 * sand all over the low ground), extra: [{ x, z, r }] land of the plan's own }.
 */
export function coastGround(I, k, opts = {}) {
  const { step, cell, face: W } = GROUND, seed = (opts.seed | 0) + 211;
  const E = Math.ceil((I.r * 1.34 * k + 8) / step) * step, n = Math.round((2 * E) / step) + 1;
  // ---- how far inland every point is (m; negative in the water)
  const depth = new Float32Array(n * n);
  let reach = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -E + i * step, z = -E + j * step;
    let d = -formSdf(I, I.x + x / k, I.z + z / k) * k;
    for (const X of opts.extra || []) d = Math.max(d, X.r * (1 + 0.08 * noise2(Math.atan2(z - X.z, x - X.x) * 1.5, X.r, seed)) - Math.hypot(x - X.x, z - X.z));
    depth[j * n + i] = d;
    if (d > 0) reach = Math.max(reach, Math.hypot(x, z));
  }
  const d = (x, z) => {
    const fx = clamp((x + E) / step, 0, n - 1.001), fz = clamp((z + E) / step, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * n + i;
    return lerp(lerp(depth[o], depth[o + 1], u), lerp(depth[o + n], depth[o + n + 1], u), v);
  };
  /** The way inland at (x, z): { x, z }, one long. */
  const inland = (x, z) => { const gx = d(x + 1.5, z) - d(x - 1.5, z), gz = d(x, z + 1.5) - d(x, z - 1.5), l = Math.hypot(gx, gz) || 1; return { x: gx / l, z: gz / l }; };

  // ---- the low ground: seabed, beach, plain
  const G = GROUND;
  const base = (x, z) => {
    const dd = d(x, z);
    if (dd <= 0) return Math.max(-7, -0.3 + dd * 0.5);
    if (dd < G.beach) return lerp(-0.3, G.beachTop, smoothstep(0, G.beach, dd));
    return G.beachTop + (G.plainHi - G.beachTop) * smoothstep(G.beach, G.beach + 9, dd) + noise2(x * 0.08, z * 0.08, seed) * 0.22 * smoothstep(G.beach + 1, G.beach + 5, dd);
  };

  // ---- hills
  const hills = [];
  const N = G.rays;
  const Rof = (H, a) => { const f = ((a / TAU) % 1 + 1) % 1 * N, i = Math.floor(f) % N; return lerp(H.R[i], H.R[(i + 1) % N], f - Math.floor(f)); };
  /** How far inside hill H's rock face (x, z) is: positive on its top, 0..-W on the face, less outside. */
  const within = (H, x, z) => { const dx = x - H.x, dz = z - H.z; return Rof(H, Math.atan2(dz, dx)) - W - Math.hypot(dx, dz); };
  /** The hill whose top (x, z) is on (the highest, where one stands on another), or -1 on the low ground. */
  // (a hill is passed over at a glance where (x, z) is further out than its longest ray: past Rmax, within() is
  // below -W, so it can't be on its top; past Rmax + pad it can't be near its face either)
  const levelAt = (x, z) => {
    let on = -1;
    for (let i = 0; i < hills.length; i++) { const H = hills[i]; if (Math.abs(x - H.x) < H.Rmax && Math.abs(z - H.z) < H.Rmax && within(H, x, z) > 0) on = i; }
    return on;
  };
  /** Is (x, z) within `pad` m of a rock face? */
  const byFace = (x, z, pad) => hills.some((H) => {
    const far = H.Rmax + pad + 0.01;
    if (Math.abs(x - H.x) >= far || Math.abs(z - H.z) >= far) return false;
    const w = within(H, x, z);
    return w < pad && w > -W - pad;
  });
  /**
   * A hill at (x, z), `top` high, at most `Rnom` from its middle to the foot
   * of its face and never nearer the shore than `room` (or, standing on hill
   * `on`, nearer that hill's edge). Returns its number, or -1 where there is
   * no room for one at least `least` across.
   */
  const addHill = (x, z, Rnom, top, { room = G.room, on = -1, least = 4, wobble = 0.07, crown = 0.25 } = {}) => {
    const R = new Float32Array(N), P = on >= 0 ? hills[on] : null;
    const fits = (px, pz) => (P ? within(P, px, pz) >= room : d(px, pz) >= room) && hills.every((H, i) => i === on || within(H, px, pz) < -W - room * 0.5);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a);
      const want = Rnom * (1 + wobble * (noise2(c * 1.3 + hills.length * 3.1, s * 1.3 + 7.7, seed) + 0.5 * noise2(c * 3 + 1, s * 3 - 1, seed + 1)) / 1.5);
      let r = 0;
      while (r < want && fits(x + c * (r + 0.5), z + s * (r + 0.5))) r += 0.5;
      R[i] = Math.min(r, want);
    }
    // no notches: each ray no longer than its neighbours allow, then smoothed (and never past what it measured)
    const lo = Float32Array.from(R, (_, i) => Math.min(...[-3, -2, -1, 0, 1, 2, 3].map((o) => R[(i + o + N) % N] + Math.abs(o) * 0.35)));
    for (let i = 0; i < N; i++) R[i] = Math.min(lo[i], (lo[(i + N - 2) % N] + lo[(i + N - 1) % N] + lo[i] + lo[(i + 1) % N] + lo[(i + 2) % N]) / 5);
    if (Math.min(...R) < least) return -1;
    hills.push({ x, z, R, top, on, crown, foot: P ? P.top : base(x, z), Rmax: Math.max(...R), Rmin: Math.min(...R), Rf: null });
    const H = hills[hills.length - 1];
    H.Rf = (a) => Rof(H, a);
    return hills.length - 1;
  };
  /** The unseen walls that keep anyone from walking up hill H's face, whatever the controller makes of steep ground. */
  const hillWalls = (H) => {
    const out = [], segs = Math.max(24, Math.round((TAU * H.Rmax) / 2.2));
    const at = (i) => { const a = (i / segs) * TAU, r = Rof(H, a) - 0.5; return [H.x + Math.cos(a) * r, H.z + Math.sin(a) * r]; };
    for (let i = 0; i < segs; i++) {
      const [x0, z0] = at(i), [x1, z1] = at(i + 1), l = Math.hypot(x1 - x0, z1 - z0);
      out.push(obox((x0 + x1) / 2, H.top / 2 - 0.5, (z0 + z1) / 2, l / 2 + 0.3, H.top / 2 + 0.5, 0.5, -Math.atan2(z1 - z0, x1 - x0), 'stone'));
    }
    return out;
  };

  /** The ground's height with only the first n hills standing (what hill n stands on). */
  const heightUnder = (x, z, n) => {
    let h = base(x, z);
    for (let i = 0; i < n; i++) {
      const H = hills[i], dx = x - H.x, dz = z - H.z, r = Math.hypot(dx, dz);
      if (r >= H.Rmax) continue;
      const R = Rof(H, Math.atan2(dz, dx));
      if (r >= R) continue;
      h = r <= R - W ? H.top + H.crown * (1 - r / (R - W)) : lerp(h, H.top, smoothstep(R, R - W, r));
    }
    return h;
  };
  const heightAt = (x, z) => heightUnder(x, z, hills.length);
  const groundAt = (x, z) => { const h = heightAt(x, z); return h < -0.55 ? -Infinity : h; };
  const groundTag = (x, z) => {
    for (let i = hills.length - 1; i >= 0; i--) {
      const w = within(hills[i], x, z);
      if (w > 0) return opts.snow ? 'snow' : 'grass';
      if (w > -W - 0.1) return 'stone';
    }
    return opts.sandy || d(x, z) < G.beach + 1 ? 'sand' : 'grass';
  };

  // ---- ways over the ground: a grid of cells you can stand in
  const m = Math.round((2 * E) / cell) + 1;
  const cx = (i) => -E + i * cell, ci = (x) => clamp(Math.round((x + E) / cell), 0, m - 1);
  /** Can you walk at (x, z), on surface `on` (a hill's top, or -1 for the low ground)? */
  const walkable = (x, z, on = -1) => levelAt(x, z) === on && !byFace(x, z, 0.7) && (on >= 0 || d(x, z) >= G.shore);
  const NEAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  /**
   * Cells by distance walked from the start (Dijkstra): `open(i, j)` says which may be entered, `cost` what a step
   * into one costs. Both are asked once a cell and remembered (a cell is reached from up to eight sides), and the
   * heap is kept in two typed arrays; it pushes, pops and breaks ties exactly as the array of pairs it replaces did.
   */
  const spread = (from, isOpen, costOf, goal = null) => {
    const dist = new Float32Array(m * m).fill(Infinity), prev = new Int32Array(m * m).fill(-1);
    const asked = new Uint8Array(m * m), paid = costOf ? new Float64Array(m * m) : null; // (asked: 1 open, 2 shut, 4 cost known)
    const open = (a, b) => { const q = b * m + a; if (!(asked[q] & 3)) asked[q] |= isOpen(a, b) ? 1 : 2; return (asked[q] & 1) === 1; };
    const cost = (a, b) => { const q = b * m + a; if (!(asked[q] & 4)) { asked[q] |= 4; paid[q] = costOf(a, b); } return paid[q]; };
    let hf = new Float64Array(1024), hc = new Int32Array(1024), n = 0;
    const s = ci(from.z) * m + ci(from.x);
    const push = (c, f) => {
      if (n === hf.length) { const f2 = new Float64Array(n * 2), c2 = new Int32Array(n * 2); f2.set(hf); c2.set(hc); hf = f2; hc = c2; }
      let i = n++;
      hf[i] = f; hc[i] = c;
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; const tf = hf[p], tc = hc[p]; hf[p] = hf[i]; hc[p] = hc[i]; hf[i] = tf; hc[i] = tc; i = p; }
    };
    let popF = 0, popC = 0;
    const pop = () => {
      popF = hf[0]; popC = hc[0]; n--;
      if (n) {
        hf[0] = hf[n]; hc[0] = hc[n];
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1; let b = i;
          if (l < n && hf[l] < hf[b]) b = l;
          if (r < n && hf[r] < hf[b]) b = r;
          if (b === i) break;
          const tf = hf[b], tc = hc[b]; hf[b] = hf[i]; hc[b] = hc[i]; hf[i] = tf; hc[i] = tc; i = b;
        }
      }
    };
    const g = goal ? ci(goal.z) * m + ci(goal.x) : -1, hx = goal ? ci(goal.x) : 0, hz = goal ? ci(goal.z) : 0;
    const est = (c) => (goal ? Math.hypot((c % m) - hx, Math.floor(c / m) - hz) * cell : 0);
    dist[s] = 0; push(s, est(s));
    while (n) {
      pop();
      const f = popF, c = popC;
      if (c === g) break;
      if (f > dist[c] + est(c) + 1e-6) continue;
      const i = c % m, j = (c - i) / m;
      for (let k = 0; k < 8; k++) {
        const a = i + NEAR[k][0], b = j + NEAR[k][1], l = NEAR[k][2];
        if (a < 0 || b < 0 || a >= m || b >= m) continue;
        const q = b * m + a;
        if (q !== g && !open(a, b)) continue;
        const nd = dist[c] + l * cell * (costOf ? cost(a, b) : 1);
        if (nd < dist[q]) { dist[q] = nd; prev[q] = c; push(q, nd + est(q)); }
      }
    }
    return { dist, prev, goal: g };
  };
  /**
   * A way on foot from `from` to `to` over surface `on`, keeping clear of
   * `blocked(x, z)`: a line of [x, z], or null when there is none. It keeps
   * to the middle of the land where it can, and its corners are cut.
   */
  const path = (from, to, { on = -1, blocked = null } = {}) => {
    const ok = (x, z) => walkable(x, z, on) && !(blocked && blocked(x, z));
    const open = (i, j) => ok(cx(i), cx(j));
    const cost = (i, j) => { const x = cx(i), z = cx(j); return 1 + (on < 0 ? Math.max(0, 6 - d(x, z)) * 0.35 : 0) + (byFace(x, z, 2.4) ? 1.2 : 0); };
    let S = spread(from, open, cost, to);
    // (a goal at the very edge of a top can round to a cell whose neighbours are all too near the rock face: then
    // the cells close round it may be stepped on too)
    if (!(S.dist[S.goal] < Infinity)) S = spread(from, (i, j) => open(i, j) || (Math.hypot(cx(i) - to.x, cx(j) - to.z) < 1.5 && levelAt(cx(i), cx(j)) === on), cost, to);
    if (!(S.dist[S.goal] < Infinity)) return null;
    const cells = [];
    for (let c = S.goal; c >= 0; c = S.prev[c]) cells.push([cx(c % m), cx(Math.floor(c / m))]);
    cells.reverse();
    cells[0] = [from.x, from.z]; cells[cells.length - 1] = [to.x, to.z];
    const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k2 = Math.ceil(l / 0.4); for (let i = 1; i < k2; i++) if (!ok(lerp(a[0], b[0], i / k2), lerp(a[1], b[1], i / k2))) return false; return true; };
    const out = [cells[0]];
    for (let i = 0; i < cells.length - 1;) {
      let j = Math.min(cells.length - 1, i + 14);
      while (j > i + 1 && !clear(cells[i], cells[j])) j--;
      out.push(cells[j]); i = j;
    }
    // (no stretch longer than 3 m, so there is a point every few steps to hang coins on)
    const fine = [out[0]];
    for (let i = 1; i < out.length; i++) {
      const a = out[i - 1], b = out[i], k2 = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let q = 1; q <= k2; q++) fine.push([lerp(a[0], b[0], q / k2), lerp(a[1], b[1], q / k2)]);
    }
    return fine;
  };
  /** How far every cell of low ground is from `from`, walking (Infinity where you can't get on foot), and a way to read it. */
  // (kept for the hills standing when it was found: the same walk from the same place is asked for more than once)
  const walked = [];
  const geodesic = (from) => {
    let w = walked.find((o) => o.x === from.x && o.z === from.z && o.hills.length === hills.length && o.hills.every((H, i) => H === hills[i]));
    if (!w) {
      const S = spread(from, (i, j) => d(cx(i), cx(j)) >= G.shore && levelAt(cx(i), cx(j)) < 0);
      w = { x: from.x, z: from.z, hills: hills.slice(), out: { at: (x, z) => S.dist[ci(z) * m + ci(x)], dist: S.dist, m, cx } };
      if (walked.length >= 4) walked.shift();
      walked.push(w);
    }
    return w.out;
  };
  /**
   * The separate pieces of low ground, biggest first: [{ cells, x, z (its
   * deepest point inland), deep, edge: [[x, z]] (its shore) }], and `of(x, z)`,
   * the number of the piece a point is on (-1 in the water).
   */
  const lands = (least = 30) => {
    const id = new Int16Array(m * m).fill(-1), list = [];
    const land = (i, j) => d(cx(i), cx(j)) >= G.shore;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      if (id[j * m + i] >= 0 || !land(i, j)) continue;
      const L = { cells: 0, x: 0, z: 0, deep: 0, edge: [] }, stack = [j * m + i], no = list.length;
      id[j * m + i] = no;
      while (stack.length) {
        const c = stack.pop(), a = c % m, b = (c - a) / m, dd = d(cx(a), cx(b));
        L.cells++;
        if (dd > L.deep) { L.deep = dd; L.x = cx(a); L.z = cx(b); }
        let shore = false;
        for (const [di, dj] of NEAR.slice(0, 4)) {
          const p = a + di, q = b + dj;
          if (p < 0 || q < 0 || p >= m || q >= m || !land(p, q)) { shore = true; continue; }
          if (id[q * m + p] < 0) { id[q * m + p] = no; stack.push(q * m + p); }
        }
        if (shore) L.edge.push([cx(a), cx(b)]);
      }
      list.push(L);
    }
    const order = list.map((L, i) => i).filter((i) => list[i].cells >= least).sort((a, b) => list[b].cells - list[a].cells);
    const rank = new Map(order.map((i, r) => [i, r]));
    return { list: order.map((i) => list[i]), of: (x, z) => rank.get(id[ci(z) * m + ci(x)]) ?? -1 };
  };

  const T = { coast: true, k, E, Rt: reach + 6, Sm: reach * 0.74, meadowLo: G.plainLo, summit: G.plainHi, W, hills,
    at: (r, a) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r }), d, inland, base, heightUnder, heightAt, groundAt, groundTag, sandy: !!opts.sandy,
    within, levelAt, byFace, addHill, hillWalls, walkable, path, geodesic, lands };
  return T;
}
