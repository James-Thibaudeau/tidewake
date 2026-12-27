// The pen pal's rules (Phase 16.3): a child at Lanternfall wrote a note and put
// it in the sea, and now you can write back. This file holds what can be
// told (your newest news, from Grandma's news keys), your letter, when the answer
// can wash up, Ollie's answers in order, the meeting at Lanternfall, and the
// save's record. Pure: no three.js and no DOM, so tools/check.mjs can run it in
// Node. The words are pen-pal-text.js; the game's side (the card, the bottle over
// the side, the answer in the director's next bottle, the meeting) is pen-pal.js.
//
// state.sightings.penpal = {
//   read,    the note in the bottle has been read (it is the first note there is)
//   stage,   Ollie's answers you have had, 0-6; 7 = you have met
//   topic,   what your letter at sea is about (a topic of pen-pal-text.js), or null: no letter out
//   due,     the day its answer can wash up; 0 while the letter is still aboard
//   told,    the topics you have written about, so the card offers new ones
// }
import { PENPAL } from './config.js';
import { happened } from './home-news.js';
import { PEN_PAL } from './pen-pal-text.js';

export const MET = PENPAL.letters + 1;
// something to tell when there is little news
export const SPARE = ['gulls', 'stars', 'rain'];
// Grandma's news keys that are about the letters themselves, and so never a letter's topic
const OWN = (key) => key.startsWith('penpal:');

// past the edge of the chart: what each piece of that news is to a pen pal (each five names, and the finished map: the names)
const FAR_TOPICS = { crossed: 'edge', cairn: 'hisCairn', russet: 'russet', stores: 'stores', north: 'springs', south: 'lamps', harbor: 'farHarbor', house: 'hillHouse' };

/** The topic a piece of Grandma's news is (several news keys can be one topic), or null. */
export function topicOf(key) {
  if (OWN(key)) return null;
  const [kind, what] = key.split(':');
  if (kind === 'journal') return 'journal';
  if (kind === 'walk') return what === 'arch' ? 'arch' : what;
  if (kind === 'seen') return what === 'archCrabs' ? 'arch' : what;
  if (kind === 'sable') return what === 'kraken' ? 'kraken' : 'sable';
  if (kind === 'ship') return 'ship';
  if (kind === 'eruption') return 'eruption';
  if (kind === 'crew') return 'crew';
  if (kind === 'flowers') return 'flowers';
  if (kind === 'yeti') return 'yeti';
  if (kind === 'far') return FAR_TOPICS[what] || 'names';
  if (kind === 'dive') return what === 'deep' ? 'deep' : 'dive';
  if (key === 'first:wreck') return 'wreck';
  if (key === 'first:rogue') return 'rogue';
  if (key === 'first:hull5') return 'hull';
  if (key === 'first:finale') return 'finale';
  return null;
}

// ------------------------------------------------------------------ the save
export const blankPenPal = () => ({ read: false, stage: 0, topic: null, due: 0, told: [] });

/** The record, from a save of any age. */
export function normalizePenPal(p) {
  const out = blankPenPal();
  if (!p || typeof p !== 'object') return out;
  const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  out.read = !!p.read;
  out.stage = Math.min(MET, n(p.stage));
  if (out.stage > 0) out.read = true;
  out.told = Array.isArray(p.told) ? p.told.filter((t) => PEN_PAL.topics[t]) : [];
  if (out.read && out.stage < PENPAL.letters && PEN_PAL.topics[p.topic]) { out.topic = p.topic; out.due = n(p.due); }
  return out;
}

/**
 * A save from before the pen pal, whose bottles' notes came in the old order
 * (Lanternfall's was the third): the record, and the notes count in the new order,
 * where Lanternfall's is the first. Read three or more, and you have read it; read
 * one or two, and the count moves on one so the note after them comes next (the
 * Lanternfall note still comes first: penPalNote).
 */
export function fromOldSave(notes = 0) {
  const n = Number.isFinite(notes) && notes > 0 ? Math.floor(notes) : 0;
  const rec = blankPenPal();
  rec.read = n >= 3;
  return { rec, notes: n >= 1 && n < 3 ? n + 1 : n };
}

