// Old Saltmarsh: what is left of Saltmarsh Harbor after its mountain woke
// (Phase 13.3). A level of its own, picked by the island's name once
// world.applyEruption() has run (ashore.js), not a plan's: the town stood on
// four terraces cut into the hill, and they are still there under the ash.
// A stream of lava runs down the west side of all of them to the sea.
//
// The way up, from the strand where the rowboat lies: up the ash that has
// drifted against the old dock and along it to the quay → across the roofs of
// the lowest row of houses, buried to the eaves, each a hop higher than the
// last → the first street above the dock (the seed box is in a garden here)
// → a broken stair to the market square → over the lava on three stones, one
// of which crumbles, to the harbour office (the charts) → up the columns of
// new basalt that stand in the lava before its fall, every other one a cap
// that crumbles, to the shipwright's yard (the tools) → along the yard to a
// steam vent, which throws you up onto the stump of the bell tower, where
// the bell lies.
//
// The chest is off the way up and out of sight of all of it: on the far bank
// of the stream, on the first street's level under the square's wall, where
// nobody stands on the way up. What is left of the net loft stands there, its
// wall to the stream still up; a breach in the wall along the square's edge,
// by the harbour office, opens on its stair, which goes down inside it. A
// coin in the breach is the only hint. The fifth roof by the four you climb,
// where the chest used to be, keeps its coin and has a little gold.
//
// Space: x east, z south (the sea and the dock are at +z), y up, the sea at 0.
// Pure data (no three.js), so tools/check.mjs can hold it to its limits and
// send the test climber up it in Node; saltmarsh.js builds it and
// saltmarsh-art.js draws it. Follows the level contract in shapes.js, plus
// `vents`, `crumbles`, `pools` (hazards.js), and what the art and the checks
// read: `blocks` (the town's masonry: `tier` ones are walked on), `pieces`,
// `route` (the test climber's way from the strand to the bell), `chestWay`
// (from the square down to the chest; back up is the same way reversed),
// `roofWay` (from the fourth roof to the fifth) and
// `questSpots`: where each of the refugees' quests keeps its item
// (SALTMARSH_SPOTS, in the order of the quests, each further up than the last),
// and `leftBehind`: what waited at the top of Saltmarsh's bell tower when you could
// walk the town (town-tops.js), blown down to the yard's far end, off the way up,
// for whoever hadn't climbed it before the mountain woke (town-bench.js); `leftWay`
// is the climber's way to it.
import { ASHORE } from '../config.js';
import { noise2 } from '../util.js';
import { box, obox, cyl } from './shapes.js';
import { footGap, nodeFoot, supportAt } from './grove-layout.js';
import { VENT } from './stairs.js';
import { CharacterController } from './controller.js';
import { raycast } from './collide.js';

/** The refugees' quests' spots, in the order of the quests (2 to 5). */
export const SALTMARSH_SPOTS = ['seeds', 'charts', 'tools', 'bell'];

// The island: a box with round corners (hx, hz, round), a strand `strand` high all round it, and the hill.
// The town is cut into the hill's south face (`town`: x0, x1, z0, z1), with a cliff `side` m in from each end.
// The terraces, from the sea up: the quay, the first street, the square, the yard (`rows`: each one's z0, z1
// and how high it stands; `cliff`: the hill's cut face beside it). `lava`: the stream's channel (x0, x1), which
// runs `skin` m under each terrace's top over a bed `deep` m under it.
export const SALT = {
  hx: 72, hz: 64, round: 34, strand: 1, bed: -3.5, bounds: 96,
  town: { x0: -33, x1: 33, z0: -17, z1: 50 }, side: 30,
  rows: { quay: { z0: 32, z1: 50, top: 3, cliff: 10.5 }, first: { z0: 22, z1: 32, top: 7.5, cliff: 15 }, square: { z0: 4, z1: 22, top: 12, cliff: 21 }, yard: { z0: -14, z1: 4, top: 18, cliff: 28.5 } },
  lava: { x0: -22, x1: -14, skin: 0.3, deep: 1.1, strand: 0.7 },
  peak: { x: -10, z: -32, y: 40 },
};
// Limits for the required moves (the top of medium, as Mount Cinderhorn's) and for the chest's roof (optional).
export const SALT_LIMITS = { main: { up: 1.1, gap: 1.8, down: 2.5 }, chest: { up: 1.1, gap: 2.6, down: 2.5 } };
const THICK = { cap: 0.5, stone: 0.5 };

const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ ground
/** How far inside the island's shore (x, z) is (m; negative out at sea). */
export function inland(x, z) {
  const M = SALT, qx = Math.abs(x) - (M.hx - M.round), qz = Math.abs(z) - (M.hz - M.round);
  return M.round - (Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0));
}
// the hill's height along z (the cut faces beside the terraces meet it), up to the peak and down behind it
const PROFILE = [[64, 1], [56, 8], [41, 10.5], [27, 15], [13, 21], [-5, 28.5], [-17, 31], [-32, 40], [-64, 22]];
function crest(z) {
  if (z >= PROFILE[0][0]) return PROFILE[0][1];
  for (let i = 1; i < PROFILE.length; i++) {
    const [z0, y0] = PROFILE[i - 1], [z1, y1] = PROFILE[i];
    if (z >= z1) return y0 + (y1 - y0) * smooth((z0 - z) / (z0 - z1));
  }
  return PROFILE[PROFILE.length - 1][1];
}
/** Is (x, z) under the town's masonry? (The ground there is kept below it.) */
export const inTown = (x, z) => x > SALT.town.x0 && x < SALT.town.x1 && z > SALT.town.z0 && z < SALT.town.z1;

