// The Yeti's island as a walkable level (Phase 20.2): the tail's beach with
// the whaler's wreck on its side in the shallows, the climb up the fan of
// snow, the ledges, the ladder, the ice and the rim, and the plateau where he
// sits tangled in the ropes. yeti-layout.js says where everything is (and is
// checked in Node); this file puts it together, with the ground and the rock
// in the cold kit (cold-art.js, cold-life.js) and plain shapes for him, the
// ropes and the snowballs: the Yeti's own look, the net, the poses and the
// sounds are still to come (20.3, 20.4).
//
// It is not a landmark: the island is an ordinary cold one that ashore.js
// picks this level for by name (config.js, SECRET_ISLANDS.yeti). The fight is
// YetiFight (yeti-rules.js), run by ashore.js through `fight` before the
// controller each frame. Follows the level contract in shapes.js, plus
// `ladders` (ladders.js), `gusts` (hazards.js), `flower` (flower-play.js) and
//   fight   { F (the YetiFight), update(dt, ctl, input) → the input to give the
//           controller, prompt(ctl) → { prompt, action } or null, set(opts) (debug.js:
//           { knots: n } untied, `freed`, `angry`) }
//   update(dt, t, { pos, night, hazards })   him, the ropes, the snowballs, the pennant and the snow
import * as THREE from 'three';
import { merge, part, jitter, propMaterial, thinOutline } from '../props.js';
import { toonMaterial, toonGradient } from '../toon.js';
import { noise2, TAU } from '../util.js';
import { YETI } from '../config.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { snowBlockParts, frostLedgeParts } from './cold-art.js';
import { buildColdLife } from './cold-life.js';
import { buildYetiLayout, CLIMB } from './yeti-layout.js';
import { YetiFight } from './yeti-rules.js';

const COL = {
  snow: '#f4f8ff', snow2: '#e6edf7', shade: '#cfdcec', rock: '#6f7b8a', rockDark: '#4f5b6b', rockTop: '#8d97a3',
  ice: '#c4e9f6', shingle: '#cfd2d2', wet: '#a7afb4', bed: '#8a9aa6',
  hull: '#5a4330', hull2: '#3f2f22', deck: '#9a7a52', mast: '#7a5a3a', rope: '#a8875a', net: '#7d6a4c', crate: '#b98a52', bell: '#b08a3a',
  fur: '#f2f4f8', face: '#8fa3b8', stake: '#6e4a2b', knot: '#c9a46a', ball: '#ffffff', shadow: '#2a3446',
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

/** The plateau's fixed things: the stakes and their knots, the three rocks, the lantern's post. */
function plateauParts(T) {
  const P = [];
  for (const s of T.stakes) P.push(part(new THREE.CylinderGeometry(s.r, s.r * 1.3, s.h + 0.2, 6), COL.stake, { x: s.x, y: T.c.y + s.h / 2 - 0.1, z: s.z }));
  T.rocks.forEach((r, i) => P.push(part(jitter(new THREE.IcosahedronGeometry(1, 1), 0.1, 40 + i), COL.rock, { x: r.x, y: T.c.y + r.h / 2 - 0.1, z: r.z, sx: r.r, sy: r.h / 2 + 0.1, sz: r.r, c2: COL.rockDark, split: 0.4 })));
  for (const r of T.rocks) P.push(part(new THREE.SphereGeometry(r.r * 0.8, 8, 4, 0, TAU, 0, Math.PI / 2), COL.snow, { x: r.x, y: T.c.y + r.h - 0.25, z: r.z, sy: 0.35 }));
  const p = T.lantern.post;
  P.push(part(new THREE.CylinderGeometry(0.09, 0.12, p.h, 6), COL.stake, { x: p.x, y: T.c.y + p.h / 2 - 0.1, z: p.z }));
  return P;
}

// ------------------------------------------------------------------- him, the ropes, the snowballs (plain)
/** Him in plain shapes: a body, a head, an arm that lifts as he winds up. Returns { group, arm, body }. */
function plainYeti(T) {
  const mat = toonMaterial({ color: COL.fur, gradientMap: toonGradient() }), face = toonMaterial({ color: COL.face, gradientMap: toonGradient() });
  const group = new THREE.Group(), body = new THREE.Group();
  group.name = 'yeti:him';
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), mat);
  torso.scale.set(T.yeti.r, T.yeti.h * 0.5, T.yeti.r * 0.9);
  torso.position.y = T.yeti.h * 0.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mat);
  head.position.y = T.yeti.h + 0.2;
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), face);
  mask.position.set(0, T.yeti.h + 0.15, 0.32);
  mask.scale.z = 0.5;
  const arm = new THREE.Group();
  arm.position.set(T.yeti.r * 0.9, T.yeti.h * 0.75, 0);
  const limb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.42), mat);
  limb.position.y = -0.6;
  arm.add(limb);
  const other = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.42), mat);
  other.position.set(-T.yeti.r * 0.9, T.yeti.h * 0.4, 0.1);
  body.add(torso, head, mask, arm, other);
  for (const m of [torso, head, mask, limb, other]) m.castShadow = true;
  group.add(body);
  group.position.set(T.c.x, T.c.y, T.c.z);
  return { group, arm, body, own: [mat, face, torso.geometry, head.geometry, mask.geometry, limb.geometry, other.geometry] };
}

