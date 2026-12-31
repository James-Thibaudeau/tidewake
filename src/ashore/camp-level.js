// New Saltmarsh as a level to walk round (Phase 26.1, docs/feature-plan.md, "Phase 26: New Saltmarsh on foot"), at
// whichever of its four looks it has got to. The refugees' camp is no Phase 14 town (no quay, no streets, no square), so
// it has a builder of its own, over the same layoutCamp(I, stage) the sea view is drawn from; what comes out is the level
// ashore/town-level.js gives for a town, so the places' signs, the people, the bench, the camera and the test walker
// (town-walk.js) go by it as they are.
//   the ground     the island's, bare: the trodden paths (camp-layout.js) lie on it and lift nothing
//   colliders      everything sea-camp.js draws, where and as high as it draws it: tents, fires, timber, the gardens' furrows
//                  and fences, frames and houses, the tower, the crane; the pier, and the jetty's nets and baskets
//                  Over what nobody should stand on or get into (a tent, a frame, a roof, a fire) the air is kept (tag 'air')
//   steps          up to each finished house's door, which the sea has never drawn: level.steps, for the near kit
//   the way up     the scaffolding round the bell tower: at look 0 there is none, only a plank to sit on beside the four
//                  posts; at look 1 one flight, from the hill behind to a staging along the front, level with the last
//                  course of stone; from look 2 on four flights to a gallery on three sides, round the belfry
//                  (town-ways.js roundShaft, the clock towers' own stair, laid by its layWay)
// The town never changes while you walk it: its look is the one it had as you stepped ashore.
// Space: the island's own (x, z from its middle), y up from the sea.
// Pure (no three.js, no DOM): tools/checks/campwalk.mjs walks all four.
import { layoutCamp, groundUnder, lotFloor, towerFoot, doorSteps, CAMP, JETTY } from '../camp-layout.js';
import { islandHeight } from '../island-forms.js';
import { lotPoint } from '../town-layout.js';
import { obox, cyl } from './shapes.js';
import { layPier, paveGrid, surfaceAt, PLACE_TABS } from './town-level.js';
import { TOWN_WALK, inPlan, layWay, roundShaft } from './town-ways.js';

// how high the air is kept over what nobody is to stand on: past any hop from beside it
const AIR = 8;

/** Shorthand for piece P of the camp: a box in its own space (its middle lx, lz, half sizes hw, hd, from y0 up to y1 above the sea). */
const boxIn = (P, lx, lz, hw, hd, y0, y1, tag) => { const [x, z] = lotPoint(P, lx, lz); return obox(x, (y0 + y1) / 2, z, hw, (y1 - y0) / 2, hd, P.yaw, tag); };

