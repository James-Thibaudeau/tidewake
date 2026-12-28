// A port's town as a level to walk round (Phase 22.1, docs/shipped-plans.md, "Phase 22: A walk round
// the harbour"). Laid from the same layoutTown(I) the sea view is drawn from, so the quay, the streets,
// the square and every house are where they are from the deck; nothing is laid out a second time.
//   the ground     the island's, with the paving on it as town-shapes.js lays it (the quay no lower than
//                  its top, a walled edge to the sea), the pier out to your ship, the boardwalks on piles
//   colliders      every building from its own template's parts (a box, a roof, a tower, a battery, an
//                  arch), on its plinth or its deck on piles; the steps at its door; the small things;
//                  the air over a pitched roof or a market stall (tag 'air'), kept so nobody stands on one
//   places         the port screen's tabs as doors: a spot in front of each, chosen by rule (placesFor)
//   the way up     each town's way up to its feature (wayFor: a stair round a tower, a stair to a wall
//                  walk, the lantern stair, a path), its rails (tag 'rail'), and the bench at the top,
//                  with the keepsake beside it
// Space: the island's own (x, z from its middle, as layoutTown's), y up from the sea.
// Pure (no three.js, no DOM): town-walk.js holds it to its limits in Node, and 22.2 builds it.
import { ASHORE } from '../config.js';
import { islandHeight } from '../island-forms.js';
import { layoutTown, lotPoint, lotsOverlap, pondTop, thingParts, QUAY, STILTS } from '../town-layout.js';
import { stairOf } from '../town-stair.js';
import { piersOf, sableStand } from '../far-harbour.js';
import { FEATURE_SITES } from '../town-styles.js';
import { arenaOf, hullHalf, hullTop } from '../town-bits.js';
import { obox, cyl } from './shapes.js';
import { TOWN_WALK, inPlan, spanOf, wayFor } from './town-ways.js';

/** The places, and the port screen's tab each opens (ui/port.js's data-tab). */
export const PLACE_TABS = { shipwright: 'shipwright', paint: 'paintyard', chandler: 'stores', board: 'quests', tailor: 'tailor', grandma: 'grandma' };

// what each kind of paving lifts above the ground, as town-shapes.js lays it (the quay and the main
// street no lower than the quay's top); the order a cell takes when two ribbons cross it
const LIFT = { quay: 0.12, main: 0.2, square: 0.24, lane: 0.14, path: 0.17 };
const KINDS = ['', 'path', 'lane', 'square', 'main', 'quay', 'stair'];
const CELL = 0.5;
// how far to the side of a stair up from the square its quest board is read (clear of the lanterns' posts)
const BESIDE_STAIR = 5.2;

/**
 * The paving as a grid: which ribbon covers each cell (the highest in KINDS where two cross), so the
 * ground can be asked in a moment. A ribbon covers the quads town-shapes.js draws between its points.
 */
export function paveGrid(paving, extra = []) {
  const all = [...paving, ...extra];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const P of all) for (const p of P.pts) { x0 = Math.min(x0, p.x - P.w); z0 = Math.min(z0, p.z - P.w); x1 = Math.max(x1, p.x + P.w); z1 = Math.max(z1, p.z + P.w); }
  const nx = Math.ceil((x1 - x0) / CELL) + 1, nz = Math.ceil((z1 - z0) / CELL) + 1, kind = new Uint8Array(nx * nz);
  for (const P of all) {
    const k = KINDS.indexOf(P.steps ? 'stair' : P.kind);
    if (k < 1) continue;
    for (let i = 1; i < P.pts.length; i++) {
      const a = P.pts[i - 1], b = P.pts[i], len = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
      const lo = [Math.min(a.x, b.x) - P.w, Math.min(a.z, b.z) - P.w], hi = [Math.max(a.x, b.x) + P.w, Math.max(a.z, b.z) + P.w];
      for (let gi = Math.floor((lo[0] - x0) / CELL); gi <= Math.ceil((hi[0] - x0) / CELL); gi++) for (let gj = Math.floor((lo[1] - z0) / CELL); gj <= Math.ceil((hi[1] - z0) / CELL); gj++) {
        if (gi < 0 || gj < 0 || gi >= nx || gj >= nz) continue;
        const x = x0 + gi * CELL, z = z0 + gj * CELL, along = (x - a.x) * ux + (z - a.z) * uz, across = Math.abs((x - a.x) * -uz + (z - a.z) * ux);
        // (each joint round, so a bend leaves no hole on its outside)
        const off = along < 0 ? Math.hypot(x - a.x, z - a.z) : along > len ? Math.hypot(x - b.x, z - b.z) : across;
        if (off > P.w / 2 || ((i === 1 && along < -0.05) || (i === P.pts.length - 1 && along > len + 0.05))) continue;
        if (kind[gj * nx + gi] < k) kind[gj * nx + gi] = k;
      }
    }
  }
  return (x, z) => {
    const gi = Math.round((x - x0) / CELL), gj = Math.round((z - z0) / CELL);
    return gi < 0 || gj < 0 || gi >= nx || gj >= nz ? '' : KINDS[kind[gj * nx + gi]];
  };
}

