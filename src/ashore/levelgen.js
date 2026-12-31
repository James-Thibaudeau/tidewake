// Ashore levels: turns a layout (modules.js) into a renderable level that
// follows the contract in shapes.js. One merged terrain mesh, one merged
// mesh (+ ink outline) for every platform, instanced decoration. A volcanic
// island also gets its lava, steam and crumbling pieces (volcanic-life.js),
// a cold one its ice, pennants and falling snow (cold-life.js), and both the
// lists of what crumbles, throws you up and blows (hazards.js). Every island
// has its crabs and gulls (critters.js; drawn by critter-art.js), and nothing
// grows where a crab walks, nor on the book's flower or the way to it (flowers.js).
// Every ordinary island has its set piece (set-pieces.js; drawn by set-piece-art.js), and one
// far island his last cairn on its beach (far-cairn.js; far-cairn-art.js). A cold one has its frozen pond (frozen-pond.js).
import * as THREE from 'three';
import { PROPS, merge, propMaterial, propOutline, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, noise2, TAU, clamp } from '../util.js';
import { cyl } from './shapes.js';
import { layoutLevel, validateLayout, LIMITS, MODULE_TYPES } from './modules.js';
import { pieceParts, lookoutTreeParts } from './pieces.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { timberParts } from './vine-art.js';
import { buildVolcanicLife, buildLooseLife } from './volcanic-life.js';
import { buildColdLife } from './cold-life.js';
import { buildCritterLife } from './critter-art.js';
import { onCrabLine, onGullPatch } from './critters.js';
import { buildCoastTerrain, coastDecor } from './coast-art.js';
import { buildInlandArt, WATER } from './inland-art.js';
import { buildSwims } from './swim-art.js';
import { buildCaves } from './cave-art.js';
import { inLining, underRoof } from './caves.js';
import { buildSetPiece } from './set-piece-art.js';
import { buildFarCairn } from './far-cairn-art.js';
import { CAIRN } from './far-cairn.js';
import { stillWater } from './still-water.js';
import { BED } from './plans/coast-ground.js';
import { groundKinds } from '../land-surfaces.js';

export { validateLayout, LIMITS, MODULE_TYPES };

const PALETTE = {
  temperate: { sand: '#ecd9a0', wet: '#c9b27a', grass: '#6cc24a', grass2: '#58b043', rock: '#8f877d', rock2: '#7d756b', seabed: '#b9a77a' },
  // rocky: grey shingle, thin turf broken by scree, darker banded walls
  rocky: { sand: '#cfc6b2', wet: '#a99f8c', grass: '#86ab55', grass2: '#76984b', scree: '#a39a8d', rock: '#8a8178', rock2: '#6a625a', seabed: '#a2967f' },
  // tropical: pale coral sand, lush green, warm coral-brown rock, a bright seabed
  tropical: { sand: '#f6e4ae', wet: '#dcc58c', grass: '#78cf55', grass2: '#5fbd48', rock: '#b39377', rock2: '#957659', seabed: '#e8d8a6' },
  // volcanic: black sand; the ground is dark rock in two tones (grass,
  // grass2) with drifts of pale ash (scree) and only a few patches of tough
  // olive grass (patch, and the tufts); dark banded walls with a rust-red
  // band; the lava's banks scorched orange-brown (ember)
  volcanic: { sand: '#5b5556', wet: '#433d3e', grass: '#4d4648', grass2: '#5a5254', scree: '#7b726e', patch: '#6e7546', tuft: '#767d4c',
    rock: '#5b5355', rock2: '#6c4a41', seabed: '#4a4243', ember: '#8a4a2e' },
  // cold: grey shingle; the meadow is frosted grass (grass, grass2) with
  // drifts of snow (scree) and the odd patch still green (patch); above
  // cliff 1 it is all snow, in two tones with blue shadow (snow, snow2,
  // snowShade); blue-grey walls with a pale band of ice
  // russet (24.4, the russet isles past the edge: temperate in autumn, I.russet): pale dry grass, warm sand
  russet: { sand: '#ecd9a0', wet: '#c4ab78', grass: '#c3b86a', grass2: '#b0a65c', tuft: '#b8a95a', rock: '#8f877d', rock2: '#7d756b', seabed: '#b9a77a' },
  cold: { sand: '#cfd2d2', wet: '#a7afb4', grass: '#a9c3a0', grass2: '#bfd2b6', scree: '#eef3fa', patch: '#86ab78', tuft: '#93ad8a',
    rock: '#8d97a3', rock2: '#a9bccb', seabed: '#8a9aa6', snow: '#f4f8ff', snow2: '#e6edf7', snowShade: '#cfdcec' },
};