/** The ground's height at (x, z): the sea bed, the strand, the ash against the dock, the hill. */
export function saltGround(x, z) {
  const M = SALT, T = M.town, d = inland(x, z);
  if (inTown(x, z)) return 0.4;
  const low = d < 0 ? Math.max(M.bed, d * 0.3) : M.strand * smooth(d / 6);
  let y = low;
  if (d > 10) {
    // the hill: a steep bank up from the strand all round, but before the quay, where the strand runs up to its wall
    const far = Math.abs(x) - 42, lean = 1 - 0.4 * smooth(far / 28);
    const hill = Math.min(crest(z) * lean + 0.9 * noise2(x * 0.07, z * 0.07, 5) * smooth(far / 6), M.strand + 1.9 * (d - 10));
    const apron = smooth((T.x1 + 1.5 - Math.abs(x)) / 1.5) * smooth((z - (T.z1 - 1.5)) / 1.5);
    y = hill + (low - hill) * apron;
  }
  const front = z >= T.z1 && Math.abs(x) < T.x1; // the strand before the quay
  if (front) {
    // ash drifted against the old dock: the way up onto it
    y = Math.max(y, Math.min(2.75, 2.75 - 0.6 * (Math.hypot(x + 3.4, z - 59.6) - 1.2)));
    // the stream's bed across the strand
    const c = smooth((4.6 - Math.abs(x - (M.lava.x0 + M.lava.x1) / 2)) / 1.2);
    if (c > 0) y += (Math.min(y, 0.05) - y) * c;
  }
  return y;
}

// ------------------------------------------------------------------ pieces
/** A flat-topped slab. Local x runs along `rot` (three.js rotation.y), z across. */
function rect(kind, cx, cz, top, hx, hz, rot = 0, extra = {}) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const foot = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([lx, lz]) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs]);
  return { kind, cx, cz, top, hx, hz, rot, thick: THICK[kind], foot, ...extra };
}
function disc(kind, cx, cz, top, r, extra = {}) {
  const foot = [];
  for (let i = 0; i < 12; i++) foot.push([cx + Math.cos((i / 12) * Math.PI * 2) * r, cz + Math.sin((i / 12) * Math.PI * 2) * r]);
  return { kind, cx, cz, top, r, thick: THICK[kind], foot, ...extra };
}
/** A piece is solid from its top down to its `base` (columns, the shelf, the vent) or `thick` deep. */
function colliderOf(p) {
  const thick = p.base != null ? p.top - p.base + 0.6 : p.thick;
  const c = p.r != null ? cyl(p.cx, p.cz, p.r, p.top - thick, p.top, 'stone') : obox(p.cx, p.top - thick / 2, p.cz, p.hx, thick / 2, p.hz, p.rot, 'stone');
  // crumbling basalt and steam vents are found by what you stand on (hazards.js)
  if (p.crumble) c.crumble = p.id;
  if (p.kind === 'vent') c.vent = p.id;
  return c;
}

