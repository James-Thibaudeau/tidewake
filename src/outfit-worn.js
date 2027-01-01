// What is worn over the clothes: neckwear, bags and pins. outfits.js calls in here
// with the surface of the clothes that are on (`W`, a Cloth: outfit-cloth.js), and
// every piece is laid on it. The old crew's keepsakes are in outfit-crew.js and the
// towns' in outfit-town.js, built the same way.
import { part, group, flat, thin, inward, cyl, sph, box, tor, cone, made, PI, TAU } from './outfit-kit.js';
import { Cloth, NECK_TOP, cordY, rigid, smooth, sstep, tailStrip, taut, bodyDepth } from './outfit-cloth.js';
import { whistle, spots, apron, dividers } from './outfit-crew.js';
import { HARBOR, harborTail, watchCloak, furCollar, coralBrooch, redSash, spoonPin } from './outfit-town.js';
import { flowerGarland } from './outfit-festival.js';

const leather = (hex) => made('leather', hex);
const BUCKLE = made('brass', '#ffd24a');

/** Neckwear that hangs from a cord, and leaves the collar showing. */
const HANGS = new Set(['shells', 'whaleTail', 'idol', 'carvedfish', 'whistle']);
/** Neckwear tied at the throat, over any collar. */
export const KERCHIEFS = new Set(['neckerchief', 'ashKerchief', 'spotted']);
/** What is rolled thick round the neck, or a parka's ruff: how far it stands out, and how low it comes in front (for a garland, which goes over it). */
const ROLLS = { scarf: [0.075, 0.5], grandScarf: [0.08, 0.5], harborScarf: [0.075, 0.5], furCollar: [0.095, 0.47], neckerchief: [0.03, 0.49], ashKerchief: [0.03, 0.49], spotted: [0.03, 0.49], parka: [0.025, 0.53] };
/** How low on the chest a pendant hangs. */
const PENDANT_Y = 0.488;
/** Straps stand this proud of the clothes, enough to lie over pocket flaps, lapels and collars. */
export const STRAP = 0.015;
// The satchel's strap, [angle, height]: from the bag behind the left hip, up across the chest, over the right shoulder and down the back to it again.
const BAG = { a: 2.2, y: 0.1 };
const STRAP_PATH = [
  [BAG.a, BAG.y + 0.03], [1.45, 0.16], [0.5, 0.27], [-0.4, 0.44], [-0.85, 0.552], [-PI / 2, 0.572],
  [-PI + 0.85, 0.552], [-PI + 0.4, 0.447], [-PI - 0.05, 0.341], [-PI - 0.5, 0.236], [BAG.a - TAU, BAG.y + 0.03],
];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** What a cord and a pendant lie over: the clothes with the bag's straps or the apron's bib on them, a cord being tight across the hollows. */
const strung = (p, W) => taut(strapped(p, W));
function strapped(p, W) {
  const st = p.extra.style, lift = (STRAP + 0.003) / 0.58;   // (a barrel's radius, which the chest is a little over half as deep as)
  if (st === 'satchel') {
    const path = smooth(STRAP_PATH).filter(([a]) => a < 1.2 && a > -2.2), S = taut(W);
    return new Cloth((y, a = PI) => {
      let near = 1;
      for (const [b, h] of path) near = Math.min(near, Math.hypot(wrap(a - b) * 0.17, y - h));
      const k = sstep(0.048, 0.026, near), r = W.R(y, a);
      return k ? r + (S.R(y, a) - r + lift) * k : r;
    });
  }
  if (st === 'backpack') return new Cloth((y, a = PI) => { const r = W.R(y, a); return r + (y > 0.15 ? lift * sstep(0.048, 0.026, Math.abs(Math.abs(r * Math.sin(a)) - PACK_X)) : 0); });
  if (st === 'apron') return new Cloth((y, a = PI) => W.R(y, a) + lift * sstep(0.46, 0.435, y) * sstep(0.62, 0.54, Math.abs(wrap(a))));
  return W;
}

// --------------------------------------------------- what lies over the shoulders
/** How many folds there would be in a cloak all the way round. */
export const FOLDS = 13;
/**
 * The surface of something that hangs from the shoulders over all the clothes (a cloak, a shawl): clear of them
 * down to the chest, and below it falling free instead of following the body in. `folds` is how deep its folds are
 * by the time it reaches the knee.
 */
