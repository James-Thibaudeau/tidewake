// The old crew's keepsakes (Phase 15.3), as wardrobe geometry: Hattie's cook's
// apron, Bram's bosun's whistle, Wren's lookout's cap, Chips's pencil behind
// the ear, Ingrid's brass dividers and Pip's spotted neckerchief. outfits.js
// calls in here from its hats, neckwear and extras, and hands over its own
// helpers (`K`: part, group, rigid, band, the clothes' surface R and the body's
// shape), so the pieces are built exactly as every other piece is. Each
// function pushes its parts or returns one geometry, as its caller expects.
import * as THREE from 'three';
import { made } from './outfit-kit.js';

const PI = Math.PI, TAU = Math.PI * 2;
const cyl = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl);
const sph = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const tor = (r, t, rs = 5, ts = 12) => new THREE.TorusGeometry(r, t, rs, ts);
const cone = (r, h, seg = 5) => new THREE.ConeGeometry(r, h, seg);

const [BRASS, BRASS2, SILVER, SILVER2] = ['#d9a441', '#a87a26', '#d4d9de', '#98a0a8'].map((hex) => made('brass', hex)), CREAM = '#f4ecdc';

// ------------------------------------------------------------------- hats
/** The hats, for outfit-hats.js: the cap's parts (it seats them), and the pencil in head space (`HC` is the head's centre). */
export const CREW_HATS = {
  /** Wren's lookout's cap: a long knitted stocking cap with a cream stripe, slouched down the back to a bobble. */
  lookout(c, K) {
    const h = c.hat, { part, group } = K;
    const parts = [
      part(new THREE.SphereGeometry(0.385, 20, 10, 0, TAU, 0, 1.4), h.base, { sx: 1.03, sz: 1.04 }),
      part(cyl(0.4, 0.404, 0.13, 22, true), h.dark, { y: 0.11, sz: 1.04 }),
      part(tor(0.402, 0.016, 4, 22), h.base, { y: 0.175, rx: PI / 2, sy: 1.04 }),
      // the stocking: a tall soft cone off the crown, leaning back, with a cream stripe and a bobble
      group([
        part(cone(0.29, 0.52, 16), h.base, { y: 0.26 }),
        part(cyl(0.15, 0.178, 0.06, 16, true), CREAM, { y: 0.22 }),
        part(sph(0.08, 10, 8), CREAM, { y: 0.53 }),
      ], { y: 0.3, z: -0.03, rx: -0.6 }),
    ];
    return parts;
  },
  /** Chips's stub of carpenter's pencil, tucked behind the right ear: no hat at all. */
  pencil(c, K, HC) {
    const { part, group } = K, PAINT = '#f2c230', WOOD = '#ecc99a', LEAD = '#3a3530';
    const parts = [
      part(cyl(0.022, 0.022, 0.2, 6), PAINT, {}),
      part(cyl(0.023, 0.023, 0.03, 6), made('brass', '#c9a24a'), { y: -0.1 }),
      part(cone(0.022, 0.05, 6), WOOD, { y: 0.125 }),
      part(cone(0.008, 0.018, 6), LEAD, { y: 0.154 }),
    ];
    // (lying along the side of the head over the ear, its point toward the front, tipped down a little)
    return group(parts, { x: 0.372, y: HC + 0.02, z: -0.04, rx: PI / 2 - 0.28, rz: 0.12, order: 'ZXY' });
  },
};

// ------------------------------------------------------------------- neck
/** Bram's bosun's whistle: a silver bosun's call on a white lanyard, hanging on the chest. Torso space. */
export function whistle(T, K, low) {
  const { part, group, onBody, R } = K;
  T.push(K.cord('#efe7d6', R, low, 0.007));
  const call = [
    part(tor(0.012, 0.004, 4, 8), SILVER2, { y: -0.004 }),                              // the shackle it hangs from
    part(cyl(0.011, 0.007, 0.11, 8), SILVER, { x: -0.01, y: -0.03, rz: PI / 2 - 0.35 }), // the gun (the pipe)
    part(sph(0.024, 10, 8), SILVER, { x: 0.045, y: -0.05 }),                            // the buoy
    part(box(0.07, 0.022, 0.006), SILVER2, { x: 0.01, y: -0.058, rz: -0.35 }),          // the keel under them
  ];
  T.push(group(call, { ...onBody(R, 0, low, 0.016), s: 1.2 }));
}

