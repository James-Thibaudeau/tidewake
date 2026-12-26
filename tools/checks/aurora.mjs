// The northern lights (sea-aurora.js): a whole display run on paper. It comes up
// in half a minute, is seen as soon as it is bright, lasts about three minutes and
// goes out by itself; sailing south, cloud and dawn put it out early; the wake takes
// less of it than of the glowing bloom. The sky and the sea both have its uniform
// (fewer curtains on Low), Grandma has her line, and the gallery has its sheets.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function aurora() {
  const errors = [];
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { Aurora, auroraWeight, auroraHolds, AURORA_WAKE } = await load('sea-aurora.js');
  const { AURORA, MUSIC } = await load('config.js');
  const { mulberry32 } = await load('util.js');
  const { SIGHTINGS } = await load('story-text.js');
  const { READY_KEYS } = await load('home-news.js');
  const { NEWS_LINES } = await load('home-text.js');
  const { SHEETS } = await load('gallery/sheets.js');
  const { cueFor } = await load('music-cues.js');
  const rng = mulberry32(1601), dt = 0.1;
  const cold = { boat: { x: 40, z: -5000 }, region: 'cold', night: 1, weather: 'clear' };
  /** One display: `change(t)` gives what differs from a clear cold night at second t. Returns what happened. */
  const show = (change = () => null, leaveAt = Infinity) => {
    const A = new Aurora(), out = { seen: null, full: null, end: null, peak: 0, last: null, wake: 0, steady: true, calls: 0 };
    A.start({ at: { x: 0, z: 0 }, rng });
    let was = 0;
    for (let t = dt; t < 400 && !A.done; t += dt) {
      if (t >= leaveAt) A.leave();
      A.update(dt, { ...cold, ...change(t), lights: (k) => { out.last = k; out.calls++; } });
      if (A.bright && out.seen == null) out.seen = t;
      if (A.k >= 1 && out.full == null) out.full = t;
      if ((A.phase === 'swell' || A.phase === 'ripple') && A.k < was - 1e-9) out.steady = false;
      was = A.k;
      out.peak = Math.max(out.peak, A.k); out.wake = Math.max(out.wake, A.wake);
      if (A.done) { out.end = t; out.pos = { ...A.pos }; }
    }
    return out;
  };
  let shortest = Infinity, longest = 0;
  for (let i = 0; i < 40; i++) {
    const D = show();
    expect(D.end != null, 'a display never ended');
    if (D.end == null) break;
    shortest = Math.min(shortest, D.end); longest = Math.max(longest, D.end);
    expect(D.seen != null && D.seen < AURORA.swell && D.seen > 5, `the lights were bright enough to be seen after ${D.seen?.toFixed(0)} s: should be while they swell, not at once`);
    expect(D.full != null && Math.abs(D.full - AURORA.swell) < 1, `the lights took ${D.full?.toFixed(0)} s to come up, not half a minute`);
    expect(D.steady && D.peak <= 1 + 1e-9, 'the lights should swell steadily and never go past full');
    expect(D.last === 0 && D.calls > 100, 'the sky should be told how bright the lights are every frame, and told 0 at the end');
    expect(D.pos.x === cold.boat.x && D.pos.z === cold.boat.z, 'the lights are the sky: they should stay over the boat');
    expect(D.wake > 0 && D.wake <= AURORA.wake + 1e-9, 'the wake should take a little of the lights');
  }
  expect(shortest >= 160 && longest <= 200, `displays lasted ${shortest.toFixed(0)}-${longest.toFixed(0)} s: should be about three minutes`);
  expect(AURORA.wake < 0.6, `the wake takes ${AURORA.wake} of the lights: should be gentler than the glowing bloom's 1`);
  expect(AURORA_WAKE.length === 3 && AURORA_WAKE[1] > AURORA_WAKE[0] && AURORA_WAKE[1] > AURORA_WAKE[2], 'the wake under the lights should be green');
  // put out early: sailing south, cloud, dawn, and the director's leave() (Sable is coming)
  const early = { 'sailing south out of the cold': { region: 'temperate' }, cloud: { weather: 'cloudy' }, rain: { weather: 'rain' }, fog: { weather: 'fog' }, 'a storm': { weather: 'storm' }, dawn: { night: 0.2 } };
  for (const [what, c] of Object.entries(early)) {
    const D = show((t) => (t > 70 ? c : null));
    expect(D.peak >= 1 && D.end != null && D.end > 70 + AURORA.fade * 0.5 && D.end < 70 + AURORA.fade + 2, `${what} should fade the lights out over about ${AURORA.fade} s (they went at ${D.end?.toFixed(0)} s, ${what} came at 70)`);
  }
  { const D = show(() => null, 50); expect(D.end != null && D.end < 50 + AURORA.fade + 2, 'leave() should fade the lights out'); }
  { const D = show((t) => (t > 10 ? { weather: 'cloudy' } : null)); expect(D.end != null && D.end < 10 + AURORA.fade && D.peak < 0.5, 'lights still coming up should go out sooner than full ones'); }
  // breezy weather and the dusk of the night hold them; they can't begin as late as they can last
  { const D = show((t) => (t > 60 ? { weather: 'breezy', night: 0.5 } : null)); expect(D.end > 160, 'breezy weather and a night that is thinning should not put the lights out'); }
  expect(auroraWeight('cold', 0.5, 'clear') === 0 && auroraHolds('cold', 0.5, 'clear') && !auroraHolds('cold', 0.3, 'clear'), 'the lights should not begin at night 0.5, should hold there, and should be gone by 0.3');
  for (const region of ['cold', 'temperate', 'tropical']) for (const night of [0, 0.3, 0.5, 0.7, 1]) for (const w of ['clear', 'breezy', 'cloudy', 'rain', 'storm', 'fog']) {
    if (auroraWeight(region, night, w) > 0 && !auroraHolds(region, night, w)) errors.push(`the lights could begin in ${region} water, night ${night}, ${w}, and go out at once`);
  }
  // the sky and the sea both draw it, Low draws less; the director sends it ashore and nothing else
  const sky = source[join(SRC, 'sky.js')], ocean = source[join(SRC, 'ocean.js')], game = source[join(SRC, 'game.js')], director = source[join(SRC, 'sea-events.js')];
  expect(/uniform float uAurora;/.test(sky) && /i < BANDS/.test(sky) && /bands = low \? 2 : 3/.test(sky), "sky.js: the dome's shader needs uAurora, and fewer curtains (BANDS) on Low");
  expect(/uniform float uAurora;/.test(ocean) && /uAurora: \{ value: 0 \}/.test(ocean), 'ocean.js: the sea needs uAurora for its green');
  expect(/ou\.uAurora\.value = this\.env\.auroraLit/.test(game) && /seaEvents\?\.updateAshore\(dt\)/.test(game), 'game.js should hand the sky\'s lights to the sea, and run them ashore');
  expect(/ev\.on\('ashore:enter', \(\) => this\.clear\(true\)\)/.test(director), 'sea-events.js: going ashore should clear everything but the sky');
  // the words, Grandma's line, the music's colour and the gallery
  for (const key of ['name', 'hint', 'cue', 'tip', 'about']) expect(SIGHTINGS.aurora?.[key], `SIGHTINGS.aurora.${key} is missing`);
  expect(!/\{side\}/.test(SIGHTINGS.aurora?.cue || ''), 'the lights are overhead: their cue should not say which side');
  expect(SIGHTINGS.rewards.aurora?.title && SIGHTINGS.rewards.aurora?.text && SIGHTINGS.cloth, 'SIGHTINGS.rewards.aurora (the cloth) needs a title and text');
  expect(READY_KEYS.includes('seen:aurora') && NEWS_LINES['seen:aurora']?.says, 'Grandma should have her line about the northern lights, and it should be news the game can make');
  expect(cueFor({ band: 'open', night: 1, aurora: 1 }).aurora && !cueFor({ band: 'open', night: 1, aurora: 0 }).aurora && !cueFor({ band: 'open', night: 1, aurora: MUSIC.aurora * 0.9 }).aurora, 'the music should take the lights\' colour once they show, and not before');
  expect(cueFor({ band: 'open', night: 1, aurora: 1 }).cue === cueFor({ band: 'open', night: 1 }).cue, 'the lights are a layer: the cue under them should be the night sea\'s own');
  for (const name of ['aurora', 'aurora-swell']) expect(SHEETS[name]?.make({}).cells.every((c) => c.q.show === 'aurora' && c.q.light === 'night'), `the gallery needs its ${name} sheet, at night`);
  expect(SHEETS.aurora?.make({}).cells.some((c) => c.q.low === '1') && SHEETS.aurora?.make({}).cells.some((c) => !c.q.low), 'the aurora sheet should show High and Low');
  return { errors, note: `40 displays of ${shortest.toFixed(0)}-${longest.toFixed(0)} s, seen while they swell; ${Object.keys(early).length} ways to put them out early` };
}