/** A thin cylinder from a to b, for a rope. */
function ropeMesh(mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5), mat);
  m.castShadow = true;
  return m;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function stretch(m, a, b) {
  _a.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const len = _a.length();
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.quaternion.setFromUnitVectors(_up, _a.divideScalar(len || 1));
  m.scale.set(1, len, 1);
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

  // him, and a rope from his shoulders to each knot (taut), or lying on the snow (slack)
  const him = plainYeti(T);
  group.add(him.group);
  own.push(...him.own);
  const ropeMat = toonMaterial({ color: COL.rope, gradientMap: toonGradient() }), knotMat = toonMaterial({ color: COL.knot, gradientMap: toonGradient() });
  own.push(ropeMat, knotMat);
  const ropes = T.ropes.map((r) => {
    const taut = ropeMesh(ropeMat), slack = ropeMesh(ropeMat), knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), knotMat);
    stretch(taut, r.from, r.to);
    stretch(slack, { x: T.c.x + (r.to.x - T.c.x) * 0.15, y: y0 + 0.05, z: T.c.z + (r.to.z - T.c.z) * 0.15 }, { x: r.to.x, y: y0 + 0.05, z: r.to.z });
    knot.position.set(r.to.x, r.to.y, r.to.z);
    group.add(taut, slack, knot);
    own.push(taut.geometry, slack.geometry, knot.geometry);
    return { taut, slack, knot };
  });

  // snowballs in the air, their shadow rings on the snow, splashes, and the great rolled ones
  const ballGeo = new THREE.SphereGeometry(0.22, 10, 8), ringGeo = new THREE.RingGeometry(0.82, 1, 24).rotateX(-Math.PI / 2), puffGeo = new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2);
  const ballMat = toonMaterial({ color: COL.ball, gradientMap: toonGradient() });
  const ringMat = new THREE.MeshBasicMaterial({ color: COL.shadow, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  own.push(ballGeo, ringGeo, puffGeo, ballMat, ringMat);
  const pool = (n, make) => Array.from({ length: n }, () => { const m = make(); m.visible = false; group.add(m); return m; });
  const balls = pool(8, () => new THREE.Mesh(ballGeo, ballMat)), rings = pool(8, () => new THREE.Mesh(ringGeo, ringMat));
  const rolls = pool(3, () => new THREE.Mesh(ballGeo, ballMat));
  const puffs = pool(8, () => { const mat = new THREE.MeshBasicMaterial({ color: COL.ball, transparent: true, opacity: 0, depthWrite: false }); own.push(mat); return new THREE.Mesh(puffGeo, mat); });
  const splashes = [];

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
  level.fight = {
    F,
    /** One frame of the fight, before the controller: what to give it (kneeling at a knot holds you still). */
    update(dt, ctl, input) { return F.update(dt, ctl, input).input; },
    /** By a knot you could untie (no holding the button: press once). */
    prompt(ctl) { return F.kneel == null && F.nearKnot(ctl) >= 0 ? { prompt: 'Untie', action: () => {} } : null; },
    /** debug.js: knots already untied, him free, or him angry from the start. */
    set({ knots = 0, freed = false, angry = false } = {}) {
      F.reset(false);
      F.knots.forEach((k, i) => { k.untied = freed || i < knots; k.done = k.untied ? F.Y.untie : 0; });
      F.ropes();
      if (freed) F.state = 'freed';
      else if (angry) { F.state = 'fight'; F.next = F.time + F.Y.fight.first; }
    },
  };
  level.update = (dt, t, { pos = null, night = 0, hazards = null } = {}) => {
    life.update(dt, t, hazards, { pos, night });
    // him: winding up lifts his arm; free, he stands up
    const w = F.wind, lift = w ? 1 - w.t / w.T : 0;
    him.arm.rotation.z = Math.PI * 0.9 * lift;
    him.body.scale.y += ((F.state === 'freed' ? 1.35 : 1) - him.body.scale.y) * Math.min(1, dt * 3);
    if (pos) him.group.rotation.y = Math.atan2(pos.x - T.c.x, pos.z - T.c.z);
    // the ropes, and how far along each knot is
    F.knots.forEach((k, i) => {
      const R = ropes[i];
      R.taut.visible = !k.untied; R.slack.visible = k.untied;
      R.knot.scale.setScalar(k.untied ? 0.5 : 1 - 0.5 * (k.done / F.Y.untie));
    });
    // snowballs: up from his hand and down on a lob to where they land, their shadow growing beneath
    F.balls.forEach((b, i) => {
      if (i >= balls.length) return;
      const k = 1 - b.t / b.T, hx = T.c.x, hz = T.c.z, hy = y0 + T.yeti.h + 0.6, top = (b.high ? 7 : 4.5) * 4 * k * (1 - k);
      balls[i].position.set(hx + (b.x - hx) * k, hy + (b.y - hy) * k + top, hz + (b.z - hz) * k);
      balls[i].visible = true;
      rings[i].position.set(b.x, b.y + 0.04, b.z);
      rings[i].scale.setScalar((YETI.splash / 2) * (0.35 + 0.65 * k));
      rings[i].visible = true;
    });
    for (let i = F.balls.length; i < balls.length; i++) balls[i].visible = rings[i].visible = false;
    F.rollers.forEach((r, i) => {
      if (i >= rolls.length) return;
      rolls[i].position.set(r.x, y0 + r.r, r.z);
      rolls[i].scale.setScalar(r.r / 0.22);
      rolls[i].visible = true;
    });
    for (let i = F.rollers.length; i < rolls.length; i++) rolls[i].visible = false;
    // a puff where each one lands
    for (const s of F.ev.splashes) splashes.push({ x: s.x, y: s.y, z: s.z, t: 0 });
    while (splashes.length > puffs.length) splashes.shift();
    puffs.forEach((p, i) => {
      const s = splashes[i];
      if (!s || s.t > 0.5) { p.visible = false; return; }
      s.t += dt;
      p.visible = true;
      p.position.set(s.x, s.y, s.z);
      p.scale.set(0.3 + s.t * 1.6, 0.2 + s.t * 0.6, 0.3 + s.t * 1.6);
      p.material.opacity = 0.85 * (1 - s.t / 0.5);
    });
    for (let i = splashes.length - 1; i >= 0; i--) if (splashes[i].t > 0.5) splashes.splice(i, 1);
  };
  level.dispose = () => {
    group.removeFromParent();
    for (const o of own) o.dispose();
    life.dispose();
  };
  return level;
}
