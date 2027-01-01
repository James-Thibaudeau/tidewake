// A town as triangles (docs/shipped-plans.md, "Port towns"): turns a layout
// (town-layout.js) and its kit (town-styles.js) into plain arrays of positions,
// normals and colours, a few batches a town however many houses it has. Pure, no
// three.js: sea-town.js wraps the arrays in geometry, and tools/check.mjs counts
// them in Node.
//   meshTown(layout, { ground, low })   every batch: the paved ground and the plinths (and
//                                       a stair's steps), the buildings, the same as plain
//                                       blocks for far off, the small things (and the
//                                       windows' glazing bars), the window panes (with when
//                                       each lights), the lamps, the chimneys, the sails of
//                                       the windmills
//   laidTop(ground)                     the top of the paving as drawn, at any point (what you walk on)
//   townCost(mesh, { low })             draw calls and triangles at each level of detail
// Colours here are linear, as three.js keeps them. The ground batch also says what each
// triangle is (GROUND_TAGS) and which way it runs, for the town on foot's textured ground
// (town-near.js, ashore/town-art.js); the sea view draws it without. And every corner says what it is
// made of (town-made.js; `surf`), and which way the thing it belongs to is turned (`turn`), so that
// its boards and courses run straight along it (town-material.js).
import { hash2, TAU } from './util.js';
import { lotPoint, pondLevel, thingParts, POND, QUAY, STILTS } from './town-layout.js';
import { stairOf } from './town-stair.js';
import { TOWN_NIGHT } from './town-styles.js';
import { arenaOf, hullHalf, hullTop } from './town-bits.js';
import { millSails } from './town-features.js';
import { groundMade, made, madeColor, makings, shadeOf, surfFor } from './town-made.js';

/** What a moored boat costs (sea-saltmarsh.js's fishing boat; sea-town.js says so if this stops being true). */
export const BOAT_TRIANGLES = 360;
// a fire basket's flame; the piles under a stilt house or a boardwalk, and the boardwalk's planks
const FIRE = '#ff8a30', PILE = '#4a4038', PLANK = '#8f877a', ICE = '#a9d2e4', BANK = '#eef3f8', HILL_LAMP = '#ffc06a';
const PUFF_TRIANGLES = 20, PUFFS = 3, HAND_TRIANGLES = 12;
/** What a triangle of the ground batch is (its `tag`): paving by its ribbon's kind, a stair, a lot's plinth or deck, a pile, the quay's wall, a frozen pond and the snow banked round it. */
export const GROUND_TAGS = ['quay', 'main', 'square', 'lane', 'path', 'boardwalk', 'stair', 'plinth', 'deck', 'pile', 'wall', 'ice', 'bank'];
const TAG = Object.fromEntries(GROUND_TAGS.map((k, i) => [k, i]));

const linear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const hexes = new Map();
/** '#rrggbb' as linear [r, g, b]. */
export function hexColor(hex) {
  let c = hexes.get(hex);
  if (!c) { const n = parseInt(hex.slice(1), 16); hexes.set(hex, (c = [linear(((n >> 16) & 255) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)])); }
  return c;
}

// a paper lantern's light: its own colour, warmed and brightened
const paperLit = (c) => [Math.min(1, c[0] * 0.55 + 0.6), Math.min(1, c[1] * 0.55 + 0.38), Math.min(1, c[2] * 0.45 + 0.1)];
// … and one under an eave, close to its own colour: a red one glows red
const roundLit = (c) => [Math.min(1, c[0] * 0.7 + 0.35), Math.min(1, c[1] * 0.8 + 0.1), Math.min(1, c[2] * 0.6 + 0.02)];

// a growing batch of loose triangles: position, normal and colour a corner, what it is made of and how its thing is turned, as
// `of` last said (panes: what it shows when lit and when, in place of those; `tags`: what each corner is and which way it runs, as `mark` last said)
export function batch(panes = false, tags = false) {
  let cap = 1536, n = 0, tag = 0, dx = 0, dz = 1, surf = 0, yaw = 0;
  let pos = new Float32Array(cap * 3), nrm = new Float32Array(cap * 3), col = new Float32Array(cap * 3);
  let warm = panes ? new Float32Array(cap * 3) : null, lit = panes ? new Float32Array(cap * 2) : null;
  let tg = tags ? new Float32Array(cap * 3) : null, sf = panes ? null : new Float32Array(cap), tn = panes ? null : new Float32Array(cap);
  const more = (a, k) => { const b = new Float32Array(cap * k); b.set(a); return b; };
  return {
    get triangles() { return n / 3; },
    /** What the corners put from now on are: a GROUND_TAGS index, and the way it runs (x, z). */
    mark(k, x = 0, z = 1) { tag = k; dx = x; dz = z; yaw = Math.atan2(x, z); },
    /** …and what they are made of (surfFor's number), and how the thing they belong to is turned (the way it runs, if not told). */
    of(s = 0, y = yaw) { surf = s; yaw = y; },
    put(x, y, z, nx, ny, nz, c, w, on, off) {
      if (n === cap) { cap *= 2; pos = more(pos, 3); nrm = more(nrm, 3); col = more(col, 3); if (panes) { warm = more(warm, 3); lit = more(lit, 2); } else { sf = more(sf, 1); tn = more(tn, 1); } if (tags) tg = more(tg, 3); }
      const i = n * 3;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nrm[i] = nx; nrm[i + 1] = ny; nrm[i + 2] = nz; col[i] = c[0]; col[i + 1] = c[1]; col[i + 2] = c[2];
      if (panes) { warm[i] = w[0]; warm[i + 1] = w[1]; warm[i + 2] = w[2]; lit[n * 2] = on; lit[n * 2 + 1] = off; } else { sf[n] = surf; tn[n] = yaw; }
      if (tags) { tg[i] = tag; tg[i + 1] = dx; tg[i + 2] = dz; }
      n++;
    },
    done() { return { position: pos.slice(0, n * 3), normal: nrm.slice(0, n * 3), color: col.slice(0, n * 3), warm: panes ? warm.slice(0, n * 3) : null, lit: panes ? lit.slice(0, n * 2) : null, tags: tags ? tg.slice(0, n * 3) : null, surf: sf && sf.slice(0, n), turn: tn && tn.slice(0, n), triangles: n / 3 }; },
  };
}

/** The tags of the ground batch that are paving laid on the ground (the rest are plinths, piles and walls, or a stair's treads). */
const LAID = new Set(['quay', 'main', 'square', 'lane', 'path', 'ice', 'bank'].map((k) => TAG[k]));

