// Port Haven's slipway and grandfather's ship on it (Phase 10.3), as seen from
// the sea, and the rock where she lay once she is raised. Her lines are the
// wreck's (ashore/wreck.js): the same round hull, bow cone and deckhouse aft,
// made whole a stage at a time, so you watch her grow every time you sail in:
//   0  the ways, empty: two rails on trestles from the top of the beach into the water
//   1  off the rock: still broken in two and listing on her blocks, the stern section
//      set down behind the bow, bare ribs at the break, her old mast stump, the
//      salvage barrels beside her and scaffolding along her side
//   2  her hull mended: new oak pale over her broken back, the stern joined on, a blank
//      nameboard on her transom; still listing, with no keel
//   3  a new keel under her, and she sits upright between her shores
//   4  masts and yards, a bowsprit, and her old figurehead back on the bow
//   5  sails furled on the yards, shrouds and stays, a red pennant and her flag
//   6  his cabin put back, the scaffolding gone, and his lamp lit at the stern after dusk
//   7  launched (launch.js): the ways are empty again, and she is a ship you sail (boat/his-ship.js)
// Where it all stands is restore-rules.js (slipwayFrame); which stage is the islands'
// `env.restore` (restore.js seaEnv). The ship is rebuilt only when the stage changes.
//
// buildWreckSite draws what is left on the rock once she is raised: a buoy where she lay,
// and a plaque on the rock her bow was jammed on.
import * as THREE from 'three';
import { part as plainPart, merge, propMaterial, thinOutline } from './props.js';
import { made, making } from './made.js';
import { SHIP, HULL_Y, WAYS, LAUNCH_RULES, slipwayFrame } from './restore-rules.js';
import { smoothstep } from './util.js';

const part = making(plainPart);
const C = {
  dark: made('planed', '#3b2614'), inner: made('wood', '#553620'), wood: made('planed', '#6a4527'), deck: made('wood', '#9a7046'), deck2: made('wood', '#8a6238'),
  oak: made('planed', '#c4945c'), oak2: made('wood', '#c9a46e'), oak3: made('wood', '#bb9560'), keel: made('planed', '#cfa36a'), rib: made('spar', '#7a5333'),
  mast: made('spar', '#3b2614'), stay: made('rope', '#3b2614'), snapped: made('wood', '#d9c7a0'), sail: made('sailcloth', '#efe3c4'), red: '#c8322b', white: '#e3d6b4',
  brass: made('brass', '#c9a44a'), gold: made('brass', '#d9a93a'), house: made('planed', '#8a623c'), trim: made('planed', '#e3d6b4'),
  way: made('wood', '#7a5333'), way2: made('wood', '#5a3b22'), barrel: made('wood', '#8a5a32'), band: made('iron', '#4a3423'), pole: made('spar', '#9a7a50'),
  plank: made('wood', '#a8834f'), block: made('wood', '#6e4a2a'),
};
const R = SHIP.r, R_IN = SHIP.r - 0.18, HALF = SHIP.half;
const DECK = SHIP.deck, DW = Math.sqrt(R * R - (HULL_Y - DECK) ** 2) - 0.12;   // the deck, and its half-width
const BRK = { fore: -2.9, aft: -4.1 };                                         // where she broke (as the wreck)
const STERN_AT = { x: 0.6, y: -0.15, z: -1.3, yaw: 0.07 };                     // the stern section, set down behind the bow
const LIST = 0.16;                                                             // how far she lists to starboard (towards the harbor) before her new keel
const MASTS = [{ z: 1.5, h: 14, yards: [10.5, 6.8], w: [8.4, 7.0] }, { z: 8.0, h: 11.4, yards: [8.4, 5.6], w: [6.4, 5.4] }];
const LAMP = { x: 0, y: HULL_Y + 3.0, z: -HALF - 0.35 };                       // his lamp, on a bracket over the stern
const BED = -WAYS.cradle - 0.36;                                               // the top of the sleepers under the rails
const BED_W = 5.3;                                                             // their half-length: shores and barrels stand on them

