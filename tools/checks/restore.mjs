// Grandfather's ship (Phase 10.3, restore-rules.js): six stages that add up to what the plan asks, each
// piece waiting at a landmark the world has, every stage with its words and its card; a save of any age
// comes through (one from before, with her still on the rock and the walk aboard her, stays as it was);
// and at Port Haven the ways run from the top of the beach into the water, with her on them clear of the
// ground, the water, the pier and every house.
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function restore() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const RR = await load('restore-rules.js'), { RESTORE } = await load('restore-text.js'), { STORY_ART } = await load('ui/icons.js');
  const { migrate } = await load('save.js');
  const { world, islandHeight } = await realWorld();
  const L = await load('town-layout.js');
  // the stages, their pieces and their words
  expect(RR.STAGES.length === 7 && RR.STAGES[0] === null && RR.LAST_STAGE === 6 && RR.LAUNCHED === 7, 'there should be six stages (1-6), then the launch (7)');
  const total = RR.STAGES.slice(1).reduce((a, S) => a + S.cost, 0);
  expect(total >= 20000 && total <= 26000, `the stages should cost about 23,000 in all, not ${total}`);
  expect(new Set(RR.STAGES.slice(1).map((S) => S.key)).size === 6, 'every stage needs a key of its own');
  const froms = RR.STAGES.slice(1).map((S) => S.from).filter(Boolean);
  expect(new Set(froms).size === froms.length, 'no landmark should hold two stages\' pieces');
  for (let n = 1; n <= 6; n++) {
    const S = RR.STAGES[n], T = RESTORE.stages[n], C = RESTORE.cards[n];
    if (S.from) expect(world.islands.some((I) => I.landmark === S.from), `stage ${n}: no landmark "${S.from}" in the world to hold its piece`);
    expect(T?.label && T.did && T.ask && !!T.piece === !!S.from && !!T.vault === !!S.from, `stage ${n}: needs a label, what it did, what it asks, and a piece and its vault exactly when it has a landmark`);
    expect(C?.title && C.text && STORY_ART[C.art], `stage ${n}: its card needs a title, text and a picture (STORY_ART.${C?.art})`);
  }
  const words = JSON.stringify(RESTORE);
  expect(!/[‘’“”]/.test(words), 'restore-text.js: curly quotes');
  expect(!/\{(?!captain\}|label\}|piece\}|vault\}|place\}|gold\}|n\})\w+\}/.test(words), 'restore-text.js: a blank the game doesn\'t fill in');
  // the stage being worked on, and when its piece is wanted, from a fresh offer to the end
  const r = { ...RR.blankRestore() };
  expect(RR.nextStage(r) === null && !RR.raised(r), 'before the shipwright brings it up there is no stage, and she is on the rock');
  r.open = true;
  for (let n = 1; n <= 6; n++) {
    expect(RR.nextStage(r) === n && RR.needsPiece(r) === !!RR.STAGES[n].from, `stage ${n} should be next, ${RR.STAGES[n].from ? 'wanting its piece' : 'for gold only'}`);
    if (RR.needsPiece(r)) { r.have = true; expect(!RR.needsPiece(r), `stage ${n}: the piece aboard should be enough`); }
    r.stage = n; r.have = false;
    expect(RR.raised(r), `after stage ${n} she should be off the rock`);
  }
  expect(RR.nextStage(r) === null && !RR.needsPiece(r), 'once she is finished there is nothing left to do (until the launch)');
  // saves: one from before (her on the rock, the story finished), odd ones, and one mid-way; migrating twice changes nothing
  const old = migrate({ story: { chapter: 10, journals: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] }, banked: 30000 });
  expect(JSON.stringify(old.restore) === JSON.stringify(RR.blankRestore()) && !RR.raised(old.restore), 'a save from before should start with her on the rock and nothing offered (the shipwright brings it up at the next dock)');
  const odd = [[undefined, 0, false], ['x', 0, false], [{ stage: 99 }, 7, true], [{ stage: -3 }, 0, false], [{ stage: 2.5 }, 0, false], [{ stage: 3, have: true, ship: 'his' }, 3, true], [{ stage: 7, ship: 'his' }, 7, true]];
  for (const [rec, stage, open] of odd) {
    const m = migrate({ restore: rec }).restore;
    expect(m.stage === stage && m.open === open && typeof m.have === 'boolean' && RR.SHIPS.includes(m.ship), `restore ${JSON.stringify(rec)} should come through as stage ${stage}${open ? ', open' : ''}, not ${JSON.stringify(m)}`);
    expect(m.ship === 'own' || m.stage === 7, `restore ${JSON.stringify(rec)}: his ship is only yours to sail once she is launched`);
  }
  const mid = migrate({ restore: { open: true, stage: 3, have: true, ship: 'own' } });
  expect(mid.restore.stage === 3 && mid.restore.have && mid.restore.open, 'migrate changed a restoration under way');
  expect(!migrate({ restore: { open: true, stage: 6, have: true } }).restore.have, 'a finished ship has no piece waiting');
  const once = JSON.stringify(mid);
  expect(once === JSON.stringify(migrate(JSON.parse(once))), 'migrating the restoration twice changed the save');
  // the slipway at Port Haven, in the game's own world
  const I = world.home, T = L.layoutTown(I), lot = T?.reserved.find((R) => R.name === 'slipway');
  if (!lot) { errors.push("Port Haven's town holds no slipway lot"); return { errors, note: 'no slipway' }; }
  const H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = RR.slipwayFrame(lot, H), S = RR.SHIP;
  const top = F.rail(F.from), low = F.rail(F.to);
  expect(top.y - H(top.x, top.z) > 0 && top.y - H(top.x, top.z) < 0.5, `the ways should start on the beach: ${(top.y - H(top.x, top.z)).toFixed(2)} m above it`);
  expect(H(low.x, low.z) < -1.5 && low.y < 0.3, `the ways should run into the water: their foot at ${low.y.toFixed(2)} m over ${H(low.x, low.z).toFixed(2)} m`);
  let clear = Infinity, where = '';
  for (let z = -S.half; z <= S.half + S.bow; z += 0.5) for (const x of [-0.95, -0.6, 0, 0.6, 0.95]) {
    const sx = x * S.r * (z > S.half ? 1 - (z - S.half) / S.bow : 1), P = F.ship(sx, RR.HULL_Y - Math.sqrt(S.r * S.r - sx * sx), z);
    const c = P.y - Math.max(H(P.x, P.z), 0.15);
    if (c < clear) { clear = c; where = `${z.toFixed(1)} m along her`; }
  }
  expect(clear > 0.25, `her hull should clear the beach and the water on the ways: ${clear.toFixed(2)} m at ${where}`);
  // her footprint (beam and scaffolding across, stern to the bowsprit's tip along) is clear of the pier and every house
  const sprit = (S.half + S.bow + S.sprit) * Math.cos(F.pitch), aft = S.half * Math.cos(F.pitch);
  const foot = { x: 0, z: 0, yaw: lot.yaw, hw: 5.6, hd: (sprit + aft) / 2 };
  [foot.x, foot.z] = L.lotPoint(lot, 0, RR.WAYS.at + (aft - sprit) / 2);
  const hit = [...T.lots, { ...T.pier, kind: 'pier' }].filter((K) => L.lotsOverlap(foot, K, 0.5));
  expect(!hit.length, `her footprint on the slipway runs into ${hit.map((K) => K.kind).join(', ')}`);
  expect(world.wreck && world.wreck.searchPoint, 'the wreck (and where she lay) should still be in the world');
  return { errors, note: `6 stages, ${total.toLocaleString('en')} gold, ${froms.length} pieces from the landmarks; on the ways she clears the ground by ${clear.toFixed(2)} m` };
}
