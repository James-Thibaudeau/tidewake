// The festivals' prizes (Phase 28.4, outfit-festival.js): one for each game and nothing else from there, each drawn
// where it is worn; and until the stalls are built (PRIZES_OUT in cosmetics.js) nothing in the game gives one out, lists
// one or counts one, while a save from before them loads as it did.
import { rel, load, files, source, lineOf, GALLERY } from './lib/source.mjs';

export default async function prizes() {
  const errors = [], expect = (ok, what) => { if (!ok) errors.push(what); };
  const { STYLES, SLOTS, FIXED_COLOR, PRIZES_OUT, stylesFor, styleInfo, listed, owns, lockText, normalizeProfile } = await load('cosmetics.js');
  const { GAMES } = await load('festival-rules.js');
  const { SHEETS } = await load('gallery/sheets.js');
  const mine = STYLES.filter((s) => s.source === 'festival');
  for (const [game, { prize }] of Object.entries(GAMES)) expect(mine.filter((s) => s.style === prize).length === 1, `${game} is won for "${prize}", which should be one style from the festival`);
  expect(mine.length === Object.keys(GAMES).length, `${mine.length} styles come from the festival, and there are ${Object.keys(GAMES).length} games`);
  for (const s of mine) {
    expect(s.name && s.hint && lockText(s), `${s.id} has no name or no hint`);
    expect(FIXED_COLOR.has(s.id), `${s.id} is one colour for everybody: it should be in FIXED_COLOR`);
    expect(!owns([], s.slot, s.style) && owns([s.id], s.slot, s.style), `${s.id} should be owned once it is won, and not before`);
    expect(listed([s.id], s), `${s.id} should be listed once you own it`);
    expect(SHEETS.prizes.make({}).cells.some(({ q }) => q[s.slot] === s.style), `the gallery's sheet "prizes" leaves out ${s.id}`);
  }
  if (!PRIZES_OUT) {
    for (const s of mine) {
      expect(s.secret && !listed([], s) && !listed(STYLES.filter((x) => x.source !== 'festival').map((x) => x.id), s), `${s.id} can be seen locked, and there is nowhere to win it yet`);
      // whoever could give one out names it
      for (const f of files) {
        if (f.startsWith(GALLERY) || rel(f).endsWith('src/cosmetics.js')) continue;
        for (const m of source[f].matchAll(new RegExp(`['"\`]${s.id}['"\`]`, 'g'))) errors.push(`${rel(f)}:${lineOf(source[f], m.index)}: names ${s.id}, which nothing may give out yet (PRIZES_OUT in cosmetics.js)`);
      }
    }
    for (const f of files) if (!f.startsWith(GALLERY)) for (const m of source[f].matchAll(/source === 'festival'/g)) errors.push(`${rel(f)}:${lineOf(source[f], m.index)}: picks out the festival's styles, which nothing may give out yet`);
  }
  // an old save's looks are as they were, whatever it wears, and somebody wearing a prize keeps it
  const plain = normalizeProfile(null);
  for (const slot of SLOTS) for (const s of stylesFor(slot)) {
    const p = normalizeProfile({ ...plain, [slot]: { ...plain[slot], style: s.style } });
    expect(p[slot].style === s.style && SLOTS.every((k) => k === slot || p[k].style === plain[k].style), `a save wearing ${s.id} loads with something else on`);
  }
  for (const slot of SLOTS) expect(styleInfo(slot, plain[slot].style)?.source !== 'festival', `a captain with no looks saved starts with a festival's prize on`);
  return { errors, note: `${mine.length} prizes, one a game, drawn and ${PRIZES_OUT ? 'to be won' : 'given out by nothing, listed nowhere'}; every look in an old save as it was` };
}
