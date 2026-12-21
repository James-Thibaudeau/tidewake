// The explorer's face: a picture painted once per look and laid on the cap in
// front of the skin (outfit-head.js faceGeometry), with a small shared cache.
import * as THREE from 'three';
import { SKIN_TONES, HAIR_COLORS, EYE_COLORS, color } from './cosmetics.js';
import { mix, TAU } from './outfit-kit.js';
import { FACE, EYE_Y, NOSE_Y } from './outfit-head.js';

/** What a face depends on: { iris, shape: 'round' | 'sharp' | 'sleepy', brow, blush, freckles, skin }. */
export function faceParams(p) {
  const hair = color(HAIR_COLORS, p.hair.color);
  return {
    iris: color(EYE_COLORS, p.eyes.color).id,
    shape: p.eyes.shape,
    brow: mix(hair.base, '#1a0c05', 0.3),
    blush: !!p.face.blush,
    freckles: !!p.face.freckles,
    skin: color(SKIN_TONES, p.skin).id,
  };
}

// Eyes, as curves in hundredths of the head's units about the eye's middle, y down, for an eye whose
// outer corner is at +x. a: half its width; inY, outY: its corners; top, bot: how far the lids' curves
// pull; lash: how heavy the upper lid is; iris: [half width, half height, y]; brow: [inner y, arch y, outer y, thickness].
const EYES = {
  round: { a: 4.3, inY: 0.7, outY: -0.4, top: -6.6, bot: 6.6, lash: 1.25, iris: [3.05, 4.3, 0.1], brow: [-7.6, -9.6, -7.7, 1.15] },
  sharp: { a: 4.7, inY: 1.5, outY: -1.7, top: -5.0, bot: 4.9, lash: 1.45, iris: [2.8, 3.9, -0.3], brow: [-5.6, -8.4, -8.6, 1.35] },
  sleepy: { a: 4.5, inY: 0.5, outY: 0.7, top: -3.0, bot: 6.0, lash: 1.4, iris: [3.0, 3.9, 0.5], brow: [-7.4, -8.7, -6.9, 1.1] },
};
const EYE_X = 10.6;   // the eyes' middles, either side of the nose

