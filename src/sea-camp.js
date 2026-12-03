// New Saltmarsh's camp, as seen from the sea (docs/feature-plan.md, Phase 13): the town
// that came across the channel, on the beach at Saffron Reach round the fishing jetty.
// Tents of sailcloth, cook fires, stacks of salvaged timber, and four posts at the top of
// the beach where the bell tower will stand (nobody builds anything inside them). This is
// the camp's first look; the refugees' quests (13.3) grow a town out of it.
// The fishing jetty itself is sea-saltmarsh.js's, and its pier world.js's.
// Built in island space (the island's centre at the origin, sea level at y = 0);
// `ground(x, z)` is the island's terrain as drawn. No lights: the fires are flat bright
// colours and glow sprites that the bloom picks up, brighter after dark.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from './props.js';
import { glowBoost } from './toon.js';
import { hash2, smoothstep, headingOf, TAU } from './util.js';

const CLOTH = ['#ebe4d2', '#d9cba9', '#cdb68e', '#e3d6b8', '#bca582'];
const TENTS = 11, FIRES = 3, STACKS = 3;

/** Where the camp's things go: spots on the beach either side of the pier's root, and the bell posts' square behind. */
export function campSpots(I, ground) {
  const D = I.dock, a0 = D.angle, root = D.coastR;
  const flat = (x, z) => Math.abs(ground(x + 2, z) - ground(x - 2, z)) + Math.abs(ground(x, z + 2) - ground(x, z - 2)) < 2.4;
  const pier = (x, z) => { const along = x * Math.cos(a0) + z * Math.sin(a0), across = -x * Math.sin(a0) + z * Math.cos(a0); return Math.abs(across) < 9 && along > root - 22; };
  const spots = [];
  for (let ring = 0; ring < 5; ring++) for (let k = 1; k < 14; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (0.07 + ring * 0.01), d = root - 14 - ring * 9 - hash2(k, ring, I.seed) * 4;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = ground(x, z);
    if (h < 0.8 || h > 9 || !flat(x, z) || pier(x, z)) continue;
    if (spots.some((p) => Math.hypot(p.x - x, p.z - z) < 9)) continue;
    spots.push({ x, z, h, yaw: headingOf(Math.cos(a), Math.sin(a)) + (hash2(k, ring, 7) - 0.5) * 0.8 });
  }
  // the posts: on higher ground behind the camp, on the pier's own line
  let posts = null;
  for (let d = root - 40; d > root - 120 && !posts; d -= 4) {
    const x = Math.cos(a0) * d, z = Math.sin(a0) * d, h = ground(x, z);
    if (h > 2 && h < 16 && flat(x, z) && !spots.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) posts = { x, z, h, yaw: headingOf(Math.cos(a0), Math.sin(a0)) };
  }
  return { spots, posts };
}

/** Returns { group, outlines, exclusions ([x, z, r] in island space), update(time, night), dispose() }. */
export function buildCamp({ I, ground, glowMap = null }) {
  const group = new THREE.Group();
  group.name = 'camp';
  const { spots, posts } = campSpots(I, ground), parts = [], exclusions = [], fires = [];
  let n = 0;
  for (const p of spots) {
    const i = n++;
    if (i < TENTS) {
      // a ridge tent: a three-sided prism lying on its side, its door towards the sea
      const w = 3.2 + hash2(i, 1, I.seed) * 1.6, len = 4 + hash2(i, 2, I.seed) * 2.5, col = CLOTH[i % CLOTH.length];
      const g = new THREE.CylinderGeometry(w * 0.62, w * 0.62, len, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 3).translate(0, w * 0.3, 0);
      parts.push(part(g, col, { x: p.x, y: p.h - 0.2, z: p.z, ry: p.yaw, c2: '#9c8a6c', split: 0.15 }));
      parts.push(part(new THREE.CylinderGeometry(0.1, 0.1, w * 0.95, 4), '#6e4f33', { x: p.x + Math.sin(p.yaw) * len * 0.5, y: p.h + w * 0.4, z: p.z + Math.cos(p.yaw) * len * 0.5 }));
      exclusions.push([p.x, p.z, len * 0.6 + 2]);
    } else if (i < TENTS + FIRES) {
      // a cook fire: a ring of stones, a pot on a tripod, the flame and its glow
      for (let k = 0; k < 6; k++) parts.push(part(new THREE.DodecahedronGeometry(0.32, 0), '#7c7670', { x: p.x + Math.cos(k / 6 * TAU) * 0.9, y: p.h + 0.1, z: p.z + Math.sin(k / 6 * TAU) * 0.9 }));
      for (let k = 0; k < 3; k++) parts.push(part(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 4), '#5e4226', { x: p.x + Math.cos(k / 3 * TAU) * 0.55, y: p.h + 1.1, z: p.z + Math.sin(k / 3 * TAU) * 0.55, rx: Math.sin(k / 3 * TAU) * 0.35, rz: -Math.cos(k / 3 * TAU) * 0.35 }));
      parts.push(part(new THREE.CylinderGeometry(0.45, 0.35, 0.6, 8), '#2d2a28', { x: p.x, y: p.h + 1.1, z: p.z }));
      fires.push(p);
      exclusions.push([p.x, p.z, 4]);
    } else if (i < TENTS + FIRES + STACKS) {
      // a stack of salvaged timber, some of it charred
      for (let k = 0; k < 7; k++) {
        const row = Math.floor(k / 3), col = k % 3;
        parts.push(part(new THREE.BoxGeometry(0.5, 0.5, 5 + hash2(i, k, 3)), (k + i) % 4 ? '#a17a4e' : '#3f3430', { x: p.x + Math.cos(p.yaw) * (col - 1 + row * 0.5) * 0.55, y: p.h + 0.25 + row * 0.5, z: p.z - Math.sin(p.yaw) * (col - 1 + row * 0.5) * 0.55, ry: p.yaw }));
      }
      exclusions.push([p.x, p.z, 4]);
    }
  }
  if (posts) {
    // four posts at the corners of where the bell tower will stand, a rope between them
    const c = Math.cos(posts.yaw), s = Math.sin(posts.yaw), half = 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = posts.x + (u * c + v * s) * half, z = posts.z + (-u * s + v * c) * half;
      parts.push(part(new THREE.BoxGeometry(0.45, 4.2, 0.45), '#8a6238', { x, y: ground(x, z) + 1.9, z }));
    }
    exclusions.push([posts.x, posts.z, 8]);
  }
  const outlines = [], own = [];
  if (parts.length) {
    const g = merge(parts), mesh = new THREE.Mesh(g, propMaterial), ink = new THREE.Mesh(g, thinOutline);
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
  group.add(flames);
  own.push(flameMat, flameGeo, glowMat);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  function update(time, night = 0) {
    const dark = smoothstep(0.3, 0.7, night);
    for (const [i, p] of fires.entries()) {
      const f = 0.75 + 0.25 * Math.sin(time * 8 + i * 2.1) * Math.sin(time * 3.3 + i);
      flames.setMatrixAt(i, m.compose(v.set(p.x, p.h + 0.15, p.z), q.identity(), sc.set(f, f * 1.2, f)));
    }
    flames.instanceMatrix.needsUpdate = true;
    flameMat.color.set(0xff8a30).multiplyScalar(Math.min(glowBoost.value, 1.8));
    glowMat.opacity = (0.15 + dark * 0.6) * (0.9 + 0.1 * Math.sin(time * 6));
    for (const s of glows) s.visible = dark > 0.05;
  }
  update(0, 0);
  return { group, outlines, exclusions, update, dispose() { for (const o of own) o.dispose(); flames.dispose(); } };
}
