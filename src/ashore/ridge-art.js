// The look of the ridge walk (docs/feature-plan.md, "The ridge walk"): its own
// palette, not the temperate one (the ridge is old volcanic ash: red-brown and
// purple layers, grey basalt, green heather and broom, pale paving, railings
// painted green), the ground's colours, the paving and its steps, railings,
// the rock a tunnel goes through, and the things people who know the place
// will look for: the white radar dome and the trig pillar on Pico do Areeiro,
// the welcome sign, the stone rest hut, the pillar on Pico Ruivo, and the
// waymarks (a yellow stripe over a red one, painted on rocks along the way).
// Everything is built straight into level space as vertex-coloured parts, to
// be merged into a few meshes by ridge.js. The layout is ridge-layout.js.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { noise2 } from '../util.js';
import { WALK } from './ridge-layout.js';

export const C = {
  heather: '#6f9150', broom: '#8fa650', moss: '#587a46',
  ash: '#8f5d46', ash2: '#a56c4c', band: '#6e4f66', basalt: '#5a5a64', basaltDark: '#44434d',
  sand: '#cdbf9c', sand2: '#b9ab8a', wet: '#9c9480', seabed: '#6f7f86',
  paving: '#ddd3bb', paving2: '#c8bca1', step: '#cfc3a8', kerb: '#a89c84', stone: '#b3aa9a', stoneDark: '#8a8377',
  rail: '#3f7a52', railDark: '#2f5c3f',
  white: '#f3f1ea', whiteShade: '#d5d6d2', wood: '#8a643c', woodDark: '#6a4a2b', roof: '#7a4a3a', door: '#4a3526',
  yellow: '#f2c230', red: '#c8322c', lamp: '#ffd98a', iron: '#3b3f45',
};
const HEATHER = new THREE.Color(C.heather), BROOM = new THREE.Color(C.broom), MOSS = new THREE.Color(C.moss), ASH = new THREE.Color(C.ash), ASH2 = new THREE.Color(C.ash2), BAND = new THREE.Color(C.band), BASALT = new THREE.Color(C.basalt);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/** The ground colour at a point, for the terrain mesh. `slope`: how steep (rise over run); `tag`: the surface there. */
export function groundColour(c, x, z, h, slope, tag) {
  const n = noise2(x * 0.09, z * 0.09, 5);
  if (h < -0.4) return c.set(C.seabed);
  if (tag === 'sand') return h < 0.35 ? c.set(C.wet) : c.set(n > 0.1 ? C.sand2 : C.sand);
  // heather and broom where it is gentle; the ash's layers where it is steep, lying level right along the ridge
  c.copy(HEATHER).lerp(BROOM, n > 0.25 ? 0.8 : 0).lerp(MOSS, n < -0.35 ? 0.7 : 0);
  const rock = THREE.MathUtils.smoothstep(slope, 0.7, 1.25);
  if (rock > 0) {
    const layer = Math.sin(h * 1.7 + noise2(x * 0.05, z * 0.05, 8) * 2.4), r = new THREE.Color().copy(layer > 0.45 ? BAND : layer < -0.5 ? ASH2 : ASH);
    if (slope > 2.6) r.lerp(BASALT, 0.6);
    c.lerp(r, rock);
  }
  return c;
}

/** A local part turned by a piece's rot and moved to its centre. */
function placed(geo, color, p, t = {}, extra = {}) {
  const g = part(geo, color, { ...t, ...extra });
  g.rotateY(p.rot || 0);
  g.translate(p.cx ?? p.x, 0, p.cz ?? p.z);
  return g;
}
const seedOf = (p) => Math.floor(Math.abs((p.cx ?? p.x) * 13.1 + (p.cz ?? p.z) * 7.3)) % 997;

/** One slab of the paving: pale stone on a darker kerb. On a slope it is a step. */
export function treadParts(p) {
  const tone = seedOf(p) % 3 ? C.paving : C.paving2;
  return [placed(box(2 * p.hx, p.thick, 2 * p.hz), tone, p, { y: p.top - p.thick / 2 }, { c2: C.kerb, split: 0.72, soft: 0.05 })];
}