/** Swap each triangle's winding (and normals) so a surface shows from the inside (as ashore/wreck.js). */
function flipped(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) {
    for (const a of [p, n]) for (let c = 0; c < 3; c++) { const t = a[i + 3 + c]; a[i + 3 + c] = a[i + 6 + c]; a[i + 6 + c] = t; }
  }
  for (let k = 0; k < n.length; k++) n[k] = -n[k];
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
/** A part on the hull's centre line (its round about the z axis at y = HULL_Y). */
const onHull = (geo, color, t) => part(geo, color, { ...t, y: HULL_Y + (t.y || 0) });
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
/** A rod from a to b. */
function rod(a, b, r, color, segs = 5) {
  _a.set(...a); _b.set(...b);
  const len = _a.distanceTo(_b), g = new THREE.CylinderGeometry(r, r, len, segs);
  _q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize());
  const e = new THREE.Euler().setFromQuaternion(_q);
  return part(g, color, { x: (_a.x + _b.x) / 2, y: (_a.y + _b.y) / 2, z: (_a.z + _b.z) / 2, rx: e.x, ry: e.y, rz: e.z });
}

// ------------------------------------------------------------------ her hull
/** The round of her hull from z0 to z1 (outside and in), with its gunwale caps and the dark strake. */
function shell(P, z0, z1, color = C.wood) {
  const L = z1 - z0, zc = (z0 + z1) / 2;
  P.push(onHull(new THREE.CylinderGeometry(R, R, L, 18, 1, true, -Math.PI / 2, Math.PI), color, { rx: Math.PI / 2, z: zc }));
  P.push(onHull(flipped(new THREE.CylinderGeometry(R_IN, R_IN, L, 18, 1, true, -Math.PI / 2, Math.PI)), C.inner, { rx: Math.PI / 2, z: zc }));
  for (const s of [-1, 1]) {
    P.push(onHull(box(0.34, 0.2, L), C.dark, { x: s * (R - 0.05), y: 0.05, z: zc }));
    P.push(onHull(box(0.12, 0.22, L - 0.4), C.dark, { x: s * 2.95, y: -1.55, z: zc, rz: s * 0.55 }));
  }
}
/** Deck planks from z0 to z1. */
function deck(P, z0, z1, cA = C.deck, cB = C.deck2) {
  const n = Math.max(1, Math.round((z1 - z0) / 0.6)), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) P.push(part(box(DW * 2, 0.14, d - 0.04), i % 2 ? cA : cB, { y: DECK - 0.07, z: z0 + d * (i + 0.5) }));
}
/** The bow: its cone, the foredeck over it, and the stem. */
function bow(P) {
  P.push(onHull(new THREE.ConeGeometry(R, SHIP.bow, 18, 1, true, -Math.PI / 2, Math.PI), C.wood, { rx: Math.PI / 2, z: HALF + SHIP.bow / 2 }));
  P.push(onHull(flipped(new THREE.ConeGeometry(R_IN, SHIP.bow - 0.2, 18, 1, true, -Math.PI / 2, Math.PI)), C.inner, { rx: Math.PI / 2, z: HALF + SHIP.bow / 2 - 0.1 }));
  // (the foredeck runs out where the cone is narrower than the deck is deep: its tip points to +z once laid flat)
  const tri = new THREE.Shape([new THREE.Vector2(-DW, 0), new THREE.Vector2(0, -SHIP.bow * (1 - (HULL_Y - DECK) / R)), new THREE.Vector2(DW, 0)]);
  P.push(part(new THREE.ShapeGeometry(tri), C.deck2, { rx: -Math.PI / 2, y: DECK - 0.02, z: HALF }));
  for (const s of [-1, 1]) P.push(rod([s * (R - 0.05), HULL_Y + 0.05, HALF], [0, HULL_Y + 0.05, HALF + SHIP.bow], 0.12, C.dark, 5));
}
/** The transom (with a blank nameboard once she is mended: a name is for a ship that might not come back). */
function transom(P, stage) {
  P.push(onHull(new THREE.CircleGeometry(R, 18, Math.PI, Math.PI), C.dark, { ry: Math.PI, z: -HALF - 0.02 }));
  P.push(onHull(new THREE.CircleGeometry(R_IN, 18, Math.PI, Math.PI), C.inner, { z: -HALF + 0.02 }));
  if (stage >= 2) P.push(onHull(box(2.6, 0.5, 0.08), C.trim, { y: -0.75, z: -HALF - 0.08 }), onHull(box(2.8, 0.08, 0.1), C.brass, { y: -0.47, z: -HALF - 0.09 }), onHull(box(2.8, 0.08, 0.1), C.brass, { y: -1.03, z: -HALF - 0.09 }));
}
/** Where she broke: torn planks, bare ribs and a dark bulkhead at the end of a section. */
function breakAt(P, zEnd, dir, seed) {
  for (let i = 0; i < 15; i++) {
    const th = -Math.PI / 2 + 0.12 + (i * (Math.PI - 0.24)) / 14, len = 0.25 + hash(i + seed) * 1.5;
    P.push(onHull(box(0.6, 0.1, len), i % 3 ? C.wood : C.deck2, { x: (R - 0.09) * Math.sin(th), y: -(R - 0.09) * Math.cos(th), z: zEnd + (dir * len) / 2, rz: th }));
  }
  for (const [k, arc] of [[0.45, Math.PI], [1.2, Math.PI * 0.6]]) P.push(onHull(new THREE.TorusGeometry(R_IN - 0.05, 0.13, 4, 14, arc), C.rib, { z: zEnd + dir * k, rz: Math.PI }));
  // a dark bulkhead closing off the hold below the deck, its lower edge following the hull
  const r = R_IN - 0.08, yTop = DECK - 0.1 - HULL_Y, b = Math.asin(-yTop / r), n = 14, shape = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + b + ((Math.PI - 2 * b) * i) / n;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  P.push(onHull(new THREE.ShapeGeometry(shape), '#24160c', { z: zEnd - dir * 0.2, ry: dir > 0 ? 0 : Math.PI }));
}
/** The deckhouse aft: roofless walls while she is rebuilt, his cabin whole at stage 6. */
function cabin(P, whole) {
  const F = DECK, TOP = DECK + 2.1, H = TOP - F, z0 = -11, z1 = -5, zc = (z0 + z1) / 2;
  for (const s of [-1, 1]) P.push(part(box(0.2, H, z1 - z0), C.house, { x: s * (DW - 0.1), y: F + H / 2, z: zc }, { c2: C.dark, split: 0.15 }));
  for (const z of [z0, z1]) for (const s of [-1, 1]) P.push(part(box(DW - 0.7, H, 0.2), C.house, { x: s * (0.7 + (DW - 0.7) / 2), y: F + H / 2, z }, { c2: C.dark, split: 0.15 }));
  if (!whole) {
    for (const z of [-10.3, -7.9]) P.push(part(box(DW * 2 + 0.4, 0.2, 0.22), C.dark, { y: TOP + 0.1, z }));
    return;
  }
  P.push(part(box(1.4, 0.5, 0.2), C.house, { y: TOP - 0.25, z: z0 }), part(box(1.4, 0.5, 0.2), C.house, { y: TOP - 0.25, z: z1 }));
  P.push(part(box(DW * 2 + 0.5, 0.22, z1 - z0 + 0.5), C.dark, { y: TOP + 0.11, z: zc }));
  P.push(part(box(DW * 2 + 0.2, 0.12, z1 - z0 + 0.2), C.trim, { y: TOP + 0.28, z: zc }));
  // window frames, and the gallery's rail across the stern
  for (const s of [-1, 1]) for (const z of [-9.4, -6.6]) P.push(part(box(0.08, 0.9, 1.1), C.trim, { x: s * (DW + 0.02), y: F + 1.4, z }));
  for (const x of [-1.9, 1.9]) P.push(part(box(1.1, 0.9, 0.08), C.trim, { x, y: F + 1.4, z: z0 - 0.06 }));
  P.push(part(box(R * 2 - 1.2, 0.12, 0.12), C.trim, { y: HULL_Y + 0.55, z: -HALF + 0.3 }));
  // his lamp on its bracket over the stern
  P.push(rod([0, HULL_Y + 0.3, -HALF + 0.3], [0, LAMP.y + 0.5, LAMP.z], 0.06, C.dark, 4));
  P.push(part(box(0.36, 0.08, 0.36), C.brass, { x: LAMP.x, y: LAMP.y + 0.3, z: LAMP.z }), part(box(0.36, 0.08, 0.36), C.brass, { x: LAMP.x, y: LAMP.y - 0.3, z: LAMP.z }));
}
/** The panes that light after dusk: his cabin's windows and lamp. */
function paneParts() {
  const P = [], F = DECK;
  for (const s of [-1, 1]) for (const z of [-9.4, -6.6]) P.push(part(box(0.06, 0.7, 0.9), '#ffffff', { x: s * (DW + 0.04), y: F + 1.4, z }));
  for (const x of [-1.9, 1.9]) P.push(part(box(0.9, 0.7, 0.06), '#ffffff', { x, y: F + 1.4, z: -11.12 }));
  P.push(part(box(0.3, 0.5, 0.3), '#ffffff', { x: LAMP.x, y: LAMP.y, z: LAMP.z }));
  return P;
}
/** Masts, yards, the bowsprit and her figurehead (stage 4), and with their canvas and rigging (5). */
function rig(P, stage) {
  for (const M of MASTS) {
    const top = HULL_Y + M.h;
    P.push(part(new THREE.CylinderGeometry(0.22, 0.34, top - DECK + 0.4, 9), C.mast, { y: (DECK + top) / 2 - 0.2, z: M.z }));
    P.push(part(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 9), C.dark, { y: HULL_Y + M.yards[0] - 0.6, z: M.z }));   // the top
    M.yards.forEach((y, i) => {
      P.push(part(new THREE.CylinderGeometry(0.12, 0.12, M.w[i], 6), C.mast, { y: HULL_Y + y, z: M.z + 0.3, rz: Math.PI / 2 }));
      if (stage >= 5) P.push(part(new THREE.CylinderGeometry(0.32, 0.32, M.w[i] * 0.92, 8), C.sail, { y: HULL_Y + y - 0.3, z: M.z + 0.42, rz: Math.PI / 2, sz: 0.8 }));
    });
  }
  // the bowsprit, and her figurehead under it: a gilded carving leaning out over the water
  const root = [0, HULL_Y + 0.25, HALF + SHIP.bow - 0.8], tip = [0, HULL_Y + 1.7, HALF + SHIP.bow + SHIP.sprit];
  P.push(rod(root, tip, 0.2, C.mast, 7));
  const fz = HALF + SHIP.bow - 0.1, fy = HULL_Y - 0.3;
  P.push(part(new THREE.ConeGeometry(0.42, 1.5, 8), C.gold, { y: fy, z: fz + 0.3, rx: 1.0 }));
  P.push(part(new THREE.SphereGeometry(0.32, 8, 6), C.gold, { y: fy + 0.75, z: fz + 0.75 }));
  P.push(part(new THREE.TorusGeometry(0.3, 0.07, 4, 8, Math.PI), C.gold, { y: fy + 0.2, z: fz + 0.55, rx: 0.9 }));
  if (stage < 5) return;
  // shrouds to both rails, the stays between the masts and out to the bowsprit, a red pennant and her flag
  for (const M of MASTS) {
    const top = HULL_Y + M.yards[0] - 0.5;
    for (const s of [-1, 1]) for (const dz of [-1.2, 0, 1.2]) P.push(rod([s * 0.3, top, M.z], [s * (R - 0.05), HULL_Y + 0.1, M.z + dz - 0.6], 0.03, C.stay, 3));
  }
  P.push(rod([0, HULL_Y + MASTS[0].h, MASTS[0].z], [0, HULL_Y + MASTS[1].yards[0], MASTS[1].z], 0.035, C.stay, 3));
  P.push(rod([0, HULL_Y + MASTS[1].h, MASTS[1].z], tip, 0.035, C.stay, 3));
  P.push(part(box(0.05, 0.35, 2.6), C.red, { y: HULL_Y + MASTS[0].h - 0.3, z: MASTS[0].z - 1.4, ry: 0.06 }));
  P.push(part(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 5), C.mast, { x: 1.7, y: HULL_Y + 1.6, z: -HALF + 0.4 }));
  P.push(part(box(0.05, 0.9, 1.4), C.red, { x: 1.7, y: HULL_Y + 2.7, z: -HALF - 0.3 }), part(box(0.06, 0.26, 1.4), C.white, { x: 1.7, y: HULL_Y + 2.7, z: -HALF - 0.3 }));
}

