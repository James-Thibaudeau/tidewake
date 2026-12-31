// Dive sites (Phase 23: dive-rules.js, ashore/dive-layout.js): where they lie, `count` made-up ones of each kind within their limits, and the test diver on them.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

/**
 * Home from each of site L's chests: off whatever it stands on and over the sand to the anchor by the shortest way
 * round what stands there, on the real controller, till you may go up. Returns { errors, time (s, the longest) }.
 * P: { DIVE, CharacterController, DiveAir, kit (ashore/kit.js) }.
 */
function wayHome(L, { DIVE, CharacterController, DiveAir, kit }) {
  const errors = [], solids = [...L.colliders, ...(L.life?.solids || [])], plans = solids.map(kit.colliderPlan), E = L.exit;
  const blocked = (x, z, y) => plans.some((p) => p.y1 > y + DIVE.stepUp && p.y0 < y + DIVE.height && kit.nearPlan(p, x, z) && kit.insidePoly(p.foot, x, z));
  // how far home is from each spot of plain sand (cells of half a metre), out from the anchor
  const H = 0.5, N = Math.ceil(L.hose.reach / H), W = 2 * N + 1, far = new Float64Array(W * W).fill(Infinity), k = DIVE.radius + 0.15;
  const cell = (x, z) => Math.round(x / H + N) * W + Math.round(z / H + N);
  const clear = (x, z) => Math.hypot(x, z) <= L.hose.reach && [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].every(([a, b]) => { const g = L.groundAt(x + a, z + b); return Number.isFinite(g) && !blocked(x + a, z + b, g); });
  const queue = [[E.x, E.z]];
  far[cell(E.x, E.z)] = 0;
  for (const [x, z] of queue) for (const [a, b] of [[H, 0], [-H, 0], [0, H], [0, -H]]) {
    const n = cell(x + a, z + b);
    if (Math.hypot(x + a, z + b) > L.hose.reach || far[n] < Infinity || !clear(x + a, z + b)) continue;
    far[n] = far[cell(x, z)] + H;
    queue.push([x + a, z + b]);
  }
  /** Nothing taller than a step between p and (x, z), a diver's width either side. */
  const open = (p, x, z) => {
    const l = Math.hypot(x - p.x, z - p.z) || 1, ux = (x - p.x) / l, uz = (z - p.z) / l;
    for (let s = 0.15; s <= l; s += 0.15) for (const w of [-0.36, 0, 0.36]) if (blocked(p.x + ux * s - uz * w, p.z + uz * s + ux * w, p.y)) return false;
    return true;
  };
  let time = 0;
  for (const c of [L.chest, ...L.chests].filter(Boolean)) {
    const ctl = new CharacterController({ ...L, _index: null, colliders: solids }, DIVE), air = new DiveAir(L, DIVE, L.tier), p = ctl.pos, most = DIVE.gear[L.tier].air * (1 - DIVE.air.reserve);
    ctl.teleport(c.x, c.y + 0.05, c.z, 0);
    let t = 0, back = false;
    for (; t < most && !back && Math.hypot(p.x - E.x, p.z - E.z) >= E.r; t += 1 / 60) {
      let to = E, best = Infinity;
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
        const x = (Math.round(p.x / H) + a) * H, z = (Math.round(p.z / H) + b) * H, d = far[cell(x, z)] + 1e-3 * Math.hypot(a, b);
        if (a * a + b * b <= 25 && d < best && open(p, x, z)) { best = d; to = { x, z }; }
      }
      const l = Math.hypot(to.x - p.x, to.z - p.z) || 1, stick = { wishX: (to.x - p.x) / l, wishZ: (to.z - p.z) / l };
      air.update(1 / 60, ctl, stick); ctl.update(1 / 60, stick);
      back = !!air.tether(ctl).setBack;
    }
    time = Math.max(time, t);
    if (back || t >= most) errors.push(`from ${c.id === 'treasure' ? 'the chest' : 'the chest off the way'} you can't walk back to the anchor line: ${back ? 'down a crack' : 'left'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
  return { errors, time };
}

// what the drawn sea floor may cost on Low (triangles; High's is 14,112, and 15,504 at the lip of the Deep), and how far it may lie from the
// ground you walk on, either way (m; at the lip's very edge it is sunk 6 cm on purpose, on every setting)
const FLOOR = { low: { deep: 4400, rest: 3600 }, high: { deep: 15504, rest: 14112 }, gap: 0.025, edge: 0.07 };

/**
 * Site L's sea floor as it is drawn on Low and on the rest: its triangles within FLOOR, no further from the ground than FLOOR.gap
 * wherever a diver can walk, every triangle facing up, and no crack or point left out along an edge where fine squares meet coarse.
 * Returns { errors, tris, gap (Low's) }.
 */
function seaBed(L, { floorMesh, floorGap }) {
  const errors = [], where = L.deep ? 'deep' : 'rest', out = {};
  for (const low of [true, false]) {
    const F = floorMesh(L, low), { pos, idx } = F, n = idx.length / 3, name = low ? 'Low' : 'High', seen = new Set();
    if (low ? n > FLOOR.low[where] : n !== FLOOR.high[where]) errors.push(`the sea floor on ${name} is ${n} triangles, not ${low ? 'at most ' : ''}${FLOOR[low ? 'low' : 'high'][where]}`);
    const g = floorGap(L, F);
    if (Math.max(g.over, g.under) > FLOOR.gap || g.edge > FLOOR.edge) errors.push(`the sea floor on ${name} stands ${(g.over * 100).toFixed(1)} cm over the ground you walk on and ${(g.under * 100).toFixed(1)} under it (${(g.edge * 100).toFixed(1)} at the lip's edge)`);
    let turned = 0, open = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], x = (q) => pos[q * 3], z = (q) => pos[q * 3 + 2];
      if ((z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a)) <= 0) turned++;
      for (const e of [`${a}>${b}`, `${b}>${c}`, `${c}>${a}`]) { if (seen.has(e)) open++; seen.add(e); }
    }
    // (an edge only one triangle has is the floor's rim: far out, or the lip's)
    for (const e of seen) { const [a, b] = e.split('>'), x = pos[a * 3], z = pos[a * 3 + 2]; if (!seen.has(`${b}>${a}`) && Math.hypot(x, z) < 118 && !(L.deep && z > L.deep.lipAt(x) - 0.05)) open++; }
    if (turned || open) errors.push(`the sea floor on ${name}: ${turned} triangles face down, ${open} edges don't meet their neighbour's`);
    if (low) { out.tris = n; out.gap = Math.max(g.over, g.under); }
  }
  return { errors, ...out };
}

