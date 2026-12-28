// localStorage persistence. Every access is guarded: private windows and
// blocked storage simply mean "no save". migrate() brings old saves up to date.
import { SAVE_KEY, SETTINGS_KEY, SAVE_VERSION, isTouch } from './config.js';
import { ENCOUNTERS, CARDS } from './rival-text.js';
import { normalizeLivery } from './paints.js';
import { normalizeStock } from './fireworks/shells.js';
import { normalizeEruption, movePort } from './eruption-rules.js';
import { normalizeHome } from './home-news.js';
import { normalizeRestore } from './restore-rules.js';
import { normalizeRescue } from './castaways.js';
import { normalizePenPal, fromOldSave } from './pen-pal-rules.js';
import { normalizeYeti } from './ashore/yeti-rules.js';
import { normalizeHonours } from './honours-rules.js';
import { normalizeFar, seaOfSave } from './far-rules.js';
import { normalizeTowns } from './town-record.js';
import { normalizeDive } from './dive-rules.js';

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch { return null; }
}

/**
 * Bring a save of any older version up to SAVE_VERSION by filling in the
 * fields later versions added. Every field is optional on load, so a v1 save
 * simply gains empty defaults. Returns the same object (or null).
 */
export function migrate(d) {
  if (!d || typeof d !== 'object') return null;
  d.profile = d.profile && typeof d.profile === 'object' ? d.profile : null;
  d.wardrobe = Array.isArray(d.wardrobe) ? d.wardrobe : [];
  const q = d.quests && typeof d.quests === 'object' ? d.quests : {};
  d.quests = { active: Array.isArray(q.active) ? q.active : [], done: Array.isArray(q.done) ? q.done : [], boards: q.boards || {}, pinned: q.pinned ?? null,
    reports: q.reports && typeof q.reports === 'object' ? q.reports : {} };
  const st = d.story && typeof d.story === 'object' ? d.story : {};
  d.story = { chapter: st.chapter ?? 0, journals: Array.isArray(st.journals) ? st.journals : [], flags: st.flags || {}, seenCards: Array.isArray(st.seenCards) ? st.seenCards : [] };
  d.ashore = d.ashore && typeof d.ashore === 'object' ? d.ashore : {};
  // each island's record says which version of its level it was made on (ashore/plans.js): 0, before there were others
  for (const r of Object.values(d.ashore)) if (r && typeof r === 'object' && !Number.isInteger(r.lv)) r.lv = 0;
  d.hold = Array.isArray(d.hold) ? d.hold : [];
  const rv = d.rival && typeof d.rival === 'object' ? d.rival : {};
  d.rival = { chapter: rv.chapter ?? 0, wins: rv.wins ?? 0, losses: rv.losses ?? 0, flags: rv.flags || {} };
  d.rival.log = Array.isArray(rv.log) ? rv.log : pastTalk(d.rival.chapter, d.profile?.name || 'Captain');
  // the Sightings log (sea-events.js). Crabs seen before the log was kept go in it.
  const sg = d.sightings && typeof d.sightings === 'object' ? d.sightings : {};
  d.sightings = { seen: sg.seen && typeof sg.seen === 'object' ? sg.seen : {}, miss: sg.miss && typeof sg.miss === 'object' ? sg.miss : {},
    chain: sg.chain && typeof sg.chain === 'object' ? sg.chain : null, rescue: normalizeRescue(sg.rescue) }; // (rescue: castaways, castaways.js)
  // the pen pal (pen-pal-rules.js). A save from before it read its notes in the old order, Lanternfall's third.
  const bottle = d.sightings.seen.bottle;
  if (sg.penpal && typeof sg.penpal === 'object') d.sightings.penpal = normalizePenPal(sg.penpal);
  else {
    const old = fromOldSave(bottle?.notes);
    d.sightings.penpal = old.rec;
    if (bottle?.notes) bottle.notes = old.notes;
    if (old.rec.read && !d.sightings.seen.penpal) d.sightings.seen.penpal = { n: 1, day: bottle.day || 1, near: '' };
  }
  const crabs = d.quests.reports.archCrabs;
  if (crabs && !d.sightings.seen.archCrabs) d.sightings.seen.archCrabs = { n: 1, day: crabs.day || 1, near: 'at Archway Isle' };
  // the paint yard (paints.js): what you own ('kind:id') and what the ship wears.
  // Sable's crimson dye was a toggle (rival flags.dyeOn); now it's a sail cloth.
  d.paints = Array.isArray(d.paints) ? d.paints.filter((k) => typeof k === 'string') : [];
  d.livery = normalizeLivery(d.livery);
  if ('dyeOn' in d.rival.flags) {
    if (d.rival.flags.dyeOn && d.rival.flags.dye && !d.livery.sail) d.livery.sail = 'crimson';
    delete d.rival.flags.dyeOn;
  }
  // fireworks in the hold and the ports that have cheered one (fireworks.js): none, before there were any
  d.fireworks = normalizeStock(d.fireworks);
  // the mountain behind Saltmarsh Harbor (eruption-rules.js): asleep, before there was anything to save
  d.eruption = normalizeEruption(d.eruption);
  // …and once it has erupted, everything keyed to Saltmarsh's port is on Saffron Reach (doing it again changes nothing)
  if (d.eruption.stage === 'done') movePort(d);
  // Grandma's porch (home-news.js): a save from before it has told her everything but its three newest pieces of news
  d.home = normalizeHome(d.home, d);
  // the towns you have walked (town-record.js): none, before there were any to walk
  d.towns = normalizeTowns(d.towns);
  // grandfather's ship (restore-rules.js): still on the rock, before there was anything to save
  d.restore = normalizeRestore(d.restore);
  // the Yeti (ashore/yeti-rules.js): never heard of, before there was anything to save; a try's knock-outs are never kept
  d.yeti = normalizeYeti(d.yeti);
  // under the keel (dive-rules.js): no gear and no site seen, before there was anything to save
  d.dive = normalizeDive(d.dive);
  // honours (honours-rules.js): an old save's record is empty, and the game's first look enters what it has earned, quietly
  d.honours = normalizeHonours(d.honours);
  // past the edge of the chart (far-rules.js): an old save is in the home sea, with nothing open
  d.far = normalizeFar(d.far);
  d.sea = seaOfSave(d.sea);
  d.v = SAVE_VERSION;
  return d;
}

