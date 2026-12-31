// The pressed-flower book's rules (docs/shipped-plans.md, Phase 15.2): which
// flower grows on which island, where on a generated island's level it grows
// (placeFlower), and what the book's pages earn. Pure: no three.js and no DOM,
// so tools/check.mjs can run it in Node. The flowers ashore are flower-art.js,
// picking one is flower-play.js, pressing them is home.js, the book's page and
// the chart's marks are ui/book.js, the flowers' names and Grandma's words are
// home-text.js.
//
// state.home.flowers = { picked: { [islandId]: day }, pressed: { [islandId]: day } }
//   (a far island's is kept by its record key, `far:<id>`: far-rules.js recordKey. Its pages
//   are the book's far page, and count as the book's pages like any other.)
//   picked: in your hat band, until you dock at Port Haven (never lost, wreck or no wreck)
//   pressed: a page in the book
//
// A generated level's flower (layout.flower) = { x, y, z, place, from }
//   place: 'path' (beside the way up, on an easy island), 'branch' (off it, a
//   short walk aside, further out) or 'summit' (on the hardest islands).
//   from: the point on the way up you leave it at, [x, z] (null at the summit).
// A hand-built landmark's level lists its own (level.flower, by hand, in its layout file).
import { mulberry32, clamp, lerp, TAU } from '../util.js';
import { ASHORE_BIOMES, SECRET_ISLANDS } from '../config.js';
import { clearGround, onCrabLine, onGullPatch } from './critters.js';
import { insidePoly } from './kit.js';

// ------------------------------------------------------------------ the flowers
// One for each biome, and one of its own on each landmark. `look` is how flower-art.js
// builds it ashore (and ui/flower-pictures.js draws it for the book): its petals, its heart, its leaves.
export const FLOWERS = {
  thrift: { biome: 'temperate', look: 'pompom', petal: '#f28cb8', heart: '#c8507e', leaf: '#5d8c4a' },
  campion: { biome: 'rocky', look: 'star', petal: '#fbf7ee', heart: '#e6d3b0', leaf: '#6f8f5a', calyx: '#c79aa0' },
  hibiscus: { biome: 'tropical', look: 'trumpet', petal: '#e0323a', heart: '#f6d24a', leaf: '#3f8a3e' },
  fireweed: { biome: 'volcanic', look: 'spike', petal: '#d63c9a', heart: '#f2b8d8', leaf: '#5f7f43' },
  poppy: { biome: 'cold', look: 'cup', petal: '#f6d43a', heart: '#8a8a2a', leaf: '#7a9a6a' },
  forgetMeNot: { landmark: 'grove', look: 'spray', petal: '#6aa8e8', heart: '#f6e26a', leaf: '#4f8a46' },
  samphire: { landmark: 'arch', look: 'umbel', petal: '#d6dc72', heart: '#b9c25a', leaf: '#6fae86' },
  lily: { landmark: 'ruins', look: 'lily', petal: '#f8e0ee', heart: '#f2c84a', leaf: '#4f9a4a' },
  heather: { landmark: 'volcano', look: 'bells', petal: '#b86ac2', heart: '#8a4a96', leaf: '#4f6e3e' },
  saxifrage: { landmark: 'frost', look: 'cushion', petal: '#9a52d0', heart: '#f0d2f4', leaf: '#5f7a52' },
  moonflower: { moon: true, look: 'moon', petal: '#f4f6ff', heart: '#e8f0b0', leaf: '#4f8a5a' },
  // the russet isles' own, past the edge of the chart (Phase 24.4: a russet island is temperate with I.russet)
  // rowan blossom (24.5; its id is from before it had a name, and is kept in saves)
  ember: { russet: true, look: 'rowan', petal: '#fbf6e8', heart: '#ecd58e', leaf: '#a8452c' },
};
export const FLOWER_KINDS = Object.keys(FLOWERS);
const BY_BIOME = Object.fromEntries(FLOWER_KINDS.filter((k) => FLOWERS[k].biome).map((k) => [FLOWERS[k].biome, k]));
/** Is `id` a far island's key in the book (far-rules.js recordKey)? */
export const isFarKey = (id) => /^far:\d+$/.test(String(id));
const BY_LANDMARK = Object.fromEntries(FLOWER_KINDS.filter((k) => FLOWERS[k].landmark).map((k) => [FLOWERS[k].landmark, k]));

/**
 * The flower that grows on island I, or null where none does: ports (menus),
 * reefs, the wreck, Old Saltmarsh, biomes you can't land on, and the two islands
 * picked by name, the ridge walk (nothing may point to it) and Tumbledown Key
 * (a ruin of its own, not in the book's table). Moon Island grows a moonflower,
 * and a russet island past the edge of the chart its own (24.4).
 */