/** The parts of one of the layout's pieces: a landing or a summit's paving, a stepping stone, the boulder, the nest and the ledges. */
export function pieceArt(p) {
  switch (p.kind) {
    case 'plaza': case 'landing':
      return [part(new THREE.CylinderGeometry(p.r, p.r, p.thick, p.r > 2 ? 22 : 14), C.paving, { x: p.cx, y: p.top - p.thick / 2, z: p.cz }, { c2: C.kerb, split: 0.72, soft: 0.05 })];
    case 'stone': case 'ledge': case 'nest': {
      // a column of rock with a flat top, wider at the foot
      const g = jitter(new THREE.CylinderGeometry(p.r, p.r * (p.thick > 3 ? 1.5 : 1.1), p.thick, 9, Math.max(1, Math.round(p.thick / 2))), 0.09, seedOf(p));
      const P = [part(g, C.stone, { x: p.cx, y: p.top - p.thick / 2 - 0.02, z: p.cz }, { c2: C.ash, split: 0.8, soft: 0.2 })];
      P.push(part(new THREE.CylinderGeometry(p.r * 0.96, p.r, 0.08, 9), p.kind === 'nest' ? C.paving : C.stone, { x: p.cx, y: p.top - 0.04, z: p.cz }));
      return P;
    }
    case 'boulder':
      return [placed(jitter(new THREE.DodecahedronGeometry(1, 1), 0.12, seedOf(p)), C.stone, p, { y: p.top - 0.62, sx: p.hx * 1.06, sy: 0.64, sz: p.hz * 1.04 }, { c2: C.stoneDark, split: 0.4, soft: 0.3 }),
        placed(box(2 * p.hx * 0.82, 0.1, 2 * p.hz * 0.8), C.stone, p, { y: p.top - 0.05 })];
    default: return [];
  }
}

/** A length of railing: a post, a top bar and a lower one, painted green. */
export function railParts(r) {
  const p = { x: r.x, z: r.z, rot: r.rot }, len = WALK.rail.seg + 0.04, high = WALK.rail.high;
  return [
    placed(box(len, 0.05, 0.05), C.rail, p, { y: r.y + high - 0.03 }),
    placed(box(len, 0.035, 0.035), C.railDark, p, { y: r.y + high * 0.52 }),
    placed(box(0.06, high + 0.3 + r.floor, 0.06), C.railDark, p, { x: -len / 2 + 0.03, y: r.y + (high - 0.3 - r.floor) / 2 }),
  ];
}

/** The rock a tunnel goes through, a metre of it: rough, and darker than the ash round it. */
export function rockParts(r) {
  const p = { x: r.x, z: r.z, rot: r.rot }, h = r.y1 - r.y0, seed = seedOf(p);
  const g = jitter(new THREE.BoxGeometry(2 * r.hx + 0.12, h, 2 * r.hz + (r.roof ? 0.3 : 0), 1, r.roof ? 1 : 3, 2), r.roof ? 0.05 : 0.16, seed);
  return [placed(g, r.roof ? C.basaltDark : seed % 2 ? C.basalt : C.stoneDark, p, { y: (r.y0 + r.y1) / 2 }, { c2: C.basaltDark, split: 0.3, soft: 0.3 })];
}
/** A lamp at each mouth of a tunnel: a bracket on the rock, and its flame (the flame is drawn unlit). */
export function mouthLamps(L) {
  const iron = [], glow = [];
  for (const [a, b] of L.tunnels) for (const [s, dir] of [[a - 0.25, -1], [b + 0.25, 1]]) {
    const q = L.main.at(s), x = q.x - q.tz * (WALK.width / 2 + 0.2), z = q.z + q.tx * (WALK.width / 2 + 0.2), y = q.y + 2.05;
    iron.push(part(box(0.1, 0.34, 0.1), C.iron, { x: x + q.tx * dir * 0.05, y: y - 0.02, z: z + q.tz * dir * 0.05 }));
    glow.push(new THREE.SphereGeometry(0.13, 8, 6).translate(x + q.tx * dir * 0.16, y, z + q.tz * dir * 0.16));
  }
  return { iron, glow };
}