/** What stands in the camp at layout L, as colliders, on `ground`. Returns { colliders, steps (those of the houses' doors, by themselves) }. */
function standing(L, ground) {
  const out = [], steps = [], under = (P) => groundUnder({ h: ground }, P);
  const put = (...a) => out.push(boxIn(...a)), H = CAMP.house;
  for (const P of L.tents) {
    // (as wide as it is at the knee: its cloth comes in from there to the ridge)
    const y = under({ ...P, hw: P.w * 0.54 }).lo - 0.2, top = y + P.w * 0.93;
    put(P, 0, 0, P.w * 0.5, P.hd, y, top, 'wood');
    put(P, 0, 0, P.w * 0.5, P.hd, top, top + AIR, 'air');
  }
  for (const P of L.fires) { const y = ground(P.x, P.z); out.push(cyl(P.x, P.z, 1.2, y - 0.3, y + 2.3, 'stone'), cyl(P.x, P.z, 1.2, y + 2.3, y + 2.3 + AIR, 'air')); }
  // (two courses side by side, and one timber along the top)
  for (const P of L.stacks) { const y = ground(P.x, P.z), S = CAMP.stack; put(P, 0.14, 0, S.hw - 0.14, S.hd, y - 0.3, y + 1, 'wood'); put(P, 0, 0, 0.25, S.hd, y + 1, y + 1.5, 'wood'); }

  for (const P of L.beds) {
    // furrows along the slope, each on the lowest ground under it; a fence along the foot of the bed, post to post
    const low = (lz, us) => Math.min(...us.map((u) => ground(...lotPoint(P, u * P.hw, lz))));
    for (let r = 0; r < P.rows; r++) { const lz = (r - (P.rows - 1) / 2) * CAMP.bed.gap, y = low(lz, [-1, 0, 1]); put(P, 0, lz, P.hw, 0.31, y - 0.3, y + 0.4, 'grass'); }
    const lz = P.hd + 0.7, at = [-1, -0.33, 0.33, 1];
    for (let k = 0; k < 3; k++) { const y = low(lz, [at[k], at[k + 1]]); put(P, (at[k] + at[k + 1]) / 2 * P.hw, lz, (at[k + 1] - at[k]) / 2 * P.hw, 0.07, y - 0.15, Math.max(...[k, k + 1].map((i) => ground(...lotPoint(P, at[i] * P.hw, lz)))) + 0.95, 'wood'); }
  }
  for (const [i, P] of L.beds.entries()) if (i % 3 === 0) { const [x, z] = lotPoint(P, P.hw * 0.4, 0), y = ground(x, z); out.push(cyl(x, z, 0.2, y, y + 2.7, 'wood')); }   // (its scarecrow)

  for (const P of L.lots) {
    const G = under(P), fl = lotFloor(G), top = fl + H.wall, f = H.footing;
    put(P, 0, 0, P.hw + f, P.hd + f, G.lo - 0.9, fl, 'stone');
    if (P.state === 'house') {
      put(P, 0, 0, P.hw, P.hd, fl, top, 'wood');
      const [ex, ez] = H.eave;
      put(P, 0, 0, P.hw + ex, P.hd + ez, top, top + H.rise, 'wood');
      put(P, 0, 0, P.hw + ex, P.hd + ez, top + H.rise, top + H.rise + AIR, 'air');
      // up to its door
      for (const T of doorSteps(P, fl, ground, P.hand)) { const [x, z] = lotPoint(P, T.lx, T.lz); steps.push(boxIn(P, T.lx, T.lz, T.hw, T.hd, Math.min(ground(x, z), fl + T.top) - 0.5, fl + T.top, 'stone')); }
    } else {
      // a frame is open timber: you see through it, and are kept out of it; and its ladder
      put(P, 0, 0, P.hw + f, P.hd + f, fl, top + H.rise + AIR, 'air');
      put(P, P.hw * 0.45, P.hd + 0.75, 0.35, 0.55, G.lo - 0.5, top + 0.3, 'wood');
    }
  }
  if (L.crane) {
    const C = L.crane, y = C.deck;
    put(C, 0, 0, C.hw, C.hd, under(C).lo - 1.2, y, 'wood');
    put(C, 0, -0.3, 0.65, 0.65, y, y + 0.5, 'wood');
    put(C, 0, -0.3, 0.17, 0.17, y + 0.5, y + 6.4, 'wood');
  }
  return { colliders: [...out, ...steps], steps };
}

/** What stands ashore by the pier, and the lamp at its end (sea-saltmarsh.js draws them): in the pier's own space, as it is there. */
function jetty(D, ground, out) {
  const yaw = Math.atan2(Math.cos(D.angle), Math.sin(D.angle)), r = D.coastR * 0.9, P = { x: Math.cos(D.angle) * r, z: Math.sin(D.angle) * r, yaw };
  for (const [x, z, ry] of JETTY.racks) { const [px, pz] = lotPoint(P, x, z), y = ground(px, pz); if (y > JETTY.least) out.push(obox(px, y + 1.15, pz, 2.45, 1.25, 0.5, yaw + ry, 'wood')); }
  for (const [x, z] of JETTY.baskets) { const [px, pz] = lotPoint(P, x, z), y = ground(px, pz); if (y > JETTY.least) out.push(cyl(px, pz, 0.55, y - 0.2, y + 0.66, 'wood')); }
  const [lx, lz] = lotPoint(P, 2, D.endR - r - 0.6);
  out.push(cyl(lx, lz, 0.12, 1.6, 4.8, 'wood'));
}

