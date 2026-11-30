// The gallery's look at the ridge walk's baked data (ashore/ridge-data.js,
// Ridge 1 of docs/feature-plan.md's "The ridge walk"): the real ground at the
// game's scale as one bare mesh, the real path on it as a ribbon as wide as
// the level's path will be, a waymark post at each real place, and the cloud
// deck. It is here to answer one question before any level is built: does it
// look like the PR1? Nothing in the game uses this file.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RIDGE } from '../ashore/ridge-data.js';
import { ridgeGrid, dataGroundAt, routeAt, routeKind, stretch, CLOUD_DECK } from '../ashore/ridge-layout.js';
import { toonMaterial, toonGradient } from '../toon.js';

const PATH_WIDTH = 1.8;
const C = {
  heather: new THREE.Color(0x6e8f4c), broom: new THREE.Color(0x8fa24e),
  ash: new THREE.Color(0x8c5b45), band: new THREE.Color(0x6c4d63), basalt: new THREE.Color(0x565660),
  path: new THREE.Color(0xe2d8c0), stairs: new THREE.Color(0xb9a27c), tunnel: new THREE.Color(0x2f2a36), stairway: new THREE.Color(0xf4c542),
  yellow: new THREE.Color(0xf2c230), red: new THREE.Color(0xc8322c), post: new THREE.Color(0x6b5137),
};

/** The bare ground: green where it is gentle, the ridge's red-brown and purple ash where it is steep. */
function groundMesh() {
  const G = ridgeGrid(), pos = new Float32Array(G.nx * G.nz * 3), col = new Float32Array(G.nx * G.nz * 3), index = [], c = new THREE.Color();
  const at = (i, j) => G.y[Math.min(G.nz - 1, Math.max(0, j)) * G.nx + Math.min(G.nx - 1, Math.max(0, i))];
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
    const n = j * G.nx + i, y = G.y[n];
    pos.set([G.x0 + i * G.cell, y, G.z0 + j * G.cell], n * 3);
    const slope = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * G.cell);
    const rock = THREE.MathUtils.smoothstep(slope, 0.75, 1.5), layer = 0.5 + 0.5 * Math.sin(y * 1.9 + Math.sin(i * 0.31 + j * 0.17) * 1.2);
    c.copy(C.heather).lerp(C.broom, 0.5 + 0.5 * Math.sin(i * 0.9) * Math.cos(j * 0.7));
    c.lerp(c.clone().copy(C.ash).lerp(C.band, THREE.MathUtils.smoothstep(layer, 0.55, 0.8)).lerp(C.basalt, 0.5 * THREE.MathUtils.smoothstep(slope, 3, 5)), rock);
    col.set([c.r, c.g, c.b], n * 3);
  }
  for (let j = 0; j < G.nz - 1; j++) for (let i = 0; i < G.nx - 1; i++) { const a = j * G.nx + i; index.push(a, a + G.nx, a + 1, a + 1, a + G.nx, a + G.nx + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false }));
}

/** The real path as a ribbon: pale paving, darker stairs, the Stairway to Heaven in yellow. In a tunnel it is under the mountain. */
function routeMesh() {
  const n = RIDGE.route.length, pos = new Float32Array(n * 6), col = new Float32Array(n * 6), index = [], star = stretch('stairway');
  for (let k = 0; k < n; k++) {
    const p = routeAt(k), a = routeAt(k - 1), b = routeAt(k + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, sx = -(b.z - a.z) / l, sz = (b.x - a.x) / l;
    const kind = routeKind(k), c = star && k >= star.from && k <= star.to ? C.stairway : C[kind];
    // (the grid is coarser than the path: the ribbon lies on whichever is higher, so it never sinks out of sight)
    const y = kind === 'tunnel' ? p.y : Math.max(p.y, dataGroundAt(p.x, p.z)) + 0.2;
    for (const [e, side] of [[0, -1], [1, 1]]) {
      pos.set([p.x + sx * side * PATH_WIDTH / 2, y, p.z + sz * side * PATH_WIDTH / 2], (k * 2 + e) * 3);
      col.set([c.r, c.g, c.b], (k * 2 + e) * 3);
    }
    if (k < n - 1) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** A waymark post at each real place: the PR paths' yellow stripe over a red one. */
function placeMarks() {
  const parts = [];
  const tinted = (geo, c) => { const g = geo.toNonIndexed(), n = g.attributes.position.count, v = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(v, 3)); return g; };
  for (const P of Object.values(RIDGE.places)) {
    const foot = Math.max(P.y, dataGroundAt(P.x, P.z));
    parts.push(tinted(new THREE.BoxGeometry(0.16, 2.2, 0.16).translate(P.x, foot + 1.1, P.z), C.post));
    parts.push(tinted(new THREE.BoxGeometry(0.7, 0.22, 0.2).translate(P.x, foot + 2.42, P.z), C.yellow));
    parts.push(tinted(new THREE.BoxGeometry(0.7, 0.22, 0.2).translate(P.x, foot + 2.2, P.z), C.red));
  }
  return new THREE.Mesh(mergeGeometries(parts), toonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
}

// Places to look at closely: a real place by its key in RIDGE.places, or a point of the path.
export const RIDGE_PLACES = ['data', 'areeiro', 'nest', 'stairway', 'foot', 'rija', 'tunnel', 'torres', 'saddle', 'abrigo', 'ruivo'];

/**
 * The data as a thing to look at: { group, spots, dispose }. A spot is looked
 * at from back along the path, so each picture looks the way you'd be walking.
 */
export function buildRidgeData({ deck = true } = {}) {
  const group = new THREE.Group(), ground = groundMesh(), route = routeMesh(), marks = placeMarks();
  group.add(ground, route, marks);
  let cloud = null;
  if (deck) {
    cloud = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, CLOUD_DECK, 0), new THREE.MeshBasicMaterial({ color: 0xf4f6fa, transparent: true, opacity: 0.94 }));
    group.add(cloud);
  }
  /** A camera `back` metres behind a point of the path, looking the way the walk goes. */
  const ahead = (along, span, pitch = 0.3, back = 12, turn = 0) => {
    const p = routeAt(along), a = routeAt(along - back);
    return { x: p.x, y: p.y + 1, z: p.z, span, yaw: Math.atan2(a.x - p.x, a.z - p.z) + turn, pitch };
  };
  const P = RIDGE.places, star = stretch('stairway'), G = ridgeGrid();
  const spots = {
    data: { x: (G.x0 + G.x1) / 2, y: 26, z: (G.z0 + G.z1) / 2, span: 235, yaw: Math.PI / 2 + 0.45, pitch: 0.6 },
    areeiro: ahead(8, 60, 0.35, -14),
    nest: ahead(P.nest.at, 46, 0.3),
    // the photo: from the head of the Stairway to Heaven, looking down it
    stairway: star ? ahead((star.from + star.to) / 2, 40, 0.5, (star.to - star.from) / 2 + 2) : null,
    // ...and back up it from its foot
    foot: star ? ahead((star.from + star.to) / 2, 34, 0.12, -(star.to - star.from) / 2 - 4) : null,
    rija: ahead(P.rija.at, 46, 0.3),
    tunnel: ahead(RIDGE.tunnels[0][0], 34, 0.25),
    torres: ahead(P.torres.at, 70, 0.4, 12, 0.5),
    saddle: ahead(P.saddle.at, 60, 0.35),
    abrigo: ahead(P.abrigo.at, 50, 0.3),
    ruivo: ahead(RIDGE.length - 2, 60, 0.35),
  };
  return {
    group, spots,
    dispose() { for (const m of [ground, route, marks, cloud]) if (m) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
