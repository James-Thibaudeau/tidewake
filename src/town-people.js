// Who is in a town on foot, and where (Phase 22.4, docs/shipped-plans.md, "People"). Pure: no three.js, no
// DOM, so tools/check.mjs can stand everybody up in Node. What they say is town-text.js; how they move is
// ashore/town-crowd.js; how they are drawn, ashore/town-folk-art.js; the game's side, ashore/town-people-play.js.
//   PEOPLE[port]              a town's people as data: a look for each keeper, and its townsfolk: where they stand
//                             or what they walk (in the town's own measure, `s` along the quay and `d` up the hill,
//                             as town-layout.js's T.at), what they have to say, and who is still out after dark
//   guestsAt(F)               who else is there today, by rule: his crew and the castaways at home, Sable, Grandma
//   placePeople(level, port, guests)   everybody stood on the ground of the level as it is walked: each a
//                             person { id, kind, look, x, y, z, yaw, route?, … } (below)
//   bodiesOf(people)          what of them you can walk into, as colliders (only those who don't step aside)
//   lookOfProfile(profile)    a look from a wardrobe profile (cosmetics.js), for those who have one already
//   peopleCost(n, low)        what they cost to draw, by count, against town-near.js's NEAR_BUDGET
// A keeper stands beside their door, never in it; a walk is found over the paving, clear of the houses, the
// furniture, the water, the places' spots and whoever is standing about.
import { overlaps } from './ashore/collide.js';
import { cyl } from './ashore/shapes.js';
import { surfaceAt } from './ashore/town-level.js';
import { lotPoint } from './town-layout.js';
import { headingOf, latest, wrapAngle } from './util.js';
import { SKIN_TONES, HAIR_COLORS, CLOTH_COLORS, color } from './cosmetics.js';
import { CREW, homePort } from './crew-rules.js';
import { CREW_PROFILES } from './crew-text.js';
import { SABLE_PROFILE } from './rival-text.js';
import { GRANDMA_PROFILE } from './home-text.js';
import { whoAt, ROSTER, FISHER_HOMES } from './castaways.js';
import { campPeople } from './camp-people.js';

/** How much room somebody takes: their radius and height, how far they keep from a place's spot and from each other, and the goat's radius (she is longer than she is wide) and the bull's. */
export const BODY = { r: 0.34, h: 1.6, spot: 1.05, apart: 0.8, goat: 0.6, bull: 1.0 };

/**
 * What a figure is drawn with, in triangles, at most (ashore/town-folk-art.js says so if one goes over): `fine`
 * up close, `plain` further off. `near` of them are fine and inked, the next `mid` plain and inked, the rest plain.
 * `quads`: the soft shadow, the lantern's pool of light and its glow, all in one draw. `most`: how many a town holds.
 */
export const FIGURE = { fine: 1320, plain: 320, quads: 6, most: 19, high: { near: 4, mid: 6 }, low: { near: 2, mid: 0 } };

/** What `n` people cost to draw: { calls, triangles }. */
export function peopleCost(n, low = false) {
  const Q = low ? FIGURE.low : FIGURE.high, fine = Math.min(n, Q.near), mid = Math.min(n - fine, Q.mid);
  return { calls: n ? 3 : 0, triangles: fine * FIGURE.fine * 2 + mid * FIGURE.plain * 2 + (n - fine - mid) * FIGURE.plain + n * FIGURE.quads };
}

