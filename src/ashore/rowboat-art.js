// The rowboat every ashore level draws up on its beach: vertex-coloured parts
// in the props style. A level merges the stake and the painter on the sand with
// the rest of its things (one mesh, one ink outline); the boat itself is its own
// mesh, which rowboat.js floats when the sea comes up the beach. Designed in Forma
// and rebuilt here from the same numbers: a lofted hull with a wall you can
// see into, painted in bands (red bottom, a cream boot stripe, blue sides, a
// cream sheer strake), ribs, floorboards, three thwarts, a stem post and a
// transom, rails along the gunwale, oarlocks, two oars and a coil of rope,
// with the painter run up the beach to a stake.
import * as THREE from 'three';
import { landPart as part } from '../props.js';

const RB = {
  bottom: '#b4553a', boot: '#f2e7c9', side: '#3f8ea8', side2: '#387f9a', strake: '#f2e7c9',
  inside: '#c8945e', rib: '#9a6a3c', seat: '#ddb177', rail: '#6b4326', iron: '#3b3f48',
  oar: '#e6c891', blade: '#3f8ea8', rope: '#d9c08a', stake: '#7a5233',
};

// ---- the hull's lines (boat space: x along, bow +x; y up; z across)
const X0 = -1.7, X1 = 1.9, TH = 0.06;   // stern, bow, wall thickness
const xAt = (u) => X0 + (X1 - X0) * u;
function beam(u) {
  if (u < 0.42) return 0.54 + 0.22 * Math.sin((u / 0.42) * Math.PI / 2);
  return Math.max(0.02, 0.76 * Math.pow(Math.max(0, Math.cos(((u - 0.42) / 0.58) * Math.PI / 2)), 0.75));
}
function keel(u) {
  if (u < 0.45) return 0.06 + 0.06 * ((0.45 - u) / 0.45) ** 2;
  return 0.06 + 0.46 * ((u - 0.45) / 0.55) ** 2.3;
}
function sheer(u) {
  if (u < 0.4) return 0.62 + 0.08 * (1 - u / 0.4) ** 2;
  return 0.62 + 0.3 * ((u - 0.4) / 0.6) ** 2;
}
/** [half-width, height] of the section at u, t from the keel (0) to the gunwale (1). */
function sect(u, t, inner = false) {
  const B = beam(u), K = keel(u), H = sheer(u);
  const a = Math.pow(Math.max(0, Math.sin(t * Math.PI / 2)), 0.6);
  const b = 1 - Math.pow(Math.max(0, Math.cos(t * Math.PI / 2)), 1.4);
  if (!inner) return [B * a, K + (H - K) * b];
  const Bi = Math.max(0.01, B - TH), Ki = Math.min(H - 0.02, K + TH);
  return [Bi * a, Ki + (H - Ki) * b];
}
/** Half-width inside the hull at height y. */
function innerW(u, y) {
  let w = 0;
  for (let k = 0; k <= 60; k++) { const [x, h] = sect(u, k / 60, true); if (h <= y) w = x; }
  return w;
}

// the outer paint: bands of t (each side), so the colour lines follow the planking
const T = [0, 0.12, 0.22, 0.3, 0.34, 0.45, 0.55, 0.66, 0.76, 0.88, 1];
const BANDS = [[0, 3, RB.bottom], [3, 4, RB.boot], [4, 6, RB.side], [6, 8, RB.side2], [8, 10, RB.strake]];
const NU = 26;
const U = Array.from({ length: NU + 1 }, (_, k) => 0.5 - 0.5 * Math.cos(Math.PI * k / NU));

/**
 * One wall surface (outer or inner) as a grid: rows along the boat, columns
 * from the port gunwale round the keel to the starboard gunwale, with smooth
 * normals; `cols` picks a run of columns (a band) for its triangles.
 */