// ------------------------------------------------------------------ colliders from a template's parts
/**
 * A lot's parts as colliders, in the island's space: boxes, roofs and spires as the boxes round them,
 * towers as cylinders, an upturned hull in slices, an arena's ring wall in chords. Windows, doors and
 * signs are flat and lanterns are small: neither is anything to walk into.
 */
// how high the air kept over a pitched roof reaches: past any hop from beside it, a terrace's included
const ROOF_AIR = 8;

/**
 * A chord of arena A (arenaOf's, stood at M; `at`: its space to the island's): side i of it from r0 out to r1 and from y0 up to y1,
 * `spare` longer than the side is; cut into `n` by its depth where its corners would stand out into the way in beside it.
 */
function chords(A, M, at, i, r0, r1, y0, y1, tag, { n = 1, spare = 0 } = {}) {
  const step = Math.PI / A.sides, a = (2 * i + 1) * step;
  return Array.from({ length: n }, (_, k) => {
    const s0 = r0 + ((r1 - r0) * k) / n, s1 = r0 + ((r1 - r0) * (k + 1)) / n, r = (s0 + s1) / 2, [cx, cz] = at(A.x + Math.cos(a) * r, A.z - Math.sin(a) * r);
    return obox(cx, M.y + A.y + (y0 + y1) / 2, cz, (s1 - s0) / 2, (y1 - y0) / 2, s1 * Math.tan(step) + spare, M.yaw + a, tag);
  });
}

/** What keeps the camera a little off an arena's stands, tier by tier (level.screens: in its way and not in yours): right against one, it would look in behind the seats. */
function standScreens(T) {
  const L = T.feature, p = L && T.spec.kit.templates[L.kind].parts.find((q) => q[0] === 'arena');
  if (!p) return [];
  const A = arenaOf(p), M = { y: L.floor, yaw: L.yaw }, at = (lx, lz) => lotPoint(L, lx, lz), out = [];
  for (let i = 0; i < A.sides; i++) if (i !== A.gate) for (const { r0, r1, y0 } of A.tiers) out.push(...chords(A, M, at, i, r1 - OFF_STANDS, r0, 0, y0 + OFF_STANDS, 'stone'));
  return out;
}
const OFF_STANDS = 0.28;