// What grows (or lies about) on each biome's land. density scales the tree
// and bush counts; seaStacks stand offshore; boulders: spacing at the foot of
// cliff 1 and the mesa.
const TREES = [['roundTree', 0.36], ['pine', 0.24], ['birch', 0.14], ['fruitTree', 0.08], ['bush', 0.1], ['berryBush', 0.05], ['flower', 0.03]];
const DECOR = {
  temperate: { trees: TREES, density: 1, tufts: 1, flowers: 1, boulders: [4.5, 4], seaStacks: 0 },
  // russet: red and gold maples among dark pines, the grass going over (24.4)
  russet: { trees: [['maple', 0.3], ['goldMaple', 0.2], ['pine', 0.22], ['bush', 0.12], ['berryBush', 0.06], ['rock', 0.06], ['flower', 0.04]],
    density: 0.95, tufts: 0.9, flowers: 0.6, boulders: [4.5, 4], seaStacks: 0 },
  rocky: { trees: [['pine', 0.36], ['rock', 0.3], ['bush', 0.2], ['deadTree', 0.07], ['birch', 0.04], ['flower', 0.03]],
    density: 0.5, tufts: 0.55, flowers: 0.3, boulders: [3.2, 3], seaStacks: 16 },
  tropical: { trees: [['palm', 0.46], ['bush', 0.2], ['berryBush', 0.1], ['fruitTree', 0.06], ['flower', 0.12], ['rock', 0.06]],
    density: 0.85, tufts: 0.9, flowers: 1.6, boulders: [5.5, 5], seaStacks: 0, beachPalms: 14 },
  // volcanic: mostly dark boulders and burnt trees, now and then a bush or a
  // hardy pine; a few tufts of grass; dark stacks offshore
  volcanic: { trees: [['darkRock', 0.5], ['deadTree', 0.28], ['rock', 0.1], ['bush', 0.07], ['pine', 0.05]],
    density: 0.5, tufts: 0.18, flowers: 0, boulders: [3.6, 3.4], boulder: 'darkRock', seaStacks: 8, dark: true,
    summit: [['darkRock', 0.6], ['rock', 0.3], ['deadTree', 0.1]], beach: [['darkRock', 0.7], ['rock', 0.3]] },
  // cold: snow pines thick on the meadow and the terrace, snowy boulders, a
  // bare tree here and there; hardly a tuft; ice standing offshore
  cold: { trees: [['snowPine', 0.6], ['snowRock', 0.22], ['pine', 0.1], ['deadTree', 0.08]],
    density: 0.9, tufts: 0.3, flowers: 0, boulders: [3.8, 3.6], boulder: 'snowRock', seaStacks: 12, ice: true,
    summit: [['snowRock', 0.75], ['rock', 0.25]], beach: [['snowRock', 0.5], ['rock', 0.5]] },
};

// ----------------------------------------------------------------- terrain
const EDGE = 0.04; // m between the last row of rock and the first of grass
/**
 * A structured polar grid whose columns each follow that angle's own ring
 * radii, so cliff faces and moat banks get dense rows wherever they wobble to.
 */
