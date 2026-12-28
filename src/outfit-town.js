// What waits by the benches at the top of the towns' ways up (Phase 22.6, town-tops.js), as wardrobe geometry:
// Port Haven's harbor scarf, Saltmarsh's salt-panner's hat, Driftwood Landing's net-mender's smock, Northwatch's
// watchman's cloak, Coralgate's coral brooch, Frostharbor's fur collar, Brightwater's red sash, Windrest's
// miller's cap, Rowanmouth's racing headband and Warmwell's quilted jacket. (Lanternfall's is a paper lantern for the mast:
// boat/mast-lantern.js; Lionhead's a lion-dog for the bow: boat/figureheads.js.) As outfit-crew.js: outfits.js
// and outfit-hats.js call in here and hand over their own helpers (`K`), so these are built as every other piece is.
import { part, flat, inward, cyl, sph, box, tor, mix, made, PI, TAU } from './outfit-kit.js';

// ------------------------------------------------------------------- hats
/** The hats' parts, for outfit-hats.js to seat. */
export const TOWN_HATS = {
  /** A wide straw hat with a round crown, its brim drooping a little and white with salt along the edge. */
  saltPanner() {
    const straw = '#e2cc86', weave = '#bfa45c', salt = '#fbf8f0';
    const parts = [
      part(sph(0.352, 22, 8, 0, TAU, 0, PI / 2), straw, { y: 0.15, sy: 0.78 }),
      part(cyl(0.36, 0.68, 0.075, 30, true), straw, { y: 0.142 }),
      inward(part(cyl(0.35, 0.676, 0.075, 30, true), weave, { y: 0.13 })),
      part(tor(0.68, 0.018, 5, 30), salt, { y: 0.102, rx: PI / 2 }),
      part(cyl(0.356, 0.362, 0.04, 22, true), made('leather', '#8a5a3a'), { y: 0.185 }),
      flat(part(tor(0.5, 0.007, 3, 30), weave, { y: 0.144, rx: PI / 2 })),
    ];
    // the salt, dried on in patches from the edge inward
    for (const [a, r, s] of [[0.3, 0.61, 1.3], [1.15, 0.6, 1], [1.9, 0.62, 1.5], [2.7, 0.59, 1.1], [3.5, 0.61, 1.4], [4.3, 0.6, 1], [5.05, 0.62, 1.35], [5.75, 0.6, 0.9]]) {
      parts.push(flat(part(sph(0.05, 8, 5), salt, { x: Math.sin(a) * r, y: 0.142 + (0.52 - r) * 0.234, z: Math.cos(a) * r, sx: s * 1.25, sy: 0.16, ry: a })));
    }
    return parts;
  },
  /** A miller's flat cap: a wide soft crown pulled down over a short peak, and flour on it. */
  millerCap(c) {
    const h = c.hat, flour = '#fffdf6';
    const parts = [
      part(sph(0.42, 24, 12), h.base, { y: 0.215, z: 0.015, sy: 0.44, sz: 1.06 }),
      part(cyl(0.368, 0.37, 0.07, 22, true), h.dark, { y: 0.115, sz: 1.04 }),
      part(cyl(0.44, 0.44, 0.026, 18, false, -0.95, 1.9), h.dark, { y: 0.13, z: 0.03, rx: 0.2 }),
      part(sph(0.032, 8, 6), h.dark, { y: 0.402, z: 0.015, sy: 0.6 }),
    ];
    // flour, wherever a hand has been
    for (const [a, t, s] of [[0.5, 0.95, 1.5], [-0.35, 0.75, 1.1], [1.6, 0.85, 1.2], [2.6, 0.7, 1.6], [3.7, 0.95, 1.2], [4.6, 0.6, 1.3], [5.2, 1.05, 0.9]]) {
      parts.push(flat(part(sph(0.05, 8, 5), mix(h.base, flour, 0.72), { x: Math.sin(a) * Math.sin(t) * 0.42, y: 0.215 + Math.cos(t) * 0.186, z: 0.015 + Math.cos(a) * Math.sin(t) * 0.445, sx: s, sy: 0.18, sz: s * 0.8, rx: Math.cos(a) * t * 0.5, rz: -Math.sin(a) * t * 0.5 })));
    }
    return parts;
  },
  /** Rowanmouth's racing headband: red cotton twisted into a rope round the head, knotted at the front, its two ends sticking up. */
  headband() {
    const RED = '#cf3a2f', DARK = '#a32a24', r = 0.348, n = 26, parts = [part(tor(r, 0.024, 5, 28), DARK, { rx: PI / 2 })];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      parts.push(part(sph(0.036, 7, 5), i % 2 ? RED : '#dc4f42', { x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a, rz: 0.62, sx: 1.55, sy: 0.72, sz: 0.82, order: 'YXZ' }));
    }
    parts.push(part(sph(0.052, 10, 7), RED, { z: r + 0.028, sx: 1.1, sz: 0.85 }));
    for (const s of [-1, 1]) parts.push(part(box(0.044, 0.125, 0.02), s > 0 ? RED : DARK, { x: s * 0.052, y: 0.062, z: r + 0.03, rz: s * -0.62, rx: -0.12 }));
    return parts;
  },
};

