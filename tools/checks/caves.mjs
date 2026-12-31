// Caves (ashore/caves.js): the way through a Sinkhole's ring to the hole in its middle, and the hollow behind a fall on
// the Falls (plans/coast-caves.js), on every island in either sea on those two plans, each landed on from four sides, and
// on made-up ones. Each within its limits (validateCaves); walked from one end to the other and back out again at 30, 60
// and 144 frames a second, and gone into at a slant; run and jumped at its walls and its roof from all along it, which
// never lets you through them, up onto the hill or leaves you stuck; the hill over it walked on as if there were none; the
// gold behind a fall reached from the ledge before it; and the camera behind you never in the rock (inLining).
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export const parts = 3;

export default async function caves(count = 4, part) {
  const errors = [], tally = { through: 0, blind: 0, walks: 0, shoves: 0, long: [], islands: [], none: [], near: { in: [], round: [] } };
  const { layoutLevel } = await load('ashore/modules.js'), { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
  const { caveAt, caveDist, caveSpot, hollowDist, inLining, validateCaves } = await load('ashore/caves.js');
  const { overlaps } = await load('ashore/collide.js'), { CharacterController } = await load('ashore/controller.js'), { FollowCamera } = await load('ashore/camera.js');
  const { ASHORE, FAR } = await load('config.js'), { lerp, mulberry32 } = await load('util.js');
  const { world, World } = await realWorld();
  // ---- every level with a cave: [name, its layout, is it one of the game's own]
  const jobs = [];
  for (const [sea, W] of [['home', world], ['far', new World(FAR.seed, 'far')]]) for (const I of W.islands) {
    const plan = ordinaryIsland(I) ? planFor(I).plan : null;
    if (plan !== 'sinkhole' && plan !== 'falls') continue;
    if (part.first) tally.islands.push(I.name || `far island ${I.id}`);
    const home = sea === 'home' ? Math.atan2(-I.z, -I.x) : Math.atan2(FAR.wayIn.z - I.z, FAR.wayIn.x - I.x);
    for (let k = 0; k < count; k++) jobs.push([`${I.name || `far island ${I.id}`} (${plan}), side ${k}`, I, { landingAngle: home + (k * Math.PI) / 2 + (k ? 0.4 : 0) }, true]);
  }
  const rng = mulberry32(0xca7e);
  for (const [plan, biomes] of [['sinkhole', ['volcanic', 'temperate', 'tropical']], ['falls', ['temperate', 'tropical', 'cold', 'rocky']]]) for (const biome of biomes) for (let i = 0; i < 4; i++) {
    const a = rng() * Math.PI * 2, dist = 1400 + i * 1600 + rng() * 900;
    const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 75 + rng() * 130, biome, landmark: null };
    jobs.push([`a made-up ${biome} ${plan}, seed ${I.seed}`, I, { landingAngle: rng() * Math.PI * 2, plan }, false]);
  }
  for (const [what, I, opts, own] of jobs) {
    if (!part.mine()) continue;
    const L = layoutLevel(I, opts), T = L.T;
    if (!L.validation.ok) { errors.push(`${what}: ${L.validation.errors[0]}`); continue; }
    if (L.plan === 'climb' || (L.plan !== 'sinkhole' && L.plan !== 'falls')) { if (own) errors.push(`${what}: laid out as a ${L.plan}`); continue; }
    const want = L.plan === 'sinkhole' ? 1 : L.tier === 'easy' ? 0 : 1;
    if (L.caves.length !== want) { if (own || want < L.caves.length || L.plan === 'sinkhole') errors.push(`${what}: ${L.caves.length} caves, not ${want}`); else tally.none.push(what); if (!L.caves.length) continue; }
    for (const e of validateCaves(L)) errors.push(`${what}: ${e}`);
    const level = { ...L, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0, lining: (x, y, z) => inLining(T, L.caves, x, y, z) };
    for (const c of L.caves) {
      const H = T.hills[c.hill], ctl = new CharacterController(level, ASHORE);
      if (!!c.blind !== (L.plan === 'falls')) errors.push(`${what}: ${c.id} is ${c.blind ? 'a hollow' : 'a way through'} on a ${L.plan}`);
      tally[c.blind ? 'blind' : 'through']++; tally.long.push(c.len);
      const floorAt = (p) => T.groundAt(p.x, p.z, c.y + 0.5);
      const stand = (p, yaw = 0) => { ctl.teleport(p.x, floorAt(p) + 0.05, p.z, yaw); ctl.vel.x = ctl.vel.y = ctl.vel.z = 0; };
      // (outside a mouth, `far` m from it, `u` to one side)
      const mouth = (end, far, u = 0) => { const p = end ? c.pts[c.pts.length - 1] : c.pts[0], k = end ? 1 : -1; return { x: p.x + p.tx * far * k - p.tz * u, z: p.z + p.tz * far * k + p.tx * u }; };
      const inside = () => caveDist(c, ctl.pos.x, ctl.pos.z) < 0.1 && T.within(H, ctl.pos.x, ctl.pos.z) > 0;
      /** Walk through `line` at `hz`; `how` is what for. What went wrong, or null. */
      const go = (line, hz, run) => {
        let t = 0, still = 0;
        for (const q of line) for (;;) {
          const dx = q.x - ctl.pos.x, dz = q.z - ctl.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.35) break;
          const at = { ...ctl.pos };
          ctl.update(1 / hz, { wishX: dx / d, wishZ: dz / d, run });
          still = Math.hypot(ctl.pos.x - at.x, ctl.pos.z - at.z) < 0.2 / hz ? still + 1 / hz : 0;
          if (inside() && (ctl.pos.y > c.y + 0.9 || ctl.pos.y < c.y - 1.2)) return `is ${(ctl.pos.y - c.y).toFixed(1)} m from its floor`;
          if (still > 0.7) return `is stopped ${caveDist(c, ctl.pos.x, ctl.pos.z).toFixed(1)} m from its line`;
          if ((t += 1 / hz) > 40) return 'never gets there';
        }
        return null;
      };
      // ---- in and out again, down its middle and along both its walls, at any frame rate
      const lane = (k) => c.pts.filter((p, i) => i % 3 === 0 && T.within(H, p.x, p.z) > -T.W).map((p) => { const u = k * (p.w - ASHORE.radius - 0.12); return { x: p.x - p.tz * u, z: p.z + p.tx * u }; });
      for (const hz of [30, 60, 144]) for (const k of hz === 60 ? [0, 0.9, -0.9] : [0]) {
        const line = lane(k), a = mouth(0, 0.9), b = c.blind ? null : mouth(1, 0.9);
        stand(a);
        const e = go(b ? [...line, b] : line, hz, true) || go([...line].reverse().concat(a), hz, false);
        tally.walks++;
        if (e) { errors.push(`${what}: walking ${c.id}${k ? ` along its ${k > 0 ? 'right' : 'left'} wall` : ''} at ${hz} frames a second, the explorer ${e}`); break; }
      }
      // ---- in at a slant (where there is room to stand to one side of it)
      for (const end of c.blind ? [0] : [0, 1]) for (const u of [-1.6, 1.6]) {
        const p = mouth(end, 1.4, u), P = end ? c.pts[c.pts.length - 1] : c.pts[0];
        if (T.levelAt(p.x, p.z) !== T.levelAt(mouth(end, 1.4).x, mouth(end, 1.4).z)) continue;
        ctl.teleport(p.x, T.groundAt(p.x, p.z, c.y + 0.5) + 0.05, p.z, 0);
        if (!ctl.grounded && ctl.pos.y < c.y - 1) continue;
        const e = go([{ x: P.x, z: P.z }, caveAt(c, end ? c.len - 2.2 : 2.2)], 60, true);
        tally.walks++;
        if (e) errors.push(`${what}: going into ${c.id} at a slant, the explorer ${e}`);
      }
      // ---- run and jumped at its walls: still in it (or out by a mouth), and able to walk on
      let bad = null;
      // (back along the passage from wherever that is, and not straight at a bend in it)
      const back = (p) => { const from = caveSpot(c, ctl.pos.x, ctl.pos.z).s, n = Math.ceil(Math.abs(p.s - from)); return Array.from({ length: n + 1 }, (_, i) => caveAt(c, from + ((p.s - from) * i) / Math.max(1, n))); };
      for (let s = 0.9; s < c.len - 0.3 && !bad; s += 1.7) for (let i = 0; i < 8 && !bad; i++) {
        const p = caveAt(c, s), a = (i / 8) * Math.PI * 2 + s, wx = Math.cos(a), wz = Math.sin(a);
        stand(p, a);
        for (let n = 0; n < 84 && !bad; n++) {
          ctl.update(1 / 60, { wishX: wx, wishZ: wz, run: true, jumpPressed: n % 28 === 6, jumpHeld: n % 28 > 5 && n % 28 < 20 });
          const w = T.within(H, ctl.pos.x, ctl.pos.z);
          if (w > 0.1 && caveDist(c, ctl.pos.x, ctl.pos.z) > 0.15) bad = `is ${caveDist(c, ctl.pos.x, ctl.pos.z).toFixed(2)} m into the rock`;
          else if (w > 0.1 && ctl.pos.y + ASHORE.height > c.top + 0.2) bad = `has his head ${(ctl.pos.y + ASHORE.height - c.top).toFixed(2)} m through its roof`;
        }
        tally.shoves++;
        if (!bad && T.within(H, ctl.pos.x, ctl.pos.z) > 0.1) { for (let n = 0; n < 60; n++) ctl.update(1 / 60, {}); bad = !ctl.grounded ? 'is left hanging' : go(back(p), 60, false); }
        if (bad) errors.push(`${what}: thrown at a wall ${s.toFixed(1)} m into ${c.id}, the explorer ${bad.replace('his', 'their')}`);
      }
      // ---- the hill over it, as if there were none
      let over = 0, off = 0;
      for (const p of c.pts) {
        if (T.within(H, p.x, p.z) < 0.6 || T.levelAt(p.x, p.z) !== c.hill || T.byFace(p.x, p.z, 0.3)) continue;
        const y = T.groundAt(p.x, p.z);
        if (overlaps(level, { x: p.x, y: y + 0.05, z: p.z }, ASHORE.radius + 0.1, ASHORE.height + 0.6)) continue;
        ctl.teleport(p.x, y + 0.6, p.z, 0);
        for (let n = 0; n < 30; n++) ctl.update(1 / 60, {});
        over++;
        off = Math.max(off, Math.abs(ctl.pos.y - y));
      }
      if (off > 0.12) errors.push(`${what}: standing over ${c.id}, the explorer is ${off.toFixed(2)} m from the ground there`);
      if (!c.blind && over < 4) errors.push(`${what}: nowhere to stand on the hill over ${c.id}`);
      // ---- the camera behind you, on the way in and out again: never in the rock, and with room to see by
      const eye = { set(x, y, z) { Object.assign(this, { x, y, z }); } }, cam = new FollowCamera({ aspect: 1.6, fov: 60, position: eye, lookAt() {} }, level);
      const film = (line, room) => {
        let least = Infinity;
        for (const q of line) for (let n = 0; n < 240 && Math.hypot(q.x - ctl.pos.x, q.z - ctl.pos.z) > 0.35; n++) {
          const d = Math.hypot(q.x - ctl.pos.x, q.z - ctl.pos.z);
          ctl.update(1 / 60, { wishX: (q.x - ctl.pos.x) / d, wishZ: (q.z - ctl.pos.z) / d });
          cam.update(1 / 60, ctl, { dx: 0, dy: 0, zoom: 0 }, true);
          if (inLining(T, L.caves, eye.x, eye.y, eye.z, -0.02)) return `is in the rock ${hollowDist(c, eye.x, eye.y, eye.z).toFixed(2)} m outside it`;
          // (nor rock between you and it: up on the hill, over your head)
          const T0 = cam.target;
          for (let k = 1; k < 24; k++) if (inLining(T, L.caves, lerp(T0.x, eye.x, k / 24), lerp(T0.y, eye.y, k / 24), lerp(T0.z, eye.z, k / 24), -0.02)) return `has rock between it and you, at ${eye.x.toFixed(1)}, ${eye.y.toFixed(1)}, ${eye.z.toFixed(1)}`;
          if (inside()) least = Math.min(least, Math.hypot(eye.x - ctl.pos.x, eye.y - ctl.pos.y - 1.3, eye.z - ctl.pos.z));
        }
        tally.near[room > 1 ? 'in' : 'round'].push(least);
        return least < room ? `is ${least.toFixed(2)} m from you` : null;
      };
      stand(mouth(0, 0.9), Math.atan2(c.pts[0].tx, c.pts[0].tz));
      cam.snap(ctl);
      const line = lane(0), shot = film(c.blind ? line : [...line, mouth(1, 0.9)], c.blind ? 1.4 : 2.5) || film([...line].reverse(), 0.85); // (turned round, you walk at it for a moment)
      if (shot) errors.push(`${what}: in ${c.id} the camera ${shot}`);
      // ---- the gold behind a fall, from the ledge before it, and the coins on the way through a ring
      if (c.blind) {
        const g = L.caches.find((q) => q.id === 'g1'), up = T.levelAt(mouth(0, 1.4).x, mouth(0, 1.4).z), laid = L.paths.find((w) => w.length && T.levelAt(...w[w.length - 1]) === up && Math.hypot(w[w.length - 1][0] - c.pts[0].x, w[w.length - 1][1] - c.pts[0].z) < 6);
        // (from where you come up onto the ledge, past whatever has been laid on it since)
        const at = (q) => ({ x: q[0], z: q[1] }), solid = (x, z) => overlaps(level, { x, y: T.groundAt(x, z, c.y + 0.5) + 0.05, z }, ASHORE.radius + 0.12, ASHORE.height);
        const way = laid && T.path(at(laid[0]), at(laid[laid.length - 1]), { on: T.levelAt(...laid[laid.length - 1]), blocked: solid });
        if (!g || caveDist(c, g.x, g.z) > -0.4 || Math.abs(g.y - c.y) > 0.6) errors.push(`${what}: no gold in ${c.id}`);
        else if (!way) errors.push(`${what}: no way to ${c.id} along its ledge`);
        else {
          const [x, z] = way[0];
          ctl.teleport(x, T.groundAt(x, z, c.y + 0.5) + 0.05, z, 0);
          const e = go([...way.slice(1).map(([a, b]) => ({ x: a, z: b })), mouth(0, 0.5), c.pts[0], { x: g.x, z: g.z }], 60, false);
          if (e) errors.push(`${what}: on the way to the gold in ${c.id}, the explorer ${e}`);
        }
      }
      if (!L.coins.some((q) => caveDist(c, q.x, q.z) < 0 && q.y < c.top)) errors.push(`${what}: no coins in ${c.id}`);
    }
  }
  return { errors, tally };
}

export function finish({ through, blind, walks, shoves, long, islands, none, near }) {
  const errors = [];
  if (through < 28 || blind < 16) errors.push(`only ${through} caves through a ring and ${blind} behind a fall`);
  return { errors, note: `${islands.length} islands of both seas from 4 landings and made-up ones: ${through} caves through a ring and ${blind} behind a fall, ${Math.min(...long).toFixed(0)} to ${Math.max(...long).toFixed(0)} m long${none.length ? ` (${none.length} made-up Falls with no room for one)` : ''}; ${walks} walks in and out, ${shoves} runs and jumps at their walls, none through or stuck; the camera never in the rock, ${Math.min(...near.in).toFixed(1)} m off at the nearest on the way in and ${Math.min(...near.round).toFixed(1)} m as you turn round` };
}
