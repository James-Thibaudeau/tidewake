// The explorer's hats, one merged geometry each in head space, and how each one
// sits on hair. A hat has a fit: the room inside it, as a radius at each height
// above its own middle. pressHair() pushes every bit of hair that would be outside
// that room back into it, so no hair style can come through any hat; below the rim
// the hair swells out again. Things worn round the head (a circlet, goggles, a
// crown of flowers) press a groove where they lie and leave the rest alone.
import * as THREE from 'three';
import { part, group, flat, thin, inward, peak, cyl, sph, box, tor, cone, mix, made, PI, TAU, HC, GOLD } from './outfit-kit.js';
import { CREW_HATS } from './outfit-crew.js';
import { TOWN_HATS } from './outfit-town.js';
import { paperCrown } from './outfit-festival.js';

// ------------------------------------------------------------------- fits
// Hats are built upright and tipped back so the face shows: `y`, `z`, `rx` place
// one on the head, and are used for the hat and its fit alike.
const SEAT = {
  pith: { z: -0.02, rx: -0.2 }, straw: { z: -0.02, rx: -0.22 }, tricorn: { z: -0.02, rx: -0.12 }, captain: { z: -0.02, rx: -0.12 },
  lantern: { z: -0.02, rx: -0.12 }, souwester: { z: -0.02, rx: -0.16 }, bobble: { y: -0.02, z: -0.02, rx: -0.3 }, fisher: { y: -0.02, z: -0.02, rx: -0.26 },
  lookout: { y: -0.02, z: -0.02, rx: -0.26 }, bandana: { y: 0.012, z: -0.012, rx: -0.38 }, barrete: { z: -0.012, rx: -0.14 }, furHood: { y: 0.02 },
  saltPanner: { z: -0.02, rx: -0.2 }, millerCap: { z: -0.02, rx: -0.16 },
  circlet: { y: 0.14, z: -0.02, rx: 0.15 }, flowerCrown: { y: 0.19, z: -0.03, rx: -0.3 }, goggles: { y: 0.15, z: -0.02, rx: -0.2 },
  headband: { y: 0.15, z: -0.02, rx: -0.16 }, crown: { y: 0.15, z: -0.02, rx: -0.2 },
};
const INK = 0.034;   // the hair's ink line, and a little air, between it and the hat

/** The room under a dome of radius r and height h standing at y0, down to the rim. */
const dome = (rim, r, y0, h, sz = 1) => ({ rim, sz, at: (y) => (y <= y0 ? r : r * Math.sqrt(Math.max(0, 1 - ((y - y0) / h) ** 2))) });
/** The room under a straight-sided crown: r0 at the rim, r1 at its flat top. */
const drum = (rim, top, r0, r1) => ({ rim, sz: 1, at: (y) => (y > top ? 0 : r0 + (r1 - r0) * Math.max(0, (y - rim) / (top - rim))) });
/** Something worn round the head: hair is pressed to `r` within `clear` of its middle and left alone past that. */
const ring = (r, clear) => ({ open: true, sz: 1, at: (y) => r + INK + Math.max(0, Math.abs(y) - clear) * 2.4 });

