// The look of the ridge walk (docs/feature-plan.md, "The ridge walk"): its own
// palette, not the temperate one (the ridge is old volcanic ash: red-brown and
// purple layers, grey basalt, green heather and broom, pale paving, railings
// painted green), the ground's colours, the paving and its steps, railings
// in runs, the liner of a tunnel (the part of the mountain the ground's grid
// can't draw: the arch through it and the rock over it, in the ground's own
// colours), and the things people who know the place will look for: the
// radar station and the trig pillar on Pico do Areeiro,
// the welcome sign, the stone rest hut, the pillar on Pico Ruivo, and the
// waymarks (a yellow stripe over a red one, painted on rocks along the way).
// Everything is built straight into level space as vertex-coloured parts, to
// be merged into a few meshes by ridge.js. The layout is ridge-layout.js.
import * as THREE from 'three';
import { part, jitter } from '../props.js';
import { noise2, lerp, smoothstep } from '../util.js';
import { WALK } from './ridge-layout.js';
import { paints } from '../dress.js';
import { madeOf } from '../render/surface-geo.js';

export const C = {
  heather: '#6f9150', broom: '#8fa650', moss: '#587a46',
  ash: '#8f5d46', ash2: '#a56c4c', band: '#6e4f66', basalt: '#5a5a64', basaltDark: '#44434d',
  sand: '#cdbf9c', sand2: '#b9ab8a', wet: '#9c9480', seabed: '#6f7f86',
  paving: '#ddd3bb', paving2: '#c8bca1', step: '#cfc3a8', kerb: '#a89c84', stone: '#b3aa9a', stoneDark: '#8a8377',
  rail: '#3f7a52', railDark: '#2f5c3f',
  white: '#f3f1ea', whiteShade: '#d5d6d2', wood: '#8a643c', woodDark: '#6a4a2b', roof: '#7a4a3a', door: '#4a3526',
  yellow: '#f2c230', red: '#c8322c', lamp: '#ffd98a', iron: '#3b3f45', grey: '#8d949b', panel: '#dfe3e6', glass: '#33414d', brass: '#b8923a',
};
/** What each paint is, on what is built here (dress.js); the paving and the rock are all stone, and the ground and the liners `drawn` (ridge-ground.js). The radar ball, the waymarks' stripes and lamps are only their colour. */
export const MADE = paints({
  stone: [C.paving, C.paving2, C.step, C.kerb, C.stone, C.stoneDark], plaster: [C.white, C.whiteShade], iron: [C.rail, C.railDark, C.iron, C.grey], wood: [C.wood, C.woodDark, C.door],
  tile: [C.roof], glass: [C.glass], brass: [C.brass], plain: [C.yellow, C.red, C.lamp, C.panel],
});
const HEATHER = new THREE.Color(C.heather), BROOM = new THREE.Color(C.broom), MOSS = new THREE.Color(C.moss), ASH = new THREE.Color(C.ash), ASH2 = new THREE.Color(C.ash2), BAND = new THREE.Color(C.band), BASALT = new THREE.Color(C.basalt);
const DRY = new THREE.Color('#9a9461'), ROCK = new THREE.Color();
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/**
 * The ground colour at a point, for the terrain mesh and for anything that has to look like the ground.
 * `slope`: how steep (rise over run); `tag`: the surface there. Heather in drifts over the gentle ground,
 * broom on the sunnier patches; the ash only on steep faces, in level bands that follow height.
 */
