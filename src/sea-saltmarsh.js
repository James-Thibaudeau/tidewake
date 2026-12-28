// Saltmarsh Harbor's mountain and Saffron Reach's jetty as seen from the sea (docs/
// feature-plan.md, Phase 13): the two small things that are there before anything
// erupts.
//   buildSummitWisp     the wisp of "cloud" that always sits on the mountain's summit.
//                       It is an omen: a flat cap that never blows away, and a thread
//                       of something paler rising through it. Small on purpose
//   buildFishingJetty   what stands on and round Saffron Reach's pier (world.js draws
//                       the pier itself): fishing boats tied up along one side, riding
//                       the swell, nets drying on racks ashore, baskets, and a lamp at
//                       the pier's end that shows after dark
// No lights are added: the lamp is a bright flat colour that the bloom picks up.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from './props.js';
import { toonGradient, toonMaterial } from './toon.js';
import { puffGeometry } from './sea-volcano.js';
import { rideWaves } from './waves.js';
import { MOORED } from './config.js';
import { smoothstep, lerp, TAU } from './util.js';
import { dress, paints } from './dress.js';
import { JETTY } from './camp-layout.js';
import { madeOf } from './render/surface-geo.js';

const CAP = 5, THREAD = 4;

/**
 * The summit's wisp, built at the origin (the caller stands it on the summit).
 * Returns { group, update(time, night), dispose() }.
 */
export function buildSummitWisp() {
  const group = new THREE.Group();
  const geo = puffGeometry(), mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const puffs = new THREE.InstancedMesh(geo, mat, CAP + THREAD);
  puffs.frustumCulled = false;
  group.add(puffs);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const day = new THREE.Color('#f3f1ec'), dusk = new THREE.Color('#8f95a8'), thread = new THREE.Color('#fbfaf6');
  const put = (i, x, y, z, sx, sy, sz, ry, col) => {
    q.setFromEuler(e.set(0, ry, 0));
    puffs.setMatrixAt(i, m.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)));
    puffs.setColorAt(i, col);
  };
  function update(time, night = 0) {
    c.copy(day).lerp(dusk, smoothstep(0.3, 0.8, night));
    let n = 0;
    // the cap: a flat ring of cloud just over the top, turning slowly, that never leaves
    for (let i = 0; i < CAP; i++) {
      const a = (i / CAP) * TAU + time * 0.012, r = 7 + 3 * Math.sin(i * 2.3), s = 9 + 2.5 * Math.sin(i * 1.7 + time * 0.07);
      put(n++, Math.cos(a) * r + 3, 2.5 + Math.sin(time * 0.11 + i * 1.9) * 1.2, Math.sin(a) * r, s * 1.5, s * 0.34, s * 1.1, -a, c);
    }
    // the thread: small pale puffs rising out of the top one after another, leaning away, thinning to nothing
    for (let i = 0; i < THREAD; i++) {
      const k = (time * 0.035 + i / THREAD) % 1, s = lerp(1.6, 6, k) * smoothstep(0, 0.12, k) * (1 - smoothstep(0.6, 1, k));
      put(n++, 1.5 + k * k * 16 + Math.sin(i * 2.4) * 1.5, 1 + k * 30, Math.cos(i * 1.7) * 1.5 - k * 5, s, s * 0.9, s, i * 1.3 + time * 0.05, c.copy(thread).lerp(dusk, smoothstep(0.3, 0.8, night)));
    }
    puffs.instanceMatrix.needsUpdate = true;
    puffs.instanceColor.needsUpdate = true;
  }
  update(0, 0);
  return { group, update, dispose() { geo.dispose(); mat.dispose(); puffs.dispose(); } };
}