export function mantle(W, folds = 0) {
  const STEP = 0.01, N = 110, out = [];
  let reach = 0;
  for (let i = 0; i <= N; i++) {
    const y = 0.61 - i * STEP, k = bodyDepth(y), h = Math.min(NECK_TOP, y);
    const r = (Math.max(W.R(h, PI), W.R(h, 0.85), W.R(h, PI / 2)) + 0.028) * k;
    reach = y < 0.44 ? Math.max(reach + 0.0011, r) : Math.max(reach * (y < 0.5), r);
    out.push(reach / k);
  }
  return new Cloth((y, a = PI) => {
    const f = Math.min(N - 0.001, Math.max(0, (0.61 - y) / STEP)), i = Math.floor(f);
    return out[i] + (out[i + 1] - out[i]) * (f - i) + (folds && folds * sstep(0.32, -0.3, y) * (0.5 + 0.5 * Math.cos(FOLDS * (a - PI))));
  });
}

/**
 * The part of a cloak or a shawl that lies over the top of each arm. It goes with the arm (it is on the shoulder's
 * own bone), so an arm is always under it, however it is raised. `r` is how wide it is, `len` how far down it comes.
 */
export function capeSleeves(B, p, col, lining, trim, len = 0.15, wide = 0) {
  const r = wide || ({ parka: 0.1, tank: 0.078, coat: 0.088, jumper: 0.088, smock: 0.088, quilted: 0.088 }[p.top.style] ?? 0.09), r1 = r * 1.14;
  for (const SH of [B.shL, B.shR]) {
    SH.push(
      part(sph(r, 16, 5, 0, TAU, 0, PI / 2), col),
      part(cyl(r, r1, len, 16, true), col, { y: -len / 2 }),
      flat(inward(part(cyl(r - 0.006, r1 - 0.006, len, 16, true), lining, { y: -len / 2 }))),
      thin(part(tor(r1 - 0.002, 0.007, 5, 20), trim, { y: -len, rx: PI / 2 }), 0.7),
    );
  }
}

/** Grandma's shawl: heather wool round the shoulders, open at the front with its two ends hanging, a point down the back, and a cream fringe. */
function shawl(B, p, W) {
  const WOOL = '#8f6f9c', WOOL2 = '#6c517c', FRINGE = '#efe4cf', M = mantle(W), OPEN = 0.42;
  const end = (d) => 0.33 - 0.13 * sstep(1.12, 0.84, d) - 0.22 * Math.max(0, (d - 1.95) / (PI - 1.95));
  const angle = (u) => OPEN + u * (TAU - 2 * OPEN), low = (u) => end(Math.abs(wrap(angle(u))));
  const strip = (y0, y1) => (u, v) => [angle(u), low(u) + y0 + (y1 - y0) * v];
  B.torso.push(
    M.sheet(WOOL, (u, v) => [angle(u), NECK_TOP + (low(u) - NECK_TOP) * v], { nu: 44, nv: 12, off: 0, th: 0.008, edges: 'lrb', lining: WOOL2, rim: 0.7 }),
    M.sheet(WOOL2, strip(0.04, 0.024), { nu: 44, nv: 1, off: 0.003, ink: 0 }),
    // (every other point of its edge is drawn up, so that it hangs in threads)
    M.sheet(FRINGE, (u, v) => [angle(u), low(u) + 0.006 - v * (Math.round(u * 88) % 2 ? 0.02 : 0.04)], { nu: 88, nv: 1, off: -0.001, th: 0.005, edges: 'lrb', lining: FRINGE, ink: 0.35 }),
  );
  capeSleeves(B, p, WOOL, WOOL2, FRINGE);
  return new Cloth((y, a = PI) => { const d = Math.abs(wrap(a)); return y > end(d) - 0.02 ? Math.max(W.R(y, a), W.R(y, a) + (M.R(y, a) - W.R(y, a)) * sstep(OPEN - 0.14, OPEN - 0.02, d)) : W.R(y, a); });
}