/** Her parts at a stage, in ship space: { hull (rolled while she lists), stern (stage 1: its own section), still (what doesn't list) }. */
function shipParts(stage) {
  const hull = [], stern = [], still = [];
  if (stage < 1) return { hull, stern, still };
  if (stage === 1) {
    shell(hull, BRK.fore, HALF); deck(hull, BRK.fore, HALF); breakAt(hull, BRK.fore, -1, 3);
    shell(stern, -HALF, BRK.aft); deck(stern, -HALF, BRK.aft); breakAt(stern, BRK.aft, 1, 11); cabin(stern, false); transom(stern, stage);
  } else {
    shell(hull, -HALF, HALF); deck(hull, -HALF, HALF);
    cabin(hull, stage >= 6); transom(hull, stage);
    if (stage === 2) {
      // new oak over her broken back, pale against the old planking, and new deck planks there too
      hull.push(onHull(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 3.6, 18, 1, true, -1.25, 2.5), C.oak, { rx: Math.PI / 2, z: (BRK.fore + BRK.aft) / 2 }));
      deck(hull, BRK.aft - 1, BRK.fore + 1, C.oak2, C.oak3);
    }
  }
  bow(hull);
  if (stage < 4) {
    // his old mast stump, snapped
    hull.push(part(new THREE.CylinderGeometry(0.36, 0.42, 3.2, 9), C.mast, { y: DECK + 1.6, z: MASTS[0].z }));
    hull.push(part(new THREE.ConeGeometry(0.44, 0.6, 7), C.snapped, { y: DECK + 3.4, z: MASTS[0].z, rx: 0.5 }));
  } else rig(hull, stage);
  if (stage >= 3) hull.push(part(box(0.45, SHIP.keel, HALF * 2 + SHIP.bow * 0.6), C.keel, { y: SHIP.keel / 2, z: SHIP.bow * 0.3 }));
  // her cradle: blocks under the keel, a wider bed of planks over the rails, and shores to her sides
  const bottom = stage >= 3 ? 0 : SHIP.keel;
  for (const z of [-9, -4.5, 0, 4.5, 9, 12.5]) still.push(part(box(1.5, WAYS.cradle + bottom, 1.0), C.block, { y: (bottom - WAYS.cradle) / 2, z }));
  // (before her keel she lists to starboard, and the shores meet her side where it is)
  const list = stage < 3 ? LIST : 0, cx = HULL_Y * Math.sin(list), cy = HULL_Y * Math.cos(list), side = (sx) => cx + sx * Math.sqrt(R * R - (1.8 - cy) ** 2);
  for (const z of [-8, -2.5, 3, 8.5]) for (const s of [-1, 1]) still.push(rod([s * 4.7, BED, z], [side(s), 1.8, z], 0.13, C.rib, 5));
  // scaffolding along her port side while she is worked on (her starboard side faces the pier)
  if (stage <= 5) {
    for (const z of [-9.5, -4, 1.5, 7, 12]) still.push(part(box(0.18, 7.4, 0.18), C.pole, { x: -4.9, y: BED + 3.7, z }));
    for (const y of [1.9, 4.6]) still.push(part(box(0.9, 0.1, 22.5), C.plank, { x: -4.5, y, z: 1.25 }), part(box(0.08, 0.08, 22.5), C.pole, { x: -5.0, y: y + 0.9, z: 1.25 }));
  }
  // the salvage barrels that floated her off, stacked beside the ways
  if (stage === 1) {
    for (const [x, z, y] of [[4.4, -6, 0], [4.5, -5.1, 0], [4.4, -4.2, 0], [4.45, -5.55, 0.9], [4.4, 5.4, 0], [4.5, 6.3, 0]]) {
      still.push(part(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 10), C.barrel, { x, y: BED + 0.45 + y, z }));
      for (const dy of [0.18, 0.72]) still.push(part(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 10), C.band, { x, y: BED + dy + y, z }));
    }
  }
  return { hull, stern, still };
}

