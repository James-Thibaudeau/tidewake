// Boulders (ashore/boulders.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key, and
// every island in the game's own world about boulders, laid out facing home: plans/coast-boulders.js):
// each within its limits and a real puzzle (validateBoulders: not without the boulder, easily with it; room
// to push it on from everywhere short of its seat; nothing in its groove; a way round it); not moved by
// brushing past it or by a stick across its groove; rolled at its pace while you push and stopped when you
// let go; never pulled; pushed to its seat at any frame rate with nobody ever inside it; pushed back the
// other way; still while you stand on it; never followed over an edge by a stick still held; a block of ice sliding on by itself, and stopping short of
// whoever is in its way; a bridge's stone sunk level with the ground for good. Then the test climber goes
// through the whole level, pushing every boulder to its seat and using it.
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export default async function boulders() {
  const errors = [];
  const { ASHORE: P } = await load('config.js');
  const { Boulders, validateBoulders, pushEnd, BOULDER_KINDS } = await load('ashore/boulders.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { overlaps } = await load('ashore/collide.js');
  const { buildMovesLayout } = await load('ashore/moves-layout.js');
  const B = P.boulder, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
  // (and every island of the game's own world about boulders (18.5: island-moves.js), laid out facing home: a boulder bridge
  // between two quays or a step at the crown; the climber by its route with the walks between)
  const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
  const { world } = await realWorld();
  let isles = 0;
  for (const I of world.islands.filter((I) => ordinaryIsland(I) && planFor(I).moves.includes('boulder'))) {
    const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
    // (an island whose own move it is must have one; one that may have it after its own move (18.5c) has it where it fits)
    if (!L.boulders?.length) { if (planFor(I).moves[0] === 'boulder') errors.push(`${I.name}: an island about boulders with none from the side facing home (laid out by ${L.plan})`); continue; }
    levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0, route: generatedRoute(L), generated: true }]);
    isles++;
  }
  if (isles < 10) errors.push(`only ${isles} islands in the world about boulders`);
  const count = { boulders: 0, steps: 0, bridges: 0, kinds: new Set() };
  let longest = 0, secs = 0, slowest = 0, retries = 0;
  for (const [name, L] of levels) {
    const v = validateBoulders(L, P);
    errors.push(...v.errors.map((e) => `${name}: ${e}`));
    if (v.errors.length) continue;
    count.steps += v.stats.steps; count.bridges += v.stats.bridges; longest = Math.max(longest, v.stats.longest);
    // (the limits can say no: a step's wall low enough to jump, a boulder with something in its groove)
    const step = !L.generated && L.boulders.find((b) => b.edge == null);
    if (step) {
      if (!validateBoulders({ ...L, boulders: [{ ...step, serves: { ...step.serves, y: step.y + 1.4 } }] }, P).errors.length) errors.push(`${name}: a wall 1.4 m tall passes for a step's`);
      const mid = step.track[0], post = { type: 'cyl', x: (mid[0] + step.track[1][0]) / 2, z: (mid[1] + step.track[1][1]) / 2, r: 0.2, y0: step.y, y1: step.y + 2, tag: 'wood' };
      if (!validateBoulders({ ...L, _index: null, colliders: [...L.colliders, post], boulders: [step] }, P).errors.length) errors.push(`${name}: a post standing in a groove passes`);
    }
    for (const b of L.boulders) {
      count.boulders++; count.kinds.add(b.kind);
      const what = `${name}, boulder ${b.id}`, ice = b.kind === 'ice';
      const expect = (ok, msg) => { if (!ok) errors.push(`${what}: ${msg}`); };
      /** Someone, the level's boulders, and one frame of both. `inside`: they were ever in something solid. */
      const actor = () => {
        const bo = new Boulders(L, P), ctl = new CharacterController(L, P), st = bo.get(b.id);
        const a = { bo, ctl, st, inside: false, seated: 0, sunk: 0 };
        a.step = (input = {}, dt = 1 / 60) => {
          const ev = bo.update(dt, ctl, input);
          ctl.update(dt, ev.input);
          a.inside ||= overlaps(L, ctl.pos, P.radius, P.height);
          if (ev.seated) a.seated++;
          if (ev.sunk) a.sunk++;
          return ev;
        };
        /** Stand behind it (dir 1) or ahead of it (dir -1), `gap` m off it; returns the way it would go. */
        a.behind = (dir = 1, gap = 0.02) => {
          const t = bo.heading(st, dir), h = { x: t.x, z: t.z }, d = b.r + P.radius + gap;
          ctl.teleport(st.x - h.x * d, b.y + 0.05, st.z - h.z * d, Math.atan2(h.x, h.z));
          return h;
        };
        /** Push it on to its seat as a player would: behind it, along its groove, round behind it again at a bend. */
        a.home = (dt, limit = 40) => {
          let t = 0;
          for (; t < limit && !st.home; t += dt) {
            let input = {};
            if (!st.falling && !st.sliding) {
              const h = bo.heading(st, 1), p = ctl.pos, off = Math.abs((p.x - st.x) * -h.z + (p.z - st.z) * h.x);
              if (off > 0.3 || (st.x - p.x) * h.x + (st.z - p.z) * h.z < 0) a.behind(1);
              input = { wishX: h.x, wishZ: h.z };
            }
            a.step(input, dt);
          }
          return t;
        };
        return a;
      };
      // brushing past: less than the lean, and nothing moves; nor with the stick across the groove
      let a = actor(), h = a.behind();
      for (let i = 0; i < Math.floor((B.lean - 0.05) * 60); i++) a.step({ wishX: h.x, wishZ: h.z });
      expect(a.st.s === b.at, `walking into it for less than ${B.lean} s moved it`);
      a = actor(); h = a.behind();
      const c50 = Math.cos(0.87), s50 = Math.sin(0.87);
      for (let i = 0; i < 90; i++) a.step({ wishX: h.x * c50 - h.z * s50, wishZ: h.z * c50 + h.x * s50 });
      expect(a.st.s === b.at, 'a stick 50° off its groove moved it');
      // pushing: at its pace, for as long as you push; a block of ice goes on by itself
      a = actor(); h = a.behind();
      for (let i = 0; i < 45; i++) a.step({ wishX: h.x, wishZ: h.z, run: true });
      const s0 = a.st.s;
      expect(s0 > b.at + 0.2, 'leaning into it along its groove should move it');
      if (ice) {
        for (let i = 0; i < 600 && !a.st.home; i++) a.step({});
        expect(a.st.home && !a.st.sliding, 'a block of ice, once pushed, should slide on to its seat by itself');
        expect(!a.inside, 'someone was inside something solid as it slid');
      } else {
        expect(a.ctl.push?.b === b, 'while you push, ctl.push should say so (the camera and the pose read it)');
        for (let i = 0; i < 30; i++) a.step({ wishX: h.x, wishZ: h.z, run: true });
        const pace = (a.st.s - s0) / 0.5;
        expect(Math.abs(pace - B.speed) < 0.05, `it rolls at ${pace.toFixed(2)} m/s while you push (it should be ${B.speed})`);
        expect(Math.hypot(a.ctl.pos.x - a.st.x, a.ctl.pos.z - a.st.z) < b.r + P.radius + B.reach, 'pushing, you should keep up with it');
        const s1 = a.st.s;
        for (let i = 0; i < 30; i++) a.step({});
        expect(a.st.s === s1 && !a.ctl.push, 'let go of the stick and it should stop at once');
        // no pulling
        for (let i = 0; i < 60; i++) a.step({ wishX: -h.x, wishZ: -h.z });
        expect(a.st.s === s1, 'walking away from it moved it: there is no pulling');
      }
      // a stick held on after it goes over its edge doesn't walk you off after it
      if (b.edge != null) {
        a = actor(); h = a.behind();
        for (let i = 0; i < 480; i++) a.step({ wishX: h.x, wishZ: h.z });
        expect(a.st.sunk, 'pushed with the stick held, it should go over its edge and down to its seat');
        expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - b.y) < 0.05 && !a.ctl.splashed, 'holding the stick as it went over its edge walked you off after it');
      }
      // to its seat, at any frame rate, with nobody ever inside it
      for (const fps of [30, 60, 144]) {
        a = actor(); a.behind();
        const took = a.home(1 / fps);
        slowest = Math.max(slowest, took);
        expect(a.st.home, `at ${fps} frames a second it never reached its seat (${a.st.s.toFixed(1)} m along a groove of ${a.st.G.len.toFixed(1)})`);
        expect(!a.inside, `at ${fps} frames a second, pushing it left someone inside something solid`);
        expect(a.seated === 1 && a.sunk === (b.edge != null ? 1 : 0), `at ${fps} frames a second it should arrive at its seat once (it did ${a.seated} times${b.edge != null ? `, and sank ${a.sunk} times` : ''})`);
        if (fps !== 60 || !a.st.home) continue;
        const top = a.st.y + b.top;
        if (b.edge != null) {
          expect(a.st.sunk && Math.abs(top - b.y) < 0.05, `sunk, its top should be level with the ground (it is at ${top.toFixed(2)} m, the ground at ${b.y.toFixed(2)})`);
          expect(!a.bo.heading(a.st, 1) && !a.bo.heading(a.st, -1), 'sunk, it should be there for good');
        } else expect(Math.abs(top - (b.y + b.top)) < 1e-6 && !a.bo.heading(a.st, 1), 'at its seat it should stand on its groove, and go no further');
        // …and it is something to stand on
        a.ctl.teleport(a.st.x, top + 0.2, a.st.z, 0);
        for (let i = 0; i < 20; i++) a.step({});
        expect(a.ctl.grounded && a.ctl.groundOn === a.st.col && Math.abs(a.ctl.pos.y - top) < 0.02, 'you should be able to stand on it at its seat');
      }
      // back the other way, from where there is room to stand ahead of it
      const end = pushEnd(b), mid = Math.min((b.at + end) / 2 + 0.5, end - (b.r + 2 * P.radius + 0.4), Math.hypot(b.track[1][0] - b.track[0][0], b.track[1][1] - b.track[0][1]) - 0.2); // (on its first line)
      if (mid > 0.6) {
        a = actor(); a.bo.place(a.st, mid); h = a.behind(-1);
        for (let i = 0; i < 60; i++) a.step({ wishX: h.x, wishZ: h.z });
        expect(a.st.s < mid - 0.3, 'from ahead of it, it should be pushed back the other way');
        if (ice) {
          for (let i = 0; i < 600 && a.st.sliding; i++) a.step({});
          expect(a.st.s === 0 && !a.st.sliding, 'a block of ice pushed back should slide to its groove\'s start and stop');
          a.behind();
          expect(a.home(1 / 60, 20) < 20, 'from its groove\'s start a block of ice should still be pushed to its seat');
        }
        expect(!a.inside, 'pushing it back left someone inside something solid');
        // standing on it: it doesn't move, whatever the stick says, and a block of ice stops sliding
        a = actor(); a.bo.place(a.st, mid); h = a.behind();
        if (ice) { for (let i = 0; i < 20; i++) a.step({ wishX: h.x, wishZ: h.z }); expect(a.st.sliding === 1, 'a block of ice should be sliding after a shove'); }
        a.ctl.teleport(a.st.x, a.st.y + b.top + 0.02, a.st.z, 0);
        a.step({});
        const s2 = a.st.s;
        for (let i = 0; i < 12; i++) a.step({ wishX: h.x * 0.3, wishZ: h.z * 0.3 });
        expect(a.st.s === s2 && a.ctl.groundOn === a.st.col, 'it moved while someone stood on it');
        // in the way of a block of ice: it stops short, and nobody is pushed about
        if (ice) {
          a = actor(); h = a.behind();
          for (let i = 0; i < 20; i++) a.step({ wishX: h.x, wishZ: h.z });
          const px = a.st.x + h.x * 2.2, pz = a.st.z + h.z * 2.2;
          a.ctl.teleport(px, b.y + 0.05, pz, 0);
          for (let i = 0; i < 120; i++) a.step({});
          const gap = Math.hypot(a.ctl.pos.x - a.st.x, a.ctl.pos.z - a.st.z);
          expect(!a.st.sliding && !a.st.home && gap > b.r + P.radius - 0.05, 'a block of ice should stop short of whoever stands in its way');
          expect(Math.hypot(a.ctl.pos.x - px, a.ctl.pos.z - pz) < 0.1 && !a.inside, 'a sliding block of ice pushed someone about');
        }
      }
    }
    // the test climber, through the whole level
    const climber = await testClimber(), was = { ...climber.stats }, steps = L.route.filter((n) => n.edge === 'push').length;
    const before = errors.length;
    secs += climber(L, L.route, name, errors, L.generated ? 3 : 2); // (as the plans check climbs a generated level)
    retries += climber.stats.retries - was.retries;
    if (errors.length === before && climber.stats.pushes - was.pushes !== steps) errors.push(`${name}: the climber pushed ${climber.stats.pushes - was.pushes} boulders on a way that has ${steps}`);
  }
  if (count.boulders && count.kinds.size < BOULDER_KINDS.length) errors.push(`no level shows every kind of boulder (${BOULDER_KINDS.filter((k) => !count.kinds.has(k)).join(', ')} missing)`);
  return { errors, note: `${count.boulders} boulders on ${levels.length} levels (${count.steps} steps, ${count.bridges} bridges; ${isles} islands about boulders), the longest groove ${longest.toFixed(1)} m; to its seat in ${slowest.toFixed(0)} s at most; the climber through them in ${secs.toFixed(0)} s (${retries} hops needed a second try)` };
}