// ------------------------------------------------------------------ layout
/** Build Old Saltmarsh's layout. The same every time: nothing is random. */
export function buildSaltmarshLayout() {
  const M = SALT, R = M.rows, LV = M.lava, T = M.town, B = M.strand;
  const blocks = [], pieces = [], colliders = [], coins = [], caches = [], vents = [], houses = [], spires = [];
  /** A block of the town: a collider and something to draw. A `tier` is walked on: a piece for the climber too. */
  const block = (id, x0, z0, x1, z1, top, y0 = -1, o = {}) => {
    const b = { id, kind: 'block', x0, z0, x1, z1, y0, top, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, foot: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], tag: 'stone', ...o };
    blocks.push(b);
    if (b.tier) pieces.push(b);
    colliders.push(box(x0, y0, z0, x1, top, z1, b.tag));
    return b;
  };
  const add = (p) => { p.id = 'k' + pieces.length; if (p.base != null) p.thick = p.top - p.base + 0.6; pieces.push(p); colliders.push(colliderOf(p)); return p; };
  const coin = (x, y, z, value = 1) => coins.push({ id: 'os-c' + coins.length, x, y, z, value });
  const row = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; coin(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k); } };
  const on = (p, value = 1) => coin(p.cx, p.top, p.cz, value);

  // ---- the terraces: each in two parts, east and west of the stream, and the stream's bed between them
  const tiers = {}, pools = [{ x0: LV.x0, x1: LV.x1, z0: T.z1, z1: M.hz + 2, y: LV.strand, floor: -2 }];
  for (const [name, r] of Object.entries(R)) {
    const ash = name === 'square' ? 'stone' : 'sand'; // (underfoot: ash everywhere but the square's flags)
    tiers[name] = block(name, LV.x1, r.z0, M.side, r.z1, r.top, -1, { tier: name, look: name, tag: ash });
    if (name !== 'yard') tiers[name + 'W'] = block(name + 'W', -M.side, r.z0, LV.x0, r.z1, r.top, -1, { tier: name, look: name, tag: ash });
    block(name + 'Bed', LV.x0, r.z0, LV.x1, r.z1, r.top - LV.deep, -1, { look: 'bed', lava: r.top - LV.skin });
    pools.push({ x0: LV.x0, x1: LV.x1, z0: r.z0, z1: r.z1, y: r.top - LV.skin, floor: r.top - LV.deep - 0.7 });
    // the hill's cut face at each end (beside the yard, the west one stands on the stream's far bank)
    block(name + 'CliffE', M.side, r.z0, T.x1, r.z1, r.cliff, -1, { look: 'cliff' });
    block(name + 'CliffW', T.x0, r.z0, name === 'yard' ? LV.x0 : -M.side, r.z1, r.cliff, -1, { look: 'cliff' });
  }
  block('back', T.x0, T.z0, T.x1, R.yard.z0, R.yard.cliff, -1, { look: 'cliff' });
  const Q = tiers.quay, F = tiers.first, SQ = tiers.square, SW = tiers.squareW, Y = tiers.yard;
  // the office's side of the square is shut off from the street below it, but for a breach at its west end:
  // the top of the net loft's stair (below)
  const breach = { x0: -29.4, x1: -27.7 };
  block('officeWall', breach.x1, R.square.z1 - 0.6, LV.x0, R.square.z1, R.square.top + 2.3, R.square.top - 0.5, { look: 'wall' });
  block('officeWallW', -M.side, R.square.z1 - 0.6, breach.x0, R.square.z1, R.square.top + 2.1, R.square.top - 0.5, { look: 'wall' });

  // ---- the old dock: its inner end still joins the quay; the rest stands apart, the ash drifted against it
  const P1 = block('dock1', -2, T.z1, 2, 54.6, R.quay.top, R.quay.top - 0.5, { tier: 'dock', look: 'dock', tag: 'wood' });
  const P2 = block('dock2', -2, 56, 2, 70, 2.8, 2.3, { tier: 'dock', look: 'dock', tag: 'wood' });

  // ---- the beach: the rowboat, drawn up west of the dock
  const rowboat = { x: -9.6, z: 62.4, rot: -Math.PI / 2 + 0.3 }; // (its transom, local +x, to the sea)
  rowboat.y = Math.max(0, saltGround(rowboat.x, rowboat.z));
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));
  const spawn = { x: -8.2, z: 59.6, yaw: Math.PI / 2 };
  spawn.y = saltGround(spawn.x, spawn.z);

  // ---- the lowest row's roofs, buried to the eaves: four to the street above, a fifth for the chest
  const roofs = [];
  [[3, 7, 33.5, 38.5, 3.95], [8.1, 12.1, 33.5, 38.5, 4.9], [13.2, 17.2, 33.5, 38.5, 5.85], [18.3, 22.3, R.quay.z0, 37.5, 6.8], [24.9, 28.9, 33, 37.5, 6.8]].forEach(([x0, x1, z0, z1, top], i) => {
    const r = block('roof' + i, x0, z0, x1, z1, top, R.quay.top - 0.5, { tier: 'roof', look: 'roof' });
    // its chimney stands behind it, clear of where you walk
    if (i !== 3) { r.stack = { x: r.cx + (i % 2 ? 1.1 : -1.1), z: z0 - 0.55, top: top + 1.5 }; colliders.push(box(r.stack.x - 0.38, R.quay.top - 0.2, r.stack.z - 0.38, r.stack.x + 0.38, r.stack.top, r.stack.z + 0.38, 'stone')); }
    roofs.push(r);
  });

  // ---- houses: what is left of their walls. { x0, z0, x1, z1, floor, h, door: [x0, x1] on the south wall, gone: sides fallen }
  const house = (id, x0, z0, x1, z1, floor, h, door, o = {}) => {
    const w = 0.5, H = { id, x0, z0, x1, z1, floor, h, door, ...o };
    houses.push(H);
    const wall = (ax, az, bx, bz, hh) => colliders.push(box(ax, floor - 0.2, az, bx, floor + hh, bz, 'stone'));
    if (!o.open?.includes('n')) wall(x0, z0, x1, z0 + w, h);
    if (!o.open?.includes('w')) wall(x0, z0, x0 + w, z1, h * 0.8);
    if (!o.open?.includes('e')) wall(x1 - w, z0, x1, z1, o.tall?.includes('e') ? h : h * 0.65);
    if (!o.open?.includes('s')) { if (door) { wall(x0, z1 - w, door[0], z1, h * 0.7); wall(door[1], z1 - w, x1, z1, h * 0.5); } else wall(x0, z1 - w, x1, z1, h * 0.6); }
    return H;
  };
  house('hA', 0, 22.3, 8, 27, R.first.top, 3.4, [3, 4.8]);
  house('hB', 10, 22.3, 18, 27, R.first.top, 3.8, [13, 14.8]);
  house('hC', 22.5, 22.3, 29.5, 27.2, R.first.top, 3.2, [25.5, 27.2], { open: 'e' });
  const office = house('office', -29.6, 6, -22.7, 14, R.square.top, 4.2, [-26.3, -24.4], { sign: true });
  house('hall', 13, 4.6, 27, 10.5, R.square.top, 4.4, [18.5, 21.5], { open: 'e' });
  house('store', 13, 41.5, 26, 47.5, R.quay.top, 3.2, null, { open: 's' });
  // the net loft, on the far bank under the square's wall: its back is the wall, its wall to the stream still
  // stands to its full height (`tall`), and a stair (lofts, below) goes down inside it from the breach above
  const loft = house('loft', -29.8, R.first.z0, -22.4, 28.4, R.first.top, 4.4, [-28.6, -27], { open: 'n', tall: 'e', stair: true });
  // the shipwright's shed (shut: his tools are on the bench outside) and the hull that was on the stocks
  const shed = { x0: -10.6, z0: -12.6, x1: -5, z1: -8.6, y: R.yard.top, h: 2.9 };
  colliders.push(box(shed.x0, shed.y - 0.2, shed.z0, shed.x1, shed.y + shed.h, shed.z1, 'wood'));
  const hull = { x0: -1, z0: -11, x1: 13, z1: -6.6, y: R.yard.top, h: 2.6 };
  colliders.push(box(hull.x0, hull.y - 0.2, hull.z0, hull.x1, hull.y + hull.h, hull.z1, 'wood'));
  // what the refugees' things lie by: a cold frame in the garden, the harbourmaster's desk, the shipwright's bench
  const props = [
    { kind: 'frame', x: 11.6, z: 27.45, y: R.first.top, hx: 1, hz: 0.35, h: 0.5 },
    { kind: 'desk', x: -27.6, z: 7.1, y: R.square.top, hx: 0.9, hz: 0.4, h: 0.8 },
    { kind: 'bench', x: -7.8, z: -8.22, y: R.yard.top, hx: 1.1, hz: 0.35, h: 0.8 },
  ];
  for (const q of props) colliders.push(box(q.x - q.hx, q.y - 0.2, q.z - q.hz, q.x + q.hx, q.y + q.h, q.z + q.hz, 'wood'));
  // the square's well, and the market's stalls, fallen in
  const well = { x: 6, z: 14.5, r: 1.3, y: R.square.top };
  colliders.push(cyl(well.x, well.z, well.r, well.y - 0.2, well.y + 0.9, 'stone'));
  const stalls = [[-3, 9.5, 0.4], [1.5, 17.5, -0.3], [9.5, 8.2, 1.2], [21, 16, 0.2]].map(([x, z, rot]) => ({ x, z, rot, y: R.square.top }));
  for (const s of stalls) colliders.push(obox(s.x, s.y + 0.45, s.z, 1.3, 0.5, 0.8, s.rot, 'wood'));
  // the quay's bollards
  const bollards = [-10, -5, 5.5, 10, 16, 22, 27].map((x) => ({ x, z: T.z1 - 0.7, y: R.quay.top }));
  for (const b of bollards) colliders.push(cyl(b.x, b.z, 0.28, b.y - 0.2, b.y + 0.8, 'stone'));

  // ---- the stair from the first street to the square: four broken steps along the wall
  const steps = [0, 1, 2, 3].map((i) => block('step' + i, -12 + i * 2, R.first.z0, -10 + i * 2, R.first.z0 + 2.4, R.first.top + 0.9 * (i + 1), R.first.top - 0.5, { tier: 'step', look: 'step' }));

  // ---- the net loft's stair: from the breach in the square's wall down to its floor, four steps along its back
  const lofts = [3, 2, 1, 0].map((i) => block('loftStep' + i, -23.3 - (i + 1) * 1.5, R.first.z0, -23.3 - i * 1.5, R.first.z0 + 2.2, R.first.top + 0.9 * (i + 1), R.first.top - 0.5, { tier: 'step', look: 'step' })).reverse();

  // ---- over the stream in the square: three stones in the lava, the middle one a crust that crumbles
  const zc = 19.2, sy = R.square.top, bed = R.square.top - LV.deep - 0.4;
  const stones = [
    add(disc('basalt', -15.8, zc, sy, 0.8, { base: bed })),
    add(rect('cap', -18.2, zc + 0.1, sy + 0.1, 0.62, 0.75, 0, { crumble: true })),
    add(disc('basalt', -20.6, zc - 0.1, sy, 0.8, { base: bed })),
  ];
  spires.push({ x: -18.2, z: zc + 0.1, r: 0.3, y0: bed, y1: sy - 0.5 });

  // ---- up to the yard: columns of new basalt standing in the lava before its fall, every other one a cap that crumbles
  const line = [[LV.x0, 16.2], [-20.2, 15.3], [-20.1, 9.1], [-18.6, 6.9], [-14.15, 5.6]];
  const at = (s) => {
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], len = Math.hypot(bx - ax, bz - az);
      if (s <= len || i === line.length - 1) return { x: ax + (bx - ax) * (s / len), z: az + (bz - az) * (s / len), tx: (bx - ax) / len, tz: (bz - az) / len };
      s -= len;
    }
    return null;
  };
  const climb = [];
  let s = 0, y = sy;
  for (const [kind, len, gap] of [['basalt', 1.9, 0.95], ['cap', 1.8, 1.1], ['basalt', 1.9, 1.1], ['cap', 1.8, 1.15], ['basalt', 1.9, 1.15]]) {
    s += gap + len / 2;
    y = Math.round((y + 0.85) * 100) / 100;
    const q = at(s);
    const p = kind === 'basalt' ? add(disc('basalt', q.x, q.z, y, len / 2, { base: bed })) : add(rect('cap', q.x, q.z, y, len / 2, 0.8, Math.atan2(-q.tz, q.tx), { crumble: true }));
    if (p.crumble) spires.push({ x: q.x, z: q.z, r: 0.34, y0: bed, y1: y - THICK.cap - 0.1 });
    s += len / 2;
    climb.push(p);
  }
  // the last of them: a block of columns against the yard's wall, solid to the square's flags
  const shelf = add(rect('shelf', -12.45, 5.3, R.yard.top - 0.9, 1.7, 1.3, 0, { base: sy }));
  climb.push(shelf);
  // (the spires under the caps are for the eye only: when a cap goes there is nothing under you but the lava)

  // ---- the bell tower's stump, and the steam vent at its foot that throws you onto it
  const stumpTop = R.yard.top + VENT.rise + 5.5;
  const stump = block('stump', 19, -12, 25, -6, stumpTop, R.yard.top - 0.5, { tier: 'stump', look: 'stump' });
  block('stumpN', 19, -12, 25, -11.4, stumpTop + 2.1, stumpTop - 0.2, { look: 'stumpWall' });
  block('stumpE', 24.4, -11.4, 25, -6, stumpTop + 2.1, stumpTop - 0.2, { look: 'stumpWall' });
  const V = add(disc('vent', stump.x0 - 1.25, -9, R.yard.top + VENT.rise, VENT.r, { base: R.yard.top }));
  V.lift = stumpTop - V.top + ASHORE.vent.over;
  vents.push({ id: V.id, x: V.cx, y: V.top, z: V.cz, r: VENT.mouth, lift: V.lift });
  for (const f of [0.4, 0.75]) coin(V.cx, V.top + (stumpTop - V.top) * f, V.cz, 2);
  const bell = { x: 22.3, y: stumpTop, z: -8.4, r: 0.75, rot: 0.6 };
  colliders.push(cyl(bell.x, bell.z, bell.r, bell.y - 0.2, bell.y + 1.1, 'stone'));

  // ---- where the refugees' things are (SALTMARSH_SPOTS): each further up than the last
  const questSpots = {
    seeds: { x: 11.6, y: R.first.top, z: 28.8 },          // the garden before the first houses above the dock
    charts: { x: -26.9, y: R.square.top, z: 8.6 },        // the harbour office, across the stream
    tools: { x: -7.8, y: R.yard.top, z: -6.9 },           // the bench by the shipwright's shed
    bell: { x: 20.6, y: stumpTop, z: -9.4 },              // beside the bell, on the tower's stump
  };

  // ---- what was by the bench on the bell tower (Phase 22.6): at the seaward corner of the yard, over what is left of the town
  const leftBehind = { x: 27.4, y: R.yard.top, z: 2.2, port: 'Saltmarsh Harbor' };

  // ---- coins: they show the way
  for (const [x, z] of [[-6.4, 59.4], [-5, 59.6]]) coin(x, saltGround(x, z), z);
  row(0, 62, 0, 57, P2.top, 3); coin(0, P1.top + 0.9, 55.3); row(0, 52.5, 1.6, 44, R.quay.top, 4);
  row(3.4, 42, 4.6, 39.6, R.quay.top, 2);
  for (const r of roofs.slice(0, 4)) on(r);
  row(18, 29.6, 2, 29.2, R.first.top, 6); row(-2, 28.6, -10, 26.2, R.first.top, 3);
  for (const st of steps) on(st);
  row(-6.2, 19.6, -12.4, 19.3, sy, 3);
  for (const st of stones) if (!st.crumble) on(st);
  row(-23.6, 18.4, -25.3, 15.6, sy, 2); row(-25.3, 12.6, -26.4, 10.2, sy, 2);
  for (const p of climb) if (!p.crumble) on(p, 2);
  row(-12.4, 2.4, -9.4, -4.4, R.yard.top, 3); row(-3.4, -3.2, 14.4, -3.2, R.yard.top, 6);
  row(16.4, -5, V.cx - 0.2, -7.4, R.yard.top, 2);
  coin(19.9, stumpTop, -10.6); coin(23.4, stumpTop, -10.3);
  on(roofs[4], 2);
  // the hint, off the way up: a coin in the breach, and one on the stair's top step (ids of their own, so old saves count them once)
  coins.push({ id: 'os-h0', x: (breach.x0 + breach.x1) / 2, y: sy, z: R.square.z1 - 0.3, value: 1 }, { id: 'os-h1', x: lofts[3].cx, y: lofts[3].top, z: lofts[3].cz, value: 1 });
  // gold: behind the last house on the first street, in the market hall, by the hull, on the far strand
  // (a walk right round the island), and at the top
  caches.push({ id: 'os-g0', x: 28.4, y: R.first.top, z: 29.6, value: 15 }, { id: 'os-g1', x: 24, y: sy, z: 7.6, value: 20 },
    { id: 'os-g2', x: 15.5, y: R.yard.top, z: -11.6, value: 20 }, { id: 'os-g3', x: -27, y: saltGround(-27, 57), z: 57, value: 25 },
    { id: 'os-g4', x: 23.2, y: stumpTop, z: -6.9, value: 40 }, { id: 'os-g5', x: 27.6, y: roofs[4].top, z: 35.2, value: 10 });

  // ---- the climber's way from the strand to the bell (moves-layout.js says how the nodes read)
  const g = (x, z, o = {}) => ({ x, y: saltGround(x, z), z, walk: true, ...o });
  const n = (p, x = p.cx, z = p.cz, o = {}) => ({ x, y: p.top, z, piece: p, ...o });
  const w = (p, x, z, o = {}) => n(p, x, z, { walk: true, ...o });
  const route = [
    { x: spawn.x, y: spawn.y, z: spawn.z },
    g(-5.6, 59.6), g(-3.2, 59.6), w(P2, -1, 59.4), w(P2, 0, 56.7),
    n(P1, 0, 54), w(Q, 0.6, 47), w(Q, 4.6, 39.4),
    n(roofs[0], 5, 37), w(roofs[0], 5.9, 36), n(roofs[1], 10.1, 36), n(roofs[2], 15.2, 36), n(roofs[3], 20.3, 35.6), w(roofs[3], 20.3, 33),
    n(F, 20.3, 30.6), w(F, 11.6, 28.8, { spot: 'seeds' }), w(F, -2, 28.6), w(F, -11, 25.8),
    n(steps[0], -11, 23.2), n(steps[1], -9, 23.2), n(steps[2], -7, 23.2), n(steps[3], -5, 23.2), n(SQ, -5, 20.6),
    w(SQ, -13, zc), n(stones[0]), n(stones[1]), n(stones[2]), n(SW, -23, zc),
    w(SW, -25.35, 15.4), w(SW, -25.4, 12.6), w(SW, -26.9, 8.6, { spot: 'charts' }), w(SW, -25.4, 12.6), w(SW, -25.35, 15.4), w(SW, -22.7, 16.3),
    ...climb.map((p) => n(p)),
    n(Y, -12.45, 3), w(Y, -7.8, -6.9, { spot: 'tools' }), w(Y, -2.4, -3.4), w(Y, 15.4, -3.6), w(Y, V.cx - 1.4, -8.2),
    n(V), n(stump, 20.3, -9, { edge: 'launch' }), w(stump, 20.6, -9.4, { spot: 'bell' }),
  ];
  // …to the fifth roof: from the fourth, a running jump
  const roofWay = [n(roofs[3], 19.6, 35.4), n(roofs[3], 21.6, 35.4), n(roofs[4], 26, 35.4), w(roofs[4], 27.2, 35.2)];
  // …to what was left behind: from the way up, along the yard past the foot of the tower
  const leftWay = [w(Y, 15.4, -3.6), w(Y, 22, -1.6), w(Y, leftBehind.x, leftBehind.z)];
  // …and to the chest: from the square by the office, through the breach and down the net loft's stair
  const chest = { id: 'os-chest', x: -24, y: R.first.top, z: 26.5, yaw: Math.PI };
  const chestWay = [w(SW, -25.35, 15.4), w(SW, -28.55, 19.6), w(SW, -28.55, 21.6), ...lofts.slice().reverse().map((p) => n(p, p.cx, R.first.z0 + 1.1)), n(tiers.firstW, -23.9, 25.4), w(tiers.firstW, -24.6, 26.2)];
  // (back up: the same, the other way, every step a hop)
  const chestBack = chestWay.slice().reverse().map((q, i, all) => (i && q.y - all[i - 1].y > ASHORE.stepUp ? { ...q, walk: false } : q));

  const lamp = (id, x, y, z) => ({ id, x, y, z });
  const crumbles = pieces.filter((p) => p.crumble).map((p) => ({ id: p.id, x: p.cx, y: p.top, z: p.cz }));
  /** May something stand here: on the hill or the strand, clear of the town, the dock, the stream and the boat? */
  const clear = (x, z, pad = 0) => !(x > T.x0 - pad && x < T.x1 + pad && z > T.z0 - pad && z < T.z1 + 22 + pad) && Math.hypot(x - rowboat.x, z - rowboat.z) > 5 + pad;

  return {
    colliders, blocks, pieces, houses, roofs, steps, stones, climb, shelf, spires, tiers, route, chestWay, chestBack, roofWay, leftWay, rowboat, loft, lofts, breach,
    office, shed, hull, well, stalls, bollards, props, bell, stump, dock: [P1, P2], vent: V, clear,
    vents, crumbles, pools,
    groundAt: saltGround,
    groundTag: () => 'sand',
    waterY: 0,
    bounds: { r: M.bounds },
    shoal: { x: 0, z: 0, r: 88, fade: 300 },
    spawn,
    exit: { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 },
    checkpoints: [
      lamp('os-l0', 2.2, R.quay.top, 46.6), lamp('os-l1', 21.6, R.first.top, 29.8), lamp('os-l2', -12.2, sy, 17.9),
      lamp('os-l3', -24, sy, 17.4), lamp('os-l4', -11, R.yard.top, 2.2), lamp('os-l5', 20.2, stumpTop, -7.4),
    ],
    coins, caches,
    chests: [chest],
    summit: { x: bell.x, y: stumpTop, z: bell.z },
    vault: { x: 21.4, y: stumpTop, z: -10.4 },
    questSpots,
    leftBehind,
  };
}

