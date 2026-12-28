// The look of Frostspire's walkable level: the ground's colours (shingle,
// snow, the glacier's blue ice), the spire and the Tooth (dark rock sheathed
// in ice), what you stand on (most of it cold-art.js's frost ledges and
// shelves of ice, plus the steps cut in the snow, the ice pillars, the bridge
// and the caps round the Tooth), grandfather's camp on the beach and his high
// camp on the balcony, the ice cave, his fixed ropes, and on the summit the
// block of clear ice with the journal in it, and the ice slide (the tongue
// it leaves from, the frozen fall, the heap it lands on). Everything is built straight
// into spire space as vertex-coloured parts, to be merged into a few meshes by
// frostspire.js. The layout is frostspire-layout.js.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { noise2, lerp, TAU } from '../util.js';
import { FROST, spireR, groundH } from './frostspire-layout.js';
import { frostLedgeParts, iceShelfParts } from './cold-art.js';
import { slideAt } from './slide.js';
import { paints } from '../dress.js';

export const C = {
  shingle: '#cfd2d2', shingle2: '#b9bfc2', wet: '#a7afb4', seabed: '#8a9aa6',
  snow: '#f4f8ff', snow2: '#e6edf7', snowShade: '#cfdcec', snowBlue: '#b9cbe2',
  ice: '#c4e9f6', iceDeep: '#78b9d8', iceLight: '#ecfaff', iceEdge: '#9ad1ea', glacier: '#a9d8ec',
  rock: '#6f7b8a', rockDark: '#4f5b6b', rockTop: '#8d97a3',
  canvas: '#d9cba6', canvas2: '#bfae86', plank: '#b98a52', plank2: '#8f6a3e', rope: '#a8875a', iron: '#3b3f45', iron2: '#565c64',
  blanket: '#8a4a3a', paper: '#efe3c4', leather: '#7a4a24', ink: '#2b2430', tin: '#9aa3ad',
};
// a tower's rock from its foot to its top
const TONES = ['#56637a', '#6f7f96', '#8ea6bf', '#a9cbe0', '#c4e9f6'];
/** What each paint is, on what you stand on and what people left (dress.js; the ground has a rule: groundMade). The towers are rock at the foot and all ice at the top. */
export const MADE = paints({
  snow: [C.snow, C.snow2, C.snowShade, C.snowBlue], ice: [C.ice, C.iceDeep, C.iceLight, C.iceEdge, C.glacier, TONES[3], TONES[4]],
  stone: [C.rock, C.rockDark, C.rockTop, TONES[0], TONES[1], TONES[2]], wood: [C.plank, C.plank2], cloth: [C.canvas, C.canvas2, C.blanket, C.leather],
  rope: [C.rope, '#d9c08a'], iron: [C.iron, C.iron2, C.tin], plain: [C.paper, C.ink],
});
const SNOW2 = new THREE.Color(C.snow2), SHADE = new THREE.Color(C.snowShade), GLACIER = new THREE.Color(C.glacier), ICE = new THREE.Color(C.iceEdge);