export function flowerOf(I) {
  if (!I || I.isReef || I.port || I.wreck || I.ashen || !ASHORE_BIOMES.has(I.biome)) return null;
  if (I.name === SECRET_ISLANDS.ridge || I.name === SECRET_ISLANDS.tumbledown) return null;
  if (I.landmark) return BY_LANDMARK[I.landmark] || null;
  if (I.moonflowers) return 'moonflower';
  if (I.russet) return 'ember';
  return BY_BIOME[I.biome] || null;
}

/**
 * The flower a page from island I holds: the one that grows there, or on the far sea's fishing villages (24.7) the
 * one that did, for a book that had a page from there before there was a village.
 */
export const flowerFrom = (I) => flowerOf(I) || (I?.bookBiome && BY_BIOME[I.bookBiome]) || null;

// ------------------------------------------------------------------ the book
export const HIS_BOOK = 60;   // pages in his book: the count yours is held to, and passed
// What the book's pages earn (home.js gives them as the flowers are pressed; the paint yard's by its own rules, paints.js).
// `all`: a page from every biome and every landmark (every kind of flower).
export const BOOK_REWARDS = [
  { at: 10, key: 'flowers:10', cosmetic: 'extra:buttonhole' },
  { at: 25, key: 'flowers:25', paint: 'emblem:pressed' },
  { at: 'all', key: 'flowers:all' },
  { at: HIS_BOOK + 1, key: 'flowers:his', paint: 'figurehead:garland' },   // (more than his)
];

/** A save's flower record, made good for anything. */
export function normalizeFlowers(f) {
  const days = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, d]) => (/^\d+$/.test(id) || isFarKey(id)) && Number.isFinite(d) && d > 0));
  return { picked: days(f?.picked), pressed: days(f?.pressed) };
}

/** The book's far pages (24.4): the pressed keys of far islands, oldest first. */
export const farPages = (d) => Object.entries(d?.home?.flowers?.pressed || {}).filter(([id]) => isFarKey(id)).sort((a, b) => a[1] - b[1]);
/** How many pages the book has, far ones included. `d`: a save, or game.state. */
export const bookPages = (d) => Object.keys(d?.home?.flowers?.pressed || {}).length;
/** How many flowers ride in your hat band. */
export const carried = (d) => Object.keys(d?.home?.flowers?.picked || {}).length;

/** The kinds of flower in the book, from its pages and the world's islands (by id; a far page is the far sea's, and not counted here). */
export function kindsPressed(d, islands) {
  const out = new Set();
  for (const id of Object.keys(d?.home?.flowers?.pressed || {})) { const k = isFarKey(id) ? null : flowerOf(islands[id]); if (k) out.add(k); }
  return out;
}
/** Is there a page from every biome and every landmark? `kinds`: the kinds that grow in this world. */
export const everyKind = (d, islands, kinds) => { const have = kindsPressed(d, islands); return kinds.every((k) => have.has(k)); };

/** The kinds that grow somewhere in this world (every island's flowerOf). */
export const worldKinds = (islands) => [...new Set(islands.map(flowerOf).filter(Boolean))];

// ------------------------------------------------------------------ placing
const NEAR_PATH = [1.3, 1.6];      // beside the way up: this far aside
const ASIDE = [8, 6.5, 5, 4];      // a side branch: this far aside, furthest first
const OFF_PATH = 3.4;              // …and at least this far from every way on foot
const REACH = 0.7;                 // the ground round the flower and the way to it, clear this far
const STEP = 0.28;                 // a step to it rises or falls no more than this

/** The nearest distance from (x, z) to a walked polyline. */
function toWalk(w, x, z) {
  let best = Infinity;
  for (let i = 1; i < w.length; i++) {
    const [x0, z0] = w[i - 1], [x1, z1] = w[i], dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - x0) * dx + (z - z0) * dz) / l2, 0, 1);
    best = Math.min(best, Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t)));
  }
  return best;
}

