// Gentle obstacles on a generated island: crabs that bump you back and gulls
// that swoop. No combat and no damage: a bump is a knock-back and nothing
// more (controller.js, knock). Pure JS, no three.js, so the game (ashore.js)
// and the test climber (tools/check.mjs) play by the same rules; the art
// (critter-art.js) reads the state to walk, snap, circle and dive.
//
// level.critters  { crabs: [{ id, ax, az, bx, bz, y }], gulls: [{ id, x, y, z, r }] }
//   a crab walks the line from (ax, az) to (bx, bz); a gull keeps the patch
//   of ground within r of (x, z). y: the ground there.
//
// A crab walks up and down its line. Come near and it lifts its claws and
// sidles across to stand in your way; touch it and it bumps you back, then
// runs to the far end and sulks a while. Walk round the end of its line,
// run past, or jump over it.
// A gull circles over its patch. Stay on the patch and after a while it
// cries, hangs in the air behind you a moment, then dives at where you stood
// when it set off: keep walking and it misses, stand there and it bumps you
// towards the middle of its patch.
//
// What keeps it gentle is where they are put (placeCritters): a bump can only
// happen with plain ground all round, further than it can carry you
// (P.critter.reach) from water or lava, a drop, ice, a gust of wind and
// everything you climb on. A crab bumps you straight back from it, so its
// line has that much room all round; a gull bumps you inwards, so its patch
// is wider than a bump is long and only needs a margin. So nothing is ever
// knocked off a jump or into the moat. `node tools/check.mjs critters` bumps
// a test explorer about on every one of them to make sure.
import { mulberry32, clamp, lerp, TAU } from '../util.js';
import { ASHORE } from '../config.js';
import { inGust } from './hazards.js';

// What counts as plain ground: at least `dry` m above the sea (the moat's
// banks and the beach dip under it), no more than `drop` m below where you
// were bumped, and not ice. `grid`: how finely the ground is looked over.
const SAFE = { dry: 0.45, drop: 1.0, grid: 0.6 };
const BAND = 1.2;       // a critter leaves alone whoever is this far above or below its ground
const CRAB_HALF = [2.6, 2.0, 1.5]; // half the length of a crab's line, longest first
const GULL_R = [4.6, 3.9, 3.2];    // a gull's patch, widest first (never narrower than a bump is long)
const MIDDLE = 0.6;     // this near the middle of a gull's patch, it bumps you the way it flies
const CHEST = 0.9;      // the height a gull aims at, above your feet

/** The distance from (px, pz) to the line from a to b, and how far along it (0-1) the nearest point is. */
function toSegment(px, pz, ax, az, bx, bz, out) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const s = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  out.s = s;
  out.d = Math.hypot(px - ax - dx * s, pz - az - dz * s);
  return out;
}
const _seg = { s: 0, d: 0 };

/** Would it hurt to be knocked to (x, z) from ground at y0? Water or lava, a drop, or ice. */
function harm(L, x, z, y0) {
  const h = L.T.groundAt(x, z);
  if (!(h >= SAFE.dry) || h < y0 - SAFE.drop) return true;
  return !!L.snow && h < y0 + BAND && L.T.groundTag(x, z) === 'ice';
}

/**
 * Is everything within `reach` m of the line from a to b (a point, if they
 * are the same) plain ground at about y0, clear of every piece of the climb
 * and every gust? This is what makes a bump there safe.
 */