const box = (x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.BoxGeometry(x, y, z, sx, sy, sz);
const mound = (r, sy = 0.45) => new THREE.SphereGeometry(r, 8, 4, 0, TAU, 0, Math.PI / 2).scale(1, sy, 1);

/** The ground colour at a point, for the terrain mesh. `slope`: how steep (rise over run); `tag`: the grid's surface there. */
export function groundColour(c, x, z, h, slope, tag) {
  const n = noise2(x * 0.11, z * 0.11, 5);
  if (h < -0.4) return c.set(C.seabed);
  if (tag === 'sand') return h < 0.3 ? c.set(C.wet) : c.set(n > 0.1 ? C.shingle2 : C.shingle).lerp(SNOW2, h > 0.9 && n < -0.2 ? 0.7 : 0);
  c.set(C.snow).lerp(SNOW2, n > 0.2 ? 0.8 : 0);
  // the banks between the terraces: wind-packed and blue in the shade
  if (slope > 0.25) c.lerp(SHADE, Math.min(1, (slope - 0.25) * 2.4));
  // the glacier: blue ice showing through the snow, in bands across the way up, and cracked
  if (Math.abs(x) < 7.5 && z < -10 && z > -44) {
    const k = (1 - Math.abs(x) / 7.5) * (Math.sin(z * 1.7 + x * 0.25 + n * 3) > 0.35 ? 0.75 : 0.18);
    c.lerp(GLACIER, k);
    if (Math.abs(Math.sin(z * 0.9 + x * 0.6)) < 0.06 && Math.abs(x) < 6) c.lerp(ICE, 0.7);
  }
  return c;
}
/** What the ground is made of there (dress.js): shingle on the beach, snow everywhere else. (The glacier too, its ice only a blue in the snow: mirrored, the bands across it came out as the saw-teeth of the ground's triangles.) */
export const groundMade = (h, tag) => (h < -0.4 || tag === 'sand' ? 'sand' : 'snow');

// ------------------------------------------------------------------ pieces
/** A local part turned by the piece's rot and moved to its centre (as in cold-art.js). */
function placed(geo, color, p, t = {}, extra = {}) {
  const g = part(geo, color, { ...t, ...extra });
  g.rotateY(p.rot || 0);
  g.translate(p.cx, 0, p.cz);
  return g;
}
const seedOf = (p) => Math.floor(Math.abs(p.cx * 13.1 + p.cz * 7.3)) % 997;

/** A step cut in the snow: a bracket of rock out of the wall, a tread of packed snow on it. */
function treadParts(p) {
  const w = p.hx * 2, d = p.hz * 2, seed = seedOf(p);
  return [
    placed(jitter(box(w, 0.42, d, 1, 1, 2), 0.04, seed), C.rock, p, { y: p.top - 0.3 }, { c2: C.rockDark, split: 0.5 }),
    placed(box(w + 0.03, 0.12, d + 0.04), C.snow, p, { y: p.top - 0.05 }, { c2: C.snowShade, split: 0.3 }),
    placed(new THREE.ConeGeometry(0.3, 0.5, 4), C.rockDark, p, { y: p.top - 0.72, z: 0.3, rx: Math.PI }),
  ];
}
/** The top of an ice pillar: a frozen fall standing against the wall, a cap of snow on it, the ice tapering away below. */
function pillarParts(p) {
  const seed = seedOf(p), P = [];
  P.push(placed(jitter(new THREE.CylinderGeometry(p.r * 0.98, p.r * 0.62, 2.4, 9, 2), 0.06, seed), C.ice, p, { y: p.top - 1.3 }, { c2: C.iceDeep, split: 0.5, soft: 0.3 }));
  P.push(placed(new THREE.ConeGeometry(p.r * 0.62, 3.2, 9), C.iceDeep, p, { y: p.top - 4.1, rx: Math.PI }, { c2: C.ice, split: 0.5, soft: 0.4 }));
  P.push(placed(new THREE.CylinderGeometry(p.r, p.r * 0.96, 0.16, 12), C.snow, p, { y: p.top - 0.08 }, { c2: C.snowShade, split: 0.3 }));
  for (let k = 0; k < 5; k++) {
    const a = seed + k * 1.3, len = 0.5 + 0.5 * Math.abs(Math.sin(seed + k * 2.1));
    P.push(placed(new THREE.ConeGeometry(0.08, len, 5), C.iceLight, p, { x: Math.cos(a) * p.r * 0.86, y: p.top - 0.2 - len / 2, z: Math.sin(a) * p.r * 0.86, rx: Math.PI }));
  }
  return P;
}
/** A broad shelf of rock under snow (the balcony, the shoulder): thick, with a wedge of rock beneath and icicles along its lip. */
function shelfParts(p) {
  const P = frostLedgeParts({ ...p, kind: 'ledge' }), w = p.hx * 2, d = p.hz * 2;
  P.push(placed(jitter(box(w * 0.92, 1.3, d * 0.8, 3, 1, 1), 0.12, seedOf(p) + 5), C.rockDark, p, { y: p.top - 1.1, z: 0.35 }, { c2: C.rock, split: 0.6 }));
  return P;
}
/** The bridge of ice: a long blue slab, deeper in the middle of its span, pale and scored on top, icicles down both sides. */
function bridgeParts(p) {
  const L = p.hx * 2, w = p.hz * 2, P = [];
  P.push(placed(jitter(box(L, 0.6, w, 8, 1, 2), 0.05, 31), C.ice, p, { y: p.top - 0.31 }, { c2: C.iceDeep, split: 0.5 }));
  P.push(placed(box(L * 0.99, 0.04, w * 0.94), C.iceLight, p, { y: p.top - 0.01 }));
  for (let i = 0; i < 5; i++) P.push(placed(box(L * 0.2, 0.012, 0.04), C.iceEdge, p, { x: -L * 0.38 + i * L * 0.19, y: p.top + 0.012, z: 0.5 * Math.sin(i * 2.3) }));
  // the arch beneath: thick at the ends, thin in the middle
  for (const s of [-1, 1]) P.push(placed(new THREE.ConeGeometry(1.0, L * 0.42, 5), C.iceDeep, p, { x: s * L * 0.3, y: p.top - 1.0, rz: s * (Math.PI / 2 - 0.22), sz: 0.9 }, { c2: C.ice, split: 0.5, soft: 0.4 }));
  for (const s of [-1, 1]) for (let x = -L / 2 + 0.5, i = 0; x < L / 2 - 0.3; x += 0.55 + 0.3 * Math.abs(Math.sin(i * 1.9)), i++) {
    const len = 0.3 + 0.7 * Math.abs(Math.sin(i * 2.7 + s));
    P.push(placed(new THREE.ConeGeometry(0.06 + len * 0.05, len, 5), i % 3 ? C.ice : C.iceLight, p, { x, y: p.top - 0.5 - len / 2, z: s * (p.hz - 0.08), rx: Math.PI }));
  }
  return P;
}
/** A cap of rock under snow standing out from the Tooth: one of the column tops round it. */
function capParts(p) {
  const seed = seedOf(p);
  return [
    placed(jitter(new THREE.CylinderGeometry(p.r * 0.97, p.r * 0.7, 0.5, 7, 1), 0.05, seed), C.rock, p, { y: p.top - 0.32 }, { c2: C.rockDark, split: 0.5 }),
    placed(new THREE.CylinderGeometry(p.r, p.r * 0.95, 0.14, 12), C.snow, p, { y: p.top - 0.07 }, { c2: C.snowShade, split: 0.3 }),
    placed(new THREE.ConeGeometry(p.r * 0.7, 1.6, 7), C.rockDark, p, { y: p.top - 1.35, rx: Math.PI }),
    placed(new THREE.ConeGeometry(0.07, 0.6, 5), C.iceLight, p, { x: p.r * 0.7, y: p.top - 0.5, rx: Math.PI }),
  ];
}
/** A tower's flat top: packed snow, drifted a little at the edge. */
function topParts(p) {
  return [
    placed(new THREE.CylinderGeometry(p.r, p.r * 1.02, p.thick, 14), C.snow, p, { y: p.top - p.thick / 2 }, { c2: C.iceEdge, split: 0.62, soft: 0.1 }),
    placed(jitter(new THREE.CylinderGeometry(p.r * 0.8, p.r * 0.97, 0.06, 14), 0.02, 3), C.snow2, p, { y: p.top + 0.01 }),
  ];
}

/** The tongue the ice slide leaves from: a slab of ice out from the summit, snow trodden on it, a horn of ice at each outer corner. */
function tongueParts(p) {
  const w = p.hx * 2, d = p.hz * 2;
  return [
    placed(jitter(box(w, 0.5, d, 2, 1, 2), 0.04, 71), C.ice, p, { y: p.top - 0.27 }, { c2: C.iceDeep, split: 0.5 }),
    placed(box(w * 0.98, 0.07, d * 0.95), C.snow, p, { y: p.top - 0.03 }, { c2: C.snowShade, split: 0.3 }),
    placed(new THREE.ConeGeometry(0.8, 2.1, 5), C.iceDeep, p, { x: -0.1, y: p.top - 1.5, rx: Math.PI, sz: 1.2 }, { c2: C.ice, split: 0.5, soft: 0.4 }),
    ...[-1, 1].map((s) => placed(new THREE.ConeGeometry(0.17, 1.05, 5), C.iceLight, p, { x: p.hx - 0.14, y: p.top + 0.5, z: s * (p.hz + 0.06) }, { c2: C.ice, split: 0.4, soft: 0.3 })),
  ];
}

/** The parts of one of the layout's pieces. */
export function pieceArt(p) {
  switch (p.kind) {
    case 'tread': case 'cut': return treadParts(p);
    case 'frost': case 'rest': case 'landing': return frostLedgeParts({ ...p, kind: 'ledge' });
    case 'ice': return iceShelfParts(p);
    case 'pillar': return pillarParts(p);
    case 'balcony': case 'shoulder': return shelfParts(p);
    case 'bridge': return bridgeParts(p);
    case 'cap': return capParts(p);
    case 'summit': case 'tip': return topParts(p);
    case 'tongue': return tongueParts(p);
    default: return [];
  }
}

// ------------------------------------------------------------- the towers
/**
 * A tower of dark rock sheathed in ice: a stack of tapering drums through
 * `profile` ([height, radius]…), ribs of ice down its sides, and collars of
 * snow where the taper changes. Drawn just inside what you bump into.
 */
function towerParts(ox, oz, profile, seed) {
  const P = [], at = (g, color, t, extra = {}) => { const q = part(g, color, { ...t, ...extra }); q.translate(ox, 0, oz); return q; };
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i - 1], [y1, r1] = profile[i], h = y1 - y0;
    const g = jitter(new THREE.CylinderGeometry(r1 - 0.06, r0 - 0.06, h, 13, Math.max(2, Math.round(h / 2.4))), 0.1, seed + i);
    // dark rock at the foot, paler and bluer with height: the top of it is all ice
    const k = Math.min(TONES.length - 2, i - 1);
    P.push(at(g, TONES[k + 1], { y: (y0 + y1) / 2, ry: i * 0.4 }, { c2: TONES[k], split: 0.5, soft: 0.5 }));
    // a collar of snow where the taper changes
    if (i < profile.length - 1) for (let j = 0; j < 9; j++) { const a = j * 0.7 + i; P.push(at(mound(0.9, 0.3), C.snow, { x: Math.cos(a) * (r1 - 0.25), y: y1 - 0.1, z: Math.sin(a) * (r1 - 0.25), sx: 1.4 })); }
  }
  // ribs of ice: long thin prisms lying on the wall, leaning in with its taper
  const yTop = profile[profile.length - 1][0], rAt = (y) => { for (let i = 1; i < profile.length; i++) if (y <= profile[i][0]) return lerp(profile[i - 1][1], profile[i][1], (y - profile[i - 1][0]) / (profile[i][0] - profile[i - 1][0])); return profile[profile.length - 1][1]; };
  for (let k = 0; k < 44; k++) {
    const a = k * 2.399 + seed, y0 = 2 + ((k * 7.3 + seed) % (yTop - 9)), len = 4 + ((k * 3.7) % 5), ym = y0 + len / 2, r = rAt(ym), lean = Math.atan2(rAt(y0) - rAt(y0 + len), len);
    const g = new THREE.CylinderGeometry(0.1, 0.34, len, 5).scale(1, 1, 0.45).rotateX(-lean).translate(0, 0, -(r - 0.04)).rotateY(-a - Math.PI / 2);
    P.push(at(g, k % 3 ? C.ice : C.iceLight, { y: ym }, { c2: C.iceDeep, split: 0.4, soft: 0.4 }));
  }
  return P;
}
/** The spire. */
export function spireParts() {
  const F = FROST, prof = [[-1, spireR(0)], ...F.profile.slice(1, -1), [F.summit - 0.9, spireR(F.summit - 0.9)]];
  return towerParts(0, 0, prof, 3);
}
/** The Tooth, from the snow up to under its top. */
export function toothParts(L) {
  const T = FROST.tooth, at = L.toothAt;
  return towerParts(at.x, at.z, [[-1, T.r * 1.0], [9, T.r - 0.04], [18, T.r - 0.04], [T.top - 0.7, T.r - 0.04]], 11);
}

