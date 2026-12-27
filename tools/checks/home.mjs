// Grandma's porch (home-news.js, home-text.js): every piece of news has her line and every line its
// news; her gifts are real wardrobe pieces knitted by her; and saves of every age come to the porch
// as they should: a fresh one with nothing to tell, an old one with its three newest, a finished one
// with everything, and none told twice.
import { load } from './lib/source.mjs';

export default async function home() {
  const errors = [];
  const { NEWS, NEWS_KEYS, READY_KEYS, GIFTS, happened, toTell, giftDue, blankHome, normalizeHome, OLD_SAVE_NEWS, PER_VISIT } = await load('home-news.js');
  const { NEWS_LINES, GIFT_LINES, PORCH } = await load('home-text.js');
  const { STYLES } = await load('cosmetics.js');
  const { migrate } = await load('save.js');
  if (new Set(NEWS_KEYS).size !== NEWS_KEYS.length) errors.push('a news key is listed twice');
  for (const k of NEWS_KEYS) { const L = NEWS_LINES[k]; if (!L?.did || !L?.says) errors.push(`news ${k}: no line for it in home-text.js`); }
  for (const k of Object.keys(NEWS_LINES)) if (!NEWS_KEYS.includes(k)) errors.push(`home-text.js: a line for ${k}, which is no news`);
  // her lines: two or three short sentences at most (a fragment or two besides), no blanks left over, plain apostrophes
  const lines = [...Object.values(NEWS_LINES).map((L) => L.says), ...Object.values(GIFT_LINES).map((G) => G.says), PORCH.first.says, ...PORCH.away, ...PORCH.quiet, PORCH.more];
  // (approved as they stand, five short sentences each: docs/far-sea-text.md lines 86 and 91)
  const five = [NEWS_LINES['far:crossed'].says, NEWS_LINES['far:harbor'].says];
  for (const l of lines) {
    const n = l.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
    if (n > (five.includes(l) ? 5 : 4) || l.length > 180) errors.push(`her line runs long (${n} sentences, ${l.length} characters): "${l.slice(0, 50)}..."`);
    if (/[\u2018\u2019\u201c\u201d]/.test(l)) errors.push(`curly quotes in "${l.slice(0, 50)}..."`);
    if (/\{(?!captain\}|n\}|island\}|harbor\}|flower\})\w+\}/.test(l)) errors.push(`a blank the game doesn't fill in "${l.slice(0, 50)}..."`);
  }
  const knitted = STYLES.filter((s) => s.source === 'grandma').map((s) => s.id);
  for (const G of GIFTS) {
    if (!knitted.includes(G.id)) errors.push(`gift ${G.id}: not a wardrobe piece of Grandma's (source 'grandma')`);
    if (!GIFT_LINES[G.id]?.says) errors.push(`gift ${G.id}: nothing for her to say`);
  }
  for (const id of knitted) if (!GIFTS.some((G) => G.id === id)) errors.push(`${id} is knitted by Grandma but she never gives it`);
  // three saves: fresh, the middle of the story, and everything done
  const fresh = { story: { journals: [] }, rival: { chapter: 0, flags: {} }, sightings: { seen: {} }, stats: { wrecks: 0 }, upgrades: {}, wardrobe: [], eruption: { stage: 'none' }, home: blankHome() };
  const middle = { story: { chapter: 4, journals: ['I', 'II', 'III'] }, rival: { chapter: 2, flags: { met: true } }, sightings: { seen: { whale: { n: 2 }, dolphins: { n: 1 } } },
    stats: { wrecks: 3 }, upgrades: { hull: 2 }, wardrobe: ['hat:flowerCrown'], eruption: { stage: 'none' } };
  const all = { story: { chapter: 10, journals: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] }, rival: { chapter: 8, flags: { met: true } },
    sightings: { seen: Object.fromEntries(['whale', 'dolphins', 'turtles', 'bottle', 'castaway', 'bloom', 'iceberg', 'aurora', 'waterspout', 'ghostShip', 'archCrabs', 'eye'].map((k) => [k, { n: 1 }])), rescue: { saved: 1 }, penpal: { read: true, stage: 7 } },
    stats: { wrecks: 9 }, upgrades: { hull: 5 }, wardrobe: ['hat:flowerCrown', 'hat:souwester', 'hat:circlet', 'hat:goggles', 'hat:furHood'], eruption: { stage: 'done' }, yeti: { stage: 'told', best: 0 },
    dive: { tier: 3, told: {}, sites: { deep: { seen: true, visited: true, chest: false, piece: false, coins: [] } } },
    home: { noted: { 'first:rogue': 4, 'first:finale': 9 }, crew: { hattie: 'done', bram: 'done', wren: 'done', chips: 'done', ingrid: 'done', pip: 'done' } } };
  all.restore = { stage: 7 }; // (grandfather's ship, launched: restore-rules.js; his old crew all found, crew-rules.js)
  if (happened(fresh).length) errors.push(`a fresh save has news already: ${happened(fresh).join(', ')}`);
  const mid = happened(middle), want = ['journal:I', 'first:wreck', 'seen:dolphins', 'seen:whale', 'journal:II', 'sable:met', 'journal:III', 'walk:grove'];
  if (mid.join() !== want.join()) errors.push(`the middle of the story should be news of ${want.join(', ')}, not ${mid.join(', ')}`);
  const done = happened(all);
  for (const k of READY_KEYS) if (!done.includes(k)) errors.push(`a finished save never tells her ${k}`);
  for (const n of NEWS) if (n.ready === false && done.includes(n.key)) errors.push(`${n.key} is news before the game can make it`);
  // an old save: everything that happened but the three newest is told already, and migrating again changes nothing
  for (const [label, d] of [['middle', middle], ['finished', all]]) {
    const old = structuredClone(d); delete old.home;
    const noted = d.home?.noted;
    const m = migrate({ ...old, home: undefined });
    const left = toTell(m), was = happened({ ...old, home: { noted } });
    if (label === 'middle' && (left.length !== OLD_SAVE_NEWS || left.join() !== mid.slice(-OLD_SAVE_NEWS).join())) errors.push(`an old save should have its ${OLD_SAVE_NEWS} newest to tell, not ${left.join(', ')}`);
    if (label === 'finished' && left.length !== Math.min(OLD_SAVE_NEWS, was.length)) errors.push(`an old finished save should have ${OLD_SAVE_NEWS} to tell, not ${left.length}`);
    if (m.home.lastDay !== 0 || m.home.gifts.length) errors.push(`${label}: an old save's porch should start long away and with no gifts`);
    const once = JSON.stringify(m);
    if (once !== JSON.stringify(migrate(JSON.parse(once)))) errors.push(`${label}: migrating the porch twice changed the save`);
  }
  const kept = normalizeHome({ lastDay: 7, told: ['journal:I', 3], gifts: ['hat:bobble'], noted: { 'first:rogue': 2 }, taught: true }, middle);
  if (kept.lastDay !== 7 || kept.told.join() !== 'journal:I' || kept.gifts.join() !== 'hat:bobble' || !kept.noted['first:rogue'] || !kept.taught) errors.push('migrate changed a porch that was already there');
  // her gifts come at 5, 15 and 30 told, and the shawl only once everything there is has been told; each once
  const H = { ...blankHome(), noted: all.home.noted, crew: all.home.crew }, given = [];
  let visits = 0;
  while (toTell({ ...all, home: H }).length && visits < 100) {
    visits++;
    H.told.push(...toTell({ ...all, home: H }).slice(0, PER_VISIT));
    const G = giftDue(H);
    if (G) { given.push(`${G.id}@${H.told.length}`); H.gifts.push(G.id); }
  }
  let G;
  while ((G = giftDue(H))) { given.push(`${G.id}@${H.told.length}`); H.gifts.push(G.id); }
  const wantGifts = GIFTS.map((g) => g.id);
  if (given.map((x) => x.split('@')[0]).join() !== wantGifts.join()) errors.push(`her gifts came as ${given.join(', ')}, expected ${wantGifts.join(', ')} in order`);
  if (H.told.length !== new Set(H.told).size) errors.push('she was told something twice');
  return { errors, note: `${NEWS_KEYS.length} pieces of news (${READY_KEYS.length} the game can make today), ${Object.keys(NEWS_LINES).length} lines; a finished captain tells her everything in ${visits} visits and gets ${given.join(', ')}` };
}
