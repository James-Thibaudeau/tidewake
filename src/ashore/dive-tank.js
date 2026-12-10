// The test tank, drawn plainly (Phase 23.2): any dive site's level as boxes in
// blue fog, so the walk under water can be played before anything is drawn
// properly (23.3 is the look). Nothing in the game leads here:
// tidewake.debug.dive() does. The tank is dive-tank-layout.js; the same builder
// draws a made-up site of any kind (debug.dive('kelp')) or a real one by id.
//
//   the floor     sand with a grid on it, so you can see how fast you walk,
//                 and every crack cut out of it, with walls down into the dark
//   what you stand on   every collider as a box or a drum, coloured by what
//                 it is (coral, rock, dead coral, wood, crates, ice)
//   air bells     an upturned box over the spot, with the air's surface in it
//   bubble columns   bubbles always rising; a gush when one throws you
//   currents      streaks along the current: a few as it stirs, many as it blows
//   overhead      the sea's top seen from below, and your ship's hull over
//                 the anchor line, which comes down to an anchor on the sand
//   the water     fog, paler near the surface and darker the deeper you look
//                 from, and darker at night
//
// The diver's gear (the helmet, the hose up to the ship, the breath's bubbles)
// is diveGear(), put on by dive-play.js. Follows the level contract in
// shapes.js, plus `dive` (the water: fog and background), `bells`, `line`,
// `hose`, `tier`, `depth` and `site`; its checkpoints are none (a bell is a dive's
// checkpoint: dive-air.js).
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { TAU, clamp } from '../util.js';
import { DIVE } from '../config.js';
import { layoutTank } from './dive-tank-layout.js';
import { layoutSite } from './dive-layout.js';
import { DIVE_TEXT } from '../dive-text.js';

// colours: [side, top] by what a piece is
const LOOK = {
  coral: ['#d9765f', '#f09a7c'], dead: ['#b9ada0', '#d8cfc4'], rock: ['#7d8288', '#9aa0a6'], crate: ['#a27b45', '#c29a5c'],
  wreck: ['#6b4a2e', '#86603d'], ice: ['#bcdbe9', '#e6f4fa'], vent: ['#4e535a', '#6a7078'], wood: ['#5a3d26', '#6b4a2e'],
  stone: ['#8d8f8c', '#aaa9a2'], snow: ['#c9e1ec', '#eef7fb'],
};
const SAND = '#c8b78a', GRID = '#a8976c', DARK = '#0e1a26';
// the water: near the surface and far down (the fog and what lies past it)
const SHALLOW = new THREE.Color('#3f93b2'), DEEP = new THREE.Color('#0f3554'), NIGHT = new THREE.Color('#05121f');
const FOG = { near: 0, far: 30 };
const FLOOR_R = 110;

/** What colour pair a collider is drawn in. */
function lookOf(c, piece) {
  if (piece?.crumble) return LOOK.dead;
  if (piece?.kind === 'vent') return LOOK.vent;
  if (piece) return LOOK[piece.look === 'reef' ? 'coral' : piece.look] || LOOK[c.tag] || LOOK.stone;
  return LOOK[c.tag] || LOOK.stone;
}

/** A collider as parts (a box or a drum, and a paler top). */
function colliderParts(c, [side, top]) {
  const P = [];
  if (c.type === 'cyl') {
    const h = c.y1 - c.y0;
    P.push(part(new THREE.CylinderGeometry(c.r, c.r, Math.max(0.02, h - 0.08), 16), side, { x: c.x, y: c.y0 + (h - 0.08) / 2, z: c.z }));
    P.push(part(new THREE.CylinderGeometry(c.r, c.r, 0.08, 16), top, { x: c.x, y: c.y1 - 0.04, z: c.z }));
  } else {
    const [cx, cy, cz] = c.type === 'obox' ? c.c : [(c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2];
    const [hx, hy, hz] = c.type === 'obox' ? c.h : [(c.max[0] - c.min[0]) / 2, (c.max[1] - c.min[1]) / 2, (c.max[2] - c.min[2]) / 2];
    const ry = c.rot || 0;
    P.push(part(new THREE.BoxGeometry(2 * hx, Math.max(0.02, 2 * hy - 0.08), 2 * hz), side, { x: cx, y: cy - 0.04, z: cz, ry }));
    P.push(part(new THREE.BoxGeometry(2 * hx, 0.08, 2 * hz), top, { x: cx, y: cy + hy - 0.04, z: cz, ry }));
  }
  return P;
}

/** The corners of crack k in plan: ±half along (dx, dz), ±len across it. */
function crackCorners(k) {
  const nx = -k.dz, nz = k.dx;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [k.x + k.dx * a * k.half + nx * b * k.len, k.z + k.dz * a * k.half + nz * b * k.len]);
}

