// The living sea in the game's own two worlds (Phase 24.9), for the `sea` and `far` groups: the home sea's rolls as a
// number that may not change (homeRolls), every kind placed in the real far sea (farPlaces), and where a sighting out
// there is said to be, whose news it is and how the game's side is wired (farNews).
import { join } from 'node:path';
import { SRC, load, source } from './source.mjs';

// What homeRolls gave before the far sea had any life in it. A change that is meant to move the home sea's rolls (a
// weight, a distance, a new kind) moves this number too: put the one the check reads here, and say so in the PR.
const HOME_ROLLS = 1821176810;

/**
 * `count` rolls of the director's dice over the real home sea `world` (where, when, what weather, which kind, where it is
 * put, how long till the next), as one number: the same dice have to give the same sea.
 */
export async function homeRolls(world, count = 6000) {
  const { EVENTS, eventWeights, applyBounties, pickKind, placeEvent, nextRoll } = await load('sightings.js');
  const { mulberry32 } = await load('util.js');
  const { WORLD_HALF } = await load('config.js');
  const where = mulberry32(249), rng = mulberry32(2024), miss = {}, S = {}, tally = {};
  const weathers = ['clear', 'breezy', 'cloudy', 'rain', 'storm', 'fog'];
  let h = 0;
  const add = (s) => { for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; };
  for (let i = 0; i < count; i++) {
    const b = { x: (where() * 2 - 1) * (WORLD_HALF - 250), z: (where() * 2 - 1) * (WORLD_HALF - 250), heading: where() * 6.283 };
    const ctx = { z: b.z, night: where() < 0.5 ? 0 : 1, weather: weathers[Math.floor(where() * 6)], chapter: Math.floor(where() * 4), sea: world.zones.seaAt(b.x, b.z, S), carrying: where() < 0.1 };
    const w = eventWeights(ctx);
    applyBounties(w, where() < 0.1 ? [{ kind: 'whale', x: b.x, z: b.z, r: 400 }] : [], b.x, b.z);
    const kind = pickKind(rng, w, miss);
    const at = !kind || EVENTS[kind].sky ? null : placeEvent(rng, world, b, EVENTS[kind].place);
    tally[kind] = (tally[kind] || 0) + 1;
    add(`${kind}|${at ? `${at.x.toFixed(3)},${at.z.toFixed(3)},${at.side}` : '-'}|${nextRoll(rng).toFixed(3)};`);
  }
  return { print: h, tally };
}

/** The home sea rolls as it did before the far sea had any life in it. */
export async function homeUnmoved(world, errors) {
  const { print } = await homeRolls(world);
  if (print !== HOME_ROLLS) errors.push(`the living sea at home doesn't roll as it did (${print}, was ${HOME_ROLLS}: tools/checks/lib/sea-life.mjs)`);
}

/**
 * The living sea in the real far sea (`far`, a World): `count` rolls all over it, at every hour and in every weather. The home
 * kinds never turn up, every other one does, each in its own water by the far sea's own size, in open water inside its edge.
 */