/** Pip's neckerchief: the plain one's knot and front point, with white spots. Torso space, over the neckerchief outfits.js draws. */
export function spots(T, K) {
  const { part, flat, onBody, R } = K, dot = (a, y, off, r) => T.push(flat(part(sph(r, 8, 6), '#fff8e7', { ...onBody(R, a, y, off), sz: 0.4 })));
  for (const [a, y] of [[-0.3, 0.475], [0.3, 0.475], [-0.13, 0.455], [0.13, 0.455], [-0.17, 0.415], [0.17, 0.415], [0, 0.425], [0, 0.38]]) dot(a, y, 0.016, 0.011);
}

// ----------------------------------------------------------------- extras
/** Hattie's cook's apron: a bib and a skirt across the front, tied at the waist and round the neck. Torso space. */
export function apron(T, hem, c, K) {
  const { part, flat, drape, inward, R } = K, ec = c.extra, base = ec.base, dark = ec.dark;
  const bibTop = 0.43, waist = 0.12, wrap = 0.98, at = (y) => 0.262 + (0.315 - 0.262) * (waist - y) / 0.36;
  const front = (r0, r1, y0, y1, col, w, rows) => drape(r0, r1, y0, y1, col, { seg: 18, rows, ts: -w, tl: w * 2 });
  T.push(
    // the bib, over the chest
    front(R(bibTop) + 0.014, R(waist + 0.02) + 0.016, bibTop, waist, base, 0.52, 4),
    flat(front(R(bibTop) + 0.016, R(bibTop) + 0.017, bibTop, bibTop - 0.022, dark, 0.52, 1)),
    // the skirt starts at the waist; the tie round it and its bow at the back
    front(at(waist), at(0.02), waist, 0.02, base, wrap, 2),
    part(cyl(0.266, 0.266, 0.03, 26, true), dark, { y: waist + 0.005 }),
    part(sph(0.035, 8, 6), dark, { x: 0.035, y: waist, z: -0.266, sx: 1.4, sz: 0.5 }),
    part(sph(0.035, 8, 6), dark, { x: -0.035, y: waist, z: -0.266, sx: 1.4, sz: 0.5 }),
    part(box(0.02, 0.09, 0.012), dark, { x: 0.02, y: waist - 0.06, z: -0.27, rz: 0.2 }),
    part(box(0.02, 0.09, 0.012), dark, { x: -0.02, y: waist - 0.06, z: -0.27, rz: -0.2 }),
  );
  // the rest of it hangs to the middle of the thigh, over any skirt under it, and moves with the legs
  hem.push(
    front(at(0.022), at(-0.24), 0.022, -0.24, base, wrap, 6),
    inward(front(at(0.022) - 0.006, at(-0.24) - 0.006, 0.022, -0.24, dark, wrap, 6)),   // (its back, seen when a knee lifts it)
    flat(front(at(-0.21) + 0.004, at(-0.24) + 0.004, -0.21, -0.241, dark, wrap, 1)),
    flat(front(at(0.0) + 0.004, at(-0.08) + 0.005, 0.0, -0.08, dark, 0.36, 2)),   // a pocket across the front
  );
  for (const s of [-1, 1]) T.push(K.band(dark, R, [[s * 0.47, bibTop - 0.005], [s * 0.5, 0.5], [s * 0.75, 0.56], [s * 1.6, 0.575], [s * 3.14, 0.572]], 0.024, 0.018, 5));
}

/** Ingrid's brass dividers, hung from the belt on a cord at her right hip. Torso space, a solid thing. */
export function dividers(T, K) {
  const { part, group, rigid, R, bodyWidth, bodyDepth } = K, CORD = '#5b3a1f';
  // (hung clear of whatever is worn below the belt too: a long coat's skirts flare out under it)
  const a = -2.0, y = 0.1, r = Math.max(R(y), R(y - 0.15), R(y - 0.28)) + 0.02;
  const x = r * Math.sin(a) * bodyWidth(y), z = r * Math.cos(a) * bodyDepth(y);
  const parts = [
    part(cyl(0.005, 0.005, 0.07, 5), CORD, { y: -0.035 }),
    part(sph(0.02, 10, 8), BRASS, { y: -0.075 }),
    part(cyl(0.007, 0.007, 0.03, 6), BRASS2, { y: -0.075, rz: PI / 2 }),
  ];
  // the two legs, open a little, each ending in a steel point
  for (const s of [-1, 1]) {
    parts.push(
      part(box(0.014, 0.18, 0.008), BRASS, { x: s * 0.018, y: -0.165, rz: s * 0.2 }),
      part(cone(0.007, 0.035, 5), SILVER, { x: s * 0.037, y: -0.264, rz: PI + s * 0.2 }),
    );
  }
  T.push(rigid(group(parts, { x, y, z, ry: Math.atan2(x, z), s: 1.25 })));
}