// ------------------------------------------------------------------ the ways
/** The rails and their bed, in ship space (they run with her): from the top of the beach into the water. */
function wayParts(F) {
  const P = [], cp = Math.cos(F.pitch);
  const zLand = (WAYS.at - F.from) / cp, zSea = (WAYS.at - F.to) / cp, L = zLand - zSea, zc = (zLand + zSea) / 2;
  for (const s of [-1, 1]) P.push(part(box(0.5, 0.36, L), C.way, { x: s * WAYS.gauge, y: -WAYS.cradle - 0.18, z: zc }));
  // cross sleepers under the rails
  for (let z = zSea + 0.6; z < zLand; z += 1.6) P.push(part(box(BED_W * 2, 0.2, 0.5), C.way2, { y: BED - 0.1, z }));
  // a capstan at the top, to haul her up (and, one day, to let her go)
  P.push(part(new THREE.CylinderGeometry(0.5, 0.6, 1.2, 10), C.mast, { y: -WAYS.cradle + 0.3, z: zLand + 1.4 }));
  for (const a of [0, Math.PI / 2]) P.push(part(box(2.6, 0.12, 0.12), C.deck2, { y: -WAYS.cradle + 0.75, z: zLand + 1.4, ry: a }));
  return P;
}
/** The trestle legs under the rails, upright, from the rails down to the ground or the sea bed (in island space). */
function legParts(F, ground) {
  const P = [];
  for (let d = F.from + 1; d < F.to; d += 3.2) {
    for (const lx of [-BED_W + 0.4, -WAYS.gauge, WAYS.gauge, BED_W - 0.4]) {
      const A = F.at(lx, d), top = F.rail(d).y - 0.56, g = ground(A.x, A.z);
      if (top - g < 0.2) continue;
      P.push(part(new THREE.CylinderGeometry(0.17, 0.2, top - g + 0.3, 6), C.way2, { x: A.x, y: (top + g - 0.3) / 2, z: A.z }));
    }
  }
  return P;
}

