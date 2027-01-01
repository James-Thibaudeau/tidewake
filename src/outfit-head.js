// The explorer's head: the skull and its shapes, the ears, the skin's shading and
// the cap the face is painted on. buildHead(B, p, c) puts the skull, the hair
// (outfit-hair.js) and the hat (outfit-hats.js) on the head bone, in that order:
// the hair is pressed inside whatever hat is worn before anything is reshaped.
import * as THREE from 'three';
import { part, group, sph, HC } from './outfit-kit.js';
import { HAIR } from './outfit-hair.js';
import { HATS, fitOf, pressHair } from './outfit-hats.js';
import { festivalMask, maskRibbon } from './outfit-festival.js';

// ------------------------------------------------------------- head shape
// The head starts as a sphere; a smooth field reshapes it. The same field is
// applied to everything on the head bone (skin, hair, hats, the face), so it all
// stays attached. It is an egg seen from the front, narrower than it is deep, with
// a chin that comes forward to stand under the brow and a jaw that rises to the ear.
//   cx, cz: width and depth of the whole head (hats and hair with it)
//   w:      width at the cheekbones, over cx
//   jaw:    how far the jaw draws in, pow: how late (higher = fuller cheeks)
//   chin:   how much longer (or, negative, shorter) the lower face is
//   fwd:    how far the chin comes forward, flat: how square it is across the bottom
//   nose:   how far the tip of the nose stands out
const EGG = { cx: 0.865, cz: 0.96, w: 1, jaw: 0.16, pow: 1.7, chin: 0.05, fwd: 0.075, flat: 0.25, nose: 0.034 };
export const HEAD_SHAPE_PARAMS = {
  oval: { ...EGG },
  round: { ...EGG, w: 1.06, jaw: 0.06, pow: 2.4, chin: -0.04, flat: 0.3 },
  heart: { ...EGG, w: 1.05, jaw: 0.33, pow: 1.4, chin: 0.05, flat: 0 },
  square: { ...EGG, w: 1.03, jaw: -0.02, pow: 2.6, chin: 0.02, flat: 0.95 },
  long: { ...EGG, cx: 0.835, jaw: 0.17, chin: 0.15, flat: 0.35 },
  soft: { ...EGG, w: 1.05, jaw: 0.13, pow: 2.2, chin: 0, flat: 0.45 },
};

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x, w) => Math.exp(-((x / w) ** 2));

// Where the face's features sit, up from the middle of the head: outfit-face.js paints them here.
export const EYE_Y = -0.035, NOSE_Y = -0.115;

