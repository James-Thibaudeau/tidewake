// Procedural archipelago: island layout, and a streamer that builds/destroys
// island meshes around the player. What an island's coast and heights are is
// in island-forms.js.
import * as THREE from 'three';
import { WORLD_HALF, ERUPTION, SECRET_ISLANDS, TUMBLEDOWN, YETI, FAR } from './config.js';
import { mulberry32, noise2, clamp, smoothstep, TAU, headingOf } from './util.js';
import { edgeFactor, islandHeight, drawnHeight, formSdf, sheltered, coastPoint, shapeIsland, assignForms } from './island-forms.js';
import { placeSeaZones, seaAt, seaNamed } from './sea-zones.js';
import { PREFIX, suffixesFor } from './island-names.js';
import { assignMoves, ordinaryIsland, spreadPlans } from './ashore/island-moves.js';
import { assignPieces, seaSpot, SEA_SCALE, SET_PIECES } from './ashore/set-pieces.js';
import { farLook, cairnIsland, farPorts } from './far-rules.js';
import { gateRocks, piersOf } from './far-harbour.js';
import { FAR_TEXT } from './far-text.js';
import { PROPS, propMaterial, propOutline, thinOutline, landPart, merge, propMesh } from './props.js';
import { seaGroundKinds } from './land-surfaces.js';
import { toonGradient, toonMaterial } from './toon.js';
import { WAVE_GLSL, NOISE_GLSL, waveUniforms, followSea } from './waves.js';
import { WAVE_AGO_GLSL, FOAM_RULES_GLSL, foamUniforms } from './sea-foam.js';
import { CAST_GLSL, takeCast } from './sea-shadow.js';
import { buildWreckModel, wreckRocks, WRECK_STACKS, WRECK_SOLID, WRECK_MOORING } from './ashore/wreck.js';
import { buildElderTree } from './elder-tree.js';
import { buildSeaArch, ARCH } from './sea-arch.js';
import { buildSeaTemple, buildSeaTempleRocks, TEMPLE_SEA } from './sea-temple.js';
import { buildSeaVolcano, VOLCANO_SEA } from './sea-volcano.js';
import { buildSeaSpire, SPIRE_SEA } from './sea-spire.js';
import { buildSummitWisp, buildFishingJetty } from './sea-saltmarsh.js';
import { buildSaltmarshFire } from './sea-eruption.js';
import { buildCamp } from './sea-camp.js';
import { buildRidgeDome } from './sea-ridge.js';
import { buildTumbledownSea } from './sea-tumbledown.js';
import { buildYetiSea } from './sea-yeti.js';
import { buildSetPiece } from './ashore/set-piece-art.js';
import { cairnAtSea, CAIRN, CAIRN_AT_SEA } from './ashore/far-cairn.js';
import { buildFarCairn } from './ashore/far-cairn-art.js';
import { buildSeaTown } from './sea-town.js';
import { buildSlipway, buildWreckSite } from './sea-slipway.js';
import { layoutTown, lighthouseSpot } from './town-layout.js';
import { townSpec } from './town-styles.js';
import { buildMoonflowers, moonflowerSpots } from './moonflowers.js';
import { fogUniforms } from './render/air.js';

export const BIOMES = {
  temperate: { sand: '#ecd9a0', grass: '#6cc24a', grass2: '#58b043', rock: '#8f877d', wet: '#c9b27a',
    trees: [['roundTree', 0.34], ['pine', 0.22], ['birch', 0.12], ['fruitTree', 0.07], ['bush', 0.12], ['berryBush', 0.06], ['flower', 0.07]], density: 1 },
  tropical: { sand: '#f7e3a6', grass: '#7fd35a', grass2: '#66c24c', rock: '#a39079', wet: '#d8c084',
    trees: [['palm', 0.58], ['bush', 0.18], ['berryBush', 0.08], ['fruitTree', 0.04], ['flower', 0.12]], density: 0.85 },
  cold: { sand: '#d9d3c3', grass: '#8fb07e', grass2: '#7ea573', rock: '#7d8590', wet: '#b9b3a3', snow: '#f4f8ff',
    trees: [['snowPine', 0.72], ['snowRock', 0.18], ['deadTree', 0.1]], density: 0.7 },
  volcanic: { sand: '#5d504b', grass: '#6f8a4a', grass2: '#62803f', rock: '#4a3d3a', wet: '#463c39', lava: '#ff7a2a',
    trees: [['darkRock', 0.5], ['deadTree', 0.28], ['palm', 0.22]], density: 0.35 },
  rocky: { sand: '#e0cda0', grass: '#7aa95c', grass2: '#6a9a50', rock: '#9a8f86', wet: '#c2ae80',
    trees: [['rock', 0.42], ['pine', 0.33], ['birch', 0.1], ['bush', 0.15]], density: 0.55 },
};
// The russet isles past the edge of the chart (24.4): temperate islands in autumn (I.russet), pale dry grass under
// red and gold maples and dark pines. A look, not a biome: everything kept by biome takes them as temperate.
BIOMES.russet = { ...BIOMES.temperate, grass: '#c3b86a', grass2: '#b0a65c', wet: '#c4ab78',
  trees: [['maple', 0.32], ['goldMaple', 0.2], ['pine', 0.2], ['bush', 0.14], ['berryBush', 0.08], ['flower', 0.06]], density: 0.9 };
/** The palette island I is drawn in at sea: its biome's, or the russet isles' or Old Saltmarsh's ash. */
const paletteOf = (I) => (I.ashen ? ASHEN : I.russet ? BIOMES.russet : BIOMES[I.biome]);
// Old Saltmarsh once the mountain has woken (world.applyEruption): a volcanic island under grey ash
const ASHEN = { ...BIOMES.volcanic, sand: '#6b625d', grass: '#7f7873', grass2: '#736c67', wet: '#4f4845',
  trees: [['darkRock', 0.6], ['deadTree', 0.4]], density: 0.3 };

/**
 * A dock on island I's shore at angle `a`: a pier from the coast out to water 4 deep,
 * and where a boat lies beside its end ({ angle, coastR, endR, x, z, heading }).
 */
function dockFor(I, a) {
  const dir = [Math.cos(a), Math.sin(a)], perp = [-dir[1], dir[0]];
  // (an island with an outline of its own: the last land along the ray, not its radius at that angle)
  let coastR = I.r * edgeFactor(I, a);
  if (I.form?.prims) { coastR = I.bound; while (coastR > 4 && formSdf(I, I.x + dir[0] * coastR, I.z + dir[1] * coastR) > 0) coastR -= 1; }
  let d = coastR;
  while (islandHeight(I, I.x + dir[0] * d, I.z + dir[1] * d) > -4 && d < I.bound * 2) d += 2;
  const endR = Math.max(coastR + 30, d + 10);
  return {
    angle: a, coastR, endR,
    x: I.x + dir[0] * (endR - 6) + perp[0] * 6, z: I.z + dir[1] * (endR - 6) + perp[1] * 6,
    heading: headingOf(dir[0], dir[1]),
  };
}

/**
 * A new island from what is asked for (`o`: x, z, r, and any of name, peak, exp, port, landmark,
 * crater, dockAngle) and its biome: its height, by the dice unless given, and its seed. The dice
 * are rolled in the order the world has always rolled them (its height, its name, its seed), so
 * the home sea stays where it is. `nameFor(r)` rolls a name; the far sea's islands get none.
 */
function rollIsland(o, id, biome, rng, nameFor) {
  const r = o.r;
  let peak = o.peak, exp = o.exp;
  if (peak == null) {
    const roll = rng();
    if (biome === 'volcanic') { peak = r * (0.5 + rng() * 0.25); exp = 1.8; o.crater = true; }
    else if (roll < 0.2) { peak = 4 + rng() * 5; exp = 0.6; }
    else if (roll < 0.75) { peak = r * (0.12 + rng() * 0.2); exp = 1.2 + rng() * 0.8; }
    else { peak = r * (0.38 + rng() * 0.35); exp = 1.8 + rng() * 0.8; }
    if (biome === 'rocky') peak *= 1.3;
  }
  const I = {
    id, name: o.name || nameFor(r), x: o.x, z: o.z, r, peak, exp,
    biome, port: !!o.port, landmark: o.landmark || null, crater: !!o.crater,
    seed: Math.floor(rng() * 100000), ox: rng() * 50, oz: rng() * 50,
    rough: 2 + peak * 0.12, nf: 1 / (25 + r * 0.15), slopeOut: 28 + r * 0.05,
    bound: r * 1.32, rocks: [], isReef: false,
  };
  I.bound2 = I.bound * I.bound;
  if (o.dockAngle != null) I.dockAngle = o.dockAngle;
  return I;
}

export class World {
  /**
   * The world of a named sea: 'home' (the chart's, as it always was) or 'far', the sea past
   * the chart's edge (Phase 24: FAR in config.js, far-rules.js). `zones` is the sea's rules
   * (sea-zones.js) and `half` its size.
   */
  constructor(seed, sea = 'home') {
    this.seed = seed;
    this.sea = sea === 'far' ? 'far' : 'home';
    this.zones = seaNamed(this.sea);
    this.half = this.zones.half;
    this.islands = [];
    this.reefs = [];
    this.grid = new Map();
    this.cell = 500;
    if (this.sea === 'far') this.generateFar();
    else this.generate();
  }

