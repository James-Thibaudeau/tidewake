// What lives at a dive site (Phase 23.5: ashore/dive-life.js, dive-creatures.js, dive-life-art.js): every creature has
// a card, a picture and words, and the log shows none before one is seen (the eye only once seen); each is placed
// only at a kind of site it may live at, on every site in the world and on made-up ones, the same twice; the test
// tank has one of everything and a spot to stand at each; each card is made by standing at its spot; a jellyfish's
// bump and the moray's snap, at every one of them at 30, 60 and 144 fps, leave you on your feet on level sand within
// the hose, carried no further than DIVE.life.reach, whatever you do with the stick; a walker is never looked at by a
// moray, one who stands is, and one who moves on the warning is missed; the test diver is never snapped at; which of
// the living sea's passes overhead; the rules stay pure and the art draws every one.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function divelife(count = 60) {
  const errors = [], expect = (ok, msg) => { if (!ok && errors.length < 40) errors.push(msg); };
  const { DIVE } = await load('config.js');
  const { LAID, KINDS, placeSites, siteDepth, seedOf } = await load('dive-rules.js');
  const { layoutSite } = await load('ashore/dive-layout.js');
  const { CREATURES, CARDS, BUMPERS, OVERHEAD, livesAt, lifeFor, overheadFor } = await load('ashore/dive-life.js');
  const { DiveLife } = await load('ashore/dive-creatures.js');
  const { divePilot } = await load('ashore/dive-pilot.js');
  const { DiveAir } = await load('ashore/dive-air.js');
  const { TANK, layoutTank, madeSite, spotsOf } = await load('ashore/dive-tank-layout.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { LOG, UNDER, HIDDEN, logKinds, EVENTS } = await load('sightings.js');
  const { SIGHTINGS } = await load('story-text.js');
  const F = DIVE.life, FPS = [30, 60, 144];

  // ---- the cards: a name, a hint, words and a picture each; none in the log before one is seen
  expect(UNDER.join() === CARDS.join(), `sightings.js UNDER (${UNDER.join(', ')}) should be dive-life.js's CARDS (${CARDS.join(', ')})`);
  expect(CARDS.length === 8, `${CARDS.length} creatures have cards, not eight`);
  const icons = source[join(SRC, 'ui', 'icons.js')], art = icons.slice(icons.indexOf('export const SIGHTING_ART'));
  for (const k of CARDS) {
    const T = SIGHTINGS[k];
    expect(T && T.name && T.hint && T.about, `story-text.js: SIGHTINGS.${k} needs a name, a hint and words`);
    expect(new RegExp(`^  ${k}: \\(seen\\)`, 'm').test(art), `ui/icons.js: SIGHTING_ART.${k} is missing`);
    expect(!LOG.includes(k) && !EVENTS[k], `${k} is the sea's as well as a dive's`);
    expect(F.near[k] > 0, `DIVE.life.near has no distance for ${k}`);
  }
  expect(HIDDEN.join() === CARDS.filter((k) => CREATURES[k].hidden).join() && HIDDEN.join() === 'eye', 'only the eye is hidden until seen');
  const some = logKinds({}, { shoal: { n: 1 } }), all = logKinds({}, { shoal: { n: 1 }, eye: { n: 1 } });
  expect(UNDER.every((k) => some.includes(k) === (k !== 'eye')), 'once one is seen the log should show every card from under water but the eye');
  expect(all.includes('eye') && all.indexOf('shoal') > all.indexOf(LOG[0]), 'the eye is in the log once seen, after the sea\'s cards');

  // ---- who lives where, as rules
  for (const k of CARDS) expect(CREATURES[k].kinds.every((q) => KINDS.includes(q)), `${k} lives at a kind of site that is not one`);
  expect(KINDS.filter((q) => livesAt('eye', { kind: q })).join() === 'deep' && ![...CARDS, 'jelly', 'moray'].some((k) => k !== 'eye' && livesAt(k, { kind: 'deep' })), 'the eye lives only at the lip of the Deep, and nothing else does');
  expect(livesAt('seal', { kind: 'ice' }) && !livesAt('seal', { kind: 'reef' }) && livesAt('turtleAsleep', { kind: 'reef' }) && !livesAt('turtleAsleep', { kind: 'ice' }), 'the seal under the ice, the turtle in warm water');
  expect(!livesAt('moray', { kind: 'ice' }) && LAID.every((q) => livesAt('jelly', { kind: q })), 'jellyfish at every kind of site, no moray under the ice');
  for (const q of LAID) expect(lifeFor({ kind: q, band: 'easy' }).moray === 0, `a ${q} close to home has a moray`);
  expect(overheadFor({ kind: 'whale', x: 100, z: 0 }, { x: 0, z: 0 }) === 'whale' && overheadFor({ kind: 'whale', x: F.ship + 1, z: 0 }, { x: 0, z: 0 }) === null
    && overheadFor({ kind: 'bottle', x: 0, z: 0 }, { x: 0, z: 0 }) === null && overheadFor(null, { x: 0, z: 0 }) === null && OVERHEAD.join() === 'whale,dolphins,turtles', 'overhead: a whale, dolphins or turtles near the ship as you go over, and nothing else');

  // ---- a test bench: the real controller on a site with its creatures
  const copy = (L) => ({ ...L, _index: null, colliders: [...L.colliders, ...L.life.solids] });
  const inputs = { 'let go': () => ({}), 'run on': (w) => ({ wishX: w.x, wishZ: w.z, run: true }), 'back off': (w) => ({ wishX: -w.x, wishZ: -w.z }), 'mash jump': (w, i) => ({ wishX: w.x, wishZ: w.z, jumpPressed: i % 6 === 0, jumpHeld: i % 12 < 6 }) };
  const worst = { carried: 0, bumps: 0, snaps: 0 };
  /** After a bump at `from`: where it left you has to be level sand within the hose, on your feet. */
  const landed = (L, ctl, from, y0, what) => {
    const p = ctl.pos, out = Math.hypot(p.x - L.line.x, p.z - L.line.z);
    if (!ctl.grounded || !Number.isFinite(p.y)) return `${what}: left off your feet`;
    // (whoever keeps jumping may land on what stands beside the way: only a drop is a fault)
    if (p.y < y0 - 0.6 || (!/mash/.test(what) && p.y > y0 + 0.6)) return `${what}: left ${(p.y - y0).toFixed(2)} m off the sand it bumped you on`;
    if (out > L.hose.reach + 1e-6) return `${what}: left past the hose (${out.toFixed(1)} m out)`;
    return null;
  };
  const bench = (L, id, fpsList) => {
    const life = L.life;
    for (const fps of fpsList) {
      const dt = 1 / fps;
      // each jellyfish line: stood in a jellyfish's way at both ends and the middle, on both sides, with every stick
      for (const l of life.jellies) for (const s of [0.05, 0.5, 0.95]) for (const side of [-1, 1]) for (const [name, stick] of Object.entries(inputs)) {
        const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), air = new DiveAir(C, DIVE, L.tier);
        const len = Math.hypot(l.bx - l.ax, l.bz - l.az) || 1, nx = (-(l.bz - l.az) / len) * side, nz = ((l.bx - l.ax) / len) * side;
        // (the jellyfish somewhere along its line; you beside it: inside its touch, or a step outside and coming in)
        const j = live.jellies.find((q) => q.line.id === l.id), inside = name === 'let go' || name === 'back off';
        for (let i = 0; i < s * 16 * 20; i++) live.update(1 / 20, null, {});
        const off = inside ? 0.4 : F.jelly.touch + 0.25, w = { x: -nx, z: -nz };
        ctl.teleport(j.x + nx * off, l.y + 0.02, j.z + nz * off, Math.atan2(w.x, w.z));
        let hit = null, far = 0, back = false, last = 0;
        for (let i = 0; i < 40 * fps; i++) {
          // (the stick held until just after the bump, so the test walks nowhere blind; then let go, to see where it leaves you:
          // left in its way, it bumps you again each time round, so wait for a moment on your feet between two)
          const end = hit ? hit.i + 0.8 * fps : 1 * fps, inp = i > end ? {} : stick(w, i);
          air.update(dt, ctl, inp);
          ctl.update(dt, inp);
          const ev = live.update(dt, ctl, {});
          if (air.tether(ctl).setBack) back = true;
          if (ev.bumped) { if (!hit) hit = { i, x: ctl.pos.x, z: ctl.pos.z }; last = i; worst.bumps++; }
          if (hit && name === 'let go' && i - hit.i < (F.grace - 0.1) * fps) far = Math.max(far, Math.hypot(ctl.pos.x - hit.x, ctl.pos.z - hit.z));
          if (i > end + 3 * fps && (!hit || (ctl.grounded && i - last > 1.2 * fps))) break;
        }
        const what = `${id}: jellyfish line ${l.id} at ${fps} fps, ${name}`;
        expect(hit, `${what}: beside a jellyfish, never bumped`);
        if (name === 'let go') {
          expect(far <= F.reach + 1e-6, `${what}: carried ${far.toFixed(2)} m, further than DIVE.life.reach (${F.reach})`);
          worst.carried = Math.max(worst.carried, far);
        }
        const bad = landed(L, ctl, hit, l.y, what);
        if (bad) expect(false, bad);
      }
      for (const m of life.morays) {
        const what = `${id}: moray ${m.id} at ${fps} fps`;
        // one who stands on its doorstep: looked at after `wait`, snapped at `warn` later, pushed straight out
        for (const [name, stick] of Object.entries(inputs)) {
          const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), air = new DiveAir(C, DIVE, L.tier), w = { x: m.x - m.dx, z: m.z - m.dz };
          const wl = Math.hypot(w.x, w.z) || 1;
          w.x /= wl; w.z /= wl;
          ctl.teleport(m.dx, m.y + 0.02, m.dz, Math.atan2(w.x, w.z));
          let reared = -1, snapped = -1, t = 0, far = 0, back = false;
          for (let i = 0; i < 9 * fps; i++) {
            const inp = snapped >= 0 && t - snapped < 0.8 ? stick(w, i) : {};
            air.update(dt, ctl, inp);
            ctl.update(dt, inp);
            const ev = live.update(dt, ctl, {});
            if (air.tether(ctl).setBack) back = true;
            t += dt;
            if (ev.reared && reared < 0) reared = t;
            if (ev.snapped && snapped < 0) { snapped = t; worst.snaps++; }
            if (snapped >= 0 && t - snapped < F.grace - 0.1) far = Math.max(far, Math.hypot(ctl.pos.x - m.dx, ctl.pos.z - m.dz));
            if (snapped >= 0 && t - snapped > 4.5) break;
          }
          expect(!back, `${what}, ${name}: set back to a bell`);
          expect(Math.abs(reared - F.moray.wait) < 0.2, `${what}: looked at whoever stands after ${reared.toFixed(2)} s, not ${F.moray.wait}`);
          expect(Math.abs(snapped - F.moray.wait - F.moray.warn) < 0.2, `${what}: snapped at ${snapped.toFixed(2)} s, not ${F.moray.wait + F.moray.warn}`);
          if (name === 'let go') { expect(far <= F.reach + 1e-6, `${what}: pushed ${far.toFixed(2)} m, further than DIVE.life.reach`); worst.carried = Math.max(worst.carried, far); }
          const bad = landed(L, ctl, null, m.y, `${what}, ${name}`);
          if (bad) expect(false, bad);
        }
        // one who walks across the doorstep, any way: never looked at. And one who stops, then moves on the warning: missed
        for (let a = 0; a < 6; a++) {
          const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), ang = (a / 6) * Math.PI * 2, w = { x: Math.cos(ang), z: Math.sin(ang) };
          ctl.teleport(m.dx, m.y + 0.02, m.dz, 0);
          let looked = false;
          for (let i = 0; i < 6 * fps; i++) {
            // (round and round the doorstep at a walk, turning as it goes)
            const q = ang + i * dt * 1.4, inp = { wishX: Math.cos(q), wishZ: Math.sin(q) };
            ctl.update(dt, inp);
            if (i > 0.5 * fps && live.update(dt, ctl, {}).reared) looked = true; else if (i <= 0.5 * fps) live.update(dt, null, {});
          }
          expect(!looked, `${what}: looked at someone who never stopped walking`);
          if (a) continue;
          const C2 = copy(L), c2 = new CharacterController(C2, DIVE), l2 = new DiveLife(C2, DIVE);
          c2.teleport(m.dx, m.y + 0.02, m.dz, 0);
          let go = false, got = false, missed = false;
          for (let i = 0; i < 6 * fps; i++) {
            c2.update(dt, go ? { wishX: m.fx, wishZ: m.fz } : {});
            const ev = l2.update(dt, c2, {});
            if (ev.reared) go = true;
            if (ev.snapped) got = true;
            if (ev.missed) missed = true;
          }
          expect(missed && !got, `${what}: moving on its warning should be a miss`);
          void w;
        }
      }
    }
  };
  /** Each card on L is made by standing where debug.dive() stands you for it. */
  const cardsMade = (L, id) => {
    const S = spotsOf(L);
    for (const c of L.life.list) {
      const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), sp = S[c.kind], seen = [];
      if (!sp) { expect(false, `${id}: nowhere to stand for its ${c.kind}`); continue; }
      ctl.teleport(sp.x, sp.y + 0.02, sp.z, sp.yaw);
      for (let i = 0; i < 20 * 30; i++) { ctl.update(1 / 30, {}); seen.push(...live.update(1 / 30, ctl, {}).seen); }
      expect(seen.includes(c.kind), `${id}: standing by its ${c.kind} never makes the card`);
      expect(seen.filter((k) => k === c.kind).length <= 1, `${id}: the ${c.kind}'s card is made more than once on a dive`);
      expect(Math.hypot(ctl.pos.x - sp.x, ctl.pos.z - sp.z) < 0.6 && ctl.grounded, `${id}: the spot by its ${c.kind} is not somewhere to stand`);
    }
  };
  /** L's creatures are its kind's, each where it may live; laid out twice the same. */
  const fits = (s, L, id) => {
    const want = lifeFor(s), life = L.life;
    for (const c of life.list) expect(want.cards.includes(c.kind) && (s.life || livesAt(c.kind, s)), `${id}: a ${c.kind} at a ${s.kind}`);
    if (!s.life) { expect(!life.jellies.length || livesAt('jelly', s), `${id}: jellyfish at a ${s.kind}`); expect(!life.morays.length || livesAt('moray', s), `${id}: a moray at a ${s.kind}`); }
    expect(life.jellies.length <= want.jelly && life.morays.length <= want.moray, `${id}: more in the way than its band has`);
    expect(new Set(life.list.map((c) => c.kind)).size === life.list.length, `${id}: two of one card`);
    expect(JSON.stringify(layoutSite(s).life) === JSON.stringify(life), `${id}: laid out twice, its creatures differ`);
    for (const q of life.solids) expect(q.life, `${id}: a creature's stone with no name`);
  };

  // ---- the test tank: one of everything, a spot at each
  const tank = layoutTank();
  if (!tank.validation?.ok || !tank.life) errors.push('the test tank does not lay out with its creatures');
  else {
    for (const k of CARDS) expect(tank.life.list.some((c) => c.kind === k), `the test tank has no ${k}`);
    expect(tank.life.jellies.length && tank.life.morays.length, 'the test tank needs a jellyfish line and a moray');
    const S = spotsOf(tank);
    for (const k of [...CARDS, 'jelly', 'moray']) expect(S[k], `debug.dive('${k}'): the tank has no such spot`);
    fits(TANK, tank, 'the tank');
    bench(tank, 'the tank', FPS);
    cardsMade(tank, 'the tank');
    for (const fps of FPS) { const r = divePilot(tank, { tier: TANK.tier, fps }); expect(r.ok && !r.stats.snaps, `the tank's test diver at ${fps} fps: ${r.ok ? 'snapped at by a moray' : r.errors[0]}`); }
  }

  // ---- every site in the game's own world, and made-up ones of each kind
  const { world } = await realWorld();
  const sites = placeSites(world), on = Object.fromEntries([...CARDS, 'jelly', 'moray'].map((k) => [k, 0])), by = {};
  let pilotBumps = 0, held = 0;
  const each = (s, id, fpsList, pilot) => {
    const L = layoutSite(s);
    if (!L.validation?.ok) return null;
    expect(L.life, `${id}: no creatures laid`);
    if (!L.life) return null;
    fits(s, L, id);
    bench(L, id, fpsList);
    cardsMade(L, id);
    if (pilot) for (const fps of FPS) {
      const r = divePilot(L, { tier: s.tier, fps });
      expect(r.ok && !r.out, `${id}: the test diver at ${fps} fps: ${r.out ? 'ran out of air' : r.errors[0]}`);
      expect(!r.stats.snaps, `${id}: the test diver, who keeps walking, was snapped at by a moray at ${fps} fps`);
      pilotBumps += r.stats.bumps; held = Math.max(held, r.stats.held);
    }
    return L;
  };
  for (const s of sites) {
    const L = each(s, s.id, FPS, true);
    if (!L) continue;
    (by[s.kind] ||= { n: 0, with: 0 }).n++;
    if (L.life.list.length) by[s.kind].with++;
    for (const c of L.life.list) on[c.kind]++;
    if (L.life.jellies.length) on.jelly++;
    if (L.life.morays.length) on.moray++;
  }
  for (const k of CARDS) expect(CREATURES[k].hidden ? on[k] === 1 : on[k] > 0, `${on[k]} sites in the world have a ${k}`);
  expect(by.deep?.with === 1 && by.court?.with === 1, 'the drowned court and the lip of the Deep should each have something living at them');
  // the lip's eye: far below you and out, never nearer, seen from the end and nowhere short of it, once, and then gone
  {
    const L = layoutSite(sites.find((s) => s.kind === 'deep')), E = L.life.list[0], end = L.route[L.route.length - 1];
    expect(E.kind === 'eye' && end.y - E.y > 12 && E.z - end.z > 12 && !(E.x ** 2 + E.z ** 2 < L.hose.reach ** 2 && Number.isFinite(L.groundAt(E.x, E.z))), 'the eye should be far below the lip and out over nothing');
    for (const fps of FPS) {
      const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), c = live.card('eye'), S = spotsOf(L), states = [];
      ctl.teleport(S.bell.x, S.bell.y + 0.02, S.bell.z, 0);
      for (let i = 0; i < 10 * fps; i++) live.update(1 / fps, ctl, {});
      expect(c.state === 'rest', `the eye opens at ${fps} fps for somebody back at the bell`);
      ctl.teleport(S.eye.x, S.eye.y + 0.02, S.eye.z, S.eye.yaw);
      let seen = 0, high = -Infinity;
      for (let i = 0; i < 60 * fps; i++) { seen += live.update(1 / fps, ctl, {}).seen.length; if (states[states.length - 1] !== c.state) states.push(c.state); high = Math.max(high, c.py ?? c.y); }
      expect(seen === 1 && states.join() === 'turn,open,look,close,gone' && high <= E.y + 1e-6, `the eye at ${fps} fps: ${states.join(', ')}; ${seen} cards`);
    }
  }
  expect(on.jelly > 0 && on.moray > 0, 'no site in the world has a jellyfish, or none a moray');
  for (const q of LAID) expect(by[q] && by[q].with * 2 >= by[q].n, `fewer than half the world's ${q} sites have anything living at them`);
  let made = 0;
  for (const kind of LAID) for (let i = 0; i < count; i++) {
    const dist = [800, 2000, 3000, 4500, 6500][i % 5], x = Math.cos(i * 2.4) * dist, z = Math.sin(i * 2.4) * dist, id = `life-${kind}-${i}`;
    if (each({ id, kind, x, z, ...siteDepth(kind, x, z), seed: seedOf(id) }, id, [60], i < 8)) made++;
  }
  for (const kind of KINDS) for (const band of ['easy', 'medium', 'hard']) each(madeSite(kind, band), `debug.dive('${kind}', '${band}')`, [60], false);

  // ---- the rules stay pure; the art, the debug and the gallery know every one
  for (const f of ['ashore/dive-life.js', 'ashore/dive-creatures.js']) expect(!/from 'three'|\bdocument\.|import [^\n]*dive-(art|kit|water|life-art)\.js/.test(source[join(SRC, f)] || ''), `${f} should stay pure`);
  expect(!/Math\.random/.test((source[join(SRC, 'ashore/dive-life.js')] || '') + (source[join(SRC, 'ashore/dive-creatures.js')] || '')), 'what lives at a site should use no dice but its own (the site\'s seed)');
  const drawn = source[join(SRC, 'ashore/dive-life-art.js')] || '', view = source[join(SRC, 'gallery/dive-view.js')] || '';
  for (const k of CARDS) { expect(drawn.includes(`c.kind === '${k}'`), `dive-life-art.js draws no ${k}`); expect(new RegExp(`'${k}'`).test(view), `the gallery has no at=${k}`); }
  for (const k of Object.keys(BUMPERS)) expect(new RegExp(`'${k}'`).test(view), `the gallery has no at=${k}`);
  for (const k of OVERHEAD) expect(new RegExp(`\\b${k}: \\(\\) =>`).test(drawn), `dive-life-art.js has no ${k} to pass overhead`);
  expect(/\.\.\.CARDS, 'jelly', 'moray'/.test(source[join(SRC, 'debug-dive.js')] || ''), 'debug.dive() should stand you by every creature');
  const play = source[join(SRC, 'ashore/dive-play.js')] || '';
  expect(/emit\('sighting'/.test(play) && /new DiveLife\(/.test(play) && /overheadFor\(/.test(play), 'dive-play.js should make the cards, step the creatures and ask what passes overhead');
  const where = Object.entries(on).map(([k, n]) => `${k} ${n}`).join(', ');
  return { errors, note: `${sites.length} sites in the world (${where}) and ${made} made-up ones: every jellyfish and moray bumped into at ${FPS.join(', ')} fps with four sticks (${worst.bumps} bumps, ${worst.snaps} snaps, carried ${worst.carried.toFixed(2)} m at most of ${F.reach}); the test diver never snapped at, bumped ${pilotBumps} times, waited ${held.toFixed(1)} s at most for a gap` };
}
