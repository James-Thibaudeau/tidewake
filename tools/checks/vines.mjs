// Vines (ashore/vines.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key, and every
// island of the game's own world about vines, 18.5, laid out facing home): each
// within its limits and fair (validateVines, by the real controller: out of reach from the bank, caught by a
// walking jump and a running one, a moment of 0.3 s or more to let go in every swing without touching the
// stick, down every chain; a miss, or letting go at any moment however hard you pumped, ends in the water or
// on your feet); the limits able to say no; never taken hold of on your feet; the same swing at any frame
// rate, and one that never dies away under you; pumped up to 65° and no further, and back down when you stop;
// let go of with the swing's speed and a little lift, and not caught again on the way down; let go of when
// something bumps you; an empty vine coming to rest (the limits' own test on the two levels built by hand). Then
// the test climber goes through the whole level, across on every vine on its way.
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export default async function vines() {
  const errors = [];
  const { ASHORE: P } = await load('config.js');
  const { Vines, validateVines, vineBase, vineChains } = await load('ashore/vines.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { buildMovesLayout } = await load('ashore/moves-layout.js');
  const V = P.vine, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
  // (and every island of the game's own world about vines (18.5: island-moves.js), laid out facing home: its vines from a jetty on
  // each shore, plans/coast-vines.js; the climber by its route with the walks between)
  const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
  const { world } = await realWorld();
  let isles = 0;
  for (const I of world.islands.filter((I) => ordinaryIsland(I) && planFor(I).moves.includes('vine'))) {
    const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
    // (an island whose own move it is must have them; one that may have them after its own move (18.5c) has them where they fit)
    if (!L.vines?.length) { if (planFor(I).moves[0] === 'vine') errors.push(`${I.name}: an island about vines with none from the side facing home (laid out by ${L.plan})`); continue; }
    levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0, route: generatedRoute(L), generated: true }]);
    isles++;
  }
  if (isles < 10) errors.push(`only ${isles} islands in the world about vines`);
  const count = { vines: 0, chains: 0, longest: 0 };
  let window = Infinity, secs = 0, period = [Infinity, 0], pumped = 0;
  for (const [name, L] of levels) {
    const v = validateVines(L, P);
    errors.push(...v.errors.map((e) => `${name}: ${e}`));
    if (v.errors.length) continue;
    count.vines += v.stats.vines; count.chains += v.stats.chains; count.longest = Math.max(count.longest, v.stats.longest);
    window = Math.min(window, v.stats.window);
    // (the limits can say no: a vine too far to reach, a far side too far to land on, a chain of four)
    const first = !L.generated && vineChains(L).find((c) => c.length === 1)?.[0];
    if (first) {
      const but = (change) => validateVines({ ...L, vines: L.vines.map((k) => (k === first ? { ...k, ...change } : k)) }, P).errors.length;
      if (!but({ x: first.x + first.dx * 1.6, z: first.z + first.dz * 1.6 })) errors.push(`${name}: vine ${first.id} hung 1.6 m further out still passes`);
      if (!but({ x: first.x - first.dx * 1.6, z: first.z - first.dz * 1.6 })) errors.push(`${name}: vine ${first.id} hung 1.6 m nearer the bank still passes`);
      if (!but({ y: first.y - 1.4 })) errors.push(`${name}: vine ${first.id} hung 1.4 m lower, feet through the bank, still passes`);
      const four = ['a', 'b', 'c', 'd'].map((id, i, all) => ({ ...first, id, from: i ? null : first.from, to: i < 3 ? null : first.to, next: all[i + 1] || null, x: first.x + first.dx * i * 3.7, z: first.z + first.dz * i * 3.7 }));
      if (!validateVines({ ...L, vines: four }, P).errors.some((e) => e.includes('chain of 4'))) errors.push(`${name}: four vines in a row pass`);
    }
    for (const k of L.vines) {
      const what = `${name}, vine ${k.id}`, base = vineBase(k, P);
      const expect = (ok, text) => { if (!ok) errors.push(`${what}: ${text}`); };
      /** Someone hung on it `a` out at `w`, and one frame of them: the vine if it holds them, the controller otherwise. */
      const hung = (a, w = 0) => {
        const ctl = new CharacterController(L, P), vs = new Vines(L, P), st = vs.get(k.id);
        vs.hang(ctl, st, a, w, 1);
        return { ctl, vs, st, step: (input = {}, dt = 1 / 60) => vs.update(dt, ctl, input) || ctl.update(dt, input) };
      };
      // on your feet you never take hold of it
      if (k.from) {
        const ctl = new CharacterController(L, P), vs = new Vines(L, P);
        ctl.teleport(k.from.x, k.from.y + 0.05, k.from.z, 0);
        let held = false;
        for (let i = 0; i < 120; i++) { held ||= !!vs.update(1 / 60, ctl, {}); ctl.update(1 / 60, {}); }
        expect(!held, 'standing where you jump from takes hold of it');
      }
      // the same swing whatever the frame rate, and it never dies away under you
      const spans = [];
      for (const fps of [30, 60, 144]) {
        const a = hung(-base);
        let far = 0, least = Infinity, turns = [], was = a.st.w, t = 0;
        for (; t < 25; t += 1 / fps) {
          a.step({}, 1 / fps);
          if (was <= 0 && a.st.w > 0) { turns.push(t); if (turns.length > 1) least = Math.min(least, far); far = 0; }
          far = Math.max(far, Math.abs(a.st.a));
          was = a.st.w;
        }
        const span = (turns[turns.length - 1] - turns[0]) / (turns.length - 1);
        spans.push(span);
        expect(a.ctl.vine && Math.abs(least - base) < 0.02, `left alone for 25 s it swings ${(least * 57.3).toFixed(1)}° out at the least, not the ${(base * 57.3).toFixed(1)}° of a fair swing (${fps} frames a second)`);
      }
      expect(Math.max(...spans) - Math.min(...spans) < 0.03, `a swing takes ${spans.map((x) => x.toFixed(2)).join(', ')} s at 30, 60 and 144 frames a second`);
      period = [Math.min(period[0], spans[1]), Math.max(period[1], spans[1])];
      // pumped: higher each time, to 65° and no further; and back down when you stop
      {
        const a = hung(-base), with_ = () => ({ wishX: k.dx * Math.sign(a.st.w || 1), wishZ: k.dz * Math.sign(a.st.w || 1) });
        let far = 0, t = 0, at = 0;
        for (; t < 40; t += 1 / 60) { a.step(with_()); far = Math.max(far, Math.abs(a.st.a)); if (!at && far > V.max - 0.03) at = t; }
        expect(at > 3 && at < 25, at ? `pumping takes it to the top in ${at.toFixed(1)} s (a few swings, not one, not a dozen)` : `pumping for 40 s only takes it ${(far * 57.3).toFixed(0)}° out`);
        expect(far <= V.max + 0.01, `pumping takes it ${(far * 57.3).toFixed(1)}° out (${(V.max * 57.3).toFixed(0)}° at most)`);
        pumped = Math.max(pumped, at);
        // against the swing does nothing for it
        const b = hung(-base);
        let most = 0;
        for (let i = 0; i < 600; i++) { b.step({ wishX: -k.dx * Math.sign(b.st.w || 1), wishZ: -k.dz * Math.sign(b.st.w || 1) }); most = Math.max(most, Math.abs(b.st.a)); }
        expect(most < base + 0.02, 'pushing against the swing pumps it');
        let late = 0;
        for (let i = 0; i < 60 * 40; i++) { a.step({}); if (i > 60 * 34) late = Math.max(late, Math.abs(a.st.a)); }
        expect(late < V.max - 0.15 && late > base - 0.02, `40 s after you stop pumping it still swings ${(late * 57.3).toFixed(0)}° out (it should die down towards ${(base * 57.3).toFixed(0)}°)`);
      }
      // letting go: the swing's speed and a little lift; and the vine you left doesn't catch you on the way down
      {
        const w = Math.sqrt(2 * (V.gravity / k.grip) * (1 - Math.cos(base))), a = hung(0, w);
        const ev = a.step({ jumpPressed: true });
        const along = a.ctl.vel.x * k.dx + a.ctl.vel.z * k.dz;
        expect(ev.jumped && !a.ctl.vine, "jump doesn't let go of it");
        expect(Math.abs(along - w * k.grip) < 0.05 && Math.abs(a.ctl.vel.y - V.lift) < 0.05, `letting go at the bottom you leave at ${along.toFixed(1)} m/s along and ${a.ctl.vel.y.toFixed(1)} up (the swing's ${(w * k.grip).toFixed(1)}, and ${V.lift} of lift)`);
        const b = hung(base * 0.98, 0);
        b.step({ jumpPressed: true });
        let again = false;
        // (the next vine of a chain may: that is what it hangs there for)
        for (let i = 0; i < 240 && !b.ctl.grounded; i++) { if (b.step({}).held && b.ctl.vine?.v === k) again = true; }
        expect(!again, 'let go of at the top of its swing, it catches you again on the way down');
        // …and swings on by itself, to rest
        for (let i = 0; i < 60 * 20; i++) b.vs.update(1 / 60, b.ctl, {});
        expect(b.st.a === 0 && b.st.w === 0, 'an empty vine is still swinging 20 s later');
      }
      // a bump (nothing can reach you on a vine today, but if one does): you let go, and it runs its course
      {
        const c = hung(0.2, 0.5);
        c.ctl.knock(1, 0, 3, 3, 0.4);
        c.step({});
        expect(!c.ctl.vine, 'a bump should knock you off it');
      }
    }
    // the test climber, through the whole level
    const climber = await testClimber(), was = climber.stats.vines, steps = L.route.filter((n) => n.edge === 'vine').length;
    const before = errors.length;
    secs += climber(L, L.route, name, errors, L.generated ? 3 : 2); // (as the plans check climbs a generated level)
    if (errors.length === before && climber.stats.vines - was !== steps) errors.push(`${name}: the climber swung on ${climber.stats.vines - was} vines on a way that has ${steps}`);
  }
  return { errors, note: `${count.vines} vines on ${levels.length} levels (${isles} of them islands of the world about vines), ${count.chains} chains (the longest of ${count.longest}); the moment to let go lasts ${window.toFixed(2)} s at the least; a swing takes ${period[0].toFixed(1)} to ${period[1].toFixed(1)} s; pumped to the top in ${pumped.toFixed(0)} s at most; the climber through every one in ${secs.toFixed(0)} s` };
}