/**
 * What is laid on the ground, as it is drawn: (x, z) => the top of the highest triangle there that faces up, or
 * -Infinity. `G`: a tagged batch as `done()` gives it (meshTown's ground; the near kit's kerbs). `all`: every
 * tag in it, not only the paving. So whoever walks there stands on the stones, not on a guess at them.
 */
export function laidTop(G, { all = false } = {}) {
  const cells = new Map(), P = G.position, key = (i, j) => i * 65536 + j;
  for (let t = 0; t < P.length; t += 9) {
    if (!(all || LAID.has(G.tags[t])) || G.normal[t + 1] < 0.5) continue;
    const xs = [P[t], P[t + 3], P[t + 6]], zs = [P[t + 2], P[t + 5], P[t + 8]];
    for (let i = Math.floor(Math.min(...xs)); i <= Math.floor(Math.max(...xs)); i++) for (let j = Math.floor(Math.min(...zs)); j <= Math.floor(Math.max(...zs)); j++) {
      const k = key(i, j), list = cells.get(k);
      if (list) list.push(t); else cells.set(k, [t]);
    }
  }
  return (x, z) => {
    const list = cells.get(key(Math.floor(x), Math.floor(z)));
    let top = -Infinity;
    if (!list) return top;
    for (const t of list) {
      const ax = P[t], az = P[t + 2], bx = P[t + 3] - ax, bz = P[t + 5] - az, cx = P[t + 6] - ax, cz = P[t + 8] - az, d = bx * cz - cx * bz;
      if (Math.abs(d) < 1e-9) continue;
      const px = x - ax, pz = z - az, u = (px * cz - cx * pz) / d, v = (bx * pz - px * bz) / d;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const y = P[t + 1] + u * (P[t + 4] - P[t + 1]) + v * (P[t + 7] - P[t + 1]);
      if (y > top) top = y;
    }
    return top;
  };
}

// an icosahedron, for bushes, floats and smoke
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => { const l = Math.hypot(...p); return p.map((q) => q / l); });
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { v, f };
})();
/** A part of something stood on the ground: a box on it is drawn without its underside, which nobody sees. */
export const stood = (p) => (p[0] === 'box' && p[6] === 0 && !p[8] ? [...p.slice(0, 8), 'u'] : p);

/** A unit ball as loose triangles ({ position, normal }), for sea-town.js's smoke. */
export function ballArrays() {
  const position = [], normal = [];
  for (const f of ICO.f) for (const i of f) { position.push(...ICO.v[i]); normal.push(...ICO.v[i]); }
  return { position: new Float32Array(position), normal: new Float32Array(normal), triangles: ICO.f.length };
}

/**
 * Write a list of parts (town-styles.js's notation) into batch B, stood at M:
 * { x, y, z, yaw, k (size), mirror }. `paint(slot)` gives a slot's colour. Boxes
 * of 'glass' are lanterns, and of 'fire' a fire basket's flame: they go to
 * `lanterns` (their middles) instead. A colour that knows what it is made of (town-made.js) hands that on to its corners.
 */
