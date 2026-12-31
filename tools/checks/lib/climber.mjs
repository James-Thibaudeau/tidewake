// The test climber: the real controller, steered by a simple pilot along a level's route.
import { load } from './source.mjs';

/**
 * A test climber: the real controller, steered by a simple pilot from node to
 * node of a route. It walks, runs at wide gaps, and jumps at a ledge too high
 * to step onto or where the footing ends. Returns
 * (level, nodes, label, errors, tries = 1) => seconds taken; problems go into
 * `errors`. With tries > 1 a missed hop is tried again from its start at the
 * other pace (walk ↔ run), as a player would; stats.retries counts them.
 * `level` needs groundAt, colliders and pieces (with footprints). Its vents
 * and crumbling pieces (hazards.js) work as in the game: on a 'launch' edge
 * the climber steps into the vent's mouth and pushes for the ledge all the
 * way up; crumbling pieces fall if it dawdles. Ice slides under it and gusts
 * push it as they do you: before a hop that a gust blows across it waits on
 * the rest for the gust to die away (stats.gusts, stats.waited). Caught on a
 * rail or a corner, it steps aside for a moment (stats.dodges). A level's
 * crabs and gulls (critters.js) are about as in the game, and bump it back
 * when it walks into them (stats.bumps, stats.swoops). A node reached by a
 * ladder (`edge: 'ladder'`, `ladder: id`) it climbs, or slides down from its
 * head (stats.ladders). A node reached by a boulder (`edge: 'push'`,
 * `boulder: id`) it gets to by pushing that boulder to its seat (stats.pushes);
 * the hop onto it is the next node. A node reached by a vine (`edge: 'vine'`,
 * `vine: id`) it gets to by jumping at that vine (or hanging on it already,
 * from the vine before), never touching the stick, and letting go a moment
 * into the stretch that takes it across (stats.vines).
 */
