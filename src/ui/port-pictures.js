// UI part: each port's feature as a small picture on the sea chart and the minimap
// (Phase 14.4): Port Haven's clock tower, Lanternfall's lantern stair and the rest
// (town-styles.js `PORTS` says which port has which), and New Saltmarsh's camp once
// the mountain has woken (world.applyEruption: `I.camp`). A port's picture shows once
// the port is discovered, beside its anchor on the side towards the island's middle.
// Drawn in the style of the landmarks' pictures (landmarks.js). Methods are mixed into
// UI (see ../ui.js), so `this` is the UI instance; the pictures are plain functions.
import { TAU } from './shared.js';
import { blobs, water, INK } from './landmarks.js';
import { PORTS } from '../town-styles.js';
import { portFound } from '../far-rules.js';

/**
 * One picture per feature in town-styles.js's `PORTS`, and `camp` for New Saltmarsh.
 * Each is drawn upright in a box from -1 to 1 each way, y down, with the ink already
 * set; `lw` is the outline's width in those units.
 */
export const PORT_PICTURES = {
  /** Rowanmouth, in the far sea: the great red gate standing in the water, a hill in autumn behind it. */
  greatGate(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.5); g.quadraticCurveTo(-0.1, -0.5, 1, 0.5); g.closePath(); g.fillStyle = '#d69a3e'; g.fill(); g.stroke();
    const red = '#d0402a';
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 0.46, -0.62); g.lineTo(e * 0.62, -0.62); g.lineTo(e * 0.7, 0.72); g.lineTo(e * 0.5, 0.72); g.closePath(); g.fillStyle = red; g.fill(); g.stroke(); }
    g.beginPath(); g.rect(-0.78, -0.36, 1.56, 0.15); g.fillStyle = red; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-1, -0.94); g.quadraticCurveTo(0, -0.68, 1, -0.94); g.lineTo(0.92, -0.66); g.quadraticCurveTo(0, -0.46, -0.92, -0.66); g.closePath(); g.fillStyle = red; g.fill(); g.stroke();
    water(g, -0.95, 0.95, 0.66, 0.95);
  },

  /** Warmwell, in the far sea's north: a steaming pool in a ring of rocks, a thatched house under snow behind it. */
  hotSprings(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.5); g.quadraticCurveTo(-0.1, -0.35, 1, 0.42); g.lineTo(1, 0.95); g.lineTo(-1, 0.95); g.closePath(); g.fillStyle = '#eef4f8'; g.fill(); g.stroke();
    g.beginPath(); g.rect(0.2, -0.12, 0.6, 0.44); g.fillStyle = '#5a4334'; g.fill(); g.stroke();
    g.beginPath(); g.rect(0.34, 0, 0.2, 0.2); g.fillStyle = '#f4e2b0'; g.fill();
    g.beginPath(); g.moveTo(0.06, -0.06); g.lineTo(0.5, -0.66); g.lineTo(0.94, -0.06); g.closePath(); g.fillStyle = '#a58a5c'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.27, -0.35); g.lineTo(0.5, -0.66); g.lineTo(0.73, -0.35); g.quadraticCurveTo(0.5, -0.27, 0.27, -0.35); g.closePath(); g.fillStyle = '#fbfdff'; g.fill(); g.stroke();
    // the pool, its rocks, and the steam off it
    g.beginPath(); g.ellipse(-0.3, 0.62, 0.52, 0.22, 0, 0, TAU); g.fillStyle = '#7cc6c4'; g.fill(); g.stroke();
    for (const [x, y, r] of [[-0.84, 0.62, 0.13], [-0.6, 0.82, 0.12], [-0.2, 0.88, 0.13], [0.16, 0.76, 0.12]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#9aa0a4'; g.fill(); g.stroke(); }
    g.save();
    const wisps = () => { for (const x of [-0.58, -0.3, -0.02]) { g.beginPath(); g.moveTo(x, 0.46); g.bezierCurveTo(x - 0.2, 0.14, x + 0.2, -0.14, x, -0.52); g.stroke(); } };
    g.lineWidth = lw * 4.2; g.strokeStyle = INK; wisps(); g.lineWidth = lw * 2.4; g.strokeStyle = '#ffffff'; wisps();
    g.restore();
  },

  /** Lionhead, in the far sea's south: a red pagoda of five roofs, a lamp under each, on a headland. */
  pagoda(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.95); g.quadraticCurveTo(-0.6, 0.6, 0, 0.62); g.quadraticCurveTo(0.6, 0.6, 1, 0.95); g.closePath(); g.fillStyle = '#7fcf5c'; g.fill(); g.stroke();
    for (let i = 0; i < 5; i++) {
      const y = 0.68 - i * 0.29, w = 0.36 - i * 0.045, e = w + 0.24;
      g.beginPath(); g.rect(-w, y - 0.2, w * 2, 0.2); g.fillStyle = '#efe4cd'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-e, y - 0.2); g.quadraticCurveTo(-w, y - 0.2, -w * 0.8, y - 0.33); g.lineTo(w * 0.8, y - 0.33); g.quadraticCurveTo(w, y - 0.2, e, y - 0.2); g.closePath(); g.fillStyle = '#c4563a'; g.fill(); g.stroke();
      g.beginPath(); g.arc(0, y - 0.09, 0.065, 0, TAU); g.fillStyle = '#ffd25e'; g.fill();
    }
    g.beginPath(); g.moveTo(0, -0.81); g.lineTo(0, -1); g.stroke();
  },

  /** Port Haven: a cream clock tower with a red roof and a white face, a cottage either side. */
  clockTower(g, lw) {
    house(g, -0.95, 0.55, 0.32, 0.92, '#f1e4c4', '#c0503a');
    house(g, 0.4, 0.52, 0.42, 0.92, '#f1e4c4', '#c0503a');
    const tower = () => { g.beginPath(); g.rect(-0.24, -0.5, 0.48, 1.42); };
    tower(); g.fillStyle = '#efe2c0'; g.fill();
    g.save(); tower(); g.clip(); g.fillStyle = '#d6c39a'; g.fillRect(0.1, -0.5, 0.2, 1.5); g.restore();
    tower(); g.stroke();
    g.beginPath(); g.moveTo(-0.34, -0.48); g.lineTo(0, -1); g.lineTo(0.34, -0.48); g.closePath();
    g.fillStyle = '#c0503a'; g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -0.18, 0.17, 0, TAU); g.fillStyle = '#fff8e7'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, -0.31); g.lineTo(0, -0.18); g.lineTo(0.1, -0.12); g.stroke(); // ten past twelve
    arch(g, -0.1, 0.92, 0.2, 0.34, '#4a3326');
  },

  /** Lanternfall: a stair from the quay up to a white chapel on the hill, hung with lanterns. */
  lanternStair(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.95); g.lineTo(-1, 0.62); g.quadraticCurveTo(-0.2, 0.3, 0.3, -0.28); g.lineTo(1, -0.36); g.lineTo(1, 0.95); g.closePath();
    g.fillStyle = '#7fcf5c'; g.fill(); g.stroke();
    // the stair, outlined, with its steps
    const run = () => { g.beginPath(); g.moveTo(-0.86, 0.86); g.lineTo(0.42, -0.26); };
    g.save(); g.lineCap = 'butt';
    run(); g.lineWidth = 0.2 + lw * 2; g.stroke();
    run(); g.lineWidth = 0.2; g.strokeStyle = '#f1e2c4'; g.stroke();
    g.lineWidth = lw * 0.7; g.strokeStyle = '#b59a6e';
    for (let t = 0.08; t < 1; t += 0.11) {
      const x = -0.86 + 1.28 * t, y = 0.86 - 1.12 * t;
      g.beginPath(); g.moveTo(x - 0.07, y - 0.08); g.lineTo(x + 0.07, y + 0.08); g.stroke();
    }
    g.restore();
    // the chapel at the top, with its bell gable
    g.beginPath(); g.moveTo(0.34, -0.22); g.lineTo(0.34, -0.56); g.lineTo(0.46, -0.56); g.lineTo(0.46, -0.78); g.lineTo(0.56, -0.9);
    g.lineTo(0.66, -0.78); g.lineTo(0.66, -0.56); g.lineTo(0.9, -0.56); g.lineTo(0.9, -0.22); g.closePath();
    g.fillStyle = '#fbf7ee'; g.fill(); g.stroke();
    g.beginPath(); g.arc(0.56, -0.7, 0.05, 0, TAU); g.fillStyle = '#4a3326'; g.fill();
    arch(g, 0.68, -0.22, 0.12, 0.18, '#4a3326');
    // the lanterns, strung down both sides of the stair
    const hues = ['#ff9a3c', '#ffd54a', '#ff5f4a'];
    for (const side of [-1, 1]) {
      const ox = 0.1 * side, oy = 0.1 * side;
      g.save(); g.lineWidth = lw * 0.6;
      g.beginPath(); g.moveTo(-0.8 + ox, 0.8 + oy); g.lineTo(0.38 + ox, -0.2 + oy); g.stroke();
      g.restore();
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7, x = -0.8 + 1.18 * t + ox, y = 0.8 - 1 * t + oy + 0.05;
        g.beginPath(); g.arc(x, y, 0.065, 0, TAU); g.fillStyle = hues[(k + (side > 0 ? 1 : 0)) % 3]; g.fill();
        g.save(); g.lineWidth = lw * 0.7; g.stroke(); g.restore();
      }
    }
  },

  /** Brightwater: a round ochre arena with arches round its wall, a sand floor and flags on the rim. */
  bullRing(g, lw) {
    const cx = 0, top = -0.12, rx = 0.92, ry = 0.36, low = 0.46;
    const rimAt = (x, s) => top + s * ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
    // flags on the far rim, behind the arena
    for (const [x, c] of [[-0.62, '#c8322b'], [-0.2, '#ffd54a'], [0.22, '#c8322b'], [0.62, '#ffd54a']]) {
      const y = rimAt(x, -1);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 0.42); g.stroke();
      g.beginPath(); g.moveTo(x, y - 0.42); g.lineTo(x + 0.22, y - 0.34); g.lineTo(x, y - 0.26); g.closePath();
      g.fillStyle = c; g.fill(); g.stroke();
    }
    const wall = () => {
      g.beginPath(); g.ellipse(cx, top, rx, ry, 0, Math.PI, 0, true);
      g.lineTo(rx, low); g.ellipse(cx, low, rx, ry, 0, 0, Math.PI); g.closePath();
    };
    wall(); g.fillStyle = '#e7b765'; g.fill();
    g.save(); wall(); g.clip();
    g.fillStyle = '#cf9a4c'; g.beginPath(); g.ellipse(0.62, low, 0.5, 1.2, 0, 0, TAU); g.fill(); // the shaded side
    g.fillStyle = '#7a4a24';
    for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) {
      const y = rimAt(x, 1) + 0.14;
      g.beginPath(); g.moveTo(x - 0.08, y + 0.26); g.lineTo(x - 0.08, y + 0.08); g.arc(x, y + 0.08, 0.08, Math.PI, 0); g.lineTo(x + 0.08, y + 0.26); g.closePath(); g.fill();
    }
    g.restore();
    wall(); g.stroke();
    g.beginPath(); g.ellipse(cx, top, rx, ry, 0, 0, TAU); g.fillStyle = '#f6ead0'; g.fill(); g.stroke();
    g.beginPath(); g.ellipse(cx, top + 0.03, rx * 0.74, ry * 0.68, 0, 0, TAU); g.fillStyle = '#ecd08e'; g.fill(); g.stroke();
  },

  /** Windrest: three white mills along a green ridge, their canvas sails crossed. */
  windmills(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.95); g.lineTo(-1, 0.5); g.quadraticCurveTo(0, 0.1, 1, 0.5); g.lineTo(1, 0.95); g.closePath();
    g.fillStyle = '#7fcf5c'; g.fill(); g.stroke();
    mill(g, lw, -0.6, 0.44, 0.62, 0.5);
    mill(g, lw, 0.6, 0.44, 0.62, -0.2);
    mill(g, lw, 0, 0.42, 1, 0.25);
  },

  /** Northwatch: a stone battery on the headland and the great light, banded red and white, twice as tall. */
  fort(g, lw) {
    const glow = g.createRadialGradient(0.6, -0.74, 0, 0.6, -0.74, 0.5);
    glow.addColorStop(0, 'rgba(255,220,120,0.8)'); glow.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(0.6, -0.74, 0.5, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-1, 0.95); g.lineTo(-1, 0.72); g.lineTo(-0.5, 0.62); g.lineTo(0.9, 0.7); g.lineTo(1, 0.95); g.closePath();
    g.fillStyle = '#8f877d'; g.fill(); g.stroke();
    // the battery: a low crenellated wall with dark gun ports
    g.beginPath(); g.moveTo(-0.95, 0.7); g.lineTo(-0.95, 0.24);
    for (let x = -0.95; x < 0.3; x += 0.25) { g.lineTo(x, 0.12); g.lineTo(x + 0.13, 0.12); g.lineTo(x + 0.13, 0.24); g.lineTo(Math.min(0.3, x + 0.25), 0.24); }
    g.lineTo(0.3, 0.7); g.closePath();
    g.fillStyle = '#bdb3a3'; g.fill(); g.stroke();
    g.fillStyle = '#3b3530';
    for (const x of [-0.72, -0.38, -0.04]) { g.beginPath(); g.rect(x, 0.38, 0.14, 0.1); g.fill(); }
    // the great light
    const tower = () => { g.beginPath(); g.moveTo(0.36, 0.72); g.lineTo(0.47, -0.55); g.lineTo(0.73, -0.55); g.lineTo(0.84, 0.72); g.closePath(); };
    tower(); g.fillStyle = '#fbf7ee'; g.fill();
    g.save(); tower(); g.clip();
    g.fillStyle = '#c8322b'; for (const y of [-0.38, 0.06, 0.48]) g.fillRect(0.3, y, 0.6, 0.2);
    g.restore();
    tower(); g.stroke();
    g.beginPath(); g.rect(0.4, -0.62, 0.4, 0.08); g.fillStyle = '#2a2a30'; g.fill(); g.stroke();
    g.beginPath(); g.rect(0.49, -0.84, 0.22, 0.22); g.fillStyle = '#ffd54a'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.46, -0.84); g.quadraticCurveTo(0.6, -1.04, 0.74, -0.84); g.closePath(); g.fillStyle = '#2a2a30'; g.fill(); g.stroke();
  },

  /** Coralgate: a pink coral harbour wall with the great arch over the foot of the pier. */
  gate(g, lw) {
    water(g, -1, 1, 0.56, 0.95);
    g.beginPath(); g.rect(-1, 0.02, 2, 0.6); g.fillStyle = '#e8a59a'; g.fill(); g.stroke();
    const gate = () => {
      g.beginPath(); g.moveTo(-0.58, 0.62); g.lineTo(-0.58, -0.62);
      for (let x = -0.58; x < 0.58; x += 0.29) { g.lineTo(x, -0.78); g.lineTo(x + 0.145, -0.78); g.lineTo(x + 0.145, -0.62); g.lineTo(Math.min(0.58, x + 0.29), -0.62); }
      g.lineTo(0.58, 0.62); g.lineTo(0.3, 0.62); g.lineTo(0.3, -0.04); g.arc(0, -0.04, 0.3, 0, Math.PI, true); g.lineTo(-0.3, 0.62); g.closePath();
    };
    gate(); g.fillStyle = '#eeb3a7'; g.fill();
    g.save(); gate(); g.clip(); g.fillStyle = '#cf8a7e'; g.fillRect(0.36, -1, 0.3, 2); g.restore();
    gate(); g.stroke();
    // the pier through the arch
    g.beginPath(); g.moveTo(-0.14, 0.62); g.lineTo(-0.1, 0.2); g.lineTo(0.1, 0.2); g.lineTo(0.14, 0.62); g.closePath();
    g.fillStyle = '#9a6a3c'; g.fill(); g.stroke();
    g.fillStyle = '#cf8a7e';
    for (const [x, y] of [[-0.86, 0.2], [-0.74, 0.42], [0.7, 0.24], [0.84, 0.44], [-0.44, -0.4], [0.4, -0.3]]) g.fillRect(x, y, 0.12, 0.05);
  },

  /** Frostharbor: a dark longhall under a steep snowy roof, horns on its gables, a fire basket at each end. */
  longhall(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.95); g.lineTo(-1, 0.72); g.quadraticCurveTo(0, 0.62, 1, 0.72); g.lineTo(1, 0.95); g.closePath();
    g.fillStyle = '#f4f8ff'; g.fill(); g.stroke();
    blobs(g, lw, [[-0.3, -0.72, 0.1], [-0.18, -0.86, 0.12], [-0.02, -0.96, 0.08]], '#d8d2cc');
    g.beginPath(); g.rect(-0.36, -0.7, 0.1, 0.2); g.fillStyle = '#4a3a30'; g.fill(); g.stroke(); // the chimney
    g.beginPath(); g.rect(-0.72, 0.1, 1.44, 0.6); g.fillStyle = '#4a3a30'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-0.86, 0.14); g.lineTo(-0.58, -0.5); g.lineTo(0.58, -0.5); g.lineTo(0.86, 0.14); g.closePath();
    g.fillStyle = '#f4f8ff'; g.fill(); g.stroke();
    g.fillStyle = '#c9dcea'; g.beginPath(); g.moveTo(0.58, -0.5); g.lineTo(0.86, 0.14); g.lineTo(0.7, 0.14); g.closePath(); g.fill();
    // the carved gables: crossed horns at each end of the ridge
    g.save(); g.lineWidth = lw * 1.6; g.strokeStyle = '#7a5434';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0.58 * s, -0.5); g.quadraticCurveTo(0.72 * s, -0.66, 0.66 * s, -0.84); g.moveTo(0.46 * s, -0.5); g.quadraticCurveTo(0.6 * s, -0.7, 0.8 * s, -0.74); g.stroke(); }
    g.restore();
    arch(g, -0.1, 0.7, 0.2, 0.32, '#241a14');
    g.fillStyle = '#ffd54a'; for (const x of [-0.5, 0.36]) { g.beginPath(); g.rect(x, 0.3, 0.12, 0.12); g.fill(); g.stroke(); }
    // the fire baskets
    for (const x of [-0.9, 0.9]) {
      g.beginPath(); g.moveTo(x, 0.78); g.lineTo(x, 0.18); g.stroke();
      g.beginPath(); g.moveTo(x - 0.1, 0.08); g.lineTo(x + 0.1, 0.08); g.lineTo(x + 0.06, 0.2); g.lineTo(x - 0.06, 0.2); g.closePath();
      g.fillStyle = '#2a2a30'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 0.1, 0.08); g.quadraticCurveTo(x - 0.1, -0.12, x, -0.26); g.quadraticCurveTo(x + 0.1, -0.12, x + 0.1, 0.08); g.closePath();
      g.fillStyle = '#ff7a24'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 0.05, 0.08); g.quadraticCurveTo(x - 0.04, -0.04, x, -0.12); g.quadraticCurveTo(x + 0.04, -0.04, x + 0.05, 0.08); g.closePath();
      g.fillStyle = '#ffd54a'; g.fill();
    }
  },

  /** Saltmarsh Harbor: a bell tower with its bell in the open belfry, and salt pans by the water. */
  bellTower(g, lw) {
    water(g, -1, 1, 0.74, 0.95);
    // the salt pans: shallow squares of brine drying white
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        g.beginPath(); g.rect(-0.98 + i * 0.32, 0.18 + j * 0.27, 0.28, 0.22);
        g.fillStyle = (i + j) % 2 ? '#f6f4ee' : '#cfe3ec'; g.fill(); g.stroke();
      }
    }
    const tower = () => { g.beginPath(); g.rect(0.06, -0.42, 0.5, 1.2); };
    tower(); g.fillStyle = '#e9dcc0'; g.fill();
    g.save(); tower(); g.clip(); g.fillStyle = '#cdbb96'; g.fillRect(0.4, -0.5, 0.2, 1.4); g.restore();
    tower(); g.stroke();
    g.beginPath(); g.moveTo(0, -0.4); g.lineTo(0.31, -1); g.lineTo(0.62, -0.4); g.closePath();
    g.fillStyle = '#a8452f'; g.fill(); g.stroke();
    arch(g, 0.17, 0.08, 0.28, 0.42, '#3b2c22');
    g.beginPath(); g.moveTo(0.22, 0.0); g.quadraticCurveTo(0.22, -0.18, 0.31, -0.2); g.quadraticCurveTo(0.4, -0.18, 0.4, 0.0); g.closePath();
    g.fillStyle = '#e0b040'; g.fill(); g.stroke();
    arch(g, 0.23, 0.78, 0.16, 0.26, '#4a3326');
  },

  /** Driftwood Landing: an old hull turned keel-up for a town hall, and a house on stilts over the shallows. */
  upturnedHull(g, lw) {
    water(g, -1, 1, 0.62, 0.95);
    // the house on stilts
    g.save(); g.lineWidth = lw * 1.3;
    for (const x of [0.6, 0.76, 0.92]) { g.beginPath(); g.moveTo(x, 0.26); g.lineTo(x, 0.86); g.stroke(); }
    g.restore();
    g.beginPath(); g.rect(0.54, -0.1, 0.42, 0.36); g.fillStyle = '#a59a88'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.48, -0.08); g.lineTo(0.75, -0.38); g.lineTo(1, -0.08); g.closePath(); g.fillStyle = '#6d655c'; g.fill(); g.stroke();
    g.beginPath(); g.rect(0.68, 0.02, 0.12, 0.12); g.fillStyle = '#ffd54a'; g.fill(); g.stroke();
    // the hull, keel up
    const hull = () => {
      g.beginPath(); g.moveTo(-0.92, 0.64); g.lineTo(0.4, 0.64);
      g.quadraticCurveTo(0.46, 0.0, 0.1, -0.22); g.lineTo(-0.58, -0.22); g.quadraticCurveTo(-0.92, -0.28, -1, -0.56);
      g.quadraticCurveTo(-0.84, 0.0, -0.92, 0.64); g.closePath();
    };
    hull(); g.fillStyle = '#8a7a68'; g.fill();
    g.save(); hull(); g.clip();
    g.strokeStyle = '#6e604f'; g.lineWidth = lw;
    for (const y of [0.04, 0.26, 0.46]) { g.beginPath(); g.moveTo(-1, y - 0.06); g.quadraticCurveTo(-0.3, y + 0.04, 0.5, y); g.stroke(); }
    g.restore();
    hull(); g.stroke();
    g.save(); g.lineWidth = lw * 2.2; g.strokeStyle = '#4a3a30';
    g.beginPath(); g.moveTo(-1, -0.56); g.quadraticCurveTo(-0.92, -0.28, -0.58, -0.22); g.lineTo(0.1, -0.22); g.stroke(); // the keel
    g.restore();
    arch(g, -0.34, 0.64, 0.24, 0.38, '#3b2c22');
    g.fillStyle = '#ffd54a'; for (const x of [-0.74, 0.06]) { g.beginPath(); g.arc(x, 0.22, 0.07, 0, TAU); g.fill(); g.stroke(); }
  },

  /** New Saltmarsh: tents of sailcloth on the beach at Saffron Reach, and a cook fire. */
  camp(g, lw) {
    g.beginPath(); g.moveTo(-1, 0.95); g.lineTo(-1, 0.6); g.quadraticCurveTo(0, 0.5, 1, 0.6); g.lineTo(1, 0.95); g.closePath();
    g.fillStyle = '#e0cda0'; g.fill(); g.stroke();
    tent(g, 0.12, -0.02, 0.7, 0.6, '#d9cba9', '#bca582');
    tent(g, -0.42, -0.24, 1.0, 0.92, '#ebe4d2', '#cdb68e');
    blobs(g, lw, [[0.66, -0.06, 0.1], [0.78, -0.24, 0.12], [0.7, -0.46, 0.09]], '#d8d2cc');
    g.save(); g.lineWidth = lw * 1.6; g.strokeStyle = '#7a4a24';
    g.beginPath(); g.moveTo(0.48, 0.74); g.lineTo(0.86, 0.6); g.moveTo(0.48, 0.6); g.lineTo(0.86, 0.74); g.stroke();
    g.restore();
    g.beginPath(); g.moveTo(0.54, 0.64); g.quadraticCurveTo(0.54, 0.38, 0.67, 0.2); g.quadraticCurveTo(0.8, 0.38, 0.8, 0.64); g.closePath();
    g.fillStyle = '#ff7a24'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.6, 0.64); g.quadraticCurveTo(0.62, 0.48, 0.67, 0.38); g.quadraticCurveTo(0.72, 0.48, 0.74, 0.64); g.closePath();
    g.fillStyle = '#ffd54a'; g.fill();
  },
};