export function emit(B, M, parts, paint, lanterns = null) {
  const c = Math.cos(M.yaw), s = Math.sin(M.yaw), k = M.k || 1, mx = M.mirror ? -1 : 1;
  const P = (lx, ly, lz) => { const ax = lx * mx * k, az = lz * k; return [M.x + ax * c + az * s, M.y + ly * k, M.z - ax * s + az * c]; };
  // one corner: a point of the part's own space and its normal, stood where M says (this is the hot loop: no arrays made here)
  const corner = (p, n, col) => {
    const ax = p[0] * mx * k, az = p[2] * k, nx = n[0] * mx;
    B.put(M.x + ax * c + az * s, M.y + p[1] * k, M.z - ax * s + az * c, nx * c + n[2] * s, n[1], -nx * s + n[2] * c, col);
  };
  const flat = [0, 0, 0];
  let long = 0, wide = 0;   // (the ways the part in hand is longest: for its grain)
  // a triangle, counter-clockwise seen from outside, flat unless it brings its own normals
  const tri = (a, b, d, col, na, nb, nd) => {
    if (!na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      flat[0] = nx / l; flat[1] = ny / l; flat[2] = nz / l;
      na = nb = nd = flat;
    }
    if (B.of) B.of(col.made ? surfFor(col.made, na[0] + nb[0] + nd[0], na[1] + nb[1] + nd[1], na[2] + nb[2] + nd[2], long, wide) : 0, M.yaw);
    corner(a, na, col);
    if (mx > 0) { corner(b, nb, col); corner(d, nd, col); } else { corner(d, nd, col); corner(b, nb, col); }
  };
  const quad = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
  for (const p of parts) {
    const kind = p[0], isPaper = typeof p[1] === 'string' && p[1].startsWith('paper'), lit = (p[1] === 'glass' || p[1] === 'fire' || isPaper) && kind === 'box';
    if (lit && lanterns) { const [, slot, w, h, d, x, y, z, round] = p; lanterns.push({ at: P(x, y + h / 2, z), box: [w, h, d], M, local: [x, y, z], fire: slot === 'fire', paper: isPaper ? paint(slot) : null, round: round === true }); continue; }
    if (p[1] === 'fire') continue;                    // (a fire is only ever drawn lit)
    const col = paint(p[1], kind), [ex, ey, ez] = sizeOf(p);
    wide = ex >= ez ? 0 : 2; long = ey > ex && ey > ez ? 1 : wide;
    if (kind === 'box') {
      // (its last entry, `bare`: the faces nobody sees, left out: 'f' its front, 'b' back, 'r' and 'l' its sides, 't' top, 'u' under; a paper lantern's is `true` when it is round)
      const [, , w, h, d, x, y, z, last] = p, bare = typeof last === 'string' ? last : '', x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, show = (f) => !bare.includes(f);
      if (show('f')) quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col);
      if (show('b')) quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col);
      if (show('r')) quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col);
      if (show('l')) quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col);
      if (show('t')) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
      if (show('u')) quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col);
    } else if (kind === 'gable') {
      const [, , w, h, d, x, y, z, ridge, cap, over = 0.3] = p, capCol = paint(cap || p[1], kind);
      // u runs along the ridge, v across it
      const at = ridge === 'x' ? (u, hh, v) => [x + u, y + hh, z + v] : (u, hh, v) => [x - v, y + hh, z + u];
      const hu = (ridge === 'x' ? w : d) / 2, hv = (ridge === 'x' ? d : w) / 2;
      quad(at(-hu, 0, hv), at(hu, 0, hv), at(hu, h, 0), at(-hu, h, 0), col);
      quad(at(hu, 0, -hv), at(-hu, 0, -hv), at(-hu, h, 0), at(hu, h, 0), col);
      quad(at(-hu, 0, -hv), at(hu, 0, -hv), at(hu, 0, hv), at(-hu, 0, hv), col);
      // (the ends stand `over` in from the roof's own, and run right up to its underside: any narrower and there is a
      // gap under the slopes, with the inside of the house in it, the foot of a chimney and all)
      tri(at(hu - over, 0, hv), at(hu - over, 0, -hv), at(hu - over, h, 0), capCol);
      tri(at(-hu + over, 0, -hv), at(-hu + over, 0, hv), at(-hu + over, h, 0), capCol);
    } else if (kind === 'hip') {
      const [, , w, h, d, x, y, z] = p, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, top = [x, y + h, z];
      tri([x0, y, z1], [x1, y, z1], top, col); tri([x1, y, z1], [x1, y, z0], top, col); tri([x1, y, z0], [x0, y, z0], top, col); tri([x0, y, z0], [x0, y, z1], top, col);
      quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col);
    } else if (kind === 'cyl') {
      const [, , rt, h, rb, x, y, z, sides = 8] = p, slope = (rb - rt) / h;
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * TAU, a1 = ((i + 1) / sides) * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const b0 = [x + c0 * rb, y, z - s0 * rb], b1 = [x + c1 * rb, y, z - s1 * rb], t0 = [x + c0 * rt, y + h, z - s0 * rt], t1 = [x + c1 * rt, y + h, z - s1 * rt];
        const n0 = [c0, slope, -s0], n1 = [c1, slope, -s1];
        tri(b0, b1, t1, col, n0, n1, n1); tri(b0, t1, t0, col, n0, n1, n0);
        if (rt > 0) tri(t0, t1, [x, y + h, z], col);
      }
    } else if (kind === 'ball') {
      const [, , rx, ry, rz, x, y, z] = p, round = col.made?.name === 'masonry' ? madeColor(col, made('stone')) : col;   // (no courses on a boulder)
      for (const f of ICO.f) {
        const [a, b, d] = f.map((i) => ICO.v[i]);
        tri([x + a[0] * rx, y + a[1] * ry, z + a[2] * rz], [x + b[0] * rx, y + b[1] * ry, z + b[2] * rz], [x + d[0] * rx, y + d[1] * ry, z + d[2] * rz], round, a, b, d);
      }
    } else if (kind === 'face') {
      const [, , a, b, d, e] = p;
      if (e) quad(a, b, d, e, col); else tri(a, b, d, col);
    } else if (kind === 'quad') {
      const [, , w, h, face, x, y, z] = p;
      quad(...panel(face, x, y, z, w, h), col);
    } else if (kind === 'arena') {
      // a round arena (town-features.js): its outer wall with two tiers of arches, a tiled rim, the stands stepping
      // down inside to a barrier, and a floor of sand. Faces are put the right way round by the way they should look.
      const { ro, ri, h, x, y, z, sides, gate, gateH, rr, shelf, top, low, tiers } = arenaOf(p), roof = paint('roof'), arch = paint('arch'), sand = paint('sand'), barrier = paint('barrier');
      const seats = paint('seats'), seats2 = shadeOf(seats, 0.82);
      const ring = (r, yy, a) => [x + Math.cos(a) * r, y + yy, z - Math.sin(a) * r];
      const ccw = (a, b, d, n) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
        return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0;
      };
      const facing = (a, b, d, e, n, c) => (ccw(a, b, d, n) ? quad(a, b, d, e, c) : quad(a, e, d, b, c));
      const facingTri = (a, b, d, n, c) => (ccw(a, b, d, n) ? tri(a, b, d, c) : tri(a, d, b, c));
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * TAU, a1 = ((i + 1) / sides) * TAU, am = (a0 + a1) / 2, out = [Math.cos(am), 0, -Math.sin(am)], inn = [-out[0], 0, -out[2]];
        // the way in, on one side: no wall there (the gate's own stands before it), a passage under the rim, and on
        // between the ends of the stands to the sand
        if (i === gate) {
          facing(ring(ro + 0.3, h, a0), ring(ro + 0.3, h, a1), ring(rr, h, a1), ring(rr, h, a0), [0, 1, 0], roof);
          facing(ring(rr, gateH, a0), ring(rr, gateH, a1), ring(rr, h, a1), ring(rr, h, a0), inn, col);
          facing(ring(rr, gateH, a0), ring(rr, gateH, a1), ring(ro, gateH, a1), ring(ro, gateH, a0), [0, -1, 0], col);
          for (const [a, e] of [[a0, 1], [a1, -1]]) {
            const n = [-Math.sin(a) * e, 0, -Math.cos(a) * e], wall = (r0, r1, yy, c) => facing(ring(r0, 0, a), ring(r1, 0, a), ring(r1, yy, a), ring(r0, yy, a), n, c);
            wall(ro, rr, gateH, col);
            for (const { r0, r1, y0 } of tiers) wall(r0, r1, y0, col);
            wall(shelf, ri, low, barrier);
          }
          facingTri([x, y + 0.05, z], ring(ro, 0.05, a0), ring(ro, 0.05, a1), [0, 1, 0], sand);
          continue;
        }
        facing(ring(ro, 0, a0), ring(ro, 0, a1), ring(ro, h, a1), ring(ro, h, a0), out, col);
        // the arches, just proud of the wall: a tall one below, a shorter one above
        for (const [y0, y1, half] of [[0.7, 3.2, 0.3], [4.4, 6.2, 0.22]]) {
          const da = (a1 - a0) * half, r = ro + 0.03, pk = y1 + (y1 - y0) * 0.22;
          facing(ring(r, y0, am - da), ring(r, y0, am + da), ring(r, y1, am + da), ring(r, y1, am - da), out, arch);
          facingTri(ring(r, y1, am - da), ring(r, y1, am + da), ring(r, pk, am), out, arch);
        }
        // the rim: a lip over the wall, and the tiled roof of the gallery behind it
        facing(ring(ro + 0.3, h - 0.3, a0), ring(ro + 0.3, h - 0.3, a1), ring(ro + 0.3, h, a1), ring(ro + 0.3, h, a0), out, col);
        facing(ring(ro + 0.3, h, a0), ring(ro + 0.3, h, a1), ring(rr, h, a1), ring(rr, h, a0), [0, 1, 0], roof);
        facing(ring(rr, top, a0), ring(rr, top, a1), ring(rr, h, a1), ring(rr, h, a0), inn, col);
        // the stands, a tread and a riser a tier
        tiers.forEach(({ r0, r1, y0, y1 }, j) => {
          facing(ring(r0, y0, a0), ring(r0, y0, a1), ring(r1, y0, a1), ring(r1, y0, a0), [0, 1, 0], j % 2 ? seats2 : seats);
          facing(ring(r1, y1, a0), ring(r1, y1, a1), ring(r1, y0, a1), ring(r1, y0, a0), inn, seats2);
        });
        facing(ring(shelf, low, a0), ring(shelf, low, a1), ring(ri, low, a1), ring(ri, low, a0), [0, 1, 0], seats);
        facing(ring(ri, 0.04, a0), ring(ri, 0.04, a1), ring(ri, low, a1), ring(ri, low, a0), inn, barrier);
        facingTri([x, y + 0.05, z], ring(ri, 0.05, a0), ring(ri, 0.05, a1), [0, 1, 0], sand);
      }
    } else if (kind === 'hull') {
      // an upturned hull, keel along x: rings from the gunwale on the ground up to the keel, both sides, closed at the
      // ends; its keel line falls away to the stem and the stern, its strakes alternate a shade, the top one is the keel's
      const [, , len, beam, h, x, y, z] = p, NT = 14, NU = 6, keel = paint('keel'), dark = shadeOf(col, 0.86);
      const at = (i, j, side) => { const t = (i / NT) * 2 - 1, u = j / NU; return [x + (t * len) / 2, y + u * h * hullTop(t), z + (side * beam) / 2 * hullHalf(t, u)]; };
      for (let i = 0; i < NT; i++) for (let j = 0; j < NU; j++) {
        const c = j === NU - 1 ? keel : j % 2 ? dark : col;
        quad(at(i, j, 1), at(i + 1, j, 1), at(i + 1, j + 1, 1), at(i, j + 1, 1), c);
        quad(at(i + 1, j, -1), at(i, j, -1), at(i, j + 1, -1), at(i + 1, j + 1, -1), c);
      }
    }
  }
}