/** The radar dome on Pico do Areeiro: a white ball on a white drum. */
export function domeParts(d) {
  return [
    part(new THREE.CylinderGeometry(d.r * 0.82, d.r * 0.9, 1.5, 16), C.white, { x: d.x, y: d.y + 0.75, z: d.z }, { c2: C.whiteShade, split: 0.3, soft: 0.2 }),
    part(new THREE.SphereGeometry(d.r, 18, 12), C.white, { x: d.x, y: d.y + 1.5 + d.r * 0.72, z: d.z }, { c2: C.whiteShade, split: 0.28, soft: 0.2 }),
    part(box(0.5, 0.9, 0.08), C.door, { x: d.x, y: d.y + 0.45, z: d.z - d.r * 0.88 }),
  ];
}
/** A trig pillar: a white post on a plinth. */
export function pillarParts(p) {
  return [
    part(box(0.62, 0.16, 0.62), C.whiteShade, { x: p.x, y: p.y + 0.08, z: p.z }),
    part(new THREE.CylinderGeometry(0.15, 0.2, 1.1, 8), C.white, { x: p.x, y: p.y + 0.7, z: p.z }, { c2: C.whiteShade, split: 0.3, soft: 0.2 }),
  ];
}
/** The Casa de Abrigo: a low stone hut with a pitched roof, a door to the path, a bench and a water tap. */
export function hutParts(h) {
  const p = { x: h.x, z: h.z, rot: h.rot }, face = -h.side;   // (its door is on the side the path is)
  // (a three-sided prism lying along the hut, one edge up)
  const rr = h.hz * 1.45, roof = new THREE.CylinderGeometry(rr, rr, 2 * h.hx * 1.1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  return [
    placed(box(2 * h.hx, h.high + 0.6, 2 * h.hz), C.stone, p, { y: h.y + h.high / 2 - 0.3 }, { c2: C.stoneDark, split: 0.3, soft: 0.3 }),
    placed(roof, C.roof, p, { y: h.y + h.high + 0.3 + rr * 0.5 * 0.45, sy: 0.45 }),
    placed(box(0.7, 1.5, 0.08), C.door, p, { x: -0.5, y: h.y + 0.75, z: face * (h.hz + 0.03) }),
    placed(box(0.5, 0.4, 0.08), C.iron, p, { x: 0.85, y: h.y + 1.25, z: face * (h.hz + 0.03) }),
    placed(box(1.3, 0.08, 0.34), C.wood, p, { x: 0.8, y: h.y + 0.42, z: face * (h.hz + 0.32) }),
    ...[0.3, 1.3].map((x) => placed(box(0.08, 0.42, 0.3), C.woodDark, p, { x, y: h.y + 0.21, z: face * (h.hz + 0.32) })),
    placed(box(0.1, 0.8, 0.1), C.iron, p, { x: -1.35, y: h.y + 0.4, z: face * (h.hz + 0.2) }),
    placed(box(0.22, 0.06, 0.06), C.iron, p, { x: -1.27, y: h.y + 0.74, z: face * (h.hz + 0.2) }),
  ];
}
/** The welcome sign: two posts and a board, the PR waymark in its corner. (Its words are a texture: ridge.js.) */
export const SIGN = { wide: 2.2, high: 1.0, foot: 0.95 };
export function signParts(s) {
  const p = { x: s.x, z: s.z, rot: s.rot };
  return [
    ...[-1, 1].map((k) => placed(box(0.12, SIGN.foot + SIGN.high + 0.1, 0.12), C.woodDark, p, { x: k * (SIGN.wide / 2 - 0.1), y: s.y + (SIGN.foot + SIGN.high + 0.1) / 2 - 0.1 })),
    placed(box(SIGN.wide, SIGN.high, 0.08), C.wood, p, { y: s.y + SIGN.foot + SIGN.high / 2 }),
    placed(box(SIGN.wide + 0.12, 0.08, 0.2), C.woodDark, p, { y: s.y + SIGN.foot + SIGN.high + 0.04 }),
  ];
}
/** Waymarks: a yellow stripe over a red one, painted on a rock beside the path every so often. */
export function waymarkParts(L) {
  const P = [];
  for (let s = 14, k = 0; s < L.main.length - 8; s += 23, k++) {
    if (L.tunnels.some(([a, b]) => s > a - 2 && s < b + 2) || (s > L.washout.from - 3 && s < L.washout.to + 3)) continue;
    const q = L.main.at(s), side = k % 2 ? 1 : -1, x = q.x - q.tz * side * 1.75, z = q.z + q.tx * side * 1.75, y = L.groundH(x, z);
    if (q.y - y > 1.2 || y - q.y > 1.5) continue;   // (no rock to paint: the ground has fallen away, or is a bank)
    const rot = Math.atan2(-q.tz, q.tx), p = { x, z, rot };
    P.push(placed(jitter(new THREE.DodecahedronGeometry(0.5, 1), 0.08, s), C.stone, p, { y: y + 0.22, sy: 0.75 }, { c2: C.stoneDark, split: 0.4, soft: 0.3 }));
    P.push(placed(box(0.34, 0.07, 0.03), C.yellow, p, { y: y + 0.42, z: -side * 0.46 }), placed(box(0.34, 0.07, 0.03), C.red, p, { y: y + 0.33, z: -side * 0.47 }));
  }
  return P;
}