export function faceTexture(o) {
  const iris = color(EYE_COLORS, o.iris), skin = color(SKIN_TONES, o.skin), E = EYES[o.shape] || EYES.round;
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  // Drawn in hundredths of the head's units, y down from the middle of the head, so a circle here is
  // a circle on the face (the head is narrower than the sphere the cap was cut from, by about 0.87).
  const el = (y) => Math.asin(Math.max(-1, Math.min(1, y / 0.32)));
  g.setTransform(S / (FACE.phi * 32 * 0.87), 0, 0, S / (FACE.theta * 32), S / 2, S * (0.5 - FACE.drop / FACE.theta));
  const at = (y) => -el(y) * 32;
  const LASH = mix('#24110a', o.brow, 0.15), lineCol = mix(skin.dark, '#5a1f14', 0.55);

  const eye = (f) => {
    g.save();
    g.translate(f * EYE_X, at(EYE_Y));
    g.scale(f, 1);
    const upper = () => g.bezierCurveTo(-E.a * 0.72, E.top, E.a * 0.55, E.top, E.a, E.outY);
    const white = () => { g.beginPath(); g.moveTo(-E.a, E.inY); upper(); g.bezierCurveTo(E.a * 0.85, E.bot, -E.a * 0.65, E.bot, -E.a, E.inY); g.closePath(); };
    white();
    g.fillStyle = '#fffdf8'; g.fill();
    g.save();
    g.clip();
    // the iris, a little toward the nose, dark at the top and bright at the foot
    const [iw, ih, iy] = E.iris, ix = -0.35;
    const gr = g.createLinearGradient(0, iy - ih, 0, iy + ih);
    gr.addColorStop(0, iris.dark); gr.addColorStop(0.5, iris.base); gr.addColorStop(1, iris.light);
    g.fillStyle = mix(iris.dark, '#140a08', 0.5);
    g.beginPath(); g.ellipse(ix, iy, iw + 0.32, ih + 0.32, 0, 0, TAU); g.fill();
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(ix, iy, iw, ih, 0, 0, TAU); g.fill();
    g.fillStyle = '#160b08';
    g.beginPath(); g.ellipse(ix, iy - 0.1, iw * 0.48, ih * 0.5, 0, 0, TAU); g.fill();
    // the upper lid's shadow, across the white and the iris alike
    g.strokeStyle = 'rgba(52, 34, 60, 0.3)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-E.a, E.inY); upper(); g.stroke();
    // the light in them is on the same side in both eyes
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ix - f * 1.15, iy - ih * 0.36, 1.05, 1.3, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(ix + f * 1.1, iy + ih * 0.48, 0.5, 0.6, 0, 0, TAU); g.fill();
    g.restore();
    // the upper lid: thin at the nose, heavy at the outer corner, ending in a flick
    g.fillStyle = LASH;
    g.beginPath();
    g.moveTo(-E.a - 0.25, E.inY + 0.25);
    g.bezierCurveTo(-E.a * 0.78, E.top - E.lash * 0.9, E.a * 0.6, E.top - E.lash * 1.5, E.a + 1.5, E.outY - 1.3);
    g.quadraticCurveTo(E.a + 0.8, E.outY + 0.2, E.a - 0.1, E.outY + 0.5);
    g.bezierCurveTo(E.a * 0.52, E.top + 0.35, -E.a * 0.7, E.top + 0.25, -E.a - 0.25, E.inY + 0.25);
    g.fill();
    // the lower lid: only its outer half
    g.strokeStyle = LASH; g.lineCap = 'round'; g.lineWidth = 0.42;
    g.beginPath(); g.moveTo(E.a - 0.1, E.outY + 0.6); g.bezierCurveTo(E.a * 0.84, E.bot * 0.75, E.a * 0.5, E.bot * 0.76, 0.2, E.bot * 0.76); g.stroke();
    if (o.shape === 'sleepy') { g.lineWidth = 0.4; g.beginPath(); g.moveTo(-E.a * 0.6, E.top * 0.75 - 1.9); g.quadraticCurveTo(E.a * 0.2, E.top * 0.75 - 2.9, E.a * 0.95, E.outY - 2.5); g.stroke(); }
    // the brow: a tapered stroke, thickest near the nose
    const [b0, b1, b2, bw] = E.brow;
    g.fillStyle = o.brow;
    g.beginPath();
    g.moveTo(-E.a * 0.95, b0 - bw * 0.45);
    g.quadraticCurveTo(E.a * 0.2, b1 - bw * 0.75, E.a * 1.28, b2);
    g.quadraticCurveTo(E.a * 0.2, b1 + bw * 0.7, -E.a * 0.9, b0 + bw * 0.6);
    g.quadraticCurveTo(-E.a * 1.12, b0 + bw * 0.1, -E.a * 0.95, b0 - bw * 0.45);
    g.fill();
    g.restore();
  };
  if (o.blush) {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 14.6, 10.4); g.scale(1, 0.62);
      const b = g.createRadialGradient(0, 0, 0.4, 0, 0, 5);
      b.addColorStop(0, 'rgba(242, 92, 84, 0.4)'); b.addColorStop(0.55, 'rgba(242, 92, 84, 0.27)'); b.addColorStop(1, 'rgba(242, 92, 84, 0)');
      g.fillStyle = b;
      g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill();
      g.restore();
    }
  }
  if (o.freckles) {
    // big and dark enough to read from the sailing camera
    g.fillStyle = mix(skin.dark, '#4a1e08', 0.45);
    for (const [x, y, r] of [[5.6, 8.4, 0.5], [8, 9.9, 0.6], [10.6, 8.6, 0.5], [12.6, 10.6, 0.6], [15.2, 9, 0.5], [9.9, 12.3, 0.5], [14, 12.8, 0.45], [2.6, 7.2, 0.4]]) {
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * x, y + s * 0.25, r, 0, TAU); g.fill(); }
    }
  }
  eye(-1);
  eye(1);

  // the nose: the shade under its tip
  const ny = at(NOSE_Y) + 1.7;
  g.strokeStyle = lineCol; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(-1.5, ny - 0.2); g.quadraticCurveTo(0, ny + 0.75, 1.5, ny - 0.2); g.stroke();
  // the mouth: a small open smile, its corners turned up
  const my = at(-0.197);
  g.beginPath(); g.moveTo(-3.3, my); g.quadraticCurveTo(0, my + 1.1, 3.3, my); g.quadraticCurveTo(2.1, my + 3.5, 0, my + 3.5); g.quadraticCurveTo(-2.1, my + 3.5, -3.3, my); g.closePath();
  g.fillStyle = '#6e2319'; g.fill();
  g.save(); g.clip();
  g.fillStyle = '#ef7d6d'; g.beginPath(); g.ellipse(0, my + 3.7, 2.1, 1.35, 0, 0, TAU); g.fill();
  g.restore();
  g.strokeStyle = '#5a1f18'; g.lineWidth = 0.55;
  g.beginPath(); g.moveTo(-4.1, my - 0.75); g.quadraticCurveTo(-3.6, my + 0.05, -3.2, my + 0.05); g.quadraticCurveTo(0, my + 1.1, 3.2, my + 0.05); g.quadraticCurveTo(3.6, my + 0.05, 4.1, my - 0.75); g.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// A small shared cache so clicking through swatches doesn't keep making
// textures. Entries in use are never evicted.
const faceCache = new Map(); // key -> { tex, refs }
const FACE_CACHE_MAX = 8;

export function acquireFace(params) {
  const key = JSON.stringify(params);
  let e = faceCache.get(key);
  if (!e) e = { tex: faceTexture(params), refs: 0 };
  faceCache.delete(key);
  faceCache.set(key, e); // most recent last
  e.refs++;
  trimFaces();
  return { key, tex: e.tex };
}

export function releaseFace(key) {
  const e = faceCache.get(key);
  if (e) e.refs = Math.max(0, e.refs - 1);
  trimFaces();
}

function trimFaces() {
  for (const [k, e] of faceCache) {
    if (faceCache.size <= FACE_CACHE_MAX) break;
    if (e.refs > 0) continue;
    e.tex.dispose();
    faceCache.delete(k);
  }
}
