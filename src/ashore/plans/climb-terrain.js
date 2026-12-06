// The Climb plan's ground: the island in rings round the middle (beach, moat,
// meadow, cliff 1, terrace, mesa, summit), each ring wobbling with its own
// noise, and the per-tier and per-biome numbers that size them. Pure data (no
// three.js); levelgen.js builds the mesh from heightAt and groundTag. The
// layout on top of it is plans/climb.js.
import { noise2, clamp, lerp, smoothstep } from '../../util.js';


// Per-tier shape of the island and its route. Ranges are [lo, hi].
export const TIERS = {
  easy: { rt: [52, 70], H1: [3.4, 4.2], summit: [10, 13], minSummit: 3.5, cliffParts: () => 1, mesaParts: (size) => (size > 0.5 ? 2 : 1),
    meadowArc: [0.2, 0.26], terraceArc: [0.34, 0.42], restEvery: 3, approachGap: 0.85, rails: true,
    tree: { orbit: 3.0, dphi: 1.05, r: 1.3, top: 1.55, first: 0.65, rise: [0.62, 0.7], n: (size) => 5 + Math.round(size) } },
  medium: { rt: [55, 80], H1: [4.4, 5.4], summit: [12, 19], minSummit: 6.5, cliffParts: (size) => (size > 0.45 ? 2 : 1), mesaParts: (size, rng) => 2 + Math.round(size * 0.8 + rng() * 0.5),
    meadowArc: [0.3, 0.42], terraceArc: [0.5, 0.68], restEvery: 0, approachGap: 1.2, rails: false,
    tree: { orbit: 2.55, dphi: 1.42, r: 1.02, top: 1.45, first: 1.0, rise: [1.0, 1.12], n: (size) => 5 + Math.round(size * 1.5) } },
  hard: { rt: [60, 84], H1: [5.2, 6.4], summit: [16, 24.5], minSummit: 7.5, cliffParts: () => 2, mesaParts: (size, rng) => 3 + Math.round(size * 0.6 + rng() * 0.4),
    meadowArc: [0.32, 0.44], terraceArc: [0.55, 0.75], restEvery: 0, approachGap: 1.2, rails: false,
    tree: { orbit: 2.55, dphi: 1.42, r: 1.0, top: 1.45, first: 1.15, rise: [1.12, 1.3], n: (size) => 6 + Math.round(size) } },
};
// Per-biome terrain: rock walls `H1` and summits `summit` times as tall
// (a volcano's are the tallest: a vent throws you up the first part of each).
// `ground`: what the land inland of the moat is underfoot (volcanic: bare rock);
// `crater`: the top is a crater with an outcrop over it, not a plateau.
// `high`: what the land above cliff 1 is underfoot (cold: snow, over a frosty meadow).
export const SHAPE = { temperate: { H1: 1, summit: 1 }, rocky: { H1: 1.15, summit: 1.12 }, tropical: { H1: 0.95, summit: 0.95 }, volcanic: { H1: 1.15, summit: 1.22, ground: 'stone', crater: true },
  cold: { H1: 1.05, summit: 1.12, high: 'snow' } };
// The top of the ice on a frozen moat and of a floe in it, and the most of the
// meadow's width a frozen pond may take.
export const ICE = { moat: 0.15, floe: 0.28, pond: 4 };

// ------------------------------------------------------------------ terrain
/**
 * The island's rings (shore, beach, moat, cliff, mesa) each wobble with their
 * own noise, so it reads as a natural island rather than a cake. Every ring
 * is a radius function of the polar angle a = atan2(z, x); the order of the
 * rings is enforced per angle so the meadow, terrace and banks never pinch.
 */
