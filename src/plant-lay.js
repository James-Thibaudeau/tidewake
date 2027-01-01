// Where an island's trees, bushes, flowers and stones stand at sea, and how each is tinted (pure: world.js draws them, the `trees` check counts them).
// Every number is drawn from dice of the island's own, in one order: a draw put in, left out or moved here moves every tree in the world.
import { islandHeight } from './island-forms.js';
import { TAU, mulberry32 } from './util.js';

/** Where the island's own plants keep out of a pier: [x, z, how far], in the island's space. `D`: its dock, or a pier beside it (`o` across from the dock's line: far-harbour.js). */
export function pierKeep(D) {
  const x = Math.cos(D.angle), z = Math.sin(D.angle), o = D.o || 0;
  return [-z * o + x * D.coastR * 0.85, x * o + z * D.coastR * 0.85, o ? 8 : 30];
}

/**
 * What grows on island I. `P`: its look (world.js, BIOMES: `trees`, `density`); `exclusions`: [[x, z, r], …] where nothing may; `rich`: with ground cover (not on Low);
 * `snowed`: a town under the snow, so no grass. → { plants: { type: [{ x, y, z, tip, turn, s, sy }, …] }, tints: { type: [[r, g, b] or one number: how bright its grass is, …] } }
 */
export function layPlants(I, P, { exclusions = [], rich = false, snowed = false } = {}) {
  const rng = mulberry32(I.seed * 31 + 7), plants = {}, tints = {};
  const count = Math.min(650, Math.floor((Math.PI * I.r * I.r / 240) * P.density));
  const total = P.trees.reduce((s, t) => s + t[1], 0);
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
    const tip = isRock ? rng() * 0.5 : 0, turn = rng() * TAU;
    (plants[type] ||= []).push({ x: lx, y: h - 0.15, z: lz, tip, turn, s, sy: s * (isRock ? 0.7 + rng() * 0.5 : 0.85 + rng() * 0.35) });
    placed++;
  }
  // Ground cover: grass tufts on meadows and pebbles on beaches (nearby detail, high quality only)
  if (rich && I.biome !== 'volcanic') {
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
      (plants[type] ||= []).push({ x: lx, y: h - 0.05, z: lz, tip: 0, turn: rng() * TAU, s, sy: s });
    }
  }
  if (snowed) delete plants.grassTuft;   // (under the snow)
  // subtle colour variation from one to the next (grass tufts take the island's grass colour)
  for (const [type, list] of Object.entries(plants)) {
    tints[type] = list.map(() => {
      const b = 0.9 + rng() * 0.18;
      return type === 'grassTuft' ? 0.92 + rng() * 0.16 : [b * (1 + (rng() - 0.5) * 0.08), b, b * (1 + (rng() - 0.5) * 0.08)];
    });
  }
  return { plants, tints };
}
