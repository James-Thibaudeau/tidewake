// Walking the ports (Phase 22.1): each town as a level (ashore/town-level.js), held to
// ashore/town-walk.js in every port that has a town: every place on the ground before its
// door, clear of everything, walked to from the pier and back without a jump; the way up
// walked from the pier to its bench and back; from anywhere you can get to (walking,
// dropping, jumping as high as you can) a way back to the pier with nothing harder than
// ASHORE.design's jump; no fall over design.safeDrop onto anything but water; and the test
// walker, the real controller, over the whole tour. The far harbour (24.6b) is held to it too, whatever is paid of
// the house on its hill, and out along its side piers to where Sable stands. The bull ring at Brightwater: in by
// its gate and out again, with the bull and the matador in the way, room to talk to both, and no way up onto its stands.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { walkedTowns } from './lib/towns.mjs';

export default async function townwalk() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld(), far = (await walkedTowns(world, [0, 1, 2, 3])).filter((T) => T.far);
  const S = await load('town-styles.js'), { buildTownLevel, surfaceAt, PLACE_TABS } = await load('ashore/town-level.js'), { validateTown, walkMap, walks, walkPath } = await load('ashore/town-walk.js'), { piersOf } = await load('far-harbour.js');
  // the places are the port screen's tabs
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const [id, tab] of Object.entries(PLACE_TABS)) expect(html.includes(`data-tab="${tab}"`), `town-level.js: the ${id}'s tab "${tab}" is not a tab of the port screen in index.html`);
  const walked = [];
  let metres = 0, built = 0, rings = 0;
  for (const I of [...world.ports, ...far.map((T) => T.I)]) {
    if (!S.townSpec(I.name)) continue;
    const L = buildTownLevel(I);
    if (!L) { errors.push(`${I.name} has a town but no level for it`); continue; }
    if (world.ports.includes(I)) built++;
    // every place once (Grandma's at Port Haven only), each at its own lot's door but the board's
    const ids = L.places.map((Q) => Q.id), want = ['shipwright', 'paint', 'chandler', 'board', 'tailor', ...(L.town.cottage ? ['grandma'] : [])];
    expect(ids.length === want.length && want.every((k) => ids.includes(k)), `${I.name}: its places are ${ids.join(', ')}, not ${want.join(', ')}`);
    const lots = L.places.filter((Q) => Q.lot).map((Q) => Q.lot);
    expect(new Set(lots).size === lots.length, `${I.name}: two places share a door`);
    // the same town twice is the same level
    const again = buildTownLevel(I);
    expect(again.colliders.length === L.colliders.length && JSON.stringify(again.places.map((Q) => [Q.x, Q.y, Q.z])) === JSON.stringify(L.places.map((Q) => [Q.x, Q.y, Q.z])), `${I.name}: its level is not the same twice`);
    const v = validateTown(L);
    errors.push(...v.errors);
    // the harbour's three piers: out to the end of each and back on foot, and to where Sable stands by the Redwing
    if (L.sable) {
      const M = walkMap(L), from = walks(M, M.spawn), piers = piersOf(I), ends = piers.map((P, k) => ({ what: `the end of pier ${k + 1}`, P, x: -(P.endR - 4), z: -P.o }));
      expect(ends.length === 3, `${I.name}: ${ends.length} piers, not 3`);
      for (const Q of [...ends, { what: 'where Sable stands', P: piers.at(-1), ...L.sable }]) {
        // (round by the quay to where the pier leaves it, then straight out along the middle of its deck)
        const n = M.node(-(Q.P.coastR - 1.5), -Q.P.o, L.spawn.y), quay = n >= 0 ? from.path(n) : null, deck = Array.from({ length: 41 }, (_, i) => { const x = -(Q.P.coastR - 1) + ((Q.x + Q.P.coastR - 1) * i) / 40, z = -Q.P.o + (i === 40 ? Q.z + Q.P.o : 0); return { x, z, y: surfaceAt(L, x, z, L.spawn.y + 0.3) }; });
        const out = quay && [...quay, ...deck], w = out && walkPath(L, [...out, ...[...out].reverse().slice(1)]);
        expect(w?.ok, `${I.name}: ${Q.what} can't be walked to from where you step ashore, and back${w ? ` (${w.why})` : ''}`);
      }
    }
    if (L.way.ring) { rings++; errors.push(...await ringErrors(L, I.name, { walkMap, walks, walkPath })); }
    if (v.stats.walked) { metres += v.stats.walked.metres; walked.push(`${I.name} ${Math.round(v.stats.walked.time)} s`); }
  }
  expect(built === 9, `${built} towns to walk at home, not 9`);
  expect(rings === 1, `${rings} bull rings to walk into, not 1`);
  expect(far.some((T) => T.name === 'Rowanmouth'), "the far sea's harbour can't be walked");
  return { errors, note: `${built} towns at home and ${new Set(far.map((T) => T.name)).size} past the edge walked by the real controller, ${(metres / 1000).toFixed(1)} km: ${walked.join(', ')}` };
}

