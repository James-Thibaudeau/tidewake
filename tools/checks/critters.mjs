// Crabs and gulls (ashore/critters.js): what a bump does to the real
// controller, the ways past a crab, a gull that only catches whoever stands
// still, and on islands of every tier in every biome (`count` each) a test
// explorer bumped by every crab and gull, steering every way after it,
// that is never left in the water, down a drop, on ice or on the climb.
import { load } from './lib/source.mjs';

/** How far a bump carries you on the flat if you do nothing (m), with the real controller. */
function carriedFlat(P, CharacterController) {
  const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, P);
  ctl.teleport(0, 0, 0, 0);
  ctl.knock(1, 0, P.critter.push, P.critter.hop, P.critter.reel);
  for (let k = 0; k < 120; k++) ctl.update(1 / 60, {});
  return ctl.pos.x;
}

/** How high a held jump from a standstill rises (m), with the real controller. */
function jumpTop(P, CharacterController) {
  const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, P);
  ctl.teleport(0, 0, 0, 0);
  let top = 0;
  for (let k = 0; k < 120; k++) { ctl.update(1 / 120, { jumpPressed: k === 0, jumpHeld: true }); top = Math.max(top, ctl.pos.y); }
  return top;
}

export const parts = 2;

export default async function critters(count = 8, part) {
  const errors = [];
  const { layoutLevel } = await load('ashore/modules.js');
  const { PLANS } = await load('ashore/plans.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES, ASHORE } = await load('config.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { Critters } = await load('ashore/critters.js');
  const { Hazards } = await load('ashore/hazards.js');
  const C = ASHORE.critter, DT = 1 / 60;
  const flat = (critters) => ({ colliders: [], groundAt: () => 0, groundTag: () => 'grass', waterY: -9, critters });
  const stand = (level, x, z) => { const ctl = new CharacterController(level, ASHORE); ctl.teleport(x, level.groundAt(x, z) + 0.05, z, 0); return ctl; };
  /** Run `secs` of the controller and the critters; input(k, ctl) steers; returns what happened. */
  const run = (ctl, cr, secs, input, opts) => {
    const seen = { bumps: 0, swoops: 0, cries: 0, splashed: false, first: null };
    for (let k = 0; k < secs / DT; k++) {
      const ev = ctl.update(DT, input(k, ctl) || {});
      if (ev.splashed) seen.splashed = true;
      const ce = cr.update(DT, ctl, opts);
      if (ce.bumped) seen.bumps++;
      if (ce.swooped) seen.swoops++;
      if (ce.cry) seen.cries++;
      if ((ce.bumped || ce.swooped) && !seen.first) seen.first = { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, vx: ctl.vel.x, vz: ctl.vel.z, k };
    }
    return seen;
  };
  // ---- a bump on the flat: a real knock, well short of the room kept for it
  let carried = 0;
  {
    const ctl = stand(flat(), 0, 0);
    ctl.knock(1, 0, C.push, C.hop, C.reel);
    let top = 0;
    for (let k = 0; k < 120; k++) { ctl.update(DT, {}); top = Math.max(top, ctl.pos.y); }
    carried = ctl.pos.x;
    // (whatever you do as you are bumped, it carries you the same: running on with it or
    // mashing jump must not send you flying with the bump's speed)
    for (const [how, input] of [['running on with it', () => ({ wishX: 1, run: true })], ['mashing jump', (k) => ({ jumpPressed: k % 3 === 0, jumpHeld: true })], ['pushing back', () => ({ wishX: -1 })]]) {
      const c2 = stand(flat(), 0, 0);
      c2.knock(1, 0, C.push, C.hop, C.reel);
      for (let k = 0; k < C.reel / DT; k++) c2.update(DT, input(k));
      for (let k = 0; k < 60; k++) c2.update(DT, {});
      if (Math.abs(c2.pos.x - carriedFlat(ASHORE, CharacterController)) > 0.12) errors.push(`${how} while a bump lasts carries you ${c2.pos.x.toFixed(2)} m: it should make no difference`);
    }
    if (!(carried > 0.9 && carried < C.reach - 0.3)) errors.push(`a bump carries you ${carried.toFixed(2)} m (expected 0.9 to ${(C.reach - 0.3).toFixed(1)}: reach is ${C.reach})`);
    if (!(top > 0.15 && top < 0.6)) errors.push(`a bump lifts you ${top.toFixed(2)} m (expected a small hop, 0.15-0.6)`);
    const a = jumpTop(ASHORE, CharacterController);
    if (a < C.crab.over + 0.6) errors.push(`a jump rises ${a.toFixed(2)} m: too little to clear a crab (over ${C.crab.over})`);
  }
  // ---- one crab on the flat, its line along x: walk into it and you are bumped back,
  // but not for good; a jump clears it; so does walking round the end of its line
  const oneCrab = () => new Critters(flat({ crabs: [{ id: 'c', ax: -2, az: 0, bx: 2, bz: 0, y: 0, start: 0.5 }], gulls: [] }), ASHORE);
  {
    let cr = oneCrab(), ctl = stand(cr.level, 0, -4);
    let back = 0;
    const seen = run(ctl, cr, 6, (k, c) => { back = Math.min(back, c.vel.z); return { wishX: 0, wishZ: 1 }; });
    if (!seen.bumps) errors.push('walking into a crab does nothing');
    if (back > -C.push * 0.8) errors.push(`a crab's bump sends you back at ${(-back).toFixed(1)} m/s, not ${C.push}`);
    if (ctl.pos.z < 2) errors.push(`bumped by a crab, the explorer never got past it (${seen.bumps} bumps, still at z ${ctl.pos.z.toFixed(1)})`);
    if (seen.bumps > 2) errors.push(`one crab bumped a walker ${seen.bumps} times on one crossing`);
    cr = oneCrab(); ctl = stand(cr.level, 0, -4);
    const hop = run(ctl, cr, 3, (k, c) => ({ wishX: 0, wishZ: 1, jumpPressed: c.grounded && c.pos.z > -1.5 && c.pos.z < -1.2, jumpHeld: true }));
    if (hop.bumps || ctl.pos.z < 2) errors.push(`a jump over a crab: ${hop.bumps} bumps, ended at z ${ctl.pos.z.toFixed(1)}`);
    cr = oneCrab(); ctl = stand(cr.level, 3.2, -4);
    const round = run(ctl, cr, 3, () => ({ wishX: 0, wishZ: 1 }));
    if (round.bumps) errors.push('walking round the end of a crab\'s line still gets you bumped');
    cr = oneCrab(); ctl = stand(cr.level, 0, -4);
    const quiet = run(ctl, cr, 3, () => ({ wishX: 0, wishZ: 1 }), { quiet: true });
    if (quiet.bumps) errors.push('a crab bumps you while a race is on');
  }
  // ---- one gull on the flat: stand on its patch and it bumps you towards the middle;
  // keep walking and it never does; it leaves you alone at night, and off its patch
  const oneGull = () => new Critters(flat({ crabs: [], gulls: [{ id: 'g', x: 0, y: 0, z: 0, r: 4, start: 0.2, turn: 1 }] }), ASHORE);
  let dives = 0;
  {
    let cr = oneGull(), ctl = stand(cr.level, 3, 0);
    const still = run(ctl, cr, C.gull.wait[1] + C.gull.warn + 3, () => ({}));
    if (!still.swoops) errors.push(`standing on a gull's patch for ${(C.gull.wait[1] + C.gull.warn + 3).toFixed(0)} s: ${still.cries} cries, never bumped`);
    else {
      if (!(still.first.vx < -C.push * 0.8)) errors.push(`a gull bumps you ${still.first.vx.toFixed(1)}, ${still.first.vz.toFixed(1)} m/s: not towards the middle of its patch`);
      if (still.first.k * DT < C.gull.wait[0] + C.gull.warn) errors.push(`a gull dived after only ${(still.first.k * DT).toFixed(1)} s`);
    }
    if (Math.hypot(ctl.pos.x, ctl.pos.z) > 4) errors.push('a gull bumped the explorer off its patch');
    cr = oneGull(); ctl = stand(cr.level, 2.4, 0);
    const walk = run(ctl, cr, 90, (k, c) => { const a = Math.atan2(c.pos.z, c.pos.x), out = 2.4 - Math.hypot(c.pos.x, c.pos.z); return { wishX: -Math.sin(a) + Math.cos(a) * out, wishZ: Math.cos(a) + Math.sin(a) * out }; });
    dives = walk.cries;
    if (walk.swoops) errors.push(`a gull caught a walker ${walk.swoops} times in ${walk.cries} dives: keeping moving should be enough`);
    if (walk.cries < 5) errors.push(`a gull dived only ${walk.cries} times at a walker in 90 s`);
    cr = oneGull(); ctl = stand(cr.level, 3, 0);
    const night = run(ctl, cr, 30, () => ({}), { night: 1 });
    if (night.cries || night.swoops) errors.push('a gull dives in the dark');
    cr = oneGull(); ctl = stand(cr.level, 4.6, 0);
    const off = run(ctl, cr, 30, () => ({}));
    if (off.cries || off.swoops) errors.push('a gull dives at someone off its patch');
    cr = oneGull(); ctl = stand(cr.level, 3, 0); ctl.pos.y = 2; // (up on something over the patch)
    for (let k = 0; k < 30 / DT; k++) { ctl.pos.y = 2; if (cr.update(DT, ctl).cry) { errors.push('a gull dives at someone high above its patch'); break; } }
  }
  if (!part.first) errors.length = 0; // (everything above is quick: every part does it, the first reports it)
  // ---- on real islands: every crab and gull bumps a test explorer, who then steers
  // every way a player might; none of it ends anywhere that hurts
  const STEER = {
    'letting go': () => ({}),
    'running on with it': (k, c, f) => (k < 0.6 / DT ? { wishX: f.vx, wishZ: f.vz, run: true } : {}),
    'pushing back': (k, c, f) => (k < 0.5 / DT ? { wishX: -f.vx, wishZ: -f.vz } : {}),
    'mashing jump': (k) => (k < 0.7 / DT ? { jumpPressed: k % 3 === 0, jumpHeld: true } : {}),
  };
  const steers = Object.entries(STEER);
  let bumps = 0, islands = 0, far = 0;
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
    const rng = mulberry32(4412);
    const many = PLANS[plan].fallback ? Math.ceil(count / 2) : count;
    for (let i = 0; i < many; i++) {
      const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan });
      const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
      const what = `${plan}: ${biome} seed ${I.seed} (${L.tier})`;
      islands++;
      let n = 0;
      /** After a bump at `f`, steer `how` for 1.6 s and see where that leaves the explorer. */
      const after = (name, ctl, cr, f, home, room) => {
        const [how, steer] = steers[n++ % steers.length];
        const hz = new Hazards(level, ASHORE);
        let wet = false, thrown = false, blown = false;
        for (let k = 0; k < 1.6 / DT; k++) {
          if (ctl.update(DT, steer(k, ctl, f)).splashed) wet = true;
          const h = hz.update(DT, ctl);
          if (h.launched) thrown = true;
          if (h.wind) blown = true;
          cr.update(DT, ctl);
        }
        const p = ctl.pos, to = `${name}, then ${how}`;
        bumps++;
        const d = home(p);
        far = Math.max(far, how === 'letting go' ? Math.hypot(p.x - f.x, p.z - f.z) : 0);
        if (wet || p.y < 0.4) errors.push(`${what}: bumped by ${to}: in the water`);
        else if (p.y < f.y - 1) errors.push(`${what}: bumped by ${to}: fell ${(f.y - p.y).toFixed(1)} m`);
        else if (thrown || blown) errors.push(`${what}: bumped by ${to}: into a ${thrown ? 'steam vent' : 'gust'}`);
        else if (!ctl.grounded || ctl.groundOn) errors.push(`${what}: bumped by ${to}: ended ${ctl.grounded ? 'on a ' + (ctl.groundOn.tag || 'piece') : 'in the air'}`);
        else if (ctl.groundTag === 'ice') errors.push(`${what}: bumped by ${to}: onto ice`);
        else if (how === 'letting go' && d > room) errors.push(`${what}: bumped by ${to}: carried ${d.toFixed(2)} m from it, past the ${room.toFixed(2)} m kept clear`);
      };
      L.critters.crabs.forEach((c, ci) => {
        const len = Math.hypot(c.bx - c.ax, c.bz - c.az), nx = -(c.bz - c.az) / len, nz = (c.bx - c.ax) / len;
        for (const s of [0.15, 0.85]) for (const side of [-1, 1]) {
          const cr = new Critters(level, ASHORE), k = cr.crabs[ci];
          k.s = s; k.state = 'rest'; k.t = 99; cr.placeCrab(k);
          const ctl = stand(level, k.x + nx * side * 2.2, k.z + nz * side * 2.2);
          const seen = run(ctl, cr, 2.5, () => ({ wishX: -nx * side, wishZ: -nz * side }));
          if (!seen.bumps) { errors.push(`${what}: walked straight at ${c.id} (${c.place}) and was not bumped`); continue; }
          // (the same again, as far as the bump: then steer)
          const cr2 = new Critters(level, ASHORE), k2 = cr2.crabs[ci];
          k2.s = s; k2.state = 'rest'; k2.t = 99; cr2.placeCrab(k2);
          const ctl2 = stand(level, k2.x + nx * side * 2.2, k2.z + nz * side * 2.2);
          run(ctl2, cr2, (seen.first.k + 1) * DT, () => ({ wishX: -nx * side, wishZ: -nz * side }));
          const f = { ...seen.first, vx: ctl2.vel.x, vz: ctl2.vel.z };
          after(`${c.id} (${c.place})`, ctl2, cr2, f, (p) => { const t = Math.max(0, Math.min(1, ((p.x - c.ax) * (c.bx - c.ax) + (p.z - c.az) * (c.bz - c.az)) / (len * len))); return Math.hypot(p.x - c.ax - (c.bx - c.ax) * t, p.z - c.az - (c.bz - c.az) * t); }, C.crab.touch + C.reach);
        }
      });
      L.critters.gulls.forEach((g, gi) => {
        const spots = [[0, 0], ...[0, 1, 2, 3].map((q) => { const b = q * Math.PI / 2 + gi; return [Math.cos(b) * g.r * 0.92, Math.sin(b) * g.r * 0.92]; })];
        for (const [ox, oz] of spots) {
          const x = g.x + ox, z = g.z + oz;
          if (!(Math.abs(level.groundAt(x, z) - g.y) < 1.1)) continue; // (a rock face runs through the patch)
          const cr = new Critters(level, ASHORE), ctl = stand(level, x, z);
          cr.gulls[gi].wait = 0.05;
          let f = null;
          for (let k = 0; k < 5 / DT && !f; k++) { ctl.update(DT, {}); if (cr.update(DT, ctl).swooped) f = { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, vx: ctl.vel.x, vz: ctl.vel.z }; }
          if (!f) { errors.push(`${what}: stood on ${g.id}'s patch (${g.place}) and it never dived`); continue; }
          after(`${g.id} (${g.place})`, ctl, cr, f, (p) => Math.hypot(p.x - g.x, p.z - g.z), g.r + 0.6);
        }
      });
    }
  }
  return { errors, tally: { bumps, islands, far: [far], ...(part.first && { quick: { carried, dives } }) } };
}

export async function finish({ bumps, islands, far: fars, quick: { carried, dives } }) {
  const C = (await load('config.js')).ASHORE.critter, far = Math.max(...fars);
  return { errors: [], note: `a bump carries you ${carried.toFixed(2)} m of the ${C.reach} m kept clear; a walker is bumped once by a crab and gets by, a jump or a step round clears it; a gull caught a walker 0 times in ${dives} dives, and bumps whoever stands still towards the middle of its patch; on ${islands} islands, ${bumps} bumps by every crab and gull with the explorer letting go, running on, pushing back and mashing jump: never wet, never down a drop, on ice or on the climb (letting go, at most ${far.toFixed(2)} m from where it happened)` };
}
