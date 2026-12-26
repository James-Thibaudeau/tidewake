// What makes a walkable town fair (Phase 22.1, docs/shipped-plans.md, "Checks and tools"), and the test
// walker that proves it with the real controller. town-level.js lays the level; this holds it to its limits.
//   walkMap(L)        every place a capsule can stand, on a half-metre grid within the town's edge (the
//                     ground, the paving, the top of anything solid), and the moves between neighbours:
//                     a walk (no more than a step up or down), a drop, a hop (a jump up), or into the water
//   validateTown(L)   every place on ground, clear of everything, walked to from the pier and back; the
//                     way up walked from the pier to the bench and back; from anywhere you can get to
//                     (walking, dropping, jumping as high as you can) a way back to the pier with nothing
//                     harder than ASHORE.design's jump; no drop onto anything but water higher than
//                     design.safeDrop; and the test walker over all of it with the real controller
//   walkPath(L, path) the test walker: the real controller, steered along a path, never jumping (`each(ctl, dt)` after every step)
// Pure (no three.js, no DOM), so tools/check.mjs runs it in Node.
import { ASHORE } from '../config.js';
import { query, overlaps, terrainNormal } from './collide.js';
import { CharacterController, jumpArc } from './controller.js';
import { inPlan, spanOf } from './town-ways.js';

const CELL = 0.5;
// how far past a collider's edge your feet still stand on it
const FOOT = 0.2;
// how much room a place to stand leaves round you
const MARGIN = 0.06;
// …and how much a walk would rather leave (it keeps to the middle of a stair, off the walls)
const ROOMY = 0.3;
const ACROSS = [0.5, 0.25, 0.75];
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/**
 * The town's walk map. Returns { nx, nz, x0, z0, start, ys, size, node(x, z, y), at(n), moves(n, up), spawn }:
 * nodes are (cell, floor) pairs numbered from 0, `start[c]..start[c + 1]` the floors of cell c (heights in
 * `ys`); `moves(n, up)` lists [m, kind] for each neighbour you can move to from node n, rising no more than
 * `up` (kind: 'walk' | 'drop' | 'hop'; m = -1 for the water, which puts you back on the pier). Every move
 * rising up to `reachUp` is found once, so asking is cheap.
 */
