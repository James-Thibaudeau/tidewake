// What the eastern kit's buildings are put together from (town-east.js, and the house on the
// hill and the great gate in town-east-hill.js): its three looks (`LOOKS`), its roofs, hipped
// below and gabled above with their corners turned up, its framed walls, paper screens, doors,
// curtains and hung lanterns, and what leans. Each gives parts in town-styles.js's notation,
// worked out face by face where the notation has no part for it. Pure data, no three.js.
import { DARKWOOD } from './town-bits.js';

export const V = (x, y, z) => [x, y, z];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const up = (p, h) => V(p[0], p[1] + h, p[2]);

// ------------------------------------------------------------------ roofs

/**
 * How each palette roofs its houses, and what its walls are made of:
 *   over, turn, flare   how far the eaves stand out, and how much their corners turn up and out
 *   thick               how deep the edge of the roof is
 *   share               how much of the depth the gable on top spans (the rest is the hipped skirt)
 *   low, high, plain    the slope of the skirt, of the gable over it, and of a storehouse's plain gable
 *   ribs                { slot, every, w } lines down the slopes: rows of tiles, or the mortar between them
 *   snow, guard         snow lying on it (its skirt and its ridge: the gable is too steep to hold any); a lion-dog on the ridge
 *   storey              how high an upstairs is (steep roofs take the room of one)
 */
export const LOOKS = {
  vermilion: { over: 0.8, turn: 0.42, flare: 0.16, thick: 0.16, share: 0.56, low: 0.5, high: 0.8, plain: 0.62, ribs: { slot: 'rib', every: 0.8, w: 0.12 }, storey: 1.9 },
  snow: { over: 0.65, turn: 0, flare: 0, thick: 0.46, share: 0.62, low: 0.95, high: 1.05, plain: 0.95, ribs: null, snow: true, storey: 1.15 },
  redTile: { over: 0.8, turn: 0.26, flare: 0.1, thick: 0.18, share: 0.5, low: 0.46, high: 0.62, plain: 0.5, ribs: { slot: 'ridge', every: 0.98, w: 0.21 }, guard: true, storey: 1.9 },
};

/**
 * A roof's own space: u along the ridge, v across it, h up from (x, y, z); `face` takes
 * its corners counter-clockwise from outside, and `box` stands on (u, h, v).
 */
export function roofSpace(x, y, z, ridge) {
  const at = ridge === 'x' ? (u, h, v) => V(x + u, y + h, z + v) : (u, h, v) => V(x - v, y + h, z + u);
  return {
    at,
    face: (slot, ...pts) => ['face', slot, ...pts.map((p) => at(...p))],
    box: (slot, lu, h, lv, u, y0, v) => ['box', slot, ridge === 'x' ? lu : lv, h, ridge === 'x' ? lv : lu, ...at(u, y0, v)],
  };
}

/** The hipped part: from eaves hu × hv either side of the middle, up `rise` to tu × tv. `block`: as plain slopes, for far off. */
export function skirt(L, S, hu, hv, tu, tv, rise, { turn = L.turn, flare = L.flare, block = false } = {}) {
  const out = [], th = L.thick, sharp = tu < 0.01 && tv < 0.01;
  // each side in turn, `a` along it to the right as you look at it and `o` out from the middle
  for (const [hl, ho, tl, to, P] of [
    [hu, hv, tu, tv, (a, h, o) => V(a, h, o)], [hv, hu, tv, tu, (a, h, o) => V(o, h, -a)],
    [hu, hv, tu, tv, (a, h, o) => V(-a, h, -o)], [hv, hu, tv, tu, (a, h, o) => V(-o, h, a)],
  ]) {
    const T0 = P(-tl, rise, to), T1 = P(tl, rise, to), e = Math.min(hl * 0.5, 1.5);
    const slope = (slot, ...pts) => out.push(S.face(slot, ...pts));
    if (block) { if (sharp) slope('roof', P(-hl, 0, ho), P(hl, 0, ho), T0); else slope('roof', P(-hl, 0, ho), P(hl, 0, ho), T1, T0); continue; }
    // the eave: straight along the middle, its last stretch rising to the corner (straight all along where nothing turns up)
    const eave = turn ? [P(-hl - flare, turn, ho + flare), P(-hl + e, 0, ho), P(hl - e, 0, ho), P(hl + flare, turn, ho + flare)] : [P(-hl, 0, ho), P(hl, 0, ho)], n = eave.length - 1;
    if (turn) { slope('roof', eave[0], eave[1], T0); slope('roof', eave[2], eave[3], T1); }
    if (sharp) slope('roof', eave[turn ? 1 : 0], eave[turn ? 2 : 1], T0); else slope('roof', eave[turn ? 1 : 0], eave[turn ? 2 : 1], T1, T0);
    for (let i = 0; i < n; i++) {
      const p = eave[i], q = eave[i + 1];
      slope('eave', up(p, -th), up(q, -th), q, p);                    // the roof's edge
      slope('eave', V(0, -th * 0.5, 0), up(q, -th), up(p, -th));      // … and under it
    }
    if (L.snow) slope('snow', up(mix(eave[0], T0, 0.22), 0.07), up(mix(eave[1], T1, 0.22), 0.07), up(T1, 0.07), up(T0, 0.07));
    // the ridge down this side's left hand corner
    if (L.ribs) {
      const c = eave[0], l = Math.hypot(T0[0] - c[0], T0[2] - c[2]) || 1, s = [-(T0[2] - c[2]) / l * 0.13, (T0[0] - c[0]) / l * 0.13], side = (p, k) => V(p[0] + s[0] * k, p[1] + 0.09, p[2] + s[1] * k);
      slope('ridge', side(c, 1), side(T0, 1), side(T0, -1), side(c, -1));
    }
  }
  return out;
}

