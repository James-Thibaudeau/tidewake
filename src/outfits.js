// Geometry for the body and every garment on it. The head and what is on it are
// built by outfit-head.js, outfit-hair.js, outfit-hats.js and outfit-face.js.
//
// buildOutfit(profile) returns, for each bone of the explorer's skeleton, a
// list of vertex-coloured parts (in that bone's local space) which the
// Explorer merges into one inked mesh per bone. The skeleton itself (and the
// coordinates below) lives in explorer.js; the numbers here are shared with it.
import * as THREE from 'three';
import { SKIN_TONES, HAIR_COLORS, CLOTH_COLORS, color } from './cosmetics.js';
import { part, mergeParts, inward, group, flat, cyl, sph, box, tor, cone, mix, made, PI, TAU, HC, HEAD_SCALE, GOLD } from './outfit-kit.js';
import { buildHead } from './outfit-head.js';
import { whistle, spots, apron, dividers } from './outfit-crew.js';
import { HARBOR, harborTail, watchCloak, furCollar, SMOCK, smock, QUILTED, quilted, coralBrooch, redSash } from './outfit-town.js';

export { part, mergeParts, made, HC, HEAD_SCALE };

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

// How far the outer layer sits from the torso centre at chest height, so
// straps and packs ride on top of whatever is worn.
const CHEST_R = { vest: 0.232, sailor: 0.222, tank: 0.222, coat: 0.262, poncho: 0.292, jumper: 0.238, parka: 0.272, smock: 0.254, quilted: 0.262 };
// Half the angle each poncho panel (front, back) wraps; the rest is open at the sides
const PONCHO_HALF = 0.82;
// The middle height of the sailor shirt's collar flap on the back
const SAILOR_FLAP = 0.45;

// ------------------------------------------------------------ back profile
// The scarf tail hangs down the back and has to ride over whatever is worn.
// backProfile() gives the outer radius of the clothes round the torso axis at
// each height (torso space), sampled every BACK_STEP from BACK_TOP down to
// -0.3. It mirrors the torso geometry in buildTorso/buildExtra; the explorer
// lifts the tail just clear of it (see Explorer.aimTail).
export const BACK_TOP = 0.62, BACK_STEP = 0.02;
const BACK_N = Math.round((BACK_TOP + 0.3) / BACK_STEP) + 1;

function backProfile(p) {
  const r = new Float32Array(BACK_N);
  // Every piece also widens the samples either side of it, so thin rings
  // (hems, stripes) between two samples aren't missed.
  const each = (y0, y1, f) => {
    for (let i = 0; i < BACK_N; i++) {
      const y = BACK_TOP - i * BACK_STEP;
      if (y > y0 + BACK_STEP || y < y1 - BACK_STEP) continue;
      r[i] = Math.max(r[i], f(Math.min(y0, Math.max(y1, y))));
    }
  };
  const ring = (y0, y1, r0, r1 = r0) => each(y0, y1, (y) => r0 + (r1 - r0) * (y0 - y) / (y0 - y1 || 1));
  const dome = (yc, rr, h) => each(yc + h, yc, (y) => rr * Math.sqrt(Math.max(0, 1 - ((y - yc) / h) ** 2)));
  const shirt = () => { ring(0.51, 0.13, 0.205, 0.235); dome(0.5, 0.205, 0.113); };

  // hips and belt; the skirt flares out below them
  ring(0.1, -0.04, 0.235, 0.225);
  ring(0.1375, 0.0825, 0.245);
  if (p.bottom.style === 'skirt') { ring(0.05, -0.17, 0.236, skirtHem(p) + 0.004); }

  const top = p.top.style;
  if (top === 'vest') {
    shirt();
    ring(0.465, 0.135, 0.228, 0.255);
    dome(...YOKE.vest);
  } else if (top === 'sailor') {
    shirt();
    for (const y of [0.2, 0.27, 0.34, 0.41]) ring(y + 0.013, y - 0.013, 0.235 - ((y - 0.13) / 0.38) * 0.03 + 0.015);
    ring(0.525, 0.375, shirtR(SAILOR_FLAP) + 0.016); // the collar flap
    ring(0.4, 0.376, shirtR(0.388) + 0.02);          // and its trim
  } else if (top === 'tank') {
    shirt();
    ring(0.212, 0.188, 0.232);
  } else if (top === 'poncho') {
    shirt();
    dome(0.52, 0.214, 0.107);
    ring(0.52, 0.1, 0.218, 0.35);
    ring(0.205, 0.175, 0.322);
    ring(0.253, 0.227, 0.304);
    ring(0.125, 0.05, 0.36); // hem and tassels
  } else if (top === 'jumper') {
    ring(0.51, 0.08, 0.215, 0.246);
    dome(0.51, 0.215, 0.118);
    ring(0.1325, 0.0675, 0.254);
  } else if (top === 'coat') {
    shirt();
    ring(0.49, -0.01, 0.232, 0.268);
    dome(...YOKE.coat);
    ring(0.01, -0.25, 0.268, 0.335);
    ring(-0.225, -0.255, 0.337);
  } else if (top === 'parka') {
    ring(PARKA.top, PARKA.hem, PARKA.r0, PARKA.r1);
    dome(PARKA.top, PARKA.r0, 0.13);
    for (const y of PARKA.quilt) ring(y + 0.012, y - 0.012, parkaR(y) + 0.012);
    ring(PARKA.hem + 0.035, PARKA.hem - 0.035, PARKA.r1 + 0.035);   // the fur round the hem
  } else if (top === 'smock') {
    ring(SMOCK.top, SMOCK.hem, SMOCK.r0, SMOCK.r1);
    dome(SMOCK.top, SMOCK.r0, SMOCK.r0 * 0.5);
  } else if (top === 'quilted') {
    ring(QUILTED.top, QUILTED.hem, QUILTED.r0, QUILTED.r1);
    dome(QUILTED.top, QUILTED.r0, QUILTED.r0 * 0.5);
  }

  if (p.extra.style === 'satchel') {
    // the strap lies across the back, on top of whatever is worn
    for (let i = 0; i < BACK_N; i++) {
      const y = BACK_TOP - i * BACK_STEP;
      if (y <= 0.58 && y >= 0.12) r[i] += STRAP + 0.002;
    }
  }
  return r;
}