/** The sand: a round floor with the cracks cut out of it, its corners at the ground's height. */
function floorGeometry(L) {
  const T = L.T, rim = [], holes = L.cracks.map((k) => crackCorners(k).map(([x, z]) => new THREE.Vector2(x, z)));
  for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; rim.push(new THREE.Vector2(Math.cos(a) * FLOOR_R, Math.sin(a) * FLOOR_R)); }
  const flat = [rim, ...holes].flat(), pos = [], idx = [];
  for (const v of flat) { const y = L.groundAt(v.x, v.y); pos.push(v.x, Number.isFinite(y) ? y : T.y0 + 0.15, v.y); }
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(rim, holes)) {
    const up = (flat[b].y - flat[a].y) * (flat[d].x - flat[a].x) - (flat[b].x - flat[a].x) * (flat[d].y - flat[a].y) > 0;
    if (up) idx.push(a, b, d); else idx.push(a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A grid on the sand every 2 m, in short pieces so none crosses a crack. */
function gridGeometry(L) {
  const pos = [], R = 70, step = 2, piece = 1;
  const add = (x0, z0, x1, z1) => {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (Math.hypot(mx, mz) > R || L.T.inCrack(x0, z0) || L.T.inCrack(x1, z1) || L.T.inCrack(mx, mz)) return;
    pos.push(x0, L.groundAt(x0, z0) + 0.03, z0, x1, L.groundAt(x1, z1) + 0.03, z1);
  };
  for (let u = -R; u <= R; u += step) for (let v = -R; v < R; v += piece) { add(u, v, u, v + piece); add(v, u, v + piece, u); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A crack's walls, down into the dark, and its bottom far below. */
function crackParts(L, k) {
  // (a box's x runs across the crack, along its length: (-dz, dx); the long walls stand ±half along (dx, dz))
  const P = [], top = L.T.y0 + 0.15, bot = L.T.y0 - 9, h = top - bot, t = 0.4, nx = -k.dz, nz = k.dx, ry = Math.atan2(-k.dx, -k.dz);
  for (const s of [-1, 1]) {
    P.push(part(new THREE.BoxGeometry(2 * k.len + 2 * t, h, t), '#6f6448', { x: k.x + k.dx * s * (k.half + t / 2), y: bot + h / 2, z: k.z + k.dz * s * (k.half + t / 2), ry }));
    P.push(part(new THREE.BoxGeometry(t, h, 2 * k.half), '#6f6448', { x: k.x + nx * s * (k.len + t / 2), y: bot + h / 2, z: k.z + nz * s * (k.len + t / 2), ry }));
  }
  P.push(part(new THREE.BoxGeometry(2 * k.len, 0.3, 2 * k.half), DARK, { x: k.x, y: bot, z: k.z, ry }));
  return P;
}

/** An air bell: an upturned box over the spot, the helmet's height up, with the air's surface inside. */
function bellParts(b) {
  const P = [], w = (b.r ?? DIVE.bell.r) * 1.6, y0 = b.y + 1.35, y1 = b.y + 2.5, t = 0.08, h = y1 - y0;
  for (const s of [-1, 1]) {
    P.push(part(new THREE.BoxGeometry(2 * w, h, t), '#a3532f', { x: b.x, y: y0 + h / 2, z: b.z + s * w }));
    P.push(part(new THREE.BoxGeometry(t, h, 2 * w), '#a3532f', { x: b.x + s * w, y: y0 + h / 2, z: b.z }));
  }
  P.push(part(new THREE.BoxGeometry(2 * w + t, 0.16, 2 * w + t), '#c0663c', { x: b.x, y: y1 + 0.08, z: b.z }));
  // (a ring of iron round its lip, so it reads from afar)
  P.push(part(new THREE.BoxGeometry(2 * w + 0.2, 0.12, 2 * w + 0.2), '#3c434c', { x: b.x, y: y0 + 0.06, z: b.z }));
  return P;
}

/** Overhead: your ship's hull above the line, and the anchor on the sand with its line up to her. */
function shipParts(L) {
  // (off to one side of where you arrive, so its line is never between the camera and you)
  const S = L.spawn, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), ax = S.x + fz * 1.6 - fx * 0.4, az = S.z - fx * 1.6 - fz * 0.4, ay = L.groundAt(ax, az);
  const P = [], top = -0.3, ry = S.yaw + Math.PI / 2;
  P.push(part(new THREE.BoxGeometry(11, 1.6, 3.4), '#3b2a1e', { x: ax, y: top - 0.6, z: az, ry }));
  P.push(part(new THREE.BoxGeometry(10, 0.5, 0.4), '#2b1d14', { x: ax, y: top - 1.6, z: az, ry }));
  P.push(part(new THREE.CylinderGeometry(0.05, 0.05, top - 1.4 - ay, 6), '#d8c79a', { x: ax, y: (top - 1.4 + ay) / 2, z: az }));
  // the anchor: a shank, a stock and two flukes
  P.push(part(new THREE.BoxGeometry(0.16, 1.3, 0.16), '#3c434c', { x: ax, y: ay + 0.65, z: az }));
  P.push(part(new THREE.BoxGeometry(0.9, 0.12, 0.12), '#3c434c', { x: ax, y: ay + 1.2, z: az, ry }));
  P.push(part(new THREE.BoxGeometry(1.2, 0.16, 0.2), '#3c434c', { x: ax, y: ay + 0.1, z: az, ry: ry + Math.PI / 2 }));
  return P;
}

/** Build a dive level: the test tank, or `I.site` (a site from dive-rules.js or madeSite) laid out and drawn plainly. */
export function buildDiveLevel(I) {
  const L = I?.site ? layoutSite(I.site) : layoutTank();
  if (!L.validation?.ok) throw new Error(`The site won't lay out: ${L.noRoom || L.validation?.errors.slice(0, 2).join('; ')}`);
  const group = new THREE.Group();
  group.name = `dive:${L.site.id}`;
  const own = [];
  const keep = (g) => { own.push(g); return g; };

  // the sand and its grid
  const sandMat = toonMaterial({ color: SAND, gradientMap: toonGradient() }, { rim: false });
  const floor = new THREE.Mesh(keep(floorGeometry(L)), sandMat);
  floor.name = 'dive:floor';
  floor.receiveShadow = true;
  const gridMat = new THREE.LineBasicMaterial({ color: GRID });
  const grid = new THREE.LineSegments(keep(gridGeometry(L)), gridMat);
  group.add(floor, grid);

  // everything solid, crack walls, bells and the ship; what crumbles on its own, so it can shake and drop
  const byId = Object.fromEntries(L.pieces.map((p) => [p.id, p])), crumbly = {}, parts = [];
  for (const c of L.colliders) {
    const piece = byId[c.piece] || (c.crumble && byId[c.crumble]), list = colliderParts(c, lookOf(c, piece));
    if (c.crumble) (crumbly[c.crumble] ||= []).push(...list); else parts.push(...list);
  }
  for (const k of L.cracks) parts.push(...crackParts(L, k));
  for (const b of L.bells) parts.push(...bellParts(b));
  parts.push(...shipParts(L));
  const solid = keep(merge(parts));
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(solid, propMaterial);
  mesh.name = 'dive:solid';
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh, new THREE.Mesh(solid, thinOutline));
  const crumbles = Object.entries(crumbly).map(([id, list]) => {
    const g = keep(merge(list));
    for (const q of list) q.dispose();
    const m = new THREE.Group();
    m.add(new THREE.Mesh(g, propMaterial), new THREE.Mesh(g, thinOutline));
    group.add(m);
    return { id, m };
  });

  // the air in each bell: a pale sheet where the water stops
  const airMat = new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false });
  for (const b of L.bells) {
    const w = (b.r ?? DIVE.bell.r) * 1.6, s = new THREE.Mesh(keep(new THREE.PlaneGeometry(2 * w - 0.1, 2 * w - 0.1).rotateX(-Math.PI / 2)), airMat);
    s.position.set(b.x, b.y + 1.5, b.z);
    group.add(s);
  }

  // the sea's top from below
  const surfMat = new THREE.MeshBasicMaterial({ color: '#a8e2f0', side: THREE.DoubleSide });
  const surface = new THREE.Mesh(keep(new THREE.PlaneGeometry(400, 400).rotateX(Math.PI / 2)), surfMat);
  surface.position.y = 0;
  group.add(surface);

  // bubbles: every column's always rising, and a gush when one throws you
  const vents = L.vents, per = 28, bubbleGeo = keep(new THREE.SphereGeometry(0.09, 6, 4));
  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.8 });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, Math.max(1, vents.length * per));
  bubbles.frustumCulled = false;
  group.add(bubbles);
  // currents: streaks along the flow
  const streakN = 26, streakGeo = keep(new THREE.BoxGeometry(0.05, 0.05, 1));
  const currents = L.gusts.map((gu) => {
    const mat = new THREE.MeshBasicMaterial({ color: '#d7f3ff', transparent: true, opacity: 0, depthWrite: false });
    const im = new THREE.InstancedMesh(streakGeo, mat, streakN);
    im.frustumCulled = false;
    group.add(im);
    const seeds = Array.from({ length: streakN }, (_, i) => [((i * 0.618) % 1), ((i * 0.377) % 1) * 2 - 1, ((i * 0.733) % 1)]);
    return { g: gu, mat, im, seeds, t: 0 };
  });

  // the water: the fog, its colour by how deep you look from, and darker at night
  const fog = new THREE.Fog(SHALLOW.clone(), FOG.near, FOG.far), background = SHALLOW.clone();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), e = new THREE.Euler();
  const tint = (eyeY, night) => {
    fog.color.copy(SHALLOW).lerp(DEEP, clamp(-eyeY / 30, 0, 1)).lerp(NIGHT, clamp(night, 0, 1) * 0.85);
    background.copy(fog.color);
    surfMat.color.set('#a8e2f0').lerp(NIGHT, clamp(night, 0, 1) * 0.8);
  };

  return {
    group,
    dive: { fog, background },
    site: L.site,
    tier: L.tier,
    depth: L.depth,
    hose: L.hose,
    line: L.line,
    bells: L.bells,
    cracks: L.cracks,
    colliders: L.colliders,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: -Infinity,
    ceiling: -0.5,
    // (the hose holds you first, dive-air.js; this only keeps the strongest gear's reach)
    bounds: { r: DIVE.gear[DIVE.gear.length - 1].reach + 1 },
    shoal: { x: 0, z: 0, r: 1, fade: 1 },
    spawn: L.spawn,
    exit: { ...L.exit, prompt: DIVE_TEXT.goUp },
    checkpoints: [],
    coins: L.coins,
    // (the site's chest and the one off the way are gold here: the record of a site's chest is 23.6's)
    caches: [{ id: 'treasure', x: L.chest.x, y: L.chest.y, z: L.chest.z, value: 120 }, ...L.chests.map((c, i) => ({ id: 'side' + i, x: c.x, y: c.y, z: c.z, value: 60 }))],
    chests: [],
    summit: { x: L.chest.x, y: L.chest.y, z: L.chest.z },
    chest: L.chest,
    vault: L.vault,
    ladders: L.ladders,
    vents: L.vents,
    gusts: L.gusts,
    crumbles: L.crumbles,
    route: L.route,
    pieces: L.pieces,
    T: L.T,
    update(dt, t, ctx) {
      tint(ctx.eye?.y ?? L.line.y, ctx.night || 0);
      // what crumbles: shakes, then drops away, then is back
      const H = ctx.hazards;
      for (const c of crumbles) {
        const st = H?.byId[c.id];
        c.m.visible = st?.state !== 'fallen';
        c.m.position.x = st?.state === 'shaking' ? Math.sin(t * 60) * 0.04 : 0;
      }
      // bubble columns: a steady rise, faster and wider for a moment after a throw
      let n = 0;
      vents.forEach((v, i) => {
        const hv = H?.vents[i], gush = hv && hv.fired >= 0 ? clamp(1 - (H.clock - hv.fired) / 1.2, 0, 1) : 0, top = v.lift + 1.5;
        for (let k = 0; k < per; k++) {
          const f = ((t * (0.35 + gush * 0.8) + k / per) % 1), a = k * 2.4 + t * 1.5, r = (0.12 + 0.25 * ((k * 0.37) % 1)) * (1 + gush) * Math.min(1, f * 4);
          pv.set(v.x + Math.cos(a) * r, v.y + f * top, v.z + Math.sin(a) * r);
          sv.setScalar(0.6 + f * 0.9 + gush * 0.5);
          m4.compose(pv, q.identity(), sv);
          bubbles.setMatrixAt(n++, m4);
        }
      });
      bubbles.count = n;
      bubbles.instanceMatrix.needsUpdate = true;
      // currents: invisible while calm, a few slow streaks as one stirs, a rush as it blows
      for (const C of currents) {
        const hg = H?.gusts.find((x) => x.id === C.g.id) || C.g, g = C.g, state = hg.state;
        const k = state === 'blow' ? 0.35 + 0.65 * hg.k : state === 'warn' ? 0.25 * (hg.stir || 0) : 0;
        C.mat.opacity = k * 0.75;
        C.im.visible = k > 0.01;
        if (!C.im.visible) continue;
        C.t += dt * (state === 'blow' ? 1.6 + 2.4 * hg.k : 0.4);
        e.set(0, Math.atan2(g.dx, g.dz), 0);
        q.setFromEuler(e);
        C.seeds.forEach(([s0, u, h], i) => {
          const f = (s0 + C.t / (2 * g.along)) % 1, s = (f * 2 - 1) * g.along;
          pv.set(g.x + g.dx * s + g.dz * u * g.across, g.y - 0.3 + h * g.up, g.z + g.dz * s - g.dx * u * g.across);
          sv.set(1, 1, 0.6 + 1.4 * k);
          m4.compose(pv, q, sv);
          C.im.setMatrixAt(i, m4);
        });
        C.im.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
      for (const m of [sandMat, gridMat, airMat, surfMat, bubbleMat, ...currents.map((C) => C.mat)]) m.dispose();
      bubbles.dispose();
      for (const C of currents) C.im.dispose();
    },
  };
}