function buildTerrain(T, pal, seed, kinds) {
  const { Rt, S1, S2, W1, W2, Sm, MW, BANK } = T;
  const nom = (len, step) => Math.max(2, Math.round(len / step));
  // [radius function, rows to the next knot]; a crater's wall and the outcrop
  // over it need rows close together (the outcrop's sides run along the columns)
  const top = T.Rc ? [[() => 0.3, nom(S2 * 0.55 - 1.7, 0.45)], [(a) => T.Rc(a) - T.crater.wall - 0.1, 7], [(a) => T.Rc(a) + 0.1, nom(S2 * 0.45 - 0.7, 0.9)]]
    : [[() => 0.6, nom(S2 - W2 - 1.2, 1.2)]];
  const knots = [
    ...top,
    // (a row of grass a hair either side of each rock face, so rock meets grass
    // at a crisp line instead of fading into it across a row of triangles)
    [(a) => T.R2(a) - W2 - 0.6, 2], [(a) => T.R2(a) - W2 - EDGE, 1], [(a) => T.R2(a) - W2, 5], [(a) => T.R2(a), 1], [(a) => T.R2(a) + EDGE, 2], [(a) => T.R2(a) + 0.6, nom(S1 - S2, 1.15)],
    [(a) => T.R1(a) - W1 - 0.6, 2], [(a) => T.R1(a) - W1 - EDGE, 1], [(a) => T.R1(a) - W1, 5], [(a) => T.R1(a), 1], [(a) => T.R1(a) + EDGE, 2], [(a) => T.R1(a) + 0.6, nom(Sm - S1 - MW - BANK, 1.15)],
    [(a) => T.moatIn(a) - 0.4, nom(2 * (MW + BANK) + 0.8, 0.45)], [(a) => T.moatOut(a) + 0.4, nom(Rt * 0.06, 1)],
    [(a) => T.Rb(a) - 0.8, nom(Rt * 0.13, 0.6)], [(a) => T.Rs(a), 2], [(a) => T.Rs(a) + 1.2, 6], [(a) => T.Rs(a) * 1.35, 0],
  ];
  const rowsPer = knots.slice(0, -1).reduce((n, k) => n + k[1], 0) + 1;
  const SEG = 168, cols = SEG + 1;
  const pos = new Float32Array((rowsPer * cols + 1) * 3);
  const col = new Float32Array((rowsPer * cols + 1) * 3);
  const hs = new Float32Array(rowsPer * cols), surf = new Float32Array(rowsPer * cols + 1);
  const C = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, new THREE.Color(v)]));
  const tmp = new THREE.Color();
  let made = 0; // what the point is made of (land-surfaces.js), by the paint it is given
  const paint = (name) => { made = kinds[name]; return tmp.copy(C[name]); };
  for (let j = 0; j < cols; j++) {
    const a = (j / SEG) * TAU;
    const R = knots.map(([f]) => f(a));
    const r1 = T.R1(a), r2 = T.R2(a);
    let row = 0;
    for (let k = 0; k < knots.length - 1; k++) {
      const n = knots[k][1];
      for (let m = 0; m < n; m++) setVert(row++, R[k] + (R[k + 1] - R[k]) * (m / n));
    }
    setVert(row++, R[knots.length - 1]);
    function setVert(i, r) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = Math.max(T.hRA(r, a, x, z), -7);
      const kk = i * cols + j;
      hs[kk] = h;
      pos[kk * 3] = x; pos[kk * 3 + 1] = h; pos[kk * 3 + 2] = z;
      const n = noise2(x * 0.11, z * 0.11, seed + 5);
      const cliff = (r <= r1 + 1e-4 && r >= r1 - W1 - 1e-4) || (r <= r2 + 1e-4 && r >= r2 - W2 - 1e-4);
      if (h < -0.4) paint('seabed');
      // inside a crater: banded rock, scorched hotter towards the lava
      else if (T.Rc && r < T.Rc(a) + 0.05 && h < T.summit - 0.1) paint('rock').lerp(C.rock2, 0.5 + 0.5 * Math.sin(h * 2.3 + n * 2)).lerp(C.ember, clamp((T.summit - h) / T.crater.depth, 0, 1) * 0.8);
      else if (cliff) paint('rock').lerp(C.rock2, 0.5 + 0.5 * Math.sin(h * 1.7 + n * 2)); // strata
      else if (h < 0.35) paint(C.ember && Math.abs(r - T.Rm(a)) < T.mw(a) + T.BANK ? 'ember' : 'wet');
      else if (T.groundTag(x, z) === 'sand') paint('sand');
      // (snow above cliff 1: blue in the hollows, and under the mesa's wall)
      else if (C.snow && r < r1) paint(n < -0.25 ? 'snowShade' : n > 0.15 ? 'snow2' : 'snow');
      else if (C.scree && n < -0.12) paint('scree');
      else if (C.patch && n > 0.7) paint('patch');
      else paint(n > 0.1 ? 'grass2' : 'grass');
      const v = 1 + noise2(x * 0.4, z * 0.4, 9) * 0.035;
      col[kk * 3] = tmp.r * v; col[kk * 3 + 1] = tmp.g * v; col[kk * 3 + 2] = tmp.b * v;
      surf[kk] = made;
    }
  }
  const c0 = rowsPer * cols;
  pos[c0 * 3 + 1] = T.hRA(0, 0, 0, 0);
  paint('grass'); surf[c0] = made; col[c0 * 3] = tmp.r; col[c0 * 3 + 1] = tmp.g; col[c0 * 3 + 2] = tmp.b;
  const idx = [];
  for (let j = 0; j < SEG; j++) idx.push(c0, j + 1, j);
  for (let i = 0; i < rowsPer - 1; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
      if (hs[a] < -5 && hs[b] < -5 && hs[c] < -5 && hs[d] < -5) continue;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const m = new THREE.Mesh(g, mat);
  m.name = 'terrain';
  return m;
}

