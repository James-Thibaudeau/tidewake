// Port towns (Phase 14): every port has a style and a feature of its own, and each
// town that is built stands on ground that can take it, keeps to its side of the
// island, leaves the slipway free, shows its feature from the way in, lights up at
// dusk and stays inside its budget, counted triangle by triangle.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function towns() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world, islandHeight } = await realWorld();
  const S = await load('town-styles.js'), L = await load('town-layout.js'), M = await load('town-shapes.js'), { AGROUND } = await load('config.js');
  const Made = await load('town-made.js'), { SURFACES, SHINE, surfaceAt } = await load('render/surfaces.js');
  const deg = (a) => Math.round((a * 180) / Math.PI);
  // ---- the table of ports: all nine, a style by latitude, a feature each and no two alike
  for (const P of world.ports) {
    const E = S.PORTS[P.name];
    if (!E) { errors.push(`${P.name} is not in town-styles.js's PORTS`); continue; }
    expect(E.style === S.styleFor(P.z), `${P.name} lies at z ${Math.round(P.z)}: its style should be ${S.styleFor(P.z)}, not ${E.style}`);
    expect(!!S.FEATURE_SITES[E.feature], `${P.name}'s feature "${E.feature}" has no site in FEATURE_SITES`);
  }
  // (and the far sea's three, in the eastern kit: the far harbour, Phase 24.6b, and its two fishing villages, 24.7, laid out below)
  const { World } = await realWorld(), { FAR } = await load('config.js'), { FAR_TEXT } = await load('far-text.js'), farPorts = new World(FAR.seed, 'far').ports;
  for (const [k, E] of Object.entries(S.PORTS)) expect((E.sea === 'far' ? farPorts : world.ports).some((P) => P.name === k), `PORTS has "${k}", which is not a port in the ${E.sea || 'home'} sea`);
  for (const P of farPorts) expect(S.PORTS[P.name]?.sea === 'far' && S.PORTS[P.name].style === 'eastern' && !!S.FEATURE_SITES[S.PORTS[P.name].feature] && P.name === (P.village ? FAR_TEXT.villages[P.village] : FAR_TEXT.harbor).name, `the far port ${P.name} has no entry of its own in PORTS, or it isn't in the eastern kit`);
  const names = (sea) => S.portsOf(sea).slice().sort().join();
  expect(names() === world.ports.map((P) => P.name).sort().join() && names('far') === farPorts.map((P) => P.name).sort().join(), 'portsOf (town-styles.js) should give each sea its own ports');
  const feats = Object.values(S.PORTS).map((E) => E.feature);
  expect(new Set(feats).size === feats.length, 'two ports share a feature');
  // ---- the chart (14.4): every port's feature has its picture, and the camp after the eruption has one too
  const { PORT_PICTURES, portPictureKey } = await load('ui/port-pictures.js');
  for (const [k, E] of Object.entries(S.PORTS)) expect(typeof PORT_PICTURES[E.feature] === 'function', `${k}'s ${E.feature} has no picture for the chart (ui/port-pictures.js)`);
  for (const P of [...world.ports, ...farPorts]) expect(portPictureKey(P) === S.PORTS[P.name]?.feature, `${P.name} should show its ${S.PORTS[P.name]?.feature} on the chart`);
  expect(portPictureKey({ port: true, camp: true, name: 'New Saltmarsh' }) === 'camp' && !portPictureKey({ port: false, name: 'Old Saltmarsh' }), 'after the eruption the camp should show its tents on the chart, and Old Saltmarsh no port picture');
  // ---- the kits: houses the size the plan asks for, and every colour a part names is in every palette
  for (const [style, K] of Object.entries(S.KITS)) {
    const sets = [K.templates, ...Object.values(K.templatesFor || {})];   // (a palette may have buildings of its own: the eastern kit's)
    for (const templates of sets) for (const [k, per] of [['cottage', 1], ['house', 1], ['tall', 1], ['row', 3]]) {
      const [w, , h] = templates[k].size;
      expect(w / per >= 4 && w / per <= 6 && h >= 3 && h <= 8, `${style}: a ${k} should be 4-6 m wide and 3-8 m tall, not ${(w / per).toFixed(1)} by ${h}`);
    }
    for (const templates of sets) for (const k of ['cottage', 'house', 'tall', 'row', 'warehouse', 'tavern', 'church']) expect(!!templates[k], `${style}: the kit has no ${k}`);
    const slots = new Set(['shutter', 'plinth', 'quay', 'quayWall', 'street', 'cobble', 'glass']);
    for (const tpl of sets.flatMap((t) => Object.values(t))) for (const p of [...tpl.parts, ...(tpl.timber || []), ...(tpl.block || [])]) { slots.add(p[1]); if (p[0] === 'gable' && p[9]) slots.add(p[9]); }
    for (const parts of Object.values(K.things)) for (const p of parts) slots.add(p[1]);
    slots.delete('fire');   // (a fire basket's flame is drawn lit, in its own colour)
    for (const [name, pal] of Object.entries(K.palettes)) for (const s of slots) if (s[0] !== '#' && !pal[s] && !pal[s.replace(/\d$/, '')]) errors.push(`${style}: the ${name} palette has no "${s}"`);
  }
  // ---- what a town is made of (25.6c, town-made.js): every colour a part can be drawn in is something, whatever glows is plain, and a wall or a
  // roof, flat and big, is dull (with a shine the whole of one flashes at once), a roof with no puddles on it
  const BIG = ['wall', 'white', 'roof', 'thatch', 'spire', 'timber', 'hall', 'store', 'gable', 'eave', 'tower'], LIT = ['glass', 'fire', 'paper'];
  let said = 0;
  for (const port of Object.keys(S.PORTS)) {
    const spec = S.townSpec(port), K = spec?.kit;
    if (!K) continue;
    const of = Made.makings(spec), parts = [...Object.values(K.templates).flatMap((t) => [...t.parts, ...(t.timber || []), ...(t.block || [])]), ...[K.things, K.blocks || {}].flatMap((t) => Object.values(t).flat())];
    for (const p of parts) for (const slot of p[0] === 'gable' && p[9] ? [p[1], p[9]] : [p[1]]) {
      const base = slot.replace(/\d$/, '');
      for (const hex of slot[0] === '#' ? [slot] : [spec.colors[slot] || spec.colors[base] || slot].flat()) {
        const m = of(slot, hex, p[0]), Q = m && SURFACES[m.name];
        said++;
        if (m === undefined) errors.push(`${port}: nobody has said what "${slot}" (${hex}, a ${p[0]}) is made of (town-made.js)`);
        else if (LIT.includes(slot)) expect(m === null, `${port}: "${slot}" glows, so it should be plain, not ${m?.name}`);
        else if (Q && BIG.includes(base)) expect(Q.rough >= SHINE.none && !Q.mirror && (!['roof', 'thatch', 'spire', 'eave'].includes(base) || !Q.wet), `${port}: "${slot}" is ${m.name}, which shines or holds the rain: too big and flat for it`);
      }
    }
    for (const tag of M.GROUND_TAGS) expect(!!Made.groundMade(spec, tag) && surfaceAt(Made.underfoot(tag)).name !== 'plain', `${port}: nobody has said what its ${tag} is made of (town-made.js)`);
  }
  expect(said > 1000, `only ${said} colours looked at for what they are made of`);
  // a gable's ends run right up to the underside of its roof: any narrower and there is a gap at the eaves with the inside of the house in it
  for (const ridge of ['x', 'z']) {
    const B = M.batch(), end = [1, 0, 0], u = ridge === 'x' ? 0 : 2;
    M.emit(B, { x: 0, y: 0, z: 0, yaw: 0 }, [['gable', 'roof', 6, 2, 6, 0, 0, 0, ridge, 'wall', 0.4]], (slot) => (slot === 'wall' ? end : [0, 0, 0]));
    const { position: P, color } = B.done(), at = [];
    for (let i = 0; i < P.length; i += 3) if (color[i] === 1) at.push([P[i + u], P[i + 1], P[i + 2 - u]]);
    expect(at.length === 6 && at.every(([out, y, v]) => Math.abs(Math.abs(out) - 2.6) < 1e-5 && Math.abs(Math.abs(v) - 3 * (1 - y / 2)) < 1e-5), `town-shapes.js emit: the ends of a gable along ${ridge} should meet the underside of its roof all the way down, its lip in from the edge`);
  }
  // chimneys: no side of one on the same plane as a wall or a gable it lies against (they flicker through each other as you walk by), and none hanging out past the walls
  for (const [style, K] of Object.entries(S.KITS)) for (const [k, tpl] of [K.templates, ...Object.values(K.templatesFor || {})].flatMap((t) => Object.entries(t))) {
    const solid = tpl.parts.filter((p) => p[0] === 'box' && p[1] !== 'chimney'), gables = tpl.parts.filter((p) => p[0] === 'gable');
    for (const [, , w, h, d, x, y, z] of tpl.parts.filter((p) => p[0] === 'box' && p[1] === 'chimney')) {
      const over = (a, la, b, lb) => Math.min(a + la, b + lb) - Math.max(a - la, b - lb) > 0.01, level = (y0, h0) => over(y + h / 2, h / 2, y0 + h0 / 2, h0 / 2);
      // (each upright face a chimney could lie on: the way it looks, how far out, and whether it is there at all)
      const faces = [
        ...solid.flatMap(([, , W, H, D, X, Y, Z]) => [-1, 1].flatMap((e) => [[0, e, X + (e * W) / 2, over(z, d / 2, Z, D / 2) && level(Y, H)], [1, e, Z + (e * D) / 2, over(x, w / 2, X, W / 2) && level(Y, H)]])),
        ...gables.flatMap(([, , W, H, D, X, Y, Z, ridge, , lip = 0.3]) => [-1, 1].map((e) => (ridge === 'x' ? [0, e, X + e * (W / 2 - lip), over(z, d / 2, Z, D / 2) && level(Y, H)] : [1, e, Z + e * (D / 2 - lip), over(x, w / 2, X, W / 2) && level(Y, H)]))),
      ];
      expect(!faces.some(([axis, e, at, there]) => there && Math.abs((axis ? z + (e * d) / 2 : x + (e * w) / 2) - at) < 0.05), `${style}: a chimney of the ${k} (at ${x}, ${z}) has a side on the wall's own plane: the two flicker through each other`);
      const held = [-1, 1].every((i) => [-1, 1].every((j) => solid.some(([, , W, , D, X, , Z]) => Math.abs(x + (i * w) / 2 - X) <= W / 2 + 1e-6 && Math.abs(z + (j * d) / 2 - Z) <= D / 2 + 1e-6)));
      expect(held, `${style}: a chimney of the ${k} (at ${x}, ${z}) hangs out past the walls`);
    }
  }
  // a box's last entry is the faces it leaves out (letters) or, on a paper lantern, that it is round (true): neither is read as the other, lit or drawn as a plain box
  for (const [last, faces] of [[undefined, 12], ['u', 10], [true, 12]]) {
    const B = M.batch(), hung = [], part = ['box', 'paper', 1, 1, 1, 0, 1, 0, last], at = { x: 0, y: 0, z: 0, yaw: 0 };
    M.emit(B, at, [part], () => [1, 1, 1]); M.emit(B, at, [part], () => [1, 1, 1], hung);
    expect(B.done().position.length / 9 === faces && hung[0]?.round === (last === true), `town-shapes.js emit: a box that ends in ${JSON.stringify(last)} should be ${faces} triangles, and round only when it says true`);
  }
  // ---- the eastern kit (Phase 24.6a): its three looks, a small town of each. Vermilion is the far harbour's (24.6b), at every
  // state of the house on its hill; snow and red tile are the two villages' (24.7), each with its feature on the shore
  const trials = [];
  {
    const { drawnHeight } = await load('island-forms.js');
    const looks = Object.keys(S.KITS.eastern.palettes);
    expect(['vermilion', 'snow', 'redTile'].every((k) => looks.includes(k) && farPorts.filter((P) => S.PORTS[P.name].palette === k).length === 1) && Object.keys(S.KITS.eastern.templatesFor).every((k) => looks.includes(k)), `the eastern kit should have its three palettes, each one port's: ${looks.join(', ')}`);
    for (const { name, spec, I: at, house } of farPorts.flatMap((P) => (S.PORTS[P.name].hill ? [0, 1, 2, 3] : [null]).map((house) => ({ name: P.name, spec: S.townSpec(P.name), I: { ...P, house: house ?? undefined }, house })))) {
      const I = at, g = drawnHeight(I), H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = spec.kit.templates[spec.feature];
      const T = L.layoutTown(at, spec), n = house != null ? `${name}, ${house} shares of its house paid` : name, hill = (k) => /^hill\d$/.test(k);
      for (const [k, tpl] of Object.entries(spec.kit.templates)) {
        expect((tpl.panes.length || (hill(k) && k < 'hill2') || k === 'hotSprings') && tpl.panes.every((p) => p[6] === 'paper'), `${name}: the ${k}'s windows should all be paper screens`);
        // no writing: nothing on the walls to write on
        expect(![...tpl.parts, ...(tpl.block || [])].some((p) => p[1] === 'sign' || p[1] === 'clock'), `${name}: the ${k} has a sign or a clock face: there is no writing in the eastern towns`);
        // every slope the right way up (a face wound the wrong way isn't drawn at all)
        for (const p of [...tpl.parts, ...(tpl.block || [])]) if (p[0] === 'face' && ['roof', 'rib', 'ridge', 'snow', 'spring', 'springFall'].includes(p[1])) {
          const [, , a, b, d] = p, ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
          if (p.flat(2).some((v) => typeof v === 'number' && !Number.isFinite(v)) || ny < -1e-6) { errors.push(`${name}: a slope of the ${k}'s roof faces down`); break; }
        }
        const top = Math.max(...tpl.parts.flatMap((p) => (p[0] === 'face' ? p.slice(2).map((v) => v[1]) : p[0] === 'quad' ? [] : [p[0] === 'ball' ? p[6] + p[3] : p[6] + p[3]])));
        expect(Math.abs(top - tpl.size[2]) < 0.6, `${name}: the ${k} is ${top.toFixed(1)} m tall, not the ${tpl.size[2]} m its size says`);
      }
      const count = (list) => list.reduce((c, K) => ({ ...c, [K.kind]: (c[K.kind] || 0) + 1 }), {}), lots = count(T.lots), things = count(T.things);
      expect(JSON.stringify(T.lots) === JSON.stringify(L.layoutTown(at, spec).lots), `${n}: laid out twice, it comes out differently`);
      expect(T.lots.length >= 18 && T.lots.length <= 35 && !!T.feature === !!F && !!T.church && !!T.light, `${n} should be small, 18-35 buildings, with its hall, its light and its feature: it has ${T.lots.length}`);
      for (const k of Object.keys(spec.kit.templates)) expect(hill(k) ? (lots[k] || 0) === (k === `hill${house}` ? 1 : 0) : lots[k] > 0 || (k === 'lighthouse' && F?.light) || (k === 'row' && lots.tall > 2), `${n} has ${lots[k] || 'no'} ${k}`);
      for (const [k, least] of [['stoneLantern', 6], ['pathLamp', 2], ['pineWall', 2], ['skiff', 1], ['netRack', 2], ['fishRack', 1], ['barrel', 3], ['cross', 1]]) expect((things[k] || 0) >= least, `${n}: ${things[k] || 0} of its ${k} (${least} at least)`);
      T.lots.forEach((K, i) => {
        const where = `${n}: the ${K.kind} at ${K.x.toFixed(0)}, ${K.z.toFixed(0)}`, lo = Math.min(...[-1, 0, 1].flatMap((fx) => [-1, 0, 1].map((fz) => H(...L.lotPoint(K, fx * K.hw, fz * K.hd)))));
        expect(lo >= L.lowestGround(K.footing) && (K.footing !== 'ground' || K.floor - lo <= L.LOT.maxStep + 1e-6), `${where} is on ground that doesn't take it`);
        expect(!L.lotsOverlap(K, T.pier, 0.3) && T.lots.slice(0, i).every((O) => !L.lotsOverlap(K, O, 0.2)), `${where} stands on the pier or another building`);
      });
      // (one with a height of its own stands on the house's terrace)
      for (const Th of T.things) if (['skiff', 'netRack', 'fishRack', 'pineWall', 'stoneLantern'].includes(Th.kind) && Th.y == null && (H(Th.x, Th.z) < 0.4 || T.lots.some((K) => { const dx = Th.x - K.x, dz = Th.z - K.z, c = Math.cos(K.yaw), s = Math.sin(K.yaw); return Math.abs(dx * c - dz * s) < K.hw && Math.abs(dx * s + dz * c) < K.hd; }))) errors.push(`${n}: a ${Th.kind} stands in the water or in a building`);
      const hi = M.meshTown(T, { ground: g }), lo = M.meshTown(T, { ground: g, low: true });
      for (const [q, mesh, B] of [['High', hi, S.TOWN_BUDGET], ['Low', lo, S.TOWN_BUDGET.low]]) {
        const C = M.townCost(mesh);
        expect(C.near.calls <= B.calls && C.near.triangles <= B.triangles && C.far.calls <= S.TOWN_BUDGET.far.calls && C.far.triangles <= S.TOWN_BUDGET.far.triangles, `${n} on ${q}: ${C.near.calls} draws and ${Math.round(C.near.triangles)} triangles up close, ${C.far.calls} and ${Math.round(C.far.triangles)} from far off: over the budget`);
        for (const k of ['ground', 'buildings', 'blocks', 'small', 'panes']) if (!(mesh[k].triangles > 0) || mesh[k].position.some((v) => !Number.isFinite(v))) errors.push(`${n} on ${q}: the ${k} batch is empty or broken`);
      }
      const Y = hi.tally;
      expect(Math.abs(Y.lit / Y.windows - S.TOWN_NIGHT.lit) < 0.12 && Y.paper >= 20 && hi.lamps.length >= 30, `${n} at night: ${Y.lit} of ${Y.windows} screens lit, ${Y.paper} paper lanterns, ${hi.lamps.length} lamps`);
      // a screen glows through the whole sheet: warmest in the middle, dimmer at its edges, never dark there
      const W = hi.panes.warm, L0 = hi.panes.lit, sum = (i) => W[i] + W[i + 1] + W[i + 2];
      // (the first lit one: a lantern's sides are lit the same all over)
      let sheet = 0;
      while (sheet < W.length && !(L0[(sheet / 3) * 2] < 1 && sum(sheet) !== sum(sheet + 3))) sheet += 9;
      expect(sum(sheet) > sum(sheet + 3) && sum(sheet + 3) > 0.25 * sum(sheet), `${n}: its paper screens should glow from the middle out`);
      trials.push(`${name} ${T.lots.length} buildings, ${Math.round(M.townCost(hi).near.triangles)} triangles (${Math.round(M.townCost(lo).near.triangles)} on Low)`);
      // ---- a village's feature (24.7): seen from the way in, on the shore past the quay's end; steam off every pool; the pagoda its light
      if (F) {
        const D = I.dock, K = T.feature, dir = [Math.cos(D.angle), Math.sin(D.angle)], eye = [dir[0] * (D.coastR + 400), 4, dir[1] * (D.coastR + 400)], top = [K.x, K.top - 1, K.z];
        let hid = null;
        for (let i = 0; i <= 400 && !hid; i++) {
          const [x, y, z] = [0, 1, 2].map((j) => eye[j] + (top[j] - eye[j]) * (i / 400));
          if (H(x, z) > y) hid = 'the hill';
          for (const O of T.lots) { const dx = x - O.x, dz = z - O.z, c = Math.cos(O.yaw), s = Math.sin(O.yaw); if (O !== K && Math.abs(dx * c - dz * s) < O.hw && Math.abs(dx * s + dz * c) < O.hd && y < O.floor + O.h) hid = `a ${O.kind}`; }
        }
        expect(!hid, `${n}'s ${spec.feature} can't be seen from the way in: ${hid} is in the way`);
        expect(Math.max(...F.size) >= 15 && Math.max(...F.size) <= 30 && (K.s > spec.quay[1] || K.s < spec.quay[0]), `${n}'s ${spec.feature} should be 15-30 m tall or wide, on the shore past the quay's end`);
        const away = Math.max(...[...T.lots, ...T.things, ...T.paving.flatMap((P) => P.pts)].map((p) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.z, p.x) - D.angle), Math.cos(Math.atan2(p.z, p.x) - D.angle)))));
        expect(away <= S.TOWN_ARC, `${n} reaches ${deg(away)}° round from its dock (${deg(S.TOWN_ARC)}° at most)`);
        const tx = I.treasure.x - I.x, tz = I.treasure.z - I.z;
        expect(T.lots.every((O) => Math.hypot(O.x - tx, O.z - tz) > Math.max(O.hw, O.hd) + 40) && T.exclusions.every(([x, z, r]) => Math.hypot(x - tx, z - tz) > r + 10), `${n} is built over its treasure`);
        expect(T.berths.length >= 2 && T.berths.every((B) => H(B.x, B.z) < -0.6), `${n} should have boats along its quay, afloat`);
        // (docked, the camera isn't in a building)
        for (const turn of [-0.6, 0, 0.6]) { const [bx, bz] = [D.x - I.x, D.z - I.z], a = T.ahead + turn; expect(L.armClear(T, bx, 4, bz, bx + Math.sin(a) * 22, 10, bz + Math.cos(a) * 22) === 1, `${n}: a building stands in the docked camera's way`); }
        if (F.light) {
          expect(T.lots.every((O) => O === K || O.floor + O.h < K.top - 3) && Math.abs(T.light.y - (K.floor + F.light.y)) < 1e-6 && !T.lots.some((O) => O.role === 'lighthouse'), `${n}'s ${spec.feature} should stand over every roof, its lamp the only lighthouse`);
          const storeys = F.parts.filter((p) => p[0] === 'box' && p[1] === 'hall').length, hung = F.parts.filter((p) => p[0] === 'box' && p[1] === 'paper2' && p[8] === true).length;
          expect(storeys === 5 && hung === 5, `${n}'s pagoda should have five storeys and a lantern under each roof, not ${storeys} and ${hung}`);
        }
        if (spec.feature === 'hotSprings') expect(hi.steam.length === F.steam.length + (things.hotPool || 0) * spec.kit.steam.hotPool.length && lo.steam.length === hi.steam.length && things.hotPool > 0 && hi.steam.every((p) => p.length === 4 && p.every(Number.isFinite)), `${n}: steam should rise from every pool, at the springs and along the beach`);
      }
      // the lamp in the house's window: once all of it is paid for, every night, whatever the hour
      expect(Y.always === (house === 3 ? 1 : 0), `${n}: ${Y.always} windows lit every night (the house on the hill's, once the third share is paid, and no other)`);
    }
  }
  // ---- each town that is built
  const built = [], lampsBy = {};
  const inside = (R, x, z, grow = 0) => { const dx = x - R.x, dz = z - R.z, c = Math.cos(R.yaw), s = Math.sin(R.yaw); return Math.abs(dx * c - dz * s) < R.hw + grow && Math.abs(dx * s + dz * c) < R.hd + grow; };
  for (const I of world.ports) {
    const spec = S.townSpec(I.name);
    if (!spec) { expect(L.layoutTown(I) === null, `${I.name} has no town yet, but a layout`); continue; }
    const T = L.layoutTown(I), H = (x, z) => islandHeight(I, I.x + x, I.z + z), D = I.dock, n = I.name;
    const again = L.layoutTown(I);
    expect(JSON.stringify(T.lots) === JSON.stringify(again.lots) && JSON.stringify(T.things) === JSON.stringify(again.things), `${n}: laid out twice, the town comes out differently`);
    // what a town has
    const homes = T.lots.filter((K) => K !== T.feature && K !== T.church && K.role !== 'mill');
    for (const kind of ['quay', 'main', 'square']) expect(T.paving.some((P) => P.kind === kind), `${n} has no ${kind === 'main' ? 'main street' : kind}`);
    expect(!!T.church && !!T.lighthouse && !!T.feature, `${n} should have a church, a lighthouse and its feature`);
    expect(homes.length >= 30 && T.lots.length >= 35 && T.lots.length <= 60, `${n} should have 35-60 buildings: it has ${T.lots.length}`);
    expect(T.lots.some((K) => K.kind === 'tavern') && T.lots.filter((K) => K.kind === 'warehouse').length >= 2, `${n}'s quay should have its tavern and its net lofts`);
    const quay = T.paving.find((P) => P.kind === 'quay');
    if (quay) { const len = (quay.pts.length - 1) * 2.2, min = spec.stilts ? 25 : 55; expect(len > min && len < 95, `${n}'s quay should be ${spec.stilts ? '30' : '60'}-90 m long (shorter where houses on piles line the beach): it is about ${Math.round(len)} m`); }
    const FT = spec.kit.templates[spec.feature], size = Math.max(...FT.size), site = S.FEATURE_SITES[spec.feature];
    expect(size >= 15 && size <= 30, `${n}'s feature should be 15-30 m tall or wide: it is ${size} m`);
    const feat = (K) => K === T.feature || K.role === 'mill';   // (a line of mills is one feature)
    // every lot: on dry ground its plinth can take, clear of the pier, the lighthouse, held ground and every other lot, and on the dock's side
    T.lots.forEach((K, i) => {
      // (closer points for what stands at the water's edge or on piles, where the sea bed falls away under it)
      const grid = K.footing === 'ground' ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1], pts = [], tpl = spec.kit.templates[K.kind];
      for (const fx of grid) for (const fz of grid) pts.push(L.lotPoint(K, fx * K.hw, fz * K.hd));
      const g = pts.map(([x, z]) => H(x, z)), lo = Math.min(...g), where = `${n}: the ${K.kind} at ${K.x.toFixed(0)}, ${K.z.toFixed(0)}`;
      // on dry ground; or, where it stands at the water's edge or on piles, no further down than that allows, and
      // never over water a boat could sail into it from
      expect(L.lowestGround(K.footing) >= AGROUND, `${where}: its footing lets it stand over water a boat can sail into`);
      expect(lo >= L.lowestGround(K.footing), `${where} stands on ground ${lo.toFixed(1)} m high: ${K.footing === 'stilts' ? 'water too deep for its piles' : 'in the water'}`);
      if (K.footing === 'ground') expect(K.floor - lo <= (tpl.plinth || L.LOT.maxStep) + 1e-6, `${where} is on ground too steep for its plinth (${(K.floor - lo).toFixed(1)} m of fall)`);
      // (one that levels its floor: no ground within that far of its middle above it; and a terrace, not a cliff)
      if (tpl.level) for (let a = 0; a < 16; a++) for (const r of [0, 0.5, 1]) expect(H(...L.lotPoint(K, Math.cos(a / 2.55) * r * tpl.level, Math.sin(a / 2.55) * r * tpl.level)) <= K.floor + 0.3, `${where}: the hill stands through its level floor`);
      expect(!tpl.plinth || tpl.plinth <= 7, `${where}: a plinth of ${tpl.plinth} m is a cliff, not a terrace`);
      if (K.footing === 'stilts') expect(K.floor >= L.STILTS.deck && K.floor <= L.STILTS.deck + L.LOT.sink && K.steps === 0, `${where} is on piles: its floor should be the deck's (${L.STILTS.deck} m), not ${K.floor.toFixed(1)} m`);
      if (K.footing === 'shore') expect(K.floor >= L.QUAY.top && K.steps === 0, `${where} stands at the water's edge below the quay's top`);
      expect(Math.max(...g) - K.floor <= (tpl.sink || L.LOT.sink) + 1e-6, `${where} is buried ${(Math.max(...g) - K.floor).toFixed(1)} m deep in the hill at its back`);
      expect(site === 'pierFoot' && K === T.feature ? true : !L.lotsOverlap(K, T.pier, 0.3), `${where} is on the pier`);
      const isLight = K.role === 'lighthouse' || (K === T.feature && FT.light);
      expect(isLight || !T.lighthouse || Math.hypot(K.x - T.lighthouse.x, K.z - T.lighthouse.z) > Math.max(K.hw, K.hd) + 3, `${where} is in the lighthouse`);
      for (const R of T.reserved) expect(!L.lotsOverlap(K, R, 0.5), `${where} is on the ${R.name}`);
      for (let j = 0; j < i; j++) if (L.lotsOverlap(K, T.lots[j], 0.2)) errors.push(`${where} overlaps the ${T.lots[j].kind} at ${T.lots[j].x.toFixed(0)}, ${T.lots[j].z.toFixed(0)}`);
      for (const [x, z] of pts) if (Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - D.angle), Math.cos(Math.atan2(z, x) - D.angle))) > S.TOWN_ARC) { errors.push(`${where} is more than ${deg(S.TOWN_ARC)}° round from the dock`); break; }
      // rows face the sea: a door looks out from the island, not into the hill
      if (K.row >= 0) expect((Math.sin(K.yaw) * K.x + Math.cos(K.yaw) * K.z) / Math.hypot(K.x, K.z) > 0.6, `${where} has its back to the sea`);
      expect(T.exclusions.some(([x, z, r]) => Math.hypot(x - K.x, z - K.z) < r - Math.max(K.hw, K.hd)), `${where} has trees growing through it (no exclusion covers it)`);
    });
    // nothing paved or standing strays past the arc either, and the treasure is clear of it all
    const round = (x, z) => Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - D.angle), Math.cos(Math.atan2(z, x) - D.angle)));
    const all = [...T.things, ...T.berths, ...T.paving.flatMap((P) => P.pts)];
    const widest = Math.max(...all.map((p) => round(p.x, p.z)));
    expect(widest <= S.TOWN_ARC, `${n} reaches ${deg(widest)}° round from its dock (${deg(S.TOWN_ARC)}° at most)`);
    const tx = I.treasure.x - I.x, tz = I.treasure.z - I.z;
    const nearest = Math.min(...T.lots.map((K) => Math.hypot(K.x - tx, K.z - tz) - Math.max(K.hw, K.hd)), ...all.map((p) => Math.hypot(p.x - tx, p.z - tz)));
    expect(nearest > 40 && T.exclusions.every(([x, z, r]) => Math.hypot(x - tx, z - tz) > r + 10), `${n}'s treasure is ${nearest.toFixed(0)} m from its town: built over`);
    // the feature from the way in: from a deck 400 m out, nothing stands between the eye and its top
    {
      const dir = [Math.cos(D.angle), Math.sin(D.angle)], eye = [dir[0] * (D.coastR + 400), 4, dir[1] * (D.coastR + 400)];
      const hidden = (top, own = null) => {
        for (let k = 0; k <= 400; k++) {
          const f = k / 400, x = eye[0] + (top[0] - eye[0]) * f, y = eye[1] + (top[1] - eye[1]) * f, z = eye[2] + (top[2] - eye[2]) * f;
          if (H(x, z) > y) return 'the hill';
          for (const K of T.lots) if (K !== own && inside(K, x, z) && y < K.floor + K.h) return `a ${K.kind}`;
        }
        return null;
      };
      // (every mill of a line of them, from the sails' hub up)
      for (const F of T.lots.filter(feat)) {
        const hid = hidden(F === T.feature || !FT.mill ? [F.x, F.top ?? F.floor + FT.size[2] - 1, F.z] : [F.x, F.floor + FT.mill.y, F.z], F);
        expect(!hid, `${n}'s ${spec.feature}${F === T.feature ? '' : ` at ${F.x.toFixed(0)}, ${F.z.toFixed(0)}`} can't be seen from the way in: ${hid} is in the way`);
      }
      // a feature up the hill or on a headland stands over every roof; one down by the water (a gate, a hull) is the
      // first thing you come to instead, so nothing stands between it and the sea
      if (['square', 'headland', 'hilltop', 'line', 'ridge'].includes(site)) expect(T.lots.every((K) => feat(K) || K.floor + K.h < T.feature.top - 3), `${n}'s ${spec.feature} should stand over every other roof`);
      else {
        const F = T.feature, toSea = (K) => Math.sin(T.ahead) * (K.x - F.x) + Math.cos(T.ahead) * (K.z - F.z), across = (K) => Math.cos(T.ahead) * (K.x - F.x) - Math.sin(T.ahead) * (K.z - F.z);
        const before = T.lots.filter((K) => K !== F && toSea(K) > 0 && Math.abs(across(K)) < F.hw + K.hw - 0.5);
        expect(!before.length, `${n}'s ${spec.feature} should be the first thing you come to from the sea: ${before.map((K) => `a ${K.kind}`).join(', ')} stands before it`);
      }
      if (['hilltop', 'line', 'ridge'].includes(site)) for (const F of T.lots.filter(feat)) expect(T.lots.every((K) => K.row < 0 || K.d + K.hd < F.d - F.hd), `${n}'s ${spec.feature} should stand above the town, not among its rows`);
      // a line of windmills: as many as the template says, along one contour, each with sails to turn
      if (site === 'ridge') {
        const mills = T.lots.filter(feat), M2 = M.meshTown(T, { ground: H });
        expect(mills.length === (FT.ridge || 1) && mills.every((K) => Math.abs(K.d - T.feature.d) < 0.01), `${n} should have ${FT.ridge} ${spec.feature} along one contour: it has ${mills.length}`);
        expect(M2.mills.length === mills.length && M2.sails?.triangles > 0, `${n}: each of its ${spec.feature} should have sails to turn`);
      }
      // the lantern stair: a stair from the quay to the chapel's door, strung with lanterns all the way, most of them
      // seen from the way in (the hill may hide a few)
      if (site === 'line') {
        const flights = T.paving.filter((P) => P.steps), strings = T.things.filter((Th) => Th.kind === 'lanterns' && Th.k === 1);   // (a lane's are drawn smaller)
        const first = flights[0]?.pts[0], last = flights[flights.length - 1]?.pts.slice(-1)[0], door = L.lotPoint(T.feature, 0, T.feature.hd);
        expect(flights.length === 2 && Math.hypot(first.x - T.dock.x, first.z - T.dock.z) < 15 && Math.hypot(last.x - door[0], last.z - door[1]) < 1.5, `${n}'s lantern stair should run from the quay to its chapel's door`);
        const length = Math.hypot(last.x - first.x, last.z - first.z);
        expect(length > 55, `${n}'s lantern stair is only ${Math.round(length)} m long, quay to chapel`);
        const seen = strings.filter((Th) => !hidden([Th.x, (Th.y ?? H(Th.x, Th.z)) + 3.1, Th.z])).length;
        expect(strings.length >= length / L.STAIR.every - 2 && seen >= strings.length * 0.7, `${n}'s lantern stair should be strung with lanterns all the way, most of them seen from the way in: ${strings.length} strings, ${seen} seen`);
        // the stair on its hill (town-stair.js): each flight begins on the paving at its foot, no step rises more than
        // a step, the street's flight lies on the ground all the way, and the last reaches the terrace
        const { stairOf } = await load('town-stair.js'), stairs = flights.map((P) => stairOf(P, H)), [street, last2] = stairs;
        for (const F of stairs) {
          const p = F.point(0, -1), q = F.point(0, 1), off = Math.min(F.steps[0].was[0] - H(p.x, p.z), F.steps[0].was[1] - H(q.x, q.z));
          expect(off < 0.4, `${n}: a flight of its lantern stair hangs ${off.toFixed(1)} m over the ground at its foot`);
          for (const S1 of F.steps) for (const e of [0, 1]) if (S1.y[e] - S1.was[e] > 0.26) { errors.push(`${n}: a step of its lantern stair rises ${(S1.y[e] - S1.was[e]).toFixed(2)} m`); break; }
        }
        for (const S1 of street.steps) for (const e of [-1, 1]) {
          const p = street.point((S1.t0 + S1.t1) / 2, e), off = S1.y[(e + 1) / 2] - H(p.x, p.z);
          if (S1.y[0] > L.QUAY.top + 0.1 && (off > 0.6 || off < 0)) { errors.push(`${n}: a step of the stair up from the quay lies ${off.toFixed(2)} m off the hill at (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`); break; }
        }
        expect(Math.abs(last2.steps[last2.steps.length - 1].y[0] - T.feature.floor) < 0.03 && [-1, 0, 1].every((e) => { const p = last2.point(last2.length + last2.landing, e), dx = p.x - T.feature.x, dz = p.z - T.feature.z; return dx * Math.sin(T.feature.yaw) + dz * Math.cos(T.feature.yaw) < T.feature.hd; }), `${n}'s lantern stair doesn't reach its chapel's terrace`);
        // nothing but its lanterns stands on it
        for (const Th of T.things) if (Th.kind !== 'lanterns' && stairs.some((F) => F.at(Th.x, Th.z) > -Infinity)) errors.push(`${n}: a ${Th.kind} stands on its lantern stair`);
        // each string over the step it stands on: not buried in the last flight, not floating over the first
        const treadAt = (Th) => Math.max(H(Th.x, Th.z), ...stairs.map((F) => F.at(Th.x, Th.z)));
        for (const Th of strings) if (Math.abs((Th.y ?? H(Th.x, Th.z)) + 0.05 - treadAt(Th)) > 0.6) { errors.push(`${n}: a string of lanterns at ${Th.x.toFixed(0)}, ${Th.z.toFixed(0)} stands ${((Th.y ?? 0) - treadAt(Th)).toFixed(1)} m off its step`); break; }
      }
      // a string of lanterns has both its posts in the ground, on the stair and across a lane
      for (const Th of T.things.filter((K) => K.kind === 'lanterns')) for (const p of L.thingParts(spec.kit, Th)) {
        if (p[0] !== 'box' || p[3] < 1) continue;
        const [x, z] = L.lotPoint(Th, p[5] * Th.k, 0), foot = (Th.y ?? H(Th.x, Th.z)) + p[6] * Th.k - H(x, z);
        if (foot > 0) { errors.push(`${n}: a post of its lanterns ends ${foot.toFixed(1)} m over the ground at (${x.toFixed(0)}, ${z.toFixed(0)})`); break; }
      }
      if (site === 'headland') expect(T.feature.s > spec.quay[1] || T.feature.s < spec.quay[0], `${n}'s ${spec.feature} should stand on the shore past the quay's end`);
    }
    // the lighthouse: where the town draws it (its kit's own, or a feature that is one), its lamp is at the top
    // of it and world.js puts the glow and the beam there; the great light is twice as high as any other
    if (T.light) {
      const LH = FT.light ? T.feature : T.lots.find((K) => K.role === 'lighthouse');
      expect(!!LH && Math.abs(T.light.y - (LH.floor + spec.kit.templates[LH.kind].light.y)) < 1e-6 && Math.hypot(T.light.x - T.lighthouse.x, T.light.z - T.lighthouse.z) < 1e-6, `${n}: its lighthouse's lamp is not where the town draws it`);
      expect(T.lots.filter((K) => K.role === 'lighthouse').length === (FT.light ? 0 : 1), `${n} should have one lighthouse: ${FT.light ? 'its feature' : "its kit's"}`);
    } else expect(!spec.kit.templates.lighthouse && !FT.light, `${n}'s kit draws its own lighthouse, but the town has no lamp for world.js`);
    if (FT.light) {
      const highest = Math.max(12.05, ...Object.values(S.KITS).map((K2) => K2.templates.lighthouse?.light.y || 0));
      expect(FT.light.y >= 2 * highest * 0.98, `${n}'s ${spec.feature}: its light at ${FT.light.y} m should be twice the height of any other lighthouse's (${highest} m)`);
    }
    // the gate: astride the foot of the pier, the pier and the main street through its arch
    if (site === 'pierFoot') {
      const F = T.feature, across = (x, z) => Math.cos(F.yaw) * (x - F.x) - Math.sin(F.yaw) * (z - F.z);
      expect(Math.abs(across(T.pier.x, T.pier.z)) + T.pier.hw < 3.5 && L.lotsOverlap(F, T.pier, 0), `${n}'s ${spec.feature} should stand astride the pier's foot, the pier through its arch`);
      expect(T.paving.some((P) => P.kind === 'main' && P.pts.some((p) => inside(F, p.x, p.z) && Math.abs(across(p.x, p.z)) + spec.kit.street / 2 < 3.6)), `${n}: the main street should run through the ${spec.feature}'s arch`);
    }
    // the houses on piles: over the shallows, a boardwalk before them
    if (spec.stilts) {
      const piles = T.lots.filter((K) => K.footing === 'stilts');
      expect(piles.filter((K) => K.role === 'stilts').length >= 6 && piles.every((K) => H(...L.lotPoint(K, 0, K.hd)) < 0.6), `${n} should have a row of houses on piles at the water's edge: it has ${piles.length}`);
      const walks = T.paving.filter((P) => P.kind === 'boardwalk');
      expect(walks.length && walks.every((P) => P.pts.length > 4), `${n}'s houses on piles have no boardwalk`);
      // over the surf, where the water is too shallow for a boat: it can't be sailed through
      const edges = walks.flatMap((P) => P.pts.flatMap((q) => [-0.5, 0.5].map((e) => H(q.x + q.px * e * P.w, q.z + q.pz * e * P.w))));
      expect(edges.some((h) => h < 0) && Math.min(...edges) >= AGROUND, `${n}'s boardwalk should stand over the surf, no deeper than a boat runs aground (${AGROUND} m): it goes down to ${Math.min(...edges).toFixed(1)} m`);
      expect(T.berths.every((B) => H(B.x, B.z) < -0.6), `${n}: a boat is moored on the beach`);
    }
    // the salt pans: on the beach flats, level, and enough of them to see from the sea
    if (spec.pans) {
      const pans = T.things.filter((Th) => Th.kind === 'saltPan');
      expect(pans.length >= 6 && pans.every((Th) => Th.y >= 0.3 && Th.y < 3.2 && Th.keep), `${n} should have salt pans on the beach flats: it has ${pans.length}`);
    }
    // the snow: every roof steeper than the kit's own (the feature's is its own), and no chimney buried in one
    if (spec.steep) {
      const K0 = S.KITS[spec.style].templates;
      for (const [k, tpl] of Object.entries(spec.kit.templates)) {
        if (k === spec.feature) continue;
        const g0 = K0[k].parts.filter((p) => p[0] === 'gable'), g1 = tpl.parts.filter((p) => p[0] === 'gable');
        expect(g1.every((p, i) => Math.abs(p[3] - g0[i][3] * spec.steep) < 1e-9), `${n}: the ${k}'s roofs aren't ${spec.steep} times as steep`);
        const ridge = Math.max(0, ...g1.map((p) => p[6] + p[3]));
        expect(tpl.parts.filter((p) => p[1] === 'chimney').every((p) => p[6] + p[3] > ridge - 1.6), `${n}: the ${k}'s chimneys are buried in its steeper roof`);
      }
    }
    // the slipway's lot, where the port holds one: free, and running from the water up the beach
    const slip = T.reserved.find((R) => R.name === 'slipway');
    expect(!!slip === !!spec.slipway, `${n} ${spec.slipway ? 'should hold a lot for the slipway' : 'holds a slipway it was not asked for'}`);
    if (slip) {
      const edges = T.paving.flatMap((P) => P.pts.flatMap((p) => [-1, 1].map((e) => ({ x: p.x + p.px * e * P.w / 2, z: p.z + p.pz * e * P.w / 2, px: 0 }))));
      const on = [...all, ...edges].filter((p) => inside(slip, p.x, p.z));
      expect(!on.length, `${n}'s slipway lot is not free: ${on.length} things or paving stones on it (${on.map((p) => p.kind || (p.px != null ? 'paving' : 'a boat')).join(', ')})`);
      const sea = L.lotPoint(slip, 0, slip.hd), land = L.lotPoint(slip, 0, -slip.hd);
      expect(H(...sea) < -0.8 && H(...land) > 1.2, `${n}'s slipway should run from the water up the beach: it runs from ${H(...sea).toFixed(1)} m to ${H(...land).toFixed(1)} m`);
      expect(Math.hypot(slip.x - T.pier.x, slip.z - T.pier.z) < 60, `${n}'s slipway should be beside the dock`);
    }
    // Grandma's cottage, at Port Haven: alone, above every other house
    if (spec.cottage) {
      const C = T.cottage;
      expect(!!C, `${n} has no ground for Grandma's cottage`);
      if (C) expect(homes.every((K) => K === C || (K.floor < C.floor - 4 && Math.hypot(K.x - C.x, K.z - C.z) > 18)), `${n}: Grandma's cottage should stand alone on the hill above the town`);
    }
    // drawn: the triangles add up, inside the budget at every level of detail, on High and on Low
    const ground = (x, z) => H(x, z), hi = M.meshTown(T, { ground }), lo = M.meshTown(T, { ground, low: true });
    for (const [q, mesh, B] of [['High', hi, S.TOWN_BUDGET], ['Low', lo, S.TOWN_BUDGET.low]]) {
      const C = M.townCost(mesh);
      expect(C.near.calls <= B.calls && C.near.triangles <= B.triangles, `${n} on ${q}: ${C.near.calls} draws and ${Math.round(C.near.triangles)} triangles up close (${B.calls} and ${B.triangles} at most)`);
      expect(C.mid.triangles < C.near.triangles * 0.6 && C.far.calls <= S.TOWN_BUDGET.far.calls && C.far.triangles <= S.TOWN_BUDGET.far.triangles, `${n} on ${q}: ${Math.round(C.mid.triangles)} triangles from mid distance, ${C.far.calls} draws and ${Math.round(C.far.triangles)} triangles from far off`);
      for (const k of ['ground', 'buildings', 'blocks', 'small', 'panes']) if (!(mesh[k].triangles > 0) || mesh[k].position.some((v) => !Number.isFinite(v))) errors.push(`${n} on ${q}: the ${k} batch is empty or broken`);
    }
    expect(lo.small.triangles < hi.small.triangles && lo.lamps.filter((l) => !l.dim).length <= hi.lamps.length * 0.62, `${n}: Low should have no glazing bars and about half the lamps`);
    // lit: about two windows in three, each at its own moment between the two marks, some of those dark again late
    {
      const N = S.TOWN_NIGHT, Y = hi.tally, lit = hi.panes.lit, marks = new Set();
      for (let i = 0; i < lit.length; i += 2) if (lit[i] > N.from + 0.06 && lit[i] <= N.to) marks.add(lit[i].toFixed(3));
      expect(Y.windows > 150 && marks.size > 40, `${n}: its ${Y.windows} windows should light one at a time, not together (${marks.size} moments)`);
      expect(Math.abs(Y.lit / Y.windows - N.lit) < 0.1, `${n}: ${Math.round((Y.lit / Y.windows) * 100)}% of its windows light (about ${Math.round(N.lit * 100)}%)`);
      expect(Math.abs(Y.bed / Y.lit - N.bed) < 0.12, `${n}: ${Math.round((Y.bed / Y.lit) * 100)}% of its lit windows go dark late (about ${Math.round(N.bed * 100)}%)`);
      expect(Y.always === (spec.cottage ? 1 : 0), `${n}: Grandma's window, and only hers, should be lit every night whatever the hour (${Y.always} are)`);
      let first = Infinity; for (let i = 0; i < lit.length; i += 2) first = Math.min(first, lit[i]);
      expect(!spec.cottage || first < N.from, `${n}: Grandma's window should be the first to light`);
      expect(hi.lamps.length >= 30 && hi.clock.length === (FT.clock ? 4 : 0) && hi.streaks.length >= 3 && hi.smoke.length >= 6, `${n}: ${hi.lamps.length} lamps, ${hi.clock.length} clock faces, ${hi.streaks.length} streaks on the water, ${hi.smoke.length} chimneys that smoke`);
      // the south strings paper lanterns across its streets; Lanternfall hangs hundreds, the brightest port at night
      if (spec.kit.things.lanterns) expect(Y.paper >= (site === 'line' ? 200 : 24), `${n}: ${Y.paper} paper lanterns (${site === 'line' ? 'hundreds, on the stair' : 'some, across its streets'})`);
      lampsBy[n] = hi.lamps.length;
    }
    // the camera at the dock (game.js): wherever it is turned, it is pulled in front of any building
    // between it and the boat (town-layout.js `armClear`), never left inside one
    let shortest = Infinity;
    {
      const tx = D.x - I.x, tz = D.z - I.z, ty = 3.5, inBox = (K, x, y, z) => {
        const c = Math.cos(K.yaw), s = Math.sin(K.yaw), lx = c * (x - K.x) - s * (z - K.z), lz = s * (x - K.x) + c * (z - K.z);
        return Math.abs(lx) < K.hw && Math.abs(lz) < K.hd && y < K.floor + K.h && y > K.base - 1;
      };
      for (let a = 0; a < 72; a++) for (const dist of [20, 30, 60]) for (const p of [0.12, 0.3, 0.7]) {
        const yaw = (a / 72) * Math.PI * 2, x0 = tx - Math.sin(yaw) * dist * Math.cos(p), z0 = tz - Math.cos(yaw) * dist * Math.cos(p);
        const y0 = Math.max(ty + dist * Math.sin(p), H(x0, z0) + 3), k = L.armClear(T, tx, ty, tz, x0, y0, z0);
        const x = tx + (x0 - tx) * k, z = tz + (z0 - tz) * k, y = Math.max(ty + (y0 - ty) * k, H(x, z) + 3);
        if (k < 1) shortest = Math.min(shortest, Math.hypot(x - tx, y - ty, z - tz));
        const hit = T.lots.find((K) => inBox(K, x, y, z));
        if (hit) { errors.push(`${n}: the docked camera, turned to ${Math.round((yaw * 180) / Math.PI)}° ${dist} m out, ends up inside the ${hit.kind}`); a = 72; break; }
      }
    }
    const cost = M.townCost(hi).near;
    if (shortest < Infinity) built.push(`${n}: the docked camera pulled in to ${shortest.toFixed(1)} m at the closest`);
    built.push(`${n}: ${T.lots.length} buildings (${homes.filter((K) => K.kind === 'row').length} rows of three), ${T.things.length} small things, ${cost.calls} draws and ${Math.round(cost.triangles)} triangles up close, ${Math.round(M.townCost(lo).near.triangles)} on Low, ${Math.round(M.townCost(hi).far.triangles)} from far off`);
  }
  expect(built.length >= 1 && !!S.townSpec('Port Haven'), 'Port Haven should have its town');
  // the brightest port at night is the one with the lantern stair
  const stairs = Object.keys(lampsBy).filter((k) => S.FEATURE_SITES[S.PORTS[k].feature] === 'line');
  for (const k of stairs) expect(Object.entries(lampsBy).every(([o, v]) => o === k || v < lampsBy[k]), `${k} should be the brightest port at night: ${lampsBy[k]} lamps, against ${Math.max(...Object.entries(lampsBy).filter(([o]) => o !== k).map(([, v]) => v))}`);
  // world.js hands a port with a town over to sea-town.js, and keeps the lighthouse where town-layout.js says it is
  const w = source[join(SRC, 'world.js')];
  expect(/const T = layoutTown\(I\);/.test(w) && /const L = T\?\.light \? null : lighthouseSpot\(I\);/.test(w) && /let lamp = T\?\.light \|\| null;/.test(w) && /if \(T\) return this\.buildTown\(I, group, exclusions, T\);/.test(w), "world.js: buildPort no longer hands a port's town to sea-town.js, or its lighthouse's lamp to the town (update this check)");
  // Northwatch is a British harbour town on a temperate island (made so after its rng() calls)
  expect(world.ports.find((P) => P.name === 'Northwatch')?.biome === 'temperate', 'Northwatch should stand on a temperate island');
  const huts = world.ports.filter((P) => !S.townSpec(P.name)).length;
  return { errors, note: `${Object.keys(S.PORTS).length} ports, ${new Set(feats).size} features; the eastern kit: ${trials.join(', ')}; ${built.join('; ') || 'no towns'}; ${huts ? `${huts} ports keep their huts` : 'every port has its town'}` };
}
