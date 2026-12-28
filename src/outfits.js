// Geometry for the body and every garment on it. What is worn over them (neckwear, bags, pins) is
// outfit-worn.js; the surface they all lie on is outfit-cloth.js. The head and what is on it are
// built by outfit-head.js, outfit-hair.js, outfit-hats.js and outfit-face.js.
//
// buildOutfit(profile) returns, for each bone of the explorer's skeleton, a
// list of vertex-coloured parts (in that bone's local space) which the
// Explorer merges into one inked mesh per bone. The skeleton itself (and the
// coordinates below) lives in explorer.js; the numbers here are shared with it.
import { SKIN_TONES, HAIR_COLORS, CLOTH_COLORS, color } from './cosmetics.js';
import { part, mergeParts, inkShape, flat, thin, cyl, sph, box, tor, mix, made, PI, TAU, HC, HEAD_SCALE, GOLD } from './outfit-kit.js';
import { Cloth, SHAPE, HEM_Y, layer, looseBody, radiusOf, shapeBody, bodyDepth, sstep } from './outfit-cloth.js';
import { buildHead } from './outfit-head.js';
import { buildNeck, buildExtra, capeSleeves, KERCHIEFS, STRAP } from './outfit-worn.js';
import { smock, quilted, quiltEdge } from './outfit-town.js';

export { part, mergeParts, inkShape, made, HC, HEAD_SCALE };

// --------------------------------------------------------------- skeleton
// Joint positions (root space unless noted) and the head centre, shared with
// explorer.js. The figure is about four and a half heads tall: legs a little
// under half the height, hands hanging to mid-thigh.
export const HIP_Y = 0.84, KNEE_Y = 0.44, ANKLE_Y = 0.07, HIP_X = 0.085;
export const TORSO_Y = 0.85;                    // the torso's origin (it pivots at the hips)
export const SHOULDER_X = 0.2, SHOULDER_Y = 0.47; // torso space
export const NECK_Y = 0.65;                     // the head's pivot, torso space
export const ARM_L1 = 0.28, ARM_L2 = 0.27;      // upper arm, forearm to the middle of the hand
export const BONES = ['hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR', 'torso', 'shL', 'shR', 'elL', 'elR', 'head', 'tail1', 'tail2', 'hem'];

// Fixed trim colours
const leather = (hex) => made('leather', hex);
const BELT = leather('#5b3a1f'), BUCKLE = made('brass', '#ffd24a'), GLOVE = leather('#8a5a32'), SOCK = '#ffffff';

function resolve(p) {
  const skin = color(SKIN_TONES, p.skin);
  const hair = color(HAIR_COLORS, p.hair.color);
  const cl = (id) => color(CLOTH_COLORS, id);
  return {
    skin: skin.base, skinShade: skin.dark, hair: hair.base, hair2: hair.dark, hairTie: p.neck.style === 'none' ? cl(p.top.color).base : cl(p.neck.color).base,
    hat: cl(p.hat.color), top: cl(p.top.color), shirt: cl(p.top.shirt), bottom: cl(p.bottom.color),
    boots: cl(p.boots.color), neck: cl(p.neck.color), extra: cl(p.extra.color),
  };
}

// --------------------------------------------- the surface of what is worn
// Half the angle each poncho panel (front, back) wraps; the rest is open at the sides
const PONCHO_HALF = 0.82;
// Tops that come down over the belt (the others are tucked into it)
const LOOSE = new Set(['jumper', 'parka', 'smock', 'quilted']);
/** How wide a skirt is at its hem (it hangs closer under anything long). */
const skirtHem = (p) => (['coat', 'parka'].includes(p.top.style) || p.extra.style === 'apron' ? 0.27 : 0.31);
const skirtR = (hem) => (y) => 0.236 + (hem - 0.236) * (0.05 - y) / 0.22;
/** The hips, rounded under. */
const hipsR = (y) => (y > -0.02 ? 0.226 + (y + 0.02) * 0.075 : 0.226 * Math.sqrt(Math.max(0, 1 - ((-0.02 - y) / 0.09) ** 2)));
/** Where the sailor shirt's collar ends, at an angle from the front (0-PI): a point on the chest, over the shoulder, and a square flap down the back. */
const sailorHem = (d) => 0.4 + 0.135 * Math.min(1, d / 1.35) - 0.16 * sstep(1.75, 2.12, d);