export function clearGround(L, ax, az, bx, bz, reach, y0) {
  // the pieces you climb on, by their middles and how far they spread
  for (const p of L.pieces) {
    if (toSegment(p.cx, p.cz, ax, az, bx, bz, _seg).d < reach + (p.r || Math.hypot(p.hx, p.hz))) return false;
  }
  // nor at the foot of a ladder, where you stand to take hold
  for (const l of L.ladders || []) if (Math.abs(l.y0 - y0) < 2.5 && toSegment(l.x, l.z, ax, az, bx, bz, _seg).d < reach + 1) return false;
  // nor under a vine, or where you set off for one or come down from it (vines.js)
  for (const v of L.vines || []) {
    const r = v.grip + 1.5;
    if (toSegment(ax, az, v.x - v.dx * r, v.z - v.dz * r, v.x + v.dx * r, v.z + v.dz * r, _seg).d < reach + 1 || toSegment(bx, bz, v.x - v.dx * r, v.z - v.dz * r, v.x + v.dx * r, v.z + v.dz * r, _seg).d < reach + 1) return false;
    for (const q of [v.from, v.to]) if (q && Math.abs(q.y - y0) < 2.5 && toSegment(q.x, q.z, ax, az, bx, bz, _seg).d < reach + 1) return false;
  }
  // nor on a boulder's groove or its seat, which aren't plain ground (boulders.js)
  for (const b of L.boulders || []) {
    if (Math.abs(b.y - y0) > 2.5) continue;
    for (const [x, z] of b.track) if (toSegment(x, z, ax, az, bx, bz, _seg).d < reach + b.r + 0.5) return false;
    for (let i = 1; i < b.track.length; i++) for (const [x, z] of [[ax, az], [bx, bz]]) if (toSegment(x, z, b.track[i - 1][0], b.track[i - 1][1], b.track[i][0], b.track[i][1], _seg).d < reach + b.r + 0.5) return false;
  }
  const gusts = (L.gusts || []).filter((g) => g.y - 0.5 < y0 + 2.5 && g.y + g.up > y0 - 0.5);
  const bad = (x, z) => harm(L, x, z, y0) || gusts.some((g) => inGust(g, x, g.y, z, 0.3));
  // the far edge first (most of what fails, fails there), then all of it
  const n = Math.max(8, Math.ceil((TAU * reach) / 1.2));
  for (const [cx, cz] of [[ax, az], [bx, bz]]) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (bad(cx + Math.cos(a) * reach, cz + Math.sin(a) * reach)) return false; }
  }
  const G = SAFE.grid;
  const x0 = Math.min(ax, bx) - reach, x1 = Math.max(ax, bx) + reach, z0 = Math.min(az, bz) - reach, z1 = Math.max(az, bz) + reach;
  for (let x = x0; x <= x1 + 1e-6; x += G) {
    for (let z = z0; z <= z1 + 1e-6; z += G) {
      if (toSegment(x, z, ax, az, bx, bz, _seg).d <= reach && bad(x, z)) return false;
    }
  }
  return true;
}

/** How far round a crab's line, or a gull's patch, the ground has to be clear. */
export const crabClear = (P) => P.critter.crab.touch + P.critter.reach + P.critter.margin;
export const gullClear = (P, r) => r + MIDDLE + P.critter.margin;

/** Is (x, z) within `pad` m of a crab's line? (What grows on the island keeps off them: levelgen.js.) */
export function onCrabLine(critters, x, z, pad) {
  return !!critters && critters.crabs.some((c) => toSegment(x, z, c.ax, c.az, c.bx, c.bz, _seg).d < pad);
}
/** Is (x, z) on a gull's patch? (No tree stands on one: a gull has to fly there.) */
export function onGullPatch(critters, x, z) {
  return !!critters && critters.gulls.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + 0.4);
}

/**
 * Where an island's crabs and gulls go (level.critters), from its layout
 * (modules.js). Crabs cross the walks you take: up the beach from the
 * rowboat, along the meadow and round the terrace; gulls keep a patch of
 * the terrace, the meadow or the beach. A place is only used if a bump
 * there is safe (clearGround), away from the lanterns and where you land.
 * It has its own dice, so nothing else about the island changes.
 */