/** A small house, `w` wide, its foot at (x, foot) and `h` tall to the eaves, under a pitched roof. */
function house(g, x, w, h, foot, wall, roof) {
  g.beginPath(); g.rect(x, foot - h, w, h); g.fillStyle = wall; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - 0.06, foot - h); g.lineTo(x + w / 2, foot - h - w * 0.55); g.lineTo(x + w + 0.06, foot - h); g.closePath();
  g.fillStyle = roof; g.fill(); g.stroke();
}

/** A round-topped opening, `w` wide and `h` tall, its foot at (x, foot), x its left side. */
function arch(g, x, foot, w, h, fill) {
  const r = w / 2;
  g.beginPath(); g.moveTo(x, foot); g.lineTo(x, foot - h + r); g.arc(x + r, foot - h + r, r, Math.PI, 0); g.lineTo(x + w, foot); g.closePath();
  g.fillStyle = fill; g.fill(); g.stroke();
}

/** A white tower mill, its foot centred at (x, foot), `k` its size, its sails turned `turn` radians. */
function mill(g, lw, x, foot, k, turn) {
  const h = 0.92 * k, b = 0.2 * k, t = 0.13 * k, hub = [x, foot - h - 0.04 * k];
  g.beginPath(); g.moveTo(x - b, foot); g.lineTo(x - t, foot - h); g.lineTo(x + t, foot - h); g.lineTo(x + b, foot); g.closePath();
  g.fillStyle = '#f7f4ec'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - t - 0.03 * k, foot - h); g.lineTo(x, foot - h - 0.22 * k); g.lineTo(x + t + 0.03 * k, foot - h); g.closePath();
  g.fillStyle = '#b5653d'; g.fill(); g.stroke();
  arch(g, x - 0.05 * k, foot, 0.1 * k, 0.18 * k, '#4a3326');
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), L = 0.5 * k, wd = 0.1 * k;
    g.beginPath();
    g.moveTo(hub[0] + c * 0.06 * k, hub[1] + s * 0.06 * k);
    g.lineTo(hub[0] + c * L, hub[1] + s * L);
    g.lineTo(hub[0] + c * L - s * wd, hub[1] + s * L + c * wd);
    g.lineTo(hub[0] + c * 0.12 * k - s * wd, hub[1] + s * 0.12 * k + c * wd);
    g.closePath(); g.fillStyle = '#f0e6cc'; g.fill(); g.stroke();
  }
  g.beginPath(); g.arc(hub[0], hub[1], 0.05 * k, 0, TAU); g.fillStyle = '#4a3326'; g.fill();
}