// how far a part reaches along x, y and z of its own space (round about: which way it is longest is all that is asked)
function sizeOf(p) {
  const [kind, , a, b, c] = p;
  if (kind === 'cyl') { const r = Math.max(a, c) * 2; return [r, b, r]; }
  if (kind === 'quad') return c === 'f' || c === 'b' ? [a, b, 0] : c === 'u' ? [a, 0, b] : [0, b, a];
  if (kind === 'hull') return [a, c, b];
  if (kind !== 'face') return [a, b, c];
  const lo = [...p[2]], hi = [...p[2]];
  for (let i = 3; i < p.length; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i][k]); hi[k] = Math.max(hi[k], p[i][k]); }
  return hi.map((v, k) => v - lo[k]);
}

// the four corners of a flat panel on a wall, counter-clockwise from outside: the middle of its foot at (x, y, z);
// or, face 'u', lying flat and facing up (a roof terrace): its middle at (x, y, z), w along x and h along z
function panel(face, x, y, z, w, h) {
  const a = w / 2;
  if (face === 'u') return [[x - a, y, z + h / 2], [x + a, y, z + h / 2], [x + a, y, z - h / 2], [x - a, y, z - h / 2]];
  if (face === 'f') return [[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]];
  if (face === 'b') return [[x + a, y, z], [x - a, y, z], [x - a, y + h, z], [x + a, y + h, z]];
  if (face === 'r') return [[x, y, z + a], [x, y, z - a], [x, y + h, z - a], [x, y + h, z + a]];
  return [[x, y, z - a], [x, y, z + a], [x, y + h, z + a], [x, y + h, z - a]];
}
// where a pane is: [face, along, y, w, h, off] as a panel `out` proud of its wall
const paneAt = ([face, along, y, w, h, off], out, dx = 0, ww = w, dy = 0, hh = h) => (
  face === 'f' ? panel('f', along + dx, y + dy, off + out, ww, hh) : face === 'b' ? panel('b', along + dx, y + dy, -off - out, ww, hh)
    : face === 'r' ? panel('r', off + out, y + dy, along + dx, ww, hh) : panel('l', -off - out, y + dy, along + dx, ww, hh));

/**
 * Every batch of a town. `ground(x, z)`: the island's height as it is drawn, in its
 * own space (the paving lies on it); `low`: the Low quality town (no glazing bars,
 * half the lamps' glow).
 * Returns { ground, buildings, blocks, small, panes (each: position, normal, color,
 * triangles; panes also warm and lit), lamps [{ x, y, z, color, size, dim }] (`dim`: not
 * drawn on Low), smoke [[x, y, z]], clock (the feature's faces: [{ x, y, z, yaw, r }]),
 * mills (where each windmill's sails turn: [{ x, y, z, yaw, r, phase }]) and sails (one
 * set of them, round its hub, to be turned: position, normal, color, triangles), streaks
 * (where a quay lamp's light lies on the water: [{ x, z, nx, nz }]), berths, centre, tally
 * (windows, how many light, how many of those go dark late, how many never do; paper
 * lanterns), cuts (null, or for a building you go up inside, the pagoda: `at`, the height of each of its
 * floors, and where each storey begins in `buildings` and in `panes`, in corners; it is the last of both) }.
 */
