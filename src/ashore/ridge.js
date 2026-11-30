// The ridge walk as a walkable level (docs/feature-plan.md, "The ridge
// walk"): an easter egg. Spindle Highlands' level is not a platforming climb
// but a real mountain path, the PR1 on Madeira, from Pico do Areeiro to Pico
// Ruivo: paving, stairs, railings and tunnels above a sea of cloud. Nothing
// in the game points to it (ashore.js picks it by the island's name).
//
// ridge-layout.js decides where everything stands, on the baked data
// (ridge-data.js), and is checked in Node; this file assembles it: the
// ground, the paving, the railings, the rock of the tunnels, the things on
// the two summits, and the cloud. The look is ridge-art.js.
//
// Like the landmark levels it doesn't turn to face your ship: the rowboat
// always lands on the beach under the cloud, below Pico do Areeiro.
// Follows the level contract in shapes.js, plus:
//   waterY                            the sea on the beach and the zigzag; on the ridge, deep in the cloud:
//                                     walk or fall that far into it and you are back at your last lantern
//   lost                              what to say then (ashore.js)
//   spots: { looks }                  things to look at, by their real names; `once`: shown the first time you pass
//   update(dt, t, { pos })            the cloud drifts
//   altitude, fallBack                as the landmark levels; Pico Ruivo's lantern offers to climb down
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMaterial, thinOutline, PROPS, initProps } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, noise2, TAU } from '../util.js';
import { rowboatParts } from './pieces.js';
import { buildRidgeLayout, CLOUD_DECK } from './ridge-layout.js';
import { C, SIGN, groundColour, treadParts, pieceArt, railParts, rockParts, mouthLamps, domeParts, pillarParts, hutParts, signParts, waymarkParts } from './ridge-art.js';
import { LINES } from '../story-text.js';

function merged(parts) {
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  return g;
}

// ------------------------------------------------------------------ ground
let terrainMat = null;
function terrainMesh(L) {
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
  g.computeVertexNormals();
  g.computeBoundingSphere();
  terrainMat ||= toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const mesh = new THREE.Mesh(g, terrainMat);
  mesh.name = 'ridge:ground';
  return mesh;
}

// ------------------------------------------------------------------- cloud
/**
 * The sea of cloud: a flat white sheet at the deck, banks of it standing a little
 * proud where the valleys are, and over the beach a tongue of it lying up the south
 * face, so the zigzag comes out of the cloud just under the summit.
 */