  generate() {
    const rng = mulberry32(this.seed);
    const used = new Set();
    const nameFor = (r) => {
      const pool = suffixesFor(r);
      for (let i = 0; i < 200; i++) {
        const p = PREFIX[Math.floor(rng() * PREFIX.length)];
        const s = pool[Math.floor(rng() * pool.length)];
        const name = `${p} ${s}`;
        if (!used.has(name)) { used.add(name); return name; }
      }
      return 'Nameless Isle';
    };
    const biomeFor = (z) => {
      const lat = -z / WORLD_HALF + (rng() - 0.5) * 0.35;
      const roll = rng();
      if (lat > 0.55) return roll < 0.8 ? 'cold' : 'rocky';
      if (lat < -0.45) return roll < 0.72 ? 'tropical' : roll < 0.88 ? 'volcanic' : 'temperate';
      return roll < 0.52 ? 'temperate' : roll < 0.74 ? 'tropical' : roll < 0.9 ? 'rocky' : 'volcanic';
    };
    const fits = (x, z, r) => {
      for (const I of this.islands) {
        if (Math.hypot(I.x - x, I.z - z) < (I.r + r) * 1.35 + 170) return false;
      }
      return true;
    };
    const add = (o) => {
      let biome = o.biome || biomeFor(o.z);
      if (o.port && biome === 'volcanic') biome = 'tropical';
      const I = rollIsland(o, this.islands.length, biome, rng, nameFor);
      if (o.bay != null) shapeIsland(I, 'cove', o.bay, true); // facing south, towards the Elder Grove and Port Haven
      this.islands.push(I);
      return I;
    };

    // Hand-placed: home port and landmarks
    add({ x: 0, z: 0, r: 150, biome: 'temperate', port: true, name: 'Port Haven', peak: 34, exp: 1.5, dockAngle: Math.PI / 2 });
    add({ x: 5200, z: 2600, r: 330, biome: 'volcanic', landmark: 'volcano', name: 'Mount Cinderhorn', peak: 240, exp: 1.9, crater: true });
    add({ x: -900, z: -6000, r: 300, biome: 'cold', landmark: 'frost', name: 'Frostspire', peak: 300, exp: 2.4 });
    add({ x: -5300, z: 700, r: 260, biome: 'temperate', landmark: 'grove', name: 'The Elder Grove', peak: 40, exp: 1.2 });
    add({ x: 2300, z: 5500, r: 220, biome: 'tropical', landmark: 'ruins', name: 'Sunken Temple Isle', peak: 22, exp: 0.9 });
    add({ x: -3800, z: -3300, r: 180, biome: 'rocky', landmark: 'arch', name: 'Archway Isle', peak: 60, exp: 1.4, bay: Math.PI / 2 });
    const ports = [[3300, 1100, 'Saltmarsh Harbor'], [-2900, 2400, 'Lanternfall'], [1300, -3300, 'Northwatch'],
      [-4600, -1100, 'Driftwood Landing'], [4600, -3900, 'Coralgate'], [-1700, 5000, 'Brightwater'],
      [5900, 5600, 'Windrest'], [-5700, -5500, 'Frostharbor']];
    for (const [x, z, name] of ports) {
      let px = x, pz = z;
      for (let t = 0; t < 40 && !fits(px, pz, 150); t++) { px = x + (rng() - 0.5) * 900; pz = z + (rng() - 0.5) * 900; }
      const I = add({ x: px, z: pz, r: 120 + rng() * 60, port: true, name, peak: 20 + rng() * 25, exp: 1.4 });
      // Saltmarsh's hill is a mountain (Phase 13). It is raised after the rng() calls above,
      // so nothing else in the world moves; an island's coast comes from its radius, not
      // its peak, so its shore and its dock stay where they were.
      if (I.id === ERUPTION.from) { I.peak = ERUPTION.peak; I.exp = ERUPTION.exp; I.rough = 2 + I.peak * 0.12; I.mountain = true; }
      // Northwatch is a British harbour town (Phase 14.3), and was dealt a tropical island: it is
      // made temperate here, after its rng() calls, so nothing else in the world moves.
      if (name === 'Northwatch') I.biome = 'temperate';
    }
    // Random fill
    let tries = 0;
    while (this.islands.length < 110 && tries < 8000) {
      tries++;
      const r = 45 + Math.pow(rng(), 1.8) * 210;
      const lim = WORLD_HALF - 450 - r;
      const x = (rng() * 2 - 1) * lim, z = (rng() * 2 - 1) * lim;
      if (!fits(x, z, r)) continue;
      add({ x, z, r });
    }

    // Every island's shape (island-forms.js): a few by name, the rest by seed, spread so
    // neighbours differ. No rng() here, so nothing moves. Water to shelter in isn't put
    // where the sea is rough, so the zones are centred on their landmarks first.
    placeSeaZones(this.islands);
    assignForms(this.islands, (I) => { for (let k = 0; k < 16; k++) if ((seaAt(I.x + Math.cos(k * Math.PI / 8) * I.r * 1.2, I.z + Math.sin(k * Math.PI / 8) * I.r * 1.2).rough || 0) > 0.05) return false; return true; });

    // Derived data: coastline, dock, treasure, rocks
    for (const I of this.islands) this.finishIsland(I, rng);
    // Which of Phase 17's moves each ordinary island is about (ashore/island-moves.js), once every
    // island has its name and shape. No rng() here, so nothing moves.
    assignMoves(this.islands);
    // …and its set piece (ashore/set-pieces.js), no two alike within 3 km. No rng() here either.
    assignPieces(this.islands);

    // Open-sea reefs
    for (let i = 0, t = 0; i < 50 && t < 3000; t++) {
      const x = (rng() * 2 - 1) * (WORLD_HALF - 300), z = (rng() * 2 - 1) * (WORLD_HALF - 300);
      if (this.islands.some((I) => Math.hypot(I.x - x, I.z - z) < I.bound + (I.port ? 600 : 260))) continue;
      const reef = { id: 'reef' + i, isReef: true, x, z, bound: 110, rocks: [] };
      reef.bound2 = reef.bound * reef.bound;
      const n = 3 + Math.floor(rng() * 6);
      for (let k = 0; k < n; k++) {
        const a = rng() * TAU, d = rng() * 70;
        reef.rocks.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, r: 2.5 + rng() * 4, h: 4 + rng() * 16, type: 'stack' });
      }
      this.reefs.push(reef);
      i++;
    }

    // Grandfather's wreck near Port Haven. Placed with its own RNG *after*
    // everything else so the islands, reefs and treasure of existing saves
    // stay exactly where they were.
    this.wreck = this.placeWreck();
    this.placeJetty();

    this.index();
    this.home = this.islands[0];
    this.ports = this.islands.filter((I) => I.port);
  }

  /** Every island, reef and the wreck, in the grid `near` looks in. */
  index() {
    this.all = [...this.islands, ...this.reefs, ...(this.wreck ? [this.wreck] : [])];
    for (const F of this.all) {
      const b = F.bound + 40;
      const c0x = Math.floor((F.x - b) / this.cell), c1x = Math.floor((F.x + b) / this.cell);
      const c0z = Math.floor((F.z - b) / this.cell), c1z = Math.floor((F.z + b) / this.cell);
      for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) {
        const k = this.key(cx, cz);
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(F);
      }
    }
  }

  /**
   * The far sea (Phase 24): FAR.islands islands in a sea FAR.half each way, laid by the home
   * sea's rules (heights, forms, coasts, treasure, stacks, moves) with dice of its own. No names
   * (the player gives them) but the harbour's, no landmarks, no wreck. Island 0 is Sable's harbour, a port on the
   * far side with its quay facing the way in; the rest are ordinary islands with levels by
   * their plans, none in the way in's water. About a third are russet: temperate islands in
   * autumn (`russet`: a look, not a biome, so every rule kept by biome takes them as temperate).
   * `cairn` is the island nearest the way in (cairnIsland, far-rules.js); `away` (each island) is
   * how far from Port Haven it counts as for how hard it is (kit.js).
   */
  generateFar() {
    const rng = mulberry32(this.seed), half = this.half, W = FAR.wayIn;
    const fits = (x, z, r) => this.islands.every((I) => Math.hypot(I.x - x, I.z - z) >= (I.r + r) * 1.35 + 170);
    const add = (o, look) => {
      const I = rollIsland(o, this.islands.length, look === 'russet' ? 'temperate' : look, rng, () => null);
      if (look === 'russet') I.russet = true;
      I.away = FAR.away + Math.hypot(I.x - W.x, I.z - W.z);
      this.islands.push(I);
      return I;
    };
    add({ ...FAR.harbour, name: FAR_TEXT.harbor.name, port: true, peak: 30, exp: 1.5, dockAngle: FAR.harbour.dock }, 'russet');
    for (let tries = 0; this.islands.length < FAR.islands && tries < 8000; tries++) {
      const r = 45 + Math.pow(rng(), 1.8) * 210;
      const lim = half - 450 - r;
      const x = (rng() * 2 - 1) * lim, z = (rng() * 2 - 1) * lim;
      if (!fits(x, z, r) || Math.hypot(x - W.x, z - W.z) < W.clear + r * 1.32) continue;
      add({ x, z, r }, farLook(z / half, rng(), rng()));
    }
    // forms, then every island's coast, dock, treasure and stacks, as the home sea's (by its own zones)
    this.zones.place(this.islands);
    assignForms(this.islands, (I) => { for (let k = 0; k < 16; k++) if ((this.zones.seaAt(I.x + Math.cos(k * Math.PI / 8) * I.r * 1.2, I.z + Math.sin(k * Math.PI / 8) * I.r * 1.2).rough || 0) > 0.05) return false; return true; });
    for (const I of this.islands) this.finishIsland(I, rng);
    spreadPlans(this.islands, ordinaryIsland);
    assignMoves(this.islands);
    assignPieces(this.islands);
    for (let i = 0, t = 0; i < FAR.reefs && t < 3000; t++) {
      const x = (rng() * 2 - 1) * (half - 300), z = (rng() * 2 - 1) * (half - 300);
      if (this.islands.some((I) => Math.hypot(I.x - x, I.z - z) < I.bound + (I.port ? 600 : 260)) || Math.hypot(x - W.x, z - W.z) < W.clear) continue;
      const reef = { id: 'reef' + i, isReef: true, x, z, bound: 110, rocks: [] };
      reef.bound2 = reef.bound * reef.bound;
      const n = 3 + Math.floor(rng() * 6);
      for (let k = 0; k < n; k++) {
        const a = rng() * TAU, d = rng() * 70;
        reef.rocks.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, r: 2.5 + rng() * 4, h: 4 + rng() * 16, type: 'stack' });
      }
      this.reefs.push(reef);
      i++;
    }
    // the two fishing villages (24.7), once everything else has its place, so nothing else moves
    this.villages = this.placeVillages();
    this.wreck = null;
    this.harbour = this.islands[0];
    this.harbour.rocks.push(...gateRocks(this.harbour)); // (the gate off its piers: a post is as hard as a rock)
    this.index();
    this.home = null;
    this.ports = [this.harbour, ...Object.values(this.villages)];
    this.cairn = cairnIsland(this.islands, W);
    if (this.cairn) this.cairn.hisCairn = true; // (its beach has the cairn, ashore and at sea: ashore/far-cairn.js)
  }

  /**
   * The far sea's two fishing villages (24.7): { north, south }, the islands farPorts (far-rules.js) picks, made into
   * round ports as the harbour is: the shape, plan, moves and set piece they were laid out with are taken back, and
   * their coast, dock (facing the middle of the sea), treasure and stacks found again with dice of their own. Their
   * ground suits their towns: snow in the north, the tropics in the south. `bookBiome` is what flower grew there
   * before, for a page already pressed in the book (ashore/flowers.js).
   */
  placeVillages() {
    const picked = farPorts(this.islands), V = FAR.villages, out = {};
    for (const [k, biome] of [['north', 'cold'], ['south', 'tropical']]) {
      const I = picked[k];
      if (!I) throw new Error(`world.js: no island in the far sea's ${k} for its village (farPorts)`);
      I.bookBiome = I.biome;
      for (const f of ['form', 'bay', 'coasts', 'coast', 'bands', 'russet', 'plan', 'piece', 'house']) delete I[f];
      Object.assign(I, { name: FAR_TEXT.villages[k].name, village: k, port: true, biome, crater: false, peak: V.peak, exp: V.exp, rough: 2 + V.peak * 0.12, bound: I.r * 1.32, moves: [], piece: null, rocks: [], dockAngle: k === 'north' ? Math.PI / 2 : -Math.PI / 2 });
      I.bound2 = I.bound * I.bound;
      this.finishIsland(I, mulberry32(this.seed * 7 + I.id));
      out[k] = I;
    }
    return out;
  }

  /** A rocky outcrop with grandfather's ship run aground beside it. */
  placeWreck() {
    const rng = mulberry32(this.seed * 31 + 0x57ec);
    const H = this.islands[0];
    const depth = (x, z) => Math.max(-40, ...this.islands.map((I) => islandHeight(I, x, z)));
    for (let t = 0; t < 400; t++) {
      // "just past the point": beside the harbour mouth, visible on the way out
      const side = rng() < 0.5 ? -1 : 1;
      const a = H.dockAngle + side * (0.75 + rng() * 0.7);
      const d = H.r + 260 + rng() * 160;
      const x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d;
      // the bow points at the rocks, roughly away from the harbour
      const hd = Math.atan2(Math.cos(a), Math.sin(a)) + (rng() - 0.5) * 0.8;
      const fx = Math.sin(hd), fz = Math.cos(hd);
      const P = (k, s = 0) => ({ x: x + fx * k + fz * s, z: z + fz * k - fx * s });
      const pts = [P(0), P(14), P(-12), P(-25), P(19, 8), P(19, -8)];
      if (pts.some((p) => depth(p.x, p.z) > -6)) continue;
      if (this.islands.some((I) => I !== H && Math.hypot(I.x - x, I.z - z) < I.bound + 120)) continue;
      if (this.reefs.some((R) => Math.hypot(R.x - x, R.z - z) < 200)) continue;
      // the rocks round her bow, then the hull and her shingle bank (ship space:
      // x across, z towards the bow; see ashore/wreck.js, which shares the layout)
      const rocks = [];
      for (const R of WRECK_STACKS) { const p = P(R.z, R.x); rocks.push({ x: p.x, z: p.z, r: R.r, h: R.h, type: 'stack' }); }
      for (const R of WRECK_SOLID) { const p = P(R.z, R.x); rocks.push({ x: p.x, z: p.z, r: R.r, h: 0, type: 'hidden' }); }
      const sp = P(WRECK_MOORING.z, WRECK_MOORING.x);
      const W = { id: 'wreck', isReef: true, wreck: true, name: "Grandfather's Wreck", x, z, heading: hd,
        bound: 55, rocks, searchPoint: { x: sp.x, z: sp.z } };
      W.bound2 = W.bound * W.bound;
      return W;
    }
    return null;
  }

  /**
   * A fishing jetty on Saffron Reach's near shore, facing Saltmarsh Harbor's dock (Phase
   * 13: where the town will be put ashore). It is a dock like a port's, but the island is
   * not a port: nothing docks there yet. Placed after everything else and with no rng()
   * at all, so nothing in the world moves; turned a little if the island's sunken
   * treasure or a sea stack lies that way.
   */
  placeJetty() {
    const A = this.islands[ERUPTION.from], B = this.islands[ERUPTION.to];
    if (!A?.dock || !B || B.port || B.dock) return;
    const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const taken = [B.treasureAngle, ...B.rocks.map((R) => Math.atan2(R.z - B.z, R.x - B.x))];
    const near = Math.atan2(A.dock.z - B.z, A.dock.x - B.x);
    let a = near;
    for (const c of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) if (!taken.some((t) => off(near + c, t) < 0.5)) { a = near + c; break; }
    B.dock = dockFor(B, a);
    B.jetty = true;
  }

  /** Out to sea from the point of island I's coast at angle `a`, to water `depth` deep and `extra` further. */
  offCoast(I, a, depth, extra = 0) {
    const P = coastPoint(I, a);
    let t = 0;
    while (islandHeight(I, P.x + P.nx * t, P.z + P.nz * t) > depth && t < I.bound) t += 2;
    return { x: P.x + P.nx * (t + extra), z: P.z + P.nz * (t + extra) };
  }

  /**
   * The nearest point to (x, z) where the sea is at least `depth` deep (a negative height)
   * and clear of rocks: (x, z) itself if it already is. For a save from before an island
   * was given a shape, whose boat or salvage site may now be on its land or its shoals.
   */
  nearestWater(x, z, depth) {
    const ok = (px, pz) => this.heightAt(px, pz) < depth && !this.rockHit(px, pz, 10);
    if (ok(x, z)) return { x, z, moved: false };
    for (let d = 6; d < 900; d += 6) for (let k = 0, n = Math.max(8, Math.round(d / 3)); k < n; k++) {
      const a = (k / n) * TAU, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (ok(px, pz)) return { x: px, z: pz, moved: true };
    }
    return { x, z, moved: false };
  }

  finishIsland(I, rng) {
    // a shaped island's coast was traced when it was shaped; a plain one's is 72 rays
    if (!I.coasts) {
      I.coast = [];
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * TAU, re = I.r * edgeFactor(I, a);
        I.coast.push([I.x + Math.cos(a) * re, I.z + Math.sin(a) * re]);
      }
    }
    I.discoverValue = I.landmark ? 100 : 15 + Math.round(I.r / 8);
    const marchOut = (a, depth, extra = 0) => {
      let d = I.r * edgeFactor(I, a);
      while (islandHeight(I, I.x + Math.cos(a) * d, I.z + Math.sin(a) * d) > depth && d < I.bound * 2) d += 2;
      return d + extra;
    };
    if (I.port) {
      const a = I.dockAngle ?? rng() * TAU;
      I.dockAngle = a;
      I.dock = dockFor(I, a);
    }
    // Treasure in the shallows, away from the dock
    let ta = rng() * TAU;
    if (I.port) ta = I.dockAngle + Math.PI * (0.6 + rng() * 0.8);
    // the Sunken Temple stands on the shore facing Port Haven; its treasure lies elsewhere
    if (I.landmark === 'ruins') {
      this.placeTemple(I);
      const off = Math.atan2(Math.sin(ta - I.temple.a), Math.cos(ta - I.temple.a));
      if (Math.abs(off) < 0.7) ta = I.temple.a + (off < 0 ? -1 : 1) * 1.1;
    }
    const td = marchOut(ta, -2.6, 2);
    // (an outline of its own: out from the point of its coast at that angle, not along a ray from the centre)
    const off = I.form?.prims ? this.offCoast(I, ta, -2.6, 2) : null;
    I.treasure = {
      x: off ? off.x : I.x + Math.cos(ta) * td, z: off ? off.z : I.z + Math.sin(ta) * td,
      value: I.landmark ? 400 : 60 + Math.round(I.r * 0.5 + rng() * 80),
    };
    I.treasureAngle = ta;
    // a shape can say where its treasure lies (a crescent's is in its bowl); the angle is kept
    if (I.form?.spots?.treasure) Object.assign(I.treasure, I.form.spots.treasure);
    // Sea stacks
    const avoid = (a) => (I.port && Math.abs(Math.atan2(Math.sin(a - I.dockAngle), Math.cos(a - I.dockAngle))) < 0.7) ||
      // (Archway Isle's bay only: any other shape drops its stacks after their rng() calls, below, so the world's rng stays in step)
      (I.bay && I.bay.arms && Math.abs(Math.atan2(Math.sin(a - I.bay.a), Math.cos(a - I.bay.a))) < 0.8) ||
      (I.temple && Math.abs(Math.atan2(Math.sin(a - I.temple.a), Math.cos(a - I.temple.a))) < 0.7) ||
      Math.abs(Math.atan2(Math.sin(a - ta), Math.cos(a - ta))) < 0.35;
    if (I.id !== 0 && (rng() < 0.45 || I.landmark === 'frost')) {
      const base = rng() * TAU;
      const n = I.landmark === 'frost' ? 14 : 3 + Math.floor(rng() * 8);
      for (let k = 0; k < n; k++) {
        const a = base + (rng() - 0.5) * (I.landmark === 'frost' ? 5 : 1.3);
        if (avoid(a)) continue;
        const out = 1.12 + rng() * 0.45, d = I.r * edgeFactor(I, a) * out + 8;
        const r = 2.5 + rng() * 4.5;
        const P = I.form?.prims ? coastPoint(I, a) : null, pd = I.r * 0.84 * (out - 1) + 8; // as far off an outline's own coast
        const R = { x: P ? P.x + P.nx * pd : I.x + Math.cos(a) * d, z: P ? P.z + P.nz * pd : I.z + Math.sin(a) * d, r, h: 5 + rng() * 22, type: I.biome === 'cold' ? 'ice' : 'stack' };
        // no stack on a shaped island's land, in its sheltered water or across its mouth
        // (dropped after its rng() calls, so every island after this one stays as it was)
        if (I.form && !I.form.rings && (formSdf(I, R.x, R.z) < r + 12 || sheltered(I, R.x, R.z, r + 12))) continue;
        I.rocks.push(R);
      }
    }
    if (I.landmark === 'arch' && I.bay) {
      // The arch spans the bay's mouth, its legs on the tips of the two arms:
      // out along the mouth until the land beside it runs out, then back a little
      const B = I.bay, off = ARCH.legX * ARCH.scale, px = -B.dz, pz = B.dx;
      const land = (d) => Math.max(...[-1, 1].map((s) => islandHeight(I, B.x + B.dx * d + px * off * s, B.z + B.dz * d + pz * off * s)));
      let d = B.r + 4;
      while (d < B.len && land(d) > 1) d += 2;
      d -= 8;
      // local x across the mouth, local +z into the bay
      I.archPos = { x: B.x + B.dx * d, z: B.z + B.dz * d, rot: Math.atan2(-B.dx, -B.dz) };
      // the legs as collision rocks (sea-arch.js: they stand at ±ARCH.legX along its local x)
      for (const s of [-1, 1]) {
        I.rocks.push({ x: I.archPos.x + px * off * s, z: I.archPos.z + pz * off * s, r: 6 * ARCH.scale, h: 0, type: 'hidden' });
      }
    }
    if (I.landmark === 'volcano') this.placeVolcano(I);
    if (I.landmark === 'frost') this.placeSpire(I);
    // Where the landmark stands, for the sea view (buildLandmark) and the chart
    // (ui/landmarks.js) alike: the arch at the bay's mouth, the rest at the
    // island's heart (the grove's tree faces Port Haven). No rng() here, so
    // nothing else in the world moves.
    if (I.landmark) {
      const H = this.islands[0];
      I.landmarkAt = I.archPos || I.temple?.at || { x: I.x, z: I.z, rot: I.landmark === 'grove' ? Math.atan2(H.x - I.x, H.z - I.z) : 0 };
    }
    // The ridge walk (ashore/ridge.js): no landmark, so its music, its chart entry and how hard it counts
    // as stay an ordinary island's. Once it has been reported it has a picture on the chart (ui/landmarks.js)
    // and a radar dome at sea (sea-ridge.js), both on its peak. By name, with no rng().
    if (I.name === SECRET_ISLANDS.ridge) {
      let top = { h: -Infinity };
      for (let x = -I.r; x <= I.r; x += 5) for (let z = -I.r; z <= I.r; z += 5) { const h = islandHeight(I, I.x + x, I.z + z); if (h > top.h) top = { x, z, h }; }
      I.secret = 'ridge';
      I.landmarkAt = { x: I.x + top.x, z: I.z + top.z, y: top.h, rot: 0 };
    }
    // Tumbledown Key (ashore/tumbledown.js): an ordinary tropical island (no landmark: no chapter, no cue of its
    // own at sea) with a ruin on its hilltop and a gate on its beach (sea-tumbledown.js), and a picture on the
    // chart (`mark`, ui/landmarks.js). It takes its name here, by the name the dice gave it and with no rng(), so
    // nothing else in the world moves.
    if (I.name === TUMBLEDOWN.was) {
      I.name = SECRET_ISLANDS.tumbledown;
      I.mark = 'tumbledown';
      this.tumbledown = I;
      I.landmarkAt = { x: I.x, z: I.z, y: islandHeight(I, I.x, I.z), rot: 0 };
      // the gate: on the dry sand, in from the coast along its line
      const ca = Math.cos(TUMBLEDOWN.gate), sa = Math.sin(TUMBLEDOWN.gate);
      let d = I.r * 1.3;
      while (d > 0 && islandHeight(I, I.x + ca * d, I.z + sa * d) < 1.1) d -= 0.5;
      I.gateAt = { x: I.x + ca * d, z: I.z + sa * d, y: islandHeight(I, I.x + ca * d, I.z + sa * d), rot: Math.atan2(ca, sa) };
    }
    // The Yeti's island (Phase 20, ashore/yeti.js): an ordinary cold island (no landmark) with a hand-built level,
    // picked by name. It takes its name here, by the name the dice gave it and with no rng(), so nothing else in
    // the world moves. `yeti`: where its plateau is at sea (YETI.at: the level is turned half round from the sea).
    if (I.name === YETI.was) {
      I.name = SECRET_ISLANDS.yeti;
      I.yeti = { x: I.x + YETI.at.x, z: I.z + YETI.at.z, y: YETI.plateau.y, turn: YETI.at.turn };
      // (a small footprint on the chart once he's free, on his plateau: ui/landmarks.js; him on his rim at sea: sea-yeti.js)
      I.mark = 'yeti';
      I.landmarkAt = { x: I.yeti.x, z: I.yeti.z, y: islandHeight(I, I.yeti.x, I.yeti.z), rot: 0 };
    }
  }

  /**
   * Where the Sunken Temple stands (sea-temple.js): over the edge of the island
   * on the side facing Port Haven, its stair running down into the sea and its
   * colonnade out into it, the hall inland. The portico is raised clear of the
   * ground under the hall. The colonnade's columns, the stair and the sunken
   * face are hidden collision rocks; the avenue between the rows stays open.
   * (No rng() here, so nothing else in the world moves.)
   */
  placeTemple(I) {
    const H = this.islands[0], a = Math.atan2(H.z - I.z, H.x - I.x), dx = Math.cos(a), dz = Math.sin(a);
    let d = I.r * 0.4;
    while (d < I.bound && islandHeight(I, I.x + dx * d, I.z + dz * d) > 1.2) d += 1;
    const rot = Math.atan2(-dx, -dz);   // temple space -z points home
    const at = { x: I.x + dx * d, z: I.z + dz * d, rot };
    const toWorld = (x, z) => [at.x + x * Math.cos(rot) + z * Math.sin(rot), at.z - x * Math.sin(rot) + z * Math.cos(rot)];
    let high = 0;
    for (let z = 0; z <= TEMPLE_SEA.hall.z1; z += 4) for (let x = -TEMPLE_SEA.half; x <= TEMPLE_SEA.half; x += 4) high = Math.max(high, islandHeight(I, ...toWorld(x, z)));
    const deck = Math.max(13, Math.ceil(high + 1.5));
    I.temple = { a, at, deck, toWorld };
    const T = buildSeaTempleRocks(deck);
    for (const R of T) { const [x, z] = toWorld(R.x, R.z); I.rocks.push({ x, z, r: R.r, h: 0, type: 'hidden' }); }
  }

  /**
   * How Mount Cinderhorn's fire lies (sea-volcano.js): the river of lava runs
   * down the flank facing Port Haven, a little to one side, clear of the
   * island's sunken treasure and its sea stacks (grandfather's camp is on the
   * beach that faces home); the lake of lava stands above every lump of ground
   * inside the rim. Nothing about the coast changes. (No rng() here, so
   * nothing else in the world moves.)
   */
  placeVolcano(I) {
    const H = this.islands[0], home = Math.atan2(H.z - I.z, H.x - I.x);
    const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const taken = [I.treasureAngle, ...I.rocks.map((R) => Math.atan2(R.z - I.z, R.x - I.x))];
    let a = home + 0.55;
    for (const c of [0.55, -0.55, 0.8, -0.8, 1.05, -1.05]) if (!taken.some((t) => off(home + c, t) < 0.4)) { a = home + c; break; }
    const rot = Math.atan2(-Math.cos(a), -Math.sin(a));   // volcano space -z runs down the river
    let high = 0;
    for (let x = -VOLCANO_SEA.rimR; x <= VOLCANO_SEA.rimR; x += 6) for (let z = -VOLCANO_SEA.rimR; z <= VOLCANO_SEA.rimR; z += 6) {
      if (Math.hypot(x, z) < VOLCANO_SEA.rimR) high = Math.max(high, islandHeight(I, I.x + x, I.z + z));
    }
    I.volcano = { a, rot, lake: Math.ceil(high + 4) };
  }

  /**
   * How Frostspire's glacier lies (sea-spire.js): down the flank facing Port
   * Haven, a little to one side, clear of the island's sunken treasure and of
   * the ice standing off its shore (grandfather's camp is on the beach that
   * faces home). Nothing about the coast changes. (No rng() here, so nothing
   * else in the world moves.)
   */
  placeSpire(I) {
    const H = this.islands[0], home = Math.atan2(H.z - I.z, H.x - I.x);
    const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const taken = [I.treasureAngle, ...I.rocks.map((R) => Math.atan2(R.z - I.z, R.x - I.x))];
    let a = home + 0.5, best = -1;
    for (const c of [0.5, -0.5, 0.7, -0.7, 0.9, -0.9, 1.1, -1.1]) {
      const clear = Math.min(...taken.map((t) => off(home + c, t)));
      if (clear > 0.16) { a = home + c; break; }
      if (clear > best) { best = clear; a = home + c; }
    }
    I.spire = { a, rot: Math.atan2(-Math.cos(a), -Math.sin(a)) };   // spire space -z runs down the glacier
  }

  /**
   * After the mountain wakes (Phase 13): Saltmarsh's island is no port but a burning
   * volcano, Old Saltmarsh, and Saffron Reach is the port, New Saltmarsh, its camp round
   * the fishing jetty. `on` false puts them back (the gallery, debug). `names` is NAMES
   * in eruption-text.js, handed in so this half of the file loads in Node. The world is
   * still generated as it was: `firstPorts` keeps the ports as generated, for what was
   * placed from them (Sable's places). Returns true if anything changed.
   */
  applyEruption(on = true, names = { old: 'Old Saltmarsh', new: 'New Saltmarsh' }) {
    if (this.sea !== 'home') return false;
    const A = this.islands[ERUPTION.from], B = this.islands[ERUPTION.to];
    if (!A?.dock || !B?.dock || !!this.erupted === !!on) return false;
    this.firstPorts ||= this.ports;
    if (on) {
      this.before = { A: { name: A.name, biome: A.biome, port: A.port, mountain: A.mountain }, B: { name: B.name, port: B.port } };
      Object.assign(A, { name: names.old, biome: 'volcanic', port: false, mountain: false, ashen: true, mark: 'volcano', landmarkAt: { x: A.x, z: A.z, y: A.peak, rot: 0 } });
      Object.assign(B, { name: names.new, port: true, camp: true, dockAngle: B.dock.angle });
    } else {
      Object.assign(A, this.before.A, { ashen: false, mark: null, landmarkAt: undefined });
      Object.assign(B, this.before.B, { camp: false });
    }
    this.erupted = !!on;
    this.ports = this.islands.filter((I) => I.port);
    return true;
  }

  /**
   * How far New Saltmarsh has got (0-3: townStage in eruption-rules.js, by refugees'
   * quests done): only its look from the sea (sea-camp.js). Returns true if it changed.
   */
  growTown(stage = 0) {
    if (this.sea !== 'home') return false;
    const B = this.islands[ERUPTION.to];
    if (!B || (B.grown | 0) === (stage | 0)) return false;
    B.grown = stage | 0;
    return true;
  }

  /** The house on the far harbour's hill as far as `shares` of it are paid (town-east-hill.js). True if that changed it: streamer.rebuild shows it. */
  mendHouse(shares = 0) {
    const H = this.harbour;
    if (!H || (H.house | 0) === (shares | 0)) return false;
    H.house = shares | 0;
    return true;
  }

  key(cx, cz) { return (cx + 1000) * 4096 + (cz + 1000); }

  near(x, z) {
    return this.grid.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))) || EMPTY;
  }

  heightAt(x, z) {
    let h = -40;
    for (const F of this.near(x, z)) {
      if (F.isReef) continue;
      const v = islandHeight(F, x, z);
      if (v > h) h = v;
    }
    return h;
  }

  /**
   * Every shore, for the sea's depth tint (ocean.js, shoreMap): islands have
   * wide shallows, reefs and the wreck's rocks small ones. Far from an island
   * its coast is taken as a circle, which is near enough for a tint.
   */
  shores() {
    return this.all.map((F) => (F.isReef
      ? { x: F.x, z: F.z, reach: F.bound, shelf: 320, dist: (x, z) => Math.min(...F.rocks.map((R) => Math.hypot(x - R.x, z - R.z) - R.r)) }
      : { x: F.x, z: F.z, reach: F.bound, shelf: 900, dist: (x, z) => {
        const d = Math.hypot(x - F.x, z - F.z);
        return d < F.bound * 1.6 ? formSdf(F, x, z) : d - F.r;
      } }));
  }

  // Returns the closest rock overlapping a circle, or null.
  rockHit(x, z, rad) {
    let best = null, bd = 0;
    for (const F of this.near(x, z)) {
      for (const R of F.rocks) {
        const d = Math.hypot(x - R.x, z - R.z) - R.r - rad;
        if (d < bd) { bd = d; best = R; }
      }
    }
    return best;
  }
}
const EMPTY = [];

