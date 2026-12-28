// How Old Saltmarsh looks (saltmarsh-layout.js says where everything is,
// saltmarsh.js puts it together): the ground (the strand, the ash against
// the dock, the hill and its burnt top), the town's masonry under its ash
// (terrace walls, the square's flags, the hill's cut faces, the old dock, the
// roofs buried to the eaves, the broken stair, the bell tower's stump), what
// is left of the houses' walls, the things lying about (the well, the stalls,
// the shipwright's shed and the hull on his stocks, the bell), the lava (its
// stream, its falls, the glowing lips of its banks) and the colours they
// share. The columns of new basalt, the caps that crumble and the vent are
// drawn by Mount Cinderhorn's piece art, as on any volcanic level.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { noise2 } from '../util.js';
import { SALT, saltGround, inTown } from './saltmarsh-layout.js';
import { dress, paints } from '../dress.js';

export const C = {
  ash: '#9a918b', ash2: '#877e78', ashDark: '#6b625d', wet: '#4a4340', strand: '#5f5652', rock: '#4a3d3a', rockDark: '#342a28', scorch: '#2a2120',
  stone: '#77706b', stoneDark: '#514a47', cope: '#8d8680', flag: '#857d77', flag2: '#746c67',
  wall: '#b9b0a3', soot: '#4b423d', char: '#2b2422', timber: '#6a4a30', timberDark: '#3d2d22', tile: '#7a5a44', tile2: '#5f4a3d', tileDark: '#43342c',
  bronze: '#b08a3c', bronzeDark: '#7a5e28', cloth: '#a8554a', cloth2: '#c9c0ae', paper: '#e6dcc0', iron: '#4b535d', dead: '#8a8566',
  ember: '#ff7a2a', hot: '#ffd25a', dark: '#17110f',
};
/** What each paint is, in the town and on what lies about it (dress.js; the ground has a rule: groundMade). Ash lies like sand; the roofs' tiles are sooty and have no shine left (`tile` has); doorways, paper and embers are only their colour. */
export const MADE = paints({
  stone: [C.stone, C.stoneDark, C.cope, C.flag, C.flag2, C.rock, C.rockDark, C.scorch], sand: [C.ash, C.ash2], plaster: [C.wall, C.soot], wood: [C.timber, C.timberDark, C.char],
  masonry: [C.tile, C.tile2, C.tileDark], brass: [C.bronze, C.bronzeDark], iron: [C.iron], cloth: [C.cloth, C.cloth2], grass: [C.dead], plain: [C.paper, C.dark, C.ember, C.hot],
});
const SCORCH = new THREE.Color(C.scorch), EMBER = new THREE.Color(C.ember);