// ------------------------------------------------------------------- neck
/** The harbor scarf's colours: the blue of Port Haven's shutters, its white walls and its red roofs. */
export const HARBOR = { base: '#3f6fae', dark: '#2d5287', cream: '#f6efdd', red: '#d2553c' };

/** Its tail, striped down to a fringe: the two pieces outfits.js hangs from the knot. Their own bones' space. */
export function harborTail(tail1, tail2) {
  const H = HARBOR, stripe = (T, z, col, w) => T.push(part(box(w + 0.004, 0.033, 0.026), col, { z }));
  tail1.push(part(box(0.115, 0.029, 0.27), H.base, { z: 0.135 }));
  stripe(tail1, 0.09, H.cream, 0.115); stripe(tail1, 0.19, H.red, 0.115);
  tail2.push(part(box(0.11, 0.028, 0.23), H.base, { z: 0.115 }));
  stripe(tail2, 0.04, H.cream, 0.11); stripe(tail2, 0.13, H.red, 0.11); stripe(tail2, 0.175, H.cream, 0.11);
  for (let i = -2; i <= 2; i++) tail2.push(part(box(0.012, 0.014, 0.05), i % 2 ? H.cream : H.red, { x: i * 0.022, z: 0.25 }));
}

/** The watchman's cloak: grey wool over the shoulders, closed with an iron clasp, and down the back to the knee. Torso space. */
export function watchCloak(T, hem, K, chest) {
  const { R, yoke } = K, WOOL = '#7f858e', DARK = '#565c66', IRON = made('iron', '#3b3f46'), r = chest + 0.045;
  T.push(
    yoke(WOOL, [0.4, r, 0.245], 0.34),
    part(cyl(r, r + 0.012, 0.11, 24, true, 0.34, TAU - 0.68), WOOL, { y: 0.345 }),
    flat(part(cyl(r + 0.012, r + 0.016, 0.024, 24, true, 0.34, TAU - 0.68), DARK, { y: 0.302 })),
    part(tor(0.12, 0.034, 6, 18), DARK, { y: 0.582, rx: PI / 2 }),                    // its collar, turned up
  );
  // the clasp: two iron studs and the chain between them
  for (const s of [-1, 1]) T.push(part(sph(0.022, 8, 6), IRON, { ...K.onBody((y) => r * Math.sqrt(Math.max(0, 1 - ((y - 0.4) / 0.245) ** 2)), s * 0.4, 0.51, 0.012), sz: 0.6 }));
  T.push(K.band(IRON, (y) => r * Math.sqrt(Math.max(0, 1 - ((y - 0.4) / 0.245) ** 2)), [[-0.4, 0.51], [0, 0.488], [0.4, 0.51]], 0.014, 0.014, 4));
  // the back of it, hanging clear of whatever is worn below the belt, wider as it goes
  const out = [];
  for (let i = 0, m = 0; i <= 80; i++) { m = Math.max(m, R(0.4 - i * 0.01, PI) + 0.03); out.push(Math.max(m, r + 0.02 + i * 0.0013)); }
  const fall = (y) => { const f = Math.min(79.99, Math.max(0, (0.4 - y) / 0.01)), i = Math.floor(f); return out[i] + (out[i + 1] - out[i]) * (f - i); };
  const sheet = (col, y0, y1, th) => {
    const g = cyl(1, 1, y0 - y1, 14, true, PI - 0.9, 1.8).translate(0, (y0 + y1) / 2, 0), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const f = fall(P.getY(i)) + th; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); }
    return part(g, col);
  };
  T.push(sheet(WOOL, 0.36, 0.0, 0.014), inward(sheet(DARK, 0.36, 0.0, 0.004)));
  hem.push(sheet(WOOL, 0.0, -0.36, 0.014), inward(sheet(DARK, 0.0, -0.36, 0.004)), flat(sheet(DARK, -0.325, -0.361, 0.018)));
}