export function placeCritters(L, seed, P = ASHORE) {
  const T = L.T, C = P.critter;
  const rng = mulberry32((((seed | 0) * 0x9e3779b1) ^ 0xc4ab5) >>> 0);
  const [nCrabs, nGulls] = C.count[L.tier] || C.count.medium;
  const crabs = [], gulls = [];
  const ground = (x, z) => T.groundAt(x, z);
  const keptOut = (x, z, pad) => L.keepOut.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + pad);
  const far = (x, z, d) => Math.hypot(L.spawn.x - x, L.spawn.z - z) > d && Math.hypot(L.exit.x - x, L.exit.z - z) > d + 1;

  /** A point `f` of the way along a walked path, and the direction across it. */
  const along = (path, f) => {
    const lens = path.slice(1).map(([x, z], i) => Math.hypot(x - path[i][0], z - path[i][1]));
    let at = lens.reduce((a, b) => a + b, 0) * f;
    for (let i = 0; i < lens.length; i++) {
      if (at > lens[i] && i < lens.length - 1) { at -= lens[i]; continue; }
      const [x0, z0] = path[i], [x1, z1] = path[i + 1], l = lens[i] || 1, t = clamp(at / l, 0, 1);
      return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), nx: -(z1 - z0) / l, nz: (x1 - x0) / l };
    }
    return null;
  };
  /** The middle of the dry beach at angle a, and the direction along the shore. */
  const beachAt = (a) => {
    let lo = null, hi = null;
    for (let r = T.moatOut(a) - 2.5; r < T.Rs(a); r += 0.4) {
      const p = T.at(r, a);
      if (ground(p.x, p.z) >= SAFE.dry + 0.1) { lo ??= r; hi = r; } else if (lo != null) break;
    }
    if (lo == null) return null;
    const p = T.at((lo + hi) / 2, a);
    return { x: p.x, z: p.z, nx: -Math.sin(a), nz: Math.cos(a) };
  };
  // the candidates, by place: the best first (where you are sure to pass). A plan that isn't laid in rings gives its own (L.spots: plans/coast.js)
  const ringSpots = () => {
    const beachR = T.Rb(L.a0);
    /** Off the walks, when they have no room: eight places round a ring, across it. */
    const round = (rf) => Array.from({ length: 8 }, (_, i) => { const a = L.a0 + ((i * 3) % 8 + 0.5) * TAU / 8, p = T.at(rf(a), a); return { x: p.x, z: p.z, nx: Math.cos(a), nz: Math.sin(a) }; });
    const [beachWalk, meadowWalk, terraceWalk] = L.walks;
    return {
      beach: [...[0.55, 0.45, 0.65, 0.38].map((f) => along(beachWalk, f)), ...[9, -9, 13, -13, 18, -18].map((m) => beachAt(L.a0 + m / beachR))],
      meadow: [...[0.5, 0.38, 0.62, 0.28, 0.72, 0.2, 0.8].map((f) => along(meadowWalk, f)), ...round(T.meadowR)],
      terrace: [...[0.5, 0.36, 0.64, 0.26, 0.74, 0.18, 0.82].map((f) => along(terraceWalk, f)), ...round(T.terraceR)],
    };
  };
  const SPOTS = L.spots ? { beach: [...L.spots.beach], meadow: [...L.spots.meadow], terrace: [...L.spots.terrace] } : ringSpots();
  for (const k of Object.keys(SPOTS)) SPOTS[k] = SPOTS[k].filter(Boolean);

  const crabAt = (s) => {
    if (crabs.some((c) => Math.hypot((c.ax + c.bx) / 2 - s.x, (c.az + c.bz) / 2 - s.z) < 7)) return null;
    if (gulls.some((g) => Math.hypot(g.x - s.x, g.z - s.z) < g.r + 4)) return null;
    for (const half of CRAB_HALF) {
      const ax = s.x - s.nx * half, az = s.z - s.nz * half, bx = s.x + s.nx * half, bz = s.z + s.nz * half;
      const ys = [ground(ax, az), ground(s.x, s.z), ground(bx, bz)];
      if (!ys.every(Number.isFinite) || Math.max(...ys) - Math.min(...ys) > 0.6) continue;
      // never where you land, by a lantern, or at the foot of a climb
      let ok = true;
      for (let i = 0; i <= 6 && ok; i++) { const x = lerp(ax, bx, i / 6), z = lerp(az, bz, i / 6); ok = !keptOut(x, z, C.crab.touch) && far(x, z, 3.5); }
      if (ok && clearGround(L, ax, az, bx, bz, crabClear(P), Math.min(...ys))) return { ax, az, bx, bz, y: ys[1] };
    }
    return null;
  };
  const gullAt = (s) => {
    const y = ground(s.x, s.z);
    if (!Number.isFinite(y)) return null;
    for (const r of GULL_R) {
      if (!far(s.x, s.z, r + 3.5) || L.checkpoints.some((c) => Math.abs(c.y - y) < 2 && Math.hypot(c.x - s.x, c.z - s.z) < r + 1)) continue;
      if (gulls.some((g) => Math.hypot(g.x - s.x, g.z - s.z) < g.r + r + 3)) continue;
      if (crabs.some((c) => toSegment(s.x, s.z, c.ax, c.az, c.bx, c.bz, _seg).d < r + 1.5)) continue;
      // nothing tall under its round (it would fly through the rock)
      const ring = ringOf(r);
      if (Array.from({ length: 12 }, (_, i) => T.heightAt(s.x + Math.cos(i * TAU / 12) * ring, s.z + Math.sin(i * TAU / 12) * ring)).some((h) => h > y + 2)) continue;
      if (clearGround(L, s.x, s.z, s.x, s.z, gullClear(P, r), y)) return { x: s.x, y, z: s.z, r };
    }
    return null;
  };
  /** Fill `list` up to `n`, a place at a time in the order given, then wherever there is room. */
  const fill = (list, n, order, make) => {
    const tried = new Set();
    const from = (place) => {
      for (const s of SPOTS[place]) {
        if (tried.has(s)) continue;
        tried.add(s);
        const c = make(s);
        if (c) { list.push({ id: (make === crabAt ? 'crab' : 'gull') + list.length, place, ...c }); return true; }
      }
      return false;
    };
    for (const place of order) if (list.length < n) from(place);
    for (let again = true; again && list.length < n;) {
      again = false;
      for (const place of Object.keys(SPOTS)) if (list.length < n && from(place)) again = true;
    }
  };
  // the crabs first (they are the ones in your way), the gulls where there is still room
  fill(crabs, nCrabs, ['beach', 'meadow', 'terrace', rng() < 0.5 ? 'meadow' : 'terrace'], crabAt);
  fill(gulls, nGulls + (L.tier === 'medium' && L.size > 0.5 ? 1 : 0), ['terrace', 'meadow', 'beach'], gullAt);
  // each begins somewhere of its own on its round
  for (const c of crabs) c.start = rng();
  for (const g of gulls) { g.start = rng(); g.turn = rng() < 0.5 ? 1 : -1; }
  return { crabs, gulls };
}

