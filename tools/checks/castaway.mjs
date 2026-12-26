// Castaways (castaways.js, rescue.js, sea-castaway.js): every one on the roster has a real
// home port and their words; the sandbar is run on paper with a toy boat: taken aboard, sailed
// past, timed out, sent on by the director, or dropped mid-way, and nobody is ever left on it;
// the boat runs aground on it without harm; somebody aboard survives a wreck and a reload; and
// the fifth rescue earns the lifebuoy.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function castaway() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { ROSTER, FISHER_HOMES, whoAt, whoById, blankRescue, normalizeRescue, buoyEarned, CastawayEvent } = await load('castaways.js');
  const { CASTAWAY } = await load('config.js');
  const { CASTAWAY_TEXT: T } = await load('castaway-text.js');
  const { STYLES, normalizeProfile } = await load('cosmetics.js');
  const { paintInfo, isEarned } = await load('paints.js');
  const { migrate } = await load('save.js');
  const { mulberry32 } = await load('util.js');
  const { READY_KEYS, happened } = await load('home-news.js');
  const { NEWS_LINES } = await load('home-text.js');
  const { world } = await realWorld();
  const portNames = new Set(world.ports.map((P) => P.name));

  // the roster: in the plan's order, real ports, words, real looks; then a plain fisherman, round again
  expect(ROSTER.map((R) => `${R.id}:${R.home}`).join() === 'birdwatcher:Windrest,goat:Driftwood Landing,newlyweds:Lanternfall,mapmaker:Northwatch,fisherman:Brightwater,hermit:Coralgate', 'the roster should be the birdwatcher, the goat, the newlyweds, the mapmaker, the fisherman and the hermit, each to their own port');
  for (let n = 0; n < ROSTER.length + FISHER_HOMES.length * 2; n++) {
    const W = whoAt(n), words = T.who[W.id];
    expect(portNames.has(W.home), `castaway ${n} (${W.id}) lives at "${W.home}", which is not a port`);
    expect(W.gold >= CASTAWAY.gold[0] && W.gold <= CASTAWAY.gold[1], `castaway ${n} (${W.id}) pays ${W.gold}: should be ${CASTAWAY.gold.join('-')}`);
    expect(words?.name && words.met && words.done && words.thanks, `castaway ${n} (${W.id}) is missing words in CASTAWAY_TEXT.who`);
    expect(whoById(W.id)?.id === W.id, `whoById can't find ${W.id}`);
    for (const p of W.goat ? [] : [W.profile, W.partner].filter(Boolean)) {
      const N = normalizeProfile(p);
      for (const slot of ['hat', 'top', 'bottom', 'boots', 'neck', 'extra']) expect(N[slot].style === p[slot].style && N[slot].color === p[slot].color, `${W.id}'s ${slot} (${p[slot].style}, ${p[slot].color}) is not in the wardrobe`);
      expect(N.hair.style === p.hair.style && N.skin === p.skin && N.head === p.head, `${W.id}'s hair, skin or head is not one the explorer has`);
    }
  }
  expect(whoAt(ROSTER.length).id === 'fisher' && whoAt(ROSTER.length + 1).home !== whoAt(ROSTER.length).home, 'after the roster: a plain fisherman, a different port each time');
  for (const W of ROSTER) if (W.gift) expect(STYLES.some((x) => x.id === W.gift && x.source === 'quest:castaway'), `${W.id}'s gift ${W.gift} is not in the wardrobe`);
  expect(ROSTER.find((R) => R.id === 'fisherman')?.gift === 'hat:fisher', 'the fisherman gives you his cap');
  for (const k of ['prompt', 'slow', 'aground', 'picked', 'hermitPicked', 'eyebrow', 'gold', 'wear']) expect(typeof T[k] === 'string' && T[k], `CASTAWAY_TEXT.${k} is missing`);
  for (const k of ['title', 'label', 'text', 'status', 'added']) expect(T.quest[k] && T.letter[k], `CASTAWAY_TEXT.quest.${k} or .letter.${k} is missing`);

  // the sandbar on paper. A toy boat that sails as it's told; bump() stops it on the sand.
  const run = (plan, { who = 0, stopAt = Infinity, leaveAt = Infinity } = {}) => {
    const E = new CastawayEvent(() => whoAt(who)), rng = mulberry32(1620 + who), said = [];
    const boat = { x: 0, z: -200, heading: 0, speed: 0 };
    E.start({ at: { x: 0, z: 0 }, rng, boat });
    let aground = 0, end = null, fisherAt = null, t = 0;
    const ctx = { boat, say: (s) => said.push(s), bump: (x, z, r, kind, soft) => {
      const d = Math.hypot(boat.x - x, boat.z - z);
      if (d >= r + 2.4) return false;
      expect(kind === 'sand' && soft === 0, 'the sand should be a soft stop (bump with soft 0)');
      aground++; boat.speed = 0; return 'aground';
    } };
    for (t = 0.1; t < 900 && !E.done; t += 0.1) {
      plan(t, boat, E);
      boat.x += Math.sin(boat.heading) * boat.speed * 0.1; boat.z += Math.cos(boat.heading) * boat.speed * 0.1;
      if (t >= leaveAt && t < leaveAt + 0.1) E.leave();
      if (t >= stopAt) { E.stop(); break; }
      E.update(0.1, ctx);
      if (E.fisher?.step === 'wait' && !fisherAt) fisherAt = { ...E.fisher, at: t };
    }
    end = E.done ? t : null;
    return { E, said, aground, end, fisherAt };
  };
  const sit = () => {}; // stays where it is, 200 m off
  const pickedOnce = (R, line = T.picked) => R.E.picked && !R.E.taken === (line === T.picked) && R.said.filter((s) => s === line).length === 1 && !R.E.unsaid;
  // nobody comes: it waits its life, the fishing boat comes, and it's said once
  { const R = run(sit); expect(R.end != null && pickedOnce(R) && R.fisherAt && R.fisherAt.at > CASTAWAY.life, `left alone, the castaway should be picked up after ${CASTAWAY.life} s, and the toast said once (${R.said.join(' / ')})`);
    expect(R.fisherAt && Math.hypot(R.fisherAt.x, R.fisherAt.z) < 12, 'the fishing boat should come alongside the sandbar to take them off'); }
  // you come close and sail on
  { const R = run((t, b) => { b.heading = 0; b.speed = t < 30 ? 6 : 10; if (t > 30) b.x = 30; }); expect(R.end != null && pickedOnce(R) && R.fisherAt.at < CASTAWAY.life, 'sailing on should send the fishing boat at once'); }
  // the director sends it on (Sable is coming), and drops it mid-way (you dock, or wreck)
  { const R = run(sit, { leaveAt: 20 }); expect(R.end != null && pickedOnce(R), 'leave() should send the fishing boat'); }
  { // …but not while you are on your way to them: within CASTAWAY.near it waits until you sail off
    let off = false;
    const R = run((t, b) => { if (t < 25) { b.x = 0; b.z = -60; b.speed = 0; } else if (!off) { off = true; b.heading = Math.PI; b.speed = 12; } }, { leaveAt: 20 });
    expect(R.E.picked && R.fisherAt?.at > 25 + (CASTAWAY.near - 60) / 12 - 1, 'leave() while you are close to the sandbar should wait until you have sailed off');
  }
  for (const at of [5, 60, CASTAWAY.life + 5]) {
    const R = run(sit, { stopAt: at });
    expect(R.E.picked && R.E.unsaid && !R.said.includes(T.picked), `stopped at ${at} s, the castaway should count as picked up, with the toast still to say (rescue.js ended)`);
  }
  // taken aboard: sail up slowly, run aground, take them, wade, and sail off; the sand goes under
  for (let who = 0; who < ROSTER.length + 1; who++) {
    let took = false;
    const R = run((t, b, E) => {
      const d = Math.hypot(b.x - E.pos.x, b.z - E.pos.z);
      // in slowly until the sand stops you, then ask them aboard
      if (!took && !E.saidAground) { b.heading = Math.atan2(E.pos.x - b.x, E.pos.z - b.z); b.speed = d > 30 ? 8 : 3; }
      if (!took && E.saidAground && d < CASTAWAY.reach && Math.abs(b.speed) < CASTAWAY.slow) took = E.takeAboard();
      if (took && E.phase !== 'wade' && E.phase !== 'letter') { b.heading = Math.PI; b.speed = 8; }
    }, { who });
    const W = whoAt(who);
    expect(took && R.aground > 0, `${W.id}: the boat should run aground on the sand and stop`);
    expect(R.said.filter((s) => s === T.aground).length === 1, `${W.id}: running aground should be said once`);
    expect(R.end != null, `${W.id}: the sandbar never went under`);
    if (W.letter) expect(pickedOnce(R, T.hermitPicked) && R.E.taken, 'the hermit stays, gives you his letter, and a fishing boat takes him off anyway');
    else expect(R.E.taken && !R.E.picked && !R.said.includes(T.picked) && R.E.wadeK === 1, `${W.id}: taken aboard should wade out to you, and nobody else should come`);
  }
  { const R = run(sit, { stopAt: 1e9 }); const E = R.E; expect(!E.takeAboard(), 'nobody to take aboard once the fishing boat has them'); }

  // the save: somebody aboard survives a reload and anything odd in the record; the wreck never touches it
  const aboard = { next: 3, aboard: { who: 'newlyweds', port: 7, day: 12 }, saved: 2 };
  expect(JSON.stringify(migrate({ sightings: { seen: {}, rescue: aboard } }).sightings.rescue) === JSON.stringify(aboard), 'a reload should keep the castaway aboard, and the count');
  expect(JSON.stringify(migrate({}).sightings.rescue) === JSON.stringify(blankRescue()), 'an old save should have nobody aboard and none saved');
  expect(normalizeRescue({ next: -2, aboard: { who: 'pirate', port: 3 }, saved: 'x' }).aboard === null && normalizeRescue({ next: -2 }).next === 0, 'normalizeRescue should drop a castaway it does not know');
  const game = source[join(SRC, 'game.js')], wreck = game.slice(game.indexOf('  wreck() {'), game.indexOf('  async respawn() {'));
  expect(!/sightings|this\.rescue/.test(wreck) && /d\.sightings = s\.sightings/.test(game) && /rescue: blankRescue\(\)/.test(game), 'game.js: a wreck should leave the castaway aboard, and the save write them out');
  const director = source[join(SRC, 'sea-events.js')], rescue = source[join(SRC, 'rescue.js')];
  expect((director.match(/rescue\?\.ended\(/g) || []).length === 2, "sea-events.js: end() and clear() should both tell rescue.js, so a castaway dropped mid-way is still picked up");
  expect(/on\('respawn'/.test(rescue) && /on\('dock'/.test(rescue), 'rescue.js: they should be carried home by docking there, or by washing up there after a wreck');

  // the reward, and Grandma
  const buoy = paintInfo('emblem', 'lifebuoy');
  expect(buoy?.earn && !isEarned({ sightings: { rescue: { saved: CASTAWAY.buoy - 1 } } }, buoy) && isEarned({ sightings: { rescue: { saved: CASTAWAY.buoy } } }, buoy) && buoyEarned({ sightings: { rescue: { saved: 5 } } }), 'the cork lifebuoy should be earned by the fifth rescue, and not before');
  const { MARK_IDS } = await import('data:text/javascript,' + encodeURIComponent(`export const MARK_IDS = ${JSON.stringify([...source[join(SRC, 'boat', 'marks.js')].matchAll(/^  (\w+)\(g, c\) \{/gm)].map((m) => m[1]))};`));
  expect(MARK_IDS.includes('lifebuoy'), 'boat/marks.js should draw the lifebuoy emblem');
  expect(READY_KEYS.includes('seen:castaway') && NEWS_LINES['seen:castaway']?.says, "Grandma should have her line about the castaway, and it should be news the game can make");
  expect(!happened({ sightings: { seen: { castaway: { n: 2 } } } }).includes('seen:castaway') && happened({ sightings: { rescue: { saved: 1 } } }).includes('seen:castaway'), 'Grandma hears about a castaway you brought home, not one you only saw');
  return { errors, note: `${ROSTER.length} on the roster and a fisherman to ${FISHER_HOMES.length} ports; the sandbar run left alone, sailed past, sent on, dropped 3 ways and taken aboard ${ROSTER.length + 1} times: nobody left` };
}
