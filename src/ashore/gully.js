// The test gully, drawn: a green ridge with a stone gully winding down its
// back from a walled court to a beach (gully-layout.js says where). Nothing in
// the game leads here: tidewake.debug.run() does. The run itself (the idol,
// the obstacles, the boulder, the gate) is drawn by run-art.js, as any
// level's is; this file draws the ground (a fine ribbon along the gully,
// with its gaps cut into it, over a coarse mesh of the ridge) and the ruin's
// door the boulder comes out of. The ice gully (`I.kind: 'ice'`) is the same
// ground in snow and ice, with a ledge in place of the court and no door.
// Follows the level contract in shapes.js, plus `run` (run.js) and
// `gully: true`, which says this is the test gully.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { buildGullyLayout, GULLY } from './gully-layout.js';
import { dress, paints } from '../dress.js';

const RIBBON = 12;   // how far each side of the path the fine ground reaches (m)
const ACROSS = [-12, -9.5, -7.5, -6.2, -5.5, -4.9, -4.3, -3.8, -3.4, -3.02, -2.98, -1.5, 0, 1.5, 2.98, 3.02, 3.4, 3.8, 4.3, 4.9, 5.5, 6.2, 7.5, 9.5, 12];

// the floor, the banks and the ridge, by kind
const TINT = { stone: ['#b5a98c', '#8d7f63', '#86b85c'], ice: ['#bfe0f0', '#dfe9f1', '#f1f5f9'] };
// and what each is made of, the beaches at their feet and the ruin with them (dress.js)
const MADE = {
  stone: paints({ cliff: [TINT.stone[0]], earth: [TINT.stone[1]], grass: [TINT.stone[2]], sand: ['#cbb98a', '#e8d6a6'] }),
  ice: paints({ ice: [TINT.ice[0]], snow: [TINT.ice[1], TINT.ice[2], '#cfdcec'] }),
  ruin: paints({ stone: ['#a39c8a', '#b9b3a2', '#d6d0bf'], plain: ['#1d1a22'] }),
};

/** A colour for the ground at height `y`, `e` m outside the gully's floor (`beach`: past the gate). */
function tint(c, e, y, beach, kind = 'stone') {
  const T = TINT[kind];
  // (the stone gully comes out onto sand; the ice gully's last stretch is snow, down to the water)
  if (beach || y < 1.9) return c.set(kind === 'ice' ? (y < 0.25 ? '#cfdcec' : T[2]) : y < 0.25 ? '#cbb98a' : '#e8d6a6');
  if (e <= 0.02) return c.set(T[0]);
  if (e < GULLY.bank * 0.8) return c.set(T[1]);
  return c.set(T[2]);
}

function geometry(pos, col, idx, kind = 'stone') {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  dress([g], MADE[kind], 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** The gully and its banks: rows across the path, close together, so the floor, the banks and the gaps' edges are crisp. */
function ribbonGeometry(L) {
  const pts = L.gully.path.pts, pos = [], col = [], idx = [], c = new THREE.Color(), rows = [];
  // a row every 1.2 m, and one each side of every gap's edges
  const at = new Set();
  for (let n = 0; n < pts.length; n += 3) at.add(n);
  at.add(pts.length - 1);
  for (const o of L.run.obstacles) if (o.kind === 'gap') for (const s of [o.s - 0.4, o.s, o.s + 0.4, o.s + o.len - 0.4, o.s + o.len, o.s + o.len + 0.4]) at.add(Math.round(s / L.gully.path.step));
  for (const n of [...at].sort((a, b) => a - b)) {
    const p = pts[n], f = Math.hypot(p.tx, p.tz) || 1, rx = -p.tz / f, rz = p.tx / f;
    rows.push(n);
    ACROSS.forEach((u, i) => {
      const x = p.x + rx * u, z = p.z + rz * u, edge = i === 0 || i === ACROSS.length - 1;
      // (its outer edge dips under the coarse ground, which carries on from there)
      const y = L.groundAt(x, z) - (edge ? 0.6 : 0);
      pos.push(x, y, z);
      tint(c, Math.abs(u) - GULLY.half, y, p.s > L.gully.gate + 1, L.gully.kind);
      col.push(c.r, c.g, c.b);
    });
  }
  const W = ACROSS.length;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  return geometry(pos, col, idx, L.gully.kind);
}

/** The ridge under and round it: a coarse grid, sunk a little where the ribbon lies over it. */
function ridgeGeometry(L) {
  const step = 4, x0 = -112, x1 = 112, z0 = -GULLY.shore - 8, z1 = GULLY.shore + 8, nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
  const pos = [], col = [], idx = [], c = new THREE.Color(), pts = L.gully.path.pts;
  const far = (x, z) => { let d = Infinity; for (let n = 0; n < pts.length; n += 4) d = Math.min(d, Math.hypot(pts[n].x - x, pts[n].z - z)); return d; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, g = L.groundAt(x, z), d = far(x, z);
    const y = (Number.isFinite(g) ? g : GULLY.bed) - (d < RIBBON - 3.5 ? 2.2 : 0);
    pos.push(x, y, z);
    tint(c, 9, y, z > GULLY.gate + 6, L.gully.kind);
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  return geometry(pos, col, idx, L.gully.kind);
}

/** Build the test gully. `I` is whatever stands in for an island (debug.js; `kind`: 'stone' or 'ice'); opts as any level's. */
export function buildGullyLevel(I) {
  const L = buildGullyLayout(I?.kind || 'stone');
  const group = new THREE.Group();
  group.name = `ashore:${I?.name || 'gully'}`;
  const groundMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const ribbon = new THREE.Mesh(ribbonGeometry(L), groundMat), ridge = new THREE.Mesh(ridgeGeometry(L), groundMat);
  ribbon.name = 'gully:ribbon'; ridge.name = 'gully:ridge';
  ribbon.receiveShadow = ridge.receiveShadow = true;
  group.add(ridge, ribbon);
  let ruin = null;
  if (!L.gully.kind) {
    // the ruin at the head of the court: a doorway the boulder fills, dark behind it
    const D = L.gully.door, h = 6.2, w = 5.2, parts = [];
    for (const s of [-1, 1]) parts.push(part(new THREE.BoxGeometry(2.6, h, 2.2), '#a39c8a', { x: s * (w / 2 + 1.3), y: h / 2, z: 2.6 }));
    parts.push(part(new THREE.BoxGeometry(w + 5.6, 1.5, 2.4), '#b9b3a2', { y: h + 0.75, z: 2.6 }));
    parts.push(part(new THREE.BoxGeometry(w + 6.2, 0.22, 2.8), '#d6d0bf', { y: h + 1.6, z: 2.6 }));
    parts.push(part(new THREE.BoxGeometry(w + 0.4, h, 0.3), '#1d1a22', { y: h / 2, z: 0.4 }));
    ruin = merge(dress(parts, MADE.ruin));
    for (const g of parts) g.dispose();
    const door = new THREE.Group();
    door.name = 'gully:door';
    door.add(new THREE.Mesh(ruin, propMaterial), new THREE.Mesh(ruin, thinOutline));
    door.position.set(D.x, D.y, D.z);
    door.rotation.y = D.yaw;
    group.add(door);
  }
  return {
    group,
    gully: true,
    run: L.run,
    colliders: L.colliders,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: L.waterY,
    bounds: L.bounds,
    spawn: L.spawn,
    exit: L.exit,
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    dispose() {
      group.removeFromParent();
      ribbon.geometry.dispose();
      ridge.geometry.dispose();
      groundMat.dispose();
      ruin?.dispose();
    },
  };
}