// ------------------------------------------------------------------- neck
/** Whatever is worn round the neck. Gives back the surface with it on, for what is worn over that. `back()` is the clothes from behind (outfits.js backProfile). */
export function buildNeck(B, p, c, W, tail, back) {
  const T = B.torso, st = p.neck.style, nc = c.neck;
  if (st === 'scarf' || st === 'grandScarf' || st === 'harborScarf') scarf(B, p, c, W, tail, back);
  else if (KERCHIEFS.has(st)) {
    // (the ash-grey one is cut from a sail that came through the ash: grey, with a scorched hem)
    const ash = st === 'ashKerchief', base = ash ? '#8e8986' : nc.base, dark = ash ? '#4a4442' : nc.dark;
    // (over an apron's bib and its straps, if there is one; its top edge runs along under the roll)
    const N = p.extra.style === 'apron' ? strapped(p, W) : W, off = N === W ? 0.009 : 0.015, LOW = 0.508, HIGH = 0.598, POINT = 0.343;
    const at = (u, v) => { const s = u * 2 - 1; return [s * (0.66 * (1 - v) + 0.015), POINT + (1 - v) * (cordY(s * 0.675, LOW, HIGH) + 0.004 - POINT)]; };
    // a roll round the neck, a knot, the point lying on the chest, and inside the roll its cloth drawn up to the throat, over whatever collar is under it
    T.push(
      N.sheet(dark, (u, v) => { const a = u * TAU - PI, y = cordY(a, LOW, HIGH); return [a, NECK_TOP + (y - NECK_TOP) * v]; }, { nu: 36, nv: 5, off: off + 0.002, edges: '', ink: 0 }),
      N.sheet(base, at, { nu: 12, nv: 8, off, edges: 'lrb', ink: 0.7 }),
      taut(N, 0).cord(base, LOW, 0.024, { high: HIGH, off: off + 0.004, sides: 8, ink: 0.8 }),
      N.stud(dark, 0, LOW - 0.005, 0.03, { sx: 1.15, sz: 0.8, off: off + 0.013, ink: 0.6 }),
    );
    if (ash) T.push(N.sheet('#3a3230', (u, v) => { const [a, y] = at(u, 0.72 + 0.28 * v); return [a * 0.97, y + 0.002]; }, { nu: 6, nv: 4, off: off + 0.0025, ink: 0 }));
    if (st === 'spotted') spots(T, N, off);   // Pip's (the old crew: outfit-crew.js)
  } else if (st === 'watchCloak') return watchCloak(B, p, W, { mantle, capeSleeves, FOLDS });   // Northwatch's, and Frostharbor's collar (outfit-town.js)
  else if (st === 'furCollar') furCollar(T, W);
  else if (st === 'shawl') return shawl(B, p, W);
  else if (HANGS.has(st)) pendant(T, st, strung(p, W));
  return W;
}

function scarf(B, p, c, W, tail, back) {
  const T = B.torso, st = p.neck.style, nc = c.neck, grand = st === 'grandScarf', knit = st === 'harborScarf';   // (Port Haven's, knitted in its colours: outfit-town.js)
  const base = grand ? '#c25a4c' : knit ? HARBOR.base : nc.base, dark = grand ? '#97423a' : knit ? HARBOR.dark : nc.dark;
  const th = grand ? 0.056 : 0.052, off = 0.022;
  T.push(
    taut(W).cord(base, 0.548, th, { high: 0.585, off, sides: 9 }),   // (a roll of cloth, resting on the collar all the way round)
    W.stud(dark, 0.55, 0.54, 0.047, { off: 0.036, sy: 0.9, sz: 0.8, ink: 0.7 }),
    flat(part(cyl(0.132, 0.132, 0.05, 20), dark, { y: 0.602 })),   // (no gap between it and the neck)
  );
  // A backpack (and its bedroll) covers the back of the neck: the tail is
  // tucked away behind it.
  tail.visible = p.extra.style !== 'backpack';
  if (tail.visible) {
    // The tail comes out of a knot at the back of the neck, sitting on top of
    // whatever is worn round the shoulders, so it hangs over the clothes.
    const r = back(), ring = 0.17;
    let shoulder = 0;
    for (let y = 0.5; y <= 0.6; y += 0.02) shoulder = Math.max(shoulder, W.R(y, PI));
    const az = Math.max(ring, shoulder + 0.025);
    tail.back = r;
    tail.anchor = { y: 0.55, z: -az };
    T.push(part(sph(0.06, 12, 8), base, {
      x: 0.02, y: 0.555, z: -(ring + az) / 2, sx: 1.1, sy: 0.75, sz: Math.max(1, ((az - ring) / 2 + 0.02) / 0.06),
    }));
  }
  if (grand) {
    // a longer, sun-faded scarf with two cream stripes and a dark end
    const CREAM = '#e8c98a';
    tail.len = 0.57;
    B.tail.push(...tailStrip(tail.len, 0.12, 0.11, 0.03, base, [[0.455, 0.485, CREAM], [0.505, 0.535, CREAM], [0.545, 0.57, dark]]));
  } else if (knit) {
    tail.len = 0.49;
    // stripes knitted round the roll
    for (const a of [-0.45, 0.95, -1.3]) {
      const S = taut(W), q = S.point(a, cordY(a, 0.548, 0.585), off), n = S.normal(a, 0.55);
      T.push(rigid(flat(part(tor(0.047, 0.0085, 6, 18), a > 0 ? HARBOR.red : HARBOR.cream, { x: q.x, y: q.y, z: q.z, ry: Math.atan2(n.x, n.z) + PI / 2, sz: 1.6 }))));
    }
    B.tail.push(...harborTail(tail.len));
  } else {
    tail.len = 0.41;
    B.tail.push(...tailStrip(tail.len, 0.11, 0.1, 0.028, base, [[0.382, 0.41, dark]]));
  }
}

