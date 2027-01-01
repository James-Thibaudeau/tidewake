// New Saltmarsh as seen from the sea (docs/shipped-plans.md, "The new town grows"): the
// town that came across the channel, on the beach at Saffron Reach round the fishing
// jetty, and what it builds there as the refugees' quests are done. camp-layout.js says
// what stands where at each of the four looks; this draws it:
//   the camp      tents of sailcloth, cook fires, stacks of salvaged timber, and four
//                 posts where the bell tower will stand
//   the gardens   beds of furrows along the slope, green coming up, a scarecrow
//   the houses    timber frames on stone footings (ladders against them, a lantern on a
//                 post), and finished ones among them: plaster, a tiled roof, a chimney
//   the tower     a stone stage in scaffolding, then its full height with an empty
//                 belfry, then the bell hung; the scaffolding never comes down, and a
//                 stair goes up inside its poles
//   the paths     trodden from one to the other, a draw of their own with no ink
//   the crane     a derrick on a staging beside the pier's root
// After dark the finished houses' windows light one at a time, lanterns show on the
// scaffolding and the frames, and the fires burn. No lights are added to the scene:
// everything lit is a bright flat colour that the bloom picks up.
// The fishing jetty itself is sea-saltmarsh.js's, and its pier world.js's.
// Built in island space (the island's centre at the origin, sea level at y = 0);
// `ground(x, z)` is the island's terrain as drawn. A dozen draws at the most.
// It is walked too (Phase 26). What you walk on or into is drawn from the level itself (ashore/camp-level.js): the
// scaffolding's stair, rails and poles, and the steps up to the doors; every other size is camp-layout.js's (CAMP), which
// the level's colliders go by. What only shows on foot is camp-near.js's.
import * as THREE from 'three';
import { part as shape, merge, thinOutline } from './props.js';
import { dressed, townGeometry, townMaterial, turned } from './town-material.js';
import { glowBoost, toonGradient, toonMaterial } from './toon.js';
import { CAMP, groundUnder, lotFloor, towerFoot } from './camp-layout.js';
import { meshPaths, railRuns, stairRuns } from './camp-near.js';
import { buildCampLevel } from './ashore/camp-level.js';
import { hash2, smoothstep, TAU } from './util.js';