export function meshTown(T, { ground, low = false } = {}) {
  const K = T.spec.kit, colors = T.spec.colors, seed = T.lots.length * 7919;
  const G = batch(false, true), Bl = batch(), Sm = batch();
  let Bd = batch(), Pn = batch(true), cut = null;
  const lamps = [], smoke = [], steam = [], clock = [], mills = [], streaks = [], tally = { windows: 0, lit: 0, bed: 0, always: 0, paper: 0 };
  let cottageLamp = null;
  const of = makings(T.spec), paintFor = (lotSeed) => (slot, kind) => {
    if (slot[0] === '#') return madeColor(hexColor(slot), of(slot, slot, kind));
    const c = colors[slot] || colors[slot.replace(/\d$/, '')];   // wall2, wall3: another pick from the walls
    if (!c) throw new Error(`town-shapes.js: the palette has no "${slot}"`);
    const hex = typeof c === 'string' ? c : c[Math.floor(hash2(lotSeed, slot.length * 7 + slot.charCodeAt(0), seed) * c.length) % c.length];
    return madeColor(hexColor(hex), of(slot, hex, kind));
  };
  // (the ground: by its tag, and laid all one way, whichever way each stretch of it runs, so its courses don't break where a street bends)
  const onGround = (tag, hex) => madeColor(hexColor(hex), groundMade(T.spec, tag)), lie = T.square?.yaw || 0;
  const W = K.windows, glass = hexColor(W.glass), frame = hexColor(W.frame), lampCol = hexColor(K.lamp.color), off = hexColor(colors.glass), fireCol = hexColor(FIRE);
  const N = TOWN_NIGHT;

  // a pane: two triangles that show `day` until its hour comes, then `lit`
  const pane = (M, corners, day, lit, on, offAt) => {
    const c = Math.cos(M.yaw), s = Math.sin(M.yaw), mx = M.mirror ? -1 : 1;
    const P = ([lx, ly, lz]) => [M.x + lx * mx * c + lz * s, M.y + ly, M.z - lx * mx * s + lz * c];
    const [a, b, d, e] = corners.map(P), order = mx > 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d];
    for (const p of order) Pn.put(...p, 0, 1, 0, day, lit, on, offAt);
  };
  // a paper screen: lit through the whole sheet, warmest in the middle and dimmer out to its edges (its lattice stands dark against it)
  const screen = (M, [a, b, d, e], day, lit, on, offAt) => {
    const c = Math.cos(M.yaw), s = Math.sin(M.yaw), mx = M.mirror ? -1 : 1, edge = [lit[0] * 0.62, lit[1] * 0.5, lit[2] * 0.4], mid = a.map((v, i) => (v + d[i]) / 2);
    const put = ([lx, ly, lz], glow) => Pn.put(M.x + lx * mx * c + lz * s, M.y + ly, M.z - lx * mx * s + lz * c, 0, 1, 0, day, glow, on, offAt);
    for (const [p, q] of [[a, b], [b, d], [d, e], [e, a]]) { put(mid, lit); put(mx > 0 ? p : q, edge); put(mx > 0 ? q : p, edge); }
  };
  const lantern = (L, n, quayLamp = false) => {
    // a lantern's glass: a little box of panes that all light together, and a glow round it (every other one on Low);
    // a fire burns day and night, and its glow is bigger; a paper lantern is its own colour by day, and lit in it
    const [w, h, d] = L.box, [x, y, z] = L.local, on = L.fire ? -1 : N.from + 0.05 * hash2(n, 3, seed), col = L.fire ? fireCol : L.paper ? (L.round ? roundLit : paperLit)(L.paper) : lampCol;
    // (a paper lantern hangs on a string across the way: its faces look up and down the way, and its sides are left to the glow; one under an eave is `round`, seen from every side)
    for (const [face, o] of L.paper && !L.round ? [['f', d / 2], ['b', d / 2]] : [['f', d / 2], ['b', d / 2], ['r', w / 2], ['l', w / 2]]) {
      const cs = face === 'f' ? panel('f', x, y, z + o, w, h) : face === 'b' ? panel('b', x, y, z - o, w, h) : face === 'r' ? panel('r', x + o, y, z, d, h) : panel('l', x - o, y, z, d, h);
      pane(L.M, cs, L.fire ? fireCol : L.paper || off, col, on, 9);
    }
    lamps.push({ x: L.at[0], y: L.at[1], z: L.at[2], color: col, size: K.lamp.size * (L.fire ? 2.4 : quayLamp ? 1.5 : L.paper ? 0.7 * Math.max(1, w / 0.7) : 1), on, dim: low && n % 2 === 1 && !L.fire });
    if (L.paper) tally.paper++;
  };

  // ---- the buildings: each lot's template in its own colours, its panes, its plinth and its steps
  let nLantern = 0;
  T.lots.forEach((L, li) => {
    const tpl = K.templates[L.kind], paint = paintFor(L.seed), M = { x: L.x, y: L.floor, z: L.z, yaw: L.yaw, mirror: L.mirror };
    const timber = tpl.timber && hash2(L.seed, 11, seed) < 0.45, lanterns = [], whole = [Bd, Pn];
    // (one you go up inside is held back, and goes in last, a storey at a time: cutUp)
    if (tpl.cuts) { emit(Bd, M, tpl.parts.slice(0, tpl.cuts.keep).map(stood), paint); Bd = batch(); Pn = batch(true); }
    emit(Bd, M, (timber ? [...tpl.parts, ...tpl.timber] : tpl.cuts ? tpl.parts.slice(tpl.cuts.keep) : tpl.parts).map(stood), paint, lanterns);
    emit(Bl, M, tpl.block || tpl.parts.filter((p) => p[1] !== 'glass' && p[1] !== 'fire'), paint);
    for (const Q of lanterns) lantern(Q, nLantern++);
    tpl.panes.forEach((p, pi) => {
      const how = p[6], when = p[7] || how, paper = how === 'paper', h1 = hash2(li, pi * 3 + 1, seed), h2 = hash2(li, pi * 3 + 2, seed), h3 = hash2(li * 5 + 1, pi + 9, seed);
      const always = how === 'always' || when === 'always' || (L.role === 'cottage' && pi === 0);   // Grandma's window is lit every night, whatever the hour
      let on = 9, offAt = 9, lit = hexColor(W.warm[Math.floor(h3 * W.warm.length)]);
      if (always) on = N.from - 0.04;
      else if (when === 'never') on = 9;
      else if (when === 'early') on = N.from;
      else if (how === 'church') { if (h1 < 0.85) on = N.from + 0.1 + h2 * 0.1; lit = hexColor(W.church[pi % W.church.length]); }
      else if (how !== 'dark' && h1 < N.lit) { on = N.from + h2 * (N.to - N.from); if (hash2(li * 13 + pi, 41, seed + 5) < N.bed) offAt = 0.1 + 0.85 * hash2(li, pi + 77, seed); }
      if (paper) screen(M, paneAt(p, 0.03), hexColor(W.paper), lit, on, offAt);
      else pane(M, paneAt(p, 0.03), how === 'dark' ? frame : glass, lit, on, offAt);
      if (how !== 'dark') { tally.windows++; if (on < 1) tally.lit++; if (offAt < 1) tally.bed++; if (always) tally.always++; }
      if (how === 's') {
        const sw = p[3] * 0.42, col = paint('shutter');
        for (const side of [-1, 1]) quadTo(Bd, M, paneAt(p, 0.025, side * (p[3] / 2 + sw / 2 + 0.03), sw), col);
      }
      if (!low && paper) {
        // a screen's lattice, in place of glazing bars: uprights every half metre or so, and two bars across. It lights
        // with the paper, and is never far from its colour: dark bars break up into what looks like writing from far off
        const n = Math.max(2, Math.round(p[3] / 0.48)), wood = hexColor(W.lattice), dusk = [lit[0] * 0.5, lit[1] * 0.36, lit[2] * 0.24], bar = (...at) => pane(M, paneAt(p, 0.045, ...at), wood, dusk, on, offAt);
        for (let k = 1; k < n; k++) bar((k / n - 0.5) * p[3], 0.075);
        for (const k of p[4] > 1.2 ? [0.3, 0.66] : [0.5]) bar(0, p[3], p[4] * k, 0.075);
      } else if (!low && how !== 'dark' && p[3] >= 0.6) {
        // glazing bars: with the small things, so only from close by (and not at all on Low)
        quadTo(Sm, M, paneAt(p, 0.045, 0, 0.07), frame);
        quadTo(Sm, M, paneAt(p, 0.045, 0, p[3], p[4] / 2 - 0.035, 0.07), frame);
      }
    });
    if (tpl.cuts) { cut = { at: tpl.cuts.at.map((y) => L.floor + y), buildings: Bd.done(), panes: Pn.done() }; [Bd, Pn] = whole; }
    for (const [x, y, z] of tpl.smoke || []) if (hash2(L.seed, x * 10 | 0, seed) < K.smoke) smoke.push(pointOf(M, x, y, z));
    for (const [x, y, z, k] of tpl.steam || []) steam.push([...pointOf(M, x, y, z), k]);   // (a hot spring's: always all of it)
    if (L.role === 'cottage') {
      // the lamp in Grandma's window (her first pane): just outside the glass, where it shows from the sea
      const [face, along, y, , h, off] = tpl.panes[0], o = off + 0.3, cy = y + h / 2;
      cottageLamp = face === 'f' ? pointOf(M, along, cy, o) : face === 'b' ? pointOf(M, along, cy, -o) : face === 'r' ? pointOf(M, o, cy, along) : pointOf(M, -o, cy, along);
    }
    // the lamp in the front window of the house on the hill, once it has one: seen from the water every night, as hers is
    if (tpl.lamp) { const [, along, y, , h, off] = tpl.panes[0], p = pointOf(M, along, y + h / 2, off + 0.3); lamps.push({ x: p[0], y: p[1], z: p[2], color: hexColor(HILL_LAMP), size: tpl.lamp, on: N.from - 0.04 }); }
    if (tpl.clock) {
      // the feature's clock: a lit face on each side (the hands are sea-town.js's)
      const { y, r, off: out } = tpl.clock, face = hexColor(W.face);
      const c = Math.cos(M.yaw), s = Math.sin(M.yaw), P = ([lx, ly, lz]) => [M.x + lx * c + lz * s, M.y + ly, M.z - lx * s + lz * c];
      for (const [yaw, fx, fz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [Math.PI, 0, -1], [-Math.PI / 2, -1, 0]]) {
        // a face looks out along (fx, fz); `a` goes round it counter-clockwise seen from outside
        const o = out + 0.04, rim = (a) => [fx * o + fz * Math.cos(a) * r, y + Math.sin(a) * r, fz * o - fx * Math.cos(a) * r];
        for (let i = 0; i < 12; i++) for (const p of [[fx * o, y, fz * o], rim((i / 12) * TAU), rim(((i + 1) / 12) * TAU)]) Pn.put(...P(p), 0, 1, 0, face, face, N.from, 9);
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * TAU, w = i % 3 ? 0.05 : 0.09, r0 = r * (i % 3 ? 0.84 : 0.76), r1 = r * 0.95, o2 = o + 0.01;
          const tick = (rr, da) => [fx * o2 + fz * Math.cos(a0 + da / rr) * rr, y + Math.sin(a0 + da / rr) * rr, fz * o2 - fx * Math.cos(a0 + da / rr) * rr];
          for (const p of [tick(r0, -w), tick(r1, -w), tick(r1, w), tick(r0, -w), tick(r1, w), tick(r0, w)]) Pn.put(...P(p), 0, 1, 0, frame, frame, 9, 9);
        }
        const at = P([fx * out, y, fz * out]);
        clock.push({ x: at[0], y: at[1], z: at[2], yaw: M.yaw + yaw, r });
        lamps.push({ x: at[0], y: at[1], z: at[2], color: face, size: r * 2.5, on: N.from });
      }
    }
    // a windmill: where its sails turn (sea-town.js turns them)
    if (tpl.mill) { const [x, z] = lotPoint(L, 0, tpl.mill.z); mills.push({ x, y: L.floor + tpl.mill.y, z, yaw: L.yaw, r: tpl.mill.r, phase: hash2(li, 7, seed) * TAU }); }
    // the plinth: stone from the lowest ground under it up to the floor, and steps down from the door …
    const pm = { x: L.x, y: 0, z: L.z, yaw: L.yaw }, stone = paint('plinth');
    G.mark(L.footing !== 'stilts' ? TAG.plinth : TAG.deck, Math.sin(L.yaw), Math.cos(L.yaw));
    if (L.footing !== 'stilts') emit(G, pm, [['box', '#000000', L.hw * 2 + 0.3, L.floor - L.base + 0.7, L.hd * 2 + 0.3, 0, L.base - 0.7, 0, 'u']], () => stone);
    else {
      // … or a deck on piles: a post from the sea bed at each corner and halfway along each long side, wherever the ground is below the deck
      const deck = madeColor(paint('board'), groundMade(T.spec, 'deck')), post = onGround('pile', PILE), parts = [['box', 'deck', L.hw * 2 + 0.3, 0.35, L.hd * 2 + 0.3, 0, L.floor - 0.35, 0]];
      for (const fx of [-1, 0, 1]) for (const fz of [-1, 1]) {
        const lx = fx * (L.hw - 0.1), lz = fz * (L.hd - 0.1), g = ground(...lotPoint(L, lx, lz));
        if (g < L.floor - 0.5) parts.push(['box', 'post', 0.3, L.floor - 0.35 - g + 0.6, 0.3, lx, g - 0.6, lz]);
      }
      emit(G, pm, parts.slice(0, 1), () => deck);
      G.mark(TAG.pile);
      emit(G, pm, parts.slice(1), () => post);
    }
    if (L.steps) emit(Bd, M, K.things.steps.slice(0, L.steps).map((p) => { const q = [...p]; q[5] += tpl.door || 0; q[7] += L.hd; q[8] = 'bu'; return q; }), paint);   // (its back is the plinth, or the step above)
  });

  // ---- the small things, each on the ground where it stands
  T.things.forEach((Th, i) => {
    const y = Th.y ?? ground(Th.x, Th.z) - 0.05, M = { x: Th.x, y, z: Th.z, yaw: Th.yaw, k: Th.k }, lanterns = [];
    emit(Th.keep ? Bd : Sm, M, thingParts(K, Th).map(stood), paintFor(1000 + i), lanterns);
    if (Th.far) emit(Bl, M, K.blocks[Th.kind], paintFor(1000 + i));
    for (const Q of lanterns) lantern(Q, nLantern++, Th.kind === 'lampPost');
    for (const [px, py, pz, k] of K.steam?.[Th.kind] || []) steam.push([...pointOf(M, px * Th.k, py * Th.k, pz * Th.k), k * Th.k]);
    if (Th.kind === 'lampPost') streaks.push({ x: Th.x, z: Th.z, nx: Math.sin(Th.yaw), nz: Math.cos(Th.yaw) });   // its light lies on the water, out from the quay
  });

  // ---- the building you go up inside, after everything else: where each of its storeys begins in the batch (in corners)
  const cuts = cut && { at: cut.at, buildings: cutUp(Bd, cut.buildings, cut.at), panes: cutUp(Pn, cut.panes, cut.at) };

  // ---- a stair, as town-stair.js lays it: each step's top, a riser before it, and its sides down into the ground
  function stair(Pv) {
    const F = stairOf(Pv, ground), top = onGround('stair', colors.cobble), dark = shadeOf(top, 0.78);
    const edge = (t, e, y) => { const p = F.point(t, e); return [p.x, y, p.z]; }, tread = () => G.mark(TAG.stair, F.ux, F.uz);
    // (one with a landing of its own stands out from what it climbs to: its sides are walls, of the terrace's own stone, and its end one more)
    const wall = Pv.landing ? onGround('plinth', colors.plinth) : dark, side = () => { if (Pv.landing) G.mark(TAG.plinth, F.ux, F.uz); };
    if (Pv.landing) {
      const t = F.length + F.landing, y = Pv.top - 0.02, foot = (e) => { const p = F.point(t, e); return ground(p.x, p.z) - 0.3; };
      side(); faceTo(G, edge(t, -1, foot(-1)), edge(t, 1, foot(1)), edge(t, 1, y), edge(t, -1, y), [F.ux, 0, F.uz], wall);
    }
    for (const { t0, t1, was, y } of F.steps) {
      tread();
      faceTo(G, edge(t0, -1, y[0]), edge(t0, 1, y[1]), edge(t1, 1, y[1]), edge(t1, -1, y[0]), [0, 1, 0], top);
      const up = y[0] + y[1] - was[0] - was[1];
      if (Math.abs(up) > 0.01) faceTo(G, edge(t0, -1, was[0]), edge(t0, 1, was[1]), edge(t0, 1, y[1]), edge(t0, -1, y[0]), up > 0 ? [-F.ux, 0, -F.uz] : [F.ux, 0, F.uz], dark);
      side();
      for (const [e, h] of [[-1, y[0]], [1, y[1]]]) {
        const p = F.point(t0, e), q = F.point(t1, e), ga = ground(p.x, p.z) - 0.3, gb = ground(q.x, q.z) - 0.3;
        if (ga < h || gb < h) faceTo(G, edge(t0, e, Math.min(ga, h)), edge(t1, e, Math.min(gb, h)), edge(t1, e, h), edge(t0, e, h), [F.px * e, 0, F.pz * e], wall);
      }
    }
  }

  // ---- what is paved, laid on the ground as it is drawn (a boardwalk on its piles, at the stilts' deck)
  const up = [0, 1, 0], LIFT = { quay: 0.12, main: 0.2, square: 0.24, lane: 0.14, path: 0.17, boardwalk: 0 };
  const tone = { quay: 'quay', main: 'cobble', square: 'cobble', lane: 'street', path: 'street' };
  for (const Pv of T.paving) {
    if (Pv.steps) { stair(Pv); continue; }
    const walk = Pv.kind === 'boardwalk', base = onGround(Pv.kind, walk ? PLANK : colors[tone[Pv.kind]]), across = Math.max(1, Math.ceil(Pv.w / (walk ? 0.9 : 2.4))), quay = Pv.kind === 'quay';
    if (walk) {
      // its piles: one each side every fourth point, from the sea bed up under the planks
      const post = onGround('pile', PILE);
      G.mark(TAG.pile);
      Pv.pts.forEach((p, n) => {
        if (n % 4 && n !== Pv.pts.length - 1) return;
        for (const e of [-0.5, 0.5]) { const x = p.x + p.px * e * (Pv.w - 0.3), z = p.z + p.pz * e * (Pv.w - 0.3), g = ground(x, z); emit(G, { x, y: 0, z, yaw: 0 }, [['box', 'post', 0.26, STILTS.deck - 0.25 - g + 0.6, 0.26, 0, g - 0.6, 0]], () => post); }
      });
    }
    let prev = null;
    Pv.pts.forEach((p, n) => {
      // one line of points across the ribbon
      const row = [];
      for (let j = 0; j <= across; j++) {
        const o = (j / across - 0.5) * Pv.w, x = p.x + p.px * o, z = p.z + p.pz * o, g = ground(x, z) + LIFT[Pv.kind];
        row.push([x, walk ? STILTS.deck - 0.1 : quay ? Math.max(QUAY.top, g) : Pv.kind === 'main' ? Math.max(QUAY.top + 0.08, g) : g, z]);
      }
      G.mark(TAG[Pv.kind], p.pz, -p.px);   // (along the ribbon)
      G.of(surfFor(base.made, 0, 1, 0, 2, 0), lie);
      if (prev) for (let j = 0; j < across; j++) {
        const v = walk ? 0.86 + 0.26 * hash2(j, 7, seed) : 0.94 + 0.12 * hash2(n, j, seed + Pv.kind.length), c = [base[0] * v, base[1] * v, base[2] * v];
        const a = prev[j], b = prev[j + 1], d = row[j + 1], e = row[j];
        // (which way round depends on the way the ribbon runs: face it up)
        const flip = (b[0] - a[0]) * (e[2] - a[2]) - (b[2] - a[2]) * (e[0] - a[0]) > 0;
        for (const v3 of flip ? [a, e, d, a, d, b] : [a, b, d, a, d, e]) G.put(...v3, ...up, c);
      }
      // the quay's wall: down into the water along its seaward edge, and across both its ends
      if (quay) {
        const wall = onGround('wall', colors.quayWall);
        G.mark(TAG.wall, p.pz, -p.px);
        G.of(surfFor(wall.made, 1, 0, 0), lie);
        const face = (A, Bq, nx, nz) => { const a = [A[0], QUAY.foot, A[2]], b = [Bq[0], QUAY.foot, Bq[2]], d = [Bq[0], Bq[1], Bq[2]], e = [A[0], A[1], A[2]]; for (const v3 of [a, b, d, a, d, e, a, d, b, a, e, d]) G.put(...v3, nx, 0, nz, wall); };
        if (prev) face(prev[across], row[across], p.px, p.pz);
        if (n === 0 || n === Pv.pts.length - 1) face(row[0], row[across], n ? -p.pz : p.pz, n ? p.px : -p.px);
      }
      prev = row;
    });
  }

  // ---- a frozen pond: the ice, level, and the snow swept off it banked round its edge
  if (T.pond) {
    const P = T.pond, y = pondLevel(P, ground), n = 24, ice = onGround('ice', ICE), bank = onGround('bank', BANK), rim = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, u = Math.cos(a), v = Math.sin(a), l = Math.hypot(u * P.rx, v * P.rz), out = (o) => lotPoint(P, u * P.rx * (1 + o / l), v * P.rz * (1 + o / l));
      const [ix, iz] = out(0), [lx, lz] = out(POND.edge), [bx, bz] = out(POND.bank);
      rim.push([[ix, y, iz], [lx, y + POND.lip, lz], [bx, ground(bx, bz) - 0.04, bz]]);
    }
    for (let i = 0; i < n; i++) {
      const p = rim[i], q = rim[(i + 1) % n];
      G.mark(TAG.ice, Math.sin(P.yaw), Math.cos(P.yaw));
      faceTo(G, [P.x, y, P.z], p[0], q[0], q[0], [0, 1, 0], ice);
      G.mark(TAG.bank, Math.sin(P.yaw), Math.cos(P.yaw));
      faceTo(G, p[0], p[1], q[1], q[0], [0, 1, 0], bank);
      faceTo(G, p[1], p[2], q[2], q[1], [0, 1, 0], bank);
    }
  }

  // ---- one set of a windmill's sails, round its hub, in the feature's colours: sea-town.js turns a copy for each mill
  let sails = null;
  if (mills.length) { const S = batch(); emit(S, { x: 0, y: 0, z: 0, yaw: 0 }, millSails(), paintFor((T.feature || T.lots.find((L) => K.templates[L.kind].mill)).seed)); sails = S.done(); }

  return {
    cuts, ground: G.done(), buildings: Bd.done(), blocks: Bl.done(), small: Sm.done(), panes: Pn.done(),
    lamps, smoke, steam, clock, mills, sails, streaks, berths: T.berths, centre: T.centre, low, tally, cottageLamp,
  };
}

