# Tidewake

A cel-shaded sailing game for the browser: three.js as plain ES modules from a
CDN import map in `index.html`. **No build step, no package.json, no
dependencies to install.** It deploys from `main` to GitHub Pages as-is.

## Start here

- What's done, what's next, known issues: `docs/STATUS.md`. Update it in the
  same PR as the change.
- Which file does what: "Project structure" in `README.md`. Every source file
  also opens with a comment saying what it owns.
- Designs: `docs/feature-plan.md` (not built yet), `docs/shipped-plans.md`
  (built; reference only, 1,800 lines, read one section), `docs/rival-captain.md`,
  `docs/elder-grove-level.md`, `docs/archway-isle-level.md`,
  `docs/sunken-temple-level.md`, `docs/mount-cinderhorn-level.md`,
  `docs/frostspire-level.md`.

## Check your work

```bash
node tools/check.mjs
```

About two seconds, no browser. Run it after every change. It checks syntax,
that every import resolves to a real export and is used, that no helper was
left behind when code moved between files, text keys (`LINES.x`), element
ids, save migration, the paint yard's catalogue (`paints`), fireworks (every shell makes sparks, the grand finale is forty shells the sky can hold, `fireworks`), the sea zones (home waters hold Port Haven and the
wreck; the CPU and the shaders agree, `seazones`), how the boat rides the
wave set in plain sea, in home waters and over a rogue wave (pitch and bow slams,
`ride`), rough water's rogue waves and ice (the wave is the same on the CPU as
in the shaders, always arrives and costs the right share of the hull, `rogue`),
150 generated ashore layouts per landable biome (and that the ground round every crab and gull on them is safe to be bumped on), a test
climber (the real controller, steam vents, crumbling basalt, ice, gusts of wind, crabs and gulls included) that
walks 12 generated islands per biome to the summit, how high a vent's throw
really goes, crabs and gulls (what a bump does to the real controller, the ways past a crab, a gull that only
catches whoever stands still, and every one of them on 8 islands per biome bumping a test explorer who is
never left in the water, down a drop, on ice or on the climb, `critters`), the living sea's rules (what turns up where, bounties, 3,000
placements in a toy sea), the score (themes parse and stay in key, every
note is in its instrument's range, changes of cue, the rain and night
colours, which cue each situation gets at sea and ashore, a theme for every
biome and landmark, more of it the higher you climb, no flip-flopping at a
band's, an island's or a landmark's edge,
`music`), the Elder Grove (its limits, and the climber from the beach
to the crown), Archway Isle (its limits, and the climber from the cove
over the arch and up the stack), Mount Cinderhorn (its limits and its
vents' throws, and the climber from the beach down into the crater, out by
the chimney and up the Horn, `cinderhorn`), Frostspire (its limits, the
rules for ice and gusts, the climber from the beach to the summit and
over the bridge of ice up the Tooth, the ice cave's walls, and a ride down
the ice slide from the summit to the beach, `frostspire`) and the mountain behind Saltmarsh
(every volley leaves the slowest rudder a way out, what a hit costs, the two
islands and their docks in the game's own world, nothing else moved, saves,
`eruption`) and islands with shapes (the world against `tools/world-baseline.json`,
plain islands' heights to the point, water a boat can sail into on every crescent,
atoll, cove and hook, every treasure within reach, and the spread of forms over
the sea, `forms`) and port towns (every port a style and a feature of its own; each
town that is built on ground that takes it, clear of the pier and the slipway, its
feature seen from the way in and on its own site (a gate astride the pier, a great light
twice any other, houses on piles at the water's edge, a stair from the quay to the chapel strung with lanterns all the way,
five mills along the ridge, nothing a boat can sail into, the docked camera never inside a building), Lanternfall the brightest port, its windows lighting one at a time, and its draws and
triangles counted against the budget, `towns`) and the ridge walk (its baked data: one
line from summit to summit with no gaps, the Stairway to Heaven long, straight and
going down, the credits; and its level: the paving's steps, railings, tunnels, lanterns
and hops within the plan's limits, the cloud (what stands above it, how much of the path goes under, who is
lost in it), the climber from the beach to Pico Ruivo on foot, every step walked into at an angle, nowhere off the path you can't get out of, and its reward: the
report on Pico Ruivo, the barrete at the nest, and nothing showing before the report,
`ridge`). One group at a time:
`node tools/check.mjs imports`.

