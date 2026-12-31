// Swimming up a waterfall (ashore/swim.js), on every island on the Falls in either sea, each landed on from four sides,
// and on made-up ones (plans/coast-swim.js): each fall within its limits (validateSwims); swum from its foot at any frame
// rate and from any point of a surge's round, over its lip and onto the ledge; what a surge does met swimming, and met in
// a leap; let go of, and dived down, onto your feet at its foot; never taken hold of by walking along the bank, standing
// under it or coming down off its lip; the rock beside it no way up round it; no ice or lava ever swum. Then the test
// climber goes from the beach to the summit by it.
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export const parts = 2;

export default async function swim(count = 4, part) {
  const errors = [], tally = { falls: 0, tall: [], secs: [], leaps: [], surged: 0, through: 0, dry: 0, climbed: 0, islands: [], swims: 0 };
  const { layoutLevel } = await load('ashore/modules.js'), { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
  const { Swims, swimFrame, swimAt, surgeAt, validateSwims } = await load('ashore/swim.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { ASHORE: P, FAR } = await load('config.js'), { mulberry32 } = await load('util.js');
  const { world, World } = await realWorld(), climber = await testClimber(), A = P.swim;
  const jobs = [];
  for (const [sea, W] of [['home', world], ['far', new World(FAR.seed, 'far')]]) for (const I of W.islands) {
    if (!ordinaryIsland(I)) continue;
    const plan = planFor(I).plan, home = sea === 'home' ? Math.atan2(-I.z, -I.x) : Math.atan2(FAR.wayIn.z - I.z, FAR.wayIn.x - I.x);
    if (plan !== 'falls') continue;
    if (part.first) tally.islands.push(I.name || `far island ${I.id}`);
    for (let k = 0; k < count; k++) jobs.push([`${I.name || `far island ${I.id}`}, side ${k}`, I, { landingAngle: home + (k * Math.PI) / 2 + (k ? 0.4 : 0) }, true]);
  }
  const rng = mulberry32(0x5a13);
  for (const biome of ['temperate', 'tropical', 'rocky', 'cold']) for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2, dist = 700 + i * 1300 + rng() * 900;
    const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 75 + rng() * 130, biome, landmark: null };
    jobs.push([`a made-up ${biome} Falls, seed ${I.seed}`, I, { landingAngle: rng() * Math.PI * 2, plan: 'falls' }, false]);
  }
  for (const [what, I, opts, own] of jobs) {
    if (!part.mine()) continue;
    const L = layoutLevel(I, opts), T = L.T, want = L.tier === 'easy' || L.biome === 'cold' || L.biome === 'volcanic' ? 0 : 1;
    if (!L.validation.ok) { errors.push(`${what}: ${L.validation.errors[0]}`); continue; }
    if (L.plan !== 'falls') { if (own) errors.push(`${what}: laid out as a ${L.plan}`); continue; }
    if (L.swims.length !== want) errors.push(`${what} (${L.tier}, ${L.biome}): ${L.swims.length} falls to swim up, not ${want}`);
    if (!L.swims.length) { tally.dry++; continue; }
    const level = { ...L, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 };
    const v = validateSwims(level, P);
    errors.push(...v.errors.map((e) => `${what}: ${e}`));
    if (!L.route.some((n) => n.edge === 'swim')) errors.push(`${what}: its fall is not on the way up`);
    for (const l of L.swims) {
      const f = swimFrame(l), foot = swimAt(l, l.y0, 0, P), m = l.w / 2 - A.edge, ctl = new CharacterController(level, P);
      const into = { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1 };
      tally.falls++; tally.tall.push(l.y1 - l.y0);
      const start = (t0 = 0, out = 0.3) => { const S = new Swims(level, P); S.t = t0; ctl.teleport(foot.x + f.nx * out, T.groundAt(foot.x + f.nx * out, foot.z + f.nz * out, l.y0 + 1) + 0.05, foot.z + f.nz * out, f.yaw); return S; };
      const step = (S, dt, input) => S.update(dt, ctl, input) || ctl.update(dt, input);
      const over = () => ctl.grounded && !ctl.swim && Math.abs(ctl.pos.y - l.top.y) < 0.4;
      // ---- up it, by holding up alone
      for (const hz of [30, 60, 144]) for (let n = 0; n < 5; n++) {
        const S = start((n / 5) * A.surge.every);
        let t = 0, tight = 0;
        for (; t < P.design.swimFor + 1 && !over(); t += 1 / hz) { step(S, 1 / hz, into); if (ctl.swim) tight = Math.max(tight, Math.abs((ctl.pos.x - l.x) * f.rx + (ctl.pos.z - l.z) * f.rz)); }
        if (!over()) { errors.push(`${what}: ${l.id} is not swum in ${P.design.swimFor} s at ${hz} frames a second`); break; }
        if (tight > m + 0.01) errors.push(`${what}: ${l.id} let the swimmer ${tight.toFixed(2)} m from its middle`);
        if (hz === 60) tally.secs.push(t);
        // (and off the ledge again on foot, the way on, without the water taking you back)
        for (let k = 0; k < 40; k++) step(S, 1 / hz, { wishX: -f.nx, wishZ: -f.nz, stickX: 0, stickY: 1 });
        if (ctl.swim || ctl.pos.y < l.top.y - 0.6) { errors.push(`${what}: over the lip of ${l.id} the water takes you back`); break; }
      }
      // ---- leaping as the surges come by: quicker
      {
        const S = start(0);
        let t = 0;
        for (; t < 12 && !over(); t += 1 / 60) { const c = ctl.swim ? surgeAt(l, S.t, P) - ctl.pos.y - 1 : 9; step(S, 1 / 60, { ...into, jumpPressed: !!ctl.swim && c > 0 && c < 1.1 }); if (S.ev.surged) errors.push(`${what}: a leap into the surge of ${l.id} is carried back all the same`); }
        tally.through++; tally.leaps.push(t);
        if (!over()) errors.push(`${what}: ${l.id} is not swum by leaping`);
      }
      // ---- a surge met swimming: back a little way, never off the fall
      {
        const S = start(0);
        let low = Infinity, at = null;
        for (let t = 0; t < 12 && !over(); t += 1 / 60) { step(S, 1 / 60, into); if (S.ev.surged && ctl.swim) { at = ctl.pos.y; low = at; tally.surged++; } if (at != null && ctl.swim) low = Math.min(low, ctl.pos.y); if (at != null && ctl.swim && !ctl.swim.knock) { if (at - low > 1.4) errors.push(`${what}: a surge down ${l.id} carries you back ${(at - low).toFixed(1)} m`); at = null; } }
      }
      // ---- let go of, or dived down, from anywhere up it: on your feet at the foot
      for (const [how, stickY] of [['let go of', 0], ['dived down', -1]]) for (const k of [0.3, 0.6, 0.9]) for (const u of [-m, 0, m]) {
        const S = start(0.2);
        let n = 0, wet = false, taken = 0;
        for (; n < 600 && !(ctl.swim?.mode === 'on' && ctl.pos.y > l.y0 + (l.y1 - l.y0) * k - A.lip); n++) step(S, 1 / 60, into);
        if (!ctl.swim) continue;
        ctl.swim.u = u; ctl.swim.lead = null;
        for (n = 0; n < 720; n++) { const e = step(S, 1 / 60, { stickX: 0, stickY }); wet = wet || e.splashed; if (e.took) taken++; }
        if (ctl.swim || !ctl.grounded || wet || taken || Math.abs(ctl.pos.y - l.y0) > 0.6) { errors.push(`${what}: ${l.id} ${how} ${Math.round(k * 100)}% of the way up doesn't set you on your feet at its foot`); break; }
      }
      // ---- not taken hold of: standing at its foot, walking across it, walking away
      for (const [how, wx, wz] of [['standing under it', 0, 0], ['walking across it', f.rx, f.rz], ['walking across it', -f.rx, -f.rz], ['walking away', f.nx, f.nz]]) {
        const S = start(0, 0.45);
        for (let n = 0; n < 40; n++) step(S, 1 / 60, { wishX: wx, wishZ: wz, stickX: wx ? 1 : 0, stickY: 0 });
        if (ctl.swim) errors.push(`${what}: ${l.id} takes hold of you ${how}`);
      }
      // ---- the wall to either side of it, and the rock on the near one: jumped at, and never got up
      for (const e of [-1, 1]) for (const u of [l.w / 2 + 0.7, l.w / 2 + 1.6, l.w / 2 + 2.6]) for (const lean of [-0.5, 0, 0.5]) {
        const x = foot.x + f.nx * 1.2 + f.rx * u * e, z = foot.z + f.nz * 1.2 + f.rz * u * e;
        ctl.teleport(x, T.groundAt(x, z, l.y0 + 1) + 0.05, z, f.yaw);
        for (let n = 0; n < 200; n++) ctl.update(1 / 60, { wishX: -f.nx + f.rx * lean, wishZ: -f.nz + f.rz * lean, run: true, jumpPressed: n % 45 === 8, jumpHeld: n % 45 > 7 });
        if (ctl.pos.y > l.y1 - 0.4 && ctl.grounded) { errors.push(`${what}: ${l.id} can be got round by jumping up beside it`); break; }
      }
    }
    const before = climber.stats.swims;
    climber(level, generatedRoute(L), what, errors, 3);
    if (climber.stats.swims === before) errors.push(`${what}: the test climber never swam`);
    tally.climbed++;
  }
  tally.swims = climber.stats.swims;
  return { errors, tally };
}

export function finish({ falls, tall, secs, leaps, surged, through, dry, climbed, islands }) {
  const errors = [], mean = (a) => a.reduce((q, x) => q + x, 0) / Math.max(1, a.length);
  if (falls < 18) errors.push(`only ${falls} falls to swim up`);
  if (!surged) errors.push('no surge was ever met');
  return { errors, note: `${islands.length} islands of both seas from 4 landings and made-up ones: ${falls} falls to swim up, ${Math.min(...tall).toFixed(1)} to ${Math.max(...tall).toFixed(1)} m tall (${dry} levels of ice, or near home, with none), up in ${Math.min(...secs).toFixed(1)} to ${Math.max(...secs).toFixed(1)} s with the stick held up, ${mean(leaps).toFixed(1)} s leaping the surges; ${surged} surges met swimming and ${through} swims of nothing but leaps; ${climbed} climbed to the summit by it` };
}