// ------------------------------------------------------------- body shape
// The torso and everything worn on it are modelled round a plain barrel, then
// a smooth field narrows them into a body: hips, a waist, a chest that is
// wider than it is deep, and shoulders. Every layer goes through the same
// field, so clothes, straps and packs keep sitting on one another.
//   [torso height, width factor, depth factor]
const BODY = [
  [-0.3, 0.8, 0.64], [-0.04, 0.74, 0.58], [0.07, 0.72, 0.56], [0.18, 0.65, 0.5],
  [0.3, 0.76, 0.56], [0.42, 0.87, 0.61], [0.5, 0.9, 0.6], [0.58, 0.86, 0.66], [0.66, 0.8, 0.8],
];
const _bk = { kx: 1, kz: 1 };
function bodyAt(y) {
  let i = 1;
  while (i < BODY.length - 1 && y > BODY[i][0]) i++;
  const a = BODY[i - 1], b = BODY[i];
  const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), e = t * t * (3 - 2 * t);
  _bk.kx = a[1] + (b[1] - a[1]) * e;
  _bk.kz = a[2] + (b[2] - a[2]) * e;
  return _bk;
}
/** Depth factor of the body field at torso height `y` (for things placed behind the back). */
export const bodyDepth = (y) => bodyAt(y).kz;
/** Width factor of the body field at torso height `y` (for things hung at the side). */
export const bodyWidth = (y) => bodyAt(y).kx;

/**
 * A flat band lying on the clothes: straps, pocket flaps, lapels. `R(y)` is
 * the surface radius at each height (and angle: see buildOutfit's `on`), `pts` a path of
 * [angle round the body (0 = front, toward +x), height]; the band is `w` wide
 * across the path and stands `th` proud. Built round the barrel, so it takes
 * the body's shape with everything else.
 */
function band(col, R, pts, w, th, seg = 6) {
  const P = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const t = k / seg;
      P.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
    }
  }
  P.push(pts[pts.length - 1]);
  const C = P.map(([a, y]) => { const r = R(y, a); return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); });
  const pos = [], idx = [], n = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3();
  P.forEach(([a], i) => {
    n.set(Math.sin(a), 0, Math.cos(a));
    t.subVectors(C[Math.min(i + 1, C.length - 1)], C[Math.max(i - 1, 0)]).normalize();
    side.crossVectors(n, t).normalize().multiplyScalar(w / 2);
    // sunk a little into the cloth so no gap shows under the edges
    for (const [u, v] of [[-1, -0.012], [-1, th], [1, th], [1, -0.012]]) {
      pos.push(C[i].x + side.x * u + n.x * v, C[i].y + side.y * u, C[i].z + side.z * u + n.z * v);
    }
  });
  for (let i = 0; i < P.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k, b = i * 4 + (k + 1) % 4;
      idx.push(a, a + 4, b, b, a + 4, b + 4);
    }
  }
  const e = (P.length - 1) * 4;
  idx.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  return part(g, col);
}
/** Where a point `off` outside the clothes sits, as a part transform (it faces outward). */
const onBody = (R, a, y, off = 0) => ({ x: (R(y, a) + off) * Math.sin(a), y, z: (R(y, a) + off) * Math.cos(a), ry: a });
/**
 * A cord (or, thicker, a roll of cloth) worn round the neck, lying on the clothes
 * all the way: down the chest to height `low` in front, over the shoulders and
 * round behind the neck.
 */