It can't see rendering or behaviour. For those, use the browser: the game
for behaviour, the gallery for looks.

## Test in the browser

Start the `tidewake` entry in `.claude/launch.json` (it runs
`tools/serve.py`, caching off). Then drive the game from the console; the
game object is `window.tidewake`, and `tidewake.debug.help()` lists the
helpers:

```js
tidewake.debug.start()                    // new voyage, prologue skipped; backs up the real save
tidewake.debug.give({ gold: 5000, upgrades: 'max' })   // paints: 'all' owns every paint-yard item; fireworks: 'max' fills the hold
tidewake.debug.teleport('Frostspire')     // id, name or { x, z }
tidewake.debug.critters('crab')           // ashore on a generated island: stand in front of its first crab ('gull': under its first gull, about to dive); critters() says where they all are
tidewake.debug.ridge('ruivo')             // the ridge walk: a step short of Pico Ruivo ('nest': by the chest; 'told': the report handed in; 'forget': all of it taken back)
tidewake.debug.sea('whale')               // a sea event now: whale | dolphins | turtles | bottle | bloom | iceberg | waterspout | ghostShip; sea() says what's out there
tidewake.debug.zone()                     // the sea at the boat: band (home | coastal | open), zone, wave and swell factors
tidewake.debug.rogue(50)                  // a rogue wave now, from 50° off the starboard bow (negative = port); rogue('state') says what's out there
tidewake.debug.cross({ badly: true })     // a test pilot sails one crossing of the Reach and says what it cost the hull, and where it went
tidewake.debug.income()                   // a test captain works the real quest boards late in the game: gold an hour by source (set up with give/journals/refit first)
tidewake.debug.eruption('omen')           // Saltmarsh's mountain (nothing erupts yet): Journal IV and the boat at its dock; 'rumble' = one now (docked there); 'jetty' = at Saffron Reach's; eruption() says where it stands
tidewake.debug.fireworks('heart')         // set one off now, free: a kind, a special, 'finale' or 'answer' (Sable's); fireworks() says what's aboard and in the air
tidewake.debug.music()                    // the score: cue, intensity, layers, key, bar, and what the game wants; music('storm', 3) forces a cue, music('?') lists them, music('game') hands it back
tidewake.debug.step(30)                   // 30 s of game time in well under a second
tidewake.debug.frame()                    // draw a frame before a screenshot
tidewake.debug.profile()                  // what a frame draws: calls, triangles, lights, by kind
tidewake.debug.bench()                    // ms a frame, graphics card included (works hidden)
tidewake.debug.restoreSave()              // when you're done: real save back, reload to the title
```

- The preview tab is usually hidden: no animation frames arrive and the game
  pauses itself. `step()` and `frame()` work anyway. Don't wait for the game
  to advance on its own.
- UI that waits on real timers (`ui.fade`, story cards, `setTimeout`) still
  needs a real `await` between steps. `await tidewake.debug.ashore(id)` does
  that for going ashore.
- The preview origin may hold a real save in `localStorage['tidewake.save.v1']`.
  `debug.start()` backs it up. **Always finish with `debug.restoreSave()`**:
  it puts the save back and reloads to the title. Skip it and the test voyage
  is written over the real save when the tab closes.
- A storm while you're ashore drags the anchor below refit 3:
  `debug.weather('storm')` then `debug.step(…)` runs its countdown.
- Visual effects: `?fx=0` turns them all off, `?fx=edges,bloom` picks some.
  The sea's large features likewise: `?sea=0`, or `?sea=shallows,gusts,shade`.
- The score is written onto the audio clock, which runs in real time: after
  `step()`, `await` a few real seconds before reading `debug.music()`. A
  change of cue takes the 8 s hold (game time), then up to three bars; a
  storm's takes 1.5 s and up to two. An island's as you step ashore takes
  1.5 s, then up to three bars.