export function walkMap(L, P = ASHORE, reachUp = jumpArc(P).up + P.airStep) {
  const E = L.edge, r = P.radius, h = P.height, cos = Math.cos(P.slopeMax);
  const x0 = E.x - E.r, z0 = E.z - E.r, nx = Math.ceil((2 * E.r) / CELL) + 1, nz = nx;
  const start = new Int32Array(nx * nz + 1), ys = [], cand = [], tn = {}, p = { x: 0, y: 0, z: 0 };
  const rawStart = new Int32Array(nx * nz + 1), raw = [], roomy = [];
  const inside = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && Math.hypot(x0 + i * CELL - E.x, z0 + j * CELL - E.z) <= E.r;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i, x = x0 + i * CELL, z = z0 + j * CELL;
    start[c] = ys.length; rawStart[c] = raw.length;
    if (!inside(i, j)) continue;
    // what you might stand on: the ground, and the top of anything solid within reach of your feet
    const g = L.groundAt(x, z), tops = [];
    if (g > L.waterY - 0.6 && terrainNormal(L, x, z, tn).y >= cos) tops.push(g);
    query(L, x - r, z - r, x + r, z + r, cand);
    for (const k of cand) {
      if (!inPlan(k, x, z, FOOT)) continue;
      const t = spanOf(k)[1];
      if (t > g + 0.01) { tops.push(t); if (inPlan(k, x, z)) raw.push(spanOf(k)[0], t); }
    }
    tops.sort((a, b) => b - a);
    let last = Infinity;
    for (const y of tops) {
      if (last - y < 0.05) continue;
      // (room to stand: nothing in the way above a step up, which you would just step onto)
      // (and a little more than your own width: the controller won't step up brushing a wall)
      p.x = x; p.y = y + P.stepUp + 0.02; p.z = z;
      if (overlaps(L, p, r + MARGIN, h - P.stepUp)) continue;
      ys.push(y); last = y; roomy.push(overlaps(L, p, r + ROOMY, h - P.stepUp) ? 0 : 1);
    }
  }
  start[nx * nz] = ys.length; rawStart[nx * nz] = raw.length;
  // is there anything solid in column cc between y0 and y1 (you'd be stopped by it, or land on it)?
  const solid = (cc, y0, y1) => { for (let k = rawStart[cc]; k < rawStart[cc + 1]; k += 2) if (raw[k + 1] > y0 + 0.05 && raw[k] < y1 + 0.02) return true; return false; };
  const size = ys.length, Y = Float64Array.from(ys), cellOf = new Int32Array(size);
  for (let c = 0; c < nx * nz; c++) for (let n = start[c]; n < start[c + 1]; n++) cellOf[n] = c;
  const at = (n) => { const c = cellOf[n]; return { x: x0 + (c % nx) * CELL, y: Y[n], z: z0 + Math.floor(c / nx) * CELL }; };
  // what is underfoot halfway between two floors y0 and y1 (a stair's tread between, say): the floor
  // there nearest the middle of the two, or the higher of them where there is nothing between
  const between = (x, z, y0, y1) => {
    const lo = Math.min(y0, y1) - 0.02, hi = Math.max(y0, y1) + 0.02, mid = (y0 + y1) / 2;
    let best = Math.max(y0, y1);
    const g = L.groundAt(x, z);
    if (g >= lo && g <= hi) best = g;
    query(L, x - r, z - r, x + r, z + r, cand);
    for (const k of cand) {
      if (!inPlan(k, x, z, FOOT)) continue;
      const t = spanOf(k)[1];
      if (t >= lo && t <= hi && Math.abs(t - mid) < Math.abs(best - mid)) best = t;
    }
    return best;
  };
  // every move: to each neighbour's highest floor no more than reachUp above, if there is room between;
  // `step` is the biggest single step on the way (a walk is one with none over stepUp)
  const from = new Int32Array(size + 1), to = [], steps = [], q = { x: 0, y: 0, z: 0 };
  for (let n = 0; n < size; n++) {
    from[n] = to.length;
    const c = cellOf[n], i = c % nx, j = Math.floor(c / nx), y = Y[n];
    for (const [di, dj] of NB) {
      const ii = i + di, jj = j + dj;
      if (!inside(ii, jj)) continue;
      const cc = jj * nx + ii;
      let m = -1;
      for (let k = start[cc]; k < start[cc + 1]; k++) if (Y[k] <= y + reachUp + 1e-6) { m = k; break; }
      // (room all the way across: looked at a quarter, a half and three quarters of the way, so nothing
      // thin, a rail, slips between)
      q.y = (m >= 0 ? Math.max(y, Y[m]) : y) + P.stepUp + 0.02;
      let shut = false;
      for (const f of ACROSS) { q.x = x0 + (i + di * f) * CELL; q.z = z0 + (j + dj * f) * CELL; if (overlaps(L, q, r - 0.05, h - P.stepUp)) { shut = true; break; } }
      if (shut) continue;
      // (stepping off down into it: nothing in the way on the way down)
      if (solid(cc, m >= 0 ? Y[m] : -Infinity, y)) continue;
      if (m >= 0) {
        const d = Math.abs(Y[m] - y);
        if (d <= P.stepUp + 1e-6) { to.push(m); steps.push(d); continue; }
        const b = d > 2 * P.stepUp + 0.05 ? Math.max(y, Y[m]) : between(x0 + (i + di / 2) * CELL, z0 + (j + dj / 2) * CELL, y, Y[m]);
        to.push(m); steps.push(Math.max(Math.abs(b - y), Math.abs(Y[m] - b)));
      } else if (L.groundAt(x0 + ii * CELL, z0 + jj * CELL) < L.waterY - 0.6) { to.push(-1); steps.push(Infinity); }
    }
  }
  from[size] = to.length;
  const T = Int32Array.from(to), S = Float32Array.from(steps);
  const kindOf = (n, e) => { const m = T[e]; return S[e] <= P.stepUp + 1e-4 ? 'walk' : Y[m] > Y[n] ? 'hop' : 'drop'; };
  /** Where you can get to from node n in one move, rising no more than `up`. */
  const moves = (n, up) => {
    const out = [];
    for (let e = from[n]; e < from[n + 1]; e++) { const m = T[e]; if (m < 0) out.push([-1, 'drop']); else if (Y[m] - Y[n] <= up + 1e-6) out.push([m, kindOf(n, e)]); }
    return out;
  };
  /** The node nearest (x, y, z) standing within 0.6 m of it, or -1. */
  const node = (x, z, y) => {
    let best = -1, bd = 0.6;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = Math.round((x - x0) / CELL) + di, j = Math.round((z - z0) / CELL) + dj;
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const c = j * nx + i;
      for (let n = start[c]; n < start[c + 1]; n++) { const d = Math.hypot(x0 + i * CELL - x, z0 + j * CELL - z, (Y[n] - y) * 2); if (d < bd) { bd = d; best = n; } }
    }
    return best;
  };
  return { nx, nz, x0, z0, start, ys: Y, size, from, to: T, steps: S, roomy: Uint8Array.from(roomy), node, at, moves, spawn: node(L.spawn.x, L.spawn.z, L.spawn.y) };
}

