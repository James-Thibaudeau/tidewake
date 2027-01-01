// Global tuning knobs and the upgrade catalogue.

export const WORLD_HALF = 7000;            // world spans -7000..7000 on x and z
export const EDGE = 250;                   // the world's edge: its current turns a boat this far in from the edge (boat.js), in either sea
export const MAP_CELL = 100;               // fog-of-war cell size
export const MAP_RES = Math.ceil((WORLD_HALF * 2) / MAP_CELL);
export const DAY_LENGTH = 720;             // seconds for a full day/night cycle
export const WORLD_SEED = 1121;
export const SAVE_KEY = 'tidewake.save.v1'; // key stays put; the data inside is versioned
export const SAVE_VERSION = 2;
export const SETTINGS_KEY = 'tidewake.settings.v1';

// Guarded so the pure modules (ashore layout, collision, save migration) load
// in Node for tools/check.mjs.
export const isTouch = typeof window !== 'undefined' && (
  (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ||
  'ontouchstart' in window);

// The on-foot joystick (input.js), in fractions of its travel. `deadZone`: a
// thumb resting this close to the centre doesn't move you; `runAt`: pushed
// past this you run. `tidewake.input.deadZone` changes it on a running game,
// for trying values on a real phone.
export const TOUCH = { deadZone: 0.12, runAt: 0.92 };

// Running on a keyboard (input.js): a tap of Shift (let go within `tap` s)
// turns running on until you stand still for `stop` s or tap it again;
// holding Shift runs while it is held, as before. `toggle: false` makes Shift
// hold-only again.
export const KEYBOARD = { toggle: true, tap: 0.3, stop: 0.4 };

// A gamepad (gamepad.js): a stick resting within `deadZone` of the centre
// doesn't move you; a trigger pulled past `trigger` runs; the right stick
// turns the view at up to `lookX` rad/s across and `lookY` rad/s up and down.
export const PAD = { deadZone: 0.18, trigger: 0.35, lookX: 2.6, lookY: 1.5 };

// [wavelength, amplitude, direction(radians)]
// The three biggest run within 36° of each other and are close in size, so
// crests are long and weave instead of crossing into a grid (far apart) or
// lining up as stripes (one wave much the biggest); no wavelength is a simple
// multiple of another, so the pattern doesn't repeat in rows. The boat rides
// these (waves.js runs the same table on the CPU and the GPU), so a change
// here changes how she pitches and rolls and how often the bow slams in a
// storm: `node tools/check.mjs ride` holds it to what it is now.
export const WAVE_DEFS = [
  [76, 0.74, 0.4],
  [58, 0.62, 0.74],
  [43, 0.5, 0.12],
  [29, 0.34, 0.92],
  [19, 0.22, 0.3],
  [12.3, 0.13, 0.66],
  [8.1, 0.07, 0.02],
];

// Rough water (sea-zones.js gives each zone a severity, 1-3; index 0 is plain sea).
//   floor    the least the swell is inside, in any weather, where a full storm is 1:
//            enough from severity 1 up for the bow to slam under a clear sky
//   wear     what the sea takes for every kilometre sailed through a zone's worst with
//            bare poles, as a share of the hull's full strength; `sail` is how many times
//            that under reefed and under full sail. It goes by the metre and by the share
//            so that it weighs the same on every ship: counted in hull points a second
//            (as it first was) a big fast ship was through before it had lost anything.
//            A boat that is stopped is counted as making `drift` m/s, so heaving to is
//            no shelter
//   keel     how much of the keel counts against it: a storm is resisted by 1 - keel,
//            rough water by 1 - keel × this, so the best keel takes off well under
//            two thirds and how you sail has to do the rest
//   gold     what sunken treasure and salvage are worth at a zone's worst, against the
//            same find in plain sea: it costs hull to reach, so it pays more
// The damage targets these are tuned to are in docs/shipped-plans.md (Phase 9), with the
// test pilot that measures them (tidewake.debug.cross).
export const ROUGH = {
  floor: [0, 0.5, 0.8, 1.1],
  wear: [0, 0.07, 0.14, 0.21],
  sail: [1, 2.5, 4.7],
  drift: 2,
  keel: 0.6,
  gold: 1.5,
  warn: 0.3,   // how far into a zone (0-1) before the warning shows
};

// Rogue waves (rogue.js has the rules, rough-water.js runs them, waves.js draws the ridge).
//   every    seconds from one to the next at a zone's worst, by severity (rarer in its fades)
//   first    the first comes this soon after you are well in, so nobody crosses the
//            Reach without one (in a gentler zone, as much later as its waves are rarer)
//   from     how far into a zone (0-1) before they come at all
//   size     how tall, and how costly, by severity (1 = the Reach's)
//   height   the ridge's full height in metres; `front` and `back` are how far it reaches
//            ahead of and behind its crest (the front is the steeper), and `reach` how far
//            along the crest it is full height, and where it has tapered to nothing
//   speed    m/s it runs at; a boat running before it is still caught, at `close` m/s,
//            and one running along it finds the crest keeps pace (`follow`, a rate a
//            second), so no ship is fast enough to sail out from under one
//   rise     seconds it takes to stand up; it arrives `warn` seconds after the warning,
//            and is gone `fade` seconds after it has passed
//   off      it comes from between these angles off the bow (radians), on either side
//   share    what one costs, as a share of the hull's full strength, met bow-on with
//            reefed sails; `sail` is how many times that by sail setting (bare poles,
//            reefed, full), `beam` taken side-on and `stern` taken from astern. `bowOn`:
//            the sine of the angle off the bow up to which it still counts as end-on,
//            and from which it is fully side-on. The keel counts as for the battering
//   shove    m/s it throws the boat sideways when taken side-on under full sail, and
//            `lurch` how far the camera rolls then (radians)
export const ROGUE = {
  every: [null, [70, 120], [40, 70], [20, 40]],
  first: [10, 18],
  from: 0.15,
  size: [0, 0.4, 0.65, 1],
  height: 8, front: 15, back: 26, reach: [70, 110],
  speed: 16, close: 14, follow: 3,
  rise: 4, warn: 4.6, fade: 3,
  off: [0.45, 1.75],
  share: 0.015, sail: [0.7, 1, 7.3], beam: 5, stern: 2, bowOn: [0.26, 0.87],
  shove: 16, lurch: 0.3,
};

// The sea's foam (sea-foam.js): where there is any, and how it moves. Foam is where water
// breaks, so it is the surf, the lace the surf leaves over the shallows, and the open
// sea's whitecaps; only a gale (or rough water) lays lines of it over deep water.
//   drift    m/s the foam is carried downwind at a wind of 1; `gusts`: how many times as
//            fast the gust bands run
//   lag      the lace is stretched along the wind, so its frame turns after the wind:
//            this many seconds behind, and never faster than `turn` rad/s (round the
//            camera, so nothing near you swings: under 3 m/s at 700 m)
//   ease     seconds the wind's strength is smoothed over before it says how much foam
//   calm, gale   the wind at which there is no foam but the surf's, and a storm's worth;
//            `rough`: rough water (sea-zones.js, 0-1) counts as this many times as much
//   light    no whitecap below this wind
//   cover    the share of the caps' cells that break in a gale, falling off as `coverPow`;
//            `rain` flattens that share (in a breeze; not at all in a gale), home waters
//            keep `home` of it
//   lace     how much of the water it lies on, by distance from a shore (0 at the shore, 1
//            at the shelf's edge): the surf's band (`surf`, wider by `surfWide` in a gale,
//            never less than `surfCalm`), the shallows' (`shelf` by the shore, in a calm and
//            in a gale, thinning out to `reach` of the shelf in a calm and to all of it at a
//            wind `reachAt` of the way to a gale), and the open sea's (`open`, only past
//            `openFrom` of the way to a gale)
//   cap      a whitecap: the sea is cut into cells `along` × `across` metres, the long way
//            the way the waves run. A cell draws its lot each time a crest passes; if it
//            wins, and the sea stood at least `crest` of its height there, a crescent
//            `wide` metres across and `thick` deep bursts white in `burst` s, rides the
//            crest until `white` s, breaks up over `dissolve` s, and the lace it leaves
//            fades over `fade` s. `bow`: how far its ends trail. `see`: it fades out as a
//            pixel grows from the first to the second of these times its depth. `grow`: a
//            gale's caps are this many times the size of a light wind's
//   breaker  in a strong wind the highest crests break white along their length, as a
//            rogue wave's top does: from a sea state `from`, wherever the sea stands
//            higher than `top` times its height (in a wind just past `from`, and in a
//            gale), `home` more than that in home waters. `rag`: how ragged the line is.
//            The line lies astride the crest: where the long waves stand within `line` of
//            the sea's height of where they stood `ago` seconds before; it leaves lace
//            behind it, thinning until they have fallen by `trail`
export const SEA_FOAM = {
  drift: 1.2, gusts: 4,
  lag: 30, turn: 0.004, ease: 8,
  calm: 0.55, gale: 1.45, rough: 2.2, light: 0.7,
  cover: 0.9, coverPow: 1.6, rain: 0.6, home: 0.4,
  lace: { surf: 0.035, surfWide: 0.05, surfCalm: 0.45, shelf: [0.2, 0.85], reach: 0.08, reachAt: 0.75, open: 0.5, openFrom: 0.75 },
  cap: { along: 26, across: 13, crest: 0.22, wide: [3, 7], thick: [0.8, 1.4], grow: 1.6, bow: 1.2, burst: 0.3, white: 1.3, dissolve: 0.6, fade: [1.5, 3], see: [3, 8] },
  breaker: { from: 0.4, top: [1.7, 0.6], home: 0.5, rag: 0.3, ago: 0.7, line: 0.085, trail: 0.4 },
};

// Ice growlers (rogue.js, rough-water.js): loose ice adrift in one zone. The sea there
// is cut into squares `cell` metres across; a square holds a growler `chance` of the
// time where the zone is at its worst, none where it is weaker than `from`. Each
// reaches `r` metres from its middle and wanders up to `drift` metres round its place,
// once in `period` seconds. `see`: how far from the boat they are drawn; `shore`: none nearer
// an island than this.
export const GROWLERS = { zone: 'reach', cell: 60, chance: 0.5, from: 0.3, r: [1.8, 3.2], drift: 14, period: [90, 160], see: 380, shore: 70 };

// Salvage adrift (barrels and crates the boat sails over for gold). `scale`: how much
// bigger than the props of the same name ashore, so they can be seen from the helm;
// `ride`: how high their middle floats above the wave, `bob` how far it rises and falls;
// `pickup`: how close (m) the boat must pass to haul one in.
export const FLOTSAM = { scale: 1.8, ride: 0.35, bob: 0.15, pickup: 6.5 };

// The fishing boats moored at the ports (sea-town.js, sea-saltmarsh.js), at a size of 1:
// `len` and `beam` where they ask the water (rideWaves in waves.js: a little inside the
// hull's ends and sides), `sink` how far under the water their waterline (y = 0) sits,
// and `boards` the bottom boards' half-width, height and half-length, as fishingBoat
// draws them: the sea must stay under those (tools/check.mjs ride).
export const MOORED = { len: 4.6, beam: 1.85, sink: 0.16, boards: [0.95, 0.5, 2.3] };

export const UPGRADES = [
  {
    key: 'sail', name: 'Sails', stat: 'Top speed', icon: 'sail',
    tiers: [
      { label: 'Patched Canvas', cost: 0, value: 1.3 },
      { label: 'Sturdy Canvas', cost: 120, value: 1.55 },
      { label: 'Clipper Rig', cost: 400, value: 1.85 },
      { label: 'Windweaver Silk', cost: 1000, value: 2.2 },
      { label: 'Clipper Topsails', cost: 1200, value: 2.55 },
      { label: 'Royal Sunsilk', cost: 1800, value: 2.9 },
    ],
  },
  {
    key: 'hull', name: 'Hull', stat: 'Hull strength', icon: 'hull',
    tiers: [
      { label: 'Driftwood Hull', cost: 0, value: 100 },
      { label: 'Oak Planking', cost: 120, value: 150 },
      { label: 'Copper-Clad Hull', cost: 400, value: 220 },
      { label: 'Ironheart Hull', cost: 1000, value: 320 },
      { label: 'Teak Galleon Hull', cost: 1200, value: 450 },
      { label: 'Leviathan Flagship', cost: 1800, value: 600 },
    ],
  },
  {
    key: 'rudder', name: 'Rudder', stat: 'Turning', icon: 'rudder',
    tiers: [
      { label: 'Old Tiller', cost: 0, value: 1.0 },
      { label: 'Balanced Rudder', cost: 100, value: 1.25 },
      { label: "Ship's Wheel", cost: 300, value: 1.5 },
      { label: 'Master Helm', cost: 800, value: 1.8 },
      { label: "Admiral's Helm", cost: 900, value: 2.1 },
      { label: 'Golden Compass Helm', cost: 1300, value: 2.4 },
    ],
  },
  {
    key: 'keel', name: 'Keel', stat: 'Storm & impact resistance', icon: 'keel',
    tiers: [
      { label: 'Shallow Keel', cost: 0, value: 0 },
      { label: 'Weighted Keel', cost: 150, value: 0.35 },
      { label: 'Storm Keel', cost: 450, value: 0.6 },
      { label: 'Leviathan Keel', cost: 1100, value: 0.8 },
      { label: 'Twin Bilge Keels', cost: 1100, value: 0.87 },
      { label: 'Runic Abyss Keel', cost: 1600, value: 0.93 },
    ],
  },
  {
    key: 'lantern', name: 'Lantern', stat: 'Night light', icon: 'lantern',
    tiers: [
      { label: 'Candle Lamp', cost: 0, value: 28 },
      { label: 'Oil Lantern', cost: 80, value: 48 },
      { label: 'Brass Lantern', cost: 250, value: 75 },
      { label: 'Starlight Beacon', cost: 700, value: 110 },
      { label: 'Twin Lanterns', cost: 600, value: 150 },
      { label: 'Lighthouse Heart', cost: 900, value: 200 },
    ],
  },
  {
    key: 'spyglass', name: 'Spyglass', stat: 'Charting range', icon: 'spyglass',
    tiers: [
      { label: 'Bare Eyes', cost: 0, value: 320 },
      { label: 'Brass Spyglass', cost: 150, value: 480 },
      { label: "Captain's Glass", cost: 450, value: 680 },
      { label: 'Farseer Lens', cost: 1000, value: 950 },
      { label: 'Mounted Telescope', cost: 1000, value: 1250 },
      { label: 'Astral Telescope', cost: 1500, value: 1600 },
    ],
  },
];

// The mountain wakes (docs/feature-plan.md, Phase 13): Saltmarsh Harbor's mountain turns out
// to be a volcano, and the town is carried to Saffron Reach in three trips. eruption-rules.js
// has the rules; eruption.js and eruption-run.js run them.
//   from, to   the two islands' ids: the port that burns and the island the town moves to
//   peak, exp  the mountain's height and how steeply it stands (world.js); the coast, the
//              dock and the town's houses stay where they were
//   omen       the low rumble while docked at `from`: once this journal is found, every so
//              many seconds (game time)
//   call       the smoke is seen from within this many metres, or at the next port;
//   arrive     the run begins this close
//   fair       from the call to the run, the weather is `weather`, and while the boat heads
//              within `within` radians of Saltmarsh's dock the wind comes round (over `ease`
//              seconds) to put her `reach` radians off it: her best point of sail
//   people     the town, and how many a boat carries a trip (Sable takes the rest)
//   board      come alongside under `speed` m/s (6 kn) and hold for `hold` seconds
//   loaded     a boat with townsfolk aboard: this much of its speed and of its turning
//   trips      index 1-3 (0 is the mountain at rest). `every`: seconds from one aimed
//              volley to the next; `shots`: how many in a volley, and the chance of each
//              count; `warn`: seconds from the ring on the water to the fireball; `stray`:
//              seconds between fireballs that fall at random in the channel; `severity`:
//              the sea, as rough water counts it (ROUGH); `seeing`: how far you can see,
//              in metres (0 = clear); `wave`: the flank slides into the sea; `aim`: the
//              share of volleys truly aimed (the rest land `wide` metres ahead of a boat
//              that holds its course: a warning, close enough to scare)
//   direct     a fireball this close to the hull is a direct hit; out to `near` a near
//              miss; `clear`: the rules leave this much more than `near` for a way out,
//              for a helm put over `react` seconds after the ring shows (a player's eye
//              and hand)
//   wall, gap  a volley lands in a line across the course: shots `wall` metres apart,
//              with one stretch of clear water `gap` metres wide; `stagger`: seconds
//              between one shot of a volley and the next
//   reach      strays fall within this many metres of the boat, so they are seen
//   share      what a hit costs, as a share of the hull's full strength, at hull tier
//              `hull.from` with no keel. It falls by `hull.step` for each tier above, and
//              by no more than `hull.most`; the keel counts for `keel` of itself (less
//              than in rough water, ROUGH.keel: this is the hull's test)
//   patch      putting people ashore, a hull under this share is patched up to it;
//   rescue     if the hull runs out, you come to at the jetty with this much
//   alongside  nothing is aimed at a boat within this many metres of either dock
//   dock       a prompt to board or land shows this close to a dock (as docking at a port)
//   ash        the ashfall zone (sea-zones.js): `ease` seconds for its strength to follow
//              the trip (so the boat's motion never jumps), `wear` how much of rough water's
//              battering it does (the channel is short: the fireballs and the wave are the
//              cost, not the wear), `calm` the still water round each dock
//   slide      the great wave on the last loaded crossing: it comes once the boat is this
//              share of the way across, with `warn` seconds from Sable's shout to the crest
//   sable      the Redwing's shuttle: m/s loaded and empty, `lane` metres off the line from
//              dock to jetty at mid-channel (so the two ships pass), `board` seconds at a
//              dock, `pass` metres apart that counts as passing, `hold` seconds she waits
//              for the harbormaster on the last trip once you are loaded, and `after` seconds
//              after your last boatload is ashore before hers counts too (she comes in behind)
//   deck       seconds a fire on deck burns after a direct hit
//   quests     the refugees' five quests (13.3, eruption-rules.js REFUGEE_QUESTS): `gold` for
//              each in order (the bell pays none); the first is `crates` crates afloat in the
//              channel, laid from `seed` within `wide` metres of the line from dock to jetty
//              and `apart` from each other, fished out within `reach` metres at under `speed`
//              m/s; `after`: days after the mountain before the first is asked
// The damage targets these are to be tuned to are in docs/feature-plan.md (Phase 13).
export const ERUPTION = {
  from: 6, to: 71,
  peak: 95, exp: 1.8,
  omen: { journal: 'IV', every: [40, 110], first: [8, 20] },
  call: 2500, arrive: 500,
  fair: { weather: 'breezy', reach: 1.75, within: 1.2, ease: 5 },
  people: 90, carry: 15,
  board: { speed: 5, hold: 1.5 },
  loaded: { speed: 0.9, turn: 0.9 },
  trips: [
    { every: null, shots: [], warn: 0, stray: null, severity: 0, seeing: 0 },
    { every: [9, 12], shots: [1], warn: 3.5, stray: [14, 22], severity: 1, seeing: 0, aim: 0.3 },
    { every: [6, 8], shots: [0.65, 0.35], warn: 3.0, stray: [7, 12], severity: 2, seeing: 1400, aim: 0.25 },
    { every: [5, 6], shots: [0, 0, 1], warn: 2.5, stray: [3, 6], severity: 3, seeing: 250, wave: true, aim: 0.3 },
  ],
  direct: 6, near: 14, clear: 2, react: 0.4, wide: 30,
  wall: 20, gap: 18, stagger: 0.25,
  reach: 220,
  share: { direct: 0.14, near: 0.04 },
  hull: { from: 2, step: 0.1, most: 0.3 },
  keel: 0.3,
  patch: 0.25, rescue: 0.3,
  alongside: 60, dock: 34,
  ash: { ease: 20, wear: 0.12, calm: 70 },
  slide: { at: 0.4, warn: 9 },
  sable: { loaded: 7.5, empty: 9, lane: 45, board: 6, pass: 160, hold: 3, after: 3 },
  deck: 6,
  quests: { gold: [150, 180, 220, 260, 0], crates: 5, seed: 1303, wide: 150, apart: 120, reach: 15, speed: 7, after: 1 },
};

// Phase 20: the Yeti caught in a whaler's ropes on a plateau near Frostharbor
// (ashore/yeti-layout.js lays it out, ashore/yeti-rules.js is the fight; first values).
//   was      the island's name as the world's dice placed it (world.js gives it SECRET_ISLANDS.yeti
//            with no dice): Lark Rest, a cold teardrop 1.3 km east of Frostharbor, its round head high
//   at       where the plateau's middle is, from the island's centre (m, at sea), and `turn`: how far
//            the level is turned from the sea's axes (half a turn: the path comes up from the tail,
//            which is the level's +z and the sea's -z). ashore/yeti-layout.js, yetiToSea
//   plateau  r: its radius (m: 32 across), y: how high it stands; the bank round its rim
//            rises `bank` m over `bankW` m, and beyond it the ground falls away `drop` m. The
//            path comes up through a gap in the bank `gap` m wide (on the +z side, before `turn`)
//            and goes down `pathDrop` m over `pathLen` m (the climb: 20.2). The lantern, the
//            checkpoint, is `lantern` m out, where the path comes up
//   yeti     his body as you bump into it, sitting: `r` m round, `h` tall
//   stakes   `n` of them `at` m from the middle, the first `first` radians round from the path,
//            `r` m round and `h` tall; the knot at the foot of each is `knot` m up and `in` m
//            nearer him than the stake. Each rope runs from his shoulders (`shoulder` m up,
//            `sit` m out) down to its knot, `thick` m through; you kneel `side` m to one side of it
//   rocks    three for cover, `at` m out, half way between two ropes (`first`: the first's
//            angle), `r` m round, `h` tall
//   ring     the inner ring's radius (where it crosses a rope that is a hop) and the outer's (no rope)
//   untie    seconds of work a knot takes (it keeps what you'd done); `reach`: how near its knot
//            you must stand
//   fight    he throws only at someone more than `ring` m from the lantern, the first `first` s
//            after they come in; `body`: how far from your middle a splash still hits you (m, a little
//            under the capsule's radius); `tall`: a splash under your feet by more than this misses
//   windUp, flight, splash   seconds he shows a throw; seconds the lob is in the air; m across
//   stages   by knots left: from `knots` down, he aims `aim` ('here': where you are; 'ahead': where
//            you'll be; 'fan': three, where you'll be and `fan` m to each side), a throw every `gap` s
//            (release to release); `double`: the share of throws with a second `after` s later;
//            `roller`: every this many throws is a great snowball rolled along the ground instead
//   lead     the furthest ahead of you he aims (m)
//   roller   its wind-up (s), speed (m/s) and radius (m); rolled only at someone `min` m off, or more
//   hide     seconds behind a rock before his next is a high lob over it, `high` times as long in the air;
//            behind a rock is within `shade` m of its far side
//   apart    no two snowballs land within `apart` s of each other in the same place
//   hits     mittens a try; `grace`: seconds after a hit before the next can land
//   knock    a hit's knock-back (controller.js knock): `push` m/s, a hop of `hop` m/s, no steering for
//            `reel` s; it carries you `reach` m at most (checked)
//   out      seconds from the third hit until you come round by the lantern
//   gentle   after `after` knock-outs in one visit, everything he does takes `slow` times as long;
//            after `keep`, the knots you've untied stay untied
//   react    how late the test runner (yetiPilot) reacts, after the shadow ring shows (s)
// 20.5, the game around the fight (yeti.js at sea, ashore/yeti-play.js on the island):
//   rim      where he sits once he's free: `a` radians round from the path and `r` m out, facing out to sea
//            (clear of the stakes, the rocks, the lantern and the flower)
//   free     the freeing (ashore/yeti.js), seconds from the last knot: he stands, scoops one more, drops it on
//            your head, laughs and shakes, lopes to the rim at `lope` m/s and calls once he's there
//   sea      the wail at sea: heard within `hear` m of the plateau at night (sky.js night over `night`) or in fog
//            (weather fog over `fog`), every `every` s (from, to); `near`: this close it's "Louder now";
//            `seen`: freed, he is drawn on his rim at sea `scale` times his size, so he reads from the water
//   gold     what the old salt at Frostharbor pays; `search`: the tracker's circle round the island,
//            `r` m (600 m across) with its middle `off` m from the plateau
export const YETI = {
  was: 'Lark Rest', at: { x: -3, z: 24, turn: Math.PI },
  plateau: { r: 16, y: 24, bank: 1.1, bankW: 0.9, drop: 9, gap: 3, pathDrop: 2.5, pathLen: 9, lantern: 14.3 },
  yeti: { r: 1.3, h: 2.2 },
  stakes: { n: 6, at: 11, first: Math.PI / 6, r: 0.12, h: 0.8, knot: 0.3, in: 0.2, shoulder: 1.4, sit: 0.8, thick: 0.08, side: 0.5 },
  rocks: { at: 6.5, first: Math.PI / 3, r: 1.1, h: 2 },
  ring: { inner: 9, outer: 13.3 },
  untie: 1.8, reach: 1.1,
  fight: { ring: 3, first: 0.3, body: 0.25, tall: 1.4 },
  windUp: 0.7, flight: 1, splash: 1.2,
  stages: [
    { knots: 6, aim: 'here', gap: 2.2 },
    { knots: 4, aim: 'ahead', gap: 1.8, double: 0.3, after: 0.6 },
    { knots: 2, aim: 'fan', gap: 1.5, roller: 4 },
  ],
  fan: 2.6, lead: 6,
  roller: { windUp: 1, speed: 7, r: 0.45, min: 7 },
  hide: 3, high: 1.4, shade: 2.5,
  apart: 0.5,
  hits: 3, grace: 1.2,
  knock: { push: 4.8, hop: 4.2, reel: 0.45, reach: 2.4 },
  out: 3,
  gentle: { after: 2, slow: 1.15, keep: 4 },
  react: 0.35,
  rim: { a: 2.2, r: 13.8 },
  free: { stand: 1.2, scoop: 2.2, drop: 3.1, huff: 3.6, lope: 5.4, speed: 2.6 },
  sea: { hear: 900, near: 260, night: 0.6, fog: 0.45, every: [8, 14], scale: 1.6 },
  gold: 250, search: { r: 300, off: 140 },
};

// Grandfather's anchor, refitted a piece at a time (state.upgrades.anchor,
// 0-4). Each tier opens one more biome to going ashore. The shipwright offers
// a tier once you own `needs`; its fitting waits in a vault on an island of
// biome `from`, and fitting it costs `cost` gold. Perks add up: `range` is how
// far from the shore you can land, `speed` the fastest you can drop anchor
// (m/s; the HUD shows m/s × 1.2 as knots), `storm` that the anchor holds in a
// storm while you're ashore (without it, it drags: ashore/anchor-drag.js).
export const REFITS = [
  { label: "Grandfather's anchor", biome: 'temperate' },
  { label: 'Grapnel arms', biome: 'rocky', from: 'temperate', needs: { key: 'rudder', lvl: 1 }, cost: 150, range: 62 },
  { label: 'Coral flukes', biome: 'tropical', from: 'rocky', needs: { key: 'hull', lvl: 2 }, cost: 300, speed: 6.7 },
  { label: 'Tempered chain', biome: 'volcanic', from: 'tropical', needs: { key: 'keel', lvl: 2 }, cost: 500, storm: true },
  { label: 'Ice spikes', biome: 'cold', from: 'volcanic', needs: { key: 'hull', lvl: 3 }, cost: 800 },
];
// A storm while you're ashore (ashore/anchor-drag.js): without the tempered
// chain the anchor drags once the storm is past `start` (weather.p.storm,
// 0-1), you have `time` seconds to get back aboard, and if you don't she takes
// `hull` of her hull on the rocks. It holds again once the storm eases below `end`.
export const ANCHOR_DRAG = { start: 0.6, end: 0.3, time: 90, hull: 0.2 };
// Biomes that have ashore levels. Each Phase 4 biome PR adds its own; a
// refit is only offered once its biome is here.
export const ASHORE_BIOMES = new Set(['temperate', 'rocky', 'tropical', 'volcanic', 'cold']);
// Islands with a secret level, by name (an easter egg: nothing in the game points to it). The ridge walk
// (ashore/ridge.js) is Spindle Highlands' level; world.js gives the island its dome and its chart picture.
// Tumbledown Key is here too, though it is no secret (it is on the chart, and meant to be found): its level
// (ashore/tumbledown.js) is picked by name the same way, and it is an ordinary island otherwise. So is the
// Yeti's island (Phase 20, ashore/yeti.js; the name is a first go, until the phase's words are approved).
export const SECRET_ISLANDS = { ridge: 'Spindle Highlands', tumbledown: 'Tumbledown Key', yeti: "Whaler's Fell" };
// Tumbledown Key at sea (world.js, sea-tumbledown.js). `was`: the name the world's dice gave the island, which
// world.js changes (so nothing else in the world moves); `base`: how wide the ruin's foot is (m); `gate`: where
// round the island the gate stands on the beach (radians).
export const TUMBLEDOWN = { was: 'Shell Islet', base: 30, gate: 2.3 };
export const AGROUND = -0.7;  // a boat runs aground where the sea bed is higher than this (boat.js); nothing in a town stands over water deeper (town-layout.js)
export const LAND_RANGE = 46; // how close to the shore the boat must be to land (before the grapnel)
export const LAND_SPEED = 5;  // boat speed (m/s) below which you can drop anchor (before the coral flukes)

/** The anchor tier an island's biome needs (0 for temperate; -1 for a biome no refit opens). */
export const refitFor = (biome) => REFITS.findIndex((r) => r.biome === biome);

/** A perk of the refits up to `tier`: the last tier that sets it wins. */
export function refitPerk(tier, key, fallback) {
  let v = fallback;
  for (let i = 1; i <= Math.min(tier, REFITS.length - 1); i++) if (REFITS[i][key] != null) v = REFITS[i][key];
  return v;
}

export function upgradeValue(levels, key) {
  const u = UPGRADES.find((u) => u.key === key);
  return u.tiers[Math.min(levels[key] || 0, u.tiers.length - 1)].value;
}

// On-foot movement (going ashore). The controller uses these, and level
// builders must keep every required jump inside `design` (with margin).
export const ASHORE = {
  radius: 0.32,          // capsule radius (m)
  height: 1.7,           // capsule height, feet to head
  stepUp: 0.35,          // ledges this high are walked up without jumping
  airStep: 0.15,         // …and this high from the air, near the top of a jump or falling, pushing into it (the feet's round adds ~0.18)
  corner: 0.12,          // a head that clips the edge of a ceiling is nudged this far aside at most, and rises on
  slopeMax: 0.75,        // steepest walkable ground (radians, ~43°)
  walk: 4.3, run: 7.0,   // top speeds (m/s)
  accel: 45, airAccel: 14, friction: 24,
  gravity: 30,
  jumpVel: 9.6,          // a held jump: apex ≈ 1.56 m, 0.66 s in the air (controller.js, jumpArc)
  // Shares of gravity through a jump (controller.js, gravityScale): falling,
  // near the top of a held jump (upward or downward speed under hangSpeed),
  // and rising after jump is let go early (a lower jump)
  fallGravity: 1.6, hangGravity: 0.6, hangSpeed: 1.5, cutGravity: 2,
  coyote: 0.1, buffer: 0.12,
  touch: { coyote: 0.13, buffer: 0.15 }, // …on a touch screen, which lags a little more
  maxFall: 32,
  // Level design limits for *required* moves (comfortable, not frame-perfect);
  // launchUp and launchReach: the most a steam vent throws you up, and how far
  // from the vent's middle what it throws you to may start
  // iceGap and iceWidth: the widest gap a required jump onto or off ice may
  // cross, and the narrowest that ice may be; gustHops: the most hops one
  // gust may blow across; ladder and ladderMin: the tallest and the shortest
  // a ladder may be; ladderHead: how deep the flat place at its head must be;
  // swim, swimMin: the tallest and the shortest waterfall to swim up; swimFor: the
  // longest it may take with the stick held up (s);
  // ladderPair: two ladders side by side with no more than this between them
  // are a pair (a jump to one side reaches from one to the other);
  // stepWall: the lowest and the tallest wall a boulder may be the step up
  // (more than any jump climbs, no more than two hops with it); boulderR: the
  // least and the most a boulder's radius may be; groove: the longest a groove
  // may be; grooveBend: the sharpest its one bend may be (radians);
  // vine: the shortest and the longest a vine may be; vineChain: the most
  // vines in a row; vineWindow: in every swing, with a standing jump and no
  // pumping, letting go must land you across for at least this long (s);
  // vineClear: the least room under your feet and round you all the way
  // along a vine's swing; vinePump: a vine that says `pump: true` is too far
  // from its far side for a plain swing, and leaning on the stick must get
  // you across within this many swings
  design: { jumpUp: 1.15, gapWalk: 1.9, gapRun: 3.4, safeDrop: 6, launchUp: 6, launchReach: 1.6, iceGap: 1.1, iceWidth: 1.5, gustHops: 2,
    ladder: 8, ladderMin: 2, ladderHead: 1.2, ladderPair: 1.2, swim: 7, swimMin: 2.5, swimFor: 9,
    stepWall: [1.7, 2.2], boulderR: [0.6, 1], groove: 14, grooveBend: 1.5708,
    vine: [3, 9], vineChain: 3, vineWindow: 0.3, vineClear: 0.15, vinePump: 6 },
  // Steam vents (ashore/hazards.js): a vent throws you `over` m higher than
  // what it serves, so there is time at the top to step across; while still
  // rising faster than `steerAbove` m/s you only drift (`steer` of your speed
  // and grip), so the rock you are going up beside can't catch you; a vent
  // rests `cooldown` s after it fires
  vent: { over: 2.6, steerAbove: 6, steer: 0.2, cooldown: 0.6 },
  // Crumbling basalt: it shakes for `hold` s after you land on it, then falls,
  // and is back `back` s later
  crumble: { hold: 1.0, back: 3.5 },
  // Ice (a surface tagged 'ice', ashore/controller.js): on it you speed up
  // and turn at `accel` and slow down at `friction`, a fraction of the grip
  // of other ground, so you slide on when you let go of the stick
  ice: { accel: 9, friction: 2.5 },
  // Wind gusts (ashore/hazards.js): a gust rests `rest` s, gives `warn` s of
  // warning, then blows for `blow` s, carrying you along at `push` m/s while
  // you are in the air; on your feet you feel `ground` of it, on ice `ice`
  // of it. It builds and dies away over `ramp` s
  gust: { rest: 3.6, warn: 0.9, blow: 2.2, push: 3.2, ground: 0.35, ice: 0.8, ramp: 0.25 },
  // Ice slides (ashore/slide.js): you set off at `push` m/s; `gravity` pulls
  // you down the slope (m/s², by how steep it is), less `grip` of it on the
  // flat and `drag` × speed² of air; never slower than `min` (so every ride
  // ends) nor faster than `max`; once it is on the ground, a ride slower than
  // `stall` is over; at the bottom you keep at most `exit` m/s
  slide: { push: 2.5, gravity: 13, grip: 0.04, drag: 0.033, min: 3, max: 20, stall: 5, exit: 6.5 },
  // Ladders (ashore/ladders.js): you climb at `up` m/s and slide down at up to
  // `slide` m/s, gathering speed at `drop` m/s² and stopping at `brake` m/s²
  // when you let go of the stick. On one your feet are `hold` m out from the
  // wall. You take hold from the ground within `reach` m of that, the stick
  // within the cone (`cone`: its cosine, 45°) of straight at the ladder; in
  // the air within `catch` m. Jump kicks you off backwards at `kick` m/s with
  // a hop of `hop` m/s (about 1.5 m back), or with the stick to one side, that
  // way at `side` m/s; the ladder you left can't be taken again for `rest` s.
  // Taking hold takes `take` s and climbing over the head `over` s; from the
  // ledge (within `head` m of the head) you step down onto it `mount` m below
  // the head. Rungs are `rung` m apart.
  ladder: { up: 2.4, slide: 7, drop: 22, brake: 40, hold: 0.36, reach: 0.5, cone: 0.7071, catch: 0.5,
    kick: 4, hop: 5.2, side: 3.6, rest: 0.35, take: 0.12, over: 0.3, head: 1.3, mount: 0.6, rung: 0.3 },
  // Swimming up a waterfall (ashore/swim.js): `up` m/s with the stick held, more and less by `beat` of it as each stroke
  // of `stroke` s goes by; let go, the water carries you down at `sink` m/s; down on the stick dives at `dive`; across it at
  // `side`. Your speed eases to those at `ease` (1/s). A leap (jump) sets off at `leap` m/s and is spent in `leapFor` s,
  // and there isn't another for `tired` s after it. Your feet are `hold` m out from the rock, and never within `edge` m of
  // the water's edge; you take to it from within `reach` m of that, the stick within the cone (`cone`: its cosine, 45°) of
  // straight at it. It takes `take` s to get in, `over` s to get over the lip once you are `lip` m under it, and once set
  // down at the foot you can't take to it again for `rest` s. A surge comes over the lip every `every` s, from `from` m
  // above it, runs down at `speed` m/s and carries you back at `push` m/s for `for` s.
  swim: { up: 2, beat: 0.45, stroke: 0.6, sink: 1.3, dive: 3.4, side: 1.3, ease: 9, leap: 5.2, leapFor: 0.42, tired: 0.75,
    hold: 0.5, edge: 0.4, reach: 0.5, cone: 0.7071, take: 0.25, over: 0.5, lip: 0.35, rest: 0.4,
    surge: { every: 3.4, from: 1.6, speed: 3.4, push: 2.4, for: 0.38 } },
  // Boulders (ashore/boulders.js): lean into one for `lean` s, within `reach` m
  // of it, standing behind it (`behind`: the cosine of how far off its line you
  // may stand) with the stick within the cone (`cone`: its cosine, 40°) of along
  // its groove, and it rolls ahead of you at `speed` m/s for as long as you push.
  // A block of ice slides on at `slide` m/s by itself; a boulder pushed off its
  // groove's edge goes on down to its seat at `tip` m/s, sinking over `drop` m
  // of the way. Basalt in lava glows for `cool` s. The camera stands `pull` m
  // further back while you push.
  boulder: { lean: 0.25, reach: 0.14, behind: 0.8, cone: 0.766, speed: 1.6, slide: 3.2, tip: 2.6, drop: 1.1, cool: 4, pull: 1.1 },
  // Vines (ashore/vines.js): in the air within `catch` m of a vine's lower two
  // thirds you take hold, and hang with your feet `hang` m under its knot,
  // sliding to it at `slide` m/s (`take` s at least). It swings as a pendulum
  // under `gravity` m/s² (less than a fall's, so a swing has time in it), with
  // the speed you came with along its plane, and never less than `least` m/s:
  // that swing goes on for as long as you hang. The stick along the swing adds
  // `pump` rad/s² while you go that way, up to `max` radians out (65°); what
  // you pumped dies away at `damp` a second. Jump lets go, with the swing's
  // speed and `lift` m/s up; the vine you left can't be caught again until you
  // land or catch another, and swings on by itself, dying away at `still` a
  // second. A swing short of the least is fed at `feed` rad/s². The camera
  // stands `pull` m further back, side-on.
  vine: { catch: 0.6, hang: 1.78, slide: 9, take: 0.14, gravity: 16, least: 5, pump: 0.4, max: 1.1345, damp: 0.22, feed: 0.8,
    lift: 2, still: 0.9, pull: 3.2 },
  // The boulder run (ashore/run.js): a ride down a gully with a boulder behind you
  // (`chase`, since `run` is the speed you run at).
  //   start    seconds the boulder takes to roll out of its door before you set off;
  //            `ramp`: seconds you take to get up to `speed` (m/s, forward by itself)
  //   steer    m/s across the gully at most, reached at `steerAccel` m/s²
  //   duck     a slide lasts this long at least, and this long at most if held (s);
  //            `duckBuffer`: a duck asked for in the air happens on landing if it was
  //            this lately; `duckRest`: seconds before the next one
  //   coyote   seconds over a gap's edge in which a jump still counts
  //   stumble  seconds a hit staggers you, at `slow` of your speed (it costs
  //            stumble × (1 − slow) s of your lead); `scramble`: seconds to climb out
  //            of a gap you fell into, `sink` m down in it
  //   close    the lead (s) the boulder keeps on a clean run. Further ahead than that
  //            and it gains `gain` s a second; nearer, it gives back `forgive` s a
  //            second, so two mistakes close together are the end and two far apart
  //            aren't. It has you when it is within `touch` m of rolling over you
  //   hit      how far to each side of your middle counts as you (m): less than the
  //            capsule, so a brush isn't a hit; `lip`: how far short of a gap's far
  //            edge still lands; `coin`: how near a coin is picked up (along, across, up)
  //   out      m past the gate over which you come to a stop; `after`: seconds the
  //            view stays on the gate once the boulder has jammed in it; `flat`:
  //            seconds you lie flat before the fade
  //   look     seconds ahead down the gully the camera turns to face
  //   cam      the view on a run: `pitch` above level on a clean run, up to `close` as the
  //            boulder closes (so it is never between the camera and you), `back` while it
  //            looks back up the gully; `extra` m further off than usual, and `loom` m more with the boulder on your heels with its target `behind` m back (so it comes up into the bottom of the view); its target `ahead`
  //            m in front of you (times `tall` on a screen held upright); it swings round at `turn` and follows bends at `follow`
  //   shake    how far the boulder shakes the view when it is on your heels (m)
  // Limits for a level's run (validateRun): `apart`, the least time between two
  // obstacles, and `apartMixed`, between a jump and a duck (s); `sight`: every
  // obstacle can be seen this long before you reach it, and `react` is how late the
  // test runner reacts; `gap`: the widest gap (m); `log`: the tallest log; `bar`: how
  // high a bar's underside may be; `lane`: the narrowest way past a rock; `length`:
  // how long a run may last (s); `half`: the narrowest and widest a gully's half
  // width may be
  chase: { start: 2, ramp: 1, speed: 7.5, steer: 4.5, steerAccel: 34, duck: [0.7, 1.2], duckBuffer: 0.2, duckRest: 0.12, coyote: 0.1,
    stumble: 1.2, slow: 0.5, scramble: 1, sink: 0.9, close: 1.4, gain: 0.15, forgive: 0.05, touch: 0.2,
    hit: 0.22, lip: 0.3, coin: [0.9, 0.8, 1.2], out: 8, after: 1.1, flat: 1.3, look: 3,
    cam: { pitch: 0.5, close: 1.22, back: 0.24, extra: 1.6, loom: 3.2, behind: 4, ahead: 3, tall: 0.2, turn: 5, follow: 3.5 }, shake: 0.16,
    apart: 1, apartMixed: 1.2, sight: 2, react: 0.35, gap: 3, log: 0.8, bar: [1.0, 1.2], lane: 1.8, length: [35, 60], half: [2.6, 4] },
  // The avalanche (Phase 19): a run's own numbers over `chase` (run.tune) for a slide down a trough of ice
  // with the snow behind you: Frostspire's, and the ice gully's. Quicker than a run on foot, so a crevasse
  // may be wider (`gap`, m: the same time in the air), and shorter for opening with a plunge (`length`, s).
  // Limits that are times stay `chase`'s, so the distances follow from the speed. First values: feel is
  // tuned in the browser (19.5). `cam`: you sit, so the view on a clean run is the one a run on foot only
  // has with the boulder near: further off and higher, looking less far ahead, so that you are up in the
  // picture and not under its bottom edge.
  avalanche: { speed: 10, gap: 4, length: [22, 40], cam: { pitch: 0.64, extra: 2.8, ahead: 0.9 } },
  // Crabs and gulls (ashore/critters.js): gentle obstacles on generated islands.
  // A bump knocks you `push` m/s away with a hop of `hop` m/s; you can't steer or
  // jump for `reel` s (until it has run its course), and nothing bumps you again
  // for `grace` s. `reach`: the furthest a bump may carry you (checked);
  // every place one can happen has that much plain ground round it, and `margin`
  // more. `count`: [crabs, gulls] by tier (a big medium island has a second gull).
  //   crab  it walks its patrol at `speed` m/s, resting `rest` s at each end; within
  //         `wary` m of its line it sidles across to stand in your way; it bumps what
  //         comes within `touch` m, unless your feet are `over` m above it (so a jump
  //         clears it); then it runs off at `flee` × its speed and sulks for `sulk` s
  //   gull  it circles `height` m over its patch; once you have been on the patch
  //         `wait` s it cries, hangs `warn` s, then dives at `dive` m/s at where you
  //         stood when it set off: walk on and it misses, stand and it bumps you
  //         (within `touch` m). It roosts once it is darker than `night`
  critter: { push: 4.8, hop: 4.2, reel: 0.45, grace: 1.2, reach: 2.6, margin: 0.4,
    count: { easy: [2, 1], medium: [3, 1], hard: [4, 2] },
    crab: { speed: 1.5, flee: 2.4, wary: 2.8, touch: 0.62, over: 0.5, rest: [0.8, 2.2], sulk: 3 },
    gull: { height: 6.5, speed: 4.2, wait: [4.5, 8], warn: 1.1, dive: 13, touch: 0.8, night: 0.6 } },
  // How jumps and landings feel (ashore/camera.js, ashore/dust.js, ashore.js).
  //   camHold  in the air the camera keeps the height of the ground you left; it follows
  //            you down below it, and up only once you are this many m above it (a vent)
  //   squash   the least landing squash (0-1 of a hard fall's), so plain hops land too
  //   dust     a landing faster than this (m/s) kicks up dust; every take-off does
  //   turn     at a run (over this share of `run`), turning harder than `turnCos`
  //            (the cosine between where you go and where you want to) kicks up a little,
  //            no more often than every `turnGap` s
  //   buzz     on a touch screen, a landing faster than this (m/s: a drop of about 3 m)
  //            shakes it for `buzzMs` ms, more the harder
  feel: { camHold: 2.4, squash: 0.18, dust: 3, turn: 0.75, turnCos: 0.2, turnGap: 0.2, buzz: 17, buzzMs: [18, 40] },
};

// Under the keel (Phase 23): the on-foot controller with numbers of its own, over
// ASHORE's (`new CharacterController(level, DIVE)`). In a heavy helmet you walk
// on the bottom: slow to get going and to stop (`accel`, `friction`), a jump
// that floats up about 2.2 m and comes down slowly (`gravity`, `maxFall`), about
// a second and a half in the water; holding jump while falling sinks at `sink`
// of that (dive-air.js). Rules: dive-rules.js (the gear, the sites, when you may
// dive), ashore/dive-air.js (the dial, air bells, the hose), ashore/dive-layout.js
// (a site by kind), ashore/dive-pilot.js (the test diver). First values: feel is
// tuned in the test tank (23.2).
//   design  limits for a site's required moves: jumpUp, gapWalk, gapRun as
//           ASHORE's (about three quarters of what the jump really does,
//           `node tools/check.mjs dive` holds them to it); `crack` the widest a
//           crack across the way may be; no drop hurts under water; `chestOut`
//           the least of the hose's reach a site's chest may lie from the line
//   gear    by tier (0 none): how deep the hose reaches (m), how far from the
//           anchor line (m), seconds of air on a full dial, its price
//   needs   the upgrade a shipwright wants fitted first (the Copper-Clad Hull)
//   chest   gold in the chest at a way's end, by the gear the site needs; `job` what
//           a board's job there pays over an ordinary salvage job's, by the same:
//           what the minutes under water and the way back to its board would have
//           earned (debug.income(), 23.8), so that owning gear never costs you gold
//   air     `stop`: the test diver stops this long at every turn (s), where the
//           way bends by more than `turn` (radians); a site must leave it
//           `reserve` of a fill on every stretch; the dial shows low under `low`
//   bell    an air bell: duck your helmet within `r` m of its middle, your feet
//           within `y` m of its floor, and the dial fills in `fill` s
//   hose    fall `under` m below the hose's depth (a crack) and you are set back
//           at the last bell; a site keeps what it needs `edge` m inside the
//           hose's reach
//   line    your anchor and its line lie `side` m to one side of where you come down and
//           `back` m behind; within `up` m of them you can go up (it holds the spot
//           where you come down, and is as wide as a rowboat's on a beach)
//   dive    when you may go over the side (mayDive): slower than `speed` m/s (a
//           haul's), not where the sea is rougher than `rough` (seaAt) nor in a
//           storm, not darker than `dark` (0 day, 1 night) without the lamp
//   kinds   each kind of site: how deep its floor (m, by difficulty, as islands
//           are) and the gear tiers it may need; `hand` is built by hand (23.7);
//           `apart` its own spacing (the Reach is too small for two at 1,500 m)
//   sites   placing them (dive-rules.js): how many of each kind; no two of a
//           kind within `apart` m, nor any two within `gap`; at least `shore` m
//           off any coast (the landing's range and the shelf), `dock` m from a
//           pier, `treasure` m from a beam, `rocks` m from a stack (past the
//           hose); a kelp forest or a wreck off a coast within `coast` m of it;
//           a reef garden in warm water south of `warm` (z) or in home waters;
//           `sight` how near (m) you sail to one to chart it, `over` how near its
//           middle you may dive from
export const DIVE = {
  ...ASHORE,
  walk: 2.4, run: 3.6,
  accel: 14, airAccel: 6, friction: 10,
  gravity: 8, jumpVel: 5.9,
  fallGravity: 1, hangGravity: 1, hangSpeed: 0, cutGravity: 2,
  maxFall: 4, sink: 0.5,
  coyote: 0.15, buffer: 0.15,
  touch: { coyote: 0.18, buffer: 0.18 },
  design: { ...ASHORE.design, jumpUp: 1.6, gapWalk: 2.4, gapRun: 3.8, safeDrop: Infinity, crack: 2.2, launchUp: 5, ladder: 7, chestOut: 0.5 },
  vent: { ...ASHORE.vent, over: 1.8, steerAbove: 3 },
  crumble: { hold: 1.4, back: 4 },
  gust: { ...ASHORE.gust, push: 2.2 },
  ladder: { ...ASHORE.ladder, up: 1.6, slide: 3, drop: 6, kick: 2.4, hop: 3, side: 2 },
  gear: [
    { depth: 0, reach: 0, air: 0, cost: 0 },
    { depth: 10, reach: 45, air: 90, cost: 1000 },
    { depth: 20, reach: 60, air: 120, cost: 3000 },
    { depth: 35, reach: 75, air: 150, cost: 5000, lamp: true },
  ],
  needs: { key: 'hull', lvl: 2 },
  chest: [0, 120, 160, 200], job: [0, 140, 170, 200],
  air: { stop: 2, turn: 0.35, reserve: 0.1, low: 0.25 },
  bell: { r: 1.2, y: 0.6, fill: 1.5 },
  hose: { under: 3, edge: 3 },
  line: { side: 1.6, back: 0.4, up: 2.8 },
  dive: { speed: 7, rough: 0.5, dark: 0.6 },
  kinds: {
    reef: { depth: [4, 9], tier: [1, 1] },
    kelp: { depth: [8, 16], tier: [1, 2] },
    wreck: { depth: [12, 20], tier: [2, 2] },
    ice: { depth: [12, 24], tier: [2, 3], apart: 800 },
    court: { depth: [14, 20], tier: [2, 2], hand: true },
    deep: { depth: [30, 35], tier: [3, 3], hand: true, bare: true, after: 8 }, // (nothing to take: no chest, no coins; `after`: closed until Sable's story is at this chapter, rival.js's FINAL_CHAPTER)
  },
  sites: { count: { reef: 4, kelp: 3, wreck: 5, ice: 2 }, apart: 1500, gap: 500, shore: 90, dock: 250, treasure: 80, rocks: 90, coast: 320, warm: 2500, sight: 180, over: 18 },
  // What lives at a site (ashore/dive-life.js). A bump (a jellyfish's, the moray's) knocks you
  // `push` m/s away with a hop of `hop`; no steering for `reel` s, nothing bumps you again for
  // `grace` s. `reach`: the furthest a bump may carry you (checked); every place one can happen
  // has that much plain sand round it and `margin` more.
  //   jelly  drifts along a line `half` m either side of the way at `speed` m/s, hanging `float`
  //          m over the sand; bumps what comes within `touch` m unless your feet are `over` m above
  //          the sand; `lines` and `each`: how many lines a site has and jellyfish on each, by band
  //   moray  watches the sand within `r` m of its hole; stand slower than `still` m/s there for
  //          `wait` s and it rears, `warn` s later it snaps at where you stood (within `touch` m)
  //   near   how close (m) counts as seeing each of the others; `tall`: and no further above or below
  //   seal   it circles `ring` m off, `high` m up, comes to look for `look` s, then keeps away `rest` s
  //   ship   a whale, dolphins or turtles this near (m) the ship when you go over pass overhead
  life: { push: 2.6, hop: 2.0, reel: 0.4, grace: 1.5, reach: 1.6, margin: 0.3,
    jelly: { speed: 0.55, half: 2.2, touch: 0.7, over: 1.7, float: 1.0, lines: { easy: 1, medium: 1, hard: 2 }, each: { easy: 1, medium: 2, hard: 2 } },
    moray: { r: 1.5, still: 0.6, wait: 1.4, warn: 1.0, touch: 0.9, count: { easy: 0, medium: 1, hard: 1 } },
    near: { shoal: 2.2, ray: 3.2, octopus: 2.8, seahorses: 2.4, clam: 2.6, turtleAsleep: 2.6, seal: 9, eye: 3 }, tall: 3,
    seal: { ring: 7, high: 3.5, look: 2.2, rest: 20 },
    ship: 450 },
};

// The score (music-cues.js, audio/music.js).
//   hold     seconds a newly wanted cue must stay wanted before the music follows it,
//            so it never flips back and forth at the edge of a zone; urgentHold: the
//            same for a cue that can't wait (a storm breaking)
//   brisk, fast   boat speeds (m/s) from which a cue plays its second and third
//            levels: more layers the faster she sails
//   storm    how much of a storm (weather.p.storm, 0-1) brings on the storm's cue;
//            stormLevels: from where it plays its second and third levels
//   roughLevels   how far into rough water (0-1) its cue plays its second and third
//   fog      the weather's fog number below which the fog's cue plays (clear is 1,
//            thick fog 0.18)
//   rain     how much rain (0-1) turns a cue to its rain colour
//   ahead    seconds ahead of the audio clock that the next bar is written out
//   level    the score's own level on the music bus, under the sea
//   sableLead   metres Sable has to lead a race by before its music holds back a layer
//   islandNear  metres from an island's shore inside which its biome colours the sea's cue
//   landmarkNear   metres from a landmark's shore inside which its theme plays at sea;
//            nearLevels: how far in (0-1) it plays its second and third levels
//   climbLevels    ashore: how far up a level (0 the beach, 1 the summit) the island's
//            cue plays its second and third levels
export const MUSIC = {
  hold: 8, urgentHold: 1.5, brisk: 7, fast: 14,
  storm: 0.3, stormLevels: [0.6, 0.85], roughLevels: [0.7, 0.9], fog: 0.4, rain: 0.3,
  ahead: 0.25, level: 1, sableLead: 30,
  islandNear: 600, landmarkNear: 800, nearLevels: [0.35, 0.7], climbLevels: [0.2, 0.85],
  townTop: 0.6, // walking a town: this far up the way to its bench (0-1) everything plays
  aurora: 0.25, // the northern lights' layer plays once they are this bright (0-1)
  ringLevels: [28, 9], ringSlack: 2, // a festival after dark (28.5): metres from the middle of the dance within which `festival` plays its second and third levels, and how far back past a mark before one goes
  depthLevels: [8, 16], depthSlack: 1.5, // under water: metres down from which `under` plays its second and third levels, and how far back up before one goes
};

// The northern lights (sea-aurora.js; the sky is sky.js, the sea's tint ocean.js).
//   life     seconds one lasts, shortest and longest: about three minutes
//   swell    seconds it takes to come up; `fade` seconds to go out
//   seen     how bright (0-1) counts as seeing it: nobody misses the northern lights
//   night    it goes out below this much night (0-1), and can't begin below `begins`
//   weather  the skies it shows in: never cloud, rain, fog or a storm
//   wake     how far the boat's wake takes its light (the glowing bloom's is 1)
//   dusk     when a clear night falls in the cold north the director looks soon, and looks up
//            first: this is the chance that look is the lights (otherwise it is an ordinary roll)
//   paint    seen this often, the paint yard has a cloth for it
export const AURORA = {
  life: [165, 195], swell: 30, fade: 25, seen: 0.5,
  night: 0.4, begins: 0.6, weather: ['clear', 'breezy'],
  wake: 0.4, dusk: 0.6, paint: 3,
};

// A castaway on a sandbar (Phase 16.2, castaways.js; the sandbar is sea-castaway.js, the game's side rescue.js).
//   weight   how likely, where it can happen (an iceberg is 1.2)
//   life     seconds they wait to be noticed before the fishing boat comes anyway
//   sailOn   once you have come within `near` metres, sailing this far off is sailing on
//   reach    metres from the middle of the sandbar where "Take them aboard" is offered, below `slow` knots
//   wade     seconds to wade out and climb aboard
//   fisher   the fishing boat: where it comes from, how fast, how long it waits alongside
//   gold     a rescue pays between these; `buoy` rescues earn the cork lifebuoy
export const CASTAWAY = {
  weight: 0.5, life: 240, near: 220, sailOn: 460,
  reach: 16, slow: 7, wade: 2.6,
  fisher: { from: 150, speed: 9, wait: 4 },
  gold: [80, 150], buoy: 5,
};

// A search circle: a board's "Sighting wanted", or an old shipmate's favour (sightings.js, sea-events.js).
// Inside it only the kind it asks for turns up, when its hour and weather allow, and nothing else.
//   pace     inside it the director looks this many times as often
//   soon     sailing into it, the first look comes within these many seconds
export const SEARCH = { pace: 4, soon: [10, 25] };

// The pen pal (Phase 16.3, pen-pal-rules.js; the game's side pen-pal.js).
//   letters  Ollie's answers before you meet; the last one asks you to Lanternfall
//   days     an answer can wash up this many days after your letter goes over the side
//   boost    while one is due, bottles are this much likelier
//   dusk     how dark it has to be at Lanternfall to meet (env.night, 0-1)
export const PENPAL = { letters: 6, days: 2, boost: 3, dusk: 0.5 };

// Honours (Phase 21, honours-rules.js): the numbers the counted ones ask for. None of it touches a stat.
//   km       the six distances, a ladder (stats.distance is in metres): a long game sails about 15 km a day
//            (a day is 12 minutes, the boat about 15 m/s before her sails are bettered), so about day 7, 17, 35,
//            69 (where a long game stands), 170 and 350
//   chart    islands charted; chests: islands' chests opened; flowers: pages in the book; wins: races off Sable
//   whales, ghost, rescue, reports   whales seen, the ghost ship seen, castaways home, sightings told to a port
//   jobs     board jobs handed in (stats.quests): the two tallies
//   purse    gold banked at once; wardrobe: things to wear owned
//   rewards  the paint yard's three, at these many honours (paints.js gives them)
export const HONOURS = {
  km: [100, 250, 500, 1000, 2500, 5000],
  chart: 25, chests: 10, flowers: 10, wins: 5,
  whales: 5, ghost: 3, rescue: 5, reports: 8,
  jobs: [10, 50], purse: 10000, wardrobe: 20,
  rewards: [{ at: 10, key: 'flag:honours' }, { at: 25, key: 'cloth:honours' }, { at: 40, key: 'paint:gilt' }],
};

// Fireworks (fireworks.js; the shells themselves are fireworks/shells.js). None of it
// touches a stat: it is gold spent on the sky.
//   items    what the Stores sell at every port, and what each one puts in the hold
//   hold     the most rockets and specials carried, counted together; `finales` the most
//            grand finales
//   height   metres above the sea a rocket bursts; `rise` the seconds it takes to get there
//   gap      the least time between two of your rockets, in seconds
//   finale   the grand finale: how many shells, set off over how many seconds
//   sound    metres a second: the boom arrives late by the distance, as thunder does
//   cheer    a port cheers a rocket set off within this many metres of its dock, at night
//   answer   Sable's own: only within this many metres, this often, `wait` seconds after
//            yours bursts, and then not again for `rest` seconds
export const FIREWORKS = {
  items: {
    box: { name: 'Box of rockets', price: 120, rocket: 6 },
    crate: { name: 'Festival crate', price: 450, rocket: 20, special: 4 },
    finale: { name: 'Grand finale', price: 1500, finale: 1 },
  },
  hold: 40, finales: 3,
  height: 60, rise: 1.5, gap: 0.5,
  finale: { shells: 40, seconds: 30 },
  sound: 340, cheer: 420,
  answer: { within: 700, chance: 0.6, wait: 2.6, rest: 25 },
};

// The far sea (Phase 24: docs/feature-plan.md, "Past the edge of the chart"): a second world past
// the chart's edge, built by the same World (`new World(FAR.seed, 'far')`). Its rules are far-rules.js,
// its zones and bands FAR_SEA in sea-zones.js, the game's side far.js (24.2: the crossing and back).
//   seed, half   its dice, and its size: -half..half on x and z, as WORLD_HALF is the home sea's
//   islands      how many islands, the harbour among them; `reefs` how many reefs
//   wayIn        where the crossing comes out, facing in: on the near (west) edge, just inside the
//                Outer Swell; the fill keeps `clear` metres of open water round it
//   harbour      Sable's harbour, a tenth port: on the far (east) side, round (r), its quay facing
//                the way in (`dock`, an angle as dockAngle is)
//   open         the open sea's darker water and the open band start this far from the harbour
//   away         how far from Port Haven a far island counts as for how hard it is (kit.js,
//                difficultyFor): this, plus how far it is from the way in
//   stores       provisions, by the day (a day is DAY_LENGTH): how many his lockers hold, gold a day,
//                the days the crossing out takes from them, and the day to spare the check holds
//                the slowest sails to between the way in and the harbour
//   house        the house on the hill above the harbour: three shares of `share` gold
//   names        the longest name a far island may be given, in letters
//   crossing     the crossing's scene (far.js): how long it lasts, in seconds; how long the haze takes to
//                close in and, at the end, to lift; how fast she sails it (m/s); and the hour (dayT) the
//                crossing home comes in to Port Haven at, if it is not later than that already
//   sight        how close (from its shore) a far island is seen, as the home sea's are discovered (game.js)
//   map          the chart's far page (24.3: far-rules.js, ui/far-chart.js), drawn as you go: cells of `cell`
//                metres, inked within `ink` metres of the boat as she sails, every `every` seconds
export const FAR = {
  seed: 2417, half: 5000, islands: 30, reefs: 14,
  wayIn: { x: -4200, z: 0, heading: Math.PI / 2, clear: 700 },
  harbour: { x: 3700, z: 300, r: 165, dock: Math.PI },
  // the harbour's water: its three piers (how far each lies across from the dock's own line, + to port as you sail in;
  // `out`: how far the two beside the dock's run from the shore), and the gate: how far past the dock's end it stands, half the
  // way between its posts at the water, how thick a post is, and how high its beam is over the water (over any mast), and where the race in
  // ends: how far off the third pier's head, and how near counts
  roads: { piers: [-21, 0, 20], out: 24, gate: { past: 38, half: 13, post: 1.05, clear: 21 }, finish: { off: 24, r: 15 } },
  open: 2200,
  away: 1500,
  stores: { lockers: 8, day: 120, crossing: 2, spare: 1 },
  house: { shares: 3, share: 4000 },
  names: { most: 20 },
  // the two fishing villages (24.7: farPorts in far-rules.js): which row of FAR_LOOKS an island is in goes by where it lies (`row` of
  // the way from the middle to the edge); it is at least `r` across from its middle, no other island's shore within `apart`, and its
  // own not within `wayIn` of where you come in. `ids`: the two islands that rule picks (tools/check.mjs holds them to it), for what
  // has a save and no world to ask. `peak` and `exp`: a port's hill, as the harbour's
  villages: { row: 0.45, r: 120, apart: 600, wayIn: 2000, ids: { north: 7, south: 21 }, peak: 30, exp: 1.35 },
  crossing: { seconds: 60, close: 8, lift: 14, speed: 8.5, dusk: 0.74 },
  sight: 220,
  // Wren's calls (far-calls.js): a reef from this near its middle
  reefCall: 260,
  map: { cell: 100, ink: 320, every: 0.5 },
};

// ---- festivals (Phase 28: festival-rules.js says which days, festival-lay.js what stands where)
//   every, dawn, dusk   each how many days; from which hour to the next day's same hour (dayT); when the lanterns are lit
//   fireworks, news     the hour of the show; how many days before the harbor starts to talk of it
//   pace                how fast the clock goes while you walk a town on its festival
//   favours, pay        two a town, and what each pays (gold)
//   fee                 what a go at each game costs (gold); the first win of a festival is a rocket (`rocket`: how many)
//   needs               the most a festival may add to a town by night (docs/feature-plan.md, "What Phase 28 needs from it")
// and the stalls' games (festival-games.js):
//   toss     `rings` to throw, `need` of them on for a win; the aim swings there and back in `swing` s, from -1 to 1, past `posts`, and a ring
//            is on that is let go within `on` of one; `fly`: how long it is in the air; `patience`: how long the stall waits for you (s)
//   cups     a row a round (`swaps`, and how long each takes, `dur`), always an odd number, which leaves the shell as likely in one place as another; `gap` between two; `show`, `lift`: how long the shell is shown at the
//            start, and a cup held up (s); `pass`: how far out of the row two cups go round each other (in places along it)
//   dash     `up`: how far over or under a lantern still touches it (m); `candle`: how long it burns in each town (s), a number a look in New Saltmarsh. Each is
//            `spare` times what a careful runner takes there: the `games` check works it out, says what to put here, and holds it to that
//   ready    how long after a game begins it listens (s): the press that paid for it throws nothing, and the dash has its *ready, steady*
//   player   the test players: how late they act on what they see (`react`), how far off the moment they meant their thumb comes down
//            (`late` on the whole, give or take `shake`), how often they look at the cups (`look`) and how well (`blur`, in places along the row), and how long they stop to look for the next lantern (`pause`)
export const FESTIVAL = {
  every: 7, dawn: 5.75 / 24, dusk: 18.25 / 24, fireworks: 22.5 / 24, news: 2, pace: 0.5,
  favours: 2, pay: 30,
  fee: { toss: 5, cups: 5, dash: 10 }, rocket: 1,
  needs: { calls: 2, triangles: 2000, low: { calls: 2, triangles: 1000 } },
  ready: 0.6,
  toss: { rings: 5, need: 3, posts: [-0.6, 0, 0.6], on: 0.1, swing: 5.2, fly: 0.7, patience: 15 },
  cups: { rounds: [{ swaps: 3, dur: 0.7 }, { swaps: 5, dur: 0.55 }, { swaps: 7, dur: 0.45 }], gap: 0.1, show: 1.4, lift: 1.1, pass: 0.45, patience: 12 },
  dash: {
    up: 1.6, spare: 1.25,
    candle: {
      'Port Haven': 46, 'Saltmarsh Harbor': 48, Northwatch: 41, Coralgate: 41, Windrest: 42, Brightwater: 45, Lanternfall: 42, 'Driftwood Landing': 41, Frostharbor: 48,
      Rowanmouth: 39, Warmwell: 33, Lionhead: 31, 'New Saltmarsh': [39, 39, 44, 42],
    },
  },
  player: { react: 0.35, late: 0.02, shake: 0.045, look: 0.1, blur: 0.04, pause: 0.5 },
};
