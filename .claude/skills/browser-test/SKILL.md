---
name: browser-test
description: Test Tidewake's behaviour in the browser preview by driving the real game from the console with tidewake.debug (start a test voyage, give gold and upgrades, teleport, go ashore, step time, force weather, sea events, rogue waves, fireworks, the ridge walk, honours, the score), then restore the user's save. Use whenever a change needs checking in the running game rather than by node tools/check.mjs, or the user asks how to test something in the game.
---

# Test in the browser

Start the `tidewake` entry in `.claude/launch.json` with `preview_start`
(it runs `tools/serve.py`, caching off; each worktree gets its own port). Then
drive the game from the console; the game object is `window.tidewake`, and
`tidewake.debug.help()` lists the helpers:

```js
tidewake.debug.start()                    // new voyage, prologue skipped; backs up the real save
tidewake.debug.give({ gold: 5000, upgrades: 'max' })   // paints: 'all' owns every paint-yard item; fireworks: 'max' fills the hold
tidewake.debug.teleport('Frostspire')     // id, name or { x, z }
tidewake.debug.critters('crab')           // ashore on a generated island: stand in front of its first crab ('gull': under its first gull, about to dive); critters() says where they all are
tidewake.debug.moves('l3')                // the test level (ladders, boulders and vines so far): no argument = ashore on it, or where you stand, what you hold and where every boulder is; a ladder's id (l1 to l7) = at its foot; a boulder's (b1 to b4) = it is put back and you stand behind it; a vine's (v1 to v5) = where you jump to it (v3, v4: hung on it). A vine needs a held jump: keep Space down about 0.4 s of steps. Drive it with key events (KeyW/KeyS/Space/KeyE) and step(). Ashore on a Falls or a Sinkhole, 'w0' = at the foot of the waterfall you swim up (KeyW swims, Space leaps), 'cave0' = before its cave's mouth, facing in
tidewake.debug.run('auto')               // the test gully (a boulder run): no argument = ashore beside the idol, or the run's state; 'go' = take the idol; 'auto' = a test runner plays it clean; 'coins' = and takes every coin; 'miss' = it gets things wrong and is caught; 'reset' = back at the plinth; 'ice' = the ice gully instead (a mouth, prompt 'Slide down', a plunge ridden as an ice slide, then the run at 10 m/s with the chaser it calls an avalanche), 'stone' = back to the first; the same 'go' / 'auto' / 'coins' / 'miss' / 'reset' work there. Watch it with step() and frame()
tidewake.debug.dive('bell', { air: 15 })  // under water (Phase 23): no argument = the test tank (one of everything: coral heads, one that gives way, a crack, a bubble column, a kelp stalk, a current, a wreck with its anchor chain, two air bells), or how the dive stands once down; 'tank' = back to it; reef | kelp | wreck | ice = a made-up site ({ band: 'easy' | 'medium' | 'hard' }); a real site's id ('garden-reef24') = that one; line | bell | column | stalk | chain | current | crack | chest | edge = stand there, as does a creature's kind, 'jelly' or 'moray' (23.5); { tier: 1-3 } the gear, { air: s } the dial. Each go starts with every coin back. Out of air (air: 1, step) the hose hauls you up to the helm, coins kept; at the line E is "Go up"
tidewake.debug.divesites('wreck', { gear: 2 })  // the dive sites at sea (23.6): the boat stopped beside one (an id, a kind, or 'near'), owning that tier; E is "Dive", the game's own way in. No argument = all of them and how each stands; 'forget' = no gear, nothing seen; { off: 150 } = just in sight of it
tidewake.debug.frostspire('summit')      // Frostspire (async): no argument = ashore on it; 'summit' = on the tongue facing the mouth (prompt 'Slide down'); 'slide' = off the top and down the fall, at the run's start; a lantern (foot, low, balcony, half, shoulder, toothFoot, tooth) = beside it. Says the prompt, the run's state and lead, its record and whether the parka is yours. There, run('auto') / run('coins') / run('miss') play the avalanche
tidewake.debug.yeti('plateau')          // the Yeti's island (async): no argument = ashore at the rowboat; 'plateau' = by the lantern, him angry; { knots: n } = n untied; 'freed' = the freeing scene (not saved); 'home' = him sat on his rim; { stage } = the record only
tidewake.debug.tumbledown('idol')        // Tumbledown Key: no argument = ashore on it; 'idol' = beside the idol; a lantern's id (t-l0 to t-l6) = beside it. There, moves() and run() work on its own ladders, boulder, vines and run
tidewake.debug.oldSaltmarsh('bell')      // Old Saltmarsh, the level (async): no argument = ashore on it at its rowboat, the mountain woken and the tempered chain fitted if they weren't; seeds | charts | tools | bell = a step south of that quest's spot (walk north into it); a lantern's id (os-l0 to os-l5) = beside it. Says the spots and which quest items wait at them. To see the landing line instead: eruption('done') and refit(2), then slow down by its shore
tidewake.debug.ridge('ruivo')             // the ridge walk: a step short of Pico Ruivo ('nest': by the chest; 'told': the report handed in; 'forget': all of it taken back)
tidewake.debug.sea('whale')               // a sea event now: whale | dolphins | turtles | bottle | bloom | iceberg | waterspout | ghostShip | aurora (it makes a clear night in the cold north first); sea() says what's out there
tidewake.debug.zone()                     // the sea at the boat: band (home | coastal | open), zone, wave and swell factors
tidewake.debug.wind(90, 1.3)              // hold the wind: the compass bearing it blows towards, and its strength; 'spin' turns it fast (to see that no foam races), 'free' hands it back; wind() says where it blows and how the foam drifts
tidewake.debug.rogue(50)                  // a rogue wave now, from 50° off the starboard bow (negative = port); rogue('state') says what's out there
tidewake.debug.cross({ badly: true })     // a test pilot sails one crossing of the Reach and says what it cost the hull, and where it went
tidewake.debug.income()                   // a test captain works the real quest boards late in the game: gold an hour by source (set up with give/journals/refit first); { gear: 0-3 } = with that diving gear, taking dive jobs (0: none; left out: what the save owns)
tidewake.debug.eruption('omen')           // Saltmarsh's mountain (nothing erupts yet): Journal IV and the boat at its dock; 'rumble' = one now (docked there); 'jetty' = at Saffron Reach's; eruption() says where it stands
tidewake.debug.refugees(3)                // after `await eruption('done')`: 0-5 of the refugees' quests done (New Saltmarsh drawn at that look, the next quest on its board today); 'crate' = the boat beside the nearest crate afloat; refugees() says where it stands
tidewake.debug.ship('launch')             // grandfather's ship: 0-6 = that many stages paid for; 'launch' = just launched, Grandma aboard for the sail round the point; 'his' / 'own' = launched and sailed, aboard that ship; ship() says where it stands
tidewake.debug.far('edge')                // the far sea (Phase 24): his ship (launched and sailed if she wasn't), full lockers, at the way in; 'cairn' | 'harbour' | 'north' | 'south' (the villages) | an island's number = off it; 'dock' = docked at the harbour, ('dock', 'north' | 'south') at a village; 'last' = the Deep behind you, off the last island before it, Sable coming to race you in; ('house', 0-3) = that many shares of the house on the hill paid; 'cross' = the crossing's scene from the home sea's east edge; 'home' = the crossing home; 'low' = seconds of provisions left; 'names' = every far island seen and named (the page finished); 'blank' = the far page bare again; far() says how it stands
tidewake.debug.fireworks('heart')         // set one off now, free: a kind, a special, 'finale' or 'answer' (Sable's); fireworks() says what's aboard and in the air
tidewake.debug.honours()                  // the honours: earned and when, how far along, what each reads; honour('sea:rogue') earns one by its proof, banner and all; honours('reset') empties the record (the next look is an old save's)
tidewake.debug.music()                    // the score: cue, intensity, layers, key, bar, and what the game wants; music('storm', 3) forces a cue, music('?') lists them, music('game') hands it back
tidewake.debug.step(30)                   // 30 s of game time in well under a second
tidewake.debug.frame()                    // draw a frame before a screenshot
tidewake.debug.profile()                  // what a frame draws: calls, triangles, lights, by kind
tidewake.debug.bench()                    // ms a frame, graphics card included (works hidden)
tidewake.debug.passes()                   // what each part of the view costs (the sea, shadow maps, each effect), by leaving it out; a few seconds
tidewake.debug.views()                    // ten fixed views timed at 2048×1536, a minute (async; its own test voyage: restoreSave() after). Don't await it in one console call: a tool that gives up after 45 s kills it half way. Start it with .then((r) => { window.out = r; }) and look later; { only: ['port, day'], parts: false } is quicker
tidewake.debug.foot()                     // a whole frame on foot in all 13 walked towns, at the board and the pier, midnight, clear: draws and triangles by part (town, trees, you, ship, other islands, everything else) and ms (async; its own test voyage: restoreSave() after). About 20 s, so start it with .then((r) => { window.out = r; }); { frames: 0 } only counts, 5 s, the same numbers every time; { only: ['Coralgate'], spots: ['pier'], detail: true } says what each part is made of. It counts the quality the page was loaded with
tidewake.debug.pace({ ms: (t, size) => (t < 30 ? 24 * (size / 0.75) ** 2 : 10), seconds: 90, every: 30 })  // High's drawn size: pretend frames take that long (a number, or a function of the seconds gone and the size) and see when it changed. A number no size helps (30) dips, then goes back to 75% and stays. every: draws one frame in 30, or it takes minutes
tidewake.debug.restoreSave()              // when you're done: real save back, reload to the title
```

