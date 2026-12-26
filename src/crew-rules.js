// The old crew (Phase 15.3), pure: the six who sailed with him, where each one
// lives, the favour they ask (an ordinary quest of a type quests.js already
// runs) and where it sends you, the keepsake they give, where they stand on his
// ship's deck, and the save's record. No three.js and no DOM, so tools/check.mjs
// can run it in Node against the game's own world. Their words are
// crew-text.js; the game's side is crew.js.
//
// state.home.crew = { [id]: 'lead' | 'asked' | 'done' }
//   lead    Grandma has given you their card: a mark on the chart at their port
//   asked   you have met them, and their favour is a quest (`crew:<id>` in state.quests.active)
//   done    the favour is done: their story is on The Crew page, their keepsake in your
//           wardrobe, and they stand on his ship's deck when you sail her
// Nothing here changes a stat or gates the story.
import { WORLD_HALF, ERUPTION, ASHORE_BIOMES } from './config.js';
import { mulberry32, TAU } from './util.js';
import { canHappenAt } from './sightings.js';

/**
 * The crew, in the order Grandma's cards are dealt. `port` is the port's name as the world first
 * laid it out (homePort() finds it after the eruption too). `type` is the favour's quest type;
 * `kind` a sighting's sea event; `biome` where a retrieve's island is; `keepsake` a wardrobe piece
 * (cosmetics.js, source 'crew'). `deck`: where they stand on his ship, in the hull's own units
 * (boat.sizeScale scales it), and which way they face (radians, 0 = toward the bow).
 */
export const CREW = [
  { id: 'hattie', port: 'Brightwater', type: 'retrieve', biome: 'tropical', keepsake: 'extra:apron', deck: { x: -0.72, z: -1.7, face: -0.5 } },
  { id: 'bram', port: 'Northwatch', type: 'sighting', kind: 'iceberg', keepsake: 'neck:whistle', deck: { x: 0.62, z: 1.55, face: 0.3 } },
  { id: 'wren', port: 'Windrest', type: 'sighting', kind: 'dolphins', keepsake: 'hat:lookout', deck: { x: 0, z: 3.0, face: 0 } },
  { id: 'chips', port: 'Driftwood Landing', type: 'salvage', keepsake: 'hat:pencil', deck: { x: -0.85, z: 0.15, face: -1.2 } },
  { id: 'ingrid', port: 'Frostharbor', type: 'chart', keepsake: 'extra:dividers', deck: { x: 0.9, z: -0.9, face: 1.1 } },
  { id: 'pip', port: 'Coralgate', type: 'deliver', keepsake: 'neck:spotted', deck: { x: -0.5, z: 2.1, face: -0.2 } },
];
export const CREW_IDS = CREW.map((C) => C.id);
export const crewById = (id) => CREW.find((C) => C.id === id) || null;
export const STATES = ['lead', 'asked', 'done'];
export const DECK_Y = 1.0;            // his deck, as Grandma stands on it (launch.js)
export const QUEST = (id) => `crew:${id}`;

// where the favours send you, in metres from the crew member's dock
export const FAVOUR = {
  sighting: { near: 650, far: 2600, r: 520 },   // a search circle, as a board's (quests.js)
  salvage: { near: 600, far: 1800 },
  north: 0.66,                                  // Ingrid's island: further north than this share of the world
};

/** Does the old crew open? With the restoration (10.3): the first dock at Port Haven after the epilogue. */
export const crewOpen = (d) => !!d?.restore?.open || (d?.restore?.stage || 0) > 0;

/** A save's crew record, whatever it held: known ids with a known state, nothing else. */
export function normalizeCrew(c) {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  for (const id of CREW_IDS) if (STATES.includes(c[id])) out[id] = c[id];
  return out;
}

/** Has Grandma given you their cards yet? */
export const dealt = (crew) => Object.keys(crew || {}).length > 0;
/** Everyone whose favour is done, in CREW order. */
export const found = (crew) => CREW.filter((C) => crew?.[C.id] === 'done');

/**
 * What their card says once you've helped: `L` their words (CREW_LINES), `dive` state.dive. Chips has
 * something to say about helmets, from the day you own one.
 */
export const afterText = (L, dive) => (L.dive && (dive?.tier | 0) > 0 ? `${L.after} "${L.dive}"` : L.after);

/**
 * A save's crew record checked against its quests: anyone 'asked' whose favour is no longer
 * among the active quests (a save that lost it) is a lead again, so they ask once more.
 * `crew` is changed in place; `active` is state.quests.active.
 */
export function mendCrew(crew, active) {
  for (const id of CREW_IDS) if (crew[id] === 'asked' && !(active || []).some((q) => q?.crew === id)) crew[id] = 'lead';
  return crew;
}

// ---------------------------------------------------------------- where they live
/**
 * The crew member's port in `world`: by the name the world first gave it, so a home at Saltmarsh
 * is found after the mountain wakes too (the port moves to Saffron Reach, ERUPTION.to).
 */
export function homePort(world, C) {
  const A = world.islands[ERUPTION.from];
  const first = world.firstPorts || world.ports;
  let P = first.find((I) => I.name === C.port) || (world.before?.A.name === C.port ? A : null);
  if (P && P === A && world.erupted) P = world.islands[ERUPTION.to];
  return P && P.port && P.dock ? P : null;
}

