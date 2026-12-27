// The boulder bridge from a Twin peaks' first hill to the tor in the neck (plans/coast-tor.js), on every island in both
// seas that has one, from four landings, and on made-up ones in every biome. What `boulders` holds every boulder to (its
// limits, a puzzle along its own line, pushed at any frame rate) holds here as the level is laid; this is what a gap over
// dry land adds: no way over it from anywhere along the first hill's edge, from the stump the boulder comes to rest on or
// from the chest's tree; the stump left with nothing on it is a way down, not somewhere to be stuck; whoever
// misses falls no further than a safe drop, onto the plain, and walks back to the rowboat from there; the way back over it
// too; one gap a level, and none near home; and the test climber from the beach to the summit.
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { load } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export const parts = 4;
const LANDINGS = 4;

export default async function hilltops(_, part) {
  const errors = [];
  const { ASHORE: P, FAR } = await load('config.js'), D = P.design;
  const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js'), { layoutLevel } = await load('ashore/modules.js');
  const { Boulders, reaches, validateBoulders } = await load('ashore/boulders.js'), { CharacterController } = await load('ashore/controller.js');
  const { overlaps } = await load('ashore/collide.js'), { GAP } = await load('ashore/plans/coast-tor.js'), { mulberry32 } = await load('util.js');
  const { World, world } = await realWorld();
  const tally = { home: 0, far: 0, made: 0, levels: 0, laid: 0, steps: 0, falls: 0, back: 0, deepest: [0], names: [] };
  const climber = await testClimber();
  const bridgesOf = (L) => (L.boulders || []).filter((b) => b.edge != null), playable = (L) => ({ ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 });

  /**
   * Everywhere on the low ground you can walk to and from `to`, found a quarter of a metre at a time against what is really
   * solid (the plans' own way-finding goes by whole metres, and misses the way by between the stump and a quay): a
   * function giving the way from a place back to `to` as [[x, z]…], a point about every metre, or null.
   */
  const flood = (level, to, T) => {
    const step = 0.25, n = Math.ceil((2 * T.E) / step) + 1, prev = new Int32Array(n * n).fill(-2), cx = (i) => -T.E + i * step, ci = (x) => Math.round((x + T.E) / step);
    const open = (x, z) => { const y = T.groundAt(x, z); return T.levelAt(x, z) < 0 && y > -0.3 && !overlaps(level, { x, y: y + P.stepUp + 0.05, z }, P.radius + 0.06, P.height - P.stepUp); };
    const first = ci(to.z) * n + ci(to.x), queue = [first];
    prev[first] = -1;
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q], i = c % n, j = (c - i) / n;
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        const k = b * n + a;
        if (a < 0 || b < 0 || a >= n || b >= n || prev[k] !== -2) continue;
        if (open(cx(a), cx(b))) { prev[k] = c; queue.push(k); } else prev[k] = -3;
      }
    }
    return (e) => {
      // (hard against the foot of a rock face, the first step is out from it)
      for (let r = 0; r <= 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        let c = (ci(e.z) + j) * n + ci(e.x) + i;
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || prev[c] < -1) continue;
        const out = [];
        for (let m = 0; c >= 0; c = prev[c], m++) if (m % 3 === 0 || prev[c] < 0) out.push([cx(c % n), cx(Math.floor(c / n))]);
        return out;
      }
      return null;
    };
  };
  const gap = (name, L0) => {
    const L = playable(L0), T = L.T, b = bridgesOf(L)[0], fail = (msg) => errors.push(`${name}: ${msg}`);
    if (L.boulders[0] !== b) fail('the boulder of the gap should be the first you meet');
    const [start, seat] = b.track, len = Math.hypot(seat[0] - start[0], seat[1] - start[1]), ux = (seat[0] - start[0]) / len, uz = (seat[1] - start[1]) / len;
    const at = (s, o = 0) => ({ x: start[0] + ux * s - uz * o, z: start[1] + uz * s + ux * o });
    const wide = 2 * (GAP.hop + GAP.r), lip = b.edge, far = lip + wide, onTor = b.y + GAP.up;
    const stand = (s, o, y) => ({ ...at(s, o), y });
    const v = validateBoulders({ ...L, movers: undefined, _index: null }, P);
    errors.push(...v.errors.map((e) => `${name}: ${e}`));
    // ---- without the boulder: along the whole of the edge that faces the tor, from the quay and from the grass beside it, and from the stump
    const bare = { ...L, movers: [] }, hill = T.levelAt(at(-1.5).x, at(-1.5).z), tor = T.levelAt(at(far + 3.5).x, at(far + 3.5).z);
    if (hill < 0 || tor < 0 || hill === tor) return fail('its quays should stand on two hilltops');
    const targets = [stand(far + 0.6, 0, onTor), stand(far + 0.6, 1.6, onTor), stand(far + 0.6, -1.6, onTor)];
    for (const o of [3.2, -3.2]) { const p = at(far + GAP.out + 1.6, o); if (T.levelAt(p.x, p.z) === tor) targets.push({ ...p, y: T.groundAt(p.x, p.z) }); }
    const froms = [stand(lip - 2.2, 0, b.y), stand(lip - 2.2, 1.7, b.y), stand(lip - 2.2, -1.7, b.y), stand(lip + GAP.hop + GAP.r, 0, b.y - GAP.sink)];
    for (const o of [3.4, -3.4, 5, -5]) { const p = at(lip - 3, o); if (T.levelAt(p.x, p.z) === hill) froms.push({ ...p, y: T.groundAt(p.x, p.z) }); }
    // (and the chest's lookout tree, from the top of it: where it stands on the first hill)
    const top = L.branches.find((q) => q.name === 'chest')?.nodes.filter((n) => n.type === 'piece').pop();
    if (top && T.levelAt(top.x, top.z) === hill) froms.push({ x: top.x, y: top.y, z: top.z });
    for (const f of froms) if (targets.some((to) => reaches(bare, P, f, to))) fail(`the tor can be reached without the boulder, from ${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)}`);
    // ---- with it: there and back
    const bo = new Boulders({ ...L, boulders: [b] }, P);
    bo.place(bo.list[0], bo.list[0].G.len);
    const laid = { ...L, movers: [bo.list[0].col] }, on = stand(lip + GAP.hop + GAP.r, 0, bo.list[0].y + b.top);
    for (const [a, z, what] of [[targets[0], on, 'back onto the boulder from the tor'], [on, stand(lip - 0.6, 0, b.y), 'back up off the boulder onto the first hill']]) if (!reaches(laid, P, a, z)) fail(`no way ${what}`); else tally.back++;
    // ---- a miss: off either lip, off the boulder and off the bare stump, every way there is to go
    const ends = [];
    const drop = (level, from, dir, jump) => {
      const ctl = new CharacterController(level, P);
      ctl.teleport(from.x, from.y + 0.05, from.z, 0);
      let high = from.y, wet = false;
      for (let i = 0; i < 240; i++) {
        if (ctl.grounded) high = Math.max(ctl.pos.y, ctl.pos.y < from.y - 2 ? -Infinity : high);
        const ground = ctl.grounded && T.levelAt(ctl.pos.x, ctl.pos.z) < 0 && ctl.pos.y < b.y - 3;
        const ev = ctl.update(1 / 60, ground ? {} : { wishX: dir.x, wishZ: dir.z, run: false, jumpPressed: jump && i === 6, jumpHeld: false });
        wet ||= ev.splashed;
        if (ground && i > 30) break;
      }
      if (wet) return fail('a miss ends in the water');
      if (ctl.pos.y > b.y - 3) return null; // (it got somewhere: back on the hill, onto the stump)
      tally.falls++;
      const fell = from.y - ctl.pos.y;
      tally.deepest[0] = Math.max(tally.deepest[0], fell);
      if (fell > D.safeDrop + 1e-6) fail(`a miss from ${from.y.toFixed(1)} m falls ${fell.toFixed(2)} m (at most ${D.safeDrop})`);
      ends.push({ x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z });
      return null;
    };
    const ways = (n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { x: Math.cos(a), z: Math.sin(a) }; });
    for (const jump of [false, true]) {
      for (const o of [-1.6, 0, 1.6]) for (const q of [-0.5, 0, 0.5]) drop(bare, stand(lip - 0.5, o, b.y), { x: ux * Math.cos(q) - uz * Math.sin(q), z: uz * Math.cos(q) + ux * Math.sin(q) }, jump);
      for (const w of ways(12)) { drop(bare, stand(lip + GAP.hop + GAP.r, 0, b.y - GAP.sink), w, jump); drop(laid, on, w, jump); }
    }
    if (!ends.length) return fail('nobody who missed fell into the gap: is the check looking in the right place?');
    // …and from where they came down, back to the rowboat on foot: a way for every one, and the two furthest apart walked
    const side = (p) => (p.x - start[0]) * -uz + (p.z - start[1]) * ux, routes = [];
    const home = flood(bare, L.spawn, T);
    for (const e of ends) {
      const w = home(e);
      if (!w) { fail(`from ${e.x.toFixed(1)}, ${e.z.toFixed(1)}, where a miss ends, there is no way back to the rowboat`); break; }
      routes.push([side(e), e, w]);
    }
    routes.sort((p, q) => p[0] - q[0]);
    for (const [, e, w] of routes.length ? [routes[0], routes[routes.length - 1]] : []) climber({ ...L, boulders: [] }, [{ type: 'ground', ...e }, ...w.map(([x, z]) => ({ type: 'ground', x, z, y: T.groundAt(x, z), edge: 'walk' }))], `${name}, walking back from a miss`, errors, 3);
    // ---- and the whole level
    climber(playable(L0), generatedRoute(L0), name, errors, 3);
    tally.levels++; tally.steps += L.boulders.length - 1;
  };

  // ---- every Twin peaks island in both seas
  let turn = 0;
  for (const [sea, W] of [['home', world], ['far', new World(FAR.seed, 'far')]]) for (const I of W.islands) {
    const c = ordinaryIsland(I) ? planFor(I) : null, name = I.name || `far island ${I.id}`;
    if (c?.plan !== 'twin' || !c.moves.includes('boulder') || !part.mine(turn++)) continue;
    let laid = 0, easy = false;
    for (let k = 0; k < LANDINGS; k++) {
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x) + (k * Math.PI * 2) / LANDINGS), n = bridgesOf(L).length, what = `${name}, landed ${k * (360 / LANDINGS)}° round`;
      if (L.plan !== 'twin' || !L.validation.ok) { errors.push(`${what}: ${L.validation.errors[0] || 'laid out by ' + L.plan}`); continue; }
      if (!L.flower || !L.piece) errors.push(`${what}: no ${L.flower ? 'set piece' : 'flower'}`);
      easy = L.tier === 'easy';
      if (n > (easy ? 0 : 1)) errors.push(`${what}: ${n} gaps between hilltops on ${easy ? 'an' : 'a'} ${L.tier} island`);
      if (n) { laid++; gap(what, L); }
    }
    if (easy) continue;
    // (a landing in the narrowest of necks may have no room for a tor, and keeps the row of tree tops)
    if (laid < LANDINGS / 2) errors.push(`${name}: a gap between its hilltops from only ${laid} of ${LANDINGS} landings`);
    if (c.lv < 10) errors.push(`${name}: it has a gap between its hilltops, and its level is still at ${c.lv} (plans.js: 10)`);
    tally[sea]++; tally.laid += laid; tally.names.push(name);
  }
  // ---- and made-up ones
  const rng = mulberry32(0x70125);
  for (const biome of ['temperate', 'rocky', 'tropical', 'cold']) for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2, dist = 3600 + rng() * 2500;
    const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null }, landingAngle = rng() * Math.PI * 2;
    if (!part.mine(turn++)) continue;
    const L = layoutLevel(I, { landingAngle, plan: 'twin', moves: ['boulder'] });
    if (L.plan === 'twin' && L.validation.ok && bridgesOf(L).length) { tally.made++; gap(`a made-up ${biome} Twin peaks, seed ${I.seed}`, L); }
  }
  return { errors, tally };
}

/** The limits on the whole, and what it adds up to. */
export function finish({ home, far, made, levels, laid, steps, falls, back, deepest, names }) {
  const errors = [];
  if (home < 6 || far < 4) errors.push(`${home} islands at home and ${far} in the far sea with a gap between their hilltops (6 and 4 when it was built)`);
  if (made < 6) errors.push(`only ${made} of 12 made-up Twin peaks have a gap between their hilltops`);
  return { errors, note: `a boulder bridge between hilltops on ${home} islands at home and ${far} in the far sea (${names.sort().join(', ')}), from ${laid} of ${(home + far) * LANDINGS} landings, and on ${made} of 12 made-up ones; none over without the boulder; ${falls} misses, the furthest a fall of ${Math.max(...deepest).toFixed(2)} m, and a way back from every one; ${levels} levels climbed, ${steps} with a second boulder at the crown` };
}