## Rules

- The preview origin may hold the user's real save in
  `localStorage['tidewake.save.v1']`. `debug.start()` backs it up. **Always
  finish with `debug.restoreSave()`**: it puts the save back and reloads to the
  title. Skip it and the test voyage is written over the real save when the tab
  closes.
- The preview tab is usually hidden: no animation frames arrive and the game
  pauses itself. `step()` and `frame()` work anyway. Don't wait for the game to
  advance on its own.
- UI that waits on real timers (`ui.fade`, story cards, `setTimeout`) still
  needs a real `await` between steps. `await tidewake.debug.ashore(id)` does
  that for going ashore.
- A storm while you're ashore drags the anchor below refit 3:
  `debug.weather('storm')` then `debug.step(…)` runs its countdown.
- Visual effects: `?fx=0` turns them all off, `?fx=edges,bloom` picks some, and
  `?draw=1` draws the scene at full size (0.75 on Medium and High, and on High down to 0.6 while frames run slow: any `?draw=` keeps it still). `?tone=neutral|agx`
  swaps the tone curve for one of three.js's.
- On High a picture settles over several frames. `frame()` draws 16 and is what a
  screenshot wants; `draw()` draws one, for timing or to see a frame in motion.
  The sea's large features likewise: `?sea=0`, or `?sea=shallows,gusts,shade`.
