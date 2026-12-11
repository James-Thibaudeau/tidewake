// The test diver (Phase 23): walks a dive site (dive-layout.js) as a careful
// person would, on the real controller with DIVE's numbers, the site's ladders
// (kelp stalks, anchor chains), bubble columns and currents (hazards.js) and the
// dial and the hose (dive-air.js), at any frame rate. From the anchor line it
// follows the way to the chest, stopping DIVE.air.stop s at every turn (turnsAt)
// and ducking into every bell on the way until the dial is full; at the chest it
// stops a moment, and then it goes back the way it came to the last bell (or the
// line). Off a slab it walks; up to one it climbs or is thrown; across a gap it
// hops where the footing ends; before a current it waits on its slab for the
// lull. It never runs. What lives there is there too (dive-creatures.js): before
// a jellyfish's line it waits for the gap, and it never stands on a moray's
// doorstep, because the way's stops are off it. tools/check.mjs holds every site
// to it: on its tier's air the dial never runs out. Pure JS (no three.js, no DOM).
import { DIVE } from '../config.js';
import { CharacterController } from './controller.js';
import { Hazards, inGust } from './hazards.js';
import { Ladders, ladderFrame, ladderGrip } from './ladders.js';
import { DiveAir, turnsAt } from './dive-air.js';
import { DiveLife } from './dive-creatures.js';
import { supportAt, footGap, nodeFoot } from './grove-layout.js';

/** A copy of a level whose colliders can be moved (crumbling coral) without touching the layout. */
const ownCopy = (L, life) => ({ ...L, _index: null, colliders: [...L.colliders, ...(life && L.life ? L.life.solids : [])].map((c) => ({ ...c, ...(c.c && { c: [...c.c] }), ...(c.min && { min: [...c.min], max: [...c.max] }) })) });

/**
 * The way there and back: the route to the chest, then back from it to the
 * last bell on the way (or the line), each step as { to, how, i }. `how`:
 * 'walk' (hops where the footing ends, as needed), 'ladder' up, 'launch' (a
 * bubble column) or 'down' (off a slab by its ladder or column: no hold
 * taken, no column ridden). A bubble column's mouth is left out going back.
 */
export function divePath(L) {
  const R = L.route, there = [];
  for (let i = 1; i < R.length; i++) there.push({ to: R[i], how: R[i].edge === 'ladder' ? 'ladder' : R[i].edge === 'launch' ? 'launch' : 'walk', i });
  const back = [], home = L.bells.length ? L.bells[L.bells.length - 1].at : 0;
  for (let i = R.length - 1; i > home; i--) {
    const from = R[i], to = R[i - 1];
    if (to.piece?.kind === 'vent') { back.push({ to: R[i - 2], how: 'down', i: i - 2 }); i--; continue; }
    back.push({ to, how: from.edge === 'ladder' || from.edge === 'launch' ? 'down' : 'walk', i: i - 1 });
  }
  return { there, back };
}

/**
 * Walk site L. opts: { tier (the gear: the site's own), fps (frames a
 * second), stop (s at each turn), life (false: nothing lives there), P }. Returns
 * { ok, errors, time, least (the least the dial showed, 0-1), out (it ran out),
 * setBacks, stats (bumps and snaps: by a jellyfish, by a moray; seen: the cards made) }.
 */