function wall(inner) {
  const nc = T.length * 2 - 1, pos = [];
  for (const u of U) {
    for (let j = 0; j < nc; j++) {
      const i = Math.abs(j - (T.length - 1)), s = j < T.length - 1 ? -1 : 1;
      const [w, h] = sect(u, T[i], inner);
      pos.push(xAt(u), h, s * w);
    }
  }
  const quads = (c0, c1) => {
    const idx = [];
    for (let r = 0; r < NU; r++) {
      for (let c = c0; c < c1; c++) {
        const a = r * nc + c, b = a + nc, d = b + 1, e = a + 1;
        if (inner) idx.push(a, e, b, b, e, d); else idx.push(a, b, e, b, d, e);
      }
    }
    return idx;
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(quads(0, nc - 1));
  g.computeVertexNormals();
  const piece = (c0, c1) => { const p = g.clone(); p.setIndex(quads(c0, c1)); return p; };
  return { g, nc, piece };
}

/** The hull's parts in boat space: painted outside, wood inside, the top of the wall. */
function hullParts() {
  const P = [];
  const out = wall(false), mid = T.length - 1;
  for (const [a, b, color] of BANDS) {
    P.push(part(out.piece(mid - b, mid - a), color), part(out.piece(mid + a, mid + b), color));
  }
  P.push(part(wall(true).g, RB.inside));
  // the top of the wall, between the two gunwales (under the rail)
  for (const s of [-1, 1]) {
    const pos = [];
    for (let r = 0; r < NU; r++) {
      const p = (u, inner) => { const [w, h] = sect(u, 1, inner); return [xAt(u), h, s * w]; };
      const a = p(U[r], false), b = p(U[r + 1], false), c = p(U[r], true), d = p(U[r + 1], true);
      if (s > 0) pos.push(...a, ...c, ...b, ...b, ...c, ...d); else pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    P.push(part(g, RB.rail));
  }
  return P;
}

const tube = (pts, r, radial = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, Math.round(pts.length * 1.5)), r, radial, false);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ball = (p, r, color) => part(new THREE.SphereGeometry(r, 8, 6), color, { x: p.x, y: p.y, z: p.z });

/** Rails, keel and stem, transom: the boat's frame. */
function frameParts() {
  const P = [];
  const Us = U.filter((u) => u < 0.985);
  for (const s of [-1, 1]) {
    const pts = Us.map((u) => V(xAt(u), sheer(u) + 0.012, s * (beam(u) - TH / 2)));
    pts.unshift(V(X0 - 0.06, sheer(0) + 0.012, s * (beam(0) - TH / 2)));
    pts.push(V(X1 - 0.02, sheer(1) + 0.012, 0));
    P.push(part(tube(pts, 0.05), RB.rail), ball(pts[0], 0.05, RB.rail));
  }
  // keel, sweeping up into the stem post, which stands proud of the bow
  const kp = Us.map((u) => V(xAt(u), keel(u) - 0.02, 0));
  kp.unshift(V(X0 - 0.05, keel(0) - 0.02, 0));
  kp.push(V(X1 + 0.03, keel(1) + 0.1, 0), V(X1 + 0.05, sheer(1) + 0.16, 0));
  P.push(part(tube(kp, 0.055), RB.rail), ball(kp[kp.length - 1], 0.065, RB.rail));
  // transom: a board across the stern, a little proud of the hull all round
  const shape = new THREE.Shape();
  for (let i = 10; i >= -10; i--) {
    const t = Math.abs(i) / 10, [w, h] = sect(0, t);
    const p = [Math.sign(i || 1) * (w + 0.025), t === 0 ? keel(0) - 0.03 : h + 0.04];
    if (i === 10) shape.moveTo(p[0], p[1]); else shape.lineTo(p[0], p[1]);
  }
  const tr = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false, curveSegments: 1 });
  tr.rotateY(Math.PI / 2);
  // (red below the boot stripe's height, like the sides)
  const lo = keel(0) - 0.03, hi = sheer(0) + 0.04, split = (sect(0, 0.32)[1] - lo) / (hi - lo);
  P.push(part(tr, RB.side, { x: X0 - 0.07, c2: RB.bottom, split, soft: 0.01 }));
  return P;
}

