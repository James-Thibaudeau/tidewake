// The Yeti's island as a walkable level (Phase 20.2): the tail's beach with
// the whaler's wreck on its side in the shallows, the climb up the fan of
// snow, the ledges, the ladder, the ice and the rim, and the plateau where he
// sits tangled in the ropes. yeti-layout.js says where everything is (and is
// checked in Node); this file puts it together, with the ground and the rock
// in the cold kit (cold-art.js, cold-life.js), him (yeti-art.js), the stakes and
// ropes (yeti-ropes.js) and what he throws (yeti-snow.js). The sounds are still
// to come (20.4).
//
// It is not a landmark: the island is an ordinary cold one that ashore.js
// picks this level for by name (config.js, SECRET_ISLANDS.yeti). The fight is
// YetiFight (yeti-rules.js), run by ashore.js through `fight` before the
// controller each frame. Follows the level contract in shapes.js, plus
// `ladders` (ladders.js), `gusts` (hazards.js), `flower` (flower-play.js) and
//   fight   { F (the YetiFight), update(dt, ctl, input) → the input to give the
//           controller, prompt(ctl) → { prompt, action } or null, set(opts) (debug.js:
//           { knots: n } untied, `freed`, `angry`), pose (the explorer's: kneel, splat,
//           dazed, bonk; explorer-yeti.js), bonk() (the snowball on your head) }
//   art     { him, ropes, snow, act } (act: his pose held as given, for the gallery)
//   update(dt, t, { pos, night, hazards })   him, the ropes, the snowballs, the pennant and the snow
import * as THREE from 'three';
import { merge, part, jitter, propMaterial, thinOutline } from '../props.js';
import { toonMaterial, toonGradient } from '../toon.js';
import { noise2, TAU, dampAngle } from '../util.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { snowBlockParts, frostLedgeParts } from './cold-art.js';
import { buildColdLife } from './cold-life.js';
import { buildYetiLayout, CLIMB } from './yeti-layout.js';
import { YetiFight } from './yeti-rules.js';
import { buildYeti } from './yeti-art.js';
import { buildRopes, stakeParts } from './yeti-ropes.js';
import { buildSnow } from './yeti-snow.js';

const COL = {
  snow: '#f4f8ff', snow2: '#e6edf7', shade: '#cfdcec', rock: '#6f7b8a', rockDark: '#4f5b6b', rockTop: '#8d97a3',
  ice: '#c4e9f6', shingle: '#cfd2d2', wet: '#a7afb4', bed: '#8a9aa6',
  hull: '#5a4330', hull2: '#3f2f22', deck: '#9a7a52', mast: '#7a5a3a', rope: '#a8875a', net: '#7d6a4c', crate: '#b98a52', bell: '#b08a3a',
  stake: '#6e4a2b',
};
const SHADE = new THREE.Color(COL.shade), SNOW2 = new THREE.Color(COL.snow2), ROCK = new THREE.Color(COL.rock);

// ------------------------------------------------------------------ ground
/** The ground you walk on (yeti-layout.js, groundAt), as a mesh: snow, rock on the cliffs, ice, the beach. */
function groundMesh(L, quality) {
  const S = quality === 'low' ? 0.8 : 0.5, x0 = -48, z0 = -48, nx = Math.round(96 / S) + 1, nz = Math.round(150 / S) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), hs = new Float32Array(nx * nz), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = Math.max(CLIMB.bed - 1, L.groundAt(x0 + i * S, z0 + j * S));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * S, z = z0 + j * S, h = hs[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const hx = hs[j * nx + Math.min(nx - 1, i + 1)] - hs[j * nx + Math.max(0, i - 1)], hz = hs[Math.min(nz - 1, j + 1) * nx + i] - hs[Math.max(0, j - 1) * nx + i];
    const slope = Math.hypot(hx, hz) / (2 * S), tag = L.groundTag(x, z), n = noise2(x * 0.11, z * 0.11, 5);
    if (h < -0.4) c.set(COL.bed);
    else if (tag === 'sand') c.set(h < 0.3 ? COL.wet : COL.shingle).lerp(SNOW2, h > 0.9 && n < -0.2 ? 0.7 : 0);
    else if (tag === 'ice') c.set(COL.ice).lerp(SNOW2, n > 0.25 ? 0.5 : 0);
    else {
      c.set(COL.snow).lerp(SNOW2, n > 0.2 ? 0.8 : 0);
      // the cliffs: rock showing through where it is too steep for snow to lie, blue in the shade where it banks
      if (slope > 0.25) c.lerp(SHADE, Math.min(1, (slope - 0.25) * 2.4));
      if (slope > 1.2) c.lerp(ROCK, Math.min(1, (slope - 1.2) * 0.8));
    }
    const v = 1 + noise2(x * 0.4, z * 0.4, 9) * 0.02;
    col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
    if (hs[a] < CLIMB.bed + 0.5 && hs[b] < CLIMB.bed + 0.5 && hs[cc] < CLIMB.bed + 0.5 && hs[d] < CLIMB.bed + 0.5) continue;
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'yeti:ground';
  mesh.receiveShadow = true;
  return { mesh, own: [g, mat] };
}