- For how something *looks*, use the `gallery` skill instead: fixed cameras and
  light, and it never touches the save.

## The score in the game

The score is written onto the audio clock, which runs in real time: after
`step()`, `await` a few real seconds before reading `debug.music()`. A change of
cue takes the 8 s hold (game time), then up to three bars; a storm's takes
1.5 s and up to two. An island's as you step ashore takes 1.5 s, then up to
three bars. For how a cue sounds, use the `jukebox` skill.

Sound can't be heard from here. `SoundSystem` builds on any audio context, so
render a sound through an `OfflineAudioContext` (`A.ctx = ctx; A.build();
A._play(name, opts)`) and measure it against one that exists; then say in the PR
that nobody has listened.

## Honours (Phase 21)

`game.honours` looks the record over on the game's events and every 5 s, so
after anything that should earn one, `step()` a little and read
`tidewake.honours.rec` (`got`, `fresh` for the dot, `caught` for an old save's
count) and `honours.queue` (banners waiting). Banners and their timers run in
real time: `await` between steps to see one go and the next come.

- **Earn one for real, one of each kind:** at sea `rogue(30)` (teleport into
  open water first if it says land is in the way) and step until `sea:rogue` is
  in `got`; ashore `await ashore(id)` on any island (`ashore:first`); in port,
  dock (`placeAtDock(P)`, `startDocking(P)`, step) and buy a paint through the
  paint yard's pane (`port:paint`). In port it is a toast, not a banner.