/** What hangs from a cord. `P` is the clothes with any strap across them. Each is made facing out with its back at z = 0, and its knot at the origin. */
function pendant(T, st, P) {
  const small = (g, k = 0.45) => thin(g, k), cord = (S, col) => T.push(S.cord(col, PENDANT_Y, 0.0065, { off: 0.005, seg: 72, ink: 0.35 }));
  /** A pendant of that size on a cord of that colour. */
  const hung = (col, parts, size) => { cord(P.held(PENDANT_Y, size), col); T.push(P.hang(parts, PENDANT_Y, size)); };
  if (st === 'shells') {
    // a cord lying on the chest, shells along the front of it
    cord(P, '#8a6a4a');
    ['#ffb3c1', '#fff4e6', '#f7d9a8', '#ffb3c1', '#fff4e6', '#f7d9a8', '#ffb3c1'].forEach((col, i) => {
      const a = (i - 3) * 0.24, r = i === 3 ? 0.028 : 0.023;
      T.push(P.pin([small(part(sph(r, 10, 7), made('shell', col), { z: r * 0.62, sy: 0.82, sz: 0.7 }), 0.4)], a, cordY(a, PENDANT_Y) - 0.01));
    });
  } else if (st === 'whaleTail') {
    // a whale's tail carved from driftwood, on a dark cord: the stock, widening downwards, and two flukes sweeping out and up from the bottom of it
    const CORD = '#3a2c22', WOOD = '#d9c7a3', WOOD2 = '#b59a70';
    const parts = [small(part(sph(0.011, 8, 6), CORD, { y: -0.002, z: 0.008 })), small(part(cone(0.017, 0.062, 8), WOOD2, { y: -0.036, z: 0.011, sz: 0.6 }))];
    for (const s of [-1, 1]) parts.push(small(part(sph(0.031, 10, 7), WOOD, { x: s * 0.026, y: -0.064, z: 0.011, sy: 0.44, sz: 0.34, rz: s * 0.55 })));
    hung(CORD, parts, { half: 0.055, drop: 0.085, s: 1.25 });
  } else if (st === 'idol') {
    // Tumbledown Key's idol on a plaited cord: a squat little figure of green stone, all head, with gold eyes
    const CORD = '#7a5426', JADE = '#5fae8c', JADE2 = '#3f8a6c', EYE = made('brass', '#f2c94c');
    const parts = [
      small(part(sph(0.011, 8, 6), CORD, { y: 0, z: 0.009 })),
      small(part(box(0.048, 0.016, 0.026), JADE2, { y: -0.015, z: 0.015 })),       // its flat crown
      small(part(box(0.058, 0.044, 0.03), JADE, { y: -0.045, z: 0.015 })),         // the head
      small(part(box(0.044, 0.03, 0.026), JADE2, { y: -0.08, z: 0.014 })),         // the body, arms folded
      flat(part(box(0.06, 0.011, 0.031), JADE, { y: -0.077, z: 0.0155 })),
      flat(part(box(0.028, 0.006, 0.004), JADE2, { y: -0.058, z: 0.031 })),        // a straight mouth
    ];
    for (const s of [-1, 1]) parts.push(flat(part(sph(0.0085, 8, 6), EYE, { x: s * 0.014, y: -0.041, z: 0.03, sz: 0.5 })));
    hung(CORD, parts, { half: 0.032, drop: 0.095, s: 1.2 });
  } else if (st === 'carvedfish') {
    // the drowned court's little stone fish, hung by its back: brows down, mouth down, not angry
    const CORD = '#4a5a52', STONE = '#dccca4', SHADE = '#bca77c', INK = '#2b2430';
    hung(CORD, [
      small(part(sph(0.01, 8, 6), CORD, { y: -0.001, z: 0.008 })),
      small(part(sph(0.036, 14, 10), STONE, { y: -0.038, z: 0.015, sx: 1.15, sy: 0.74, sz: 0.42 })),
      small(part(cone(0.026, 0.034, 4), SHADE, { x: -0.052, y: -0.038, z: 0.012, rz: -PI / 2, sz: 0.4 })),   // its tail
      small(part(cone(0.013, 0.02, 4), SHADE, { x: -0.004, y: -0.011, z: 0.012, sz: 0.5 })),                 // the fin the cord goes through
      flat(part(sph(0.0062, 8, 6), INK, { x: 0.017, y: -0.036, z: 0.0288, sz: 0.35 })),
      flat(part(box(0.017, 0.004, 0.003), SHADE, { x: 0.017, y: -0.0255, z: 0.0272, rz: 0.35, ry: 0.25 })),  // a brow turned down at its outer end
      flat(part(box(0.012, 0.0036, 0.003), INK, { x: 0.028, y: -0.0475, z: 0.0252, rz: -0.45, ry: 0.5 })),   // and the mouth
    ], { half: 0.07, drop: 0.066, s: 1.5 });
  } else whistle(hung);   // Bram's bosun's whistle (outfit-crew.js)
}