/** Batches one after the other, as one. */
export function together(list) {
  const out = { triangles: list.reduce((n, A) => n + A.triangles, 0) };
  for (const key of ['position', 'normal', 'color', 'surf', 'turn']) {
    if (!list.every((A) => A[key])) continue;
    const all = new Float32Array(list.reduce((n, A) => n + A[key].length, 0));
    let at = 0;
    for (const A of list) { all.set(A[key], at); at += A[key].length; }
    out[key] = all;
  }
  return out;
}

/** Put the triangles of `A` into batch B a storey at a time (`at`: the height of each floor), and return where each storey begins in it, in corners. */
function cutUp(B, A, at) {
  const P = A.position, storey = [], from = [];
  for (let t = 0; t < A.triangles; t++) { const y = (P[t * 9 + 1] + P[t * 9 + 4] + P[t * 9 + 7]) / 3; storey.push(Math.max(0, at.findLastIndex((h) => y >= h))); }
  at.forEach((_, i) => {
    from.push(B.triangles * 3);
    storey.forEach((k, t) => {
      if (k === i) for (let n = t * 3; n < t * 3 + 3; n++) {
        if (A.surf) B.of(A.surf[n], A.turn[n]);
        B.put(P[n * 3], P[n * 3 + 1], P[n * 3 + 2], A.normal[n * 3], A.normal[n * 3 + 1], A.normal[n * 3 + 2], A.color.subarray(n * 3, n * 3 + 3), A.warm?.subarray(n * 3, n * 3 + 3), A.lit?.[n * 2], A.lit?.[n * 2 + 1]);
      }
    });
  });
  return from;
}

