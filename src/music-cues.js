// The music's director: which cue the game wants, and how much of it. Pure:
// no audio, no DOM, so `node tools/check.mjs music` can test it. The cues
// themselves are in music/themes.js; the player is audio/music.js.
//
// RULES is in priority order and the first row that applies wins ("Cues at
// sea" in docs/shipped-plans.md).
import { MUSIC, WORLD_HALF, YETI } from './config.js';
import { CUES } from './music/themes.js';

// How much of a cue plays, 1-3, from a number and the two marks it has to pass.
const level = (x, [two, three]) => (x >= three ? 3 : x >= two ? 2 : 1);
const bySpeed = (s) => level(Math.abs(s.speed || 0), [MUSIC.brisk, MUSIC.fast]);
const inStorm = (s) => (s.storm || 0) >= MUSIC.storm;

// Sable's moments (rival.musicMoment()), and their cues: what each version
// of the theme is for is in music/themes.js.
const SABLE = { meet: 'sable', race: 'sable-race', fog: 'sable-fog', pacer: 'sable-pacer', tow: 'sable-tow', kraken: 'sable-kraken' };
// A race goes up to everything while you lead or it's close, and holds one back while Sable leads.
const sableLevel = ({ kind, start, lead = 0 }) => {
  if (kind === 'kraken') return 3;
  if (start) return 1;
  if (kind === 'race') return lead > MUSIC.sableLead ? 2 : 3;
  return 2;
};

// The landmarks (an island's `landmark`, world.js) and what their cues are called:
// `grove` ashore, `grove-sea` from the sea.
const LANDMARKS = { grove: 'grove', arch: 'archway', ruins: 'temple', volcano: 'cinderhorn', frost: 'frostspire' };
// Ashore: the wreck's, the level's own (`cue`: a level on an island that is no landmark, Tumbledown Key),
// the landmark's own if it has one yet, or the island's biome's.
const ashoreCue = (s) => (s.wreck ? 'wreck' : s.cue && CUES[s.cue] ? s.cue : CUES[LANDMARKS[s.landmark]] ? LANDMARKS[s.landmark] : CUES[s.biome] ? s.biome : 'temperate');
// It follows the climb: the tune on the beach, more on the way up, everything at
// the top. In a storm cave it drops to the bed alone.
const ashoreLevel = (s) => (s.cave ? 0 : s.wreck ? 1 : level(s.climb || 0, MUSIC.climbLevels));
// Plain sea in the colours of the region's biome, where the band has them.
const coloured = (band, region) => (CUES[`${band}-${region}`] ? `${band}-${region}` : band);

// The mountain behind Saltmarsh (eruption.musicMoment()): the call within sight of the
// smoke, Sable's own theme as the run begins, the run a layer a trip (with Sable's jig
// while the Redwing is near), and the beach afterwards.
const eruptionCue = ({ kind, sable }) => ({ call: 'eruption', sable: 'sable', run: sable ? 'eruption-sable' : 'eruption', beach: 'eruption-beach' }[kind]);
const eruptionLevel = ({ kind, trip }) => (kind === 'run' ? Math.max(1, Math.min(3, trip || 1)) : kind === 'call' ? 1 : 2);

// The Yeti's fight (Phase 20): a layer more with each of his tempers, as the knots come off
// (YETI.stages: six or five left is 1, four or three 2, the last two 3).
const yetiLevel = ({ left }) => 1 + YETI.stages.reduce((s, st, i) => (left <= st.knots ? i : s), 0);

/**
 * How much of the `under` cue plays, 1-3, by how deep the diver is (metres down): a layer more
 * past each of MUSIC.depthLevels. `was` is the level it had a moment ago: it is kept until you
 * are MUSIC.depthSlack above the mark it came in at, so a sea floor that lies along a mark
 * doesn't flick a layer on and off.
 */
export function diveLevel(depth, was = 0) {
  const marks = MUSIC.depthLevels, lv = level(depth || 0, marks);
  for (let k = Math.min(3, was); k > lv; k--) if (depth >= marks[k - 2] - MUSIC.depthSlack) return k;
  return lv;
}

/**
 * How much of the `festival` cue plays, 1-3 (Phase 28.5): only its lightest layer by day; after `dark` a layer
 * more within each of MUSIC.ringLevels of the middle of the dance (`ring`, metres). `was` is the level it had a moment
 * ago: a layer is kept until you are MUSIC.ringSlack back past the mark it came in at, so standing on a mark
 * doesn't flick it on and off.
 */
export function festivalLevel({ dark, ring, was = 0 }) {
  if (!dark) return 1;
  const [two, three] = MUSIC.ringLevels, d = ring ?? Infinity;
  const within = (slack) => (d <= three + slack ? 3 : d <= two + slack ? 2 : 1);
  return Math.max(within(0), Math.min(was, within(MUSIC.ringSlack)));
}

