// Walking the ports (Phase 22.1): each town as a level (ashore/town-level.js), held to
// ashore/town-walk.js in every port that has a town: every place on the ground before its
// door, clear of everything, walked to from the pier and back without a jump; the way up
// walked from the pier to its bench and back; from anywhere you can get to (walking,
// dropping, jumping as high as you can) a way back to the pier with nothing harder than
// ASHORE.design's jump; no fall over design.safeDrop onto anything but water; and the test
// walker, the real controller, over the whole tour. Nothing in the game builds one yet.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function townwalk() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const { world } = await realWorld();
  const S = await load('town-styles.js'), { buildTownLevel, PLACE_TABS } = await load('ashore/town-level.js'), { validateTown } = await load('ashore/town-walk.js');
  // the places are the port screen's tabs
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const [id, tab] of Object.entries(PLACE_TABS)) expect(html.includes(`data-tab="${tab}"`), `town-level.js: the ${id}'s tab "${tab}" is not a tab of the port screen in index.html`);
  const walked = [];
  let metres = 0, built = 0;
  for (const I of world.ports) {
    if (!S.townSpec(I.name)) continue;
    const L = buildTownLevel(I);
    if (!L) { errors.push(`${I.name} has a town but no level for it`); continue; }
    built++;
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
    if (v.stats.walked) { metres += v.stats.walked.metres; walked.push(`${I.name} ${Math.round(v.stats.walked.time)} s`); }
  }
  expect(built === 9, `${built} towns to walk, not 9`);
  return { errors, note: `${built} towns walked by the real controller, ${(metres / 1000).toFixed(1)} km: ${walked.join(', ')}` };
}