// four corners into a batch, turned to face `n` (in the island's own space, as they are)
function faceTo(B, a, b, d, e, n, col) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const order = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d];
  B.of(surfFor(col.made, n[0], n[1], n[2]));
  for (const v of order) B.put(v[0], v[1], v[2], n[0], n[1], n[2], col);
}

// a flat panel (four corners in a lot's own space) into a batch
function quadTo(B, M, corners, col, lit = null) {
  const c = Math.cos(M.yaw), s = Math.sin(M.yaw), mx = M.mirror ? -1 : 1;
  const P = ([lx, ly, lz]) => [M.x + lx * mx * c + lz * s, M.y + ly, M.z - lx * mx * s + lz * c];
  const [a, b, d, e] = corners.map(P), pts = mx > 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d], [p, q, r] = pts;
  const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
  B.of(surfFor(col.made, 0, 0, 1, 1), M.yaw);
  for (const v of pts) B.put(...v, nx / l, ny / l, nz / l, col, lit, 9, 9);
}
const pointOf = (M, lx, ly, lz) => { const [x, z] = lotPoint(M, (M.mirror ? -1 : 1) * lx, lz); return [x, M.y + ly, z]; };

/**
 * What a town costs to draw, by count, at each level of detail (near: under 450 m;
 * mid: to 1,000 m; far: beyond): { near, mid, far: { calls, triangles } }, with every
 * batch sea-town.js draws and its ink outline counted. After dark; by day the lamps'
 * glow and the streaks on the water aren't drawn at all.
 */
