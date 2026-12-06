// Tumbledown Key: a ruined temple in the jungle, and the first level with all
// four of Phase 17's moves. You land on the south beach beside a shut gate.
// East along the sand the ruin's terraces climb the hill: a boulder rolled to
// the foot of the first, old wooden ladders up the next two, one long vine across
// a gorge with a river in it, a ladder more, a walk along the shrine's wall
// and a last ladder up it to the court where the idol stands. Lift it, and
// the great boulder in the door behind rolls out: the gully runs north off
// the hilltop, swings round in a long bend and comes down the island's west
// side to that gate on the beach.
//
// This file says where everything is; tumbledown.js builds it and
// tumbledown-art.js draws it. Pure data (no three.js), so it runs in Node.
// Follows the level contract in shapes.js, plus `ladders` (ladders.js),
// `boulders` (boulders.js), `vines` (vines.js), `run` (run.js), and what the
// art and the checks read: `blocks` (the ruin's masonry: `tier` ones are
// walked on, the rest are walls), `pieces`, `route` (the test climber's way
// from the beach to the idol: moves-layout.js says how its nodes read),
// `tree` (the fig the vines hang from), `gorge`, `gully` and `gateStone`.
import { slidePath } from './slide.js';
import { box, obox, cyl } from './shapes.js';
import { ASHORE } from '../config.js';
import { ladderGrip, ladderTop, validateLadders } from './ladders.js';
import { boulderPiece, validateBoulders } from './boulders.js';
import { vineFeet, validateVines } from './vines.js';
import { validateRun } from './run-check.js';
import { CharacterController } from './controller.js';

// The island: a box with round corners (cx, cz, hx, hz, round). From the sea in: `wet` m of wet sand up to the
// beach (`beach` high, flat as far as `sand` m in), a bank `cliff` m tall over `band` m, too steep to walk, and
// the jungle floor above it. The gully (as gully-layout.js's): `half` its half width; `wall` how high its banks
// stand, rising over `bank` m; beyond their crest (`crest` m wide) the causeway it rides on falls away at
// `fall`, too steep to walk. `top`: the court's height. `trench`: how deep a gap is cut.
export const TUMBLE = { cx: -18, cz: -18.5, hx: 95, hz: 131.5, round: 30, wet: 7, sand: 22, band: 3, cliff: 6, beach: 1.4, bed: -3,
  half: 3, wall: 3.2, bank: 2.5, crest: 3, fall: 1.3, top: 30, trench: 1.1, r: 2.2, lag: 2.4, idol: 28.5, bounds: 182,
  // the gully's line: north along x = 0 from the door, round a bend of radius `bend`, south down x = -2 × bend to the gate
  door: -5, turn: -75, bend: 38, gate: 91, end: 105 };
// The ruin, from the beach up: each tier's top (m).
export const TIERS = { t1: 3.4, t2: 9.4, t3: 16.4, t5: 23.4 };
// The gorge between the third tier and the fourth: the sea comes up it, under the vines.
export const GORGE = { x0: 10, x1: 84, z0: 38, z1: 48.5 };
// Where the last ladder sets you down: the court's bank is open here, level with its floor.
// The vine over the gorge: how far down it you hold, and how far out from the near side it hangs (m).
const VINE = { grip: 7.6, out: 3 };
const LANDING = { x0: 3, x1: 16, z0: -38, z1: -29 };
// Under the ruin the ground is kept below the masonry that stands on it: [x0, z0, x1, z1, height]
const UNDER = [[10, 2, 40, 93, 1.3], [16, -45, 24, 2, 22]];

// What the idol is, once it is carried out through the gate: something to wear (cosmetics.js).
export const IDOL = { cosmetic: 'neck:idol' };

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

let built = null;

