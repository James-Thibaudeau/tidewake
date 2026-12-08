// Air under water (Phase 23): the dial, air bells and the hose. A dive is a
// level (dive-layout.js) and the diver the on-foot controller with DIVE's
// numbers; these are the rules a dive adds to it.
//
//   the dial   full at the anchor line, running down at a second a second the
//              same at any depth; empty, the hose hauls you up (`out`), and
//              coming up costs nothing but the walk (surface, dive-rules.js)
//   air bells  level.bells [{ id, x, y, z, r }]: a pocket of air on floor y;
//              duck your helmet in (feet within DIVE.bell.y of its floor, within
//              its r of its middle) and the dial fills in DIVE.bell.fill s. The
//              last one you were in is where a fall sets you back
//   the hose   from the anchor line (level.line { x, y, z }) it reaches so far
//              (the gear's `reach`, m) and so deep (`depth`): past its reach it
//              goes taut and holds you there (`taut`, the first time a line),
//              and down a crack deeper than it reaches you are set back at the
//              last bell (`setBack`)
//   sinking    holding jump while falling sinks at DIVE.sink of the fall
//
// DiveAir.update runs before the controller each frame, as ladders and vines
// do; DiveAir.tether after it, as the level's bounds are kept. Also what a
// site's layout and the test diver measure with: where the way turns (turnsAt)
// and how long a stretch of it takes on foot (stretchTime). Pure JS (no
// three.js, no DOM), so the game and tools/check.mjs play by the same rules.
import { DIVE } from '../config.js';

/** The gear's numbers for a tier: { depth, reach, air, lamp }. */
const gear = (P, tier) => P.gear[Math.max(0, Math.min(P.gear.length - 1, tier | 0))];

/** Is a diver with feet at (x, y, z) in air bell b (its helmet in the pocket)? */
export function inBell(b, x, y, z, P = DIVE) {
  return Math.hypot(x - b.x, z - b.z) < (b.r ?? P.bell.r) && Math.abs(y - b.y) < P.bell.y;
}

/** The dial: how full (0-1) and whether it shows low. */
export function dial(air, max, P = DIVE) {
  const k = max > 0 ? Math.max(0, Math.min(1, air / max)) : 0;
  return { k, low: k < P.air.low };
}

/** How far out (m) from the anchor line, and how deep, the hose of `tier` lets a diver go. */
export const hoseFor = (tier, P = DIVE) => ({ reach: gear(P, tier).reach, depth: gear(P, tier).depth });

export class DiveAir {
  /**
   * level: line { x, y, z } (where you come down), bells, spawn; tier: the gear
   * worn (1-3). Starts with a full dial at the line.
   */
  constructor(level, P = DIVE, tier = 1) {
    this.level = level;
    this.P = P;
    this.tier = tier;
    const G = gear(P, tier);
    this.max = G.air;
    this.air = G.air;
    this.hose = { x: level.line.x, z: level.line.z, reach: G.reach, depth: G.depth };
    this.bells = level.bells || [];
    this.last = null;         // the last bell you were in (null: the line)
    this.out = false;         // the dial ran out: the hose hauls you up
    this.told = false;        // the hose's line has been said
    this.ev = { bell: null, filled: false, low: false, out: false, taut: false, tell: false, setBack: null };
  }

  /** Where a fall sets you back: the last bell's floor, or the foot of the line. */
  get back() { return this.last || this.level.spawn; }

  /**
   * One frame, before the controller. The dial runs down, or fills in a bell;
   * holding jump while falling sinks slowly. Returns what happened (the same
   * object each time): bell (the one you are in), filled (it just came full),
   * low (the dial shows low), out (it just ran out).
   */
  update(dt, ctl, input = {}) {
    const ev = this.ev, P = this.P, p = ctl.pos;
    ev.bell = null; ev.filled = false; ev.out = false; ev.taut = false; ev.tell = false; ev.setBack = null;
    if (this.out) { ev.low = true; return ev; }
    const b = this.bells.find((q) => inBell(q, p.x, p.y, p.z, P));
    if (b) {
      ev.bell = b;
      this.last = b;
      const was = this.air;
      this.air = Math.min(this.max, this.air + (this.max / P.bell.fill) * dt);
      ev.filled = was < this.max && this.air >= this.max;
    } else {
      this.air = Math.max(0, this.air - dt);
      if (this.air <= 0) { this.out = true; ev.out = true; }
    }
    ev.low = dial(this.air, this.max, P).low;
    // holding jump while falling: sink at half the speed
    if (!ctl.grounded && input.jumpHeld && ctl.vel.y < -P.maxFall * P.sink) ctl.vel.y = -P.maxFall * P.sink;
    return ev;
  }

