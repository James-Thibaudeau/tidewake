# Tidewake

A cel-shaded, open-world sailing game that runs in the browser. Explore an archipelago of more than 100 procedurally placed islands, chart the seas, haul up sunken treasure and upgrade your little boat. There's no combat, but the sea is dangerous: rocks, reefs and storms can wreck your ship and send you back to your last port.

Built with [three.js](https://threejs.org/) as plain ES modules, plus [postprocessing](https://github.com/pmndrs/postprocessing) and [three-custom-shader-material](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial), all loaded from a CDN through the import map. There's no build step, so it runs straight from GitHub Pages on desktop and mobile.

## How to play

| Action | Desktop | Touch |
| --- | --- | --- |
| Raise / lower sail | `W` / `S` or `↑` / `↓` | ▲ / ▼ buttons |
| Steer | `A` / `D` or `←` / `→` | Drag the tiller (bottom left) |
| Dock, haul treasure | `E` / `Space` | Gold action button |
| Look around / zoom | Drag mouse / wheel | Drag / pinch |
| Spyglass (once upgraded) | Hold `Z` | Spyglass button |
| Set off a firework / change which | `F` / `G` | Rocket button / its label |
| Sea chart | `M` | Map button |
| Journal (quests) | `J` | Journal button |

On foot (once grandfather's anchor is fitted):

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk / run | `WASD` or arrows / tap `Shift` (runs until you stop) or hold it | Joystick (push to the rim to run) |
| Jump (hold for higher) | `Space` | ▲ button |
| Open chests, row back to the ship | `E` | Gold action button |
| Look around / zoom | Drag mouse / wheel | Drag / pinch |
| Pause | `Esc` | Pause button |

A gamepad works too: left stick to walk (or steer at sea), right stick to
look, `A` to jump, `X` to act, a trigger to run, the D-pad for the sail,
`RB` / `LB` for fireworks, `Start` to pause, `Back` for the chart and `Y`
for the journal. The pause screen lists them once a pad is connected.

### Sailing tips
- **Watch the wind.** The flag on your mast and the wind dial show where the wind is blowing.
- **Beam reach is fastest.** Sailing across the wind beats running straight downwind.
- **You can't sail into the wind.** If the dial turns red ("In irons"), turn away from the wind.
- **Lower your sails in storms.** Full sail in a storm batters your hull.
- **Bank your gold.** Gold in your hold is lost if you're shipwrecked. Docking at a port banks your cargo and saves your progress. Ports are your save points.
- Glowing golden beams mark sunken treasure. Sail over one slowly and haul it up.
- **Read the water.** Pale water is shallow: there is a wide pale shelf round every island, and a pale patch in open sea is a reef. Dark bands moving across the water are gusts, and the big soft shadows are clouds.
- Spend banked gold at any port's shipwright: sails, hull, rudder, keel, lantern and spyglass. Every tier changes how the ship looks.
- **Grandfather's Journals:** your grandfather's ship lies broken in two on a reef just past Port Haven. Slow down beside it and climb aboard (no anchor needed): cross the wreck to the torn-off stern and his cabin, where his journal and brass spyglass wait on the chart table. His other journals are scattered across the isles. Follow his clues; found pages are kept in the journal (`J`).
- **Going ashore:** buy the Oak Planking hull and the shipwright tells you about your grandfather's anchor, lying beside his wreck. Haul it up and have it fitted, then slow down by any green (temperate) island and drop anchor. Climb to the summit for gold, light lanterns as checkpoints, and look for each island's hidden chest. Gold found ashore goes in your hold until you bank it.
- Every port has a **Quest Board**: chart rumoured islands, carry parcels between ports and salvage wrecks (cyan beams). Up to three at a time; rewards are paid when you dock. A parcel or salvage aboard sinks with your ship, just like gold.
- **Captain Sable:** once you have your grandfather's first journal, the Redwing, a ship with crimson sails, starts turning up. She is rigged to match your own upgrades, and her captain will race you at sea (round buoys, and once through fog by compass bearing) and on foot, and the story moves on whether you win or lose. Harbor talk on the Quest Board says where the crimson sails were last seen.
- **A living sea:** every few minutes of sailing something turns up off the bow: a whale in cool water, dolphins on a fine day, sea turtles in the warm south, icebergs in the north, a waterspout in a storm, a bottle with a message in it, and at night the sea glowing blue, a pale ship with green lanterns, or the northern lights over the cold north. Sail close, or hold it in the spyglass for a moment, and it goes in the journal's **Sightings** tab. Sail slowly beside a whale and it stays up; sail fast near dolphins and they ride your bow wave and pull you along; go gently among turtles; keep clear of ice and waterspouts; follow the ghost ship, not too close, and see where she stops. The first time you see each one, somebody at the nearest port wants to hear about it, and pays, if you get there before the news is stale. Quest boards sometimes ask for a sighting too.
- **Fireworks:** every port has **Stores** that sell rockets, a festival crate with specials in it (a heart, a star, an owl's face) and a grand finale. At sea, press `F` (or tap the rocket) to set one off and `G` (or tap its label) to change what is loaded. They are best at night, a port will cheer one set off beside it after dark, and a wreck doesn't take them.
- **Every port is a town.** Port Haven's is a fishing village on the hill behind the dock, with a stone quay, a square and a clock tower that tells the hour. Its windows light one by one at dusk, and one on the hill above is lit every night. Step ashore and walk it: the keepers at their doors, townsfolk about their day, and Grandma on her porch. The other eight can be walked too. Every one has a way up, to a clock tower's gallery, a fort's wall, a bull ring's rim or a ridge of windmills, and a bench at the top: sit down for the view, and take home what somebody left there for you. The bull ring's gate is open too: go in and meet the matador and the bull.
- Every new voyage starts with the character creator. Restyle any time for free at a port's **Tailor** tab, where new hats, coats and boots are sold. Rarer pieces are hidden on the islands.
- With a spyglass, hold `Z` (or the spyglass button) to look through it from the explorer's eyes; drag to pan. Islands you spot through it are charted from afar.

## Run locally

ES modules need a web server, so opening `index.html` as a file won't work:

```bash
python3 tools/serve.py 8000
```

Then open http://localhost:8000. (`tools/serve.py` is a plain static server with caching turned off; `python3 -m http.server 8000` works too.)

After a change, run the checks. They need Node and nothing else:

```bash
node tools/check.mjs
```

The groups run several at a time, and one whose inputs haven't changed since it last passed is skipped, so after a small change this takes seconds to a minute; from cold, two to three minutes. `--fresh` runs them all; `TIDEWAKE_CHECK_JOBS=2` runs fewer at once.

In the browser console, `tidewake.debug.help()` lists helpers for jumping around the game while testing, and for measuring it: `tidewake.debug.profile()` counts what a frame draws, `tidewake.debug.bench()` times it.

The pause menu has four quality settings: Low (no effects), Medium, High and Ultra. To compare, add `?fx=0` to the URL to turn the effects off, or pick some with `?fx=edges,bloom,grade,taa,shadows,rim` (`smaa` in place of `taa` is Medium's way of smoothing edges), and `?draw=1` to draw the scene at full size. On High the scene is drawn a little smaller while frames run slow, and comes back by itself; a `?draw=` keeps it still. In the console, `tidewake.fx.setEnabled(false)` flips them at runtime. The sea's large features work the same way: `?sea=0` turns off the shallows, gusts and cloud shadows, `?sea=gusts,shade` picks some.

**How fast is it on your device?** Open the game with `?measure` on its address and press *Start*. It tries each setting in turn for a few minutes and shows a table to copy. It saves nothing and sends nothing. To try a version that isn't online yet on a phone, run `python3 tools/serve.py --lan` and open the address it prints on a phone on the same Wi-Fi.

## Look at the art

`gallery.html` shows one piece of the game's art at a time, without playing
to it: `http://localhost:8767/gallery.html?show=outfit&top=coat&view=back`.
Pick things from the menus, drag to turn, scroll to zoom. The "sheet" menu
draws a contact sheet, such as every top with every bag from behind; click
it to close. Everything is in the URL, so a view can be reloaded or linked.

## Listen to the music

`jukebox.html` plays the score a cue at a time, without playing the game:
`http://localhost:8767/jukebox.html`. Choose another cue while one plays and
it comes in on the next bar line. Each instrument has a button of its own.
A biome's cue is named after it (`cold`), a landmark's after the landmark
(`grove`, and `grove-sea` as it is heard from a boat), and the sea near an
island of a biome is `coastal-cold` or `open-cold`.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (it already includes `.nojekyll`).
2. In the repository, go to **Settings → Pages**.
3. Under *Build and deployment*, choose **Deploy from a branch**, then select `main` and `/ (root)`.
4. After a minute the game is live at `https://<you>.github.io/<repo>/`.

## Project structure

```
index.html        page shell, HUD markup, import map (three.js and libraries from CDN)
gallery.html      look-dev gallery: a page for looking at the art (not part of the game)
jukebox.html      the jukebox: a page for listening to the score (not part of the game)
style.css         all UI styling
favicon.svg       the icon in the browser tab (apple-touch-icon.png: the same at 180 px)
src/
  main.js         bootstrap: renderer, scene, main loop
  game.js         game state & rules: sailing, docking, discovery, treasure, shipwrecks
  events.js       tiny event emitter (dock, discover, haul, wreck…) for quests and story
  quests.js       quest boards: offer generation, tracking, hand-in, salvage sites
  story.js        main story: chapters, grandfather's camps, searches, rewards
  refits.js       grandfather's anchor refits: which biomes you can land on, the refit quest
  reports.js      report quests: something seen at sea, told to somebody at the nearest port who cares
  sea-events.js   the living sea's event director, in both seas: rolls for something to turn up, the Sightings log, bottles, Sable's cue
  sightings.js    its rules (what turns up where, picking, placing, milestones); no three.js
  sea-life.js     the whale, the dolphin pod and the sea turtles, and the spray they throw up
  sea-wonders.js  the waterspout, the iceberg that calves, the glowing bloom and the bottle
  sea-aurora.js   the northern lights: when they can be out, and a display from swell to fade (pure; sky.js draws them)
  castaways.js    castaways on a sandbar: who (the roster), what a rescue pays, the save's record, the event's phases (pure)
  sea-castaway.js the sandbar as an actor: the sand, the post and shirt, the fire, the people waving, the goat, the fishing boat
  rescue.js       carrying a castaway home: the prompt, the passenger on deck, the quest, the card at their port
  castaway-text.js the castaways' words
  pen-pal-rules.js the pen pal: what you can tell them, your letter, when the answer washes up, the six letters, the meeting (pure)
  pen-pal.js      the pen pal's game side: the card on the Quest Board, the bottle over the side, the answer, the meeting at Lanternfall
  pen-pal-text.js the pen pal's letters and words
  sea-ambient.js  always-on life: gulls that follow the boat near land, seabirds over reefs, jumping fish
  ghost-ship.js   the ghost ship: how she sails, leads you and fades
  ghost-model.js  her model: hull, decks, rig, torn sails, and the two passes that draw her see-through
  ghost-chain.js  her side chain: follow her to an island and find her captain's log
  story-text.js   all story writing (journals, cards, letters), kept apart from logic
  rival.js        the rival captain: chapters, where and when Sable appears, the Redwing, rewards
  rival-text.js   everything Sable says, quest steps and story cards
  home.js         Grandma's porch, the game's side: a visit when you dock at Port Haven, her gifts,
                  the lamp in her window, her wave from the end of the pier, pressing the flowers you bring home
  home-news.js    what counts as news for Grandma, what a save has to tell, her gifts, old saves (pure)
  home-text.js    everything Grandma says, and how she looks (GRANDMA_PROFILE); the pressed-flower book's words (FLOWER_TEXT)
  crew.js         his old crew, the game's side: Grandma's cards, meeting them, their favours (quests marked
                  crew), their stories and keepsakes, standing on his ship's deck and by the ways at the launch
  crew-rules.js   the six, their ports, where each favour sends you, where they stand, the save's record (pure)
  crew-text.js    everything the crew say, and how they look (CREW_PROFILES)
  honours-rules.js  honours, the game's achievements: the list (each a rule over the save), earned and how far along,
                  the page's rows, an old save's catch-up, the rewards, when a banner may show, the save's record (pure)
  honours-text.js every honour's name and line, the groups, the banner and the page's words
  honours.js      honours, the game's side (game.honours): listens to the game's events, enters what is earned
                  and saves it, the banner's queue (held through races, runs, cards), an old save's count, the rewards
  debug-honours.js  the table behind tidewake.debug.honours()
  debug-far.js    tidewake.debug.far(): his ship in the far sea, the crossing, how it stands
  outfit-crew.js  the crew's keepsakes as wardrobe geometry (apron, whistle, cap, pencil, dividers, neckerchief)
  outfit-town.js  what waits by the towns' benches as wardrobe geometry (scarf, two hats, smock, cloak, brooch, collar, sash)
  outfit-festival.js  what a festival's games are won for, as wardrobe geometry (paper crown, mask, flower garland)
  restore.js      restoring grandfather's ship, the game's side: the shipwright's offer, the six stages
                  paid for at Port Haven, each stage's piece from a landmark's vault, the plaque on the rock
  restore-rules.js  the stages, their prices and pieces, the save's record, where the slipway's ways and
                  the ship on them stand (pure)
  restore-text.js everything the shipwright says, the stage cards in his journal's voice, the plaque, the launch's words
  launch.js       his ship's launch at Port Haven, the sail with Grandma, switching ships at the shipwright's
  race.js         the AI helmsman and buoy races
  race-course.js  where a race can be sailed: laying its course, and where a rematch from a port starts (pure)
  tow.js          a tow line between two boats
  kraken.js       the finale set piece
  ashore/         going ashore: ashore.js (visit flow, pickups), levelgen.js + modules.js +
                  stairs.js + pieces.js + tropical-art.js + volcanic-art.js + cold-art.js
                  (island levels), plans.js (which plan lays out each island, and its
                  level's version in the save) + kit.js (what plans share) + plans/climb.js +
                  plans/climb-terrain.js (the Climb plan: the layer cake and its rings) + plans/ring.js, twin.js, islets.js, spine.js, horn.js, cove.js (the plans that follow a coast) over plans/coast-ground.js (their ground, from the coast) + plans/coast.js (their kit) + plans/coast-links.js (crossings, spans, ladders) + plans/coast-notch.js (a Spine's notches, down one ladder and up another) + plans/coast-tor.js (a boulder bridge between Twin peaks' hilltops) + plans/coast-vines.js (vines over water from jetties, on a timber frame) + plans/coast-caves.js (a cave through a Sinkhole's ring, and one behind a waterfall) + plans/coast-swim.js (a waterfall you swim up, the Falls' first) + island-moves.js (which move each island is about) + set-pieces.js (each island's set piece: the kits, who gets which, where it stands, its spot at sea; pure) + frozen-pond.js (where a cold island's pond goes; pure) + set-piece-art.js (how each kit looks) + set-piece-more.js (the last six) + set-piece-bits.js (the shapes and colours they share) + far-cairn.js (his last cairn: how big, and where it stands ashore and at sea; pure) + far-cairn-art.js (its look) + cairn-play.js (lifting the stone, and his page) + coast-art.js (how that ground is drawn) + plans/tower.js, terraces.js, gorge.js, sinkhole.js, falls.js (the plans for round islands) over plans/inland.js (what they share) + plans/coast-down.js (down a face, up one by a vent) + inland-art.js (their battlements, pools and falls), rowboat-art.js (the rowboat on every beach) + rowboat.js (floats it when the sea comes up the beach) + still-water.js (where the sea ashore lies still: a moat, a lagoon, along the stepping stones) + volcanic-life.js (lava, steam, crumbling basalt) +
                  cold-life.js (ice, pennants, falling snow), hazards.js (steam vents, crumbling
                  pieces and gusts of wind, on any level), flowers.js (the pressed-flower book: the twelve flowers,
                  which island grows which, where on its level, the book's counts and rewards; pure)
                  + flower-art.js (a flower ashore, glowing after dark) + flower-play.js (picking it),
                  critters.js (crabs that bump you
                  back and gulls that swoop, on generated islands: where they go and what
                  they do) + critter-art.js (how they look, by biome), anchor-drag.js (the anchor in a storm while
                  you're ashore), wreck.js (grandfather's wreck, hand-built),
                  grove.js + grove-layout.js (the Elder Grove, hand-built) + grove-art.js
                  (its bark, moss and fungus) + grove-life.js (its owl guide and fireflies),
                  archway.js + archway-layout.js + archway-art.js (Archway Isle, hand-built)
                  + archway-life.js (its gulls),
                  cinderhorn.js + cinderhorn-layout.js + cinderhorn-art.js (Mount Cinderhorn,
                  hand-built) + cinderhorn-life.js (its lava lake, sparks and steam),
                  frostspire.js + frostspire-layout.js + frostspire-art.js (Frostspire,
                  hand-built; its ice, pennants and snow are cold-life.js; the cornice on the
                  summit's rim) + frostspire-run.js (the avalanche's trough round the mountain:
                  off the summit, down the fall and out between the horns),
                  slide.js (ice slides: a level's `slide`, ridden on rails; Frostspire's
                  frozen fall, to its foot),
                  ladders.js (ladders: a level's `ladders`, climbed, slid down and jumped
                  off; the rules) + ladder-art.js (wood, iron and rope),
                  boulders.js (boulders: a level's `boulders`, pushed along their grooves
                  to be a step or a stepping stone; the rules, and the moving colliders)
                  + boulder-art.js (stone, basalt and ice, their grooves and seats),
                  vines.js (vines: a level's `vines`, caught in the air, swung on and let
                  go of; the rules, and what makes one fair) + vine-art.js,
                  caves.js (caves: a way under a hill, its walls, roof and floor, and its limits; pure)
                  + cave-art.js (its rock, crystals and mouths),
                  swim.js (swimming up a waterfall: a level's `swims`; the rules, the surges, and what
                  makes one fair; pure) + swim-art.js (its water),
                  run.js (the boulder run: a level's `run`, ridden on rails with the boulder
                  behind; the rules, and the kinds a run may be: its own numbers, a mouth, a
                  plunge, a chaser) + run-check.js (the test runner, and what makes a run
                  fair) + run-art.js (obstacles, idol, boulder,
                  coins) + ice-kit.js (the same obstacles in ice, and each under snow) + avalanche-art.js (the
                  avalanche: its front, powder, the snow it leaves, its heap) + run-play.js (the game's side:
                  sounds, coins, the record, buried and out again, the powder),
                  tumbledown.js + tumbledown-layout.js + tumbledown-art.js + tumbledown-ground.js (Tumbledown Key: a ruin
                  climbed by boulder, ladder and vine, and run down with the boulder behind),
                  saltmarsh.js + saltmarsh-layout.js + saltmarsh-art.js (Old Saltmarsh: what is left of the
                  town after its mountain woke, climbed from the old dock to the bell; the refugees'
                  quests keep their things at its four spots),
                  gully.js + gully-layout.js (the test gully: a run with one of everything,
                  reached only by tidewake.debug.run(); and the ice gully, a run with a plunge
                  and an avalanche, by tidewake.debug.run('ice')),
                  moves.js + moves-layout.js (the test level: every move of Phase 17 in a
                  row, reached only by tidewake.debug.moves()),
                  yeti.js + yeti-layout.js (the Yeti's island: the beach and the whaler's wreck,
                  the climb by ledges, a ladder, ice and a gust, and the plateau with its bank,
                  stakes, ropes as lines with heights, rocks and lantern, his spot on the rim; the
                  freeing scene and him at home on the rim; level.arena for the camera) +
                  yeti-rules.js (the fight: knots, his throws by knots left, cover, rollers,
                  hits and the knock-out) + yeti-pilot.js (the test runner) +
                  yeti-art.js (him: shaggy, white, a blue-grey face, big hands and feet, on a skeleton
                  posed by hand: sitting tangled in the net, scooping, throwing, rolling, roaring,
                  standing, waving, loping) + yeti-ropes.js (the stakes, knots and ropes: taut with a
                  sag, whipping back slack) + yeti-snow.js (snowballs and their rings, the splash and
                  the splat, the great snowball, snow on the screen) + yeti-play.js (the game's side:
                  the mittens, his sounds and words, the knock-out's fade, the score's moment, saving the
                  freeing),
                  town-level.js (a port's town as a level, from town-layout.js: the ground, colliders
                  from the lots, the places at their doors, the bench at the top) + town-ways.js (each
                  port's way up, and how what is walked on is laid and railed) + town-walk.js (what
                  makes it fair, and the test walker) + town.js (a town's level in the game: the
                  near kit and the way up drawn, the sea's islands and boat lent to it) + camp-level.js (New
                  Saltmarsh as a level at each of its four looks, from camp-layout.js, pure) + town-play.js (the
                  places' rings, signs and prompts) + town-crowd.js (how a town's people move: their
                  walks, round you, in at dusk, pure) + town-folk-art.js (the look of them, three
                  draws in all) + town-people-play.js (the game's side: who says what as you walk up) +
                  town-inside.js (going up inside Lionhead's pagoda: cut open at the storey you are on) +
                  town-bench.js (the bench at the top: sitting down, the view, the keepsake beside it),
                  dive-layout.js + dive-validate.js (a dive site's level by its kind: a reef
                  garden, kelp, a wreck, under the ice; laid on the plans' kit and held to
                  DIVE.design) + dive-bits.js (what the layouts share) + court-layout.js (the drowned
                  court) + deep-layout.js (the lip of the Deep; both by hand) + dive-air.js (the dial, air bells, the hose's reach) +
                  dive-pilot.js (the test diver; all pure) + dive-tank-layout.js (the test tank:
                  one of everything, pure) + dive.js (a dive's level built: the art, the water, your ship
                  moored overhead, bubbles) + dive-art.js (a site's layout drawn by its kind) + dive-floor.js
                  (the sea floor's triangles, fewer on Low; pure) + dive-kit.js
                  (the parts: coral, rock, wreck, ice, bells, weed) + court-art.js (the court's walls, columns,
                  statues and carved fish) + deep-art.js (the edge, the cliff, and what is below) + dive-water.js (the water's colour, the
                  net of light, the sea's top from below, shafts, motes) + dive-play.js (a dive's game side: the
                  dial, bells, the hose, hauled up out of air, the cards made) + dive-life.js (what lives at a site:
                  who lives where and where each is put, pure) + dive-creatures.js (what they do: the eight that
                  look back, jellyfish and the moray that bump, pure) + dive-life-art.js (them drawn); entered from the sea by ../dive.js,
                  town-art.js (a town's near kit drawn for a town level: its things and their ink, the
                  kerbs, the town's ground textured in one draw, the furniture's colliders) + town-ground.js
                  (the paving's texture: flagstones, cobbles, setts, earth, boards, masonry); drawn by
                  town.js when you walk a town, and by the gallery's street subject,
                  camp-art.js (New Saltmarsh's near kit and its trodden paths, drawn),
                  ridge.js + ridge-layout.js + ridge-validate.js + ridge-art.js + ridge-ground.js + ridge-cloud.js (one
                  island's level: a walk along a real mountain path, above and in a sea of cloud) on ridge-data.js (generated by tools/bake-ridge.mjs: the path and
                  the ground round it, at the game's scale),
                  controller.js + collide.js (movement), camera.js, ground-shadow.js (the
                  spot under the explorer), feel.js (dust at the feet, the landing squash, a
                  phone's buzz), pacer.js (races on foot), hand-lantern.js (the lantern
                  at the explorer's hip, and Sable's),
                  shapes.js (the collider shapes they all share)
  cosmetics.js    wardrobe catalogue: palettes, styles, unlock sources, appearance profile
  paints.js       the paint yard's catalogue: paints, cloth, emblems, flags, figureheads, what's earned, liveries (pure)
  paint-yard.js   the paint yard in the game: buying, wearing, earned unlocks, the side view of your ship
  fireworks.js    fireworks in the game: the hold, lighting a rocket, the grand finale, Sable's answer, a port's cheer
  fireworks/      shells.js (the shell kinds and specials, a rocket's climb, the finale's running order, what the
                  hold takes; pure), sky.js (every spark as one GPU point: the sparks, the smoke, the light on the sea)
  creator.js      character creator / port wardrobe (studio scene + panel)
  world.js        procedural islands (where they are, what stands on them) for the home sea or the far sea past the chart's edge, island streaming
  island-names.js the parts islands are named from (pure)
  island-forms.js an island's coast and heights: plain round islands, and the shaped ones (thirteen forms, spread so neighbours differ); coasts traced for the chart (pure)
  moonflowers.js  the flowers on the shore of Moon Island's bowl, which open and glow after dusk
  props.js        low-poly prop library (trees, huts, lighthouse, rocks, chests…)
  plants.js       what grows on an island at sea, as drawn: only what is in view, the far trees in a light shape and in one draw
  plant-rules.js  which of it is drawn and in which shape: in view, throwing a shadow into it, near or far (pure)
  plant-shapes.js the trees' shapes, full and light (pure)
  plant-lay.js    where it all stands and how it is tinted, by the island's own dice (pure)
  dress.js        tells a place's painted shapes what they are made of, by its colours or a rule: the hand-built levels and the landmarks at sea
  land-surfaces.js what the islands and the props are made of: a surface for each colour they are painted in (pure)
  elder-tree.js   the Elder Tree landmark, as seen from the sea
  sea-arch.js     the great arch of Archway Isle, as seen from the sea
  sea-volcano.js  Mount Cinderhorn's crater, Horn, river of lava, smoke and sparks, as seen from the sea
  sea-eruption.js  Saltmarsh's mountain on fire (Cinderhorn's top, smaller): the ash column, the town's edge alight, Old Saltmarsh's roofs
  camp-layout.js  New Saltmarsh on Saffron Reach, as a layout: its four looks by refugees' quests done (tents, fires, timber, gardens, house frames and houses, the tower, the crane), placed from the coast, what ground each takes, the trodden paths and where the port's places are (pure)
  sea-camp.js     New Saltmarsh as drawn from that layout: the camp, the houses going up, the scaffolded tower and its bell, the crane, the trodden paths, the stair in the scaffolding and the steps to the doors; windows, lanterns and fires after dark
  camp-people.js  who is in New Saltmarsh and where, at each of its four looks and after dark (pure)
  camp-near.js    New Saltmarsh up close: what stands where at each of its four looks (guy ropes, signs, washing, the work at the frames, the bench), its triangles and what they may cost (pure)
  camp-things.js  those things, piece by piece: tents' doors, logs, trunks, sawhorses, tools, lanterns, the houses' doors and windows (pure)
  sea-spire.js    Frostspire's needle of ice, the Tooth, the glacier, blown snow and the aurora, as seen from the sea
  sea-saltmarsh.js  the wisp of cloud on Saltmarsh's mountain, and Saffron Reach's fishing jetty: its boats, nets and lamp
  sea-tumbledown.js  Tumbledown Key's ruin on its hill and gate on its beach, and where the great stone is
  sea-yeti.js     the Yeti on his rim at sea once he's free, waving and throwing now and then
  sea-ridge.js    the radar dome on one island's peak, shown once a certain walk has been reported
  town-styles.js  port towns as data: which port has which style and feature, and each style's kit (templates, palettes, rows, lights); the home kit (pure)
  town-north.js   the northern kit: its templates, small things and palettes (pure)
  town-south.js   the southern kit: its templates, small things (paper lanterns on strings among them) and palettes (pure)
  town-east.js    the eastern kit, the far sea's ports': its templates in three looks (tile, thatch, red tile), small things and palettes (pure)
  town-east-parts.js  how the eastern kit's roofs, walls and screens are put together, shared with the hill's (pure)
  town-east-hill.js   Rowanmouth's two pieces of its own: the great gate in the water, and the house on the hill at each of its shares (pure)
  town-east-villages.js  the fishing villages' pieces of their own: Warmwell's hot springs and pools, and Lionhead's pagoda (pure)
  town-features.js  the features that aren't on the square: the bell tower, the upturned hull, the fort and its great light, the gate, the longhall, the lantern stair's chapel, the bull ring, the windmills and their sails (pure)
  town-bits.js    what every kit shares: fixed colours, a door's lantern, the small things, the upturned hull's shape (pure)
  town-layout.js  where a port's town stands: the quay, streets, square, lots and their footings (ground, shore, piles), the feature's site, the slipway's lot, salt pans, from the island's own heights (pure)
  town-stair.js   Lanternfall's lantern stair step by step: what is drawn, walked on and hung with lanterns (pure)
  town-shapes.js  a town as triangles, a few batches however many houses; what it costs to draw, by count (pure)
  town-made.js    what a town is made of: every colour of every kit and palette, which surface it is and which way its grain runs (pure)
  town-material.js  the towns' material and shapes with those surfaces on them, turned with each house; on Low, the props' own
  town-near.js    a town up close: the near kit by style (door frames, sills, window boxes, signs, what each keeper sells, benches, a pump, nets, kerbs, washing), where it goes in a town level, its triangles and the budget on foot (pure)
  town-near-north.js the northern towns' near kit, as its differences from the home one: stone, coral and snow (pure)
  town-near-south.js  the southern near kit (Lanternfall, Brightwater, Windrest): what differs from the home one, and each palette's look (pure)
  town-near-east.js  the eastern near kit (the far sea's): signs that are the things themselves, tubs, bales, jars, a tree or a basin on the square, each palette's look (pure)
  sea-town.js     a port's town as seen from the sea: its batches, windows that light one at a time after dusk, lamps, boats, smoke, levels of detail
  towns.js        walking a port's town (game.towns): Step ashore in either sea, which ports can be walked, lending the level the sea's islands and boat, a place opening its pane, a town laid again as something is built in it
  festival-rules.js  festival nights on paper: which days and hours, which towns, who asks for what, the games' fees, what a save keeps (pure; nothing in the game reads it yet)
  festival-lay.js where a festival stands in each town: the dance and the string over it, the stalls, the strings of lanterns, what is lost, the lantern dash; what is wrong with a layout, and what it costs (pure; as above)
  festival-games.js  a festival's three games by their rules: ring toss, three cups, the lantern dash and how long its candle burns; a test player for each (pure; as above)
  town-text.js    the words of a town on foot: signs, prompts, the keepers' and the townsfolk's lines (pure)
  town-people.js  who is in a town on foot and where: the keepers, the townsfolk and their walks, whoever has come home; what they cost to draw (pure)
  town-lines.js   which line each of them says as you walk up (pure)
  town-record.js  what the save keeps of the towns you have walked, and under what name (pure)
  town-tops.js    the bench at the top of each town: how its view is framed, the keepsake beside it, how near the top you are (pure)
  town-near-way.js  the way up drawn in the near kit: stairs, galleries, rails, the bench, the keepsake's parcel (pure)
  town-near-inside.js  the inside of a building you go up (Lionhead's pagoda), a storey at a time (pure)
  sea-slipway.js  Port Haven's slipway and grandfather's ship on it at each stage; the buoy and plaque where she lay
  boat.js         the Boat class (the player's boat and the Redwing): sailing physics, collisions
  boat/           the rest of Boat: model.js (hull, mast, sails), fittings.js (helm, keel, lanterns,
                  crow's nest), rig.js (upgrades, rig layout, animation), livery.js (colours, cloth, flags,
                  which figurehead), mast-lantern.js (Lanternfall's paper lantern at the masthead),
                  made-of.js (what each colour on the ship is made of),
                  parts.js (shared textures and helpers, each hull's look), marks.js (sail
                  emblems, flag cloths), figureheads.js (the figureheads and each hull's mount),
                  his-ship.js (grandfather's ship: a hull style bigger and grander than any tier),
                  moored.js (your ship at a pier you walk: her fittings joined, and apart again as she sails)
  wake.js         the wake ribbons behind a boat
  explorer.js     the anime explorer character: rig, poses (helm / on foot), animation
  joined.js       many rigid parts drawn as one, each still moving by itself: the explorer's, a moored ship's
  explorer-ladder.js  the explorer on a ladder: hand over hand from rung to rung, and sliding down
  explorer-push.js    the explorer pushing a boulder: leaning in, both hands on it
  explorer-vine.js    the explorer on a vine: hanging by both hands, legs trailing the swing
  explorer-swim.js    the explorer swimming up a waterfall: the crawl, a leap, thrown back by a surge
  explorer-run.js     the explorer on a boulder run: the slide, the stumble, flat under the boulder; and sliding
                      ahead of an avalanche: seated, flat, the pop, the tumble, the mitten
  explorer-pick.js    the explorer picking a flower: down on one knee, and up with it held to the chest
  explorer-sit.js     the explorer on a town's bench: sitting down, looking about, getting up
  explorer-yeti.js    the explorer on the Yeti's plateau: kneeling at a knot, a snowball in the face, dazed
                      with stars, a heap of snow on the hat
  explorer-cloth.js   what hangs below the hips (skirt, coat tails, apron, parka hem) bending with the thighs,
                      and a scarf's tail curving in the wind
  outfits.js      geometry for the clothes: tops, bottoms, boots, and how far out they come (what everything worn over them lies on)
  outfit-cloth.js the surface the clothes make, and cloth, straps, cords and pendants that lie on it
  outfit-worn.js  what is worn over the clothes: neckwear, bags, pins, and what hangs from the shoulders
  outfit-kit.js   the helpers every wearable is built with, and the head's size and place
  made.js         colours that say what a thing is made of (brass, leather, hide), for people, creatures and what they carry
  outfit-head.js  the head: its shapes, the nose and ears, where the face goes
  outfit-face.js  the face texture: eyes, brows, mouth, cheeks
  outfit-hair.js  the hair styles, in locks from a scalp with a hairline
  outfit-hats.js  the hats, and pressing the hair to fit inside each
  ocean.js        toon water shader; the shallows, gusts and cloud shadows; the clear shallows of home waters; a rogue wave's dark wall; the map of the world's shores; the foam's drift, moved each frame
  sea-shadow.js   the shadows the boat, the cliffs and the towns throw on the sea, read from the sun's shadow maps (render/cel-shadows.js): when there are any, how far off they go, and the GLSL for the sea, the surf and the wake (pure)
  sea-foam.js     the sea's foam: how much by distance from a shore and by the wind, whitecaps on the crests, the drift and the frame that follow the wind; the rules and the same rules as GLSL (pure)
  sky.js          sky dome, sun/moon/stars, clouds, the northern lights, lighting
  weather.js      weather states, wind, rain, lightning, wind streaks
  waves.js        shared CPU/GPU wave function (the wave set itself is WAVE_DEFS in config.js), and a rogue wave's ridge
  dive-rules.js   under the keel: the gear's tiers, each kind of dive site and where it may lie, placing them with no dice, when you may dive and what coming up costs (pure)
  dive.js         under the keel, the game's side (game.dive): the dive sites of the home sea, charting one, the prompt by its buoy, over the side and back, the diving gear at the shipwright
  sea-dive.js     a dive site from the deck: the pale patch with something dark in it, by its kind, and the buoy
  dive-jobs.js    the board's jobs at a dive site (pure)
  dive-text.js    the words of diving: the gear, the prompts, under water, the board's jobs (docs/dive-text.md)
  explorer-dive.js the diver's gear by tier (helmet, hose, deep lamp) and the poses under water
  debug-render.js tidewake.debug.passes() and views(): what each part of a frame costs, and ten fixed views to hold a change to
  debug-foot.js   tidewake.debug.foot(): what a whole frame on foot costs in every walked town, by part
  measure.js      ?measure on the address: every setting timed on the device that opens it, and a table to copy; saves nothing
  debug-dive.js   tidewake.debug.dive(): the test tank, a made-up site or a real one, a spot on it, the gear and the dial; divesites(): the boat beside a site at sea, the gear owned
  sea-zones.js    where the sea changes with place: home waters, rough water round the far landmarks and along the edge, the bands that weight the weather; a table per sea (pure)
  far-rules.js    past the edge of the chart: the far sea's islands and cairn, who may cross, where an edge leads, provisions, the crossing's calendar, how a voyage ends, a voyage saved mid-crossing, names, its save record, the house (pure)
  far-text.js     the far sea's lines, as docs/far-sea-text.md has them: the edge's card, the shipwright, the crossing, provisions, the chart and naming, his last cairn, the harbour, Sable there and the house (pure)
  set-piece-text.js what each set piece is called and where it stands, for the chart's card (pure)
  far.js          past the edge of the chart, the game's side (game.far): which sea is live (its islands, shallows and waves), the edge's card, the crossing out and home, provisions bought and used, running out, a wreck out there, far islands seen, the far page inked as you sail, naming a far island
  far-calls.js    what is called out past the edge, as rules: Wren's calls for land and reefs by their bearing, and who of his crew speaks next (pure)
  far-crew.js     his crew past the edge (game.far.crew): Wren's calls as you sail, and the six's lines on the crossing, after a name and at the cairn
  far-crossing.js the crossing's scene: a minute in the haze while the days go by, the other sea made live, the run in
  far-harbour.js  where things are at the far sea's harbour, from its island: the three piers, the great gate, the Redwing's berth, the last island before it and Sable's race in (pure)
  far-port.js     the far sea's ports as you sail to them (game.far.port): the harbour and the two villages found and docked at, coming to there, their boards; the harbour's own: the house on the hill and its shares
  far-sable.js    Sable past the edge (game.far.sable): waiting off the last island, the race in, the Redwing at the third pier
  rogue.js        rough water's hazards as rules: when a rogue wave comes, where from and what it costs; where the Reach's ice growlers lie (pure)
  rough-water.js  those hazards in the game: the wave's clock, warning and strike, and the growlers you can run into
  eruption-rules.js  the mountain wakes, as rules: what is saved, when it opens, the three trips, volleys with a way out, what a hit costs; the refugees' quests (the chain, what is offered when, the town's look, where the crates float) (pure)
  eruption.js     the mountain behind Saltmarsh Harbor in the game: its omens, the call, the end of the run (the beach, the port moved) and the quest
  eruption-run.js  the run: three trips across the channel, Sable's shuttle, the fire, the great wave, sinking and the rescue
  eruption-fire.js  fireballs: the ring on the water, the streak, the splash, a fire on deck (pooled; no lights)
  eruption-folk.js  the townsfolk during the run: queueing on Saltmarsh's pier, walking out to the boat, safe on the beach at Saffron Reach
  eruption-folk-art.js  how the townsfolk look and move: little people in instanced, inked pieces that walk, wave and differ
  yeti.js         the Yeti in the game: the rumour on Frostharbor's board, the search circle, the wail at sea, the record when he's freed, telling the old salt (gold and the flag)
  yeti-text.js    the Yeti's words: the rumour, the wail, the plateau, the freeing, the hand-in (approved: docs/yeti-text.md) (pure)
  eruption-quests.js  the refugees' quests in the game: the card on New Saltmarsh's board, the crates afloat in the channel, handing in (gold, a chart, a paint, the bell) and the town grown by a look
  debug-eruption.js  tidewake.debug.eruption(), the test pilot debug.evacuate(), and debug.refugees() for the quests done
  eruption-text.js  its lines: the omens, the call, the run, the rescue, the beach, afterwards, and the refugees' quests (pure)
  toon.js         cel-shading gradient, rim-lit toon material, outline materials
  sea-noise.js    the small table the sea's noise is looked up in, and the hash it holds (pure)
  fx.js           the door to the renderer: which effects are on (?fx=, ?draw=), drawing a frame, settling a single picture
  render/pipeline.js the frame: the scene, what moved, ink, steady edges, the finish; when the picture starts afresh
  render/drawing.js what the frame asks of the things in it: sizes in pixels, ink's least width, what TAA must take as it is
  render/motion.js what has moved since the last frame, and by how much, drawn over the scene
  render/ink.js   ink on silhouettes and creases, found from depth
  render/taa.js   steady edges, and the full size from a smaller frame: this frame blended with the ones before (TAA)
  render/finish.js bloom, exposure, the tone curve and the mood's colours, SMAA
  render/look.js  the finished picture as numbers: the curve, what glows, and a mood for each hour and weather (pure)
  render/cel-shadows.js the sun's shadow maps in cascades, with a hard cel edge, finer round you on foot
  render/contact.js the dark line where things touch: corners, and the last half metre of the sun's shadows
  render/contact-rules.js its reach and its two tones, taken from the light there is (pure)
  render/lens-rules.js what the lens does to a finished frame, as numbers: how far things smear and when, when a low sun throws shafts, what goes soft (pure)
  render/motion-blur.js motion blur at the helm, on a slide and on a run; you and your ship stay sharp
  render/light-shafts.js shafts of light past what stands before a low sun (Ultra)
  render/soft-focus.js a soft background, in the creator and at a town's bench
  render/pace.js  how High keeps up when frames run slow: a smaller picture, a step at a time, and slowly back (pure)
  render/quad.js  a pass over the whole picture
  render/air-rules.js the air: how thick the haze is by distance and height, its colour towards the sun and away, the same in GLSL (pure)
  render/air.js   puts the air into three's fog chunk, and each frame's sky into the air
  render/sky-light.js light from the sky: the live sky in a small cube, the light in the shade taken from it, fixed cubes where there is no sky
  render/sea-mirror.js what the sea mirrors, in thin painted slices: the sky, and the ship, cliffs and towns
  render/sea-picture.js the small picture of them it paints from, as seen from under the water
  render/sky-rules.js its sums: a cube's nine numbers, how much of the sky and how bright (pure)
  render/surfaces.js what things are made of, as data: 32 surfaces and plain, and the limits that keep them drawn (pure)
  render/surface-paint.js paints their marks: seams, cracks, ripples (pure)
  render/surface-maps.js those marks as one texture array
  render/surface-geo.js tells a shape what it is made of (aSurf), and evens parts up before a merge
  render/toon-light.js the toon material's patch: marks, one hard highlight, a mirrored sky in three steps, rain
  render/tiers.js the four quality settings as data: effects, pixels, whether the pause menu offers them (pure; docs/rendering-plan.md)
  ui.js           the UI class: HUD, banners and toasts, title, pause and wreck screens
  ui/             the rest of UI: chart.js (minimap, sea chart), chart-seas.js (rough water on the chart),
                  far-chart.js (the chart's far page, drawn as you go, the naming card and the finished map's title block),
                  landmarks.js (the landmarks' pictures on the chart), island-card.js (an island's card on the chart: its set piece once you've landed),
                  port-pictures.js (the ports' features on the chart), port.js (port screen, journal),
                  paint-yard.js (the paint yard tab at port), stores.js (the Stores tab and the firework button at sea),
                  porch.js (the Grandma tab at Port Haven), crew.js (his old crew's cards, page and chart marks),
                  book.js (the pressed-flower book's page, Grandma's card as she presses, the chart's flowers)
                  + flower-pictures.js (the book's eleven drawings),
                  sightings.js (the journal's Sightings tab: the list and the full card),
                  honours.js (the journal's Honours tab: the head, the groups, the rows, the tab's dot),
                  dive.js (the diving gear's card at the shipwright, the dive sites' helmets on the chart),
                  story.js (Found! pop-up, story cards, quest tracker, races), icons.js, shared.js
  input.js        keyboard, mouse and touch controls
  gamepad.js      a gamepad (standard Gamepad API), read by input.js once a frame while one is connected
  audio.js        procedural WebAudio sound and music: the buses, the sea's beds, one-shots
  audio/          the rest of the sound: ashore.js (footsteps, jump and land, coin chime, chest fanfare,
                  island ambience), eruption.js (the mountain's boom, a fireball's whistle and splash, a
                  hit on the hull, the flank sliding, the bell), fireworks.js (a rocket's whoosh, a shell's
                  boom and crackle, a port's cheer), rival.js (the kraken, a race buoy's bell, Sable's distress
                  flare), yeti.js (the Yeti's wail, call, roar and laugh; a snowball's whoosh, splat and roll;
                  a rope whipping back), dive.js (under water: the world muffled, the bed of water, the helmet's
                  bubbles, the hose, an air bell, running low, the haul up), festival.js (a festival night: the crowd's cheer and
                  clapping, rings, cups, lanterns, a win), instruments.js (the score's instruments and reverb),
                  music.js (the score's player: bars written onto the audio clock)
  music/          the score as data: notation.js (notes, chords, keys, the text format tunes are written in),
                  themes.js (the tunes and the cues that play them), island-themes.js (the biomes' and
                  landmarks' themes, their cues ashore and at sea, and the sea's colour near an island),
                  score.js (the sequencer: what the next bar holds, changes of cue on the bar, and the
                  colours laid over a cue: rain, night, the northern lights) (all pure);
                  jukebox.js (the jukebox page, and the Yeti's, a dive's and a festival's sounds to try and measure)
  music-cues.js   the music's director: which cue the game wants and how much of it, where the boat is
                  among the islands, and the hold that stops it flipping at a zone's edge (pure)
  save.js         localStorage save/load and save-version migration
  config.js       tuning constants and upgrade catalogue
  util.js         math and noise helpers
  debug.js        console helpers for testing (tidewake.debug)
  debug-town.js   tidewake.debug.town(port?, at?, look?): dock, step ashore and stand at a place
  debug-pilot.js  the test pilot behind tidewake.debug.cross(): one crossing of a rough zone, and what it cost the hull
  debug-income.js the test captain behind tidewake.debug.income(): late-game gold an hour, by source, from the real quest boards
  gallery/        the look-dev gallery: main.js (the page: scene, cameras, lighting, window.gallery),
                  subjects.js (what it can show), presets.js (poses, lights, views), sheets.js (contact sheets),
                  ridge-view.js (the ridge walk's baked data as a thing to look at), town-kit.js (a port's kit side by side), east-places.js (the places an eastern town shows close by), ports.js (every port of both seas, for the subjects that show one), near-view.js (a style's near kit side by side),
                  aurora-view.js (the northern lights over the cold sea), site-view.js (a dive site from the deck), flower-view.js (the pressed-flower book's flowers), piece-view.js (the set pieces, alone or all in a row), surface-view.js (what things are made of, each on a ball and a block), cairn-view.js (his last cairn, alone and on its island), rival-view.js (the kraken, and Sable on foot in a land race),
                  avalanche-view.js (the avalanche in the ice gully or on Frostspire, held at one moment), dive-view.js (a dive: any kind of site, a place on it, the diver in each gear), cave-view.js (a cave as the game's camera shows it, walked to a spot), swim-view.js (a swim up a waterfall, held at one moment), yeti-view.js (the Yeti's plateau, played
                  by the game's own fight to one moment and held), street-view.js (a town on foot, place by place, with the near kit, the far sea's three too; its bench and the view from it), street-folk.js (the people in it, and one of them looked in the face)
tools/
  serve.py        static dev server, caching off
  check-runner.mjs  how check.mjs runs its groups: in processes of their own (the slowest in several parts), several at a time, skipping any whose inputs haven't changed since it passed
  checks/         the groups, a file each, and in lib/ what they share (the source as text, the game's own world, the test climber)
  check.mjs       runs the checks in Node: syntax, imports, text keys, element ids, the gallery, saves, the paint yard's catalogue, fireworks, how the boat rides the waves, ashore layouts, the grove and Archway climbs, the ridge walk's baked data
  bake-ridge.mjs  run by hand: fetches a real hiking route (OpenStreetMap) and the heights round it (Terrain Tiles)
                  and writes src/ashore/ridge-data.js; its downloads stay in tools/ridge-raw/ (not committed)
.claude/
  launch.json     the dev server for the browser preview
  skills/         recipes for Claude Code: browser-test (tidewake.debug), gallery, jukebox,
                  land (commit, PR, merge, clean up) and next (what to build next)
docs/
  STATUS.md       what has shipped, what's next, known issues
  feature-plan.md designs for phases not built yet; shipped-plans.md keeps the designs of built ones
```

## Credits

- One island's path and the ground round it (`src/ashore/ridge-data.js`) are real: the path is
  © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the ODbL, and
  the heights are from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, on
  AWS Open Data), whose sources there are SRTM, courtesy of the U.S. Geological Survey, and
  EU-DEM, produced using Copernicus data and information funded by the European Union.