// ------------------------------------------------------------------ the note
const NOTES = 7; // how many notes there are (story-text.js BOTTLES.notes); the game passes the real count
/**
 * Which note the next bottle holds (the notes come in order; Lanternfall's is the
 * first). Returns { index, notes } where `notes` is the count afterwards. Until it
 * is read, it comes next whatever the count says (an old save); once you are
 * writing to each other it isn't found again.
 */
export function nextNote(rec, notes = 0, count = NOTES) {
  if (!rec.read) return { index: 0, notes: Math.max(notes, 1), pal: true };
  let k = notes;
  if (k % count === 0) k++; // round again: past Lanternfall's
  return { index: k % count, notes: k + 1, pal: false };
}

// ------------------------------------------------------------------ writing back
/** Where the pen pal is: 'none' | 'write' | 'aboard' | 'sea' | 'invited' | 'met'. */
export function phase(rec) {
  if (!rec?.read) return 'none';
  if (rec.stage >= MET) return 'met';
  if (rec.stage >= PENPAL.letters) return 'invited';
  if (!rec.topic) return 'write';
  return rec.due ? 'sea' : 'aboard';
}

/**
 * Three things to tell them: your newest news first (Grandma's keys, as topics),
 * none you have written about before, then something from SPARE. `d` is the save.
 */
export function choices(rec, d, n = 3) {
  const told = new Set(rec.told), out = [];
  const add = (t) => { if (t && PEN_PAL.topics[t] && !told.has(t) && !out.includes(t) && out.length < n) out.push(t); };
  for (const key of happened(d).reverse()) add(topicOf(key));
  for (const t of SPARE) add(t);
  // (written about everything: the gulls again, the stars again)
  for (const t of SPARE) if (out.length < n && !out.includes(t)) out.push(t);
  return out;
}

/** Your letter: two lines, what you tell them and the answer to what they asked last. */
export function yourLetter(stage, topic) {
  return [PEN_PAL.topics[topic]?.wrote || PEN_PAL.topics.stars.wrote, PEN_PAL.replies[Math.min(stage, PEN_PAL.replies.length - 1)]];
}

/** Write about `topic`. Returns your letter, or null if there is no letter to write now. */
export function write(rec, topic) {
  if (phase(rec) !== 'write' || !PEN_PAL.topics[topic]) return null;
  rec.topic = topic;
  rec.due = 0;
  if (!rec.told.includes(topic)) rec.told.push(topic);
  return yourLetter(rec.stage, topic);
}

/** Over the side when you set sail: the answer can wash up `PENPAL.days` later. Returns true if one went. */
export function throwLetter(rec, day) {
  if (phase(rec) !== 'aboard') return false;
  rec.due = Math.max(1, day || 1) + PENPAL.days;
  return true;
}

/** Is the answer out there? (The director's next bottle is theirs.) */
export const answerDue = (rec, day) => phase(rec) === 'sea' && (day || 1) >= rec.due;
/** How much likelier bottles are now: PENPAL.boost while an answer is due. */
export const bottleBoost = (rec, day) => (answerDue(rec, day) ? PENPAL.boost : 1);

/** Ollie's letter number `k` (1-6) to what you told them: { lines, sign, invite }. */
export function theirLetter(k, topic) {
  const i = Math.max(1, Math.min(PENPAL.letters, k)) - 1;
  return { lines: [PEN_PAL.topics[topic]?.answer || PEN_PAL.anything, PEN_PAL.letters[i]], sign: PEN_PAL.signs[i], invite: i === PENPAL.letters - 1 };
}

/** The answer washes up: read it. Returns their letter, or null if none was due. */
export function answer(rec, day) {
  if (!answerDue(rec, day)) return null;
  const L = theirLetter(rec.stage + 1, rec.topic);
  rec.stage++;
  rec.topic = null;
  rec.due = 0;
  return L;
}

// ------------------------------------------------------------------ the meeting
export const LANTERNFALL = 'Lanternfall';
/** Docking at `port` (its name) with the night this dark (0-1): 'meet', 'day' (come back at night) or null. */
export function meeting(rec, port, night) {
  if (phase(rec) !== 'invited' || port !== LANTERNFALL) return null;
  return night >= PENPAL.dusk ? 'meet' : 'day';
}
export function meet(rec) { if (phase(rec) === 'invited') { rec.stage = MET; return true; } return false; }

/** Ollie's drawing, the flag at the paint yard (paints.js). */
export const drawingEarned = (state) => (state?.sightings?.penpal?.stage || 0) >= MET;