  /**
   * After the controller: the hose. Past its reach it is taut and holds you
   * there, taking the speed you had outward (walking along its edge or back in
   * is as ever); below its depth you are set back at the last bell. Fills this
   * frame's ev (taut, tell the first time, setBack) and returns it.
   */
  tether(ctl) {
    const ev = this.ev, h = this.hose, p = ctl.pos, v = ctl.vel;
    const dx = p.x - h.x, dz = p.z - h.z, r = Math.hypot(dx, dz);
    if (r > h.reach) {
      const nx = dx / r, nz = dz / r;
      p.x = h.x + nx * h.reach; p.z = h.z + nz * h.reach;
      const out = v.x * nx + v.z * nz;
      if (out > 0) { v.x -= nx * out; v.z -= nz * out; }
      ev.taut = true;
      if (!this.told) { this.told = true; ev.tell = true; }
    }
    if (p.y < -h.depth - this.P.hose.under) {
      const b = this.back;
      ctl.teleport(b.x, b.y + 0.05, b.z, ctl.yaw);
      ev.setBack = b;
    }
    return ev;
  }
}

// ------------------------------------------------- what a stretch of the way takes
/** The plan's heading (radians) from node a to node b. */
const heading = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);

/**
 * Where the way turns: the indices of the nodes (not the first nor the last)
 * at which it bends by more than P.air.turn, in plan. A node nearer than half
 * a metre to the next is the same place (a step onto a piece's edge).
 */
export function turnsAt(nodes, P = DIVE) {
  const out = [];
  for (let i = 1; i < nodes.length - 1; i++) {
    const a = nodes[i - 1], b = nodes[i];
    let j = i + 1;
    while (j < nodes.length - 1 && Math.hypot(nodes[j].x - b.x, nodes[j].z - b.z) < 0.5) j++;
    const c = nodes[j];
    if (Math.hypot(b.x - a.x, b.z - a.z) < 0.5 || Math.hypot(c.x - b.x, c.z - b.z) < 0.5) continue;
    const d = Math.abs(Math.atan2(Math.sin(heading(b, c) - heading(a, b)), Math.cos(heading(b, c) - heading(a, b))));
    if (d > P.air.turn) out.push(i);
  }
  return out;
}

/**
 * How long (s) a diver who stops P.air.stop s at every turn takes over the
 * stretch of the way `nodes` (route nodes: { x, y, z, edge, ladder, crack }),
 * a little on the slow side: the walk at 80% of walking pace, a second more for
 * each hop, a ladder at its pace, a bubble column's throw, and a current's
 * whole round (you may have to wait for it). What a site's air is laid out by;
 * the test diver measures it for real.
 */
export function stretchTime(nodes, P = DIVE) {
  let t = turnsAt(nodes, P).length * P.air.stop;
  for (let i = 1; i < nodes.length; i++) {
    const A = nodes[i - 1], B = nodes[i], d = Math.hypot(B.x - A.x, B.z - A.z);
    t += d / (P.walk * 0.8);
    if (B.edge === 'ladder' || A.edge === 'ladder-down') t += Math.abs(B.y - A.y) / P.ladder.up + 1;
    else if (B.edge === 'launch') t += 3;
    else if (B.edge === 'jump' || B.edge === 'drop') t += 1 + Math.max(0, A.y - B.y) / P.maxFall;
    if (B.current) t += P.gust.rest + P.gust.warn + P.gust.blow;
  }
  return t;
}