export async function testClimber() {
  const { footGap, nodeFoot, supportAt } = await load('ashore/grove-layout.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { Hazards, inGust } = await load('ashore/hazards.js');
  const { Critters } = await load('ashore/critters.js');
  const { Ladders, ladderFrame, ladderGrip } = await load('ashore/ladders.js');
  const { Swims, swimFrame, swimAt } = await load('ashore/swim.js');
  const { Boulders } = await load('ashore/boulders.js');
  const { Vines, vineFlight, vineLands } = await load('ashore/vines.js');
  const { ASHORE } = await load('config.js');
  /**
   * A vine step: to node B by the vine it names (`edge: 'vine'`). Straight at it from where it stands, a jump
   * where the ground ends, and it hangs there without pumping; a tenth of a second into the stretch in which
   * letting go takes it across (vineFlight tries each moment), it lets go, and holds the stick the way it is
   * going. Ends on the next vine, or on its feet at B. Returns what went wrong, or null; `clock.t` runs on.
   */
  const swingOn = (L, ctl, vs, B, clock) => {
    const st = vs.get(B.vine);
    if (!st) return `no vine "${B.vine}" on this level`;
    const v = st.v;
    let held = false, good = 0, wet = false;
    for (let k = 0; k < 60 * 30; k++) {
      const H = ctl.vine, p = ctl.pos;
      let input;
      if (H && H.v === v) {
        held = true;
        good = vineLands(v, H.dir, vineFlight(L, ASHORE, v, st.a, st.w, H.dir)) ? good + 1 : 0;
        // (a vine that has to be pumped: lean the way it is going until letting go will do)
        const lean = v.pump ? Math.sign(st.w || H.dir) : 0;
        input = good >= 6 ? { jumpPressed: true, wishX: v.dx * H.dir, wishZ: v.dz * H.dir } : { wishX: v.dx * lean, wishZ: v.dz * lean };
      } else if (H) break; // (on the next vine)
      else if (held) { if (ctl.grounded) break; input = { wishX: v.dx, wishZ: v.dz }; }
      else input = { wishX: v.dx, wishZ: v.dz, jumpHeld: true, jumpPressed: ctl.grounded && supportAt(L, p.x + v.dx * 0.4, p.z + v.dz * 0.4, p.y + 0.4) < p.y - 0.5 };
      if (!vs.update(1 / 60, ctl, input) && ctl.update(1 / 60, input).splashed) { wet = true; break; }
      clock.t += 1 / 60;
    }
    if (!held) return `the climber never caught vine ${v.id}${wet ? ' (it fell in the water)' : ''}`;
    if (wet) return `the climber let go of vine ${v.id} and fell in the water`;
    if (v.next != null) { if (ctl.vine?.v.id !== v.next) return `from vine ${v.id} the climber didn't catch vine ${v.next}`; }
    else if (ctl.vine || !ctl.grounded) return `the climber is still on vine ${v.id}, or in the air, after 30 s`;
    else if (Math.hypot(B.x - ctl.pos.x, B.z - ctl.pos.z) > 2.5 || Math.abs(ctl.pos.y - B.y) > 0.5) return `vine ${v.id} left the climber at ${ctl.pos.x.toFixed(1)}, ${ctl.pos.y.toFixed(1)}, ${ctl.pos.z.toFixed(1)}, not near ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
    climb.stats.vines++;
    return null;
  };
  /**
   * A push step: node B is reached by pushing the boulder it names to its seat (`edge: 'push'`). Round behind
   * it, onto its line, and lean into it along its groove; at a bend, round behind it again. One that goes on by
   * itself (off an edge, a block of ice) is left to. Returns what went wrong, or null; `clock.t` runs on.
   */
  const shove = (L, ctl, bo, B, clock) => {
    const st = bo.get(B.boulder);
    if (!st) return `no boulder "${B.boulder}" on this level`;
    const far = st.b.r + ASHORE.radius + 0.02;
    for (let k = 0; k < 60 * 40 && !st.home; k++) {
      const p = ctl.pos;
      let input = {};
      if (!st.falling && !st.sliding) {
        const t = bo.heading(st, 1);
        if (!t) return `boulder ${st.b.id} can't be pushed on from ${st.s.toFixed(1)} m along its groove`;
        const tx = t.x, tz = t.z, dx = st.x - tx * far - p.x, dz = st.z - tz * far - p.z, d = Math.hypot(dx, dz) || 1;
        const off = Math.abs((p.x - st.x) * -tz + (p.z - st.z) * tx), behind = (st.x - p.x) * tx + (st.z - p.z) * tz > 0;
        input = off < 0.45 && behind ? { wishX: tx, wishZ: tz } : { wishX: dx / d, wishZ: dz / d };
      }
      ctl.update(1 / 60, bo.update(1 / 60, ctl, input).input);
      clock.t += 1 / 60;
    }
    if (!st.home) return `the climber couldn't push boulder ${st.b.id} to its seat (after 40 s it is ${st.s.toFixed(1)} m along a groove of ${st.G.len.toFixed(1)})`;
    climb.stats.pushes++;
    return null;
  };
  /**
   * A ladder step: to node B by the ladder it names (`edge: 'ladder'`). Up: walk into its foot, the stick at
   * it, and climb until it sets you down at its head. Down: at its head take the way down that is offered,
   * and slide. Returns what went wrong, or null; `clock.t` runs on.
   */
  const rungs = (L, ctl, lad, B, clock) => {
    const l = (L.ladders || []).find((k) => k.id === B.ladder);
    if (!l) return `no ladder "${B.ladder}" on this level`;
    const f = ladderFrame(l), down = B.y < ctl.pos.y - 0.5, g = ladderGrip(l, 0, ASHORE);
    let held = false;
    for (let k = 0; k < 60 * 25; k++) {
      const p = ctl.pos;
      let input;
      if (ctl.ladder) { held = true; input = down ? { stickY: -1 } : { wishX: -f.nx, wishZ: -f.nz, stickY: 1 }; }
      else if (held) { if (ctl.grounded) break; input = {}; }
      else if (down) {
        // to the top spot, then the prompt
        const dx = l.top.x - p.x, dz = l.top.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.25 && ctl.grounded) { if (lad.headAt(ctl) !== l) return `the way down ladder ${l.id} isn't offered at its head`; lad.mount(ctl, l); continue; }
        input = { wishX: dx / (d || 1), wishZ: dz / (d || 1) };
      } else {
        // square up to the foot, then straight at it
        const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz);
        input = d > 0.15 ? { wishX: dx / d, wishZ: dz / d } : { wishX: -f.nx, wishZ: -f.nz, stickY: 1 };
      }
      if (!lad.update(1 / 60, ctl, input)) ctl.update(1 / 60, input);
      clock.t += 1 / 60;
    }
    if (!held) return `the climber never took hold of ladder ${l.id}`;
    if (ctl.ladder || !ctl.grounded) return `the climber is still on ladder ${l.id}, or in the air, after 25 s`;
    if (Math.hypot(B.x - ctl.pos.x, B.z - ctl.pos.z) > 0.7 || Math.abs(ctl.pos.y - B.y) > 0.3) return `ladder ${l.id} left the climber at ${ctl.pos.x.toFixed(1)}, ${ctl.pos.y.toFixed(1)}, ${ctl.pos.z.toFixed(1)}, not at ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
    climb.stats.ladders++;
    return null;
  };
  /**
   * A waterfall to swim up: to node B by the one it names (`edge: 'swim'`, `swim: id`), wading to its foot along its
   * way, then the stick at it until it sets you down over the lip. Returns what went wrong, or null; `clock.t` runs on.
   */
  const upstream = (L, ctl, sw, B, clock) => {
    const l = (L.swims || []).find((k) => k.id === B.swim);
    if (!l) return `no fall "${B.swim}" to swim up on this level`;
    const f = swimFrame(l), way = [...(l.way || []), ...[swimAt(l, l.y0, 0, ASHORE)].map((p) => [p.x, p.z])];
    let k = 0, held = false;
    for (let n = 0; n < 60 * 40; n++) {
      const p = ctl.pos;
      let input = { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1 };
      if (ctl.swim) held = true;
      else if (held) { if (ctl.grounded) break; input = {}; }
      else if (k < way.length) {
        const dx = way[k][0] - p.x, dz = way[k][1] - p.z, d = Math.hypot(dx, dz);
        if (d < 0.25) k++;
        input = { wishX: dx / (d || 1), wishZ: dz / (d || 1) };
      }
      if (!sw.update(1 / 60, ctl, input) && ctl.update(1 / 60, input)?.splashed) return `the climber went under on the way to fall ${l.id}`;
      clock.t += 1 / 60;
    }
    if (!held) return `the climber never took to the water at fall ${l.id}`;
    if (ctl.swim || !ctl.grounded || Math.hypot(B.x - ctl.pos.x, B.z - ctl.pos.z) > 0.7 || Math.abs(ctl.pos.y - B.y) > 0.3) return `fall ${l.id} left the climber at ${ctl.pos.x.toFixed(1)}, ${ctl.pos.y.toFixed(1)}, ${ctl.pos.z.toFixed(1)}, not at ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
    climb.stats.swims++;
    return null;
  };
  const climb = (L, nodes, label, errors, tries = 1) => {
    const ctl = new CharacterController(L, ASHORE);
    const hz = new Hazards(L, ASHORE);
    const lad = new Ladders(L, ASHORE);
    const sw = new Swims(L, ASHORE);
    const bo = new Boulders(L, ASHORE);
    const vs = new Vines(L, ASHORE);
    const cr = L.critters ? new Critters(L, ASHORE) : null;
    const critters = () => { const ev = cr?.update(1 / 60, ctl); if (ev?.bumped) climb.stats.bumps++; if (ev?.swooped) climb.stats.swoops++; };
    ctl.teleport(nodes[0].x, nodes[0].y + 0.05, nodes[0].z, 0);
    let t = 0;
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i], wide = footGap(nodeFoot(A), nodeFoot(B)) > 1.5;
      const what = `${label}[${i}] ${A.piece?.kind || 'ground'}→${B.piece?.kind || 'ground'}`;
      // by a ladder, up or down (ladders.js)
      if (B.edge === 'ladder') {
        const clock = { t }, wrong = rungs(L, ctl, lad, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // up a waterfall (swim.js)
      if (B.edge === 'swim') {
        const clock = { t }, wrong = upstream(L, ctl, sw, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // by a vine (vines.js)
      if (B.edge === 'vine') {
        const clock = { t }, wrong = swingOn(L, ctl, vs, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // by pushing a boulder to its seat (boulders.js)
      if (B.edge === 'push') {
        const clock = { t }, wrong = shove(L, ctl, bo, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // a gust blows across this hop: `first` if it is the hop off the rest, where you wait
      const gust = hz.gusts.find((g) => g.hops && inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2));
      const first = gust && A.piece?.id === gust.from;
      if (gust) climb.stats.gusts++;
      if (B.piece?.tag === 'ice') climb.stats.ice++;
      let problem = null;
      for (let attempt = 0; attempt < tries; attempt++) {
        if (attempt) { climb.stats.retries++; hz.reset(); ctl.teleport(A.x, A.y + 0.05, A.z, 0); }
        const run = attempt % 2 ? !wide : wide;
        problem = null;
        let held = 0, best = Infinity, still = 0, side = 0, dodge = 0;
        // wait for the lull: set off just after the gust has died away (on a second try, from the rest again)
        let wait = !!gust && (first || attempt > 0);
        for (let k = 0; ; k++) {
          if (wait && gust.state === 'calm' && gust.calm > ASHORE.gust.rest + ASHORE.gust.warn - 0.5) wait = false;
          if (wait) { ctl.update(1 / 60, {}); hz.update(1 / 60, ctl); critters(); t += 1 / 60; climb.stats.waited += 1 / 60; if (k > 60 * 20) wait = false; continue; }
          const p = ctl.pos, d0 = Math.hypot(B.x - p.x, B.z - p.z), d = d0 || 1;
          // a spot on the ground counts if you're on something just above it (a bridge's end, say; or where you stand already)
          if (ctl.grounded && d0 < 0.7 && p.y - B.y > -0.25 && p.y - B.y < (B.piece ? 0.25 : 0.6)) break;
          if (k > 60 * 25) { problem = `the climber got stuck at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; break; }
          if (p.y < Math.min(A.y, B.y) - 2.5) { problem = `the climber fell (to ${p.y.toFixed(1)} m)`; break; }
          // a launch: into the vent's mouth, then pushing for the ledge all the way up, as a player would
          const launch = B.edge === 'launch';
          const to = launch && ctl.grounded ? A : B;
          const dx = to.x - p.x, dz = to.z - p.z, dl = Math.hypot(dx, dz) || 1;
          // the footing ends if both looks ahead find nothing near (one alone may fall in a seam between joined steps)
          const ahead = Math.max(...[0.45, 0.65].map((s) => supportAt(L, p.x + (dx / dl) * s, p.z + (dz / dl) * s, p.y + 0.4)));
          const wall = B.y > p.y + ASHORE.stepUp && (B.piece ? footGap(B.piece.foot, [[p.x, p.z]]) < 0.75 : d < 1.2);
          const jump = !launch && ctl.grounded && !B.walk && (wall || ahead < p.y - 0.5); // (`walk`: a level says this stretch needs no jump, and the climber holds it to that)
          if (jump) held = 30;
          const near = launch && to === A && dl < 0.15; // (stand still in the mouth)
          // caught on a rail or a corner (no nearer for half a second on the ground): step
          // aside for a moment, one way then the other, as a player steers round it
          if (d < best - 0.03) { best = d; still = 0; } else if (ctl.grounded && !launch && (still += 1 / 60) > 0.5) { still = 0; dodge = 0.35; side = side > 0 ? -1 : 1; climb.stats.dodges++; }
          let wx = dx / dl, wz = dz / dl;
          if (dodge > 0) { dodge -= 1 / 60; wx = 0.5 * dx / dl - side * 0.85 * dz / dl; wz = 0.5 * dz / dl + side * 0.85 * dx / dl; }
          if (ctl.update(1 / 60, { wishX: near ? 0 : wx, wishZ: near ? 0 : wz, run, jumpPressed: jump, jumpHeld: held-- > 0 })?.jumped) climb.stats.jumps++;
          if (hz.update(1 / 60, ctl).launched) {
            climb.stats.launches++;
            if (B.piece?.kind === 'vent') break; // (hopped into the mouth on the way to the vent: thrown already)
          }
          critters();
          t += 1 / 60;
        }
        if (!problem) break;
      }
      if (problem) { errors.push(`${what}: ${problem}`); return t; }
    }
    return t;
  };
  climb.stats = { retries: 0, launches: 0, dodges: 0, ice: 0, gusts: 0, waited: 0, bumps: 0, swoops: 0, jumps: 0, ladders: 0, pushes: 0, vines: 0, swims: 0 };
  return climb;
}

/**
 * A generated layout's main route as climber nodes: a walked stretch follows
 * its walk polyline (a straight line across the meadow could cut through
 * the cliff), and the summit is the end.
 */
export function generatedRoute(L) {
  const out = [];
  const same = (a, x, z) => Math.hypot(a[0] - x, a[1] - z) < 0.05;
  for (const n of L.route) {
    const prev = out[out.length - 1];
    if (prev && n.type === 'ground' && n.edge === 'walk' && prev.type === 'ground') {
      const w = L.walks.find((line) => same(line[line.length - 1], n.x, n.z));
      if (w) for (const [x, z] of w.slice(1, -1)) out.push({ type: 'ground', x, z, y: L.T.groundAt(x, z, w.y) }); // (w.y: a walk through a cave)
    }
    out.push(n);
  }
  const last = L.walks[L.walks.length - 1];
  for (const [x, z] of last) out.push({ type: 'ground', x, z, y: L.T.groundAt(x, z) });
  return out;
}