export default async function dive(count = 150) {
  // Under the keel (23.1): the rules on paper; 23.2's test tank. The jellyfish's and the moray's bumps are 23.5's to hold to
  // clearGround; the save, the gear, the names and the jobs are `divesites`. The two made by hand (23.7), the drowned court and the lip
  // of the Deep, are held to all of it with the rest: one of each, placed after the others, nothing to take at the lip, and nowhere on
  // either to be stuck at the hose's edge or by walking off the cliff.
  const errors = [];
  const { DIVE, ASHORE } = await load('config.js');
  const { KINDS, LAID, ROUGH_ZONES, gearFor, tierFor, siteDepth, mayDive, surface, whyNot, placeSites, seedOf } = await load('dive-rules.js');
  const { DiveAir, dial, hoseFor, inBell } = await load('ashore/dive-air.js');
  const { layoutSite } = await load('ashore/dive-layout.js');
  const { divePilot } = await load('ashore/dive-pilot.js');
  const { CharacterController, jumpArc } = await load('ashore/controller.js');
  const { bandAt } = await load('sea-zones.js'), kit = await load('ashore/kit.js');
  const K = DIVE.kinds, S = DIVE.sites, G = DIVE.gear, D = DIVE.design, FPS = [30, 60, 144];

  // ---- the numbers: each tier deeper, further and longer than the last; every kind's depths on its tiers;
  // the diver's jump clears what a site asks of it
  for (let t = 1; t < G.length; t++) for (const k of ['depth', 'reach', 'air', 'cost']) if (!(G[t][k] > G[t - 1][k])) errors.push(`gear tier ${t}: its ${k} should be more than tier ${t - 1}'s`);
  if (!G[G.length - 1].lamp || G.slice(0, -1).some((g) => g.lamp)) errors.push('only the last tier of gear has the lamp');
  for (const k of KINDS) {
    const R = K[k], lo = tierFor(R.depth[0]), hi = tierFor(R.depth[1]);
    if (hi < 0 || hi > R.tier[1]) errors.push(`${k}: ${R.depth[1]} m needs tier ${hi}, not at most ${R.tier[1]}`);
    if (Math.max(lo, R.tier[0]) > R.tier[1]) errors.push(`${k}: tiers ${R.tier.join(' to ')} do not fit ${R.depth.join(' to ')} m`);
    if (G[R.tier[1]].depth < R.depth[1]) errors.push(`${k}: tier ${R.tier[1]}'s hose is ${G[R.tier[1]].depth} m, the site ${R.depth[1]} m deep`);
  }
  const arc = jumpArc(DIVE);
  if (arc.up < D.jumpUp + 0.3) errors.push(`under water a jump rises ${arc.up.toFixed(2)} m; DIVE.design.jumpUp is ${D.jumpUp}`);
  if (arc.air * DIVE.walk < D.gapWalk + 0.5 || arc.air * DIVE.run < D.gapRun + 0.5) errors.push(`under water a jump carries ${(arc.air * DIVE.walk).toFixed(2)} m walking, ${(arc.air * DIVE.run).toFixed(2)} running; design asks ${D.gapWalk} and ${D.gapRun}`);
  if (!(DIVE.walk < ASHORE.walk && DIVE.gravity < ASHORE.gravity)) errors.push('under water should be slower and floatier than ashore');

  // ---- when you may dive, and what coming up costs
  const site = { tier: 2 }, calm = { tier: 2, speed: 0, rough: 0, storm: false, dark: 0 };
  const may = [[calm, null], [{ ...calm, tier: 1 }, 'gear'], [{ ...calm, speed: DIVE.dive.speed }, 'speed'], [{ ...calm, storm: true }, 'rough'],
    [{ ...calm, rough: DIVE.dive.rough + 0.01 }, 'rough'], [{ ...calm, dark: 1 }, 'dark'], [{ ...calm, tier: 3, dark: 1 }, null]];
  for (const [now, why] of may) { const r = mayDive(site, now); if (r.ok !== !why || r.why !== why) errors.push(`mayDive(${JSON.stringify(now)}): ${JSON.stringify(r)}, not ${why || 'ok'}`); }
  const up = surface({ seen: true, coins: ['c1'], chest: false }, { coins: ['c1', 'c7'], gold: 40, items: ['pearl'], chest: true }, 'out');
  if (up.at !== 'helm' || up.gold !== 40 || up.items[0] !== 'pearl' || !up.record.chest || up.record.coins.join() !== 'c1,c7') errors.push(`coming up out of air: ${JSON.stringify(up)}`);

  // ---- the sites in the game's own world: placed with no dice and nothing moved
  const { world } = await realWorld();
  const snap = () => JSON.stringify([world.islands.map((I) => [I.id, I.name, I.x, I.z, I.r, I.biome, I.port]), world.reefs.map((R) => [R.id, R.x, R.z, R.r]), world.wreck && [world.wreck.x, world.wreck.z], world.islands.length]);
  if (/\.rng\b|mulberry32|Math\.random/.test(source[join(SRC, 'dive-rules.js')])) errors.push('dive-rules.js draws from the world\'s rng()');
  const before = snap(), sites = placeSites(world), again = placeSites(world);
  if (snap() !== before) errors.push('placing the sites changed the world');
  if (JSON.stringify(sites) !== JSON.stringify(again)) errors.push('placing the sites twice gives two lists');
  for (const k of LAID) { const n = sites.filter((s) => s.kind === k).length; if (n !== S.count[k]) errors.push(`${n} ${k} sites in the world, not ${S.count[k]}`); }
  const byHand = KINDS.filter((k) => !LAID.includes(k)), laidByRule = LAID.reduce((n, k) => n + S.count[k], 0);
  if (byHand.join() !== 'court,deep' || sites.slice(laidByRule).map((s) => s.id).join() !== 'court,deep') errors.push(`after the ${laidByRule} laid out by rule come the drowned court and the lip of the Deep, not ${sites.slice(laidByRule).map((s) => s.id).join(', ') || 'nothing'}`);
  if (sites.find((s) => s.kind === 'court')?.tier !== 2 || sites.find((s) => s.kind === 'deep')?.tier !== 3) errors.push('the drowned court is for the long hose, the lip of the Deep for the deep lamp');
  if (new Set(sites.map((s) => s.id)).size !== sites.length) errors.push('two sites share an id');
  let gap = Infinity, same = Infinity;
  for (const s of sites) {
    const why = whyNot(world, s.kind, s.x, s.z, s.depth, [...world.islands, ...world.reefs].find((F) => F.id === s.near) || s.near);
    if (why) errors.push(`${s.id}: may not be there (${why})`);
    const R = K[s.kind], d = siteDepth(s.kind, s.x, s.z);
    if (s.depth < R.depth[0] || s.depth > R.depth[1] || s.tier < R.tier[0] || s.tier > R.tier[1] || s.tier < tierFor(s.depth) || s.depth !== d.depth) errors.push(`${s.id}: ${s.depth} m on tier ${s.tier} (${R.depth.join('-')} m, tiers ${R.tier.join('-')})`);
    if (s.seed !== seedOf(s.id)) errors.push(`${s.id}: its seed is not its id's`);
    for (const o of sites) {
      if (o === s) continue;
      const m = Math.hypot(o.x - s.x, o.z - s.z);
      gap = Math.min(gap, m);
      if (o.kind === s.kind) same = Math.min(same, m);
      if (m < S.gap || (o.kind === s.kind && m < (R.apart || S.apart))) errors.push(`${s.id} and ${o.id} are ${m.toFixed(0)} m apart`);
    }
  }
  const first = sites[0], nearest = [...sites].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
  if (!first || first.kind !== 'reef' || bandAt(first.x, first.z) !== 'home' || first !== nearest || first.tier !== 1) errors.push(`the first site should be a reef garden in home waters, the nearest to Port Haven, on the first gear: ${first?.id}`);
  for (const z of ROUGH_ZONES) if (sites.filter((s) => s.kind === 'wreck' && s.near === z).length !== 1) errors.push(`one wreck should lie by the ${z}`);
  if (sites.some((s) => s.kind === 'ice' && s.near !== 'reach')) errors.push('ice sites lie only in the Reach');

  // ---- every site in the world laid out, within its hose, and walked on its tier's air by the test diver
  const inHose = (L) => {
    const h = L.hose, far = [];
    const pts = [...L.route, ...L.branches.flat(), ...L.coins, ...L.chests, ...(L.chest ? [L.chest] : []), ...L.bells];
    for (const p of pts) if (Math.hypot(p.x - L.line.x, p.z - L.line.z) > h.reach - DIVE.hose.edge + 1e-6 || p.y < -h.depth - 1e-6) far.push(p);
    return far;
  };
  let worldLeast = 1, worldTime = 0, outs = 0, spots = 0;
  for (const s of sites) {
    const L = layoutSite(s);
    if (!L.validation?.ok) { errors.push(`${s.id}: ${L.noRoom ? 'no room' : L.validation?.errors.slice(0, 3).join('; ')}`); continue; }
    if (L.hose.reach !== hoseFor(s.tier).reach || L.hose.depth !== hoseFor(s.tier).depth) errors.push(`${s.id}: its hose is not tier ${s.tier}'s`);
    if (inHose(L).length) errors.push(`${s.id}: ${inHose(L).length} things it needs lie past its hose`);
    for (const fps of FPS) {
      const r = divePilot(L, { tier: s.tier, fps, stop: DIVE.air.stop });
      if (!r.ok || r.out) errors.push(`${s.id} at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
      worldLeast = Math.min(worldLeast, r.least); worldTime = Math.max(worldTime, r.time);
    }
    // out of air from every fourth spot on the way: the dial runs out, the hose hauls you up, and every coin is kept
    for (let i = 1; i < L.route.length; i += 4) {
      const n = L.route[i];
      if (L.bells.some((b) => inBell(b, n.x, n.y + 0.05, n.z))) continue;
      const ctl = new CharacterController(L, DIVE), air = new DiveAir(L, DIVE, s.tier);
      ctl.teleport(n.x, n.y + 0.05, n.z, 0);
      air.air = 0.3;
      let out = 0, t = 0;
      for (; t < 1 && !air.out; t += 1 / 60) { if (air.update(1 / 60, ctl, {}).out) out++; ctl.update(1 / 60, {}); air.tether(ctl); }
      spots++;
      if (out !== 1 || !air.out || !air.update(1 / 60, ctl, {}).low) { errors.push(`${s.id}: out of air at route ${i} does not end the dive`); continue; }
      const r = surface({ coins: ['a'] }, { coins: ['b'], gold: 3 }, 'out');
      if (r.at !== 'helm' || r.record.coins.length !== 2) errors.push(`${s.id}: out of air at route ${i} loses coins`);
      outs++;
    }
  }

  // ---- coming down and going up: you face the way (its first few metres; the two made by hand look where they were made to); and up
  // is all round the anchor and the rope you see (not only the spot where you came down), on plain sand with nothing in it; and at every
  // site in the world, home to it on foot from both chests on a fill of air
  const wayUp = (L, id) => {
    const A = L.anchor, E = L.exit, S = L.spawn, near = [...Array(16).keys()].map((k) => [A.x + Math.cos(k * 0.3927) * 1.2, A.z + Math.sin(k * 0.3927) * 1.2]);
    const n = L.route.find((q) => Math.hypot(q.x - S.x, q.z - S.z) > 2), off = Math.acos(Math.max(-1, Math.min(1, (Math.sin(S.yaw) * (n.x - S.x) + Math.cos(S.yaw) * (n.z - S.z)) / Math.hypot(n.x - S.x, n.z - S.z))));
    if (off > (K[L.kind].hand ? 0.6 : 0.1)) errors.push(`${id}: you come down facing ${Math.round((off * 180) / Math.PI)}° off the way`);
    if (Math.hypot(E.x - A.x, E.z - A.z) > 0.01 || E.r < 2) errors.push(`${id}: you go up within ${E.r} m of a spot ${Math.hypot(E.x - A.x, E.z - A.z).toFixed(2)} m from the anchor line, not all round it`);
    if (Math.hypot(E.x - S.x, E.z - S.z) > E.r - 0.5) errors.push(`${id}: you can't go up again from where you come down`);
    if (![[A.x, A.z], ...near].every(([x, z]) => Number.isFinite(L.groundAt(x, z)))) errors.push(`${id}: the anchor lies at a crack`);
    if (L.colliders.some((c) => { const p = kit.colliderPlan(c); return [[A.x, A.z], ...near].some(([x, z]) => kit.nearPlan(p, x, z) && kit.insidePoly(p.foot, x, z)); })) errors.push(`${id}: something stands on the anchor`);
  };
  let homeTime = 0;
  for (const s of sites) {
    const L = layoutSite(s);
    if (!L.validation?.ok) continue;
    wayUp(L, s.id);
    const h = wayHome(L, { DIVE, CharacterController, DiveAir, kit });
    homeTime = Math.max(homeTime, h.time);
    errors.push(...h.errors.map((e) => `${s.id}: ${e}`));
  }
  const drawn = source[join(SRC, 'ashore/dive.js')];
  if (!/\{ x: ax, y: ay, z: az \} = L\.anchor;/.test(drawn) || !/exit: \{ \.\.\.L\.exit, prompt/.test(drawn)) errors.push('dive.js should draw the anchor where the layout has it (L.anchor), and have you go up at L.exit');

  // ---- the two made by hand: out to the hose's edge all round and back in, never stuck; off the cliff at the lip
  // of the Deep, walking, running and jumping, you are set back at a bell or the line, on your feet, never left falling
  let round = 0, fell = 0;
  for (const s of sites.filter((q) => K[q.kind].hand)) {
    const L = layoutSite(s), reach = L.hose.reach;
    if (!L.validation?.ok) continue;
    if (!!K[s.kind].bare !== !(L.chest || L.chests.length || L.coins.length)) errors.push(`${s.id}: ${K[s.kind].bare ? 'there should be nothing to take' : 'nothing to take'}`);
    const run = (x, z, stick, fps, secs) => {
      const ctl = new CharacterController(L, DIVE), air = new DiveAir(L, DIVE, s.tier), r = { ctl, back: 0, low: 0 };
      ctl.teleport(x, L.groundAt(x, z) + 0.05, z, 0);
      for (let i = 0; i < secs * fps; i++) {
        const inp = stick(ctl.pos, i / fps, r);
        air.update(1 / fps, ctl, inp); ctl.update(1 / fps, inp);
        if (air.tether(ctl).setBack) r.back++;
        r.low = Math.min(r.low, ctl.pos.y);
      }
      return r;
    };
    for (const fps of FPS) for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), x = ux * (reach - 2), z = uz * (reach - 2);
      if (!Number.isFinite(L.groundAt(x, z)) || L.colliders.some((c) => (c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + 1.5 : c.type === 'obox' && Math.hypot(x - c.c[0], z - c.c[2]) < Math.hypot(c.h[0], c.h[2]) + 1))) continue;
      let most = 0;
      const r = run(x, z, (p, t) => { most = Math.max(most, Math.hypot(p.x, p.z)); return { wishX: t < 2 ? ux : -ux, wishZ: t < 2 ? uz : -uz }; }, fps, 5), left = Math.hypot(r.ctl.pos.x, r.ctl.pos.z);
      round++;
      if (most > reach + 1e-6 || (!r.back && left > most - 2) || !r.ctl.grounded) errors.push(`${s.id} at ${fps} fps: at the hose's edge on bearing ${Math.round((a * 180) / Math.PI)}: out ${most.toFixed(1)} m of ${reach}, back in to ${left.toFixed(1)}`);
    }
    if (!L.deep) continue;
    for (const fps of FPS) for (const x of [-30, -12, -5, -2, 0, 2, 5, 12, 30]) for (const how of ['walk', 'run', 'jump', 'float']) {
      const z = L.deep.lipAt(x) - 1.5;
      if (L.colliders.some((c) => c.type === 'cyl' && Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;
      // (the stick held out over the edge until the hose has you back, then let go; long enough to sink all the way holding jump)
      const r = run(x, z, (p, t, q) => (q.back ? {} : { wishX: 0, wishZ: 1, run: how !== 'walk', jumpPressed: how !== 'walk' && how !== 'run' && Math.abs(t - 0.3) < 0.5 / fps, jumpHeld: how === 'float' }), fps, 14), p = r.ctl.pos;
      fell++;
      const safe = [L.line, ...L.bells].some((b) => Math.hypot(p.x - b.x, p.z - b.z) < 2);
      if (Math.hypot(x, z) < reach - 4 && r.back !== 1) errors.push(`${s.id} at ${fps} fps: off the edge at x ${x} (${how}) you are set back ${r.back} times`);
      if (!r.ctl.grounded || !Number.isFinite(p.y) || (r.back && !safe) || r.low < -L.hose.depth - DIVE.hose.under - 1) errors.push(`${s.id} at ${fps} fps: off the edge at x ${x} (${how}) you are left at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}${r.ctl.grounded ? '' : ', falling'}`);
    }
  }

  // ---- the hose on a plain sea bed: walking out is stopped at its reach, along its edge and back in walk on;
  // below its depth sets you back; holding jump while falling sinks slowly; the dial
  const floor = -8, plain = { colliders: [], groundAt: () => floor, waterY: -Infinity, line: { x: 0, y: floor, z: 0 }, spawn: { x: 0, y: floor, z: 0 }, bells: [] };
  let edge = '', tells = 0, taut = 0;
  for (const tier of [1, 2, 3]) {
    const h = hoseFor(tier), ctl = new CharacterController(plain, DIVE), air = new DiveAir(plain, DIVE, tier);
    ctl.teleport(0, floor + 0.05, h.reach - 3, 0);
    const step = (wish, secs) => { for (let t = 0; t < secs; t += 1 / 60) { air.update(1 / 60, ctl, {}); ctl.update(1 / 60, wish); const e = air.tether(ctl); if (e.tell) tells++; if (e.taut) taut++; } };
    step({ wishX: 0, wishZ: 1, run: true }, 3);
    const r0 = Math.hypot(ctl.pos.x, ctl.pos.z);
    if (r0 > h.reach + 1e-6 || r0 < h.reach - 0.2) errors.push(`tier ${tier}: walking out stops ${r0.toFixed(2)} m out (reach ${h.reach})`);
    const x0 = ctl.pos.x;
    step({ wishX: 1, wishZ: 0 }, 2);
    if (Math.abs(ctl.pos.x - x0) < 3) errors.push(`tier ${tier}: stuck walking along the hose's edge (${(ctl.pos.x - x0).toFixed(2)} m)`);
    const r1 = Math.hypot(ctl.pos.x, ctl.pos.z);
    step({ wishX: -ctl.pos.x / r1, wishZ: -ctl.pos.z / r1 }, 1);
    if (r1 - Math.hypot(ctl.pos.x, ctl.pos.z) < 1.5) errors.push(`tier ${tier}: stuck at the hose's edge walking back in`);
    edge += `${tier}: ${r0.toFixed(2)} of ${h.reach} m; `;
    ctl.teleport(5, floor + 0.05, 5, 0);
    ctl.pos.y = -h.depth - DIVE.hose.under - 0.5;
    if (!air.tether(ctl).setBack || Math.hypot(ctl.pos.x, ctl.pos.z) > 0.1) errors.push(`tier ${tier}: below the hose's depth you are not set back`);
    ctl.teleport(0, floor + 6, 0, 0);
    let fall = 0;
    for (let t = 0; t < 1.5; t += 1 / 60) { air.update(1 / 60, ctl, { jumpHeld: true }); ctl.update(1 / 60, { jumpHeld: true }); fall = Math.min(fall, ctl.vel.y); }
    if (fall < -DIVE.maxFall * DIVE.sink - 0.2) errors.push(`tier ${tier}: holding jump falls at ${(-fall).toFixed(2)} m/s`);
  }
  if (tells !== 3 || !taut) errors.push(`the hose's edge is told ${tells} times over three dives (once each)`);
  if (!dial(G[1].air * DIVE.air.low * 0.9, G[1].air).low || dial(G[1].air * 0.5, G[1].air).low) errors.push('the dial shows low at the wrong time');

  // ---- made-up sites of each kind: within DIVE.design, and the test diver on 12 of each at 30, 60 and 144 fps
  const made = {};
  for (const kind of LAID) {
    const m = (made[kind] = { bad: 0, least: 1, air: 0, ms: 0 }), t0 = performance.now();
    for (let i = 0; i < count; i++) {
      const dist = [800, 2000, 3000, 4500, 6500][i % 5], x = Math.cos(i * 2.4) * dist, z = Math.sin(i * 2.4) * dist, id = `check-${kind}-${i}`;
      const L = layoutSite({ id, kind, x, z, ...siteDepth(kind, x, z), seed: seedOf(id) });
      if (!L.validation?.ok) { if (m.bad++ < 3) errors.push(`${id}: ${L.noRoom ? 'no room' : L.validation?.errors.slice(0, 2).join('; ')}`); continue; }
      m.air = Math.max(m.air, L.validation.stats.air);
      if (inHose(L).length) errors.push(`${id}: past its hose`);
      wayUp(L, id);
      if (i < 12) for (const fps of FPS) {
        const r = divePilot(L, { fps });
        m.least = Math.min(m.least, r.least);
        if (!r.ok || r.out) errors.push(`${id} at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
      }
    }
    m.ms = Math.round(performance.now() - t0);
  }
  // ---- the test tank (23.2): one of everything, within its limits, walked on the first gear's air at 30, 60 and 144 fps;
  // every spot debug.dive() stands you at is there; a made-up site of every kind lays out far and near
  const { TANK, layoutTank, madeSite, spotsOf } = await load('ashore/dive-tank-layout.js');
  const tank = layoutTank();
  let tankNote = 'the tank does not lay out';
  if (!tank.validation?.ok) errors.push(`the test tank: ${tank.noRoom || tank.validation?.errors.slice(0, 3).join('; ')}`);
  else {
    const has = { 'a crack': tank.cracks.length, 'a bubble column': tank.vents.length, 'a kelp stalk': tank.ladders.some((l) => l.look !== 'chain'), 'an anchor chain': tank.ladders.some((l) => l.look === 'chain'),
      'a current': tank.gusts.length, 'coral that gives way': tank.crumbles.length, 'a wreck': tank.hull.length, 'an air bell': tank.bells.length, 'a chest off the way': tank.chests.length };
    for (const [what, n] of Object.entries(has)) if (!n) errors.push(`the test tank has no ${what}`);
    if (tank.tier !== TANK.tier || inHose(tank).length) errors.push(`the test tank is not within the first gear's hose`);
    wayUp(tank, 'the test tank');
    const spots = spotsOf(tank), want = ['line', 'bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge'];
    for (const k of want) if (!spots[k]) errors.push(`the test tank has nowhere to stand you ${k === 'edge' ? 'at the hose\'s edge' : 'by its ' + k}`);
    if (spots.edge && Math.abs(Math.hypot(spots.edge.x, spots.edge.z) - (tank.hose.reach - 2)) > 0.01) errors.push('the tank\'s edge spot is not 2 m inside the hose');
    const times = [];
    for (const fps of FPS) {
      const r = divePilot(tank, { tier: TANK.tier, fps });
      if (!r.ok || r.out) errors.push(`the test tank at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
      times.push(`${r.time.toFixed(0)} s (${Math.round(r.least * 100)}% left at least)`);
    }
    tankNote = `the test tank: ${tank.route.length} steps, ${tank.bells.length} bells, ${tank.coins.length} coins, walked there and back in ${times.join(', ')}`;
  }
  for (const k of KINDS) for (const band of ['easy', 'medium', 'hard']) {
    const s = madeSite(k, band), L = layoutSite(s);
    if (!L.validation?.ok) errors.push(`debug.dive('${k}', { band: '${band}' }): ${L.noRoom || L.validation?.errors.slice(0, 2).join('; ')}`);
    if (s.tier !== Math.max(K[k].tier[0], Math.min(K[k].tier[1], tierFor(s.depth)))) errors.push(`debug.dive('${k}', '${band}'): tier ${s.tier} for ${s.depth} m`);
  }

  // ---- the sea floor as it is drawn (ashore/dive-floor.js), at every site in the world and in the tank: what Low draws of it, and how true it
  // is to the ground. (What stands on it is drawn with three.js and can't be counted here: the gallery's note has a whole site's triangles)
  const floorOf = await load('ashore/dive-floor.js'), bed = { least: Infinity, most: 0, gap: 0 };
  for (const L of [...sites.map((s) => layoutSite(s)), tank]) {
    if (!L.validation?.ok) continue;
    const r = seaBed(L, floorOf);
    errors.push(...r.errors.map((e) => `${L.site.id}: ${e}`));
    bed.least = Math.min(bed.least, r.tris); bed.most = Math.max(bed.most, r.tris); bed.gap = Math.max(bed.gap, r.gap);
  }
  if (!/floorMesh\(L, low\)/.test(source[join(SRC, 'ashore/dive-art.js')])) errors.push('dive-art.js should draw the sea floor by floorMesh(L, low)');

  const kinds = [...LAID.map((k) => `${S.count[k]} ${k}`), ...byHand.map((k) => `the ${k} made by hand`)].join(', ');
  // ---- the look (23.3: ashore/dive.js, dive-art.js, dive-kit.js, dive-water.js): everything a site lays has a look, and the rules know nothing of it
  const artSrc = ['ashore/dive-kit.js', 'ashore/dive-art.js', 'ashore/dive.js'].map((f) => source[join(SRC, f)] || '').join('\n'), looks = new Set();
  const lookOver = (L) => { for (const q of L.pieces || []) if (q.look) looks.add(q.look); };
  if (tank.validation?.ok) lookOver(tank);
  for (const kind of LAID) for (let i = 0; i < 12; i++) { const id = `look-${kind}-${i}`, x = 900 + i * 400, L = layoutSite({ id, kind, x, z: 0, ...siteDepth(kind, x, 0), seed: seedOf(id) }); if (L.validation?.ok) lookOver(L); }
  for (const s of sites.filter((q) => K[q.kind].hand)) { const L = layoutSite(s); if (L.validation?.ok) lookOver(L); }
  for (const k of looks) if (!new RegExp(`'${k}'|\\b${k}: \\{`).test(artSrc)) errors.push(`a site lays '${k}' and the dive's art (dive-kit.js, dive-art.js) has no look for it`);
  for (const k of KINDS) if (!new RegExp(`\\b${k}: \\{`).test(source[join(SRC, 'ashore/dive-water.js')] || '')) errors.push(`dive-water.js has no water for a ${k}`);
  for (const f of ['dive-rules.js', 'ashore/dive-bits.js', 'ashore/court-layout.js', 'ashore/deep-layout.js', 'ashore/dive-layout.js', 'ashore/dive-validate.js', 'ashore/dive-air.js', 'ashore/dive-pilot.js', 'ashore/dive-tank-layout.js', 'ashore/dive-floor.js']) if (/(dive|court|deep)-(art|kit|water)\.js'|from 'three'/.test(source[join(SRC, f)] || '')) errors.push(`${f} reaches for the dive's look: the rules stay pure`);
  const madeNote = LAID.map((k) => `${k} ${made[k].bad ? made[k].bad + ' bad' : 'all'} (the clock's worst stretch ${Math.round(made[k].air * 100)}% of a fill less the reserve, the diver's least left ${Math.round(made[k].least * 100)}%)`).join(', ');
  return { errors, note: `${sites.length} sites in the world (${kinds}), none within ${gap.toFixed(0)} m of another, ${same.toFixed(0)} m between two of a kind; the first ${first?.id} ${(Math.hypot(first?.x, first?.z) / 1000).toFixed(1)} km out; every one walked at 30, 60 and 144 fps on its tier's air (${Math.round(worldLeast * 100)}% left at least, ${worldTime.toFixed(0)} s at most), out of air from ${outs} of ${spots} spots; facing the way as you come down; home from both chests to the anchor line in ${homeTime.toFixed(0)} s at most, and up from anywhere round it; at the two made by hand, ${round} walks out to the hose's edge and back and ${fell} off the cliff, each set back on your feet; the hose stops you at ${edge}${count} made-up sites of each kind: ${madeNote}; ${tankNote}; the sea floor on Low ${bed.least} to ${bed.most} triangles, never more than ${(bed.gap * 100).toFixed(1)} cm from the ground` };
}