/** Ribs, floorboards, thwarts, breasthook, oarlocks: inside the boat. */
function fittingParts() {
  const P = [];
  for (const u of [0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.72, 0.8]) {
    const pts = [];
    for (let k = -6; k <= 6; k++) {
      const [w, h] = sect(u, Math.abs(k) / 6, true);
      pts.push(V(xAt(u), h + 0.012, Math.sign(k) * Math.max(0, w - 0.016)));
    }
    P.push(part(tube(pts, 0.024, 5), RB.rib));
  }
  // floorboards: three slats along the bottom
  for (const z of [-0.15, 0, 0.15]) {
    P.push(part(new THREE.BoxGeometry(2.15, 0.03, 0.12), RB.seat, { x: -0.28, y: keel(0.45) + TH + 0.05 + Math.abs(z) * 0.25, z }));
  }
  // thwarts: the stern sheets, the rowing thwart, the bow thwart
  for (const [u, d] of [[0.1, 0.36], [0.4, 0.26], [0.66, 0.24]]) {
    const y = sheer(u) - 0.13;
    P.push(part(new THREE.BoxGeometry(d, 0.06, innerW(u, y) * 2 + 0.03), RB.seat, { x: xAt(u), y }));
  }
  // breasthook: a knee of wood across the bow, a triangle pointing forward
  P.push(part(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 3), RB.seat, { x: xAt(0.88) + 0.02, y: sheer(0.9) - 0.04, ry: Math.PI / 2 }));
  // oarlocks: a pin and a crutch on each gunwale, just aft of the rowing thwart
  const u = 0.32, x = xAt(u), y = sheer(u) + 0.04;
  for (const s of [-1, 1]) {
    const z = s * (beam(u) - TH / 2);
    P.push(part(new THREE.BoxGeometry(0.16, 0.05, 0.1), RB.rail, { x, y: y + 0.01, z }));
    P.push(part(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), RB.iron, { x, y: y + 0.07, z }));
    P.push(part(new THREE.TorusGeometry(0.055, 0.016, 5, 8, Math.PI), RB.iron, { x, y: y + 0.17, z, rz: Math.PI }));
  }
  return P;
}

/** An oar from its grip at `a` to its tip at `b` (boat space), the blade lying flat. */
function oarParts(a, b) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const pitch = Math.asin(d.y / L), yaw = Math.atan2(-d.z, d.x);
  // each piece is made along +x (a cylinder's own axis turned onto x), then laid along a → b
  const along = (geo, color, t, s = {}) => {
    const g = part(geo, color, { ...s, x: t, rz: -Math.PI / 2 });
    g.rotateZ(pitch);
    g.rotateY(yaw);
    g.translate(a.x, a.y, a.z);
    return g;
  };
  return [
    along(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8), RB.rail, 0.11),
    along(new THREE.CylinderGeometry(0.034, 0.038, L - 0.62, 8), RB.oar, 0.22 + (L - 0.62) / 2),
    // the blade: flat (thin across the geometry's x, which ends up vertical), painted at the tip
    along(new THREE.SphereGeometry(0.5, 10, 6), RB.oar, L - 0.3, { sx: 0.035, sy: 0.62, sz: 0.16 }),
    along(new THREE.SphereGeometry(0.5, 10, 6), RB.blade, L - 0.17, { sx: 0.042, sy: 0.34, sz: 0.168 }),
  ];
}