// ------------------------------------------------------------------- still things
/** The ledges, the rest, the rock the ladder is on and the banks along the path, in the cold kit. */
function rockParts(L) {
  const P = [];
  for (const p of L.ledges) {
    // (a ledge round the island has its local z out from the cliff; the kit's goes in)
    if (p.kind === 'ledge' && p.rot) P.push(...frostLedgeParts({ ...p, rot: p.rot + Math.PI }));
    else P.push(...snowBlockParts({ ...p, base: p.bottom }));
  }
  P.push(...snowBlockParts({ ...L.face, base: L.face.bottom }));
  for (const [x0, z0, x1, z1, top] of L.banks) {
    const w = x1 - x0, d = z1 - z0, h = top - CLIMB.shelfB + 1;
    P.push(part(jitter(new THREE.BoxGeometry(w + 0.1, h, d + 0.02, 2, 1, 2), 0.05, Math.round(x0 * 7 + z0 * 3)), COL.snow, { x: (x0 + x1) / 2, y: top - h / 2, z: (z0 + z1) / 2, c2: COL.shade, split: 0.4 }));
  }
  return P;
}

/** The whaler's wreck on its side in the shallows, its mast down on the sand; and what came loose on the way up. Plain for now. */
function wreckParts(L) {
  const W = L.wreck, P = [], s = Math.sin(W.rot), c = Math.cos(W.rot);
  const at = (u, y, v, geo, colour, t = {}) => P.push(part(geo, colour, { ...t, x: W.x + u * c + v * s, y: W.y + y, z: W.z - u * s + v * c, ry: W.rot + (t.ry || 0) }));
  // the hull on its side: its bottom towards the sea, its deck towards the island
  at(0, 1.1, 0.4, new THREE.BoxGeometry(W.len, W.h, W.beam * 0.7), COL.hull, { c2: COL.hull2, split: 0.5, rx: 0.25 });
  at(0, 1.2, -1.2, new THREE.BoxGeometry(W.len * 0.96, W.h * 0.85, 0.12), COL.deck, { rx: 0.25 });
  at(W.len / 2 + 0.6, 1.1, 0.3, new THREE.ConeGeometry(1.2, 1.8, 4), COL.hull2, { rz: -Math.PI / 2, rx: 0.25 });
  for (let k = -2; k <= 2; k++) at(k * 2.4, 2.1, 0.6, new THREE.BoxGeometry(0.18, 1.4, 0.18), COL.hull2, { rx: 0.8 });
  // the mast down across the sand, rope trailing from it
  at(-1, 0.3, -4.2, new THREE.CylinderGeometry(0.16, 0.2, 9, 7), COL.mast, { rz: Math.PI / 2, ry: 0.35 });
  at(2.5, 0.12, -3.2, new THREE.TorusGeometry(0.55, 0.07, 5, 12), COL.rope, { rx: Math.PI / 2 });
  // what came loose: a torn net over a rock on the fan, a crate on the shelf, the whaler's bell by the ladder's head
  const { net, crate, bell } = L.loose;
  P.push(part(jitter(new THREE.IcosahedronGeometry(1, 0), 0.12, 31), COL.rock, { x: net.x, y: net.y + 0.35, z: net.z, sx: net.r, sy: net.h * 0.75, sz: net.r, c2: COL.rockDark, split: 0.5 }));
  P.push(part(new THREE.SphereGeometry(net.r * 1.08, 8, 5, 0, TAU, 0, Math.PI / 2.4), COL.net, { x: net.x, y: net.y + 0.35, z: net.z, sy: net.h * 0.8, ry: 0.7 }));
  P.push(part(new THREE.BoxGeometry(crate.s, crate.s, crate.s), COL.crate, { x: crate.x, y: crate.y + crate.s / 2, z: crate.z, ry: crate.rot, c2: COL.hull2, split: 0.2 }));
  P.push(part(new THREE.CylinderGeometry(0.2, 0.45, 0.7, 10, 1, true), COL.bell, { x: bell.x, y: bell.y + 0.42, z: bell.z, rz: Math.PI / 2 - 0.2, ry: bell.rot }));
  P.push(...rowboatStakeParts(L.rowboat));
  return P;
}