// -------------------------------------------------------------- validation
/**
 * Hold the level to its limits: every required hop inside SALT_LIMITS and
 * the vent's throw inside ASHORE.design; never two crumbling pieces in a row,
 * none under a lantern; a miss costs seconds (lava, or a drop you can take);
 * every pickup, lantern and quest spot on ground you can stand on; the four
 * spots in the quests' order, each higher than the last, and on the way up;
 * every terrace more than a jump above the one below; and nobody up the
 * hill, or anywhere above the quay, by running at the banks from the strand.
 * Returns { errors, stats }.
 */
export function validateSaltmarsh(L, P = ASHORE) {
  const errors = [], D = P.design, R = SALT.rows;
  const byId = Object.fromEntries(L.pieces.map((p) => [p.id, p]));
  const inLava = (x, z) => L.pools.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
  const check = (nodes, lim, label) => {
    let jumps = 0, launches = 0;
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i];
      if (!A.piece && !B.piece) continue; // a walk over open ground isn't a jump (the climber checks it)
      const where = `${label}[${i}] ${A.piece?.kind || 'ground'}→${B.piece?.kind || 'ground'}`;
      if (B.edge === 'launch') {
        const V = A.piece;
        launches++;
        if (V?.kind !== 'vent') { errors.push(`${where}: a launch starts at a vent`); continue; }
        const dy = B.y - V.top, reach = footGap([[V.cx, V.cz]], B.piece.foot);
        if (dy > D.launchUp + 1e-6) errors.push(`${where}: launch up ${dy.toFixed(2)} > ${D.launchUp}`);
        if (reach > D.launchReach + 1e-6) errors.push(`${where}: launch reach ${reach.toFixed(2)} > ${D.launchReach}`);
        if (!(V.lift >= dy + P.vent.over - 1e-6)) errors.push(`${where}: the vent lifts ${V.lift.toFixed(2)} m, not ${P.vent.over} m over what it serves`);
        // nothing overhead in the vent's column
        for (let k = 0; k < 8; k++) {
          const x = V.cx + Math.cos((k / 8) * Math.PI * 2) * (P.radius + 0.3), z = V.cz + Math.sin((k / 8) * Math.PI * 2) * (P.radius + 0.3);
          if (L.blocks.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.top > V.top + 0.3)) { errors.push(`${where}: masonry stands in the vent's column`); break; }
        }
        continue;
      }
      const dy = B.y - A.y, gap = A.piece && B.piece ? footGap(nodeFoot(A), nodeFoot(B)) : 0;
      if (dy > lim.up + 1e-6) errors.push(`${where}: jump up ${dy.toFixed(2)} > ${lim.up}`);
      if (-dy > lim.down + 1e-6) errors.push(`${where}: drop ${(-dy).toFixed(2)} > ${lim.down}`);
      if (gap > lim.gap + 1e-6) errors.push(`${where}: gap ${gap.toFixed(2)} > ${lim.gap}`);
      if (B.walk && (gap > 0.05 || dy > P.stepUp)) errors.push(`${where}: called a walk, but it is a hop (gap ${gap.toFixed(2)}, up ${dy.toFixed(2)})`);
      if (gap > 0.05 || dy > P.stepUp) jumps++;
      if (A.piece?.crumble && B.piece?.crumble && A.piece !== B.piece) errors.push(`${where}: two crumbling pieces in a row`);
      // a miss should cost seconds: lava to fall in, or something to land on within a safe drop
      if (gap > 0.05) {
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, low = Math.min(A.y, B.y), sup = supportAt(L, mx, mz, low - 0.3);
        if (!inLava(mx, mz) && Number.isFinite(sup) && low - sup > D.safeDrop) errors.push(`${where}: a miss drops ${(low - sup).toFixed(1)} m (max ${D.safeDrop})`);
      }
    }
    return { jumps, launches };
  };
  const main = check(L.route, SALT_LIMITS.main, 'main'), chest = check(L.chestWay, SALT_LIMITS.chest, 'chest');
  check(L.chestBack, SALT_LIMITS.chest, 'chest back'); check(L.roofWay, SALT_LIMITS.chest, 'roof');
  // the chest is a secret: nowhere on the way up can it be seen from eye height
  const sight = chestSight(L, P);
  for (const q of sight.seen.slice(0, 5)) errors.push(`the chest can be seen from the way up at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)} (after route[${q.i}])`);
  if (sight.seen.length > 5) errors.push(`…and from ${sight.seen.length - 5} more places on the way up`);

  // everything you pick up, light or are sent to fetch is on ground you can stand on
  const ctl = new CharacterController(L, P);
  const stand = (x, y, z) => { ctl.teleport(x, y + 0.3, z, 0); return ctl.grounded ? ctl.pos.y : -Infinity; };
  const steam = (c) => L.vents.some((v) => Math.hypot(v.x - c.x, v.z - c.z) < 0.1);
  const spots = SALTMARSH_SPOTS.map((k) => ({ id: k, ...(L.questSpots[k] || {}) }));
  for (const [what, list] of [['coin', L.coins.filter((c) => !steam(c))], ['cache', L.caches], ['chest', L.chests], ['lantern', L.checkpoints], ['spot', [{ id: 'spawn', ...L.spawn }, { id: 'vault', ...L.vault }, { id: 'leftBehind', ...L.leftBehind }, ...spots]]]) {
    for (const c of list) {
      const air = what === 'coin' && L.pieces.every((p) => Math.abs(p.top - c.y) > 0.01) && Math.abs(c.y - L.groundAt(c.x, c.z)) > 0.01;
      if (!air && !(Math.abs(stand(c.x, c.y, c.z) - c.y) < 0.15)) errors.push(`${what} ${c.id ?? ''}: not on ground you can stand on (${c.x?.toFixed(1)}, ${c.y?.toFixed(1)}, ${c.z?.toFixed(1)})`);
    }
  }
  // what was left behind is off the way up: not walked into on the way to the bell, and not over an edge
  const off = Math.min(...L.route.map((q) => Math.abs(q.y - L.leftBehind.y) < 1.5 ? Math.hypot(q.x - L.leftBehind.x, q.z - L.leftBehind.z) : Infinity));
  if (off < 5) errors.push(`what was left behind is ${off.toFixed(1)} m from the way up: it should be off it`);
  // the four spots: in the quests' order each is higher than the last, the way up passes each, in that order
  let last = -Infinity, far = -1;
  for (const s of spots) {
    if (!(s.y > last + 1)) errors.push(`quest spot ${s.id}: not further up than the one before it (${s.y?.toFixed(1)} after ${last.toFixed(1)})`);
    last = s.y;
    const i = L.route.findIndex((q) => q.spot === s.id);
    if (i < 0 || Math.hypot(L.route[i].x - s.x, L.route[i].z - s.z) > 0.3 || Math.abs(L.route[i].y - s.y) > 0.3) errors.push(`quest spot ${s.id}: the way up doesn't come within reach of it`);
    if (i <= far) errors.push(`quest spot ${s.id}: reached before the one it follows`);
    far = i;
    if (L.pieces.some((p) => p.crumble && footGap([[s.x, s.z]], p.foot) < 0.5) || L.vents.some((v) => Math.hypot(v.x - s.x, v.z - s.z) < 1.5)) errors.push(`quest spot ${s.id}: on something that crumbles, or in a vent's mouth`);
  }
  // crumbling basalt is never a lantern's footing; every piece that crumbles and every vent has its collider
  for (const c of L.crumbles) {
    const p = byId[c.id];
    if (L.checkpoints.some((k) => Math.abs(k.y - p.top) < 0.3 && footGap([[k.x, k.z]], p.foot) < 0.01)) errors.push(`${p.id} ${p.kind}: crumbles under a lantern`);
    if (!L.colliders.some((q) => q.crumble === c.id)) errors.push(`${p.id} ${p.kind}: crumbles, but no collider carries it`);
  }
  for (const v of L.vents) if (!L.colliders.some((q) => q.vent === v.id)) errors.push(`vent ${v.id}: no collider carries it`);
  // when a piece crumbles you go into the lava: nothing under it to stand on above where the lava burns (hazards.js)
  for (const c of L.crumbles) {
    const q = L.pools.find((k) => c.x > k.x0 && c.x < k.x1 && c.z > k.z0 && c.z < k.z1);
    const gone = new CharacterController({ ...L, colliders: L.colliders.filter((k) => k.crumble !== c.id) }, P);
    gone.teleport(c.x, c.y + 0.05, c.z, 0);
    for (let i = 0; i < 120 && !gone.grounded; i++) gone.update(1 / 60, {});
    if (!q || !(gone.pos.y < q.y - 0.3) || gone.pos.y < q.floor) errors.push(`${c.id}: when it crumbles you land at ${gone.pos.y.toFixed(1)} m, not in the lava${q ? ` (which burns below ${(q.y - 0.3).toFixed(1)})` : ''}`);
  }
  // every lantern is lit by walking the way up (ashore.js lights one within 2 m)
  for (const c of L.checkpoints) if (!L.route.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 1.9 && Math.abs(q.y - c.y) < 1)) errors.push(`lantern ${c.id}: the way up doesn't pass within reach of it`);
  // each terrace is more than a jump above the one below, and so is every wall round it
  const wall = D.stepWall[0], tops = [SALT.strand, R.quay.top, R.first.top, R.square.top, R.yard.top];
  for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] < wall) errors.push(`terrace ${i} is only ${(tops[i] - tops[i - 1]).toFixed(1)} m above the one below: a jump would do`);
  const names = Object.keys(R);
  names.forEach((k, i) => { const up = R[names[i + 1]]?.top ?? L.stump.top; if (R[k].cliff - up < wall) errors.push(`the cliff beside the ${k} is only ${(R[k].cliff - up).toFixed(1)} m above the terrace over it`); });
  // the lava is deep enough to fall into from every bank (hazards.js: 0.3 m under its surface)
  for (const q of L.pools) {
    const bedY = Math.max(L.groundAt((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2), ...L.blocks.filter((b) => b.look === 'bed' && b.z0 === q.z0).map((b) => b.top));
    if (!(bedY < q.y - 0.5)) errors.push(`the lava at z ${q.z0}: its bed (${bedY.toFixed(1)}) is not far enough under its surface (${q.y.toFixed(1)})`);
  }
  // the dock is the only way up from the strand: the quay's wall is more than a jump, and so is the dock's
  // inner end from the ash drifted against the rest of it
  const P1 = L.dock[0], P2 = L.dock[1];
  let drift = 0, beside = 0;
  for (let z = SALT.town.z1; z <= 72; z += 0.25) for (let x = -8; x <= 8; x += 0.25) {
    const h = saltGround(x, z);
    if (z <= P1.z1 + 1.2) beside = Math.max(beside, h);
    drift = Math.max(drift, h);
  }
  if (P1.top - beside < wall) errors.push(`the dock's inner end is only ${(P1.top - beside).toFixed(1)} m above the strand beside it: a jump would do`);
  if (drift > P2.top || P2.top - drift > P.stepUp) errors.push(`the ash against the dock rises to ${drift.toFixed(2)} m: it should bring you level with its deck (${P2.top})`);
  // from the strand, running and jumping at the hill's bank all the way round (but before the quay): nobody gets up it
  let high = 0;
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    let x = Math.cos(a) * 120, z = Math.sin(a) * 120;
    for (let i = 0; i < 400 && inland(x, z) < 3; i++) { x -= Math.cos(a) * 0.5; z -= Math.sin(a) * 0.5; }
    if (z > SALT.town.z1 - 4 && Math.abs(x) < SALT.town.x1 + 3) continue;
    ctl.teleport(x, saltGround(x, z) + 0.05, z, 0);
    for (let i = 0; i < 60 * 7; i++) {
      ctl.update(1 / 60, { wishX: -Math.cos(a), wishZ: -Math.sin(a), run: true, jumpPressed: i % 40 === 0, jumpHeld: true });
      if (ctl.grounded) high = Math.max(high, ctl.pos.y);
    }
  }
  if (high > SALT.strand + 2.4) errors.push(`from the strand a run at the hill's bank gets up to ${high.toFixed(1)} m`);
  if (L.coins.length < 40 || L.coins.length > 80) errors.push(`coins ${L.coins.length} not in 40..80`);
  const ids = [...L.coins, ...L.caches, ...L.chests, ...L.checkpoints].map((c) => c.id);
  if (new Set(ids).size !== ids.length || ids.some((id) => !/^os-/.test(id))) errors.push('every pickup needs an id of its own that starts with os-');
  const stats = { blocks: L.blocks.length, pieces: L.pieces.length, coins: L.coins.length, jumps: main.jumps, launches: main.launches, chestJumps: chest.jumps, crumbles: L.crumbles.length, looks: sight.looks, nearest: sight.nearest };
  return { errors, stats };
}

