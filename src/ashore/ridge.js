// The ridge walk as a walkable level (docs/feature-plan.md, "The ridge
// walk"): an easter egg. Spindle Highlands' level is not a platforming climb
// but a real mountain path, the PR1 on Madeira, from Pico do Areeiro to Pico
// Ruivo: paving, stairs, railings and tunnels above a sea of cloud. Nothing
// in the game points to it (ashore.js picks it by the island's name).
//
// ridge-layout.js decides where everything stands, on the baked data
// (ridge-data.js), and is checked in Node; this file assembles it: the
// ground, the paving, the railings, the tunnels' liners, the things on the
// two summits, and the cloud (ridge-cloud.js). The look is ridge-art.js.
//
// Like the landmark levels it doesn't turn to face your ship: the rowboat
// always lands on the beach under the cloud, below Pico do Areeiro.
// Follows the level contract in shapes.js, plus:
//   waterY, lost                      lost in the cloud (under its top and far from any paving, for a moment or two):
//                                     the level says so the only way ashore.js listens, as a fall in the water, and
//                                     `lost` is the line to show for it. You are back at your last lantern
//   checkpoints[].beacon              a lantern in the cloud: it burns by day, lit or not (ashore.js)
//   spots: { looks }                  things to look at, by their real names; `once`: shown the first time you pass
//   update(dt, t, { pos, eye, night })  the cloud rolls, and closes round you when you go down into it
//   altitude, fallBack                as the landmark levels; Pico Ruivo's lantern offers to climb down
//   report: { kind, x, y, z, r }      Pico Ruivo: standing on it starts the report to the cartographer (reports.js walked)
//   chests[].cosmetic                 the barrete de orelhas, in the chest at the Ninho da Manta
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMaterial, thinOutline, PROPS, initProps } from '../props.js';
import { mulberry32, noise2, TAU } from '../util.js';
import { buildRidgeCloud } from './ridge-cloud.js';
import { ridgeGroundMaterial } from './ridge-ground.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { buildRidgeLayout, WALK } from './ridge-layout.js';
import { C, SIGN, groundColour, treadParts, pieceArt, railRunParts, tunnelLiner, mouthLamps, stationParts, nightParts, pillarParts, hutParts, signParts, waymarkParts, MADE } from './ridge-art.js';
import { dress } from '../dress.js';
import { LINES } from '../story-text.js';

function merged(parts, made = MADE) {
  const g = mergeGeometries(made ? dress(parts, made) : parts);
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  return g;
}

// ------------------------------------------------------------------ ground
function terrainMesh(L, mat) {
  // the same grid you walk on (ridge-layout.js, groundH)
  const { x0, z0, nx, nz, cell, hs } = L.grid;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * cell, z = z0 + j * cell, h = hs[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const hx = hs[j * nx + Math.min(nx - 1, i + 1)] - hs[j * nx + Math.max(0, i - 1)];
    const hz = hs[Math.min(nz - 1, j + 1) * nx + i] - hs[Math.max(0, j - 1) * nx + i];
    groundColour(c, x, z, h, Math.hypot(hx, hz) / (2 * cell), L.groundTag(x, z));
    const v = 1 + noise2(x * 0.4, z * 0.4, 9) * 0.03;
    col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
    if (hs[a] < -3.5 && hs[b] < -3.5 && hs[cc] < -3.5 && hs[d] < -3.5) continue;   // (under the sea)
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  dress([g], 'drawn', 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'ridge:ground';
  return mesh;
}

// -------------------------------------------------------------------- sign
/** The sign's words, drawn on its board: the PR waymark, the path's name, and how far it is to Pico Ruivo. */
function signFace(sign) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 232;
  const g = cv.getContext('2d');
  g.fillStyle = '#8a643c'; g.fillRect(0, 0, 512, 232);
  // (three lines: the waymark and PR1, the path's name, the way on; each measured, so no two run together)
  g.fillStyle = '#f2c230'; g.fillRect(26, 22, 70, 18);
  g.fillStyle = '#c8322c'; g.fillRect(26, 42, 70, 18);
  g.fillStyle = '#f6efdc'; g.textBaseline = 'middle';
  g.font = '700 50px Georgia, serif'; g.fillText('PR1', 112, 43);
  g.font = 'italic 600 34px Georgia, serif'; g.fillText('Vereda do Areeiro', 26, 98, 460);
  g.fillRect(26, 130, 460, 4);
  g.font = '600 40px Georgia, serif';
  const far = `${sign.km.toFixed(1)} km ›`, room = 460 - g.measureText(far).width - 28;
  g.fillText('Pico Ruivo', 26, 182, room);
  g.textAlign = 'right'; g.fillText(far, 486, 182);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.wide - 0.1, SIGN.high - 0.08), mat);
  // (on the board's face: the side you see as you come up off the zigzag)
  mesh.rotation.y = sign.rot;
  mesh.position.set(sign.x + Math.sin(sign.rot) * 0.045, sign.y + SIGN.foot + SIGN.high / 2, sign.z + Math.cos(sign.rot) * 0.045);
  mesh.name = 'ridge:sign';
  return { mesh, dispose() { tex.dispose(); mat.dispose(); mesh.geometry.dispose(); } };
}