function partColliders(M, parts, out, tag = 'stone', below = Infinity) {
  const k = M.k || 1, mx = M.mirror ? -1 : 1, c = Math.cos(M.yaw), s = Math.sin(M.yaw);
  const at = (lx, lz) => [M.x + lx * mx * k * c + lz * k * s, M.z - lx * mx * k * s + lz * k * c];
  for (const p of parts) {
    const [kind] = p;
    if (kind === 'quad') continue;
    if (kind === 'box' || kind === 'gable' || kind === 'hip' || kind === 'ball') {
      let [, , w, h, d, x, y, z] = p;
      if (kind === 'ball') { w *= 2; d *= 2; y -= h; h *= 2; }
      if (w < 0.35 && d < 0.35 && h < 0.5) continue;               // (a lantern, a bracket)
      if (y * k >= below) continue;                                  // (overhead: an awning, a cord)
      const [cx, cz] = at(x, z);
      out.push(obox(cx, M.y + (y + h / 2) * k, cz, (w / 2) * k, (h / 2) * k, (d / 2) * k, M.yaw, tag));
      // (a pitched roof is for looking at, not standing on: the air over it is kept, out of reach of any hop)
      if (kind === 'gable' || kind === 'hip') out.push(obox(cx, M.y + (y + h) * k + ROOF_AIR / 2, cz, (w / 2) * k, ROOF_AIR / 2, (d / 2) * k, M.yaw, 'air'));
    } else if (kind === 'cyl') {
      const [, , rTop, h, rBase, x, y, z] = p;
      if (y * k >= below) continue;
      const [cx, cz] = at(x, z);
      out.push(cyl(cx, cz, Math.max(rTop, rBase) * k, M.y + y * k, M.y + (y + h) * k, tag));
    } else if (kind === 'hull') {
      // an upturned hull: slices a metre long and an eighth of her height deep, each as wide as she is at its top
      const [, , len, beam, h, x, y, z] = p, N = 8;
      for (let xs = -len / 2; xs < len / 2 - 1e-6; xs += 1) {
        const t = (xs + 0.5) / (len / 2), top = h * hullTop(t);
        for (let j = 0; j < N; j++) {
          const half = (beam / 2) * hullHalf(t, (j + 1) / N);
          if (half < 0.05) continue;
          const [cx, cz] = at(x + xs + 0.5, z);
          out.push(obox(cx, M.y + y + top * (j + 0.5) / N, cz, 0.5, top / N / 2, half, M.yaw, 'wood'));
        }
      }
    } else if (kind === 'arena') {
      // an arena: its ring wall, from the gallery's roof to the outside, in chords; the stands and the barrier as they are
      // drawn (town-shapes.js), the air over them kept (nobody climbs in among the seats); the sand; and its way in
      const A = arenaOf(p), { ro, ri, h, x, y, z, sides, gate, gateH, rr, shelf, top, low, tiers } = A, chord = (...a) => out.push(...chords(A, M, at, ...a));
      for (let i = 0; i < sides; i++) {
        const by = gate >= 0 && (i === (gate + 1) % sides || (i + 1) % sides === gate);
        if (i === gate) { chord(i, rr, ro, gateH, h, tag, { spare: 0.05 }); continue; }   // (over the way in, the rim goes on)
        chord(i, rr, ro, 0, h, tag, by ? { n: 4 } : { spare: 0.05 });
        if (gate < 0) continue;                                    // (nobody gets into one with no way in)
        for (const { r0, r1, y0 } of tiers) chord(i, r1, r0, 0, y0, tag);
        chord(i, ri, shelf, 0, low, tag, { n: by ? 2 : 1 });
        chord(i, ri, rr, low, top, 'air', { n: by ? 4 : 1 });
      }
      const [cx, cz] = at(x, z);
      out.push(cyl(cx, cz, gate < 0 ? rr : ro, M.y + y - 1, M.y + y + 0.05, 'sand'));
    }
  }
}