/** A mesh and its ink from a list of parts (or null for none). */
function inked(parts, own) {
  if (!parts.length) return null;
  const geo = merge(parts), g = new THREE.Group(), m = new THREE.Mesh(geo, propMaterial), o = new THREE.Mesh(geo, thinOutline);
  o.userData.lod = 'outline';
  g.add(m, o);
  own.push(geo);
  return g;
}

/**
 * The slipway at Port Haven (from its lot, town-layout.js's reserved 'slipway', and the island's
 * ground as drawn, both in island space), with grandfather's ship on it at whatever stage
 * `env.restore` says. `glowMap`: the soft dot for his lamp's glow.
 * Returns { group, frame, update(time, night, boat, env), dispose(), stage, setStage(n) }.
 * `slide(d, time)`: the launch (launch.js): she is `d` metres down the ways, stern first.
 */
export function buildSlipway({ lot, ground, glowMap }) {
  const F = slipwayFrame(lot, ground);
  const group = new THREE.Group();
  group.name = 'slipway';
  const own = [];
  // ship space: at the middle of her keel, turned to her heading and raised by the ways' slope
  const frame = new THREE.Group();
  frame.position.set(F.x, F.y, F.z);
  frame.rotation.order = 'YXZ';
  frame.rotation.set(-F.pitch, F.yaw, 0);
  const ways = inked(wayParts(F), own), legs = inked(legParts(F, ground), own);
  frame.add(ways);
  group.add(frame);
  if (legs) group.add(legs);
  const ship = new THREE.Group();
  ship.name = 'his-ship';
  frame.add(ship);
  // his lamp's glow, and the panes it lights (one material: day glass, warm after dusk)
  const paneMat = new THREE.MeshBasicMaterial({ color: '#2b3a44' });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
  glow.position.set(LAMP.x, LAMP.y, LAMP.z);
  glow.scale.setScalar(6);
  let built = [], panes = null, stage = -1, mine = [];   // (`mine`: the ship's geometry, rebuilt with each stage)

  function setStage(n) {
    if (n === stage) return;
    stage = n;
    for (const o of built) ship.remove(o);
    for (const g of mine) g.dispose();
    built = []; mine = [];
    panes = null;
    const S = shipParts(n);
    const hull = inked(S.hull, mine), stern = inked(S.stern, mine), still = inked(S.still, mine);
    if (hull && n < 3) hull.rotation.z = -LIST;    // she lists to starboard on her blocks until her new keel
    if (stern) {
      stern.position.set(STERN_AT.x, STERN_AT.y, STERN_AT.z);
      stern.rotation.set(0, STERN_AT.yaw, -LIST * 1.4);
    }
    if (n >= 6) {
      const geo = merge(paneParts());
      mine.push(geo);
      panes = new THREE.Mesh(geo, paneMat);
      built.push(panes, glow);
    }
    for (const o of [hull, stern, still]) if (o) built.push(o);
    for (const o of built) ship.add(o);
  }

  /**
   * The launch: she is `d` metres down the ways, stern first. She follows their slope until her
   * keel is `draft` under the water, then floats on level, and rocks a little. 0 puts her back.
   */
  function slide(d, time = 0) {
    const sp = Math.sin(F.pitch), cp = Math.cos(F.pitch);
    const deep = Math.max(0.01, F.y + LAUNCH_RULES.draft), fall = d * sp;
    const lift = Math.max(0, fall - deep), afloat = smoothstep(deep * 0.6, deep * 1.15, fall);
    // (the frame is tipped by the ways' slope: the world's up is (0, cp, sp) in ship space)
    ship.position.set(0, lift * cp + afloat * Math.sin(time * 1.3) * 0.12, -d + lift * sp);
    ship.rotation.set(F.pitch * afloat + afloat * Math.sin(time * 0.9) * 0.015, 0, afloat * Math.sin(time * 1.1) * 0.03);
  }

  function update(time, night = 0, boat = null, env = {}) {
    const n = env.restore | 0;
    setStage(n > 6 ? 0 : Math.max(0, n));   // (launched: the ways are empty again)
    if (!panes) return;
    const on = smoothstep(0.15, 0.45, night) * (env.dim ?? 1);
    paneMat.color.set('#2b3a44').lerp(new THREE.Color('#ffc46a'), on);
    glow.material.opacity = on * (0.75 + 0.08 * Math.sin(time * 3.1));
  }

  function dispose() {
    for (const g of [...own, ...mine]) g.dispose();
    paneMat.dispose();
    glow.material.dispose();
  }

  update(0, 0, null, { restore: 0 });
  return { group, frame: F, ship, update, dispose, get stage() { return stage; }, setStage, slide };
}