- Sound can't be heard from here. `SoundSystem` builds on any audio context,
  so render a sound through an `OfflineAudioContext` (`A.ctx = ctx;
  A.build(); A._play(name, opts)`) and measure it against one that exists;
  then say in the PR that nobody has listened.

## Look at the art

For how something looks, use the gallery, not the game: `gallery.html` on the
same dev server shows one subject at a time from fixed cameras under fixed
light, and it never touches the save.

```js
gallery.help()                             // everything below, and the other parameters
gallery.list()                             // subjects, views, lights, sheets, this subject's parameters
gallery.show({ show: 'outfit', top: 'coat', extra: 'satchel', view: 'back' })
gallery.set({ light: 'sunset' })           // change some parameters, keep the rest
gallery.show({ show: 'ship', tier: 4, view: 'sail' })   // the game's own lens and distance
gallery.set({ weather: 'storm', sea: '0' })             // any weather; the sea without its large features
gallery.set({ zone: 'shallows' })                       // the clear home waters (default 'coastal': plain sea; 'bank': their edge)
gallery.set({ zone: 'rough', rogue: 2 })                // rough water, with a rogue wave 2 s from the ship
await gallery.sheet('tops-back')           // contact sheet: every top with every bag, from behind
gallery.frame()                            // draw before a screenshot when the tab is hidden
```

- The ship wears the paint yard's choices: `hullPaint`, `trim`, `deck`,
  `cloth`, `emblem`, `flag`, `pennant`, `figurehead` (ids from `paints.js`);
  `view=stem` is close on the figurehead, `view=masthead` the flags.