const FITS = {
  pith: dome(0.13, 0.355, 0.16, 0.291, 1.08), grandPith: dome(0.13, 0.355, 0.16, 0.291, 1.08), straw: drum(0.14, 0.36, 0.32, 0.29),
  tricorn: dome(0.1, 0.345, 0.12, 0.29), rivalTricorn: dome(0.1, 0.345, 0.12, 0.29), captain: drum(0.15, 0.36, 0.325, 0.345),
  lantern: dome(0.13, 0.358, 0.15, 0.265, 1.06), souwester: dome(0.14, 0.358, 0.15, 0.322, 1.06),
  bobble: dome(0.02, 0.38, 0, 0.374, 1.02), fisher: dome(0.03, 0.388, 0, 0.382, 1.02), lookout: dome(0.03, 0.39, 0, 0.385, 1.02),
  bandana: dome(0.07, 0.372, 0, 0.372, 1.02), barrete: { ...dome(-0.03, 0.37, 0.1, 0.4), flaps: 0.318 },
  furHood: { hood: true, rim: -9, sz: 1, at: (y) => Math.sqrt(Math.max(0, 0.38 ** 2 - y * y)) },
  saltPanner: dome(0.13, 0.35, 0.15, 0.27), millerCap: dome(0.09, 0.36, 0.17, 0.215, 1.03),
  circlet: ring(0.325, 0.03), flowerCrown: ring(0.3, 0.03), goggles: ring(0.322, 0.035), headband: ring(0.322, 0.035),
  // (a strip of paper stood round the head, open at the top: hair is held in as high as the strip goes, and is its own shape above it)
  crown: { open: true, low: true, sz: 1, at: (y) => 0.322 + INK + Math.max(0, -0.045 - y, y - 0.15) * 2.4 },
};
const SEAT_OF = { grandPith: 'pith', rivalTricorn: 'tricorn' };

/** How the hat `style` sits on hair, or null for none (a pencil behind the ear is no hat). `open`: worn round the head, the crown bare; `low`: it stands where a ponytail is tied, which is then tied lower. */
export function fitOf(style) {
  const F = FITS[style];
  return F ? { ...F, seat: { y: 0, z: 0, rx: 0, ...SEAT[SEAT_OF[style] || style] } } : null;
}

const _p = new THREE.Vector3();
/**
 * Press a piece of hair (head space, before the head is shaped) into the room its
 * hat leaves, in place, and drop what is then out of sight inside it: hidden hair
 * would still draw its ink. Returns null when nothing of it shows.
 */
export function pressHair(geo, fit) {
  if (!fit) return geo;
  const pos = geo.attributes.position, { y: sy, z: sz, rx } = fit.seat, c = Math.cos(rx), s = Math.sin(rx);
  // how far out hair may be at height y over the hat's own middle; below the rim it swells back out
  const room = (y) => (fit.open || y >= fit.rim ? fit.at(y) - INK : fit.at(fit.rim) - INK + (fit.rim - y) * 0.9);
  const mid = fit.open ? 0 : Math.max(0, fit.rim), hidden = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    // into the hat's own space: its seat undone
    const y0 = pos.getY(i) - HC - sy, z0 = pos.getZ(i) - sz;
    _p.set(pos.getX(i), y0 * c + z0 * s, -y0 * s + z0 * c);
    const inside = (k) => { const y = mid + (_p.y - mid) * k; return Math.hypot(_p.x * k, (_p.z * k) / fit.sz) <= room(y); };
    hidden[i] = fit.open ? 0 : fit.hood ? +(_p.z < 0.1) : +(_p.y > fit.rim + 0.06);
    const flap = fit.flaps && _p.y < fit.rim + 0.02 && _p.y > -0.32 && Math.abs(_p.z + 0.03) < 0.17;
    if (inside(1) && !flap) continue;
    if (!inside(1)) {
      let k = 0;
      if (fit.open) k = Math.min(1, room(_p.y) / Math.hypot(_p.x, _p.z / fit.sz));   // (straight in toward the head)
      else for (let n = 0, step = 0.5; n < 12; n++, step /= 2) if (inside(k + step)) k += step;
      _p.x *= k; _p.z *= k;
      if (!fit.open) _p.y = mid + (_p.y - mid) * k;
    }
    if (flap) _p.x = Math.max(-fit.flaps, Math.min(fit.flaps, _p.x));
    pos.setXYZ(i, _p.x, HC + sy + _p.y * c - _p.z * s, sz + _p.y * s + _p.z * c);
  }
  pos.needsUpdate = true;
  const kept = [];
  for (let i = 0; i < pos.count; i += 3) if (!(hidden[i] && hidden[i + 1] && hidden[i + 2])) kept.push(i);
  if (kept.length * 3 === pos.count) return geo;
  if (!kept.length) { geo.dispose(); return null; }
  for (const [name, a] of Object.entries(geo.attributes)) {
    const k = a.itemSize, out = new Float32Array(kept.length * 3 * k);
    kept.forEach((i, n) => out.set(a.array.subarray(i * k, (i + 3) * k), n * 3 * k));
    geo.setAttribute(name, new THREE.BufferAttribute(out, k));
  }
  return geo;
}

