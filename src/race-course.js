// Where a sea race against the rival captain can be sailed: the water it may use, the
// course of buoys laid in it (planCourse), each kind of race's course (layCourse) and
// where a rematch taken from a port's board starts (rematchStart). race.js runs the race,
// rival.js says when there is one.
// Pure: no three.js and no DOM, so tools/check.mjs lays every port's courses in Node.
import { WORLD_HALF } from './config.js';
import { lerp, clamp, wrapAngle, TAU } from './util.js';
import { bandAt, seaAt } from './sea-zones.js';

export const NO_GO = 0.95; // a target closer than this to the wind's source has to be tacked to

const GATE_R = 24;
const EDGE = WORLD_HALF - 500;

/** Open water a race can use: clear of land, rocks and the edge, and of rough water and home waters too. */
function clearAt(world, x, z, rad = 30) {
  return Math.abs(x) < EDGE && Math.abs(z) < EDGE && world.heightAt(x, z) < -6 && !world.rockHit(x, z, rad) && raceWater(x, z);
}
const seaHere = {};
/** Races (and the kraken's trench, rival.js) keep out of rough water, where the sea would decide them, and out of home waters. */
export function raceWater(x, z) {
  return seaAt(x, z, seaHere).rough === 0 && bandAt(x, z) !== 'home';
}

/**
 * The Deep, Sable's trench: the emptiest water on the chart, { x, z, r }, worked out from the world alone.
 * The kraken rises there (rival.js) and the lip of the Deep is at its edge (dive-rules.js).
 */
export function trenchOf(world) {
  let best = null;
  for (let x = -WORLD_HALF + 1100; x <= WORLD_HALF - 1100; x += 300) for (let z = -WORLD_HALF + 1100; z <= WORLD_HALF - 1100; z += 300) {
    let room = Infinity;
    for (const I of world.islands) room = Math.min(room, Math.hypot(I.x - x, I.z - z) - I.bound);
    for (const F of world.reefs) room = Math.min(room, Math.hypot(F.x - x, F.z - z) - F.bound);
    if (world.wreck) room = Math.min(room, Math.hypot(world.wreck.x - x, world.wreck.z - z) - world.wreck.bound);
    // …that is neither rough water nor home waters, anywhere in the trench (300 m: the most its r can be)
    if ([[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300]].some(([ox, oz]) => !raceWater(x + ox, z + oz))) continue;
    if (!best || room > best.room) best = { x, z, room };
  }
  return best && { x: best.x, z: best.z, r: clamp(best.room - 120, 220, 300) };
}

/** Is the water open from A to B? `fan` also checks the diamond a tacking boat sails in. */
function legClear(world, A, B, fan = false) {
  const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1;
  const px = -dz / L, pz = dx / L;
  const n = Math.max(1, Math.ceil(L / 25));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = A.x + dx * t, z = A.z + dz * t;
    if (!clearAt(world, x, z)) return false;
    if (fan && i % 2 === 0) {
      const w = Math.min(t, 1 - t) * L * 0.6;
      for (const k of [-1, -0.5, 0.5, 1]) if (w > 20 && !clearAt(world, x + px * w * k, z + pz * w * k)) return false;
    }
  }
  return true;
}

/**
 * Lay a race course in open water near `from`. Every leg is clear of land,
 * rocks and the world's edge, of rough water and of home waters (sea-zones.js),
 * and every buoy stands well off any island.
 * opts: { legs, legLen: [min, max], heading (preferred first leg), windAngle,
 *   rng, upwind (with 3+ legs, the second is a beat to windward),
 *   finish ({ x, z }: the last buoy goes exactly here) }
 * Returns { start: { x, z, heading }, gates: [{ x, z, r }], length } or null.
 * Deterministic for a given rng.
 */