/** The fur collar: a thick brown ruff lying on the shoulders, tied in front with a leather thong. Torso space. */
export function furCollar(T, K) {
  const FUR = '#7d5b41', TIP = '#a98662', THONG = made('leather', '#4a3020');
  T.push(K.cord(FUR, K.R, 0.5, 0.062, 0.585), part(tor(0.105, 0.04, 6, 18), FUR, { y: 0.61, rx: PI / 2 }));
  // tufts, lighter at the tips, all the way round
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * TAU - PI, k = Math.min(1, Math.abs(a) / 1.45), y = 0.5 + 0.085 * k * k * (3 - 2 * k);
    if (Math.abs(a) > 0.2) T.push(part(sph(0.044, 7, 5), i % 2 ? TIP : FUR, { ...K.onBody(K.R, a, y + (i % 3 - 1) * 0.026, 0.068), sy: 1.3 }));
  }
  T.push(part(sph(0.024, 8, 6), THONG, { ...K.onBody(K.R, 0, 0.475, 0.09), sx: 1.3 }));
  for (const s of [-1, 1]) T.push(part(cyl(0.007, 0.006, 0.13, 5), THONG, { ...K.onBody(K.R, s * 0.09, 0.405, 0.05), rz: s * 0.2 }));
}

// ------------------------------------------------------------------- tops
/** How the net-mender's smock hangs: loose, from the shoulders to over the hips. */
export const SMOCK = { top: 0.5, hem: -0.09, r0: 0.236, r1: 0.294 };
const smockR = (y) => SMOCK.r0 + (SMOCK.r1 - SMOCK.r0) * (SMOCK.top - y) / (SMOCK.top - SMOCK.hem);