/** Rows of tiles down both long slopes, from (v0, h0) up to (v1, h1), within `half` of the middle. */
export function ribs(L, S, half, v0, h0, v1, h1) {
  if (!L.ribs) return [];
  const { slot, every, w } = L.ribs, n = Math.max(1, Math.floor((half * 2 - 0.3) / every)), out = [], y0 = h0 + 0.045, y1 = h1 + 0.045;
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * every, a = u - w / 2, b = u + w / 2;
    out.push(S.face(slot, V(a, y0, v0), V(b, y0, v0), V(b, y1, v1), V(a, y1, v1)), S.face(slot, V(b, y0, -v0), V(a, y0, -v0), V(a, y1, -v1), V(b, y1, -v1)));
  }
  return out;
}

// a clay lion-dog sitting on a ridge and looking along it: its outline from the side ([along, up]), cut out as thick as a loaf, and its tail
const DOG = { rump: [-0.4, 0], paw: [0.42, 0], chest: [0.2, 0.5], chin: [0.56, 0.56], nose: [0.6, 0.82], brow: [0.28, 1.14], nape: [-0.1, 0.74], back: [-0.4, 0.3] };
export function lionDog(S, u, h) {
  const P = (k, v) => V(u + DOG[k][0], h + DOG[k][1], v), T = 0.22, round = Object.keys(DOG), out = [];
  for (const cut of [['rump', 'paw', 'chest', 'back'], ['back', 'chest', 'nape'], ['chest', 'chin', 'brow', 'nape'], ['chin', 'nose', 'brow']]) out.push(S.face('clay', ...cut.map((k) => P(k, T))), S.face('clay', ...cut.map((k) => P(k, -T)).reverse()));
  for (let i = 1; i < round.length; i++) { const a = round[i], b = round[(i + 1) % round.length]; out.push(S.face('clay', P(a, T), P(a, -T), P(b, -T), P(b, T))); }
  const [x, y, z] = S.at(u - 0.5, h + 0.02, 0);
  return [...out, ['hip', 'clay', 0.3, 0.68, 0.3, x, y, z]];
}

/** What lies along the top of a roof (`slope` either side): a tiled ridge with raised ends, or a saddle of straw under short poles. */
function ridgeOn(L, S, half, h, slope, guard) {
  const out = [];
  if (L.snow) {
    // (the saddle has snow on it, down either side as far as `v`)
    const v = 0.85, y0 = h - v * slope + 0.1, y1 = h + 0.2, l = half + 0.06;
    out.push(S.face('ridge', V(-l, y0, v), V(l, y0, v), V(l, y1, 0), V(-l, y1, 0)), S.face('ridge', V(l, y0, -v), V(-l, y0, -v), V(-l, y1, 0), V(l, y1, 0)));
    out.push(S.face('ridge', V(l, y0, v), V(l, y0, -v), V(l, y1, 0)), S.face('ridge', V(-l, y0, -v), V(-l, y0, v), V(-l, y1, 0)));
    for (const u of half > 2.6 ? [-0.7, 0, 0.7] : [-0.6, 0.6]) out.push(S.box('timber', 0.18, 0.18, 1.1, u * half, h + 0.06, 0));
    return out;
  }
  out.push(S.box('ridge', half * 2, 0.26, 0.3, 0, h - 0.06, 0));
  for (const e of [-1, 1]) out.push(S.box('ridge', 0.2, 0.56, 0.46, e * (half - 0.02), h - 0.12, 0));
  if (L.guard && guard) out.push(...lionDog(S, -half * 0.4, h + 0.16));
  return out;
}