// ----------------------------------------------------------------- extras
const PACK_X = 0.105;   // how far to each side a backpack's straps are

/** Bags, pins and what is tied on. `W` is the clothes, `over` the same with any cloak or shawl. */
export function buildExtra(B, p, c, W, over) {
  const T = B.torso, st = p.extra.style, ec = c.extra, hide = leather(ec.dark);
  if (st === 'satchel') {
    // One strap from the bag, up across the chest, over the right shoulder
    // and down the back to the bag again. The bag hangs behind the left hip,
    // clear of the arm.
    T.push(taut(over).band(hide, STRAP_PATH, 0.04, STRAP, { curve: true, edges: 'lr', ink: 0.7 }));
    // the bag is a solid thing, clear of whatever flares out below the belt
    const at = over.point(BAG.a, BAG.y), low = over.point(BAG.a, BAG.y - 0.12), k = Math.max(1, Math.hypot(low.x, low.z) / Math.hypot(at.x, at.z)), x = at.x * k, z = at.z * k;
    T.push(rigid(group([
      part(box(0.07, 0.15, 0.18), leather(ec.base), { x: 0.04, y: -0.045 }),
      thin(part(box(0.078, 0.065, 0.19), hide, { x: 0.042, y: 0.01 }), 0.8),
      thin(part(box(0.02, 0.032, 0.032), BUCKLE, { x: 0.076, y: -0.02 }), 0.4),
    ], { x, y: BAG.y, z, ry: Math.atan2(x, z) - PI / 2 + 0.25 })));
  } else if (st === 'backpack') {
    // the pack is a solid thing too, resting on the back where it stands out furthest
    let back = 0;
    for (let y = 0.16; y <= 0.5; y += 0.02) back = Math.max(back, -over.point(PI, y).z);
    const D = 0.1, z = -(back + 0.003 + D / 2);
    T.push(rigid(group([
      part(box(0.25, 0.3, D), made('cloth', ec.base), { y: 0.3, z }),
      thin(part(box(0.262, 0.11, D + 0.012), hide, { y: 0.406, z: z - 0.003 }), 0.8),
      thin(part(box(0.17, 0.1, 0.03), hide, { y: 0.225, z: z - D / 2 - 0.012 }), 0.7),
      thin(part(box(0.028, 0.034, 0.014), BUCKLE, { y: 0.362, z: z - D / 2 - 0.012 }), 0.4),
      part(cyl(0.05, 0.05, 0.29, 14), '#e8dcc0', { y: 0.508, z: z - 0.004, rz: PI / 2 }), // bedroll
      ...[-1, 1].map((s) => thin(part(tor(0.051, 0.008, 5, 16), hide, { x: s * 0.085, y: 0.508, z: z - 0.004, ry: PI / 2 }), 0.4)),
    ], {})));
    // shoulder straps: up the chest, over the shoulder and down to the pack
    const S = taut(over);
    for (const s of [-1, 1]) {
      const front = [], rear = [];
      for (let y = 0.17; y <= 0.6; y += 0.03) {
        const r = over.R(y, 0.5);
        if (r < PACK_X + 0.015) break;
        const a = Math.asin(PACK_X / r);
        front.push([s * a, y]);
        if (y > 0.3) rear.unshift([s * (PI - a), y]);
      }
      T.push(S.band(hide, [...front, ...rear], 0.036, STRAP, { curve: true, edges: 'lrtb', ink: 0.7 }));
    }
  } else if (st === 'apron') apron(T, B.hem, c, W);   // Hattie's (the old crew: outfit-crew.js)
  else if (st === 'dividers') dividers(T, W);         // Ingrid's
  else if (st === 'coralBrooch') coralBrooch(T, over);   // Coralgate's, and Brightwater's sash (outfit-town.js)
  else if (st === 'spoonPin') spoonPin(T, over);         // New Saltmarsh's
  else if (st === 'redSash') redSash(T, B.hem, W);
  else if (st === 'garland') flowerGarland(T, strung(p, over), ROLLS[p.neck.style] || ROLLS[p.top.style]);   // won at a festival (outfit-festival.js)
  else if (st === 'crabPin') {
    // A little enamel crab pinned on the chest, on a brass back: red shell,
    // two raised claws, legs either side
    const RED = '#e0553a', RED2 = '#b33a26';
    const parts = [
      thin(part(cyl(0.05, 0.05, 0.008, 18), BUCKLE, { rx: PI / 2, z: 0.004 }), 0.5),
      flat(part(sph(0.03, 12, 8), RED, { z: 0.01, sx: 1.25, sy: 0.85, sz: 0.45 })),
    ];
    for (const s of [-1, 1]) {
      parts.push(
        flat(part(sph(0.0055, 6, 5), '#1b1410', { x: s * 0.011, y: 0.012, z: 0.022 })),
        flat(part(box(0.022, 0.007, 0.006), RED2, { x: s * 0.028, y: 0.02, z: 0.011, rz: s * 0.7 })),
        flat(part(sph(0.012, 8, 6), RED, { x: s * 0.033, y: 0.031, z: 0.012, sy: 1.2, sz: 0.5 })),
      );
      for (let k = 0; k < 2; k++) parts.push(flat(part(box(0.02, 0.007, 0.006), RED2, { x: s * 0.037, y: -0.006 - k * 0.014, z: 0.011, rz: -s * (0.2 + k * 0.45) })));
    }
    T.push(over.pin(parts, 0.56, 0.42, { s: 1.15 }));
  } else if (st === 'buttonhole') {
    // Grandma's flower for your buttonhole (the pressed-flower book's tenth page, home.js): a round head
    // of sea thrift on a short stalk with two leaves, tucked in high on the left of the chest
    const PINK = '#f28cb8', DEEP = '#c8507e', LEAF = '#5d8c4a';
    const parts = [
      thin(part(cyl(0.005, 0.005, 0.07, 6), LEAF, { y: -0.03, z: 0.007, rz: 0.15 }), 0.35),
      thin(part(sph(0.026, 12, 9), PINK, { y: 0.014, z: 0.02, sz: 0.75 }), 0.5),
      flat(part(sph(0.008, 6, 5), DEEP, { x: 0.011, y: 0.024, z: 0.036, sz: 0.6 })),
      flat(part(sph(0.008, 6, 5), DEEP, { x: -0.01, y: 0.006, z: 0.037, sz: 0.6 })),
    ];
    for (const s of [-1, 1]) parts.push(thin(part(sph(0.02, 8, 5), LEAF, { x: s * 0.014, y: -0.03, z: 0.008, sx: 0.4, sz: 0.25, rz: s * 0.6 }), 0.35));
    T.push(over.pin(parts, -0.56, 0.43, { s: 1.25 }));
  }
}
