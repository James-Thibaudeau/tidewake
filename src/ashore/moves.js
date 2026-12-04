// The test level, drawn: a flat round island of sand and grass with plain
// blocks on it, and every move of Phase 17 in a row (moves-layout.js says
// where). Nothing in the game leads here: tidewake.debug.moves() does. Its
// ladders are drawn by ashore.js, as any level's are (ladder-art.js).
// Follows the level contract in shapes.js, plus `ladders` (ladders.js) and
// `moves: true`, which says this is the test level.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { TAU } from '../util.js';
import { buildMovesLayout, movesGround, MOVES } from './moves-layout.js';

/** The island's ground: rings of a disc, grass in the middle and a beach round it. */
function groundGeometry() {
  const radii = [0, 8, 16, 24, MOVES.flat - 3, MOVES.flat - 2.4, MOVES.flat, 37, 40, 43, MOVES.shore], seg = 56;
  const pos = [], col = [], idx = [], c = new THREE.Color();
  radii.forEach((r, j) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, h = movesGround(x, z);
      pos.push(x, h, z);
      c.set(j < 5 ? '#86b85c' : h < 0.2 ? '#cbb98a' : '#e8d6a6');
      col.push(c.r, c.g, c.b);
    }
  });
  for (let j = 0; j < radii.length - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i, b = j * seg + ((i + 1) % seg), d = a + seg, e = b + seg;
      idx.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Build the test level. `I` is whatever stands in for an island (debug.js); opts as any level's. */
export function buildMovesLevel(I) {
  const L = buildMovesLayout();
  const group = new THREE.Group();
  group.name = `ashore:${I?.name || 'moves'}`;
  const groundMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const ground = new THREE.Mesh(groundGeometry(), groundMat);
  ground.name = 'moves:ground';
  group.add(ground);
  // the blocks: plain stone with a paler top, so a ledge's edge reads from below
  const parts = [];
  for (const b of L.blocks) {
    const sx = b.x1 - b.x0, sz = b.z1 - b.z0, wood = b.tag === 'wood';
    parts.push(part(new THREE.BoxGeometry(sx, b.top - b.y0 - 0.08, sz), wood ? '#8a5a2b' : '#9c988e', { x: b.cx, y: (b.top + b.y0 - 0.08) / 2, z: b.cz }));
    parts.push(part(new THREE.BoxGeometry(sx, 0.08, sz), wood ? '#a87238' : '#bdb9ab', { x: b.cx, y: b.top - 0.04, z: b.cz }));
  }
  const p = L.post;
  parts.push(part(new THREE.CylinderGeometry(p.r, p.r, p.y1 - p.y0, 8), '#6e4622', { x: p.x, y: (p.y0 + p.y1) / 2, z: p.z }));
  const blocks = merge(parts);
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(blocks, propMaterial);
  mesh.name = 'moves:blocks';
  group.add(mesh, new THREE.Mesh(blocks, thinOutline));
  return {
    group,
    moves: true,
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
    ladders: L.ladders,
    dispose() {
      group.removeFromParent();
      ground.geometry.dispose();
      groundMat.dispose();
      blocks.dispose();
    },
  };
}