/** The radius of the ring a gull flies over a patch r m across. */
const ringOf = (r) => Math.max(2.4, r * 0.8);

/** A point on the curve from a over c to b. */
function bez(a, c, b, u, out) {
  const v = 1 - u;
  out.x = v * v * a.x + 2 * v * u * c.x + u * u * b.x;
  out.y = v * v * a.y + 2 * v * u * c.y + u * u * b.y;
  out.z = v * v * a.z + 2 * v * u * c.z + u * u * b.z;
  return out;
}

export class Critters {
  /** level: groundAt and `critters` (above); P: the ASHORE constants. */
  constructor(level, P) {
    this.level = level;
    this.P = P;
    const list = level.critters || { crabs: [], gulls: [] }, C = P.critter;
    this.rng = mulberry32(0xc7ab);
    const between = ([lo, hi]) => lo + this.rng() * (hi - lo);
    this.between = between;
    // a crab: s, how far along its line it is (0-1); goal, the end it is walking to;
    // alert (0-1), claws up; snap (1 → 0), just after a bump; going, its speed now (m/s, signed along the line)
    this.crabs = list.crabs.map((c) => {
      const o = { ...c, len: Math.hypot(c.bx - c.ax, c.bz - c.az), s: c.start ?? 0.5, goal: (c.start ?? 0.5) < 0.5 ? 1 : 0, state: 'walk', t: 0, alert: 0, snap: 0, going: 0, side: 1, x: 0, z: 0 };
      this.placeCrab(o);
      return o;
    });
    // a gull: a, where it is on its ring; R and h, the ring's radius and height now (they
    // ease back after a dive); state 'circle' | 'warn' | 'dive'; yaw and pitch, how it flies
    this.gulls = list.gulls.map((g) => {
      const ring = ringOf(g.r);
      const o = { ...g, ring, R: ring, h: C.gull.height, a: (g.start ?? 0) * TAU, turn: g.turn || 1, state: 'circle', t: 0, wait: between(C.gull.wait), u: 0, dur: 1, hit: false,
        px: 0, py: 0, pz: 0, hx: 0, hz: 0, yaw: 0, pitch: 0, from: { x: 0, y: 0, z: 0 }, via: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, dx: 0, dz: 0, asleep: false };
      this.placeGull(o);
      return o;
    });
    this.grace = 0;
    this.ev = { bumped: null, swooped: null, cry: null };
    this._p = { x: 0, y: 0, z: 0, far: 0 };
    this._q = { x: 0, y: 0, z: 0 };
  }

  placeCrab(c) {
    c.x = lerp(c.ax, c.bx, c.s); c.z = lerp(c.az, c.bz, c.s);
    const h = this.level.groundAt(c.x, c.z);
    if (Number.isFinite(h)) c.y = h;
  }