const WOOD = '#8a6238', DARK = '#5e4226', ROPE = '#d9c79a';
// what the jetty's things are made of (dress.js); a hull is painted planks whatever its colour, and floats are only their colour
const MADE = paints({ wood: [WOOD, '#b98a56'], spar: [DARK], sailcloth: ['#efe6d2'], rope: [ROPE, '#c9a36a'], cloth: ['#a9cfc4', '#8fbcb0'], plain: ['#e8413a', '#e8b23a', '#9fb7c2'] });
/** One fishing boat (a geometry): the bow towards +z, the waterline at y = 0. Port towns moor them along their quays too (sea-town.js). */
export function fishingBoat(paint) {
  const hull = new THREE.SphereGeometry(1, 10, 5, 0, TAU, Math.PI / 2, Math.PI / 2);
  return merge(dress([
    madeOf(part(hull, paint, { sx: 1.15, sy: 1.1, sz: 2.9, y: 0.7, c2: DARK, split: 0.55, soft: 0.05 }), 'planed'),
    part(new THREE.BoxGeometry(1.9, 0.08, 4.6), '#b98a56', { y: 0.5 }),                                  // the bottom boards
    part(new THREE.BoxGeometry(2.1, 0.12, 0.34), WOOD, { y: 0.56, z: -1.0 }),                             // thwarts
    part(new THREE.BoxGeometry(2.0, 0.12, 0.34), WOOD, { y: 0.56, z: 0.9 }),
    part(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6), DARK, { y: 2.1, z: 0.9 }),                       // the mast
    part(new THREE.CylinderGeometry(0.2, 0.2, 2.9, 7), '#efe6d2', { y: 1.45, z: -0.45, rx: Math.PI / 2 - 0.12 }), // the sail, furled on its boom
    part(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 5), DARK, { y: 1.22, z: -0.45, rx: Math.PI / 2 - 0.12 }),
    part(new THREE.BoxGeometry(0.75, 0.42, 0.62), '#c9a36a', { x: 0.3, y: 0.62, z: -1.75 }),             // a fish basket
    part(new THREE.SphereGeometry(0.2, 6, 5), '#e8413a', { x: -0.55, y: 0.5, z: 1.9 }),                   // a float
  ], MADE));
}

// a net drying over a rail between two posts, the rail along x
function netRack() {
  const net = new THREE.BoxGeometry(4.4, 1.9, 0.06);
  return merge(dress([
    part(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 6), DARK, { x: -2.3, y: 1.25 }),
    part(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 6), DARK, { x: 2.3, y: 1.25 }),
    part(new THREE.CylinderGeometry(0.07, 0.07, 4.9, 5), WOOD, { y: 2.4, rz: Math.PI / 2 }),
    part(net, '#a9cfc4', { y: 1.5, z: 0.3, rx: 0.3 }),
    part(net.clone(), '#8fbcb0', { y: 1.5, z: -0.3, rx: -0.3 }),
    part(new THREE.SphereGeometry(0.17, 6, 5), '#e8b23a', { x: -1.4, y: 0.62, z: 0.56 }),
    part(new THREE.SphereGeometry(0.17, 6, 5), '#e8413a', { x: 0.2, y: 0.62, z: 0.56 }),
    part(new THREE.SphereGeometry(0.17, 6, 5), '#e8b23a', { x: 1.6, y: 0.62, z: 0.56 }),
  ], MADE));
}

/**
 * The jetty's boats, nets and lamp. Built in the pier's own space: the origin is where
 * the pier starts on the shore, +z runs out along it for `len` metres, and the player's
 * boat lies beside its end on the -x side (so the fishing boats keep to +x, and to the
 * shore end on -x).
 *   at, yaw   where that origin is in the island's space, and the way the pier runs
 *   ground    the island's height at a point in its own space (for what stands ashore)
 *   glowMap   a soft dot, for the lamp's glow after dark (none = no glow)
 * The boats ride the sea where they are drawn, so they sit right in the gallery too.
 * Returns { group, outlines, update(time, night), dispose() }.
 */
