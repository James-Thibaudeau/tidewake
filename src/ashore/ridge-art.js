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

export const C = {
  heather: '#6f9150', broom: '#8fa650', moss: '#587a46',
  ash: '#8f5d46', ash2: '#a56c4c', band: '#6e4f66', basalt: '#5a5a64', basaltDark: '#44434d',
  sand: '#cdbf9c', sand2: '#b9ab8a', wet: '#9c9480', seabed: '#6f7f86',
  paving: '#ddd3bb', paving2: '#c8bca1', step: '#cfc3a8', kerb: '#a89c84', stone: '#b3aa9a', stoneDark: '#8a8377',
  rail: '#3f7a52', railDark: '#2f5c3f',
  white: '#f3f1ea', whiteShade: '#d5d6d2', wood: '#8a643c', woodDark: '#6a4a2b', roof: '#7a4a3a', door: '#4a3526',
  yellow: '#f2c230', red: '#c8322c', lamp: '#ffd98a', iron: '#3b3f45', grey: '#8d949b', panel: '#dfe3e6', glass: '#33414d', brass: '#b8923a',
};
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

/** One slab of the paving: a pale flag, a joint's width short of the next, bedded on a darker kerb. On a slope it is a step. */
export function treadParts(p) {
  const seed = seedOf(p), tone = seed % 3 ? C.paving : C.paving2, two = p.hx > 0.4 && seed % 2;
  const P = [placed(box(2 * p.hx, p.thick - 0.07, 2 * p.hz), C.kerb, p, { y: p.top - 0.07 - (p.thick - 0.07) / 2 }, { c2: C.stoneDark, split: 0.5, soft: 0.3 })];
  // (a long slab is two flags, a short one a single step with a worn nosing)
  for (const k of two ? [-1, 1] : [0]) {
    const half = two ? p.hx / 2 : p.hx;
    P.push(placed(box(2 * half - 0.05, 0.08, 2 * p.hz - 0.1), k > 0 ? C.paving2 : tone, p, { x: k * half, y: p.top - 0.04 }));
  }
  return P;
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
  for (let i = 1; i < pts.length; i++) { bar(pts[i - 1], pts[i], high - 0.03, 0.055, C.rail); bar(pts[i - 1], pts[i], high * 0.5, 0.04, C.railDark); }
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
 * of rock whose outside meets the rib on either side and whose inside is the arch you walk under; a rock
 * face at each mouth. Its outside is coloured by groundColour, as the ground is, so it reads as the same
 * mountain; its inside darkens with every metre in. Returns one geometry (drawn two-sided, no ink) and the
 * dressed stones round each mouth as parts.
 */
export function tunnelLiner(L, k) {
  const [a, b] = L.tunnels[k], T = WALK.tunnel, pos = [], col = [], c = new THREE.Color(), stones = [];
  const sections = [];
  for (let s = a; s <= b + 1e-6; s += 0.5) {
    const q = L.main.at(s), top = q.y + Math.max(L.ribAt(k, s), T.head + 1.1) + 0.3, U = T.half + 0.4;
    const at = (u, y) => ({ x: q.x - q.tz * u, y, z: q.z + q.tx * u });
    const rough = (u, j) => 0.3 * noise2(s * 0.6 + j * 3.1, u * 0.5 + k, 31);
    const foot = (u) => Math.max(q.y + T.head + 0.6, L.groundH(q.x - q.tz * u, q.z + q.tx * u) - 0.4);
    const outer = [[-U, foot(-U)], [-U * 0.7, Math.max(foot(-U * 0.7), top - 0.7)], [-U * 0.32, top], [U * 0.32, top], [U * 0.7, Math.max(foot(U * 0.7), top - 0.7)], [U, foot(U)]]
      .map(([u, y], j) => at(u, y + rough(u, j)));
    const half = WALK.width / 2 + 0.06;
    const inner = [[-half, -0.3], [-half, 1.85], [-half * 0.5, T.head - 0.12], [half * 0.5, T.head - 0.12], [half, 1.85], [half, -0.3]].map(([u, y]) => at(u, q.y + y));
    sections.push({ s, q, outer, inner, dark: lerp(1, 0.24, smoothstep(0, 3, Math.min(s - a, b - s))) });
  }
  const tint = (p, slope, k2) => { groundColour(c, p.x, p.z, p.y, slope, 'stone'); return [c.r * k2, c.g * k2, c.b * k2]; };
  const quad = (p0, p1, p2, p3, c0, c1, c2, c3) => { for (const [p, cc] of [[p0, c0], [p1, c1], [p2, c2], [p0, c0], [p2, c2], [p3, c3]]) { pos.push(p.x, p.y, p.z); col.push(...cc); } };
  for (let i = 1; i < sections.length; i++) {
    const A = sections[i - 1], B = sections[i];
    for (let j = 1; j < 6; j++) {
      // the outside: turf on the crown, rock on its flanks; the inside: bare rock, darker the further in
      const slope = j === 3 ? 0.3 : 1.7;
      quad(A.outer[j - 1], A.outer[j], B.outer[j], B.outer[j - 1], tint(A.outer[j - 1], slope, 1), tint(A.outer[j], slope, 1), tint(B.outer[j], slope, 1), tint(B.outer[j - 1], slope, 1));
      quad(A.inner[j - 1], A.inner[j], B.inner[j], B.inner[j - 1], tint(A.inner[j - 1], 1.7, A.dark * 0.8), tint(A.inner[j], 1.7, A.dark * 0.8), tint(B.inner[j], 1.7, B.dark * 0.8), tint(B.inner[j - 1], 1.7, B.dark * 0.8));
    }
  }
  for (const M of [sections[0], sections[sections.length - 1]]) {
    // the face at a mouth, and the stones dressed round its arch
    for (let j = 1; j < 6; j++) quad(M.outer[j - 1], M.outer[j], M.inner[j], M.inner[j - 1], tint(M.outer[j - 1], 1.7, 0.9), tint(M.outer[j], 1.7, 0.9), tint(M.inner[j], 1.7, 0.72), tint(M.inner[j - 1], 1.7, 0.72));
    const rot = Math.atan2(-M.q.tz, M.q.tx);
    for (let j = 0; j < M.inner.length; j++) {
      for (const f of j < M.inner.length - 1 ? [0, 0.5] : [0]) {
        const p = M.inner[j], n = M.inner[Math.min(M.inner.length - 1, j + 1)], x = lerp(p.x, n.x, f), y = lerp(p.y, n.y, f), z = lerp(p.z, n.z, f);
        const out = 0.16, ux = x - M.q.x, uz = z - M.q.z, ul = Math.hypot(ux, uz) || 1;
        stones.push(part(jitter(box(0.34, 0.44, 0.4), 0.03, j * 7 + k), (j + (f ? 1 : 0)) % 2 ? C.paving2 : C.stone, { x: x + (ux / ul) * out, y: y + (y > M.q.y + 1.8 ? out : 0.2), z: z + (uz / ul) * out, ry: rot }));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { rock: g, stones };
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
  P.push(ball);
  // the door, on the side the summit's paving is, and its steps
  const dx = Math.cos(-0.5), dz = Math.sin(-0.5);
  at(box(0.1, 1.5, 0.75), C.door, { x: dx * (T.r + 0.02), y: 0.72 + 0.75, z: dz * (T.r + 0.02), ry: 0.5 });
  for (let j = 0; j < 4; j++) at(box(0.34, 0.18, 1.1), C.stone, { x: dx * (T.r + 0.2 + j * 0.3), y: 0.63 - j * 0.18, z: dz * (T.r + 0.2 + j * 0.3), ry: 0.5 });
  // the low building: white walls, a grey flat roof with an edge to it, three windows and a door
  const A = S.annex, ap = { x: A.x, z: A.z, rot: A.rot };
  P.push(placed(box(2 * A.hx, A.high, 2 * A.hz), C.white, ap, { y: y + A.high / 2 }, { c2: C.whiteShade, split: 0.2, soft: 0.2 }));
  P.push(placed(box(2 * A.hx + 0.3, 0.16, 2 * A.hz + 0.3), C.grey, ap, { y: y + A.high + 0.08 }));
  for (const wx of [-0.95, -0.2, 0.55]) P.push(placed(box(0.5, 0.55, 0.06), C.glass, ap, { x: wx, y: y + 1.35, z: -A.hz - 0.02 }));
  P.push(placed(box(0.6, 1.45, 0.06), C.door, ap, { x: 1.15, y: y + 0.73, z: -A.hz - 0.02 }));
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
  // (a three-sided prism lying along the hut, one edge up)
  const rr = h.hz * 1.45, roof = new THREE.CylinderGeometry(rr, rr, 2 * h.hx * 1.1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  return [
    placed(box(2 * h.hx, h.high + 0.6, 2 * h.hz), C.stone, p, { y: h.y + h.high / 2 - 0.3 }, { c2: C.stoneDark, split: 0.3, soft: 0.3 }),
    placed(roof, C.roof, p, { y: h.y + h.high + 0.3 + rr * 0.5 * 0.45, sy: 0.45 }),
    placed(box(2 * h.hx + 0.08, 0.5, 2 * h.hz + 0.08), C.stoneDark, p, { y: h.y + 0.05 }),
    placed(box(0.5, 0.9, 0.5), C.stoneDark, p, { x: h.hx - 0.5, y: h.y + h.high + 1.0 }),
    placed(box(0.55, 0.5, 0.08), C.glass, p, { x: -1.2, y: h.y + 1.35, z: -face * (h.hz + 0.03) }),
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
