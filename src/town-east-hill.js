// What Sable's harbor alone has of the eastern kit (Phase 24.6b): the house on the hill, as
// far as its three shares are paid (`HILL_HOUSE`: hill0 to hill3), and the great red gate that
// stands in the water off its piers (`GREAT_GATE`). Pure data in town-styles.js's notation, put
// together from town-east-parts.js. Where they stand is town-layout.js's and far-harbour.js's.
//
//   hill0   for sale: tiles gone from a sagging roof, its shutters shut and hanging, the garden wild
//   hill1   the roof: new slates
//   hill2   the shutters: mended, painted crimson and folded back from its paper screens, all dark
//   hill3   the garden: raked gravel, a clipped hedge, a maple and a stone lantern (town-layout.js
//           stands those two and the bench), and the lamp in its front window lit every night
//
// Like everything in the kit it has no writing on it.
import { DARKWOOD } from './town-bits.js';
import { FAR } from './config.js';
import { LOOKS, STEP, V, roof, between, walls, screen, framed, door, hung, high } from './town-east-parts.js';

// ------------------------------------------------------------------ the great gate

/** A round post from p up to q, as `n` flat faces, r0 thick at its foot and r1 at its head: it may lean. */
function post(slot, p, q, r0, r1, n = 8) {
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return V(c[0] + Math.cos(a) * r, c[1], c[2] - Math.sin(a) * r); });
  const a = ring(p, r0), b = ring(q, r1);
  return a.map((_, i) => ['face', slot, a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]);
}

/** A beam along x, `half` its length and `deep` through, its foot and top at each of `at` ([x, y0, y1]): one that curves. */
function curved(slot, at, deep, under = slot) {
  const out = [], d = deep / 2;
  for (let i = 1; i < at.length; i++) {
    const [xa, a0, a1] = at[i - 1], [xb, b0, b1] = at[i];
    out.push(['face', slot, V(xa, a0, d), V(xb, b0, d), V(xb, b1, d), V(xa, a1, d)], ['face', slot, V(xb, b0, -d), V(xa, a0, -d), V(xa, a1, -d), V(xb, b1, -d)]);
    out.push(['face', slot, V(xa, a1, d), V(xb, b1, d), V(xb, b1, -d), V(xa, a1, -d)], ['face', under, V(xa, a0, -d), V(xb, b0, -d), V(xb, b0, d), V(xa, a0, d)]);
  }
  const [xa, a0, a1] = at[0], [xb, b0, b1] = at[at.length - 1];
  return [...out, ['face', slot, V(xa, a0, -d), V(xa, a0, d), V(xa, a1, d), V(xa, a1, -d)], ['face', slot, V(xb, b0, d), V(xb, b0, -d), V(xb, b1, -d), V(xb, b1, d)]];
}

/**
 * The gate, its middle at the water: two posts `half` either side at the water, leaning in a
 * little, a beam through them above any mast (`clear`), and over it the great curved lintel under
 * its dark cap. Four paper lanterns as big as barrels hang from the beam, well out to the sides.
 */
function greatGate({ half, post: r, clear }) {
  const y1 = clear, y2 = y1 + 1.5, top = y1 + 4.3, lean = 0.05, at = (y) => half - y * lean, wide = at(top) + 5.2;
  const bow = (x, k = 1) => (x / wide) ** 2 * 1.5 * k;
  const xs = [-1, -0.6, 0, 0.6, 1].map((u) => u * wide);
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(...post('lacquer', V(s * at(-3), -3, 0), V(s * at(top), top, 0), r, r * 0.78));
    parts.push(...post('footing', V(s * at(-3), -3, 0), V(s * at(1.6), 1.6, 0), r * 1.45, r * 1.3, 6));   // (the dark sleeve at the waterline)
    parts.push(...post('ridge', V(s * at(top - 0.7), top - 0.7, 0), V(s * at(top), top, 0), r * 1.05, r * 1.15, 6));
  }
  parts.push(['box', 'lacquer', (at(y1) + 2.4) * 2, y2 - y1, r * 0.95, 0, y1, 0], ['box', 'lacquer', 1.0, top - y2, r * 0.8, 0, y2, 0]);
  parts.push(...curved('lacquer', xs.map((x) => [x, top + bow(x), top + 1.35 + bow(x)]), r * 1.7));
  parts.push(...curved('ridge', xs.map((x) => [x * 1.03, top + 1.35 + bow(x), top + 1.95 + bow(x, 1.12)]), r * 2.5));
  const block = [...parts];
  for (const s of [-1, 1]) for (const k of [0.56, 0.78]) {
    const x = s * at(y1) * k;
    parts.push(['box', DARKWOOD, 0.75, 0.2, 0.75, x, y1 - 0.35, 0], ['box', 'paper2', 1.1, 1.5, 1.1, x, y1 - 1.85, 0, true], ['box', DARKWOOD, 0.75, 0.2, 0.75, x, y1 - 2.05, 0]);
  }
  return { parts, block };
}
const GATE = greatGate(FAR.roads.gate);
/** The gate's parts, and the same without its lanterns, for far off. */
export const GREAT_GATE = GATE.parts, GREAT_GATE_BLOCK = GATE.block;

