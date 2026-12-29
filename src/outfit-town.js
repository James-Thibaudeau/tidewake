// What waits by the benches at the top of the towns' ways up (Phase 22.6, town-tops.js), as wardrobe geometry:
// Port Haven's harbor scarf, Saltmarsh's salt-panner's hat, Driftwood Landing's net-mender's smock, Northwatch's
// watchman's cloak, Coralgate's coral brooch, New Saltmarsh's spoon pin, Frostharbor's fur collar, Brightwater's red sash, Windrest's
// miller's cap, Rowanmouth's racing headband and Warmwell's quilted jacket. (Lanternfall's is a paper lantern for the mast:
// boat/mast-lantern.js; Lionhead's a lion-dog for the bow: boat/figureheads.js.) outfits.js, outfit-worn.js and
// outfit-hats.js call in here; what is worn on the body is laid on the clothes' surface (`W`: outfit-cloth.js).
import * as THREE from 'three';
import { part, flat, thin, inward, peak, cyl, sph, box, tor, mix, made, PI, TAU } from './outfit-kit.js';
import { Cloth, SHAPE, HEM_Y, NECK_TOP, cordY, looseBody, rigid, sstep, tailStrip } from './outfit-cloth.js';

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
      part(peak(0.33, 0.46, 0.026), h.dark, { y: 0.13, z: 0.03, rx: 0.2 }),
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

/** Its tail, `len` long, striped down to a fringe. */
export function harborTail(len) {
  const H = HARBOR, bands = [[0.09, H.cream], [0.19, H.red], [0.3, H.cream], [0.39, H.red], [0.435, H.cream]].map(([z, col]) => [z - 0.013, z + 0.013, col]);
  const parts = tailStrip(len, 0.115, 0.11, 0.029, H.base, bands);
  for (let i = -2; i <= 2; i++) parts.push(thin(part(box(0.012, 0.014, 0.05), i % 2 ? H.cream : H.red, { x: i * 0.022, z: len + 0.02 }), 0.5));
  return parts;
}

/**
 * The watchman's cloak: grey wool over the shoulders and the tops of the arms, closed with an iron clasp, and down
 * the back to the knee in folds. Gives back the surface with it on. `mantle` and `capeSleeves` are outfit-worn.js's.
 */
export function watchCloak(B, p, W, { mantle, capeSleeves, FOLDS }) {
  const WOOL = '#7f858e', DARK = '#565c66', IRON = made('iron', '#3b3f46'), M = mantle(W, 0.034), T = B.torso;
  const OPEN = 0.34, SIDE = PI - 0.95, HEM = 0.3, FOOT = -0.36;   // its front edges; where its back begins; how low it comes over the chest and behind
  const inside = { off: 0, th: 0.009, lining: DARK, rim: 0.7 };
  // over the shoulders, cut off level at the chest: each side, and between them the back, which goes on down
  for (const [a0, a1, edges] of [[OPEN, SIDE, 'lb'], [TAU - SIDE, TAU - OPEN, 'rb']]) {
    T.push(
      M.shell(WOOL, { y0: NECK_TOP, y1: HEM, a0, a1, rows: 9, seg: 12, edges, ...inside }),
      M.shell(DARK, { y0: HEM + 0.026, y1: HEM + 0.002, a0, a1, seg: 12, off: 0.003, ink: 0 }),
    );
  }
  const wide = (y) => 0.95 - 0.12 * sstep(HEM, 0.12, y) + 0.2 * sstep(0.1, FOOT, y);
  const fall = (y0, y1) => (u, v) => { const y = y0 + (y1 - y0) * v; return [PI + (u * 2 - 1) * wide(y), y]; };
  T.push(
    M.shell(WOOL, { y0: NECK_TOP, y1: HEM, a0: SIDE, a1: TAU - SIDE, rows: 9, seg: 24, ...inside, edges: '' }),
    M.sheet(WOOL, fall(HEM, HEM_Y), { nu: 24, nv: 7, edges: 'lr', ...inside }),
  );
  B.hem.push(
    M.sheet(WOOL, fall(HEM_Y, FOOT), { nu: 24, nv: 9, edges: 'lrb', ...inside }),
    M.sheet(DARK, fall(FOOT + 0.036, FOOT + 0.002), { nu: 24, nv: 1, off: 0.003, ink: 0 }),
  );
  // a crease down each of its folds
  for (const k of [-3, -1, 1, 3]) {
    const a = PI + k * PI / FOLDS, CREASE = mix(WOOL, DARK, 0.6);
    T.push(M.band(CREASE, [[a, 0.2 - 0.02 * Math.abs(k)], [a, HEM_Y]], 0.008, 0.002, { ink: 0 }));
    B.hem.push(M.band(CREASE, [[a, HEM_Y], [a, FOOT + 0.036]], 0.011, 0.002, { ink: 0 }));
  }
  capeSleeves(B, p, WOOL, DARK, DARK);
  T.push(part(tor(0.12, 0.034, 8, 24), DARK, { y: 0.59, rx: PI / 2 }));   // its collar, turned up
  // the clasp: two iron studs and the chain between them
  const chain = [];
  for (let i = 0; i <= 10; i++) { const a = -0.42 + 0.084 * i; chain.push(M.point(a, 0.5 - 0.03 * Math.cos((a / 0.42) * PI / 2), 0.006)); }
  T.push(rigid(thin(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chain), 20, 0.0065, 6), IRON), 0.4)));
  for (const s of [-1, 1]) T.push(M.stud(IRON, s * 0.44, 0.5, 0.022, { off: 0.004, ink: 0.5 }));
  return new Cloth((y, a = PI) => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), r = W.R(y, a);
    const k = y > HEM - 0.02 ? sstep(OPEN - 0.14, OPEN - 0.02, d) : sstep(PI - wide(y) - 0.14, PI - wide(y) - 0.02, d);
    return Math.max(r, r + (M.R(y, a) - r) * k);
  });
}