/** Every lot: its plinth (or its deck on piles), its building, and the steps at its door. */
function lotColliders(T, out) {
  const K = T.spec.kit;
  for (const L of T.lots) {
    const tpl = K.templates[L.kind], c = Math.cos(L.yaw), s = Math.sin(L.yaw);
    const M = { x: L.x, y: L.floor, z: L.z, yaw: L.yaw, mirror: L.mirror };
    if (L.footing === 'stilts') out.push(obox(L.x, L.floor - 0.175, L.z, L.hw + 0.15, 0.175, L.hd + 0.15, L.yaw, 'wood'));
    else { const y0 = L.base - 0.7; out.push(obox(L.x, (y0 + L.floor) / 2, L.z, L.hw + 0.15, (L.floor - y0) / 2, L.hd + 0.15, L.yaw, 'stone')); }
    // (a hollow one, that you go up inside: its walls, and the rest of it but the solid blocks they stand for)
    if (tpl.shell) partColliders(M, tpl.shell, out, 'shell');
    // (what hangs on a hollow one over your head, its lanterns, goes with its walls when it is cut open: camera.js)
    const hung = (p) => !!tpl.shell && p[6] > tpl.cuts.at[0] + 1.6;
    if (tpl.shell) partColliders(M, tpl.parts.filter((p) => p[1] !== 'hall' && hung(p)), out, 'shell');
    partColliders(M, tpl.shell ? tpl.parts.filter((p) => p[1] !== 'hall' && !hung(p)) : tpl.parts, out, L.role === 'feature' || L.role === 'mill' ? 'stone' : 'wood');
    // the steps down from its door, built up from the ground
    for (const p of K.things.steps.slice(0, L.steps)) {
      const [, , w, h, d, x, y, z] = p, lx = (L.mirror ? -1 : 1) * (x + (tpl.door || 0)), lz = z + L.hd, y0 = L.base - 0.7, y1 = L.floor + y + h;
      out.push(obox(L.x + lx * c + lz * s, (y0 + y1) / 2, L.z - lx * s + lz * c, w / 2, (y1 - y0) / 2, d / 2, L.yaw, 'stone'));
    }
  }
}

/** The small things, from their parts, on the ground where they stand (as town-shapes.js stands them). */
function thingColliders(T, ground, out) {
  const K = T.spec.kit;
  for (const Th of T.things) {
    const parts = thingParts(K, Th);
    if (!parts) continue;
    const M = { x: Th.x, y: Th.y ?? ground(Th.x, Th.z) - 0.05, z: Th.z, yaw: Th.yaw, k: Th.k };
    partColliders(M, parts, out, 'wood', ASHORE.height);
    if (Th.kind === 'stall') out.push(stallAir(M, parts));
  }
}

/**
 * The air over a market stall, kept as over a roof, all of it from the ground up: on a hill a full jump from behind
 * one just reaches its post's top, and from there you would come down on the counter, in among the goods.
 */
function stallAir(M, parts) {
  const k = M.k || 1, legs = parts.filter((p) => p[0] === 'box' && p[6] * k < ASHORE.height);   // (posts and counter, not the awning)
  const hw = Math.max(...legs.map((p) => Math.abs(p[5]) + p[2] / 2)) * k, hd = Math.max(...legs.map((p) => Math.abs(p[7]) + p[4] / 2)) * k;
  const h = Math.max(...legs.map((p) => p[6] + p[3])) * k + ROOF_AIR;
  return obox(M.x, M.y + h / 2, M.z, hw, h / 2, hd, M.yaw, 'air');
}

/** What a kit draws face by face and you would still walk into (the eastern lighthouse's tower, a skiff's hull): told as `solid` in a template and `solids` by thing, never drawn. */
function faceColliders(T, ground, out) {
  const K = T.spec.kit;
  for (const L of T.lots) if (K.templates[L.kind].solid) partColliders({ x: L.x, y: L.floor, z: L.z, yaw: L.yaw, mirror: L.mirror }, K.templates[L.kind].solid, out);
  for (const Th of T.things) if (K.solids?.[Th.kind]) partColliders({ x: Th.x, y: Th.y ?? ground(Th.x, Th.z) - 0.05, z: Th.z, yaw: Th.yaw, k: Th.k }, K.solids[Th.kind], out, 'wood');
}

/**
 * The boardwalks before the houses on piles, as town-shapes.js draws them (planks at the stilts' deck), and
 * how you get onto one: it begins a little seaward of the quay's end and half a metre above it, so it is
 * carried back along the quay's front and a step laid up to it from the quay. The sea never draws those two:
 * they go in `added`, the way up's own, and are drawn with it (ashore/town.js).
 */
