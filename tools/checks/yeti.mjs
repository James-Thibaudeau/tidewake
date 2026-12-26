// The fight with the Yeti (Phase 20; ashore/yeti-layout.js, yeti-rules.js, yeti-pilot.js), on paper: the
// plateau's limits and the ropes' heights (a hop where the inner ring crosses one, nothing to hop on the outer);
// from every spot on the plateau a way out of every throw (where you are, where you'll be, a fan, a roller) for
// a runner reacting late; every knock-back landing on plain snow; the test runner freeing him at 30, 60 and 144
// frames a second; one standing still knocked out; one untying without looking knocked out nine times in ten,
// and still freeing him in the end; the knock-out, cover and the gentler go doing what they say.
import { join } from 'node:path';
import { testClimber } from './lib/climber.mjs';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function yeti() {
  const errors = [];
  const { ASHORE, YETI, REFITS } = await load('config.js');
  const { buildYetiLayout, plateauLocal, ropeHeight, ropeBoxes } = await load('ashore/yeti-layout.js');
  const { YetiFight, hitRadius, shotsFor, rollerFor, rollerStops, knockDir, coverOf } = await load('ashore/yeti-rules.js');
  const { yetiPilot, ropesAcross } = await load('ashore/yeti-pilot.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { overlaps } = await load('ashore/collide.js');
  const level = buildYetiLayout(), T = level.yeti, lantern = T.lantern, Y = YETI, A = ASHORE, y0 = T.c.y, hitR = hitRadius(Y), L = {}, DT = 1 / 60;
  const all = T.ropes.map(() => true), allBoxes = T.ropes.flatMap((r) => ropeBoxes(T, r, A.stepUp));
  const solid = [T.yeti, ...T.stakes, ...T.rocks, T.lantern.post];
  const ctlAt = (x, z, vx = 0, vz = 0) => {
    const c = new CharacterController(level, A);
    c.teleport(x, y0 + 0.05, z, 0);
    c.vel.x = vx; c.vel.z = vz;
    return c;
  };
  const standable = (x, z) => { plateauLocal(T, x, z, L); return L.r < T.r - A.radius - 0.2 && !overlaps(level, { x, y: y0 + 0.02, z }, A.radius, A.height); };
  const spots = [];
  for (let x = -T.r; x <= T.r; x += 1) for (let z = -T.r; z <= T.r; z += 1) if (standable(T.c.x + x + 0.5, T.c.z + z + 0.5)) spots.push({ x: T.c.x + x + 0.5, z: T.c.z + z + 0.5 });
  const ring = spots.filter((s) => Math.hypot(s.x - T.lantern.x, s.z - T.lantern.z) > Y.fight.ring);

  // ---- the plateau and the ropes
  if (Math.abs(2 * T.r - 32) > 1e-9) errors.push(`the plateau is ${2 * T.r} m across (32)`);
  if (T.stakes.length !== 6 || T.stakes.some((s, i) => Math.abs(Math.hypot(s.x - T.c.x, s.z - T.c.z) - Y.stakes.at) > 1e-6 || (i && Math.abs(Math.cos(s.a - T.stakes[i - 1].a) - 0.5) > 1e-6))) errors.push('six stakes, 60° apart, all the same way out');
  if (Math.abs(level.groundAt(T.lantern.x, T.lantern.z) - y0) > 1e-6 || plateauLocal(T, T.lantern.x, T.lantern.z, L).r > T.r - 1) errors.push('the lantern is not on the plateau, by where the path comes up');
  const rim = [];
  for (let a = 0; a < Math.PI * 2; a += 0.05) {
    const s = Math.sin(a), c = Math.cos(a), top = Math.max(...[0.3, 0.6, 0.9].map((k) => level.groundAt(T.c.x + s * (T.r + k * Y.plateau.bankW), T.c.z + c * (T.r + k * Y.plateau.bankW))));
    if (Math.abs(Math.atan2(Math.sin(a - T.turn), Math.cos(a - T.turn))) > 0.3) rim.push(top - y0);
  }
  if (Math.min(...rim) < Y.plateau.bank - 0.05) errors.push(`the bank round the rim is ${Math.min(...rim).toFixed(2)} m high in places (${Y.plateau.bank})`);
  if (!(level.groundAt(T.c.x + Math.sin(T.turn) * (T.r + 4), T.c.z + Math.cos(T.turn) * (T.r + 4)) < y0 - 0.5)) errors.push('the path does not go down out of the gap');
  for (const k of T.knots) for (const s of k.spots) {
    if (Math.hypot(s.x - k.x, s.z - k.z) > Y.reach - 0.3) errors.push(`knot ${k.i}: where you kneel is out of reach of it`);
    if (!standable(s.x, s.z)) errors.push(`knot ${k.i}: where you kneel is not plain snow`);
  }
  const heights = [];
  for (const rope of T.ropes) {
    const top = ropeHeight(rope, T.ring.inner) + rope.thick / 2, end = Math.max(...ropeBoxes(T, rope, A.stepUp).map((b) => Math.hypot(b.c[0] - T.c.x, b.c[2] - T.c.z) + b.h[0]));
    heights.push(top);
    if (!(top > A.stepUp + 0.05 && top < A.design.jumpUp - 0.2)) errors.push(`rope ${rope.i}: ${top.toFixed(2)} m up where the inner ring crosses it (a hop: over ${A.stepUp}, well under ${A.design.jumpUp})`);
    if (end > T.ring.outer - A.radius - 0.5) errors.push(`rope ${rope.i}: it reaches ${end.toFixed(1)} m out, onto the outer ring (${T.ring.outer})`);
  }
  if (!(T.ring.outer > Y.stakes.at + 1 && T.ring.outer < T.r - 1.5)) errors.push(`the outer ring (${T.ring.outer} m) should run between the stakes and the bank`);
  /** Run round a ring of radius r from angle a0 for `secs`, hopping ropes if `hop`: how far round it got (radians). */
  const lap = (r, a0, secs, hop) => {
    const c = ctlAt(T.c.x + Math.sin(a0) * r, T.c.z + Math.cos(a0) * r);
    let a = a0, round = 0, off = 0;
    for (let t = 0; t < secs; t += DT) {
      const ahead = a + 0.25, tx = T.c.x + Math.sin(ahead) * r - c.pos.x, tz = T.c.z + Math.cos(ahead) * r - c.pos.z, d = Math.hypot(tx, tz);
      const next = ropesAcross(T, all, c.pos.x, c.pos.z, tx / d, tz / d, 2)[0];
      c.update(DT, { wishX: tx / d, wishZ: tz / d, run: true, jumpPressed: hop && c.grounded && next && next.s < 0.45 + c.speed * 0.13 && next.s > 0.3, jumpHeld: true });
      const na = Math.atan2(c.pos.x - T.c.x, c.pos.z - T.c.z);
      round += Math.atan2(Math.sin(na - a), Math.cos(na - a)); a = na;
      off = Math.max(off, Math.abs(Math.hypot(c.pos.x - T.c.x, c.pos.z - T.c.z) - r));
    }
    return { round, off };
  };
  const mid = Y.stakes.first + Math.PI / 6, walk = lap(T.ring.inner, mid, 2, false), hop = lap(T.ring.inner, mid, 12, true), outer = lap(T.ring.outer, mid, 14, false);
  if (walk.round > Math.PI / 6 + 0.05) errors.push('running round the inner ring without hopping gets past a rope');
  if (hop.round < Math.PI * 2) errors.push(`hopping round the inner ring gets ${(hop.round / Math.PI * 180).toFixed(0)}° round in 12 s, not all the way`);
  if (outer.round < Math.PI * 2 || outer.off > 0.8) errors.push(`running round the outer ring without a hop gets ${(outer.round / Math.PI * 180).toFixed(0)}° round in 14 s (${outer.off.toFixed(1)} m off it at most)`);

  // ---- a way out of every throw, from every spot: reacting `react` s after the ring shows, a runner gets clear
  const react = Y.react, dirs = Array.from({ length: 16 }, (_, k) => [Math.sin((k / 16) * Math.PI * 2), Math.cos((k / 16) * Math.PI * 2)]);
  /** From `from` (moving at (vx, vz)), the best clearance any way out leaves from shots landing in `T0` s, or from a roller. */
  const getOut = (from, vx, vz, shots, T0, roller) => {
    let best = -Infinity;
    const tries = [...dirs.map((d) => ({ d })), ...(roller ? [0.1, 0.14, 0.18, 0.22].map((j) => ({ jump: j })) : [])];
    const away = shots.length ? Math.atan2(from.x - shots[0].x, from.z - shots[0].z) : 0;
    tries.sort((a, b) => (a.d ? Math.abs(Math.cos(Math.atan2(a.d[0], a.d[1]) - away) - 1) : 3) - (b.d ? Math.abs(Math.cos(Math.atan2(b.d[0], b.d[1]) - away) - 1) : 3));
    for (const w of tries) {
      const c = ctlAt(from.x, from.z, vx, vz), sp = Math.hypot(vx, vz), R = roller && { ...roller };
      let margin = Infinity, hit = false;
      for (let t = 0; t < (R ? 3 : T0) - 1e-9 && !hit; t += DT) {
        const inp = { wishX: 0, wishZ: 0, run: true, jumpPressed: false, jumpHeld: true };
        if (t < react) { if (sp) { inp.wishX = vx / sp; inp.wishZ = vz / sp; } }
        else if (w.d) {
          inp.wishX = w.d[0]; inp.wishZ = w.d[1];
          const next = ropesAcross(T, all, c.pos.x, c.pos.z, w.d[0], w.d[1], 2)[0];
          inp.jumpPressed = c.grounded && !!next && next.s < 0.45 + c.speed * 0.13;
        } else inp.jumpPressed = c.grounded && R && (c.pos.x - R.x) * R.dx + (c.pos.z - R.z) * R.dz - R.r - Y.fight.body <= R.speed * w.jump;
        if (R) {
          R.x += R.dx * R.speed * DT; R.z += R.dz * R.speed * DT;
          if (rollerStops(T, R.x, R.z, R.r)) break;
          const d = Math.hypot(c.pos.x - R.x, c.pos.z - R.z) - R.r - Y.fight.body;
          if (c.pos.y - y0 < 2 * R.r - 0.1) { margin = Math.min(margin, d); hit ||= d < 0; }
        }
        c.update(DT, inp);
      }
      if (!R) margin = Math.min(...shots.filter((s) => !s.blocked).map((s) => Math.hypot(c.pos.x - s.x, c.pos.z - s.z) - hitR));
      plateauLocal(T, c.pos.x, c.pos.z, L);
      if (L.r > T.r || c.pos.y < y0 - 0.3) continue; // (not by leaving the plateau)
      best = Math.max(best, margin);
      if (margin > 0.6) break; // (room enough: the least of these is what's reported)
    }
    return best;
  };
  const worst = {}, cases = {};
  const note = (kind, m, s) => { cases[kind] = (cases[kind] || 0) + 1; if (!worst[kind] || m < worst[kind].m) worst[kind] = { m, s }; };
  for (const s of ring) {
    const stand = { x: s.x, z: s.z, vx: 0, vz: 0 }, radial = Math.atan2(s.x - T.c.x, s.z - T.c.z);
    note('where you are', getOut(s, 0, 0, shotsFor(T, 'here', stand, Y.flight), Y.flight), s);
    note('a fan', getOut(s, 0, 0, shotsFor(T, 'fan', stand, Y.flight), Y.flight), s);
    for (const a of [radial + Math.PI / 2, radial - Math.PI / 2, radial, radial + Math.PI]) {
      const vx = Math.sin(a) * A.run, vz = Math.cos(a) * A.run, you = { x: s.x, z: s.z, vx, vz };
      note("where you'll be", getOut(s, vx, vz, shotsFor(T, 'ahead', you, Y.flight), Y.flight), s);
      note("a fan where you'll be", getOut(s, vx, vz, shotsFor(T, 'fan', you, Y.flight), Y.flight), s);
    }
    if (Math.hypot(s.x - T.c.x, s.z - T.c.z) >= Y.roller.min && !coverOf(T, s.x, s.z)) note('a roller', getOut(s, 0, 0, [], 0, rollerFor(T, stand)), s);
  }
  for (const [kind, w] of Object.entries(worst)) if (!(w.m > 0)) errors.push(`${kind}: no way out from (${w.s.x.toFixed(1)}, ${w.s.z.toFixed(1)}) for a runner reacting ${react} s late (${w.m > -Infinity ? `${(-w.m).toFixed(2)} m short` : 'every way leaves the plateau'})`);
  const lane = Y.fan - 2 * hitR;
  if (lane < 2 * A.radius) errors.push(`a fan's snowballs are ${Y.fan} m apart: the gap between them is ${lane.toFixed(2)} m, narrower than an explorer (${2 * A.radius})`);

  // ---- every knock-back lands on plain snow: from every spot, a splash on every side, ropes taut and slack
  let knocks = 0, short = 0, far = 0;
  const bad = new Map();
  for (const taut of [true, false]) {
    level.movers = taut ? allBoxes : [];
    for (const s of spots) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, d = knockDir(T, s.x, s.z, s.x + Math.sin(a) * 0.5, s.z + Math.cos(a) * 0.5, Y, A, T.ropes.map(() => taut));
        const c = ctlAt(s.x, s.z);
        c.knock(d.dx, d.dz, d.short ? Y.knock.push * 0.5 : Y.knock.push, Y.knock.hop, Y.knock.reel);
        const gap = () => Math.min(...solid.map((o) => Math.hypot(c.pos.x - o.x, c.pos.z - o.z) - o.r - A.radius)), was = gap();
        let near = Infinity;
        for (let t = 0; t < 1; t += DT) { c.update(DT, {}); for (const o of solid) near = Math.min(near, Math.hypot(c.pos.x - o.x, c.pos.z - o.z) - o.r - A.radius); }
        knocks++;
        if (d.short && Math.hypot(s.x - lantern.x, s.z - lantern.z) > Y.fight.ring) short++;
        const went = Math.hypot(c.pos.x - s.x, c.pos.z - s.z);
        if (taut === false) far = Math.max(far, went);
        plateauLocal(T, c.pos.x, c.pos.z, L);
        const why = L.r > T.r - 0.1 ? 'over the rim' : Math.abs(c.pos.y - y0) > 0.03 || !c.grounded ? `${(c.pos.y - y0).toFixed(2)} m off the snow` : near < Math.min(0.01, was - 0.02) ? 'into a stake, a rock, him or the post' : c.speed > 0.05 ? 'still sliding' : null;
        if (why && !bad.has(why)) bad.set(why, `a knock from (${s.x.toFixed(1)}, ${s.z.toFixed(1)}) ${taut ? 'with the ropes taut' : 'with no rope'}`);
      }
    }
  }
  level.movers = allBoxes;
  for (const [why, where] of bad) errors.push(`${where} lands you ${why}`);
  if (short) errors.push(`${short} knocks in the ring found no safe way to go and fell back to a short one towards him`);
  if (far > Y.knock.reach) errors.push(`a knock carries you ${far.toFixed(2)} m, further than YETI.knock.reach (${Y.knock.reach}) that knockDir keeps clear`);

  // ---- the fight, played
  /** A fight played from the lantern by `make(F, ctl)`'s input: what happened, and every knock checked as it lands. */
  const play = (make, { fps = 60, seed = 1, start = null, limit = 240, tries = 0, outs = 1, setup = null } = {}) => {
    const lv = buildYetiLayout(), F = new YetiFight(lv, { seed, tries }), c = new CharacterController(lv, A);
    c.teleport(start?.x ?? lantern.x, y0 + 0.2, start?.z ?? lantern.z, lantern.yaw);
    setup?.(F, c);
    const drive = make(F, c), dt = 1 / fps, r = { F, ctl: c, hits: 0, outs: 0, first: null, freed: null, t: 0, why: null, hitAt: [], log: [] };
    let landing = null;
    for (; r.t < limit; r.t += dt) {
      const ev = F.update(dt, c, drive(dt, F, c));
      c.update(dt, ev.input);
      if (ev.hit) { r.hits++; r.hitAt.push({ t: r.t }); landing = r.t; }
      if (landing != null && r.t - landing > 0.9) {
        landing = null;
        plateauLocal(T, c.pos.x, c.pos.z, L);
        if (F.state === 'fight' && (L.r > T.r - 0.1 || Math.abs(c.pos.y - y0) > 0.03)) r.why ||= `a hit at ${r.t.toFixed(1)} s left them ${L.r > T.r - 0.1 ? 'over the rim' : `${(c.pos.y - y0).toFixed(2)} m off the snow`}`;
      }
      if (ev.out) { r.outs++; r.first ??= r.t; if (r.outs >= outs && !ev.freed) { r.t += dt; break; } }
      if (ev.freed) { r.freed = ev.freed; break; }
    }
    r.log = F.log;
    return r;
  };
  const apart = (r, what) => {
    const L2 = r.log;
    for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length && L2[j].t - L2[i].t < Y.apart; j++) {
      if (Math.hypot(L2[i].x - L2[j].x, L2[i].z - L2[j].z) < Y.splash) { errors.push(`${what}: two snowballs landed ${(L2[j].t - L2[i].t).toFixed(2)} s apart in the same place`); return; }
    }
  };
  const pilot = (opts) => (F, c) => yetiPilot(F, c, opts);
  const times = [];
  for (const fps of [30, 60, 144]) {
    const r = play(pilot({}), { fps }), what = `the test runner at ${fps} frames a second`;
    if (r.why) errors.push(`${what}: ${r.why}`);
    if (!r.freed) errors.push(`${what}: not freed in ${r.t.toFixed(0)} s (${r.hits} hits, ${r.outs} knock-outs)`);
    else if (r.hits > 2 || r.outs) errors.push(`${what}: freed him with ${r.hits} hits`);
    else times.push(`${r.t.toFixed(1)} s, ${r.hits} hit${r.hits === 1 ? '' : 's'}`);
    apart(r, what);
  }
  // ---- one standing still, in the open: knocked out; then by the lantern, three mittens and six knots, and nothing thrown till you're in
  const stand = { x: T.c.x + Math.sin(T.turn) * 8, z: T.c.z + Math.cos(T.turn) * 8 };
  const still = play(() => () => ({}), { start: stand });
  if (still.outs !== 1 || still.first > 3 * Y.stages[0].gap + Y.windUp + Y.flight + 0.5) errors.push(`one standing still: ${still.outs ? `knocked out after ${still.first.toFixed(1)} s` : 'never knocked out'}`);
  else {
    const { F, ctl } = still;
    let throws = 0;
    for (let t = 0; t < Y.out + 6; t += DT) { const ev = F.update(DT, ctl, {}); ctl.update(DT, ev.input); if (ev.wind || ev.threw) throws++; }
    if (Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z) > 0.3 || F.mittens !== Y.hits || F.left !== 6 || F.tries !== 1 || F.state !== 'wait') errors.push(`knocked out: you come round ${Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z).toFixed(1)} m from the lantern with ${F.mittens} mittens and ${F.left} knots (${F.state})`);
    if (throws) errors.push('knocked out: he throws at someone standing by the lantern');
    let first = null;
    for (let t = 0; t < 4 && first == null; t += DT) { const ev = F.update(DT, ctl, {}); ctl.update(DT, { wishX: -Math.sin(T.turn), wishZ: -Math.cos(T.turn) }); if (ev.wind) first = Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z); }
    if (first == null || first < Y.fight.ring || first > Y.fight.ring + 2) errors.push(`he starts throwing ${first == null ? 'never' : `${first.toFixed(1)} m in from the lantern`} (${Y.fight.ring})`);
  }
  // ---- one untying as fast as it can without looking: knocked out nine times in ten, and free in the end all the same
  const mashers = [];
  for (let s = 1; s <= 10; s++) {
    const a = Y.stakes.first + (s / 10) * Math.PI * 2;
    const r = play(pilot({ masher: true }), { seed: s, fps: [30, 60, 144][s % 3], start: s > 3 ? { x: T.c.x + Math.sin(a) * 8, z: T.c.z + Math.cos(a) * 8 } : null, outs: 12, limit: 400 });
    mashers.push(r);
    if (r.why) errors.push(`a masher (${s}): ${r.why}`);
    apart(r, `a masher (${s})`);
  }
  const knocked = mashers.filter((r) => r.first != null).length, stuck = mashers.filter((r) => !r.freed);
  if (knocked < 9) errors.push(`one untying without looking is knocked out ${knocked} times in ten (at least nine)`);
  if (stuck.length) errors.push(`one untying without looking is still at it after ${stuck.map((r) => `${r.outs} knock-outs`).join(', ')}: nobody should be stuck`);
  // ---- behind a rock: his throws hit the rock, until he lobs one over
  const rock = T.rocks[0], ra = Math.atan2(rock.x - T.c.x, rock.z - T.c.z), behind = { x: rock.x + Math.sin(ra) * (rock.r + 0.9), z: rock.z + Math.cos(ra) * (rock.r + 0.9) };
  if (!coverOf(T, behind.x, behind.z)) errors.push('behind a rock is not cover');
  const hid = play(() => () => ({}), { start: behind });
  if (!hid.hitAt.length || hid.hitAt[0].t < Y.hide || !hid.log.some((l) => l.blocked)) errors.push(`behind a rock: ${hid.hitAt.length ? `hit after ${hid.hitAt[0].t.toFixed(1)} s` : 'never hit'}, ${hid.log.filter((l) => l.blocked).length} snowballs on the rock (a lob over it once you've hidden ${Y.hide} s)`);
  // ---- the gentler go: after two knock-outs slower; after four, what's untied stays untied
  const gentle = new YetiFight(buildYetiLayout(), { tries: Y.gentle.after });
  if (Math.abs(gentle.windUp - Y.windUp * Y.gentle.slow) > 1e-9 || Math.abs(gentle.flight - Y.flight * Y.gentle.slow) > 1e-9 || new YetiFight(buildYetiLayout(), { tries: Y.gentle.after - 1 }).slow !== 1) errors.push('after two knock-outs his wind-up and flight should be slower, and not before');
  const kept = play(() => () => ({}), { start: stand, tries: Y.gentle.keep - 1, setup: (F) => { F.knots[0].untied = F.knots[3].untied = true; F.ropes(); } });
  { const { F, ctl } = kept; for (let t = 0; t < Y.out + 0.5; t += DT) F.update(DT, ctl, {}); if (F.left !== 4 || F.level.movers.some((b) => b.rope === 0 || b.rope === 3)) errors.push(`after ${Y.gentle.keep} knock-outs the knots untied should stay untied (${F.left} left)`); }
  const reset = play(() => () => ({}), { start: stand, tries: Y.gentle.keep - 2, setup: (F) => { F.knots[0].untied = true; F.ropes(); } });
  { const { F, ctl } = reset; for (let t = 0; t < Y.out + 0.5; t += DT) F.update(DT, ctl, {}); if (F.left !== 6 || F.level.movers.filter((b) => b.rope != null).length !== allBoxes.length) errors.push(`before ${Y.gentle.keep} knock-outs every knot is tied again (${F.left} left)`); }

  // ---- the island (20.2): the climb within its limits, the test climber from the beach to the plateau's lantern and to the flower
  const { validateYeti, YETI_COAST, coastR, yetiToSea } = await load('ashore/yeti-layout.js');
  const v = validateYeti(level, A);
  errors.push(...v.errors);
  const climber = await testClimber(), climbed = climber(level, level.route, 'the climb', errors, 2), used = { ...climber.stats };
  if (!errors.length && !(used.ladders === 1 && used.gusts === 2)) errors.push(`the climber should climb one ladder and hop twice in a gust: ${used.ladders}, ${used.gusts}`);
  const flo = level.flower, way = flo.way.map(([x, z]) => ({ x, z, y: y0 }));
  const toFlower = climber(level, [...level.route.slice(0, flo.after + 1), ...way, { x: flo.x, y: flo.y, z: flo.z }], 'to the flower', errors, 2) - climbed;
  let metres = 0;
  for (let i = 1; i < level.route.length; i++) metres += Math.hypot(level.route[i].x - level.route[i - 1].x, level.route[i].z - level.route[i - 1].z);
  // ---- the island in the game's own world: the one the dice called YETI.was, renamed with no dice; cold, the plan's size, near
  // Frostharbor and far from any other level of its own; its coast where the level says; its level picked by name, at version 0
  const { SECRET_ISLANDS } = await load('config.js');
  const { formSdf } = await load('island-forms.js');
  const { flowerOf } = await load('ashore/flowers.js');
  const { levelVersion, meetLevel } = await load('ashore/plans.js');
  const { world } = await realWorld();
  const I = world.islands.find((K) => K.name === SECRET_ISLANDS.yeti), H = world.islands.find((K) => K.name === 'Frostharbor');
  let coastOff = 0, ownFar = Infinity;
  if (!I || world.islands.some((K) => K.name === Y.was)) errors.push(`the island the dice called ${Y.was} should be ${SECRET_ISLANDS.yeti}`);
  else {
    if (I.biome !== 'cold' || I.port || I.landmark || I.isReef || !I.yeti) errors.push(`${I.name} should be an ordinary cold island, with where its plateau is (world.js)`);
    if (!(I.r >= 60 && I.r <= 90)) errors.push(`${I.name} is ${I.r.toFixed(0)} m round (60 to 90)`);
    if (Math.hypot(I.x - H.x, I.z - H.z) > 1500) errors.push(`${I.name} is ${Math.hypot(I.x - H.x, I.z - H.z).toFixed(0)} m from Frostharbor (1.5 km at most)`);
    const own = world.islands.filter((K) => K !== I && (K.landmark || K.wreck || K.mountain || Object.values(SECRET_ISLANDS).includes(K.name)));
    ownFar = Math.min(...own.map((K) => Math.hypot(K.x - I.x, K.z - I.z)), Math.hypot(world.wreck.x - I.x, world.wreck.z - I.z));
    if (ownFar < 2000) errors.push(`${I.name} is ${ownFar.toFixed(0)} m from another island with a level of its own (2 km at least)`);
    YETI_COAST.forEach((d, k) => {
      const a = (k / YETI_COAST.length) * Math.PI * 2, out = yetiToSea(I, Math.sin(a) * d, Math.cos(a) * d), back = yetiToSea(I, Math.sin(a) * (d - 1.5), Math.cos(a) * (d - 1.5));
      coastOff = Math.max(coastOff, Math.abs(formSdf(I, out.x, out.z)));
      if (Math.abs(formSdf(I, out.x, out.z)) > 1.2 || formSdf(I, back.x, back.z) > 0) errors.push(`the level's coast at bearing ${a.toFixed(2)} is ${formSdf(I, out.x, out.z).toFixed(1)} m from the island's at sea`);
    });
    if (YETI_COAST.some((d, k) => Math.abs(coastR((k / YETI_COAST.length) * Math.PI * 2) - d) > 1e-9)) errors.push('coastR does not read YETI_COAST');
    if (flowerOf(I) !== 'poppy') errors.push(`${I.name} should grow the cold biome's poppy, not ${flowerOf(I)}`);
    if (levelVersion(I) !== 0) errors.push(`${I.name}'s level is no plan's: version 0, not ${levelVersion(I)}`);
    // an old save's record of Lark Rest, as a plan laid it out: still visited, its chest still found, its coins fresh
    const rec = meetLevel({ visited: true, coins: ['c1', 'c2'], caches: ['g0'], chest: true, lv: 3 }, levelVersion(I));
    if (!rec.visited || !rec.chest || rec.coins.length || rec.caches.length || rec.lv !== 0) errors.push(`an old save's record of ${Y.was}: ${JSON.stringify(rec)}`);
  }
  const ashoreSrc = source[join(SRC, 'ashore', 'ashore.js')];
  if (!/\[SECRET_ISLANDS\.yeti\]: buildYetiLevel/.test(ashoreSrc)) errors.push('ashore.js should pick buildYetiLevel by the island\'s name (SECRET_LEVELS)');

  // ---- 20.5, the game round the fight: where he sits once free; the rumour, the wail, the search circle, the freeing
  // and the hand-in on paper (yeti.js, with a stand-in for the game); every line used; the rewards
  let flow = '';
  {
    const r = T.rim;
    if (!r) errors.push('the plateau has no rim spot for him once he is free (YETI.rim)');
    else {
      const d = Math.hypot(r.x - T.c.x, r.z - T.c.z);
      if (d + T.yeti.r > T.r - 0.2) errors.push(`his spot on the rim is ${d.toFixed(1)} m out: he would sit in the bank (the plateau is ${T.r} m)`);
      for (const [what, c, room] of [...T.stakes.map((k) => ['a stake', k, 0.6]), ...T.rocks.map((k) => ['a rock', k, 0.6]), ['the lantern', T.lantern.post, 1.5], ['the flower', { ...level.flower, r: 0.3 }, 1.5], ['the path', { x: T.lantern.x, z: T.lantern.z, r: 0 }, 4]]) {
        const gap = Math.hypot(r.x - c.x, r.z - c.z) - (c.r || 0) - T.yeti.r;
        if (gap < room) errors.push(`his spot on the rim is ${gap.toFixed(2)} m from ${what} (wants ${room} m)`);
      }
      if (Math.abs(Math.atan2(Math.sin(r.yaw - Math.atan2(r.x - T.c.x, r.z - T.c.z)), Math.cos(r.yaw - Math.atan2(r.x - T.c.x, r.z - T.c.z)))) > 1e-6) errors.push('on the rim he should face out, away from the middle');
    }
    const { Yeti, PORT, FLAG } = await load('yeti.js');
    const { blankYeti: blank } = await load('ashore/yeti-rules.js');
    const { paintInfo, isEarned, keyOf } = await load('paints.js');
    const { SIGHTINGS } = await load('story-text.js');
    const { LOG } = await load('sightings.js');
    const { NEWS_LINES } = await load('home-text.js');
    const played = [], found = [];
    const state = { yeti: blank(), upgrades: { anchor: 3 }, banked: 0, stats: {}, paints: [], story: { flags: {} }, sightings: { seen: {} }, day: 5 };
    const game = {
      state, world, mode: 'sailing', boat: { pos: { x: 0, z: 0 } }, env: { night: 0 }, weather: { p: { fog: 0 } },
      events: { on() {}, emit() {} }, quests: { Q: { pinned: null }, version: 0, pin(id) { this.Q.pinned = id; } },
      audio: { play: (name, opts) => played.push([name, opts]) },
      ui: { toast() {}, refreshPort() {}, isStoryOpen: false, isFoundOpen: false, showFound: async (o) => { found.push(o); } },
      savePortState() {}, saveVoyage() {},
    };
    const Ye = new Yeti(game), other = world.ports.find((P) => P !== H);
    if (Ye.island !== I || Ye.port !== H || PORT !== H?.name) errors.push(`yeti.js should find ${I?.name} and ${PORT}`);
    if (Ye.offered(H)) errors.push('the rumour is on the board before the ice spikes are fitted');
    state.upgrades.anchor = REFITS.length - 1;
    if (!Ye.offered(H) || Ye.offered(other) || !Ye.card(H)) errors.push(`the rumour should be on ${PORT}'s board once the ice spikes are fitted, and nowhere else`);
    if (Ye.quests().length || Ye.portNote(other)) errors.push('before the rumour is taken there is nothing to track, and no talk of him anywhere but Frostharbor');
    // at sea, quest or no quest: by day and in clear weather nothing; at night in earshot a wail, nearer the louder
    const sail = (x, z, night, fog, secs = 30) => { played.length = 0; game.env.night = night; game.weather.p.fog = fog; game.boat.pos = { x, z }; for (let t = 0; t < secs; t += 0.1) Ye.update(0.1); return played.filter(([n]) => n === 'yeti-wail'); };
    const S = Y.sea, py = I.yeti;
    if (sail(py.x + S.hear * 0.5, py.z, 0, 0).length) errors.push('he wails at sea by day in clear weather');
    const close = sail(py.x + S.hear * 0.3, py.z, 1, 0), far = sail(py.x + S.hear * 0.9, py.z, 1, 0), fog = sail(py.x + S.hear * 0.5, py.z, 0, 1);
    if (!close.length || !far.length || !fog.length) errors.push('at night or in fog within earshot he should be heard at sea');
    else if (!(close[0][1].near > far[0][1].near && close[0][1].volume > far[0][1].volume)) errors.push('his wail should be nearer and louder the closer you sail');
    if (sail(py.x + S.hear + 50, py.z, 1, 1).length) errors.push(`he is heard further off than ${S.hear} m`);
    // taken: on the tracker, a search circle round the whole island (not the island itself), never stale
    Ye.take();
    const q = Ye.quests(), t = Ye.target();
    if (state.yeti.stage !== 'heard' || q.length !== 1 || q[0].id !== 'yeti' || q[0].type !== 'story' || game.quests.Q.pinned !== 'yeti') errors.push('taking the rumour should put it on the tracker, pinned');
    if (!t?.r || Math.hypot(t.x - I.x, t.z - I.z) + I.r > t.r || (Math.hypot(t.x - py.x, t.z - py.z) < 50)) errors.push('the search circle should hold the whole island, and not sit on it');
    if (Ye.offered(H)) errors.push('the rumour is still on the board once taken');
    // freed: kept with the fewest hits, his card in the log; and then the wailing stops
    Ye.freed(I, 2); Ye.freed(I, 3);
    if (state.yeti.stage !== 'freed' || state.yeti.best !== 2 || !state.sightings.seen.yeti) errors.push(`freed, the record should be freed with a best of 2 and his card in the log: ${JSON.stringify(state.yeti)}`);
    if (sail(py.x + 100, py.z, 1, 1).length) errors.push('he still wails at sea once he is free');
    const told = Ye.target();
    if (!told || Math.hypot(told.x - H.dock.x, told.z - H.dock.z) > 1 || told.r) errors.push('once he is free the tracker should point at Frostharbor');
    // told at Frostharbor (and only there): the gold, the flag (given with its card, so the yard needn't say it again), two cards
    await Ye.onDock(other);
    if (state.yeti.stage !== 'freed') errors.push('docking somewhere else should tell nobody');
    await Ye.onDock(H);
    if (state.yeti.stage !== 'told' || state.banked !== Y.gold || !state.paints.includes(FLAG) || found.length !== 2 || (state.stats.quests || 0) !== 1) errors.push(`told at Frostharbor: ${JSON.stringify({ stage: state.yeti.stage, banked: state.banked, paints: state.paints, cards: found.length })}`);
    await Ye.onDock(H);
    if (state.banked !== Y.gold || found.length !== 2) errors.push('he is told of twice');
    if (Ye.quests().length || Ye.portNote(H)?.text === undefined) errors.push('once told, nothing to track and the hunters telling your story');
    // an old save that freed him and never took the rumour is told all the same
    const s2 = { ...state, yeti: { stage: 'freed', tries: 0, best: 0 }, banked: 0, paints: [], stats: {} };
    game.state = s2;
    await Ye.onDock(H);
    if (s2.yeti.stage !== 'told' || s2.banked !== Y.gold) errors.push('freed without the rumour, docking at Frostharbor should still tell the old salt');
    game.state = state;
    flow = `told for ${Y.gold} gold and the flag; heard ${S.hear} m off at night or in fog`;
    // the rewards: the flag at the paint yard (earned once told), his card with its picture and its count, Grandma's line
    const flag = paintInfo(...FLAG.split(':'));
    if (!flag || flag.kind !== 'flag' || !flag.earn || keyOf(flag) !== FLAG) errors.push(`${FLAG} should be an earned flag at the paint yard`);
    else if (isEarned({ yeti: { stage: 'freed' } }, flag) || !isEarned({ yeti: { stage: 'told' } }, flag)) errors.push(`${FLAG} should be earned once he's told of, not before`);
    const card = SIGHTINGS.yeti;
    if (!LOG.includes('yeti') || !card?.name || !card.hint || !card.about || card.best?.length !== 3) errors.push('the Sightings tab should have his card: name, hint, about, and three ways to say how many splats');
    if (!/^\s*yeti: \(seen\) =>/m.test(source[join(SRC, 'ui', 'icons.js')])) errors.push('his Sightings card has no picture (SIGHTING_ART.yeti in ui/icons.js)');
    if (!NEWS_LINES['yeti:freed']?.did || !NEWS_LINES['yeti:freed'].says) errors.push('Grandma has nothing to say about the Yeti (yeti:freed)');
    // every line of yeti-text.js is used, by its group and key
    const words = await load('yeti-text.js'), rest = Object.entries(source).filter(([f]) => f.startsWith(SRC) && !f.endsWith('yeti-text.js')).map(([, t]) => t).join('\n');
    for (const [group, lines] of Object.entries(words)) for (const key of Object.keys(lines)) if (!rest.includes(`${group}.${key}`)) errors.push(`yeti-text.js: ${group}.${key} is never used`);
    // the island's game side is wired in: the play, and the score's moment
    if (!/this\.yeti = new YetiPlay\(this\)/.test(ashoreSrc) || !/yeti: this\.yeti\.musicMoment\(\)/.test(ashoreSrc)) errors.push('ashore.js should run YetiPlay and hand its moment to the score (musicPlace)');
  }

  const fmt = (k) => `${k} ${worst[k] ? worst[k].m.toFixed(2) : '?'} m`;
  const island = `${I?.name} (was ${Y.was}): ${I?.r.toFixed(0)} m round, ${Math.hypot(I.x - H.x, I.z - H.z).toFixed(0)} m from Frostharbor, ${(ownFar / 1000).toFixed(1)} km from any other level of its own, the coast within ${coastOff.toFixed(1)} m; the climb ${metres.toFixed(0)} m, ${v.stats.hops} hops (${v.stats.up.toFixed(2)} m up, ${v.stats.gap.toFixed(2)} m across at most), a ${v.stats.ladder} m ladder, ${v.stats.runs} runs at the cliffs; beach to the plateau's lantern in ${climbed.toFixed(0)} s (${used.jumps} jumps, ${used.waited.toFixed(1)} s waiting out the gust), then to the flower in ${toFlower.toFixed(0)} s`;
  // his look (20.3): the gallery shows him, the ropes, the snow and the poses in every light
  {
    const { SHEETS } = await load('gallery/sheets.js');
    const at = (name) => new Set((SHEETS[name]?.make({}).cells || []).filter((c) => c.q.show === 'yeti').map((c) => c.q.at));
    const all = at('yeti');
    for (const a of ['sit', 'scoop', 'throw', 'roll', 'roar', 'stand', 'wave', 'lope', 'ropes', 'knot', 'whip', 'slack', 'ball', 'fan', 'splash', 'forming', 'roller', 'burst', 'screen', 'kneel', 'hit', 'dazed', 'bonk']) if (!all.has(a)) errors.push(`the gallery's yeti sheet has no ${a}`);
    const lit = new Set((SHEETS['yeti-lights']?.make({}).cells || []).map((c) => c.q.light));
    for (const l of ['dawn', 'noon', 'sunset', 'night', 'overcast']) if (!lit.has(l)) errors.push(`the gallery's yeti-lights sheet has no ${l}`);
  }
  return { errors, note: `${island}; ${spots.length} spots on the plateau; the ropes ${Math.min(...heights).toFixed(2)} m up at the inner ring (a hop), none on the outer; a way out of every throw for a runner reacting ${react} s late, the least room to spare (of up to 0.6 m): ${Object.keys(worst).map(fmt).join(', ')} (${Object.values(cases).reduce((a, b) => a + b, 0)} throws); a fan leaves ${lane.toFixed(2)} m between its splashes; ${knocks} knocks all on plain snow, ${far.toFixed(2)} m at most; the test runner frees him in ${times.join('; ')} at 30, 60 and 144 frames a second; one standing still is knocked out in ${still.first?.toFixed(1)} s; ${knocked} of 10 untying without looking are knocked out, and all free him within ${Math.max(...mashers.map((r) => r.outs + 1))} tries; ${flow}` };
}