/** The outer surface of the clothes, as a barrel's radius at height `y` and angle `a` (0 = the front): what everything worn over them lies on. */
function wornRadius(p) {
  const top = p.top.style, S = SHAPE[top], hem = S?.flare ? S.flare[0] : S?.hem, skirt = p.bottom.style === 'skirt' && skirtR(skirtHem(p));
  return (y, a = PI) => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    let r = y > 0.1 ? 0 : hipsR(y);
    if (skirt && y < 0.05 && y > -0.18) r = Math.max(r, skirt(y));
    if (!LOOSE.has(top)) {
      r = Math.max(r, 0.245 * sstep(0.07, 0.0825, y) * sstep(0.15, 0.1375, y));
      if (y > 0.12) r = Math.max(r, radiusOf(SHAPE.shirt, y));
    }
    if (top === 'poncho' && y > 0.05) {
      // between the panels it is as if a string ran from the edge of one to the edge of the other
      let g = y > 0.1 ? radiusOf(S, y) : 0.356;
      if (y < 0.5 && d > PONCHO_HALF && d < PI - PONCHO_HALF) g *= Math.sin(PONCHO_HALF) / Math.sin(d);
      r = Math.max(r, g);
    } else if (S && top !== 'poncho' && y >= hem) {
      // down the front, where a vest or a coat stands open, that is the shirt under it
      const g = radiusOf(S, y) + (top === 'jumper' && y < 0.14 ? 0.008 : 0);
      r = S.open ? Math.max(r, r + (g - r) * sstep(S.open - 0.16, S.open - 0.02, d)) : Math.max(r, g);
    }
    // (and what is laid on a garment's front is part of it: a coat's lapels, the quilted jacket's edges)
    if (top === 'coat' && y > 0.28) r += 0.015 * sstep(0.28, 0.33, y) * sstep(S.open - 0.03, S.open + 0.03, d) * sstep(0.98, 0.86, d);
    if (top === 'quilted') r += 0.019 * Math.max(sstep(0.28, 0.35, y) * sstep(0.66, 0.5, d), sstep(0.42, 0.26, Math.abs(Math.atan2(Math.sin(a - quiltEdge(y)), Math.cos(a - quiltEdge(y))))));
    if (top === 'sailor' && y > 0.36) r += 0.013 * sstep(sailorHem(d) - 0.02, sailorHem(d), y);
    return r;
  };
}

// The scarf tail hangs down the back and has to ride over whatever is worn.
// backProfile() gives the outer radius of the clothes behind, round the torso axis, at
// each height (torso space), sampled every BACK_STEP from BACK_TOP down to
// -0.3; the explorer lifts the tail just clear of it (see Explorer.aimTail).
export const BACK_TOP = 0.62, BACK_STEP = 0.02;
const BACK_N = Math.round((BACK_TOP + 0.3) / BACK_STEP) + 1;

function backProfile(p, worn) {
  const r = new Float32Array(BACK_N);
  for (let i = 0; i < BACK_N; i++) {
    const y = BACK_TOP - i * BACK_STEP;
    // (as wide as it gets anywhere near, so that a hem between two samples isn't missed)
    for (let k = -2; k <= 2; k++) r[i] = Math.max(r[i], worn(y + k * BACK_STEP / 2, PI));
    // the strap lies across the back, on top of whatever is worn
    if (p.extra.style === 'satchel' && y <= 0.58 && y >= 0.12) r[i] += STRAP + 0.002;
  }
  return r;
}