function boardwalks(T, ground, out, added) {
  const D = STILTS.deck - 0.1, thick = 0.3;
  for (const P of T.paving) {
    if (P.kind !== 'boardwalk' || P.pts.length < 2) continue;
    const plank = (x, z, ux, uz, hl, hw, top, to = out) => to.push(obox(x, top - thick / 2, z, hw, thick / 2, hl, Math.atan2(ux, uz), 'wood'));
    for (let i = 1; i < P.pts.length; i++) {
      const a = P.pts[i - 1], b = P.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (l > 1e-3) plank((a.x + b.x) / 2, (a.z + b.z) / 2, (b.x - a.x) / l, (b.z - a.z) / l, l / 2 + 0.05, P.w / 2, D);
    }
    const [a, b] = P.pts, l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, back = 0.8;
    const cx = a.x - ux * (back + 0.05), cz = a.z - uz * (back + 0.05), off = P.w / 2 + 0.3, sx = cx - a.px * off, sz = cz - a.pz * off;
    plank(cx, cz, ux, uz, back + 0.05, P.w / 2, D, added);
    const quay = Math.max(QUAY.top, ground(sx - a.px * 0.6, sz - a.pz * 0.6) + LIFT.quay);
    added.push(obox(sx, (quay + D) / 2 - 0.5, sz, 0.35, 0.5, back, Math.atan2(ux, uz), 'wood'));
  }
}

// ------------------------------------------------------------------ places
/**
 * Where each place is, by rule, so every town has all five (six at Port Haven):
 *   shipwright  the quay's lot nearest the slipway where there is one, else the first on the side the boat lies
 *   paint       the next along the quay from it, away from the pier
 *   chandler    the first on the quay the other side of the pier
 *   board       on the square: before the feature's door where the feature stands there, else at the square's head
 *               (beside the foot of the stair, where the way on up is one: never before it)
 *   tailor      the first lot up the main street (the lowest row, the nearest the street)
 *   grandma     her cottage
 * The tavern keeps its own door. Each is { id, tab, lot, x, z, yaw }: where to stand, facing the door.
 */
export function placesFor(T, out0 = null) {
  const quay = T.lots.filter((L) => L.row === 0 && L.footing === 'ground' && L.kind !== 'tavern');
  const slip = T.reserved.find((R) => R.name === 'slipway');
  const bySide = (side) => quay.filter((L) => Math.sign(L.s) === side).sort((a, b) => Math.abs(a.s) - Math.abs(b.s));
  let ship;
  if (slip) ship = [...quay].sort((a, b) => Math.hypot(a.x - slip.x, a.z - slip.z) - Math.hypot(b.x - slip.x, b.z - slip.z))[0];
  else ship = bySide(1)[0];
  const side = Math.sign(ship.s), along = bySide(side), paint = along[along.indexOf(ship) + 1] || along.find((L) => L !== ship) || bySide(-side)[1];   // (a small town may have one lot on that side)
  const chandler = bySide(-side)[0];
  const tailor = T.lots.filter((L) => L.row >= 1 && L.role === 'street' && L.footing === 'ground' && Math.abs(L.s) - L.hw < T.spec.kit.street / 2 + 2.5).sort((a, b) => a.row - b.row || Math.abs(a.s) - Math.abs(b.s))[0];
  const door = (id, L) => {
    const tpl = T.spec.kit.templates[L.kind], [x, z] = lotPoint(L, (L.mirror ? -1 : 1) * (tpl.door || 0), L.hd + 0.6 * L.steps + TOWN_WALK.door + (tpl.stand || 0));   // (`stand`: further out, past a bay window beside the door)
    return { id, tab: PLACE_TABS[id], lot: L, x, z, yaw: L.yaw + Math.PI };
  };
  const out = [door('shipwright', ship), door('paint', paint), door('chandler', chandler)];
  if (FEATURE_SITES[T.spec.feature] === 'square') {
    // (in front of the tower's door, out past its stair)
    const [x, z] = lotPoint(T.feature, 0, out0 ?? T.feature.hd + TOWN_WALK.door);
    out.push({ id: 'board', tab: PLACE_TABS.board, lot: T.feature, x, z, yaw: T.feature.yaw + Math.PI });
  }
  else { const [x, z] = lotPoint(T.square, FEATURE_SITES[T.spec.feature] === 'line' ? -BESIDE_STAIR : 0, -T.square.hd + 3.5); out.push({ id: 'board', tab: PLACE_TABS.board, lot: null, x, z, yaw: T.ahead + Math.PI }); }
  out.push(door('tailor', tailor));
  if (T.cottage) out.push(door('grandma', T.cottage));
  return out;
}

