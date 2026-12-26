// Ladders (ashore/ladders.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key and the Yeti's island):
// each within its limits; climbed from its foot at any frame rate; offered at its head and slid down; held
// still with the stick let go; left at the foot by stepping down or aside; jumped off backwards, about 1.5 m;
// caught from a hop beside it and from a fall into it; never taken hold of by walking off its head, by
// falling past it or by walking along the wall; let go of when something bumps you; a pair crossed by a
// jump to one side. Then the test climber goes through the whole level, up and down every ladder on its way.
// And the notches of a Spine crossed by ladder (plans/coast-notch.js), on every island in either sea that has one
// and on generated Spines: all of that, and each notch fair (`fair`, below).
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export default async function ladders() {
  const errors = [];
  const { ASHORE: P } = await load('config.js');
  const { Ladders, validateLadders, ladderFrame, ladderGrip, ladderTop, ladderPair } = await load('ashore/ladders.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { overlaps } = await load('ashore/collide.js');
  const { buildMovesLayout } = await load('ashore/moves-layout.js');
  const { buildTumbledownLayout } = await load('ashore/tumbledown-layout.js');
  const { buildYetiLayout } = await load('ashore/yeti-layout.js');
  const A = P.ladder, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', buildTumbledownLayout()], ['the Yeti\'s island', buildYetiLayout()]];
  // (and the ladders of every island in the game's own world whose plan has them: the Cove's)
  {
    const { planFor } = await load('ashore/plans.js');
    const { world } = await realWorld();
    for (const I of world.islands) {
      if (I.port || I.isReef || I.landmark || planFor(I).plan !== 'cove') continue;
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      if (L.ladders?.length) levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }]);
    }
  }
  // (and the Spines about ladders, each from the first of eight landings that has a notch crossed by them; and made-up ones)
  const notch = { islands: 0, far: 0, made: 0, n: 0, two: 0, gap: [Infinity, 0], down: [Infinity, 0], up: [Infinity, 0], outside: 0, inside: 0 }, notched = [];
  {
    const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js'), { layoutLevel } = await load('ashore/modules.js');
    const { FAR } = await load('config.js'), { mulberry32 } = await load('util.js'), { World, world } = await realWorld();
    const has = (L) => L.plan === 'spine' && L.validation.ok && L.modules.some((m) => m.type === 'notch');
    const add = (name, L) => { const V = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }; levels.push([name, V]); notched.push([name, V]); };
    for (const [sea, W] of [['home', world], ['far', new World(FAR.seed, 'far')]]) for (const I of W.islands) {
      const c = ordinaryIsland(I) ? planFor(I) : null, name = I.name || `far island ${I.id}`;
      if (c?.plan !== 'spine' || !c.moves.includes('ladder')) continue;
      let L = null;
      for (let k = 0; k < 8 && !(L && has(L)); k++) L = await worldLayout(I, Math.atan2(-I.z, -I.x) + ((k % 4) * 2 + (k >> 2)) * (Math.PI / 4));
      if (!has(L)) { errors.push(`${name}: a Spine about ladders, and no notch crossed by them from any of eight landings`); continue; }
      if (c.lv < 9) errors.push(`${name}: it has a notch crossed by ladders, and its level is still at ${c.lv} (plans.js: 9)`);
      notch[sea === 'home' ? 'islands' : 'far']++;
      add(name, L);
    }
    const rng = mulberry32(0x5b1e9);
    for (const biome of ['temperate', 'rocky', 'tropical', 'cold']) for (let i = 0; i < 4; i++) {
      const a = rng() * Math.PI * 2, dist = (i % 2 ? 4200 : 1900) + (biome === 'cold' ? 2500 : biome === 'rocky' ? 800 : 300) + rng() * 1200;
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan: 'spine', moves: ['ladder'] });
      if (L.plan === 'spine' && !L.validation.ok) errors.push(`a made-up ${biome} Spine, seed ${I.seed}: ${L.validation.errors[0]}`);
      if (has(L)) { notch.made++; add(`a made-up ${biome} Spine, seed ${I.seed}`, L); }
    }
    if (notch.made < 10) errors.push(`only ${notch.made} of 16 made-up Spines have a notch crossed by ladders`);
  }
  /**
   * Is each notch on level L fair? Down a ladder and up another, one after the other on the way; no way into it from the
   * plain by any jump at its open sides; and from anywhere on its floor, run and jumped off every way, you end on your
   * feet on the floor, from where you can walk back to its middle, or on the plain no more than a safe drop below, from
   * where you can walk back to the rowboat.
   */
  const fair = (name, L) => {
    const T = L.T, ctl = new CharacterController(L, P), dt = 1 / 60, span = (a, v) => { a[0] = Math.min(a[0], v); a[1] = Math.max(a[1], v); };
    const low = T.hills.map((H, i) => ({ H, i })).filter(({ H }) => H.low), laid = L.modules.filter((m) => m.type === 'notch').length;
    if (low.length !== laid) errors.push(`${name}: ${low.length} notch floors for ${laid} notches`);
    if (laid > (L.tier === 'hard' ? 2 : 1) || laid >= T.hills.filter((H) => H.on < 0 && !H.low).length - 1 && laid > 1) errors.push(`${name}: ${laid} notches crossed by ladder on a ${L.tier} island`);
    if (laid === 2) notch.two++;
    const home = (x, z) => T.levelAt(x, z) < 0 && !!T.path({ x, z }, L.spawn);
    for (const { H, i } of low) {
      const [A, Z] = H.joins.map((h) => T.hills[h]), what = `${name}, the notch at ${H.x.toFixed(0)}, ${H.z.toFixed(0)}`;
      const at = L.route.findIndex((n, k) => n.edge === 'ladder' && Math.abs(n.y - H.top) < 0.05 && T.levelAt(n.x, n.z) === i && L.route[k + 1]);
      const up = at < 0 ? null : L.route.slice(at + 1).find((n) => n.edge === 'ladder');
      if (at < 0 || !up || Math.abs(up.y - Z.top) > 0.1 || L.route[at - 1].y < A.top - 0.1) errors.push(`${what}: not crossed down one ladder and up another`);
      const t = Math.atan2(Z.z - A.z, Z.x - A.x);
      notch.n++; span(notch.gap, Math.hypot(Z.x - A.x, Z.z - A.z) - A.Rf(t) - Z.Rf(t + Math.PI)); span(notch.down, A.top - H.top); span(notch.up, Z.top - H.top);
      if (Math.max(A.top, Z.top) - H.top > P.design.safeDrop) errors.push(`${what}: a fall of ${(Math.max(A.top, Z.top) - H.top).toFixed(1)} m into it (at most ${P.design.safeDrop})`);
      // from the plain, at every open side: a run at it and a jump, early or late, and held jumps along it
      for (let q = 0; q < 48; q++) {
        const a = (q / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = H.Rf(a) + 2.4, x = H.x + c * r, z = H.z + s * r;
        if (T.levelAt(x, z) >= 0 || T.byFace(x, z, 0.4) || T.d(x, z) < 1) continue;
        for (const [wx, wz, wait] of [[-c, -s, 6], [-c, -s, 16], [-c, -s, 26], [-c - s, -s + c, 20], [-c + s, -s - c, 20]]) {
          ctl.teleport(x, T.groundAt(x, z) + 0.05, z, 0);
          let high = 0;
          const l = Math.hypot(wx, wz);
          for (let k = 0; k < 150; k++) { ctl.update(dt, { wishX: wx / l, wishZ: wz / l, run: true, jumpPressed: k >= wait && ctl.grounded, jumpHeld: true }); if (ctl.grounded) high = Math.max(high, ctl.pos.y); }
          notch.outside++;
          if (high > H.top - 0.3) { errors.push(`${what}: jumped into from the plain at ${x.toFixed(1)}, ${z.toFixed(1)}`); break; }
        }
      }
      // from its floor, every way off it
      for (let u = -8; u <= 8; u += 1) for (let v = -4; v <= 4; v += 1) {
        const x = H.x + Math.cos(t) * u - Math.sin(t) * v, z = H.z + Math.sin(t) * u + Math.cos(t) * v;
        if (T.levelAt(x, z) !== i || overlaps(L, { x, y: H.top + 0.06, z }, P.radius, P.height)) continue;
        for (let q = 0; q < 8; q++) {
          const wx = Math.cos(q * Math.PI / 4), wz = Math.sin(q * Math.PI / 4), jump = (u + v + q) % 2 !== 0;
          ctl.teleport(x, H.top + 0.05, z, 0);
          let wet = false, on = 0;
          for (let k = 0; k < 90 && !wet; k++) wet = ctl.update(dt, { wishX: k < 45 ? wx : 0, wishZ: k < 45 ? wz : 0, run: true, jumpPressed: jump && k === 4, jumpHeld: jump }).splashed;
          notch.inside++;
          const p = ctl.pos, off = `run off it from ${x.toFixed(1)}, ${z.toFixed(1)} towards ${q * 45}°`;
          if (wet && T.d(p.x, p.z) < 0) continue; // (a running jump clean over the beach: into the sea, as off any hill by the shore)
          if (wet || !ctl.grounded) { errors.push(`${what}: ${off}, you end ${wet ? 'in the water' : 'in the air'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); continue; }
          if (p.y > H.top - 0.3) {
            for (; on < 240 && Math.hypot(H.x - p.x, H.z - p.z) > 0.7; on++) { const d = Math.hypot(H.x - p.x, H.z - p.z); ctl.update(dt, { wishX: (H.x - p.x) / d, wishZ: (H.z - p.z) / d }); }
            if (on >= 240) errors.push(`${what}: ${off}, you can't walk back to its middle from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
          } else if (H.top - p.y > P.design.safeDrop) errors.push(`${what}: ${off}, you fall ${(H.top - p.y).toFixed(1)} m`);
          else {
            // (against a face, or on the beach, you may stand nearer it than a walk goes: a step or two away from the notch, or inland, first)
            const n = T.inland(p.x, p.z), d = Math.hypot(p.x - H.x, p.z - H.z), g = [0, 0.6, 1.2, 1.8, 2.4].flatMap((o) => [[p.x + ((p.x - H.x) / d) * o, p.z + ((p.z - H.z) / d) * o], [p.x + n.x * o, p.z + n.z * o]]);
            const key = `${Math.round(p.x)},${Math.round(p.z)}`;
            if (!known.has(name + key)) known.set(name + key, g.some(([gx, gz]) => home(gx, gz)));
            if (!known.get(name + key)) errors.push(`${what}: ${off}, there is no way back to the rowboat from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
          }
        }
      }
    }
  };
  const known = new Map(), span2 = ([a, b]) => `${a.toFixed(1)} to ${b.toFixed(1)}`;
  for (const [name, L] of notched) fair(name, L);
  const count = { ladders: 0, pairs: 0, hops: 0, skipped: 0 };
  let tallest = 0, secs = 0, back = [Infinity, 0];
  for (const [name, L] of levels) {
    const v = validateLadders(L, P);
    errors.push(...v.errors.map((e) => `${name}: ${e}`));
    if (v.errors.length) continue;
    tallest = Math.max(tallest, v.stats.tallest);
    /** Someone at (x, y, z), and one frame of them: the ladder if it holds them, the controller otherwise. */
    const actor = (x, y, z, yaw = 0) => {
      const ctl = new CharacterController(L, P), lad = new Ladders(L, P);
      ctl.teleport(x, y + 0.05, z, yaw);
      return { ctl, lad, step: (input = {}, dt = 1 / 60) => lad.update(dt, ctl, input) || ctl.update(dt, input) };
    };
    const stands = (x, y, z) => {
      if (overlaps(L, { x, y: y + 0.06, z }, P.radius, P.height)) return false;
      const c = new CharacterController(L, P);
      c.teleport(x, y + 0.3, z, 0);
      return c.grounded && Math.abs(c.pos.y - y) < 0.15;
    };
    for (const l of L.ladders) {
      count.ladders++;
      const what = `${name}, ladder ${l.id}`, f = ladderFrame(l), g = ladderGrip(l, 0, P), H = l.y1 - l.y0, t = ladderTop(l);
      const expect = (ok, text) => { if (!ok) errors.push(`${what}: ${text}`); };
      /** A place by its foot: `out` m further from the wall than a climber's feet, `side` m to the climber's right, at height y. */
      const at = (out, side, y = l.y0) => [g.x + f.nx * out + f.rx * side, y, g.z + f.nz * out + f.rz * side];
      const push = { wishX: -f.nx, wishZ: -f.nz, stickY: 1 }; // (the stick straight at it, the camera behind you)
      /** On the ladder `h` m up, having climbed there. */
      const onAt = (h) => {
        const a = actor(g.x, l.y0, g.z, f.yaw);
        for (let i = 0; i < 1200 && !(a.ctl.ladder?.mode === 'on' && a.ctl.ladder.h >= h); i++) a.step(push);
        return a;
      };
      // up it from the foot, whatever the frame rate
      for (const fps of [30, 60, 144]) {
        const a = actor(...at(0.3, 0));
        let time = 0, took = -1, fell = false;
        for (; time < 15 && !(a.ctl.grounded && time > 0.2 && Math.abs(a.ctl.pos.y - l.y1) < 0.1); time += 1 / fps) {
          if (a.step(push, 1 / fps).took) took = time;
          if (took >= 0 && !a.ctl.ladder && !a.ctl.grounded) fell = true;
        }
        expect(took >= 0 && took < 0.3, `walking into its foot doesn't take hold of it (${fps} frames a second)`);
        expect(!fell, `the climber came off it on the way up (${fps} frames a second)`);
        expect(time > H / A.up && time < H / A.up + 1.3, `the climb takes ${time.toFixed(2)} s at ${fps} frames a second (${(H / A.up).toFixed(2)} s of climbing, and a moment at each end)`);
        expect(Math.hypot(a.ctl.pos.x - t.x, a.ctl.pos.z - t.z) < 0.1, `the climb ends ${Math.hypot(a.ctl.pos.x - t.x, a.ctl.pos.z - t.z).toFixed(2)} m from its top (${fps} frames a second)`);
      }
      // from the head: the way down is offered there and nowhere else; down slides to the foot, onto your feet
      {
        const a = actor(t.x, t.y, t.z);
        expect(a.lad.headAt(a.ctl) === l, 'standing at its head, the way down is not offered');
        expect(a.lad.headAt(actor(...at(0.3, 0)).ctl) !== l, 'the way down is offered at its foot');
        a.lad.mount(a.ctl, l);
        let time = 0, fastest = 0, landed = 0;
        for (; time < 15 && !a.ctl.grounded; time += 1 / 60) { const ev = a.step({ stickY: -1 }); fastest = Math.max(fastest, -a.ctl.vel.y); landed = Math.max(landed, ev.landed || 0); }
        expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - l.y0) < 0.1 && Math.hypot(a.ctl.pos.x - g.x, a.ctl.pos.z - g.z) < 0.1, `sliding down it leaves you at ${a.ctl.pos.x.toFixed(1)}, ${a.ctl.pos.y.toFixed(1)}, ${a.ctl.pos.z.toFixed(1)}, not on your feet at its foot`);
        expect(fastest <= A.slide + 1e-6 && fastest > A.slide * 0.8, `the slide reaches ${fastest.toFixed(1)} m/s (up to ${A.slide})`);
        expect(landed > 1 && landed <= A.slide + 1e-6, `the slide ends with a landing of ${landed.toFixed(1)} m/s (a squash, no harder than ${A.slide})`);
        expect(time < H / A.slide + 1.5, `the slide takes ${time.toFixed(1)} s`);
        // letting go of the stick on the way down stops you there
        const b = actor(t.x, t.y, t.z);
        b.lad.mount(b.ctl, l);
        for (let i = 0; i < 30; i++) b.step({ stickY: -1 });
        for (let i = 0; i < 30; i++) b.step({});
        const y = b.ctl.pos.y;
        for (let i = 0; i < 120; i++) b.step({});
        expect(b.ctl.ladder && b.ctl.ladder.h > 0.3 && Math.abs(b.ctl.pos.y - y) < 1e-6, 'letting go of the stick on the way down should stop you where you are');
      }
      // walking off its head, or falling past it, never takes hold of it (across a narrow notch you may walk on into the ladder facing it)
      {
        const a = actor(t.x, t.y, t.z);
        let held = false;
        for (let i = 0; i < 150; i++) { a.step({ wishX: f.nx, wishZ: f.nz, stickY: -1 }); held ||= a.ctl.ladder?.l === l; }
        expect(!held, 'walking off the ledge at its head takes hold of it');
        const b = actor(...at(0.2, 0, l.y0 + H * 0.6));
        for (let i = 0; i < 240 && !b.ctl.grounded; i++) { b.step({}); held ||= b.ctl.ladder?.l === l; }
        expect(!held, 'falling past it with the stick let go takes hold of it');
      }
      // on it: the stick let go hangs still; at the foot, down or a step aside lets go
      {
        const a = onAt(H / 2), y = a.ctl.pos.y;
        for (let i = 0; i < 180; i++) a.step({});
        expect(a.ctl.ladder && Math.abs(a.ctl.pos.y - y) < 1e-6, 'with the stick let go you should hang still');
        for (const [input, how] of [[{ stickY: -1, wishX: f.nx, wishZ: f.nz }, 'down on the stick'], [{ stickX: 1, wishX: f.rx, wishZ: f.rz }, 'a step to one side']]) {
          const b = actor(g.x, l.y0, g.z, f.yaw);
          b.step(push);
          for (let i = 0; i < 20; i++) b.step({});
          expect(b.ctl.ladder?.h === 0, 'holding its foot with the stick let go, you should stay there');
          for (let i = 0; i < 30; i++) b.step(input);
          expect(!b.ctl.ladder && b.ctl.grounded, `at its foot, ${how} doesn't let go of it`);
        }
        // a bump (nothing on a ladder can reach you today, but if one does): you let go, and it runs its course
        const c = onAt(Math.min(1, H / 2));
        c.ctl.knock(f.nx, f.nz, P.critter.push, P.critter.hop, P.critter.reel);
        c.step({});
        expect(!c.ctl.ladder, 'a bump should knock you off it');
      }
      // jump kicks you off backwards, about 1.5 m by the time you are back at the height you left; you land somewhere
      {
        const a = onAt(H / 2), y = a.ctl.pos.y;
        let hop = null, again = false;
        for (let i = 0; i < 900 && !a.ctl.grounded; i++) {
          a.step({ jumpPressed: i === 0, jumpHeld: true });
          again ||= !!a.ctl.ladder;
          if (hop == null && i > 3 && a.ctl.pos.y <= y) hop = (a.ctl.pos.x - g.x) * f.nx + (a.ctl.pos.z - g.z) * f.nz;
        }
        expect(a.ctl.grounded && !again, 'jumping off it should leave you on your feet somewhere, not back on a ladder');
        if (hop != null) { back = [Math.min(back[0], hop), Math.max(back[1], hop)]; expect(hop > 1.2 && hop < 1.9, `jumping off it carries you ${hop.toFixed(2)} m back (about 1.5)`); }
      }
      // a hop that misses beside it catches it, and so does a fall into it
      {
        const side = [1, -1].find((s) => stands(...at(0.25, s * (l.w / 2 + 0.4))));
        if (side) {
          count.hops++;
          const a = actor(...at(0.25, side * (l.w / 2 + 0.4)));
          let caught = false, jumped = false;
          for (let i = 0; i < 60 && !caught; i++) { const ev = a.step({ ...push, jumpPressed: i === 0, jumpHeld: true }); jumped ||= !!ev.jumped; caught = jumped && a.ctl.ladder?.l === l; }
          expect(caught, 'a hop at the wall beside it should catch it');
          for (let i = 0; i < 1200 && !a.ctl.grounded; i++) a.step(push);
          expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - l.y1) < 0.1, 'caught from a hop, it should still climb to its head');
        } else count.skipped++;
        const b = actor(...at(0.3, 0, l.y0 + H * 0.6));
        for (let i = 0; i < 30 && !b.ctl.ladder; i++) b.step(push);
        expect(b.ctl.ladder?.l === l && b.ctl.ladder.h > H * 0.4, 'falling into it with the stick towards it should catch it');
      }
      // walking along the wall past its foot doesn't take hold
      {
        if (stands(...at(0, -1.6)) && stands(...at(0, 1.6))) {
          const a = actor(...at(0, -1.6));
          let held = false;
          for (let i = 0; i < 70; i++) { a.step({ wishX: f.rx, wishZ: f.rz, stickX: 1 }); held ||= !!a.ctl.ladder; }
          expect(!held && (a.ctl.pos.x - g.x) * f.rx + (a.ctl.pos.z - g.z) * f.rz > 1, 'walking along the wall past its foot takes hold of it');
        } else count.skipped++;
      }
    }
    // two side by side: a jump with the stick to one side crosses from each to the other
    for (const a of L.ladders) for (const b of L.ladders) {
      if (ladderPair(a, b, P) < 0) continue;
      count.pairs++;
      const f = ladderFrame(a), g = ladderGrip(a, 0, P), s = Math.sign((b.x - a.x) * f.rx + (b.z - a.z) * f.rz);
      const c = new CharacterController(L, P), lad = new Ladders(L, P), mid = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) / 2 - a.y0;
      c.teleport(g.x, a.y0 + 0.05, g.z, f.yaw);
      for (let i = 0; i < 1200 && !(c.ladder?.mode === 'on' && c.ladder.h >= mid); i++) lad.update(1 / 60, c, { wishX: -f.nx, wishZ: -f.nz, stickY: 1 });
      const across = { stickX: s, wishX: f.rx * s, wishZ: f.rz * s, jumpHeld: true };
      lad.update(1 / 60, c, { ...across, jumpPressed: true });
      for (let i = 0; i < 90 && !c.ladder && !c.grounded; i++) lad.update(1 / 60, c, across) || c.update(1 / 60, across);
      if (c.ladder?.l !== b) errors.push(`${name}, ladders ${a.id} and ${b.id}: a jump to one side from ${a.id} doesn't reach ${b.id}`);
    }
    // the test climber, through the whole level
    const climber = await testClimber(), was = climber.stats.ladders, steps = L.route.filter((n) => n.edge === 'ladder').length;
    const before = errors.length;
    secs += climber(L, L.plan ? generatedRoute(L) : L.route, name, errors, L.plan ? 3 : 2);
    if (errors.length === before && climber.stats.ladders - was !== steps) errors.push(`${name}: the climber used ${climber.stats.ladders - was} ladders on a way that has ${steps}`);
  }
  return { errors, note: `${count.ladders} ladders on ${levels.length} level, the tallest ${tallest.toFixed(1)} m, ${count.pairs / 2} pair; a jump off carries ${back[0].toFixed(2)} to ${back[1].toFixed(2)} m back; ${count.hops} caught from a hop beside them (${count.skipped} trials had no room); the climber through the test level in ${secs.toFixed(0)} s; ${notch.n} notches crossed by ladder on ${notch.islands} islands, ${notch.far} in the far sea and ${notch.made} made up (two on ${notch.two}), ${span2(notch.gap)} m wide, ${span2(notch.down)} m down and ${span2(notch.up)} up: ${notch.outside} runs at them from the plain and none in, ${notch.inside} off their floors and none stuck` };
}