// ------------------------------------------------------------------ the house on the hill

// (its roofs are the kit's vermilion ones with their tiles further apart: it is seen from the water, never from its door)
const L = { ...LOOKS.vermilion, over: 0.95, turn: 0.5, ribs: { slot: 'rib', every: 1.5, w: 0.16 } };
const WALL = '#f3ecdd', TIRED = '#d3c8b0', MOSS = '#77765e', GAP = '#3a322b', GREY = '#7d766a';
const paint = (parts, slots) => parts.map((p) => (slots[p[1]] ? [p[0], slots[p[1]], ...p.slice(2)] : p));

/** The house with `n` of its shares paid. Its terrace is in front of it (+z); its main house stands back, a wing to one side. */
function hillHouse(n) {
  const roofed = n > 0, wall = n > 1 ? WALL : TIRED;
  // the main house, two storeys, and the wing beside it, one, its gable to the sea
  const M = { w: 8.4, d: 5.2, x: 1.9, z: -2.4 }, W = { w: 4.2, d: 5.4, x: -4.6, z: -1.6 }, U = { w: 6.6, d: 3.9 };
  const front = M.z + M.d / 2, wFront = W.z + W.d / 2;
  const skirtOf = between(L, M.w, M.d, 3.3, U.w, U.d, M.x, M.z), eaves = skirtOf.top + 2.35, over = roof(L, { w: U.w, d: U.d, y: eaves, x: M.x, z: M.z, turn: L.turn * 1.2 });
  const wing = roof(L, { w: W.w, d: W.d, y: 2.9, x: W.x, z: W.z, ridge: 'z' });
  const uFront = M.z + U.d / 2, uy = skirtOf.top + 0.35;
  const slates = [...skirtOf.parts, ...over.parts, ...wing.parts];
  const parts = [
    ['box', 'stone', M.w + 0.7, STEP, M.d + 0.7, M.x, 0, M.z], ['box', 'stone', W.w + 0.5, STEP, W.d + 0.5, W.x, 0, W.z],
    ...walls(wall, M.w, 3.0, M.d, STEP, { x: M.x, z: M.z }), ...walls(wall, W.w, 2.6, W.d, STEP, { x: W.x, z: W.z }),
    ...walls(wall, U.w, 2.35 + 0.35, U.d, skirtOf.top - 0.35, { x: M.x, z: M.z }),
    ...(roofed ? slates : paint(slates, { roof: MOSS, rib: '#5d5c4b', ridge: '#55564c' })),
    ...door(M.x + 0.1, STEP, 1.4, 2.1, front), ['box', 'board', M.w, 0.14, 0.7, M.x, STEP + 0.06, front + 0.3],
  ];
  // its windows to the sea: [along, y, w, h, off]: the great one upstairs first (its lamp is the one that is lit)
  const windows = [[M.x, uy, 3.2, 1.55, uFront], [M.x - 2.6, 0.8, 2.3, 1.6, front], [M.x + 2.75, 0.8, 2.3, 1.6, front], [W.x, 0.8, 2.2, 1.5, wFront]];
  if (!roofed) {
    // tiles gone: holes through to the dark on the slopes that face the sea, and one end of the ridge fallen
    const hole = (x, y, z, w, rise, run) => ['face', GAP, V(x - w / 2, y, z), V(x + w / 2, y - 0.03, z), V(x + w * 0.32, y + rise, z - run), V(x - w * 0.4, y + rise * 0.86, z - run * 0.86)];
    const s = L.low * 0.8, hv = M.d / 2 + L.over * 0.85;
    parts.push(hole(M.x - 2.2, skirtOf.top - 0.62 + 0.1, M.z + hv - 0.55 - 0.1, 1.3, 0.75 * s, 0.75), hole(M.x + 3.0, skirtOf.top - 0.62 + 0.1, M.z + hv - 0.55 - 0.1, 0.9, 0.7 * s, 0.7));
    parts.push(hole(M.x + 1.1, over.top - 1.72, M.z + 1.72, 1.7, 0.95 * L.high, 0.95));
  }
  for (const [x, y, w, h, off] of windows) {
    if (n > 1) {
      // crimson shutters, folded back either side of a paper screen
      parts.push(framed(x, y, w, h, off));
      for (const e of [-1, 1]) parts.push(['quad', 'lacquer', w * 0.3, h + 0.1, 'f', x + e * (w * 0.65 + 0.12), y - 0.05, off + 0.05]);
    } else {
      // shut: two leaves of grey boards, one of them hanging by a corner
      const hang = ((x * 7) | 0) % 2 ? 0.34 : -0.26;
      parts.push(['quad', DARKWOOD, w + 0.2, h + 0.2, 'f', x, y - 0.1, off + 0.015], ['quad', GREY, w / 2 - 0.05, h, 'f', x - w / 4, y, off + 0.06]);
      parts.push(['face', GREY, V(x + 0.03, y - Math.abs(hang), off + 0.07), V(x + w / 2, y - 0.1 + hang * 0.4, off + 0.16), V(x + w / 2, y + h - 0.1 + hang * 0.4, off + 0.16), V(x + 0.03, y + h - Math.abs(hang), off + 0.07)]);
    }
  }
  // the terrace before it: gone wild, or raked gravel round two stones behind a clipped hedge, with a gap for the way in
  const T = { x0: -7, x1: 7, z0: front + 0.9, z1: 5.6 }, mid = (T.z0 + T.z1) / 2;
  if (n < 3) {
    parts.push(['quad', '#6f8a4a', T.x1 - T.x0, T.z1 - T.z0, 'u', 0, 0.05, mid]);
    for (const [x, z, w, h] of [[-5.6, 4.4, 2.2, 1.3], [-3.2, 5.0, 1.6, 0.9], [2.4, 4.7, 2.0, 1.2], [5.2, 3.2, 2.4, 1.7], [4.4, 5.1, 1.5, 0.8], [-1.6, 2.5, 1.2, 0.7]]) parts.push(['hip', x > 0 ? '#5d7a3e' : '#6b8745', w, h, w * 0.8, x, 0, z]);
  } else {
    parts.push(['quad', '#ddd6c4', T.x1 - T.x0, T.z1 - T.z0, 'u', 0, 0.05, mid]);
    for (let z = T.z0 + 0.7; z < T.z1 - 0.7; z += 0.75) parts.push(['quad', '#c3baa4', 5.0, 0.12, 'u', 3.9, 0.07, z], ['quad', '#c3baa4', 4.4, 0.12, 'u', -4.2, 0.07, z]);
    parts.push(['hip', 'stoneCap', 1.1, 0.8, 0.9, 3.6, 0, mid + 0.3], ['hip', 'stoneCap', 0.6, 0.45, 0.6, 4.5, 0, mid - 0.5]);
    for (const [x, w] of [[-4.2, 5.4], [4.2, 5.4]]) parts.push(['box', 'bush', w, 0.7, 0.55, x, 0, T.z1 - 0.25]);
    parts.push(...hung(M.x + 1.2, 2.0, front + 0.55));
  }
  const panes = n < 2 ? [] : windows.map(([x, y, w, h, off], i) => screen('f', x, y, w, h, off, n < 3 ? 'never' : i ? undefined : 'always'));
  return {
    size: [14.4, 11.6, high(over.top)], plinth: 7, sink: 3.2, terrace: true,
    parts, panes, lamp: n > 2 ? 6.5 : 0,
    block: [['box', wall, M.w, 3.3, M.d, M.x, 0, M.z], ['box', wall, W.w, 2.9, W.d, W.x, 0, W.z], ['box', wall, U.w, eaves - 2.8, U.d, M.x, 2.8, M.z],
      ...(roofed ? [...skirtOf.block, ...over.block, ...wing.block] : paint([...skirtOf.block, ...over.block, ...wing.block], { roof: MOSS }))],
    smoke: [], door: 0,   // (the step up to the terrace, at the gap in its hedge)
  };
}

/** The house, by how many of its shares are paid. */
export const HILL_HOUSE = Object.fromEntries([0, 1, 2, 3].map((n) => [`hill${n}`, hillHouse(n)]));