export function groundColour(c, x, z, h, slope, tag) {
  const n = noise2(x * 0.07, z * 0.07, 5), fine = noise2(x * 0.45, z * 0.45, 12);
  if (h < -0.4) return c.set(C.seabed);
  if (tag === 'sand') return h < 0.35 ? c.set(C.wet) : c.set(n > 0.1 ? C.sand2 : C.sand);
  c.copy(HEATHER).lerp(MOSS, smoothstep(-0.1, -0.5, n) * 0.8).lerp(BROOM, smoothstep(0.3, 0.55, n) * 0.7);
  c.lerp(MOSS, fine > 0.35 ? 0.35 : 0).lerp(DRY, fine < -0.5 ? 0.4 : 0);
  const rock = smoothstep(0.95, 1.5, slope);
  if (rock > 0) {
    const layer = Math.sin(h * 1.25 + noise2(x * 0.03, z * 0.03, 8) * 1.6);
    ROCK.copy(ASH).lerp(BAND, smoothstep(0.35, 0.6, layer)).lerp(ASH2, smoothstep(-0.4, -0.7, layer));
    if (slope > 2.8) ROCK.lerp(BASALT, 0.5);
    c.lerp(ROCK, rock);
  } else if (slope > 0.6) c.lerp(DRY, (slope - 0.6) * 1.2);   // (thin, dry turf where the bank begins)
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

/**
 * One slab of the paving: a pale flag bedded on a darker kerb. On a slope it is a step. `i`: its place in the
 * layout's list. Neighbouring slabs overlap a little (so a bend has no cracks), and two faces lying in one plane
 * flicker as the camera moves, in the picture and in the sun's shadows. So every other slab is drawn a hair
 * smaller all round: its flag 6 mm lower and a centimetre narrower, its kerb 1.5 cm in from every side. Its
 * collider is not: you walk on the layout's numbers.
 */
const SHY = { flag: 0.006, narrow: 0.01, kerb: 0.015 };
export function treadParts(p, i = 0) {
  const seed = seedOf(p), tone = seed % 3 ? C.paving : C.paving2, two = p.hx > 0.4 && seed % 2, shy = i % 2;
  const kin = shy ? SHY.kerb : 0, kh = p.thick - 0.07 - kin;
  const P = [placed(box(2 * (p.hx - kin), kh, 2 * (p.hz - kin)), C.kerb, p, { y: p.top - 0.07 - kin - kh / 2 }, { c2: C.stoneDark, split: 0.5, soft: 0.3 })];
  // (a long slab is two flags, a short one a single step)
  for (const k of two ? [-1, 1] : [0]) {
    const half = two ? p.hx / 2 : p.hx;
    P.push(placed(box(2 * half - 0.05, 0.08, 2 * p.hz - 0.1 - (shy ? 2 * SHY.narrow : 0)), k > 0 ? C.paving2 : tone, p, { x: k * half, y: p.top - 0.04 - (shy ? SHY.flag : 0) }));
  }
  return P;
}

/** The parts of one of the layout's pieces: a landing or a summit's paving, a stepping stone, the boulder, the nest and the ledges. */
export function pieceArt(p) {
  switch (p.kind) {
    case 'plaza': case 'landing':
      // (drawn 1.5 cm under its top: the slabs that run onto it lie at its height, and would flicker in one plane with it)
      return [part(new THREE.CylinderGeometry(p.r, p.r, p.thick, p.r > 2 ? 22 : 14), C.paving, { x: p.cx, y: p.top - 0.015 - p.thick / 2, z: p.cz }, { c2: C.kerb, split: 0.72, soft: 0.05 })];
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

/**
 * A run of railing (the layout's `runs`): posts 1.6 m apart, and a top rail and a lower one that go from
 * the first post to the last along the path's own line and slope: on stairs they lie parallel to the pitch.
 */
export function railRunParts(run) {
  const P = [], high = WALK.rail.high, pts = run.pts;
  const bar = (a, b, up, thick, color) => {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, flat = Math.hypot(dx, dz);
    // (a hair longer than the gap, so the lengths of a run close up at a bend)
    P.push(part(box(Math.hypot(flat, dy) + thick, thick, thick), color, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + up, z: (a.z + b.z) / 2, ry: Math.atan2(-dz, dx), rz: Math.atan2(dy, flat) }));
  };
  // (every other length a little thinner: where two overlap in a straight run their faces would lie in one plane, and flicker)
  for (let i = 1; i < pts.length; i++) { const k = i % 2 ? 1 : 0.9; bar(pts[i - 1], pts[i], high - 0.03, 0.055 * k, C.rail); bar(pts[i - 1], pts[i], high * 0.5, 0.04 * k, C.railDark); }
  for (let i = 0; i < pts.length; i++) {
    if (i % 2 && i !== pts.length - 1) continue;
    const q = pts[i], deep = 0.35 + run.deep;
    P.push(part(box(0.07, high + deep, 0.07), C.railDark, { x: q.x, y: q.y + (high - deep) / 2, z: q.z }));
    P.push(part(box(0.1, 0.05, 0.1), C.rail, { x: q.x, y: q.y + high + 0.01, z: q.z }));
  }
  return P;
}

/**
 * A tunnel's liner: what the ground's grid can't draw of the rib it goes through. Along the tunnel, a hump
 * of rock whose outside meets the rib on either side and whose inside is the arch you walk under (straight
 * sides, a rounded head); a rock face at each mouth. Its outside is coloured by groundColour, as the ground
 * is, so it reads as the same mountain; its inside darkens with every metre in. Returns one geometry (drawn
 * two-sided, no ink) and the dressed stones round each mouth as parts: a ring of wedges over the arch with a
 * keystone at its head, and quoins up each side, long and short in turn.
 */
const ARCH = { spring: 1.85, n: 10, ring: 0.3, key: 0.42, deep: 0.42, proud: 0.08, courses: 4, quoin: [0.3, 0.46], gap: 0.025 };
export function tunnelLiner(L, k) {
  const [a, b] = L.tunnels[k], T = WALK.tunnel, A = ARCH, pos = [], col = [], c = new THREE.Color(), stones = [];
  const hw = WALK.width / 2 + 0.06, rise = T.head - 0.12 - A.spring;
  // the arch you walk under, as (across, up) from the path: a side, the head in a half ellipse, the other side
  const ell = (t) => [-Math.cos(t) * hw, A.spring + Math.sin(t) * rise];
  const inner2 = [[-hw, -0.3]];
  for (let i = 0; i <= A.n; i++) inner2.push(ell((i / A.n) * Math.PI));
  inner2.push([hw, -0.3]);
  // (the rock's outside is sampled at the same share of its length as the arch's points, so the two meet one for one)
  const lengths = (P) => { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return d.map((v) => v / d[d.length - 1]); };
  const share = lengths(inner2);
  const sample = (P, t) => { const d = lengths(P); let i = 1; while (i < P.length - 1 && d[i] < t) i++; const f = (t - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]); return [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]; };
  const sections = [];
  for (let s = a; s <= b + 1e-6; s += 0.5) {
    const q = L.main.at(s), top = q.y + Math.max(L.ribAt(k, s), T.head + 1.1) + 0.3, U = T.half + 0.4;
    const at = (u, y) => ({ x: q.x - q.tz * u, y, z: q.z + q.tx * u, u });
    const foot = (u) => Math.max(q.y + T.head + 0.6, L.groundH(q.x - q.tz * u, q.z + q.tx * u) - 0.4);
    const out2 = [[-U, foot(-U)], [-U * 0.7, Math.max(foot(-U * 0.7), top - 0.7)], [-U * 0.32, top], [U * 0.32, top], [U * 0.7, Math.max(foot(U * 0.7), top - 0.7)], [U, foot(U)]]
      .map(([u, y], j) => [u, y + 0.3 * noise2(s * 0.6 + j * 3.1, u * 0.5 + k, 31)]);
    const outer = share.map((t) => { const [u, y] = sample(out2, t); return at(u, y); });
    const inner = inner2.map(([u, y]) => at(u, q.y + y));
    sections.push({ s, q, at, outer, inner, dark: lerp(1, 0.24, smoothstep(0, 3, Math.min(s - a, b - s))) });
  }
  const tint = (p, slope, k2) => { groundColour(c, p.x, p.z, p.y, slope, 'stone'); return [c.r * k2, c.g * k2, c.b * k2]; };
  const quad = (p0, p1, p2, p3, c0, c1, c2, c3) => { for (const [p, cc] of [[p0, c0], [p1, c1], [p2, c2], [p0, c0], [p2, c2], [p3, c3]]) { pos.push(p.x, p.y, p.z); col.push(...cc); } };
  const m = share.length, crown = T.half * 0.36;
  for (let i = 1; i < sections.length; i++) {
    const P = sections[i - 1], Q = sections[i];
    for (let j = 1; j < m; j++) {
      // the outside: turf on the crown, rock on its flanks; the inside: bare rock, darker the further in
      const slope = Math.abs(P.outer[j - 1].u + P.outer[j].u) / 2 < crown ? 0.3 : 1.7;
      quad(P.outer[j - 1], P.outer[j], Q.outer[j], Q.outer[j - 1], tint(P.outer[j - 1], slope, 1), tint(P.outer[j], slope, 1), tint(Q.outer[j], slope, 1), tint(Q.outer[j - 1], slope, 1));
      quad(P.inner[j - 1], P.inner[j], Q.inner[j], Q.inner[j - 1], tint(P.inner[j - 1], 1.7, P.dark * 0.8), tint(P.inner[j], 1.7, P.dark * 0.8), tint(Q.inner[j], 1.7, Q.dark * 0.8), tint(Q.inner[j - 1], 1.7, Q.dark * 0.8));
    }
  }
  for (const [M, dir] of [[sections[0], -1], [sections[sections.length - 1], 1]]) {
    // the face at a mouth, and the stones dressed round its arch
    for (let j = 1; j < m; j++) quad(M.outer[j - 1], M.outer[j], M.inner[j], M.inner[j - 1], tint(M.outer[j - 1], 1.7, 0.9), tint(M.outer[j], 1.7, 0.9), tint(M.inner[j], 1.7, 0.72), tint(M.inner[j - 1], 1.7, 0.72));
    // a stone is eight corners: four on the face (a little proud of it) and the same four set back into the tunnel
    const stone = (face, color) => {
      const w0 = dir * A.proud, w1 = -dir * (A.deep - A.proud);
      const pt = ([u, y], w) => { const p = M.at(u, M.q.y + y); return new THREE.Vector3(p.x + M.q.tx * w, p.y, p.z + M.q.tz * w); };
      stones.push(part(hexa([...face.map((f) => pt(f, w0)), ...face.map((f) => pt(f, w1))]), color));
    };
    // the ring: wedges whose joints run square to the arch, the keystone deeper than the rest
    for (let i = 0; i < A.n; i++) {
      const t0 = ((i + (i ? A.gap * 4 : 0)) / A.n) * Math.PI, t1 = ((i + 1 - (i < A.n - 1 ? A.gap * 4 : 0)) / A.n) * Math.PI;
      const key = i === A.n / 2 - 1 || i === A.n / 2, d = key ? A.key : A.ring;
      const off = (t) => { const [u, y] = ell(t), nx = -Math.cos(t) / hw, ny = Math.sin(t) / rise, l = Math.hypot(nx, ny); return [[u, y], [u + (nx / l) * d, y + (ny / l) * d]]; };
      const [p0, o0] = off(t0), [p1, o1] = off(t1);
      stone([p0, p1, o1, o0], key ? C.paving : i % 2 ? C.paving2 : C.stone);
    }
    // the quoins: courses up each side, long and short in turn, from the paving to where the arch springs
    for (const side of [-1, 1]) for (let i = 0; i < A.courses; i++) {
      const y0 = -0.12 + (i / A.courses) * (A.spring + 0.12) + (i ? A.gap : 0), y1 = -0.12 + ((i + 1) / A.courses) * (A.spring + 0.12) - A.gap, wd = A.quoin[(i + (side > 0 ? 1 : 0)) % 2];
      stone([[side * hw, y0], [side * hw, y1], [side * (hw + wd), y1], [side * (hw + wd), y0]], (i + (side > 0 ? 1 : 0)) % 2 ? C.paving2 : C.stone);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { rock: g, stones };
}
/** A box whose eight corners are given: the front four in order round the face, then the back four in the same order. */
function hexa(v) {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  // (a box's corner is picked by its signs: the front four are the face, round it from bottom left)
  const pick = (x, y, z) => (z > 0 ? 0 : 4) + (x < 0 ? (y < 0 ? 0 : 1) : (y < 0 ? 3 : 2));
  for (let i = 0; i < p.count; i++) { const w = v[pick(p.getX(i), p.getY(i), p.getZ(i))]; p.setXYZ(i, w.x, w.y, w.z); }
  // (corners given mirror-wise turn the box inside out: if its volume comes out negative, every face is turned round)
  const ix = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
  let vol = 0;
  for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); D.fromBufferAttribute(p, ix[i + 2]); vol += A.dot(B.cross(D)); }
  if (vol < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.computeVertexNormals();
  return g;
}
/** A lamp at each mouth of a tunnel: a bracket on the rock, and its flame (the flame is drawn unlit). */
export function mouthLamps(L) {
  const iron = [], glow = [];
  // (beside the quoins on the left of the way in, where the ring doesn't reach)
  for (const [a, b] of L.tunnels) for (const [s, dir] of [[a - 0.15, -1], [b + 0.15, 1]]) {
    const q = L.main.at(s), x = q.x - q.tz * (WALK.width / 2 + 0.72), z = q.z + q.tx * (WALK.width / 2 + 0.72), y = q.y + 1.6;
    iron.push(part(box(0.1, 0.34, 0.1), C.iron, { x: x + q.tx * dir * 0.05, y: y - 0.02, z: z + q.tz * dir * 0.05 }));
    glow.push(new THREE.SphereGeometry(0.13, 8, 6).translate(x + q.tx * dir * 0.16, y, z + q.tz * dir * 0.16));
  }
  return { iron, glow };
}

/**
 * The radar station on Pico do Areeiro: the ball in its panels on a white tower with a walkway round its
 * head and a door up four steps, a low flat-roofed building beside it, a mast with two dishes; a low stone
 * wall round the southern half of the summit, and a wire fence to the west.
 */
export function stationParts(S) {
  const P = [], T = S.tower, y = S.y, at = (g, color, t, extra = {}) => P.push(part(g, color, { ...t, x: S.x + (t.x || 0), z: S.z + (t.z || 0), y: y + (t.y || 0) }, extra));
  at(new THREE.CylinderGeometry(T.r, T.r * 1.06, T.high, 20), C.white, { y: T.high / 2 }, { c2: C.whiteShade, split: 0.25, soft: 0.25 });
  at(new THREE.CylinderGeometry(T.r * 1.03, T.r * 1.03, 0.34, 20), C.grey, { y: T.high - 0.5 });
  at(new THREE.CylinderGeometry(T.r + 0.55, T.r + 0.45, 0.1, 20), C.grey, { y: T.high + 0.05 });
  for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2; at(box(0.05, 0.7, 0.05), C.iron, { x: Math.cos(a) * (T.r + 0.48), y: T.high + 0.45, z: Math.sin(a) * (T.r + 0.48) }); }
  at(new THREE.TorusGeometry(T.r + 0.48, 0.03, 5, 24).rotateX(Math.PI / 2), C.iron, { y: T.high + 0.8 });
  // the ball: a geodesic sphere, every other panel a shade darker, so its seams show
  const ball = new THREE.IcosahedronGeometry(S.r, 2), n = ball.attributes.position.count, tones = new Float32Array(n * 3), w = new THREE.Color(C.white), sh = new THREE.Color(C.panel);
  for (let f = 0; f < n / 3; f++) { const cc = (f + Math.floor(f / 4)) % 2 ? sh : w; for (let v = 0; v < 3; v++) tones.set([cc.r, cc.g, cc.b], (f * 3 + v) * 3); }
  ball.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  ball.deleteAttribute('uv');
  ball.computeVertexNormals();
  ball.translate(S.x, y + T.high + S.r * 0.82, S.z);
  P.push(madeOf(ball, 'plain'));
  // the door, on the side the summit's paving is, and its steps
  const dx = Math.cos(-0.5), dz = Math.sin(-0.5);
  at(box(0.1, 1.5, 0.75), C.door, { x: dx * (T.r + 0.02), y: 0.72 + 0.75, z: dz * (T.r + 0.02), ry: 0.5 });
  for (let j = 0; j < 4; j++) at(box(0.34, 0.18, 1.1), C.stone, { x: dx * (T.r + 0.2 + j * 0.3), y: 0.63 - j * 0.18, z: dz * (T.r + 0.2 + j * 0.3), ry: 0.5 });
  // the low building: white walls, a grey flat roof with an edge to it, three windows and a door, on its south side
  // (its north side all but touches the tower; the south looks out over the cloud, at you coming up the zigzag)
  const A = S.annex, ap = { x: A.x, z: A.z, rot: A.rot };
  P.push(placed(box(2 * A.hx, A.high, 2 * A.hz), C.white, ap, { y: y + A.high / 2 }, { c2: C.whiteShade, split: 0.2, soft: 0.2 }));
  P.push(placed(box(2 * A.hx + 0.3, 0.16, 2 * A.hz + 0.3), C.grey, ap, { y: y + A.high + 0.08 }));
  for (const wx of [-0.95, -0.2, 0.55]) P.push(placed(box(0.5, 0.55, 0.06), C.glass, ap, { x: wx, y: y + 1.35, z: A.hz + 0.02 }));
  P.push(placed(box(0.6, 1.45, 0.06), C.door, ap, { x: 1.15, y: y + 0.73, z: A.hz + 0.02 }));
  // the mast: two dishes and a lightning rod
  const M = S.mast;
  P.push(part(new THREE.CylinderGeometry(0.06, 0.1, M.high, 6), C.grey, { x: M.x, y: y + M.high / 2, z: M.z }));
  P.push(part(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4), C.iron, { x: M.x, y: y + M.high + 0.5, z: M.z }));
  for (const [h, ry] of [[M.high - 0.9, 0.6], [M.high - 2.0, -1.9]]) P.push(part(new THREE.SphereGeometry(0.42, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.4).rotateZ(-Math.PI / 2), C.white, { x: M.x + Math.cos(ry) * 0.16, y: y + h, z: M.z - Math.sin(ry) * 0.16, ry }, { c2: C.whiteShade, split: 0.5, soft: 0.4 }));
  for (const [j, wl] of S.wall.entries()) P.push(placed(jitter(box(0.9, 0.56, 0.34), 0.025, j), j % 2 ? C.stone : C.paving2, wl, { y: y + 0.28 }, { c2: C.stoneDark, split: 0.4, soft: 0.3 }));
  for (const [j, f] of S.fence.entries()) {
    P.push(placed(box(0.06, 1.45, 0.06), C.grey, f, { x: -0.42, y: y + 0.7 }));
    for (const h of [0.35, 0.8, 1.25]) P.push(placed(box(0.9, 0.025, 0.025), C.iron, f, { y: y + h }));
    if (j === S.fence.length - 1) P.push(placed(box(0.06, 1.45, 0.06), C.grey, f, { x: 0.42, y: y + 0.7 }));
  }
  return P;
}
/**
 * What lights up after dark: the red light on the radar station's mast, and the windows of its low building and of
 * the hut, each a pane just proud of its glass. Geometry only (ridge.js gives them their materials and turns them up
 * with the night): { red, panes }.
 */