  /** A circling gull's place on its ring, and the way it faces. */
  placeGull(g) {
    const x = g.x + Math.cos(g.a) * g.R, z = g.z + Math.sin(g.a) * g.R;
    g.px = x; g.py = g.y + g.h + Math.sin(g.a * 2.3 + g.start * 9) * 0.35; g.pz = z;
    g.yaw = Math.atan2(-Math.sin(g.a) * g.turn, Math.cos(g.a) * g.turn);
    g.pitch = 0;
  }

  /** Is the explorer on gull g's patch (on the ground there, or just over it)? */
  onPatch(g, p) { return Math.hypot(p.x - g.x, p.z - g.z) < g.r && Math.abs(p.y - g.y) < BAND; }

  /**
   * One frame, after the controller has moved (ctl: null and they keep their
   * own company). opts: { night (0-1): gulls roost in the dark; quiet: nothing
   * bumps or swoops (a race is on) }. Returns what happened (the same object
   * each time): bumped (the crab that bumped you), swooped (the gull that
   * did), cry (a gull about to dive).
   */
  update(dt, ctl, opts = {}) {
    const ev = this.ev, C = this.P.critter, p = ctl?.pos || null, quiet = !!opts.quiet;
    ev.bumped = ev.swooped = ev.cry = null;
    this.grace -= dt;
    for (const c of this.crabs) this.stepCrab(c, dt, ctl, p, quiet, C);
    const dark = (opts.night || 0) > C.gull.night;
    for (const g of this.gulls) this.stepGull(g, dt, ctl, p, quiet || dark, dark, C);
    return ev;
  }