/** Both ends of a gable (`half` × `v`, from h0 up to h1): the wall right up to the slopes, and where the slopes stand `o` out past it their undersides, and the ledge below. */
function gableEnds(S, half, v, h0, h1, o, slot) {
  return [1, -1].flatMap((e) => {
    const P = (u, h, s) => V(u * e, h, s * v * e), wall = half - o + 0.01, lo = h0 - 0.02, hi = h1 - 0.03;
    return [S.face(slot, P(wall, lo, 1), P(wall, lo, -1), P(wall, hi, 0)), S.face('eave', P(half, lo, 1), P(wall, lo, 1), P(wall, hi, 0), P(half, hi, 0)), S.face('eave', P(half, lo, -1), P(half, hi, 0), P(wall, hi, 0), P(wall, lo, -1)), S.face('roof', P(wall, h0 + 0.03, 1), P(half, h0 + 0.03, 1), P(half, h0 + 0.03, -1), P(wall, h0 + 0.03, -1))];
  });
}

/**
 * A roof over walls w × d whose top is at y: hipped below, a gable over it (`plain`: a
 * gable only). Returns { parts, block, top }: as drawn, as plain slopes for far off, and
 * how high it comes.
 */
export function roof(L, { w, d, y, x = 0, z = 0, ridge = 'x', plain = false, over = L.over, turn = L.turn, guard = true, gable = 'gable' }) {
  const [long, deep] = ridge === 'x' ? [w, d] : [d, w], hu = long / 2 + over, hv = deep / 2 + over;
  const drop = over * (plain ? L.plain : L.low) * 0.75, S = roofSpace(x, y - drop, z, ridge), at = S.at(0, 0, 0);
  const pitched = (half, tv, h0, h1, set) => ['gable', 'roof', ...(ridge === 'x' ? [half * 2, h1 - h0, tv * 2] : [tv * 2, h1 - h0, half * 2]), at[0], at[1] + h0, at[2], ridge, gable, set];
  if (plain) {
    const h = hv * L.plain, half = long / 2 + over * 0.6, th = L.thick;
    const parts = [pitched(half, hv, 0, h, over * 0.6), ...gableEnds(S, half, hv, 0, h, over * 0.6, gable), ...ribs(L, S, half, hv, 0, 0, h), ...ridgeOn(L, S, half, h, L.plain, guard)];
    for (const s of [1, -1]) parts.push(S.face('eave', V(-half * s, -th, hv * s), V(half * s, -th, hv * s), V(half * s, 0, hv * s), V(-half * s, 0, hv * s)), S.face('eave', V(half * s, -th, hv * s), V(-half * s, -th, hv * s), V(-half * s, 0, 0), V(half * s, 0, 0)));
    return { parts, block: [pitched(half, hv, 0, h, over * 0.6)], top: y - drop + h + 0.4 };
  }
  const tv = hv * L.share, tu = hu - (hv - tv) * 0.92, r1 = (hv - tv) * L.low, half = tu + 0.42, gv = tv + 0.12, r2 = r1 - 0.05 + gv * L.high;
  return {
    parts: [
      ...skirt(L, S, hu, hv, tu, tv, r1, { turn }), ...gableEnds(S, half, gv, r1 - 0.05, r2, 0.42, gable), ...ribs(L, S, tu, hv, 0, tv, r1),
      pitched(half, gv, r1 - 0.05, r2, 0.42), ...ribs(L, S, half, gv, r1 - 0.05, 0, r2), ...ridgeOn(L, S, half, r2, L.high, guard),
    ],
    block: [...skirt(L, S, hu, hv, tu, tv, r1, { block: true }), pitched(half, gv, r1 - 0.05, r2, 0.42)],
    top: y - drop + r2 + (L.guard && guard ? 1.0 : 0.4),
  };
}

/** The roof between two storeys: out over the walls below (w × d, their top at y), up to the walls above (w1 × d1). */
export function between(L, w, d, y, w1, d1, x = 0, z = 0) {
  const over = L.over * 0.85, hu = w / 2 + over, hv = d / 2 + over, slope = L.low * 0.8, S = roofSpace(x, y - over * slope * 0.7, z, 'x'), rise = (hv - d1 / 2) * slope;
  return { parts: [...skirt(L, S, hu, hv, w1 / 2, d1 / 2, rise, { turn: L.turn * 0.75 }), ...ribs(L, S, w1 / 2, hv, 0, d1 / 2, rise)], block: skirt(L, S, hu, hv, w1 / 2, d1 / 2, rise, { block: true }), top: y - over * slope * 0.7 + rise };
}