/** The plateau's fixed things: the stakes (yeti-ropes.js), the three rocks, the lantern's post. */
function plateauParts(T) {
  const P = stakeParts(T);
  T.rocks.forEach((r, i) => P.push(part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.1, 40 + i), COL.rock, { x: r.x, y: T.c.y + r.h / 2 - 0.1, z: r.z, sx: r.r, sy: r.h / 2 + 0.1, sz: r.r, c2: COL.rockDark, split: 0.4 })));
  for (const r of T.rocks) P.push(part(new THREE.SphereGeometry(r.r * 0.8, 8, 4, 0, TAU, 0, Math.PI / 2), COL.snow, { x: r.x, y: T.c.y + r.h - 0.25, z: r.z, sy: 0.35 }));
  const p = T.lantern.post;
  P.push(part(new THREE.CylinderGeometry(0.09, 0.12, p.h, 6), COL.stake, { x: p.x, y: T.c.y + p.h / 2 - 0.1, z: p.z }));
  return P;
}

// ------------------------------------------------------------------- level
/** Build the walkable island of the Yeti for island I. opts: { quality }. */
export function buildYetiLevel(I, opts = {}) {
  const L = buildYetiLayout(), T = L.yeti, y0 = T.c.y;
  const group = new THREE.Group();
  group.name = `ashore:${I?.name || 'yeti'}`;
  const own = [];
  const ground = groundMesh(L, opts.quality);
  group.add(ground.mesh);
  own.push(...ground.own);
  const solid = (parts, name) => {
    const geo = merge(parts);
    for (const g of parts) g.dispose();
    own.push(geo);
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh, new THREE.Mesh(geo, thinOutline));
  };
  solid(rockParts(L), 'yeti:rock');
  solid(wreckParts(L), 'yeti:wreck');
  solid(plateauParts(T), 'yeti:plateau');

  // him, the ropes from his shoulders to the knots, and what he throws
  const him = buildYeti(), ropes = buildRopes(T, L.groundAt), snow = buildSnow(T, L.groundAt);
  him.group.position.set(T.c.x, y0, T.c.z);
  him.group.rotation.y = T.turn + Math.PI;
  group.add(him.group, ropes.group, snow.group);

  // the pennant by the gust, the wind's streaks and the snow in the air (cold-life.js)
  const life = buildColdLife({ T: { Rt: 3, Sm: 0.7, groundAt: L.groundAt, summit: { x: T.c.x, y: y0, z: T.c.z } }, pieces: L.pieces, gusts: L.gusts, ponds: [], frozen: false, cairn: null }, opts.quality);
  group.add(life.group);

  const level = {
    group,
    colliders: L.colliders,
    movers: L.movers,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: L.waterY,
    bounds: L.bounds,
    shoal: L.shoal,
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat,
    // (the plateau's lantern has its post to one side, drawn here: ashore.js lights the lamp on it)
    checkpoints: L.checkpoints.map((c) => (c.id === 'y-lantern' ? { ...c, post: false, lamp: { x: T.lantern.post.x - c.x, y: T.lantern.post.h - 0.1, z: T.lantern.post.z - c.z } } : c)),
    coins: L.coins, caches: L.caches, chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    flower: L.flower,
    ladders: L.ladders,
    gusts: L.gusts,
    yeti: T,
  };
  const F = new YetiFight(level, { seed: 1 + ((I?.seed || 0) % 97) });
  const pose = { kneel: null, splat: null, dazed: null, bonk: null };
  level.art = { him, ropes, snow, act: null };
  level.fight = {
    F, pose,
    /** One frame of the fight, before the controller: what to give it (kneeling at a knot holds you still). */
    update(dt, ctl, input) {
      const ev = F.update(dt, ctl, input);
      // what the explorer is doing, for explorer-yeti.js
      pose.kneel = F.kneel != null ? F.knots[F.kneel].done / F.Y.untie : null;
      pose.splat = ev.hit ? 0 : pose.splat != null && pose.splat < 2 ? pose.splat + dt : null;
      pose.dazed = F.state === 'out' ? F.Y.out - F.outT : null;
      pose.bonk = pose.bonk != null && pose.bonk < 2 ? pose.bonk + dt : null;
      return ev.input;
    },
    /** The snowball he drops on your head once he's free (20.5's freeing; no mitten). */
    bonk() { pose.bonk = 0; },
    /** By a knot you could untie (no holding the button: press once). */
    prompt(ctl) { return F.kneel == null && F.nearKnot(ctl) >= 0 ? { prompt: 'Untie', action: () => {} } : null; },
    /** debug.js: knots already untied, him free, or him angry from the start. */
    set({ knots = 0, freed = false, angry = false } = {}) {
      F.reset(false);
      F.knots.forEach((k, i) => { k.untied = freed || i < knots; k.done = k.untied ? F.Y.untie : 0; });
      F.ropes();
      if (freed) F.state = 'freed';
      else if (angry) { F.state = 'fight'; F.next = F.time + F.Y.fight.first; }
      ropes.update(0, 0, F.knots, 0, true);
      freedT = freed ? 10 : -1;
    },
  };
  // him, from the fight: sitting in the net and sulking; scooping and throwing; patting the great snowball together and
  // shoving it; roaring when you're out; on his feet once he's free, the net slid off, waving now and then
  let since = 9, last = 'throw', freedT = -1, yaw = him.group.rotation.y;
  const act = { pose: 'sit', k: 0, mood: 0, ball: false, net: 0 };
  const himNow = (dt, t) => {
    const ev = F.ev, w = F.wind;
    if (ev.threw) { since = 0; last = 'throw'; }
    if (ev.rolled) { since = 0; last = 'roll'; }
    since += dt;
    if (F.state === 'freed') freedT = freedT < 0 ? 0 : freedT + dt; else freedT = -1;
    act.ball = false; act.mood = F.state === 'fight' ? -0.8 : 0;
    act.net = freedT < 0 ? 0 : Math.min(1, freedT / 0.9);
    if (freedT >= 0) { act.pose = freedT > 1.2 && (freedT % 7) < 2.6 ? 'wave' : 'stand'; act.k = 0; act.mood = 1; }
    else if (F.state === 'out') { const o = F.Y.out - F.outT; act.pose = o < 1.8 ? 'roar' : 'sit'; act.k = o / 1.8; act.mood = o < 1.8 ? -1 : 0.4; }
    else if (w && w.kind === 'roller') { act.pose = 'roll'; act.k = (1 - w.t / w.T) * 0.8; }
    else if (w) {
      const k = 1 - w.t / w.T;
      if (k < 0.45) { act.pose = 'scoop'; act.k = k / 0.45; act.ball = k > 0.3; } else { act.pose = 'throw'; act.k = ((k - 0.45) / 0.55) * 0.7; act.ball = true; }
    } else if (since < 0.4) { act.pose = last; act.k = last === 'roll' ? 0.8 + (since / 0.4) * 0.2 : 0.7 + (since / 0.4) * 0.3; act.ball = last === 'throw' && since < 0.05; }
    else { act.pose = 'sit'; act.k = 0; }
    return act;
  };
  level.update = (dt, t, { pos = null, night = 0, hazards = null } = {}) => {
    life.update(dt, t, hazards, { pos, night });
    // him, turned to face you (or held as the gallery gives him)
    const A = level.art.act || himNow(dt, t);
    if (pos && !level.art.act) yaw = dampAngle(yaw, Math.atan2(pos.x - T.c.x, pos.z - T.c.z), F.wind ? 9 : 4, dt);
    him.group.rotation.y = yaw;
    him.update(dt, t, A);
    // the ropes shiver when he tugs on them, and whip back when untied
    const tug = A.pose === 'sit' ? Math.max(0, Math.sin(t * 1.7)) ** 6 : A.pose === 'throw' || A.pose === 'roar' ? 0.6 : 0.2;
    ropes.update(dt, t, F.knots, F.state === 'freed' ? 0 : tug);
    snow.update(dt, t, F, { hand: him.hand, pos });
  };
  /** The gallery: turn him to face (x, z). */
  level.art.face = (x, z) => { yaw = Math.atan2(x - T.c.x, z - T.c.z); him.group.rotation.y = yaw; };
  level.dispose = () => {
    group.removeFromParent();
    for (const o of own) o.dispose();
    him.dispose(); ropes.dispose(); snow.dispose();
    life.dispose();
  };
  return level;
}