// ------------------------------------------------------------- the camps
/** His camp on the beach: a small tent half under the snow, his sledge with the note tied to it, snowshoes stuck upright. */
export function campParts(L) {
  const K = L.camp, y = K.y, P = [];
  const tent = new THREE.CylinderGeometry(0.02, 1.25, 1.5, 4, 1).rotateY(Math.PI / 4);
  P.push(part(tent, C.canvas, { x: K.x, y: y + 0.6, z: K.z, ry: K.rot, sz: 1.25, c2: C.canvas2, split: 0.4 }));
  P.push(part(mound(1.7, 0.42), C.snow, { x: K.x - 0.5, y: y - 0.05, z: K.z - 0.4, c2: C.snowShade, split: 0.2 }));
  P.push(part(mound(0.9, 0.5), C.snow2, { x: K.x + 0.9, y: y - 0.05, z: K.z + 0.7 }));
  P.push(part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), C.plank2, { x: K.x, y: y + 1.5, z: K.z }));
  // the sledge: two runners, slats, a lashed bundle, and the note tied on top
  const S = L.sledge, cs = Math.cos(S.rot), sn = Math.sin(S.rot), at = (lx, lz, ly = 0) => ({ x: S.x + lx * cs + lz * sn, y: S.y + ly, z: S.z - lx * sn + lz * cs });
  for (const s of [-1, 1]) {
    P.push(part(box(2.0, 0.07, 0.07), C.plank2, { ...at(0, s * 0.34, 0.06), ry: S.rot }));
    P.push(part(box(0.4, 0.07, 0.07), C.plank2, { ...at(1.12, s * 0.34, 0.17), ry: S.rot, rz: 0.6 }));
  }
  for (const lx of [-0.75, -0.25, 0.25, 0.75]) P.push(part(box(0.16, 0.04, 0.8), C.plank, { ...at(lx, 0, 0.24), ry: S.rot }));
  P.push(part(box(1.1, 0.34, 0.62), C.canvas2, { ...at(-0.2, 0, 0.43), ry: S.rot }));
  P.push(part(box(0.05, 0.36, 0.66), C.rope, { ...at(-0.5, 0, 0.44), ry: S.rot }));
  P.push(part(box(0.05, 0.36, 0.66), C.rope, { ...at(0.1, 0, 0.44), ry: S.rot }));
  P.push(part(box(0.32, 0.012, 0.24), C.paper, { ...at(-0.2, 0.05, 0.61), ry: S.rot + 0.3 }));
  // his snowshoes: driven into a drift by their tails, leaning together at the top
  const W = L.snowshoes;
  P.push(part(mound(0.62, 0.45), C.snow, { x: W.x, y: W.y - 0.04, z: W.z, sx: 1.25, c2: C.snowShade, split: 0.25 }));
  for (const s of [-1, 1]) {
    for (const g of snowshoeParts()) {
      g.rotateZ(s * 0.2).translate(s * 0.25, -0.2, s * 0.035).rotateY(W.rot).translate(W.x, W.y, W.z);
      P.push(g);
    }
  }
  return P;
}
/** One snowshoe standing on its tail at the origin, flat to +z: a hoop of bent wood, laced across, its two ends bound into the tail. */
function snowshoeParts() {
  return [
    part(new THREE.TorusGeometry(0.2, 0.022, 5, 14), C.plank, { y: 0.8, sy: 2.1 }),
    part(box(0.05, 0.46, 0.035), C.plank2, { y: 0.21 }),
    part(box(0.33, 0.028, 0.02), C.rope, { y: 0.6 }),
    part(box(0.39, 0.028, 0.02), C.rope, { y: 0.95 }),
    part(box(0.028, 0.66, 0.02), C.rope, { y: 0.8, rz: 0.48 }),
    part(box(0.028, 0.66, 0.02), C.rope, { y: 0.8, rz: -0.48 }),
    part(box(0.2, 0.08, 0.035), C.leather, { y: 0.76 }),
  ];
}
/** His high camp on the balcony: a windbreak of snow blocks, his ice axe driven in beside it, a tin mug on the wall. */
export function highCampParts(L) {
  const B = L.balcony, P = [];
  const at = (along, inw, ly = 0) => ({ x: B.cx + along * Math.cos(B.rot) + inw * Math.sin(B.rot), y: B.top + ly, z: B.cz - along * Math.sin(B.rot) + inw * Math.cos(B.rot) });
  // the wall: two courses of blocks across the balcony's far end, a gap of a hand between each
  for (let c = 0; c < 2; c++) for (let k = 0; k < 3 - c; k++) P.push(part(jitter(box(0.56, 0.44, 0.44), 0.025, c * 9 + k), k % 2 ? C.snow : C.snow2, { ...at(3.4, -1.48 + c * 0.22 + k * 0.48, 0.22 + c * 0.45), ry: B.rot, c2: C.snowShade, split: 0.35 }));
  // a folded blanket in its lee, the axe, the mug
  P.push(part(box(0.7, 0.12, 0.5), C.blanket, { ...at(2.6, -1.1, 0.06), ry: B.rot + 0.3 }));
  P.push(part(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 5), C.plank2, { ...at(2.3, -0.35, 0.42), rz: 0.18 }));
  P.push(part(box(0.34, 0.05, 0.05), C.iron, { ...at(2.22, -0.35, 0.9), rz: 0.18 }));
  P.push(part(new THREE.ConeGeometry(0.03, 0.14, 4), C.iron2, { ...at(2.4, -0.35, 0.88), rz: -1.4 }));
  P.push(part(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 8), C.tin, { ...at(3.4, -1.0, 0.94) }));
  return P;
}
/** The ice cave (the vault): two pillars of blue ice, a roof of slabs across them, icicles down its mouth, the dark behind. */
export function caveParts(L) {
  const V = L.cave, cs = Math.cos(V.rot), sn = Math.sin(V.rot), P = [];
  const at = (lx, lz, ly = 0) => ({ x: V.x + lx * cs + lz * sn, y: V.y + ly, z: V.z - lx * sn + lz * cs });
  for (const s of [-1, 1]) P.push(part(jitter(new THREE.CylinderGeometry(0.62, 0.9, 2.7, 7, 2), 0.1, 40 + s), C.ice, { ...at(1.9 * s, 0.6, 1.2), c2: C.iceDeep, split: 0.45, soft: 0.3 }));
  P.push(part(jitter(box(5.4, 0.7, 2.6, 4, 1, 2), 0.14, 44), C.ice, { ...at(0, 1.1, 2.75), ry: V.rot, c2: C.iceDeep, split: 0.4 }));
  P.push(part(jitter(box(5.0, 2.6, 0.8, 3, 2, 1), 0.12, 45), C.iceDeep, { ...at(0, 2.3, 1.3), ry: V.rot, c2: C.ink, split: 0.5, soft: 0.5 }));
  P.push(part(mound(3.1, 0.34), C.snow, { ...at(0, 1.4, 3.05), c2: C.snowShade, split: 0.2 }));
  for (let k = 0; k < 9; k++) {
    const lx = -2.1 + k * 0.52, len = 0.35 + 0.8 * Math.abs(Math.sin(k * 2.3 + 1));
    if (Math.abs(lx) < 0.7) continue;   // (the way in)
    P.push(part(new THREE.ConeGeometry(0.07 + len * 0.05, len, 5), k % 2 ? C.ice : C.iceLight, { ...at(lx, 0.05 + 0.1 * Math.sin(k), 2.42 - len / 2), rx: Math.PI }));
  }
  return P;
}