  stepCrab(c, dt, ctl, p, quiet, C) {
    const K = C.crab, s0 = c.s;
    let near = false, want = c.goal;
    if (p && !quiet && Math.abs(p.y - c.y) < BAND) {
      toSegment(p.x, p.z, c.ax, c.az, c.bx, c.bz, _seg);
      near = _seg.d < K.wary;
      if (near) { want = _seg.s; c.side = (p.x - c.x) * (c.bz - c.az) - (p.z - c.z) * (c.bx - c.ax) > 0 ? 1 : -1; }
    }
    const busy = c.state === 'flee' || c.state === 'sulk';
    c.alert += ((near && !busy ? 1 : 0) - c.alert) * Math.min(1, dt * 7);
    c.snap = Math.max(0, c.snap - dt * 1.6);
    const walk = (to, speed) => {
      const step = (speed * dt) / (c.len || 1), d = to - c.s;
      c.s = Math.abs(d) <= step ? to : c.s + Math.sign(d) * step;
      return c.s === to;
    };
    if (c.state === 'flee') {
      if (walk(c.goal, K.speed * K.flee)) { c.state = 'sulk'; c.t = K.sulk; }
    } else if (c.state === 'sulk') {
      if ((c.t -= dt) <= 0) { c.state = 'rest'; c.t = 0; }
    } else if (near) {
      // in your way: across to where you would cross its line
      c.state = 'walk';
      walk(want, K.speed);
    } else if (c.state === 'rest') {
      if ((c.t -= dt) <= 0) { c.state = 'walk'; c.goal = c.s < 0.5 ? 1 : 0; }
    } else if (walk(c.goal, K.speed * 0.6)) { c.state = 'rest'; c.t = this.between(K.rest); }
    c.going = dt > 0 ? ((c.s - s0) * c.len) / dt : 0;
    this.placeCrab(c);
    // a bump: you are on it, with your feet no higher than its back
    if (!ctl || quiet || busy || this.grace > 0) return;
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d > K.touch || p.y > c.y + K.over || p.y < c.y - 0.9) return;
    // back the way you came, if you were coming; else straight away from it
    let kx = dx, kz = dz, kl = d;
    if (kl < 0.05) { kx = -Math.sin(ctl.yaw); kz = -Math.cos(ctl.yaw); kl = 1; }
    ctl.knock(kx / kl, kz / kl, C.push, C.hop, C.reel);
    this.grace = C.grace;
    c.snap = 1;
    c.state = 'flee';
    // off to the end further from you
    c.goal = toSegment(p.x, p.z, c.ax, c.az, c.bx, c.bz, _seg).s < 0.5 ? 1 : 0;
    this.ev.bumped = c;
  }

  stepGull(g, dt, ctl, p, quiet, dark, C) {
    const K = C.gull;
    g.asleep = dark;
    if (g.state === 'dive') {
      g.u += dt / g.dur;
      const u = Math.min(1, g.u), next = bez(g.from, g.via, g.to, Math.min(1, u + 0.02), this._q), at = bez(g.from, g.via, g.to, u, this._p);
      g.px = at.x; g.py = at.y; g.pz = at.z;
      if (u < 0.98) {
        g.yaw = Math.atan2(next.x - at.x, next.z - at.z);
        g.pitch = Math.atan2(next.y - at.y, Math.hypot(next.x - at.x, next.z - at.z) || 1e-6);
      }
      // a bump: it reaches you, still on its patch
      if (ctl && !g.hit && !quiet && this.grace <= 0 && this.onPatch(g, p) && Math.hypot(at.x - p.x, at.y - (p.y + CHEST), at.z - p.z) < K.touch) {
        ctl.knock(g.dx, g.dz, C.push, C.hop, C.reel);
        this.grace = C.grace;
        g.hit = true;
        this.ev.swooped = g;
      }
      if (g.u >= 1) { this.rejoin(g); g.wait = this.between(K.wait); }
      return;
    }
    const here = !!p && !quiet && this.onPatch(g, p);
    if (g.state === 'warn') {
      // it hangs in the air behind you (as the middle of its patch sees you), looking down
      if (here) {
        const e = this.inward(g, p, this._p), D = clamp(g.r + 1.2 - e.far, 2.2, 4.5);
        g.hx = p.x - e.x * D; g.hz = p.z - e.z * D;
      }
      const top = this.level.groundAt(g.hx, g.hz), k = 1 - Math.exp(-5 * dt);
      g.px += (g.hx - g.px) * k; g.pz += (g.hz - g.pz) * k;
      g.py += (Math.max(g.y + K.height, (Number.isFinite(top) ? top : 0) + 2) - g.py) * k;
      if (p) g.yaw = Math.atan2(p.x - g.px, p.z - g.pz);
      g.pitch = -0.5;
      if ((g.t += dt) < K.warn) return;
      if (!here) { this.rejoin(g); g.wait = 2; return; }
      // down through where you stand now, and up again over the middle of the patch
      const e = this.inward(g, p, this._p), aim = { x: p.x, y: p.y + CHEST, z: p.z };
      const D = Math.max(2, Math.hypot(aim.x - g.px, aim.z - g.pz));
      g.from.x = g.px; g.from.y = g.py; g.from.z = g.pz;
      g.to.x = aim.x + e.x * D; g.to.y = g.y + K.height; g.to.z = aim.z + e.z * D;
      for (const k2 of ['x', 'y', 'z']) g.via[k2] = 2 * aim[k2] - (g.from[k2] + g.to[k2]) / 2;
      g.dx = e.x; g.dz = e.z;
      g.dur = (Math.hypot(aim.x - g.px, aim.y - g.py, aim.z - g.pz) + Math.hypot(g.to.x - aim.x, g.to.y - aim.y, g.to.z - aim.z)) / K.dive;
      g.state = 'dive'; g.u = 0; g.hit = false;
      return;
    }
    // round its ring
    const k = Math.min(1, dt * 1.2);
    g.R += (g.ring - g.R) * k; g.h += (K.height - g.h) * k;
    g.a += (g.turn * K.speed * dt) / Math.max(1, g.R);
    this.placeGull(g);
    if (here && (g.wait -= dt) <= 0) { g.state = 'warn'; g.t = 0; g.hx = g.px; g.hz = g.pz; this.ev.cry = g; }
  }

  /**
   * The way a gull bumps whoever stands at p: towards the middle of its patch
   * (from near the middle, the way the gull is looking). Fills `out` with the
   * unit vector (x, z) and how far from the middle p is (far).
   */
  inward(g, p, out) {
    let x = g.x - p.x, z = g.z - p.z;
    const far = Math.hypot(x, z);
    if (far < MIDDLE) { x = p.x - g.px; z = p.z - g.pz; }
    const l = Math.hypot(x, z) || 1;
    out.x = x / l; out.z = z / l; out.far = far;
    if (l === 1 && !x && !z) out.x = 1;
    return out;
  }

  /** Back onto its round from wherever it is. */
  rejoin(g) {
    const x = g.px - g.x, z = g.pz - g.z;
    g.state = 'circle';
    g.a = Math.atan2(z, x); g.R = Math.hypot(x, z); g.h = g.py - g.y;
    g.turn = x * Math.cos(g.yaw) - z * Math.sin(g.yaw) > 0 ? 1 : -1;
  }
}
