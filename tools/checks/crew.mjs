// His old crew (crew-rules.js, crew-text.js; Phase 15.3): every one of the six lives at a real port, before
// the mountain wakes and after; their favour is a quest type the boards already run and can be finished in
// the game's own world, however much of it is charted; their keepsake is a wardrobe piece only they give;
// they have every word they need, in lines as short as Grandma's; they wear real clothes and stand apart on
// his deck; and a save's record of them, from any age of save, comes through clean.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function crew() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const R = await load('crew-rules.js');
  const { CREW, CREW_IDS, STATES, normalizeCrew, mendCrew, favourPlace, homePort, handIn, landable, crewOpen, dealt, found } = R;
  const { CREW_TEXT, CREW_LINES, CREW_PROFILES } = await load('crew-text.js');
  const { STYLES, normalizeProfile } = await load('cosmetics.js');
  const { canHappenAt } = await load('sightings.js');
  const { refitFor, ASHORE_BIOMES } = await load('config.js');
  const { NAMES } = await load('eruption-text.js');
  const { PORTS } = await load('town-styles.js');
  const { normalizeHome, blankHome } = await load('home-news.js');
  const { migrate } = await load('save.js');
  const { world } = await realWorld();
  // the quest types the boards run (quests.js generate)
  const types = JSON.parse(source[join(SRC, 'quests.js')].match(/const types = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));

  expect(CREW.length === 6 && new Set(CREW_IDS).size === 6, 'there should be six of the crew, each once');
  const seenPorts = new Set();
  const where = [];
  for (const label of ['before', 'after']) {
    if (label === 'after') world.applyEruption(true, NAMES);
    const charted = new Set(world.islands.map((I) => I.id));
    for (const M of CREW) {
      const P = homePort(world, M), at = `${M.id} (${label} the mountain wakes)`;
      expect(P?.port && P.dock, `${at}: lives at "${M.port}", which is no port`);
      if (!P) continue;
      if (label === 'before') { expect(PORTS[M.port]?.ready, `${M.id}: ${M.port} has no town for them to live in`); expect(!seenPorts.has(P.id), `${M.id}: two of the crew live at ${P.name}`); seenPorts.add(P.id); }
      expect(types.includes(M.type), `${at}: their favour, ${M.type}, is no quest type the boards run`);
      // the favour, asked with nothing charted and with everything charted
      for (const [how, disc] of [['nothing charted', new Set()], ['all charted', charted]]) {
        const F = favourPlace(world, M, disc), on = `${at}, ${how}`;
        expect(F && F.from === P.id, `${on}: nowhere for their favour to send you`);
        if (!F) continue;
        expect(handIn({ type: M.type, ...F }, M.type === 'deliver' ? world.home.id : P.id), `${on}: the favour isn't handed in where it should be`);
        if (M.type === 'retrieve') {
          const I = world.islands[F.target];
          expect(landable(I) && I.biome === M.biome && ASHORE_BIOMES.has(I.biome) && refitFor(I.biome) >= 0, `${on}: ${I?.name} is no island of theirs to climb`);
        } else if (M.type === 'sighting') {
          const A = F.area;
          for (const dz of [-A.r * 0.7, 0, A.r * 0.7]) expect(canHappenAt(M.kind, A.z + dz), `${on}: no ${M.kind} ever turns up across their circle`);
          expect(world.heightAt(A.x, A.z) < -9, `${on}: their circle is not on open water`);
        } else if (M.type === 'salvage') {
          expect(world.heightAt(F.site.x, F.site.z) < -9 && !world.rockHit(F.site.x, F.site.z, 30), `${on}: the wreck isn't in open water`);
        } else if (M.type === 'chart') {
          const I = world.islands[F.target];
          expect(I && !I.port && I.z < 0, `${on}: ${I?.name} is not an island in the far north`);
          expect(!!F.known === (how === 'all charted'), `${on}: the island should ${how === 'all charted' ? '' : 'not '}be charted already`);
        } else if (M.type === 'deliver') {
          expect(F.target === world.home.id && F.target !== F.from, `${on}: the parcel should go to Port Haven`);
        }
        if (label === 'before' && how === 'nothing charted') where.push(`${M.id} ${Math.round(F.dist)} m`);
      }
    }
    if (label === 'after') world.applyEruption(false);
  }
  // a crew member at Saltmarsh would be found at the camp on Saffron Reach once it has moved
  world.applyEruption(true, NAMES);
  const salt = homePort(world, { port: world.before.A.name });
  expect(salt?.id === world.islands.find((I) => I.camp)?.id, "a home at Saltmarsh isn't found at its camp after the mountain wakes");
  world.applyEruption(false);

  // keepsakes: real wardrobe pieces that only the crew give, one each
  const keep = STYLES.filter((x) => x.source === 'crew').map((x) => x.id);
  for (const M of CREW) expect(keep.includes(M.keepsake), `${M.id}'s keepsake ${M.keepsake} is not a crew piece in the wardrobe`);
  for (const id of keep) expect(CREW.filter((M) => M.keepsake === id).length === 1, `${id} should be given by exactly one of the crew`);

  // words: everything each of them needs, and lines as short as Grandma's
  const blanks = new Set(['captain', 'island', 'dir', 'port', 'name', 'where', 'n']);
  const short = (l, who) => {
    const n = l.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
    if (n > 4 || l.length > 180) errors.push(`${who}: a line runs long (${n} sentences, ${l.length} characters): "${l.slice(0, 50)}..."`);
    if (/[‘’“”]/.test(l)) errors.push(`${who}: curly quotes in "${l.slice(0, 50)}..."`);
    for (const [, b] of l.matchAll(/\{(\w+)\}/g)) if (!blanks.has(b)) errors.push(`${who}: a blank the game doesn't fill, {${b}}`);
  };
  short(CREW_TEXT.cards.says, 'Grandma');
  for (const M of CREW) {
    const L = CREW_LINES[M.id];
    if (!L) { errors.push(`${M.id}: no words in crew-text.js`); continue; }
    for (const k of ['name', 'role', 'where', 'meet', 'title', 'text', 'keep', 'after']) expect(typeof L[k] === 'string' && L[k].trim(), `${M.id}: no ${k} in crew-text.js`);
    expect(Array.isArray(L.story) && L.story.length && L.story.every((s) => s.title && s.text), `${M.id}: no story about him`);
    if (['retrieve', 'salvage', 'deliver'].includes(M.type)) expect(L.item, `${M.id}: nothing to carry (item)`);
    if (M.type === 'chart') expect(L.textKnown, `${M.id}: no words for an island you've charted already (textKnown)`);
    for (const l of [L.meet, L.text, L.textKnown, L.keep, L.after, L.dive, ...(L.story || []).map((s) => s.text)].filter(Boolean)) short(l, M.id);
    // how they look: the wardrobe has everything they wear, and they wear their keepsake
    const p = CREW_PROFILES[M.id], N = p && normalizeProfile(p), [slot, style] = M.keepsake.split(':');
    expect(p, `${M.id}: no profile`);
    if (!p) continue;
    for (const s of ['hat', 'top', 'bottom', 'boots', 'neck', 'extra']) expect(N[s].style === p[s].style && N[s].color === p[s].color, `${M.id}'s ${s} (${p[s].style}, ${p[s].color}) is not in the wardrobe`);
    expect(N.hair.style === p.hair.style && N.skin === p.skin && N.head === p.head, `${M.id}'s hair, skin or head is not one the explorer has`);
    expect(p[slot]?.style === style, `${M.id} should wear their own keepsake`);
  }
  for (const id of Object.keys(CREW_LINES)) expect(CREW_IDS.includes(id), `crew-text.js has words for ${id}, who is not one of the crew`);
  // his deck: each stands apart from the others, on the deck
  for (const A of CREW) {
    expect(Math.abs(A.deck.x) < 1.2 && A.deck.z > -3 && A.deck.z < 3.4, `${A.id} stands off his deck`);
    for (const B of CREW) if (A !== B) expect(Math.hypot(A.deck.x - B.deck.x, A.deck.z - B.deck.z) > 0.7, `${A.id} and ${B.id} stand on each other's toes`);
  }

  // saves: the record, of any age, comes through clean; anyone asked whose favour is gone asks again
  expect(JSON.stringify(normalizeCrew({ hattie: 'done', bram: 'nope', nobody: 'lead', pip: 3 })) === '{"hattie":"done"}', 'normalizeCrew keeps something it should not');
  expect(JSON.stringify(normalizeCrew(null)) === '{}' && JSON.stringify(normalizeCrew('x')) === '{}', 'normalizeCrew of nothing should be nothing');
  const kept = normalizeHome({ ...blankHome(), crew: { wren: 'asked', chips: 'done' } }, {});
  expect(kept.crew.wren === 'asked' && kept.crew.chips === 'done', "a save's crew don't survive the porch's migration");
  const mended = mendCrew({ wren: 'asked', bram: 'asked', chips: 'done' }, [{ crew: 'bram' }]);
  expect(mended.wren === 'lead' && mended.bram === 'asked' && mended.chips === 'done', 'mendCrew should send back to a lead only those whose favour is gone');
  const old = migrate({ v: 1, story: { journals: ['I'] }, home: undefined });
  expect(JSON.stringify(old.home.crew) === '{}', 'an old save should start with no crew');
  const once = migrate({ v: 1, story: { journals: ['I'] }, restore: { open: true, stage: 2 }, home: { ...blankHome(), crew: { hattie: 'asked', ingrid: 'done', x: 'done' } } });
  expect(JSON.stringify(once.home.crew) === '{"hattie":"asked","ingrid":"done"}', `a save's crew should come through clean, not ${JSON.stringify(once.home.crew)}`);
  expect(JSON.stringify(migrate(JSON.parse(JSON.stringify(once))).home.crew) === JSON.stringify(once.home.crew), 'migrating the crew twice changed them');
  // when it opens: with the restoration; and dealt / found
  expect(!crewOpen({}) && !crewOpen({ restore: { open: false, stage: 0 } }) && crewOpen({ restore: { open: true } }) && crewOpen({ restore: { stage: 3 } }), 'the old crew should open with the restoration');
  expect(!dealt({}) && dealt({ pip: 'lead' }) && found({ pip: 'done', wren: 'asked', bram: 'done' }).map((M) => M.id).join() === 'bram,pip', 'dealt / found are wrong');
  expect(STATES.join() === 'lead,asked,done', 'the states should be lead, asked, done');
  return { errors, note: `6 of the crew at ${[...seenPorts].length} ports; their favours ${where.join(', ')} from home; ${keep.length} keepsakes` };
}