// ---------------------------------------------------------------- rendering

const TERRAIN_DETAIL_GLSL = /* glsl */ `
float tdHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tdNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tdHash(i), tdHash(i + vec2(1.0, 0.0)), u.x), mix(tdHash(i + vec2(0.0, 1.0)), tdHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// One short stroke (or dot when len = 0) per jittered cell; anti-aliased coverage 0..1.
float tdStroke(vec2 p, float density, float len, float wid) {
  vec2 ci = floor(p);
  vec2 f = fract(p) - 0.5;
  float on = step(tdHash(ci), density);
  vec2 o = (vec2(tdHash(ci + 3.7), tdHash(ci + 9.1)) - 0.5) * 0.4;
  float a = tdHash(ci + 5.3) * 3.14159;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 q = f - o;
  float t = clamp(dot(q, dir), -len, len);
  float d = length(q - dir * t);
  float fw = fwidth(d) + 1e-4;
  return on * (1.0 - smoothstep(wid - fw, wid + fw, d));
}
vec3 terrainDetail(vec3 wp, float m, float dist) {
  float near = 1.0 - smoothstep(30.0, 110.0, dist);
  float mid = 1.0 - smoothstep(120.0, 450.0, dist);
  vec2 p = wp.xz;
  float k = 1.0;
  if (m < 0.5) {            // sand: wind ripples + speckles
    float rip = sin(dot(p, vec2(0.8, 0.55)) * 1.7 + tdNoise(p * 0.15) * 6.0);
    k *= 1.0 + (step(0.8, rip) * 0.05 - step(rip, -0.88) * 0.045) * mid;
    k *= 1.0 - tdStroke(p * 2.2, 0.35, 0.0, 0.07) * 0.16 * near;
    k *= 1.0 + tdStroke(p * 1.7 + 11.0, 0.2, 0.0, 0.06) * 0.14 * near;
  } else if (m < 1.5) {     // grass: clumps + blade strokes
    float c = tdNoise(p * 0.09) * 0.65 + tdNoise(p * 0.31) * 0.35;
    float tone = c > 0.62 ? 1.08 : (c < 0.36 ? 0.9 : 1.0);
    k *= mix(1.0, tone, 0.3 + mid * 0.7);
    float blades = max(tdStroke(p * 1.6, 0.55, 0.22, 0.035), tdStroke(p * 1.6 + 17.3, 0.45, 0.18, 0.03));
    k *= 1.0 - blades * 0.24 * near;
    k *= 1.0 + tdStroke(p * 1.1 + 5.0, 0.3, 0.16, 0.03) * 0.15 * near;
  } else if (m < 2.5) {     // rock: strata, patches, cracks
    float n = tdNoise(p * 0.05 + wp.y * 0.02);
    float s = sin(wp.y * 2.0 + n * 8.0);
    k *= 1.0 - smoothstep(0.82, 0.95, s) * 0.18 * mid;
    k *= tdNoise(p * 0.2 + wp.y * 0.1) > 0.6 ? 1.07 : 1.0;
    k *= 1.0 - tdStroke(p * 0.7 + wp.y * 0.3, 0.35, 0.35, 0.025) * 0.3 * near;
  } else if (m < 3.5) {     // snow: soft drifts + sparkles
    k *= 1.0 - step(0.64, tdNoise(p * 0.12)) * 0.06 * mid;
    k += tdStroke(p * 3.0, 0.07, 0.0, 0.05) * near * 0.5;
  } else {                  // lava crust
    k *= tdNoise(p * 0.4 + uTime * 0.05) > 0.55 ? 0.35 : 1.1;
  }
  return vec3(k);
}
`;