// ------------------------------------------------------------------ the level
/** A pier, as world.js builds it: planks on piles from just inside the coast (`P.coastR`) out to deep water (`P.endR`) the way `angle` runs, `P.o` across from the dock's line; a wider deck at its end, a barrel and a crate on it. */
export function layPier(angle, P, colliders) {
  const W = TOWN_WALK, dir = [Math.cos(angle), Math.sin(angle)], perp = [-dir[1], dir[0]], yaw = Math.atan2(dir[0], dir[1]), along = (r, u = 0) => [dir[0] * r + perp[0] * u, dir[1] * r + perp[1] * u];
  const start = P.coastR * 0.9, len = P.endR - start;
  { const [x, z] = along(start + len / 2, P.o); colliders.push(obox(x, W.pier.top - 0.125, z, W.pier.half, 0.125, len / 2, yaw, 'wood')); }
  { const [x, z] = along(start + len - 1.5, P.o), E = W.pier.end; colliders.push(obox(x, E.top - 0.15, z, E.hw, 0.15, E.hd, yaw, 'wood')); }
  { const [x, z] = along(start + len - 2, P.o - 1.4); colliders.push(cyl(x, z, 0.45, W.pier.top, W.pier.top + 1.0, 'wood')); }
  { const [x, z] = along(start + len - 2, P.o + 1.2); colliders.push(obox(x, W.pier.top + 0.45, z, 0.5, 0.45, 0.5, yaw + 0.4, 'wood')); }
}

/**
 * Island I's town as a level (null where the port has no town). `ground(x, z)` is the island's height
 * in its own space (default: islandHeight; the game passes the ground as it is drawn), and `paved(x, z)`
 * the top of the paving as it is drawn there, -Infinity where there is none (town-shapes.js laidTop; without
 * it, the ground and what each kind of paving lifts, on a grid of half a metre). Follows the level contract in shapes.js, plus:
 *   town        the layout (layoutTown's)
 *   places      [{ id, tab, lot, x, y, z, yaw }]: where to stand to open each pane
 *   way         { feature, pieces, foot, top, bench: { x, y, z, yaw }, keepsake: { x, y, z } }: the way up
 *               (its pieces as town-ways.js lays them), the bench at its top, where you stand to sit
 *               and which way you look, and the keepsake beside it (and at Brightwater `ring`, the bull ring's floor and its gate: town-ways.js ringOf)
 *   aboard      { x, y, z, r }: walk into this on the pier to go back aboard
 *   screens     what is in the camera's way and not in yours (the near kit adds what hangs over the street: town-near.js)
 *   streets     true: houses close on both sides, for the camera (camera.js)
 *   edge        { x, z, r }: the town's edge, which keeps you in it
 *   inside      a way up inside a building, where it has one: which storey you are in, at(x, y, z), and what is laid there (ashore/town-inside.js)
 *   pier        the pier as an oriented box (layoutTown's)
 *   sable       { x, y, z, yaw }: where Sable stands when they are in, where it isn't on your own pier (the far harbour's third)
 *   paveAt(x, z)   which paving is under (x, z): '' | 'quay' | 'main' | 'square' | 'lane' | 'path' | 'stair' | 'ice' (a pond)
 */