// ------------------------------------------------------------- the diver's gear
const BREATH = 18; // bubbles from the helmet at once

/**
 * The diver's gear, put on over the explorer: a brass helmet on the head, the
 * hose from it up to the ship over the anchor line (slack, or taut at its
 * reach), and the breath's bubbles, which stop when the air does. update(at,
 * { line, reach, taut, out }, t, dt) each frame.
 */
export function diveGear(explorer, scene) {
  const own = [];
  const keep = (g) => { own.push(g); return g; };
  const brass = toonMaterial({ color: '#c9973e', gradientMap: toonGradient() });
  const glass = new THREE.MeshBasicMaterial({ color: '#173040' });
  const helmet = new THREE.Group();
  helmet.add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.32, 16, 12)), brass), new THREE.Mesh(keep(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 14)), brass));
  helmet.children[1].position.y = -0.3;
  const plate = new THREE.Mesh(keep(new THREE.CircleGeometry(0.15, 14)), glass);
  plate.position.set(0, 0.02, 0.31);
  helmet.add(plate);
  helmet.position.set(0, 0.16, 0.02);
  explorer.head?.add(helmet);
  // (the head, its hair and its hat are inside the helmet: hidden until you come up)
  const face = explorer.faceMesh?.parent;
  if (face) face.visible = false;
  // the hose: short pieces from the helmet up to the ship, in a curve that straightens as it goes taut
  const N = 24, hoseMat = toonMaterial({ color: '#2f2a26', gradientMap: toonGradient() });
  const hose = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.045, 0.045, 1, 6).translate(0, 0.5, 0)), hoseMat, N);
  hose.frustumCulled = false;
  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.85 });
  const breath = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.06, 6, 4)), bubbleMat, BREATH);
  breath.frustumCulled = false;
  scene.add(hose, breath);
  const pts = Array.from({ length: N + 1 }, () => new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), head = new THREE.Vector3();
  const puffs = Array.from({ length: BREATH }, () => ({ x: 0, y: -999, z: 0, age: 9 }));
  let next = 0, slack = 0;
  return {
    helmet,
    update(at, { line, reach, taut, out, depth }, t, dt) {
      head.set(at.x, at.y + 1.6, at.z);
      // the curve: from the helmet back to the line and up it to the ship, sagging while slack
      const r = Math.hypot(at.x - line.x, at.z - line.z), want = taut ? 0 : clamp(1 - r / reach, 0, 1);
      slack += (want - slack) * Math.min(1, dt * 4);
      const top = new THREE.Vector3(line.x, -1.2, line.z), mid = new THREE.Vector3((head.x + line.x) / 2, Math.max(head.y, -depth + 0.4 + slack * 2), (head.z + line.z) / 2);
      mid.y = Math.max(-depth + 0.3, mid.y - slack * Math.min(6, r * 0.4));
      for (let i = 0; i <= N; i++) {
        const s = i / N, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
        pts[i].set(head.x * a + mid.x * b + top.x * c, head.y * a + mid.y * b + top.y * c, head.z * a + mid.z * b + top.z * c);
      }
      for (let i = 0; i < N; i++) {
        d.subVectors(pts[i + 1], pts[i]);
        const len = d.length() || 1e-3;
        q.setFromUnitVectors(up, d.divideScalar(len));
        sv.set(1, len, 1);
        m4.compose(pts[i], q, sv);
        hose.setMatrixAt(i, m4);
      }
      hose.instanceMatrix.needsUpdate = true;
      // a breath of bubbles every second or so, rising and wobbling; none once the air is gone
      if (!out && (next -= dt) <= 0) {
        next = 1.1;
        for (let k = 0; k < 4; k++) { const p = puffs.find((b) => b.age > 3) || puffs[0]; Object.assign(p, { x: head.x + (k - 1.5) * 0.05, y: head.y + 0.2 + k * 0.08, z: head.z, age: k * 0.05 }); }
      }
      puffs.forEach((p, i) => {
        p.age += dt; p.y += dt * (0.9 + i % 3 * 0.15);
        const gone = p.age > 3 || p.y > -0.1;
        m4.compose(d.set(p.x + Math.sin(t * 5 + i) * 0.05, gone ? -999 : p.y, p.z), q.identity(), sv.setScalar(1 + p.age * 0.3));
        breath.setMatrixAt(i, m4);
      });
      breath.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      helmet.removeFromParent();
      if (face) face.visible = true;
      hose.removeFromParent(); breath.removeFromParent();
      hose.dispose(); breath.dispose();
      for (const g of own) g.dispose();
      for (const m of [brass, glass, hoseMat, bubbleMat]) m.dispose();
    },
  };
}