/** His fixed ropes: an iron spike at each ledge (L.ropes), and old rope sagging from one to the next. */
export function ropeParts(L) {
  const P = [], R = L.ropes;
  for (let i = 0; i < R.length; i++) {
    const p = R[i];
    P.push(part(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 5), C.iron, { x: p.x + Math.cos(p.a) * 0.1, y: p.y, z: p.z + Math.sin(p.a) * 0.1, rz: Math.PI / 2, ry: -p.a }));
    P.push(part(new THREE.TorusGeometry(0.055, 0.014, 4, 8), C.iron2, { x: p.x + Math.cos(p.a) * 0.26, y: p.y - 0.05, z: p.z + Math.sin(p.a) * 0.26, ry: -p.a }));
    const q = R[i + 1];
    if (!q || Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > 6.5) continue;
    // three straight lengths through two points that hang below the line (pushed out a little, clear of the rock)
    const pts = [0, 1 / 3, 2 / 3, 1].map((t) => {
      const a = lerp(p.a, q.a, t), r = lerp(Math.hypot(p.x, p.z), Math.hypot(q.x, q.z), t) + 0.26 + 0.25 * Math.sin(Math.PI * t);
      return [r * Math.cos(a), lerp(p.y, q.y, t) - 0.05 - 0.38 * Math.sin(Math.PI * t), r * Math.sin(a)];
    });
    for (let k = 0; k < 3; k++) {
      const [x0, y0, z0] = pts[k], [x1, y1, z1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      const g = new THREE.CylinderGeometry(0.018, 0.018, len, 4);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize()));
      P.push(part(g, C.rope, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 }));
    }
  }
  return P;
}