// a binary heap of [cost, node], for the shortest walk
function heap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(k, v) { a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
    pop() { const top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; },
  };
}

/**
 * The shortest walk on map M from node `from` to every node it reaches without a jump or a drop (a node
 * close beside a wall costs more, so the walk keeps off them).
 * Returns { cost, path(to) }.
 */
export function walks(M, from, P = ASHORE) {
  const cost = new Float64Array(M.size).fill(Infinity), prev = new Int32Array(M.size).fill(-1), H = heap();
  const walk = (e) => M.to[e] >= 0 && M.steps[e] <= P.stepUp + 1e-4;
  cost[from] = 0; H.push(0, from);
  while (H.size) {
    const [c, n] = H.pop();
    if (c > cost[n]) continue;
    const a = M.at(n);
    for (let e = M.from[n]; e < M.from[n + 1]; e++) {
      const m = M.to[e];
      if (!walk(e)) continue;
      const b = M.at(m), w = Math.hypot(b.x - a.x, b.z - a.z) * (M.roomy[m] ? 1 : 3);
      if (c + w < cost[m]) { cost[m] = c + w; prev[m] = n; H.push(c + w, m); }
    }
  }
  const path = (to) => { if (to < 0 || cost[to] === Infinity) return null; const out = []; for (let n = to; n >= 0; n = prev[n]) out.push(M.at(n)); return out.reverse(); };
  return { cost, path };
}

/** Every node reached from `from` by moves rising no more than `up`; `hurt` collects drops over `safe` onto anything but water. */
function reach(M, from, up, { safe = Infinity, hurt = null } = {}) {
  const seen = new Uint8Array(M.size), list = [from], Y = M.ys;
  seen[from] = 1;
  for (let k = 0; k < list.length; k++) {
    const n = list[k];
    for (let e = M.from[n]; e < M.from[n + 1]; e++) {
      const m = M.to[e];
      if (m < 0 || Y[m] - Y[n] > up + 1e-6) continue;
      if (hurt && Y[n] - Y[m] > safe) hurt.push([n, m]);
      if (!seen[m]) { seen[m] = 1; list.push(m); }
    }
  }
  return seen;
}

