// The eastern kit (docs/feature-plan.md, "The eastern ports"): the three ports of the
// far sea. Dark timber frames, white plaster or dark board walls, a stone step under
// each house, and deep roofs, hipped below and gabled above, whose eaves turn up at the
// corners. Its windows are paper screens (a pane's `how: 'paper'`), paper lanterns hang
// under its eaves and stone ones stand up the way. There is no writing anywhere: no
// signs, nothing on a lantern or a curtain. Shape and colour carry it.
//
// One set of buildings, told three ways by its roofs and walls (`LOOKS`), one a palette:
//   vermilion   Sable's harbour: white plaster, blue-grey tile, red lacquer
//   snow        the northern village: steep thick thatch with snow on it, dark cedar
//   redTile     the southern village: red roofs bedded in white mortar, coral stone, a
//               clay lion-dog on the ridge
// A palette whose look isn't the kit's own has its templates in `templatesFor`
// (town-styles.js's `specOf` picks them). Pure data in town-styles.js's notation, no
// three.js; what the notation has no part for (a roof's turned-up corners, a leaning
// trunk) is worked out here, face by face.
import { DARKWOOD, BRASS, THINGS } from './town-bits.js';

const V = (x, y, z) => [x, y, z];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const up = (p, h) => V(p[0], p[1] + h, p[2]);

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
const LOOKS = {
  vermilion: { over: 0.8, turn: 0.42, flare: 0.16, thick: 0.16, share: 0.56, low: 0.5, high: 0.8, plain: 0.62, ribs: { slot: 'rib', every: 0.8, w: 0.12 }, storey: 1.9 },
  snow: { over: 0.65, turn: 0, flare: 0, thick: 0.46, share: 0.62, low: 0.95, high: 1.05, plain: 0.95, ribs: null, snow: true, storey: 1.15 },
  redTile: { over: 0.8, turn: 0.26, flare: 0.1, thick: 0.18, share: 0.5, low: 0.46, high: 0.62, plain: 0.5, ribs: { slot: 'ridge', every: 0.98, w: 0.21 }, guard: true, storey: 1.9 },
};

/**
 * A roof's own space: u along the ridge, v across it, h up from (x, y, z); `face` takes
 * its corners counter-clockwise from outside, and `box` stands on (u, h, v).
 */
function roofSpace(x, y, z, ridge) {
  const at = ridge === 'x' ? (u, h, v) => V(x + u, y + h, z + v) : (u, h, v) => V(x - v, y + h, z + u);
  return {
    at,
    face: (slot, ...pts) => ['face', slot, ...pts.map((p) => at(...p))],
    box: (slot, lu, h, lv, u, y0, v) => ['box', slot, ridge === 'x' ? lu : lv, h, ridge === 'x' ? lv : lu, ...at(u, y0, v)],
  };
}