/** A ridge tent of sailcloth, its ridge at (x, y), `w` wide and `h` tall, its shaded side `shade`. */
function tent(g, x, y, w, h, cloth, shade) {
  const foot = y + h;
  g.beginPath(); g.moveTo(x - w / 2, foot); g.lineTo(x, y); g.lineTo(x + w / 2, foot); g.closePath(); g.fillStyle = cloth; g.fill();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, foot); g.lineTo(x + w * 0.1, foot); g.closePath(); g.fillStyle = shade; g.fill();
  g.beginPath(); g.moveTo(x - w / 2, foot); g.lineTo(x, y); g.lineTo(x + w / 2, foot); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(x - w * 0.14, foot); g.lineTo(x, y + h * 0.4); g.lineTo(x + w * 0.1, foot); g.closePath(); g.fillStyle = '#4a3326'; g.fill(); g.stroke();
}

/** Which picture a port shows: the camp's after the eruption, else its feature's (none for a port with no entry). */
export function portPictureKey(I) {
  if (!I?.port) return null;
  const k = I.camp ? 'camp' : PORTS[I.name]?.feature;
  return k && PORT_PICTURES[k] ? k : null;
}

export class PortPicturesUI {
  /** Does this port show its picture on the chart yet? Once it is discovered; a far one (its id is some home island's too) once docked at. */
  portPictureShown(I) {
    const st = this.game.state;
    return !!portPictureKey(I) && (this.game.far?.world?.ports.includes(I) ? portFound(st?.far, I) : !!st?.discovered?.has(I.id));
  }

