// Islands with shapes (Phase 11): the world is where it was before any island had
// one (tools/world-baseline.json); plain islands, ports and landmarks keep their
// heights to the point; and a shaped island stays inside its bound, never puts land
// or shoals where the sea was, has no part too thin to draw, and has water in its
// bowl that a boat can sail into, anchor in and haul its treasure from.
import { load } from './lib/source.mjs';
import { realWorld, worldBaseline } from './lib/world.mjs';

export default async function forms() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { world, islandHeight, formSdf, edgeFactor, nearShore, coastPoint, traceLoops, sheltered, SHAPED, CARVED, FORMS, WATER_FORMS, SPREAD } = await realWorld();
  const { LAND_RANGE, SECRET_ISLANDS, TUMBLEDOWN, YETI } = await load('config.js');
  const Zones = await load('sea-zones.js');
  Zones.placeSeaZones(world.islands);
  const was = worldBaseline();
  const q = (v) => Math.round(v * 1000) / 1000;
  const near = (a, b, tol = 0.002) => Math.abs(a - b) <= tol;

  // ---- the tracer, on shapes with known answers: a disc, then a ring round a lagoon
  {
    const n = 81, vals = new Float32Array(n * n), ring = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i - 40, j - 40); vals[j * n + i] = d - 30; ring[j * n + i] = Math.max(d - 30, 12 - d); }
    const disc = traceLoops(vals, n, 0, 0, 1), two = traceLoops(ring, n, 0, 0, 1);
    expect(disc.length === 1 && near(disc[0].area, Math.PI * 900, 12), `a disc of radius 30 should trace as one loop of its area: ${disc.length} loops, ${Math.round(disc[0]?.area)}`);
    const turn = (L) => { let a = 0; for (let k = 0; k < L.length; k++) { const [ax, az] = L[k], [bx, bz] = L[(k + 1) % L.length]; a += ax * bz - bx * az; } return Math.sign(a); };
    expect(two.length === 2 && turn(two[0]) === -turn(two[1]), 'a ring should trace as two loops that run opposite ways, so filling them leaves the lagoon open');
    for (const L of [...disc, ...two]) for (let k = 0; k < L.length; k++) if (Math.hypot(L[k][0] - L[(k + 1) % L.length][0], L[k][1] - L[(k + 1) % L.length][1]) > 1.5) { errors.push('a traced loop has a gap in it'); break; }
  }

  // ---- nothing moved
  expect(world.islands.length === was.islands.length && world.reefs.length === was.reefs.length, `the world has ${world.islands.length} islands and ${world.reefs.length} reefs; it had ${was.islands.length} and ${was.reefs.length}`);
  let held = 0;
  for (const B of was.islands) {
    const I = world.islands[B.id];
    if (!I) continue;
    const shaped = !!I.form && !I.form.rings;   // (Archway Isle's cove is its old self, rings and all)
    // (two islands have taken a name since: Tumbledown Key and the Yeti's, world.js. Each is where and what it was)
    const same = I.name === (B.name === TUMBLEDOWN.was ? SECRET_ISLANDS.tumbledown : B.name === YETI.was ? SECRET_ISLANDS.yeti : B.name) && near(I.x, B.x) && near(I.z, B.z) && near(I.r, B.r) && I.biome === B.biome && near(I.peak, B.peak) && near(I.exp, B.exp) && I.seed === B.seed && I.port === B.port && near(I.treasureAngle, B.treasureAngle) && I.treasure.value === B.treasure[2];
    expect(same, `${B.name} (island ${B.id}) is not where or what it was`);
    expect(shaped || (near(I.treasure.x, B.treasure[0]) && near(I.treasure.z, B.treasure[1])), `${B.name}'s treasure has moved`);
    // (Saffron Reach's fishing jetty follows its new shore; `eruption` checks where it stands)
    expect(B.dock ? I.dock && (shaped || (near(I.dock.x, B.dock[0]) && near(I.dock.z, B.dock[1]))) : !I.dock, `${B.name}'s dock has moved`);
    expect(shaped ? I.rocks.length <= B.rocks.length : I.rocks.length === B.rocks.length && I.rocks.every((R, k) => near(R.x, B.rocks[k][0]) && near(R.z, B.rocks[k][1]) && near(R.r, B.rocks[k][2])), `${B.name}'s rocks have moved`);
    // heights, to the point: every plain island, every port, every landmark (Archway's cove among them)
    if (!shaped) {
      let s = 0;
      for (let k = 0; k < 400; k++) { const a = k * 2.399963, d = I.bound * Math.sqrt((k + 0.5) / 400); s += islandHeight(I, I.x + Math.cos(a) * d, I.z + Math.sin(a) * d); }
      expect(near(s, B.heights, 1e-5), `${B.name}'s ground is not what it was (its heights sum to ${q(s)}, not ${B.heights})`);
      held++;
    }
    expect(!(I.port || (I.landmark && I.landmark !== 'arch')) || !I.form, `${B.name} is a port or a landmark, and those keep their shape`);
  }
  world.reefs.forEach((K, i) => expect(near(K.x, was.reefs[i][0]) && near(K.z, was.reefs[i][1]) && K.rocks.length === was.reefs[i][2], `reef ${i} has moved`));
  expect(world.wreck && near(world.wreck.x, was.wreck[0]) && near(world.wreck.z, was.wreck[1]) && near(world.wreck.heading, was.wreck[2]), 'the wreck has moved');
  for (const name of Object.keys(SHAPED)) expect(world.islands.some((I) => I.name === name && I.form?.kind === SHAPED[name].form), `${name} should be a ${SHAPED[name].form}`);
  const arch = world.islands.find((I) => I.landmark === 'arch');
  expect(arch?.form?.kind === 'cove' && arch.bay && arch.coasts?.length >= 1 && arch.archPos, 'Archway Isle should be a cove, with its bay, its traced coast and its arch');

  // ---- a plain island lands as it always did: within range of its radius at that angle
  for (const I of world.islands.filter((K) => !K.form).slice(0, 30)) for (let k = 0; k < 40; k++) {
    const a = k * 2.399963, d = I.r * (0.5 + ((k * 0.618) % 1)), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, shore = I.r * edgeFactor(I, a);
    if (nearShore(I, x, z, LAND_RANGE) !== (d > shore - 5 && d < shore + LAND_RANGE)) { errors.push(`${I.name}: the landing rule has changed for a plain island`); break; }
  }
  // ...and the coast at an angle is where that radius ends, facing out
  const P0 = coastPoint(world.islands[0], 1), e0 = world.islands[0].r * edgeFactor(world.islands[0], 1);
  expect(near(Math.hypot(P0.x, P0.z), e0, 0.01) && near(P0.nx, Math.cos(1)) && near(P0.nz, Math.sin(1)), "coastPoint on a plain island should be the end of its radius at that angle");

  // ---- every shaped island
  const shapedIslands = world.islands.filter((I) => I.form && !I.form.rings);
  const notes = [];
  let added = 0;
  for (const I of shapedIslands) {
    const F = I.form, N = I.name, plain = { ...I, form: null, coasts: null, bay: null };
    // traced: closed loops, the sea on the side the game expects, bands for the chart
    expect(I.coasts.length >= 1 && I.coast === I.coasts[0] && [1.12, 1, 0.72, 0.4].every((k) => I.bands[k]?.length >= 1), `${N}: its coast and the chart's four bands should all be traced`);
    let out = 0, reach = 0, beach = 0, coastN = 0;
    for (const L of I.coasts) for (let k = 0; k < L.length; k++) {
      const [x, z] = L[k], B = L[(k + 1) % L.length], tx = B[0] - x, tz = B[1] - z, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl;
      if (formSdf(I, x + nx * 2.5, z + nz * 2.5) <= 0 || formSdf(I, x - nx * 2.5, z - nz * 2.5) >= 0) out++;
      reach = Math.max(reach, Math.hypot(x - I.x, z - I.z));
      // a beach: low ground just in from the waterline
      const up = islandHeight(I, x - nx * 4, z - nz * 4);
      coastN++;
      if (up > 0.2 && up < 4.5) beach++;
    }
    expect(out <= coastN * 0.06, `${N}: ${out} points of its traced coast have the sea on the wrong side`);
    expect(reach < I.bound, `${N}: its coast reaches ${Math.round(reach)} m out, past its bound of ${Math.round(I.bound)}`);
    expect(beach >= Math.min(coastN * 0.3, 12), `${N} (${F.kind}): only ${beach} of ${coastN} points of its coast are beach to land on`);
    const gap = Math.min(...world.islands.filter((K) => K !== I).map((K) => Math.hypot(K.x - I.x, K.z - I.z) - K.bound)) - reach;
    expect(gap >= 120, `${N}: only ${Math.round(gap)} m of water to its nearest neighbour (it needs 120)`);
    // a point of the traced coast for any angle, with the sea on the side it says
    for (let k = 0; k < 24; k++) { const P = coastPoint(I, k * 0.27); if (!(Math.abs(formSdf(I, P.x, P.z)) < 3 && formSdf(I, P.x + P.nx * 3, P.z + P.nz * 3) > 0)) { errors.push(`${N}: coastPoint at angle ${(k * 0.27).toFixed(2)} is not on the coast facing the sea`); break; } }

    // a grid over the island: heights, inland distance, and what the plain island had there
    const step = 3, half = I.bound + 30, n = Math.ceil((half * 2) / step) + 1, H = new Float32Array(n * n), D = new Float32Array(n * n);
    let top = -40, shoaled = 0, landNew = 0, odd = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = I.x - half + i * step, z = I.z - half + j * step, h = islandHeight(I, x, z), old = islandHeight(plain, x, z);
      H[j * n + i] = h; D[j * n + i] = -formSdf(I, x, z);
      top = Math.max(top, h);
      if (h > 0) landNew++;
      // (where the plain island had sea: inside its coast its own lumps could dip below the waterline)
      const wasSea = formSdf(plain, x, z) > 0;
      if (wasSea && h > old + 1e-6) shoaled++;
      if (wasSea && h > 0) added++;
      if ((h > 0) !== (D[j * n + i] > 0) && Math.abs(D[j * n + i]) > 0.5) odd++;
    }
    expect(odd === 0, `${N}: its heights and its coast disagree about where the land is at ${odd} points`);
    // (so no save can be caught out: a boat afloat or a salvage site in deep water before is at least as deep now)
    // (an outline of its own can add land: world.nearestWater moves a saved boat or salvage site off it)
    expect(F.adds || shoaled === 0, `${N}: the sea is shallower than it was at ${shoaled} points, or land where it was sea`);
    const peak = F.peak ?? I.peak;   // (a carved island's hill is capped by how wide its land is)
    // (a cove's cliffs can bite the summit)
    expect(top > peak * (I.bay ? 0.7 : 0.8) && top < peak * 1.35 + 2.5, `${N}: its hill is ${top.toFixed(1)} m high; it should be about ${peak.toFixed(1)}`);
    // no part too thin for the terrain's grid: every point of land lies in a disc of land at least 16 m across
    // (T: the true distance from a point of land to the sea, on the grid)
    let thin = 0;
    const R = Math.ceil(12 / step), T = new Float32Array(n * n);
    for (let j = R; j < n - R; j++) for (let i = R; i < n - R; i++) {
      if (H[j * n + i] <= 0) continue;
      let t = 99;
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (H[(j + b) * n + i + a] <= 0) t = Math.min(t, Math.hypot(a, b) * step);
      T[j * n + i] = t;
    }
    for (let j = R; j < n - R; j++) for (let i = R; i < n - R; i++) {
      if (H[j * n + i] <= 0) continue;
      let ok = false;
      for (let b = -R; b <= R && !ok; b++) for (let a = -R; a <= R && !ok; a++) if (T[(j + b) * n + i + a] >= 8 - step / 2 && Math.hypot(a, b) * step <= 8 + step) ok = true;
      if (!ok) thin++;
    }
    // (a cove's mouth meets its shore at square corners, and a horn's end has corners rounded tighter than
    // 8 m: a few points there are let off)
    expect(thin <= (I.bay ? 6 : 1), `${N}: ${thin} points of land are in parts less than 16 m across, too thin for the terrain to draw`);

    // ---- its treasure: under water, where a boat afloat can come within reach of it from the open sea
    {
      const fl = (c) => H[c] < -1.5 && H[c + 1] < -1.5 && H[c - 1] < -1.5 && H[c + n] < -1.5 && H[c - n] < -1.5;
      const sea = new Uint8Array(n * n), go = [n + 1];
      sea[n + 1] = 1;
      while (go.length) { const c = go.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e > n && e < n * n - n && !sea[e] && fl(e)) { sea[e] = 1; go.push(e); } } }
      const T0 = I.treasure, c0 = Math.round((T0.z - I.z + half) / step) * n + Math.round((T0.x - I.x + half) / step), r9 = Math.ceil(9 / step);
      let reach9 = false;
      for (let b = -r9; b <= r9; b++) for (let a = -r9; a <= r9; a++) if (Math.hypot(a, b) * step <= 9 && sea[c0 + b * n + a]) reach9 = true;
      expect(islandHeight(I, T0.x, T0.z) < -2 && reach9 && world.heightAt(T0.x, T0.z) < -2, `${N} (${F.kind}): its treasure should lie under water where a boat can come within reach of it`);
      expect(I.rocks.every((K) => formSdf(I, K.x, K.z) > K.r), `${N} (${F.kind}): a sea stack stands on its land`);
    }
    if (!F.spots) continue;
    // ---- its own water: a boat can sail in from the open sea, lie there, haul the treasure and land
    const S = F.spots, fx = Math.cos(F.face), fz = Math.sin(F.face);
    let mouth = 0;
    if (F.kind === 'crescent') {
      const [h0, h1] = S.horns;
      mouth = Math.hypot(h0.x - h1.x, h0.z - h1.z);
      expect(mouth >= 36, `${N}: the mouth between its horns is ${Math.round(mouth)} m wide (a boat needs 36)`);
      expect(S.horns.every((P) => (P.x - S.shore.x) * fx + (P.z - S.shore.z) * fz > I.r * 0.12), `${N}: its horns should open the way it faces, with the bowl's shore behind them`);
    }
    expect(sheltered(I, S.bowl.x, S.bowl.z) && islandHeight(I, S.bowl.x, S.bowl.z) < -5 && !sheltered(I, I.x - fx * I.bound, I.z - fz * I.bound), `${N}: the middle of its water should be sheltered and 5 m deep, and the sea behind it open`);
    // water a boat can sail: 5 m deep here and 18 m to every side (a pass 36 wide), joined to the open sea
    const deep = (i, j) => H[j * n + i] < -5;
    const wide = new Uint8Array(n * n), r18 = Math.round(18 / step);
    for (let j = r18; j < n - r18; j++) for (let i = r18; i < n - r18; i++) {
      let ok = deep(i, j);
      for (let k = 0; k < 8 && ok; k++) ok = deep(i + Math.round(Math.cos(k * Math.PI / 4) * r18), j + Math.round(Math.sin(k * Math.PI / 4) * r18));
      wide[j * n + i] = ok ? 1 : 0;
    }
    const seen = new Uint8Array(n * n), todo = [r18 * n + r18];
    seen[todo[0]] = 1;
    while (todo.length) { const c = todo.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e >= 0 && e < n * n && wide[e] && !seen[e]) { seen[e] = 1; todo.push(e); } } }
    const cell = (x, z) => Math.round((z - I.z + half) / step) * n + Math.round((x - I.x + half) / step);
    // ...and from there, anywhere she floats: 1.5 m of water here and a hull's half-length all round
    const afloat = Uint8Array.from(seen), more = [];
    for (let c = 0; c < n * n; c++) if (seen[c]) more.push(c);
    const floats = (c) => H[c] < -1.5 && H[c + 1] < -1.5 && H[c - 1] < -1.5 && H[c + n] < -1.5 && H[c - n] < -1.5;
    while (more.length) { const c = more.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e > n && e < n * n - n && !afloat[e] && floats(e)) { afloat[e] = 1; more.push(e); } } }
    const sailable = (x, z, within) => { const c = cell(x, z), r = Math.ceil(within / step); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) * step <= within && afloat[c + b * n + a]) return true; return false; };
    expect(wide[r18 * n + r18] === 1 && seen[cell(S.bowl.x, S.bowl.z)] === 1, `${N}: a boat can't sail from the open sea into the middle of its water (a pass 36 m wide and 5 deep)`);
    const Tr = I.treasure;
    expect(sheltered(I, Tr.x, Tr.z) && islandHeight(I, Tr.x, Tr.z) < -2 && sailable(Tr.x, Tr.z, 9), `${N}: its treasure should lie in its own water, under it, where a boat can come within reach to haul it`);
    // plain sea all round: water to shelter in shouldn't wear the hull
    let rough = 0;
    for (let k = 0; k < 16; k++) rough = Math.max(rough, Zones.seaAt(I.x + Math.cos(k * Math.PI / 8) * I.r * 1.2, I.z + Math.sin(k * Math.PI / 8) * I.r * 1.2).rough || 0);
    expect(rough < 0.05, `${N}: it lies in rough water (${rough.toFixed(2)}), which would wear the hull of a boat sheltering in it`);
    // no rock of its own in that water or across the way in
    expect(I.rocks.every((K) => !sheltered(I, K.x, K.z, K.r + 6)), `${N}: a sea stack stands in its sheltered water or its pass`);
    // somewhere in there to anchor and go ashore from
    let anchorage = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = I.x - half + i * step, z = I.z - half + j * step;
      if (afloat[j * n + i] && formSdf(plain, x, z) < -10 && sheltered(I, x, z) && nearShore(I, x, z, LAND_RANGE)) anchorage++;
    }
    expect(anchorage > 40, `${N}: nowhere in its own water is both deep enough to lie in and within ${LAND_RANGE} m of the shore`);
    const bowlDeep = -islandHeight(I, S.bowl.x, S.bowl.z);
    expect(bowlDeep <= CARVED.floor + 0.01, `${N}: its water should be a shallow shelf, no more than ${CARVED.floor} m deep (it is ${bowlDeep.toFixed(1)})`);
  }
  // ---- the spread: every form at least twice, neighbours differ, the mix near its aims
  const count = {}, all = world.islands.length;
  for (const I of world.islands) count[I.form?.kind || 'round'] = (count[I.form?.kind || 'round'] || 0) + 1;
  for (const kind of Object.keys(FORMS)) expect((count[kind] || 0) >= 2, `only ${count[kind] || 0} of the islands ${count[kind] === 1 ? 'is' : 'are'} a ${kind}`);
  for (const A of world.islands) for (const B of world.islands) {
    if (A.id < B.id && A.form && B.form && A.form.kind === B.form.kind && Math.hypot(A.x - B.x, A.z - B.z) < SPREAD.apart) errors.push(`${A.name} and ${B.name} are both a ${A.form.kind}, ${Math.round(Math.hypot(A.x - B.x, A.z - B.z))} m apart (they should differ within ${SPREAD.apart})`);
  }
  const wet = WATER_FORMS.reduce((t, k) => t + (count[k] || 0), 0);
  expect(count.round / all > 0.18 && count.round / all < 0.34, `${count.round} of ${all} islands are round: it should be about a quarter`);
  expect(wet / all > 0.11 && wet / all < 0.22, `${wet} of ${all} islands have water to sail into: it should be about one in six`);
  for (const I of world.islands) {
    if (!I.form || I.form.rings) continue;
    expect(!I.crater, `${I.name} has a crater, and those stay round`);
    expect(I.r >= SPREAD.small || SPREAD.smallForms.includes(I.form.kind), `${I.name} is ${Math.round(I.r)} m across and a ${I.form.kind}, which doesn't read that small`);
    expect(!WATER_FORMS.includes(I.form.kind) || I.r >= SPREAD.water, `${I.name} is a ${I.form.kind} but too small for a pass and the water inside it`);
  }
  // Saffron Reach, where Saltmarsh's town will go: a long island lying across the way to Saltmarsh Harbor
  const reach = world.islands.find((I) => I.name === 'Saffron Reach'), salt = world.islands.find((I) => I.name === 'Saltmarsh Harbor');
  expect(reach?.form?.kind === 'long' && Math.abs(Math.cos(reach.form.face - Math.atan2(salt.z - reach.z, salt.x - reach.x))) < 0.1, 'Saffron Reach should be a long island with a long shore facing Saltmarsh Harbor');
  expect(shapedIslands.length >= 1, 'no island has a shape');
  // ---- a save from before: a boat or a salvage site on a shaped island's new land is moved to the nearest water
  {
    let worst = 0, tried = 0;
    for (const I of shapedIslands.filter((K) => K.form.adds).slice(0, 12)) for (let k = 0; k < 40; k++) {
      const a = k * 2.399963, d = I.bound * Math.sqrt((k + 0.5) / 40), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
      for (const depth of [-4, -9]) {
        const P = world.nearestWater(x, z, depth);
        tried++;
        if (!(world.heightAt(P.x, P.z) < depth) || world.rockHit(P.x, P.z, 10)) { errors.push(`nearestWater leaves a point by ${I.name} in water less than ${-depth} m deep`); break; }
        if (!P.moved && (P.x !== x || P.z !== z)) errors.push('nearestWater moved a point that was already in deep water');
        worst = Math.max(worst, Math.hypot(P.x - x, P.z - z));
      }
    }
    expect(tried > 0 && worst < 400, `nearestWater moved a point ${Math.round(worst)} m: the nearest deep water should never be that far`);
  }
  return { errors, note: `${held} plain islands, ports and landmarks hold their heights to the point; ${was.islands.length} islands, ${was.reefs.length} reefs and the wreck unmoved; ${Object.entries(count).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${v} ${k}`).join(', ')}; ${wet} with water to sail into; new land at ${added} points` };
}