// ------------------------------------------------------------------- decor
/**
 * Heather in low dark drifts, broom here and there (taller, yellow-green), loose rock: on the gentle
 * ground, clear of the paving. The shared props, tinted and sized for this hillside.
 */
function buildDecor(L, group, quality) {
  initProps();
  const rng = mulberry32(1862), low = quality === 'low', buckets = {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const G = L.grid, wide = (G.nx - 1) * G.cell, deep = (G.nz - 1) * G.cell;
  const HEATHER = [[0.5, 0.56, 0.46], [0.56, 0.5, 0.56], [0.44, 0.52, 0.42]], BROOM = [0.95, 0.98, 0.5], STONE = [0.92, 0.86, 0.8];
  const put = (type, x, z, s, sy, tint) => {
    const y = L.groundH(x, z);
    q.setFromAxisAngle(up, rng() * TAU);
    m.compose(v.set(x, y - 0.08, z), q, sc.set(s, s * sy, s));
    (buckets[type] ||= []).push({ m: m.clone(), tint });
  };
  for (let n = 0, drifts = 0; n < 6000 && drifts < (low ? 40 : 90); n++) {
    const x = G.x0 + rng() * wide, z = G.z0 + rng() * deep;
    if (!L.clear(x, z)) continue;
    drifts++;
    const roll = rng();
    if (roll > 0.88) { put('rock', x, z, 0.35 + rng() * 0.5, 0.8, STONE); continue; }
    // a drift: a few low bushes close together
    const count = 2 + Math.floor(rng() * 4), tint = roll < 0.2 ? BROOM : HEATHER[Math.floor(rng() * HEATHER.length)];
    for (let k = 0; k < count; k++) {
      const a = rng() * TAU, r = k ? 0.5 + rng() * 1.1 : 0, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
      if (L.clear(bx, bz, 1.3)) put('bush', bx, bz, (tint === BROOM ? 0.42 : 0.34) + rng() * 0.22, tint === BROOM ? 0.95 : 0.5, tint);
    }
    if (rng() < 0.5) put('grassTuft', x + 0.9, z - 0.6, 0.6 + rng() * 0.3, 0.9, [0.8, 0.82, 0.62]);
  }
  // loose stones along the foot of the banks beside the path
  for (let s = 9; s < L.main.length - 6 && !low; s += 7) {
    const p = L.main.at(s), side = Math.round(s / 7) % 2 ? 1 : -1, x = p.x - p.tz * side * 1.45, z = p.z + p.tx * side * 1.45;
    if (L.groundH(x, z) > p.y - 0.5 && !L.tunnels.some(([a, b]) => s > a - 3 && s < b + 3)) put('rock', x, z, 0.16 + rng() * 0.14, 0.8, STONE);
  }
  const made = [], tone = new THREE.Color();
  for (const [type, list] of Object.entries(buckets)) {
    if (!PROPS[type]) continue;
    for (const mat of [propMaterial, thinOutline]) {
      const mesh = new THREE.InstancedMesh(PROPS[type], mat, list.length);
      list.forEach((b, i) => { mesh.setMatrixAt(i, b.m); if (mat === propMaterial) mesh.setColorAt(i, tone.setRGB(...b.tint)); });
      mesh.computeBoundingSphere();
      group.add(mesh);
      made.push(mesh);
    }
  }
  return made;
}

// ------------------------------------------------------------------- level
/** Build the ridge walk for island I. opts: { quality }. */
export function buildRidgeLevel(I, opts = {}) {
  const L = buildRidgeLayout();
  const group = new THREE.Group();
  group.name = `ashore:${I.name || 'ridge'}`;
  const own = [];
  // (the ground and the tunnels' liners: their colours, with the ground's texture painted over them, ridge-ground.js)
  const groundMat = ridgeGroundMaterial({ beach: { z: L.face.zb - 1.5, y: WALK.beach + 1 } });
  const terrain = terrainMesh(L, groundMat);
  group.add(terrain);
  own.push(terrain.geometry, groundMat);

  // the paving; the railings; the rock and everything built
  const paving = merged([...L.treads.flatMap(treadParts), ...L.pieces.flatMap(pieceArt)], 'stone');
  const rails = merged(L.runs.flatMap(railRunParts));
  const lamps = mouthLamps(L), liners = L.tunnels.map((t, k) => tunnelLiner(L, k));
  const things = merged([...liners.flatMap((l) => l.stones), ...lamps.iron, ...stationParts(L.station), ...L.pillars.flatMap(pillarParts), ...hutParts(L.hut), ...signParts(L.sign), ...waymarkParts(L), ...rowboatStakeParts(L.rowboat)]);
  own.push(paving, rails, things);
  // the tunnels' liners: the mountain over each tunnel and the arch through it, in the ground's colours, seen from both sides
  const linerGeo = merged(liners.map((l) => l.rock), 'drawn'), linerMat = ridgeGroundMaterial({ side: THREE.DoubleSide });
  const liner = new THREE.Mesh(linerGeo, linerMat);
  liner.name = 'ridge:tunnels';
  group.add(liner);
  own.push(linerGeo, linerMat);
  for (const [geo, name, inked] of [[paving, 'ridge:paving', true], [rails, 'ridge:rails', false], [things, 'ridge:things', true]]) {
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = name;
    group.add(mesh);
    if (inked) group.add(new THREE.Mesh(geo, thinOutline));
  }
  const glowGeo = merged(lamps.glow, null), glowMat = new THREE.MeshBasicMaterial({ color: C.lamp });
  own.push(glowGeo, glowMat);
  group.add(new THREE.Mesh(glowGeo, glowMat));
  const face = signFace(L.sign);
  group.add(face.mesh);
  // after dark: the red light on the radar mast (it blinks), and the lit windows of the station's building and the hut
  const lit = nightParts(L.station, L.hut), redMat = new THREE.MeshBasicMaterial({ color: C.red }), RED = new THREE.Color(C.red);
  const paneGeo = merged(lit.panes, null), paneMat = new THREE.MeshBasicMaterial({ color: C.lamp, transparent: true, opacity: 0, depthWrite: false });
  const red = new THREE.Mesh(lit.red, redMat), panes = new THREE.Mesh(paneGeo, paneMat);
  red.name = 'ridge:mast-light'; panes.name = 'ridge:windows';
  group.add(red, panes);
  own.push(lit.red, redMat, paneGeo, paneMat);
  const decor = buildDecor(L, group, opts.quality);
  const cloud = buildRidgeCloud(L, opts.quality);
  group.add(cloud.group);

  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  let at = null, lostFor = 0;   // where you are (the controller's own position, kept from the first update), and how long lost
  return {
    group,
    colliders: [...L.colliders],
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    // the sea, until you have been lost in the cloud for a moment: then "over your head", which sends you back
    get waterY() { return at && lostFor > WALK.cloud.grace ? at.y + 5 : 0; },
    get lost() { return lostFor > 0 ? LINES.ridgeLost : null; },
    bounds: L.bounds,
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat, // the boat itself, which floats (rowboat.js)
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests.map((c) => ({ ...c, text: LINES.barrete })),
    summit: L.summit,
    report: L.report,
    vault: L.vault,
    spots: { looks: L.spots.looks.map((s) => ({ ...s, line: LINES[`ridge${cap(s.text)}`] })) },
    update(dt, t, { pos = null, eye = null, night = 0 } = {}) {
      if (pos) at = pos;
      lostFor = at && L.lostAt(at.x, at.y + 1, at.z) ? lostFor + dt : 0;
      cloud.update(dt, t, { eye, pos, night });
      // (a slow blink, a second in two; by day it is only a dull red bead)
      const on = night > 0.05 && t % 2 < 1;
      redMat.color.copy(RED).multiplyScalar(on ? 1 + night * 2.4 : 0.55);
      paneMat.opacity = Math.min(1, night * 1.4);
      panes.visible = night > 0.02;
    },
    cloud,
    hubs: L.hubs,
    altitude: L.altitude,
    shoal: L.shoal,
    fallBack: L.fallBack,
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
      for (const d of decor) d.dispose();
      face.dispose();
      cloud.dispose();
    },
  };
}