export async function farPlaces(far, errors, count = 9000) {
  const { EVENTS, turnsUp, regionAt, eventWeights, pickKind, placeEvent, openWater } = await load('sightings.js');
  const { mulberry32 } = await load('util.js');
  const { FAR, WORLD_HALF } = await load('config.js');
  const expect = (ok, what) => { if (!ok && errors.length < 20) errors.push(what); };
  const kinds = Object.keys(EVENTS), stay = kinds.filter((k) => EVENTS[k].home), go = kinds.filter((k) => !EVENTS[k].home);
  expect(stay.sort().join() === 'bottle,castaway,ghostShip', `kept to the home sea: ${stay.join(', ')} (it should be the bottle, the castaway and the ghost ship)`);
  expect(kinds.every((k) => turnsUp(k, false)) && stay.every((k) => !turnsUp(k, true)) && go.every((k) => turnsUp(k, true)) && !turnsUp('nothing', false), 'turnsUp should keep the home kinds, and only those, out of the far sea');
  // its water, by its own size: cold from 2,750 m north, warm from 2,250 m south; the home sea's as ever
  expect(regionAt(-0.56 * FAR.half, FAR.half) === 'cold' && regionAt(-0.54 * FAR.half, FAR.half) === 'temperate' && regionAt(0.46 * FAR.half, FAR.half) === 'tropical' && regionAt(-0.56 * FAR.half) === 'temperate' && regionAt(-0.56 * WORLD_HALF) === 'cold', "the water's bands don't go by the size of the sea");
  expect(!openWater(far, FAR.half - 300, 0, 20) && !openWater(far, 0, -FAR.half - 500, 20), "something could be placed past the far sea's edge");
  const rng = mulberry32(249), S = {}, miss = Object.fromEntries(kinds.map((k) => [k, 20])), seen = {}, room = {}, warm = 0.45 * FAR.half, cold = -0.55 * FAR.half;
  const weathers = ['clear', 'breezy', 'cloudy', 'rain', 'storm', 'fog'];
  for (let i = 0; i < count; i++) {
    const b = { x: (rng() * 2 - 1) * (FAR.half - 300), z: (rng() * 2 - 1) * (FAR.half - 300), heading: rng() * 6.283 };
    if (far.heightAt(b.x, b.z) > -4) continue;
    const sea = far.zones.seaAt(b.x, b.z, S), night = rng() < 0.5 ? 0 : 1, weather = weathers[Math.floor(rng() * 6)];
    const w = eventWeights({ z: b.z, night, weather, chapter: 9, sea, half: far.half, out: true });
    const kind = pickKind(rng, w, miss);
    for (const k of stay) expect(w[k] === 0 && kind !== k, `${k} turned up in the far sea`);
    if (!kind) continue;
    seen[kind] = (seen[kind] || 0) + 1;
    const where = `${kind} for a boat at ${Math.round(b.x)}, ${Math.round(b.z)} in the far sea`;
    if (kind === 'iceberg' || kind === 'aurora') expect(b.z < cold, `${where}: south of its cold water`);
    if (kind === 'whale') expect(b.z <= warm, `${where}: in warm water`);
    if (kind === 'dolphins' || kind === 'bloom') expect(b.z >= cold, `${where}: in cold water`);
    if (kind === 'turtles') expect(b.z > warm || sea.shallow > 0.5, `${where}: neither in warm water nor in the harbour's calm`);
    if (EVENTS[kind].sky) continue;
    const at = placeEvent(rng, far, b, EVENTS[kind].place), clear = EVENTS[kind].place?.clear ?? 60;
    if (!at) continue;
    room[kind] = (room[kind] || 0) + 1;
    expect(Math.max(Math.abs(at.x), Math.abs(at.z)) <= FAR.half - 350, `${where}: put past the edge, at ${Math.round(at.x)}, ${Math.round(at.z)}`);
    expect(far.heightAt(at.x, at.z) < -8 && !far.rockHit(at.x, at.z, clear) && far.islands.every((I) => Math.hypot(I.x - at.x, I.z - at.z) > I.r), `${where}: not in open water, at ${Math.round(at.x)}, ${Math.round(at.z)}`);
  }
  for (const k of go) {
    expect(seen[k] > 20, `${k} hardly turns up in the far sea (${seen[k] || 0} of ${count} rolls)`);
    if (!EVENTS[k].sky) expect(room[k] > seen[k] * 0.6, `${k} found room for ${room[k] || 0} of ${seen[k]} in the far sea: there should nearly always be some`);
  }
  return `out in the far sea ${go.map((k) => `${seen[k] || 0} ${k}`).join(', ')}, and never the ${stay.join(', the ')}`;
}