// ------------------------------------------------------------------ decor
/** The distance from (x, z) to the line from a to b ([x, z] each). */
function toSegment(x, z, [x0, z0], [x1, z1]) {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
  const t = clamp(((x - x0) * dx + (z - z0) * dz) / l2, 0, 1);
  return Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
}
const TALL = new Set(['roundTree', 'pine', 'birch', 'fruitTree', 'deadTree', 'palm', 'snowPine']);

function buildDecor(L, group, colliders, quality, seed) {
  const { T, keepOut, walks } = L, D = DECOR[L.look || L.biome] || DECOR.temperate;
  const rng = mulberry32(seed * 31 + 17);
  const low = quality === 'low';
  const buckets = {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  // distance from a point to any walked path
  const segs = [];
  for (const w of [...walks, ...(L.paths || [])]) for (let i = 1; i < w.length; i++) segs.push([w[i - 1], w[i]]);
  const nearWalk = (x, z, r) => segs.some(([[x0, z0], [x1, z1]]) => {
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - x0) * dx + (z - z0) * dz) / l2, 0, 1);
    return Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t)) < r;
  });
  const free = (x, z, pad) => !keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + pad) && !nearWalk(x, z, 1.6 + pad);
  // (nothing stands where a crab walks, and no tree on a gull's patch. It is left out
  // after the dice are thrown for it, so everything else on the island is where it was
  // before there were crabs)
  const crabWalk = (x, z, pad) => onCrabLine(L.critters, x, z, pad);
  // (nor on the pressed-flower book's flower, nor across the way to it from the path: the same)
  const F = L.flower, way = F?.from ? [F.from, [F.x, F.z]] : [[F?.x, F?.z], [F?.x, F?.z]];
  const byFlower = (x, z, pad) => !!F && toSegment(x, z, way[0], way[1]) < pad;
  // (nor on the set piece, nor across the way to it: set-pieces.js. The same again)
  // (nor on his last cairn, the one far island that has it: far-cairn.js)
  // (nor on the frozen pond, nor across the way to it: frozen-pond.js. The same; Climb keeps its own clear itself)
  const stands = [L.piece, L.hisCairn, ...L.ponds.filter((P) => P.way).map((P) => ({ x: P.x, z: P.z, keep: P.r + BED.rim + 0.4, way: P.way }))].filter(Boolean);
  const byPiece = (x, z, pad) => stands.some((S) => Math.hypot(S.x - x, S.z - z) < S.keep + pad || S.way.some((p, i) => i && toSegment(x, z, S.way[i - 1], p) < 0.8 + pad));
  const put = (type, x, z, s, rotX = 0) => {
    const h = T.groundAt(x, z);
    if (!Number.isFinite(h)) return false;
    e.set(rotX, rng() * TAU, 0); q.setFromEuler(e);
    v.set(x, h - 0.12, z);
    sc.set(s, s * (0.88 + rng() * 0.25), s);
    m.compose(v, q, sc);
    if (type !== 'grassTuft' && type !== 'pebble' && crabWalk(x, z, 0.5 + (TALL.has(type) ? 0.4 : 0.6) * s)) return true;
    if (TALL.has(type) && onGullPatch(L.critters, x, z)) return true;
    if (type !== 'grassTuft' && type !== 'pebble' && byFlower(x, z, 0.7 + (TALL.has(type) ? 0.4 : 0.6) * s)) return true;
    if (byPiece(x, z, (TALL.has(type) ? 0.4 : 0.3) * s)) return true;
    if (TALL.has(type) && L.hisCairn && Math.hypot(L.hisCairn.x - x, L.hisCairn.z - z) < CAIRN.open) return true; // (nor a tree the camera would be in as you lift its stone)
    (buckets[type] ||= []).push(m.clone());
    if (TALL.has(type)) colliders.push(cyl(x, z, 0.32 * s, h - 0.3, h + 3.2 * s, 'wood'));
    return true;
  };
  const scatter = (count, rMinF, rMaxF, table, scale, pad) => {
    const total = table.reduce((a, [, w]) => a + w, 0);
    let placed = 0;
    for (let n = 0; n < count * 6 && placed < count; n++) {
      const a = rng() * TAU, r0 = rMinF(a), r1 = rMaxF(a);
      if (r1 <= r0) continue;
      const p = T.at(Math.sqrt(r0 * r0 + rng() * (r1 * r1 - r0 * r0)), a);
      let roll = rng() * total, type = table[0][0];
      for (const [t, w] of table) { roll -= w; if (roll <= 0) { type = t; break; } }
      const big = TALL.has(type);
      if (!free(p.x, p.z, big ? pad + 2.2 : pad)) continue;
      const sz = type === 'flower' ? 0.45 + rng() * 0.2 : type.includes('ush') ? 0.55 + rng() * 0.25 : scale * (0.8 + rng() * 0.35);
      if (put(type, p.x, p.z, sz)) placed++;
    }
  };
  /** A boulder of size s at (x, z), half sunk, and solid. */
  const boulder = (x, z, s) => {
    const h = T.groundAt(x, z);
    if (!Number.isFinite(h)) return;
    e.set(rng() * 0.6, rng() * TAU, rng() * 0.4); q.setFromEuler(e);
    v.set(x, h - s * 0.25, z); sc.set(s, s * (0.8 + rng() * 0.6), s);
    m.compose(v, q, sc);
    if (crabWalk(x, z, 0.5 + 0.85 * s) || byFlower(x, z, 0.7 + 0.85 * s) || byPiece(x, z, 0.5 + 0.85 * s)) return;
    (buckets[D.boulder || 'rock'] ||= []).push(m.clone());
    colliders.push(cyl(x, z, 0.8 * s, h - 1, h + s * 1.1, 'stone'));
  };
  const k = low ? 0.5 : 1;
  if (T.coast) coastDecor(L, { D, rng, free, put, boulder, stack: (x, z) => stack(x, z), low, tall: TALL });
  else {
    const c = (v) => () => v;
    const meadowIn = (a) => T.R1(a) + 2.5, meadowOut = (a) => T.moatIn(a) - 1.0;
    const terIn = (a) => T.R2(a) + 2.5, terOut = (a) => T.R1(a) - T.W1 - 1.5;
    const meadowArea = Math.PI * ((T.Sm - T.MW - T.BANK) ** 2 - (T.S1 + 2.5) ** 2);
    scatter(Math.round(clamp(meadowArea / 45, 20, 90) * k * D.density), meadowIn, meadowOut, D.trees, 0.85, 0.4);
    const terraceArea = Math.PI * ((T.S1 - T.W1 - 1.5) ** 2 - (T.S2 + 2.5) ** 2);
    scatter(Math.round(clamp(terraceArea / 60, 10, 50) * k * D.density), terIn, terOut, D.trees, 0.78, 0.4);
    // (round a crater, on its rim)
    const topIn = (pad) => (T.Rc ? (a) => T.Rc(a) + pad : c(pad));
    scatter(Math.round(10 * k), topIn(1.2), (a) => T.R2(a) - T.W2 - 1.2, D.summit || [['flower', 0.6], ['bush', 0.25], ['rock', 0.15]], 0.5, 0.2);
    // beach: rocks and bushes; flowers along the outer moat bank
    scatter(Math.round(10 * k), (a) => T.moatOut(a) + 0.5, (a) => T.Rs(a) - 1, D.beach || [['rock', 0.6], ['bush', 0.4]], 0.6, 0.3);
    scatter(Math.round(10 * k * D.flowers), (a) => T.moatOut(a) - 1.2, (a) => T.moatOut(a) + 0.8, [['flower', 1]], 0.5, 0.2);
    // palms leaning out over the beach
    if (D.beachPalms) scatter(Math.round(D.beachPalms * k), (a) => T.moatOut(a) + 1.5, (a) => T.Rb(a) + 1, [['palm', 1]], 0.8, 0.6);
    if (!low) {
      scatter(40, (a) => T.Rb(a) - 2, (a) => T.Rs(a) - 0.6, [['pebble', 1]], 1, 0.1);
      scatter(Math.round(130 * D.tufts), meadowIn, (a) => T.moatIn(a) - 0.6, [['grassTuft', 1]], 1, 0.1);
      scatter(Math.round(80 * D.tufts), (a) => T.R2(a) + 1.5, (a) => T.R1(a) - T.W1 - 0.8, [['grassTuft', 1]], 1, 0.1);
      scatter(16, topIn(0.8), (a) => T.R2(a) - T.W2 - 0.6, [['grassTuft', 1]], 1, 0.1);
    }
    // boulders tumbled against the foot of each rock face break up the rings
    const boulders = (Rf, every) => {
      const R0 = Rf(0), n = Math.round((TAU * R0) / every);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + (rng() - 0.5) * 0.04, s = 1.3 + rng() * 1.4;
        const p = T.at(Rf(a) + 0.5 + s * 0.35, a);
        if (rng() < 0.35 || !free(p.x, p.z, 0.6 + s * 0.6)) continue;
        boulder(p.x, p.z, s);
      }
    };
    boulders(T.R1, D.boulders[0]);
    boulders(T.R2, D.boulders[1]);
  }
  // a couple of barrels and a crate by the rowboat
  const bt = L.rowboat;
  for (const [type, dx, dz] of [['barrel', -2.2, 1.6], ['crate', -2.6, -1.8], ['barrel', -1.4, 2.4]]) {
    const c = Math.cos(-bt.rot), s = Math.sin(-bt.rot);
    const x = bt.x + dx * c - dz * s, z = bt.z + dx * s + dz * c;
    put(type, x, z, 0.55 + rng() * 0.1, type === 'barrel' && dz > 2 ? 1.4 : 0);
  }
  // natural rock arches over the path (their colliders are in the layout)
  for (const A of L.arches || []) {
    e.set(0, A.rot, 0); q.setFromEuler(e);
    v.set(A.x, A.y, A.z); sc.set(A.s, A.s, A.s);
    (buckets.arch ||= []).push(m.compose(v, q, sc).clone());
  }
  // sea stacks standing off the shore, in water too deep to wade
  function stack(x, z) {
    const w = 1.6 + rng() * 2.6, hgt = 4 + rng() * 11;
    e.set((rng() - 0.5) * 0.12, rng() * TAU, (rng() - 0.5) * 0.12); q.setFromEuler(e);
    if (D.dark || D.ice) {
      // on a volcano, tall lumps of dark rock (a sea stack's top is turf); in the cold, of ice
      const sy = (hgt + 4) / 2 * (D.ice ? 0.6 : 1);
      v.set(x, -4 + 0.75 * sy, z); sc.set(w * 0.6, sy, w * 0.6);
      (buckets[D.ice ? 'snowRock' : 'darkRock'] ||= []).push(m.compose(v, q, sc).clone());
    } else {
      v.set(x, -4, z); sc.set(w, hgt + 4, w);
      (buckets.seaStack ||= []).push(m.compose(v, q, sc).clone());
    }
  }
  const stacks = T.coast ? 0 : Math.round(D.seaStacks * k);
  for (let n = 0, placed = 0; n < stacks * 5 && placed < stacks; n++) {
    const a = rng() * TAU, p = T.at(T.Rs(a) + 7 + rng() * 26, a);
    if (T.heightAt(p.x, p.z) > -3) continue;
    stack(p.x, p.z);
    placed++;
  }

  const pal = PALETTE[L.look || L.biome] || PALETTE.temperate, grass = new THREE.Color(pal.tuft || pal.grass);
  const tint = new THREE.Color();
  const made = [];
  for (const [type, mats] of Object.entries(buckets)) {
    const mesh = new THREE.InstancedMesh(PROPS[type], propMaterial, mats.length);
    mats.forEach((mm, i) => {
      mesh.setMatrixAt(i, mm);
      const b = 0.9 + rng() * 0.18;
      if (type === 'grassTuft') tint.copy(grass).multiplyScalar(0.92 + rng() * 0.16);
      else if (D.dark && type === 'deadTree') tint.setRGB(b * 0.55, b * 0.5, b * 0.5); // charred wood
      else tint.setRGB(b, b, b);
      mesh.setColorAt(i, tint);
    });
    mesh.computeBoundingSphere();
    mesh.name = 'decor:' + type;
    group.add(mesh);
    made.push(mesh);
    if (type === 'grassTuft' || type === 'pebble') continue;
    // on Low, flowers and bushes go without an ink line (it draws every one of them twice)
    if (low && (type === 'flower' || type.includes('ush'))) continue;
    const small = type === 'flower' || type.includes('ush') || type === 'rock';
    const ol = new THREE.InstancedMesh(PROPS[type], small ? thinOutline : propOutline, mats.length);
    ol.instanceMatrix = mesh.instanceMatrix;
    ol.boundingSphere = mesh.boundingSphere;
    group.add(ol);
    made.push(ol);
  }
  return made;
}