// ------------------------------------------------------------------ the towns
// A look: skin, hairCol, coat, legs, hatCol (colours); hair: short | long | bun | curls | tail | none; hat: none |
// brim | cap | straw | scarf | tricorn | montera; dress, apron (a colour), beard, shawl (a colour), neck (a colour), pack;
// size; hold: what is in the right hand (hammer | brush | rope | stick | tape | basket | fish | net | rake | shovel | spyglass | oilcan | knitting | lionDog | cape), `braid` (gold on the shoulders and down the front). `goat`: the rescued goat, `bull`: Brightwater's bull, and nothing else.
// A place: `at: [s, d]` to stand there, facing `face` (sea | hill | a [s, d] to look at); or `perch: [x, z, y]` to stand on
// something that isn't the ground (a wall's top, a deck, a stair), in the feature lot's own space (y from its floor; `fixed`: exactly there; `turn`: facing that
// far round from its front, rad; `body`: what you walk into, as nobody there steps out of your way: [how far before their middle, how wide] each; `still`: they turn only their head to you); or `walk: [[s, d], …]`
// there and back again at `pace` m/s with a rest of `rest` s at each end. `night`: still out after dark, with a lantern.
// `says`: a key of town-text.js's FOLK, or 'talk' for what the harbor is saying (ui/port.js's harborTalk).
// `spots`: where somebody come home stands in this town, by id ({ at, face }), in place of the next of GUEST_SPOTS.
export const PEOPLE = {
  'Port Haven': {
    keepers: {
      shipwright: { skin: '#b97f55', hair: 'short', hairCol: '#3f2416', hat: 'none', coat: '#d8cbb0', legs: '#3d4a5e', apron: '#7a4e2c', beard: true, size: 1.06, hold: 'hammer' },
      paint: { skin: '#f0c9a4', hair: 'bun', hairCol: '#d4642a', hat: 'none', coat: '#3f8f9a', legs: '#5a4636', apron: '#efe6d2', splashes: true, size: 0.97, hold: 'brush' },
      chandler: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#a3372e', coat: '#c98f2e', legs: '#454545', neck: '#a3372e', size: 1.0, hold: 'rope' },
      board: { skin: '#d9a47a', hair: 'short', hairCol: '#e6e2da', hat: 'cap', hatCol: '#24344f', coat: '#2b3f5e', legs: '#4a4640', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#6f4329', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#7a3f78', legs: '#2f2a3a', dress: true, neck: '#e8c25a', size: 1.02, hold: 'tape' },
    },
    folk: [
      { id: 'fish', at: [16, 8.4], face: 'sea', says: 'fish', look: { skin: '#f0c9a4', hair: 'bun', hairCol: '#8a5a2e', hat: 'scarf', hatCol: '#3f6b8c', coat: '#b5483c', legs: '#5a4636', dress: true, apron: '#e9eef0', size: 1.0, hold: 'fish' } },
      { id: 'child', at: [4.5, 4], face: [0, -20], says: 'child', look: { skin: '#c98e64', hair: 'tail', hairCol: '#2a1d16', hat: 'none', coat: '#e0a62a', legs: '#2f5560', size: 0.66 } },
      { id: 'basket', walk: [[9, 6], [0, 15], [0, 40], [9, 49]], pace: 1.05, rest: 6, night: true, says: 'basket', look: { skin: '#8d5a3a', hair: 'bun', hairCol: '#2a1d16', hat: 'none', coat: '#5e7d4a', legs: '#5a4636', dress: true, shawl: '#d0a347', size: 0.98, hold: 'basket' } },
      { id: 'clock', at: [5.4, 45.8], face: [0, 38], night: true, says: 'clock', look: { skin: '#f3d3b8', hair: 'short', hairCol: '#a9adb8', hat: 'brim', hatCol: '#3a3430', coat: '#4a4f63', legs: '#33343f', neck: '#c9a44a', size: 1.04 } },
      { id: 'gossip', at: [25, 8], face: [26.2, 7.2], night: true, says: 'talk', look: { skin: '#d9a47a', hair: 'short', hairCol: '#7a2e1e', hat: 'cap', hatCol: '#5e7d4a', coat: '#6b5444', legs: '#2f3f55', beard: true, size: 1.02 } },
      { id: 'friend', at: [26.2, 7.2], face: [25, 8], look: { skin: '#f0c9a4', hair: 'long', hairCol: '#c99a52', hat: 'none', coat: '#a33f5a', legs: '#454545', dress: true, size: 0.96 } },
      { id: 'nets', at: [38, 4], face: 'sea', look: { skin: '#a86b3f', hair: 'short', hairCol: '#1d1d24', hat: 'straw', hatCol: '#d8c48a', coat: '#7d8a94', legs: '#6f6352', size: 1.0, hold: 'net' } },
      { id: 'watch', walk: [[12, 5.6], [48, 6]], pace: 1.1, rest: 5, night: true, look: { skin: '#c98e64', hair: 'short', hairCol: '#5a3a22', hat: 'cap', hatCol: '#2f4a5e', coat: '#2f5560', legs: '#3d3a46', size: 1.05 } },
      { id: 'porter', walk: [[-6, 7], [0, 14], [0, 35], [-26, 35]], pace: 1.15, rest: 4, look: { skin: '#f0c9a4', hair: 'short', hairCol: '#c99a52', hat: 'none', coat: '#c47a3a', legs: '#5a4636', pack: true, size: 1.04 } },
      { id: 'lane', walk: [[30, 35], [6, 35], [0, 41], [-7, 50]], pace: 0.95, rest: 7, look: { skin: '#7f4a2a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#4f8f86', legs: '#6f6352', dress: true, size: 0.99 } },
      { id: 'square', at: [-9, 54], face: [0, 50], says: 'talk', look: { skin: '#f3d3b8', hair: 'curls', hairCol: '#d8d2c8', hat: 'none', coat: '#8a5a7a', legs: '#454545', dress: true, shawl: '#e0d6c0', size: 0.93, stoop: 0.08, hold: 'stick' } },
      { id: 'hoop', walk: [[7, 57], [-4, 57], [-8, 50]], pace: 1.9, rest: 3, look: { skin: '#d9a47a', hair: 'short', hairCol: '#8a5a2e', hat: 'cap', hatCol: '#b5483c', coat: '#3f6b8c', legs: '#7a6a4a', size: 0.63 } },
    ],
  },
  'Saltmarsh Harbor': {
    keepers: {
      shipwright: { skin: '#8d5a3a', hair: 'curls', hairCol: '#2a1d16', hat: 'none', coat: '#7d8a94', legs: '#3d3a46', apron: '#6f5a48', size: 1.05, hold: 'hammer' },
      paint: { skin: '#f3d3b8', hair: 'long', hairCol: '#7a2e1e', hat: 'none', coat: '#f1ece0', legs: '#5a4636', apron: '#c9d6d2', splashes: true, size: 0.98, hold: 'brush' },
      chandler: { skin: '#d9a47a', hair: 'bun', hairCol: '#8a5a2e', hat: 'none', coat: '#2f7a6e', legs: '#454545', dress: true, apron: '#efe6d2', size: 1.0, hold: 'rope' },
      board: { skin: '#b97f55', hair: 'short', hairCol: '#d8d2c8', hat: 'straw', hatCol: '#cdbb86', coat: '#3a4a5c', legs: '#4a4640', beard: true, size: 0.96, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#f0c9a4', hair: 'short', hairCol: '#2a1d16', hat: 'brim', hatCol: '#d8c48a', coat: '#e6ddc6', legs: '#6f6352', neck: '#2f7a6e', size: 1.01, hold: 'tape' },
    },
    folk: [
      { id: 'panner', at: [-36.5, 8.5], face: [-41, 8], says: 'panner', look: { skin: '#b97f55', hair: 'short', hairCol: '#5a3a22', hat: 'straw', hatCol: '#e2d6ac', coat: '#f1ece0', legs: '#7a6a4a', size: 1.03, hold: 'rake' } },
      { id: 'ringer', at: [-3.5, 44], face: [0, 38], says: 'ringer', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#c99a52', hat: 'none', coat: '#3d6a8a', legs: '#5a4636', neck: '#e8b23a', size: 0.68 } },
      { id: 'fisher', at: [-23, 4], face: 'sea', says: 'fisher', look: { skin: '#c98e64', hair: 'short', hairCol: '#e6e2da', hat: 'cap', hatCol: '#3a3430', coat: '#5a6670', legs: '#4a4640', size: 0.98, stoop: 0.07, hold: 'net' } },
      { id: 'boat', at: [11.6, 2.4], face: [12, -4], says: 'boat', look: { skin: '#6f4329', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#6f8f4a', legs: '#5e6470', apron: '#f4f1ea', splashes: true, size: 1.0, hold: 'brush' } },
      { id: 'gossip', at: [21, 8], face: [22.2, 7.2], night: true, says: 'talk', look: { skin: '#f3d3b8', hair: 'bun', hairCol: '#a9adb8', hat: 'scarf', hatCol: '#2f8f9a', coat: '#8a5a7a', legs: '#454545', dress: true, shawl: '#f1ece0', size: 0.96 } },
      { id: 'friend', at: [22.2, 7.2], face: [21, 8], look: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'brim', hatCol: '#8a7d68', coat: '#b5783c', legs: '#3d3a46', size: 1.04 } },
      { id: 'elder', at: [8, 54], face: [0, 48], night: true, says: 'talk', look: { skin: '#f0c9a4', hair: 'none', hairCol: '#d8d2c8', hat: 'none', coat: '#4a5a6a', legs: '#5a4636', beard: true, neck: '#c9453a', size: 0.94, stoop: 0.08, hold: 'stick' } },
      { id: 'watch', walk: [[-30, 6], [-6, 6.4]], pace: 1.1, rest: 5, night: true, look: { skin: '#d9a47a', hair: 'short', hairCol: '#2a1d16', hat: 'cap', hatCol: '#2f5560', coat: '#2a5a6a', legs: '#3d3a46', size: 1.04 } },
      { id: 'salter', walk: [[-28, 8], [0, 9], [0, 24], [-38, 24]], pace: 1.1, rest: 4, look: { skin: '#a86b3f', hair: 'none', hairCol: '#2a1d16', hat: 'straw', hatCol: '#d8c48a', coat: '#e8ece6', legs: '#6f6352', pack: true, size: 1.05 } },
      { id: 'basket', walk: [[8, 8], [0, 15], [0, 36], [24, 36]], pace: 1.0, rest: 6, night: true, look: { skin: '#c98e64', hair: 'tail', hairCol: '#5a3a22', hat: 'none', coat: '#3d6a8a', legs: '#5a4636', dress: true, apron: '#f4f1ea', size: 0.98, hold: 'basket' } },
      { id: 'lane', walk: [[-26, 48], [-10, 48], [-6, 58], [10, 60]], pace: 0.95, rest: 7, look: { skin: '#f3d3b8', hair: 'long', hairCol: '#c99a52', hat: 'none', coat: '#6f8f4a', legs: '#454545', dress: true, shawl: '#eef0ea', size: 1.0 } },
      { id: 'hoop', walk: [[5, 55], [12, 52], [16, 48]], pace: 1.8, rest: 3, look: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#e8b23a', legs: '#2f5560', size: 0.62 } },
    ],
  },
  'Driftwood Landing': {
    keepers: {
      shipwright: { skin: '#d9a47a', hair: 'tail', hairCol: '#7a2e1e', hat: 'none', coat: '#5f7f86', legs: '#4a443c', apron: '#7d6a50', size: 1.02, hold: 'hammer' },
      paint: { skin: '#6f4329', hair: 'short', hairCol: '#1d1d24', hat: 'scarf', hatCol: '#b8794a', coat: '#9a9286', legs: '#4f6d70', apron: '#d8d0bd', splashes: true, size: 1.03, hold: 'brush' },
      chandler: { skin: '#f0c9a4', hair: 'none', hairCol: '#8a5a2e', hat: 'cap', hatCol: '#4f6d70', coat: '#8a6b4a', legs: '#3d3a46', beard: true, size: 1.05, hold: 'rope' },
      board: { skin: '#c98e64', hair: 'short', hairCol: '#e6e2da', hat: 'brim', hatCol: '#55524d', coat: '#4f5a50', legs: '#5f5b55', beard: true, size: 0.94, stoop: 0.12, hold: 'stick' },
      tailor: { skin: '#f3d3b8', hair: 'curls', hairCol: '#a9adb8', hat: 'none', coat: '#b8794a', legs: '#4a443c', dress: true, apron: '#8f9a92', size: 0.95, hold: 'tape' },
    },
    // (Chips by the hull, where the card says; the goat at the heap of nets, where she shouldn't be)
    spots: { chips: { at: [-11, 6.5], face: [-20, 5] }, goat: { at: [12.9, 3.6], face: [14.5, 2.5] } },
    folk: [
      { id: 'stilts', perch: [2.9, 5.1, 0], face: 'sea', night: true, says: 'stilts', look: { skin: '#8d5a3a', hair: 'long', hairCol: '#2a1d16', hat: 'none', coat: '#a33f5a', legs: '#454545', dress: true, shawl: '#b3ada2', size: 0.98 } },
      { id: 'mender', at: [7, 4], face: 'sea', says: 'mender', look: { skin: '#b97f55', hair: 'short', hairCol: '#5a3a22', hat: 'cap', hatCol: '#8a3a2e', coat: '#7d776c', legs: '#4f6d70', size: 1.01, hold: 'net' } },
      { id: 'comber', at: [24, 7.6], face: 'sea', says: 'comber', look: { skin: '#f0c9a4', hair: 'long', hairCol: '#c99a52', hat: 'straw', hatCol: '#c9b48a', coat: '#4f8f86', legs: '#7a6a4a', size: 0.99, hold: 'stick' } },
      { id: 'gossip', at: [-4, 8.4], face: [0, 4], night: true, says: 'talk', look: { skin: '#a86b3f', hair: 'short', hairCol: '#1d1d24', hat: 'brim', hatCol: '#6b6358', coat: '#5a6a4a', legs: '#4a443c', neck: '#b8794a', size: 1.04 } },
      { id: 'elder', at: [4.5, 47.5], face: 'sea', night: true, says: 'talk', look: { skin: '#f3d3b8', hair: 'bun', hairCol: '#a5a3a8', hat: 'none', coat: '#6b6f86', legs: '#454545', dress: true, shawl: '#c9a06a', size: 0.92, stoop: 0.08, hold: 'stick' } },
      { id: 'child', walk: [[-7, 6], [4, 8], [0, 14], [0, 23]], pace: 1.4, rest: 4, says: 'child', look: { skin: '#d9a47a', hair: 'tail', hairCol: '#7a2e1e', hat: 'none', coat: '#c98f2e', legs: '#4f6d70', size: 0.66, hold: 'stick' } },
      { id: 'watch', walk: [[-9, 4.6], [9, 6.4], [0, 13], [0, 34]], pace: 1.1, rest: 5, night: true, look: { skin: '#8d5a3a', hair: 'short', hairCol: '#2a1d16', hat: 'cap', hatCol: '#3f5a6a', coat: '#3f5a6a', legs: '#3d3a46', beard: true, size: 1.05 } },
      { id: 'basket', walk: [[0, 26], [0, 46], [-9, 47], [-16, 48]], pace: 1.0, rest: 6, look: { skin: '#f0c9a4', hair: 'bun', hairCol: '#8a5a2e', hat: 'scarf', hatCol: '#5f7f86', coat: '#8a7a5e', legs: '#5a4636', dress: true, apron: '#c9c3b6', size: 1.0, hold: 'basket' } },
      { id: 'porter', walk: [[26, 24], [0, 24], [0, 36], [-14, 36]], pace: 1.15, rest: 4, look: { skin: '#c98e64', hair: 'short', hairCol: '#c99a52', hat: 'none', coat: '#7a5a4a', legs: '#4a443c', pack: true, size: 1.06 } },
      { id: 'hoop', walk: [[14, 56], [4, 53], [-6, 48]], pace: 1.8, rest: 3, look: { skin: '#6f4329', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#5f7f86', legs: '#7a6a4a', size: 0.63 } },
    ],
  },
  Lanternfall: {
    keepers: {
      shipwright: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'scarf', hatCol: '#e8a03a', coat: '#f1e6cc', legs: '#4a4f63', apron: '#8a5a38', size: 1.05, hold: 'hammer' },
      paint: { skin: '#d9a47a', hair: 'curls', hairCol: '#2a1d16', hat: 'none', coat: '#e07a8a', legs: '#4a4640', apron: '#f4ecd8', splashes: true, size: 0.98, hold: 'brush' },
      chandler: { skin: '#b97f55', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#2f8f9a', legs: '#454545', dress: true, neck: '#f4d35e', size: 0.99, hold: 'rope' },
      board: { skin: '#c98e64', hair: 'short', hairCol: '#e6e2da', hat: 'straw', hatCol: '#e6d7a4', coat: '#f4efe2', legs: '#3d4a5e', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#6f4329', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#e0533f', legs: '#5a2f3a', dress: true, shawl: '#f2c14e', size: 1.02, hold: 'tape' },
    },
    folk: [
      { id: 'lamplighter', walk: [[3, 6], [30, 6]], pace: 0.95, rest: 6, night: true, says: 'lamplighter', look: { skin: '#a86b3f', hair: 'short', hairCol: '#a9adb8', hat: 'cap', hatCol: '#a8432f', coat: '#3a4f6e', legs: '#33343f', neck: '#f2a03a', size: 1.03, hold: 'stick' } },
      { id: 'mother', at: [4, 56], face: [0, 50], says: 'mother', look: { skin: '#d9a47a', hair: 'bun', hairCol: '#7a6a5e', hat: 'none', coat: '#8a5fa8', legs: '#454545', dress: true, shawl: '#f4e2ea', size: 0.97 } },
      { id: 'choir', perch: [2.45, 9.49, -3.19], face: 'sea', says: 'choir', look: { skin: '#f0c9a4', hair: 'long', hairCol: '#7a3b2a', hat: 'none', coat: '#fbf8f1', legs: '#3d4a5e', dress: true, neck: '#c75a45', size: 0.98 } },
      { id: 'sweets', at: [-12, 5.6], face: 'sea', says: 'sweets', look: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#f2a03a', legs: '#5a4636', dress: true, apron: '#fbf8f1', size: 1.0, hold: 'basket' } },
      { id: 'gossip', at: [24, 8], face: [25.2, 7.2], night: true, says: 'talk', look: { skin: '#c98e64', hair: 'short', hairCol: '#2a1d16', hat: 'straw', hatCol: '#e6d7a4', coat: '#5fa8b8', legs: '#6f6352', size: 1.03 } },
      { id: 'friend', at: [25.2, 7.2], face: [24, 8], look: { skin: '#6f4329', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#f4d35e', legs: '#454545', dress: true, size: 0.97 } },
      { id: 'evening', at: [-5, 50.2], face: [0, 40], night: true, says: 'talk', look: { skin: '#f3d3b8', hair: 'short', hairCol: '#d8d2c8', hat: 'brim', hatCol: '#5a4a3a', coat: '#7a8f6a', legs: '#4a4640', size: 1.0, stoop: 0.06, hold: 'stick' } },
      { id: 'bridesmaid', walk: [[8, 57], [-3, 58], [3, 50]], pace: 1.8, rest: 3, look: { skin: '#d9a47a', hair: 'tail', hairCol: '#3f2416', hat: 'none', coat: '#f7b8c4', legs: '#f4efe2', dress: true, size: 0.64 } },
      { id: 'porter', walk: [[6, 23.7], [42, 23.7]], pace: 1.15, rest: 5, look: { skin: '#7f4a2a', hair: 'short', hairCol: '#1d1d24', hat: 'none', coat: '#cfe0d8', legs: '#7a5a3a', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[-6, 36.2], [-36, 36.2]], pace: 0.95, rest: 7, night: true, look: { skin: '#b97f55', hair: 'bun', hairCol: '#2a1d16', hat: 'none', coat: '#4f8f86', legs: '#454545', dress: true, shawl: '#e8736a', size: 0.99, hold: 'basket' } },
    ],
  },
  Brightwater: {
    keepers: {
      shipwright: { skin: '#a86b3f', hair: 'short', hairCol: '#1d1d24', hat: 'straw', hatCol: '#e0cb8a', coat: '#e6d3a8', legs: '#5a4636', apron: '#7a4e2c', beard: true, size: 1.06, hold: 'hammer' },
      paint: { skin: '#6f4329', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#d98a2a', legs: '#5a2f24', dress: true, apron: '#f4ecd8', splashes: true, size: 0.98, hold: 'brush' },
      chandler: { skin: '#d9a47a', hair: 'short', hairCol: '#5a3a22', hat: 'none', coat: '#a8432f', legs: '#454545', neck: '#f2c14e', beard: true, size: 1.03, hold: 'rope' },
      board: { skin: '#b97f55', hair: 'short', hairCol: '#e6e2da', hat: 'brim', hatCol: '#7a5a3a', coat: '#c9a86a', legs: '#4a4640', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#8d5a3a', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#fbf3e2', legs: '#454545', dress: true, neck: '#c8322f', size: 1.0, hold: 'tape' },
    },
    folk: [
      { id: 'dancer', at: [5, 53], face: [0, 48], night: true, says: 'dancer', look: { skin: '#a86b3f', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#c8322f', legs: '#2f2a3a', dress: true, hem: '#e8413a', neck: '#f2c14e', size: 1.0 } },
      { id: 'fan', at: [-26, 8], face: 'sea', says: 'fan', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#a9adb8', hat: 'straw', hatCol: '#ecd9a0', coat: '#f6efe0', legs: '#b59a6a', size: 1.06 } },
      { id: 'peppers', walk: [[4, 24.6], [40, 23.7]], pace: 1.0, rest: 6, says: 'peppers', look: { skin: '#7f4a2a', hair: 'curls', hairCol: '#1f1a1e', hat: 'scarf', hatCol: '#e8b23a', coat: '#5f8a4a', legs: '#5a4636', dress: true, apron: '#f4ecd8', size: 0.99, hold: 'basket' } },
      { id: 'cart', at: [13.5, 6.4], face: [4, 4], says: 'cart', look: { skin: '#c98e64', hair: 'short', hairCol: '#2a1d16', hat: 'straw', hatCol: '#d8c48a', coat: '#e0a62a', legs: '#7a5a3a', size: 0.7, hold: 'rope' } },
      { id: 'gossip', at: [25, 8], face: [26.2, 7.2], night: true, says: 'talk', look: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#a8432f', coat: '#d9b36a', legs: '#5a4636', size: 1.04 } },
      { id: 'friend', at: [26.2, 7.2], face: [25, 8], look: { skin: '#d9a47a', hair: 'long', hairCol: '#3f2416', hat: 'none', coat: '#e07a4a', legs: '#454545', dress: true, size: 0.96 } },
      // (in the ring, on its sand, day and night)
      { id: 'matador', perch: [-1.55, -1.2, 0], turn: 1.2, body: [[0, 0.32]], night: true, says: 'matador', look: { skin: '#a86b3f', hair: 'short', hairCol: '#4a2f22', hat: 'montera', hatCol: '#2a2228', coat: '#2f5f9a', legs: '#2f5f9a', neck: '#c8322f', braid: true, size: 1.04, hold: 'cape' } },
      { id: 'bull', perch: [1.6, -1.5, 0], turn: -1.45, body: [[0.62, 0.42], [-0.05, 0.5], [-0.62, 0.42]], still: true, night: true, says: 'bull', look: { bull: true, size: 1 } },
      { id: 'porter', walk: [[-4, 7], [0, 14], [0, 35], [-30, 36.2]], pace: 1.1, rest: 5, look: { skin: '#c98e64', hair: 'short', hairCol: '#5a3a22', hat: 'none', coat: '#c47a3a', legs: '#4a4640', pack: true, size: 1.05 } },
      { id: 'watch', walk: [[-6, 5.6], [-30, 5.6]], pace: 1.0, rest: 6, night: true, look: { skin: '#a86b3f', hair: 'short', hairCol: '#3f2416', hat: 'cap', hatCol: '#5a2f24', coat: '#7a3b2a', legs: '#3d3a46', size: 1.04 } },
    ],
  },
  Windrest: {
    keepers: {
      shipwright: { skin: '#d9a47a', hair: 'tail', hairCol: '#5a3a22', hat: 'none', coat: '#3f7fbf', legs: '#efe6d2', apron: '#8a6b45', size: 1.02, hold: 'hammer' },
      paint: { skin: '#a86b3f', hair: 'short', hairCol: '#1d1d24', hat: 'scarf', hatCol: '#2f6fb0', coat: '#fbfaf6', legs: '#3d4a5e', apron: '#dfe9ee', splashes: true, size: 1.03, hold: 'brush' },
      chandler: { skin: '#f0c9a4', hair: 'curls', hairCol: '#c99a52', hat: 'none', coat: '#f4efe2', legs: '#5a4636', dress: true, apron: '#cfe0ec', size: 1.0, hold: 'basket' },
      board: { skin: '#c98e64', hair: 'short', hairCol: '#e6e2da', hat: 'cap', hatCol: '#2a5a9a', coat: '#4a6a8a', legs: '#efe6d2', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#8d5a3a', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#2f6fb0', legs: '#33343f', dress: true, neck: '#fbfaf6', size: 1.01, hold: 'tape' },
    },
    folk: [
      { id: 'miller', at: [-8.5, 72], face: 'sea', says: 'miller', look: { skin: '#f3e2d2', hair: 'short', hairCol: '#efe9dc', hat: 'cap', hatCol: '#f7f3e8', coat: '#f4efe2', legs: '#d8d0be', apron: '#fbfaf6', beard: true, size: 1.07 } },
      { id: 'kite', at: [28, 72], face: 'sea', says: 'kite', look: { skin: '#7f4a2a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#e8b23a', legs: '#2f5560', size: 0.72, hold: 'rope' } },
      { id: 'whitewash', at: [-8, 36.4], face: 'hill', says: 'whitewash', look: { skin: '#b97f55', hair: 'bun', hairCol: '#3f2416', hat: 'scarf', hatCol: '#fbfaf6', coat: '#5f93c4', legs: '#454545', dress: true, apron: '#fbfaf6', splashes: true, size: 0.98, hold: 'brush' } },
      { id: 'chase', walk: [[4, 5.4], [30, 7], [-16, 5.4]], pace: 2.2, rest: 2, says: 'chase', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#8a5a2e', hat: 'none', coat: '#8a6b45', legs: '#4a4f63', neck: '#c8553a', size: 1.02 } },
      { id: 'gossip', at: [24, 8], face: [25.2, 7.2], night: true, says: 'talk', look: { skin: '#a86b3f', hair: 'short', hairCol: '#2a1d16', hat: 'cap', hatCol: '#2f6fb0', coat: '#dfe5e2', legs: '#4a6a8a', beard: true, size: 1.03 } },
      { id: 'friend', at: [25.2, 7.2], face: [24, 8], look: { skin: '#d9a47a', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#6fa8d0', legs: '#454545', dress: true, size: 0.97 } },
      { id: 'square', at: [5, 53], face: [0, 48], night: true, says: 'talk', look: { skin: '#f3d3b8', hair: 'bun', hairCol: '#d8d2c8', hat: 'none', coat: '#3a4f6e', legs: '#33343f', dress: true, shawl: '#e3eef4', size: 0.93, stoop: 0.08, hold: 'stick' } },
      { id: 'sacks', walk: [[-4, 7], [0, 14], [0, 35], [30, 36.2]], pace: 1.05, rest: 5, look: { skin: '#c98e64', hair: 'short', hairCol: '#efe9dc', hat: 'none', coat: '#e6e0d0', legs: '#6f6352', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[6, 23.7], [42, 23.7]], pace: 0.95, rest: 7, night: true, look: { skin: '#6f4329', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#fbfaf6', legs: '#454545', dress: true, shawl: '#3f8fcf', size: 1.0, hold: 'basket' } },
      { id: 'hoop', walk: [[-4, 57], [6, 57], [8, 50]], pace: 1.9, rest: 3, look: { skin: '#d9a47a', hair: 'short', hairCol: '#5a3a22', hat: 'straw', hatCol: '#ecd9a0', coat: '#4f9ac0', legs: '#f4f1ea', size: 0.62 } },
    ],
  },
  Northwatch: {
    keepers: {
      shipwright: { skin: '#e6b892', hair: 'short', hairCol: '#a9adb8', hat: 'cap', hatCol: '#3a4452', coat: '#5a6470', legs: '#3a3a42', apron: '#6b4a32', beard: true, size: 1.07, hold: 'hammer' },
      paint: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#7d858c', legs: '#454545', apron: '#c9c4b8', splashes: true, size: 1.0, hold: 'brush' },
      chandler: { skin: '#f0c9a4', hair: 'bun', hairCol: '#7a2e1e', hat: 'none', coat: '#2f4a5e', legs: '#3a3a42', dress: true, shawl: '#8a9aa8', size: 0.98, hold: 'rope' },
      board: { skin: '#d9a47a', hair: 'short', hairCol: '#e6e2da', hat: 'cap', hatCol: '#6b1f24', coat: '#33404f', legs: '#454039', beard: true, neck: '#a8483e', size: 0.96, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#f3d3b8', hair: 'long', hairCol: '#5a3a22', hat: 'none', coat: '#6a4a6a', legs: '#33343f', dress: true, neck: '#e6ddca', size: 1.0, hold: 'tape' },
    },
    folk: [
      { id: 'soldier', perch: [-4, 3.9, 4.8], face: 'sea', night: true, says: 'soldier', look: { skin: '#c98e64', hair: 'short', hairCol: '#2a1d16', hat: 'tricorn', hatCol: '#24262c', coat: '#a83430', legs: '#e6ddca', neck: '#f2efe6', size: 1.06 } },
      { id: 'lamp', walk: [[10, 6.2], [33, 6.2]], pace: 1.15, rest: 6, night: true, says: 'lamp', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#c99a52', hat: 'cap', hatCol: '#2f4a5e', coat: '#4a5a4a', legs: '#5a4636', neck: '#c9a44a', size: 1.02, hold: 'oilcan' } },
      { id: 'knitting', at: [-8.5, 55], face: [0, 50], says: 'knitting', look: { skin: '#e6b892', hair: 'bun', hairCol: '#d8d2c8', hat: 'none', coat: '#4f6a8a', legs: '#454545', dress: true, shawl: '#e6ddca', size: 0.95, hold: 'knitting' } },
      { id: 'spyglass', at: [23, 4.2], face: 'sea', says: 'spyglass', look: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#c98f2e', legs: '#3d4a5e', neck: '#a8483e', size: 0.68, hold: 'spyglass' } },
      { id: 'gossip', at: [-17, 7], face: [-15.8, 6.3], night: true, says: 'talk', look: { skin: '#d9a47a', hair: 'short', hairCol: '#3f2416', hat: 'brim', hatCol: '#33343f', coat: '#6b5444', legs: '#2f3f55', beard: true, size: 1.04 } },
      { id: 'friend', at: [-15.8, 6.3], face: [-17, 7], look: { skin: '#6f4329', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#7a3a40', legs: '#454545', dress: true, size: 0.97 } },
      { id: 'porter', walk: [[-5, 6], [0, 14], [0, 35], [-20, 36]], pace: 1.15, rest: 4, look: { skin: '#f0c9a4', hair: 'short', hairCol: '#8a5a2e', hat: 'cap', hatCol: '#5a5f69', coat: '#7a6a4a', legs: '#454039', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[24, 36], [2, 36], [0, 42], [7, 49]], pace: 0.95, rest: 7, night: true, look: { skin: '#c98e64', hair: 'bun', hairCol: '#5a3a22', hat: 'scarf', hatCol: '#8a9aa8', coat: '#4a6a5a', legs: '#5a4636', dress: true, size: 0.98, hold: 'basket' } },
      { id: 'square', at: [9, 55], face: [0, 50], says: 'talk', look: { skin: '#f3d3b8', hair: 'short', hairCol: '#e6e2da', hat: 'brim', hatCol: '#3a3430', coat: '#565c66', legs: '#33343f', size: 0.97, stoop: 0.09, hold: 'stick' } },
    ],
  },
  Coralgate: {
    keepers: {
      shipwright: { skin: '#6f4329', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#d8a08e', legs: '#4a5a6a', apron: '#7a4e2c', size: 1.05, hold: 'hammer' },
      paint: { skin: '#f3d3b8', hair: 'short', hairCol: '#d4642a', hat: 'straw', hatCol: '#e6d2a4', coat: '#e8a08e', legs: '#6a5a5a', apron: '#f4ece0', beard: true, splashes: true, size: 1.0, hold: 'brush' },
      chandler: { skin: '#d9a47a', hair: 'tail', hairCol: '#3f2416', hat: 'none', coat: '#3f7f86', legs: '#454545', apron: '#d9c08a', size: 0.99, hold: 'rope' },
      board: { skin: '#b97f55', hair: 'short', hairCol: '#e6e2da', hat: 'straw', hatCol: '#d8c48a', coat: '#5a7a8a', legs: '#6f6352', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#f0c9a4', hair: 'bun', hairCol: '#2a1d16', hat: 'none', coat: '#c8606a', legs: '#4a3a46', dress: true, shawl: '#f4e3d4', size: 0.98, hold: 'tape' },
    },
    folk: [
      { id: 'gatekeeper', at: [4.4, 10.6], face: [0, 9], night: true, says: 'gatekeeper', look: { skin: '#d9a47a', hair: 'short', hairCol: '#8a8a8a', hat: 'tricorn', hatCol: '#7a2e36', coat: '#b8323a', legs: '#f0e6d6', neck: '#f4ece0', beard: true, size: 1.04, hold: 'stick' } },
      { id: 'diver', at: [20, 4.4], face: 'sea', says: 'diver', look: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'none', coat: '#2f5f7a', legs: '#8d5a3a', shawl: '#f4f1ea', size: 1.03 } },
      { id: 'shells', at: [-18, 6], face: [-10, 8], says: 'shells', look: { skin: '#c98e64', hair: 'curls', hairCol: '#5a3a22', hat: 'none', coat: '#f0b8a0', legs: '#5a4636', dress: true, neck: '#7fb0b8', size: 0.72, hold: 'basket' } },
      { id: 'arch', at: [2.4, 4.4], face: [-2, 4.4], night: true, says: 'arch', look: { skin: '#e6b892', hair: 'short', hairCol: '#e6e2da', hat: 'brim', hatCol: '#5a4a42', coat: '#6a6458', legs: '#454039', beard: true, size: 0.96, stoop: 0.1, hold: 'stick' } },
      { id: 'gossip', at: [27, 7.2], face: [28.2, 6.5], night: true, says: 'talk', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#7a2e1e', hat: 'cap', hatCol: '#3f7f86', coat: '#8a6a50', legs: '#2f3f55', size: 1.03 } },
      { id: 'friend', at: [28.2, 6.5], face: [27, 7.2], look: { skin: '#7f4a2a', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#e8c08a', legs: '#454545', dress: true, size: 0.97 } },
      { id: 'porter', walk: [[-1.6, 12], [0, 24], [0, 35], [-20, 36]], pace: 1.15, rest: 4, look: { skin: '#d9a47a', hair: 'short', hairCol: '#c99a52', hat: 'none', coat: '#7a9a8a', legs: '#5a4636', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[22, 36], [2, 36], [0, 42], [7, 49]], pace: 0.95, rest: 7, night: true, look: { skin: '#f3d3b8', hair: 'long', hairCol: '#c99a52', hat: 'straw', hatCol: '#e6d2a4', coat: '#b8606a', legs: '#6f6352', dress: true, size: 0.98, hold: 'basket' } },
      { id: 'square', at: [-8.5, 51], face: [0, 50], says: 'talk', look: { skin: '#6f4329', hair: 'curls', hairCol: '#d8d2c8', hat: 'none', coat: '#d9a24a', legs: '#454545', dress: true, shawl: '#e7b8a8', size: 0.94, stoop: 0.07 } },
    ],
  },
  Frostharbor: {
    keepers: {
      shipwright: { skin: '#f0c9a4', hair: 'tail', hairCol: '#c99a52', hat: 'cap', hatCol: '#7a5a42', coat: '#6a4a34', legs: '#3a3a42', apron: '#4a3a2c', neck: '#8a2f2a', size: 1.08, hold: 'hammer' },
      paint: { skin: '#c98e64', hair: 'short', hairCol: '#5a3a22', hat: 'cap', hatCol: '#a8483e', coat: '#8a2f2a', legs: '#454545', apron: '#e6ddca', splashes: true, beard: true, size: 1.0, hold: 'brush' },
      chandler: { skin: '#f3d3b8', hair: 'long', hairCol: '#7a2e1e', hat: 'scarf', hatCol: '#c48a3a', coat: '#2f5f7a', legs: '#3a3a42', dress: true, shawl: '#d9d2c4', size: 0.97, hold: 'rope' },
      board: { skin: '#d9a47a', hair: 'short', hairCol: '#e6e2da', hat: 'cap', hatCol: '#9a8878', coat: '#4a4a52', legs: '#3a3430', beard: true, shawl: '#7a5a42', size: 0.96, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#4f6a4a', legs: '#33343f', dress: true, shawl: '#e6e0d4', size: 1.0, hold: 'tape' },
    },
    folk: [
      { id: 'seal', at: [13, 5], face: 'sea', night: true, says: 'seal', look: { skin: '#d9a47a', hair: 'short', hairCol: '#3f2416', hat: 'cap', hatCol: '#8d8a86', coat: '#6f6a66', legs: '#4a3d33', beard: true, shawl: '#9a8878', size: 1.08, hold: 'rope' } },
      { id: 'shovel', at: [1, 63.5], face: 'hill', says: 'shovel', look: { skin: '#f0c9a4', hair: 'short', hairCol: '#8a5a2e', hat: 'cap', hatCol: '#2f5f7a', coat: '#a87a2a', legs: '#3d4a5e', neck: '#8a2f2a', size: 1.03, hold: 'shovel' } },
      { id: 'scarves', at: [-4.5, 36], face: [0, 34], says: 'scarves', look: { skin: '#f3d3b8', hair: 'none', hairCol: '#c99a52', hat: 'scarf', hatCol: '#8a2f2a', coat: '#3f6a3a', legs: '#3d4a5e', shawl: '#c48a3a', neck: '#2f5f7a', size: 0.64 } },
      { id: 'skater', walk: [[-48.6, 45], [-41.4, 45]], pace: 1.9, rest: 1.2, says: 'skater', look: { skin: '#6f4329', hair: 'tail', hairCol: '#1f1a1e', hat: 'cap', hatCol: '#e6ddca', coat: '#2f5f7a', legs: '#33343f', neck: '#e8736a', size: 0.94 } },
      { id: 'gossip', at: [23, 7], face: [24.2, 6.3], night: true, says: 'talk', look: { skin: '#e6b892', hair: 'short', hairCol: '#7a2e1e', hat: 'cap', hatCol: '#4a3d33', coat: '#5a4a3c', legs: '#2f3f55', beard: true, shawl: '#e6e0d4', size: 1.05 } },
      { id: 'friend', at: [24.2, 6.3], face: [23, 7], look: { skin: '#c98e64', hair: 'long', hairCol: '#2a1d16', hat: 'scarf', hatCol: '#2f5f7a', coat: '#8a2f2a', legs: '#454545', dress: true, shawl: '#6a5a4a', size: 0.97 } },
      { id: 'porter', walk: [[-7, 6], [0, 15], [0, 34], [-20, 36]], pace: 1.15, rest: 4, look: { skin: '#f0c9a4', hair: 'short', hairCol: '#c99a52', hat: 'cap', hatCol: '#8a2f2a', coat: '#4a5a6a', legs: '#454039', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[22, 36], [2, 36], [0, 42], [7, 49]], pace: 0.95, rest: 7, night: true, look: { skin: '#8d5a3a', hair: 'bun', hairCol: '#1f1a1e', hat: 'scarf', hatCol: '#c48a3a', coat: '#5a4a6a', legs: '#5a4636', dress: true, shawl: '#d9d2c4', size: 0.98, hold: 'basket' } },
      { id: 'square', at: [8.5, 55], face: [0, 50], says: 'talk', look: { skin: '#f3d3b8', hair: 'short', hairCol: '#d8d2c8', hat: 'cap', hatCol: '#6f6a66', coat: '#3f5a4a', legs: '#33343f', beard: true, shawl: '#7a5a42', size: 0.98, stoop: 0.08, hold: 'stick' } },
    ],
  },
  // (the far sea's harbour, 24.6b: Sable stands by the Redwing, on the third pier)
  Rowanmouth: {
    keepers: {
      shipwright: { skin: '#c98e64', hair: 'bun', hairCol: '#1d1d24', hat: 'none', coat: '#35507a', legs: '#3d3a46', apron: '#7a5a3a', size: 1.04, hold: 'hammer' },
      paint: { skin: '#d9a47a', hair: 'short', hairCol: '#1f1a1e', hat: 'scarf', hatCol: '#f4ecd8', coat: '#c9452f', legs: '#4a4640', apron: '#efe6d2', splashes: true, size: 0.99, hold: 'brush' },
      chandler: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#5f7a4a', legs: '#454545', dress: true, apron: '#e6dcc4', size: 1.0, hold: 'rope' },
      board: { skin: '#d9a47a', hair: 'short', hairCol: '#e6e2da', hat: 'straw', hatCol: '#d8c48a', coat: '#5a4a5e', legs: '#4a4640', beard: true, size: 0.94, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#f0c9a4', hair: 'long', hairCol: '#1d1d24', hat: 'none', coat: '#2f3f6e', legs: '#2f2a3a', dress: true, neck: '#d2452f', size: 1.01, hold: 'tape' },
    },
    folk: [
      { id: 'net', at: [10, 3], face: 'sea', says: 'net', look: { skin: '#d9a47a', hair: 'short', hairCol: '#1d1d24', hat: 'none', coat: '#e0a63a', legs: '#35507a', size: 0.66, hold: 'net' } },
      { id: 'gate', at: [-24, 8], face: 'sea', says: 'gate', look: { skin: '#b97f55', hair: 'tail', hairCol: '#2a1d16', hat: 'none', coat: '#f1e6cc', legs: '#5a4636', apron: '#d2452f', splashes: true, size: 1.02, hold: 'brush' } },
      { id: 'berries', at: [-6, 46.5], face: [0, 40], says: 'berries', look: { skin: '#f0c9a4', hair: 'tail', hairCol: '#3f2416', hat: 'none', coat: '#b5483c', legs: '#454545', dress: true, apron: '#f4ecd8', size: 0.82, hold: 'basket' } },
      { id: 'leaves', walk: [[0, 53], [0, 60]], pace: 0.7, rest: 8, says: 'leaves', look: { skin: '#c98e64', hair: 'short', hairCol: '#a9adb8', hat: 'straw', hatCol: '#d8c48a', coat: '#6f7f5a', legs: '#4a4640', size: 0.98, stoop: 0.05, hold: 'rake' } },
      { id: 'gossip', at: [13, 8.4], face: [14.2, 7.6], night: true, says: 'talk', look: { skin: '#8d5a3a', hair: 'bun', hairCol: '#1f1a1e', hat: 'none', coat: '#4f6f9a', legs: '#454545', dress: true, shawl: '#e6dcc4', size: 0.98 } },
      { id: 'friend', at: [14.2, 7.6], face: [13, 8.4], look: { skin: '#f3d3b8', hair: 'short', hairCol: '#5a3a22', hat: 'cap', hatCol: '#35507a', coat: '#c47a3a', legs: '#3d3a46', beard: true, size: 1.04 } },
      { id: 'evening', at: [9, 39.5], face: [2, 42], night: true, says: 'talk', look: { skin: '#b97f55', hair: 'bun', hairCol: '#d8d2c8', hat: 'none', coat: '#7a3f4a', legs: '#454545', dress: true, shawl: '#c9b48a', size: 0.94, stoop: 0.08 } },
      { id: 'watch', walk: [[-15, 5.5], [24, 5.5]], pace: 1.1, rest: 5, night: true, look: { skin: '#d9a47a', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#a8322a', coat: '#2f3f5e', legs: '#33343f', size: 1.05 } },
      { id: 'porter', walk: [[4, 7], [0, 14], [0, 36], [-20, 36.3]], pace: 1.15, rest: 4, look: { skin: '#a86b3f', hair: 'short', hairCol: '#1d1d24', hat: 'none', coat: '#d8cbb0', legs: '#35507a', pack: true, size: 1.05 } },
      { id: 'lane', walk: [[2, 23.6], [28, 23.6]], pace: 0.95, rest: 7, night: true, look: { skin: '#f0c9a4', hair: 'long', hairCol: '#1f1a1e', hat: 'none', coat: '#8a5a7a', legs: '#454545', dress: true, neck: '#e8c25a', size: 0.98, hold: 'basket' } },
      { id: 'hoop', walk: [[-10, 41], [4, 40]], pace: 1.8, rest: 3, look: { skin: '#c98e64', hair: 'curls', hairCol: '#2a1d16', hat: 'none', coat: '#d2452f', legs: '#5a4636', size: 0.63 } },
    ],
  },
  // (the far sea's fishing villages, 24.7: small, so fewer of them. `fixed`: put exactly there, up to the neck in a pool or up on a roof)
  Warmwell: {
    keepers: {
      shipwright: { skin: '#d9a47a', hair: 'short', hairCol: '#a9adb8', hat: 'cap', hatCol: '#4a5f7a', coat: '#6f4a34', legs: '#3d3a46', apron: '#8a6a4a', beard: true, size: 1.06, hold: 'hammer' },
      paint: { skin: '#f0c9a4', hair: 'tail', hairCol: '#1d1d24', hat: 'none', coat: '#3f6f8a', legs: '#4a4640', apron: '#efe6d2', splashes: true, neck: '#d2452f', size: 0.98, hold: 'brush' },
      chandler: { skin: '#c98e64', hair: 'bun', hairCol: '#d8d2c8', hat: 'scarf', hatCol: '#b5483c', coat: '#4f6a5a', legs: '#454545', dress: true, apron: '#e6dcc4', shawl: '#c9b48a', size: 0.97, hold: 'rope' },
      board: { skin: '#f3d3b8', hair: 'short', hairCol: '#f4f1ea', hat: 'cap', hatCol: '#33343f', coat: '#35507a', legs: '#4a4640', beard: true, neck: '#c9b48a', size: 0.95, stoop: 0.11, hold: 'stick' },
      tailor: { skin: '#d9a47a', hair: 'bun', hairCol: '#1d1d24', hat: 'none', coat: '#7a3f4a', legs: '#2f2a3a', dress: true, neck: '#f4ecd8', size: 1.0, hold: 'tape' },
    },
    folk: [
      { id: 'soaking', perch: [-4.7, 1.5, -0.84], fixed: true, face: 'sea', says: 'soaking', look: { skin: '#f0c9a4', hair: 'curls', hairCol: '#c3c8d2', hat: 'none', coat: '#5a7fa8', legs: '#5a7fa8', size: 0.94 } },
      { id: 'thatch', perch: [-2.3, -2.3, 4], fixed: true, face: 'hill', says: 'thatch', look: { skin: '#c98e64', hair: 'short', hairCol: '#3f2416', hat: 'scarf', hatCol: '#d2452f', coat: '#4a5f7a', legs: '#5a4636', neck: '#e6dcc4', size: 1.0, hold: 'shovel' } },
      { id: 'eggs', perch: [2.4, -5.4, 0], face: 'sea', says: 'eggs', look: { skin: '#d9a47a', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#b5483c', coat: '#c98f2e', legs: '#35507a', neck: '#f4ecd8', size: 0.68, hold: 'basket' } },
      { id: 'fisher', at: [-15, 7], face: 'sea', says: 'fisher', look: { skin: '#b97f55', hair: 'short', hairCol: '#1f1a1e', hat: 'cap', hatCol: '#35507a', coat: '#3f5488', legs: '#4a4640', beard: true, size: 1.04, hold: 'net' } },
      { id: 'gossip', at: [6, 9], face: [7.2, 8.2], night: true, says: 'talk', look: { skin: '#f3d3b8', hair: 'short', hairCol: '#7a2e1e', hat: 'cap', hatCol: '#6f4a34', coat: '#5a6670', legs: '#3d3a46', beard: true, shawl: '#c9b48a', size: 1.03 } },
      { id: 'friend', at: [7.2, 8.2], face: [6, 9], look: { skin: '#8d5a3a', hair: 'bun', hairCol: '#1f1a1e', hat: 'scarf', hatCol: '#4f8f86', coat: '#a8483e', legs: '#454545', dress: true, shawl: '#f4ecd8', size: 0.97 } },
      { id: 'square', at: [7, 38], face: [0, 40], says: 'talk', look: { skin: '#d9a47a', hair: 'long', hairCol: '#a9adb8', hat: 'none', coat: '#4f6a5a', legs: '#454545', dress: true, shawl: '#8a4a5a', size: 0.94, stoop: 0.08, hold: 'stick' } },
      { id: 'watch', walk: [[-14, 6], [17, 6.5]], pace: 1.1, rest: 5, night: true, look: { skin: '#c98e64', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#a8322a', coat: '#2f3f5e', legs: '#33343f', neck: '#e6dcc4', size: 1.05 } },
      { id: 'lane', walk: [[-24.5, 33.7], [0, 30.6], [0, 14]], pace: 0.95, rest: 7, night: true, look: { skin: '#f0c9a4', hair: 'long', hairCol: '#3f2416', hat: 'scarf', hatCol: '#f4ecd8', coat: '#35507a', legs: '#454545', dress: true, shawl: '#d9d2c4', size: 0.99, hold: 'basket' } },
      { id: 'hoop', walk: [[8, 36], [-8, 38]], pace: 1.7, rest: 3, look: { skin: '#c98e64', hair: 'tail', hairCol: '#1d1d24', hat: 'none', coat: '#d2452f', legs: '#4a5f7a', neck: '#f4ecd8', size: 0.62 } },
    ],
  },
  Lionhead: {
    keepers: {
      shipwright: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'scarf', hatCol: '#f4ecd8', coat: '#f1e6cc', legs: '#35507a', apron: '#8a6a4a', size: 1.05, hold: 'hammer' },
      paint: { skin: '#c98e64', hair: 'curls', hairCol: '#1f1a1e', hat: 'none', coat: '#f4ecd8', legs: '#7a6a4a', apron: '#d2552f', splashes: true, size: 0.99, hold: 'brush' },
      chandler: { skin: '#b97f55', hair: 'bun', hairCol: '#1d1d24', hat: 'none', coat: '#2f8f86', legs: '#454545', dress: true, apron: '#f4ecd8', size: 1.0, hold: 'rope' },
      board: { skin: '#a86b3f', hair: 'none', hairCol: '#e6e2da', hat: 'straw', hatCol: '#e2d6ac', coat: '#e8dcc0', legs: '#5a6670', beard: true, size: 0.95, stoop: 0.1, hold: 'stick' },
      tailor: { skin: '#d9a47a', hair: 'long', hairCol: '#1d1d24', hat: 'straw', hatCol: '#d8c48a', coat: '#e0752f', legs: '#5a4636', dress: true, neck: '#f4ecd8', size: 1.0, hold: 'tape' },
    },
    folk: [
      { id: 'keeper', at: [24, 6.5], face: [30, 9], night: true, says: 'keeper', look: { skin: '#b97f55', hair: 'short', hairCol: '#d8d2c8', hat: 'none', coat: '#a8322a', legs: '#4a4640', neck: '#f4ecd8', size: 0.98, stoop: 0.09, hold: 'oilcan' } },
      { id: 'roofer', at: [19, 23.6], face: 'sea', says: 'roofer', look: { skin: '#8d5a3a', hair: 'curls', hairCol: '#1f1a1e', hat: 'scarf', hatCol: '#e0a63a', coat: '#4f8fa6', legs: '#5a4636', size: 1.04, hold: 'lionDog' } },
      { id: 'reef', at: [4.5, 5], face: [0, 14], says: 'reef', look: { skin: '#a86b3f', hair: 'tail', hairCol: '#1d1d24', hat: 'none', coat: '#2f8f9a', legs: '#a86b3f', size: 0.7 } },
      { id: 'drying', at: [-20, 7], face: [-27, 6.4], says: 'drying', look: { skin: '#d9a47a', hair: 'short', hairCol: '#3f2416', hat: 'straw', hatCol: '#e2d6ac', coat: '#f1e6cc', legs: '#6f7f5a', apron: '#7d9aa6', size: 1.0, hold: 'fish' } },
      { id: 'gossip', at: [-6, 7.6], face: [-7.2, 6.8], night: true, says: 'talk', look: { skin: '#c98e64', hair: 'bun', hairCol: '#a9adb8', hat: 'none', coat: '#c4553f', legs: '#454545', dress: true, shawl: '#f4ecd8', size: 0.95 } },
      { id: 'friend', at: [-7.2, 6.8], face: [-6, 7.6], look: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'straw', hatCol: '#d8c48a', coat: '#3f7f8a', legs: '#7a6a4a', beard: true, size: 1.04 } },
      { id: 'square', at: [7, 37], face: [0, 41], says: 'talk', look: { skin: '#d9a47a', hair: 'short', hairCol: '#e6e2da', hat: 'none', coat: '#6f8f5a', legs: '#5a4636', beard: true, size: 0.97, stoop: 0.07, hold: 'stick' } },
      { id: 'watch', walk: [[-16, 5], [21, 5.4]], pace: 1.1, rest: 5, night: true, look: { skin: '#b97f55', hair: 'short', hairCol: '#1d1d24', hat: 'cap', hatCol: '#a8322a', coat: '#35507a', legs: '#33343f', size: 1.05 } },
      { id: 'lane', walk: [[-27, 20.2], [0, 22], [0, 38]], pace: 0.95, rest: 7, night: true, look: { skin: '#a86b3f', hair: 'long', hairCol: '#1f1a1e', hat: 'straw', hatCol: '#e2d6ac', coat: '#e0a63a', legs: '#454545', dress: true, size: 0.98, hold: 'basket' } },
      { id: 'hoop', walk: [[-8, 38], [8, 42]], pace: 1.8, rest: 3, look: { skin: '#c98e64', hair: 'short', hairCol: '#1d1d24', hat: 'none', coat: '#f4ecd8', legs: '#d2552f', size: 0.63 } },
    ],
  },
};

// ------------------------------------------------------------------ looks from the wardrobe
const HAIR_AS = { buns: 'bun', bun: 'bun', bob: 'long', long: 'long', ponytail: 'tail', braids: 'long', curly: 'curls', buzz: 'short', spiky: 'short', short: 'short' };
const HAT_AS = { none: 'none', straw: 'straw', pith: 'straw', grandPith: 'straw', tricorn: 'tricorn', rivalTricorn: 'tricorn', bandana: 'scarf', captain: 'cap', fisher: 'cap', lookout: 'cap', bobble: 'cap', pencil: 'none' };

/** A figure's look from a wardrobe profile (Grandma's, Sable's, his crew's, a castaway's). */
export function lookOfProfile(P, more = {}) {
  const cloth = (S) => color(CLOTH_COLORS, S?.color).base, has = (S) => S && S.style !== 'none';
  return {
    skin: color(SKIN_TONES, P.skin).base, hair: HAIR_AS[P.hair?.style] || 'short', hairCol: color(HAIR_COLORS, P.hair?.color).base,
    hat: HAT_AS[P.hat?.style] || (has(P.hat) ? 'cap' : 'none'), hatCol: cloth(P.hat), coat: cloth(P.top), legs: cloth(P.bottom),
    dress: P.bottom?.style === 'skirt', hem: P.bottom?.style === 'skirt' ? cloth(P.bottom) : null,
    apron: P.extra?.style === 'apron' ? cloth(P.extra) : null, pack: P.extra?.style === 'backpack',
    shawl: P.neck?.style === 'shawl' ? cloth(P.neck) : null, neck: has(P.neck) && P.neck.style !== 'shawl' ? cloth(P.neck) : null, size: 1, ...more,
  };
}

PEOPLE['New Saltmarsh'] = campPeople(PEOPLE['Saltmarsh Harbor']);

// ------------------------------------------------------------------ who else is there
/** Everybody who may one day be home at `port`, for the gallery: { crew, castaways }, as guestsAt takes them. */
export const livesAt = (port) => ({ crew: CREW.filter((C) => C.port === port), castaways: castawaysHome(port, { next: ROSTER.length + FISHER_HOMES.length }) });

/** Which castaways live at `port` now: those you have carried home (castaways.js's record), each kind once. */
export function castawaysHome(port, rescue) {
  const out = [], n = rescue?.next || 0;
  for (let k = 0; k < n; k++) {
    if (rescue.aboard && k === n - 1) continue;   // (still aboard: they are on your deck, not at home)
    const W = whoAt(k);
    if (W.home === port && !out.some((X) => X.id === W.id)) out.push(W);
  }
  return out;
}

/** His crew who live at port island I once Grandma has dealt their cards (crew-rules.js). */
export const crewHome = (world, I, crew) => CREW.filter((M) => crew?.[M.id] && homePort(world, M) === I);

/**
 * Who else is in the town today: F = { crew: [CREW entries], castaways: [roster entries], sable, grandma, scarf }
 * (`scarf`: Grandma has given her shawl away). Each { id, kind, look, wave?, says? }; placePeople finds them a spot.
 */
export function guestsAt(F = {}) {
  const out = [];
  if (F.grandma) out.push({ id: 'grandma', kind: 'grandma', look: lookOfProfile(GRANDMA_PROFILE, { size: 0.93, stoop: 0.06, ...(F.scarf ? { shawl: null, neck: color(CLOTH_COLORS, 'plum').base } : {}) }) });
  if (F.sable) out.push({ id: 'sable', kind: 'sable', look: lookOfProfile(SABLE_PROFILE) });
  for (const M of F.crew || []) out.push({ id: M.id, kind: 'crew', look: lookOfProfile(CREW_PROFILES[M.id]) });
  for (const W of F.castaways || []) {
    if (W.goat) { out.push({ id: W.id, kind: 'castaway', look: { goat: true, size: 1 } }); continue; }
    out.push({ id: W.id, kind: 'castaway', wave: true, look: lookOfProfile(W.letter ? SISTER : W.profile) });
    if (W.partner) out.push({ id: `${W.id}2`, kind: 'castaway', with: W.id, wave: true, look: lookOfProfile(W.partner) });
  }
  return out;
}
// the hermit stays on his sandbar: it is his sister who lives at Coralgate (castaway-text.js)
const SISTER = { ...ROSTER.find((W) => W.letter).profile, hair: { style: 'buns', color: 'platinum' }, bottom: { style: 'skirt', color: 'coral' }, top: { style: 'jumper', color: 'cream' }, extra: { style: 'none' } };

// ------------------------------------------------------------------ room to stand
const _p = { x: 0, y: 0, z: 0 };

/** Is there room for somebody at (x, z) of level L, on its ground: clear of everything, dry, and not at an edge? `r`: how much room. */
export function roomAt(L, x, z, r = BODY.r) {
  const y = L.groundAt(x, z);
  if (!Number.isFinite(y) || y < 1.2) return false;
  // (a little off the ground, so a slope or a kerb beside your feet isn't something you'd walk into)
  _p.x = x; _p.y = y + 0.3; _p.z = z;
  if (overlaps(L, _p, r, BODY.h - 0.3)) return false;
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(L.groundAt(x + u * (r + 0.1), z + v * (r + 0.1)) - y) > 0.42) return false;
  return true;
}

/** The nearest spot to (x, z) with room, that `ok(x, z)` allows, within `reach`; or null. `room`: how much of it. */
export function roomNear(L, x, z, ok = () => true, reach = 4, room = BODY.r) {
  for (let r = 0; r <= reach; r += 0.25) for (let k = 0, n = r ? Math.ceil(r * 12) : 1; k < n; k++) {
    const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (ok(px, pz) && roomAt(L, px, pz, room)) return { x: px, z: pz };
  }
  return null;
}

/** Where the keeper of place P stands: beside the door with their back to the wall, out of the way of whoever comes to it. */
export function keeperSpot(L, P) {
  const f = [Math.sin(P.yaw), Math.cos(P.yaw)], r = [f[1], -f[0]];   // (toward the door, and along the wall)
  let best = null;
  for (let u = -2.6; u <= 2.61; u += 0.1) for (let v = -0.4; v <= 1.6; v += 0.1) {
    if (Math.abs(u) < 0.95 || Math.hypot(u, v) < BODY.spot + 0.05) continue;
    const x = P.x + r[0] * u + f[0] * v, z = P.z + r[1] * u + f[1] * v, cost = Math.abs(Math.abs(u) - 1.2) + Math.abs(v - 0.5) * 0.5;
    if ((best && cost >= best.cost) || Math.abs(L.groundAt(x, z) - P.y) > 0.6 || !roomAt(L, x, z)) continue;
    best = { x, z, cost };
  }
  if (!best) return null;
  // (turned to the street, a little toward whoever stands at the door)
  const out = P.yaw + Math.PI, to = headingOf(P.x - best.x, P.z - best.z);
  return { x: best.x, y: L.groundAt(best.x, best.z), z: best.z, yaw: wrapAngle(out + wrapAngle(to - out) * 0.45) };
}

// ------------------------------------------------------------------ walks
const GRID = 0.5;

/** Paving people walk on: any but a stair (its treads stand over the ground they go by: whoever is on it has a `perch`). */
const walked = (L, x, z) => { const kind = L.paveAt(x, z); return !!kind && kind !== 'stair'; };

/** A leg from a to b with room all the way along it, that `ok` allows? */
function legClear(L, a, b, ok, r) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2);
  for (let i = 0; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
    if (!ok(x, z) || !roomAt(L, x, z, r)) return false;
  }
  return true;
}

/**
 * The way on foot from A to B over level L's paving, as points: the shortest over a grid with room round every
 * cell, pulled straight where a straight leg has room. `ok(x, z)`: where they may go at all. Null if there is none.
 */
export function wayBetween(L, A, B, ok) {
  const pad = 14, snap = (v) => Math.floor(v / GRID) * GRID, x0 = snap(Math.min(A.x, B.x) - pad), z0 = snap(Math.min(A.z, B.z) - pad);   // (one grid for every leg)
  const nx = Math.ceil((Math.max(A.x, B.x) + pad - x0) / GRID) + 1, nz = Math.ceil((Math.max(A.z, B.z) + pad - z0) / GRID) + 1;
  const at = (i) => ({ x: x0 + (i % nx) * GRID, z: z0 + Math.floor(i / nx) * GRID });
  const free = new Int8Array(nx * nz), room = (i) => { if (!free[i]) { const p = at(i); free[i] = walked(L, p.x, p.z) && ok(p.x, p.z) && roomAt(L, p.x, p.z, 0.45) ? 1 : -1; } return free[i] > 0; };
  const cell = (P) => {
    let best = -1, bd = 2;
    const ci = Math.round((P.x - x0) / GRID), cj = Math.round((P.z - z0) / GRID);
    for (let j = Math.max(0, cj - 4); j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++) { const k = j * nx + i, p = at(k), d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd && room(k)) { bd = d; best = k; } }
    return best;
  };
  const start = cell(A), goal = cell(B);
  if (start < 0 || goal < 0) return null;
  const G = at(goal), cost = new Float32Array(nx * nz).fill(Infinity), from = new Int32Array(nx * nz).fill(-1), heap = [[0, start]];
  const push = (n) => { let i = heap.push(n) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const j = (i - 1) >> 1; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } }
    return top;
  };
  cost[start] = 0;
  while (heap.length) {
    const [, k] = pop();
    if (k === goal) break;
    const i = k % nx, j = Math.floor(k / nx), p = at(k), y = L.groundAt(p.x, p.z);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= nx || j + dj >= nz) continue;
      const n = k + dj * nx + di;
      if (!room(n) || (di && dj && !(room(k + di) && room(k + dj * nx)))) continue;
      const q = at(n), len = GRID * Math.hypot(di, dj), c = cost[k] + len;
      if (c >= cost[n] || Math.abs(L.groundAt(q.x, q.z) - y) > 0.6 * len + 0.12) continue;
      cost[n] = c; from[n] = k;
      push([c + Math.hypot(q.x - G.x, q.z - G.z), n]);
    }
  }
  if (cost[goal] === Infinity) return null;
  const cells = [];
  for (let k = goal; k >= 0; k = from[k]) cells.unshift(at(k));
  const paved = (x, z) => walked(L, x, z) && ok(x, z), out = [cells[0]];
  for (let i = 0; i < cells.length - 1;) {
    let j = cells.length - 1;
    while (j > i + 1 && !legClear(L, cells[i], cells[j], paved, 0.42)) j--;
    out.push(cells[j]);
    i = j;
  }
  return out;
}

// ------------------------------------------------------------------ everybody, stood up
/**
 * Everybody in `port`'s town on level L (the level as it is walked: walkNear's), `guests` (guestsAt's) among
 * them. Each person:
 *   id, kind ('keeper' | 'folk' | 'grandma' | 'sable' | 'crew' | 'castaway'), look, night, says, wave
 *   x, y, z, yaw     where they stand (a walk's first point), on the ground as it is drawn
 *   place            the place they keep (a keeper's, Grandma's)
 *   route, pace, rest   a walk: its points in order, there and back
 *   window           (Grandma) where she is after dark: at her lit window, over its sill
 *   sit              how high what they sit on is over the ground (a camp's logs); eve: where they are after dark, { x, y, z, yaw, sit }
 * Whoever has no room to stand or walk is left out, and named in `errors`.
 */
export function placePeople(L, port, guests = []) {
  const D = PEOPLE[port], T = L.town, people = [], errors = [];
  if (!D) return { people, errors };
  const at = ([s, d]) => { const P = T.at(s, d); return { x: P.x, z: P.z }; };
  // (nobody at a place's own spot, at the foot of the way up, where you step ashore or beside whoever is there already)
  const keepOff = [...L.places, L.way?.foot, L.spawn].filter(Boolean);
  const clear = (x, z) => keepOff.every((P) => Math.hypot(P.x - x, P.z - z) > BODY.spot + 0.25) && people.every((Q) => [Q, Q.eve].every((K) => !K || Math.hypot(K.x - x, K.z - z) > BODY.apart + 0.1));
  const add = (P) => { people.push({ night: true, ...P }); };
  const face = (F, p) => {
    if (F === 'hill' || F === 'sea' || !F) { const a = at([0, 0]), b = at([0, 10]), k = F === 'hill' ? 1 : -1; return headingOf((b.x - a.x) * k, (b.z - a.z) * k); }
    const q = at(F);
    return headingOf(q.x - p.x, q.z - p.z);
  };
  for (const P of L.places) {
    if (!D.keepers[P.id]) continue;
    const S = keeperSpot(L, P);
    if (S) add({ id: P.id, kind: 'keeper', place: P.id, look: D.keepers[P.id], ...S });
    else errors.push(`${port}: no room for a keeper at the ${P.id}`);
  }
  for (const G of guests) {
    if (G.kind === 'grandma') {
      const P = L.places.find((Q) => Q.id === 'grandma'), C = P?.lot;
      if (!C) { errors.push(`${port}: no porch for Grandma`); continue; }
      // (on her step beside the door by day; after dark behind the front window that is always lit: town-styles.js's cottage)
      const side = C.mirror ? -1 : 1, [x, z] = lotPoint(C, side * PORCH.x, C.hd + PORCH.z), [wx, wz] = lotPoint(C, side * PORCH.window, C.hd - 0.1);
      add({ ...G, place: 'grandma', x, z, y: surfaceAt(L, x, z, C.floor + 0.3), yaw: C.yaw, window: { x: wx, z: wz, y: C.floor + 0.1, yaw: C.yaw } });
    } else if (G.kind === 'sable' && L.sable) {
      add({ ...G, ...L.sable, y: surfaceAt(L, L.sable.x, L.sable.z, L.spawn.y + 0.3) });   // (by the Redwing, at a pier of her own: town-level.js)
    } else if (G.kind === 'sable') {
      // on the pier, on the side the Redwing lies (rival.js mooring), a few steps toward the town from your ship
      const A = L.aboard, S = L.spawn, up = [Math.sin(S.yaw), Math.cos(S.yaw)], across = Math.hypot(A.x - S.x, A.z - S.z) || 1, over = [(S.x - A.x) / across, (S.z - A.z) / across];
      const mid = { x: S.x + over[0] * 0.9, z: S.z + over[1] * 0.9 }, x = mid.x + over[0] * 1.35 + up[0] * 5, z = mid.z + over[1] * 1.35 + up[1] * 5;
      add({ ...G, x, z, y: surfaceAt(L, x, z, S.y + 0.3), yaw: headingOf(-over[0] - up[0] * 0.5, -over[1] - up[1] * 0.5) });
    } else {
      const pal = G.with && people.find((Q) => Q.id === G.with), own = D.spots?.[G.id], want = pal || at(own ? own.at : GUEST_SPOTS[people.filter((Q) => Q.kind === 'crew' || Q.kind === 'castaway').length % GUEST_SPOTS.length]);
      const S = roomNear(L, want.x, want.z, clear, pal ? 2 : 6, G.look.goat ? BODY.goat : BODY.r);
      if (S) add({ ...G, ...S, y: L.groundAt(S.x, S.z), yaw: face(own?.face || 'sea', S) });
      else errors.push(`${port}: no room for ${G.id}`);
    }
  }
  // (with a street full of guests, the last of the townsfolk stay in: no more than may be drawn)
  const full = () => people.length >= FIGURE.most;
  for (const F of D.folk.filter((X) => X.perch)) {
    if (full()) break;
    const [lx, lz, ly] = F.perch, [x, z] = lotPoint(T.feature, lx, lz);
    add({ night: false, ...F, kind: 'folk', x, z, y: F.fixed ? T.feature.floor + ly : surfaceAt(L, x, z, T.feature.floor + ly + 0.6), yaw: F.turn != null ? wrapAngle(T.feature.yaw + F.turn) : face(F.face, { x, z }) });
  }
  // (where somebody is by day, or after dark: on a log by a fire, or the nearest to a spot with room; and at which look: camp-people.js)
  const spot = (F, W) => {
    if (W.seat) { const S = L.seats?.[W.seat[0]]?.[W.seat[1]]; if (!S) errors.push(`${port}: no log for the ${F.id} to sit on`); return S && { ...S }; }
    const want = at(W.at), S = roomNear(L, want.x, want.z, clear, 3);
    if (!S) errors.push(`${port}: no room for the ${F.id} at (${want.x.toFixed(1)}, ${want.z.toFixed(1)})`);
    return S && { ...S, y: L.groundAt(S.x, S.z), yaw: face(W.face, S) };
  };
  for (const F0 of D.folk.filter((X) => X.at || X.looks || X.seat)) {
    if (full()) break;
    const F = { ...F0, ...latest(F0.looks, T.stage) }, S = spot(F, F), eve = S && F.eve ? spot(F, F.eve) : null;
    if (S) add({ night: false, ...F, kind: 'folk', ...S, eve });
  }
  for (const F of D.folk.filter((X) => X.walk)) {
    if (full()) break;
    const route = [];
    for (let i = 1; i < F.walk.length; i++) {
      const way = wayBetween(L, route[route.length - 1] || at(F.walk[0]), at(F.walk[i]), clear);
      if (!way) { errors.push(`${port}: no way for the ${F.id} from ${F.walk[i - 1]} to ${F.walk[i]}`); route.length = 0; break; }
      route.push(...(route.length ? way.slice(1) : way));
    }
    if (route.length < 2) continue;
    const a = route[0], b = route[1];
    add({ night: false, ...F, kind: 'folk', route, x: a.x, z: a.z, y: L.groundAt(a.x, a.z), yaw: headingOf(b.x - a.x, b.z - a.z) });
  }
  return { people, errors };
}
/**
 * What you walk into of those who don't step out of your way (their `body`: the matador and his bull; and whoever sits by a
 * fire now, `people` being town-crowd.js's list), as colliders for level.movers. Kept well over their heads as well: nobody is to be stood on.
 */
export const bodiesOf = (people) => people.flatMap((P) => [...(P.body || []).map(([on, r]) => cyl(P.x + Math.sin(P.yaw) * on, P.z + Math.cos(P.yaw) * on, r, P.y - 0.1, P.y + 8, 'body')),
  ...(P.now?.sit && P.now.out ? [cyl(P.now.x, P.now.z, 0.3, P.now.y, P.now.y + 8, 'body')] : [])]);

/** Grandma's step beside the door, and her window, along her cottage's front (town-styles.js's cottage). */
const PORCH = { x: 0.42, z: 0.32, window: 1.45 };
/** Where whoever has come home stands, in turn: along the quay and by the square ([s, d]). */
export const GUEST_SPOTS = [[10, 7.5], [-5, 6], [20, 7.5], [5, 52], [30, 7.5], [-6, 50]];

/**
 * Hold a town's people to the level: everybody on the ground as it is drawn, with room; every walk with room all
 * along it, on paving, dry; nobody in a place's spot. Returns the errors.
 */
export function validatePeople(L, port, people) {
  const errors = [], bad = (P, what) => errors.push(`${port}: the ${P.id} ${what}`);
  for (const P of people) {
    for (const Q of L.places) for (const S of [P, P.eve]) if (S && Q.id !== 'grandma' && Math.hypot(Q.x - S.x, Q.z - S.z) < BODY.spot) bad(P, `stands where you stand at the ${Q.id}`);
    for (const Q of people) if (Q !== P && !P.route && !Q.route && Math.hypot(Q.x - P.x, Q.z - P.z) < BODY.apart) bad(P, `stands in the ${Q.id}`);
    if (P.kind === 'grandma' || P.kind === 'sable') continue;   // (on her step, and on the pier: neither is the ground)
    if (P.fixed) continue;   // (in a pool or up on a roof, where nobody walks: tools/checks/townfolk.mjs looks at what is drawn there)
    if (P.perch) {
      if (Math.abs(P.y - L.town.feature.floor - P.perch[2]) > 0.6) bad(P, `has nothing to stand on at (${P.x.toFixed(1)}, ${P.z.toFixed(1)})`);
      if (overlaps(L, { x: P.x, y: P.y + 0.3, z: P.z }, P.look.bull ? BODY.bull : BODY.r, BODY.h - 0.3)) bad(P, `has no room at (${P.x.toFixed(1)}, ${P.z.toFixed(1)})`);
      continue;
    }
    for (const S of [P, P.eve]) if (S) {
      if (Math.abs(S.y - L.groundAt(S.x, S.z)) > 0.01) bad(P, 'is off the ground');
      const what = `(${S.x.toFixed(1)}, ${S.z.toFixed(1)})${S === P ? '' : ' after dark'}`;
      if (S.sit) { if (!L.seats?.flat().some((K) => Math.hypot(K.x - S.x, K.z - S.z) < 0.01 && Math.abs(K.sit - S.sit) < 0.01) || S.sit < 0.15 || S.sit > 0.6) bad(P, `has nothing to sit on at ${what}`); }
      else if (!roomAt(L, S.x, S.z)) bad(P, `has no room at ${what}`);
      if (S !== P) for (const Q of people) if (Q !== P && !Q.route && Math.hypot((Q.eve || Q).x - S.x, (Q.eve || Q).z - S.z) < BODY.apart) bad(P, `is in the ${Q.id} after dark`);
    }
    for (let i = 1; i < (P.route?.length || 0); i++) if (!legClear(L, P.route[i - 1], P.route[i], (x, z) => walked(L, x, z), BODY.r)) bad(P, `walks into something between (${P.route[i - 1].x.toFixed(1)}, ${P.route[i - 1].z.toFixed(1)}) and (${P.route[i].x.toFixed(1)}, ${P.route[i].z.toFixed(1)})`);
  }
  return errors;
}