/** The four posts, or the tower's stonework and its scaffolding's poles, as colliders; and the way up as town-ways.js tells one (layWay). */
function towerWay(L, ground, out) {
  const T = L.tower, W = TOWN_WALK, S = CAMP.scaffold, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  if (!T.height) {
    for (const [u, v] of corners) { const lx = u * CAMP.posts.at, lz = v * CAMP.posts.at, y = ground(...lotPoint(T, lx, lz)); out.push(boxIn(T, lx, lz, CAMP.posts.half, CAMP.posts.half, y - 0.2, y + CAMP.posts.h, 'wood')); }
    // (a plank on two stones, looking out over the pier)
    const B = CAMP.bench, p = L.frame.at(B.s, B.d), F = { ...p, yaw: L.frame.sea, floor: 0 };
    const [fx, fz] = lotPoint(F, 0, 2.2);
    return { kind: 'posts', F, way: { pieces: [], bench: [0, 0, null, 0], keepsake: [1.4, -0.1, null], footAt: { x: fx, z: fz } } };
  }
  const G = groundUnder({ h: ground }, T), foot = towerFoot(G), h = T.hw, top = T.height, whole = L.stage >= 2, F = { x: T.x, z: T.z, yaw: T.yaw, floor: foot };
  const put = (lx, lz, hw, hd, y0, y1, tag = 'stone') => out.push(boxIn(T, lx, lz, hw, hd, foot + y0, foot + y1, tag));
  put(0, 0, h + 0.35, h + 0.35, G.lo - 1.2 - foot, 0);
  put(0, 0, h, h, 0, top);
  if (whole) {
    // the belfry: four posts open to the wind, a roof over them
    put(0, 0, h + 0.3, h + 0.3, top, top + 0.35);
    for (const [u, v] of corners) put(u * (h - 0.25), v * (h - 0.25), 0.25, 0.25, top + 0.35, top + 3.55);
    put(0, 0, h + 0.3, h + 0.3, top + 3.55, top + 3.9);
    put(0, 0, h + 0.55, h + 0.55, top + 3.9, top + 7);
  }
  // the scaffolding's poles, outside the stair and the gallery (the one before the bench ends at the staging: it would stand in the middle of its view)
  const o = h + S.poles, poles = [];
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) if (u || v) { const [x, z] = lotPoint(T, u * o, v * o), c = cyl(x, z, 0.1, ground(x, z) - 0.3, foot + top + (u === 0 && v === 1 ? 0 : whole ? 1.2 : 1.6), 'wood'); poles.push(c); out.push(c); }
  // the stair: from the back corner where the hill is higher, a step up off the hill (as high as its first landing needs, back to front)
  const a = h + S.clear, c = a + W.stair / 2, at = (lx, lz) => ground(...lotPoint(T, lx, lz)) - foot, m = at(c, -c) > at(-c, -c) ? -1 : 1;
  const base = Math.max(at(-m * c, -c), at(-m * c, -c - W.stair / 2)) + S.start, flights = whole ? 4 : 1;
  const R = roundShaft({ a, base, top, n: Math.ceil((top - base) / flights / W.rise), m, flights, o: { tag: 'wood' } });
  // the top of the stonework, fenced all round: at look 1 it is bare and level with the staging, and later nobody goes in under the bell
  const e = h + 0.32, hi = whole ? top + 3.55 : top + W.rail, rails = [[-e, e, e - 0.06, e + 0.06, top, hi, 'rail'], [-e, e, -e - 0.06, 0.06 - e, top, hi, 'rail'], [-e - 0.06, 0.06 - e, -e, e, top, hi, 'rail'], [e - 0.06, e + 0.06, -e, e, top, hi, 'rail']];
  return { kind: 'scaffold', F, poles, way: { pieces: R.pieces, rails, bench: [0, a + W.bench.hd + 0.02, top, 0], keepsake: [m * 1.3, c + 0.2, top], foot: [R.foot[0], R.foot[1] - W.stair / 2 - 0.6] } };
}

/**
 * New Saltmarsh on island `I` (Saffron Reach once the mountain has woken) at look `stage` (0-3: townStage in
 * eruption-rules.js), as a level. `ground(x, z)`: the island's height in its own space (default: islandHeight; the game
 * passes the ground as it is drawn). Null on an island with no dock. The level is buildTownLevel's, field for field, but:
 *   town    { port, style: 'camp', stage, at(s, d), centre, lots, things, paving, pier, feature, cottage, layout }: `at` by the
 *           camp's own measures (camp-layout.js campFrame), `lots` whatever somebody could stand at the door of (tents, frames, houses),
 *           `paving` the paths, `feature` the tower ({ x, z, yaw, hw, hd, floor }), `layout` layoutCamp's. No `spec`: it has no kit
 *   paveAt  '' | 'path' (nobody of the town walks anywhere else)
 *   way     as town-ways.js layWay gives it (`feature`: 'posts' | 'scaffold'), with `top` (the bench again) and `poles`, the
 *           scaffolding's, as colliders. The rails round the top of the stone are among its colliders, as its own rails are
 *   steps   the steps up to the finished houses' doors, as colliders (they are among `colliders` too): not drawn from the sea
 */