/** Outer radius of the clothes at torso height `y`, from a backProfile(). */
export function backRadius(back, y) {
  const f = (BACK_TOP - y) / BACK_STEP;
  if (f < 0) return 0;
  const i = Math.floor(f);
  if (i >= BACK_N - 1) return back[BACK_N - 1];
  return Math.max(back[i], back[i + 1]);
}

/**
 * profile must already be normalized (see cosmetics.normalizeProfile).
 * Returns { parts: { bone: BufferGeometry[] }, tail, armOut }, where tail is
 * { visible, seg2Z, len2, anchor: { y, z }, back } for the scarf tail and
 * armOut is how much wider (radians) the arms should hang to clear the clothes.
 */
export function buildOutfit(p) {
  const c = resolve(p);
  const B = Object.fromEntries(BONES.map((k) => [k, []]));
  const tail = { visible: false, seg2Z: 0.21, len2: 0.2, anchor: { y: 0.52, z: -0.1 }, back: null };
  const worn = wornRadius(p), W = new Cloth(worn);
  buildLegs(B, p, c);
  buildTorso(B, p, c, W);
  buildArms(B, p, c);
  // what is worn over the clothes lies on them, and what is worn over that on both
  const over = buildNeck(B, p, c, W, tail, () => backProfile(p, worn));
  buildExtra(B, p, c, W, over);
  for (const g of [...B.torso, ...B.hem]) shapeBody(g);
  if (tail.back) {
    // the scarf tail rides over the shaped back
    tail.anchor.z *= bodyDepth(tail.anchor.y);
    for (let i = 0; i < BACK_N; i++) tail.back[i] *= bodyDepth(BACK_TOP - i * BACK_STEP);
  }
  // the neck (not part of the barrel, so it keeps its own shape)
  B.torso.push(
    part(cyl(0.05, 0.058, 0.16, 12, true), c.skin, { y: 0.6 }),
    part(sph(0.058, 12, 6), c.skin, { y: 0.53, sy: 0.6 }),
  );
  buildHead(B, p, c);
  // long skirts of cloth at the hip: the arms hang a little wider to clear them
  const armOut = { coat: 0.09, poncho: 0.04, parka: 0.06, smock: 0.05, quilted: 0.055 }[p.top.style] ?? 0;
  return { parts: B, tail, armOut };
}

// ------------------------------------------------------------------- legs
// Thigh (hip bone), shin (knee bone) and foot (ankle bone), each modelled
// hanging straight down from its joint.
/** A tapered limb section from height y0 down to y1, open at both ends: a closed one leaves the ink of its lid as a ring round the joint. */
const tube = (r0, r1, y0, y1, col, seg = 12, t = {}) => part(cyl(r0, r1, y0 - y1, seg, true), col, { y: (y0 + y1) / 2, ...t });
/** The same with its ends closed: a cuff, a boot's top. */
const cuffed = (r0, r1, y0, y1, col, seg = 12) => part(cyl(r0, r1, y0 - y1, seg), col, { y: (y0 + y1) / 2 });
/** The ball in a joint, no wider than the limb it joins at any height (its points on the limb's own). */
const ball = (r, col) => part(sph(r, 12, 8), col);
/** A band round a limb: a hem, a cuff, a strap. Its line is thin, or it stands out from the limb's own in spikes. */
const hoop = (r, th, y, col, t = {}) => thin(part(tor(r, th, 6, 14), col, { y, rx: PI / 2, ...t }), 0.45);