export function nightParts(S, h) {
  const M = S.mast, A = S.annex, ap = { x: A.x, z: A.z, rot: A.rot }, hp = { x: h.x, z: h.z, rot: h.rot };
  const red = new THREE.SphereGeometry(0.14, 10, 8).translate(M.x, S.y + M.high + 0.1, M.z);
  const pane = (w, ht, turn) => new THREE.PlaneGeometry(w, ht).rotateY(turn);
  const panes = [
    ...[-0.95, -0.2, 0.55].map((wx) => placed(pane(0.42, 0.46, 0), C.lamp, ap, { x: wx, y: S.y + 1.35, z: A.hz + 0.056 })),
    placed(pane(0.47, 0.42, -Math.PI / 2), C.lamp, hp, { x: -(h.hx + 0.075), y: h.y + 1.35 }),
  ];
  return { red, panes };
}

/** A trig pillar: a white post on a plinth, a brass plate on its side. */
export function pillarParts(p) {
  return [
    part(box(0.62, 0.16, 0.62), C.whiteShade, { x: p.x, y: p.y + 0.08, z: p.z }),
    part(new THREE.CylinderGeometry(0.15, 0.2, 1.1, 8), C.white, { x: p.x, y: p.y + 0.7, z: p.z }, { c2: C.whiteShade, split: 0.3, soft: 0.2 }),
    part(box(0.16, 0.12, 0.02), C.brass, { x: p.x, y: p.y + 0.85, z: p.z + 0.19 }),
  ];
}
/** The Casa de Abrigo: a low stone hut with a pitched roof, a door to the path, a bench and a water tap. */
export function hutParts(h) {
  const p = { x: h.x, z: h.z, rot: h.rot }, face = -h.side;   // (its door is on the side the path is)
  // (a three-sided prism lying along the hut, one edge up, flattened; its eaves sit on the walls' tops)
  const rr = h.hz * 1.45, roof = new THREE.CylinderGeometry(rr, rr, 2 * h.hx * 1.1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.45, 1);
  roof.computeBoundingBox();
  roof.translate(0, -roof.boundingBox.min.y, 0);
  const ridge = roof.boundingBox.max.y - roof.boundingBox.min.y;
  return [
    madeOf(placed(box(2 * h.hx, h.high + 0.6, 2 * h.hz), C.stone, p, { y: h.y + h.high / 2 - 0.3 }, { c2: C.stoneDark, split: 0.3, soft: 0.3 }), 'masonry', 2),
    placed(roof, C.roof, p, { y: h.y + h.high - 0.06 }),
    placed(box(2 * h.hx + 0.08, 0.5, 2 * h.hz + 0.08), C.stoneDark, p, { y: h.y + 0.05 }),
    placed(box(0.5, 1.0, 0.5), C.stoneDark, p, { x: h.hx - 0.5, y: h.y + h.high + ridge - 0.2 }),
    // (its window is in the end wall you walk up to: the back wall is against the hill)
    placed(box(0.08, 0.5, 0.55), C.glass, p, { x: -(h.hx + 0.03), y: h.y + 1.35 }),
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