const CLOTH = ['#ebe4d2', '#d9cba9', '#cdb68e', '#e3d6b8', '#bca582'];
const WOOD = '#a17a4e', NEW = '#c79b62', DARK = '#6e4f33', CHAR = '#3f3430', STONE = '#b7ae9f', FOOT = '#8f877a', ROPE = '#d9c79a';
const PLASTER = ['#efe6d2', '#e6d4b0', '#dcc9a6'], TILE = ['#b5553c', '#a8493a', '#8d5a48'], SOIL = '#6b4a33', GREEN = '#6fae4a';
// what each colour is made of, as town-made.js writes it (`turn`: a strut or a line, which is one timber and not boards)
const MADE = {
  ...Object.fromEntries(CLOTH.map((c) => [c, 'sailcloth'])), ...Object.fromEntries(PLASTER.map((c) => [c, 'plaster'])), ...Object.fromEntries(TILE.map((c) => [c, 'roof'])),
  [WOOD]: 'wood', [NEW]: 'wood', [CHAR]: 'wood', '#b98a56': 'wood', [DARK]: 'spar', '#5e4226': 'spar', '#8a6238': 'spar', '#5a3f2a': 'planed:up', '#4a3a2c': 'planed:up',
  [STONE]: 'masonry', [FOOT]: 'masonry', '#9a9184': 'brick', '#7c7670': 'stone', [ROPE]: 'cloth', '#b4563e': 'cloth', '#c9a55a': 'thatch', [SOIL]: 'earth', [GREEN]: 'grass',
  '#2d2a28': 'iron', '#c9a24a': 'brass', '#6b5320': 'brass',
};
const part = (geo, col, t = {}) => dressed(shape(geo, col, t), t.turn === undefined ? MADE[col] ?? 'plain' : col === ROPE ? 'rope' : 'spar', t.turn ?? (t.ry || 0));
const H = CAMP.house;
// the paths lie on the ground: drawn a little nearer than they are, so that none of it comes up through them
let pathMat = null;
const pathMaterial = () => (pathMat ||= turned(toonMaterial({ vertexColors: true, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { rim: false })));
const _z = new THREE.Vector3(0, 0, 1), _d = new THREE.Vector3(), _q = new THREE.Quaternion();

/**
 * Returns { group, outlines, exclusions ([x, z, r] in island space), layout, update(time, night), dispose() }, and for whoever
 * walks it (ashore/camp-art.js): `low` as it was built, `paths` (the mesh of the trodden paths, hidden while they are drawn with
 * a texture), `pathParts` (its triangles: camp-near.js meshPaths), `lanterns` (where each hangs), `onFoot(on)` (somebody walks here) and
 * `cost` ({ calls, triangles } after dark, close by).
 */
export function buildCamp({ I, ground, glowMap = null, stage = 0, low = false }) {
  const group = new THREE.Group();
  group.name = 'camp';
  const level = buildCampLevel(I, { stage, ground }), L = level.town.layout, parts = [], fires = L.fires.map((p) => ({ x: p.x, z: p.z, h: ground(p.x, p.z) })), lights = [];
  // a piece's own space: x along its front, z out of its door (towards the water), y up from the sea
  const W = (P, lx, y, lz) => [P.x + lx * Math.cos(P.yaw) + lz * Math.sin(P.yaw), y, P.z - lx * Math.sin(P.yaw) + lz * Math.cos(P.yaw)];
  const box = (P, col, w, h, d, lx, y, lz, o = {}) => { const [x, , z] = W(P, lx, 0, lz); parts.push(part(new THREE.BoxGeometry(w, h, d), col, { x, y: y + h / 2, z, ry: P.yaw + (o.ry || 0), c2: o.c2, split: o.split })); };
  // a square timber from one point to another (world points, as W gives them)
  const strut = (col, th, a, b) => {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _d.length();
    _q.setFromUnitVectors(_z, _d.normalize());
    parts.push(part(new THREE.BoxGeometry(th, th, len).applyQuaternion(_q), col, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, turn: Math.atan2(_d.x, _d.z) }));
  };
  const ladder = (P, lx, y0, lz, y1, lean = 1.1) => {
    for (const u of [-0.3, 0.3]) strut(NEW, 0.09, W(P, lx + u, y0, lz + lean), W(P, lx + u, y1, lz));
    for (let k = 1, n = Math.floor((y1 - y0) / 0.45); k < n; k++) strut(NEW, 0.06, W(P, lx - 0.3, y0 + (y1 - y0) * k / n, lz + lean * (1 - k / n)), W(P, lx + 0.3, y0 + (y1 - y0) * k / n, lz + lean * (1 - k / n)));
  };
  // a lantern (lit after dark) or a window pane (lit at its own moment): one instance each of the lights' mesh
  const lantern = (P, lx, y, lz) => { const [x, , z] = W(P, lx, 0, lz); lights.push({ x, y, z, ry: P.yaw, s: [0.3, 0.36, 0.3], pane: false, at: 0.25 + 0.2 * hash2(lights.length, 5, I.seed) }); };
  const pane = (P, lx, y, lz, ry = 0) => { const [x, , z] = W(P, lx, 0, lz); lights.push({ x, y, z, ry: P.yaw + ry, s: [H.sash.w, H.sash.h, 0.1], pane: true, at: 0.35 + 0.4 * hash2(lights.length, 6, I.seed) }); };
  // the lowest and highest ground, as drawn, under a piece
  const under = (P) => groundUnder({ h: ground }, P);
  // a box of the level's (a collider), drawn from its top down, `h` of it (all of it, if not told)
  const solid = (c, col, h = c.h[1] * 2) => parts.push(part(new THREE.BoxGeometry(c.h[0] * 2, h, c.h[2] * 2), col, { x: c.c[0], y: c.c[1] + c.h[1] - h / 2, z: c.c[2], ry: c.rot }));

  // ---- the camp: tents, cook fires, timber
  for (const p of L.tents) {
    // a ridge tent: a three-sided prism lying along its length, ridge up, its door towards the sea
    // (a cylinder's first corner is at +z, so turning it -90° about x puts that corner on top)
    // on the lowest ground under it, so on a slope its downhill end is not left in the air
    const h = under({ ...p, hw: p.w * 0.54, hd: p.len / 2 }).lo, col = CLOTH[p.cloth % CLOTH.length];
    const g = new THREE.CylinderGeometry(p.w * 0.62, p.w * 0.62, p.len, 3, 1).rotateX(-Math.PI / 2).translate(0, p.w * 0.31, 0);
    parts.push(part(g, col, { x: p.x, y: h - 0.2, z: p.z, ry: p.yaw, c2: '#9c8a6c', split: 0.15 }));
    parts.push(part(new THREE.CylinderGeometry(0.1, 0.1, p.w * 0.95, 4), DARK, { x: p.x + Math.sin(p.yaw) * p.len * 0.5, y: h + p.w * 0.4, z: p.z + Math.cos(p.yaw) * p.len * 0.5 }));
  }
  for (const p of fires) {
    // a ring of stones, a pot on a tripod; the flame and its glow are below
    for (let k = 0; k < 6; k++) parts.push(part(new THREE.DodecahedronGeometry(0.32, 0), '#7c7670', { x: p.x + Math.cos(k / 6 * TAU) * 0.9, y: p.h + 0.1, z: p.z + Math.sin(k / 6 * TAU) * 0.9 }));
    for (let k = 0; k < 3; k++) parts.push(part(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 4), '#5e4226', { x: p.x + Math.cos(k / 3 * TAU) * 0.55, y: p.h + 1.1, z: p.z + Math.sin(k / 3 * TAU) * 0.55, rx: Math.sin(k / 3 * TAU) * 0.35, rz: -Math.cos(k / 3 * TAU) * 0.35 }));
    parts.push(part(new THREE.CylinderGeometry(0.45, 0.35, 0.6, 8), '#2d2a28', { x: p.x, y: p.h + 1.1, z: p.z }));
  }
  for (const [i, p] of L.stacks.entries()) {
    // salvaged timber, some of it charred
    const h = ground(p.x, p.z);
    for (let k = 0; k < 7; k++) {
      const row = Math.floor(k / 3), col = k % 3;
      box(p, (k + i) % 4 ? WOOD : CHAR, 0.5, 0.5, 5 + hash2(i, k, 3), (col - 1 + row * 0.5) * 0.55, h + row * 0.5, 0);
    }
  }

  // ---- the gardens: furrows along the slope, each on its own ground, and what is coming up
  for (const [i, p] of L.beds.entries()) {
    const gap = CAMP.bed.gap;
    for (let r = 0; r < p.rows; r++) {
      const lz = (r - (p.rows - 1) / 2) * gap, [fx, , fz] = W(p, 0, 0, lz), h = Math.min(ground(fx, fz), ...[-1, 1].map((u) => { const [x, , z] = W(p, u * p.hw, 0, lz); return ground(x, z); }));
      box(p, SOIL, p.hw * 2, 0.7, 0.62, 0, h - 0.3, lz, { c2: '#4f3626', split: 0.5 });
      for (let k = 0; k < 6; k++) {
        const lx = (k - 2.5) * (p.hw * 2 / 6.4) + (hash2(k, r, i + 9) - 0.5) * 0.3, [x, , z] = W(p, lx, 0, lz), tall = 0.3 + 0.5 * hash2(k, r, i + 31);
        parts.push(part(new THREE.ConeGeometry(0.2, tall, 4), GREEN, { x, y: h + 0.4 + tall / 2, z, c2: '#4c8a3a', split: 0.3 }));
      }
    }
    // a fence along the foot of the bed, and a scarecrow in every third
    const lz = p.hd + 0.7, rail = [];
    for (const u of [-1, -0.33, 0.33, 1]) { const [x, , z] = W(p, u * p.hw, 0, lz), h = ground(x, z); box(p, DARK, 0.14, 1.1, 0.14, u * p.hw, h - 0.15, lz); rail.push([x, h + 0.7, z]); }
    for (let k = 0; k < rail.length - 1; k++) strut(WOOD, 0.09, rail[k], rail[k + 1]);
    if (i % 3 === 0) {
      const [x, , z] = W(p, p.hw * 0.4, 0, 0), h = ground(x, z);
      box(p, DARK, 0.1, 2.3, 0.1, p.hw * 0.4, h, 0);
      box(p, WOOD, 1.5, 0.09, 0.09, p.hw * 0.4, h + 1.6, 0);
      box(p, '#b4563e', 0.7, 0.75, 0.3, p.hw * 0.4, h + 1.05, 0);
      parts.push(part(new THREE.SphereGeometry(0.24, 6, 5), '#d9c79a', { x, y: h + 2.25, z }), part(new THREE.ConeGeometry(0.42, 0.3, 6), '#c9a55a', { x, y: h + 2.55, z }));
    }
  }

  // ---- the houses: a stone footing cut into the hill, and on it a frame, or a house
  for (const p of L.lots) {
    const G = under(p), fl = lotFloor(G), hw = p.hw, hd = p.hd, top = fl + H.wall;
    box(p, FOOT, (hw + H.footing) * 2, fl - G.lo + 0.9, (hd + H.footing) * 2, 0, G.lo - 0.9, 0, { c2: '#756e63', split: 0.3 });
    if (p.state === 'house') {
      const k = p.n % PLASTER.length;
      box(p, PLASTER[k], hw * 2, H.wall, hd * 2, 0, fl, 0, { c2: '#c9b999', split: 0.12 });
      // the roof: one long prism, its ridge along the front, the eaves a little proud of the walls
      const R = 1, B = (hd + H.eave[1]) * 2;
      const roof = new THREE.CylinderGeometry(R, R, (hw + H.eave[0]) * 2, 3, 1).rotateX(-Math.PI / 2).translate(0, R * 0.5, 0).scale(B / (Math.sqrt(3) * R), H.rise / (1.5 * R), 1);
      const [rx, , rz] = W(p, 0, 0, 0);
      parts.push(part(roof, TILE[p.n % TILE.length], { x: rx, y: top, z: rz, ry: p.yaw + Math.PI / 2, c2: '#7d3a2c', split: 0.1 }));
      box(p, '#9a9184', 0.7, 1.5, 0.7, hw * 0.45, top + H.rise * 0.45, -hd * 0.4);
      // the door, and a window either side of it (and one in the gable end)
      box(p, '#5a3f2a', H.doorway[0], H.doorway[1], 0.12, H.door * hw, fl, hd);
      for (const u of H.windows) pane(p, u * hw, fl + H.sash.y, hd + 0.02);
      pane(p, hw + 0.02, fl + H.sash.y, 0, Math.PI / 2);
    } else {
      // a floor of new boards, posts, the plates round their tops, and the rafters up
      box(p, NEW, hw * 2, 0.14, hd * 2, 0, fl, 0);
      for (const u of [-1, 0, 1]) for (const v of [-1, 1]) box(p, NEW, 0.26, H.wall, 0.26, u * (hw - 0.13), fl, v * (hd - 0.13));
      for (const v of [-1, 1]) box(p, NEW, hw * 2, 0.22, 0.26, 0, top, v * (hd - 0.13));
      for (const u of [-1, 1]) box(p, NEW, 0.26, 0.22, hd * 2, u * (hw - 0.13), top, 0);
      const raft = (p.n % 2 ? [-1, -0.33, 0.33, 1] : [-1, -0.33]).map((u) => u * (hw - 0.13));
      for (const lx of raft) for (const v of [-1, 1]) strut(NEW, 0.2, W(p, lx, top + 0.2, v * hd), W(p, lx, top + H.rise, 0));
      box(p, NEW, raft[raft.length - 1] - raft[0] + 0.3, 0.2, 0.2, (raft[0] + raft[raft.length - 1]) / 2, top + H.rise - 0.1, 0);
      // a brace or two, a wall half boarded on every third, a ladder, and a lantern on the corner post
      strut(WOOD, 0.14, W(p, -hw + 0.13, fl + 0.2, hd - 0.13), W(p, -hw * 0.3, top, hd - 0.13));
      if (p.n % 3 === 0) box(p, WOOD, 0.12, H.wall * 0.6, hd * 2 - 0.3, hw - 0.13, fl, 0);
      { const [x, , z] = W(p, hw * 0.45, 0, hd + 1.2); ladder(p, hw * 0.45, ground(x, z) - 0.1, hd + 0.1, top + 0.3); }
      // railed off all round while it is being built, two bars between every two posts and one across: nobody walks in
      for (const y of [0.5, 1.05]) {
        for (const v of [-1, 1]) box(p, WOOD, hw * 2 - 0.3, 0.13, 0.07, 0, fl + y, v * (hd - 0.02));
        for (const u of [-1, 1]) box(p, WOOD, 0.07, 0.13, hd * 2 - 0.3, u * (hw - 0.02), fl + y, 0);
      }
      strut(NEW, 0.09, W(p, 0.13, fl + 0.12, hd + 0.03), W(p, hw - 0.2, fl + 1.35, hd + 0.03));
      lantern(p, hw - 0.13, top - 0.55, hd + 0.2);
    }
  }

  // ---- the steps up to the finished houses' doors
  for (const c of level.steps) solid(c, FOOT);

  // ---- the bell tower: four posts; then stone in scaffolding; then all of it, and the bell
  const T = L.tower;
  let lampsAt = 0;   // the height of the scaffolding's lanterns, for their glow
  if (T && !T.height) {
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const { at, half, h } = CAMP.posts, [x, , z] = W(T, u * at, 0, v * at); box(T, '#8a6238', half * 2, h + 0.2, half * 2, u * at, ground(x, z) - 0.2, v * at); }
  } else if (T) {
    const G = under(T), foot = towerFoot(G), h = T.hw, top = foot + T.height, whole = L.stage >= 2, out = h + CAMP.scaffold.poles;
    box(T, FOOT, h * 2 + 0.7, foot - G.lo + 1.2, h * 2 + 0.7, 0, G.lo - 1.2, 0, { c2: '#756e63', split: 0.3 });
    box(T, STONE, h * 2, T.height, h * 2, 0, foot, 0, { c2: '#9a9184', split: 0.08 });
    box(T, '#4a3a2c', 1.2, 2.3, 0.14, 0, foot, h);
    if (!whole) {
      // the top course is still going up: a corner here, a corner there
      box(T, STONE, h * 0.9, 0.9, h * 0.9, -h * 0.55, top, -h * 0.55); box(T, STONE, h * 0.8, 0.5, h * 0.8, h * 0.6, top, h * 0.6);
    } else {
      for (const y of [top * 0.45 + foot * 0.55, top * 0.8 + foot * 0.2]) box(T, '#3d3a44', 0.5, 1.3, 0.14, 0, y, h);
      // the belfry: four posts open to the wind, and a roof over them
      box(T, FOOT, h * 2 + 0.6, 0.35, h * 2 + 0.6, 0, top, 0);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(T, STONE, 0.5, 3.2, 0.5, u * (h - 0.25), top + 0.35, v * (h - 0.25));
      box(T, FOOT, h * 2 + 0.6, 0.35, h * 2 + 0.6, 0, top + 3.55, 0);
      const [x, , z] = W(T, 0, 0, 0);
      parts.push(part(new THREE.ConeGeometry((h + 0.55) * Math.SQRT2, 3.1, 4).rotateY(Math.PI / 4), TILE[1], { x, y: top + 3.9 + 1.55, z, ry: T.yaw, c2: '#7d3a2c', split: 0.1 }));
      if (T.bell) {
        // the bell of Saltmarsh, on its beam
        box(T, DARK, h * 2 - 0.4, 0.3, 0.3, 0, top + 3.0, 0);
        parts.push(part(new THREE.CylinderGeometry(0.42, 0.95, 1.35, 10), '#c9a24a', { x, y: top + 2.2, z, c2: '#8f6f2c', split: 0.3 }));
        parts.push(part(new THREE.SphereGeometry(0.2, 6, 5), '#6b5320', { x, y: top + 1.42, z }));
      }
    }
    // the scaffolding, from the ground to the top of the stone: its poles, and ledgers and braces between them (over your
    // head, wherever somebody walks under them); a lantern under a ledger here and there
    for (const c of level.way.poles) box({ x: c.x, z: c.z, yaw: T.yaw }, NEW, 0.18, c.y1 - c.y0, 0.18, 0, c.y0, 0);
    const n = Math.max(2, Math.round((T.height - 2.4) / 2.7) + 1), clear = (u, y, v) => { const [x, , z] = W(T, u, 0, v); return y > ground(x, z) + 2.3; };
    lampsAt = foot + T.height / 2 + 1.8;
    for (let k = 0; k < n; k++) {
      const y = foot + 2.4 + ((T.height - 0.42 - 2.4) * k) / (n - 1), side = k % 2 ? 1 : -1;
      for (const e of [-1, 1]) for (const m of [-0.5, 0.5]) {
        if ([0, 1, 2].every((q) => clear((m * 2 * q / 2) * out, y, e * out))) box(T, NEW, out + 0.15, 0.13, 0.13, m * out, y, e * out);
        if ([0, 1, 2].every((q) => clear(e * out, y, (m * 2 * q / 2) * out))) box(T, NEW, 0.13, 0.13, out + 0.15, e * out, y, m * out);
      }
      if (clear(-side * out, y - 2.5, out)) strut(NEW, 0.1, W(T, -side * out, y - 2.5, out), W(T, 0, y, out));
      if (clear(out, y - 2.5, side * out)) strut(NEW, 0.1, W(T, out, y - 2.5, side * out), W(T, out, y, 0));
      lantern(T, side * out, y - 0.45, out + 0.2);
      if (k % 2 === 0) lantern(T, -side * out * 0.2, y - 0.45, out + 0.2);
    }
    // the stair up inside them, as the level has it: treads on two long timbers a flight, boarded in where it is low over
    // the ground; landings and the gallery; rails
    for (const c of level.way.colliders) if (c.tag !== 'rail' && c !== level.way.seat) { const low = c.c[1] - c.h[1] < ground(c.c[0], c.c[2]) + 0.1; solid(c, WOOD, low ? undefined : c.h[2] < 0.4 ? 0.09 : 0.2); }
    for (const R of stairRuns(level.way)) for (const e of [-1, 1]) {
      const l = Math.hypot(R.b[0] - R.a[0], R.b[2] - R.a[2]), o = [(e * (R.w - 0.08) * (R.b[2] - R.a[2])) / l, (-e * (R.w - 0.08) * (R.b[0] - R.a[0])) / l], at = (p) => [p[0] + o[0], p[1] - 0.2, p[2] + o[1]];
      strut(NEW, 0.16, at(R.a), at(R.b));
    }
    for (const R of railRuns(level.way)) {
      const l = Math.hypot(R.b[0] - R.a[0], R.b[2] - R.a[2]), up = (t, y) => R.a.map((v, i) => v + (R.b[i] - v) * t + (i === 1 ? y : 0)), posts = Math.max(1, Math.round(l / (low ? 2.4 : 1.4)));
      strut(NEW, 0.09, up(0, 1), up(1, 1));
      if (!low) strut(NEW, 0.06, up(0, 0.52), up(1, 0.52));
      for (let k = 0; k <= posts; k++) { const p = up(k / posts, 0); box({ x: p[0], z: p[2], yaw: T.yaw }, NEW, 0.09, 1, 0.09, 0, p[1], 0); }
    }
  }

  // ---- the crane: a staging on piles beside the pier's root, a mast, a jib out over the water, a crate on the hook
  const C = L.crane;
  if (C) {
    const y = C.deck, g = under(C).lo;
    box(C, WOOD, C.hw * 2, 0.25, C.hd * 2, 0, y - 0.25, 0, { c2: '#8a6238', split: 0.5 });
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(C, DARK, 0.3, y - g + 1.2, 0.3, u * (C.hw - 0.3), g - 1.2, v * (C.hd - 0.3));
    box(C, DARK, 1.3, 0.5, 1.3, 0, y, -0.3);
    box(C, DARK, 0.34, 6.4, 0.34, 0, y, -0.3);
    const head = W(C, 0, y + 6.3, -0.3), tip = W(C, 0, y + 5.4, 5.4), heel = W(C, 0, y + 1.6, -0.3);
    strut(DARK, 0.26, heel, tip);
    strut(ROPE, 0.07, head, tip);
    strut(DARK, 0.16, W(C, 0, y + 0.4, -1.6), W(C, 0, y + 3.4, -0.3));
    strut(ROPE, 0.06, tip, W(C, 0, y + 2.6, 5.4));
    box(C, '#b98a56', 1.0, 0.9, 1.0, 0, y + 1.7, 5.4, { ry: 0.5 });
    lantern(C, 0.35, y + 3.0, -0.1);
  }

  const outlines = [], own = [];
  let built = null;
  // the trodden paths: flat on the ground, so with no ink and no shadow of their own
  const pathParts = meshPaths(L.paths, ground), pathGeo = townGeometry(pathParts), paths = new THREE.Mesh(pathGeo, pathMaterial());
  paths.name = 'camp-paths';
  paths.userData.noCast = true;
  group.add(paths);
  own.push(pathGeo);
  if (parts.length) {
    const g = built = merge(parts), mesh = new THREE.Mesh(g, townMaterial()), ink = new THREE.Mesh(g, thinOutline);
    group.add(mesh, ink);
    outlines.push(ink);
    own.push(g);
  }
  // the flames and their glow
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a30 });
  const flameGeo = new THREE.ConeGeometry(0.55, 1.4, 5).translate(0, 0.7, 0);
  const flames = new THREE.InstancedMesh(flameGeo, flameMat, Math.max(1, fires.length));
  flames.count = fires.length;
  const glowMat = new THREE.SpriteMaterial({ color: 0xffa050, map: glowMap, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glows = fires.map((p) => { const s = new THREE.Sprite(glowMat); s.position.set(p.x, p.h + 1.4, p.z); s.scale.set(9, 7, 1); group.add(s); return s; });
  // (the tower's is one great soft disc, for the sea: among the scaffolding it would cut through everything, so it is out while you walk there)
  let towerGlow = null, walked = false;
  if (T?.height) { const s = towerGlow = new THREE.Sprite(glowMat); s.position.set(T.x, lampsAt, T.z); s.scale.set(14, T.height + 6, 1); group.add(s); glows.push(s); }
  group.add(flames);
  own.push(flameMat, flameGeo, glowMat);
  // the windows and the lanterns: one mesh, each lit in its own colour at its own moment after dusk
  const lightGeo = new THREE.BoxGeometry(1, 1, 1), lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lit = new THREE.InstancedMesh(lightGeo, lightMat, Math.max(1, lights.length));
  lit.count = lights.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  for (const [i, l] of lights.entries()) lit.setMatrixAt(i, m.compose(v.set(l.x, l.y, l.z), q.setFromEuler(e.set(0, l.ry, 0)), sc.set(...l.s)));
  group.add(lit);
  own.push(lightGeo, lightMat);
  const glass = new THREE.Color('#51697a'), dim = new THREE.Color('#bfae86'), warm = new THREE.Color('#ffcf7a'), lamp = new THREE.Color('#ffb45a');
  let shown = -1;
  function update(time, night = 0) {
    const dark = smoothstep(0.3, 0.7, night);
    for (const [i, p] of fires.entries()) {
      const f = 0.75 + 0.25 * Math.sin(time * 8 + i * 2.1) * Math.sin(time * 3.3 + i);
      flames.setMatrixAt(i, m.compose(v.set(p.x, p.h + 0.15, p.z), q.identity(), sc.set(f, f * 1.2, f)));
    }
    flames.instanceMatrix.needsUpdate = true;
    const boost = Math.min(glowBoost.value, 1.8);
    flameMat.color.set(0xff8a30).multiplyScalar(boost);
    glowMat.opacity = (0.15 + dark * 0.6) * (0.9 + 0.1 * Math.sin(time * 6));
    for (const s of glows) s.visible = dark > 0.05 && !(walked && s === towerGlow);
    // (only when the hour has moved: a window's colour is set, not animated)
    const key = Math.round(night * 200) + boost;
    if (key !== shown && lights.length) {
      shown = key;
      for (const [i, l] of lights.entries()) {
        const on = smoothstep(l.at, l.at + 0.06, night);
        c.copy(l.pane ? glass : dim).lerp(l.pane ? warm : lamp, on).multiplyScalar(1 + (boost - 1) * on);
        lit.setColorAt(i, c);
      }
      lit.instanceColor.needsUpdate = true;
    }
  }
  /** While somebody walks the camp (ashore/camp-art.js): its paths are drawn there, and the tower goes without its glow. */
  function onFoot(on) { walked = on; paths.visible = !on; if (on && towerGlow) towerGlow.visible = false; }
  update(0, 0);
  // (what stands and its ink, the paths, the flames, the windows and lanterns; and a glow for each fire and one for the tower)
  const tris = (g) => g.attributes.position.count / 3, cost = { calls: 5 + glows.length, triangles: own.filter((o) => o.isBufferGeometry && o !== flameGeo && o !== lightGeo).reduce((sum, g) => sum + tris(g) * (g === pathGeo ? 1 : 2), 0) + fires.length * 10 + lights.length * 12 + glows.length * 2 };
  return { group, outlines, exclusions: L.exclusions, layout: L, low, paths, pathParts, built, lanterns: lights.filter((l) => !l.pane), cost, onFoot, update, dispose() { for (const o of own) o.dispose(); flames.dispose(); lit.dispose(); } };
}