/** A lean-to over a shop front: `w` wide, from the wall at (y, z) down and `out` over the street. */
export function leanTo(L, w, y, z, out, x = 0) {
  const S = roofSpace(x, y, z, 'x'), a = w / 2, h = -out * (L.snow ? 0.6 : 0.42), th = L.thick * 0.8;
  const parts = [
    S.face('roof', V(-a, h, out), V(a, h, out), V(a, 0, 0), V(-a, 0, 0)), S.face('eave', V(-a, h - th, out), V(a, h - th, out), V(a, h, out), V(-a, h, out)),
    S.face('eave', V(a, h - th, out), V(-a, h - th, out), V(-a, -th, 0), V(a, -th, 0)),
    S.face('eave', V(a, h - th, out), V(a, -th, 0), V(a, 0, 0), V(a, h, out)), S.face('eave', V(-a, -th, 0), V(-a, h - th, out), V(-a, h, out), V(-a, 0, 0)),
  ];
  if (L.snow) parts.push(S.face('snow', V(-a, h * 0.8 + 0.06, out * 0.8), V(a, h * 0.8 + 0.06, out * 0.8), V(a, 0.06, 0), V(-a, 0.06, 0)));
  if (L.ribs) { const { slot, every, w: rw } = L.ribs, n = Math.floor((w - 0.3) / every); for (let i = 0; i <= n; i++) { const u = (i - n / 2) * every; parts.push(S.face(slot, V(u - rw / 2, h + 0.04, out), V(u + rw / 2, h + 0.04, out), V(u + rw / 2, 0.04, 0), V(u - rw / 2, 0.04, 0))); } }
  return parts;
}

// ------------------------------------------------------------------ walls and what is on them

export const STEP = 0.3;   // the stone step every house stands on
export const step = (w, d, h = STEP, z = 0) => ['box', 'stone', w + 0.7, h, d + 0.7, 0, 0, z];

/** Walls w × h × d from y, in a dark timber frame: posts at the corners (and at `posts` along the front) and a beam round the top. */
export function walls(slot, w, h, d, y, { x = 0, z = 0, posts = [], frame = 'timber' } = {}) {
  const f = z + d / 2 + 0.012, s = w / 2 + 0.012, out = [['box', slot, w, h, d, x, y, z], ['quad', frame, w, 0.18, 'f', x, y + h - 0.2, f]];
  for (const p of [-w / 2 + 0.1, w / 2 - 0.1, ...posts]) out.push(['quad', frame, 0.2, h, 'f', x + p, y, f]);
  for (const [face, sx] of [['l', x - s], ['r', x + s]]) out.push(['quad', frame, 0.2, h, face, sx, y, z + d / 2 - 0.1], ['quad', frame, 0.2, h, face, sx, y, z - d / 2 + 0.1], ['quad', frame, d, 0.16, face, sx, y + h * 0.46, z]);
  return out;
}

// a paper screen (its lattice is drawn over it: town-shapes.js) in a dark frame; and one lit before anything else
export const screen = (face, along, y, w, h, off, when) => [face, along, y, w, h, off, 'paper', ...(when ? [when] : [])];
export const framed = (along, y, w, h, off) => ['quad', 'timber', w + 0.2, h + 0.2, 'f', along, y - 0.1, off + 0.015];
// a sliding door of dark boards, and a short split curtain over it, plain
export const door = (x, y, w, h, off) => [['quad', 'timber', w + 0.24, h + 0.12, 'f', x, y, off + 0.018], ['quad', 'door', w, h, 'f', x, y, off + 0.026]];
export const curtain = (x, y, w, h, off) => [-1, 1].map((e) => ['quad', 'cloth', w / 2 - 0.04, h, 'f', x + e * w / 4, y - h, off + 0.07]);
// a paper lantern hung under an eave, seen from all round (the last entry), in black hoops
export const hung = (x, y, z, slot = 'paper') => [['box', DARKWOOD, 0.24, 0.07, 0.24, x, y + 0.5, z], ['box', slot, 0.36, 0.48, 0.36, x, y + 0.02, z, true], ['box', DARKWOOD, 0.24, 0.07, 0.24, x, y - 0.05, z]];
export const high = (n) => Math.ceil(n * 10) / 10;

// ------------------------------------------------------------------ what leans

/** A limb from p to q, four-sided, r0 thick at its foot and r1 at its head: what leans. */
export function limb(slot, p, q, r0, r1) {
  const ring = (c, r) => [V(c[0] - r, c[1], c[2] + r), V(c[0] + r, c[1], c[2] + r), V(c[0] + r, c[1], c[2] - r), V(c[0] - r, c[1], c[2] - r)], a = ring(p, r0), b = ring(q, r1);
  return [0, 1, 2, 3].map((i) => ['face', slot, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]);
}