const RULES = [
  { cue: () => 'title', when: (s) => s.title, intensity: () => 2 },
  // The mountain wakes: above Sable's other business and any weather.
  { cue: (s) => eruptionCue(s.eruption), when: (s) => !!(s.eruption && eruptionCue(s.eruption)), intensity: (s) => eruptionLevel(s.eruption), urgent: (s) => s.eruption.kind !== 'beach' },
  // Under water (ashore/dive-play.js): the dive's own cue, whatever is going on up top.
  { cue: () => 'under', when: (s) => s.ashore && s.dive, intensity: (s) => diveLevel(s.dive.depth, s.dive.was), urgent: true },
  // Sable, wherever they turn up: at sea above any weather, and ashore for the foot race.
  { cue: (s) => SABLE[s.sable.kind], when: (s) => SABLE[s.sable?.kind], intensity: (s) => sableLevel(s.sable), urgent: (s) => s.sable.kind !== 'meet' && s.sable.kind !== 'tow' },
  // A boulder on your heels (ashore/run.js), or whatever a run says is (its `cue`: the avalanche): everything once it is close.
  { cue: (s) => (CUES[s.run.cue] ? s.run.cue : 'run'), when: (s) => s.ashore && s.run, intensity: (s) => ((s.run.close || 0) > 0.5 ? 3 : 2), urgent: true },
  // The Yeti, while he is angry and tangled: his scamper, from the first knot to the last.
  { cue: () => 'yeti', when: (s) => s.ashore && s.yeti, intensity: (s) => yetiLevel(s.yeti), urgent: true },
  // Ashore: the island's theme. Stepping ashore is no zone's edge, so it needn't wait for the hold.
  { cue: ashoreCue, when: (s) => s.ashore, intensity: ashoreLevel, urgent: true },
  // Walking a port on its festival, whichever port it is: the dance, more of it the nearer the ring you are once it is dark.
  { cue: () => 'festival', when: (s) => s.docked && s.town?.fest, intensity: (s) => festivalLevel(s.town.fest), urgent: true },
  // Walking a port (ashore/town-play.js): the port's tune in its walking arrangement, and everything near the top of the way up. Stepping ashore needn't wait.
  { cue: (s) => (s.homePort ? 'haven-walk' : 'harbour-walk'), when: (s) => s.docked && s.town, intensity: (s) => ((s.town.climb || 0) > MUSIC.townTop ? 3 : 2), urgent: true },
  // In port the weather is outside: Port Haven's own tune, or the harbour's.
  { cue: (s) => (s.homePort ? 'haven' : 'harbour'), when: (s) => s.docked, intensity: () => 2 },
  // The ghost ship: the score falls silent but for a music box, far off.
  { cue: () => 'ghost', when: (s) => s.ghost, intensity: () => 1 },
  // A storm breaking can't wait for the hold: the music should be there with the first squall.
  { cue: (s) => s.zone + '-storm', when: (s) => s.zone && inStorm(s), intensity: () => 3, urgent: true },
  { cue: () => 'storm', when: inStorm, intensity: (s) => level(s.storm, MUSIC.stormLevels), urgent: true },
  { cue: (s) => s.zone, when: (s) => s.zone, intensity: (s) => level(s.rough ?? 1, MUSIC.roughLevels) },
  { cue: () => 'fog', when: (s) => (s.fog ?? 1) < MUSIC.fog && !(s.rain > 0.2), intensity: () => 1 },
  // Past the edge of the chart: the far sea's own, in every band of it, and its russet colour near the russet isles.
  { cue: (s) => (s.russet ? 'far-russet' : 'far'), when: (s) => s.far },
  // A landmark near by: its theme as heard from the sea, more of it the nearer she sails.
  { cue: (s) => LANDMARKS[s.landmark] + '-sea', when: (s) => LANDMARKS[s.landmark], intensity: (s) => level(s.near ?? 1, MUSIC.nearLevels) },
  { cue: () => 'home', when: (s) => s.band === 'home' },
  { cue: (s) => coloured(s.band, s.region), when: (s) => s.band === 'coastal' || s.band === 'open' },
];

// The biome that colours plain sea far from any island: cold in the far north,
// tropical in the far south (the latitudes world.js gives those islands).
const regionAt = (z) => (-z / WORLD_HALF > 0.55 ? 'cold' : -z / WORLD_HALF < -0.45 ? 'tropical' : 'temperate');

/**
 * Where the boat is among the islands, as the director reads it:
 *   region    the biome that colours the sea: the nearest island's within
 *             MUSIC.islandNear of its shore, else the latitude's
 *   russet    that nearest island is one of the russet isles (the far sea's: far-rules.js)
 *   landmark  the landmark island within MUSIC.landmarkNear of its shore (its
 *             `landmark`), or null; `near` 0 at that distance to 1 at the shore
 * `islands` are the world's ({ x, z, r, biome, landmark, isReef }).
 */
