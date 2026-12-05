// The old crew's keepsakes (Phase 15.3), as wardrobe geometry: Hattie's cook's
// apron, Bram's bosun's whistle, Wren's lookout's cap, Chips's pencil behind
// the ear, Ingrid's brass dividers and Pip's spotted neckerchief. outfits.js
// calls in here from its hats, neckwear and extras, and hands over its own
// helpers (`K`: part, group, rigid, band, the clothes' surface R and the body's
// shape), so the pieces are built exactly as every other piece is. Each
// function pushes its parts or returns one geometry, as its caller expects.
import * as THREE from 'three';

const PI = Math.PI, TAU = Math.PI * 2;
const cyl = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl);
const sph = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const tor = (r, t, rs = 5, ts = 12) => new THREE.TorusGeometry(r, t, rs, ts);
const cone = (r, h, seg = 5) => new THREE.ConeGeometry(r, h, seg);

const BRASS = '#d9a441', BRASS2 = '#a87a26', SILVER = '#d4d9de', SILVER2 = '#98a0a8', CREAM = '#f4ecdc';

// ------------------------------------------------------------------- hats
/** The hats: head space, as HATS in outfits.js. `HC` is the head's centre. */
export const CREW_HATS = {
  /** Wren's lookout's cap: a long knitted stocking cap with a cream stripe, slouched down the back to a bobble. */
  lookout(c, K, HC) {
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
    return group(parts, { y: HC - 0.02, z: -0.02, rx: -0.26 });
  },
  /** Chips's stub of carpenter's pencil, tucked behind the right ear: no hat at all. */
  pencil(c, K, HC) {
    const { part, group } = K, PAINT = '#f2c230', WOOD = '#ecc99a', LEAD = '#3a3530';
    const parts = [
      part(cyl(0.022, 0.022, 0.2, 6), PAINT, {}),
      part(cyl(0.023, 0.023, 0.03, 6), '#c9a24a', { y: -0.1 }),
      part(cone(0.022, 0.05, 6), WOOD, { y: 0.125 }),
      part(cone(0.008, 0.018, 6), LEAD, { y: 0.154 }),
    ];
    // (lying along the side of the head over the ear, its point toward the front, tipped down a little)
    return group(parts, { x: 0.352, y: HC + 0.02, z: -0.04, rx: PI / 2 - 0.28, rz: 0.12, order: 'ZXY' });
  },
};
/** Hats that are no hat: the hair stays as it is (outfits.js buildHead). */
export const HATLESS = new Set(['pencil']);

// ------------------------------------------------------------------- neck
/** Bram's bosun's whistle: a silver bosun's call on a white lanyard, hanging on the chest. Torso space. */
export function whistle(T, p, K, CHEST_R) {
  const { part, group } = K, CORD = '#efe7d6';
  const rr = (CHEST_R[p.top.style] ?? 0.232) + 0.01, tilt = 0.4;
  T.push(part(new THREE.TorusGeometry(rr, 0.007, 4, 16, PI), CORD, { y: 0.56, rx: PI / 2 + tilt }));
  T.push(part(tor(0.08, 0.007, 4, 14), CORD, { y: 0.585, rx: PI / 2 }));
  const y = 0.56 - rr * Math.sin(tilt), z = rr * Math.cos(tilt) + 0.014;
  const call = [
    part(tor(0.012, 0.004, 4, 8), SILVER2, { y: -0.004 }),                              // the shackle it hangs from
    part(cyl(0.011, 0.007, 0.11, 8), SILVER, { x: -0.01, y: -0.03, rz: PI / 2 - 0.35 }), // the gun (the pipe)
    part(sph(0.024, 10, 8), SILVER, { x: 0.045, y: -0.05 }),                            // the buoy
    part(box(0.07, 0.022, 0.006), SILVER2, { x: 0.01, y: -0.058, rz: -0.35 }),          // the keel under them
  ];
  T.push(group(call, { y, z, rx: -0.2, s: 1.15 }));
}

/** Pip's neckerchief: the plain one's knot and front point, with white spots. Torso space, over the neckerchief outfits.js draws. */
export function spots(T, K) {
  const { part } = K;
  // on the front point (the cone outfits.js lays on the chest: y 0.44, z 0.222, leaning out by 0.12)
  for (const [x, y] of [[0, 0.48], [-0.04, 0.495], [0.04, 0.495], [-0.022, 0.445], [0.022, 0.445], [0, 0.405]]) {
    T.push(part(sph(0.011, 6, 4), '#fff8e7', { x, y, z: 0.252 + (0.44 - y) * 0.12, sz: 0.45 }));
  }
  // and round the collar
  for (let i = 0; i < 7; i++) {
    const a = PI / 2 + (i - 3) * 0.42;
    T.push(part(sph(0.01, 6, 4), '#fff8e7', { x: Math.sin(a - PI / 2) * 0.128, y: 0.538, z: Math.cos(a - PI / 2) * 0.128, sy: 0.6 }));
  }
}

// ----------------------------------------------------------------- extras
/** Hattie's cook's apron: a bib and a skirt across the front, tied at the waist and round the neck. Torso space. */
export function apron(T, p, c, K) {
  const { part, R } = K, ec = c.extra, base = ec.base, dark = ec.dark;
  const bibTop = 0.43, waist = 0.12;
  T.push(
    // the bib, over the chest
    part(cyl(R(bibTop) + 0.014, R(waist + 0.02) + 0.016, bibTop - waist, 18, true, -0.52, 1.04), base, { y: (bibTop + waist) / 2 }),
    part(cyl(R(bibTop) + 0.016, R(bibTop) + 0.016, 0.022, 18, true, -0.53, 1.06), dark, { y: bibTop - 0.011 }),
    // the skirt, from the waist to the middle of the thigh, wider than any skirt under it
    part(cyl(0.264, 0.35, 0.36, 22, true, -0.98, 1.96), base, { y: waist - 0.18 }),
    part(cyl(0.351, 0.352, 0.03, 22, true, -0.99, 1.98), dark, { y: waist - 0.345 }),
    // a pocket across the front, the waist tie and its bow at the back
    part(cyl(0.3, 0.312, 0.08, 14, true, -0.36, 0.72), dark, { y: -0.03 }),
    part(cyl(0.262, 0.262, 0.03, 22, true), dark, { y: waist + 0.005 }),
    part(sph(0.035, 8, 6), dark, { x: 0.035, y: waist, z: -0.262, sx: 1.4, sz: 0.5 }),
    part(sph(0.035, 8, 6), dark, { x: -0.035, y: waist, z: -0.262, sx: 1.4, sz: 0.5 }),
    part(box(0.02, 0.09, 0.012), dark, { x: 0.02, y: waist - 0.06, z: -0.264, rz: 0.2 }),
    part(box(0.02, 0.09, 0.012), dark, { x: -0.02, y: waist - 0.06, z: -0.264, rz: -0.2 }),
    // round the neck
    part(tor(0.106, 0.011, 4, 16), dark, { y: 0.548, rx: PI / 2 + 0.2 }),
  );
  for (const s of [-1, 1]) T.push(K.band(dark, R, [[s * 0.5, bibTop - 0.005], [s * 0.47, 0.49], [s * 0.42, 0.535]], 0.028, 0.018, 3));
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