// ------------------------------------------------------------------- hats
/** Merge a hat's parts and set it on the head. */
const seat = (parts, style) => { const S = SEAT[style]; return group(parts, { ...S, y: HC + (S.y || 0) }); };

/**
 * A cocked hat: a round crown and one round brim, turned up against it on three
 * sides so that it comes to a point at the front and at each side of the back,
 * with braid along the edge.
 */
function cocked(base, dark, braid, extra) {
  // the brim at angle a (0 = front) and f of the way out: at the corners it runs out nearly level, between them it stands up
  const at = (a, f) => {
    const k = Math.abs(Math.cos(1.5 * a)) ** 1.6;   // 1 at a corner, 0 half way between two
    const r = 0.335 + f * (0.075 + 0.215 * k), y = 0.115 + (0.215 - 0.15 * k) * f ** (1 + 0.5 * k);
    return [r * Math.sin(a), y, r * Math.cos(a)];
  };
  const N = 60, M = 5;
  const sheet = (off) => {
    const pos = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, [x, y, z] = at(a, j / M);
      pos.push(x + Math.sin(a) * off, y - off * 0.6, z + Math.cos(a) * off);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const p = j * N + i, q = j * N + (i + 1) % N;
      idx.push(p, p + N, q, q, p + N, q + N);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const edge = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new THREE.Vector3(...at((i / 48) * TAU, 1))), true);
  return seat([
    part(sph(0.345, 22, 10, 0, TAU, 0, PI / 2), base, { y: 0.12, sy: 0.84 }),
    part(sheet(0), base),
    inward(part(sheet(0.022), dark)),
    part(new THREE.TubeGeometry(edge, 72, 0.016, 5, true), braid, { y: -0.004 }),
    ...extra,
  ], 'tricorn');
}

function pith(base, band, trim, extra = []) {
  return seat([
    part(sph(0.355, 20, 10, 0, TAU, 0, PI / 2), base, { y: 0.16, sy: 0.82, sz: 1.08 }),
    part(cyl(0.36, 0.362, 0.075, 20, true), band, { y: 0.195 }),
    part(cyl(0.53, 0.56, 0.03, 26), base, { y: 0.16, sz: 1.12 }),
    part(tor(0.545, 0.015, 4, 26), trim, { y: 0.16, rx: PI / 2, sy: 1.12 }),
    part(sph(0.045, 8, 6), band, { y: 0.46 }),
    part(cyl(0.02, 0.02, 0.06, 6), band, { y: 0.43 }),
    ...extra,
  ], 'pith');
}

