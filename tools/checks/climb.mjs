// A test climber walks generated levels from the beach to the summit, on
// islands of every tier in every biome that has levels (`count` per biome),
// by every plan.
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';

/** What a jump, a vent's throw, ice, a gust and a ledge really do to the controller, against the levels' limits. Returns a note. */
async function jumps(errors) {
  const { LIMITS } = await load('ashore/modules.js');
  const { ASHORE } = await load('config.js');
  const { jumpArc } = await load('ashore/controller.js');
  // the levels' limits stay inside what a jump really does: the required
  // moves, and the optional ones (fixed numbers, so islands don't change)
  const arc = jumpArc(ASHORE), D = ASHORE.design;
  const reach = (top) => top * arc.air;
  let physics = '';
  if (D.jumpUp > arc.up * 0.8) errors.push(`a jump goes ${arc.up.toFixed(2)} m up: too close to design.jumpUp ${D.jumpUp}`);
  if (D.gapRun > reach(ASHORE.run) * 0.8) errors.push(`a run-jump covers ${reach(ASHORE.run).toFixed(2)} m: too close to design.gapRun ${D.gapRun}`);
  if (LIMITS.optional.up > arc.up * 0.92) errors.push(`optional climbs up to ${LIMITS.optional.up.toFixed(2)} m, but a jump goes ${arc.up.toFixed(2)} m`);
  if (LIMITS.optional.gap > reach(ASHORE.walk) * 0.92) errors.push(`optional gaps up to ${LIMITS.optional.gap.toFixed(2)} m, but a walking jump covers ${reach(ASHORE.walk).toFixed(2)} m`);
  // a steam vent's throw really reaches the height it is laid out for, and
  // while rising fast you drift less than its column's margin
  const { CharacterController } = await load('ashore/controller.js');
  const { launchSpeed } = await load('ashore/hazards.js');
  const { VENT } = await load('ashore/stairs.js');
  for (const lift of [3, D.launchUp + ASHORE.vent.over]) {
    const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, ASHORE);
    ctl.teleport(0, 0, 0, 0);
    ctl.launch(launchSpeed(lift, ASHORE));
    let top = 0, drift = 0;
    for (let k = 0; k < 400 && !(ctl.grounded && k > 2); k++) {
      ctl.update(1 / 120, { wishX: 1, wishZ: 0 });
      top = Math.max(top, ctl.pos.y);
      if (ctl.vel.y > ASHORE.vent.steerAbove) drift = ctl.pos.x;
    }
    if (top < lift - 0.1) errors.push(`a vent throw meant to rise ${lift} m rises ${top.toFixed(2)} m`);
    if (drift > VENT.clear - ASHORE.radius - 0.2) errors.push(`steering hard while a vent throws you up drifts ${drift.toFixed(2)} m sideways: into the shelf beside it`);
  }
  // ice slides: let go at a walk and you carry on a few metres (on grass you
  // stop at once), steer back and you stop well inside a shelf, and a hop
  // from a standstill still clears design.iceGap. A gust stops a jump short;
  // on your feet you can walk into it, and standing still it only edges you back
  {
    const flat = (tag) => new CharacterController({ colliders: [], groundAt: () => 0, groundTag: () => tag, waterY: -9 }, ASHORE);
    const run = (ctl, secs, input, until = () => false) => { for (let k = 0; k < secs * 120 && !until(k); k++) ctl.update(1 / 120, typeof input === 'function' ? input(k) : input); return ctl.pos.x; };
    const at = (tag) => { const ctl = flat(tag); ctl.teleport(0, 0, 0, 0); return ctl; };
    const walking = (tag) => { const ctl = at(tag); run(ctl, 1.5, { wishX: 1, wishZ: 0 }); return ctl; };
    let ctl = walking('ice');
    const slide = -ctl.pos.x + run(ctl, 6, {});
    ctl = walking('grass');
    const stop = -ctl.pos.x + run(ctl, 2, {});
    ctl = walking('ice');
    const brake = -ctl.pos.x + run(ctl, 2, { wishX: -1, wishZ: 0 }, () => ctl.vel.x <= 0);
    ctl = at('ice');
    const hop = run(ctl, 2, (k) => ({ wishX: 1, wishZ: 0, jumpPressed: k === 0, jumpHeld: true }), (k) => k > 5 && ctl.grounded);
    if (!(slide > 2.5 && slide < 5)) errors.push(`letting go on ice at a walk slides ${slide.toFixed(2)} m (expected 2.5-5)`);
    if (stop > 0.6) errors.push(`letting go on grass at a walk carries you ${stop.toFixed(2)} m: only ice should slide`);
    if (brake > D.iceWidth * 0.6) errors.push(`steering back on ice takes ${brake.toFixed(2)} m to stop: too much of a shelf ${D.iceWidth} m wide`);
    if (hop < D.iceGap + 0.6) errors.push(`a hop from a standstill on ice covers ${hop.toFixed(2)} m: too little for design.iceGap ${D.iceGap}`);
    const G = ASHORE.gust, blow = (c) => { c.wind.x = -G.push; return c; };
    ctl = blow(walking('grass'));
    const short = -ctl.pos.x + run(ctl, 2, (k) => ({ wishX: 1, wishZ: 0, jumpPressed: k === 0, jumpHeld: k < 40 }), (k) => k > 5 && ctl.grounded);
    ctl = blow(walking('grass'));
    const into = -ctl.pos.x + run(ctl, 1, { wishX: 1, wishZ: 0 });
    ctl = blow(at('grass'));
    const back = -run(ctl, 1, {});
    if (short > 1) errors.push(`a walking jump into a gust still covers ${short.toFixed(2)} m: the lull should be the only time to cross`);
    if (into < ASHORE.walk * 0.5) errors.push(`walking into a gust makes ${into.toFixed(2)} m a second: you should be able to lean into it`);
    if (!(back > 0.3 && back < 1.6)) errors.push(`standing in a gust moves you ${back.toFixed(2)} m a second (expected 0.3-1.6)`);
    physics = `on ice letting go slides ${slide.toFixed(1)} m and steering back stops in ${brake.toFixed(1)} m; a jump into a gust covers ${short.toFixed(1)} m`;
  }
  // forgiveness at ledges: a held jump that comes up a little short of a lip
  // it is pushed into steps up onto it (the round of the feet alone gets
  // onto one about 0.18 m short; ASHORE.airStep adds to that), but not one
  // well short, nor one not pushed in; a head that clips a ceiling's edge
  // slides past it and rises on, but a head under a ceiling stops
  {
    const leap = (colliders, wishX) => {
      const ctl = new CharacterController({ colliders, groundAt: () => 0, waterY: -9 }, ASHORE);
      ctl.teleport(0, 0, 0, 0);
      let top = 0;
      for (let k = 0; k < 240 && !(k > 5 && ctl.grounded); k++) {
        ctl.update(1 / 120, { wishX, wishZ: 0, jumpPressed: k === 0, jumpHeld: true });
        top = Math.max(top, ctl.pos.y);
      }
      return { ctl, top };
    };
    const lip = (h, wishX = 1) => leap([{ type: 'box', min: [ASHORE.radius + 0.05, 0, -2], max: [3, h, 2] }], wishX).ctl.pos.y;
    const near = arc.up + ASHORE.airStep + 0.1, far = arc.up + ASHORE.airStep + 0.25;
    if (lip(near) < near - 0.1) errors.push(`a jump ${(near - arc.up).toFixed(2)} m short of a lip, pushed into it, ends at ${lip(near).toFixed(2)} m, not on the lip at ${near.toFixed(2)} m`);
    if (lip(far) > 0.05) errors.push(`a jump ${(far - arc.up).toFixed(2)} m short of a lip still got onto it: more than ASHORE.airStep allows`);
    if (lip(near, 0) > 0.05) errors.push('a jump a little short of a lip got onto it without being pushed in');
    const roof = (edge) => leap([{ type: 'box', min: [-3, 2.2, -2], max: [edge, 3, 2] }], 0);
    const clip = roof(-0.24), under = roof(0.1);
    if (clip.top < arc.up - 0.05) errors.push(`a head that clips a ceiling's edge by 0.08 m stops the jump at ${clip.top.toFixed(2)} m: it should slide past`);
    if (Math.abs(clip.ctl.pos.x) > ASHORE.corner + 0.01) errors.push(`sliding past a ceiling's edge moved the explorer ${clip.ctl.pos.x.toFixed(2)} m aside (ASHORE.corner ${ASHORE.corner})`);
    if (under.top > 2.2 - ASHORE.height + 0.05) errors.push(`a jump under a ceiling rose to ${under.top.toFixed(2)} m: through it`);
    physics += `; a jump ${(near - arc.up).toFixed(2)} m short steps up onto the lip, a head that clips a ceiling's edge slides ${clip.ctl.pos.x.toFixed(2)} m past it`;
  }
  return { arc: `a held jump ${arc.up.toFixed(2)} m up, ${arc.air.toFixed(2)} s in the air`, physics };
}

