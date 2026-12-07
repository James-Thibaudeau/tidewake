// The Climb plan: the layer cake every ordinary island had before Phase 18,
// laid on the ground in climb-terrain.js. Pure data (no three.js) so it can be
// generated and checked in Node; modules.js validates it and levelgen.js
// builds the geometry from it. Follows the contract in shapes.js.
//
// The island (level space, origin at the centre, sea at y = 0):
//   sea → beach → MOAT (a water ring you must cross) → meadow →
//   CLIFF 1 (unclimbable rock wall) → upper terrace → MESA (tall rock wall) → summit
// The required route: spawn by the rowboat → cross the moat → walk the meadow
// → climb a staircase module up cliff 1 → walk the terrace → spiral up the
// mesa (2-5 modules with vista pads between) → summit plateau.
// Falling from a climb lands you on the tier below (never fatal); only the
// moat and the sea are water.
// Each biome picks its own climbing styles (POOLS), terrain shape (SHAPE) and
// difficulty ease (BIOME_EASE, kit.js). Rocky islands climb sheer ledges, sea stacks
// and arches, and put a rock spire and a natural arch in place of the
// lookout tree and the plain meadow walk. Tropical islands hop between palm
// tops, climb tide pools stepping up the rock and cross rope bridges hung on
// the face; the moat is crossed on a rope bridge or between rock pools, and
// the chest sits in the crown of a giant palm. On volcanic islands the moat
// is lava, crossed by a stone causeway or on basalt columns (on the hardest,
// every other one crumbles); every climb up cliff 1 starts at a steam vent
// that throws you up the face, the mesa's often does too, and the rest is
// basalt columns and cinder ledges that crumble under you. The top is a
// crater with lava in it, and the summit is an outcrop over its mouth. Cold
// islands are frosty meadow below and snow above. Near home the moat is frozen
// over and you slide across it; further out you hop between ice floes. The
// climbs are drifts and ledges of snow, the snow-laden tops of pines and
// shelves of ice that slide underfoot; gusts of wind blow across a hop or two
// after a rest (near home, only across a walk), and the chest sits at the top
// of a great snow pine. A frozen pond lies off the path on the meadow.
// Every island has a few crabs and a gull or two (critters.js, placed by modules.js).
//
// The pieces and the staircases built from them are in stairs.js; what plans
// share is in kit.js.
import { mulberry32, clamp, lerp, TAU } from '../../util.js';
import { obox, cyl } from '../shapes.js';
import { ASHORE } from '../../config.js';
import { rotOf, toWorld, rectPiece, discPiece, piecesColliders, STAIRS, pick, rr, stair, vistaAfter, ventClimb, VENT, gustOver, GUST, resetPieceIds } from '../stairs.js';
import { LIMITS, difficultyFor, startLayout, approachPoint, rimFor, shuffle, notFirst, keepFrom, largestGap, chestTree, fitCoins } from '../kit.js';
import { TIERS, SHAPE, ICE, makeTerrain } from './climb-terrain.js';

const D = ASHORE.design;

// Every kind of module this plan lays (layout.modules[].type).
export const MODULES = ['moat:stones', 'moat:log', 'moat:planks', 'moat:bridge', 'moat:stacks', 'moat:pools', 'moat:ropeBridge',
  'moat:causeway', 'moat:basalt', 'moat:basaltCrumble', 'moat:frozen', 'moat:floes', ...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vent', 'vista', 'summit',
  'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutBasalt', 'branch:lookoutPine', 'branch:summitNook', 'arch', 'pond', 'gust'];