/** The hipped part: from eaves hu × hv either side of the middle, up `rise` to tu × tv. `block`: as plain slopes, for far off. */
function skirt(L, S, hu, hv, tu, tv, rise, { turn = L.turn, flare = L.flare, block = false } = {}) {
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
function ribs(L, S, half, v0, h0, v1, h1) {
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
function lionDog(S, u, h) {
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
function roof(L, { w, d, y, x = 0, z = 0, ridge = 'x', plain = false, over = L.over, turn = L.turn, guard = true, gable = 'gable' }) {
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
function between(L, w, d, y, w1, d1, x = 0, z = 0) {
  const over = L.over * 0.85, hu = w / 2 + over, hv = d / 2 + over, slope = L.low * 0.8, S = roofSpace(x, y - over * slope * 0.7, z, 'x'), rise = (hv - d1 / 2) * slope;
  return { parts: [...skirt(L, S, hu, hv, w1 / 2, d1 / 2, rise, { turn: L.turn * 0.75 }), ...ribs(L, S, w1 / 2, hv, 0, d1 / 2, rise)], block: skirt(L, S, hu, hv, w1 / 2, d1 / 2, rise, { block: true }), top: y - over * slope * 0.7 + rise };
}

/** A lean-to over a shop front: `w` wide, from the wall at (y, z) down and `out` over the street. */
function leanTo(L, w, y, z, out, x = 0) {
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

const STEP = 0.3;   // the stone step every house stands on
const step = (w, d, h = STEP, z = 0) => ['box', 'stone', w + 0.7, h, d + 0.7, 0, 0, z];

/** Walls w × h × d from y, in a dark timber frame: posts at the corners (and at `posts` along the front) and a beam round the top. */
function walls(slot, w, h, d, y, { x = 0, z = 0, posts = [], frame = 'timber' } = {}) {
  const f = z + d / 2 + 0.012, s = w / 2 + 0.012, out = [['box', slot, w, h, d, x, y, z], ['quad', frame, w, 0.18, 'f', x, y + h - 0.2, f]];
  for (const p of [-w / 2 + 0.1, w / 2 - 0.1, ...posts]) out.push(['quad', frame, 0.2, h, 'f', x + p, y, f]);
  for (const [face, sx] of [['l', x - s], ['r', x + s]]) out.push(['quad', frame, 0.2, h, face, sx, y, z + d / 2 - 0.1], ['quad', frame, 0.2, h, face, sx, y, z - d / 2 + 0.1], ['quad', frame, d, 0.16, face, sx, y + h * 0.46, z]);
  return out;
}

// a paper screen (its lattice is drawn over it: town-shapes.js) in a dark frame; and one lit before anything else
const screen = (face, along, y, w, h, off, when) => [face, along, y, w, h, off, 'paper', ...(when ? [when] : [])];
const framed = (along, y, w, h, off) => ['quad', 'timber', w + 0.2, h + 0.2, 'f', along, y - 0.1, off + 0.015];
// a sliding door of dark boards, and a short split curtain over it, plain
const door = (x, y, w, h, off) => [['quad', 'timber', w + 0.24, h + 0.12, 'f', x, y, off + 0.018], ['quad', 'door', w, h, 'f', x, y, off + 0.026]];
const curtain = (x, y, w, h, off) => [-1, 1].map((e) => ['quad', 'cloth', w / 2 - 0.04, h, 'f', x + e * w / 4, y - h, off + 0.07]);
// a paper lantern hung under an eave, seen from all round (the last entry), in black hoops
const hung = (x, y, z, slot = 'paper') => [['box', DARKWOOD, 0.24, 0.07, 0.24, x, y + 0.5, z], ['box', slot, 0.36, 0.48, 0.36, x, y + 0.02, z, true], ['box', DARKWOOD, 0.24, 0.07, 0.24, x, y - 0.05, z]];
const high = (n) => Math.ceil(n * 10) / 10;

/** The kit's buildings in one look. */
function buildings(L) {
  const up1 = L.storey;

  // one storey under a deep roof, wide screens along a veranda
  const cR = roof(L, { w: 4.4, d: 4.0, y: 2.75 });
  const cottage = {
    size: [5.1, 5.0, high(cR.top)],
    parts: [
      step(4.4, 4.0), ...walls('wall', 4.4, 2.45, 4.0, STEP, { posts: [0.75] }), ...cR.parts,
      ['box', 'board', 4.4, 0.14, 0.7, 0, STEP + 0.08, 2.3], framed(-0.75, 0.6, 2.4, 1.5, 2.0), ...door(1.5, STEP, 0.95, 1.8, 2.0),
      ...hung(0.75, 1.75, 2.35),
    ],
    panes: [screen('f', -0.75, 0.6, 2.4, 1.5, 2.0), screen('l', 0, 1.0, 1.3, 1.0, 2.2), screen('r', -0.4, 1.0, 1.3, 1.0, 2.2), screen('b', 0.6, 1.0, 1.3, 1.0, 2.0)],
    block: [['box', 'wall', 4.4, 2.75, 4.0, 0, 0, 0], ...cR.block],
    smoke: [[0.9, cR.top - 0.5, 0]], door: 1.5,
  };

  // two storeys, the upper one set back over a roof of its own
  const hB = between(L, 4.7, 4.8, 2.95, 3.9, 3.9), hTop = hB.top + up1, hR = roof(L, { w: 3.9, d: 3.9, y: hTop, over: L.over * 0.9 });
  const house = {
    size: [5.4, 5.6, high(hR.top)],
    parts: [
      step(4.7, 4.8), ...walls('wall', 4.7, 2.65, 4.8, STEP, { posts: [-0.45] }), ...hB.parts,
      ...walls('wall', 3.9, up1 + 0.35, 3.9, hB.top - 0.35), ...hR.parts,
      framed(0.95, 0.65, 2.2, 1.5, 2.4), ...door(-1.35, STEP, 1.05, 1.85, 2.4), ...curtain(-1.35, 2.15, 1.05, 0.5, 2.4),
      framed(0, hB.top + 0.3, 2.7, up1 - 0.65, 1.95),
      ...hung(-0.4, 1.8, 2.8),
    ],
    panes: [
      screen('f', 0.95, 0.65, 2.2, 1.5, 2.4), screen('f', 0, hB.top + 0.3, 2.7, up1 - 0.65, 1.95),
      screen('l', 0.3, 1.0, 1.4, 1.0, 2.35), screen('r', -0.3, 1.0, 1.4, 1.0, 2.35), screen('l', 0, hB.top + 0.35, 1.5, up1 - 0.75, 1.95), screen('r', 0, hB.top + 0.35, 1.5, up1 - 0.75, 1.95), screen('b', 0, hB.top + 0.35, 1.8, up1 - 0.75, 1.95),
    ],
    block: [['box', 'wall', 4.7, 2.95, 4.8, 0, 0, 0], ...hB.block, ['box', 'wall', 3.9, hTop - 2.6, 3.9, 0, 2.6, 0], ...hR.block],
    smoke: [[-0.8, hR.top - 0.5, 0]], door: -1.35,
  };

  // a merchant's house, its gable to the street: a lattice bay upstairs over a lean-to
  const tTop = 3.05 + up1, tR = roof(L, { w: 4.0, d: 5.2, y: tTop, ridge: 'z', over: L.over * 0.85 });
  const tall = {
    size: [4.9, 6.2, high(tR.top)],
    parts: [
      step(4.0, 5.2), ...walls('wall', 4.0, tTop - STEP, 5.2, STEP), ...tR.parts,
      ...leanTo(L, 4.5, 3.1, 2.6, 1.0),
      framed(0.75, 0.55, 1.9, 1.5, 2.6), ...door(-1.2, STEP, 1.0, 1.85, 2.6), ...curtain(-1.2, 2.2, 1.0, 0.55, 2.6),
      ['box', 'timber', 3.0, up1 - 0.45, 0.3, 0, 3.3, 2.75],
      ...hung(-0.35, 1.75, 3.1, 'paper2'),
    ],
    panes: [
      screen('f', 0.75, 0.55, 1.9, 1.5, 2.6), screen('f', 0, 3.38, 2.8, up1 - 0.62, 2.9),
      screen('l', 0.6, 1.0, 1.4, 1.0, 2.0), screen('r', -0.9, 1.0, 1.4, 1.0, 2.0), screen('l', -0.8, 3.35, 1.4, up1 - 0.75, 2.0), screen('r', 0.6, 3.35, 1.4, up1 - 0.75, 2.0), screen('b', 0, 3.35, 1.8, up1 - 0.75, 2.6),
    ],
    block: [['box', 'wall', 4.0, tTop, 5.2, 0, 0, 0], ...tR.block],
    smoke: [[0, tR.top - 0.6, -1.0]], door: -1.2,
  };

  // three shops under one long roof, a lean-to along the front of all three
  const rTop = 2.85 + up1 * 0.72, rR = roof(L, { w: 12.6, d: 4.6, y: rTop, over: L.over * 0.85 });
  const shop = (x, slot, paper) => ({
    parts: [
      ...walls(slot, 4.2, rTop - STEP, 4.6, STEP, { x }).slice(0, 4), framed(x + 0.8, 0.55, 2.1, 1.45, 2.3),
      ...door(x - 1.25, STEP, 1.05, 1.8, 2.3), ...curtain(x - 1.25, 2.1, 1.05, 0.5, 2.3), ...hung(x - 0.4, 1.65, 2.85, paper),
    ],
    panes: [screen('f', x + 0.8, 0.55, 2.1, 1.45, 2.3), screen('f', x, 2.98, 3.0, up1 * 0.72 - 0.45, 2.3), screen('b', x, 1.0, 1.7, 1.0, 2.3)],
    block: [['box', slot, 4.2, rTop, 4.6, x, 0, 0]],
  });
  const SHOPS = [shop(-4.2, 'wall', 'paper'), shop(0, 'wall2', 'paper2'), shop(4.2, 'wall3', 'paper')];
  const row = {
    size: [13.4, 5.6, high(rR.top)],
    parts: [step(12.6, 4.6), ...SHOPS.flatMap((s) => s.parts), ...leanTo(L, 12.9, 2.85, 2.3, 1.0), ...rR.parts],
    panes: [...SHOPS.flatMap((s) => s.panes), screen('l', 0, 1.0, 1.4, 1.0, 6.3), screen('r', 0, 1.0, 1.4, 1.0, 6.3)],
    block: [...SHOPS.flatMap((s) => s.block), ...rR.block],
    smoke: [[-3.0, rR.top - 0.5, 0], [3.0, rR.top - 0.5, 0]], door: -1.25,
  };

  // a storehouse: thick pale walls over a dark footing, a plain gable to the sea, its great doors under a little roof
  const wR = roof(L, { w: 6.0, d: 6.4, y: 4.1, ridge: 'z', plain: true, over: 0.7, guard: false, gable: 'store' });
  const warehouse = {
    size: [6.8, 7.2, high(wR.top)],
    parts: [
      step(6.0, 6.4), ['box', 'store', 6.0, 3.8, 6.4, 0, STEP, 0], ['box', 'footing', 6.16, 1.3, 6.56, 0, STEP, 0], ...wR.parts,
      ['quad', 'timber', 2.7, 2.65, 'f', 0, STEP, 3.3], ['quad', 'door', 1.15, 2.4, 'f', -0.6, STEP, 3.31], ['quad', 'door', 1.15, 2.4, 'f', 0.6, STEP, 3.31],
      ...leanTo(L, 3.4, 3.5, 3.2, 0.9), ['quad', 'timber', 1.1, 1.1, 'f', 0, 4.1, 3.215],
      ...hung(1.9, 2.0, 3.55),
    ],
    panes: [screen('f', 0, 4.2, 0.9, 0.9, 3.2), screen('l', 0.9, 2.5, 0.9, 0.9, 3.0), screen('r', -0.9, 2.5, 0.9, 0.9, 3.0), screen('b', 0, 2.5, 0.9, 0.9, 3.2)],
    block: [['box', 'store', 6.0, 4.1, 6.4, 0, 0, 0], ...wR.block],
    smoke: [], door: 0,
  };

  // the inn: wide screens lit before anything else, lacquered posts, a row of lanterns under its eaves, rooms above
  const iB = between(L, 8.0, 5.2, 3.15, 6.2, 4.1), iTop = iB.top + up1, iR = roof(L, { w: 6.2, d: 4.1, y: iTop });
  const tavern = {
    size: [8.9, 6.3, high(iR.top)],
    parts: [
      step(8.0, 5.2), ...walls('wall', 8.0, 2.85, 5.2, STEP), ...iB.parts, ...walls('wall', 6.2, up1 + 0.35, 4.1, iB.top - 0.35), ...iR.parts,
      ['box', 'board', 8.0, 0.14, 0.6, 0, STEP + 0.06, 2.85], ...[-3.85, -1.0, 1.0, 3.85].map((x) => ['box', 'lacquer', 0.22, 2.5, 0.22, x, STEP, 2.98]),
      framed(-2.4, 0.6, 2.5, 1.65, 2.6), framed(2.4, 0.6, 2.5, 1.65, 2.6), ...door(0, STEP, 1.5, 2.0, 2.6), ...curtain(0, 2.35, 1.5, 0.65, 2.6),
      framed(-1.55, iB.top + 0.3, 2.4, up1 - 0.6, 2.05), framed(1.55, iB.top + 0.3, 2.4, up1 - 0.6, 2.05),
      ...[-3.0, -1.8, 1.8, 3.0].flatMap((x) => hung(x, 2.1, 3.15, 'paper2')),
    ],
    panes: [
      screen('f', -2.4, 0.6, 2.5, 1.65, 2.6, 'early'), screen('f', 2.4, 0.6, 2.5, 1.65, 2.6, 'early'), screen('f', -1.55, iB.top + 0.3, 2.4, up1 - 0.6, 2.05), screen('f', 1.55, iB.top + 0.3, 2.4, up1 - 0.6, 2.05),
      screen('l', 0, 0.9, 1.9, 1.2, 4.0, 'early'), screen('r', 0, 0.9, 1.9, 1.2, 4.0), screen('l', 0, iB.top + 0.35, 1.6, up1 - 0.75, 3.1), screen('r', 0, iB.top + 0.35, 1.6, up1 - 0.75, 3.1), screen('b', 0, iB.top + 0.35, 2.4, up1 - 0.75, 2.05),
    ],
    block: [['box', 'wall', 8.0, 3.15, 5.2, 0, 0, 0], ...iB.block, ['box', 'wall', 6.2, iTop - 2.8, 4.1, 0, 2.8, 0], ...iR.block],
    smoke: [[-2.2, iR.top - 0.5, 0], [2.2, iR.top - 0.5, 0]], door: 0,
  };

  // the hall behind the square: lacquered columns on a stone terrace under the biggest roof in the town
  const hallR = roof(L, { w: 7.4, d: 6.4, y: 4.7, over: 1.35, turn: L.turn * 1.7 });
  const church = {
    size: [9.2, 9.0, high(hallR.top)],
    parts: [
      ['box', 'stone', 9.0, 0.7, 8.0, 0, 0, -0.3], ['box', 'stone', 3.0, 0.35, 0.6, 0, 0, 4.0],
      ...walls('hall', 6.6, 4.0, 5.4, 0.7, { z: -0.6, frame: 'lacquer' }), ...hallR.parts,
      ...[-3.4, -1.15, 1.15, 3.4].map((x) => ['cyl', 'lacquer', 0.2, 3.8, 0.22, x, 0.7, 3.0, 6]), ['box', 'lacquer', 7.3, 0.35, 0.3, 0, 4.15, 3.0],
      ['quad', 'timber', 2.5, 2.8, 'f', 0, 0.7, 2.125], ['quad', 'door', 1.1, 2.6, 'f', -0.58, 0.7, 2.135], ['quad', 'door', 1.1, 2.6, 'f', 0.58, 0.7, 2.135],
      framed(-2.3, 1.4, 1.5, 1.7, 2.1), framed(2.3, 1.4, 1.5, 1.7, 2.1),
      ...hung(-2.3, 3.2, 3.0, 'paper2'), ...hung(2.3, 3.2, 3.0, 'paper2'),
    ],
    panes: [
      screen('f', -2.3, 1.4, 1.5, 1.7, 2.1, 'early'), screen('f', 2.3, 1.4, 1.5, 1.7, 2.1, 'early'), screen('l', -1.8, 1.6, 1.6, 1.5, 3.3), screen('l', 0.6, 1.6, 1.6, 1.5, 3.3), screen('r', -1.8, 1.6, 1.6, 1.5, 3.3), screen('r', 0.6, 1.6, 1.6, 1.5, 3.3),
    ],
    block: [['box', 'stone', 9.0, 0.7, 8.0, 0, 0, -0.3], ['box', 'hall', 6.6, 4.0, 5.4, 0, 0.7, -0.6], ...hallR.block],
    smoke: [], door: 0,
  };

  /** The lighthouse: a battered tower of fitted stone, a lamp house of paper screens on top under a roof of its own. Its lamp is at `light`. */
  const lR = roofSpace(0, 10.35, 0, 'x'), tower = (y0, y1, slot, grow = 0) => {
    const half = (y) => 1.95 - y * 0.085 + grow, a = half(y0), b = half(y1), out = [], ring = (r, y) => [V(-r, y, r), V(r, y, r), V(r, y, -r), V(-r, y, -r)], p = ring(a, y0), q = ring(b, y1);
    for (let i = 0; i < 4; i++) out.push(['face', slot, p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]]);
    return out;
  };
  const lighthouse = {
    size: [4.0, 4.0, 12.3],
    light: { x: 0, y: 9.5, z: 0 },
    parts: [
      ...tower(0, 8.2, 'stone'), ...[1.6, 3.4, 5.2, 7.0].flatMap((y) => tower(y, y + 0.12, 'footing', 0.02)),
      ['box', 'timber', 3.2, 0.22, 3.2, 0, 8.2, 0], ['box', 'timber', 1.9, 1.9, 1.9, 0, 8.42, 0],
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ['box', 'lacquer', 0.18, 1.95, 0.18, x * 0.98, 8.42, z * 0.98]),
      ...skirt(L, lR, 1.75, 1.75, 0, 0, L.snow ? 1.5 : 1.15), ['ball', L.snow ? 'ridge' : BRASS, 0.2, 0.28, 0.2, 0, L.snow ? 11.95 : 11.65, 0],
      ['quad', 'door', 0.9, 1.7, 'f', 0, 0, 1.96],
    ],
    panes: ['f', 'b', 'l', 'r'].map((f) => screen(f, 0, 8.62, 1.6, 1.45, 0.95, 'early')),
    solid: [['box', 'stone', 3.7, 4.1, 3.7, 0, 0, 0], ['box', 'stone', 3.0, 4.1, 3.0, 0, 4.1, 0]],
    block: null, smoke: [], door: 0,
  };
  return { cottage, house, tall, row, warehouse, tavern, church, lighthouse };
}

// ------------------------------------------------------------------ the small things

/** A limb from p to q, four-sided, r0 thick at its foot and r1 at its head: what leans. */
function limb(slot, p, q, r0, r1) {
  const ring = (c, r) => [V(c[0] - r, c[1], c[2] + r), V(c[0] + r, c[1], c[2] + r), V(c[0] + r, c[1], c[2] - r), V(c[0] - r, c[1], c[2] - r)], a = ring(p, r0), b = ring(q, r1);
  return [0, 1, 2, 3].map((i) => ['face', slot, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]);
}

/** A small open boat of plain boards, drawn up on the shingle: her bow to +z, an oar across her thwarts. */
function skiff() {
  const ST = [[-2.3, 0.62, 0.72], [-0.9, 0.82, 0.5], [0.6, 0.8, 0.52], [1.7, 0.52, 0.74], [2.6, 0.06, 1.12]], out = [];   // (stations: z, half her beam, how high her side is)
  const at = (i, s, y) => V(ST[i][1] * s * (y ? 1 : 0.68), y ? ST[i][2] : 0.05 + (i === 4 ? 0.45 : 0), ST[i][0]);
  for (let i = 0; i < 4; i++) {
    for (const s of [1, -1]) {
      const a = at(i, s, 0), b = at(i + 1, s, 0), c = at(i + 1, s, 1), d = at(i, s, 1), slot = i % 2 ? 'hull2' : 'hull';
      out.push(s > 0 ? ['face', slot, b, a, d, c] : ['face', slot, a, b, c, d], s > 0 ? ['face', 'keel', b, c, d, a] : ['face', 'keel', a, d, c, b]);   // (inside, folded along the same diagonal as outside)
    }
    out.push(['face', 'keel', ...[at(i + 1, -1, 0), at(i + 1, 1, 0), at(i, 1, 0), at(i, -1, 0)].map((p) => up(p, 0.06))]);
  }
  const [a, b, c, d] = [at(0, -1, 0), at(0, 1, 0), at(0, 1, 1), at(0, -1, 1)];
  out.push(['face', 'hull', b, a, d, c], ['face', 'keel', a, b, c, d]);
  return [...out, ['box', 'hull', 1.5, 0.07, 0.26, 0, 0.42, -0.9], ['box', 'hull', 1.45, 0.07, 0.26, 0, 0.42, 0.6], ['box', DARKWOOD, 0.08, 0.06, 3.4, 0.3, 0.56, -0.2]];
}

// a stone lantern: a foot, a shaft, a shelf, the light in its house, and a wide stone cap
const STONE_LANTERN = [
  ['cyl', 'stone', 0.36, 0.22, 0.44, 0, 0, 0, 6], ['cyl', 'stone', 0.14, 0.95, 0.19, 0, 0.22, 0, 6], ['box', 'stone', 0.6, 0.16, 0.6, 0, 1.15, 0],
  ['box', 'glass', 0.38, 0.36, 0.38, 0, 1.31, 0], ['hip', 'stoneCap', 0.98, 0.42, 0.98, 0, 1.67, 0], ['hip', 'stoneCap', 0.2, 0.3, 0.2, 0, 2.0, 0],
];

const THINGS_EAST = {
  ...THINGS,
  // rope-bound, of pale wood
  barrel: [['cyl', 'cask', 0.44, 0.95, 0.4, 0, 0, 0, 7], ['cyl', 'rope', 0.46, 0.12, 0.45, 0, 0.18, 0, 7], ['cyl', 'rope', 0.48, 0.12, 0.47, 0, 0.62, 0, 7]],
  lampPost: [
    ['box', DARKWOOD, 0.18, 2.6, 0.18, 0, 0, 0], ['box', 'glass', 0.4, 0.5, 0.4, 0, 2.6, 0], ['hip', 'roof', 0.95, 0.4, 0.95, 0, 3.1, 0],
  ],
  stoneLantern: STONE_LANTERN, pathLamp: STONE_LANTERN,
  // a low stone wall with a pine leaning out over it, its needles in flat clouds
  pineWall: [
    ['box', 'yard', 4.6, 1.25, 0.55, 0, -0.5, 0], ['box', 'yardTop', 4.8, 0.12, 0.7, 0, 0.75, 0],
    ...limb('bark', V(1.5, -0.3, -0.9), V(0.7, 1.5, -0.4), 0.2, 0.15), ...limb('bark', V(0.7, 1.5, -0.4), V(-0.5, 2.6, 0.35), 0.15, 0.08),
    ['ball', 'pine', 1.05, 0.34, 0.85, -0.75, 2.7, 0.5], ['ball', 'pineTop', 0.95, 0.32, 0.8, 0.55, 3.15, -0.2], ['ball', 'pine', 0.7, 0.26, 0.6, 1.25, 2.0, -0.55],
  ],
  skiff: skiff(),
  // the well on the square, under a little roof
  cross: [
    ['box', 'stone', 2.6, 0.2, 2.6, 0, 0, 0], ['cyl', 'stone', 0.7, 0.7, 0.75, 0, 0.2, 0, 8], ['cyl', '#2c3a40', 0.52, 0.02, 0.52, 0, 0.9, 0, 8],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ['box', 'lacquer', 0.14, 2.4, 0.14, x * 0.95, 0.2, z * 0.95]),
    ['hip', 'roof', 3.0, 1.0, 3.0, 0, 2.6, 0], ['box', DARKWOOD, 0.05, 1.0, 0.05, 0, 1.6, 0], ['cyl', 'cask', 0.2, 0.3, 0.16, 0, 1.35, 0, 6],
  ],
  fence: [['box', 'reed', 0.12, 0.85, 0.12, -1.0, 0, 0], ['box', 'reed', 0.12, 0.85, 0.12, 1.0, 0, 0], ['box', 'reed', 2.1, 0.1, 0.08, 0, 0.62, 0], ['box', 'reed', 2.1, 0.1, 0.08, 0, 0.28, 0]],
  bench: [['box', 'cloth', 1.7, 0.1, 0.6, 0, 0.42, 0], ['box', DARKWOOD, 0.12, 0.42, 0.5, -0.65, 0, 0], ['box', DARKWOOD, 0.12, 0.42, 0.5, 0.65, 0, 0]],
  flowers: [['box', 'stone', 1.7, 0.16, 0.7, 0, 0, 0], ['hip', 'bush', 0.8, 0.55, 0.65, -0.4, 0.12, 0], ['hip', 'bush', 0.7, 0.48, 0.6, 0.42, 0.12, 0.05], ['hip', 'bloom', 0.4, 0.34, 0.36, -0.4, 0.42, 0.06], ['hip', 'bloom', 0.36, 0.3, 0.34, 0.42, 0.38, 0.1]],
  // the garden's tree: a maple, or whatever the palette's leaves make it
  fruitTree: [...limb('bark', V(0, 0, 0), V(0.25, 1.6, 0.1), 0.17, 0.12), ['ball', 'leaf', 1.25, 0.62, 1.15, 0.1, 2.2, 0.1], ['ball', 'leaf2', 0.95, 0.5, 0.9, 0.6, 2.8, -0.15], ['ball', 'leaf', 0.8, 0.45, 0.8, -0.65, 2.65, -0.25]],
  steps: [['box', 'stone', 1.6, 0.5, 0.6, 0, -0.5, 0.3], ['box', 'stone', 1.6, 0.5, 0.6, 0, -1.0, 0.9]],
};

/** What of them you walk into that is drawn face by face, as boxes (ashore/town-level.js). */
const SOLIDS = {
  skiff: [['box', 'hull', 1.5, 0.72, 4.0, 0, 0, -0.3], ['box', 'hull', 0.6, 0.95, 0.8, 0, 0, 2.05]],
  pineWall: [['cyl', 'bark', 0.2, 2.1, 0.2, 1.15, -0.3, -0.68]],
};

// ------------------------------------------------------------------ the palettes

const SHARED = {
  timber: '#3b2c25', board: ['#6a4f3a', '#5c4534'], door: ['#4a3529', '#57402f', '#3f3029'], shutter: ['#4a3529'], eave: '#4a382e',
  paper: ['#f4e6c6'], paper2: ['#d8412f'], glass: '#eadfc4', cask: '#d2ae74', rope: '#a88a55', reed: '#b7a468', bark: '#5d4634',
  hull: '#a9835a', hull2: '#9b7650', keel: '#7a5b40', awning: ['#3f5f86', '#c8402c', '#e6dcc4'], white: '#f6f1e6', clock: '#3f6f82', spire: '#5f7f86', clay: '#d08a52', snow: '#f1f5f9',
};

/** The eastern kit. Its templates are the harbour's; the villages' looks are in `templatesFor`. */
export const EAST = {
  templates: buildings(LOOKS.vermilion),
  templatesFor: { snow: buildings(LOOKS.snow), redTile: buildings(LOOKS.redTile) },
  things: THINGS_EAST, solids: SOLIDS,
  palettes: {
    // Sable's harbour: dark timber, white plaster, blue-grey tile, red lacquer
    vermilion: {
      ...SHARED,
      wall: ['#f6f1e6', '#efe8d8', '#f8f4ec', '#f1e9da', '#6a4f3e', '#5b4436'], hall: '#f6f1e6', store: ['#f8f5ee', '#f1ece0'], footing: '#50555c', gable: '#efe8d8',
      roof: ['#697a86', '#60717d', '#72838e', '#5b6c79'], rib: '#4e5c67', ridge: '#46535e', lacquer: '#c93a28',
      cloth: ['#2f4a78', '#c23a2c', '#355a6e'], leaf: ['#c8432c', '#d4622f'], leaf2: ['#dd7a36', '#b8362a'], pine: '#3f7048', pineTop: '#4f8455', bush: '#4a7d4a', bloom: ['#e27a9a', '#f0e6ea'],
      stone: '#a7a69f', stoneCap: '#94948e', yard: '#9c9a92', yardTop: '#7f7f7a', plinth: '#97958d', quay: '#c4c0b4', quayWall: '#93918a', street: '#cbbfa4', cobble: '#b7b1a3',
    },
    // the northern village: dark cedar under thick thatch, snow on everything
    snow: {
      ...SHARED,
      wall: ['#5a4334', '#4e3a2e', '#66503f', '#453429', '#d9d2c4'], hall: '#5a4334', store: ['#4a382d', '#54402f'], footing: '#8b8a88', gable: '#4a382d', timber: '#2e231d',
      roof: ['#a58a5c', '#98804f', '#8f7750'], rib: '#7d6844', ridge: '#eef3f7', eave: '#86704a', lacquer: '#8a4030', board: ['#7a6350'],
      cloth: ['#2f4a78', '#8a3a30', '#5d6b74'], paper2: ['#f0dcb0'], leaf: '#eaf1f6', leaf2: '#f6f9fb', pine: '#37604a', pineTop: '#eef4f8', bush: '#4b6e5c', bloom: '#f3f7fa',
      stone: '#a9adb0', stoneCap: '#eef3f7', yard: '#8f9294', yardTop: '#eef3f7', plinth: '#8b8d8e', quay: '#c6cacc', quayWall: '#8b9092', street: '#d5dade', cobble: '#bcc1c4', awning: ['#5d6b74', '#8a3a30'],
    },
    // the southern village: red tile in white mortar, walls of coral stone, lion-dogs on the ridges
    redTile: {
      ...SHARED,
      wall: ['#e9dcc2', '#8a6244', '#9a6e4c', '#efe4cd', '#7d583e'], hall: '#efe4cd', store: ['#efe6d2', '#e6d9bd'], footing: '#cbbb9c', gable: '#f4efe2', timber: '#5a3d2a',
      roof: ['#c4563a', '#b94d33', '#cd6243', '#b04630'], rib: '#f2ece0', ridge: '#f2ece0', eave: '#a8472f', lacquer: '#b8392a', board: ['#9a7350'],
      cloth: ['#2f8f9a', '#e2a33a', '#c8402c'], paper: ['#f4e6c6'], paper2: ['#e8a23a'], leaf: ['#4f9a4a', '#5aa64e'], leaf2: ['#69b356'], pine: '#4a8a4a', pineTop: '#5b9c55', bush: '#4f9a4a', bloom: ['#e8413a', '#f2c14e'],
      stone: '#d8ccb2', stoneCap: '#c9bb9d', yard: '#dccfb4', yardTop: '#cbbb9c', plinth: '#cdbfa2', quay: '#ddd2b8', quayWall: '#b9ab8c', street: '#e2d3b0', cobble: '#d3c6a8', awning: ['#2f8f9a', '#e2a33a', '#f1e8d4'],
    },
  },
  // a small town: a short quay and three or four rows up the hill
  rows: [
    { d: 15.2, half: [32, 38], mix: { warehouse: 3, tall: 2, house: 1 }, gap: 1.7, first: 'tavern' },
    { d: 28.0, half: [30, 34], mix: { row: 2, house: 3, tall: 3 }, gap: 1.5 },
    { d: 41.0, half: [28, 32], mix: { house: 3, cottage: 3, tall: 1 }, gap: 2.0 },
    { d: 54.5, half: [22, 24], mix: { cottage: 3, house: 1 }, gap: 3.4 },
  ],
  square: { d: [34, 47], half: 11 },
  street: 4.2, lane: 2.8,
  lamp: { color: '#ffc36a', size: 3.6, post: 12 },
  // (`paper`: a screen by day, and its `lattice`; `warm`: what one glows, softer than glass, and dimmer toward its edges)
  windows: { glass: '#eadfc4', paper: '#f0e7d2', lattice: '#a08262', warm: ['#eda850', '#e69a44', '#f2b865'], church: ['#eda850'], face: '#fff3cf', frame: '#4a372c' },
  smoke: 0.3,
};