export const parts = 3;

export default async function climb(count = 12, part) {
  const errors = [];
  const { layoutLevel, routeStats } = await load('ashore/modules.js');
  const { PLANS } = await load('ashore/plans.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES } = await load('config.js');
  const physics = part.first ? await jumps(errors) : undefined;
  const climber = await testClimber();
  const walked = {};
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
    const rng = mulberry32(4401);
    const W = (walked[`${plan} ${biome}`] = { secs: 0, jumps: 0, n: 0 });
    const many = PLANS[plan].fallback ? Math.ceil(count / 2) : count; // (half as many by a plan that follows a coast)
    for (let i = 0; i < many; i++) {
      // spread evenly out from Port Haven, so every tier gets climbed
      const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan });
      const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
      W.secs += climber(level, generatedRoute(L), `${plan}: ${biome} seed ${I.seed} (${L.tier}) main`, errors, 3);
      W.jumps += routeStats(L).jumps;
      W.n++;
    }
  }
  return { errors, tally: { count: [count], physics, walked, stats: climber.stats } };
}

export function finish({ count: [count], physics: { arc, physics }, walked, stats }) {
  const errors = stats.bumps ? [] : ['the climber met no crab on the way up: are there any?'];
  const notes = Object.entries(walked).map(([what, { secs, jumps, n }]) => `${what} ${Math.round(secs / n)} s, ${Math.round(jumps / n)} jumps`);
  return { errors, note: `${arc}; ${count} islands per biome and plan to the summit, on average ${notes.join('; ')}; bumped back by ${stats.bumps} crabs and ${stats.swoops} gulls on the way; ${stats.launches} throws from steam vents, ${stats.ice} hops onto ice, ${stats.gusts} hops across a gust after waiting ${stats.waited.toFixed(0)} s for the lull; ${stats.retries} hops needed a second try, ${stats.dodges} a step aside; ${physics}` };
}