const box = (w, h, d, sx = 1, sy = 1, sz = 1) => new THREE.BoxGeometry(w, h, d, sx, sy, sz);
/** A number from 0 to 1 that is always the same for the same (a, b). */
const dice = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ ground
/** Where the lava runs down the hill from the peak to the cliff over the yard: its middle at z, and how wide it is there. */
export function hillStream(z) {
  const P = SALT.peak, LV = SALT.lava, z1 = SALT.town.z0, k = Math.max(0, Math.min(1, (z - P.z) / (z1 - P.z)));
  return { x: P.x + ((LV.x0 + LV.x1) / 2 - P.x) * smooth(k) + 1.6 * Math.sin(k * 7) * (1 - k), half: 1.4 + (LV.x1 - LV.x0 - 2.8) / 2 * k };
}
/** The ground as it is drawn at (x, z): under the hill's cut faces it is their tops, so the hill runs into them. */
function drawnGround(x, z) {
  if (!inTown(x, z)) return saltGround(x, z);
  if (Math.abs(x) < SALT.side + 0.5 && z > SALT.rows.yard.z0 - 0.5) return 0.4;
  const row = Object.values(SALT.rows).find((r) => z >= r.z0 && z < r.z1);
  return (row || SALT.rows.yard).cliff - 0.3;
}
/** A colour for the ground at (x, z), `h` high, where it rises `slope` in one. */
function tint(c, x, z, h, slope) {
  const n = noise2(x * 0.12, z * 0.12, 3), P = SALT.peak, top = Math.hypot(x - P.x, z - P.z);
  if (h < 0.2) return c.set(C.wet);
  if (h < 1.4 && slope < 0.5) return c.set(n > 0.2 ? C.ashDark : C.strand);
  c.set(slope > 1.1 ? (n > 0 ? C.rock : C.rockDark) : n > 0.25 ? C.ash : n < -0.3 ? C.ashDark : C.ash2);
  // burnt black near the top and beside the stream, with the glow of what runs there
  const S = z < SALT.town.z0 + 1 && z > P.z - 2 ? hillStream(z) : null, by = S ? Math.abs(x - S.x) - S.half : 99;
  const burn = Math.max(smooth(1 - (top - 5) / 12), smooth(1 - by / 5));
  c.lerp(SCORCH, burn * 0.85);
  if (top < 6 || by < 1) c.lerp(EMBER, 0.35 * Math.max(smooth(1 - top / 6), smooth(1 - by)));
  return c;
}
/** …and what it is made of there (dress.js). The strand is mud and cinders: `sand` is wet where the sea has been, and so dark a one mirrored the sky as a blue border. */
const groundMade = (h, slope) => (slope > 1.1 ? 'stone' : h < 1.4 ? 'earth' : 'sand');
/** The island's ground: a grid, coloured by what it is. */
export function groundGeometry() {
  const E = 112, S = 2, n = Math.round((2 * E) / S) + 1, hs = new Float32Array(n * n);
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), c = new THREE.Color(), made = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hs[j * n + i] = drawnGround(-E + i * S, -E + j * S);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = -E + i * S, z = -E + j * S, h = hs[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const hx = hs[j * n + Math.min(n - 1, i + 1)] - hs[j * n + Math.max(0, i - 1)], hz = hs[Math.min(n - 1, j + 1) * n + i] - hs[Math.max(0, j - 1) * n + i];
    const slope = Math.hypot(hx, hz) / (2 * S);
    tint(c, x, z, h, slope);
    made.push(groundMade(h, slope));
    const v = 1 + noise2(x * 0.45, z * 0.45, 9) * 0.04;
    col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
  }
  const idx = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, cc = a + n, d = cc + 1;
    if (hs[a] < -3.3 && hs[b] < -3.3 && hs[cc] < -3.3 && hs[d] < -3.3) continue;
    if ([a, b, cc, d].every((q) => hs[q] === 0.4)) continue; // (under the town)
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  dress([g], (i) => made[i], 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ------------------------------------------------------------------ masonry
/** Drifts of ash on a flat top: low mounds, more of them along its back (north) edge. */
function drifts(b, n, seed, y = b.top) {
  const P = [];
  for (let k = 0; k < n; k++) {
    const x = b.x0 + 1 + dice(seed, k) * (b.x1 - b.x0 - 2), back = dice(seed + 1, k) ** 2, z = b.z0 + 0.8 + back * (b.z1 - b.z0 - 1.6), r = 0.8 + dice(seed + 2, k) * 1.6;
    P.push(part(new THREE.SphereGeometry(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), k % 3 ? C.ash : C.ash2, { x, y: y - 0.02, z, sy: 0.07 + 0.05 * dice(seed + 3, k) }));
  }
  return P;
}
/** A terrace: its retaining wall in courses with a coping, and ash lying on top (the square: its flags showing through). */
function terraceParts(b, n) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, lo = Math.max(b.y0, b.top - 7), H = b.top - lo, P = [];
  P.push(part(box(w, H, d), C.stone, { x: b.cx, y: lo + H / 2, z: b.cz, c2: C.stoneDark, split: 0.35, soft: 0.3 }));
  // courses on the faces you see (the south one, and the one over the stream)
  for (let y = b.top - 0.75; y > lo + 0.3; y -= 0.75) {
    P.push(part(box(w + 0.04, 0.05, 0.06), C.stoneDark, { x: b.cx, y, z: b.z1 + 0.01 }));
    P.push(part(box(0.06, 0.05, d + 0.04), C.stoneDark, { x: b.x0 < -SALT.side + 1 ? b.x1 + 0.01 : b.x0 - 0.01, y, z: b.cz }));
  }
  for (let x = b.x0 + 0.6, k = 0; x < b.x1 - 0.5; x += 1.2, k++) P.push(part(box(1.14, 0.16, 0.5), k % 2 ? C.cope : C.stone, { x, y: b.top - 0.06, z: b.z1 - 0.23 }));
  if (b.look === 'square') {
    // flags, two greys, a few lifted or gone
    for (let x = b.x0 + 1, i = 0; x < b.x1 - 0.5; x += 2, i++) for (let z = b.z0 + 1, j = 0; z < b.z1 - 0.9; z += 2, j++) {
      const k = dice(i + n * 7, j);
      if (k < 0.08) continue;
      P.push(part(box(1.92, 0.05, 1.92), (i + j) % 2 ? C.flag : C.flag2, { x, y: b.top - 0.012 - (k > 0.9 ? 0.012 : 0), z }));
    }
    P.push(...drifts(b, Math.round(w * d / 26), n * 13 + 1));
  } else {
    P.push(part(box(w - 0.3, 0.05, d - 0.55), C.ash2, { x: b.cx, y: b.top - 0.02, z: b.cz - 0.2 }));
    P.push(...drifts(b, Math.round(w * d / 14), n * 13 + 1));
  }
  return P;
}
/** The hill's cut face: rock, roughly dressed, ash on its top. */
function cliffParts(b, n) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, lo = Math.max(b.y0, 0.5), H = b.top - lo;
  const g = jitter(box(w, H, d, Math.max(1, Math.round(w / 3)), Math.max(2, Math.round(H / 2.5)), Math.max(1, Math.round(d / 3))), 0.22, 40 + n);
  return [...dress([part(g, C.rock, { x: b.cx, y: lo + H / 2, z: b.cz, c2: C.rockDark, split: 0.5, soft: 0.45 })], 'stone'), part(box(w + 0.2, 0.12, d + 0.2), C.ash2, { x: b.cx, y: b.top + 0.03, z: b.cz })];
}
/** A stretch of the old dock: planks across two stringers, on piles. */
function dockParts(b, n) {
  const P = [], len = b.z1 - b.z0;
  for (let z = b.z0 + 0.25, k = 0; z < b.z1 - 0.1; z += 0.5, k++) {
    const gone = dice(n * 5, k) < 0.04;
    if (!gone) P.push(part(box(4, 0.1, 0.44), k % 3 ? C.timber : C.timberDark, { x: b.cx + (dice(n, k) - 0.5) * 0.12, y: b.top - 0.05, z, ry: (dice(n + 1, k) - 0.5) * 0.05 }));
  }
  for (const s of [-1, 1]) P.push(part(box(0.24, 0.3, len), C.timberDark, { x: b.cx + s * 1.5, y: b.top - 0.26, z: b.cz }));
  for (let z = b.z0 + 0.6; z < b.z1; z += 3.3) for (const s of [-1, 1]) P.push(part(new THREE.CylinderGeometry(0.2, 0.24, b.top + 2.4, 7), C.timberDark, { x: b.cx + s * 1.78, y: (b.top - 2.2) / 2 + 0.1, z }));
  return P;
}
/** A roof of the lowest row, buried to the eaves: a crown of tiles you can stand on, a skirt of eaves, what shows of its walls, ash against them, a chimney behind. */
function roofParts(b, n) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, P = [], floor = SALT.rows.quay.top, back = b.z0 <= SALT.rows.quay.z0 + 0.01;
  P.push(part(box(w, 0.3, d), n % 2 ? C.tile : C.tile2, { x: b.cx, y: b.top - 0.15, z: b.cz, c2: C.tileDark, split: 0.3 }));
  for (let z = b.z0 + 0.5; z < b.z1 - 0.2; z += 0.62) P.push(part(box(w + 0.02, 0.035, 0.07), C.tileDark, { x: b.cx, y: b.top + 0.002, z }));
  P.push(part(box(w + 0.1, 0.1, 0.22), C.tileDark, { x: b.cx, y: b.top + 0.03, z: b.cz }));
  // the eaves: a short skirt on every side that is open (short, because nothing holds you up on it)
  const fall = 0.42, run = 0.34, L = Math.hypot(fall, run), a = Math.atan2(fall, run);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (dz < 0 && back) continue; // (against the wall behind)
    const along = (dx ? d : w) + 0.3;
    P.push(part(box(dx ? L : along, 0.14, dx ? along : L), n % 2 ? C.tile2 : C.tile, { x: b.cx + dx * (w / 2 + run / 2 - 0.03), y: b.top - fall / 2 - 0.06, z: b.cz + dz * (d / 2 + run / 2 - 0.03), rz: -dx * a, rx: dz * a, c2: C.tileDark, split: 0.3 }));
  }
  // what shows of the walls under them, and the ash against them
  const wallH = b.top - 0.25 - (floor - 0.3);
  P.push(part(box(w - 0.04, wallH, d - 0.04), C.soot, { x: b.cx, y: floor - 0.3 + wallH / 2, z: b.cz, c2: C.wall, split: 0.6, soft: 0.35 }));
  if (wallH > 2.6) for (let x = b.x0 + 1; x < b.x1 - 0.5; x += 2) P.push(part(box(0.8, 0.9, 0.06), C.dark, { x, y: b.top - 1.5, z: b.z1 + 0.0 }));
  for (const [fx, fz, r] of [[0.25, 1, 1.5], [0.8, 1, 1.1], [0, 0.4, 1.2], [1, 0.6, 1.2]]) {
    P.push(part(new THREE.SphereGeometry(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), fx > 0.5 ? C.ash2 : C.ash, { x: b.x0 + w * fx, y: floor - 0.02, z: b.z0 + d * fz, sy: Math.min(0.3, (b.top - floor) * 0.3) / r * 1.2 }));
  }
  if (b.stack) {
    const h = b.stack.top - floor;
    P.push(part(box(0.76, h, 0.76), C.stone, { x: b.stack.x, y: floor + h / 2, z: b.stack.z, c2: C.soot, split: 0.7, soft: 0.3 }));
    P.push(part(box(0.9, 0.14, 0.9), C.stoneDark, { x: b.stack.x, y: b.stack.top + 0.02, z: b.stack.z }));
  }
  return P;
}
/** A step of the broken stair: a block of stone, its tread worn pale, a corner gone. */
function stepParts(b, n) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, H = b.top - SALT.rows.first.top + 0.3;
  return [
    part(jitter(box(w, H, d, 2, 2, 2), 0.05, 60 + n), C.stone, { x: b.cx, y: b.top - H / 2 - 0.04, z: b.cz, c2: C.stoneDark, split: 0.4 }),
    part(box(w - 0.1, 0.07, d - 0.1), C.cope, { x: b.cx, y: b.top - 0.03, z: b.cz }),
    part(new THREE.DodecahedronGeometry(0.32, 0), C.stoneDark, { x: b.x0 + 0.3, y: SALT.rows.first.top + 0.2, z: b.z1 + 0.5 + 0.3 * dice(n, 4) }),
  ];
}
/** The bell tower's stump: dressed stone with pale quoins, a string course, a doorway choked with ash, ash on its top. */
function stumpParts(b) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, lo = SALT.rows.yard.top - 0.2, H = b.top - lo, P = [];
  P.push(part(box(w, H, d), C.stone, { x: b.cx, y: lo + H / 2, z: b.cz, c2: C.stoneDark, split: 0.3, soft: 0.3 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = lo + 0.3, k = 0; y < b.top - 0.2; y += 0.6, k++) {
    P.push(part(box(k % 2 ? 0.9 : 0.6, 0.52, k % 2 ? 0.6 : 0.9), C.cope, { x: b.cx + sx * (w / 2 - (k % 2 ? 0.42 : 0.27)), y: y + 0.26, z: b.cz + sz * (d / 2 - (k % 2 ? 0.27 : 0.42)), sx: 1.03, sz: 1.03 }));
  }
  P.push(part(box(w + 0.2, 0.2, d + 0.2), C.cope, { x: b.cx, y: lo + H * 0.62, z: b.cz }));
  P.push(part(box(1.5, 2.3, 0.1), C.dark, { x: b.cx, y: lo + 1.2, z: b.z1 + 0.02 }), part(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12), C.dark, { x: b.cx, y: lo + 2.35, z: b.z1 + 0.02, rx: Math.PI / 2 }));
  P.push(part(new THREE.SphereGeometry(1.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.ash, { x: b.cx, y: lo, z: b.z1 + 0.5, sy: 0.5 }));
  P.push(part(box(w - 0.2, 0.06, d - 0.2), C.ash2, { x: b.cx, y: b.top - 0.02, z: b.cz }), ...drifts(b, 4, 91));
  return P;
}
/** A wall still standing on the stump (or a wall across a terrace): courses, and a broken top. */
function wallParts(b, n) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, H = b.top - b.y0, P = [], long = w > d;
  P.push(part(box(w, H - 0.5, d), C.stone, { x: b.cx, y: b.y0 + (H - 0.5) / 2, z: b.cz, c2: C.stoneDark, split: 0.3 }));
  const len = long ? w : d, m = Math.max(2, Math.round(len / 1.1));
  for (let k = 0; k < m; k++) {
    const h = 0.25 + 0.5 * dice(n * 3, k), at = -len / 2 + (k + 0.5) * (len / m);
    P.push(part(box(long ? len / m : w, h, long ? d : len / m), k % 2 ? C.stone : C.cope, { x: b.cx + (long ? at : 0), y: b.top - 0.5 + h / 2, z: b.cz + (long ? 0 : at) }));
  }
  return P;
}