/** The nodes with a way to `to` (the pier), or into the water, by moves rising no more than `up`. */
function reachBack(M, to, up) {
  const Y = M.ys, cnt = new Int32Array(M.size + 1);
  for (let e = 0; e < M.to.length; e++) if (M.to[e] >= 0) cnt[M.to[e] + 1]++;
  for (let n = 0; n < M.size; n++) cnt[n + 1] += cnt[n];
  const inn = new Int32Array(cnt[M.size]), fill = cnt.slice();
  for (let n = 0; n < M.size; n++) for (let e = M.from[n]; e < M.from[n + 1]; e++) { const m = M.to[e]; if (m >= 0) inn[fill[m]++] = n; }
  const back = new Uint8Array(M.size), list = [to];
  back[to] = 1;
  for (let n = 0; n < M.size; n++) for (let e = M.from[n]; e < M.from[n + 1]; e++) if (M.to[e] < 0 && !back[n]) { back[n] = 1; list.push(n); }
  for (let k = 0; k < list.length; k++) {
    const m = list[k];
    for (let e = cnt[m]; e < cnt[m + 1]; e++) { const n = inn[e]; if (!back[n] && Y[m] - Y[n] <= up + 1e-6) { back[n] = 1; list.push(n); } }
  }
  return back;
}

/**
 * The test walker: the real controller from the first point of `path` to its last, steering at the next
 * point (the farthest within reach), walking, never jumping. Returns { ok, time, at, why }.
 */
export function walkPath(L, path, P = ASHORE, { dt = 1 / 60, run = false, each = null } = {}) {
  const ctl = new CharacterController(L, P), A = path[0];
  ctl.teleport(A.x, A.y + 0.05, A.z, 0);
  // `got`: the last point reached; `still`: how long since the walker got any closer. Held up a moment, it
  // does what a player would: aims at the very next point for a while instead of cutting across (`careful`),
  // then edges sideways
  let i = 1, got = 0, t = 0, best = Infinity, still = 0, careful = 0, since = 0;
  while (i < path.length) {
    const p = ctl.pos;
    if (careful <= 0) {
      while (i + 1 < path.length && Math.hypot(path[i + 1].x - p.x, path[i + 1].z - p.z) < 0.9 && Math.abs(path[i + 1].y - p.y) < 0.6) { i++; best = Infinity; still = 0; since = 0; }
    } else { careful -= dt; if (i > got + 1) { i = got + 1; best = Infinity; } }
    const B = path[i], dx = B.x - p.x, dz = B.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.35 && Math.abs(B.y - p.y) < 0.45) { got = i; i++; since = 0; still = 0; best = Infinity; continue; }
    if (best === Infinity) best = d;
    else if (d < best - 0.02) { best = d; still = 0; } else still += dt;
    if (still > 0.4 && careful <= 0 && still < 0.4 + dt * 1.5) careful = 2;
    if (still > 4 || (since += dt) > 8) return { ok: false, time: t, at: { ...p }, why: `stuck short of (${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)})` };
    let wx = dx / (d || 1), wz = dz / (d || 1);
    if (still > 1) { const side = Math.floor(still / 0.3) % 2 ? 1 : -1; [wx, wz] = [wx * 0.5 - wz * side, wz * 0.5 + wx * side]; }
    const ev = ctl.update(dt, { wishX: wx, wishZ: wz, run });
    t += dt;
    each?.(ctl, dt);
    if (ev.splashed) return { ok: false, time: t, at: { ...p }, why: 'fell in the water' };
    if (ev.jumped) return { ok: false, time: t, at: { ...p }, why: 'jumped' };
    if (t > 600) return { ok: false, time: t, at: { ...p }, why: 'out of time' };
  }
  const E = path[path.length - 1], p = ctl.pos;
  if (Math.hypot(E.x - p.x, E.z - p.z) > 0.6 || Math.abs(E.y - p.y) > 0.5) return { ok: false, time: t, at: { ...p }, why: 'ended off the last point' };
  return { ok: true, time: t, at: { ...p } };
}

/**
 * Hold a town's level to its limits (as above). Returns { errors, stats: { nodes, reached, places, way, walked } }:
 * `walked` is metres and seconds the test walker took for the tour (the pier, each place, the bench, the pier).
 */