- Subjects: `outfit`, `ship`, `prop`, `tree`, `arch`, `volcano`, `island` (one real island at sea, by name: `show=island&name=Moon Island&at=chart|deck|crow|back|bowl|mouth|horn|flowers`, or `form=twin` for the biggest island of a form; `name=Spindle Highlands&at=dome&reported=1` for the ridge walk's dome), `town` (a port's town on its real island: `show=town&port=Port Haven&at=quay|street|square|feature|light|cottage|slipway|beach|pans|stilts|stair|mills&view=spot`, or `view=deck|crow|chart` for the town from the sea and from above; `low=1`, `lod=mid|far`, `ship=<tier>` for a ship at the pier), `kit` (every template of a port's kit side by side, beside a tier 1 ship and a `ship=<tier>`), `eruption` (Saltmarsh Harbor and Saffron Reach as the game builds them: `at=mountain|summit|town|dock|reach|jetty|channel`), `spire`, `wreck`, `grove`,
  `archway`, `cinderhorn`, `frostspire`, `ridge` (the ridge walk: `show=ridge&at=overview|beach|zigzag|corner|areeiro|dome|lookback|incloud|sign|ridge|nest|crest|stairway|foot|rija|hairpin|tunnel|mouth|boulder|torres|saddle|abrigo|ruivo|back&view=spot`; `at=data`, or `data=1` with a place, shows the baked data it stands on instead), `level`, `sealife`, `fireworks` (one shell held at its best moment over a ship: `show=fireworks&kind=willow&view=spot&light=night`; `age=loop` plays it). A big subject takes `at=<place>` with `view=spot` for
  a close look at one place (`show=archway&at=keystone&view=spot`; a
  generated island's `level` takes `at=moat|cliff|mesa|chest|top|crab|gull`, with
  `critter=alert|snap|sulk|hang|dive` to hold its first crab or gull at one moment, and a cold one
  `at=pond|gust` with `gust=calm|warn|blow`). The
  same parameters work in the URL: `gallery.html?show=ship&tier=4&light=night`.
- **After changing how something looks, take the contact sheet that covers
  it** (`tops-back`, `scarves`, `running`, `hats`, `ships`, `anchors`, `paints`, `paint-parts`, `cloths`, `emblems`, `flags`, `figureheads`, `fireworks`, `fireworks-low`, `fireworks-ages`, `sealife`, `sea`, `shallows`, `rough`, `rogue`, `forms`, `forms-small`, `forms-water`, `moon-island`, `towns`, `town-places`, `town-far`, `town-kits`, `towns-low`, `islands`, `island-places`, `cold-places`, `critters`, `dust`, `volcano`, `saltmarsh`, `cinderhorn-places`, `cinderhorn-night`, `spire`, `frostspire-places`, `frostspire-night`, `ridge-look`, `ridge-places`, `ridge-dawn`, `ridge-night`, `ridge-data`, `ridge-reward`…, or
  `views` / `lights` / `distance` for the subject showing) and read every
  cell, not only the one you were fixing. A sheet takes the parameters
  already showing, so `gallery.set({ bottom: 'skirt' })` first narrows it.
- The same URL always draws the same picture, so a screenshot before and one
  after show only your change. Take the "before" first. To compare a whole
  sheet before and after, open the page on a different subject first
  (`gallery.html?show=prop&play=0`): a sheet of the subject already showing
  starts from however long the page has been animating.
- `state()` and `sheet()` return `warnings` for anything not understood (an
  unknown style, a misspelt parameter). Check it is empty.
- Sheets are big; use the screenshot zoom to read cells and labels.
- New art that the gallery can't show yet gets a subject in
  `src/gallery/subjects.js`; a new combination worth checking gets a sheet
  in `src/gallery/sheets.js`.

## Listen to the music

For how the score sounds, use the jukebox, not the game: `jukebox.html` on
the same dev server plays one cue at a time and never touches the save.

```js
jukebox.help()
jukebox.play('home', 3)                    // a cue at intensity 0-3; another play() changes on the next bar line
jukebox.play('grove', 1)                   // an island's cue: 1 is the beach, 2 the way up, 3 the top (0: Archway's storm cave)
jukebox.set({ rests: true, low: true })    // the long rests between statements, as in the game; the Low quality score
jukebox.set({ rain: true, night: true })   // a cue's colours (a cue without one plays as it is)
jukebox.sting('whale')                     // a one-off phrase over whatever is on
jukebox.note('fiddle', 'A4')               // one instrument; no note = a run up its range
await jukebox.measure(30, ['storm', 'fog'])   // those cues (default: all, 60 s each), offline: loudness, peak, clipped
```

- `measure()` works hidden but is slow there: about 15 s a cue. Measure a
  few at a time, or start it without `await`, keep the rows on `window`
  and read them back in a later call.
- You can't hear it. After changing a theme, an instrument or a level, run
  `jukebox.measure()` and keep the cues within about 2 dB of each other
  with no clipping, then say in the PR that nobody has listened. Every
  theme needs the user's ears before it counts as done.
- Tunes and cues are data in `src/music/themes.js` (the sea, the weather,
  Sable) and `src/music/island-themes.js` (biomes and landmarks); the
  notation is explained at the top of `src/music/notation.js`. `node tools/check.mjs
  music` plays every cue through on paper.

## How the code is wired

`src/main.js` builds everything and hands it to one `Game` (`src/game.js`),
which the other systems hang off:

```
game.world  .streamer  .boat  .ocean  .env (sky)  .weather  .input  .audio  .fx
game.ui  .creator  .story  .ashore  .quests  .rival  .refits  .reports  .seaEvents  .rough  .paintYard  .fireworks  .eruption  .debug
game.state     everything that is saved (see below)
game.mode      title | sailing | docking | docked | landing | ashore | wrecking | wrecked
game.view      { scene, camera } being drawn: the sea, or the ashore level
game.events    emitter: dock, setSail, discover, haul, wreck, respawn, upgrade, cosmetic, paint, outfit, pickup, sighting
```

- **Systems react to events** (`src/events.js`) instead of patching game
  rules: quests, story and the rival all listen.
- **Writing is kept apart from logic**: `story-text.js`, `rival-text.js`.
  Sea events are rolled by `sea-events.js` from the rules in `sightings.js`;
  each one is an actor with `start`, `update`, `leave`, `stop` and `done`
  (`sea-life.js`, `sea-wonders.js`, `ghost-ship.js`). The director also
  gives Sable their cue (`rival.spawn()`), so only one thing is out there.
  The grandparents are never named.
- **The score**: `music-cues.js` says which cue the game wants
  (`cueFor`, from `game.musicNow()`), `music/score.js` turns the cue into bars of notes,
  `audio/music.js` writes them onto the audio clock and
  `audio/instruments.js` plays them. The game never plays a note itself.
  An island's cue is named after its biome, a landmark's after the landmark
  (`music/island-themes.js` says how): a landmark that becomes walkable only
  needs a cue with its name, and `layers` with `from: 1 | 2 | 3` for the
  beach, the way up and the top.
- **The mountain behind Saltmarsh** (Phase 13): `eruption-rules.js` says what is fair (the trips, volleys
  with a way out, what a hit costs) and `eruption.js` is the game's side, so far only the omens.
  `world.js` keeps the layout half (everything above its `rendering` line) free of three.js at run time,
  because `tools/check.mjs` loads that half in Node to build the real world (`realWorld()`).
- **Island shapes** (Phase 11): `island-forms.js` says where an island's coast runs and how high
  its ground is. A plain island has no `I.form`; a shaped one (`SHAPED`, by name) has a signed
  distance, a traced coast (`I.coasts`) and named spots. Crescents, atolls, hooks and kidneys
  are one carving code (`SHAPES`: water cut from the plain island); coves use the bay Archway
  Isle has; the rest have outlines of their own (`OUTLINES`). `assignForms` gives every island
  its form: ports, landmarks and craters stay round, `SHAPED` names a few, the rest go by seed
  so neighbours differ. Saffron Reach is a long island, so Phase 13's town is placed from its
  coast. Anything that needs the shore asks `formSdf`, `nearShore`, `sheltered` or `coastPoint`, not `I.r * edgeFactor(...)`, which is only a plain
  island's coast. Shaping an island must draw nothing from the world's `rng()`.
- **Port towns** (Phase 14): `town-styles.js` says which port has which style and feature, and holds
  each style's kit as data (templates as lists of parts, palettes, rows, lights); `town-layout.js`
  stands a town on its island (`layoutTown(I)`: the quay, streets, square, lots, held ground, and the
  `exclusions` the island's trees keep out of); `town-shapes.js` turns that into a few batches of
  triangles and counts them; `sea-town.js` draws them, lights the panes one at a time after dusk and
  runs what moves. The home kit is in `town-styles.js`, the northern in `town-north.js`, the southern in `town-south.js`,
  the features off the square in `town-features.js`, what kits share in `town-bits.js`. A feature stands on the site
  `FEATURE_SITES` gives it (the `line` makes the main street a stair hung with lanterns; the `ridge` stands five mills along one contour); a lot's `footing` says whether it stands on the ground, at the water's edge or
  on piles. A kit that draws its own lighthouse hands its lamp to `buildPort` (`T.light`).
  A port has a town when `PORTS[name].ready`; the rest keep `buildPort`'s huts.
  Laying out a town must draw nothing from the world's `rng()`. Things that live on islands get
  `update(time, night, boat, env)`: `env` is the hour, the wind and how far weather dims a lamp.
- **Fireworks**: `fireworks/shells.js` says what a shell is (points, as numbers), `fireworks/sky.js`
  draws every spark as one GPU point and lights the sea under a burst, and `fireworks.js` is the
  game's side: the hold, F and G, the grand finale, Sable's answer, a port's cheer.
  `game.fireworks.finale({ free: true, from })` runs one from code without spending the player's.
- **`UI`, `Boat` and `SoundSystem` are each one class split over several
  files.** The core is `src/ui.js` / `src/boat.js` / `src/audio.js`; the rest
  is mixed in from `src/ui/`, `src/boat/` and `src/audio/` (see the header of
  each core file for the map). Methods are
  called as `this.method()` wherever they live, so grep the method name to
  find it. New methods go in the part file that fits.
- **Crabs and gulls** (4.12): `ashore/critters.js` says where a generated island's go (`placeCritters`,
  called last by `layoutLevel` with dice of its own, so islands are laid out as they were) and what
  they do (`Critters`, run by `ashore.js` and by the test climber alike); `ashore/critter-art.js`
  draws them. A bump is `ctl.knock()` and nothing more. One may only be placed where `clearGround`
  says a bump is safe; anything new that can hurt underfoot has to be added there.
- **Pure modules stay pure**: `ashore/modules.js`, `ashore/critters.js`, `ashore/grove-layout.js`, `ashore/archway-layout.js`, `ashore/cinderhorn-layout.js`, `ashore/frostspire-layout.js`, `ashore/ridge-data.js`, `ashore/ridge-layout.js`, `ashore/ridge-validate.js`, `collide.js`,
  `controller.js`, `ashore/slide.js`, `shapes.js`, `island-forms.js`, `town-layout.js`, `town-styles.js`, `town-north.js`, `town-south.js`, `town-features.js`, `town-bits.js`, `town-shapes.js`, `save.js`, `paints.js`, `config.js`, `util.js`, `sea-zones.js`, `waves.js`, `rogue.js`, `eruption-rules.js`, `eruption-text.js`,
  `cosmetics.js`, `sightings.js`, `fireworks/shells.js`, `music-cues.js`, `music/notation.js`, `music/themes.js`, `music/island-themes.js`, `music/score.js` and the text files import no three.js and touch no DOM at
  load, so `tools/check.mjs` can run them in Node. Keep it that way.
- **The ridge walk** (an easter egg: Spindle Highlands' level, picked by the island's name in
  `ashore.js`, and nothing in the game may point to it): `ashore/ridge-data.js` is generated by
  `tools/bake-ridge.mjs` from a real path and real heights. Never edit it by hand: change the
  bake's dials and run it again (it needs the network only when `tools/ridge-raw/` is empty).
  `ridge-layout.js` lays the level on it (paving in slabs, the ground's cuts, railings in runs, tunnels
  and their ribs), `ridge-validate.js` holds it to its limits, `ridge.js` builds it, `ridge-art.js` draws
  it, `ridge-ground.js` is the texture of its ground (sand, turf, rock) and `ridge-cloud.js` is the cloud (`CLOUD_DECK`: the peaks above it, the low path under it, fog when
  you are in it; its billows cast no shadow, `userData.noCast`). Its pickups' ids start with `r-`. Its reward: standing on Pico Ruivo is a report
  (`level.report` → `reports.walked`), and until it is told nothing shows: the log, the chart and the
  dome at sea (`sea-ridge.js`) ask `revealed` in `sightings.js`, the Tailor asks `listed` in `cosmetics.js`.
- Tuning numbers live in `src/config.js`; on-foot limits are `ASHORE` there,
  and ashore levels must keep required jumps inside `ASHORE.design`.

## Saved state

`game.state` is created by `freshState()` in `src/game.js` and loaded by
`continueGame()` through `migrate()` in `src/save.js`. To add a saved field:

1. add it with a default in `freshState()`;
2. fill the default for old saves in `migrate()`;
3. copy it across in `continueGame()` and write it out in `knowledge()` /
   `savePortState()`.

Progress is banked at ports; `saveVoyage()` only remembers the boat mid-trip.
The save key stays `tidewake.save.v1`; the data inside carries `v`.

## House style

- Plain modern JavaScript, 2 spaces, single quotes, semicolons. No new
  dependencies and nothing that needs a build.
- One-line imports (`import { a, b } from './x.js';`) and top-level
  declarations in column 0: `tools/check.mjs` reads the source with regular
  expressions and relies on both.
- Every file opens with a comment on what it owns. Keep new files under
  about 600 lines; split along a seam before a file gets hard to read whole.
- User-facing text: plain, short, no jargon.

## Git

- Several sessions work on this repo at once. **Work in your own worktree**,
  not the shared checkout: branches get switched under you there, and
  uncommitted work has ended up on the wrong branch. Each worktree serves on
  its own port (`autoPort` in `launch.json`).
- If you must use the shared checkout, run `git branch --show-current` right
  before committing or pushing, and push with `HEAD:refs/heads/<branch>`.
- One branch per change (`feature/…`, `fix/…`, `chore/…`) → PR → merge commit
  (`gh pr merge --merge`) → delete the branch locally and on origin. Ask
  before committing, merging or deleting.
- After the merge, clean up your worktree as part of deleting the branch:
  stop its preview server, step out to the main checkout, then
  `git worktree remove <path>` and `git worktree prune`. Remove the worktree
  before `git branch -d`: git won't delete a branch that a worktree still
  has checked out. Only remove your own: `git worktree list` shows the
  others, and a `locked` one belongs to a session that is still running.