export function townCost(M, { low = M.low } = {}) {
  const boats = M.berths.length * BOAT_TRIANGLES, puffs = (M.smoke.length + M.steam.length) * PUFFS * PUFF_TRIANGLES, hands = M.clock.length * 2 * HAND_TRIANGLES;
  const streaks = low ? 0 : M.streaks.length * 4, sails = M.mills.length * (M.sails?.triangles || 0), turning = sails ? 1 : 0;
  const always = { calls: 3, triangles: M.ground.triangles + M.panes.triangles + M.lamps.filter((l) => !l.dim).length };   // the ground, the panes, the lamps' glow
  const mid = { calls: always.calls + 2 + turning, triangles: always.triangles + M.buildings.triangles + puffs + sails };  // + the buildings, their smoke, the mills' sails
  const near = {
    calls: mid.calls + (low ? 4 : 6) + (M.clock.length ? 1 : 0) + turning,        // + the buildings' ink, the small things (and their ink, not on Low), the boats and theirs, the clock's hands where it has one (and the streaks, not on Low), the sails' ink
    triangles: mid.triangles + M.buildings.triangles + M.small.triangles * (low ? 1 : 2) + boats * 2 + hands + streaks + sails,
  };
  const far = { calls: always.calls + 2, triangles: always.triangles + M.blocks.triangles + 2 };         // + the plain blocks, the glow over the town
  return { near, mid, far };
}
