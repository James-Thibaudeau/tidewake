// The test level, drawn: a flat round island of sand and grass with plain
// blocks on it, and every move of Phase 17 in a row (moves-layout.js says
// where). Nothing in the game leads here: tidewake.debug.moves() does. Its
// ladders, boulders and vines are drawn by ashore.js, as any level's are
// (ladder-art.js, boulder-art.js, vine-art.js); the channels the boulders
// bridge and the vines cross (ponds, a channel of lava) are cut out of the
// ground here, and the timber frames the vines hang from stand here.
// Follows the level contract in shapes.js, plus `ladders` (ladders.js),
// `boulders` (boulders.js), `vines` (vines.js), `pools` (hazards.js) and `moves: true`, which
// says this is the test level.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { TAU } from '../util.js';
import { dress, paints } from '../dress.js';
import { buildMovesLayout, movesGround, MOVES, CHANNELS } from './moves-layout.js';

// what each paint is (dress.js): the blocks and the timber, the earth down in a channel, the island's ground
const MADE = paints({ wood: ['#8a5a2b', '#a87238', '#6e4622'], snow: ['#b9d3df', '#f2f8fb'], stone: ['#3f3c44', '#57535c', '#9c988e', '#bdb9ab', '#4a4038', '#2c2a30'], earth: ['#8d7f63'], sand: ['#b9a67c'] });
const LAND = paints({ grass: ['#86b85c'], sand: ['#cbb98a', '#e8d6a6'] });

/** The island's ground: a disc of grass with the channels cut out of it, and rings of beach round it. */
function groundGeometry() {
  const inner = MOVES.flat - 3, radii = [inner, MOVES.flat - 2.4, MOVES.flat, 37, 40, 43, MOVES.shore], seg = 56;
  const pos = [], col = [], idx = [], c = new THREE.Color();
  // the grass, flat: a round of points and a rectangle left out for each channel
  const rim = [], holes = CHANNELS.map((h) => [[h.x0, h.z0], [h.x1, h.z0], [h.x1, h.z1], [h.x0, h.z1]].map(([x, z]) => new THREE.Vector2(x, z)));
  for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; rim.push(new THREE.Vector2(Math.cos(a) * inner, Math.sin(a) * inner)); }
  const flat = [rim, ...holes].flat();
  c.set('#86b85c');
  for (const v of flat) { pos.push(v.x, MOVES.G, v.y); col.push(c.r, c.g, c.b); }
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(rim, holes)) {
    // (facing up, whichever way round the triangle came)
    const up = (flat[b].y - flat[a].y) * (flat[d].x - flat[a].x) - (flat[b].x - flat[a].x) * (flat[d].y - flat[a].y) > 0;
    if (up) idx.push(a, b, d); else idx.push(a, d, b);
  }
  // the beach
  const base = flat.length;
  radii.forEach((r, j) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, h = j ? movesGround(x, z) : MOVES.G;
      pos.push(x, h, z);
      c.set(j < 1 ? '#86b85c' : h < 0.2 ? '#cbb98a' : '#e8d6a6');
      col.push(c.r, c.g, c.b);
    }
  });
  for (let j = 0; j < radii.length - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const a = base + j * seg + i, b = base + j * seg + ((i + 1) % seg), d = a + seg, e = b + seg;
      idx.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  dress([g], LAND, 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** A channel's sides and bed, as parts: the earth you see down in it. */
function channelParts(h) {
  const P = [], t = 0.6, G = MOVES.G, lava = h.kind === 'lava', side = lava ? '#4a4038' : '#8d7f63', y0 = h.bed - 0.5, hy = G - 0.02 - y0, cy = (G - 0.02 + y0) / 2;
  const sx = h.x1 - h.x0, sz = h.z1 - h.z0, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
  for (const s of [-1, 1]) {
    P.push(part(new THREE.BoxGeometry(t, hy, sz + 2 * t), side, { x: cx + s * (sx + t) / 2, y: cy, z: cz }));
    P.push(part(new THREE.BoxGeometry(sx, hy, t), side, { x: cx, y: cy, z: cz + s * (sz + t) / 2 }));
  }
  P.push(part(new THREE.BoxGeometry(sx, 0.4, sz), lava ? '#2c2a30' : '#b9a67c', { x: cx, y: h.bed - 0.2, z: cz }));
  return P;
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
  const LOOK = { wood: ['#8a5a2b', '#a87238'], snow: ['#b9d3df', '#f2f8fb'], basalt: ['#3f3c44', '#57535c'] };
  for (const b of L.blocks) {
    const sx = b.x1 - b.x0, sz = b.z1 - b.z0, [side, cap] = LOOK[b.look || b.tag] || ['#9c988e', '#bdb9ab'];
    parts.push(part(new THREE.BoxGeometry(sx, b.top - b.y0 - 0.08, sz), side, { x: b.cx, y: (b.top + b.y0 - 0.08) / 2, z: b.cz }));
    parts.push(part(new THREE.BoxGeometry(sx, 0.08, sz), cap, { x: b.cx, y: b.top - 0.04, z: b.cz }));
  }
  for (const h of L.channels) parts.push(...channelParts(h));
  // the frames the vines hang from: posts and beams of timber
  for (const b of L.timbers) parts.push(part(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), b.y1 - b.y0 > 1 ? '#6e4622' : '#8a5a2b', { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, z: (b.z0 + b.z1) / 2 }));
  const p = L.post;
  parts.push(part(new THREE.CylinderGeometry(p.r, p.r, p.y1 - p.y0, 8), '#6e4622', { x: p.x, y: (p.y0 + p.y1) / 2, z: p.z }));
  const blocks = merge(dress(parts, MADE));
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(blocks, propMaterial);
  mesh.name = 'moves:blocks';
  group.add(mesh, new THREE.Mesh(blocks, thinOutline));
  // the lava: a sheet that glows, a little below the banks
  const lavaMat = new THREE.MeshBasicMaterial({ color: '#ff7a1f' }), sheets = [];
  for (const h of L.channels) {
    if (h.kind !== 'lava') continue;
    const g = new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0);
    g.rotateX(-Math.PI / 2);
    g.translate((h.x0 + h.x1) / 2, h.y, (h.z0 + h.z1) / 2);
    sheets.push(g);
    const sheet = new THREE.Mesh(g, lavaMat);
    sheet.name = 'moves:lava';
    group.add(sheet);
  }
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
    boulders: L.boulders,
    vines: L.vines,
    pools: L.pools,
    dispose() {
      group.removeFromParent();
      ground.geometry.dispose();
      groundMat.dispose();
      blocks.dispose();
      lavaMat.dispose();
      for (const g of sheets) g.dispose();
    },
  };
}
