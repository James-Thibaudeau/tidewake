// Saves of any age migrate to the current shape, and migrating twice changes nothing. Settings from before a switch was added get it as it starts.
import { load } from './lib/source.mjs';

export default async function save() {
  const errors = [];
  const { migrate, loadSettings } = await load('save.js');
  const { SAVE_VERSION } = await load('config.js');
  const v1 = { v: 1, banked: 240, cargo: 0, health: 80, upgrades: { sail: 1 }, discovered: [0, 3], savePort: 0 };
  const cases = { empty: {}, v1, garbage: { quests: 7, story: 'x', rival: null, hold: {}, wardrobe: 'hat', ashore: null } };
  const objects = { quests: ['active', 'done', 'boards', 'pinned', 'reports'], story: ['chapter', 'journals', 'flags', 'seenCards'], rival: ['chapter', 'wins', 'losses', 'flags', 'log'], ashore: [], sightings: ['seen', 'miss', 'chain'], fireworks: ['rocket', 'special', 'finale', 'cheered'], yeti: ['stage', 'tries', 'best'] };
  const arrays = ['wardrobe', 'hold', 'paints'];
  for (const [label, input] of Object.entries(cases)) {
    const d = migrate(structuredClone(input));
    if (!d) { errors.push(`${label}: migrate returned null`); continue; }
    if (d.v !== SAVE_VERSION) errors.push(`${label}: v is ${d.v}, expected ${SAVE_VERSION}`);
    if (!('profile' in d)) errors.push(`${label}: missing profile`);
    for (const key of arrays) if (!Array.isArray(d[key])) errors.push(`${label}: ${key} is not an array`);
    for (const [key, fields] of Object.entries(objects)) {
      if (!d[key] || typeof d[key] !== 'object') { errors.push(`${label}: ${key} is not an object`); continue; }
      for (const k of fields) if (!(k in d[key])) errors.push(`${label}: missing ${key}.${k}`);
    }
    const once = JSON.stringify(d);
    if (once !== JSON.stringify(migrate(JSON.parse(once)))) errors.push(`${label}: migrating twice changed the save`);
    for (const k of ['banked', 'cargo', 'health', 'upgrades', 'discovered', 'savePort']) {
      if (JSON.stringify(d[k]) !== JSON.stringify(input[k])) errors.push(`${label}: migrate changed ${k}`);
    }
  }
  if (migrate(null) !== null || migrate('x') !== null) errors.push('migrate should return null for a non-object');
  // a save from before Sable's log was kept gets what was said in the encounters behind it
  for (const chapter of [0, 3, 6, 8]) {
    const log = migrate({ profile: { name: 'Wren' }, rival: { chapter } }).rival.log;
    const want = Math.min(chapter, 6) + (chapter >= 6) + (chapter >= 7) + (chapter >= 8);
    if (log.length !== want) errors.push(`rival chapter ${chapter}: ${log.length} log entries, expected ${want}`);
    if (log.some((e) => !e.title || !e.lines.length || e.lines.some((l) => /\{\w+\}/.test(l)))) errors.push(`rival chapter ${chapter}: a log entry is untitled, empty or unfilled`);
  }
  // crabs reported before the Sightings log was kept go in it; a log already there is left alone
  const crabbed = migrate({ quests: { reports: { archCrabs: { state: 'done', port: 4, day: 6 } } } }).sightings.seen.archCrabs;
  if (crabbed?.n !== 1 || crabbed.day !== 6) errors.push('a save with the crabs reported should have them in the Sightings log');
  const kept = migrate({ sightings: { seen: { whale: { n: 3, day: 2, near: 'x' } }, miss: { ghostShip: 4 }, chain: { stage: 2, island: 31 } } }).sightings;
  if (kept.seen.whale?.n !== 3 || kept.miss.ghostShip !== 4 || kept.chain?.island !== 31) errors.push('migrate changed the Sightings log');
  // the paint yard: a livery always has every part; Sable's crimson dye, once a toggle, becomes a sail cloth
  const { PART_IDS } = await load('paints.js');
  for (const [label, input] of Object.entries(cases)) {
    const L = migrate(structuredClone(input)).livery;
    if (!L || PART_IDS.some((k) => L[k] !== null)) errors.push(`${label}: the livery should be every part as built`);
  }
  const dyed = migrate({ rival: { chapter: 8, flags: { dye: true, dyeOn: true } } });
  if (dyed.livery.sail !== 'crimson' || 'dyeOn' in dyed.rival.flags) errors.push('a save with the crimson dye on should wear crimson sails, and lose the old toggle');
  const off = migrate({ rival: { chapter: 8, flags: { dye: true, dyeOn: false } } });
  if (off.livery.sail !== null || !off.rival.flags.dye) errors.push('a save with the crimson dye off should keep its sails (and its gift)');
  const odd = migrate({ paints: ['paint:plum', 3], livery: { hull: 'plum', sail: 'plum', figurehead: 'owl', mast: 'gold' } });
  if (odd.paints.length !== 1 || odd.livery.hull !== 'plum' || odd.livery.sail !== null || odd.livery.figurehead !== 'owl' || 'mast' in odd.livery) errors.push('migrate should keep good paints and drop what doesn\'t fit its part');
  // fireworks in the hold: none in an old save; a save's own counts are kept, within what the hold takes
  for (const [label, input] of Object.entries(cases)) {
    const F = migrate(structuredClone(input)).fireworks;
    if (F.rocket || F.special || F.finale || F.cheered.length) errors.push(`${label}: an old save should have no fireworks`);
  }
  const stocked = migrate({ fireworks: { rocket: 12, special: 3, finale: 1, cheered: [0, 4, 4, 'x'] } }).fireworks;
  if (stocked.rocket !== 12 || stocked.special !== 3 || stocked.finale !== 1 || stocked.cheered.join() !== '0,4') errors.push('migrate changed the fireworks in the hold');
  const over = migrate({ fireworks: { rocket: 99, special: -2, finale: 'lots' } }).fireworks;
  if (over.rocket !== 40 || over.special !== 0 || over.finale !== 0) errors.push('migrate should hold fireworks to what the hold takes');
  // the Yeti (state.yeti, ashore/yeti-rules.js): an old save has never heard of him; freed stays freed through a reload,
  // with its best try; a try's knock-outs are never kept; nonsense is made good
  {
    const before = migrate({ profile: { name: 'Wren' } }).yeti;
    if (before.stage !== 'none' || before.tries !== 0 || before.best !== null) errors.push(`a save from before the Yeti: ${JSON.stringify(before)}, expected stage none, no tries, no best`);
    const kept = migrate(JSON.parse(JSON.stringify(migrate({ yeti: { stage: 'freed', tries: 2, best: 1 } })))).yeti;
    if (kept.stage !== 'freed' || kept.best !== 1) errors.push(`a save with him freed came back as ${JSON.stringify(kept)}`);
    if (kept.tries !== 0) errors.push('a try\'s knock-outs were kept in the save');
    if (migrate({ yeti: { stage: 'told', best: 0 } }).yeti.best !== 0) errors.push('freed without a hit should keep its best of 0');
    const bad = migrate({ yeti: { stage: 'angry', tries: -3, best: 99 } }).yeti;
    if (bad.stage !== 'none' || bad.best !== null) errors.push(`a broken record came back as ${JSON.stringify(bad)}`);
    if (migrate({ yeti: { stage: 'heard', best: 2 } }).yeti.best !== null) errors.push('a best before he is freed should not be kept');
  }
  // the settings (kept apart from the save): what the player chose stays, and a switch they have never seen is as it starts
  {
    const stored = (raw) => { Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => raw }, configurable: true }); return loadSettings(); };
    const old = stored(JSON.stringify({ quality: 'ultra', sound: false, music: true, musicVol: 0.5, effects: true }));
    if (old.quality !== 'ultra' || old.sound !== false || old.musicVol !== 0.5) errors.push(`settings from before motion blur lost what was chosen: ${JSON.stringify(old)}`);
    if (old.blur !== true) errors.push(`settings from before motion blur have it ${old.blur}: it starts on`);
    if (stored(JSON.stringify({ blur: false })).blur !== false) errors.push('motion blur switched off comes back on');
    for (const raw of [null, '{oops']) if (stored(raw).blur !== true || !stored(raw).quality) errors.push(`settings stored as ${raw} don't load as they start`);
    delete globalThis.localStorage;
  }
  return { errors, note: `${Object.keys(cases).length} saves; the Yeti's record; the settings` };
}