/** The gully's path, where its gate is along it, and how to find the path's sample nearest a point: built once. */
function gully() {
  if (built) return built;
  const M = TUMBLE, line = [], R = M.bend, cx = -R;
  for (let z = M.door; z > M.turn + 1e-6; z -= 5) line.push([0, z]);
  for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI; line.push([cx + R * Math.cos(a), M.turn - R * Math.sin(a)]); }
  for (let z = M.turn + 6; z <= M.end + 1e-6; z += 6) line.push([-2 * R, z]);
  // how far along each point is, to give it its height: level through the court, then down to the beach at the gate
  let s = 0;
  const far = line.map((p, i) => (i ? (s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])) : 0));
  const gateS = far[line.findIndex((p) => p[0] < -R && p[1] >= M.gate - 3)] + 3;
  const ctrl = line.map((p, i) => [p[0], M.top + (M.beach - M.top) * smooth((far[i] - 34) / (gateS - 34 - 2)), p[1]]);
  const path = slidePath(ctrl, { step: 0.4 }), pts = path.pts;
  const gate = pts.find((p) => p.x < -R && p.z >= M.gate).s;
  // a coarse grid of every fifth sample, to look near a point without going through them all
  // (keyed by a number made of the cell's two numbers, as the ground is asked for often: the island is a few
  // hundred metres across, far inside the ±6 km the key can tell apart)
  const cell = 12, grid = new Map(), cellKey = (i, j) => (i + 512) * 1024 + (j + 512);
  for (let n = 0; n < pts.length; n += 5) {
    const key = cellKey(Math.floor(pts[n].x / cell), Math.floor(pts[n].z / cell));
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(n);
  }
  /** The path's sample nearest (x, z), or -1 if the path is more than 30 m off. */
  const near = (x, z) => {
    const i0 = Math.floor(x / cell), j0 = Math.floor(z / cell);
    let best = -1, d2 = 900;
    for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) {
      const list = grid.get(cellKey(i, j));
      if (!list) continue;
      for (const n of list) { const e = (pts[n].x - x) * (pts[n].x - x) + (pts[n].z - z) * (pts[n].z - z); if (e < d2) { d2 = e; best = n; } }
    }
    if (best < 0) return -1;
    for (let n = Math.max(0, best - 5), to = Math.min(pts.length - 1, best + 5); n <= to; n++) {
      const e = (pts[n].x - x) * (pts[n].x - x) + (pts[n].z - z) * (pts[n].z - z);
      if (e < d2) { d2 = e; best = n; }
    }
    return best;
  };
  built = { path, gate, near, gaps: [] };
  return built;
}

/** How far inside the island's shore (x, z) is (m; negative out at sea). */
export function inland(x, z) {
  const M = TUMBLE, qx = Math.abs(x - M.cx) - (M.hx - M.round), qz = Math.abs(z - M.cz) - (M.hz - M.round);
  return M.round - (Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0));
}

/** The island without its gully or its ruin: sea bed, beach, the bank and the jungle floor. */
export function hillGround(x, z) {
  const M = TUMBLE, d = inland(x, z);
  if (d < 0) return Math.max(M.bed, d * 0.2);
  if (d < M.sand) return M.beach * smooth(d / M.wet);
  return M.beach + M.cliff * smooth((d - M.sand) / M.band);
}

/** The ground's height at (x, z). */
export function tumbleGround(x, z) {
  const M = TUMBLE, G = gully();
  if (Math.hypot(x, z) > M.bounds + 12) return -Infinity;
  if (x > GORGE.x0 && x < GORGE.x1 && z > GORGE.z0 && z < GORGE.z1) return M.bed;
  if (x >= LANDING.x0 && x <= LANDING.x1 && z >= LANDING.z0 && z <= LANDING.z1) return M.top - 0.02;
  let y = hillGround(x, z);
  const n = G.near(x, z);
  if (n >= 0) {
    const pts = G.path.pts, p = pts[n], f = Math.hypot(p.tx, p.tz) || 1, fx = p.tx / f, fz = p.tz / f, dx = x - p.x, dz = z - p.z;
    const along = dx * fx + dz * fz, u = -dx * fz + dz * fx, side = Math.max(0, Math.abs(u) - M.half);
    // (behind the court the bank closes it: the distance out is from the path's first point; past its end is the beach)
    if (!(n === pts.length - 1 && along > 0.4)) {
      const e = n === 0 && along < 0 ? Math.hypot(side, -along) : side;
      const wall = M.wall * (1 - smooth((p.s - (G.gate - 1)) / 9));
      if (e <= M.bank + M.crest) {
        y = p.y + wall * smooth(e / M.bank);
        if (e === 0) for (const g of G.gaps) if (p.s + along > g.s0 && p.s + along < g.s1 && u > g.u0 && u < g.u1) y -= M.trench;
      } else y = Math.max(y, p.y + wall - (e - M.bank - M.crest) * M.fall);
    }
  }
  for (const k of UNDER) if (x >= k[0] && x <= k[2] && z >= k[1] && z <= k[3]) y = Math.min(y, k[4]);
  return y;
}