export function buildTownLevel(I, { ground = (x, z) => islandHeight(I, I.x + x, I.z + z), paved = null, layout = layoutTown(I) } = {}) {
  const T = layout;
  if (!T) return null;
  const W = TOWN_WALK, D = I.dock, dir = [Math.cos(D.angle), Math.sin(D.angle)], perp = [-dir[1], dir[0]];
  const colliders = [];
  lotColliders(T, colliders);
  thingColliders(T, ground, colliders);
  faceColliders(T, ground, colliders);

  // the pier (the far harbour has two more, either side of it: far-harbour.js)
  const along = (r, u = 0) => [dir[0] * r + perp[0] * u, dir[1] * r + perp[1] * u];
  const harbour = T.spec.feature === 'greatGate', piers = harbour ? piersOf(I) : [{ o: 0, coastR: D.coastR, endR: D.endR }];
  for (const P of piers) layPier(D.angle, P, colliders);
  // world.js's own lighthouse, where the town doesn't draw one; ground held back (the slipway: its works, fenced off)
  if (T.lighthouse && !T.light) { const g = ground(T.lighthouse.x, T.lighthouse.z); colliders.push(cyl(T.lighthouse.x, T.lighthouse.z, 2.2, g - 1, g + 12, 'stone')); }
  for (const R of T.reserved) colliders.push(obox(R.x, 0.5, R.z, R.hw, 3.5, R.hd, R.yaw, 'wood'));

  // the way up (town-ways.js), with its own paving where it is a path
  const way = wayFor(T, ground, colliders);
  // (a frozen pond is walked on like paving: its people may cross it)
  const grid = paveGrid(T.paving, way.paving || []), pond = T.pond && pondTop(T.pond, ground);
  const paveAt = pond ? (x, z) => grid(x, z) || (pond(x, z).ice ? 'ice' : '') : grid;
  // (with the paving as drawn to stand on, nothing goes by the grid: the way up's own is the near kit's to draw and lay)
  const byGrid = !paved ? grid : () => '';
  // (a stair that lies on the hill is walked as paving is: town-stair.js)
  const flights = T.paving.filter((P) => P.steps).map((P) => stairOf(P, ground)).filter((F) => !F.level);
  const groundAt = (x, z) => { let y = pavedAt(x, z); for (const F of flights) y = Math.max(y, F.at(x, z)); return y; };
  const pavedAt = (x, z) => {
    const g = ground(x, z), laid = paved ? paved(x, z) : -Infinity;
    if (laid > g) return laid;
    if (pond && !paved) { const P = pond(x, z); if (P.y > g) return P.y; }
    const k = byGrid(x, z);
    if (k === 'quay') return Math.max(QUAY.top, g + LIFT.quay);
    if (k === 'main') return Math.max(QUAY.top + 0.08, g + LIFT.main);
    return k && LIFT[k] ? g + LIFT[k] : g;
  };
  // the quay's wall: down into the water along its edge to the sea and across both its ends
  // (never up through the deck of something on piles that stands over it: Driftwood Landing's hull)
  const deckOver = (x, z) => T.lots.reduce((y, L) => (L.footing === 'stilts' && lotsOverlap(L, { x, z, yaw: 0, hw: 0.2, hd: 0.2 }) ? Math.min(y, L.floor) : y), Infinity);
  for (const P of T.paving) {
    if (P.kind !== 'quay') continue;
    const half = P.w / 2, top = (x, z) => Math.max(QUAY.top, ground(x, z) + LIFT.quay);
    const wall = (ax, az, bx, bz, nx, nz) => {
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-3) return;
      const x = (ax + bx) / 2 - nx * 0.15, z = (az + bz) / 2 - nz * 0.15, y1 = Math.min(Math.max(top(ax - nx * 0.2, az - nz * 0.2), top(bx - nx * 0.2, bz - nz * 0.2)), deckOver(x, z));
      colliders.push(obox(x, (QUAY.foot + y1) / 2, z, 0.15, (y1 - QUAY.foot) / 2, l / 2 + 0.05, Math.atan2(bx - ax, bz - az), 'stone'));
    };
    for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i]; wall(a.x + a.px * half, a.z + a.pz * half, b.x + b.px * half, b.z + b.pz * half, a.px, a.pz); }
    for (const [p, q] of [[P.pts[0], P.pts[1]], [P.pts[P.pts.length - 1], P.pts[P.pts.length - 2]]]) {
      const ux = p.x - q.x, uz = p.z - q.z, ul = Math.hypot(ux, uz) || 1;
      wall(p.x - p.px * half, p.z - p.pz * half, p.x + p.px * half, p.z + p.pz * half, ux / ul, uz / ul);
    }
  }
  boardwalks(T, ground, colliders, way.colliders);
  colliders.push(...way.colliders);
  // (where it snows, snow lies on everything but the stones)
  const snowy = T.spec.palette === 'snow';
  const groundTag = (x, z) => { const k = paveAt(x, z); return k && !(snowy && (k === 'lane' || k === 'path')) ? 'paving' : ground(x, z) < 1.4 ? 'sand' : snowy ? 'snow' : 'grass'; };

  // where you step ashore: on the pier beside your ship, looking up at the town
  const ship = D.endR - 6, [sx, sz] = along(ship, 0.9), [ax, az] = along(ship, 1.5);
  const spawn = { x: sx, y: W.pier.top, z: sz, yaw: Math.atan2(-dir[0], -dir[1]) };
  const level = { colliders, groundAt, groundTag, paveAt, waterY: 0, town: T, pier: T.pier };
  const settle = (x, z, y = Infinity) => surfaceAt(level, x, z, y);
  // (each on the ground before its door: under any eave or balcony that reaches out over it)
  const places = placesFor(T, way.door).map((P) => ({ ...P, y: settle(P.x, P.z, (P.lot ? P.lot.floor : groundAt(P.x, P.z)) + 1) }));
  for (const k of ['foot', 'top', 'keepsake']) if (way[k]) way[k].y = settle(way[k].x, way[k].z, way[k].y ?? Infinity);
  way.bench.y = settle(way.bench.x, way.bench.z, way.bench.y ?? Infinity);

  // the town's edge: round the middle of it, past the farthest of it (the pier's end, every lot, the way up)
  const pts = [[sx, sz], ...piers.map((P) => along(P.endR, P.o)), ...T.lots.flatMap((L) => [[L.x, L.z, Math.hypot(L.hw, L.hd)]]), ...T.paving.flatMap((P) => P.pts.map((p) => [p.x, p.z, P.w / 2])), ...way.colliders.map((c) => (c.type === 'obox' ? [c.c[0], c.c[2]] : [c.x ?? c.min[0], c.z ?? c.min[2]]))];
  const cx = T.centre.x, cz = T.centre.z, r = Math.max(...pts.map(([x, z, e = 0]) => Math.hypot(x - cx, z - cz) + e)) + W.fence;
  return {
    ...level, screens: standScreens(T), bounds: { r: I.r * 1.3 }, edge: { x: cx, z: cz, r },
    spawn, exit: { x: ax, y: W.pier.top, z: az, r: 1.4 }, aboard: { x: ax, y: W.pier.top, z: az, r: 1.4 }, fallBack: spawn,
    checkpoints: [], coins: [], caches: [], chests: [], vault: null, streets: true,
    summit: { x: way.bench.x, y: way.bench.y, z: way.bench.z },
    places, way, ...(way.faces ? { faces: way.faces } : {}), ...(way.inside ? { inside: insideOf(way.inside) } : {}), ...(harbour ? { sable: { ...sableStand(I), y: W.pier.top } } : {}),
  };
}