// ------------------------------------------------------------- the rock she lay on
/**
 * What is left where she lay once she is raised, in the wreck's own space (x across, z to where
 * her bow was, as ashore/wreck.js): a red-and-white buoy over the spot, and a brass plaque on a
 * post on the rock her bow was jammed on. Returns { group, update(time) }.
 */
export function buildWreckSite() {
  const group = new THREE.Group();
  group.name = 'wreck-site';
  const geo = merge([
    part(new THREE.CylinderGeometry(0.55, 0.7, 0.8, 10), made('planed', '#d8342c'), { y: 0.2 }),
    part(new THREE.CylinderGeometry(0.42, 0.55, 0.5, 10), made('planed', '#f4efe4'), { y: 0.85 }),
    part(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5), C.mast, { y: 1.7 }),
    part(new THREE.SphereGeometry(0.2, 8, 6), '#d8342c', { y: 2.45 }),
  ]);
  const buoy = new THREE.Group();
  buoy.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
  buoy.position.set(0.5, 0, 2);
  // the plaque: on the rock the bow leaned on (ashore/wreck.js SHELF), facing the way in from astern
  const pg = merge([
    part(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 6), C.mast, { y: 0.7 }),
    part(box(1.1, 0.75, 0.1), C.brass, { y: 1.45, rx: -0.35 }),
    part(box(0.9, 0.06, 0.02), made('brass', '#7a5a24'), { y: 1.55, z: 0.06, rx: -0.35 }),
    part(box(0.7, 0.06, 0.02), made('brass', '#7a5a24'), { y: 1.38, z: 0.04, rx: -0.35 }),
  ]);
  const plaque = new THREE.Group();
  plaque.add(new THREE.Mesh(pg, propMaterial), new THREE.Mesh(pg, thinOutline));
  plaque.position.set(-4.7, 3.55, 9.2);
  plaque.rotation.y = Math.PI + 0.5;
  group.add(buoy, plaque);
  return {
    group,
    update(time) { buoy.position.y = Math.sin(time * 1.6) * 0.15; buoy.rotation.z = Math.sin(time * 1.1) * 0.06; },
    dispose() { geo.dispose(); pg.dispose(); },
  };
}