/** A far sighting's place in words, its news kept until you are home, and the game's side of it all. */
export async function farNews(far, home, errors) {
  const { EVENTS, whereWords, newsLeft, newsWanted, newsHome } = await load('sightings.js');
  const { suggestNames, namesInUse } = await load('far-rules.js');
  const { FAR_TEXT } = await load('far-text.js');
  const { mulberry32 } = await load('util.js');
  const { FAR } = await load('config.js');
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const src = (f) => source[join(SRC, f)] || '';
  const T = FAR_TEXT.sea, director = src('sea-events.js'), reports = src('reports.js'), game = src('game.js');

  // where it was: by a named island or the way in, and never by an island at home
  const used = namesInUse(home.islands.map((I) => I.name)), homeNames = home.islands.map((I) => I.name).filter(Boolean), rng = mulberry32(77);
  const wayIn = { name: T.wayIn, x: FAR.wayIn.x, z: FAR.wayIn.z };
  const places = [wayIn, ...far.islands.filter((I) => I.port || rng() < 0.5).map((I) => ({ name: I.name || suggestNames(I, used)[0], x: I.x, z: I.z, r: I.r }))];
  let off = 0;
  for (let i = 0; i < 2000; i++) {
    const x = (rng() * 2 - 1) * FAR.half, z = (rng() * 2 - 1) * FAR.half;
    for (const list of [places, [wayIn]]) {
      const words = whereWords(list, x, z);
      if (words.startsWith('off ')) off++;
      if (/undefined|null|Unnamed/.test(words) || homeNames.some((n) => words.includes(n)) || !list.some((P) => words.endsWith(P.name))) { errors.push(`a far sighting's place reads "${words}"`); i = 2000; break; }
    }
  }
  expect(off > 0 && whereWords([wayIn], wayIn.x + 400, wayIn.z) === `east of ${T.wayIn}` && whereWords([wayIn], wayIn.x, wayIn.z - 5) === `north of ${T.wayIn}`, 'a far sighting should be off a named island close by, and only ever a way from the way in');
  const H = home.home;
  expect(whereWords([H], H.x, H.z - H.r - 500) === `north of ${H.name}` && whereWords([H], H.x + H.r + 50, H.z) === `off ${H.name}`, "a home sighting's place doesn't read as it did");

  // the news of it: told however long the voyage, its days counted from the day you are home; news at home as ever
  const kinds = [...(reports.match(/const KINDS = \{([\s\S]*?)\n\};/)?.[1] || '').matchAll(/^ {2}(\w+): \{ gold: \d+(?:, stale: (\d+))?/gm)].map((m) => [m[1], m[2] ? +m[2] : undefined]);
  const go = Object.keys(EVENTS).filter((k) => !EVENTS[k].home);
  expect(go.every((k) => kinds.some(([n, stale]) => n === k && stale)), "reports.js: every kind the far sea has should be news, and go stale (this check reads its KINDS)");
  for (const [k, stale] of kinds.filter(([n]) => go.includes(n))) {
    const R = JSON.parse(JSON.stringify({ [k]: { state: 'active', port: H.id, day: null } })); // (through a save)
    for (const day of [1, 12, 400]) expect(newsLeft(R[k], stale, day) === null, `${k}: news from past the edge went stale before you were home`);
    newsHome(R, 90);
    expect(R[k].day === 90 && newsLeft(R[k], stale, 90) === stale && newsLeft(R[k], stale, 91 + stale) === -1, `${k}: news from past the edge should have its ${stale} days from the day you are home`);
    newsHome(R, 95);
    expect(R[k].day === 90, `${k}: its days should be counted once`);
    const old = { state: 'active', port: 3, day: 5 }, told = { state: 'done', port: 3, day: 5 };
    expect(newsWanted(undefined, stale, false) && !newsWanted(old, stale, false) && !newsWanted(told, stale, false), `${k}: at home a second sighting should be no news while the first is`);
    expect(newsWanted(undefined, stale, true) && newsWanted(old, stale, true) && !newsWanted({ ...old, day: null }, stale, true) && !newsWanted(told, stale, true), `${k}: past the edge it should take the place of news from home, and be told once`);
  }
  expect(newsLeft({ state: 'active', port: 0, day: 1 }, undefined, 99) === null && newsLeft({ state: 'active', port: 0, day: 5 }, 3, 7) === 1, 'how long news keeps at home has changed');
  expect(/const port = out \? this\.world\.home : this\.portNear/.test(reports) && /day: out \? null : /.test(reports) && (reports.match(/newsHome\(this\.R/g) || []).length === 2, 'reports.js: news from past the edge should be for Port Haven, with no day until you are home (at sea there, or docking)');

  // the director asks the sea the boat is in, and keeps out of its way
  expect(/get world\(\) \{ return this\.game\.seaWorld; \}/.test(director) && /regionAt\(this\.game\.boat\.pos\.z, this\.world\.half\)/.test(director) && /half: this\.world\.half, out: this\.out/.test(director) && !/sea: g\.world|world: g\.world|rng, g\.world/.test(director), 'sea-events.js should place, steer and pick by the sea the boat is in, and its size');
  expect(/bounties\(\) \{\s*if \(this\.out\) return \[\];/.test(director) && /onSighting\(e\) \{\s*if \(this\.game\.far\?\.out\) return;/.test(src('quests.js')), "past the edge no home board's search circle should count: not for what turns up (sea-events.js), nor for what was seen (quests.js)");
  expect(/if \(!turnsUp\(kind, this\.out\)\) return false;/.test(director), 'sea-events.js spawn should bring nothing on that stays in the home sea');
  expect(/for \(const name of \['dock', 'farDock', 'wreck', 'respawn'\]\)/.test(director) && /g\.seaEvents\?\.clear\(\);/.test(src('far.js').match(/useSea\(sea\) \{[\s\S]*?\n {2}\}/)?.[0] || ''), 'the sea should be cleared as you dock at a far port, and whenever the live sea changes');
  expect(/if \(this\.out\) \{ if \(this\.blocked\) this\.live\?\.actor\.leave\(\); return; \}/.test(director), "past the edge the director should make way for Sable's race in, and never ask rival.js for the Redwing");
  expect(/else if \(this\.mode !== 'title' && !this\.far\.crossing\) this\.seaEvents\?\.update\(dt, this\.elapsed\)/.test(game), 'game.js should run the director in the far sea, and not in the crossing');
}