// ---------------------------------------------------------------- the favours
const hasIt = (set, id) => (set instanceof Set ? set.has(id) : Array.isArray(set) && set.includes(id));
const seeded = (C) => mulberry32([...C.id].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) >>> 0);

/** Open water at (x, z): deep, off the rocks, clear of every island and inside the world. */
function openWater(world, x, z, edge) {
  if (Math.abs(x) > WORLD_HALF - edge || Math.abs(z) > WORLD_HALF - edge) return false;
  if (world.heightAt(x, z) > -9 || world.rockHit(x, z, 30)) return false;
  return !world.islands.some((I) => Math.hypot(I.x - x, I.z - z) < (I.bound || I.r) + 140);
}

/** The first spot round P, nearest first, that `ok` takes: a fixed walk of rings, so the same world always gives the same spot. */
function ringSearch(C, P, near, far, ok) {
  const rng = seeded(C), a0 = rng() * TAU;
  for (let d = near; d <= far; d += 150) {
    for (let k = 0; k < 24; k++) {
      const a = a0 + (k * TAU) / 24, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      if (ok(x, z)) return { x: Math.round(x), z: Math.round(z), d };
    }
  }
  return null;
}

/** A sighting's search circle off their port: open water where that sea event turns up, all the way across the circle. */
export function sightingArea(world, C, P = homePort(world, C)) {
  const F = FAVOUR.sighting, r = F.r;
  const at = P && ringSearch(C, P.dock, F.near, F.far, (x, z) => openWater(world, x, z, 900)
    && canHappenAt(C.kind, z) && canHappenAt(C.kind, z - r * 0.7) && canHappenAt(C.kind, z + r * 0.7));
  return at ? { x: at.x, z: at.z, r, dist: at.d } : null;
}

/** A salvage site off their port, in open water. */
export function salvageSite(world, C, P = homePort(world, C)) {
  const F = FAVOUR.salvage;
  const at = P && ringSearch(C, P.dock, F.near, F.far, (x, z) => openWater(world, x, z, 450));
  return at ? { x: at.x, z: at.z, dist: at.d } : null;
}

/** An island you can go ashore on (by its biome; not a port, a reef, the wreck, a landmark or a burning one). */
export const landable = (I) => !I.port && !I.isReef && !I.wreck && !I.landmark && !I.ashen && ASHORE_BIOMES.has(I.biome);

/** A retrieve's island: the nearest landable island of the favour's biome to their port. */
export function retrieveIsland(world, C, P = homePort(world, C)) {
  if (!P) return null;
  let best = null, bd = Infinity;
  for (const I of world.islands) {
    if (!landable(I) || I.biome !== C.biome) continue;
    const d = Math.hypot(I.x - P.dock.x, I.z - P.dock.z);
    if (d < bd) { bd = d; best = I; }
  }
  return best;
}

/** The islands of the far north, northernmost first (north is -z). */
export function farNorth(world) {
  const lim = -WORLD_HALF * FAVOUR.north;
  return world.islands.filter((I) => I.z < lim && !I.port && !I.isReef && !I.wreck && !I.landmark).sort((a, b) => a.z - b.z);
}

/**
 * The island Ingrid wants charted: the northernmost one not on your chart yet. If you have charted
 * them all, the northernmost, and the favour is ready as soon as it is asked (`known`).
 */
export function chartIsland(world, discovered) {
  const all = farNorth(world);
  const I = all.find((J) => !hasIt(discovered, J.id)) || all[0] || null;
  return I ? { I, known: hasIt(discovered, I.id) } : null;
}

/**
 * Where a crew member's favour sends you, in the game's world, as the quest's own fields:
 *   retrieve  { target }          an island's vault, then back to them
 *   sighting  { kind, area }      a sea event seen in the circle, then back to them
 *   salvage   { site }            haul it up, then back to them
 *   chart     { target, known }   sail close enough to chart it, then back to them
 *   deliver   { target }          a parcel to Port Haven, for Grandma
 * plus `from` (their port's id) and `dist`. Null if the world has nowhere for it (the crew check holds it never does).
 */
export function favourPlace(world, C, discovered) {
  const P = homePort(world, C);
  if (!P) return null;
  const from = P.id, far = (x, z) => Math.round(Math.hypot(x - P.dock.x, z - P.dock.z));
  if (C.type === 'retrieve') { const I = retrieveIsland(world, C, P); return I && { from, target: I.id, dist: far(I.x, I.z) }; }
  if (C.type === 'sighting') { const A = sightingArea(world, C, P); return A && { from, kind: C.kind, area: { x: A.x, z: A.z, r: A.r }, dist: A.dist }; }
  if (C.type === 'salvage') { const S = salvageSite(world, C, P); return S && { from, site: { x: S.x, z: S.z }, dist: S.dist }; }
  if (C.type === 'chart') { const c = chartIsland(world, discovered); return c && { from, target: c.I.id, known: c.known, dist: far(c.I.x, c.I.z) }; }
  if (C.type === 'deliver') { const H = world.home; return H?.dock && H !== P ? { from, target: H.id, dist: far(H.dock.x, H.dock.z) } : null; }
  return null;
}

/**
 * Where a favour is handed in: always back to them, at their port; except Pip's parcel, which
 * goes to Port Haven. `q` is the quest, `portId` where you've docked.
 */
export const handIn = (q, portId) => (q.type === 'deliver' ? q.target === portId : q.from === portId);