export function divePilot(L0, { tier = L0.tier, fps = 60, stop = DIVE.air.stop, life = true, P = DIVE } = {}) {
  const L = ownCopy(L0, life), dt = 1 / fps, errors = [];
  const ctl = new CharacterController(L, P), hz = new Hazards(L, P), lad = new Ladders(L, P), air = new DiveAir(L, P, tier);
  const live = life && L.life ? new DiveLife(L, P) : null, J = P.life.jelly;
  const stats = { jumps: 0, launches: 0, ladders: 0, waited: 0, stopped: 0, bells: 0, dodges: 0, bumps: 0, snaps: 0, held: 0, seen: [] };
  let t = 0, least = 1, out = false, setBacks = 0;
  const frame = (input) => {
    const ev = air.update(dt, ctl, input);
    if (ev.out) out = true;
    if (!lad.update(dt, ctl, input) && ctl.update(dt, input).jumped) stats.jumps++;
    if (hz.update(dt, ctl).launched) stats.launches++;
    if (live) {
      const lv = live.update(dt, ctl, { quiet: !!ctl.ladder });
      if (lv.bumped) stats.bumps++;
      if (lv.snapped) stats.snaps++;
      for (const k of lv.seen) stats.seen.push(k);
    }
    if (air.tether(ctl).setBack) setBacks++;
    least = Math.min(least, air.air / air.max);
    t += dt;
  };
  const still = (s) => { for (let k = 0; k < s * fps; k++) frame({}); };
  /**
   * A jellyfish's line a step or two ahead, walking (wx, wz) from p, that isn't clear for as long as crossing it
   * takes: wait for the gap. (Nearer than a step you are crossing already: on you go.)
   */
  const jellyAhead = (p, wx, wz) => {
    if (!live) return false;
    for (const l of live.lines) {
      if (Math.abs(p.y - l.y) > 1.2) continue;
      const ex = l.bx - l.ax, ez = l.bz - l.az, den = wx * ez - wz * ex;
      if (Math.abs(den) < 1e-6) continue;
      const q = ((l.ax - p.x) * ez - (l.az - p.z) * ex) / den, s = ((l.ax - p.x) * wz - (l.az - p.z) * wx) / den;
      if (q < J.touch + 0.35 || q > J.touch + 2.2 || s < -0.3 || s > 1.3) continue;
      if (!live.lineClear(l, s, (q + J.touch + 0.6) / P.walk + 0.4, J.touch + 0.45)) return true;
    }
    return false;
  };
  const S = L.spawn;
  ctl.teleport(S.x, S.y + 0.05, S.z, S.yaw || 0);
  const { there, back } = divePath(L);
  const R = L.route, turns = new Set(turnsAt(R, P));

  /** One step to node B by `how`. Returns what went wrong, or null. */
  const step = (A, B, how) => {
    // a current across this hop: wait on the slab for the lull (it has just blown itself out)
    const gust = hz.gusts.find((g) => inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2) && !inGust(g, ctl.pos.x, ctl.pos.y + 0.5, ctl.pos.z));
    if (gust && ctl.grounded) {
      for (let k = 0; k < 20 * fps && !(gust.state === 'calm' && gust.calm > P.gust.rest + P.gust.warn - 0.5); k++) { frame({}); stats.waited += dt; }
    }
    if (how === 'ladder') return climb(B);
    let held = 0, best = Infinity, stuck = 0, side = 0, dodge = 0;
    for (let k = 0; k < 30 * fps; k++) {
      const p = ctl.pos, d0 = Math.hypot(B.x - p.x, B.z - p.z);
      if (ctl.grounded && d0 < 0.7 && p.y - B.y > -0.25 && p.y - B.y < (B.piece ? 0.3 : 0.6)) return null;
      // (coral that gave way under you: carry on from the sand)
      if (ctl.grounded && d0 < 1.2 && B.piece?.crumble && hz.byId[B.piece.id]?.state !== 'solid' && p.y < B.y) return null;
      if (ctl.ladder) { frame({ stickY: -1 }); continue; } // (caught a stalk on the way down: slide)
      const launch = how === 'launch', to = launch && ctl.grounded ? A : B;
      const dx = to.x - p.x, dz = to.z - p.z, dl = Math.hypot(dx, dz) || 1;
      const ahead = Math.max(...[0.45, 0.7].map((s) => supportAt(L, p.x + (dx / dl) * s, p.z + (dz / dl) * s, p.y + 0.4)));
      const wall = B.y > p.y + P.stepUp && (B.piece ? footGap(nodeFoot(B), [[p.x, p.z]]) < 0.8 : d0 < 1.2);
      const jump = !launch && how !== 'down' && ctl.grounded && (wall || ahead < p.y - 0.5);
      if (jump) held = Math.round(0.4 * fps);
      const mouth = launch && to === A && dl < 0.15;
      if (ctl.grounded && !launch && jellyAhead(p, dx / dl, dz / dl)) { frame({}); stats.held += dt; continue; }
      if (d0 < best - 0.03) { best = d0; stuck = 0; } else if (ctl.grounded && !launch && (stuck += dt) > 0.6) { stuck = 0; dodge = 0.4; side = side > 0 ? -1 : 1; stats.dodges++; }
      let wx = dx / dl, wz = dz / dl;
      if (dodge > 0) { dodge -= dt; wx = 0.5 * dx / dl - side * 0.85 * dz / dl; wz = 0.5 * dz / dl + side * 0.85 * dx / dl; }
      frame({ wishX: mouth ? 0 : wx, wishZ: mouth ? 0 : wz, run: false, jumpPressed: jump, jumpHeld: held-- > 0 });
      if (setBacks) return `fell down a crack at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} and was set back`;
      if (out) return 'ran out of air';
    }
    const p = ctl.pos;
    return `stuck at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}, on the way to ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
  };

  /** Up a ladder (a stalk, a chain) to B: square up to its foot, then straight at it, up. */
  const climb = (B) => {
    const l = L.ladders.find((k) => k.id === B.ladder);
    if (!l) return `no ladder "${B.ladder}"`;
    const f = ladderFrame(l), g = ladderGrip(l, 0, P);
    let held = false;
    for (let k = 0; k < 40 * fps; k++) {
      const p = ctl.pos;
      if (ctl.ladder) { held = true; frame({ wishX: -f.nx, wishZ: -f.nz, stickY: 1 }); continue; }
      if (held) { if (ctl.grounded) break; frame({}); continue; }
      const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz);
      frame(d > 0.15 ? { wishX: dx / d, wishZ: dz / d } : { wishX: -f.nx, wishZ: -f.nz, stickY: 1 });
      if (out) return 'ran out of air';
    }
    if (!held) return `never took hold of ladder ${l.id}`;
    stats.ladders++;
    return Math.abs(ctl.pos.y - B.y) > 0.3 ? `ladder ${l.id} left the diver at ${ctl.pos.y.toFixed(1)} m, not ${B.y.toFixed(1)}` : null;
  };

  /** Arrived at route node `i`: a bell fills the dial; a turn is a stop (never on coral that gives way). */
  const arrive = (i, fill) => {
    const n = R[i];
    if (fill && n.bell) {
      for (let k = 0; k < 10 * fps && air.air < air.max - 1e-6; k++) frame({});
      stats.bells++;
    }
    if (turns.has(i) && !n.piece?.crumble && stop > 0) { still(stop); stats.stopped++; }
  };

  let from = R[0];
  for (const s of there) {
    const wrong = step(from, s.to, s.how);
    if (wrong) { errors.push(`to [${s.i}]: ${wrong}`); break; }
    arrive(s.i, true);
    from = s.to;
  }
  if (!errors.length) {
    still(1); // (opening the chest)
    for (const s of back) {
      const wrong = step(from, s.to, s.how);
      if (wrong) { errors.push(`back to [${s.i}]: ${wrong}`); break; }
      if (s !== back[back.length - 1]) arrive(s.i, false);
      from = s.to;
    }
  }
  if (out && !errors.some((e) => e.includes('air'))) errors.push('ran out of air');
  return { ok: !errors.length, errors, time: t, least, out, setBacks, stats };
}
