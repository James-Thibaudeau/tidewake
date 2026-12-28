// New Saltmarsh up close (Phase 26.2, camp-near.js): what the refugees' camp has on foot, at each of its four looks in the game's
// own world once the mountain has woken. Every piece is drawn (every colour it names is made of something), inside what it may
// cost with the camp's people still to come; nothing on a path or beside one where the townsfolk go, in a place's spot, by the
// bench or on the way to it, on the pier or off the ground; every tent and house with a door, every keeper with a sign, the
// board up, washing over your head and across nobody's door, guy ropes clear of the paths; the paths drawn where you walk them;
// every rail and tread of the scaffolding drawn, once; and the camp walked by the real controller with all of it in it, a
// keeper's spot at every place and the townsfolk's way along the paths as they were.
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

/** Who lives here once 26.4 brings them (the plan's count), for what the near kit must leave them. */
const PEOPLE = 19;
/** What the sea's camp comes to at most at any look, as sea-camp.js counts it (`cost`; the gallery's note has it, `show=street&port=New Saltmarsh`): Node can't draw it, so a camp that grows has its new number put here. */
const SEA = { triangles: 23800, low: 22400 };

export default async function campnear() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), { ERUPTION } = await load('config.js'), { drawnHeight } = await load('island-forms.js'), { CAMP } = await load('camp-layout.js'), { lotsOverlap } = await load('town-layout.js');
  const { buildCampLevel } = await load('ashore/camp-level.js'), { validateTown } = await load('ashore/town-walk.js'), { inPlan, spanOf } = await load('ashore/town-ways.js'), P = await load('town-people.js');
  const C = await load('camp-near.js'), { THINGS_HERE, REACH_HERE } = await load('camp-things.js'), { NEAR_BUDGET, WASHING } = await load('town-near.js'), { makings } = await load('town-made.js');
  world.applyEruption(true);
  const I = world.islands[ERUPTION.to], ground = drawnHeight(I), notes = [];
  // (what each lot's or tent's front is, `far` out from it and `w` to each side: where you come to its door)
  const before = (Q, x, z, w, far) => { const c = Math.cos(Q.yaw), s = Math.sin(Q.yaw), dx = x - Q.x, dz = z - Q.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w && lz > 0 && lz < Q.hd + far; };
  for (const [kind, parts] of Object.entries(THINGS_HERE)) expect(parts.length && REACH_HERE[kind] > 0 || !(kind in REACH_HERE), `a ${kind} has no parts, or no reach`);

  for (let stage = 0; stage < CAMP.stages; stage++) {
    const L = buildCampLevel(I, { stage, ground }), T = L.town.layout, say = (m) => errors.push(`New Saltmarsh up close, look ${stage}: ${m}`), was = JSON.stringify([L.colliders, L.places, L.way]);
    // (a lantern or a dozen, as sea-camp.js hangs them, so that they are counted)
    const lanterns = Array.from({ length: 16 }, (_, i) => ({ x: i, y: 5, z: 0, ry: 0 })), hi = C.meshCampNear(L, { parcel: '#c9453a', lanterns }), lo = C.meshCampNear(L, { low: true, parcel: '#c9453a', lanterns }), N = hi.near;
    // ---- what it costs, on High and Low, and what that leaves
    const paths = C.meshPaths(L.town.paving, ground), people = [P.peopleCost(PEOPLE), P.peopleCost(PEOPLE, true)];
    expect(hi.things.triangles <= C.CAMP_NEAR.triangles && lo.things.triangles <= C.CAMP_NEAR.low, `New Saltmarsh up close, look ${stage}: ${hi.things.triangles} triangles (${lo.things.triangles} on Low), over ${C.CAMP_NEAR.triangles} (${C.CAMP_NEAR.low})`);
    const all = [SEA.triangles + hi.things.triangles * 2 + people[0].triangles, SEA.low + lo.things.triangles + people[1].triangles];
    if (all[0] > NEAR_BUDGET.triangles || all[1] > NEAR_BUDGET.low.triangles) say(`with ${PEOPLE} people it comes to ${Math.round(all[0])} triangles, ${Math.round(all[1])} on Low: over the budget on foot`);
    if (!(hi.before < hi.things.triangles)) say('the parcel by the bench is not the last of it');
    // ---- the same twice, and the level left as it was
    const again = C.nearCamp(L);
    if (JSON.stringify([again.items.map((t) => [t.kind, t.M]), again.ropes]) !== JSON.stringify([N.items.map((t) => [t.kind, t.M]), N.ropes])) say('it is not the same twice');
    // ---- every colour of it is made of something
    const of = makings({ style: 'camp', palette: 'camp' }), unsaid = new Set();
    for (const p of [...Object.values(THINGS_HERE).flat(), ...N.items.flatMap((t) => t.parts)]) for (const slot of p[0] === 'gable' && p[9] ? [p[1], p[9]] : [p[1]]) if (slot[0] === '#' && of(slot, slot, p[0]) === undefined) unsaid.add(`${slot} (a ${p[0]})`);
    if (unsaid.size) say(`nobody has said what ${[...unsaid].slice(0, 6).join(', ')} is made of (town-made.js)`);
    for (const M of [hi.things, paths]) if (M.surf?.length !== M.position.length / 3 || !M.position.every(Number.isFinite)) say('it has corners that say nothing of what they are made of, or are nowhere');
    // ---- everything you'd walk into: off the paths, the places, the bench and the way to it, off the pier, on the ground
    const tents = N.items.filter((t) => t.kind === 'facade').length, keep = [...L.places.map((Q) => [Q, 1.1, `where you stand at the ${Q.id}`]), [L.way.foot, 1.4, 'at the foot of the way up'], [L.way.bench, 1.4, 'by the bench'], [L.way.keepsake, 0.8, "in the keepsake's place"], [L.spawn, 1.2, 'where you come ashore']];
    for (const t of N.items.filter((k) => k.solid)) {
      const { x, y, z } = t.M, at = `a ${t.kind} at (${x.toFixed(1)}, ${z.toFixed(1)})`;
      for (const [Q, r, what] of keep) if (Math.hypot(Q.x - x, Q.z - z) < r) say(`${at} stands ${what}`);
      if (lotsOverlap({ x, z, yaw: 0, hw: 0.2, hd: 0.2 }, L.pier, 0)) say(`${at} stands on the pier`);
      if (Math.abs(y + 0.02 - ground(x, z)) > 0.45 || y > ground(x, z) + 0.05) say(`${at} is ${(y - ground(x, z)).toFixed(2)} m off the ground`);
      if (y < 0.4) say(`${at} stands in the water`);
    }
    for (const c of N.solids) {
      const [cx, , cz] = c.c, [hx, , hz] = c.h, cs = Math.cos(c.rot), sn = Math.sin(c.rot);
      for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const x = cx + u * hx * cs + v * hz * sn, z = cz - u * hx * sn + v * hz * cs; if (L.paveAt(x, z)) say(`something at (${cx.toFixed(1)}, ${cz.toFixed(1)}) stands on a path`); }
      const inside = L.colliders.find((k) => { const [b, t] = spanOf(k); return k.tag !== 'air' && t > c.c[1] - c.h[1] + 0.2 && b < c.c[1] + c.h[1] && inPlan(k, cx, cz, 0); });
      if (inside) say(`something at (${cx.toFixed(1)}, ${cz.toFixed(1)}) stands in the camp's ${inside.tag}`);
    }
    // ---- a door to every tent and house, a sign to every keeper but the board's, the board up near whoever reads it, fires with somewhere to sit
    const homes = T.tents.length + T.lots.filter((Q) => Q.state === 'house').length, signs = N.items.filter((t) => t.kind === 'sign'), board = N.items.find((t) => t.kind === 'board'), atBoard = L.places.find((Q) => Q.id === 'board');
    if (tents !== homes) say(`${tents} doors for ${homes} tents and houses`);
    for (const Q of L.places) if (Q.id !== 'board' && !signs.some((t) => Math.hypot(t.M.x - Q.x, t.M.z - Q.z) < 6)) say(`the ${Q.id} has no sign`);
    if (!board || Math.hypot(board.M.x - atBoard.x, board.M.z - atBoard.z) > 4) say('there is no notice board by whoever reads it');
    for (const [i, F] of T.fires.entries()) if (!N.items.some((t) => t.kind === 'seat' && t.solid && Math.hypot(t.M.x - F.x, t.M.z - F.z) < 3)) say(`nowhere to sit at fire ${i}`);
    // ---- washing over every head, and across nobody's door; guy ropes from their tent to the ground, off the paths
    if (!N.cords.length) say('no washing is out');
    for (const K of N.cords) for (const k of [{ u: 0.5, h: 0 }, ...K.cloths]) {
      const at = (i) => K.a[i] + (K.b[i] - K.a[i]) * k.u, y = at(1) - K.sag * 4 * k.u * (1 - k.u) - k.h, over = y - ground(at(0), at(2));
      if (over < WASHING.headroom - 0.01) say(`washing hangs ${over.toFixed(2)} m over the ground`);
      for (const Q of T.lots.filter((q) => q.state === 'house')) if (before(Q, at(0), at(2), Q.hw, 4)) say(`washing hangs across the door of house ${Q.n}`);
    }
    for (const { b } of N.ropes) { if (L.paveAt(b[0], b[2])) say(`a guy rope is pegged on a path at (${b[0].toFixed(1)}, ${b[2].toFixed(1)})`); if (Math.abs(b[1] - ground(b[0], b[2])) > 0.2) say('a guy rope\'s peg is not in the ground'); }
    // ---- the paths as they are drawn: on the ground, where you walk them
    let off = 0, high = 0;
    for (let i = 0; i < paths.position.length; i += 3) { const [x, y, z] = paths.position.slice(i, i + 3); if (Math.abs(y - ground(x, z) - 0.05) > 0.05) high++; if (!L.town.paving.some((R) => R.pts.some((p, n) => { const q = R.pts[Math.min(n + 1, R.pts.length - 1)], dx = q.x - p.x, dz = q.z - p.z, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / l)) : 0; return Math.hypot(x - p.x - dx * t, z - p.z - dz * t) < R.w * 0.5 + 0.2; }))) off++; }
    if (off || high) say(`the paths are drawn ${off} corners wide of where you walk, ${high} off the ground`);
    // ---- the scaffolding: every rail and every tread of the level's in one run each, so what you see is what holds you
    if (L.way.feature === 'scaffold') {
      const rails = L.way.colliders.filter((c) => c.tag === 'rail').length, R = C.railRuns(L.way).reduce((n, r) => n + r.n, 0), S = C.stairRuns(L.way), flights = stage > 1 ? 4 : 1;
      if (R !== rails) say(`${R} of the scaffolding's ${rails} rails are drawn`);
      if (S.length !== flights || S.some((r) => Math.abs(r.a[1] - r.b[1]) < 1)) say(`its stair is drawn as ${S.length} flights, not ${flights}`);
    }
    // ---- and walked, with everything in it
    const W = C.walkCamp(L, hi);
    if (JSON.stringify([L.colliders, L.places, L.way]) !== was || W.colliders.length !== L.colliders.length + hi.solids.length) say('the level was changed by furnishing it');
    errors.push(...validateTown(W).errors.map((e) => `furnished, look ${stage}: ${e}`));
    for (const Q of W.places) if (!P.keeperSpot(W, Q)) say(`nowhere is left for whoever keeps the ${Q.id} to stand`);
    const ends = Object.fromEntries(W.town.paving.map((R) => [R.id, R.pts[R.pts.length - 1]])), clear = (x, z) => [...W.places, W.way.foot, W.spawn].every((Q) => Math.hypot(Q.x - x, Q.z - z) > P.BODY.spot + 0.25);
    for (const [a, list] of [[T.frame.at(0, 11), ['up', 'beach', 'behind', 'west', 'hill', 'row']], [T.frame.at(85, 21.4), ['point', 'beds', 'lowBeds']]]) for (const id of list) {
      const E = ends[id] && P.roomNear(W, ends[id].x, ends[id].z, (x, z) => W.paveAt(x, z) && clear(x, z), 3, 0.45);
      if (!E || !P.wayBetween(W, a, E, clear)) say(`the townsfolk's way over the paths to the end of '${id}' is blocked`);
    }
    notes.push(`${hi.things.triangles} (${lo.things.triangles})`);
  }
  return { errors, note: `the camp's near kit at its four looks, ${notes.join(', ')} triangles (on Low), walked with everything in it` };
}