export function seaPlace(x, z, islands) {
  let region = null, russet = false, best = MUSIC.islandNear, landmark = null, near = 0;
  for (const I of islands) {
    if (I.isReef || !I.biome) continue;
    const d = Math.max(0, Math.hypot(I.x - x, I.z - z) - I.r);
    if (d < best) { best = d; region = I.biome; russet = !!I.russet; }
    if (I.landmark && d < MUSIC.landmarkNear && 1 - d / MUSIC.landmarkNear > near) { landmark = I.landmark; near = 1 - d / MUSIC.landmarkNear; }
  }
  return { region: region || regionAt(z), russet, landmark, near };
}

/**
 * What should be playing. `s` is the situation:
 *   title, ashore, docked, homePort   where the player is (true or not)
 *   run         ashore, with a boulder behind you, or null: { close: 0-1, how near it is; cue: the run's
 *               own cue, if its level names one (the avalanche's) }
 *   biome, landmark, cue, wreck, climb, cave   ashore: the island's biome and landmark, the level's
 *               own cue if it names one, aboard the wreck or not, how far up the level the player is (0 the beach, 1 the
 *               summit), and whether they are in a storm cave
 *   town        on foot in a port, or null: { climb: how far up the way to the bench at its top, 0-1;
 *               fest: that port's festival while one is on, or null: { dark: the lanterns are lit and the dance goes
 *               round (phaseOf in festival-rules.js is 'dark'), ring: metres to the middle of the dance,
 *               was: the level the cue had a moment ago (festivalLevel) } }
 *   region, russet, landmark, near   at sea: seaPlace() below
 *   far         in the far sea, past the edge of the chart
 *   sable       what Sable is up to, or null: { kind: meet | race | fog | pacer | tow | kraken,
 *               start: true before the off (a countdown, or adrift before the tow),
 *               lead: metres Sable leads a race by (negative: behind) }
 *   ghost       the ghost ship is out there
 *   dive        under water (a level that is a dive), or null: { depth: metres down, was: the level the
 *               cue had a moment ago (diveLevel) }
 *   yeti        ashore, the Yeti's fight while he is angry, or null: { left: knots still tied }
 *   eruption    the mountain behind Saltmarsh, or null: { kind: call | sable | run | beach,
 *               trip: 1-3 on the run, sable: the Redwing is near }
 *   band        'home' | 'coastal' | 'open' (bandAt)
 *   zone        the rough zone the boat is well inside (an id), or null; `rough` 0-1, how far in
 *   storm, rain 0-1, and fog: the weather's own number, 1 clear down to 0.18 in thick fog
 *   night       0-1
 *   speed       the boat's
 *   aurora      0-1: how bright the northern lights are overhead
 * Returns { cue, intensity, rain, night, aurora, urgent }: a name from CUES (or null for no
 * score), 0-3 from a bed only up to every layer, and the colours of the
 * moment (a cue that has no such colour ignores them): the northern lights
 * lay a celesta and warm strings over whatever cue the night has. On plain sea, the
 * faster she sails the more plays; a storm and rough water go by how bad it
 * is, a landmark by how near, an island underfoot by how high, a dive by how deep,
 * a festival by how near the dance.
 */
export function cueFor(s) {
  const rule = RULES.find((r) => r.when(s));
  return {
    cue: rule ? rule.cue(s) : null,
    intensity: (rule?.intensity || bySpeed)(s),
    rain: (s.rain || 0) >= MUSIC.rain,
    night: (s.night || 0) > 0.5,
    aurora: (s.aurora || 0) >= MUSIC.aurora,
    urgent: typeof rule?.urgent === 'function' ? rule.urgent(s) : !!rule?.urgent,
  };
}

/**
 * Keeps the music from flipping back and forth at the edge of a zone: a
 * newly wanted cue has to stay wanted for MUSIC.hold seconds before the
 * music follows it (MUSIC.urgentHold if it is `urgent`: a storm). Silence
 * (null, going ashore) and the first cue of all are taken at once.
 */
export class CueHold {
  constructor() {
    this.cue = undefined;
    this.next = undefined;
    this.t = 0;
  }

  /** Call each frame with the cue wanted now; returns the cue to play. */
  update(dt, wanted, urgent = false) {
    if (wanted === this.cue) { this.next = undefined; this.t = 0; return this.cue; }
    if (this.cue == null || wanted == null) { this.cue = wanted; this.t = 0; return this.cue; }
    if (wanted !== this.next) { this.next = wanted; this.t = 0; }
    this.t += dt;
    if (this.t >= (urgent ? MUSIC.urgentHold : MUSIC.hold)) { this.cue = wanted; this.next = undefined; this.t = 0; }
    return this.cue;
  }
}