/** Oars and the coil of rope: the loose things, in boat space. */
function gearParts() {
  const P = [];
  // one oar fore-and-aft on the stern sheets and the bow thwart…
  const y = Math.max(sheer(0.1), sheer(0.66)) - 0.13 + 0.07;
  P.push(...oarParts(V(-1.55, y, 0.2), V(0.9, y + 0.01, 0.16)));
  // …the other across them, its blade out over the gunwale
  P.push(...oarParts(V(-1.2, 0.6, -0.34), V(1.0, 0.82, 0.86)));
  const cy = keel(0.76) + TH + 0.04;
  P.push(part(new THREE.TorusGeometry(0.15, 0.035, 6, 14), RB.rope, { x: xAt(0.76), y: cy, rx: Math.PI / 2 }));
  P.push(part(new THREE.TorusGeometry(0.115, 0.035, 6, 12), RB.rope, { x: xAt(0.76), y: cy + 0.06, rx: Math.PI / 2 }));
  P.push(part(new THREE.TorusGeometry(0.135, 0.035, 6, 12), RB.rope, { x: xAt(0.76) + 0.03, y: cy + 0.12, z: 0.02, rx: Math.PI / 2 - 0.15 }));
  return P;
}

// How the boat lies: built bow +x, drawn bow up the beach (-x), heeled onto its bilge, bow up a touch.
function lie(g) {
  return g.rotateY(Math.PI).rotateX(0.07).rotateZ(-0.03);
}

// The painter: it falls from the stem head, lies along the sand and climbs the stake, which
// leans away from the pull. The stem head is on the boat; from where the rope meets the sand
// on, it is the beach's (the boat floats off it when the sea comes in: rowboat.js).
const HEAD = V(X1 + 0.06, sheer(1) + 0.1, 0).applyAxisAngle(V(0, 1, 0), Math.PI).applyAxisAngle(V(1, 0, 0), 0.07).applyAxisAngle(V(0, 0, 1), -0.03);
const STAKE = -(X1 + 1.1), SZ = -0.25;
const ROPE = [HEAD, V(HEAD.x - 0.12, HEAD.y - 0.35, SZ * 0.2), V(HEAD.x - 0.3, 0.06, SZ * 0.55), V(STAKE + 0.35, 0.03, SZ * 0.9), V(STAKE + 0.08, 0.1, SZ), V(STAKE - 0.03, 0.3, SZ)];
/** Where the painter leaves the stem head and where it meets the sand, in the boat's own space as it lies (rowboatParts' b at 0, 0, 0). */
export const PAINTER = { head: HEAD.clone(), foot: ROPE[2].clone(), r: 0.028, color: RB.rope };

/** Laid where `b` says: turned by b.rot about y, its keel at b.y on the sand. */
function place(P, b) {
  for (const g of P) {
    g.rotateY(b.rot);
    g.translate(b.x, b.y - 0.03, b.z);
  }
  return P;
}

/** The boat alone, as it lies on the sand, in its own space (rowboatParts' b at 0, 0, 0): what floats. */
export function rowboatBoatParts() {
  return [...hullParts(), ...frameParts(), ...fittingParts(), ...gearParts()].map(lie);
}

// the stake, and the painter's eye round it
const stakeParts = () => [
  part(new THREE.CylinderGeometry(0.055, 0.07, 0.75, 7), RB.stake, { x: STAKE, y: 0.12, z: SZ, rz: 0.2 }),
  part(new THREE.TorusGeometry(0.075, 0.025, 5, 10), RB.rope, { x: STAKE - 0.05, y: 0.3, z: SZ, rx: Math.PI / 2, ry: 0.2 }),
];

/** What stays on the beach when the boat floats: the painter from where it meets the sand, and its stake. */
export function rowboatStakeParts(b) {
  return place([part(tube(ROPE.slice(2), PAINTER.r, 6), RB.rope), ...stakeParts()], b);
}

/**
 * A rowboat drawn up on the sand: its transom to the sea (local +x) and its bow
 * up the beach, heeled a little onto its bilge, its painter made fast to a stake.
 * All of it, standing still (the gallery's); a level draws the stake and lets
 * rowboat.js float the boat.
 */
export function rowboatParts(b) {
  return place([...rowboatBoatParts(), part(tube(ROPE, PAINTER.r, 6), RB.rope), ...stakeParts()], b);
}