/** The smock's body (its sleeves are the jumper's, in outfits.js): canvas in your colour, laced at the neck, patched with six wrecks' sailcloth. Torso space. */
export function smock(T, hem, tc, K) {
  const { R, patch, drape } = K, S = SMOCK, STITCH = '#3a3430';
  T.push(
    part(cyl(S.r0, smockR(0.02), S.top - 0.02, 26), tc.base, { y: (S.top + 0.02) / 2 }),
    part(sph(S.r0, 26, 8, 0, TAU, 0, PI / 2), tc.base, { y: S.top, sy: 0.5 }),
    part(tor(0.092, 0.02, 5, 16), tc.dark, { y: 0.575, rx: PI / 2 }),
    // the slit at the neck, and its lacing
    flat(K.band(tc.dark, R, [[0, 0.57], [0, 0.42]], 0.036, 0.004, 5)),
  );
  for (const y of [0.445, 0.485, 0.525]) T.push(flat(K.band('#efe7d6', R, [[-0.13, y - 0.012], [0.13, y + 0.012]], 0.012, 0.011, 2)), flat(K.band('#efe7d6', R, [[-0.13, y + 0.012], [0.13, y - 0.012]], 0.012, 0.012, 2)));
  hem.push(
    drape(smockR(0.025), S.r1, 0.025, S.hem, tc.base),
    inward(drape(smockR(0.025) - 0.006, S.r1 - 0.006, 0.025, S.hem, tc.dark)),
    flat(drape(smockR(S.hem + 0.03) + 0.004, S.r1 + 0.004, S.hem + 0.03, S.hem - 0.001, tc.dark, { rows: 1 })),
  );
  // the patches: [colour, round the body, middle height, half width (rad), half height, tilt]
  for (const [col, a, y, w, h, t] of [['#b9533f', 0.62, 0.21, 0.27, 0.062, 0.12], ['#e9dfc4', -0.58, 0.33, 0.23, 0.055, -0.1], ['#4d7396', -0.72, 0.14, 0.25, 0.05, 0.14], ['#c9a24a', 2.55, 0.33, 0.29, 0.065, -0.12], ['#6f8f6a', -2.65, 0.19, 0.31, 0.06, 0.1], ['#8a6a92', PI, 0.42, 0.24, 0.04, 0.05]]) {
    const at = (u, v, k = 1.2) => [a + u * w * k + (v - 0.5) * t, y + h * k - v * 2 * h * k + u * t * 0.16];
    T.push(flat(patch(STITCH, R, (u, v) => at(u, 0.5 + (v - 0.5) * 1.18, 1.32), 0.006, 6, 4)), flat(patch(col, R, at, 0.011, 6, 4)));
  }
}

/** How the fisher's quilted jacket hangs: snug and thick, to the hips. */
export const QUILTED = { top: 0.5, hem: -0.1, r0: 0.244, r1: 0.292 };
const quiltR = (y) => QUILTED.r0 + (QUILTED.r1 - QUILTED.r0) * (QUILTED.top - y) / (QUILTED.top - QUILTED.hem);

/** The quilted jacket's body (its sleeves are the jumper's, in outfits.js): your colour stitched in diamonds, crossed over at the front with a broad pale edge, and tied at the side. Torso space. */
export function quilted(T, hem, tc, sc, K) {
  const { R, drape, band } = K, S = QUILTED, LOW = S.hem + 0.012, n = 14, step = TAU / n, up = S.top - 0.03, k = (up - 0.03) / step / 0.62;
  T.push(
    part(cyl(S.r0, quiltR(0.02), S.top - 0.02, 26), tc.base, { y: (S.top + 0.02) / 2 }),
    part(sph(S.r0, 26, 8, 0, TAU, 0, PI / 2), tc.base, { y: S.top, sy: 0.5 }),
  );
  hem.push(
    drape(quiltR(0.025), S.r1, 0.025, S.hem, tc.base),
    inward(drape(quiltR(0.025) - 0.006, S.r1 - 0.006, 0.025, S.hem, tc.dark)),
    flat(drape(quiltR(S.hem + 0.035) + 0.005, S.r1 + 0.005, S.hem + 0.035, S.hem - 0.002, sc.base, { rows: 1 })),
  );
  // the stitching: slantwise both ways, from the shoulders to the hem
  const lean = (up - 0.03) / k;
  for (let i = 0; i < n; i++) for (const s of [1, -1]) {
    const a = (i + 0.5) * step;
    T.push(flat(band(tc.dark, R, [[a, up], [a + s * lean, 0.03]], 0.009, 0.004, 7)));
    hem.push(flat(band(tc.dark, R, [[a + s * lean, 0.03], [a + s * lean * (1 + (0.03 - LOW) / (up - 0.03)), LOW]], 0.009, 0.004, 3)));
  }
  // the edge: round the neck and down across the front, the left side over the right
  T.push(
    part(tor(0.098, 0.03, 6, 18), sc.base, { y: 0.568, rx: PI / 2 }),
    flat(band(sc.base, R, [[-0.42, 0.545], [-0.2, 0.44], [0.1, 0.36]], 0.062, 0.009, 8)),
    flat(band(sc.base, R, [[0.42, 0.545], [0.1, 0.36], [-0.32, 0.2], [-0.62, 0.03]], 0.066, 0.013, 14)),
  );
  hem.push(flat(band(sc.base, R, [[-0.62, 0.03], [-0.74, LOW]], 0.066, 0.013, 3)));
  // tied at the side: a knot and its two ends
  const at = K.onBody(R, -0.72, 0.13, 0.012);
  T.push(part(sph(0.021, 8, 6), sc.dark, at));
  for (const s of [-1, 1]) T.push(flat(band(sc.dark, R, [[-0.72, 0.128], [-0.72 + s * 0.09, 0.04]], 0.018, 0.016, 3)));
}