const terrainMaterial = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false, cacheKey: 'tidewake-terrain', onBeforeCompile: (shader) => {
  shader.uniforms.uTime = waveUniforms.uTime;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aMat;\nvarying float vMat;\nvarying vec3 vWPos;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvMat = aMat;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vMat;\nvarying vec3 vWPos;\n' + TERRAIN_DETAIL_GLSL)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= terrainDetail(vWPos, floor(vMat + 0.5), length(cameraPosition - vWPos));')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vMat > 3.5) totalEmissiveRadiance += vec3(1.0, 0.32, 0.05) * (0.55 + 0.25 * sin(uTime * 2.0 + vWPos.x * 0.2));');
} });

export const ringUniforms = { uLight: { value: new THREE.Color(1, 1, 1) } };

const ringVert = /* glsl */ `
${WAVE_GLSL}
${WAVE_AGO_GLSL}
varying vec2 vUv;
varying vec2 vAt;
varying vec2 vSurf;
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vAt = wp.xz;
  // how high the sea stands at this bit of coast, now and a moment ago, as a share of its
  // height (the ocean's hn): the surf breaks as a crest comes in and drains as it goes
  vec3 k = seaWaveK(wp.xz);
  float h = waveHeightK(wp.xz, k), amp = max(uWaveScale * k.x * 1.25 + swellAt(k) * 3.2, 0.05);
  vSurf = vec2(h, waveAgo(wp.xz, k, 0.9)) / amp;
  wp.y = h + position.y;
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const shallowFrag = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uLight;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
${CAST_GLSL}
#include <fog_pars_fragment>
void main() {
  float a = vUv.x * 6.2831853;
  float edge = 0.62 + 0.07 * sin(a * 37.0 + uTime * 0.8) + 0.05 * sin(a * 13.0 - uTime * 0.5);
  float band = step(vUv.y, edge);
  float inner = step(vUv.y, edge * 0.45 + 0.04 * sin(a * 29.0 + uTime));
  gl_FragColor = vec4(uColor * uLight * castTint(vWorld), band * (0.42 + inner * 0.22));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
// The surf: the most foam on the sea, and the one band of it that never goes away. Each
// crest that reaches the coast throws a white wash up it; as the crest goes on, the wash
// drains back and leaves lace. Its ragged edge is fixed to the coast (noise on the place,
// not on the clock), and how wide it is goes by the weather: the band is cut for a storm's
// surf (SURF_WIDE times a fair day's), and a calm draws only the inner part of it.
const SURF_WIDE = 2.2;
const foamFrag = /* glsl */ `
uniform vec3 uLight;
varying vec2 vUv;
varying vec2 vAt;
varying vec2 vSurf;
varying vec3 vWorld;
${NOISE_GLSL}
${FOAM_RULES_GLSL}
${CAST_GLSL}
#include <fog_pars_fragment>
void main() {
  vec3 sun = castTint(vWorld); // (asked before any pixel is dropped: it looks at its neighbours)
  float s = foamState(uFoamWind.z, 0.0);            // 0 a calm, 1 a gale
  float v = vUv.y / mix(0.3, 1.0, s);                // 0 at the inside edge, 1 at the surf's outer edge today
  if (v > 1.3) discard;
  float lump = vnoise(vAt * 0.17 + 3.0), rag = vnoise(vAt * 0.8 + 11.0) * 0.6 + vnoise(vAt * 2.1 + 7.0) * 0.4;
  float up = smoothstep(-0.25, 0.65, vSurf.x), was = smoothstep(-0.25, 0.65, vSurf.y);
  float coming = clamp((vSurf.x - vSurf.y) * 3.0, 0.0, 1.0);
  // the wash: white from the shore out to where this crest has pushed it; in a calm, barely a line
  float edge = mix(0.16, 0.6, up) * mix(0.45, 1.0, s) + (lump - 0.5) * 0.3 + (rag - 0.5) * 0.14;
  float wash = 1.0 - smoothstep(edge - 0.04, edge + 0.04, v);
  // the breaking line at its outer edge, while the crest is still coming in
  float line = (1.0 - smoothstep(0.0, 0.1, abs(v - edge - 0.07))) * coming * smoothstep(0.15, 0.5, s);
  // the lace the last crest left, out to where it reached, thinning as it drains
  float reach = mix(0.5, 1.0, max(up, was)) + (lump - 0.5) * 0.35;
  float lace = step(mix(0.6, 0.44, max(was, s * 0.6)), rag + (0.5 - v / max(reach, 0.01)) * 0.25) * (1.0 - smoothstep(reach - 0.2, reach, v));
  float alpha = max(max(wash, line) * 0.95, lace * 0.8);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vec3(0.97, 0.99, 1.0) * min(uLight * 1.1, vec3(1.0)) * sun, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

function ringMaterial(frag, extra = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), ...waveUniforms, ...foamUniforms, ...ringUniforms, ...extra },
    vertexShader: ringVert, fragmentShader: frag, transparent: true, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  return takeCast(m); // (the shadows on the sea lie on these too)
}
// (both drawn with the live sea's zones: waves.js, setWaveSea)
const shallowMat = followSea(ringMaterial(shallowFrag, { uColor: { value: new THREE.Color('#5fe0d2') } }));
const foamMat = followSea(ringMaterial(foamFrag));