/** Map a point in head space (origin at the head's centre) to its shaped position. `hang`: hair, which follows the jaw only a little. */
function shapePoint(P, x, y, z, out, hang = 0) {
  // the lower face's terms are for the skull and what lies close on it, not a brim or an ear flap
  const near = 1 - sstep(0.36, 0.46, Math.hypot(x, y, z));
  const t = sstep(0.05, -0.33, y) * near;   // 0 at the brow, 1 at the chin
  const front = sstep(-0.14, 0.2, z), back = 1 - sstep(-0.24, 0.04, z);
  const follow = 1 - 0.7 * hang;
  let kx = 1 + (P.w - 1) * sstep(0.1, -0.06, y) * near;
  kx *= 1 - P.jaw * Math.pow(t, P.pow) * follow;
  // a square chin: the bottom of the sphere drawn out to the sides and lifted flat
  kx *= 1 + P.flat * 0.3 * t * t * front * follow;
  let ny = y * (1 + P.chin * t * front);
  ny += P.flat * 0.035 * t * t * front * follow;
  ny += 0.075 * t * back * follow;                             // the back of the skull rises into the nape
  let nz = z * (1 + 0.05 * back * sstep(-0.2, 0.1, y) * near); // and is a little longer than it is round
  nz *= 1 - 0.14 * t * back * follow;
  nz *= 1 - 0.05 * front * near;                               // a flatter face
  nz += P.fwd * Math.pow(t, 1.5) * front * follow;             // the chin, under the brow
  if (!hang && z > 0.1) {
    const f = sstep(0.18, 0.27, z);
    // the eyes lie in a shallow hollow under the brow; the nose is a small wedge between them
    nz -= 0.012 * f * bell(y - EYE_Y, 0.05) * bell(Math.abs(x) - 0.1, 0.07);
    const dy = y - NOSE_Y;
    nz += P.nose * f * bell(x, dy > 0 ? 0.024 : 0.03) * bell(dy, dy > 0 ? 0.06 : 0.022);
  }
  out.x = x * kx * P.cx; out.y = ny; out.z = nz * P.cz;
  return out;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _f = new THREE.Vector3();
const _J = new THREE.Matrix3();
const _c = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
/**
 * Reshape a head-bone geometry in place. Normals follow the field (by the inverse
 * transpose of its Jacobian, from finite differences). On skin the front of the
 * face then loses its tilt up and down: with two tones of light, a face shaded by
 * its true shape has a hard band across the mouth that reads as a beard.
 */
export function shapeHeadGeometry(geo, shape, kind = 'worn') {
  const P = HEAD_SHAPE_PARAMS[shape] || HEAD_SHAPE_PARAMS.oval;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const e = 1e-3, hang = kind === 'hair' ? 1 : 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i) - HC, z = pos.getZ(i);
    shapePoint(P, x, y, z, _a, hang);
    shapePoint(P, x + e, y, z, _b, hang); _c[0].subVectors(_b, _a).divideScalar(e);
    shapePoint(P, x, y + e, z, _b, hang); _c[1].subVectors(_b, _a).divideScalar(e);
    shapePoint(P, x, y, z + e, _b, hang); _c[2].subVectors(_b, _a).divideScalar(e);
    _J.set(_c[0].x, _c[1].x, _c[2].x, _c[0].y, _c[1].y, _c[2].y, _c[0].z, _c[1].z, _c[2].z).invert().transpose();
    _n.set(nor.getX(i), nor.getY(i), nor.getZ(i)).applyMatrix3(_J).normalize();
    if (kind === 'skin') {
      // (Only up and down: across, it still turns away from the light as the sphere does. And not
      // under the chin, which stays in shade and gives the jaw its line.)
      const m = sstep(0.0, 0.14, z) * (1 - sstep(0.62, 0.88, -_n.y));
      _f.set(nor.getX(i), 0.16, Math.max(0.05, nor.getZ(i))).normalize();
      _n.lerp(_f, 0.92 * m).normalize();
    }
    nor.setXYZ(i, _n.x, _n.y, _n.z);
    pos.setXYZ(i, _a.x, _a.y + HC, _a.z);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

// The face is painted on a cap of the sphere this wide and tall (radians), its
// middle this far below level.
export const FACE = { phi: 1.9, theta: 1.4, drop: 0.2 };
/** The cap the face is painted on, just in front of the skin and shaped with it. */
export function faceGeometry(shape) {
  const g = new THREE.SphereGeometry(0.32, 56, 44, Math.PI / 2 - FACE.phi / 2, FACE.phi, Math.PI / 2 + FACE.drop - FACE.theta / 2, FACE.theta);
  g.scale(1.008, 1.008, 1.008);
  g.translate(0, HC, 0);
  return shapeHeadGeometry(g, shape, 'skin');
}

/** An ear, on side `s`: a small upright oval, its hollow a darker patch of the same shape. */
function ear(s, c) {
  const g = part(sph(0.062, 20, 16), c.skin, {}), pos = g.attributes.position, col = g.attributes.color, dark = new THREE.Color(c.skinShade);
  for (let i = 0; i < pos.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k) * s / 0.186; y += pos.getY(i + k) / 0.186; z += pos.getZ(i + k) / 0.186; }
    if (x > 0.3 && Math.hypot(y / 0.66, (z - 0.12) / 0.58) < 1) for (let k = 0; k < 3; k++) col.setXYZ(i + k, dark.r, dark.g, dark.b);
  }
  return group([g], { x: s * 0.316, y: HC - 0.045, z: -0.01, sx: 0.45, sy: 1.2, sz: 0.82, rx: -0.2, ry: s * -0.4 });
}

/** Everything on the head bone, for a normalized profile and its resolved colours. */
export function buildHead(B, p, c) {
  const skin = [part(sph(0.32, 64, 48), c.skin, { y: HC })], ears = [-1, 1].map((k) => ear(k, c));
  const fit = fitOf(p.hat.style);
  const grown = [];
  HAIR[p.hair.style](grown, c, fit);
  const hair = grown.map((g) => pressHair(g, fit)).filter(Boolean);
  for (const g of hair) shapeHeadGeometry(g, p.head, 'hair');
  const hat = p.hat.style === 'none' ? [] : [HATS[p.hat.style](c)];
  for (const g of skin) shapeHeadGeometry(g, p.head, 'skin');
  // (a mask is on the face, whatever is on the head: outfit-festival.js)
  const mask = [], tight = ['ponytail', 'buns'].includes(p.hair.style);
  if (p.extra.style === 'mask') mask.push(...festivalMask(), ...maskRibbon({ tight, bow: p.hair.style === 'buzz' && !hat.length }).map((g) => (tight && fit && !fit.open ? pressHair(g, fit) : g)).filter(Boolean));
  for (const g of [...ears, ...hat, ...mask]) shapeHeadGeometry(g, p.head);
  B.head.push(...skin, ...ears, ...hair, ...hat, ...mask);
}
