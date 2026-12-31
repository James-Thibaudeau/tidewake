// The benches at the top of the towns (Phase 22.6, town-tops.js, ashore/town-bench.js): every town's has a view that shows your
// ship, the pier and the open sea with nothing in its way, upright phone or not; the camera's way up to it and back goes through
// no wall; what waits beside each is real, worded, hinted at and given once, its parcel on the ground by the bench; Saltmarsh's
// can still be found once its mountain has woken; the score's top of the way is the bench's and no house's; and a town with
// nothing written for it (a tenth) has a plain view and no keepsake. New Saltmarsh, the camp, is held to the same at each of its
// four looks, and keeps nothing for sitting there until its bell hangs.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { walkedTowns } from './lib/towns.mjs';

export default async function benches() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), T = await load('town-tops.js'), { PORTS } = await load('town-styles.js'), { migrate } = await load('save.js'), { MUSIC, ASHORE } = await load('config.js');
  const { STYLES } = await load('cosmetics.js'), { PAINTS, keyOf, isEarned } = await load('paints.js'), { KEEPSAKES, TOWN_TEXT } = await load('town-text.js');
  const { buildTownLevel, surfaceAt } = await load('ashore/town-level.js'), { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop } = await load('town-shapes.js'), N = await load('town-near.js');
  const { spanOf, inPlan, TOWN_WALK } = await load('ashore/town-ways.js'), { FollowCamera } = await load('ashore/camera.js'), { CharacterController } = await load('ashore/controller.js');
  const towns = await walkedTowns(world, [0, 1, 2, 3]), names = [...new Set([...Object.keys(PORTS).filter((n) => PORTS[n].ready && !PORTS[n].sea), ...towns.map((X) => X.name)])], same = (a, b) => [...a].sort().join() === [...b].sort().join();
  const { NAMES } = await load('eruption-text.js'), kept = Object.keys(T.TOPS);
  names.push(NAMES.new);
  expect(same(kept, names) && same(Object.keys(KEEPSAKES), kept), "TOPS (town-tops.js) or KEEPSAKES (town-text.js) isn't a line for each town at home and each far one that can be walked, by the name in PORTS, and New Saltmarsh");
  expect(TOWN_TEXT.views && Object.entries(TOWN_TEXT.views).every(([n, l]) => names.includes(n) && l), 'town-text.js: a second banner line for a bench that is no town\'s');
  expect(TOWN_TEXT.sit && TOWN_TEXT.found && TOWN_TEXT.view?.length === 2 && TOWN_TEXT.view[0].includes('{port}'), 'town-text.js: the bench has no prompt, banner or line for what was left there');
  // ---- the keepsakes: a wardrobe piece or a thing at the paint yard, each somebody's, and none without a town
  // (earned at the top, by the town's record: a far port's is kept by its island, never its name; and a far thing at the paint yard isn't on the shelf till then)
  const given = new Set(), { onShelf } = await load('paints.js'), { townKey } = await load('town-record.js'), keys = new Map(towns.filter((X) => X.far).map((X) => [X.name, townKey(X.I)]));
  for (const [name, { piece, paint, wrap }] of kept.map((n) => [n, T.TOPS[n]])) {
    expect(T.topWaits(name, T.TOPS[name].from || 0), `${name}: its keepsake never waits by the bench`);
    const S = STYLES.find((x) => x.id === piece), P = PAINTS.find((x) => keyOf(x) === paint);
    expect(!!S !== !!P, `${name}: its keepsake (${piece || paint}) is no wardrobe piece or paint-yard thing`);
    if (S) expect(S.source === 'town' && S.hint?.includes(name), `${name}: ${piece} should come from a town (source 'town'), its hint naming it`);
    if (P) for (const top of [false, true]) expect(!!P.earn && isEarned({ rival: { flags: {} }, wardrobe: [], paints: [], towns: { [keys.get(name) || name]: { walked: 1, top, met: [] } } }, P, {}) === top, `${name}: ${paint} should be earned by sitting there and by nothing less`);
    if (P) for (const top of [false, true]) expect(onShelf({ rival: { flags: {} }, wardrobe: [], paints: top ? [paint] : [] }, P, {}) === (top || !keys.has(name)), `${name}: ${paint} should ${keys.has(name) ? 'stay off the shelf until it is yours: it names the port' : 'be on the shelf, locked'}`);
    expect(!given.has(piece || paint) && given.add(piece || paint), `${name}: ${piece || paint} is another town's too`);
    expect(/^#[0-9a-f]{6}$/.test(wrap || ''), `${name}: the cloth round its keepsake has no colour`);
    expect(KEEPSAKES[name]?.line && !/[—{]/.test(KEEPSAKES[name].line), `${name}: no line for its keepsake's card`);
  }
  for (const S of STYLES) if (S.source === 'town') expect(given.has(S.id), `${S.id} comes from a town, and no town has it`);
  // ---- given once, and kept: a save from before there were towns, and one that walked them before there were views
  for (const old of [migrate({ v: 1 }), migrate({ v: 1, towns: { [names[0]]: { walked: 3, met: ['salt'] } } })]) {
    expect(!T.hasTop(old, names[0]) && T.takeTop(old, names[0]) && !T.takeTop(old, names[0]), 'the keepsake is not given once');
    expect(T.hasTop(migrate(JSON.parse(JSON.stringify({ v: 1, towns: old.towns }))), names[0]), 'having sat there is lost on a reload');
  }
  // ---- Saltmarsh's, once the mountain has woken: lying in the ash of the old town, under the name the town was walked by
  const { buildSaltmarshLayout } = await load('ashore/saltmarsh-layout.js'), left = buildSaltmarshLayout?.()?.leftBehind;
  expect(left && names.includes(left.port) && KEEPSAKES[left.port]?.ash, "Old Saltmarsh has nothing left behind, or not Saltmarsh's, or no line for it");
  // ---- a tenth town with nothing written yet
  const plain = T.topOf('A tenth town');
  expect(!plain.piece && !plain.paint && plain.wrap === null && Object.values(plain.view).every(Number.isFinite), 'a town with no line in TOPS should have a plain view, no keepsake and no parcel nobody can open');

  const eye = () => ({ set(x, y, z) { Object.assign(this, { x, y, z }); } }), notes = [];
  /** Sitting down on the bench of `port`'s level L and getting up again, on both shapes of screen (`label`: what to call it; `ship`: yours, in the level's space). */
  const sitting = (L, port, label, ship) => {
    const B = L.way.bench;
    // ---- the camera, from behind you as you stand there up to the view, a drag to each side, and back: never in a wall, and no jump
    const solids = L.colliders.filter((c) => c.tag !== 'rail' && c.tag !== 'air' && !(L.inside && (c.tag === 'shell' || c.tag === 'inside')) && spanOf(c)[1] - spanOf(c)[0] > 0.3);
    for (const aspect of [1.6, 0.46]) {
      const at = `${label}${aspect < 1 ? ', on a phone' : ''}`, pos = eye(), look = eye(), cam = new FollowCamera({ aspect, fov: 60, position: pos, lookAt: (x, y, z) => look.set(x, y, z) }, L), ctl = new CharacterController(L, ASHORE), D = T.benchOf(L), V2 = T.viewOf(L, port, { ship, tall: aspect < 1 });
      ctl.teleport(B.x, B.y + 0.05, B.z, B.yaw); cam.snap(ctl, B.yaw);
      let walls = 0, jump = 0;
      const run = (secs, dx = 0) => { for (let f = 0; f < secs * 30; f++) {
        const was = { x: pos.x, y: pos.y, z: pos.z };
        ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx, dy: 0, zoom: 0 }, false);
        // (nothing nearer than the picture's near edge is drawn: that is what must be clear)
        const l = Math.hypot(look.x - pos.x, look.y - pos.y, look.z - pos.z), [x, y, z] = ['x', 'y', 'z'].map((e) => pos[e] + ((look[e] - pos[e]) / l) * 0.22);
        jump = Math.max(jump, Math.hypot(pos.x - was.x, pos.y - was.y, pos.z - was.z));
        if (solids.some((c) => inPlan(c, x, z, -0.01) && spanOf(c)[0] < y && spanOf(c)[1] > y)) walls++;
      } };
      run(0.5); cam.sit(V2, { x: Math.sin(D.yaw), z: Math.cos(D.yaw) }); run(3);
      expect(Math.hypot(pos.x - V2.x, pos.y - V2.y, pos.z - V2.z) < 0.05, `${at}: sitting, the camera doesn't come to the view`);
      run(1, 30); run(2, -30); cam.sit(null); run(2.5);
      expect(!walls && jump < 0.9, `${at}: on its way to the view and back the camera is in a wall for ${walls} frames, and moves ${jump.toFixed(2)} m at most in one`);
      expect(!cam.seen && Math.hypot(pos.x - ctl.pos.x, pos.z - ctl.pos.z) < 12, `${at}: getting up, the camera doesn't come back to you`);
    }
  };
  // (the far harbour's stands beside the path, short of the house, whatever is paid of it)
  for (const { name, I, label } of towns) {
    const drawn = drawnHeight(I), Y = layoutTown(I), M = meshTown(Y, { ground: drawn });
    const G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: Y }), kit = N.meshNear(G), L = N.walkNear(G, kit), ship = { x: I.dock.x - I.x, z: I.dock.z - I.z }, B = L.way.bench;
    for (const tall of [false, true]) errors.push(...T.sitOut(L, name, { ship, tall }));
    // (a town with no line of its own still has something to look at from its bench: never the inside of a wall)
    const V = T.viewOf(L, 'A tenth town', { ship });
    expect(['x', 'y', 'z', 'yaw', 'pitch'].every((k) => Number.isFinite(V[k])), `${name}: the plain view is no view`);
    // ---- the parcel: in its own cloth, last in the batch, on the ground beside the bench
    const wrapped = N.meshNear(G, { parcel: T.topOf(name).wrap }), P = wrapped.things.position, from = kit.things.position.length;
    let lo = Infinity, hi = -Infinity, far = 0;
    for (let k = from; k < P.length; k += 3) { lo = Math.min(lo, P[k + 1]); hi = Math.max(hi, P[k + 1]); far = Math.max(far, Math.hypot(P[k] - B.x, P[k + 2] - B.z)); }
    const K = L.way.keepsake, under = surfaceAt(L, K.x, K.z, K.y + 0.5);
    expect(P.length > from, `${name}: no parcel by the bench`);
    expect(far < 3.6 && Math.abs(lo - under) < 0.12 && hi - lo < 0.8, `${name}: the parcel is ${far.toFixed(1)} m from the bench's spot, its foot ${(lo - under).toFixed(2)} m off the ground`);
    // (a tower you go up inside is cut open while you are up there: its walls are not drawn, so not in the way: ashore/town-inside.js)
    sitting(L, name, name, ship);
    // ---- the score: everything plays by the bench, and in no street, at no door
    expect(T.climbOf(L, B) === 1 && T.climbOf(L, L.spawn) === 0, `${name}: the top of the way up isn't the bench, or the pier isn't its foot`);
    for (const Q of L.places) expect(T.climbOf(L, Q) < MUSIC.townTop - 0.05, `${name}: at the ${Q.id} the score plays as at the top (${T.climbOf(L, Q).toFixed(2)})`);
    notes.push(label);
  }
  // ---- New Saltmarsh, the camp, at each of its looks (Phase 26.3): the view from the plank by the posts, from the scaffolding's first
  // staging and from under the belfry; nothing kept for sitting there until the bell hangs; and the score's top, once there is a tower to be up
  world.applyEruption(true, NAMES);
  const { buildCampLevel } = await load('ashore/camp-level.js'), { CAMP } = await load('camp-layout.js'), { meshCampNear } = await load('camp-near.js'), I = world.ports.find((P) => P.camp), port = NAMES.new, ship = { x: I.dock.x - I.x, z: I.dock.z - I.z };
  expect(T.TOPS[port]?.from === CAMP.stages - 1, `${port}: what waits by its bench should wait for the bell (look ${CAMP.stages - 1})`);
  for (let stage = 0; stage < CAMP.stages; stage++) {
    const L = buildCampLevel(I, { stage, ground: drawnHeight(I) }), at = `${port}, look ${stage}`;
    for (const tall of [false, true]) errors.push(...T.sitOut(L, port, { ship, tall }).map((e) => `look ${stage}: ${e}`));
    sitting(L, port, at, ship);
    expect(T.topWaits(port, L.town.stage) === (stage === T.TOPS[port].from), `${at}: ${stage < T.TOPS[port].from ? 'something waits by the bench before the bell hangs' : 'nothing waits by the bench under the bell'}`);
    // (its parcel, under the bell: last in the near kit's batch, on the staging beside the bench)
    if (stage === T.TOPS[port].from) {
      const bare = meshCampNear(L, {}), P = meshCampNear(L, { parcel: T.topOf(port).wrap }).things.position, K = L.way.keepsake, B = L.way.bench, under = surfaceAt(L, K.x, K.z, K.y + 0.5), ys = [];
      let far = 0;
      for (let k = bare.things.position.length; k < P.length; k += 3) { ys.push(P[k + 1]); far = Math.max(far, Math.hypot(P[k] - B.x, P[k + 2] - B.z)); }
      expect(ys.length && far < 3.6 && Math.abs(Math.min(...ys) - under) < 0.12 && Math.max(...ys) - Math.min(...ys) < 0.8, `${at}: no parcel by the bench, or it is ${far.toFixed(1)} m from the bench's spot, its foot ${(Math.min(...ys) - under).toFixed(2)} m off what it stands on`);
    }
    expect(T.climbOf(L, L.way.bench) === (stage ? 1 : 0) && T.climbOf(L, L.spawn) === 0, `${at}: the score's top isn't the bench${stage ? '' : ", though there is nothing to climb"}`);
    for (const Q of L.places) expect(T.climbOf(L, Q) < MUSIC.townTop - 0.05, `${at}: at the ${Q.id} the score plays as at the top (${T.climbOf(L, Q).toFixed(2)})`);
    notes.push(at);
  }
  world.applyEruption(false);
  // (the bench asks before it keeps anything: a town with nothing waiting has no record made by sitting down)
  expect(/if \(!ash && !topWaits\(port, this\.level\?\.town\.stage\)\) return;\n    if \(!takeTop\(/.test(source[join(SRC, 'ashore/town-bench.js')]), "town-bench.js: found() should ask topWaits before takeTop, or walking New Saltmarsh early would use up what is to wait there");
  expect(T.climbOf(null, { x: 0, y: 0, z: 0 }) === 0 && T.climbOf({ way: null }, { x: 0, y: 0, z: 0 }) === 0, 'climbOf: a level with no way up should be 0');
  return { errors, note: `${notes.length} benches, ${given.size} keepsakes` };
}