- **The dot:** on the journal button (`#journalDot`) and on the Honours tab
  (`#honoursDot`) while `fresh` has anything; opening the Honours page empties
  `fresh`. Earn one with `honour(id)` while the page is open: it redraws where
  you were (scroll and focus kept).
- **A banner waits out a race:** `rival(1)`, step until `rival.act` is there,
  `rival.startRace(rival.act.enc)`, then `honour(id)`: no banner for as long
  as it runs (wait real seconds); `rival.clearAct()` and it shows.
- **An old save:** `honours('reset')`, or take `honours` out of the stored save
  **from the title** (sailing, the game writes its save again as the page
  unloads), reload and Continue: one banner, *"Honours: N already yours"*, no
  dot, and the page says *"before the page was kept"*.
- **Phone:** `resize_window({ preset: 'mobile' })`: the journal's tabs four to a
  row with the dot on the corner, the page one column. Back with `'desktop'`.

## The avalanche on Frostspire (Phase 19)

`await tidewake.debug.frostspire('summit')`, then what to check:

- **Snowed in:** as you land (`frostspire()`) nothing of the run shows and *coins left* is the climb's alone
  (`tidewake.ashore.running.snow`: `{ lies: 'shut', k: 1 }`); on the summit it is `open` with `k` 0 after 1.4 s and the
  count goes up; "Climb down to the beach" shuts it at once; after a run it is `over`, the horns and the heap still there.