// ----------------------------------------------------------------- extras
/** The coral brooch: a pink branch on a gold pin, high on the left of the chest. A solid thing, facing out from the clothes. Torso space. */
export function coralBrooch(T, K) {
  const { R, bodyWidth, bodyDepth } = K, PINK = made('shell', '#f0857f'), PALE = made('shell', '#f8b3a6'), GOLD = made('brass', '#e9bd4a'), a = 0.6, y = 0.42;
  const r = R(y) + 0.006, x = r * Math.sin(a) * bodyWidth(y), z = r * Math.cos(a) * bodyDepth(y);
  // a stem, and its branches: [x, y, length, lean]
  const parts = [part(cyl(0.006, 0.006, 0.09, 6), GOLD, { y: -0.03, z: 0.004, rz: PI / 2 - 0.3 }), part(sph(0.01, 6, 5), GOLD, { x: 0.043, y: -0.017, z: 0.004 })];
  for (const [bx, by, l, t, w] of [[0, 0, 0.1, 0.05, 0.012], [-0.018, 0.02, 0.055, 0.75, 0.009], [0.02, 0.012, 0.06, -0.7, 0.009], [-0.036, 0.05, 0.03, 0.15, 0.007], [0.04, 0.045, 0.034, -0.1, 0.007], [0.012, 0.05, 0.036, -0.5, 0.007]]) {
    parts.push(part(cyl(w * 0.7, w, l, 6), PINK, { x: bx, y: by, z: 0.014, rz: t }), part(sph(w * 0.95, 6, 5), PALE, { x: bx - Math.sin(t) * l * 0.5, y: by + Math.cos(t) * l * 0.5, z: 0.014 }));
  }
  T.push(K.rigid(K.group(parts, { x, y, z, ry: Math.atan2(x, z), rx: -0.1, s: 1.25, order: 'YXZ' })));
}

/** The red sash: wound twice round the waist over whatever is worn, knotted at the left hip, its two ends hanging. Torso space. */
export function redSash(T, hem, K) {
  const { patch, band } = K, RED = '#cf3a2f', DARK = '#a32a24', KNOT = 1.15;
  // (wherever nothing is worn below the belt there is still the hip under it)
  const over = (y, a) => Math.max(K.R(y, a), y < 0.14 ? 0.246 : 0) + 0.004;
  const round = (y0, dip) => Array.from({ length: 13 }, (_, i) => { const a = KNOT + (i / 12) * TAU; return [a, y0 + dip * Math.cos(a - KNOT)]; });
  T.push(band(RED, over, round(0.135, -0.012), 0.07, 0.02, 3), band(DARK, over, round(0.092, 0.006), 0.045, 0.026, 3));
  T.push(part(sph(0.036, 10, 8), RED, { ...K.onBody(over, KNOT, 0.115, 0.03), sy: 1.2, sz: 0.8 }));
  const low = (y, a) => Math.max(over(y, a), 0.262);
  for (const [a, y1, col, th] of [[KNOT - 0.13, -0.2, RED, 0.022], [KNOT + 0.16, -0.14, DARK, 0.016]]) {
    const end = (y0, yy, c, t) => patch(c, low, (u, v) => [a + u * (0.09 + 0.05 * (y0 === 0.02 ? v : 0)), y0 + (yy - y0) * v], t, 4, 6);
    T.push(end(0.1, 0.01, col, th));
    hem.push(end(0.02, y1, col, th), inward(end(0.02, y1, DARK, th - 0.012)), flat(end(y1 + 0.03, y1, '#f0c14b', th + 0.004)));
  }
}