function ringGeometry(I, innerF, outerAdd, yOff) {
  const segs = 128;
  const pos = [], uv = [], idx = [];
  for (let k = 0; k <= segs; k++) {
    const a = (k / segs) * TAU;
    const re = I.r * edgeFactor(I, a);
    const c = Math.cos(a), s = Math.sin(a);
    pos.push(c * re * innerF, yOff, s * re * innerF, c * (re + outerAdd), yOff, s * (re + outerAdd));
    uv.push(k / segs, 0, k / segs, 1);
    if (k < segs) {
      const i = k * 2;
      idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * The same band for a shaped island: a strip along every loop of its traced coast, from
 * `inset` inside the waterline to `outerAdd` out to sea along the shore's normal (a ring
 * round the centre would cut across a crescent's bowl). u runs once round each loop.
 */
function stripGeometry(I, inset, outerAdd, yOff) {
  const pos = [], uv = [], idx = [], ROWS = 4;
  for (const L of I.coasts) {
    // even steps along the loop, then normals averaged over their neighbours, so the
    // band fans smoothly round a horn's tip instead of tearing
    let len = 0;
    const at = [0];
    for (let k = 0; k < L.length; k++) { const A = L[k], B = L[(k + 1) % L.length]; len += Math.hypot(B[0] - A[0], B[1] - A[1]); at.push(len); }
    const segs = Math.max(24, Math.round(len / 5)), P = [];
    for (let k = 0, j = 0; k < segs; k++) {
      const d = (k / segs) * len;
      while (at[j + 1] < d) j++;
      const A = L[j], B = L[(j + 1) % L.length], t = (d - at[j]) / Math.max(1e-6, at[j + 1] - at[j]);
      P.push([A[0] + (B[0] - A[0]) * t - I.x, A[1] + (B[1] - A[1]) * t - I.z]);
    }
    const base = pos.length / 3, W = 3;
    for (let k = 0; k <= segs; k++) {
      const C = P[k % segs], A = P[(k - W + segs * 2) % segs], B = P[(k + W) % segs];
      const tx = B[0] - A[0], tz = B[1] - A[1], tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl; // out to sea
      // (four rows across, so a wide band rides the waves instead of cutting through them)
      for (let r = 0; r < ROWS; r++) {
        const v = r / (ROWS - 1), off = -inset + (inset + outerAdd) * v;
        pos.push(C[0] + nx * off, yOff, C[1] + nz * off);
        uv.push(k / segs, v);
      }
      if (k < segs) for (let r = 0; r < ROWS - 1; r++) { const i = base + k * ROWS + r; idx.push(i, i + ROWS, i + 1, i + 1, i + ROWS, i + ROWS + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** An island's shallows or foam: a ring for a plain coast, strips along a shaped one. */
const shoreBand = (I, innerF, outerAdd, yOff) => (I.coasts && !I.form.rings ? stripGeometry(I, I.r * 0.84 * (1 - innerF), outerAdd, yOff) : ringGeometry(I, innerF, outerAdd, yOff));

const beaconMat = new THREE.ShaderMaterial({
  uniforms: { uTime: waveUniforms.uTime },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; varying vec2 vUv;
    void main(){ float a = pow(max(1.0 - vUv.y, 0.0), 1.6) * (0.5 + 0.22 * sin(uTime * 3.0 + vUv.y * 14.0 + vUv.x * 12.566));
      // colours are sRGB: decode, so they match with or without the linear post pipeline
      gl_FragColor = vec4(sRGBTransferEOTF(vec4(1.0, 0.82, 0.3, 1.0)).rgb, a);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const beaconGeo = new THREE.CylinderGeometry(2.4, 1.0, 70, 14, 1, true).translate(0, 34, 0);
const glintMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
const glintGeo = new THREE.OctahedronGeometry(0.9, 0);

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.25, 'rgba(255,220,140,0.6)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
// Soft beam: fades along its length and toward the cone's silhouette (no hard edges).
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uIntensity: { value: 0 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying float vL;
    void main() {
      vL = position.x / 70.0;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vN = normalize(mat3(modelMatrix) * normal);
      vV = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `uniform float uIntensity; varying vec3 vN; varying vec3 vV; varying float vL;
    void main() {
      float facing = abs(dot(normalize(vN), normalize(vV)));
      float edge = pow(facing, 2.5);
      float l = clamp(vL, 0.0, 1.0);
      float along = pow(1.0 - l, 1.8) * smoothstep(0.0, 0.08, l);
      float a = edge * along * uIntensity * 0.4;
      gl_FragColor = vec4(sRGBTransferEOTF(vec4(1.0, 0.93, 0.72, 1.0)).rgb, a);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const beamGeo = new THREE.ConeGeometry(7, 70, 24, 6, true).translate(0, -35, 0).rotateZ(Math.PI / 2);

export class IslandStreamer {
  constructor(scene, world, quality) {
    this.scene = scene;
    this.world = world;
    this.built = new Map();
    this.range = quality === 'low' ? 2000 : 2800;
    this.quality = quality;
    this.lamps = [];
    this.anims = []; // { owner, update(time, night, boat, env), dispose? }
  }

  update(px, pz, budget = 1) {
    for (const [F, rec] of this.built) {
      if (Math.hypot(F.x - px, F.z - pz) - F.bound > this.range + 500) this.destroy(F, rec);
    }
    for (let n = 0; n < budget; n++) {
      let best = null, bd = Infinity;
      for (const F of this.world.all) {
        if (this.built.has(F)) continue;
        const d = Math.hypot(F.x - px, F.z - pz) - F.bound;
        if (d < this.range && d < bd) { bd = d; best = F; }
      }
      if (!best) break;
      this.build(best);
    }
  }

  buildAll(px, pz) { this.update(px, pz, 999); }

  /** Take down every island built (the boat has left this sea: far.js). */
  clear() { for (const [F, rec] of [...this.built]) this.destroy(F, rec); }

  /** Build an island again if it is built (after the mountain wakes, world.applyEruption). */
  rebuild(F) {
    const rec = this.built.get(F);
    if (rec) { this.destroy(F, rec); this.build(F); }
  }

  destroy(F, rec) {
    this.scene.remove(rec.group);
    rec.group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.userData.own && o.geometry) o.geometry.dispose();
    });
    this.lamps = this.lamps.filter((l) => l.owner !== F);
    for (const A of this.anims) if (A.owner === F) A.dispose?.();
    this.anims = this.anims.filter((l) => l.owner !== F);
    this.built.delete(F);
  }

  build(F) {
    const group = new THREE.Group();
    group.name = 'island';
    group.position.set(F.x, 0, F.z);
    const rec = { group, beacon: null };
    const exclusions = [];
    if (!F.isReef) {
      group.add(this.buildTerrain(F));
      const shallow = new THREE.Mesh(shoreBand(F, 0.97, 24 + F.r * 0.18, 0.12), shallowMat);
      shallow.renderOrder = 1; shallow.userData.own = true; shallow.frustumCulled = false;
      const foam = new THREE.Mesh(shoreBand(F, 0.985, (4 + F.r * 0.02) * SURF_WIDE, 0.18), foamMat);
      foam.renderOrder = 2; foam.userData.own = true; foam.frustumCulled = false;
      group.add(shallow, foam);
      if (F.port) this.buildPort(F, group, exclusions);
      if (F.jetty) this.buildJetty(F, group, exclusions);
      if (F.mountain) this.buildWisp(F, group);
      if (F.ashen) this.buildOldSaltmarsh(F, group, exclusions);
      if (F.landmark) this.buildLandmark(F, group, exclusions);
      if (F.secret === 'ridge') this.buildRidgeDome(F, group, exclusions);
      if (F.mark === 'tumbledown') this.buildTumbledown(F, group, exclusions);
      if (F.mark === 'yeti') this.buildYetiSea(F, group);
      if (F.moonflowers && F.form) this.buildMoonflowers(F, group);
      if (F.piece && ordinaryIsland(F)) this.buildSetPieceSea(F, group, exclusions);
      if (F.hisCairn) this.buildCairnSea(F, group, exclusions);
      this.buildDecor(F, group, exclusions);
      // treasure beacon
      const beacon = new THREE.Group();
      const shaft = new THREE.Mesh(beaconGeo, beaconMat);
      shaft.frustumCulled = false;
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.y = 2.5;
      beacon.add(shaft, glint);
      beacon.position.set(F.treasure.x - F.x, 0, F.treasure.z - F.z);
      beacon.visible = !F.treasureTaken;
      beacon.userData.glint = glint;
      group.add(beacon);
      rec.beacon = beacon;
    }
    if (F.wreck) {
      // broken in two on her reef: the same ship you can walk on (see ashore/wreck.js)
      const M = buildWreckModel({ sea: true });
      M.group.rotation.y = F.heading;
      for (const m of [M.terrain, M.ship, M.sternShip]) m.userData.own = true;
      for (const o of [M.outline, M.sternOutline, ...M.props]) if (o.material === thinOutline) o.userData.lod = 'outline';
      group.add(M.group);
      // once she is raised (restore.js) only her rocks are left, with a buoy where she lay and a plaque
      const rocks = wreckRocks(), site = buildWreckSite();
      const rockMesh = new THREE.Mesh(rocks, propMaterial), rockInk = new THREE.Mesh(rocks, thinOutline);
      rockMesh.userData.own = true; rockInk.userData.lod = 'outline';
      site.group.add(rockMesh, rockInk);
      M.group.add(site.group);
      const hull = new THREE.Group();   // (her two halves, under one switch the outlines' level of detail can't turn back on)
      hull.add(M.ship, M.outline, M.stern.parent);
      M.group.add(hull);
      this.anims.push({ owner: F, dispose: site.dispose, update: (time, night, boat, env) => {
        const raised = (env?.restore || 0) >= 1;
        site.group.visible = raised; hull.visible = !raised;
        if (raised) site.update(time);
      } });
      site.group.visible = false;
    }
    this.buildRocks(F, group);
    this.scene.add(group);
    rec.lod = { outline: [], detail: [], far: [], state: '' };
    group.traverse((o) => { if (o.userData.lod) rec.lod[o.userData.lod].push(o); });
    this.built.set(F, rec);
  }

  buildTerrain(I) {
    const B = I.r * 1.3;
    const seg = clamp(Math.round((B * 2) / (I.r > 200 ? 5 : 4)), 40, 160);
    const N = seg + 1;
    const pos = new Float32Array(N * N * 3);
    const hs = new Float32Array(N * N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const lx = -B + (2 * B * i) / seg, lz = -B + (2 * B * j) / seg;
        const h = islandHeight(I, I.x + lx, I.z + lz);
        const k = j * N + i;
        hs[k] = h;
        pos[k * 3] = lx; pos[k * 3 + 1] = Math.max(h, -8); pos[k * 3 + 2] = lz;
      }
    }
    const idx = [];
    for (let j = 0; j < seg; j++) {
      for (let i = 0; i < seg; i++) {
        const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
        if (hs[a] < -3 && hs[b] < -3 && hs[c] < -3 && hs[d] < -3) continue;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const col = new Float32Array(N * N * 3);
    const P = paletteOf(I);
    const cs = {}; for (const k of ['sand', 'grass', 'grass2', 'rock', 'wet', 'snow', 'lava']) if (P[k]) cs[k] = new THREE.Color(P[k]);
    const snowLine = I.biome === 'cold' ? Math.max(14, I.peak * 0.42) : Infinity;
    const snowed = (I.port && townSpec(I.name)?.snowed) || Infinity;   // (a snowbound port: snow lies from this height, over the grass)
    const tmp = new THREE.Color();
    const mat = new Float32Array(N * N), surf = new Float32Array(N * N), kinds = seaGroundKinds({ volcanic: I.biome === 'volcanic', ashen: I.ashen }); // 0 sand, 1 grass, 2 rock, 3 snow, 4 lava
    for (let k = 0; k < N * N; k++) {
      const h = hs[k];
      const x = pos[k * 3] + I.x, z = pos[k * 3 + 2] + I.z;
      const n = noise2(x * 0.05, z * 0.05, I.seed + 3);
      const ny = nrm.getY(k);
      let id = 0;
      if (h < 0.25) tmp.copy(cs.wet);
      else if (h < 1.9 + n * 0.7) tmp.copy(cs.sand);
      else {
        tmp.copy(n > 0.1 ? cs.grass2 : cs.grass); id = 1;
        if (ny < 0.74 || (I.biome === 'volcanic' && h > I.peak * 0.45) || (I.biome === 'rocky' && h > I.peak * 0.7)) { tmp.copy(cs.rock); id = 2; }
        if ((h > snowLine + n * 6 || h > snowed + n * 0.8) && ny > 0.55) { tmp.copy(cs.snow); id = 3; }
        if (I.crater && h < I.peak * 0.78 && Math.hypot(x - I.x, z - I.z) < I.r * 0.15) { tmp.copy(cs.lava); id = 4; }
      }
      mat[k] = id; surf[k] = kinds[id];
      const v = 1 + noise2(x * 0.3, z * 0.3, 9) * 0.04;
      col[k * 3] = tmp.r * v; col[k * 3 + 1] = tmp.g * v; col[k * 3 + 2] = tmp.b * v;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1));
    g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, terrainMaterial);
    m.userData.own = true;
    return m;
  }

  placeOnGround(I, group, name, lx, lz, rotY = 0, scale = 1, outline = true) {
    const h = islandHeight(I, I.x + lx, I.z + lz);
    const o = propMesh(name, outline);
    o.position.set(lx, h - 0.1, lz);
    o.rotation.y = rotY;
    o.scale.setScalar(scale);
    group.add(o);
    return o;
  }

  /** The wisp of "cloud" that always sits on the summit of Saltmarsh's mountain (sea-saltmarsh.js): an omen. */
  buildWisp(I, group) {
    let top = { h: -Infinity };
    for (let x = -40; x <= 40; x += 4) for (let z = -40; z <= 40; z += 4) { const h = islandHeight(I, I.x + x, I.z + z); if (h > top.h) top = { x, z, h }; }
    const M = buildSummitWisp();
    M.group.position.set(top.x, top.h, top.z);
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
  }

  /** Moonflowers along the shore of Moon Island's bowl (moonflowers.js): they open and glow after dusk. */
  buildMoonflowers(I, group) {
    const M = buildMoonflowers({ spots: moonflowerSpots(I, (x, z) => islandHeight(I, I.x + x, I.z + z)), glowMap: glowTexture() });
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
  }

  /** Saffron Reach's fishing jetty (sea-saltmarsh.js): a pier, the boats tied up to it and the nets drying ashore. */
  buildJetty(I, group, exclusions) {
    const dir = this.buildPier(I, group, exclusions), D = I.dock;
    const M = buildFishingJetty({ len: D.endR - D.coastR * 0.9, ground: (x, z) => islandHeight(I, I.x + x, I.z + z), at: [dir.x * D.coastR * 0.9, dir.y * D.coastR * 0.9], yaw: headingOf(dir.x, dir.y), glowMap: glowTexture() });
    for (const o of M.outlines) o.userData.lod = 'outline';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
  }

  /** A pier out along an island's dock, with its cargo (`D`: another beside it, `o` across from the dock's line: far-harbour.js). Returns the way it runs. */
  buildPier(I, group, exclusions, D = I.dock) {
    const a = D.angle;
    const dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
    const ox = -dir.y * (D.o || 0), oz = dir.x * (D.o || 0);
    // pier
    const start = D.coastR * 0.9, len = D.endR - start;
    const parts = [];
    const pierYaw = headingOf(dir.x, dir.y);
    for (let s = 0; s < len; s += 1.2) {
      parts.push(landPart(new THREE.BoxGeometry(4.2, 0.25, 1.05), s % 2.4 < 1.2 ? '#b98a56' : '#a87a48', { z: s + 0.6, y: 1.5 }));
    }
    for (let s = 0; s < len; s += 6) {
      for (const sx of [-2, 2]) parts.push(landPart(new THREE.CylinderGeometry(0.28, 0.28, 6, 6), '#6e4f33', { x: sx, z: s, y: -1.4 }));
    }
    parts.push(landPart(new THREE.BoxGeometry(5, 0.3, 4), '#a87a48', { z: len - 1.5, y: 1.55 }));
    const pier = new THREE.Mesh(merge(parts), propMaterial);
    pier.userData.own = true;
    pier.position.set(ox + dir.x * start, 0, oz + dir.y * start);
    pier.rotation.y = pierYaw;
    group.add(pier);
    const pierOutline = new THREE.Mesh(pier.geometry, thinOutline);
    pierOutline.position.copy(pier.position); pierOutline.rotation.copy(pier.rotation);
    group.add(pierOutline);
    // cargo on the pier
    const endX = ox + dir.x * (start + len - 2), endZ = oz + dir.y * (start + len - 2);
    const barrel = propMesh('barrel'); barrel.position.set(endX + dir.y * 1.4, 2.3, endZ - dir.x * 1.4); group.add(barrel);
    const crate = propMesh('crate'); crate.position.set(endX - dir.y * 1.2, 2.4, endZ + dir.x * 1.2); crate.rotation.y = 0.4; group.add(crate);
    exclusions.push([ox + dir.x * D.coastR * 0.85, oz + dir.y * D.coastR * 0.85, D.o ? 8 : 30]);
    return dir;
  }

  /** Old Saltmarsh (sea-eruption.js): the mountain burning, its old pier, and a few roofs in the ash. */
  buildOldSaltmarsh(I, group, exclusions) {
    this.buildPier(I, group, exclusions);
    const M = buildSaltmarshFire({ I, ground: drawnHeight(I), glowMap: glowTexture(), level: 4, roofs: true });
    for (const o of M.outlines) o.userData.lod = 'outline';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
    for (const p of M.river) if (Math.round(p.d / 3) % 4 === 0) exclusions.push([p.x, p.z, 20]);
    exclusions.push([0, 0, 60]);
  }

  /** New Saltmarsh (sea-camp.js) round the fishing jetty, which builds the pier: the camp, and the town as far as it has got (growTown). */
  buildCamp(I, group, exclusions) {
    const M = buildCamp({ I, ground: drawnHeight(I), glowMap: glowTexture(), stage: I.grown | 0, low: this.quality === 'low' });
    for (const o of M.outlines) o.userData.lod = 'outline';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose, town: M, layout: M.layout });
    exclusions.push(...M.exclusions);
  }

  buildPort(I, group, exclusions) {
    if (I.camp) return this.buildCamp(I, group, exclusions);
    const a = I.dock.angle;
    this.buildPier(I, group, exclusions);
    // (the far harbour has two more, either side of it)
    if (this.world.harbour === I) for (const P of piersOf(I)) if (!P.main) this.buildPier(I, group, exclusions, P);
    // a town, where the port has one (town-styles.js says which are built)
    const T = layoutTown(I);

    // the lighthouse on the shore next to the pier: today's, or the town's own (its kit's, or its
    // feature, Northwatch's great light), which the town draws, its lamp at T.light
    const L = T?.light ? null : lighthouseSpot(I);
    let lamp = T?.light || null;
    if (L) {
      const lh = this.placeOnGround(I, group, 'lighthouse', L.x, L.z);
      exclusions.push([L.x, L.z, 8]);
      lamp = { x: L.x, y: lh.position.y + 12.05, z: L.z };
    }
    if (lamp) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      glow.position.set(lamp.x, lamp.y, lamp.z);
      glow.scale.setScalar(16);
      const beam = new THREE.Group();
      beam.position.set(lamp.x, lamp.y, lamp.z);
      const b1 = new THREE.Mesh(beamGeo, beamMat); const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.y = Math.PI;
      beam.add(b1, b2);
      // (out in the far sea the way up goes right by it: from inside its glow you would see nothing else, so it fades as you come up to it)
      if (this.world.sea === 'far') glow.onBeforeRender = (_r, _s, cam) => { glow.material.opacity = (0.25 + glow.userData.night * 0.75) * smoothstep(12, 34, Math.hypot(cam.matrixWorld.elements[12] - glow.matrixWorld.elements[12], cam.matrixWorld.elements[13] - glow.matrixWorld.elements[13], cam.matrixWorld.elements[14] - glow.matrixWorld.elements[14])); };
      glow.userData.night = 0; // (until animate() says: with no number here a far port's lamp would be drawn as a black square)
      glow.name = beam.name = 'lamp';   // (put out while you stand up there with it: ashore/town-inside.js)
      group.add(glow, beam);
      this.lamps.push({ owner: I, glow, beam });
    }
    // the town …
    if (T) return this.buildTown(I, group, exclusions, T);
    // … or the huts every port had
    let placed = 0;
    for (let t = 0; t < 30 && placed < 5; t++) {
      const ha = a + (t % 2 ? 1 : -1) * (0.3 + (t * 0.137) % 0.9);
      const hr = I.r * edgeFactor(I, ha) * (0.55 + ((t * 0.31) % 0.3));
      const hx = Math.cos(ha) * hr, hz = Math.sin(ha) * hr;
      const h = islandHeight(I, I.x + hx, I.z + hz);
      if (h < 1.5 || h > 20) continue;
      if (exclusions.some(([ex, ez, er]) => Math.hypot(ex - hx, ez - hz) < er + 3)) continue;
      const slope = Math.abs(islandHeight(I, I.x + hx + 2, I.z + hz) - h) + Math.abs(islandHeight(I, I.x + hx, I.z + hz + 2) - h);
      if (slope > 2.2) continue;
      this.placeOnGround(I, group, 'hut', hx, hz, headingOf(Math.cos(ha), Math.sin(ha)), 1);
      exclusions.push([hx, hz, 7]);
      placed++;
    }
  }

  /** A port's town (sea-town.js): its quay, streets and square, its houses and its feature, lit after dusk. The island's own trees keep out of it. */
  buildTown(I, group, exclusions, T) {
    const M = buildSeaTown({ layout: T, ground: drawnHeight(I), at: [I.x, I.z], low: this.quality === 'low', glowMap: glowTexture() });
    for (const o of M.outlines) o.userData.lod = 'outline';
    for (const o of M.detail) o.userData.lod = 'detail';
    for (const o of M.far) o.userData.lod = 'far';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose, town: M, layout: T });
    exclusions.push(...T.exclusions);
    // Port Haven's slipway, and grandfather's ship on it as far as she is rebuilt (sea-slipway.js, restore.js)
    const lot = T.reserved.find((R) => R.name === 'slipway');
    if (lot) {
      const S = buildSlipway({ lot, ground: drawnHeight(I), glowMap: glowTexture() });
      group.add(S.group);
      this.anims.push({ owner: I, update: S.update, dispose: S.dispose, slipway: S });
    }
  }

  /** The ridge walk's radar dome on Spindle Highlands' peak (sea-ridge.js): built always, shown once the walk is reported. */
  buildRidgeDome(I, group, exclusions) {
    const P = I.landmarkAt, ox = P.x - I.x, oz = P.z - I.z;
    const M = buildRidgeDome(ox, oz, drawnHeight(I));
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
    exclusions.push([ox, oz, 16]);
  }

  /** Tumbledown Key's ruin on its hill and gate on its beach (sea-tumbledown.js); the great stone moves once the idol is out. */
  /** The Yeti on his rim once he's free (sea-yeti.js; hidden until then, by env.yeti). */
  buildYetiSea(I, group) {
    const M = buildYetiSea(I, drawnHeight(I));
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
  }

  /** An ordinary island's set piece, a small model on its high ground (ashore/set-pieces.js, seaSpot), so islands can be told apart from the sea. */
  buildSetPieceSea(I, group, exclusions) {
    const at = (I.pieceAt ??= seaSpot(I, I.piece, drawnHeight(I)) || false);
    if (!at) return;
    const M = buildSetPiece(I.piece, { scale: SEA_SCALE, seed: I.seed });
    M.group.position.set(at.x, at.y, at.z);
    M.group.rotation.y = at.rot;
    group.add(M.group);
    this.anims.push({ owner: I, update: (time) => M.update(0, time), dispose: M.dispose });
    exclusions.push([at.x, at.z, SET_PIECES[I.piece].keep * SEA_SCALE]);
  }

  /** His last cairn on its beach, on the side you sail in from (ashore/far-cairn.js, cairnAtSea). */
  buildCairnSea(I, group, exclusions) {
    const at = (I.cairnAt ??= cairnAtSea(I, drawnHeight(I)) || false);
    if (!at) return;
    const M = buildFarCairn({ scale: CAIRN_AT_SEA });
    M.group.position.set(at.x, at.y, at.z);
    M.group.rotation.y = at.rot;
    group.add(M.group);
    this.anims.push({ owner: I, update: (time) => M.update(0, time), dispose: M.dispose });
    exclusions.push([at.x, at.z, CAIRN.keep * CAIRN_AT_SEA]);
  }

  buildTumbledown(I, group, exclusions) {
    const P = I.landmarkAt, G = I.gateAt, ruin = { x: P.x - I.x, z: P.z - I.z, rot: G.rot }, gate = { x: G.x - I.x, z: G.z - I.z, rot: G.rot };
    const M = buildTumbledownSea(ruin, gate, drawnHeight(I));
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
    exclusions.push([ruin.x, ruin.z, TUMBLEDOWN.base * 0.8], [gate.x, gate.z, 12]);
  }

  buildLandmark(I, group, exclusions) {
    const P = I.landmarkAt, ox = P.x - I.x, oz = P.z - I.z; // where it stands, in island space
    if (I.landmark === 'grove') {
      this.buildGrove(I, group);
      exclusions.push([ox, oz, 80]);
    } else if (I.landmark === 'ruins' && I.temple) {
      this.buildTemple(I, group, exclusions);
    } else if (I.landmark === 'arch' && I.archPos) {
      this.buildArch(I, group);
    } else if (I.landmark === 'volcano' && I.volcano) {
      this.buildVolcano(I, group, exclusions);
    } else if (I.landmark === 'frost' && I.spire) {
      this.buildSpire(I, group, exclusions);
    }
  }

  /** Frostspire's spire (sea-spire.js): the needle and the Tooth, the glacier and its ice cliff, the blown snow, the cloud and the aurora. */
  buildSpire(I, group, exclusions) {
    const Sp = I.spire, drawn = drawnHeight(I), cr = Math.cos(Sp.rot), sr = Math.sin(Sp.rot);
    const local = (x, z) => [x * cr + z * sr, -x * sr + z * cr];   // spire space → island space
    const M = buildSeaSpire({ ground: (x, z) => drawn(...local(x, z)), peak: drawn(0, 0), glowMap: glowTexture() });
    M.group.rotation.y = Sp.rot;
    for (const o of M.outlines) o.userData.lod = 'outline';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
    // no pines or boulders standing in the spire or on the glacier
    exclusions.push([0, 0, SPIRE_SEA.skirtR + 6]);
    for (const p of M.glacier) if (Math.round(p.d / 7) % 4 === 0) exclusions.push([...local(p.x, p.z), p.w + 14]);
  }

  /** Mount Cinderhorn's top and its fire (sea-volcano.js): the rim and the Horn, the lake, the river of lava, its smoke, steam and sparks. */
  buildVolcano(I, group, exclusions) {
    const Vp = I.volcano, drawn = drawnHeight(I), cr = Math.cos(Vp.rot), sr = Math.sin(Vp.rot);
    const local = (x, z) => [x * cr + z * sr, -x * sr + z * cr];   // volcano space → island space
    const M = buildSeaVolcano({ ground: (x, z) => drawn(...local(x, z)), lake: Vp.lake, glowMap: glowTexture() });
    M.group.rotation.y = Vp.rot;
    for (const o of M.outlines) o.userData.lod = 'outline';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update, dispose: M.dispose });
    // no burnt trees or boulders standing in the river
    for (const p of M.river) if (Math.round(p.d / 6) % 4 === 0) exclusions.push([...local(p.x, p.z), 44]);
  }

  /** The Sunken Temple over the island's edge (sea-temple.js), with its surf, turtles, birds, mist and glow. */
  buildTemple(I, group, exclusions) {
    const P = I.landmarkAt, Tp = I.temple;
    const M = buildSeaTemple({ deck: Tp.deck, world: Tp.toWorld, glowMap: glowTexture() });
    M.group.position.set(P.x - I.x, 0, P.z - I.z);
    M.group.rotation.y = P.rot;
    for (const o of M.outlines) o.userData.lod = 'outline';
    for (const o of M.detail) o.userData.lod = 'detail';
    group.add(M.group);
    this.anims.push({ owner: I, update: M.update });
    // no huts or trees on the platform or in the hall
    for (const z of [0, 30, 60]) { const [x, zz] = Tp.toWorld(0, z); exclusions.push([x - I.x, zz - I.z, 40]); }
  }

  /** The great arch standing off Archway Isle (sea-arch.js), with its surf, gulls and crabs. */
  buildArch(I, group) {
    const P = I.landmarkAt, S = ARCH.scale, cr = Math.cos(P.rot) * S, sr = Math.sin(P.rot) * S;
    const A = buildSeaArch({ world: (x, z) => [P.x + x * cr + z * sr, P.z - x * sr + z * cr], glowMap: glowTexture() });
    A.group.position.set(P.x - I.x, 0, P.z - I.z);
    A.group.rotation.y = P.rot;
    A.group.scale.setScalar(S);
    for (const o of A.outlines) o.userData.lod = 'outline';
    A.crabs.userData.lod = 'detail';
    group.add(A.group);
    this.anims.push({ owner: I, update: A.update });
  }

  /** The Elder Tree on the hilltop, facing Port Haven, in a ring of old giants. */
  buildGrove(I, group) {
    const P = I.landmarkAt, ry = P.rot; // tree space +z towards home
    const cr = Math.cos(ry), sr = Math.sin(ry);
    const base = islandHeight(I, P.x, P.z);
    const S = 1.25; // the model is authored a little small; this is the size that dominates the skyline
    const ground = (x, z) => (islandHeight(I, P.x + (x * cr + z * sr) * S, P.z + (-x * sr + z * cr) * S) - base) / S;
    const T = buildElderTree({ ground, glowMap: glowTexture() });
    T.group.position.set(P.x - I.x, base, P.z - I.z);
    T.group.rotation.y = ry;
    T.group.scale.setScalar(S);
    for (const o of T.outlines) o.userData.lod = 'outline';
    group.add(T.group);
    this.anims.push({ owner: I, update: T.update });
    // the old giants round it: the grove's ordinary trees, grown huge
    const rng = mulberry32(I.seed * 7 + 11);
    const buckets = {};
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let n = 0, placed = 0; n < 200 && placed < 30; n++) {
      const a = rng() * TAU, d = 88 + rng() * 105;
      const lx = Math.cos(a) * d, lz = Math.sin(a) * d;
      const h = islandHeight(I, I.x + lx, I.z + lz);
      if (h < 4 || d > I.r * edgeFactor(I, a) * 0.75) continue;
      const slope = Math.abs(islandHeight(I, I.x + lx + 3, I.z + lz) - h) + Math.abs(islandHeight(I, I.x + lx, I.z + lz + 3) - h);
      if (slope > 3.5) continue;
      const roll = rng(), type = roll < 0.55 ? 'roundTree' : roll < 0.82 ? 'pine' : 'birch';
      const s = 2.6 + rng() * 1.9;
      q.setFromAxisAngle(up, rng() * TAU);
      m.compose(v.set(lx, h - 0.4, lz), q, sc.set(s, s * (0.9 + rng() * 0.25), s));
      (buckets[type] ||= []).push(m.clone());
      placed++;
    }
    for (const [type, mats] of Object.entries(buckets)) {
      const mesh = new THREE.InstancedMesh(PROPS[type], propMaterial, mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.computeBoundingSphere();
      const ol = new THREE.InstancedMesh(PROPS[type], propOutline, mats.length);
      ol.instanceMatrix = mesh.instanceMatrix;
      ol.boundingSphere = mesh.boundingSphere;
      ol.userData.lod = 'outline';
      group.add(mesh, ol);
    }
  }

  buildDecor(I, group, exclusions) {
    const P = paletteOf(I);
    const rng = mulberry32(I.seed * 31 + 7);
    const count = Math.min(650, Math.floor((Math.PI * I.r * I.r / 240) * P.density));
    const total = P.trees.reduce((s, t) => s + t[1], 0);
    const buckets = {};
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const snowLine = I.biome === 'cold' ? Math.max(14, I.peak * 0.42) : Infinity;
    let placed = 0;
    for (let n = 0; n < count * 2.5 && placed < count; n++) {
      // (an island with an outline of its own can reach further out than a plain one's coast)
      const a = rng() * TAU, rr = Math.sqrt(rng()) * I.r * (I.form?.prims ? 1.28 : 1.15);
      const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
      const h = islandHeight(I, I.x + lx, I.z + lz);
      if (h < 2.2) continue;
      const hx = islandHeight(I, I.x + lx + 1.5, I.z + lz) - h;
      const hz = islandHeight(I, I.x + lx, I.z + lz + 1.5) - h;
      const steep = hx * hx + hz * hz;
      let roll = rng() * total, type = P.trees[0][0];
      for (const [t, w] of P.trees) { roll -= w; if (roll <= 0) { type = t; break; } }
      if (steep > 1.6 && type !== 'rock' && type !== 'darkRock' && type !== 'snowRock') continue;
      if (steep > 4) continue;
      if (h > snowLine) type = rng() < 0.6 ? 'snowRock' : 'snowPine';
      if (I.crater && rr < I.r * 0.3) continue;
      if (I.biome === 'volcanic' && h > I.peak * 0.5 && type !== 'darkRock') continue;
      if (exclusions.some(([ex, ez, er]) => Math.hypot(ex - lx, ez - lz) < er)) continue;
      const isRock = type.includes('ock');
      const s = isRock ? 0.6 + rng() * 1.6 : 0.75 + rng() * 0.6;
      e.set(isRock ? rng() * 0.5 : 0, rng() * TAU, 0);
      q.setFromEuler(e);
      v.set(lx, h - 0.15, lz);
      sc.set(s, s * (isRock ? 0.7 + rng() * 0.5 : 0.85 + rng() * 0.35), s);
      m.compose(v, q, sc);
      (buckets[type] ||= []).push(m.clone());
      placed++;
    }
    // Ground cover: grass tufts on meadows and pebbles on beaches (nearby detail, high quality only)
    if (this.quality !== 'low' && I.biome !== 'volcanic') {
      const tufts = Math.min(320, Math.floor(Math.PI * I.r * I.r / 110));
      const pebbles = Math.min(70, Math.floor(I.r * 0.45));
      let nt = 0, np = 0;
      for (let n = 0; n < (tufts + pebbles) * 3 && (nt < tufts || np < pebbles); n++) {
        const a = rng() * TAU, rr = Math.sqrt(rng()) * I.r * 1.1;
        const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
        const h = islandHeight(I, I.x + lx, I.z + lz);
        if (exclusions.some(([ex, ez, er]) => Math.hypot(ex - lx, ez - lz) < er * 0.6)) continue;
        let type = null;
        if (h > 0.5 && h < 1.7 && np < pebbles) { type = 'pebble'; np++; }
        else if (h > 2.3 && h < Math.min(snowLine - 2, I.peak * 0.8) && nt < tufts) {
          const hx = islandHeight(I, I.x + lx + 1, I.z + lz) - h, hz = islandHeight(I, I.x + lx, I.z + lz + 1) - h;
          if (hx * hx + hz * hz > 0.45) continue;
          type = 'grassTuft'; nt++;
        }
        if (!type) continue;
        const s = type === 'pebble' ? 0.6 + rng() * 1.2 : 0.8 + rng() * 0.9;
        e.set(0, rng() * TAU, 0); q.setFromEuler(e);
        v.set(lx, h - 0.05, lz); sc.set(s, s, s);
        m.compose(v, q, sc);
        (buckets[type] ||= []).push(m.clone());
      }
    }
    if (I.port && townSpec(I.name)?.snowed) delete buckets.grassTuft;   // (under the snow)
    const grassCol = new THREE.Color(P.grass).multiplyScalar(1.05);
    const tint = new THREE.Color();
    for (const [type, mats] of Object.entries(buckets)) {
      const mesh = new THREE.InstancedMesh(PROPS[type], propMaterial, mats.length);
      mats.forEach((mm, i) => {
        mesh.setMatrixAt(i, mm);
        // subtle per-instance colour variation (grass tufts take the island's grass colour)
        const b = 0.9 + rng() * 0.18;
        if (type === 'grassTuft') tint.copy(grassCol).multiplyScalar(0.92 + rng() * 0.16);
        else tint.setRGB(b * (1 + (rng() - 0.5) * 0.08), b, b * (1 + (rng() - 0.5) * 0.08));
        mesh.setColorAt(i, tint);
      });
      mesh.computeBoundingSphere();
      if (type === 'grassTuft') { mesh.userData.lod = 'detail'; group.add(mesh); continue; }
      const small = type === 'flower' || type === 'bush' || type === 'berryBush' || type === 'pebble';
      if (type === 'flower' || type === 'pebble') mesh.userData.lod = 'detail';
      const ol = new THREE.InstancedMesh(PROPS[type], small ? thinOutline : propOutline, mats.length);
      ol.instanceMatrix = mesh.instanceMatrix;
      ol.boundingSphere = mesh.boundingSphere;
      ol.userData.lod = small ? 'detail' : 'outline';
      group.add(mesh, ol);
    }
  }

  buildRocks(F, group) {
    const sets = { stack: [], ice: [] };
    for (const R of F.rocks) if (sets[R.type]) sets[R.type].push(R);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const [type, list] of Object.entries(sets)) {
      if (!list.length) continue;
      const geo = type === 'ice' ? PROPS.snowRock : PROPS.seaStack;
      const mesh = new THREE.InstancedMesh(geo, propMaterial, list.length);
      list.forEach((R, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (R.x * 13.7 + R.z) % TAU);
        v.set(R.x - F.x, -2, R.z - F.z);
        if (type === 'ice') s.set(R.r * 1.1, R.h * 0.35 + 2, R.r * 1.1);
        else s.set(R.r, R.h + 2, R.r);
        m.compose(v, q, s);
        mesh.setMatrixAt(i, m);
      });
      mesh.computeBoundingSphere();
      const ol = new THREE.InstancedMesh(geo, thinOutline, list.length);
      ol.instanceMatrix = mesh.instanceMatrix;
      ol.boundingSphere = mesh.boundingSphere;
      group.add(mesh, ol);
    }
  }

  // Level of detail: outlines and small ground cover only on nearby islands,
  // where they can actually be seen. Cuts triangle count roughly in half.
  // (`far` things are the other way round: a town's plain blocks, drawn only from far off.)
  lod(cx, cz, zoom = 1) {
    for (const [F, rec] of this.built) {
      if (!rec.lod) continue;
      const d = (Math.hypot(F.x - cx, F.z - cz) - F.bound) / zoom;
      const state = d < 450 ? 'near' : d < 1000 ? 'mid' : 'far';
      if (state === rec.lod.state) continue;
      rec.lod.state = state;
      for (const o of rec.lod.outline) o.visible = state !== 'far';
      for (const o of rec.lod.detail) o.visible = state === 'near';
      for (const o of rec.lod.far) o.visible = state === 'far';
    }
  }

  /** `env`: what else the things that live on islands may want: { dayT, wind (x, y), dim (how far weather dims a light), ridge (the ridge walk is reported: sea-ridge.js) }. */
  animate(time, night, boat, env) {
    beamMat.uniforms.uIntensity.value = smoothstep(0.2, 0.65, night);
    for (const L of this.lamps) {
      L.glow.material.opacity = 0.25 + night * 0.75;
      L.glow.userData.night = night;
      L.glow.scale.setScalar(10 + night * 14);
      L.beam.visible = night > 0.2;
      L.beam.rotation.y = time * 0.6;
    }
    for (const A of this.anims) A.update(time, night, boat, env);
    for (const rec of this.built.values()) {
      if (rec.beacon && rec.beacon.visible) {
        const g = rec.beacon.userData.glint;
        g.rotation.y = time * 2;
        g.position.y = 2.5 + Math.sin(time * 2.5) * 0.5;
      }
    }
  }

  setTreasureVisible(I, vis) {
    const rec = this.built.get(I);
    if (rec && rec.beacon) rec.beacon.visible = vis;
  }

  /**
   * Show or hide every built island's beam by its `treasureTaken`. The islands round Port Haven are
   * built behind the title screen, before a save says which treasures are gone.
   */
  syncTreasures() {
    for (const [F, rec] of this.built) if (rec.beacon) rec.beacon.visible = !F.treasureTaken;
  }
}