function cord(col, R, low, th, high = 0.562) {
  const pts = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU - PI, k = Math.min(1, Math.abs(a) / 1.45), y = low + (high - low) * k * k * (3 - 2 * k), r = R(y, a) + th * 0.6;
    pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)));
  }
  return part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 66, th, 6, true), col);
}
/** A piece of cloth lying on the clothes: `at(u, v)` gives its [angle, height] for u -1..1, v 0..1; it stands `th` proud, its edges tucked down. */
function patch(col, R, at, th, nu = 10, nv = 8) {
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [a, y] = at((i / nu) * 2 - 1, j / nv), rim = i === 0 || j === 0 || i === nu || j === nv, r = R(y, a) + (rim ? -0.008 : th);
    pos.push(r * Math.sin(a), y, r * Math.cos(a));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const p = j * (nu + 1) + i;
    idx.push(p, p + nu + 1, p + 1, p + 1, p + nu + 1, p + nu + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return part(g, col);
}
/** A tube of cloth from height y0 down to y1 with rows enough to bend (what hangs below the hips: explorer-cloth.js). */
const drape = (r0, r1, y0, y1, col, { seg = 26, rows = 5, ts = 0, tl = TAU } = {}) => part(new THREE.CylinderGeometry(r0, r1, y0 - y1, seg, rows, true, ts, tl), col, { y: (y0 + y1) / 2 });

/** Mark a torso part as rigid: it is authored on the shaped body and isn't reshaped with the clothes. */
const rigid = (g) => { g.userData.rigid = true; return g; };
/** What outfit-crew.js and outfit-town.js build their keepsakes with: the same helpers as everything here. */
const crewKit = (R) => ({ part, group, rigid, flat, inward, band, cord, patch, drape, yoke, onBody, R, bodyWidth, bodyDepth });

/** Narrow a torso-space part into the body's shape, in place. */
function shapeBody(geo) {
  if (geo.userData.rigid) return geo;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const { kx, kz } = bodyAt(pos.getY(i));
    pos.setX(i, pos.getX(i) * kx);
    pos.setZ(i, pos.getZ(i) * kz);
    if (nor) {
      const nx = nor.getX(i) / kx, ny = nor.getY(i), nz = nor.getZ(i) / kz, l = Math.hypot(nx, ny, nz) || 1;
      nor.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  return geo;
}

/** Outer radius of the clothes at torso height `y`, from a backProfile(). */
export function backRadius(back, y) {
  const f = (BACK_TOP - y) / BACK_STEP;
  if (f < 0) return 0;
  const i = Math.floor(f);
  if (i >= BACK_N - 1) return back[BACK_N - 1];
  return Math.max(back[i], back[i + 1]);
}

/** The clothes' radius at torso height `y`, interpolated (backRadius errs outward; this follows the surface). */
function surfaceRadius(back, y) {
  const f = Math.min(BACK_N - 1, Math.max(0, (BACK_TOP - y) / BACK_STEP)), i = Math.min(BACK_N - 2, Math.floor(f));
  return back[i] + (back[i + 1] - back[i]) * (f - i);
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
  // the outer surface of the clothes (without bags), for things that lie on them
  const worn = backProfile({ ...p, extra: { style: 'none' } });
  // (down the front, where a vest or a coat stands open, that is the shirt under it)
  const gap = YOKE_GAP[p.top.style];
  const R = (y, a) => {
    const r = surfaceRadius(worn, y);
    if (!gap || a == null || y < 0.135 || y > 0.6) return r;
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), k = Math.min(1, Math.max(0, (d - gap + 0.17) / 0.14));
    return shirtR(y) + (r - shirtR(y)) * k * k * (3 - 2 * k);
  };
  buildLegs(B, p, c);
  buildTorso(B, p, c, R);
  buildArms(B, p, c);
  buildNeck(B, p, c, tail, R);
  buildExtra(B, p, c, R);
  for (const g of [...B.torso, ...B.hem]) shapeBody(g);
  if (tail.back) {
    // the scarf tail rides over the shaped back
    tail.anchor.z *= bodyDepth(tail.anchor.y);
    for (let i = 0; i < BACK_N; i++) tail.back[i] *= bodyDepth(BACK_TOP - i * BACK_STEP);
  }
  // the neck (not part of the barrel, so it keeps its own shape)
  B.torso.push(
    part(cyl(0.05, 0.058, 0.16, 10), c.skin, { y: 0.6 }),
    part(sph(0.058, 10, 6), c.skin, { y: 0.53, sy: 0.6 }),
  );
  buildHead(B, p, c);
  // long skirts of cloth at the hip: the arms hang a little wider to clear them
  const armOut = { coat: 0.09, poncho: 0.04, parka: 0.06, smock: 0.05, quilted: 0.055 }[p.top.style] ?? 0;
  return { parts: B, tail, armOut };
}

// ------------------------------------------------------------------- legs
// Thigh (hip bone), shin (knee bone) and foot (ankle bone), each modelled
// hanging straight down from its joint.
/** A tapered limb section from height y0 down to y1. */
const tube = (r0, r1, y0, y1, col, seg = 10, t = {}) => part(cyl(r0, r1, y0 - y1, seg), col, { y: (y0 + y1) / 2, ...t });
const hoop = (r, th, y, col, t = {}) => part(tor(r, th, 5, 12), col, { y, rx: PI / 2, ...t });

function buildLegs(B, p, c) {
  const bst = p.bottom.style, bcol = c.bottom, boots = p.boots.style, kcol = c.boots, hide = leather(kcol.base), hide2 = leather(kcol.dark);
  const TH = HIP_Y - KNEE_Y, SH = KNEE_Y - ANKLE_Y;
  const long = bst === 'trousers' || bst === 'cargo';
  for (const s of [1, -1]) {
    const H = s > 0 ? B.hipL : B.hipR, K = s > 0 ? B.kneeL : B.kneeR, F = s > 0 ? B.footL : B.footR;

    // ---- thigh
    if (bst === 'skirt') {
      // the skirt hangs from the torso
      H.push(part(sph(0.076, 10, 6), c.skin), tube(0.076, 0.058, 0, -TH, c.skin));
    } else if (long) {
      H.push(part(sph(0.084, 10, 6), bcol.base), tube(0.084, 0.064, 0, -TH, bcol.base, 12));
      if (bst === 'cargo') {
        H.push(
          part(box(0.03, 0.1, 0.1), bcol.dark, { x: s * 0.07, y: -0.2 }),
          part(box(0.034, 0.025, 0.108), bcol.base, { x: s * 0.072, y: -0.148 }),
        );
      }
    } else {
      // shorts to mid-thigh, a little loose at the cuff
      H.push(
        part(sph(0.084, 10, 6), bcol.base),
        tube(0.084, 0.08, 0, -0.19, bcol.base, 12),
        hoop(0.078, 0.012, -0.19, bcol.dark),
        tube(0.07, 0.058, -0.17, -TH, c.skin),
      );
    }

    // ---- knee and shin: trouser legs bend with the knee
    if (long) {
      K.push(
        part(sph(0.064, 10, 6), bcol.base),
      );
      // down to the ankle over sandals, tucked into anything taller
      const tuck = { tall: -0.13, woolSocks: -0.14, chunky: -0.27 }[boots];
      if (tuck) K.push(tube(0.064, 0.053, 0, tuck, bcol.base, 12));
      else K.push(tube(0.064, 0.055, 0, -SH + 0.07, bcol.base, 12), hoop(0.054, 0.011, -SH + 0.075, bcol.dark), tube(0.04, 0.038, -SH + 0.09, -SH, c.skin));
    } else {
      K.push(
        part(sph(0.058, 10, 6), c.skin),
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
        tube(0.071, 0.06, -0.09, -SH - 0.012, hide, 14),
        hoop(0.069, 0.014, -0.09, hide2),
        hoop(0.064, 0.009, -0.24, hide2),
        part(box(0.024, 0.03, 0.026), BUCKLE, { x: s * 0.066, y: -0.24 }),
      );
      shoe(hide, kcol.dark);
    } else if (boots === 'woolSocks') {
      // Grandma's wool socks: pulled up the shin with the top rolled over, in plain old boots
      K.push(
        tube(0.064, 0.052, -0.1, -SH - 0.012, kcol.base, 12),
        hoop(0.064, 0.018, -0.1, kcol.dark),
        flat(hoop(0.059, 0.006, -0.16, kcol.dark)),
        flat(hoop(0.057, 0.006, -0.2, kcol.dark)),
      );
      shoe(leather('#6e4224'), '#35200f');
    } else { // chunky
      if (!long) K.push(tube(0.053, 0.049, -0.19, -0.26, SOCK));
      K.push(
        tube(0.062, 0.06, -0.245, -SH - 0.012, hide, 12),
        hoop(0.061, 0.014, -0.245, hide2),
      );
      shoe(hide, kcol.dark);
    }
  }
}

// ------------------------------------------------------------------ torso
/** The shirt's radius at torso height `y`: a tapered body with rounded shoulders on top. */
const shirtR = (y) => (y <= 0.5 ? 0.235 - ((y - 0.13) / 0.38) * 0.03 : 0.205 * Math.sqrt(Math.max(0, 1 - ((y - 0.5) / 0.113) ** 2)));
// The fur parka (Frostspire's keepsake): thick and quilted, from the shoulders to below the hips, in the fur hood's
// hide with the hood's fur at the collar, the cuffs and the hem, so that the two together look like one coat with
// its hood up. Its own colours: the hood's are fixed, and so are these.
const PARKA = { top: 0.5, hem: -0.15, r0: 0.248, r1: 0.292, quilt: [-0.05, 0.05, 0.15, 0.25, 0.35, 0.44], hide: '#8a6a4a', seam: '#6c5036', fur: '#f1e9da', bone: made('shell', '#e4d8bd') };
const parkaR = (y) => PARKA.r0 + (PARKA.r1 - PARKA.r0) * (PARKA.top - y) / (PARKA.top - PARKA.hem);
// Shoulders for a garment worn over the shirt: [where its body ends, radius
// there, how high it domes]. `open` is half the gap left down the front.
const YOKE_GAP = { vest: 0.5, coat: 0.45 };
const YOKE = { vest: [0.465, 0.229, 0.16], coat: [0.49, 0.233, 0.138] };
function yoke(col, [y, r, h], open) {
  // a dome over the shirt's shoulders with a hole for the neck
  return part(sph(r, 22, 8, PI / 2 + open, TAU - 2 * open, 0.55, PI / 2 - 0.55), col, { y, sy: h / r });
}
function shirtBody(T, col) {
  T.push(
    part(cyl(0.205, 0.235, 0.38, 16), col, { y: 0.32 }),
    part(sph(0.205, 16, 8, 0, TAU, 0, PI / 2), col, { y: 0.5, sy: 0.55 }),
  );
}
/** A turned-down collar round the neck, open at the throat. */
function shirtCollar(T, col) {
  for (const s of [-1, 1]) {
    T.push(patch(col, shirtR, (u, v) => {
      const k = (u + 1) / 2, a = 0.1 + k * (PI - 0.1), fall = 0.05 + 0.035 * Math.max(0, 1 - k * 2.2);
      return [s * a * (1 + 0.5 * v * Math.max(0, 0.2 - k)), 0.592 - 0.022 * Math.max(0, 1 - k * 3) - v * fall];
    }, 0.014, 14, 4));
    if (s < 0) turnOut(T[T.length - 1]);
  }
}
/** A mirrored patch winds the wrong way round: put it right (its normals too). */
function turnOut(g) {
  return inward(g);
}

/** How wide a skirt is at its hem. */
const skirtHem = (p) => (['coat', 'parka'].includes(p.top.style) || p.extra.style === 'apron' ? 0.27 : 0.31);

function buildTorso(B, p, c, R) {
  const T = B.torso, top = p.top.style, tc = c.top, sc = c.shirt;
  // hips, belt and neck are always there
  T.push(part(cyl(0.235, 0.225, 0.14, 16), c.bottom.base, { y: 0.03 }));
  if (p.bottom.style === 'skirt') {
    // (it hangs closer under anything long)
    const hem = skirtHem(p), at = (y) => 0.236 + (hem - 0.236) * (0.05 - y) / 0.22;
    B.hem.push(
      drape(0.236, hem, 0.05, -0.17, c.bottom.base),
      inward(drape(0.23, hem - 0.006, 0.05, -0.17, c.bottom.dark)),   // (a lining, or the ink would fill the inside)
      flat(drape(at(-0.135) + 0.004, hem + 0.004, -0.135, -0.171, c.bottom.dark, { rows: 1 })),
    );
    // pleats, creased into it
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.13;
      B.hem.push(flat(drape(at(-0.01) + 0.003, at(-0.135) + 0.003, -0.01, -0.135, c.bottom.dark, { seg: 1, rows: 4, ts: a, tl: 0.05 })));
    }
  }
  // (a jumper, a parka, a smock and a quilted jacket come down over the belt)
  if (top !== 'jumper' && top !== 'parka' && top !== 'smock' && top !== 'quilted') {
    T.push(
      part(cyl(0.245, 0.245, 0.055, 16), BELT, { y: 0.11 }),
      part(box(0.085, 0.065, 0.03), BUCKLE, { y: 0.11, z: 0.245 }),
      part(box(0.045, 0.03, 0.035), BELT, { y: 0.11, z: 0.25 }),
    );
  }

  if (top === 'vest') {
    shirtBody(T, sc.base);
    T.push(
      part(cyl(0.228, 0.255, 0.33, 16, true, 0.5, TAU - 1.0), tc.base, { y: 0.3 }),
      flat(part(cyl(0.257, 0.258, 0.022, 16, true, 0.5, TAU - 1.0), tc.dark, { y: 0.147 })),
      yoke(tc.base, YOKE.vest, 0.5), // over the shoulders: the sleeves come out of its armholes
    );
    shirtCollar(T, sc.base);
    // a patch pocket on each side, with a buttoned flap
    for (const s of [-1, 1]) {
      const a = s * 0.78;
      T.push(
        flat(band(tc.dark, R, [[a - 0.2, 0.255], [a + 0.2, 0.255]], 0.085, 0.008, 4)),
        flat(band(mix(tc.base, tc.dark, 0.35), R, [[a - 0.22, 0.305], [a + 0.22, 0.305]], 0.036, 0.014, 4)),
        flat(part(sph(0.013, 8, 6), BUCKLE, onBody(R, a, 0.298, 0.014))),
      );
    }
  } else if (top === 'sailor') {
    shirtBody(T, sc.base);
    // stripes around the body
    for (const y of [0.2, 0.27, 0.34, 0.41]) {
      const r = (yy) => 0.235 - ((yy - 0.13) / 0.38) * 0.03 + 0.004;
      T.push(flat(part(cyl(r(y + 0.013), r(y - 0.013), 0.026, 24, true), tc.base, { y })));
    }
    // the big square collar flap on the back and its front points
    T.push(
      band(tc.base, shirtR, [[PI - 0.95, SAILOR_FLAP], [PI + 0.95, SAILOR_FLAP]], 0.15, 0.012, 10),
      flat(band(sc.base, shirtR, [[PI - 0.95, 0.388], [PI + 0.95, 0.388]], 0.014, 0.016, 10)),
    );
    // it comes over the shoulders and down to a point on the chest, where a tie holds it
    for (const s of [-1, 1]) {
      const g = patch(tc.base, shirtR, (u, v) => { const k = (u + 1) / 2; return [s * (0.03 + k * (2.2 - 1.55 * v * (1 - k) - 0.25 * v)), 0.588 - v * (0.055 + 0.105 * (1 - k)) - 0.035 * (1 - k)]; }, 0.014, 12, 5);
      T.push(s < 0 ? turnOut(g) : g);
    }
    if (p.neck.style === 'none' || HANGS.has(p.neck.style)) T.push(part(sph(0.03, 10, 8), c.neck.base, { ...onBody(shirtR, 0, 0.415, 0.012), sx: 1.5, sz: 0.7 }));
  } else if (top === 'tank') {
    T.push(
      part(cyl(0.205, 0.235, 0.38, 16), tc.base, { y: 0.32 }),
      part(sph(0.205, 16, 8, 0, TAU, 0, PI / 2), tc.base, { y: 0.5, sy: 0.55 }),
      part(tor(0.22, 0.012, 4, 20), tc.dark, { y: 0.2, rx: PI / 2 }),
      part(tor(0.085, 0.014, 4, 14), tc.dark, { y: 0.565, rx: PI / 2 + 0.25, sy: 1.1 }),
    );
  } else if (top === 'poncho') {
    shirtBody(T, sc.base);
    T.push(
      part(sph(0.214, 18, 6, 0, TAU, 0, PI / 2), tc.base, { y: 0.52, sy: 0.5 }),
      part(tor(0.085, 0.02, 5, 14), tc.dark, { y: 0.575, rx: PI / 2 }),
    );
    // A front and a back panel drape from the shoulders to just over the
    // belt. The sides stay open so the arms hang and swing in the gaps
    // instead of through the cloth.
    const panel = (r0, r1, h, y, col, a) => part(cyl(r0, r1, h, 9, true, a - PONCHO_HALF, PONCHO_HALF * 2), col, { y });
    for (const a of [0, PI]) {
      T.push(
        panel(0.218, 0.35, 0.42, 0.31, tc.base, a),
        // ...with a lining, or the ink outline would show through the open
        // sides as a solid black inside
        inward(part(cyl(0.215, 0.347, 0.42, 9, true, a - PONCHO_HALF, PONCHO_HALF * 2), tc.dark, { y: 0.31 })),
        flat(panel(0.314, 0.324, 0.03, 0.19, tc.dark, a)),
        flat(panel(0.299, 0.307, 0.026, 0.24, sc.base, a)),
        panel(0.352, 0.356, 0.04, 0.105, tc.dark, a),
      );
      // tassels along the hem
      for (let i = 0; i < 6; i++) {
        const t = a + (i / 5 - 0.5) * PONCHO_HALF * 1.85;
        T.push(part(box(0.018, 0.05, 0.018), tc.dark, { x: Math.sin(t) * 0.35, y: 0.075, z: Math.cos(t) * 0.35 }));
      }
    }
  } else if (top === 'jumper') {
    // Grandma's fisherman's jumper: thick knit to the belt, a ribbed hem, a roll neck, and cables down the front
    T.push(
      part(cyl(0.215, 0.246, 0.43, 32), tc.base, { y: 0.295 }),
      part(sph(0.215, 32, 8, 0, TAU, 0, PI / 2), tc.base, { y: 0.51, sy: 0.55 }),
      part(cyl(0.252, 0.254, 0.065, 32), tc.dark, { y: 0.1 }),
      part(tor(0.088, 0.034, 6, 16), tc.base, { y: 0.575, rx: PI / 2 }),
      part(tor(0.09, 0.01, 4, 16), tc.dark, { y: 0.56, rx: PI / 2 }),
    );
    for (const a of [-0.42, 0, 0.42]) T.push(flat(band(tc.dark, R, [[a, 0.46], [a, 0.15]], 0.034, 0.009, 8)));
    for (const a of [-0.21, 0.21]) for (const y of [0.2, 0.28, 0.36]) T.push(flat(part(sph(0.016, 8, 6), tc.dark, onBody(R, a, y, 0.002))));
  } else if (top === 'smock') {
    smock(T, B.hem, tc, crewKit(R));   // Driftwood Landing's (outfit-town.js)
  } else if (top === 'quilted') {
    quilted(T, B.hem, tc, sc, crewKit(R));   // Warmwell's (outfit-town.js)
  } else if (top === 'parka') {
    const K = PARKA;
    T.push(
      part(cyl(K.r0, parkaR(0.02), K.top - 0.02, 26), K.hide, { y: (K.top + 0.02) / 2 }),
      part(sph(K.r0, 18, 8, 0, TAU, 0, PI / 2), K.hide, { y: K.top, sy: 0.13 / K.r0 }),
      // the fur: a thick ruff round the neck (the hood's own, where the hood meets it), and round the hem
      part(tor(0.112, 0.05, 7, 18), K.fur, { y: 0.575, rx: PI / 2 }),
      );
    B.hem.push(
      drape(parkaR(0.025), K.r1, 0.025, K.hem, K.hide),
      inward(drape(parkaR(0.025) - 0.006, K.r1 - 0.006, 0.025, K.hem, K.seam)),
      part(tor(K.r1 + 0.008, 0.034, 6, 26), K.fur, { y: K.hem, rx: PI / 2 }),
    );
    // quilted: a stitched seam round it every few inches, puffing out between
    for (const y of K.quilt) (y < 0.02 ? B.hem : T).push(flat(part(cyl(parkaR(y) + 0.004, parkaR(y) + 0.005, 0.016, 26, true), K.seam, { y })));
    // down the front: a strip and three toggles of bone
    T.push(flat(band(K.seam, R, [[0, 0.5], [0, 0.03]], 0.04, 0.006, 8)));
    B.hem.push(flat(band(K.seam, R, [[0, 0.03], [0, K.hem + 0.035]], 0.04, 0.006, 5)));
    for (const y of [0.14, 0.26, 0.38]) T.push(part(cyl(0.013, 0.013, 0.06, 6), K.bone, { ...onBody(R, 0, y, 0.012), rz: PI / 2 }));
  } else if (top === 'coat') {
    shirtBody(T, sc.base);
    shirtCollar(T, sc.base);
    T.push(
      part(cyl(0.232, 0.268, 0.5, 18, true, 0.45, TAU - 0.9), tc.base, { y: 0.24 }),
      yoke(tc.base, YOKE.coat, 0.45),
          );
    B.hem.push(
      drape(0.268, 0.335, 0.012, -0.25, tc.base, { ts: 0.6, tl: TAU - 1.2 }),
      inward(drape(0.262, 0.329, 0.012, -0.25, tc.dark, { ts: 0.6, tl: TAU - 1.2 })),
      flat(drape(0.331, 0.339, -0.222, -0.251, tc.dark, { rows: 1, ts: 0.6, tl: TAU - 1.2 })),
    );
    for (const s of [-1, 1]) {
      // lapels, and a row of buttons down each front edge
      T.push(flat(band(tc.dark, R, [[s * 0.53, 0.5], [s * 0.64, 0.33]], 0.07, 0.01, 6)));
      for (const y of [0.21, 0.29, 0.37]) T.push(flat(part(sph(0.017, 8, 6), GOLD, onBody(R, s * 0.68, y, 0.006))));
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
        part(sph(0.058, 10, 8), c.skin),
        tube(0.056, 0.045, 0, -L1, c.skin),
      );
    } else if (top === 'coat' || top === 'jumper' || top === 'smock' || top === 'quilted') {
      SH.push(
        part(sph(0.07, 10, 8), tc.base),
        tube(0.068, 0.058, 0, -L1, tc.base),
      );
    } else if (top === 'parka') {
      SH.push(
        part(sph(0.08, 10, 8), PARKA.hide),
        tube(0.078, 0.068, 0, -L1, PARKA.hide),
        hoop(0.075, 0.009, -0.14, PARKA.seam),
      );
    } else {
      const sleeve = sc.base;
      const cuff = top === 'poncho' ? sc.dark : tc.base;
      SH.push(
        part(sph(0.067, 10, 8), sleeve),
        tube(0.066, 0.061, 0, -0.13, sleeve),
        hoop(0.06, 0.01, -0.13, cuff, {}),
        tube(0.05, 0.045, -0.12, -L1, c.skin),
      );
      if (top === 'sailor') SH.push(hoop(0.065, 0.008, -0.07, tc.base));
    }
    if (top === 'parka') {
      EL.push(
        part(sph(0.066, 8, 6), PARKA.hide),
        tube(0.066, 0.06, 0, -wrist + 0.035, PARKA.hide),
        hoop(0.063, 0.008, -0.09, PARKA.seam),
        hoop(0.058, 0.026, -wrist + 0.03, PARKA.fur),
        tube(0.036, 0.036, -wrist + 0.03, -wrist, c.skin),
      );
    } else if (top === 'coat' || top === 'jumper' || top === 'smock' || top === 'quilted') {
      EL.push(
        part(sph(0.058, 8, 6), tc.base),
        tube(0.058, 0.05, 0, -wrist + 0.03, tc.base),
        hoop(0.05, 0.013, -wrist + 0.03, top === 'coat' || top === 'quilted' ? sc.base : tc.dark),
        tube(0.036, 0.036, -wrist + 0.03, -wrist, c.skin),
      );
    } else {
      EL.push(
        part(sph(0.045, 8, 6), c.skin),
        tube(0.045, 0.036, 0, -wrist, c.skin),
      );
    }
    EL.push(
      tube(0.041, 0.041, -wrist + 0.015, -wrist - 0.02, GLOVE),
      part(sph(0.043, 10, 8), GLOVE, { y: -ARM_L2 + 0.004, sx: 0.8, sy: 1.25 }),
      part(sph(0.02, 6, 4), GLOVE, { x: s * -0.03, y: -ARM_L2 + 0.016, z: 0.028 }),
    );
  }
}

