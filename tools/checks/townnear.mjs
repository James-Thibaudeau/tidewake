// The near kit (22.3, 22.5): a town up close, in every style that has a kit: what stands about its streets, its kerbs and its washing.
// Every piece is drawn (every colour it names is in the kit or the palette), within the budget on foot
// on High and Low, out of the places, the way up's foot and the pier, on the ground and not over an
// edge; washing high enough to walk under; the town still walked by the real controller with the
// furniture in it; and every town that can be walked has one. The far sea's three towns are held to all
// of it too, and to having no writing anywhere; and a building you go up inside (Lionhead's pagoda) to being cut open at each floor with nothing left over your head.
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { farSea, walkableNames } from './lib/towns.mjs';

export default async function townnear() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld();
  const S = await load('town-styles.js'), { layoutTown, lotsOverlap } = await load('town-layout.js'), { meshTown, together } = await load('town-shapes.js');
  const { buildTownLevel } = await load('ashore/town-level.js'), { validateTown } = await load('ashore/town-walk.js');
  const { meshInside } = await load('town-near-inside.js');
  const N = await load('town-near.js'), { inPlan, spanOf } = await load('ashore/town-ways.js');
  const { makings } = await load('town-made.js'), { parcelItem, wayItems } = await load('town-near-way.js');
  const notes = [], spare = [];
  let kits = 0;
  const names = walkableNames() || [];
  // every port with a town; and the far sea's: the harbour (Phase 24.6b), its house all paid for, and the two villages (24.7)
  const farPorts = (await farSea()).ports;
  const towns = [...world.ports.filter((I) => S.PORTS[I.name]?.ready && S.townSpec(I.name)).map((I) => ({ name: I.name, E: S.PORTS[I.name], lay: () => buildTownLevel(I) })),
    ...farPorts.map((I) => ({ name: I.name, E: S.PORTS[I.name], far: I.name, lay: () => buildTownLevel({ ...I, house: 3 }) }))];
  for (const { name, E, far, lay } of towns) {
    const L = lay();
    if (far) {
      // (each has its five places, and a bench at the top of its way up)
      expect(new Set(L.places.map((Q) => Q.lot || Q.id)).size === 5 && L.way.bench.y > L.spawn.y + 3, `${name}: its places are ${L.places.map((Q) => Q.id).join(', ')}, its bench at ${L.way.bench.y.toFixed(1)} m`);
      // no writing: no board behind a sign, nothing pinned up but bare sheets, and no box anywhere that is a thin dark stroke on a sheet
      const K = N.nearKit(L.town), pale = (c) => c[0] === '#' && [1, 3, 5].every((i) => parseInt(c.slice(i, i + 2), 16) > 0xb0), sheets = K.board.filter((p) => p[0] === 'quad');
      expect(K && K !== N.NEAR_KITS.home, `${name}: the ${E.style} style has no near kit`);
      for (const [id, parts] of [...Object.entries(K.signs), ['board', K.board]]) expect(!parts.some((p) => p[1] === 'sign' || p[1] === 'ink'), `${name}: the ${id}'s sign has a board to write on: there is no writing in the eastern towns`);
      expect(sheets.length && sheets.every((p) => pale(p[1])) && !sheets.some((p, i) => sheets.some((o, j) => j !== i && Math.abs(o[5] - p[5]) < (o[2] + p[2]) / 2 && o[6] < p[6] + p[3] && p[6] < o[6] + o[3])), `${name}: the sheets on its notice board should be bare, none over another`);
    }
    if (!N.nearKit(L.town)) { expect(N.meshNear(L) === null && !names.includes(name), `${name} can be walked, but the ${E.style} style has no near kit`); continue; }
    kits++;
    let hi, lo;
    try { hi = N.meshNear(L); lo = N.meshNear(L, { low: true }); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
    // ---- the budget on foot, High and Low
    const cost = [];
    for (const [q, M, B, low] of [['High', hi, N.NEAR_BUDGET, false], ['Low', lo, N.NEAR_BUDGET.low, true]]) {
      const C = N.nearCost(M, meshTown(L.town, { ground: L.groundAt, low }), { low, inside: L.inside ? meshInside(L, { low }).triangles : 0 });
      expect(C.calls <= B.calls && C.triangles <= B.triangles, `${name} on foot on ${q}: ${C.calls} draws and ${Math.round(C.triangles)} triangles, over the budget of ${B.calls} and ${B.triangles}`);
      if (far) spare.push(`${far} ${Math.round(B.triangles - C.triangles)} on ${q}`);
      cost.push(`${C.calls} draws, ${Math.round(C.triangles / 1000)}k triangles on ${q}`);
    }
    // ---- the town's small things and the near kit drawn as one (ashore/town-art.js): all of both, one after the other, the parcel last of all
    for (const [M, low] of [[hi, false], [lo, true]]) {
      const small = meshTown(L.town, { ground: L.groundAt, low }).small, J = together([small, M.things]), n = small.triangles * 3, size = { position: 3, normal: 3, color: 3, surf: 1, turn: 1 };
      expect(J.triangles === small.triangles + M.things.triangles && Object.entries(size).every(([k, s]) => J[k]?.length === J.triangles * 3 * s && J[k][0] === small[k][0] && J[k][n * s] === M.things[k][0] && J[k].at(-1) === M.things[k].at(-1)), `${name}: its small things and its near kit don't come together as one batch`);
    }
    // ---- a building you go up inside: what is drawn of it on each floor is all of it up to there and nothing over your head, and its stair where you walk
    if (L.inside) for (const low of [false, true]) {
      const A = meshInside(L, { low }), M = meshTown(L.town, { ground: L.groundAt, low }), F = L.inside.frame, over = (P, from, to, y) => { let n = 0; for (let k = from * 3; k < to * 3; k += 3) if (P[k + 1] > y && Math.hypot(P[k] - F.x, P[k + 2] - F.z) < L.inside.storeys[0].w / 2) n++; return n; };
      L.inside.storeys.forEach((K, i) => {
        const y = F.floor + K.y, next = L.inside.storeys[i + 1], at = `${name}${low ? ' on Low' : ''}, storey ${i + 1}`;
        expect(A.ends[i] > (A.ends[i - 1] || 0) && A.position.every(Number.isFinite), `${at}: nothing is drawn inside`);
        expect(!next || !over(A.position, 0, A.ends[i], F.floor + next.y + 1.2), `${at}: something inside is drawn over the next floor's rail and the lamp in its well`);
        expect(!over(M.buildings.position, 0, M.cuts.buildings[i], y + 0.35) && M.cuts.buildings[i] < M.buildings.position.length / 3, `${at}: ${over(M.buildings.position, 0, M.cuts.buildings[i], y + 0.35)} corners of the building are left over your head`);
      });
      const treads = L.colliders.filter((c) => c.tag === 'inside' && c.type === 'obox' && Math.min(c.h[0], c.h[2]) < 0.3).length;
      expect(treads > 40, `${name}: only ${treads} treads in its stair`);
    }
    // ---- the same town twice is the same kit
    const again = N.nearTown(L);
    expect(JSON.stringify(again.items.map((T) => [T.kind, T.M])) === JSON.stringify(hi.near.items.map((T) => [T.kind, T.M])), `${name}: its near kit is not the same twice`);
    // ---- every colour of it is made of something (25.6c, town-made.js): what the kit has, what lies in the streets, the way up and the parcel by its bench
    const of = makings(L.town.spec), K = hi.near.kit, pal = L.town.spec.colors, unsaid = new Set();
    const drawn = [...[K.things, K.signs, K.features || {}].flatMap((t) => Object.values(t).flat()), ...K.board, ...hi.near.items.flatMap((T) => T.parts), ...wayItems(L, K).flatMap((T) => T.parts), ...(L.way?.keepsake ? parcelItem(L, '#c9453a').parts : [])];
    for (const p of drawn) for (const slot of p[0] === 'gable' && p[9] ? [p[1], p[9]] : [p[1]]) {
      let c = slot[0] === '#' ? slot : K.colors[slot] ?? pal[slot] ?? pal[slot.replace(/\d$/, '')], as = slot;
      if (typeof c === 'string' && c[0] !== '#') { as = c; c = pal[c]; }
      for (const hex of [c].flat()) if (of(as, hex, p[0]) === undefined) unsaid.add(`"${slot}" (${hex}, a ${p[0]})`);
    }
    expect(drawn.length > 100 && !unsaid.size, `${name}: nobody has said what is made of what in its near kit (town-made.js): ${[...unsaid].slice(0, 6).join(', ')}`);
    expect([hi.things, hi.ground].every((M) => M.surf?.length === M.position.length / 3 && M.turn?.length === M.surf.length), `${name}: its near kit has corners that don't say what they are made of`);
    // ---- what you'd walk into: out of the places, the way up's foot and the pier, standing on the ground
    const solid = hi.near.items.filter((T) => T.solid), feet = N.walkNear(L, hi).groundAt;   // (a kerb's top is ground too)
    for (const T of solid) {
      const at = `${T.kind} at (${T.M.x.toFixed(1)}, ${T.M.z.toFixed(1)})`;
      for (const Q of L.places) expect(Math.hypot(Q.x - T.M.x, Q.z - T.M.z) > 1.2, `${name}: a ${at} stands where you stand at the ${Q.id}`);
      expect(!L.way?.foot || Math.hypot(L.way.foot.x - T.M.x, L.way.foot.z - T.M.z) > 1.2, `${name}: a ${at} stands at the foot of the way up`);
      expect(!lotsOverlap({ x: T.M.x, z: T.M.z, yaw: 0, hw: 0.2, hd: 0.2 }, L.town.pier, 0), `${name}: a ${at} stands on the pier`);
      const g = feet(T.M.x, T.M.z);
      expect(Math.abs(T.M.y + 0.02 - g) < 0.06, `${name}: a ${at} is ${(T.M.y - g).toFixed(2)} m off the ground`);
    }
    for (const c of hi.solids) {
      const [cx, cy, cz] = c.c, [hx, hy, hz] = c.h, cs = Math.cos(c.rot), sn = Math.sin(c.rot), base = cy - hy;
      const under = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => L.groundAt(cx + (u * hx * cs + v * hz * sn) * 0.9, cz + (-u * hx * sn + v * hz * cs) * 0.9));
      expect(under.every((y) => Math.abs(y - base) < 0.4), `${name}: something at (${cx.toFixed(1)}, ${cz.toFixed(1)}) stands over an edge (the ground under its corners is ${under.map((y) => (y - base).toFixed(2)).join(', ')} m from its foot)`);
    }
    // ---- washing: the cord over the lane and everything on it out of your way
    for (const C of hi.near.cords) {
      const len = Math.hypot(C.b[0] - C.a[0], C.b[2] - C.a[2]);
      expect(len <= N.WASHING.span + 0.01, `${name}: a line of washing ${len.toFixed(1)} m long`);
      for (const W of C.cloths) {
        const x = C.a[0] + (C.b[0] - C.a[0]) * W.u, z = C.a[2] + (C.b[2] - C.a[2]) * W.u, top = C.a[1] + (C.b[1] - C.a[1]) * W.u - C.sag * 4 * W.u * (1 - W.u);
        expect(top - W.h - L.groundAt(x, z) >= N.WASHING.headroom, `${name}: washing at (${x.toFixed(1)}, ${z.toFixed(1)}) hangs ${(top - W.h - L.groundAt(x, z)).toFixed(2)} m over the ground`);
      }
    }
    // ---- no furniture in a door's way, nor anything of the level's inside it
    for (const c of hi.solids) for (const k of L.colliders) {
      const [b, t] = spanOf(k), [cb, ct] = spanOf(c);
      if (inPlan(k, c.c[0], c.c[2], -0.05) && b < ct - 0.05 && t > cb + 0.05) { errors.push(`${name}: something at (${c.c[0].toFixed(1)}, ${c.c[2].toFixed(1)}) stands inside the level's ${k.tag}`); break; }
    }
    // ---- the town is still walked from the pier to every place and back, the furniture in it
    const v = validateTown({ ...L, colliders: [...L.colliders, ...hi.solids] });
    errors.push(...v.errors.map((e) => `${e} (with the near kit's furniture)`));
    notes.push(`${name} ${cost.join(', ')} (${solid.length} things to walk round, ${hi.near.cords.length} lines of washing)`);
  }
  expect(kits === towns.length && names.length, `${kits} towns with a near kit, and ${names.length} that can be walked`);
  // ---- a layout the near kit is given straight from layoutTown (as the gallery does) builds the same
  const P = world.ports.find((I) => I.name === 'Port Haven');
  expect(N.nearTown(buildTownLevel(P, { layout: layoutTown(P) })).items.length === N.nearTown(buildTownLevel(P)).items.length, 'Port Haven: the near kit differs with the layout handed in');
  return { errors, note: `budget on foot ${N.NEAR_BUDGET.calls} draws and ${N.NEAR_BUDGET.triangles / 1000}k triangles (Low ${N.NEAR_BUDGET.low.calls} and ${N.NEAR_BUDGET.low.triangles / 1000}k): ${notes.join('; ')}; triangles left on foot out there (Rowanmouth's with its gate and house, for its people): ${spare.join(', ')}` };
}