// Per-biome module pools, and what the chest branch is (a lookout tree, on
// bare rock a spire with ledges round it, in the tropics a giant palm, on a
// volcano a stack of basalt columns). `vent`: which walls start at a steam
// vent (ventClimb), and whether it throws you straight to the top (`toRim`).
// `gusts`: where the wind blows (cold islands): across a walk on the terrace
// (`walk`), or across the hops after this many of the mesa's and the cliff's
// rests, `hops` hops each in turn.
export const POOLS = {
  temperate: {
    // stone stairs are listed twice: gentle islands are mostly a walk with a few hops
    easy: { moat: ['bridge'], cliff: ['steps', 'steps', 'terracesWide', 'ruinsWide'], mesa: ['steps', 'ledgesRail', 'steps', 'terracesWide'] },
    medium: { moat: ['stones', 'log', 'planks'], cliff: ['terraces', 'ruins', 'trees', 'ledges'], mesa: ['ledges', 'ruins', 'trees', 'scaffold'] },
    hard: { moat: ['stones', 'planks'], cliff: ['ruins', 'trees', 'ledges'], mesa: ['ledges', 'trees', 'scaffold', 'ruins'] },
  },
  rocky: {
    spire: true, meadowArch: true,
    easy: { moat: ['bridge'], cliff: ['steps', 'steps', 'ledgesRail'], mesa: ['steps', 'ledgesRail', 'steps'] },
    medium: { moat: ['stacks', 'stacks', 'stones'], cliff: ['stacks', 'arches', 'ledges', 'sheer'], mesa: ['sheer', 'arches', 'stacks', 'scaffold'] },
    hard: { moat: ['stacks'], cliff: ['sheer', 'stacks', 'arches'], mesa: ['sheer', 'stacks', 'arches', 'scaffold'] },
  },
  tropical: {
    palm: true,
    easy: { moat: ['ropeBridge'], cliff: ['steps', 'poolsWide', 'poolsWide', 'terracesWide'], mesa: ['steps', 'poolsWide', 'ledgesRail', 'steps'] },
    medium: { moat: ['pools', 'pools', 'planks'], cliff: ['pools', 'palms', 'ropes', 'terraces'], mesa: ['palms', 'ropes', 'pools', 'ledges'] },
    hard: { moat: ['pools', 'planks'], cliff: ['palms', 'ropes', 'pools'], mesa: ['palms', 'ropes', 'ledges', 'pools'] },
  },
  volcanic: {
    spire: true, basalt: true,
    easy: { vent: { cliff: true, toRim: true }, moat: ['causeway'], cliff: ['basaltWide', 'basaltSteps'], mesa: ['basaltSteps', 'basaltWide', 'slabsRail', 'basaltSteps'] },
    medium: { vent: { cliff: true, mesa: true }, moat: ['basalt'], cliff: ['basalt', 'cinders', 'slabsWide'], mesa: ['basalt', 'cinders', 'slabs', 'scaffold'] },
    hard: { vent: { cliff: true, mesa: true }, moat: ['basaltCrumble'], cliff: ['cinders', 'basalt'], mesa: ['cinders', 'basalt', 'slabs', 'basalt'] },
  },
  cold: {
    pine: true, snow: true,
    // near home nothing slides or blows where you have to jump: the frozen moat and the gust are walked through
    easy: { gusts: { walk: true }, moat: ['frozen'], cliff: ['snowSteps', 'snowSteps', 'driftsWide'], mesa: ['snowSteps', 'frostRail', 'snowSteps', 'driftsWide'] },
    medium: { gusts: { mesa: 1, hops: [1] }, moat: ['floes'], cliff: ['drifts', 'pines', 'frost', 'iceShelves'], mesa: ['frost', 'pines', 'iceShelves', 'scaffold'] },
    hard: { gusts: { mesa: 2, cliff: 1, hops: [2, 1, 1] }, moat: ['floes'], cliff: ['iceShelves', 'pines', 'frost'], mesa: ['iceShelves', 'pines', 'frost', 'iceShelves'] },
  },
};

/**
 * Lay the island out once. Deterministic from I.seed; opts: { landingAngle
 * (atan2(z, x) towards where the ship is anchored), tier, attempt (the
 * re-roll: modules.js lays an island out again with the next one when a
 * layout fails its checks) }.
 */