/** The parts of one of the layout's blocks (`n`: which, for what differs between them). */
export function blockParts(b, n) {
  switch (b.look) {
    case 'quay': case 'first': case 'square': case 'yard': return terraceParts(b, n);
    case 'bed': return [part(box(b.x1 - b.x0, 6, b.z1 - b.z0), C.scorch, { x: b.cx, y: b.top - 3, z: b.cz })];
    case 'cliff': return cliffParts(b, n);
    case 'dock': return dockParts(b, n);
    case 'roof': return roofParts(b, n);
    case 'step': return stepParts(b, n);
    case 'stump': return stumpParts(b);
    case 'wall': case 'stumpWall': return wallParts(b, n);
    default: return [];
  }
}

// ------------------------------------------------------------------- houses
/** What is left of a house: its walls, sooted from the top down, their tops broken; window holes; burnt beams; ash inside. */
export function houseParts(H, n) {
  const P = [], t = 0.5, w = H.x1 - H.x0, d = H.z1 - H.z0, y = H.floor, open = H.open || '';
  const wall = (x0, z0, x1, z1, h, k) => {
    const ww = x1 - x0, dd = z1 - z0, long = ww > dd, len = long ? ww : dd;
    P.push(part(box(ww, h, dd), C.soot, { x: (x0 + x1) / 2, y: y + h / 2, z: (z0 + z1) / 2, c2: C.wall, split: 0.72, soft: 0.25 }));
    // the broken top
    const m = Math.max(2, Math.round(len / 1.3));
    for (let i = 0; i < m; i++) {
      const hh = 0.9 * dice(n * 11 + k, i), at = -len / 2 + (i + 0.5) * (len / m);
      if (hh > 0.25) P.push(part(box(long ? len / m : ww, hh, long ? dd : len / m), C.soot, { x: (x0 + x1) / 2 + (long ? at : 0), y: y + h + hh / 2 - 0.02, z: (z0 + z1) / 2 + (long ? 0 : at) }));
    }
    // a window hole or two
    if (len > 3 && h > 2.2) for (let i = 0; i < Math.floor(len / 3.2); i++) {
      const at = -len / 2 + 1.6 + i * 3.2;
      P.push(part(box(long ? 0.9 : ww + 0.04, 1, long ? dd + 0.04 : 0.9), C.dark, { x: (x0 + x1) / 2 + (long ? at : 0), y: y + 1.6, z: (z0 + z1) / 2 + (long ? 0 : at) }));
    }
  };
  if (!open.includes('n')) wall(H.x0, H.z0, H.x1, H.z0 + t, H.h, 0);
  if (!open.includes('w')) wall(H.x0, H.z0, H.x0 + t, H.z1, H.h * 0.8, 1);
  if (!open.includes('e')) wall(H.x1 - t, H.z0, H.x1, H.z1, H.tall?.includes('e') ? H.h : H.h * 0.65, 2);
  if (!open.includes('s')) {
    if (H.door) { wall(H.x0, H.z1 - t, H.door[0], H.z1, H.h * 0.7, 3); wall(H.door[1], H.z1 - t, H.x1, H.z1, H.h * 0.5, 4); } else wall(H.x0, H.z1 - t, H.x1, H.z1, H.h * 0.6, 3);
  }
  // burnt beams, fallen in against the back wall (not where a stair goes up it), and the ash that came through the roof
  if (H.stair) {
    P.push(part(new THREE.SphereGeometry(1.6, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.ash, { x: H.x0 + 1.9, y: y - 0.02, z: H.z1 - 1.6, sy: 0.22 }));
    P.push(part(box(0.22, 0.22, 2.6), C.char, { x: H.x0 + 1.4, y: y + 0.35, z: H.z1 - 1.9, rx: -0.2, ry: 1.2 }));
    return P;
  }
  for (let k = 0; k < 2; k++) {
    const x = H.x0 + w * (0.3 + 0.4 * k), len = Math.min(d - 0.8, 3.6);
    P.push(part(box(0.22, 0.22, len), C.char, { x, y: y + H.h * 0.42, z: H.z0 + 0.5 + len * 0.42, rx: -0.6 - 0.15 * k, ry: (k - 0.5) * 0.5 }));
  }
  P.push(part(new THREE.SphereGeometry(Math.min(w, d) * 0.42, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.ash, { x: H.x0 + w * 0.45, y: y - 0.02, z: H.z0 + d * 0.4, sy: 0.22 }));
  if (H.sign) {
    // the harbour office's board, by its door
    const x = H.door[1] + 0.7;
    P.push(part(box(1.1, 0.7, 0.08), C.timberDark, { x, y: y + 1.9, z: H.z1 + 0.05 }), part(box(0.92, 0.5, 0.05), C.paper, { x, y: y + 1.9, z: H.z1 + 0.09 }));
    for (const dy of [0.12, 0, -0.12]) P.push(part(box(0.6, 0.035, 0.02), C.soot, { x, y: y + 1.9 + dy, z: H.z1 + 0.12 }));
  }
  return P;
}

// ------------------------------------------------------------------- things
/** The bell, on its side in the ash where the belfry came down, its headstock beside it. */
function bellParts(B) {
  const P = [], at = (g, color, t) => { const q = part(g, color, t); q.rotateZ(-1.2); q.rotateY(B.rot); q.translate(B.x, B.y + 0.62, B.z); return q; };
  P.push(at(new THREE.CylinderGeometry(0.36, 0.74, 1.05, 14, 3, true), C.bronze, { c2: C.bronzeDark, split: 0.35, soft: 0.3 }));
  P.push(at(new THREE.SphereGeometry(0.37, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.bronze, { y: 0.52 }));
  P.push(at(new THREE.TorusGeometry(0.74, 0.06, 6, 16), C.bronzeDark, { y: -0.52, rx: Math.PI / 2 }));
  P.push(at(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 14), C.dark, { y: -0.5 }));
  P.push(at(new THREE.SphereGeometry(0.14, 8, 6), C.iron, { y: -0.5 }));
  P.push(part(box(1.9, 0.26, 0.3), C.timberDark, { x: B.x + 0.4, y: B.y + 0.13, z: B.z - 1.15, ry: 0.4 }));
  P.push(part(new THREE.SphereGeometry(0.9, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.ash, { x: B.x + 0.3, y: B.y - 0.02, z: B.z + 0.3, sy: 0.25 }));
  return P;
}
/** The hull that was on the stocks when the mountain woke: her keel, her ribs, burnt at the bow; and the shipwright's shed. */
function yardParts(L) {
  const P = [], H = L.hull, S = L.shed, y = H.y, cz = (H.z0 + H.z1) / 2, len = H.x1 - H.x0;
  P.push(part(box(len, 0.3, 0.34), C.timberDark, { x: (H.x0 + H.x1) / 2, y: y + 0.65, z: cz }));
  for (let x = H.x0 + 1.2; x < H.x1 - 0.6; x += 2.6) P.push(part(box(0.3, 0.5, 3.2), C.timber, { x, y: y + 0.25, z: cz }));
  // her sternpost, and what the fire left of her stem
  P.push(part(box(0.26, 2.4, 0.3), C.timberDark, { x: H.x0 + 0.3, y: y + 1.8, z: cz, rz: 0.2 }), part(box(0.26, 1.5, 0.3), C.char, { x: H.x1 - 0.3, y: y + 1.3, z: cz, rz: -0.5 }));
  for (let x = H.x0 + 0.7, k = 0; x < H.x1 - 0.3; x += 1.25, k++) {
    const f = (x - H.x0) / len, wide = 1.9 * Math.sin(Math.PI * Math.min(1, 0.12 + f * 0.95)) ** 0.6, burnt = f > 0.62, tall = (burnt ? 0.5 + 0.5 * dice(k, 2) : 1) * 1.7;
    for (const s of [-1, 1]) {
      P.push(part(box(0.16, 0.16, wide), burnt ? C.char : C.timber, { x, y: y + 0.95, z: cz + s * wide * 0.48, rx: s * 0.42 }));
      P.push(part(box(0.16, tall, 0.16), burnt ? C.char : C.timber, { x, y: y + 1.25 + tall / 2 - 0.1, z: cz + s * (wide * 0.94 + 0.2), rx: s * 0.3 }));
    }
  }
  // the shed: boards, a lean-to roof, its door barred
  const w = S.x1 - S.x0, d = S.z1 - S.z0, cx = (S.x0 + S.x1) / 2, sz = (S.z0 + S.z1) / 2;
  P.push(part(box(w, S.h, d), C.timber, { x: cx, y: S.y + S.h / 2, z: sz, c2: C.timberDark, split: 0.25 }));
  for (let x = S.x0 + 0.5; x < S.x1 - 0.2; x += 0.55) P.push(part(box(0.04, S.h, 0.04), C.timberDark, { x, y: S.y + S.h / 2, z: S.z1 + 0.01 }));
  P.push(part(box(w + 0.6, 0.14, d + 0.7), C.tile2, { x: cx, y: S.y + S.h + 0.22, z: sz + 0.1, rx: 0.14, c2: C.tileDark, split: 0.3 }));
  P.push(part(box(1.1, 2, 0.06), C.timberDark, { x: S.x0 + 1.2, y: S.y + 1, z: S.z1 + 0.03 }), part(box(1.4, 0.12, 0.08), C.iron, { x: S.x0 + 1.2, y: S.y + 1.1, z: S.z1 + 0.07 }));
  P.push(part(new THREE.SphereGeometry(1.6, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.ash, { x: cx, y: S.y + S.h + 0.2, z: sz, sy: 0.14 }));
  return P;
}
/** The square's well and its fallen stalls; the quay's bollards; and what the refugees' things lie by. */
function smallParts(L) {
  const P = [], W = L.well;
  P.push(part(new THREE.CylinderGeometry(W.r, W.r + 0.1, 0.9, 12, 1, true), C.stone, { x: W.x, y: W.y + 0.45, z: W.z, c2: C.stoneDark, split: 0.4 }));
  P.push(part(new THREE.TorusGeometry(W.r - 0.08, 0.16, 5, 12), C.cope, { x: W.x, y: W.y + 0.9, z: W.z, rx: Math.PI / 2 }), part(new THREE.CylinderGeometry(W.r - 0.2, W.r - 0.2, 0.05, 12), C.ash, { x: W.x, y: W.y + 0.7, z: W.z }));
  for (const s of [-1, 1]) P.push(part(box(0.16, 1.5, 0.16), C.char, { x: W.x + s * (W.r - 0.1), y: W.y + 1.6, z: W.z, rz: s * 0.12 }));
  L.stalls.forEach((s, k) => {
    const at = (g, color, t = {}) => { const q = part(g, color, t); q.rotateY(s.rot); q.translate(s.x, s.y, s.z); return q; };
    P.push(at(box(2.5, 0.1, 1.5), C.timber, { y: 0.9, rz: 0.08 * (k % 2 ? 1 : -1) }));
    for (const [dx, dz] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) P.push(at(box(0.12, 0.9, 0.12), C.timberDark, { x: dx, y: 0.45, z: dz }));
    // its awning, down over one end
    P.push(at(box(2.7, 0.05, 1.9), k % 2 ? C.cloth : C.cloth2, { x: 0.5, y: 0.75, z: 0.5, rz: -0.45, rx: 0.25 }), at(box(0.1, 2.2, 0.1), C.char, { x: -1.3, y: 0.5, z: 0.9, rz: 1.1 }));
  });
  for (const b of L.bollards) P.push(part(new THREE.CylinderGeometry(0.22, 0.28, 0.75, 8), C.stoneDark, { x: b.x, y: b.y + 0.37, z: b.z }), part(new THREE.SphereGeometry(0.3, 8, 5), C.stone, { x: b.x, y: b.y + 0.78, z: b.z, sy: 0.6 }));
  for (const q of L.props) {
    const top = q.y + q.h;
    if (q.kind === 'frame') {
      // a cold frame, its glass gone, and the bed beside it: rows of what was planted
      P.push(part(box(q.hx * 2, q.h, q.hz * 2), C.timber, { x: q.x, y: q.y + q.h / 2, z: q.z, c2: C.timberDark, split: 0.4 }), part(box(q.hx * 2 - 0.2, 0.04, q.hz * 2 - 0.2), C.rockDark, { x: q.x, y: top + 0.01, z: q.z }));
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.push(part(new THREE.ConeGeometry(0.07, 0.3, 4), C.dead, { x: q.x - 1.3 + i * 0.85, y: q.y + 0.13, z: q.z + 2.4 + j * 0.6, rz: (dice(i, j) - 0.5) * 0.8 }));
      P.push(part(box(3.6, 0.1, 2.1), C.rockDark, { x: q.x, y: q.y, z: q.z + 3 }));
    } else if (q.kind === 'desk') {
      P.push(part(box(q.hx * 2, 0.1, q.hz * 2), C.timber, { x: q.x, y: top - 0.05, z: q.z }), part(box(q.hx * 2 - 0.2, q.h - 0.1, q.hz * 2 - 0.15), C.timberDark, { x: q.x, y: q.y + (q.h - 0.1) / 2, z: q.z }));
      P.push(part(box(0.5, 0.02, 0.36), C.paper, { x: q.x - 0.3, y: top + 0.01, z: q.z, ry: 0.3 }), part(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), C.paper, { x: q.x + 0.4, y: top + 0.05, z: q.z, rz: Math.PI / 2, ry: 0.5 }));
    } else {
      P.push(part(box(q.hx * 2, 0.12, q.hz * 2), C.timber, { x: q.x, y: top - 0.06, z: q.z }));
      for (const s of [-1, 1]) P.push(part(box(0.14, q.h - 0.1, q.hz * 2 - 0.1), C.timberDark, { x: q.x + s * (q.hx - 0.2), y: q.y + (q.h - 0.1) / 2, z: q.z }));
      P.push(part(box(0.5, 0.08, 0.1), C.iron, { x: q.x - 0.4, y: top + 0.04, z: q.z, ry: 0.4 }), part(box(0.1, 0.3, 0.1), C.timberDark, { x: q.x + 0.5, y: top + 0.15, z: q.z }));
    }
  }
  // the dock's last piles, standing by themselves past its end
  const D = L.dock[1];
  for (let k = 0; k < 4; k++) P.push(part(new THREE.CylinderGeometry(0.2, 0.24, 3.4 - k * 0.3, 7), C.timberDark, { x: D.cx + (k % 2 ? 1.78 : -1.78), y: 0.6 - k * 0.15, z: D.z1 + 1.6 + Math.floor(k / 2) * 3.2, rz: (dice(k, 9) - 0.5) * 0.2 }));
  return P;
}
/** Everything that is neither masonry nor a house's walls. */
export const thingParts = (L) => [...bellParts(L.bell), ...yardParts(L), ...smallParts(L)];

/** The thin spires the crumbling caps sit on, in the lava: rock, glowing where they stand in it. */
export function spireParts(L) {
  return dress(L.spires.map((s, k) => part(jitter(new THREE.CylinderGeometry(s.r * 0.8, s.r * 1.3, s.y1 - s.y0, 6, 3), 0.05, 70 + k), C.rock, { x: s.x, y: (s.y0 + s.y1) / 2, z: s.z, c2: C.ember, split: 0.12, soft: 0.1 })), 'stone');
}

// --------------------------------------------------------------------- lava
const TILE = 7; // metres of lava one repeat of its texture covers, as on any volcanic island
function quads(list) {
  const pos = [], uv = [], idx = [];
  for (const q of list) {
    const b = pos.length / 3;
    for (const [x, y, z, u, v] of q) { pos.push(x, y, z); uv.push(u, v); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
/**
 * The lava: `flat`, the stream lying in its bed on each terrace, across the strand and down the hill;
 * `falls`, where it pours from one to the next (their texture runs down them, v along the fall).
 */
export function lavaGeometry(L) {
  const LV = SALT.lava, flat = [], falls = [], x0 = LV.x0 - 0.1, x1 = LV.x1 + 0.1;
  const levels = L.pools.slice().sort((a, b) => b.y - a.y); // from the yard down to the strand
  // a fall: over the lip at `z`, then down the face before it
  const pour = (y1, y0, z) => {
    const v = (y1 - y0) / TILE;
    falls.push([[x0, y1, z - 0.3, 0, 0], [x0, y1 - 0.12, z + 0.1, 0, 0.06], [x1, y1 - 0.12, z + 0.1, 1.1, 0.06], [x1, y1, z - 0.3, 1.1, 0]]);
    falls.push([[x0, y1 - 0.12, z + 0.1, 0, 0.06], [x0, y0 - 0.1, z + 0.16, 0, 0.06 + v], [x1, y0 - 0.1, z + 0.16, 1.1, 0.06 + v], [x1, y1 - 0.12, z + 0.1, 1.1, 0.06]]);
  };
  for (const q of levels) {
    const sea = q.floor < -1, z1 = sea ? SALT.hz - 0.6 : q.z1;
    flat.push([[x0, q.y, q.z0, x0 / TILE, q.z0 / TILE], [x0, q.y, z1, x0 / TILE, z1 / TILE], [x1, q.y, z1, x1 / TILE, z1 / TILE], [x1, q.y, q.z0, x1 / TILE, q.z0 / TILE]]);
    // (across the strand it runs out over the shore and into the sea)
    if (sea) falls.push([[x0, q.y, z1, 0, 0], [x0, -0.5, z1 + 2.2, 0, 0.3], [x1, -0.5, z1 + 2.2, 1.1, 0.3], [x1, q.y, z1, 1.1, 0]]);
  }
  for (let i = 1; i < levels.length; i++) {
    const hi = levels[i - 1], lo = levels[i];
    pour(hi.y, lo.y, hi.z1);
  }
  // down the hill, and over the cliff behind the yard
  const top = levels[0], cliff = SALT.rows.yard.cliff;
  pour(cliff + 0.14, top.y, SALT.rows.yard.z0);
  let prev = null;
  for (let z = SALT.peak.z; z <= SALT.rows.yard.z0 + 0.01; z += 1.5) {
    const S = hillStream(z), inside = z > SALT.town.z0, y = (a) => (inside ? cliff : saltGround(a, z)) + 0.14;
    const row = { z, a: S.x - S.half, b: S.x + S.half, ya: y(S.x - S.half), yb: y(S.x + S.half) };
    if (prev) falls.push([[prev.a, prev.ya, prev.z, 0, prev.z / TILE], [row.a, row.ya, row.z, 0, row.z / TILE], [row.b, row.yb, row.z, 1.1, row.z / TILE], [prev.b, prev.yb, prev.z, 1.1, prev.z / TILE]]);
    prev = row;
  }
  return { flat: quads(flat), falls: quads(falls) };
}
/** The glowing lips of the stream's banks, and the pool at the peak: unlit, so they light the town after dark. */
export function glowParts(L) {
  const P = [], LV = SALT.lava;
  for (const q of L.pools) {
    if (q.floor < -1) continue;
    for (const x of [LV.x0 + 0.05, LV.x1 - 0.05]) P.push(part(box(0.14, 0.34, q.z1 - q.z0 - 0.1), C.ember, { x, y: q.y + 0.12, z: (q.z0 + q.z1) / 2, c2: C.hot, split: 0.5, soft: 0.4 }));
  }
  P.push(part(new THREE.CylinderGeometry(4.2, 4.2, 0.2, 14), C.ember, { x: SALT.peak.x, y: saltGround(SALT.peak.x, SALT.peak.z) + 0.25, z: SALT.peak.z }));
  return P;
}