export function buildFishingJetty({ len, ground, at = [0, 0], yaw = 0, glowMap = null }) {
  const group = new THREE.Group(), outlines = [], own = [];
  group.position.set(at[0], 0, at[1]);
  group.rotation.y = yaw;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const island = (x, z) => [at[0] + x * cy + z * sy, at[1] - x * sy + z * cy];
  const add = (geo, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(geo, propMaterial), ol = new THREE.Mesh(geo, thinOutline);
    mesh.position.set(x, y, z); mesh.rotation.y = ry;
    ol.position.copy(mesh.position); ol.rotation.copy(mesh.rotation);
    group.add(mesh, ol);
    outlines.push(ol);
    return [mesh, ol];
  };
  // the boats: three along the far side of the pier, one by the shore on the near side
  const paints = ['#2f8f9a', '#d9534a', '#e8b23a', '#f1ece0'];
  const SIZE = 1.7; // a fishing boat is about 10 m long: a third of the player's first ship
  const berths = [[6.4, len * 0.4, 0.06], [6.6, len * 0.62, -0.05], [6.4, len * 0.84, 0.04], [-6.4, len * 0.36, Math.PI + 0.07]];
  const boats = berths.map(([x, z, ry], i) => {
    const geo = fishingBoat(paints[i]);
    own.push(geo);
    const pair = add(geo, x, 0, z, ry);
    for (const o of pair) { o.scale.setScalar(SIZE); o.rotation.order = 'YXZ'; }
    return { pair, ry, k: i * 1.7 };
  });
  // ashore: two racks of nets either side of where the pier meets the land, and baskets
  const rack = netRack(), basket = merge(dress([part(new THREE.CylinderGeometry(0.55, 0.42, 0.7, 8), '#c9a36a', { y: 0.35 }), part(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 8), '#9fb7c2', { y: 0.72 })], MADE));
  own.push(rack, basket);
  // (where: camp-layout.js's JETTY, for whoever walks there)
  const stand = (geo, x, z, ry) => { const h = ground(...island(x, z)); if (h > JETTY.least) add(geo, x, h - 0.1, z, ry); };
  for (const at of JETTY.racks) stand(rack, ...at);
  for (const at of JETTY.baskets) stand(basket, ...at);
  // the lamp at the pier's end: a post, and a light that shows after dark
  const post = merge(dress([part(new THREE.CylinderGeometry(0.09, 0.11, 3.2, 6), DARK, { y: 1.6 }), part(new THREE.BoxGeometry(0.9, 0.08, 0.08), DARK, { x: 0.4, y: 3.1 }), part(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), ROPE, { x: 0.8, y: 2.9 })], MADE));
  own.push(post);
  add(post, 2.0, 1.6, len - 0.6);
  const lampGeo = new THREE.SphereGeometry(0.24, 8, 6), lampMat = new THREE.MeshBasicMaterial({ color: 0x6b5a3a });
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.set(2.8, 4.2, len - 0.6);
  group.add(lamp);
  own.push(lampGeo, lampMat);
  const glowMat = new THREE.SpriteMaterial({ map: glowMap, color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glow = new THREE.Sprite(glowMat);
  glow.position.copy(lamp.position);
  glow.visible = !!glowMap;
  group.add(glow);
  own.push(glowMat);
  const off = new THREE.Color(0x6b5a3a), on = new THREE.Color(0xffd98a), seen = new THREE.Vector3(), ride = {};

  function update(time, night = 0) {
    for (const B of boats) {
      // laid along the waves from bow to stern and side to side, so the sea never comes aboard
      B.pair[0].getWorldPosition(seen);
      const R = rideWaves(seen.x, seen.z, yaw + B.ry, MOORED.len * SIZE, MOORED.beam * SIZE, ride);
      for (const o of B.pair) {
        o.position.y = R.y - MOORED.sink * SIZE + Math.sin(time * 0.9 + B.k) * 0.03;
        o.rotation.set(R.pitch + Math.sin(time * 0.7 + B.k) * 0.015, B.ry, R.roll + Math.sin(time * 1.1 + B.k * 2) * 0.03);
      }
    }
    const lit = smoothstep(0.2, 0.6, night);
    lampMat.color.copy(off).lerp(on, lit).multiplyScalar(1 + 0.6 * lit);
    glowMat.opacity = lit * (0.75 + 0.08 * Math.sin(time * 5.3));
    glow.scale.setScalar(4 + lit * 5);
  }
  update(0, 0);
  return { group, outlines, update, dispose() { for (const o of own) o.dispose(); } };
}