/** Build Tumbledown Key's layout. The same every time: nothing is random. */
export function buildTumbledownLayout() {
  const M = TUMBLE, G = gully(), path = G.path, V = ASHORE.chase.speed, half = M.half, B = M.beach, T = TIERS;
  const blocks = [], pieces = [], colliders = [], coins = [];
  /** A block of the ruin: a collider and something to draw. A `tier` is walked on: a piece for the climber too. */
  const block = (id, x0, z0, x1, z1, top, y0 = 0, o = {}) => {
    const b = { id, kind: 'block', tag: 'stone', x0, z0, x1, z1, y0, top, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, foot: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o };
    blocks.push(b);
    if (b.tier) pieces.push(b);
    colliders.push(box(x0, y0, z0, x1, top, z1, 'stone'));
    return b;
  };
  const coin = (x, y, z) => coins.push({ id: 't-c' + coins.length, x, y, z, value: 1 });
  const row = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; coin(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k); } };

  // ---- the ruin: five tiers up the hill, the gorge between the third and the fourth, the shrine's wall
  const t1 = block('t1', 10, 76, 40, 93, T.t1, 0, { tier: 1 });
  const t2 = block('t2', 10, 64, 40, 76, T.t2, 0, { tier: 2 });
  const t3 = block('t3', 10, GORGE.z1, 40, 64, T.t3, M.bed - 0.5, { tier: 3 });
  const t4 = block('t4', 10, 20, 40, GORGE.z0, T.t3, M.bed - 0.5, { tier: 4 });
  const t5 = block('t5', 10, 2, 40, 20, T.t5, 0, { tier: 5 });
  const walk = block('walk', 16, -45, 24, 2, T.t5, 0, { tier: 5 });
  const shrine = block('shrine', 8.5, -45, 16, 9, M.top, 14, { tier: 6, look: 'shrine' });
  // walls: beside the first tier (the jungle's bank is higher than it), and a parapet down each side of the rest
  const wall = (id, x0, z0, x1, z1, top, y0 = 0, o = {}) => block(id, x0, z0, x1, z1, top, y0, { look: 'wall', ...o });
  const rail = 2.2, w0 = 8.8, w1 = 41.2;
  for (const [id, z0, z1, top] of [['f1', 76, 93, T.t2 + 0.2], ['p2', 64, 76, T.t2 + rail], ['p3', GORGE.z1, 64, T.t3 + rail], ['p4', 20, GORGE.z0, T.t3 + rail]]) {
    wall(id + 'w', w0, z0, 10, z1, top, M.bed - 0.5);
    wall(id + 'e', 40, z0, w1, z1, top, M.bed - 0.5);
  }
  wall('p5w', w0, 9, 10, 20, T.t5 + rail);
  wall('p5e', 40, 0.8, w1, 20, T.t5 + rail);
  wall('p5n', 24, 0.8, 40, 2, T.t5 + rail);
  wall('p6e', 24, -46.2, 25.2, 0.8, T.t5 + rail);
  wall('p6n', 16, -46.2, 24, -45, T.t5 + rail);
  // the gorge's head, which the river falls over, and the fig that stands on it; a buttress with a ledge on it, in the gorge
  const head = wall('head', 3, GORGE.z0, 10, GORGE.z1, T.t3 + rail, M.bed - 0.5, { look: 'head' });
  const ledge = block('ledge', 33, GORGE.z0, 39, GORGE.z0 + 3.2, T.t3 - 4, M.bed - 0.5, { tier: 4, look: 'ledge' });
  // the gap in the court's bank where the last ladder sets you down, between two pylons
  for (const [id, z0, z1] of [['py0', LANDING.z0 - 1.5, LANDING.z0], ['py1', LANDING.z1, LANDING.z1 + 1.5]]) wall(id, LANDING.x0, z0, LANDING.x1 + 0.4, z1, M.top + 5.5, M.top - 6, { look: 'pylon' });
  const tree = { x: 6.2, z: (GORGE.z0 + GORGE.z1) / 2, r: 1.5, y0: head.top, y1: head.top + 13 };
  colliders.push(cyl(tree.x, tree.z, tree.r, tree.y0, tree.y1, 'wood'));

  // ---- the ladders: wood up the tiers, one up the shrine's wall, and a rope one down to the ledge in the gorge
  const S = 0, E = Math.PI / 2; // (a ladder facing south, facing east)
  const ladders = [
    { id: 'l1', x: 30, z: t2.z1, y0: T.t1, y1: T.t2, rot: S, w: 0.6, kind: 'wood' },
    { id: 'l2', x: 18, z: t3.z1, y0: T.t2, y1: T.t3, rot: S, w: 0.6, kind: 'wood' },
    { id: 'l3', x: 30, z: t5.z1, y0: T.t3, y1: T.t5, rot: S, w: 0.6, kind: 'wood' },
    { id: 'l4', x: shrine.x1, z: -33.5, y0: T.t5, y1: M.top, rot: E, w: 0.6, kind: 'wood' },
    { id: 'l5', x: 36, z: GORGE.z0, y0: ledge.top, y1: T.t3, rot: S, w: 0.6, kind: 'rope' },
  ];
  for (const l of ladders) l.top = ladderTop(l);
  const L = Object.fromEntries(ladders.map((l) => [l.id, l]));

  // ---- the boulder: along the sand and round a bend to the foot of the first tier, a step up it
  const boulders = [{ id: 'b1', kind: 'stone', track: [[28, 100], [22, 100], [22, t1.z1 + 0.78]], y: B, r: 0.75, top: 1, at: 1, serves: { x: 22, y: T.t1, z: t1.z1 - 0.8 } }];
  for (const b of boulders) b.seat = b.track.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - b.track[i][0], q[1] - b.track[i][1]), 0);
  const seat = boulderPiece(boulders[0]);
  pieces.push(seat);

  // ---- the vine: one long one over the gorge, from the fig's bough. It hangs near this side, so a plain swing
  // falls short of the other: you have to pump it (`pump`: vines.js holds it to that)
  const vx = 25, grip = VINE.grip, hung = T.t3 + 0.2 + ASHORE.vine.hang + grip;
  const vines = [{ id: 'v1', x: vx, y: hung, z: GORGE.z1 - VINE.out, len: grip + 0.4, grip, dx: 0, dz: -1, sway: 0.03, view: 1, pump: true }];
  vines[0].from = { x: vx, y: T.t3, z: GORGE.z1 + 1 };
  vines[0].to = { x: vx, y: T.t3, z: GORGE.z0 - 1 };
  tree.boughs = vines.map((v) => ({ z: v.z, y: v.y, x1: v.x + 2.5 }));

  // ---- the run: the gully's obstacles and coins, by the second of a clean run
  const at = (s, u = 0, out = {}) => {
    const k = Math.min(path.pts.length - 1, Math.round(s / path.step)), p = path.pts[k], f = Math.hypot(p.tx, p.tz) || 1;
    out.x = p.x - (p.tz / f) * u; out.y = p.y; out.z = p.z + (p.tx / f) * u; out.yaw = Math.atan2(p.tx, p.tz);
    return out;
  };
  const from = M.idol + 1.5, Ts = (t) => from + t * V;
  const obstacles = [], runCoins = [];
  const add = (t, kind, o = {}) => { const k = { s: Ts(t), kind, ...o }; obstacles.push(k); return k; };
  const rcoin = (s, u = 0, h = 0) => runCoins.push({ id: 't-r' + runCoins.length, s, u, h, value: 1 });
  const line = (t0, t1, n, u0 = 0, u1 = u0) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; rcoin(Ts(t0 + (t1 - t0) * k), u0 + (u1 - u0) * k); } };
  const arc = (k, u = 0) => { const mid = k.s + (k.len ?? 0.5) / 2; rcoin(mid - 1.5, u, 0.9); rcoin(mid, u, 1.35); rcoin(mid + 1.5, u, 0.9); };
  const under = (k, u = 0) => { for (const d of [-1.6, 0.2, 2]) rcoin(k.s + d, u); };
  // out of the court: a fallen column, then roots across the way
  line(1.2, 2.3, 4);
  arc(add(3, 'log', { h: 0.6, look: 'column' }));
  line(3.9, 4.6, 3, 0, 1.2);
  under(add(5.2, 'bar', { h: 1.1, look: 'roots' }), 1.2);
  // into the long bend: rocks to one side and the other, a stream, a trunk
  line(6.2, 7.2, 4, 1.2, -1.6);
  add(7.2, 'rock', { u0: -0.2, u1: half });
  line(8, 9, 4, -1.6, 1.5);
  add(9.2, 'rock', { u0: -half, u1: 0.2 });
  arc(add(11, 'gap', { len: 2.2, look: 'stream' }), 0.8);
  line(11.9, 12.6, 3, 0.6, 0);
  arc(add(13.2, 'log', { h: 0.7, look: 'trunk' }));
  under(add(14.8, 'bar', { h: 1.2, look: 'lintel' }), -0.6);
  line(15.8, 16.6, 3, -0.8, -1.9);
  // the fork: a pillar down the middle of the bend, and the coins down the outside of it
  add(17, 'rock', { u0: -0.9, u1: 0.9, len: 13, look: 'pillar' });
  line(17.1, 18.7, 7, -1.95);
  // out of the bend and down the west side: the sea ahead
  arc(add(20.4, 'gap', { len: 3, look: 'crack' }), -0.6);
  line(21.6, 22.5, 4, -0.4, 1.6);
  add(22.6, 'rock', { u0: -half, u1: 0.6 });
  arc(add(24.2, 'log', { h: 0.8, look: 'column' }), 1.2);
  under(add(25.9, 'bar', { h: 1.0, look: 'roots' }), 0.6);
  line(26.9, 27.6, 3, 0.3, 0);
  // a way through the middle of two
  add(28, 'rock', { u0: -half, u1: -1 });
  add(28, 'rock', { u0: 1, u1: half });
  line(27.7, 28.6, 4, 0);
  arc(add(29.6, 'gap', { len: 2.6, look: 'stream' }));
  arc(add(31.2, 'log', { h: 0.6, look: 'trunk' }), -0.8);
  under(add(32.8, 'bar', { h: 1.1, look: 'lintel' }), -0.8);
  line(33.8, 34.7, 4, -1, 1.7);
  add(34.8, 'rock', { u0: -half, u1: 0.4 });
  line(35.5, 36.5, 4, 1, -1.4);
  add(36.6, 'rock', { u0: -0.4, u1: half });
  arc(add(38.2, 'log', { h: 0.8, look: 'column' }), -1.2);
  under(add(39.9, 'bar', { h: 1.2, look: 'roots' }), -0.4);
  line(40.9, 41.9, 4, -0.4, 0);
  // the gate: its two posts, with less between them than the boulder is wide
  const lane = 1.3;
  obstacles.push({ s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: -half, u1: -lane, h: 3.4, gate: true }, { s: G.gate - 1.2, kind: 'rock', len: 1.2, u0: lane, u1: half, h: 3.4, gate: true });
  rcoin(G.gate + 2.5); rcoin(G.gate + 4.5);
  G.gaps = obstacles.filter((o) => o.kind === 'gap').map((o) => ({ s0: o.s, s1: o.s + o.len, u0: o.u0 ?? -half, u1: o.u1 ?? half }));
  const idol = at(M.idol), g0 = at(G.gate - 0.6);
  // the gate's posts are solid on foot too (the path runs straight down z there)
  colliders.push(box(g0.x - half - 1.5, g0.y - 1, g0.z - 0.6, g0.x - lane, g0.y + 3.4, g0.z + 0.6), box(g0.x + lane, g0.y - 1, g0.z - 0.6, g0.x + half + 1.5, g0.y + 3.4, g0.z + 0.6));

  // ---- the beach: the rowboat, drawn up beside the gate
  const rowboat = { x: -62, z: 110.4, rot: -Math.PI / 2 + 0.25 }; // (its transom, local +x, to the sea)
  rowboat.y = Math.max(0, tumbleGround(rowboat.x, rowboat.z));
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));
  const spawn = { x: -58, y: B, z: 105, yaw: Math.PI / 2 };

  // ---- coins: they show the way
  row(-50, 103, -8, 101.5, B, 8);
  row(2, 101.5, 20, 102.5, B, 4);
  row(22, 91.4, 22, 87, T.t1, 3); row(26, 80, 30, 78, T.t1, 3);
  for (const y of [1.6, 2.8, 4]) coin(30, T.t1 + y - 0.5, t2.z1 + ASHORE.ladder.hold);
  row(27, 72, 20, 67, T.t2, 4);
  for (const y of [1.8, 3.2, 4.6]) coin(18, T.t2 + y - 0.5, t3.z1 + ASHORE.ladder.hold);
  row(19.5, 60, 24.5, 52.5, T.t3, 4);
  for (const v of vines) { const f = vineFeet(v, 0, ASHORE); coin(f.x, f.y + 0.2, f.z); }
  row(25.5, 34, 29.5, 24, T.t3, 4);
  row(28, 16, 21, 8, T.t5, 4); row(20, -4, 20, -28, T.t5, 7);
  row(13.5, -33.5, 6, -33.5, M.top, 4);
  row(ledge.x0 + 0.8, ledge.cz, ledge.x0 + 2, ledge.cz, ledge.top, 3);

  // ---- the climber's way from the beach to the idol
  const foot = (l, piece) => ({ ...ladderGrip(l, 0, ASHORE), piece, walk: true });
  const up = (l, piece) => ({ ...l.top, piece, walk: true, edge: 'ladder', ladder: l.id });
  const route = [
    { x: spawn.x, y: B, z: spawn.z },
    { x: -20, y: B, z: 102.5, walk: true }, { x: 20, y: B, z: 103, walk: true }, { x: 29.3, y: B, z: 101.6, walk: true }, { x: 29, y: B, z: 100, walk: true },
    { x: 22, y: B, z: 95.5, edge: 'push', boulder: 'b1' }, { x: seat.cx, y: seat.top, z: seat.cz, piece: seat }, { ...boulders[0].serves, piece: t1 },
    foot(L.l1, t1), up(L.l1, t2),
    foot(L.l2, t2), up(L.l2, t3),
    { ...vines[0].from, piece: t3, walk: true },
    { ...vines[0].to, piece: t4, edge: 'vine', vine: 'v1' },
    foot(L.l3, t4), up(L.l3, t5),
    { x: 20, y: T.t5, z: 6, piece: t5, walk: true }, { x: 20, y: T.t5, z: -30, piece: walk, walk: true },
    foot(L.l4, walk), up(L.l4, shrine),
    { x: 2.2, y: M.top, z: idol.z, walk: true },
  ];

  const lamp = (id, x, y, z) => ({ id, x, y, z });
  const out = at(G.gate + 6, -3.6);
  return {
    cue: 'tumbledown', // (the score's: music-cues.js)
    colliders, blocks, pieces, ladders, boulders, vines, route, tree, gorge: GORGE, rowboat,
    run: { path, half, idol: { x: idol.x, y: idol.y, z: idol.z, r: 2.4 }, gate: G.gate, obstacles, coins: runCoins, boulder: { r: M.r, lag: M.lag }, tag: 'stone' },
    // (`court`: where you stand in the court on foot, for the checks: you don't arrive in it)
    gully: { path, gate: G.gate, from, door: at(0), court: { x: 2, y: M.top, z: idol.z + 3.4 } },
    // the stone that shuts the gate until the ground shakes (tumbledown.js lets it fall)
    gateStone: { x: g0.x, y: g0.y, z: g0.z + 0.9, yaw: 0, w: 2 * lane - 0.1, h: 3.1 },
    groundAt: tumbleGround,
    groundTag: (x, z) => { const n = G.near(x, z); return n >= 0 && Math.hypot(G.path.pts[n].x - x, G.path.pts[n].z - z) < half + 0.2 ? 'stone' : inland(x, z) < M.sand + 1 ? 'sand' : 'grass'; },
    waterY: 0,
    bounds: { r: M.bounds },
    shoal: { x: M.cx, z: M.cz, r: 158, fade: 300 },
    spawn,
    exit: { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 },
    checkpoints: [
      lamp('t-l0', 13.5, T.t1, 90), lamp('t-l1', 35, T.t2, 73), lamp('t-l2', 21, T.t3, 52), lamp('t-l3', 21, T.t3, 34.5),
      lamp('t-l4', 36, T.t5, 16), lamp('t-l5', 12.6, M.top, -30.6), lamp('t-l6', out.x, tumbleGround(out.x, out.z), out.z),
    ],
    // a lantern past the gorge offers the way back to the sand: the vines only go one way, and the run is not for everyone
    fallBack: { from: ['t-l3', 't-l4', 't-l5'], down: { x: 16, y: B, z: 99, yaw: Math.PI }, label: 'Climb back down to the beach' },
    coins,
    caches: [{ id: 't-g0', x: 37, y: T.t3, z: 23, value: 15 }, { id: 't-g1', x: 20, y: T.t5, z: -42, value: 15 }, { id: 't-g2', x: 13, y: T.t2, z: 66.5, value: 15 }],
    chests: [{ id: 't-chest', x: ledge.x1 - 1.3, y: ledge.top, z: ledge.cz, yaw: -Math.PI / 2 }],
    summit: { x: idol.x, y: idol.y, z: idol.z },
    vault: { x: 14, y: T.t3, z: 29 },
  };
}