// ------------------------------------------------------------- the summit
/** The block of clear ice on the summit (drawn see-through, on its own). */
export function blockParts(L) {
  const B = L.block;
  return [
    part(jitter(box(0.84, 0.7, 0.68, 2, 2, 2), 0.035, 7), C.iceEdge, { x: B.x, y: B.y + 0.35, z: B.z, ry: B.rot, c2: C.iceDeep, split: 0.4, soft: 0.4 }),
    part(mound(0.62, 0.2), C.snow, { x: B.x, y: B.y - 0.02, z: B.z }),
  ];
}
/** Journal VII, set in the ice (shown while it waits to be found). */
export function journalParts(L) {
  const B = L.block, y = B.y + 0.3;
  return [
    part(box(0.4, 0.07, 0.29), C.leather, { x: B.x, y, z: B.z, ry: B.rot + 0.4, rz: 0.25 }),
    part(box(0.36, 0.05, 0.26), C.paper, { x: B.x, y: y + 0.005, z: B.z, ry: B.rot + 0.4, rz: 0.25 }),
    part(box(0.41, 0.075, 0.05), C.ink, { x: B.x, y, z: B.z, ry: B.rot + 0.4, rz: 0.25 }),
  ];
}
/** The hollow left in the block once the journal is yours. */
export function hollowParts(L) {
  const B = L.block;
  return [part(box(0.44, 0.1, 0.32), C.iceDeep, { x: B.x, y: B.y + 0.3, z: B.z, ry: B.rot + 0.4, rz: 0.25 })];
}