/**
 * Can the chest be seen from the way up? Every half metre along the route (a vent's throw goes up its column,
 * then over), from eye height, a line to each of nine points on the chest (its middle, and round its lid),
 * against the level's colliders and its ground. Returns { seen: [{ x, y, z, i }], looks, nearest }: where it
 * shows, how many looks were taken, and how close the nearest one stood (m).
 */
export function chestSight(L, P = ASHORE) {
  const c = L.chests[0], eye = P.height - 0.1, seen = [], targets = [[0, 0.3, 0]];
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) targets.push([dx * 0.35, 0.55, dz * 0.25]);
  let looks = 0, nearest = Infinity;
  const look = (x, y, z, i) => {
    const o = { x, y: y + eye, z };
    looks++;
    nearest = Math.min(nearest, Math.hypot(c.x - x, c.y - y, c.z - z));
    for (const [tx, ty, tz] of targets) {
      const dir = { x: c.x + tx - o.x, y: c.y + ty - o.y, z: c.z + tz - o.z }, d = Math.hypot(dir.x, dir.y, dir.z);
      if (!raycast(L, o, dir, d).hit) { seen.push({ x, y, z, i }); return; }
    }
  };
  for (let i = 1; i < L.route.length; i++) {
    const A = L.route[i - 1], B = L.route[i];
    const legs = B.edge === 'launch' ? [[A, { x: A.x, y: B.y + 0.5, z: A.z }], [{ x: A.x, y: B.y + 0.5, z: A.z }, B]] : [[A, B]];
    for (const [a, b] of legs) {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.5));
      for (let k = 0; k < n; k++) look(a.x + (b.x - a.x) * (k / n), a.y + (b.y - a.y) * (k / n), a.z + (b.z - a.z) * (k / n), i);
    }
  }
  const E = L.route[L.route.length - 1];
  look(E.x, E.y, E.z, L.route.length - 1);
  return { seen, looks, nearest };
}