function layout(I, opts) {
  const attempt = opts.attempt || 0;
  resetPieceIds();
  const rng = mulberry32((((I.seed | 0) * 2654435761) ^ 0x5eed1e ^ (attempt * 0x9e3779b1)) >>> 0);
  const size = clamp(((I.r || 100) - 45) / 210, 0, 1);
  const { tier, diff } = difficultyFor(I, opts);
  const cfg = TIERS[tier];
  const lim = tier === 'easy' ? LIMITS.easy : LIMITS.main;
  const biome = POOLS[I.biome] ? I.biome : 'temperate';
  const pool = POOLS[biome][tier], look = POOLS[biome];
  const T = makeTerrain(I, rng, size, diff, cfg, SHAPE[biome] || SHAPE.temperate);
  const stairOpts = { lim, restEvery: cfg.restEvery };
  const { groundAt } = T;
  const dir = rng() < 0.5 ? 1 : -1;
  const a0 = Number.isFinite(opts.landingAngle) ? opts.landingAngle : rng() * TAU;

  const B = startLayout(T);
  const { pieces, colliders, route, branches, walks, modules, coins, caches, chests, checkpoints, keepOut, groundNode, pieceNode, addPieces, coinAt, cp, lastWalkPoint } = B;
  const arc = (rf, aFrom, aTo, stepM = 2) => {
    const pts = [], r = rf(aFrom);
    const n = Math.max(1, Math.ceil(Math.abs(aTo - aFrom) * r / stepM));
    for (let i = 0; i <= n; i++) { const a = lerp(aFrom, aTo, i / n); const p = T.at(rf(a), a); pts.push([p.x, p.z]); }
    return pts;
  };
  const arches = [];
  /**
   * A natural rock arch standing over a walked path, its legs either side.
   * Drawn with the `arch` prop (props.js: boulders round a half-ellipse 6 wide
   * and 7 tall at scale 1); each boulder gets a rough cylinder collider.
   */
  const meadowArch = (path) => {
    const s = 0.55, half = 6 * s, br = 2.1 * s * 0.8;
    if (path.length < 7) return; // too short a walk to frame
    // clear of every stretch of the walk, not just the one it stands over
    const offPath = (p) => path.every(([ax, az], k) => {
      if (!k) return true;
      const [bx, bz] = path[k - 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / l2, 0, 1);
      return Math.hypot(p.x - ax - dx * t, p.z - az - dz * t) > half - 0.4;
    });
    for (const f of [0.5, 0.4, 0.6, 0.32, 0.68]) {
      // middle points only: the walk's first and last stretches turn sharply
      const i = Math.max(2, Math.min(path.length - 3, Math.round((path.length - 1) * f)));
      const [x, z] = path[i], [x0, z0] = path[i - 1], [x1, z1] = path[i + 1];
      const tl = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / tl, nz = (x1 - x0) / tl; // across the path
      const g = groundAt(x, z);
      const legs = [-1, 1].map((k) => ({ x: x + nx * half * k, z: z + nz * half * k }));
      const bad = (p) => !(groundAt(p.x, p.z) > 0.8) || Math.abs(groundAt(p.x, p.z) - g) > 0.8 || !offPath(p)
        || keepOut.some(([kx, kz, kr]) => Math.hypot(kx - p.x, kz - p.z) < kr + 1.4);
      if (!Number.isFinite(g) || legs.some(bad)) continue;
      const rot = -Math.atan2(nz, nx), y = g - 0.4; // local x runs across the path
      arches.push({ x, z, y, rot, s });
      for (let b = 0; b <= 9; b++) {
        const a = (b / 9) * Math.PI, by = y + Math.sin(a) * 7 * s;
        const [wx, wz] = toWorld(Math.cos(a) * half, 0, rot);
        colliders.push(cyl(x + wx, z + wz, br, by - br, by + br, 'stone'));
      }
      for (const p of legs) keepOut.push([p.x, p.z, 2.2]);
      modules.push({ type: 'arch' });
      return;
    }
  };
  const vents = [];
  /**
   * The first stretch up a wall from a steam vent (volcanic islands): walk up
   * to the vent, and it throws you to its shelf, or (toRim) to the top.
   */
  const ventPart = (Rw, ringF, aStart, yTo, toRim, wall) => {
    const v = ventClimb(T, { Rw, aStart, dir, yTo, toRim, groundAt, route: 'main', launchUp: D.launchUp - 0.1, over: ASHORE.vent.over });
    const [vent, shelf] = v.pieces;
    const { back, via } = approachPoint(T, vent, dir, Rw, ringF, [...colliders, ...v.pieces.flatMap(piecesColliders)], cfg.approachGap);
    walks[walks.length - 1].push([via.x, via.z], [back.x, back.z]);
    route.push(groundNode(back.x, back.z));
    addPieces(v.pieces);
    route.push(pieceNode(vent, 'walk'));
    if (shelf) route.push(pieceNode(shelf, 'launch'));
    vents.push({ id: vent.id, x: vent.cx, y: vent.top, z: vent.cz, r: VENT.mouth, lift: vent.lift });
    // coins hang in the steam, picked up on the way up
    for (const f of [0.35, 0.7]) coinAt(vent.cx, vent.top + (vent.lift - ASHORE.vent.over) * f, vent.cz, 2);
    modules.push({ type: 'vent', wall, pieces: v.pieces.length });
    return v;
  };

  // ---- walls: invisible vertical faces at each cliff foot, so nobody climbs
  // the rock whatever the controller does with steep ground.
  const wallRing = (Rf, yTop) => {
    const segs = Math.max(24, Math.round((TAU * Rf(0)) / 2.5));
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * TAU, r = Rf(a) - 0.3;
      const half = (TAU * r) / segs / 2 + 0.3;
      colliders.push(obox(Math.cos(a) * r, yTop / 2 - 0.5, Math.sin(a) * r, half, yTop / 2 + 0.5, 0.3, rotOf(a), 'stone'));
    }
  };
  wallRing(T.R1, T.h1);
  wallRing(T.R2, T.summit);

  // ---- spawn and the rowboat
  const boatP = T.at(T.Rs(a0) - 0.9, a0);
  const spawnP = T.at(T.Rs(a0) - 4.2, a0 + dir * 2.2 / T.Rs(a0));
  const rowboat = { x: boatP.x, z: boatP.z, y: Math.max(0, groundAt(boatP.x, boatP.z)), rot: -a0 };
  colliders.push(obox(rowboat.x, rowboat.y + 0.2, rowboat.z, 1.7, 0.25, 0.7, rowboat.rot, 'wood'));
  const spawn = { x: spawnP.x, y: groundAt(spawnP.x, spawnP.z), z: spawnP.z, yaw: Math.atan2(-spawnP.x, -spawnP.z) };
  const exit = { x: rowboat.x, y: rowboat.y, z: rowboat.z, r: 2.8 };
  keepOut.push([rowboat.x, rowboat.z, 5], [spawn.x, spawn.z, 3]);
  route.push(groundNode(spawn.x, spawn.z));

  // ---- module 1: across the moat
  const am = a0 + dir * 0.06;
  {
    const sOut = T.moatEdge(am, true), sIn = T.moatEdge(am, false);
    const po = T.at(sOut + 0.5, am), pi = T.at(sIn - 0.5, am);
    walks.push([[spawn.x, spawn.z], [po.x, po.z]]);
    route.push(groundNode(po.x, po.z));
    const span = Math.hypot(po.x - pi.x, po.z - pi.z);
    const ux = (pi.x - po.x) / span, uz = (pi.z - po.z) / span; // inland
    const rot = -Math.atan2(uz, ux);
    let style = pick(rng, pool.moat);
    if (style === 'log' && span > 12) style = 'planks';
    const list = [];
    if (style === 'frozen') {
      // the moat is frozen over, all the way round: you walk on at one bank and
      // slide off at the other, wherever you like; the route crosses here
      const endAt = (from, to) => { // the first point (from `from` towards `to`) where the bank dips under the ice
        const L = Math.hypot(to.x - from.x, to.z - from.z);
        for (let t = 0; t <= L; t += 0.05) { const x = from.x + (to.x - from.x) * (t / L), z = from.z + (to.z - from.z) * (t / L); if (T.groundAt(x, z) <= ICE.moat + 0.02) return { x, z }; }
        return from;
      };
      const far = T.at(T.moatOut(am) + 2, am), near = T.at(T.moatIn(am) - 2, am);
      const eo = endAt(far, near), ei = endAt(near, far);
      const Lb = Math.hypot(ei.x - eo.x, ei.z - eo.z);
      list.push(rectPiece('sheet', (eo.x + ei.x) / 2, (eo.z + ei.z) / 2, ICE.moat, Lb / 2 + 0.15, 2.2, rot, { tag: 'ice', base: -2.4, route: 'main', style }));
      po.x = eo.x - ux * 0.3; po.z = eo.z - uz * 0.3; pi.x = ei.x + ux * 0.3; pi.z = ei.z + uz * 0.3;
      walks[walks.length - 1][1] = [po.x, po.z];
      route[route.length - 1] = groundNode(po.x, po.z);
      const segs = Math.max(48, Math.round((TAU * T.Sm) / 2.2));
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * TAU, r = T.Rm(a);
        colliders.push(obox(Math.cos(a) * r, ICE.moat - 0.9, Math.sin(a) * r, (TAU * r) / segs / 2 + 0.35, 0.9, T.mw(a) + 1.3, rotOf(a), 'ice'));
      }
      for (const f of [0.25, 0.75]) coinAt(eo.x + (ei.x - eo.x) * f, ICE.moat, eo.z + (ei.z - eo.z) * f, 1);
    } else if (style === 'floes') {
      // ice floes lying in the channel: flat, wide and slippery, and close
      // enough together to hop from a standstill (inside design.iceGap)
      const gMax = Math.min(D.iceGap - 0.1, 0.75 + diff * 0.25);
      let r = 1.22 - diff * 0.2 + rng() * 0.06;
      const n = Math.max(1, Math.ceil((span - gMax) / (2 * r + gMax)));
      r = Math.min(r, (span - (n + 1) * 0.25) / (2 * n));
      const g = (span - n * 2 * r) / (n + 1);
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + r * (2 * i + 1);
        const j = (rng() - 0.5) * 0.3;
        list.push(discPiece('floe', po.x + ux * t - uz * j, po.z + uz * t + ux * j, ICE.floe + rng() * 0.05, r, { tag: 'ice', base: -2.4, route: 'main', style }));
      }
    } else if (style === 'bridge' || style === 'ropeBridge' || style === 'causeway') {
      // a railed footbridge (in the tropics a rope bridge, over lava a stone causeway) from bank to bank: walk on, walk off, no jumping
      const endAt = (from, to) => { // first point (walking from `from` towards `to`) where the bank is ~0.55 high
        const L = Math.hypot(to.x - from.x, to.z - from.z);
        for (let t = 0; t <= L; t += 0.1) { const x = from.x + (to.x - from.x) * (t / L), z = from.z + (to.z - from.z) * (t / L); if (T.groundAt(x, z) <= 0.55) return { x, z }; }
        return from;
      };
      const far = T.at(T.moatOut(am) + 2, am), near = T.at(T.moatIn(am) - 2, am);
      const eo = endAt(far, near), ei = endAt(near, far);
      const Lb = Math.hypot(ei.x - eo.x, ei.z - eo.z);
      const p = rectPiece('bridge', (eo.x + ei.x) / 2, (eo.z + ei.z) / 2, 0.85, Lb / 2 + 0.35, 1.15, rot, { tag: style === 'causeway' ? 'stone' : 'wood', base: -2.4, route: 'main', style, posts: true, rails2: true });
      list.push(p);
      po.x = eo.x - ux * 0.05; po.z = eo.z - uz * 0.05; pi.x = ei.x + ux * 0.05; pi.z = ei.z + uz * 0.05;
      walks[walks.length - 1][1] = [po.x, po.z];
      route[route.length - 1] = groundNode(po.x, po.z);
    } else if (style === 'log') {
      // lying in the water just short of each bank, so you step up onto it
      list.push(rectPiece('log', (po.x + pi.x) / 2, (po.z + pi.z) / 2, 0.7, span / 2 - 0.25, 0.65, rot, { tag: 'wood', base: -2, route: 'main', style }));
    } else if (style === 'planks') {
      const half = 0.75, n = Math.max(1, Math.round((span + 0.6) / (1.5 + 0.7 + diff * 0.4)));
      const g = (span - n * 2 * half) / (n + 1);
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + half * (2 * i + 1);
        list.push(rectPiece('plank', po.x + ux * t, po.z + uz * t, 0.65, half, half, rot, { tag: 'wood', base: -2.4, route: 'main', style, posts: true }));
      }
    } else if (style === 'stacks') {
      // sea stacks standing in the channel, their tops stepping up and down
      const r = 0.88 + rng() * 0.1, n = Math.max(1, Math.round((span + 0.4) / (2 * r + 1.1 + diff * 0.4)));
      const g = (span - n * 2 * r) / (n + 1);
      let top = 0.75 + rng() * 0.25;
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + r * (2 * i + 1);
        const j = (rng() - 0.5) * 0.6;
        list.push(discPiece('stack', po.x + ux * t - uz * j, po.z + uz * t + ux * j, top, r, { tag: 'stone', base: -2.4, route: 'main', style }));
        top = clamp(top + (rng() < 0.55 ? 1 : -1) * (0.3 + rng() * 0.35), 0.7, 1.7);
      }
    } else if (style === 'basalt' || style === 'basaltCrumble') {
      // basalt columns standing in the lava, their tops stepping up and down;
      // on the hardest islands every other one crumbles (never the first or last)
      const r = 0.86 + rng() * 0.1, n = Math.max(1, Math.round((span + 0.4) / (2 * r + 1.1 + diff * 0.4)));
      const g = (span - n * 2 * r) / (n + 1);
      let top = 0.8 + rng() * 0.25;
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + r * (2 * i + 1);
        const j = (rng() - 0.5) * 0.5;
        const crumble = style === 'basaltCrumble' && i % 2 === 1 && i < n - 1;
        list.push(discPiece('basalt', po.x + ux * t - uz * j, po.z + uz * t + ux * j, top, r, { tag: 'stone', base: -2.4, route: 'main', style, ...(crumble ? { crumble: true } : {}) }));
        top = clamp(top + (rng() < 0.55 ? 1 : -1) * (0.25 + rng() * 0.3), 0.75, 1.6);
      }
    } else if (style === 'pools') {
      // rock rims standing in the channel, each holding a tide pool
      const r = 0.9 + rng() * 0.08, n = Math.max(1, Math.round((span + 0.4) / (2 * r + 1.0 + diff * 0.4)));
      const g = (span - n * 2 * r) / (n + 1);
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + r * (2 * i + 1);
        const j = (rng() - 0.5) * 0.5;
        list.push(discPiece('stone', po.x + ux * t - uz * j, po.z + uz * t + ux * j, 0.45 + rng() * 0.2, r, { tag: 'stone', base: -2.4, route: 'main', style }));
      }
    } else {
      const r = 0.8, n = Math.max(1, Math.round((span + 0.4) / (2 * r + 1.0 + diff * 0.4)));
      const g = (span - n * 2 * r) / (n + 1);
      for (let i = 0; i < n; i++) {
        const t = g * (i + 1) + r * (2 * i + 1);
        const j = (rng() - 0.5) * 0.5;
        list.push(discPiece('stone', po.x + ux * t - uz * j, po.z + uz * t + ux * j, 0.4 + rng() * 0.18, r, { tag: 'stone', base: -2.4, route: 'main', style }));
      }
    }
    addPieces(list);
    for (const p of list) { route.push(pieceNode(p)); coinAt(p.cx, p.top, p.cz, 1); }
    route.push(groundNode(pi.x, pi.z, 'jump'));
    modules.push({ type: 'moat:' + style, pieces: list.length });
    walks.push([[pi.x, pi.z]]);
    keepOut.push([(po.x + pi.x) / 2, (po.z + pi.z) / 2, span / 2 + 2.5]);
    const c = T.at(sIn - 2.4, am + dir * 1.8 / sIn);
    cp(c.x, groundAt(c.x, c.z), c.z);
  }

  // ---- module(s) 2: up cliff 1
  const cliffStyles = notFirst(shuffle(rng, pool.cliff), 'arches');
  if (pool.gusts?.cliff) keepFrom(cliffStyles, 'iceShelves', [1]);
  // near home the climb is mostly a walk: one staircase of hops at most, the
  // rest the biome's steps (two of them made up to 22 jumps on a big island)
  let hopStairs = 0;
  const walkOr = (style, styles) => {
    if (tier !== 'easy' || STAIRS[style].joined || hopStairs++ < 1) return style;
    return styles.find((s) => STAIRS[s].joined) || style;
  };
  // each rest between two staircases, with the staircase that goes on from it (where a gust may blow)
  const rests = { cliff: [], mesa: [] };
  let restAt = null;
  const c1Parts = cfg.cliffParts(size, rng);
  const aS1 = a0 + dir * rr(rng, cfg.meadowArc);
  {
    const path = [lastWalkPoint(), ...arc(T.meadowR, am, aS1 - dir * 0.06)];
    walks[walks.length - 1] = path;
    path.forEach(([x, z], i) => { if (i > 0 && i % 2 === 0) coinAt(x, groundAt(x, z), z, 1); });
    if (look.meadowArch) meadowArch(path);
  }
  // a frozen pond on the meadow, off the path: just back from where you cross
  // the moat, the other way from the climb, with coins on it to draw you over
  const ponds = [];
  if (look.snow) {
    for (const back of [7.5, 9.5, 12]) {
      const a = am - dir * back / T.meadowR(am), c = T.at(T.meadowR(a), a);
      const r = Math.min(ICE.pond, (T.moatIn(a) - T.R1(a)) / 2 - 2.4);
      if (r < 1.8 || r > back - 3.2 || keepOut.some(([kx, kz, kr]) => Math.hypot(kx - c.x, kz - c.z) < kr * 0.6 + r + 1.5)) continue;
      const P = T.setPond(a);
      ponds.push(P);
      keepOut.push([P.x, P.z, P.r + 1.2]);
      coinAt(P.x, P.y, P.z, 3);
      for (let i = 0; i < 4; i++) { const b = a + 0.6 + (i / 4) * TAU; coinAt(P.x + Math.cos(b) * P.r * 0.62, P.y, P.z + Math.sin(b) * P.r * 0.62, 2); }
      modules.push({ type: 'pond' });
      break;
    }
  }
  let aNow = aS1, yNow = 0, lastHalf = 0, rimLaunch = false;
  let c1 = c1Parts; // (one more when a vent's shelf leaves part of the wall to climb)
  for (let k = 0; k < c1; k++) {
    const style = walkOr(cliffStyles[k % cliffStyles.length], cliffStyles);
    if (k === 0) {
      // ground just outside the wall where the climb begins (lowest nearby point)
      const g = [-0.6, 0, 0.6].map((d) => { const a = aNow - dir * d / T.R1(aNow); const p = T.at(T.R1(a) + 1.6, a); return groundAt(p.x, p.z); });
      yNow = Math.min(...g);
    }
    if (k === 0 && pool.vent?.cliff) {
      // the shelf it throws you to is the rest before the next stretch (no vista)
      const v = ventPart(T.R1, T.meadowR, aNow, T.h1, !!pool.vent.toRim, 'cliff');
      aNow = v.aEnd; yNow = v.top; lastHalf = v.lastHalf;
      if (v.rim) { rimLaunch = true; break; }
      c1 = Math.max(c1, 2);
      continue;
    }
    const yTo = k === c1 - 1 ? T.h1 : yNow + (T.h1 - yNow) * 0.5 + 0.6;
    const { pieces: list, aEnd, lastHalf: lh } = stair(T, { Rw: T.R1, aStart: aNow, dir, yFrom: yNow, yTo, style, rng, diff, route: 'main', groundAt, prevHalf: lastHalf, ...stairOpts, rails: false, wallTop: T.h1 });
    if (k === 0) {
      const { back, via } = approachPoint(T, list[0], dir, T.R1, T.meadowR, [...colliders, ...list.flatMap(piecesColliders)], cfg.approachGap);
      walks[walks.length - 1].push([via.x, via.z], [back.x, back.z]);
      route.push(groundNode(back.x, back.z));
    }
    addPieces(list);
    if (restAt) rests.cliff.push({ rest: restAt, next: list });
    restAt = null;
    list.forEach((p, i) => { route.push(pieceNode(p)); if (i % 2 === 1) coinAt(p.cx, p.top, p.cz, 2); });
    modules.push({ type: 'stair:' + style, wall: 'cliff', pieces: list.length });
    aNow = aEnd; yNow = list[list.length - 1].top; lastHalf = lh;
    if (k < c1 - 1) {
      const v = vistaAfter(T, { Rw: T.R1, a: aNow, dir, prevHalf: lastHalf, top: yNow + (tier === 'easy' ? 0 : 0.2), route: 'main', gap: tier === 'easy' ? 0.04 : 0.9, wide: tier === 'easy' });
      if (tier === 'easy') { v.joined = true; list[list.length - 1].joined = true; }
      if (look.basalt) v.style = 'slabs'; // (a rest of basalt, not a grassy ledge)
      if (look.snow) { v.style = 'frost'; v.tag = 'snow'; restAt = tier === 'easy' ? null : v; }
      addPieces([v]);
      route.push(pieceNode(v));
      modules.push({ type: 'vista' });
      aNow = v.angle; yNow = v.top; lastHalf = v.hx;
    }
  }
  restAt = null;
  // onto the terrace (landing on the ground just past the rim)
  const aRim = aNow;
  // you land on the top of the rock face (the wall's top is solid), then walk on
  const rimEdge = rimFor(T, pieces[pieces.length - 1], T.R1);
  route.push({ type: 'ground', x: rimEdge.x, z: rimEdge.z, y: T.h1, edge: rimLaunch ? 'launch' : 'jump', rim: true });
  const rimP = T.at(T.R1(aRim) - T.W1 - 0.35, aRim);
  { const a = aRim + dir * 1.6 / T.R1(aRim); const c = T.at(T.R1(a) - T.W1 - 2.4, a); cp(c.x, groundAt(c.x, c.z), c.z); }

  // ---- terrace walk, then module(s) 3: up the mesa
  const aM = aRim + dir * rr(rng, cfg.terraceArc);
  let mParts = clamp(cfg.mesaParts(size, rng), 1, 4);
  {
    const path = [[rimP.x, rimP.z], ...arc(T.terraceR, aRim, aM)];
    walks.push(path);
    path.forEach(([x, z], i) => { if (i > 0 && i % 2 === 1) coinAt(x, groundAt(x, z), z, 1); });
  }
  {
    const g = [-0.6, 0, 0.6].map((d) => { const a = aM - dir * d / T.R2(aM); const p = T.at(T.R2(a) + 1.8, a); return groundAt(p.x, p.z); });
    yNow = Math.min(...g);
  }
  aNow = aM; lastHalf = 0;
  const mesaStyles = notFirst(shuffle(rng, pool.mesa), 'arches');
  if (pool.gusts?.mesa) keepFrom(mesaStyles, 'iceShelves', pool.gusts.mesa > 1 ? [1, 2] : [1]);
  // near home a staircase of hops climbs half the mesa at most, then a rest and steps
  if (tier === 'easy' && mParts === 1 && !hopStairs && !STAIRS[mesaStyles[0]].joined) mParts = 2;
  const yGain = T.summit - yNow;
  let midCp = false, mP = mParts, vented = false;
  for (let k = 0; k < mP; k++) {
    const style = walkOr(mesaStyles[k % mesaStyles.length], mesaStyles);
    if (k === 0 && pool.vent?.mesa) {
      const v = ventPart(T.R2, T.terraceR, aNow, T.summit, false, 'mesa');
      aNow = v.aEnd; yNow = v.top; lastHalf = v.lastHalf; vented = true;
      mP = Math.max(mP, 2);
      continue;
    }
    // (after a vent, the rest of the wall is shared out between the stretches left)
    const yTo = k === mP - 1 ? T.summit : vented ? yNow + (T.summit - yNow) / (mP - k) + 0.6 : yNow + yGain / mParts + 0.6;
    const { pieces: list, aEnd, lastHalf: lh } = stair(T, { Rw: T.R2, aStart: aNow, dir, yFrom: yNow, yTo, style, rng, diff, route: 'main', groundAt, prevHalf: lastHalf, ...stairOpts, rails: cfg.rails, wallTop: T.summit });
    if (k === 0) {
      const { back, via } = approachPoint(T, list[0], dir, T.R2, T.terraceR, [...colliders, ...list.flatMap(piecesColliders)], cfg.approachGap);
      walks[walks.length - 1].push([via.x, via.z], [back.x, back.z]);
      route.push(groundNode(back.x, back.z));
    }
    addPieces(list);
    if (restAt) rests.mesa.push({ rest: restAt, next: list });
    restAt = null;
    list.forEach((p, i) => { route.push(pieceNode(p)); if (i % 2 === 0) coinAt(p.cx, p.top, p.cz, k > 1 ? 3 : 2); });
    modules.push({ type: 'stair:' + style, wall: 'mesa', pieces: list.length });
    aNow = aEnd; yNow = list[list.length - 1].top; lastHalf = lh;
    if (k < mP - 1) {
      const v = vistaAfter(T, { Rw: T.R2, a: aNow, dir, prevHalf: lastHalf, top: yNow + (tier === 'easy' ? 0 : 0.25), route: 'main', gap: tier === 'easy' ? 0.04 : 0.9, wide: tier === 'easy' });
      if (tier === 'easy') { v.joined = true; v.rail = cfg.rails; list[list.length - 1].joined = true; }
      if (look.basalt) v.style = 'slabs';
      if (look.snow) { v.style = 'frost'; v.tag = 'snow'; restAt = tier === 'easy' ? null : v; }
      addPieces([v]);
      route.push(pieceNode(v));
      modules.push({ type: 'vista' });
      if (!midCp && k >= Math.floor((mP - 1) / 2)) { midCp = true; cp(v.cx, v.top, v.cz, { onPiece: v.id }); }
      aNow = v.angle; yNow = v.top; lastHalf = v.hx;
    }
  }
  // onto the summit
  const aTop = aNow;
  const topEdge = rimFor(T, pieces.filter((p) => p.route === 'main').slice(-1)[0], T.R2);
  route.push({ type: 'ground', x: topEdge.x, z: topEdge.z, y: T.summit, edge: 'jump', rim: true });
  const topRim = T.at(T.R2(aTop) - T.W2 - 0.35, aTop);
  // ---- gusts of wind (hazards.js): across the hop or two after a rest, where
  // nothing is ice, blowing back the way you came, so the rest is where you
  // wait for the lull; near home only across a stretch of the terrace walk
  const gusts = [];
  if (pool.gusts) {
    const G = pool.gusts, icy = (p) => p.tag === 'ice' || p.crumble;
    const over = (list, most) => {
      for (const { rest, next } of list.slice(0, most || 0)) {
        const hops = Math.min(D.gustHops, G.hops[gusts.length % G.hops.length], next.length);
        if (next.slice(0, hops).some(icy)) continue;
        gusts.push({ ...gustOver(rest, next[hops - 1], 'w' + gusts.length), hops, phase: gusts.length * 2.3 });
        modules.push({ type: 'gust', hops });
      }
    };
    over(rests.mesa, G.mesa);
    over(rests.cliff, G.cliff);
    if (G.walk) {
      const path = walks[walks.length - 1];
      for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const i = Math.max(1, Math.min(path.length - 2, Math.round((path.length - 1) * f)));
        const [x, z] = path[i], [x0, z0] = path[i - 1], [x1, z1] = path[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1;
        const g = { id: 'w' + gusts.length, x, y: groundAt(x, z), z, dx: (x0 - x1) / l, dz: (z0 - z1) / l, along: 2.2, across: 2.6, up: GUST.up, walk: true, hops: 0, phase: 1 };
        // (clear of everything you stand on: the climbs, and the chest's tree)
        if (pieces.some((p) => Math.hypot(p.cx - x, p.cz - z) < Math.hypot(g.along, g.across) + 0.4 + (p.r || Math.hypot(p.hx, p.hz)))) continue;
        gusts.push(g);
        modules.push({ type: 'gust', hops: 0 });
        break;
      }
    }
  }
  // on a volcano the summit is the tip of the outcrop over the crater, which
  // runs out from where you arrive; the lantern, coins and vault go round the rim
  const crater = !!T.setOutcrop;
  const tip = crater ? T.setOutcrop(aTop) : { x: 0, z: 0 };
  const rimR = (a) => (T.Rc(a) + T.R2(a) - T.W2) / 2;
  const summit = { x: tip.x, y: groundAt(tip.x, tip.z), z: tip.z };
  modules.push({ type: 'summit' });
  caches.push({ id: 'g0', x: summit.x, y: summit.y, z: summit.z, value: Math.round(40 + diff * 30 + size * 10 + rng() * 10) });
  { const c = crater ? T.at(rimR(aTop + 0.9), aTop + 0.9) : T.at(Math.min(3.2, T.R2(aTop) * 0.4), aTop); cp(c.x, groundAt(c.x, c.z), c.z); }
  for (let i = 0; i < 4; i++) { const a = aTop + (i / 4) * TAU + 0.4; const p = T.at(crater ? rimR(a) : T.R2(a) * 0.5, a); coinAt(p.x, groundAt(p.x, p.z), p.z, 2); }
  walks.push([[topRim.x, topRim.z], [summit.x + 0.01, summit.z]]);
  keepOut.push([summit.x, summit.z, 2.5]);
  // the vault: where a quest item waits (retrieve quests, anchor refits), across
  // the summit from where you arrive, between two of the summit coins
  const aV = aTop + 0.4 + Math.PI * 0.75;
  const vp = crater ? T.at(rimR(aV), aV) : T.at(Math.min(2.2, T.R2(aV) * 0.35), aV);
  const vault = { x: vp.x, y: groundAt(vp.x, vp.z), z: vp.z };
  keepOut.push([vault.x, vault.z, 1.6]);
  // on a cold island, a cairn at the top with a pennant in the wind: across the summit's gold from the vault
  let cairn = null;
  if (look.snow) {
    const k = -1.75 / (Math.hypot(vault.x - summit.x, vault.z - summit.z) || 1), x = summit.x + (vault.x - summit.x) * k, z = summit.z + (vault.z - summit.z) * k;
    cairn = { x, y: groundAt(x, z), z };
    colliders.push(cyl(x, z, 0.42, cairn.y - 0.4, cairn.y + 0.85, 'stone'));
    keepOut.push([x, z, 1.2]);
  }

  // ---- optional branches go in the widest free arc around the mesa
  const used = [aRim, aM, ...arc(() => 1, aRim, aM, 0.05).map(([x, z]) => Math.atan2(z, x)),
    ...pieces.filter((p) => p.route === 'main' && Math.hypot(p.cx, p.cz) < T.R2(Math.atan2(p.cz, p.cx)) + 4).map((p) => Math.atan2(p.cz, p.cx))];
  const free = largestGap(used);

  // Branch A: a lookout tree on the terrace, the cosmetic chest on its crown
  for (let t = 0; t < 27; t++) {
    const k = t % 9, band = Math.floor(t / 9);
    const a = free.mid - free.width * 0.18 + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.1 * free.width : 0);
    const c = T.at(T.terraceR(a) + [0, 1.4, -1.4][band], a);
    const TC = cfg.tree, orbit = TC.orbit;
    if (!pieces.every((p) => Math.hypot(p.cx - c.x, p.cz - c.z) > orbit + cfg.tree.top + 0.6 + (p.r || Math.max(p.hx, p.hz)))) continue;
    chestTree(B, T, c, a, { tree: TC, n: TC.n(size), look, rng, dir });
    break;
  }

  // Branch B: a secret nook on the mesa face, a drop below the summit's edge
  for (const off of [0.22, 0.34, 0.1, -0.05, 0.42]) {
    const a = free.mid + free.width * off;
    const yN = T.summit - (3.6 + rng() * 1.2);
    const Rn = T.R2(a) + 0.95;
    const nook = rectPiece('ledge', Math.cos(a) * Rn, Math.sin(a) * Rn, yN, 1.25, 0.95, rotOf(a), { tag: look.snow ? 'snow' : 'stone', base: -2, route: 'secret', branch: true, angle: a, ...(look.basalt ? { style: 'slabs' } : {}), ...(look.snow ? { style: 'frost' } : {}) });
    const clash = pieces.some((p) => Math.hypot(p.cx - nook.cx, p.cz - nook.cz) < 2.5 + (p.r || Math.max(p.hx, p.hz)) && Math.abs(p.top - nook.top) < 4);
    if (!clash) {
      addPieces([nook]);
      const rim = T.at(T.R2(a) - 0.3, a);
      branches.push({ name: 'secret', nodes: [{ type: 'ground', x: rim.x, z: rim.z, y: T.summit, edge: 'walk', rim: true }, pieceNode(nook)] });
      caches.push({ id: 'g1', x: nook.cx, y: nook.top, z: nook.cz, value: Math.round(20 + rng() * 25 + diff * 15) });
      for (let i = 1; i <= 2; i++) { const p = T.at(T.R2(a) - T.W2 - 0.6 - i * 1.3, a); coinAt(p.x, groundAt(p.x, p.z), p.z, 1); }
      modules.push({ type: 'branch:summitNook' });
      break;
    }
  }

  // ---- coin count into 25..50 (drop evenly; top up with a meadow ring)
  fitCoins(B, T, rng, (i) => { const a = aS1 + dir * (0.25 + i * 0.09); return T.at(T.meadowR(a), a); });

  // what crumbles under you, by piece (hazards.js); the moat is lava on a volcano
  const crumbles = pieces.filter((p) => p.crumble).map((p) => ({ id: p.id, x: p.cx, y: p.top, z: p.cz }));
  // lava in a crater: below this, you've fallen in (hazards.js)
  const pools = crater ? [{ x: 0, z: 0, r: Math.max(...Array.from({ length: 48 }, (_, i) => T.Rc((i / 48) * TAU))), y: T.crater.lavaY }] : [];
  return { biome, tier, size, diff, dir, a0, T, pieces, colliders, route, branches, walks, modules, coins, caches, chests, checkpoints,
    keepOut, spawn, exit, rowboat, summit, vault, arches, vents, crumbles, pools, lava: biome === 'volcanic',
    gusts, ponds, cairn, frozen: modules.some((m) => m.type === 'moat:frozen'), snow: !!look.snow };
}
/** The Climb plan (plans.js): `lv` is the version of the level it lays; 0, as before Phase 18. */
export const CLIMB = { name: 'climb', lv: 0, can: [], modules: MODULES, layout };