// ------------------------------------------------------------------- level
/**
 * Generate the on-foot level for an island (see shapes.js for the shape).
 * opts: { quality: 'high' | 'low', landingAngle } — landingAngle (atan2(z, x),
 * level space = world axes) puts the rowboat on the side facing the ship.
 */
export function generateLevel(island, opts = {}) {
  const L = layoutLevel(island, opts);
  const { T } = L;
  // how it looks: its biome's, or the russet isles' (24.4: a temperate island in autumn, laid out as any temperate one)
  L.look = island.russet ? 'russet' : L.biome;
  const pal = PALETTE[L.look] || PALETTE.temperate;
  const group = new THREE.Group();
  group.name = `ashore:${island.name || island.id}`;
  const own = []; // geometries and materials this level created

  const terrain = (T.coast ? buildCoastTerrain : buildTerrain)(T, pal, island.seed | 0, groundKinds(L.look));
  group.add(terrain);
  own.push(terrain.geometry, terrain.material);

  // every platform, the lookout tree, the rowboat's stake and the vines' frames: one mesh + one outline
  // (a piece that crumbles is drawn on its own, so it can fall)
  const parts = [];
  for (const p of L.pieces) if (!p.crumble) parts.push(...pieceParts(p));
  const chestBranch = L.branches.find((b) => b.name === 'chest');
  if (chestBranch) parts.push(...lookoutTreeParts(chestBranch.tree, chestBranch.nodes.filter((n) => n.type === 'piece').map((n) => n.piece)));
  parts.push(...rowboatStakeParts(L.rowboat));
  // the frames vines hang from (plans/coast-vines.js)
  parts.push(...timberParts(L.frames, L.vines));
  const merged = merge(parts);
  for (const g of parts) g.dispose();
  const platforms = new THREE.Mesh(merged, propMaterial);
  const outline = new THREE.Mesh(merged, thinOutline);
  platforms.name = 'platforms';
  group.add(platforms, outline);
  own.push(merged);

  // the set piece (set-pieces.js; drawn by set-piece-art.js), and what you bump into on it
  const piece = L.piece ? buildSetPiece(L.piece.kind, { seed: island.seed }) : null;
  if (piece) { piece.group.position.set(L.piece.x, L.piece.y, L.piece.z); piece.group.rotation.y = L.piece.rot; group.add(piece.group); }
  // his last cairn, the same way
  const cairn = L.hisCairn ? buildFarCairn() : null;
  if (cairn) { cairn.group.position.set(L.hisCairn.x, L.hisCairn.y, L.hisCairn.z); cairn.group.rotation.y = L.hisCairn.rot; group.add(cairn.group); }
  const colliders = [...L.colliders, ...(L.piece?.colliders || []), ...(L.hisCairn?.colliders || [])];
  const decor = buildDecor(L, group, colliders, opts.quality, island.seed | 0);
  const crumbly = L.pieces.filter((p) => p.crumble);
  const life = L.lava ? buildVolcanicLife(L, crumbly, opts.quality) : L.snow ? buildColdLife(L, opts.quality) : null;
  if (life) group.add(life.group);
  // (a level with no lava of its own may still have steam vents and steps that give way: a sinkhole's or a tower's on a
  // volcano, a tower's old floors anywhere)
  const loose = !L.lava && (crumbly.length || L.vents?.length) ? buildLooseLife(L, crumbly, L.biome !== 'volcanic') : null;
  if (loose) group.add(loose.group);
  const critters = L.critters.crabs.length + L.critters.gulls.length ? buildCritterLife(L, { quality: opts.quality }) : null;
  if (critters) group.add(critters.group);
  // the battlements, pools and falls of a plan for round islands (inland-art.js)
  const inland = L.inland ? buildInlandArt(L, opts.quality) : null;
  if (inland) group.add(inland.group);
  // a waterfall you swim up (swim.js; swim-art.js)
  const swims = L.swims?.length ? buildSwims(L, WATER[L.biome] || WATER.temperate, pal, groundKinds(L.look), opts.quality) : null;
  if (swims) group.add(swims.group);
  // the insides of its caves (caves.js; cave-art.js)
  const caves = L.caves?.length ? buildCaves(L, pal, groundKinds(L.look), opts.quality) : null;
  if (caves) group.add(caves.group);

  const level = {
    group,
    colliders,
    groundAt: T.groundAt,
    groundTag: T.groundTag,
    waterY: 0,
    bounds: { r: T.Rt * 1.06 },
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat, // the boat itself, which floats (rowboat.js)
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    // still water: the moat lies inside this radius, the beach takes the swell (on a coast: the plan's
    // lagoon or bay, and a strip along every row of stepping stones standing in the sea: still-water.js)
    calm: T.coast ? stillWater(L) : { x: 0, z: 0, r: calmRadius(T) },
    // hazards (hazards.js): steam vents, crumbling basalt, lava for water, gusts of wind
    vents: L.vents,
    crumbles: L.crumbles,
    pools: L.pools,
    lava: L.lava,
    gusts: L.gusts,
    // ladders up a rock face (ladders.js) and vines over water (vines.js), on the plans that have them
    ladders: L.ladders || [],
    vines: L.vines || [],
    // waterfalls you swim up (swim.js), on a Falls island away from home
    swims: L.swims || [],
    // the rock round its caves as it is drawn, for the camera to keep out of (caves.js)
    lining: L.caves?.length ? (x, y, z) => inLining(T, L.caves, x, y, z) : null,
    // and where it is dry in the rain: under a cave's roof
    roof: L.caves?.length ? (x, y, z) => underRoof(T, L.caves, x, y, z) : null,
    // a boulder to push (boulders.js: a step up a face, or a bridge between quays), on an island about boulders
    boulders: L.boulders || [],
    // crabs and gulls (critters.js)
    critters: L.critters,
    // the pressed-flower book's flower (flowers.js; picked by flower-play.js)
    flower: L.flower,
    // the set piece: { kind, x, y, z, rot, place, stand, way } (set-pieces.js)
    piece: L.piece,
    // his last cairn: its layout and its art (far-cairn.js; its stone is lifted by cairn-play.js)
    hisCairn: cairn ? { ...L.hisCairn, art: cairn } : null,
    update: life || loose || critters || inland || piece || cairn ? (dt, t, ctx) => { life?.update(dt, t, ctx.hazards, ctx); loose?.update(dt, t, ctx.hazards); critters?.update(dt, t, ctx.critters, ctx); inland?.update(dt, t, ctx); swims?.update(dt, t, ctx); piece?.update(dt, t); cairn?.update(dt, t); } : undefined,
    // extras (not in the contract, handy for debugging and hints)
    modules: L.modules,
    layout: L,
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
      for (const d of decor) d.dispose();
      life?.dispose();
      loose?.dispose();
      critters?.dispose();
      inland?.dispose();
      swims?.dispose();
      caves?.dispose();
      piece?.dispose();
      cairn?.dispose();
    },
  };
  return level;
}

/** Just outside the moat's widest point (the beach beyond it hides the fade to open sea). */
function calmRadius(T) {
  let r = 0;
  for (let i = 0; i < 72; i++) r = Math.max(r, T.moatOut((i / 72) * TAU));
  return r + 1;
}

/** Validate a generated level (or a raw layout). */
export function validateLevel(level) {
  // include the decor colliders (tree trunks) so nothing blocks a walked path
  return level.layout ? validateLayout({ ...level.layout, colliders: level.colliders }) : validateLayout(level);
}