export function buildCampLevel(I, { stage = 0, ground = (x, z) => islandHeight(I, I.x + x, I.z + z) } = {}) {
  const D = I.dock;
  if (!D) return null;
  const W = TOWN_WALK, L = layoutCamp(I, stage), dir = [Math.cos(D.angle), Math.sin(D.angle)], along = (r, u = 0) => [dir[0] * r - dir[1] * u, dir[1] * r + dir[0] * u];
  const { colliders, steps } = standing(L, ground);
  layPier(D.angle, { o: 0, coastR: D.coastR, endR: D.endR }, colliders);
  jetty(D, ground, colliders);

  const { kind, F, poles = [], way: told } = towerWay(L, ground, colliders), way = { ...layWay(kind, told, F, ground, colliders), poles };
  colliders.push(...way.colliders);

  const paveAt = paveGrid(L.paths), groundAt = ground;
  const groundTag = (x, z) => (ground(x, z) < 1.4 || paveAt(x, z) ? 'sand' : 'grass');
  const start = D.coastR * 0.9, mid = (start + D.endR) / 2, pier = { x: dir[0] * mid, z: dir[1] * mid, yaw: L.frame.sea, hw: 2.7, hd: (D.endR - start) / 2 + 1 };

  // the middle of it, and its edge: past the farthest of it (the pier's end, whatever stands, the paths, the way up)
  const pts = [[...along(D.endR), 0], ...[L.tents, L.fires, L.stacks, L.lots, L.beds, [L.tower]].flat().map((P) => [P.x, P.z, Math.hypot(P.hw, P.hd)]), ...L.paths.flatMap((P) => P.pts.map((p) => [p.x, p.z, P.w / 2]))];
  const mean = (k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2, centre = { x: mean(0), z: mean(1) };
  const r = Math.max(...pts.map(([x, z, e]) => Math.hypot(x - centre.x, z - centre.z) + e)) + W.fence;

  const town = {
    port: I.name, style: 'camp', stage: L.stage, at: L.frame.at, centre, lots: [...L.lots, ...L.tents], things: [], paving: L.paths, pier,
    feature: { x: L.tower.x, z: L.tower.z, yaw: L.tower.yaw, hw: L.tower.hw, hd: L.tower.hd, floor: towerFoot(groundUnder({ h: ground }, L.tower)) }, cottage: null, layout: L,
  };
  const level = { colliders, groundAt, groundTag, paveAt, waterY: 0, town, pier };
  // (each on the ground before what it is at, under any eave or gallery that reaches out over it)
  const places = L.places.map((P) => ({ ...P, tab: PLACE_TABS[P.id], y: surfaceAt(level, P.x, P.z, groundAt(P.x, P.z) + 0.3) }));
  for (const k of ['foot', 'keepsake']) way[k].y = surfaceAt(level, way[k].x, way[k].z, way[k].y ?? groundAt(way[k].x, way[k].z) + 0.3);
  way.bench.y = surfaceAt(level, way.bench.x, way.bench.z, way.bench.y);
  way.top = { x: way.bench.x, y: way.bench.y, z: way.bench.z };

  // where you step ashore: on the pier beside your ship, looking up at the town
  const ship = D.endR - 6, [sx, sz] = along(ship, 0.9), [ax, az] = along(ship, 1.5);
  const spawn = { x: sx, y: W.pier.top, z: sz, yaw: Math.atan2(-dir[0], -dir[1]) }, aboard = { x: ax, y: W.pier.top, z: az, r: 1.4 };
  return {
    ...level, screens: [], bounds: { r: I.r * 1.3 }, edge: { ...centre, r },
    spawn, exit: { ...aboard }, aboard, fallBack: spawn,
    checkpoints: [], coins: [], caches: [], chests: [], vault: null, streets: true,
    summit: { ...way.top }, places, way, steps,
  };
}

/** What of level L (any look's) lies over or in the way of a path of the camp's: [{ path, x, z, tag }], empty when they are all clear (tools/checks/campwalk.mjs). */
export function overPaths(L) {
  const out = [], D = L.pier;
  for (const R of L.town.paving) for (const p of R.pts) for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const x = p.x + p.px * e * R.w, z = p.z + p.pz * e * R.w;
    // (but the pier, which one begins at, and an eave well over your head)
    const c = L.colliders.find((k) => inPlan(k, x, z) && !(k.type === 'obox' && k.c[1] < 1.7 && Math.hypot(k.c[0] - D.x, k.c[2] - D.z) < 1) && !(k.type === 'obox' && k.c[1] - k.h[1] > L.groundAt(x, z) + 2.4));
    if (c) out.push({ path: R.id, x, z, tag: c.tag });
  }
  return out;
}