/** The fur collar: a thick brown ruff lying on the shoulders, tied in front with a leather thong. Torso space. */
export function furCollar(T, W) {
  const FUR = '#7d5b41', TIP = '#a98662', DEEP = '#6a4b34', THONG = made('leather', '#4a3020'), th = 0.05, off = 0.032, low = 0.505, high = 0.58;
  T.push(W.cord(FUR, low, th, { high, off, sides: 9 }), part(tor(0.105, 0.04, 8, 22), DEEP, { y: 0.605, rx: PI / 2 }));
  // tufts lying over one another all the way round it, three rows, combed outward and down
  const n = 22;
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) {
    const a = ((i + (row % 2) * 0.5) / n) * TAU - PI, f = [-0.75, 0.1, 0.9][row], y = cordY(a, low, high);
    const N = W.normal(a, y), D = new THREE.Vector3(0, -1, 0).addScaledVector(N, N.y).normalize(), out = N.clone().multiplyScalar(Math.cos(f)).addScaledVector(D, Math.sin(f));
    const q = W.point(a, y, off).addScaledVector(out, th * 0.86), g = part(sph(0.03, 7, 5), [TIP, FUR, DEEP, FUR][(i + row * 2) % 4], { sx: 0.95, sy: 1.35, sz: 0.62 });
    // (its length down the ruff, its flat side to it)
    const down = D.multiplyScalar(Math.cos(f)).addScaledVector(N, -Math.sin(f)).normalize(), across = new THREE.Vector3().crossVectors(down, out);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(across.negate(), down.negate(), out).setPosition(q));
    T.push(rigid(thin(g, 0.45)));
  }
  // the thong: a knot, and its two ends hanging
  const ends = [thin(part(sph(0.021, 10, 8), THONG, { z: 0.006, sx: 1.3 }), 0.6)];
  for (const s of [-1, 1]) ends.push(thin(part(cyl(0.0075, 0.006, 0.12, 6), THONG, { x: s * 0.02, y: -0.06, z: 0.006, rz: s * 0.2 }), 0.5));
  T.push(W.hang(ends, 0.482, { half: 0.03, drop: 0.12, off: 0.086 }));
}

// ------------------------------------------------------------------- tops
/** The net-mender's smock's body (its sleeves are the jumper's, in outfits.js): canvas in your colour, laced at the neck, patched with six wrecks' sailcloth. Torso space. */
export function smock(T, hem, tc, open) {
  const S = SHAPE.smock, STITCH = '#3a3430', LACE = '#efe7d6', G = looseBody(T, hem, S, tc.base, tc.dark);
  if (open) T.push(G.collar(tc.dark, 0.609, 0.016));
  T.push(
    // the slit at the neck, and its lacing
    G.band(tc.dark, [[0, 0.6], [0, 0.42]], 0.024, 0.003, { ink: 0 }),
  );
  for (const y of [0.445, 0.485, 0.525]) for (const s of [-1, 1]) T.push(G.band(LACE, [[-0.13, y - s * 0.012], [0.13, y + s * 0.012]], 0.009, 0.006 + s * 0.001, { ink: 0 }));
  hem.push(G.shell(tc.dark, { y0: S.hem + 0.03, y1: S.hem + 0.002, off: 0.003, ink: 0 }));
  // the patches: [colour, round the body, middle height, half width (rad), half height, tilt]
  for (const [col, a, y, w, h, t] of [['#b9533f', 0.62, 0.21, 0.27, 0.062, 0.12], ['#e9dfc4', -0.58, 0.33, 0.23, 0.055, -0.1], ['#4d7396', -0.72, 0.14, 0.25, 0.05, 0.14], ['#c9a24a', 2.55, 0.33, 0.29, 0.065, -0.12], ['#6f8f6a', -2.65, 0.19, 0.31, 0.06, 0.1], ['#8a6a92', PI, 0.42, 0.24, 0.04, 0.05]]) {
    const at = (u, v, k = 1) => { const du = (u * 2 - 1) * k, dv = (v * 2 - 1) * k; return [a + du * w + dv * t * 0.5, y - dv * h + du * t * 0.1]; };
    T.push(G.sheet(STITCH, (u, v) => at(u, v, 1.1), { nu: 5, nv: 4, off: 0.004, ink: 0 }), G.sheet(col, at, { nu: 5, nv: 4, off: 0.007, ink: 0 }));
  }
}