/**
 * Sable's log for a save from before it was kept: what was said at each
 * encounter already behind you. The win or lose line wasn't saved, so it's left out.
 */
function pastTalk(chapter, captain) {
  const fill = (s) => s.replace(/\{captain\}/g, captain);
  const log = ENCOUNTERS.slice(0, Math.min(chapter, ENCOUNTERS.length))
    .map((e) => ({ title: e.title, lines: [...e.hail, ...(e.after || e.towing || [])].map(fill) }));
  for (const [ch, deck] of [[6, CARDS.mast], [7, CARDS.letter], [8, CARDS.finale]]) {
    if (chapter >= ch) log.push({ title: deck[0].title, scene: true, lines: deck.map((c) => fill(c.text)) });
  }
  return log;
}

let keeps = true, over = null;
/** From here on nothing is written, no save and no settings, and `settings` go over the player's own (a measuring run, measure.js). What is stored stays as it is. */
export function keepNothing(settings) { keeps = false; over = settings; }

export function writeSave(data) {
  if (!keeps) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
}

export function clearSave() {
  if (!keeps) return;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function encodeBytes(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

export function decodeBytes(str, len) {
  const out = new Uint8Array(len);
  try {
    const s = atob(str || '');
    for (let i = 0; i < Math.min(len, s.length); i++) out[i] = s.charCodeAt(i);
  } catch { /* ignore */ }
  return out;
}

export function loadSettings() {
  const def = { quality: isTouch ? 'low' : 'high', sound: true, music: true, musicVol: 1, effects: true, blur: true };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return { ...def, ...(raw ? JSON.parse(raw) : null), ...over };
  } catch { return { ...def, ...over }; }
}

export function saveSettings(s) {
  if (!keeps) return;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