export const HATS = {
  pith(c) {
    const h = c.hat;
    // the sand helmet keeps its original brim piping
    return pith(h.base, h.dark, h.id === 'sand' ? '#c9ad6e' : mix(h.base, h.dark, 0.25));
  },
  grandPith() {
    // An old field helmet: weathered khaki, a wrapped red puggaree whose tails
    // hang over the back of the brim, brass goggles strapped on the front, a
    // stitched patch and a dent. Same pith shape underneath, but it reads as
    // his from any angle.
    const base = '#b59c66', shade = '#8f7a4c', red = '#b03a2e', redDk = '#86281f';
    const BRASS = made('brass', '#c9973a'), GLASS = made('glass', '#9fe0ec'), STRAP = made('leather', '#4a3020');
    const dome = (dy) => 0.355 * Math.sqrt(1 - (dy / (0.355 * 0.82)) ** 2); // dome radius dy above its centre
    const parts = [
      part(sph(0.355, 20, 10, 0, TAU, 0, PI / 2), base, { y: 0.16, sy: 0.82, sz: 1.08 }),
      // the puggaree: two wraps of cloth, each a little proud of the last
      part(cyl(0.368, 0.372, 0.05, 20, true), red, { y: 0.185, sz: 1.08 }),
      part(cyl(0.352, 0.364, 0.045, 20, true), red, { y: 0.232, sz: 1.08 }),
      part(tor(0.366, 0.008, 3, 24), redDk, { y: 0.21, rx: PI / 2, sy: 1.08 }),
      // brim, with a darker, frayed-looking edge
      part(cyl(0.53, 0.56, 0.03, 26), base, { y: 0.16, sz: 1.12 }),
      part(tor(0.545, 0.017, 4, 26), shade, { y: 0.16, rx: PI / 2, sy: 1.12 }),
      // aged-brass vent on top
      part(sph(0.048, 8, 6), BRASS, { y: 0.455 }),
      part(cyl(0.024, 0.024, 0.06, 6), BRASS, { y: 0.43 }),
      // stitched patch on one side, a dent on the other
      part(box(0.11, 0.075, 0.02), shade, { x: 0.2, y: 0.33, z: -0.14, ry: -0.9, rx: 0.4 }),
      part(sph(0.06, 8, 6), shade, { x: -0.24, y: 0.34, z: -0.1, sx: 0.35, sz: 1.2, ry: 0.4, rz: 0.75 }),
    ];
    for (const s of [-1, 1]) parts.push(part(box(0.014, 0.012, 0.035), STRAP, { x: 0.2 + s * 0.03, y: 0.33 + s * 0.008, z: -0.14 + s * 0.035, ry: -0.9, rx: 0.4 }));
    // puggaree tails: lie along the back of the brim, then drop over its edge
    for (const s of [-1, 1]) {
      parts.push(
        part(box(0.07, 0.014, 0.24), red, { x: s * 0.05, y: 0.185, z: -0.5, ry: s * 0.18 }),
        part(box(0.065, 0.13, 0.014), red, { x: s * 0.075, y: 0.12, z: -0.625, rz: s * 0.12, rx: -0.15 }),
        part(box(0.067, 0.02, 0.018), redDk, { x: s * 0.08, y: 0.06, z: -0.635, rz: s * 0.12, rx: -0.15 }),
      );
    }
    // goggles resting on the front of the crown, on a strap round it
    const gy = 0.28, gr = dome(gy - 0.16);
    // the dome's surface faces up-and-forward here; the lenses face the same way
    const tilt = 0.55, ny = Math.sin(tilt), nz = Math.cos(tilt);
    parts.push(part(tor(gr + 0.006, 0.014, 4, 24), STRAP, { y: gy, rx: PI / 2, sy: 1.08 }));
    for (const s of [-1, 1]) {
      const x = s * 0.085, z = 1.08 * gr * Math.sqrt(1 - (x / gr) ** 2);
      const at = (d) => ({ x, y: gy + ny * d, z: z + nz * d });
      parts.push(
        part(cyl(0.06, 0.066, 0.04, 14), BRASS, { ...at(0.02), rx: PI / 2 - tilt }),
        part(cyl(0.046, 0.046, 0.012, 14), GLASS, { ...at(0.041), rx: PI / 2 - tilt }),
        part(tor(0.052, 0.011, 4, 14), made('brass', '#e0b860'), { ...at(0.042), rx: -tilt }),
        part(sph(0.014, 5, 4), '#ffffff', { ...at(0.05), x: x - 0.018, y: gy + ny * 0.05 + 0.012 }),
      );
    }
    parts.push(part(box(0.06, 0.02, 0.02), BRASS, { y: gy + ny * 0.03 + 0.005, z: 1.08 * gr + 0.012, rx: -0.55 }));
    return seat(parts, 'pith');
  },
  bobble(c) {
    // Grandma's knitted bobble hat: snug over the crown, a ribbed band turned up, and a cream bobble
    const h = c.hat;
    const parts = [
      part(sph(0.374, 20, 10, 0, TAU, 0, 1.42), h.base, { sx: 1.03, sz: 1.04 }),
      part(cyl(0.392, 0.396, 0.12, 22, true), h.dark, { y: 0.1, sz: 1.04 }),
      thin(part(tor(0.396, 0.014, 5, 24), h.base, { y: 0.1, rx: PI / 2, sy: 1.04 }), 0.4),
      part(sph(0.118, 12, 10), '#f4ecdc', { y: 0.43 }),
    ];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      parts.push(flat(part(box(0.016, 0.11, 0.012), h.base, { x: Math.sin(a) * 0.394, y: 0.1, z: Math.cos(a) * 0.394 * 1.04, ry: a })));
    }
    return seat(parts, 'bobble');
  },
  fisher(c) {
    // A castaway's thanks (rescue.js): a fisherman's knitted watch cap, snug and short, its ribbed cuff turned up twice
    const h = c.hat;
    const parts = [
      part(sph(0.382, 20, 10, 0, TAU, 0, 1.36), h.base, { sx: 1.03, sz: 1.04 }),
      part(cyl(0.398, 0.402, 0.15, 22, true), h.base, { y: 0.12, sz: 1.04 }),
      thin(part(tor(0.402, 0.016, 5, 24), h.dark, { y: 0.195, rx: PI / 2, sy: 1.04 }), 0.5),
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      parts.push(flat(part(box(0.012, 0.13, 0.012), h.dark, { x: Math.sin(a) * 0.399, y: 0.12, z: Math.cos(a) * 0.399 * 1.04, ry: a })));
    }
    return seat(parts, 'fisher');
  },
  bandana(c) {
    const h = c.hat;
    const parts = [
      part(sph(0.372, 20, 10, 0, TAU, 0, 1.32), h.base, { sx: 1.02, sz: 1.03 }),
      part(tor(0.36, 0.02, 4, 22), h.dark, { y: 0.092, rx: PI / 2 }),
      part(sph(0.06, 8, 6), h.dark, { y: 0.03, z: -0.41 }),
      part(cone(0.05, 0.18, 4), h.base, { x: 0.055, y: -0.075, z: -0.445, rx: PI + 0.3, rz: -0.4 }),
      part(cone(0.05, 0.16, 4), h.base, { x: -0.055, y: -0.065, z: -0.445, rx: PI + 0.25, rz: 0.4 }),
    ];
    // polka dots, printed on it
    for (const [a, t] of [[0.6, 0.5], [2.2, 0.7], [3.6, 0.45], [5.0, 0.75], [1.4, 0.95], [4.3, 1.0]]) {
      parts.push(flat(part(sph(0.038, 12, 6), '#fff8e7', { x: Math.sin(a) * Math.sin(t) * 0.375 * 1.02, y: Math.cos(t) * 0.375, z: Math.cos(a) * Math.sin(t) * 0.375 * 1.03, ry: a, rx: t, order: 'YXZ', sy: 0.12 })));
    }
    return seat(parts, 'bandana');
  },
  straw(c) {
    const straw = '#ebd27e', weave = '#c9ad5e';
    return seat([
      part(cyl(0.285, 0.322, 0.19, 22), straw, { y: 0.275 }),
      part(cyl(0.56, 0.58, 0.025, 28), straw, { y: 0.17 }),
      thin(part(tor(0.57, 0.015, 5, 28), weave, { y: 0.17, rx: PI / 2 }), 0.7),
      flat(part(tor(0.42, 0.006, 4, 28), weave, { y: 0.183, rx: PI / 2 })),
      part(cyl(0.32, 0.326, 0.055, 22, true), c.hat.base, { y: 0.212 }),
    ], 'straw');
  },
  tricorn(c) {
    const h = c.hat;
    return cocked(h.base, h.dark, GOLD, [
      part(sph(0.036, 10, 8), GOLD, { x: 0.35, y: 0.225, z: 0.2, sx: 0.5 }),
    ]);
  },
  rivalTricorn() {
    // Sable's hat: the tricorn in near-black with crimson piping, a crimson
    // cockade and a long cream plume swept back from the left side, so it
    // reads as theirs (not the tailor's) from the sailing camera.
    const red = '#b81f2e', redDk = '#8a1622', cream = '#fff4dc', creamDk = '#e6d6b4';
    const extra = [
      // the cockade on the left side, where the plume is pinned
      part(cyl(0.062, 0.062, 0.02, 12), red, { x: 0.362, y: 0.225, z: 0.2, rz: PI / 2 + 0.3, ry: -0.52, order: 'YXZ' }),
      part(sph(0.028, 8, 6), redDk, { x: 0.378, y: 0.23, z: 0.208 }),
    ];
    // the plume: overlapping tapered tufts arcing up and back, drooping at the tip
    const N = 6;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      extra.push(part(sph(0.075 * (1 - t * 0.55), 8, 6), i % 2 ? creamDk : cream, {
        x: 0.37 - t * 0.05, y: 0.3 + Math.sin(t * PI * 0.8) * 0.2, z: 0.16 - t * 0.58,
        sx: 0.55, sy: 0.9, sz: 1.9, rx: -0.7 + t * 1.5,
      }));
    }
    return cocked('#221c26', '#15111a', red, extra);
  },
  captain(c) {
    const h = c.hat;
    return seat([
      part(new THREE.LatheGeometry([[0, 0.366], [0.35, 0.365], [0.372, 0.35], [0.352, 0.315], [0.328, 0.226]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 26), h.base),   // the crown, wider at the top
      part(cyl(0.324, 0.32, 0.07, 26, true), made('leather', '#1f1e24'), { y: 0.2 }),
      part(peak(0.29, 0.43, 0.022), made('leather', '#1f1e24'), { y: 0.185, rx: 0.22 }),
      flat(part(tor(0.328, 0.012, 6, 26), GOLD, { y: 0.236, rx: PI / 2 })),
      thin(part(sph(0.04, 12, 8), GOLD, { y: 0.275, z: 0.334, sz: 0.5 }), 0.5),
    ], 'captain');
  },
  lantern() {
    // The ghost ship's keepsake: a dark, salt-stained sailor's cap with a short
    // peak, and clipped to the front of it, like a miner's lamp, a little
    // lantern that burns green.
    const cloth = '#2f4a4c', band = '#1c2e30', iron = made('iron', '#3d434a'), glass = '#8dffb9';
    const lz = 0.39, ly = 0.27; // against the front of the crown, just above the band
    return seat([
      part(sph(0.358, 20, 10, 0, TAU, 0, PI / 2), cloth, { y: 0.15, sy: 0.74, sz: 1.06 }),
      part(cyl(0.364, 0.368, 0.085, 20, true), band, { y: 0.195, sz: 1.06 }),
      part(peak(0.33, 0.45, 0.022), band, { y: 0.172, rx: 0.2 }),
      part(sph(0.035, 8, 6), band, { y: 0.415, sy: 0.6 }),
      // its bracket on the band, a carrying ring, a lid, green glass, a foot
      part(box(0.035, 0.02, 0.07), iron, { y: ly - 0.045, z: lz - 0.03 }),
      part(tor(0.018, 0.005, 4, 8), iron, { y: ly + 0.088, z: lz }),
      part(cone(0.05, 0.035, 6), iron, { y: ly + 0.06, z: lz }),
      part(cyl(0.04, 0.04, 0.075, 6), glass, { y: ly + 0.005, z: lz }),
      part(cyl(0.048, 0.04, 0.018, 6), iron, { y: ly - 0.04, z: lz }),
    ], 'lantern');
  },
  barrete(c) {
    // Madeira's barrete de orelhas, from the chest above the clouds (the ridge walk): a cone of
    // knitted wool with a tassel at its point, a band of pattern round the brow in the colour's
    // dark partner, and ear flaps that hang down over the ears and follow the head.
    const h = c.hat, knit = '#f3ead2';
    const prof = [[0.372, -0.01], [0.372, 0.08], [0.366, 0.15], [0.348, 0.22], [0.312, 0.29], [0.262, 0.355], [0.204, 0.415], [0.145, 0.465], [0.09, 0.51], [0.042, 0.55], [0, 0.57]];
    const crown = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 22);
    const parts = [
      part(crown, h.base),
      part(cyl(0.377, 0.379, 0.1, 22, true), h.dark, { y: 0.07 }),
      part(tor(0.374, 0.014, 4, 22), h.dark, { y: -0.01, rx: PI / 2 }),
      part(tor(0.364, 0.009, 4, 22), h.dark, { y: 0.155, rx: PI / 2 }),
      // the tassel at the point
      part(cyl(0.012, 0.016, 0.07, 5), h.dark, { y: 0.595, z: -0.01, rx: -0.3 }),
      part(sph(0.042, 8, 6), h.dark, { y: 0.635, z: -0.025 }),
    ];
    // the pattern: a row of little knitted diamonds round the band
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU, r = 0.38;
      parts.push(part(box(0.034, 0.034, 0.012), knit, { x: Math.sin(a) * r, y: 0.07, z: Math.cos(a) * r, ry: a, rz: PI / 4 }));
    }
    // the ear flaps, down over the ears from the cap's edge, a dark edge round each, and a tie
    for (const s of [-1, 1]) {
      parts.push(
        part(sph(0.15, 12, 8), h.base, { x: s * 0.36, y: -0.1, z: -0.03, sx: 0.26, sy: 1.15, sz: 0.82, rz: s * 0.14 }),
        part(sph(0.153, 12, 8, 0, TAU, PI * 0.62, PI * 0.38), h.dark, { x: s * 0.361, y: -0.1, z: -0.03, sx: 0.24, sy: 1.15, sz: 0.84, rz: s * 0.14 }),
        part(cyl(0.008, 0.008, 0.16, 4), h.dark, { x: s * 0.385, y: -0.34, z: -0.03, rz: s * 0.1 }),
        part(sph(0.026, 6, 4), h.dark, { x: s * 0.393, y: -0.42, z: -0.03 }),
      );
    }
    return seat(parts, 'barrete');
  },
  furHood() {
    const fur = '#f1e9da', hide = '#8a6a4a';
    return seat([
      part(sph(0.385, 32, 20, PI / 2 + 0.95, TAU - 1.9, 0, 2.86), hide, {}),
      part(tor(0.26, 0.07, 8, 22), fur, { z: 0.245, sy: 1.2 }),
      part(sph(0.075, 8, 6), hide, { x: 0.22, y: 0.3, z: -0.05 }),
      part(sph(0.075, 8, 6), hide, { x: -0.22, y: 0.3, z: -0.05 }),
      part(sph(0.04, 6, 4), fur, { x: 0.22, y: 0.31, z: 0.0 }),
      part(sph(0.04, 6, 4), fur, { x: -0.22, y: 0.31, z: 0.0 }),
    ], 'furHood');
  },
  souwester() {
    // An oilskin storm hat: a round crown, a short brim turned up at the front
    // and a long one sloping down over the back of the neck, to shed the rain.
    const oil = made('leather', '#e9b82c'), dark = made('leather', '#c2921c'), seam = '#a87c14';
    // The brim is a sheet with an upper and an under side that meet at the
    // rim. It leaves the crown level and curves down, so the back clears hair
    // tied behind the head before it falls away.
    const sheet = (under) => {
      const g = new THREE.RingGeometry(0.3, 1, 30, 5).rotateX(-PI / 2);
      const q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i), z = q.getZ(i), rr = Math.hypot(x, z);
        const back = (1 - z / rr) / 2;                     // 0 at the front, 1 at the back
        const r = 0.4 + 0.05 * (1 - back) ** 2 + 0.36 * back ** 1.6;
        const y = 0.05 * (1 - back) ** 2 * rr - 0.25 * back ** 1.4 * rr ** 2.4;
        q.setXYZ(i, x * r, y - (under ? 0.024 * (1 - rr ** 6) : 0), z * r);
      }
      g.computeVertexNormals();
      return g;
    };
    return seat([
      part(sph(0.358, 20, 10, 0, TAU, 0, PI / 2), oil, { y: 0.15, sy: 0.9, sz: 1.06 }),
      part(sheet(false), oil, { y: 0.185 }),
      inward(part(sheet(true), dark, { y: 0.185 })),
      part(tor(0.36, 0.016, 4, 22), dark, { y: 0.172, rx: PI / 2, sy: 1.06 }),
      // seams over the crown, front to back and side to side, and a button where they cross
      flat(part(new THREE.TorusGeometry(0.36, 0.008, 4, 20, PI), seam, { y: 0.15, ry: PI / 2, sy: 0.9, sx: 1.06 })),
      flat(part(new THREE.TorusGeometry(0.36, 0.008, 4, 20, PI), seam, { y: 0.15, sy: 0.9 })),
      part(sph(0.03, 8, 6), dark, { y: 0.476, sy: 0.6 }),
    ], 'souwester');
  },
  flowerCrown() {
    const parts = [part(tor(0.318, 0.025, 6, 30), '#5aa04a', { rx: PI / 2 })];
    const cols = ['#ff8fb0', '#fff8e7', '#ff7a5e', '#b79ce6', '#ff8fb0', '#ffd24a', '#fff8e7'];
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.55;
      const x = Math.sin(a) * 0.33, z = Math.cos(a) * 0.33;
      parts.push(
        part(sph(0.048, 8, 6), cols[i], { x, y: 0.02, z, sy: 0.7 }),
        part(sph(0.02, 6, 4), '#ffd24a', { x: x * 1.12, y: 0.03, z: z * 1.12 }),
        part(cone(0.025, 0.08, 3), '#4a8a3a', { x: Math.sin(a + 0.27) * 0.33, z: Math.cos(a + 0.27) * 0.33, ry: a, rz: PI / 2, order: 'YXZ' }),
      );
    }
    return seat(parts, 'flowerCrown');
  },
  goggles() {
    // Mount Cinderhorn's find: brass goggles with smoked glass, pushed up on
    // the forehead, on a leather strap round the head.
    const brass = made('brass', '#c9973a'), brass2 = made('brass', '#9a6f24'), leather = made('leather', '#4a3526'), glass = made('glass', '#2b3138'), shine = '#aeb9c4';
    const parts = [part(tor(0.348, 0.02, 5, 32), leather, { rx: PI / 2, sz: 1.6 })];
    for (const s of [-1, 1]) {
      const x = s * 0.1, z = 0.335;
      parts.push(
        part(cyl(0.078, 0.07, 0.075, 12), brass, { x, z: z + 0.03, rx: PI / 2 }),
        part(tor(0.078, 0.012, 5, 14), brass2, { x, z: z + 0.068 }),
        part(cyl(0.064, 0.064, 0.012, 12), glass, { x, z: z + 0.07, rx: PI / 2 }),
        part(sph(0.016, 6, 4), shine, { x: x - 0.025, y: 0.026, z: z + 0.078, sz: 0.4 }),
        part(box(0.03, 0.045, 0.02), brass2, { x: s * 0.185, z: z - 0.01, ry: s * 0.5 }),
      );
    }
    parts.push(part(box(0.06, 0.022, 0.022), brass2, { z: 0.385 }));
    return seat(parts, 'goggles');
  },
  circlet() {
    return seat([
      part(tor(0.345, 0.016, 6, 32), GOLD, { rx: PI / 2 }),
      part(sph(0.03, 8, 6), GOLD, { z: 0.35 }),
      part(new THREE.OctahedronGeometry(0.04), made('glass', '#3ff0d8'), { z: 0.37, sy: 1.4 }),
    ], 'circlet');
  },
  // the old crew's (outfit-crew.js)
  lookout: (c) => seat(CREW_HATS.lookout(c, { part, group }), 'lookout'),
  pencil: (c) => CREW_HATS.pencil(c, { part, group }, HC),
  // the towns' (outfit-town.js)
  saltPanner: () => seat(TOWN_HATS.saltPanner(), 'saltPanner'),
  millerCap: (c) => seat(TOWN_HATS.millerCap(c), 'millerCap'),
  headband: () => seat(TOWN_HATS.headband(), 'headband'),
  // won at a festival (outfit-festival.js)
  crown: () => seat(paperCrown(), 'crown'),
};