export function planCourse(world, from, opts = {}) {
  const rng = opts.rng || Math.random;
  const legs = Math.max(1, opts.legs || 1);
  const [lmin, lmax] = opts.legLen || [450, 750];
  const src = (opts.windAngle ?? 0) + Math.PI;
  const beat = opts.upwind && legs >= 3 ? 1 : -1; // which leg has to be tacked
  const fin = opts.finish || null;
  const offWind = (h) => Math.abs(wrapAngle(h - src));
  const turn = () => 0.87 + rng() * 1.4;          // 50-130 degrees between legs

  for (let t = 0; t < 120; t++) {
    // the start: where asked, or a little way off if that spot is no good
    const ja = rng() * TAU, jd = t === 0 ? 0 : rng() * (40 + t * 6);
    const S = { x: from.x + Math.cos(ja) * jd, z: from.z + Math.sin(ja) * jd };

    const pts = [];
    if (legs === 1 && fin) pts.push({ x: fin.x, z: fin.z });
    else {
      const base = opts.heading ?? rng() * TAU;
      let h = base + (opts.heading != null ? (rng() - 0.5) * (0.5 + Math.min(1, t / 40) * 2.6) : 0);
      const hs = [];
      if (beat === 1) {
        // choose the beat first, then a first leg that reaches across the wind into it
        const hb = src + (rng() - 0.5) * 0.8, tn = 1.4 + rng() * 0.85;
        const a = hb + tn, b = hb - tn;
        if (opts.heading != null) h = Math.abs(wrapAngle(a - base)) < Math.abs(wrapAngle(b - base)) ? a : b;
        else h = rng() < 0.5 ? a : b;
        hs.push(h, hb);
      } else {
        // never start dead upwind: both boats should get moving at "Go"
        const o = wrapAngle(h - src);
        if (Math.abs(o) < 1.0) h = src + (o >= 0 ? 1 : -1) * (1.05 + rng() * 0.3);
        hs.push(h);
      }
      while (hs.length < legs) {
        const prev = hs[hs.length - 1], tn = turn(), sg = rng() < 0.5 ? 1 : -1;
        // of the two ways to turn, take the one that can be sailed without tacking
        const a = prev + sg * tn, b = prev - sg * tn;
        hs.push(offWind(a) >= 1.0 || offWind(a) >= offWind(b) ? a : b);
      }
      let x = S.x, z = S.z;
      const n = fin ? legs - 1 : legs;
      for (let i = 0; i < n; i++) {
        const len = lerp(lmin, lmax, rng()) * (i === beat ? 0.7 : 1);
        x += Math.sin(hs[i]) * len; z += Math.cos(hs[i]) * len;
        pts.push({ x, z });
      }
      if (fin) {
        const last = pts[pts.length - 1], d = Math.hypot(fin.x - last.x, fin.z - last.z);
        if (d < lmin * 0.4 || d > lmax * 2) continue;
        pts.push({ x: fin.x, z: fin.z });
      }
    }

    // ---- is it all open water?
    const g0 = pts[0];
    const heading = Math.atan2(g0.x - S.x, g0.z - S.z);
    const px = -Math.cos(heading), pz = Math.sin(heading);
    let ok = clearAt(world, S.x, S.z) && clearAt(world, S.x + px * 14, S.z + pz * 14) && clearAt(world, S.x - px * 14, S.z - pz * 14);
    let length = 0, A = S;
    for (let i = 0; ok && i < pts.length; i++) {
      const B = pts[i];
      const tacked = i === beat || offWind(Math.atan2(B.x - A.x, B.z - A.z)) < NO_GO;
      ok = legClear(world, A, B, tacked) && !world.rockHit(B.x, B.z, 60) &&
        world.islands.every((I) => Math.hypot(I.x - B.x, I.z - B.z) > I.bound + 120);
      length += Math.hypot(B.x - A.x, B.z - A.z);
      A = B;
    }
    if (!ok) continue;
    return { start: { x: S.x, z: S.z, heading }, gates: pts.map((p) => ({ x: p.x, z: p.z, r: GATE_R })), length };
  }
  return null;
}

// What each kind of race asks of its course.
export const COURSES = {
  sprint: { legs: 1, legLen: [520, 680] },
  buoys: { legs: 3, legLen: [380, 540], upwind: true },
  fog: { legs: 3, legLen: [300, 420] },
};

/** A course for a race of `kind` near `from` ({ x, z, heading }: the first leg goes that way if it can), or null. */
export function layCourse(world, kind, from, { windAngle, rng }) {
  for (let t = 0; t < 8; t++) {
    const course = planCourse(world, from, { ...COURSES[kind], heading: t ? undefined : from.heading, windAngle, rng });
    if (course) return course;
  }
  return null;
}

/** Deep water with nothing within `clear` of it, well inside the world's edge. */
export function openWater(world, x, z, clear) {
  if (Math.abs(x) > WORLD_HALF - 700 || Math.abs(z) > WORLD_HALF - 700) return false;
  if (world.islands.some((I) => Math.hypot(I.x - x, I.z - z) < I.bound + clear)) return false;
  if (world.reefs.some((F) => Math.hypot(F.x - x, F.z - z) < F.bound + clear * 0.5)) return false;
  if (world.wreck && Math.hypot(world.wreck.x - x, world.wreck.z - z) < world.wreck.bound + clear * 0.5) return false;
  return world.heightAt(x, z) < -8;
}

const OFF_PIER = [150, 220, 300]; // a rematch starts this far off the pier, at the first that is open
const PAST_HOME = 200;            // and from a port in home waters, this far past their edge
const LOOK = 0.2, LOOKS = 7;      // looking for a way out to it: a step to either side, and how many

/**
 * Where a rematch taken at `port` starts: { x, z, heading, out } or null. Off its pier; but no race is
 * sailed in home waters (raceWater), so from Port Haven it is out past their edge, the way the pier
 * faces or as near to that as there is open water, and the first leg goes on outwards. `out` says so.
 */
export function rematchStart(world, port) {
  const D = port.dock, off = (a, d) => ({ x: D.x + Math.cos(a) * d, z: D.z + Math.sin(a) * d });
  const at = OFF_PIER.map((d) => off(D.angle, d)).find((p) => openWater(world, p.x, p.z, 20));
  if (!at) return null;
  if (bandAt(at.x, at.z) !== 'home') return { ...at, heading: D.heading, out: false };
  for (let k = 0; k <= LOOKS * 2; k++) {
    const a = D.angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * LOOK;
    let d = OFF_PIER[0];
    while (d < WORLD_HALF && bandAt(off(a, d).x, off(a, d).z) === 'home') d += 25;
    const p = off(a, d + PAST_HOME);
    if (raceWater(p.x, p.z) && openWater(world, p.x, p.z, 60)) return { ...p, heading: Math.atan2(Math.cos(a), Math.sin(a)), out: true };
  }
  return null;
}