/**
 * Hold the level to its limits: its ladders, its boulder, its vines and its run
 * each by their own rules (ASHORE.design, ASHORE.chase); every pickup and
 * lantern on ground you can stand on; the jungle and the gully out of reach
 * from the beach; and no way onto a tier but the one that is meant.
 * Returns { errors, stats }.
 */
export function validateTumbledown(L, P = ASHORE) {
  const errors = [];
  const parts = { ladders: validateLadders(L, P), boulders: validateBoulders(L, P), vines: validateVines(L, P), run: validateRun(L, P) };
  for (const v of Object.values(parts)) errors.push(...v.errors);
  const ctl = new CharacterController(L, P);
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  for (const [what, list] of [['coin', L.coins], ['cache', L.caches], ['chest', L.chests], ['lantern', L.checkpoints], ['spot', [L.spawn, L.vault, L.fallBack.down, { id: 'idol', ...L.run.idol }]]]) {
    for (const c of list) {
      const air = what === 'coin' && L.pieces.every((p) => Math.abs(p.top - c.y) > 0.01) && Math.abs(c.y - TUMBLE.beach) > 0.01 && Math.abs(c.y - TUMBLE.top) > 0.01;
      if (!air && Math.abs(stand(c.x, c.y, c.z) - c.y) > 0.15) errors.push(`${what} ${c.id ?? ''}: not on ground you can stand on (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)})`);
    }
  }
  // each tier is more than a jump above the one below, and no ladder's drop is unsafe to step off beside
  const tops = [TUMBLE.beach, TIERS.t1, TIERS.t2, TIERS.t3, TIERS.t5, TUMBLE.top];
  for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] < P.design.stepWall[0]) errors.push(`tier ${i} is only ${(tops[i] - tops[i - 1]).toFixed(1)} m above the one below: a jump would do`);
  // from the beach, running and jumping at the bank all the way round: nobody gets up into the jungle or the gully
  let high = 0;
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2, far = 60 + 150 * ((k * 7) % 10) / 10;
    let x = TUMBLE.cx + Math.cos(a) * far, z = TUMBLE.cz + Math.sin(a) * far;
    // out to the dry sand along this line, then straight inland
    for (let n = 0; n < 400 && inland(x, z) > TUMBLE.wet + 3; n++) { x += Math.cos(a) * 0.5; z += Math.sin(a) * 0.5; }
    if (inland(x, z) < 2) continue;
    ctl.teleport(x, TUMBLE.beach, z, 0);
    for (let i = 0; i < 60 * 6; i++) {
      ctl.update(1 / 60, { wishX: -Math.cos(a), wishZ: -Math.sin(a), run: true, jumpPressed: i % 40 === 0, jumpHeld: true });
      if (ctl.grounded) high = Math.max(high, ctl.pos.y);
    }
    if (high > TUMBLE.beach + 2.4 && !errors.some((e) => e.startsWith('the bank'))) errors.push(`the bank can be climbed from the beach (${a.toFixed(2)} rad round: up to ${high.toFixed(1)} m)`);
  }
  const s = { ...parts.run.stats, ladders: L.ladders.length, tallest: parts.ladders.stats.tallest, vines: L.vines.length, window: parts.vines.stats.window, coins: L.coins.length + L.run.coins.length, blocks: L.blocks.length };
  return { errors, stats: s };
}