// The quilted jacket's left edge, from the neck down across the front: [angle, height]
const QUILT_EDGE = [[0.5, 0.592], [0.4, 0.54], [0.1, 0.36], [-0.32, 0.2], [-0.62, HEM_Y], [-0.76, SHAPE.quilted.hem + 0.004]];
/** Where round the body that edge is at height `y`. */
export function quiltEdge(y) {
  let i = 1;
  while (i < QUILT_EDGE.length - 1 && y < QUILT_EDGE[i][1]) i++;
  const [a, h] = QUILT_EDGE[i - 1], [b, l] = QUILT_EDGE[i];
  return a + (b - a) * Math.min(1, Math.max(0, (h - y) / (h - l)));
}

/** The fisher's quilted jacket's body (its sleeves are the jumper's, in outfits.js): your colour stitched in diamonds, crossed over at the front with a broad pale edge, and tied at the side. Torso space. */
export function quilted(T, hem, tc, sc, tied, open) {
  const S = SHAPE.quilted, EDGE = mix(sc.base, sc.dark, 0.3), LOW = S.hem + 0.035, G = looseBody(T, hem, S, tc.base, tc.dark), n = 14, step = TAU / n, up = S.top - 0.02, k = (up - HEM_Y) / step / 0.62;
  hem.push(G.shell(EDGE, { y0: LOW, y1: S.hem + 0.002, off: 0.004, ink: 0 }));
  // the stitching: slantwise both ways, from the shoulders to the hem
  const lean = (up - HEM_Y) / k;
  for (let i = 0; i < n; i++) for (const s of [1, -1]) {
    const a = (i + 0.5) * step, low = a + s * lean;
    T.push(G.band(tc.dark, [[a, up], [low, HEM_Y]], 0.007, 0.0025, { ink: 0 }));
    hem.push(G.band(tc.dark, [[low, HEM_Y], [low + s * lean * (HEM_Y - LOW) / (up - HEM_Y), LOW]], 0.007, 0.0025, { ink: 0 }));
  }
  // the edge: round the neck and down across the front, the left side over the right
  if (open) T.push(G.collar(EDGE, 0.604, 0.021, { ink: 0.6 }));
  T.push(
    G.band(EDGE, [[-0.5, 0.592], [-0.4, 0.54], [-0.2, 0.44], [0.08, 0.36]], 0.054, 0.007, { ink: 0 }),
    G.band(EDGE, QUILT_EDGE.slice(0, 5), 0.056, 0.0105, { curve: true, edges: 'lr', ink: 0.35 }),
  );
  hem.push(G.band(EDGE, QUILT_EDGE.slice(4), 0.056, 0.0105, { edges: 'lr', ink: 0.35 }));
  // tied at the side: a knot and its two ends (under an apron or a sash it doesn't show)
  if (tied) return;
  for (const s of [-1, 1]) T.push(G.band(sc.dark, [[-0.66, 0.13], [-0.66 + s * 0.1, 0.05]], 0.016, 0.013, { ink: 0.3 }));
  T.push(G.stud(sc.dark, -0.66, 0.132, 0.02, { off: 0.014, sz: 0.8, ink: 0.4 }));
}

// ----------------------------------------------------------------- extras
/** The coral brooch: a pink branch on a gold pin, high on the left of the chest. `W` is what it is pinned to. Torso space. */
export function coralBrooch(T, W) {
  const PINK = made('shell', '#f0857f'), PALE = made('shell', '#f8b3a6'), GOLD = made('brass', '#e9bd4a');
  // a stem, and its branches: [x, y, length, lean]
  const parts = [thin(part(cyl(0.006, 0.006, 0.09, 6), GOLD, { y: -0.03, z: 0.007, rz: PI / 2 - 0.3 }), 0.35), thin(part(sph(0.01, 8, 6), GOLD, { x: 0.043, y: -0.017, z: 0.008 }), 0.35)];
  for (const [bx, by, l, t, w] of [[0, 0, 0.1, 0.05, 0.012], [-0.018, 0.02, 0.055, 0.75, 0.009], [0.02, 0.012, 0.06, -0.7, 0.009], [-0.036, 0.05, 0.03, 0.15, 0.007], [0.04, 0.045, 0.034, -0.1, 0.007], [0.012, 0.05, 0.036, -0.5, 0.007]]) {
    parts.push(thin(part(cyl(w * 0.7, w, l, 7), PINK, { x: bx, y: by, z: 0.014, rz: t }), 0.4), thin(part(sph(w * 0.95, 7, 5), PALE, { x: bx - Math.sin(t) * l * 0.5, y: by + Math.cos(t) * l * 0.5, z: 0.014 }), 0.4));
  }
  T.push(W.pin(parts, 0.56, 0.41, { s: 1.15 }));
}