function buildCloud(L, quality) {
  const group = new THREE.Group(), own = [];
  group.name = 'ridge:cloud';
  const sheetMat = new THREE.MeshBasicMaterial({ color: 0xf5f7fb, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xf1f4f8, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const span = 6000;   // (out past where the haze takes it: the cloud has no edge)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2), sheetMat);
  sheet.position.set(0, CLOUD_DECK, 20);
  sheet.renderOrder = 3;
  group.add(sheet);
  // the tongue up the south face: thin layers, each reaching in to the rock at its own height
  const F = L.face, layers = [];
  for (let y = CLOUD_DECK + 2.2; y < F.y0 - 5; y += 2.2) {
    const zNear = F.zc + (F.y0 - y) / ((F.y0 - 1.6) / (F.zb - F.zc)) - 2.5, zFar = F.zb + 60, k = (y - CLOUD_DECK) / (F.y0 - 5 - CLOUD_DECK);
    layers.push(new THREE.PlaneGeometry(130 - 50 * k, zFar - zNear).rotateX(-Math.PI / 2).translate(F.xa, y, (zNear + zFar) / 2));
  }
  const tongue = new THREE.Mesh(mergeGeometries(layers), mistMat);
  for (const l of layers) l.dispose();
  tongue.renderOrder = 4;
  group.add(tongue);
  // banks: soft white heaps standing in the sheet, where the ground is well under it
  const rng = mulberry32(1818), want = quality === 'low' ? 36 : 84, puff = new THREE.IcosahedronGeometry(1, 2);
  const banks = new THREE.InstancedMesh(puff, toonMaterial({ color: 0xffffff, gradientMap: toonGradient() }, { rim: false }), want);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), at = [];
  for (let n = 0; n < want * 30 && at.length < want; n++) {
    const a = rng() * TAU, r = Math.sqrt(rng()) * (L.bounds.r + 90), x = Math.cos(a) * r, z = Math.sin(a) * r + 20;
    if (z > F.zc - 10 && Math.abs(x - F.xa) < 60) continue;                       // (the beach has the tongue)
    if (Math.max(L.groundH(x, z), L.groundH(x + 6, z), L.groundH(x - 6, z), L.groundH(x, z + 6), L.groundH(x, z - 6)) > CLOUD_DECK - 2.5) continue;
    const s = 6 + rng() * 9;
    at.push({ x, z, s, sy: 0.16 + rng() * 0.1, ph: rng() * TAU });
  }
  banks.count = at.length;
  const place = (t) => at.forEach((b, i) => { m.compose(v.set(b.x, CLOUD_DECK - b.s * b.sy * 0.35 + Math.sin(t * 0.25 + b.ph) * 0.25, b.z), q, sc.set(b.s, b.s * b.sy, b.s)); banks.setMatrixAt(i, m); });
  place(0);
  banks.frustumCulled = false;
  group.add(banks);
  own.push(sheet.geometry, sheetMat, tongue.geometry, mistMat, puff, banks.material);
  return {
    group,
    update(t) { place(t); banks.instanceMatrix.needsUpdate = true; },
    dispose() { for (const o of own) o.dispose(); banks.dispose(); },
  };
}

// -------------------------------------------------------------------- sign
/** The sign's words, drawn on its board: the PR waymark, the path's name, and how far it is to Pico Ruivo. */
function signFace(sign) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 232;
  const g = cv.getContext('2d');
  g.fillStyle = '#8a643c'; g.fillRect(0, 0, 512, 232);
  g.fillStyle = '#f2c230'; g.fillRect(26, 34, 84, 22);
  g.fillStyle = '#c8322c'; g.fillRect(26, 58, 84, 22);
  g.fillStyle = '#f6efdc'; g.textBaseline = 'middle';
  g.font = '700 54px Georgia, serif'; g.fillText('PR1', 130, 58);
  g.font = '600 38px Georgia, serif'; g.fillText('Vereda do Areeiro', 262, 60, 228);
  g.fillRect(26, 104, 460, 4);
  g.font = '600 44px Georgia, serif'; g.fillText('Pico Ruivo', 26, 162);
  g.textAlign = 'right'; g.fillText(`${sign.km.toFixed(1)} km  →`, 486, 162);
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
/** Heather, broom and loose rock on the gentle ground above the cloud, clear of the paving. */
function buildDecor(L, group, quality) {
  initProps();
  const rng = mulberry32(1862), low = quality === 'low', buckets = {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const G = L.grid, wide = (G.nx - 1) * G.cell, deep = (G.nz - 1) * G.cell;
  for (let n = 0, done = 0; n < 9000 && done < (low ? 140 : 320); n++) {
    const x = G.x0 + rng() * wide, z = G.z0 + rng() * deep, y = L.groundH(x, z);
    if (y < CLOUD_DECK + 1 || !L.clear(x, z)) continue;
    const roll = rng(), type = roll < 0.5 ? 'bush' : roll < 0.86 ? 'grassTuft' : 'rock', s = type === 'rock' ? 0.5 + rng() * 0.7 : 0.7 + rng() * 0.6;
    q.setFromAxisAngle(up, rng() * TAU);
    m.compose(v.set(x, y - 0.1, z), q, sc.set(s, s * (type === 'bush' ? 0.6 : 0.9), s));
    (buckets[type] ||= []).push(m.clone());
    done++;
  }
  const made = [];
  for (const [type, mats] of Object.entries(buckets)) {
    if (!PROPS[type]) continue;
    for (const mat of [propMaterial, thinOutline]) {
      const mesh = new THREE.InstancedMesh(PROPS[type], mat, mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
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
  const terrain = terrainMesh(L);
  group.add(terrain);
  own.push(terrain.geometry);

  // the paving; the railings; the rock and everything built
  const paving = merged([...L.treads.flatMap(treadParts), ...L.pieces.flatMap(pieceArt)]);
  const rails = merged(L.rails.flatMap(railParts));
  const lamps = mouthLamps(L);
  const things = merged([...L.rock.flatMap(rockParts), ...lamps.iron, ...domeParts(L.dome), ...L.pillars.flatMap(pillarParts), ...hutParts(L.hut), ...signParts(L.sign), ...waymarkParts(L), ...rowboatParts(L.rowboat)]);
  own.push(paving, rails, things);
  for (const [geo, name, inked] of [[paving, 'ridge:paving', true], [rails, 'ridge:rails', false], [things, 'ridge:things', true]]) {
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = name;
    group.add(mesh);
    if (inked) group.add(new THREE.Mesh(geo, thinOutline));
  }
  const glowGeo = merged(lamps.glow), glowMat = new THREE.MeshBasicMaterial({ color: C.lamp });
  own.push(glowGeo, glowMat);
  group.add(new THREE.Mesh(glowGeo, glowMat));
  const face = signFace(L.sign);
  group.add(face.mesh);
  const decor = buildDecor(L, group, opts.quality);
  const cloud = buildCloud(L, opts.quality);
  group.add(cloud.group);

  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  let at = null;   // where you are: the controller's own position, kept from the first update
  return {
    group,
    colliders: [...L.colliders],
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    // on the beach and the zigzag the water is the sea; on the ridge it is the cloud, a little way down into it
    get waterY() { return at ? L.waterAt(at.x, at.z) : 0; },
    get lost() { return at && L.waterAt(at.x, at.z) > 0 ? LINES.ridgeLost : null; },
    bounds: L.bounds,
    spawn: L.spawn,
    exit: L.exit,
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    spots: { looks: L.spots.looks.map((s) => ({ ...s, line: LINES[`ridge${cap(s.text)}`] })) },
    update(dt, t, { pos = null } = {}) {
      if (pos) at = pos;
      cloud.update(t);
    },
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