// ---------------------------------------------------------- the ice slide
// The trough's shape across: [metres to the side, metres above the line you slide down, colour]
const TROUGH = [[-1.22, -0.42, C.iceDeep], [-1.28, 0.26, C.ice], [-1.05, 0.36, C.snow], [-0.78, 0.04, C.iceLight], [0, -0.05, C.iceLight],
  [0.78, 0.04, C.iceLight], [1.05, 0.36, C.snow], [1.28, 0.26, C.ice], [1.22, -0.42, C.iceDeep], [0, -0.62, C.iceDeep]];
/**
 * The frozen fall (L.slide): a trough of ice down the slide's path from the tongue to where it lands, pale
 * where it has been polished, snow along both rims, a keel of blue ice under it and icicles from its edges
 * (longest where it is steepest); past its landing it sinks into the pool's bank. `ice` is drawn see-through,
 * on its own, so it never hides someone climbing behind it; `solid` is the heap of fallen ice under its low end.
 */
export function slideParts(L) {
  const S = L.slide, pts = S.path.pts, st = S.path.step, ice = [], solid = [];
  const pos = [], col = [], c = new THREE.Color(), q = {};
  const ring = (d, n) => {
    slideAt(S.path, d, q);
    const f = Math.hypot(q.tx, q.tz) || 1, sink = Math.max(0, d - S.land) * 0.3;
    // across: level, to the right of the way down; up: square to the ice
    const R = [-q.tz / f, 0, q.tx / f], N = [(-q.tx * q.ty) / f, f, (-q.tz * q.ty) / f];
    return TROUGH.map(([u, w, tone], j) => {
      const deep = j === 9 ? -0.22 * Math.abs(Math.sin(n * 0.9)) : 0, wide = j === 0 || j === 8 ? 1 + 0.05 * Math.sin(n * 1.7 + j) : 1;
      const uu = u * wide, ww = w + deep;
      return { x: q.x + R[0] * uu + N[0] * ww, y: q.y + N[1] * ww - sink, z: q.z + R[2] * uu + N[2] * ww, tone: j === 4 && n % 3 === 0 ? C.ice : tone };
    });
  };
  const tri = (a, b, d) => { for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); c.set(v.tone); col.push(c.r, c.g, c.b); } };
  const rings = [];
  for (let d = S.from - 0.8, n = 0; d < S.land + 1.7; d += st * 2, n++) rings.push(ring(d, n));
  for (let i = 0; i + 1 < rings.length; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let j = 0; j < TROUGH.length; j++) { const k = (j + 1) % TROUGH.length; tri(A[j], A[k], B[j]); tri(A[k], B[k], B[j]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  ice.push(g);
  // icicles from both edges and the keel, hanging straight down, clear of the ground
  for (let i = 1; i < rings.length - 2; i++) {
    const steep = Math.max(0, -pts[Math.min(pts.length - 1, Math.round((S.from - 0.8) / st) + i * 2)].ty);
    for (const j of [0, 8, 9]) {
      const v = rings[i][j], k = Math.abs(Math.sin(i * 2.3 + j * 1.7));
      const len = (0.3 + 0.5 * k) * (1 + 3.2 * steep * steep * (j === 9 ? 1 : 0.6));
      if (k < 0.25 || v.y - len - groundH(v.x, v.z) < 0.4) continue;
      ice.push(part(new THREE.ConeGeometry(0.07 + len * 0.045, len, 5), (i + j) % 3 ? C.ice : C.iceLight, { x: v.x, y: v.y - len / 2 + 0.05, z: v.z, rx: Math.PI }));
    }
  }
  // the heap under its low end: blocks of fallen ice, snow drifted against them
  L.heap.forEach((h, i) => {
    const tall = h.y1 - h.y0;
    if (h.toe) return;   // (under its toe the ice itself is what you see)
    solid.push(part(jitter(box(h.hx * 2 + 0.25, tall, h.hz * 2 + 0.2, 1, 2, 2), 0.14, 80 + i), C.ice, { x: h.x, y: (h.y0 + h.y1) / 2, z: h.z, ry: h.rot, c2: C.iceDeep, split: 0.45, soft: 0.3 }));
    for (const s of [-1, 1]) {
      const bx = h.x + Math.sin(h.rot) * s * (h.hz + 0.5), bz = h.z + Math.cos(h.rot) * s * (h.hz + 0.5), by = groundH(bx, bz);
      solid.push(part(jitter(box(0.9, 0.7, 0.8), 0.1, 90 + i * 2 + s), i % 2 ? C.iceLight : C.ice, { x: bx, y: by + 0.22, z: bz, ry: h.rot + i * 0.9 + s, rz: 0.25 * s, c2: C.iceDeep, split: 0.4 }));
      solid.push(part(mound(0.8, 0.4), C.snow, { x: bx + 0.3 * s, y: by - 0.04, z: bz + 0.3, c2: C.snowShade, split: 0.2 }));
    }
  });
  return { ice, solid };
}

// ------------------------------------------------------------------ the cornice
// The snow overhanging the summit's rim each side of the tongue: it lets go as you go off the top and the
// avalanche comes down after you (frostspire.js drops it), and is back when the run is. Built in its own space:
// x out from the spire's middle along the tongue's bearing (`a`), y up from the summit, z across; its origin on
// the rim (radius `rim`), so that frostspire.js can tip it out over the edge.
export const CORNICE = { rim: 2.8, wing: [0.4, 0.82], out: 0.62 };

/** The cornice's parts, in its own space (above). */
export function corniceParts() {
  const P = [], K = CORNICE;
  const lump = (x, y, z, rx, ry, rz, col, c2, seed) => {
    const g = jitter(new THREE.IcosahedronGeometry(1, 1), 0.08, seed), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return part(g, col, { x, y, z, sx: rx, sy: ry, sz: rz, c2, split: 0.42, soft: 0.25 });
  };
  for (const side of [-1, 1]) {
    let i = 0;
    for (let a = K.wing[0]; a <= K.wing[1] + 1e-6; a += 0.07, i++) {
      // round the rim: (r, a) from the spire's middle, as x and z from the rim's point at the bearing
      const at = (r) => [r * Math.cos(side * a) - K.rim, r * Math.sin(side * a)];
      const k = (a - K.wing[0]) / (K.wing[1] - K.wing[0]), reach = K.out * (1 - 0.45 * k * k);
      const [x0, z0] = at(K.rim + reach * 0.35), [x1, z1] = at(K.rim + reach * 0.85);
      P.push(lump(x0, 0.08, z0, 0.42, 0.24 - 0.06 * k, 0.3, C.snow, C.snowShade, 11 + i * 3 + side));
      // the lip curling over, blue underneath
      P.push(lump(x1, -0.1 - 0.05 * k, z1, 0.3, 0.2, 0.26, C.snow2, C.snowBlue, 31 + i * 3 + side));
    }
  }
  return P;
}

/** The break the cornice leaves when it goes: a fresh blue edge round the rim, with a crack run back into the snow each side of the tongue. */
export function crackParts() {
  const P = [], K = CORNICE;
  for (const side of [-1, 1]) {
    let prev = null;
    for (let a = K.wing[0] - 0.08, i = 0; a <= K.wing[1] + 0.1; a += 0.06, i++) {
      const r = K.rim - 0.1 + 0.07 * Math.sin(i * 2.1), x = r * Math.cos(side * a) - K.rim, z = r * Math.sin(side * a);
      if (prev) {
        const dx = x - prev[0], dz = z - prev[1], len = Math.hypot(dx, dz);
        P.push(part(box(len + 0.04, 0.05, 0.07), C.iceDeep, { x: (x + prev[0]) / 2, y: 0.015, z: (z + prev[1]) / 2, ry: -Math.atan2(dz, dx) }));
        P.push(part(box(len + 0.04, 0.14, 0.1), C.iceEdge, { x: (x + prev[0]) / 2 + 0.06 * Math.cos(side * a), y: -0.06, z: (z + prev[1]) / 2 + 0.06 * Math.sin(side * a), ry: -Math.atan2(dz, dx) }));
      }
      prev = [x, z];
    }
  }
  return P;
}