- **Off the top:** the prompt is *"Slide down"*; E (or walking off the tongue's end) starts the plunge
  (`tidewake.ashore.running.run.state === 'plunge'`), the cornice tips off the rim, and the camera comes
  round behind you at the fall's foot without a jump (read `tidewake.camera.position` frame by frame).
- **A clean run:** `run('auto')` and step: *"Out between the horns"*, the parka's card the first time
  (`state.wardrobe` has `top:parka`), you white with powder (`explorer.dustMats[0].emissive`) shaking it
  off over 1.3 s, the heap at the horns, the checkpoint on the beach. Climb back above the summit lantern
  (teleport there, step) and the run is `idle` again with the cornice back.
- **Buried:** `run('miss')`, or take the prompt and do nothing: the mitten, a white fade (`#fade`'s background
  `rgb(244, 248, 255)`), *"Buried! You dig your way out, back at the top."* (wrap `ui.toast` to see it: the
  fade waits on real timers, so `await` about 3 s), and you back on the tongue.
- **Lower down:** touch the fall below the tongue (teleport onto it) and it is a plain ride to its foot,
  never the run.
- **Phone:** `resize_window({ preset: 'mobile' })` mid-run: you sit low in the picture with the way ahead in view.

## The Yeti (Phase 20)

`game.yeti` is the sea side, `tidewake.ashore.yeti` the plateau's (`YetiPlay`), `ashore.level.fight` the fight
(`F` its state). Wrap `ui.toast` and `ui.banner` first to read the words; `audio.play` to see his sounds.

- **The rumour:** `give({ upgrades: 'max' })` (refit 4, the ice spikes), dock at Frostharbor (`placeAtDock`,
  `startDocking`, step): the old salt's card in `#questOffers` and the Haugen brothers in `#rivalNotes`.
  `button[data-yeti]` takes it: `state.yeti.stage` `heard`, the quest `yeti` pinned with a circle (`r` 300).
- **The wail at sea:** `time(0)`, teleport 700 m from `I.yeti` (`world.islands.find((K) => K.yeti)`), step 30:
  `yeti-wail` with a small `near`, and a toast naming the way; 200 m off, louder.
- **The fight:** `await yeti('plateau')`: the banner, `#apMitts` shown. Stand a few metres in from the lantern
  and step: *"Splat!"*s, then the knock-out (`F.state` `out`), a fade at 2.4 s (wrap `ui.fade`), back by the lantern
  at 3 s with `F.tries` one more. Untying by hand gets you hit: to free him, drive the test runner
  (`yetiPilot` from `/src/ashore/yeti-pilot.js`, with `F` and `ashore.ctl`) by wrapping `level.fight.update` to
  pass it `pilot(dt)` in place of the input, from `yeti({ knots: 5 })`. Freed: *"Free!"*, the bonk's line, the
  call's answer, `state.yeti` `freed` with `best`, and the camera lets go (`ashore.cam.arenaK` 0) once he sits.
  Unwrap `fight.update` afterwards.
- **The camera:** project you and him through `ashore.cam.camera` each step while the runner plays (he should
  never be near the side; you low, him clear of the cards at the top), at desktop and
  `resize_window({ preset: 'mobile' })`: a phone's framing only applies after a reload at that size.
- **A later landing:** `ashore.leave()`, `yeti('beach')`, put yourself at the lantern (`level.yeti.lantern`) and
  step 40: no mittens, *"He waves from the rim…"*, a `snow-whoosh` within 20 s. `yeti('home')` for the same at once.
- **Told:** dock at Frostharbor: `stage` `told`, 250 gold, `flag:footprint` in `state.paints`, two cards. Then the
  Sightings tab (`openJournal('sightings')`, `[data-sighting="yeti"]`), the chart (`openMap()`, `ui.map.cx/cz` on
  the island), the paint yard (`openPort(P, 'paintyard')`, `button[data-part="flag"]`, `[data-try="footprint"]`
  to see it on the mast) and `honours.rec.got['yeti:freed']`.
- `yeti({ stage: 'none' })` (or heard, freed, told) sets only the record.

## A town on foot (Phase 22)

`await tidewake.debug.town('Port Haven', at?)` docks, steps ashore and stands you
at `pier`, `top`, `sit` (on the bench already), a place (`board`, `grandma` …) or beside somebody (`fish`,
`gossip`, `sable` …); its answer says the prompt, how far everybody is and what is being
said. `ashore.update(0.016, { jump: 0, action: 1 })` presses the prompt.

- **New Saltmarsh** (26.3, 26.4): `await tidewake.debug.town('New Saltmarsh', 'pier', 2)` wakes the mountain if it hadn't, brings the
  town to that look (0 the camp, 1 gardens and frames, 2 houses and the tower, 3 the bell; left out: as it is) and walks it.
  `at` may be one of its people (`camp-people.js`: `quartermaster`, `gardener`, `elder` …). Lines go by quests done: `ashore.leave()`, `refugees(n)`, then `town()`.
  To read what is said, wrap `ui.hail(who, lines)`; `ashore.town.people.quiet = 0` before a step skips the pause between two of them.
- **The northern towns** (22.5): the same with `'Northwatch'`, `'Coralgate'` or `'Frostharbor'`. The first
  docking may open a card (`ui.isFoundOpen`), which freezes the game: `ui.closeFound('later')` first.
  His crew are home once `game.crew.C[id]` is `'done'`; castaways by `state.sightings.rescue.next`.
- **Day and night:** set `tidewake.state.dayT` (0.42, 0.0) and `step(1)` before stepping
  ashore. Change it while you walk and people go in only out of your sight, and lanterns fade.
- **A new visit** is `await tidewake.ashore.leave()` and `town()` again: the
  keepers' other line. What is said once is in `state.towns['Port Haven'].met`.
- **Sable:** `state.rival.chapter = 8` with only Port Haven discovered puts them there every day.
- **Sayings run in real time**, `step()` doesn't: read `#hailText` right after
  a short step.
- **Whoever has come home:** `state.sightings.rescue = { next: 14, aboard: null, saved: 14 }` and
  `crew.C.chips = 'done'` before stepping ashore put every castaway and Chips at their ports (the goat, Chips and
  a fisherman at Driftwood Landing). `town()` with no port, or one that doesn't exist (`undefined`), is Port Haven.
- **The bench** (22.6): at `'top'` the prompt is *Sit*. The answer's `sat` says you are on it and `top` that the town's
  record has it. The first time there is a banner, then a card (*"Wonderful!"*) once you have looked a while: `step(5)`,
  then wait half a second. A jump or the stick gets you up. In a voyage where the mountain has woken, Saltmarsh's
  hat is at `ashore.level.leftBehind` on Old Saltmarsh.
- **The walking score:** `debug.music()` after a real click on the page (no click, no sound) and about 5 s of real
  time: `haven-walk` or `harbour-walk`, a layer more by the bench than on the pier.
- **The port screen fades in** by CSS, which a hidden tab holds still: read
  `towns.held` and `ui.portTab` rather than a screenshot.

- **Rowanmouth** (24.6b): `far('dock')` first, then `town()` with no port (or `'Rowanmouth'`) walks it; its record is `state.towns['far:0']`,
  and `towns['Port Haven']` must not change. `'sable'` is on the third pier once the race in has been sailed (`state.rival.chapter = 8`,
  `state.far.raced = 'won'`, `state.far.quay = true`). A share of the house: `far('house', 2)` docked, then `town(null, 'board')`, press the prompt, click
  *Pay for the…*, and `await` about 3 s (real fades): the camera looks at the house over the roofs, and with the third the evening and its two
  cards follow. `far('house', n)` and `far('dock')` refuse while you walk. After a reload the dock's prompt takes 4 s to come back.

- **The villages** (24.7): `await far('dock', 'north' | 'south')`, `step(1)`, then `town()` with no port walks wherever you are docked. Records:
  `state.towns['far:7']` (Warmwell) and `['far:21']` (Lionhead). Warmwell: stand in `ashore.level.way.pools[0]` and step for the toast, once ever
  (`met` has `springs`). Lionhead: `ashore.level.near.inside.storey` is the floor the pagoda is cut open at (-1 outside); `'sit'` gives `figurehead:lionDog`.
  To walk for real, define `input.move` as a getter that steers along `walks(walkMap(level), …).path(…)` (`ashore/town-walk.js`), from the pier up and
  the same path back: the shortest way back hugs the pier's edge and falls in.

## Under water (Phase 23.2)

The test tank is reached only by `await tidewake.debug.dive()`; the sites at sea are below. What to check, each
with a spot and a few `step()`s:

- **Walk:** hold `KeyW` and step: about 2.4 m/s, 3.6 with Shift. A jump in open
  sand (`dive('edge')`) rises about 2.2 m and is in the water about a second and
  a half; holding Space while falling sinks at about 2 m/s. Under something (the
  wreck's stern is beside the line) a jump stops at whatever is overhead.
- **Air:** `A.diving.air.air` drops a second a second; the dial (`#apAir`,
  `#apAirText`) follows and goes red under a quarter.
- **A bell:** `dive('bell', { air: 15 })` and step 2 s: full (90 on the first gear),
  and a crack sets you back there afterwards (`dive('crack')`, teleport into
  `level.cracks[0]`, step).
- **A column:** `dive('column')`, walk into the vent's mouth: thrown about its `lift`.
- **A current:** `dive('current')`, stand in `level.gusts[0]`'s box, step until
  `ashore.hazards.gusts[0].state === 'blow'`: `ctl.wind` is about 2.2 m/s.
- **The hose's edge:** `dive('edge')`, walk straight out: held at exactly its reach
  (45 m on the first gear), the line said once; along the edge and back in walk on.
- **Out of air:** `dive('line', { air: 1 })`, then step with real `await`s between:
  the edges dim, you rise, the fade, and `mode` is `sailing` with the coins in the
  hold. The helmet comes off (`explorer.faceMesh.parent.visible`).

What lives there (23.5): `dive('shoal' | 'ray' | 'octopus' | 'seahorses' | 'clam' | 'turtleAsleep' | 'seal' | 'eye')`
stands you by one; step a few seconds and its card is made (`state.sightings.seen`, a banner, `dive-sight`), once a
dive. `dive('jelly')` stands you short of a jellyfish's line: teleport onto one (`ashore.diving.life.jellies[0]`) for
the bump (`dive-sting`, about 1.4 m back, a line the first time). `dive('moray')` stands you on its doorstep: stand
3 s for `dive-rear` then `dive-snap`; walk and it never looks. `dive('line', { overhead: 'whale' })` has one pass
over now; or `sea('whale')` before diving. `dive()` lists them under `life`. A long test runs the dial down: `{ air: 80 }`.

**The two made by hand (23.7).** `divesites('court', { gear: 2 })` and `divesites('deep', { gear: 3 })` put the boat there; the lip is not there
(no prompt, `closed` in `divesites()`) until `state.rival.chapter = 8`. `dive('court')` and `dive('deep')` go down whatever the story says;
`dive('eye')` stands you at the end of the lip: step 4 s for the eye (`turn`, `open`, `look`, `close`, `gone`, once a dive), its card and its line.
On foot the prompt is `ashore.prompt`, not `tidewake.prompt`; a new page's first shot under water may show the fade clearing (pale): wait, then `frame()`.

**At sea (23.6).** `divesites('reef', { off: 150 })` and step 1: charted, with a toast. `give({ upgrades: { hull: 2 } })`, dock,
and the shipwright's grid has `button[data-gear]` (`state.dive.tier`). `divesites('reef')`, `step(.2)`: `tidewake.prompt` is
*"Dive"*, or why not (`boat.speed = 8`; `weather('storm')` and step 12; `state.dayT = 0`). KeyE, then step with real `await`s until
`ashore.active` and `mode` is `ashore`; the record is `state.dive.sites[id]`. A job: `quests.generate(port, day)` over the ports and days until
an offer has `dive`; dock there on that day (`state.day`) and `accept` it; its item is at `ashore.level.vault`. Don't call `respawn()` under water: it
leaves the dive open. A reload mid-dive: `saveVoyage()`, navigate, `continueGame()`.

A dive borrows only the sun and the sky's light; the water is the level's fog and
background. A screenshot right after `dive()` may show the frame before, or the
fade still clearing: `step(2)` and `frame()` first. The look (23.3): `level.counts`
(triangles, draws), the boat under `dive:ship` while down and back in the sea's
scene after, `{ tier: 3 }` at `time(0)` for the deep lamp.

## The far sea (Phase 24)

`game.far` is the game's side, `game.seaWorld` the world the boat is in (`game.world` is always the home
sea). Set `tidewake.setPaused = () => {}` first: the crossing is a minute of steps.

- **The crossing out:** `far('cross')`, then `step()` in pieces (60 s in all): `far()` shows `live` turn
  `far` after the haze closes (8 s), the calendar two days on, and at the end `mode` `sailing`, `sea`
  `far`, `trips` 1 and two days gone from the lockers. The save then says `sea: 'far'`.
- **The edge's card:** `far('edge')`, then put the boat at the west edge heading out
  (`tidewake.boat.place(-4700, 0, -Math.PI / 2)`, sail up, `wind(270, 1.2)`) and step: `ui.isFoundOpen`,
  *"Turn for home?"*. `tidewake.ui.closeFound('later')` and the current turns her;
  `closeFound('main')` starts the crossing home. From home, his ship with three days or more at any edge
  gets *"Past here the chart is blank."*; your own boat (`launch.setShip('own')`) is turned, and docking at
  Port Haven then has the shipwright say why (once: `state.far.told`).
- **Home:** the crossing home ends in a real `ui.fade`: after its last `step()`, `await` about 2.5 s real
  time, then step once: docked at Port Haven, at dusk (`dayT` 0.74) if it wasn't past it, gold banked.
- **Reload out there:** `tidewake.saveVoyage()`, navigate to the page again, `tidewake.continueGame()`: `far().live` is
  `far`, the boat where it was. Mid-crossing, the save says the sea it left and the edge it left from.
- **Running out:** `far('low')` and step: the low warning, then *"The last of the stores is gone…"* and the
  crossing home (`why: 'stores'`), and it is news on Grandma's porch (`state.home.noted['far:stores']`).
- **His crew out there (24.8):** put them aboard first (`tidewake.crew.C[id] = 'done'` for the six): `far('cross')` has their lines and
  Wren's landfall; `far(n)` then step 1 is Wren's call for island `n` (once each); `far.setName(I, 'Tea Rock')` and step 11 at the helm
  has one of them talk about it. `state.far.said` is who has spoken. `ui.hush()` between goes: a hail waits for the one before.
- **A wreck out there:** `tidewake.damage(1000, 'rock')`, step, `await` the fade: *"Wash ashore at Port Haven"*,
  and the save already home; `await tidewake.respawn()` docks there with `seen` and `open` kept.
- **The far page (24.3):** out there `toggleMap()` opens it (`ui.map.page === 'far'`); `#mapPage` turns to the
  other page once `state.far.open`. Sail a minute and `far().inked` grows; set `ui.map.zoom`, `cx`, `cz` and call
  `ui.drawMap(performance.now())` before a shot. Naming: `far(n)` for an island, slide the boat to its shore at a
  stop until `tidewake.prompt` is *"Name this island"*, then KeyE: the card (`ui.isNameOpen`, `#nameChoices`,
  `#nameInput`). Type with real keys (they mustn't reach the game). The name is in the stored save at once. In port
  (`far('home')`, step 65, await the fade), open the chart, turn the page and `ui.farChartTap(x, y)` on a named
  island: the rename card. `far('names')` finishes the page for its title block; `far('blank')` clears it.
- **His last cairn (24.5):** `await far('ashore')` lands on its island: `ashore.level.hisCairn` says where (`stand`: where the
  prompt, *Lift the top stone*, is). KeyE, `step(1.2)`: the card is his page, `state.far.cairn` is true and in the stored save;
  `ui.closeFound('main')`, await, step: the stone goes back and, the first time, a toast. Its name is *Far Enough* on the banner,
  the landing prompt and the far page.
- **The provisions shelf:** docked at Port Haven with his ship sailed with Grandma, the Stores tab's last
  card. Buttons carry `data-days`.

## Snags seen before

- **Load races.** A page load right after `preview_start`, or any later reload,
  can fail every module with `ERR_CONNECTION_RESET` and leave the loading screen
  up with no `window.tidewake`. Navigate again before deciding the code is broken.
  The console tool keeps old errors across reloads; collect fresh ones in the
  page (wrap `console.error` into `window.__errs`) instead.
- **The pause sheet.** A screenshot can fire `visibilitychange` and the game
  pauses, covering the shot and dropping key presses. In a test session set
  `tidewake.setPaused = () => {}` first. Send a key and step in one call:
  `window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); tidewake.debug.step(1)`.
  A script driving `tidewake.update(1/60)` directly does nothing once paused:
  call `tidewake.setPaused(false)` first, as `step()` does.
- **Long scripts.** One call is cut off after about 45 s, and real fades run
  slowly in a hidden tab. For long runs, loop inside the call with `await` and
  return within about 8 s, then call again (several calls fit in one
  `browser_batch`); or start it without awaiting, keep results on `window`
  and read them in a later call.
- **The server can stop** during a long gap between turns. After `preview_start`
  again, check the port is the same (the save backup lives in that origin's
  `localStorage`) and that `tidewake.save.v1.debug-backup` is still there.
- **Before/after frame times:** `git archive origin/main` into the scratchpad,
  add a temporary second `launch.json` entry (`tools/serve.py <port> <dir>`), and
  compare `debug.bench()` in the same warm session, alternating (a cold first
  load reads much slower). The quality setting applies only after a reload.
  Revert `launch.json` afterwards.
- **Keep the context small.** Prefer what a script returns (state, numbers) to
  screenshots: every image stays in the conversation for every later turn. When
  you need one, `scale: 0.5` or `zoom` on the part that matters.