function buildLegs(B, p, c) {
  const bst = p.bottom.style, bcol = c.bottom, boots = p.boots.style, kcol = c.boots, hide = leather(kcol.base), hide2 = leather(kcol.dark);
  const TH = HIP_Y - KNEE_Y, SH = KNEE_Y - ANKLE_Y;
  const long = bst === 'trousers' || bst === 'cargo';
  for (const s of [1, -1]) {
    const H = s > 0 ? B.hipL : B.hipR, K = s > 0 ? B.kneeL : B.kneeR, F = s > 0 ? B.footL : B.footR;

    // ---- thigh
    if (bst === 'skirt') {
      // the skirt hangs from the torso
      H.push(ball(0.076, c.skin), tube(0.076, 0.058, 0, -TH, c.skin));
    } else if (long) {
      H.push(ball(0.084, bcol.base), tube(0.084, 0.064, 0, -TH, bcol.base));
      if (bst === 'cargo') {
        H.push(
          part(box(0.03, 0.1, 0.1), bcol.dark, { x: s * 0.07, y: -0.2 }),
          part(box(0.034, 0.025, 0.108), bcol.base, { x: s * 0.072, y: -0.148 }),
        );
      }
    } else {
      // shorts to mid-thigh, a little loose at the cuff
      H.push(
        ball(0.084, bcol.base),
        cuffed(0.084, 0.08, 0, -0.19, bcol.base),
        hoop(0.078, 0.012, -0.19, bcol.dark),
        tube(0.07, 0.058, -0.17, -TH, c.skin),
      );
    }

    // ---- knee and shin: trouser legs bend with the knee
    if (long) {
      K.push(
        ball(0.064, bcol.base),
      );
      // down to the ankle over sandals, tucked into anything taller
      const tuck = { tall: -0.13, woolSocks: -0.14, chunky: -0.27 }[boots];
      if (tuck) K.push(tube(0.064, 0.053, 0, tuck, bcol.base, 12));
      else K.push(cuffed(0.064, 0.055, 0, -SH + 0.07, bcol.base), hoop(0.054, 0.011, -SH + 0.075, bcol.dark), tube(0.04, 0.038, -SH + 0.09, -SH, c.skin));
    } else {
      K.push(
        ball(0.058, c.skin),
        tube(0.058, 0.042, 0, -SH, c.skin),
        // the calf
        part(sph(0.05, 10, 6), c.skin, { y: -0.13, z: -0.014, sx: 0.95, sy: 2.1 }),
      );
    }

    // ---- boots: the shaft rides on the shin, the foot turns at the ankle
    const shoe = (col, sole) => F.push(
      part(sph(0.066, 12, 8), col, { y: -0.018, z: 0.05, sx: 0.95, sy: 0.76, sz: 1.8 }),
      part(sph(0.05, 10, 6), col, { y: 0.0, z: -0.012, sy: 1.1 }),
      part(box(0.128, 0.028, 0.262), sole, { y: -0.056, z: 0.048 }),
    );
    if (boots === 'sandals') {
      F.push(
        part(sph(0.052, 10, 6), c.skin, { y: -0.026, z: 0.05, sy: 0.62, sz: 2.0 }),
        part(sph(0.04, 8, 6), c.skin, { y: 0.0, z: -0.008 }),
        part(box(0.112, 0.022, 0.25), kcol.dark, { y: -0.059, z: 0.05 }),
        hoop(0.043, 0.01, 0.022, hide),
        part(box(0.108, 0.018, 0.03), hide, { y: -0.012, z: 0.105, rx: -0.3 }),
        part(box(0.108, 0.018, 0.03), hide, { y: -0.002, z: 0.04 }),
      );
    } else if (boots === 'tall') {
      K.push(
        cuffed(0.071, 0.06, -0.09, -SH - 0.012, hide, 14),
        hoop(0.069, 0.014, -0.09, hide2),
        hoop(0.064, 0.009, -0.24, hide2),
        part(box(0.024, 0.03, 0.026), BUCKLE, { x: s * 0.066, y: -0.24 }),
      );
      shoe(hide, kcol.dark);
    } else if (boots === 'woolSocks') {
      // Grandma's wool socks: pulled up the shin with the top rolled over, in plain old boots
      K.push(
        cuffed(0.064, 0.052, -0.1, -SH - 0.012, kcol.base),
        hoop(0.064, 0.018, -0.1, kcol.dark),
        flat(hoop(0.059, 0.006, -0.16, kcol.dark)),
        flat(hoop(0.057, 0.006, -0.2, kcol.dark)),
      );
      shoe(leather('#6e4224'), '#35200f');
    } else { // chunky
      if (!long) K.push(tube(0.053, 0.049, -0.19, -0.26, SOCK));
      K.push(
        cuffed(0.062, 0.06, -0.245, -SH - 0.012, hide),
        hoop(0.061, 0.014, -0.245, hide2),
      );
      shoe(hide, kcol.dark);
    }
  }
}