export function validateTown(L, P = ASHORE) {
  const errors = [], name = L.town.port, f = (v) => v.toFixed(1), where = (a) => `(${f(a.x)}, ${f(a.y)}, ${f(a.z)})`;
  const jump = jumpArc(P).up + P.airStep, M = walkMap(L, P, jump);
  if (M.spawn < 0) return { errors: [`${name}: nowhere to stand where you step ashore ${where(L.spawn)}`], stats: {} };
  // ---- everywhere you can get to has a way back to the pier, and no fall from it hurts
  const hurt = [], got = reach(M, M.spawn, jump, { safe: P.design.safeDrop, hurt });
  const back = reachBack(M, M.spawn, P.design.jumpUp);
  let reached = 0;
  const stuck = [];
  for (let n = 0; n < M.size; n++) if (got[n]) { reached++; if (!back[n]) stuck.push(n); }
  for (const n of stuck.slice(0, 4)) errors.push(`${name}: no way back to the pier from ${where(M.at(n))}`);
  if (stuck.length > 4) errors.push(`${name}: …and ${stuck.length - 4} more places with no way back`);
  const falls = [...new Map(hurt.map(([n, m]) => [n, m])).entries()];
  for (const [n, m] of falls.slice(0, 4)) errors.push(`${name}: a fall of ${f(M.ys[n] - M.ys[m])} m from ${where(M.at(n))} to ${where(M.at(m))}`);
  if (falls.length > 4) errors.push(`${name}: …and ${falls.length - 4} more falls`);
  // ---- the places: on ground, clear of everything, walked to from the pier and back
  const fromPier = walks(M, M.spawn, P), tour = [M.at(M.spawn)], ctl = new CharacterController(L, P);
  const targets = [...L.places.map((Q) => ({ what: Q.id, ...Q })), { what: 'the bench', ...L.way.bench }];
  for (const Q of targets) {
    ctl.teleport(Q.x, Q.y + 0.3, Q.z, 0);
    if (!ctl.grounded || Math.abs(ctl.pos.y - Q.y) > 0.15 || Math.hypot(ctl.pos.x - Q.x, ctl.pos.z - Q.z) > 0.05) { errors.push(`${name}: ${Q.what} at ${where(Q)} is not clear ground to stand on`); continue; }
    const n = M.node(Q.x, Q.z, Q.y), there = n >= 0 ? fromPier.path(n) : null;
    if (!there) { errors.push(`${name}: ${Q.what} at ${where(Q)} can't be walked to from the pier without a jump`); continue; }
    if (!walks(M, n, P).path(M.spawn)) { errors.push(`${name}: from ${Q.what} there is no walk back to the pier`); continue; }
    if (Q.lot && Math.hypot(Q.x - Q.lot.x, Q.z - Q.lot.z) > Math.hypot(Q.lot.hw, Q.lot.hd) + 5) errors.push(`${name}: ${Q.what} is not at its door`);
    tour.push(...there.slice(1), ...fromPier.path(n).slice(1).reverse().slice(1));
  }
  // ---- the test walker: the whole tour, with the real controller, never jumping
  let walked = { metres: 0, time: 0 };
  if (!errors.length) {
    let metres = 0;
    for (let i = 1; i < tour.length; i++) metres += Math.hypot(tour[i].x - tour[i - 1].x, tour[i].z - tour[i - 1].z);
    const w = walkPath(L, tour, P, { run: true });
    if (!w.ok) errors.push(`${name}: the test walker ${w.why} at ${where(w.at)}`);
    walked = { metres, time: w.time };
  }
  // ---- nothing is out past the town's edge
  for (const Q of targets) if (Math.hypot(Q.x - L.edge.x, Q.z - L.edge.z) > L.edge.r - 2) errors.push(`${name}: ${Q.what} is at the town's edge`);
  return { errors, stats: { nodes: M.size, reached, places: L.places.length, walked } };
}