// ------------------------------------------------------------------- neck
/** Neckwear that hangs from a cord, and leaves the collar showing. */
const HANGS = new Set(['shells', 'whaleTail', 'idol', 'carvedfish', 'whistle']);
/** How low on the chest a pendant hangs. */
const PENDANT_Y = 0.488;

function buildNeck(B, p, c, tail, R) {
  const T = B.torso, st = p.neck.style, nc = c.neck;
  if (st === 'scarf' || st === 'grandScarf' || st === 'harborScarf') {
    const grand = st === 'grandScarf', knit = st === 'harborScarf';   // (Port Haven's, knitted in its colours: outfit-town.js)
    const base = grand ? '#c25a4c' : knit ? HARBOR.base : nc.base, dark = grand ? '#97423a' : knit ? HARBOR.dark : nc.dark;
    T.push(
      cord(base, (y) => R(y), 0.55, grand ? 0.056 : 0.052, 0.59),   // (a roll of cloth, resting on the collar all the way round)
      part(sph(0.05, 10, 8), dark, { ...onBody(R, 0.55, 0.545, 0.036), sy: 0.85, sz: 0.8 }),
      flat(part(cyl(0.132, 0.132, 0.05, 20), dark, { y: 0.602 })),   // (no gap between it and the neck)
    );
    // A backpack (and its bedroll) covers the back of the neck: the tail is
    // tucked away behind it.
    tail.visible = p.extra.style !== 'backpack';
    if (tail.visible) {
      // The tail comes out of a knot at the back of the neck, sitting on top of
      // whatever is worn round the shoulders, so it hangs over the clothes.
      const back = backProfile(p);
      let shoulder = 0;
      for (let y = 0.5; y <= 0.6; y += BACK_STEP) shoulder = Math.max(shoulder, backRadius(back, y));
      const ring = 0.17, az = Math.max(ring, shoulder + 0.025);
      tail.back = back;
      tail.anchor = { y: 0.55, z: -az };
      T.push(part(sph(0.06, 10, 8), base, {
        x: 0.02, y: 0.555, z: -(ring + az) / 2, sx: 1.1, sy: 0.75, sz: Math.max(1, ((az - ring) / 2 + 0.02) / 0.06),
      }));
    }
    if (grand) {
      // a longer, sun-faded scarf with a cream stripe and frayed end
      tail.seg2Z = 0.29;
      tail.len2 = 0.29;
      B.tail1.push(part(box(0.12, 0.03, 0.3), base, { z: 0.15 }));
      B.tail2.push(
        part(box(0.11, 0.028, 0.28), base, { z: 0.14 }),
        part(box(0.112, 0.032, 0.03), '#e8c98a', { z: 0.18 }),
        part(box(0.112, 0.032, 0.03), '#e8c98a', { z: 0.23 }),
        part(box(0.11, 0.03, 0.035), dark, { z: 0.27 }),
      );
    } else if (knit) {
      tail.seg2Z = 0.26;
      tail.len2 = 0.27;
      for (const a of [-0.45, 0.95, -1.3]) T.push(flat(part(tor(0.055, 0.012, 5, 12), a > 0 ? HARBOR.red : HARBOR.cream, { ...onBody(R, a, 0.556 + 0.02 * Math.abs(a), 0.03), order: 'YXZ', ry: a + PI / 2 })));
      harborTail(B.tail1, B.tail2);
    } else {
      tail.seg2Z = 0.21;
      tail.len2 = 0.205;
      B.tail1.push(part(box(0.11, 0.028, 0.22), base, { z: 0.11 }));
      B.tail2.push(
        part(box(0.1, 0.026, 0.2), base, { z: 0.1 }),
        part(box(0.1, 0.03, 0.03), dark, { z: 0.19 }),
      );
    }
  } else if (st === 'neckerchief' || st === 'ashKerchief' || st === 'spotted') {
    // (the ash-grey one is cut from a sail that came through the ash: grey, with a scorched hem)
    const ash = st === 'ashKerchief', base = ash ? '#8e8986' : nc.base, dark = ash ? '#4a4442' : nc.dark;
    // a roll round the neck, a knot, and the point lying on the chest
    T.push(
      cord(base, R, 0.508, 0.026, 0.572),
      patch(base, R, (u, v) => [u * (0.66 * (1 - v) + 0.03), 0.512 - v * 0.17], 0.016),
      part(sph(0.032, 10, 8), dark, { ...onBody(R, 0, 0.505, 0.022), sx: 1.15, sz: 0.8 }),
    );
    if (ash) T.push(flat(patch('#3a3230', R, (u, v) => [u * (0.2 * (1 - v) + 0.03), 0.392 - v * 0.05], 0.019)));
    if (st === 'spotted') spots(T, crewKit(R));   // Pip's (the old crew: outfit-crew.js)
  } else if (st === 'watchCloak') {
    watchCloak(T, B.hem, crewKit(R), CHEST_R[p.top.style] ?? 0.232);   // Northwatch's, and Frostharbor's collar (outfit-town.js)
  } else if (st === 'furCollar') {
    furCollar(T, crewKit(R));
  } else if (st === 'whistle') {
    whistle(T, crewKit(R), PENDANT_Y);   // Bram's bosun's whistle
  } else if (st === 'shawl') {
    // Grandma's shawl: heather wool draped from the neck over the shoulders, open at the front with its two
    // ends hanging down, a point down the back, and a cream fringe
    const WOOL = '#8f6f9c', WOOL2 = '#6c517c', FRINGE = '#efe4cf';
    const r = (CHEST_R[p.top.style] ?? 0.232) + 0.045;
    T.push(
      yoke(WOOL, [0.4, r, 0.245], 0.42),
      part(cyl(r, r + 0.008, 0.07, 24, true, 0.42, TAU - 0.84), WOOL, { y: 0.365 }),
      part(cyl(r + 0.01, r + 0.012, 0.02, 24, true, 0.42, TAU - 0.84), WOOL2, { y: 0.335 }),
      part(cone(0.22, 0.24, 3), WOOL, { y: 0.215, z: -(r - 0.015), rz: PI, rx: 0.12, sz: 0.28 }),
      part(cone(0.055, 0.06, 3), FRINGE, { y: 0.085, z: -(r - 0.03), rz: PI, rx: 0.12, sz: 0.28 }),
    );
    // the two ends, hanging from the shoulders down over whatever is worn, each with its fringe
    const over = (y, a) => {
      const w = y > 0.4 ? r * Math.sqrt(Math.max(0, 1 - ((y - 0.4) / 0.245) ** 2)) : r + 0.008, k = Math.min(1, Math.max(0, (y - 0.24) / 0.1));
      return Math.max(R(y, a) + 0.012, R(y, a) + 0.012 + (w - R(y, a) - 0.012) * k);
    };
    for (const s of [-1, 1]) {
      const end = (col, y0, y1, th, wide) => patch(col, over, (u, v) => [s * (0.56 + 0.12 * (1 - v)) + u * wide * (1 - 0.12 * v), y0 + (y1 - y0) * v], th, 6, 8);
      T.push(end(WOOL, 0.54, 0.2, 0.018, 0.24), flat(end(WOOL2, 0.262, 0.232, 0.024, 0.225)), end(FRINGE, 0.25, 0.15, 0.011, 0.215));
    }
  } else if (st === 'shells') {
    // a cord lying on the chest, shells along the front of it
    T.push(cord('#8a6a4a', R, PENDANT_Y, 0.007));
    const cols = ['#ffb3c1', '#fff4e6', '#f7d9a8', '#ffb3c1', '#fff4e6', '#f7d9a8', '#ffb3c1'];
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.235, k = Math.abs(a) / 1.45, y = PENDANT_Y + (0.562 - PENDANT_Y) * k * k * (3 - 2 * k) - 0.012;
      T.push(part(sph(i === 3 ? 0.029 : 0.024, 8, 6), made('shell', cols[i]), { ...onBody(R, a, y, 0.014), sy: 0.8, sz: 0.7 }));
    }
  } else if (st === 'whaleTail') {
    // A whale's tail carved from driftwood, hanging on a dark cord: the same
    // drape as the shell necklace, with the one pendant at the bottom of it.
    const CORD = '#3a2c22', WOOD = '#d9c7a3', WOOD2 = '#b59a70';
    T.push(cord(CORD, R, PENDANT_Y, 0.007));
    const tailParts = [
      part(sph(0.012, 6, 4), CORD, { y: -0.004 }),                                   // the knot it hangs from
      part(cone(0.017, 0.06, 6), WOOD2, { y: -0.036, sz: 0.55 }),                    // the stock, widening downwards
    ];
    // the two flukes, sweeping out and up from the bottom of the stock
    for (const s of [-1, 1]) tailParts.push(part(sph(0.03, 8, 5), WOOD, { x: s * 0.027, y: -0.066, sx: 1.0, sy: 0.42, sz: 0.3, rz: s * 0.55 }));
    T.push(group(tailParts, { ...onBody(R, 0, PENDANT_Y, 0.016), s: 1.3 }));
  } else if (st === 'idol') {
    // Tumbledown Key's idol on a plaited cord: a squat little figure of green stone, all head, with gold eyes
    const CORD = '#7a5426', JADE = '#5fae8c', JADE2 = '#3f8a6c', GOLD = made('brass', '#f2c94c');
    T.push(cord(CORD, R, PENDANT_Y, 0.007));
    const idol = [
      part(sph(0.011, 6, 4), CORD, { y: -0.002 }),
      part(box(0.05, 0.016, 0.03), JADE2, { y: -0.016 }),                              // its flat crown
      part(box(0.058, 0.044, 0.034), JADE, { y: -0.046 }),                             // the head
      part(box(0.044, 0.026, 0.03), JADE2, { y: -0.08 }),                              // the body, arms folded
      part(box(0.064, 0.012, 0.032), JADE, { y: -0.075 }),
    ];
    for (const s of [-1, 1]) idol.push(part(sph(0.008, 6, 4), GOLD, { x: s * 0.014, y: -0.042, z: 0.017, sz: 0.5 }));
    idol.push(part(box(0.026, 0.006, 0.006), JADE2, { y: -0.058, z: 0.017 }));        // a straight mouth
    T.push(group(idol, { ...onBody(R, 0, PENDANT_Y, 0.018), s: 1.25 }));
  } else if (st === 'carvedfish') {
    // the drowned court's little stone fish, hung by its back: brows down, mouth down, not angry
    const CORD = '#4a5a52', STONE = '#dccca4', SHADE = '#bca77c', INK = '#2b2430';
    T.push(cord(CORD, R, PENDANT_Y, 0.007));
    T.push(group([
      part(sph(0.011, 6, 4), CORD, { y: -0.004 }),
      part(sph(0.036, 10, 7), STONE, { y: -0.038, sx: 1.15, sy: 0.74, sz: 0.42 }),
      part(cone(0.026, 0.034, 4), SHADE, { x: -0.052, y: -0.038, rz: -PI / 2, sz: 0.4 }),   // its tail
      part(cone(0.013, 0.02, 4), SHADE, { x: -0.004, y: -0.012, sz: 0.4 }),                 // the fin the cord goes through
      flat(part(sph(0.0065, 6, 4), INK, { x: 0.02, y: -0.034, z: 0.0135, sz: 0.5 })),
      flat(part(box(0.018, 0.0045, 0.005), SHADE, { x: 0.02, y: -0.024, z: 0.014, rz: 0.35 })),   // a brow turned down at its outer end
      flat(part(box(0.014, 0.004, 0.005), INK, { x: 0.031, y: -0.05, z: 0.011, rz: -0.45 })),     // and the mouth
    ], { ...onBody(R, 0, PENDANT_Y, 0.02), s: 1.75 }));
  }
}