  /** Half the size of a port's picture on the chart, in canvas pixels: a little smaller than a landmark's. */
  portPictureSize(I, z, dpr) { return Math.max(10 * dpr, I.r * z * 0.3); }

  /**
   * Where a port's picture goes: from its anchor (at the dock) towards the island's middle,
   * far enough that the two never overlap, `a` being the anchor's radius and `s` the picture's.
   */
  portPictureAt(I, X, Y, a, s) {
    const px = I.dock ? I.dock.x : I.x, pz = I.dock ? I.dock.z : I.z;
    const ax = X(px), ay = Y(pz), cx = X(I.x), cy = Y(I.z);
    let ux = cx - ax, uy = cy - ay;
    const d = Math.hypot(ux, uy);
    if (d < 1e-6) { ux = 0; uy = -1; } else { ux /= d; uy /= d; }
    const far = Math.max(d * 0.55, (a + s) * 1.12);
    return [ax + ux * far, ay + uy * far];
  }

  /** The pictures on the sea chart, for every port you have found; `a` is the anchor's radius there (`islands`: the far page's own). */
  drawPortPictures(g, X, Y, z, dpr, a, islands = this.game.world.islands) {
    const W = g.canvas.width, H = g.canvas.height;
    for (const I of islands) {
      if (!this.portPictureShown(I)) continue;
      const s = this.portPictureSize(I, z, dpr), [x, y] = this.portPictureAt(I, X, Y, a, s);
      if (x + s < 0 || y + s < 0 || x - s > W || y - s > H) continue;
      this.drawPortPicture(g, portPictureKey(I), x, y, s, Math.min(Math.max(1.2, s / 7), 2.2 * dpr));
    }
  }

  /** The top of a port's picture on the chart, so the island's name can clear it. */
  portPictureTop(I, X, Y, z, dpr, a) {
    const s = this.portPictureSize(I, z, dpr);
    return this.portPictureAt(I, X, Y, a, s)[1] - s;
  }

  /** The pictures on the minimap, `s` = a port anchor's radius, within `range` of (bx, bz). */
  drawMiniPortPictures(g, X, Y, s, bx, bz, range, islands = this.game.world.islands) {
    for (const I of islands) {
      if (!this.portPictureShown(I) || Math.abs(I.x - bx) > range + 300 || Math.abs(I.z - bz) > range + 300) continue;
      const [x, y] = this.portPictureAt(I, X, Y, s, s);
      this.drawPortPicture(g, portPictureKey(I), x, y, s, Math.max(1.2, s / 6));
    }
  }

  /** One port's picture centred on (x, y), `s` pixels from the middle to the edge, outlined `lw` wide. */
  drawPortPicture(g, key, x, y, s, lw) {
    const draw = PORT_PICTURES[key];
    if (!draw) return;
    g.save();
    g.translate(x, y); g.scale(s, s);
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw / s; g.strokeStyle = INK;
    draw(g, lw / s);
    g.restore();
  }
}