/** The bull ring: walked into from the pier and out again with those in it standing there, up to each of them, and nobody on its stands however they jump. */
async function ringErrors(level, name, { walkMap, walks, walkPath }) {
  const errors = [], P = await load('town-people.js'), { overlaps } = await load('ashore/collide.js'), { CROWD } = await load('ashore/town-crowd.js'), { ASHORE } = await load('config.js');
  const { people } = P.placePeople(level, name, []), R = level.way.ring, inRing = people.filter((Q) => Math.hypot(Q.x - R.x, Q.z - R.z) < R.r && Math.abs(Q.y - R.y) < 0.3);
  const L = { ...level, movers: P.bodiesOf(people) }, M = walkMap(L), from = walks(M, M.spawn), free = (x, z) => !overlaps(L, { x, y: R.y + 0.3, z }, ASHORE.radius + 0.05, ASHORE.height - 0.4);
  if (inRing.map((Q) => Q.id).sort().join() !== 'bull,matador') errors.push(`${name}: in the bull ring there is ${inRing.map((Q) => Q.id).join(' and ') || 'nobody'}, not the bull and the matador`);
  for (const Q of inRing) {
    if (!Q.body || free(Q.x, Q.z)) errors.push(`${name}: you can walk through the ${Q.id}`);
    // (somewhere near enough to talk to them, on the way in by the gate)
    let best = null;
    for (let k = 0; k < 24; k++) for (const r of [CROWD.talk - 0.3, CROWD.talk - 0.6]) {
      const a = (k / 24) * Math.PI * 2, x = Q.x + Math.sin(a) * r, z = Q.z + Math.cos(a) * r, n = Math.hypot(x - R.x, z - R.z) < R.r - 0.5 && free(x, z) ? M.node(x, z, R.y) : -1;
      if (n >= 0 && from.cost[n] < (best?.cost ?? Infinity)) best = { n, cost: from.cost[n] };
    }
    const out = best && from.path(best.n), w = out && walkPath(L, [...out, ...[...out].reverse().slice(1)]);
    if (!w?.ok) errors.push(`${name}: you can't walk from the pier into the ring up to the ${Q.id}, and back${w ? ` (${w.why})` : ''}`);
    else if (!out.some((p) => Math.hypot(p.x - R.gate.x, p.z - R.gate.z) < 1.5)) errors.push(`${name}: the way into the ring up to the ${Q.id} isn't by its gate`);
  }
  // (every way there is to move, jumps and all, from the pier: down on the sand, or up on the rim by its stair, and never on the stands between)
  const been = new Set([M.spawn]);
  for (const i of been) for (let e = M.from[i]; e < M.from[i + 1]; e++) if (M.to[e] >= 0) been.add(M.to[e]);
  const stands = [...been].map((i) => M.at(i)).filter((p) => { const d = Math.hypot(p.x - R.x, p.z - R.z); return d < R.r + 1.8 && p.y > R.y + 0.5 && p.y < R.y + 7; });
  if (stands.length) errors.push(`${name}: you can get up onto the ring's stands, at ${stands.length} places, the first (${stands[0].x.toFixed(1)}, ${stands[0].y.toFixed(1)}, ${stands[0].z.toFixed(1)})`);
  return errors;
}