/** A point `f` of the way along a polyline, and the direction across it. */
function along(w, f) {
  const lens = w.slice(1).map(([x, z], i) => Math.hypot(x - w[i][0], z - w[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  if (total < 4) return null;
  let at = total * f;
  for (let i = 0; i < lens.length; i++) {
    if (at > lens[i] && i < lens.length - 1) { at -= lens[i]; continue; }
    const [x0, z0] = w[i], [x1, z1] = w[i + 1], l = lens[i] || 1, t = clamp(at / l, 0, 1);
    return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), nx: -(z1 - z0) / l, nz: (x1 - x0) / l };
  }
  return null;
}

/** What you stand on at (x, z): the ground, or the top of a piece over it, below `below`. */
export function standAt(L, x, z, below) {
  let s = L.T.groundAt(x, z);
  if (!(s <= below)) s = -Infinity;
  for (const p of L.pieces) if (p.top <= below && p.top > s && insidePoly(p.foot, x, z)) s = p.top;
  return s;
}

/**
 * Is the walk from (ax, az) to (bx, bz) on the ground one a player just walks:
 * no step up or down bigger than a stair's, nothing in the way, nothing to
 * fall off or into on either side? (clearGround: what makes a crab's bump safe.)
 */
export function plainWalk(L, ax, az, bx, bz) {
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
  let last = L.T.groundAt(ax, az), lo = last;
  for (let i = 1; i <= n; i++) {
    const h = L.T.groundAt(lerp(ax, bx, i / n), lerp(az, bz, i / n));
    if (!Number.isFinite(h) || Math.abs(h - last) > STEP) return false;
    last = h; lo = Math.min(lo, h);
  }
  return clearGround(L, ax, az, bx, bz, REACH, lo);
}

/**
 * Where a generated island's flower grows (layout.flower), from its layout
 * (modules.js layoutLevel, last, after the crabs and gulls). On an easy island
 * beside the way up, further out a short walk off it, on the hardest at the
 * summit: so it never asks for a jump the island didn't already ask for. Only
 * on plain ground (clearGround) you walk to from the way up, off a crab's line
 * and a gull's patch, away from the lanterns, the coins and where you land.
 * It has its own dice, so nothing else about the island changes.
 */
export function placeFlower(L, seed) {
  const rng = mulberry32((((seed | 0) * 0x85ebca6b) ^ 0xf10e3) >>> 0);
  const T = L.T, walks = (L.walks || []).filter((w) => w.length > 1 && !w.y); // (not one through a cave)
  const offWalks = (x, z) => walks.every((w) => toWalk(w, x, z) > OFF_PATH);
  const free = (x, z) => {
    const y = T.groundAt(x, z);
    if (!Number.isFinite(y) || y < 0.6) return false;
    if (L.keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + 0.8)) return false;
    if (Math.hypot(L.spawn.x - x, L.spawn.z - z) < 5 || Math.hypot(L.exit.x - x, L.exit.z - z) < L.exit.r + 3) return false;
    if (L.coins.some((c) => Math.hypot(c.x - x, c.z - z) < 1.2) || L.caches.some((c) => Math.hypot(c.x - x, c.z - z) < 1.6)) return false;
    if (onCrabLine(L.critters, x, z, 2.4) || onGullPatch(L.critters, x, z)) return false;
    return clearGround(L, x, z, x, z, REACH, y);
  };
  // the places to try, shuffled by the island's own dice (the walk's order and the side)
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const spots = [];
  for (let wi = 0; wi < walks.length; wi++) for (const f of [0.35, 0.5, 0.65, 0.25, 0.75]) { const p = along(walks[wi], f); if (p) spots.push({ ...p, wi }); }
  const sides = () => (rng() < 0.5 ? [1, -1] : [-1, 1]);

  const path = () => {
    for (const s of shuffle([...spots])) for (const side of sides()) for (const d of NEAR_PATH) {
      const x = s.x + s.nx * d * side, z = s.z + s.nz * d * side;
      if (free(x, z) && plainWalk(L, s.x, s.z, x, z)) return { x, y: T.groundAt(x, z), z, place: 'path', from: [s.x, s.z] };
    }
    return null;
  };
  const branch = () => {
    for (const s of shuffle([...spots])) for (const side of sides()) for (const d of ASIDE) {
      const x = s.x + s.nx * d * side, z = s.z + s.nz * d * side;
      if (offWalks(x, z) && free(x, z) && plainWalk(L, s.x, s.z, x, z)) return { x, y: T.groundAt(x, z), z, place: 'branch', from: [s.x, s.z] };
    }
    return null;
  };
  const summit = () => {
    const S = L.summit;
    if (!S) return null;
    const a0 = rng() * TAU;
    // a little way from the middle of the top (the summit's gold is there), on the same footing all round
    for (const r of [1.4, 1.0, 0.7]) for (let k = 0; k < 8; k++) {
      const a = a0 + (k * TAU) / 8, x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r;
      const level = (px, pz) => Math.abs(standAt(L, px, pz, S.y + 0.4) - S.y) < 0.05;
      if (!level(x, z) || !Array.from({ length: 6 }, (_, i) => i * TAU / 6).every((b) => level(x + Math.cos(b) * 0.4, z + Math.sin(b) * 0.4))) continue;
      if (!Array.from({ length: 5 }, (_, i) => (i + 1) / 5).every((t) => level(lerp(S.x, x, t), lerp(S.z, z, t)))) continue;
      if (onCrabLine(L.critters, x, z, 2.4) || onGullPatch(L.critters, x, z)) continue;
      return { x, y: S.y, z, place: 'summit', from: null };
    }
    return { x: S.x, y: S.y, z: S.z, place: 'summit', from: null };
  };
  const order = L.tier === 'easy' ? [path, branch] : L.tier === 'hard' ? [summit] : [branch, path, summit];
  for (const how of order) { const F = how(); if (F) return F; }
  return summit();
}
