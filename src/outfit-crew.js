// The old crew's keepsakes (Phase 15.3), as wardrobe geometry: Hattie's cook's
// apron, Bram's bosun's whistle, Wren's lookout's cap, Chips's pencil behind
// the ear, Ingrid's brass dividers and Pip's spotted neckerchief. outfit-worn.js
// and outfit-hats.js call in here; what is worn on the body is laid on the
// clothes' surface (`W`, a Cloth: outfit-cloth.js), as every other piece is.
import * as THREE from 'three';
import { part, group, flat, thin, cyl, sph, box, tor, cone, made, PI, TAU } from './outfit-kit.js';
import { Cloth, HEM_Y, rigid } from './outfit-cloth.js';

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
      thin(part(tor(0.402, 0.016, 5, 24), h.base, { y: 0.175, rx: PI / 2, sy: 1.04 }), 0.5),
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
/** Bram's bosun's whistle: a silver bosun's call on a white lanyard, hanging on the chest. `hung(colour, parts, size)` hangs a pendant on its cord (outfit-worn.js). */
export function whistle(hung) {
  const small = (g) => thin(g, 0.45);
  hung('#efe7d6', [
    small(part(tor(0.011, 0.0035, 5, 12), SILVER2, { y: -0.006, z: 0.012 })),                       // the shackle it hangs from
    small(part(box(0.07, 0.02, 0.006), SILVER2, { x: 0.01, y: -0.048, z: 0.01, rz: -0.35 })),       // the keel under it
    small(part(cyl(0.011, 0.007, 0.11, 10), SILVER, { x: -0.01, y: -0.028, z: 0.013, rz: PI / 2 - 0.35 })),   // the gun (the pipe)
    small(part(sph(0.021, 12, 9), SILVER, { x: 0.045, y: -0.046, z: 0.019, sz: 0.85 })),            // the buoy
  ], { half: 0.066, drop: 0.068, s: 1.2 });
}

/** Pip's neckerchief: white spots on the plain one that outfit-worn.js lays. Torso space. */
export function spots(T, W, off) {
  for (const [a, y] of [[-0.32, 0.472], [0.32, 0.472], [-0.13, 0.452], [0.13, 0.452], [-0.2, 0.428], [0.2, 0.428], [0, 0.42], [-0.07, 0.388], [0.07, 0.388]]) T.push(W.stud('#fff8e7', a, y, 0.0095, { off, sz: 0.25 }));
}

// ----------------------------------------------------------------- extras
/** Hattie's cook's apron: a bib and a skirt across the front, tied at the waist and round the neck. Torso space. */
export function apron(T, hem, c, W) {
  const { base, dark } = c.extra, WAIST = 0.12, BIB = 0.43, FOOT = -0.24, WRAP = 0.98, WIDE = 0.52;
  // its skirt stands off the belt and hangs from there, over any skirt under it
  const S = new Cloth((y, a) => Math.max(W.R(y, a), 0.25 + 0.056 * (WAIST - y) / 0.36));
  const front = (y0, y1, w = WRAP) => (u, v) => [(u * 2 - 1) * w, y0 + (y1 - y0) * v], open = { nu: 18, off: 0.012, th: 0.008, lining: dark, rim: 0.7 };
  T.push(
    // the bib, over the chest
    W.sheet(base, front(BIB, WAIST - 0.01, WIDE), { nu: 10, nv: 9, off: 0.01, edges: 'lrt', ink: 0.7 }),
    W.sheet(dark, front(BIB - 0.001, BIB - 0.02, WIDE - 0.01), { nu: 10, nv: 1, off: 0.0125, ink: 0 }),
    // the skirt starts at the waist; the tie round it and its bow at the back
    S.sheet(base, front(WAIST, HEM_Y), { ...open, nv: 3, edges: 'lr' }),
    S.shell(dark, { y0: WAIST + 0.018, y1: WAIST - 0.012, off: 0.016, th: 0.02, edges: 'tb', ink: 0.6 }),
    S.pin([
      ...[-1, 1].flatMap((s) => [
        thin(part(sph(0.03, 10, 7), dark, { x: s * 0.03, z: 0.008, sx: 1.25, sy: 0.75, sz: 0.45, rz: s * 0.25 }), 0.6),
        thin(part(box(0.018, 0.085, 0.006), dark, { x: s * 0.018, y: -0.045, z: 0.004, rz: s * 0.22 }), 0.6),
      ]),
      thin(part(sph(0.013, 8, 6), dark, { z: 0.013 }), 0.5),
    ], PI, WAIST, { off: 0.016 }),
  );
  // the rest of it hangs to the middle of the thigh and moves with the legs
  hem.push(
    S.sheet(base, front(HEM_Y, FOOT), { ...open, nv: 8, edges: 'lrb' }),
    S.sheet(dark, front(FOOT + 0.03, FOOT + 0.002, WRAP - 0.005), { nu: 18, nv: 1, off: 0.015, ink: 0 }),
    S.sheet(dark, front(0.0, -0.08, 0.34), { nu: 6, nv: 2, off: 0.0155, ink: 0 }),   // a pocket across the front
  );
  for (const s of [-1, 1]) T.push(W.band(dark, [[s * 0.45, BIB - 0.01], [s * 0.5, 0.5], [s * 0.75, 0.56], [s * 1.6, 0.578], [s * PI, 0.576]], 0.02, 0.012, { curve: true, edges: 'lr', ink: 0.5 }));
}

/** Ingrid's brass dividers, hung from the belt on a cord at her right hip. Torso space, a solid thing. */
export function dividers(T, W) {
  const CORD = '#5b3a1f', a = -2.0, y = 0.1;
  // (hung clear of whatever is worn below the belt too: a long coat's skirts flare out under it)
  let r = 0;
  for (let h = y; h > -0.26; h -= 0.03) { const q = W.point(a, h); r = Math.max(r, Math.hypot(q.x, q.z)); }
  const n = W.normal(a, y), x = Math.sin(Math.atan2(n.x, n.z)), z = Math.cos(Math.atan2(n.x, n.z)), q = W.point(a, y), k = (r + 0.004) / Math.hypot(q.x, q.z), small = (g) => thin(g, 0.5);
  const parts = [
    small(part(cyl(0.005, 0.005, 0.07, 6), CORD, { y: -0.035, z: 0.012 })),
    small(part(sph(0.02, 12, 9), BRASS, { y: -0.075, z: 0.014, sz: 0.8 })),
    flat(part(cyl(0.007, 0.007, 0.036, 8), BRASS2, { y: -0.075, z: 0.014, rx: PI / 2 })),
  ];
  // the two legs, open a little, each ending in a steel point
  for (const s of [-1, 1]) {
    parts.push(
      small(part(box(0.014, 0.18, 0.008), BRASS, { x: s * 0.018, y: -0.165, z: 0.012, rz: s * 0.2 })),
      small(part(cone(0.007, 0.035, 6), SILVER, { x: s * 0.037, y: -0.264, z: 0.012, rz: PI + s * 0.2 })),
    );
  }
  T.push(rigid(group(parts, { x: q.x * k, y, z: q.z * k, ry: Math.atan2(x, z), s: 1.25 })));
}