// ------------------------------------------------------------------ torso
// The fur parka (Frostspire's keepsake): thick and quilted, from the shoulders to below the hips, in the fur hood's
// hide with the hood's fur at the collar, the cuffs and the hem, so that the two together look like one coat with
// its hood up. Its own colours: the hood's are fixed, and so are these.
const PARKA = { quilt: [-0.05, 0.05, 0.15, 0.25, 0.35, 0.44], hide: '#8a6a4a', seam: '#6c5036', fur: '#f1e9da', bone: made('shell', '#e4d8bd') };

/** A turned-down collar round the neck, open at the throat. */
function shirtCollar(T, col) {
  const S = layer(SHAPE.shirt);
  for (const s of [-1, 1]) {
    T.push(S.sheet(col, (u, v) => {
      const front = Math.max(0, 1 - u * 2.6), fall = 0.04 + 0.03 * front;
      return [s * (0.09 + u * (PI - 0.09)) * (1 + 0.9 * v * front * (1 - u)), 0.598 - 0.022 * front - v * fall];
    }, { nu: 16, nv: 4, off: 0.011, edges: 'ltb', ink: 0.6 }));
  }
}

function buildTorso(B, p, c, W) {
  const T = B.torso, top = p.top.style, tc = c.top, sc = c.shirt, S = SHAPE[top], tied = ['apron', 'redSash'].includes(p.extra.style);   // (something tied round the waist: no buckle, knot or toggle under it)
  const open = !KERCHIEFS.has(p.neck.style);   // (a neckerchief tied at the throat has the collar tucked away under it)
  // hips, belt and neck are always there
  T.push(new Cloth(hipsR).shell(c.bottom.base, { y0: 0.1, y1: -0.108, ys: [0.1, 0.05, 0, -0.02, -0.045, -0.07, -0.09, -0.102, -0.108] }));
  if (p.bottom.style === 'skirt') {
    const hem = skirtHem(p), K = new Cloth(skirtR(hem));
    B.hem.push(
      K.shell(c.bottom.base, { y0: 0.05, y1: -0.17, edges: 'b', lining: c.bottom.dark, th: 0.007 }),
      K.shell(c.bottom.dark, { y0: -0.135, y1: -0.168, off: 0.003, ink: 0 }),
    );
    // pleats, creased into it
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13; B.hem.push(K.band(c.bottom.dark, [[a, 0.0], [a, -0.135]], 0.012, 0.003, { ink: 0 })); }
  }
  if (!LOOSE.has(top)) {
    const G = new Cloth(() => 0.245);
    T.push(G.shell(BELT, { y0: 0.1375, y1: 0.0825, edges: 'tb', th: 0.03 }));
    if (!tied) T.push(
      G.pin([part(box(0.062, 0.062, 0.014), BUCKLE, { z: 0.007 }), thin(part(box(0.034, 0.03, 0.006), BELT, { z: 0.014 }), 0.3)], 0, 0.11, { off: 0 }),
    );
    if (top !== 'tank') T.push(layer(SHAPE.shirt).shell(sc.base, { y1: 0.12 }));
  }

  if (top === 'vest') {
    const V = layer(S), a0 = S.open, a1 = TAU - S.open;
    T.push(
      V.shell(tc.base, { y1: S.hem, a0, a1, edges: 'lrb', th: 0.024, rim: 0.6 }),
      V.shell(tc.dark, { y0: 0.158, y1: S.hem + 0.002, a0: a0 + 0.01, a1: a1 - 0.01, off: 0.003, ink: 0 }),
    );
    if (open) shirtCollar(T, sc.base);
    // a patch pocket on each side, with a buttoned flap
    for (const s of [-1, 1]) {
      const a = s * 0.82;
      T.push(
        V.sheet(tc.dark, (u, v) => [a + (u - 0.5) * 0.4, 0.3 - v * 0.09], { nu: 4, nv: 3, off: 0.006, ink: 0 }),
        V.sheet(mix(tc.base, tc.dark, 0.35), (u, v) => [a + (u - 0.5) * 0.44, 0.324 - v * 0.036], { nu: 4, nv: 2, off: 0.011, ink: 0.3 }),
        V.stud(BUCKLE, a, 0.299, 0.013, { off: 0.012 }),
      );
    }
  } else if (top === 'sailor') {
    const G = layer(SHAPE.shirt);
    // stripes around the body
    for (const y of [0.2, 0.27, 0.34, 0.41]) T.push(G.shell(tc.base, { y0: y + 0.013, y1: y - 0.013, off: 0.003, ink: 0 }));
    // the big collar: a point on the chest, over the shoulders, and a square flap down the back, with a pale line along it
    for (const s of [-1, 1]) {
      const at = (u, v) => { const d = 0.035 + u * (PI - 0.035), t = 0.6 - 0.045 * Math.max(0, 1 - d / 0.7); return [s * d, t + (sailorHem(d) - t) * v]; };
      T.push(
        G.sheet(tc.base, at, { nu: 30, nv: 7, off: 0.012, edges: 'ltb', ink: 0.7 }),
        G.sheet(sc.base, (u, v) => { const [a, y] = at(0.08 + 0.92 * u, 1); return [a, y + 0.03 - v * 0.011]; }, { nu: 40, nv: 1, off: 0.0145, ink: 0 }),
      );
    }
    // the tie that holds it (a pendant hangs in its place)
    if (p.neck.style === 'none' || p.neck.style === 'shells') T.push(W.stud(c.neck.base, 0, 0.402, 0.026, { sx: 1.4, off: 0.008, ink: 0.5 }));
  } else if (top === 'tank') {
    const G = layer(SHAPE.shirt);
    T.push(
      G.shell(tc.base, { y1: 0.12 }),
      G.shell(tc.dark, { y0: 0.21, y1: 0.19, off: 0.003, ink: 0 }),
      G.band(tc.dark, Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU - PI; return [a, 0.582 - 0.03 * (0.5 + 0.5 * Math.cos(a))]; }), 0.022, 0.009, { edges: 'lr', ink: 0.5 }),
    );
  } else if (top === 'poncho') {
    // A front and a back panel drape from the shoulders to just over the
    // belt. The sides stay open so the arms hang and swing in the gaps
    // instead of through the cloth.
    const G = layer(S), H = PONCHO_HALF, ys = [G.top, 0.608, 0.597, 0.585, 0.57, 0.55, 0.525, 0.5];
    for (const a of [PI / 2, -PI / 2]) T.push(G.shell(tc.base, { y1: 0.5, ys, a0: a - (PI / 2 - H), a1: a + (PI / 2 - H), edges: 'b', th: 0.014, lining: tc.dark }));
    if (open) T.push(G.collar(tc.dark, 0.609, 0.016));
    capeSleeves(B, p, tc.base, tc.dark, tc.dark, 0.035, 0.078);   // over the tops of the arms
    for (const a of [0, PI]) {
      const wrap = { a0: a - H, a1: a + H };
      T.push(
        G.shell(tc.base, { ...wrap, y1: 0.09, ys: [...ys, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15, 0.12, 0.09], edges: 'lrb', lining: tc.dark, th: 0.009 }),
        G.shell(tc.dark, { ...wrap, y0: 0.205, y1: 0.175, off: 0.003, ink: 0 }),
        G.shell(sc.base, { ...wrap, y0: 0.253, y1: 0.227, off: 0.003, ink: 0 }),
        G.shell(tc.dark, { ...wrap, y0: 0.128, y1: 0.091, off: 0.003, ink: 0 }),
      );
      // tassels along the hem
      for (let i = 0; i < 6; i++) T.push(G.pin([thin(part(box(0.015, 0.05, 0.012), tc.dark, {}), 0.7)], a + (i / 5 - 0.5) * H * 1.85, 0.072, { off: -0.004 }));
    }
  } else if (top === 'jumper') {
    // Grandma's fisherman's jumper: thick knit to the belt, a ribbed hem, a roll neck, and cables down the front
    const G = layer(S);
    T.push(
      G.shell(tc.base, { y1: 0.1 }),
      G.shell(tc.dark, { y0: 0.135, y1: S.hem, off: 0.007, th: 0.02, edges: 'tb', rim: 0.7 }),
    );
    if (open) T.push(G.collar(tc.base, 0.606, 0.026));
    for (const a of [-0.42, 0, 0.42]) T.push(G.band(tc.dark, [[a, 0.57], [a, 0.135]], 0.026, 0.007, { ink: 0 }));
    for (const a of [-0.21, 0.21]) for (const y of [0.2, 0.28, 0.36]) T.push(G.stud(tc.dark, a, y, 0.013));
  } else if (top === 'smock') {
    smock(T, B.hem, tc, open);   // Driftwood Landing's (outfit-town.js)
  } else if (top === 'quilted') {
    quilted(T, B.hem, tc, sc, tied, open);   // Warmwell's (outfit-town.js)
  } else if (top === 'parka') {
    const K = PARKA, G = looseBody(T, B.hem, S, K.hide, K.seam);
    // the fur: a thick ruff round the neck (the hood's own, where the hood meets it), and round the hem
    T.push(G.collar(K.fur, 0.594, 0.04, { ink: 1, sides: 9 }));
    B.hem.push(part(tor(S.r1 + 0.006, 0.034, 7, 30), K.fur, { y: S.hem, rx: PI / 2 }));
    // quilted: a stitched seam round it every few inches
    for (const y of K.quilt) (y < HEM_Y ? B.hem : T).push(G.shell(K.seam, { y0: y + 0.007, y1: y - 0.007, off: 0.003, ink: 0 }));
    // down the front: a strip and three toggles of bone
    T.push(G.band(K.seam, [[0, 0.58], [0, HEM_Y]], 0.03, 0.005, { ink: 0 }));
    B.hem.push(G.band(K.seam, [[0, HEM_Y], [0, S.hem + 0.03]], 0.03, 0.005, { ink: 0 }));
    if (p.extra.style !== 'apron') for (const y of tied ? [0.26, 0.38] : [0.14, 0.26, 0.38]) T.push(G.pin([thin(part(cyl(0.011, 0.011, 0.05, 8), K.bone, { rz: PI / 2, z: 0.012 }), 0.5)], 0, y, { off: 0.004 }));
  } else if (top === 'coat') {
    const G = layer(S), edge = (y) => S.open + 0.19 * Math.max(0, HEM_Y - y) / 0.28;
    if (open) shirtCollar(T, sc.base);
    T.push(G.shell(tc.base, { y1: HEM_Y, a0: S.open, a1: TAU - S.open, edges: 'lr', th: 0.024, rim: 0.6 }));
    const skirts = (y0, y1) => (u, v) => { const y = y0 + (y1 - y0) * v, o = edge(y); return [o + u * (TAU - 2 * o), y]; };
    B.hem.push(
      G.sheet(tc.base, skirts(HEM_Y, S.flare[0]), { nu: 26, nv: 7, off: 0, edges: 'lrb', lining: tc.dark, th: 0.009 }),
      G.sheet(tc.dark, skirts(S.flare[0] + 0.03, S.flare[0] + 0.002), { nu: 26, nv: 1, off: 0.003, ink: 0 }),
    );
    for (const s of [-1, 1]) {
      // lapels, turned back from the open front, and a row of buttons below them
      T.push(G.sheet(tc.dark, (u, v) => { const k = v < 0.55 ? 0.14 + 0.24 * (v / 0.55) : 0.38 * (1 - (v - 0.55) / 0.45); return [s * (S.open + 0.015 + u * k), 0.575 - v * 0.255]; }, { nu: 5, nv: 11, off: 0.009, edges: 'rtb', ink: 0.4 }));
      for (const y of [0.17, 0.225, 0.28]) T.push(G.stud(GOLD, s * 0.62, y, 0.015));
    }
  }
}