/** The spoon pin: one of the refugees' spoons, its bowl down and out, the handle bent round into a loop at the top and its end brought back over the stem. Torso space. */
export function spoonPin(T, W) {
  const TIN = made('iron', '#c3cad0'), DEEP = made('iron', '#8d969e'), GOLD = made('brass', '#e9bd4a');
  const parts = [
    // (the pin it is held by, showing at either side)
    thin(part(cyl(0.006, 0.006, 0.12, 6), GOLD, { y: 0.03, z: 0.007, rz: PI / 2 }), 0.35), thin(part(sph(0.011, 8, 6), GOLD, { x: 0.06, y: 0.03, z: 0.008 }), 0.35),
    // the bowl, hollow side out
    thin(part(sph(0.036, 14, 9), TIN, { y: -0.062, z: 0.012, sy: 1.35, sz: 0.36 }), 0.5), flat(part(sph(0.026, 12, 7), DEEP, { y: -0.06, z: 0.022, sy: 1.35, sz: 0.2 })),
    thin(part(cyl(0.0075, 0.011, 0.085, 7), TIN, { y: 0.024, z: 0.016 }), 0.45),
    // the handle: up, round to the left and back across itself, flattened out at its end
    thin(part(new THREE.TorusGeometry(0.026, 0.0075, 6, 16, PI * 1.45), TIN, { x: -0.026, y: 0.066, z: 0.017 }), 0.45),
    thin(part(cyl(0.014, 0.0075, 0.052, 7), TIN, { x: 0.004, y: 0.032, z: 0.026, rz: -PI * 0.42, sz: 0.55 }), 0.45),
  ];
  T.push(W.pin(parts, 0.56, 0.41, { s: 1.15, rz: -0.5 }));
}

/** The red sash: wound twice round the waist over whatever is worn, knotted at the left hip, its two ends hanging. Torso space. */
export function redSash(T, hem, W) {
  const RED = '#cf3a2f', DARK = '#a32a24', KNOT = 1.05;
  // (level over the belt and the hems near it: it is wound round all of them)
  const G = new Cloth((y, a) => Math.max(W.R(y, a), y < 0.16 ? Math.max(W.R(0.11, a), W.R(0.14, a)) : 0));
  const round = (y0, dip) => Array.from({ length: 41 }, (_, i) => { const a = KNOT + (i / 40) * TAU; return [a, y0 + dip * Math.cos(a - KNOT)]; });
  T.push(G.band(RED, round(0.138, -0.012), 0.062, 0.01, { edges: 'lr', ink: 0.7 }), G.band(DARK, round(0.096, 0.006), 0.042, 0.015, { edges: 'lr', ink: 0.7 }));
  // its ends hang from the knot, clear of whatever is under them, and swing with the leg
  const low = new Cloth((y, a) => { let r = 0; for (let h = y; h <= 0.12; h += 0.02) r = Math.max(r, W.R(h, a)); return Math.max(r, W.R(0.11, a), 0.255); });
  for (const [a, y1, col, off] of [[KNOT - 0.13, -0.2, RED, 0.018], [KNOT + 0.14, -0.14, DARK, 0.011]]) {
    const end = (y0, yy) => (u, v) => { const y = y0 + (yy - y0) * v; return [a + (u - 0.5) * (0.17 + 0.09 * sstep(0.1, y1, y)), y]; };
    T.push(low.sheet(col, end(0.105, HEM_Y), { nu: 3, nv: 3, off, th: 0.006, edges: 'lr', lining: DARK, ink: 0.7 }));
    hem.push(low.sheet(col, end(HEM_Y, y1), { nu: 3, nv: 6, off, th: 0.006, edges: 'lrb', lining: DARK, ink: 0.7 }), low.sheet('#f0c14b', end(y1 + 0.028, y1 + 0.002), { nu: 3, nv: 1, off: off + 0.003, ink: 0 }));
  }
  T.push(G.stud(RED, KNOT, 0.118, 0.034, { off: 0.018, sy: 1.15, sz: 0.8, ink: 0.7 }));
}