export function makeTerrain(I, rng, size, diff, cfg = TIERS.medium, shape = SHAPE.temperate) {
  const Rt = lerp(cfg.rt[0], cfg.rt[1], size);
  const S1 = Rt * 0.5, W1 = 0.8;              // cliff 1 nominal foot radius, face width
  const S2 = Math.max(9, Rt * 0.2), W2 = 0.8; // mesa
  const Sm = Rt * 0.74, MW = 2.8 + size * 1.4; // moat centre and half-width at the waterline
  const BANK = 3.2;                            // waterline → flat, gentle enough to walk (~35° at most)
  const beachTop = 1.2, meadowLo = 1.5, meadowHi = 2.1;
  // heights come from the tier (distance), not from the island's size
  const H1 = lerp(cfg.H1[0], cfg.H1[1], 0.5 * rng() + 0.5 * (diff % 0.5) * 2) * shape.H1;
  const h1 = meadowHi + H1, tierTop = h1 + 0.8;
  const summit = Math.max(tierTop + cfg.minSummit, meadowLo + lerp(cfg.summit[0], cfg.summit[1], 0.6 * rng() + 0.4 * (diff % 0.5) * 2) * shape.summit);
  const seed = (I.seed | 0) + 101;
  // (each ring's radius remembers the last angle it was asked about: a height asks for most of them at one
  // angle, and each asks for the ones inside it again)
  const last = (f) => { let a0 = NaN, v0 = 0; return (a) => { if (!Object.is(a, a0)) { v0 = f(a); a0 = a; } return v0; }; };
  const wob = (k, amp, f = 1.3) => last((a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return 1 + amp * (noise2(c * f + k * 3.1, s * f + k * 7.7, seed) + 0.5 * noise2(c * f * 2.3 + k, s * f * 2.3 - k, seed + 1)) / 1.5;
  });
  const wShore = wob(1, 0.12), wBeach = wob(5, 0.3), wMoat = wob(2, 0.07), wMoatW = wob(6, 0.3), w1 = wob(3, 0.07), w2 = wob(4, 0.07, 1.7);
  const Rs = (a) => Rt * wShore(a);
  const Rb = last((a) => Rs(a) - Rt * 0.13 * wBeach(a));
  const mw = (a) => MW * wMoatW(a);
  // soft minimum: keeps the rings in order without kinks where one gives way to another
  const smin = (x, y, k = 2.5) => -k * Math.log(Math.exp(-x / k) + Math.exp(-y / k));
  const Rm = last((a) => smin(Sm * wMoat(a), Rb(a) - mw(a) - BANK - 2.5));
  const moatIn = (a) => Rm(a) - mw(a) - BANK, moatOut = (a) => Rm(a) + mw(a) + BANK;
  const R1 = last((a) => smin(S1 * w1(a), moatIn(a) - 8));
  const R2 = last((a) => smin(S2 * w2(a), R1(a) - W1 - 13));
  const meadowR = (a) => (R1(a) + moatIn(a)) / 2;
  const terraceR = (a) => (R2(a) + R1(a) - W1) / 2;

  const hRA = (r, a, x, z) => {
    const rs = Rs(a);
    if (r >= rs) return Math.max(-7, -0.3 - (r - rs) * 0.5);
    const rb = Rb(a);
    if (r >= rb) return lerp(-0.3, beachTop, smoothstep(rs, rb, r));
    const rm = Rm(a), w = mw(a), mo = rm + w + BANK, mi = rm - w - BANK;
    if (r >= mo) return beachTop;
    if (r >= mi) {
      const dm = Math.abs(r - rm), plain = r > rm ? beachTop : meadowLo;
      if (dm >= w) return lerp(-0.1, plain, smoothstep(w, w + BANK, dm));
      return lerp(-2.4, -0.1, smoothstep(w - 1.6, w, dm));
    }
    const n = noise2(x * 0.08, z * 0.08, seed + 11);
    const r1 = R1(a);
    if (r >= r1) {
      const h = lerp(meadowHi, meadowLo, smoothstep(r1, mi, r)) + n * 0.3 * smoothstep(r1, r1 + 2, r) * smoothstep(mi, mi - 2, r);
      // (level under a frozen pond, and for a little way round it)
      return pond.set ? lerp(h, pond.y, smoothstep(pond.r + 1.5, pond.r, Math.hypot(x - pond.x, z - pond.z))) : h;
    }
    if (r >= r1 - W1) return lerp(meadowHi, h1, smoothstep(r1, r1 - W1, r));
    const r2 = R2(a);
    if (r >= r2) return lerp(h1, tierTop, smoothstep(r1 - W1, r2 + 1, r)) + n * 0.18 * smoothstep(r1 - W1, r1 - W1 - 2, r) * smoothstep(r2, r2 + 2, r);
    if (r >= r2 - W2) return lerp(tierTop, summit, smoothstep(r2, r2 - W2, r));
    if (shape.crater) return craterH(r, a, x, z, r2 - W2);
    return summit + 0.25 * (1 - r / (r2 - W2));
  };
  // ---- a volcano's top (shape.crater): a rim round a crater with lava in it,
  // and an outcrop, a tongue of rock from the rim out over the crater's mouth
  // (setOutcrop, once the layout knows where the climb arrives)
  const CRATER = { depth: 4, lip: 0.2, wall: 1.3, tip: 1.0, width: 1.5, edge: 0.8 };
  const Rc = (a) => { const rin = R2(a) - W2; return clamp(rin * 0.55, 2.6, rin - 3.4); };
  // the outcrop's direction from the centre, and how far past the centre its tip reaches (set: once placed)
  const at = (r, a) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });
  const out = { set: false, ux: 1, uz: 0, tip: 0 };
  const pond = { set: false, x: 0, z: 0, r: 0, y: 0 }; // (setPond)
  const craterH = (r, a, x, z, rin) => {
    const rc = Rc(a), top = summit + CRATER.lip;
    if (r >= rc) return summit + CRATER.lip * smoothstep(rin, rc, r);
    let h = top - CRATER.depth * smoothstep(rc, rc - CRATER.wall, r);
    if (out.set) {
      // distance to the tongue's edge: a strip that narrows towards a rounded tip
      const along = x * out.ux + z * out.uz, perp = Math.abs(x * out.uz - z * out.ux);
      const d = along > out.tip ? perp - lerp(CRATER.tip, CRATER.width, clamp(along / rc, 0, 1)) : Math.hypot(along - out.tip, perp) - CRATER.tip;
      h = Math.max(h, top - CRATER.depth * smoothstep(0, CRATER.edge, d));
    }
    return h;
  };
  /** Point the outcrop along angle a (where the climb reaches the summit); returns the spot at its tip. */
  const setOutcrop = (a) => {
    const tip = -0.1 * Rc(a);
    Object.assign(out, { set: true, ux: Math.cos(a), uz: Math.sin(a), tip });
    return { x: Math.cos(a) * (tip + 0.3), z: Math.sin(a) * (tip + 0.3) };
  };
  /**
   * A frozen pond on the meadow at angle a, as wide as the meadow has room
   * for (none where that is under 1.8 m from middle to edge): the ground is
   * levelled under it and it is ice underfoot. Returns { x, y, z, r } or null.
   */
  const setPond = (a) => {
    const r = Math.min(ICE.pond, (moatIn(a) - R1(a)) / 2 - 2.4);
    if (r < 1.8) return null;
    const c = at(meadowR(a), a);
    Object.assign(pond, { x: c.x, z: c.z, r, y: hRA(meadowR(a), a, c.x, c.z) - 0.04, set: true });
    return { x: pond.x, y: pond.y, z: pond.z, r };
  };
  const heightAt = (x, z) => hRA(Math.hypot(x, z), Math.atan2(z, x), x, z);
  const groundAt = (x, z) => { const h = heightAt(x, z); return h < -0.55 ? -Infinity : h; };
  const groundTag = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    const r1 = R1(a), r2 = R2(a);
    if ((r < r1 && r >= r1 - W1 - 0.1) || (r < r2 && r >= r2 - W2 - 0.1)) return 'stone';
    if (pond.set && Math.hypot(x - pond.x, z - pond.z) < pond.r) return 'ice';
    if (shape.high && r < r1) return shape.high;
    // everything seaward of the moat is beach and dunes; the inner bank is sand too
    if (r >= Rm(a) || Math.abs(r - Rm(a)) < mw(a) + BANK * 0.6) return 'sand';
    return shape.ground || 'grass';
  };
  /** Radius of the moat's waterline on its outer / inner side, at angle a. */
  const moatEdge = (a, outer) => {
    let r = outer ? moatOut(a) : moatIn(a);
    const step = outer ? -0.05 : 0.05;
    for (let k = 0; k < 600; k++, r += step) {
      const p = at(r, a);
      if (groundAt(p.x, p.z) === -Infinity) return r - step;
    }
    return Rm(a);
  };
  return { Rt, S1, W1, S2, W2, Sm, MW, BANK, beachTop, meadowLo, meadowHi, h1, tierTop, summit,
    Rs, Rb, Rm, mw, moatIn, moatOut, R1, R2, meadowR, terraceR, hRA, heightAt, groundAt, groundTag, at, moatEdge, setPond, pond,
    ...(shape.crater ? { Rc, setOutcrop, outcrop: out, crater: { ...CRATER, lavaY: summit + CRATER.lip - CRATER.depth + 1 } } : {}) };
}