// ------------------------------------------------------------------- arms
function buildArms(B, p, c) {
  const top = p.top.style, tc = c.top, sc = c.shirt;
  const L1 = ARM_L1, wrist = ARM_L2 - 0.065;
  for (const s of [1, -1]) {
    const SH = s > 0 ? B.shL : B.shR, EL = s > 0 ? B.elL : B.elR;
    if (top === 'tank') {
      SH.push(
        ball(0.057, c.skin),
        tube(0.057, 0.045, 0, -L1, c.skin),
      );
    } else if (top === 'coat' || top === 'jumper' || top === 'smock' || top === 'quilted') {
      SH.push(
        ball(0.069, tc.base),
        tube(0.069, 0.058, 0, -L1, tc.base),
      );
    } else if (top === 'parka') {
      SH.push(
        ball(0.079, PARKA.hide),
        tube(0.079, 0.066, 0, -L1, PARKA.hide),
        hoop(0.075, 0.009, -0.14, PARKA.seam),
      );
    } else {
      const sleeve = sc.base;
      const cuff = top === 'poncho' ? sc.dark : tc.base;
      SH.push(
        ball(0.067, sleeve),
        cuffed(0.067, 0.061, 0, -0.13, sleeve),
        hoop(0.06, 0.01, -0.13, cuff, {}),
        tube(0.05, 0.045, -0.12, -L1, c.skin),
      );
      if (top === 'sailor') SH.push(hoop(0.065, 0.008, -0.07, tc.base));
    }
    if (top === 'parka') {
      EL.push(
        ball(0.066, PARKA.hide),
        cuffed(0.066, 0.06, 0, -wrist + 0.035, PARKA.hide),
        hoop(0.063, 0.008, -0.09, PARKA.seam),
        hoop(0.058, 0.026, -wrist + 0.03, PARKA.fur),
        tube(0.036, 0.036, -wrist + 0.03, -wrist, c.skin),
      );
    } else if (top === 'coat' || top === 'jumper' || top === 'smock' || top === 'quilted') {
      EL.push(
        ball(0.058, tc.base),
        cuffed(0.058, 0.05, 0, -wrist + 0.03, tc.base),
        hoop(0.05, 0.013, -wrist + 0.03, top === 'coat' || top === 'quilted' ? sc.base : tc.dark),
        tube(0.036, 0.036, -wrist + 0.03, -wrist, c.skin),
      );
    } else {
      EL.push(
        ball(0.045, c.skin),
        tube(0.045, 0.036, 0, -wrist, c.skin),
      );
    }
    EL.push(
      cuffed(0.041, 0.041, -wrist + 0.015, -wrist - 0.02, GLOVE),
      part(sph(0.043, 10, 8), GLOVE, { y: -ARM_L2 + 0.004, sx: 0.8, sy: 1.25 }),
      part(sph(0.02, 6, 4), GLOVE, { x: s * -0.03, y: -ARM_L2 + 0.016, z: 0.028 }),
    );
  }
}