/** A way up inside a building (the pagoda: town-ways.js), to be asked where you are in it: `at(x, y, z)`, which storey (or its gallery's), -1 outside. */
function insideOf(W) {
  const { frame: F, storeys, gallery: G } = W, c = Math.cos(F.yaw), s = Math.sin(F.yaw), last = storeys.length - 1;
  return {
    ...W,
    at(x, y, z) {
      const dx = x - F.x, dz = z - F.z, lx = dx * c - dz * s, lz = dx * s + dz * c, ly = y - F.floor;
      if (ly < storeys[0].y - 0.3 || ly > storeys[last].eave) return -1;
      const i = Math.max(0, storeys.findLastIndex((S) => ly > S.y - 0.12)), half = storeys[i].w / 2 + 0.25;
      if (Math.abs(lx) < half && Math.abs(lz) < half) return i;
      return i === last && lx > 0 && lx < G.x1 + 0.4 && lz > G.z0 - 0.4 && lz < G.z1 + 0.4 ? i : -1;
    },
  };
}

/**
 * The highest thing under (x, z) no higher than `below`: the ground (paving and all) or the top of a
 * collider (what you would stand on there, coming down from `below`).
 */
export function surfaceAt(level, x, z, below = Infinity) {
  let y = level.groundAt(x, z);
  for (const c of level.colliders) {
    if (!inPlan(c, x, z)) continue;
    const top = spanOf(c)[1];
    if (top <= below + 1e-6 && top > y) y = top;
  }
  return y;
}
