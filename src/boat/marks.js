// Boat part: the paint yard's painted marks. The sail emblems (star, wave,
// anchor, crab, owl, lifebuoy, pressed; the compass rose is drawEmblem in parts.js) drawn into
// the mainsail's canvas, and the flag cloths (chequered, banded, swallowtail)
// as textures. Plain canvas drawing: no materials or meshes here.
import * as THREE from 'three';

// An emblem's colours: dark on pale cloth, cream and gold on a dark one.
const INK = { pale: { ink: '#24324f', accent: '#c8433a', light: '#f3e7c9', gold: '#e0a92e' },
  dark: { ink: '#f3e7c9', accent: '#ffcf4a', light: '#24324f', gold: '#ffcf4a' } };

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };

// Each emblem draws itself in a box from -1 to 1 (y down), centred on the
// mark's place on the sail; sailTexture squashes the box to the sail's taper.
const EMBLEMS = {
  star(g, c) {
    const star = (R, r) => {
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5, L = k % 2 ? r : R;
        g.lineTo(Math.cos(a) * L, Math.sin(a) * L);
      }
      g.closePath();
    };
    star(1, 0.42); g.fillStyle = c.ink; g.fill();
    star(0.6, 0.25); g.fillStyle = c.accent; g.fill();
  },
  wave(g, c) {
    // a curling crest over two rolling swells, with spray
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = c.ink;
    g.beginPath();
    g.moveTo(-1, 0.55);
    g.bezierCurveTo(-0.7, 0.2, -0.5, -0.75, 0.1, -0.8);
    g.bezierCurveTo(0.65, -0.82, 0.85, -0.35, 0.55, -0.12);
    g.bezierCurveTo(0.4, -0.38, 0.05, -0.4, 0.05, -0.05);
    g.bezierCurveTo(0.05, 0.25, 0.5, 0.35, 1, 0.2);
    g.lineTo(1, 0.55);
    g.closePath(); g.fill();
    g.strokeStyle = c.accent; g.lineWidth = 0.1;
    for (const y of [0.72, 0.92]) {
      g.beginPath();
      for (let x = -1; x <= 1.001; x += 0.05) g.lineTo(x, y + Math.sin(x * 6) * 0.05);
      g.stroke();
    }
    g.fillStyle = c.ink;
    for (const [x, y, r] of [[0.72, -0.5, 0.07], [0.86, -0.32, 0.05], [0.9, -0.6, 0.04]]) { circle(g, x, y, r); g.fill(); }
  },
  anchor(g, c) {
    g.strokeStyle = c.ink; g.lineCap = 'round'; g.lineWidth = 0.17;
    circle(g, 0, -0.78, 0.16); g.stroke();                       // the ring
    g.beginPath(); g.moveTo(0, -0.6); g.lineTo(0, 0.82); g.stroke(); // the shank
    g.beginPath(); g.moveTo(-0.45, -0.38); g.lineTo(0.45, -0.38); g.stroke(); // the stock
    g.beginPath(); g.arc(0, 0.2, 0.7, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); // the arms
    g.fillStyle = c.ink;
    for (const s of [-1, 1]) {                                     // the flukes
      const a = s < 0 ? 0.85 * Math.PI : 0.15 * Math.PI, x = Math.cos(a) * 0.7, y = 0.2 + Math.sin(a) * 0.7;
      g.beginPath(); g.moveTo(x - s * 0.02, y - 0.3); g.lineTo(x + s * 0.2, y + 0.06); g.lineTo(x - s * 0.22, y + 0.02); g.fill();
    }
    g.fillStyle = c.accent; circle(g, 0, -0.38, 0.1); g.fill();
  },
  crab(g, c) {
    g.lineCap = 'round';
    g.strokeStyle = c.accent; g.lineWidth = 0.09;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {                                 // legs
        g.beginPath(); g.moveTo(s * 0.4, 0.15 + k * 0.14); g.lineTo(s * 0.8, 0.25 + k * 0.2); g.lineTo(s * 0.92, 0.5 + k * 0.18); g.stroke();
      }
      g.lineWidth = 0.12;                                           // arms up to the claws
      g.beginPath(); g.moveTo(s * 0.35, -0.05); g.lineTo(s * 0.62, -0.35); g.stroke();
      g.lineWidth = 0.09;
      g.fillStyle = c.accent;
      g.beginPath(); g.ellipse(s * 0.68, -0.6, 0.24, 0.3, s * 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = c.light;                                        // the nip in each claw
      g.beginPath(); g.moveTo(s * 0.68, -0.6); g.lineTo(s * 0.62, -0.95); g.lineTo(s * 0.86, -0.85); g.fill();
    }
    g.fillStyle = c.accent;
    g.beginPath(); g.ellipse(0, 0.12, 0.55, 0.38, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = c.ink; g.lineWidth = 0.07; g.stroke();
    for (const s of [-1, 1]) {                                      // eyes on stalks
      g.beginPath(); g.moveTo(s * 0.14, -0.2); g.lineTo(s * 0.2, -0.38); g.stroke();
      g.fillStyle = c.ink; circle(g, s * 0.2, -0.42, 0.08); g.fill();
    }
  },
  owl(g, c) {
    g.fillStyle = c.ink;
    g.beginPath(); g.ellipse(0, 0.12, 0.66, 0.86, 0, 0, Math.PI * 2); g.fill();     // body
    for (const s of [-1, 1]) {                                                       // ear tufts
      g.beginPath(); g.moveTo(s * 0.18, -0.6); g.lineTo(s * 0.55, -0.98); g.lineTo(s * 0.6, -0.45); g.fill();
    }
    for (const s of [-1, 1]) {                                                       // the eyes
      g.fillStyle = c.light; circle(g, s * 0.27, -0.24, 0.25); g.fill();
      g.fillStyle = c.gold; circle(g, s * 0.27, -0.24, 0.15); g.fill();
      g.fillStyle = c.ink; circle(g, s * 0.27, -0.24, 0.07); g.fill();
    }
    g.fillStyle = c.gold;                                                            // beak
    g.beginPath(); g.moveTo(-0.08, -0.06); g.lineTo(0.08, -0.06); g.lineTo(0, 0.12); g.fill();
    g.strokeStyle = c.light; g.lineWidth = 0.06; g.lineCap = 'round';                // breast feathers
    for (const [x, y] of [[-0.22, 0.35], [0.22, 0.35], [0, 0.5], [-0.22, 0.65], [0.22, 0.65]]) {
      g.beginPath(); g.arc(x, y, 0.1, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }
  },
  lifebuoy(g, c) {
    // the castaways' thanks (castaways.js): a cork ring in four red and cream quarters, roped round
    const R = 0.78, r = 0.42;
    for (let k = 0; k < 4; k++) {
      const a0 = -Math.PI / 4 + (k * Math.PI) / 2, a1 = a0 + Math.PI / 2;
      g.beginPath(); g.arc(0, 0, R, a0, a1); g.arc(0, 0, r, a1, a0, true); g.closePath();
      g.fillStyle = k % 2 ? c.light : c.accent; g.fill();
    }
    g.strokeStyle = c.ink; g.lineWidth = 0.08;
    circle(g, 0, 0, R); g.stroke(); circle(g, 0, 0, r); g.stroke();
    g.lineWidth = 0.05; g.lineCap = 'round';                        // the grab line, in four loops
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      g.beginPath(); g.arc(Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.2, a - 1.3, a + 1.3); g.stroke();
    }
  },
  // a flower from your own book of pressed flowers (ashore/flowers.js: twenty-five pages): a sprig of
  // sea thrift pressed flat, three round heads on bare stalks, a tuft of leaves, under a strip of tape
  pressed(g, c) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = c.ink; g.lineWidth = 0.07;
    const heads = [[-0.42, -0.42], [0.05, -0.68], [0.45, -0.3]];
    for (const [x, y] of heads) { g.beginPath(); g.moveTo(0, 0.85); g.quadraticCurveTo(x * 0.3, 0.2, x, y); g.stroke(); }
    g.fillStyle = c.ink;
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      g.beginPath(); g.moveTo(0, 0.85); g.quadraticCurveTo(s * (0.25 + k * 0.2), 0.62 - k * 0.1, s * (0.4 + k * 0.25), 0.52 - k * 0.12); g.lineWidth = 0.05; g.stroke();
    }
    for (const [x, y] of heads) {
      g.fillStyle = c.accent; circle(g, x, y, 0.24); g.fill();
      g.strokeStyle = c.ink; g.lineWidth = 0.05; g.stroke();
      g.fillStyle = c.light; for (const [dx, dy] of [[-0.08, -0.06], [0.07, -0.08], [0.02, 0.08]]) { circle(g, x + dx, y + dy, 0.045); g.fill(); }
    }
    g.save(); g.translate(0, 0.62); g.rotate(-0.12);                                            // the tape across the stalks
    g.fillStyle = c.gold; g.globalAlpha = 0.75; g.fillRect(-0.32, -0.08, 0.64, 0.16); g.restore();
  },
  // the pressed flower from Grandma's book: grandfather's ship's own mark (not sold; boat/his-ship.js)
  flower(g, c) {
    g.lineCap = 'round';
    g.strokeStyle = c.ink; g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(0, -0.1); g.quadraticCurveTo(0.12, 0.5, -0.08, 0.98); g.stroke();   // the stem
    g.fillStyle = c.ink;
    for (const [s, y] of [[1, 0.5], [-1, 0.68]]) {                                             // two leaves
      g.beginPath(); g.moveTo(0.04 * s, y); g.quadraticCurveTo(0.5 * s, y - 0.3, 0.62 * s, y + 0.02); g.quadraticCurveTo(0.3 * s, y + 0.14, 0.04 * s, y); g.fill();
    }
    g.fillStyle = c.accent;
    for (let k = 0; k < 5; k++) {                                                              // five petals
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
      g.beginPath(); g.ellipse(Math.cos(a) * 0.4, -0.38 + Math.sin(a) * 0.4, 0.34, 0.2, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = c.gold; circle(g, 0, -0.38, 0.17); g.fill();
    g.strokeStyle = c.ink; g.lineWidth = 0.05; circle(g, 0, -0.38, 0.17); g.stroke();
  },
};

/** The emblem ids this file draws ('compass' and Sable's 'wing' are drawn in parts.js). */
export const MARK_IDS = Object.keys(EMBLEMS);

/**
 * Draw an emblem in the canvas's current transform (a box from -1 to 1).
 * dark: the cloth is too dark for dark ink. Returns false for an id it doesn't know.
 */
export function drawMark(g, id, dark) {
  const draw = EMBLEMS[id];
  if (!draw) return false;
  g.save();
  draw(g, dark ? INK.dark : INK.pale);
  g.restore();
  return true;
}

// ------------------------------------------------------------------ flags
const flagCache = {};
/**
 * The Yeti flag's footprint (the Haugen brothers', yeti.js), on cloth W x H: a great
 * white print, heel towards the mast, five round toes towards the fly. Also the paint yard's tile.
 */
export function drawFootprint(g, W, H, color = '#f6f8fc') {
  const s = H / 64, cx = W * 0.47, cy = H * 0.52;
  g.save();
  g.fillStyle = color;
  g.translate(cx, cy); g.rotate(-0.12);
  // the sole: a broad pad and a narrower heel
  g.beginPath(); g.ellipse(4 * s, 0, 17 * s, 15 * s, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(-14 * s, 1 * s, 12 * s, 10 * s, 0, 0, Math.PI * 2); g.fill();
  // five toes fanned round the front, the big one on top
  [[24, -14, 6.2], [28.5, -4.5, 5.4], [29, 5, 5], [26, 13.5, 4.6], [21, 20, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); });
  g.restore();
}
/**
 * Ollie's drawing of your ship (the pen pal, pen-pal.js), on paper W x H: a child's
 * crayon boat on a scribbled sea, under a sun bigger than the boat. Also the paint yard's tile.
 */
export function drawCrayonShip(g, W, H) {
  const s = H / 64, wob = (i) => Math.sin(i * 2.3) * 1.2 * s;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  // the sea: blue scribbles, back and forth
  g.strokeStyle = '#2f6fd0'; g.lineWidth = 3 * s;
  g.beginPath();
  for (let i = 0; i <= 16; i++) { const x = (i / 16) * W; g.lineTo(x, H * 0.8 + (i % 2 ? -3 : 3) * s); }
  for (let i = 16; i >= 0; i--) { const x = (i / 16) * W; g.lineTo(x, H * 0.9 + (i % 2 ? 3 : -3) * s); }
  g.stroke();
  // the hull, brown, with a wobbly line
  g.fillStyle = '#9a5a2a'; g.strokeStyle = '#5a3418'; g.lineWidth = 2.5 * s;
  g.beginPath(); g.moveTo(W * 0.2, H * 0.6 + wob(1)); g.lineTo(W * 0.66, H * 0.6 + wob(2)); g.lineTo(W * 0.58, H * 0.78); g.lineTo(W * 0.27, H * 0.78 + wob(3)); g.closePath();
  g.fill(); g.stroke();
  // the mast and a red sail, and a white one
  g.strokeStyle = '#3a2412'; g.lineWidth = 2.5 * s;
  g.beginPath(); g.moveTo(W * 0.42, H * 0.6); g.lineTo(W * 0.42 + wob(4), H * 0.12); g.stroke();
  g.fillStyle = '#e0453a'; g.beginPath(); g.moveTo(W * 0.44, H * 0.14); g.lineTo(W * 0.62, H * 0.52); g.lineTo(W * 0.44, H * 0.54); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#7a8aa0'; g.lineWidth = 1.5 * s;
  g.beginPath(); g.moveTo(W * 0.4, H * 0.2); g.lineTo(W * 0.4, H * 0.54); g.lineTo(W * 0.26, H * 0.54); g.closePath(); g.fill(); g.stroke();
  // the sun, bigger than the boat, with rays
  g.fillStyle = '#f2c14a'; g.strokeStyle = '#e8962a'; g.lineWidth = 2.5 * s;
  g.beginPath(); g.arc(W * 0.85, H * 0.24, H * 0.17, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(W * 0.85 + Math.cos(a) * H * 0.21, H * 0.24 + Math.sin(a) * H * 0.21); g.lineTo(W * 0.85 + Math.cos(a) * H * 0.3, H * 0.24 + Math.sin(a) * H * 0.3); g.stroke();
  }
  // a gull, as a child draws one
  g.strokeStyle = '#30303a'; g.lineWidth = 1.8 * s;
  g.beginPath(); g.moveTo(W * 0.1, H * 0.22); g.quadraticCurveTo(W * 0.13, H * 0.15, W * 0.16, H * 0.22); g.quadraticCurveTo(W * 0.19, H * 0.15, W * 0.22, H * 0.22); g.stroke();
  g.restore();
}
/**
 * A flag's cloth: { color, color2, pattern: 'chequer' | 'band' | 'drawing' | 'footprint', shape: 'swallow' }.
 * u runs from the mast (0) to the fly (1). A swallowtail's fork is cut out,
 * so its material needs alphaTest.
 */
export function flagTexture(look) {
  const key = [look.color, look.color2, look.pattern, look.shape].join('|');
  if (flagCache[key]) return flagCache[key];
  const c = document.createElement('canvas');
  const W = c.width = 128, H = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = look.color; g.fillRect(0, 0, W, H);
  if (look.pattern === 'chequer') {
    const n = 8, m = 4;
    g.fillStyle = look.color2;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) g.fillRect((i * W) / n, (j * H) / m, W / n + 0.5, H / m + 0.5);
  }
  if (look.pattern === 'band') { g.fillStyle = look.color2; g.fillRect(0, H * 0.36, W, H * 0.28); }
  if (look.pattern === 'drawing') drawCrayonShip(g, W, H);
  if (look.pattern === 'footprint') drawFootprint(g, W, H, look.color2);
  if (look.shape === 'swallow') {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(W * 0.68, H / 2); g.lineTo(W + 1, -1); g.lineTo(W + 1, H + 1); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (flagCache[key] = t);
}
