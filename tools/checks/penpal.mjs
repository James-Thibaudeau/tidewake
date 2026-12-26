// The pen pal (pen-pal-rules.js, pen-pal.js): every topic Grandma's news can offer
// has words (or falls back to the line for anything); the six letters come in
// order, each answering what you told them, on their day and no sooner; the
// meeting at Lanternfall is at night; the notes put Lanternfall's first and never
// show one twice before the rest; old saves that read the note get the card; and
// the director still sends one thing at a time (the answer is a bottle).
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function penpal() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const R = await load('pen-pal-rules.js');
  const { PEN_PAL: T } = await load('pen-pal-text.js');
  const { PENPAL } = await load('config.js');
  const { NEWS_KEYS, READY_KEYS, happened } = await load('home-news.js');
  const { NEWS_LINES } = await load('home-text.js');
  const { BOTTLES, SIGHTINGS } = await load('story-text.js');
  const { LOG, eventWeights, applyPenPal } = await load('sightings.js');
  const { paintInfo, isEarned, liveryFor } = await load('paints.js');
  const { migrate } = await load('save.js');

  // what you can tell them: every piece of news is a topic with words, but the letters themselves
  let fallback = 0;
  for (const k of NEWS_KEYS) {
    const t = R.topicOf(k);
    if (k.startsWith('penpal:')) { expect(t === null, `${k} should never be a letter's topic`); continue; }
    expect(t && T.topics[t]?.about && T.topics[t].wrote, `news ${k} (topic ${t}) has nothing to tell Ollie in pen-pal-text.js`);
    if (t && !T.topics[t]?.answer) fallback++;
  }
  expect(typeof T.anything === 'string' && T.anything, 'PEN_PAL.anything: the answer that fits anything is missing');
  for (const t of R.SPARE) expect(T.topics[t]?.answer, `the spare topic ${t} needs an answer`);
  expect(['whale', 'arch', 'sable'].every((t) => T.topics[t]?.answer), 'the whale, the arch and Sable should each have an answer of their own');
  expect(T.letters.length === PENPAL.letters && T.signs.length === PENPAL.letters && T.replies.length === PENPAL.letters, `six letters: ${PENPAL.letters} of Ollie's lines, signatures and your replies`);
  expect(T.signs[0] === 'Ollie (7)' && T.signs.some((s) => s === 'Ollie (8). I had a birthday.'), 'Ollie signs "Ollie (7)", and later "Ollie (8). I had a birthday."');
  expect(/at night/.test(T.letters[PENPAL.letters - 1]) && /harbor/.test(T.letters[PENPAL.letters - 1]), 'the sixth letter asks you to the harbor at night');
  expect(/four coins and a button/.test(T.letters.join(' ')) && /swim/.test(T.letters.join(' ')), 'Ollie saves up (four coins and a button) and learns to swim');
  const noPronoun = [...T.letters, ...T.signs, T.quest.title, T.quest.text, T.notYet, T.board.text, ...T.cards.map((c) => c.text), T.card.invited, T.card.met, T.reward.text];
  for (const l of noPronoun) expect(!/\b(he|she|him|her|his|hers)\b/i.test(l), `the text should need no pronoun for Ollie: "${l.slice(0, 50)}..."`);
  for (const l of [...Object.values(T.topics).flatMap((x) => [x.wrote, x.answer].filter(Boolean)), ...T.letters, ...T.replies]) {
    expect(l.length <= 140 && !/[‘’“”]/.test(l), `a letter's line runs long or has curly quotes: "${l.slice(0, 50)}..."`);
  }

  // the six letters, start to finish, on a save with some news
  const d = { story: { journals: ['I', 'II'] }, rival: { chapter: 1, flags: { met: true } }, sightings: { seen: { whale: { n: 1 }, dolphins: { n: 2 } } }, stats: { wrecks: 1 }, upgrades: {}, wardrobe: [], eruption: { stage: 'none' } };
  const rec = R.blankPenPal();
  d.sightings.penpal = rec;
  expect(R.phase(rec) === 'none' && !R.write(rec, 'whale'), 'nothing to write before the note is read');
  rec.read = true;
  expect(R.phase(rec) === 'write', 'once the note is read, the card offers to write back');
  expect(R.choices(rec, d).join() === 'sable,journal,whale', `the card should offer your newest news first (Sable, the journals, the whale), not ${R.choices(rec, d).join()}`);
  let day = 3;
  const toldAll = [];
  for (let k = 1; k <= PENPAL.letters; k++) {
    const offer = R.choices(rec, d);
    expect(offer.length === 3 && new Set(offer).size === 3, `letter ${k}: three things to tell, not ${offer.join()}`);
    expect(!offer.some((t) => toldAll.includes(t)) || toldAll.length + 3 > Object.keys(T.topics).length, `letter ${k}: offered something you already wrote about (${offer.join()})`);
    const topic = offer[0], mine = R.write(rec, topic);
    toldAll.push(topic);
    expect(mine?.length === 2 && mine[0] === T.topics[topic].wrote && mine[1] === T.replies[k - 1], `letter ${k}: your letter should be two lines, what you told and the answer to their last question`);
    expect(!R.write(rec, offer[1]), `letter ${k}: only one letter at a time`);
    expect(R.phase(rec) === 'aboard' && !R.answerDue(rec, day + 99), `letter ${k}: no answer before your letter goes over the side`);
    expect(R.throwLetter(rec, day) && !R.throwLetter(rec, day), `letter ${k}: it goes over the side once, when you set sail`);
    expect(R.phase(rec) === 'sea' && !R.answerDue(rec, day + PENPAL.days - 1) && R.answerDue(rec, day + PENPAL.days), `letter ${k}: the answer is due ${PENPAL.days} days later, and not before`);
    expect(R.bottleBoost(rec, day) === 1 && R.bottleBoost(rec, day + PENPAL.days) === PENPAL.boost, `letter ${k}: bottles are ${PENPAL.boost}x likelier only while the answer is due`);
    expect(R.answer(rec, day + 1) === null, `letter ${k}: answer() before it is due should find nothing`);
    day += PENPAL.days;
    const L = R.answer(rec, day);
    expect(L && L.lines[0] === (T.topics[topic].answer || T.anything) && L.lines[1] === T.letters[k - 1] && L.sign === T.signs[k - 1], `letter ${k}: Ollie should answer what you told them, then say their own news`);
    expect(rec.stage === k && L.invite === (k === PENPAL.letters), `letter ${k}: stage ${rec.stage}, and only the sixth asks you to come`);
    expect(happened(d).includes('penpal:wrote'), `letter ${k}: Grandma should hear you are writing letters`);
    day += 1;
  }
  expect(R.phase(rec) === 'invited' && R.choices && !R.write(rec, 'stars'), 'after six letters there is no seventh to write: you are asked to Lanternfall');
  expect(R.meeting(rec, 'Brightwater', 1) === null && R.meeting(rec, R.LANTERNFALL, 0.2) === 'day' && R.meeting(rec, R.LANTERNFALL, PENPAL.dusk) === 'meet', 'you meet at Lanternfall, and only at night');
  const flag = paintInfo('flag', 'drawing');
  expect(flag?.earn && !isEarned({ sightings: { penpal: { ...rec } } }, flag), "Ollie's drawing isn't yours before you meet");
  expect(R.meet(rec) && !R.meet(rec) && rec.stage === R.MET && R.phase(rec) === 'met', 'you meet once');
  expect(isEarned(d, flag) && R.drawingEarned(d), "meeting earns Ollie's drawing, a flag for the paint yard");
  expect(liveryFor({ flag: 'drawing' })?.flagLook?.pattern === 'drawing' && /pattern === 'drawing'\) drawCrayonShip/.test(source[join(SRC, 'boat', 'marks.js')]), 'the boat should draw the crayon ship on its flag');
  expect(happened(d).includes('penpal:met') && READY_KEYS.includes('penpal:wrote') && READY_KEYS.includes('penpal:met') && NEWS_LINES['penpal:wrote']?.says, "Grandma's two lines about the pen pal should be live");

  // the notes: Lanternfall's first, then the rest in order, then round again past it; never one twice before all are read
  expect(/Lanternfall\. Please write back/.test(BOTTLES.notes[0]), "the Lanternfall note should be the first in BOTTLES.notes");
  const readNotes = (pal, notes, n) => { const out = []; for (let i = 0; i < n; i++) { const N = R.nextNote(pal, notes, BOTTLES.notes.length); if (N.pal) pal.read = true; out.push(N.index); notes = N.notes; } return out; };
  const N = BOTTLES.notes.length;
  { const seq = readNotes(R.blankPenPal(), 0, N + 3); expect(seq.slice(0, N).join() === [...Array(N).keys()].join() && !seq.slice(N).includes(0), `a new save reads the notes in order, Lanternfall's first and once: ${seq.join()}`); }
  // an old save, read n notes in the old order (Lanternfall's was the third)
  const OLD = [1, 2, 0, 3, 4, 5, 6];
  for (let n = 0; n <= N + 2; n++) {
    const m = migrate({ sightings: { seen: n ? { bottle: { n: n * 2, day: 4, notes: n } } : {} } });
    const pal = m.sightings.penpal, had = OLD.slice(0, Math.min(n, N));
    expect(pal.read === had.includes(0), `an old save that read ${n} notes should ${had.includes(0) ? '' : 'not '}have read Lanternfall's`);
    if (pal.read) expect(R.phase(pal) === 'write' && m.sightings.seen.penpal?.n === 1, `an old save that read ${n} notes gets the card to write back, and a letter in the log`);
    const notes = m.sightings.seen.bottle?.notes || 0, next = readNotes(structuredClone(pal), notes, N - had.length);
    if (n < N) expect(new Set([...had, ...next]).size === N, `an old save that read ${n} notes should read every other note before any again (${had.join()} then ${next.join()})`);
    expect(JSON.stringify(migrate(structuredClone(m)).sightings) === JSON.stringify(m.sightings), `migrating an old save (${n} notes) twice should change nothing`);
  }
  // a reload mid-way keeps the letter at sea; junk is dropped
  const mid = { read: true, stage: 3, topic: 'whale', due: 9, told: ['whale', 'gulls'] };
  expect(JSON.stringify(migrate({ sightings: { seen: {}, penpal: mid } }).sightings.penpal) === JSON.stringify(mid), 'a reload should keep the letter at sea and the count');
  expect(JSON.stringify(migrate({}).sightings.penpal) === JSON.stringify(R.blankPenPal()), 'a fresh save has no pen pal');
  const junk = R.normalizePenPal({ stage: 40, topic: 'pirates', due: -3, told: ['x', 'whale'] });
  expect(junk.stage === R.MET && junk.topic === null && junk.told.join() === 'whale', 'normalizePenPal should drop what it does not know');

  // the director: the answer is a bottle like any other, only likelier while it is due
  const W = eventWeights({ z: 0, night: 0, weather: 'clear', chapter: 3 }), base = { ...W };
  applyPenPal(W, mid, 9);
  expect(W.bottle === base.bottle * PENPAL.boost && Object.keys(W).every((k) => k === 'bottle' || W[k] === base[k]), 'while an answer is due, only bottles should be likelier');
  const storm = eventWeights({ z: 0, night: 0, weather: 'storm', chapter: 3 }); applyPenPal(storm, mid, 9);
  expect(storm.bottle === 0, 'a due answer should not make a bottle where none can turn up');
  const director = source[join(SRC, 'sea-events.js')], game = source[join(SRC, 'pen-pal.js')];
  expect(/applyPenPal\(w, this\.game\.penPal\.R/.test(director) && /penPal\?\.answerNow\(\)/.test(director), 'sea-events.js: the boost in weights(), and the answer read from the bottle in openBottle()');
  expect(!/\.spawn\(|seaEvents\.live\s*=/.test(game), 'pen-pal.js should never put anything on the sea itself: the director sends one thing at a time');
  expect(LOG.includes('penpal') && SIGHTINGS.penpal?.name === 'Pen pal', 'the pen pal should have a card in the Sightings log');
  // (every card in the log has its picture, or the Sightings tab can't open: ui/icons.js SIGHTING_ART)
  const icons = source[join(SRC, 'ui', 'icons.js')], art = icons.slice(icons.indexOf('export const SIGHTING_ART'));
  for (const k of LOG) expect(new RegExp(`^  ${k}: \\(seen\\)`, 'm').test(art), `ui/icons.js: SIGHTING_ART.${k} is missing, and the Sightings tab won't open`);
  return { errors, note: `${NEWS_KEYS.length} pieces of news as ${new Set(NEWS_KEYS.map(R.topicOf).filter(Boolean)).size} topics (${fallback} answered by the line for anything), six letters on paper, ${N + 3} old saves` };
}