// ----------------------------------------------------------------- extras
// Straps stand this proud of the clothes, enough to lie over pocket flaps, lapels and collars
const STRAP = 0.021;
function buildExtra(B, p, c, R) {
  const T = B.torso, st = p.extra.style, ec = c.extra, hide = leather(ec.dark);
  const top = p.top.style;
  if (st === 'satchel') {
    // One strap from the bag, up across the chest, over the right shoulder
    // and down the back to the bag again. The bag hangs behind the left hip,
    // clear of the arm.
    const bagA = 2.2, bagY = 0.1;
    T.push(band(hide, R, [
      [bagA, bagY + 0.03], [1.45, 0.16], [0.5, 0.27], [-0.4, 0.44], [-0.85, 0.552],
      [-PI / 2, 0.572],
      [-PI + 0.85, 0.552], [-PI + 0.4, 0.447], [-PI - 0.05, 0.341], [-PI - 0.5, 0.236], [bagA - TAU, bagY + 0.03],
    ], 0.042, STRAP, 5));
    // the bag is a solid thing: placed on the shaped hip, not reshaped with the cloth
    const r = R(bagY) + 0.006, x = r * Math.sin(bagA) * bodyWidth(bagY), z = r * Math.cos(bagA) * bodyDepth(bagY);
    T.push(rigid(group([
      part(box(0.07, 0.15, 0.18), leather(ec.base), { x: 0.035, y: -0.045 }),
      part(box(0.078, 0.065, 0.19), hide, { x: 0.037, y: 0.01 }),
      part(box(0.02, 0.032, 0.032), BUCKLE, { x: 0.08, y: -0.02 }),
    ], { x, y: bagY, z, ry: Math.atan2(x, z) - PI / 2 + 0.25 })));
  } else if (st === 'backpack') {
    const z = -((CHEST_R[top] ?? 0.232) + 0.07);
    T.push(
      part(box(0.3, 0.3, 0.14), made('cloth', ec.base), { y: 0.3, z }),
      part(box(0.31, 0.11, 0.152), hide, { y: 0.41, z }),
      part(box(0.2, 0.1, 0.04), hide, { y: 0.22, z: z - 0.08 }),
      part(box(0.03, 0.035, 0.02), BUCKLE, { y: 0.37, z: z - 0.08 }),
      part(cyl(0.055, 0.055, 0.34, 10), '#e8dcc0', { y: 0.5, z, rz: PI / 2 }), // bedroll
    );
    // shoulder straps: up the chest, over the shoulder and down to the pack
    const X = 0.105;
    for (const s of [-1, 1]) {
      const front = [], rear = [];
      for (let y = 0.17; y <= 0.6; y += 0.03) {
        const r = R(y);
        if (r < X + 0.015) break;
        const a = Math.asin(X / r);
        front.push([s * a, y]);
        if (y > 0.3) rear.unshift([s * (PI - a), y]);
      }
      T.push(band(hide, R, [...front, ...rear], 0.04, STRAP, 2));
    }
  } else if (st === 'apron') {
    apron(T, B.hem, c, crewKit(R));   // Hattie's (the old crew: outfit-crew.js)
  } else if (st === 'dividers') {
    dividers(T, crewKit(R));      // Ingrid's
  } else if (st === 'coralBrooch') {
    coralBrooch(T, crewKit(R));   // Coralgate's, and Brightwater's sash (outfit-town.js)
  } else if (st === 'redSash') {
    redSash(T, B.hem, crewKit(R));
  } else if (st === 'crabPin') {
    // A little enamel crab pinned high on the chest, on a brass back: red
    // shell, two raised claws, legs either side. A solid thing, placed on the
    // clothes' surface and facing out from it.
    const RED = '#e0553a', RED2 = '#b33a26', a = 0.62, y = 0.455;
    const r = R(y) + 0.004, x = r * Math.sin(a) * bodyWidth(y), z = r * Math.cos(a) * bodyDepth(y);
    const parts = [
      part(cyl(0.05, 0.05, 0.008, 14), BUCKLE, { rx: PI / 2 }),
      part(sph(0.03, 10, 8), RED, { z: 0.008, sx: 1.3, sy: 0.85, sz: 0.45 }),
      part(sph(0.006, 5, 4), '#1b1410', { x: 0.011, y: 0.02, z: 0.018 }),
      part(sph(0.006, 5, 4), '#1b1410', { x: -0.011, y: 0.02, z: 0.018 }),
    ];
    for (const s of [-1, 1]) {
      parts.push(
        part(box(0.022, 0.007, 0.006), RED2, { x: s * 0.03, y: 0.022, z: 0.008, rz: s * 0.7 }),
        part(sph(0.012, 6, 5), RED, { x: s * 0.038, y: 0.034, z: 0.009, sy: 1.25, sz: 0.5 }),
      );
      for (let k = 0; k < 2; k++) parts.push(part(box(0.024, 0.008, 0.006), RED2, { x: s * 0.04, y: -0.006 - k * 0.015, z: 0.008, rz: -s * (0.2 + k * 0.45) }));
    }
    T.push(rigid(group(parts, { x, y, z, ry: Math.atan2(x, z), rx: -0.12, s: 1.3, order: 'YXZ' })));
  } else if (st === 'buttonhole') {
    // Grandma's flower for your buttonhole (the pressed-flower book's tenth page, home.js): a round head
    // of sea thrift on a short stalk with two leaves, tucked in high on the left of the chest
    const PINK = '#f28cb8', DEEP = '#c8507e', LEAF = '#5d8c4a', a = -0.6, y = 0.47;
    const r = R(y) + 0.004, x = r * Math.sin(a) * bodyWidth(y), z = r * Math.cos(a) * bodyDepth(y);
    const parts = [
      part(cyl(0.005, 0.005, 0.07, 5), LEAF, { y: -0.03, z: 0.006, rz: 0.15 }),
      part(sph(0.026, 10, 8), PINK, { y: 0.012, z: 0.02 }),
      part(sph(0.008, 5, 4), DEEP, { x: 0.012, y: 0.026, z: 0.04 }),
      part(sph(0.008, 5, 4), DEEP, { x: -0.01, y: 0.004, z: 0.042 }),
    ];
    for (const s of [-1, 1]) parts.push(part(sph(0.02, 6, 4), LEAF, { x: s * 0.014, y: -0.03, z: 0.008, sx: 0.35, sz: 0.2, rz: s * 0.6 }));
    T.push(rigid(group(parts, { x, y, z, ry: Math.atan2(x, z), rx: -0.12, s: 1.3, order: 'YXZ' })));
  }
}
