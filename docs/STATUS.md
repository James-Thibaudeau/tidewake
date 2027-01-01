# Tidewake status

What has shipped, what's next, and known issues. **Read this before starting
work, and update it in the same pull request as the change.**

- Designs for work that hasn't started: [feature-plan.md](feature-plan.md)
- Original designs of what has shipped (reference only): [shipped-plans.md](shipped-plans.md)

Updated 2026-12-30.

Sections: [Done](#done) (phases 0 to 21 and everything else built) ·
[Next up](#next-up) (the rest of Phases 22 to 25) ·
[Known issues](#known-issues).

## Done

- [x] **Phase 0, foundations:** save v2 migration, game events, scene
  switching, sea/land input schemes with a touch joystick, articulated
  explorer rig ([#5](https://github.com/James-Thibaudeau/tidewake/pull/5)).
- [x] **Phase 1, character customization:** creator on new voyages, port
  Tailor tab, 37 outfit styles ([#5](https://github.com/James-Thibaudeau/tidewake/pull/5)).
  - Extra: six face shapes, with oval the default
    ([#6](https://github.com/James-Thibaudeau/tidewake/pull/6)).
- [x] **Phase 2a, quest boards:** chart, deliver and salvage quests, HUD
  tracker, map markers, journal (`J`)
  ([#7](https://github.com/James-Thibaudeau/tidewake/pull/7)).
- [x] **Phase 2b, main story:** grandfather's wreck near Port Haven,
  prologue and epilogue cards, Journals I–VII at beach camps, the letters,
  Grandpa's scarf and helmet ([#8](https://github.com/James-Thibaudeau/tidewake/pull/8)).
  - Extra: "Found!" pop-up for story finds
    ([#9](https://github.com/James-Thibaudeau/tidewake/pull/9)).
- [x] **Phase 3, going ashore (core):** grandfather's anchor quest (Oak
  hull), temperate island levels with a difficulty curve by distance from
  Port Haven, coins, caches, a cosmetic chest per island, lantern
  checkpoints, a carried lantern at night
  ([#11](https://github.com/James-Thibaudeau/tidewake/pull/11)).
- [x] Fix: the seam through the "d" in the title logo
  ([#10](https://github.com/James-Thibaudeau/tidewake/pull/10)).
- [x] **Visual upgrade:** three.js r187; post-processing (ink edges, bloom,
  colour grade, SMAA); cascaded cel shadows; a rim light on toon materials.
  On High quality only, still no build step
  ([#17](https://github.com/James-Thibaudeau/tidewake/pull/17)).
  - Fix: black flashing blocks on the title and while turning the camera.
    The sky shader made stray NaN pixels (`pow` of a value rounded just
    below zero), which bloom blurred into large black areas. The sky is
    fixed, and a guard pass now scrubs NaN/Inf before bloom.
  - Shadows on the sea (`src/sea-shadow.js`): the boat, the cliffs, the
    piers, the sea stacks and the ice throw one hard-edged band of darker
    water that bends over the waves. It reads the shadow maps already drawn
    for the land, so there is nothing new to draw. A cloud's shadow and a
    cliff's don't add up; the surf, the pale ring round a shore and the wake
    are shaded with the water under them; the light on the clear shallows'
    bed fades in it. Gone by dusk, at night and under an overcast sky.
    - The shadow maps now look 1,000 m towards the sun for what throws a
      shadow, not 300 m: with a low sun the water (and the land) in a tall
      mountain's lee was lit. It costs up to 9 draw calls.
    - Cost on High at 3000×2000 on the development Mac, against the same
      views before: 0.2 to 0.8 ms on a frame of 15 to 17 ms. Low is as it
      was: no shadow maps, and none of this is compiled.
    - Measured: with the picture's camera held and the shadow maps' moved
      and turned as if sailing, at most one pixel in 1.5 million changed
      by enough to see.
      Gallery sheet `sea-shadows`; check `seashadow`. Nobody has played it
      by hand, or on a phone
      ([#201](https://github.com/James-Thibaudeau/tidewake/pull/201)).
- [x] **The wreck as the first walkable level** (left over from Phase 3): a
  short, safe walk from the beach up the bow rocks, down the deck and over
  the caved-in planks to grandfather's cabin. It needs no anchor (you climb
  aboard from the boat), and Journal I, the spyglass and the epilogue chest
  are found in the cabin. Hand-built in `src/ashore/wreck.js`
  ([#18](https://github.com/James-Thibaudeau/tidewake/pull/18)).
  - Fix: the compass follows the camera on foot, and moat water lies still.
  - Fix: a story find ashore (the spyglass) no longer pulls the explorer
    back to the helm.
  - Extra: the wreck at sea is the same ship you walk on, larger and far
    more detailed (two broken masts with a tattered sail, rigging, paintwork,
    portholes, gulls, a stern lantern), and she's broken in two on a dark
    reef: the bow is jammed on the rocks, and the stern with the cabin has
    torn away and rolled over. Ashore, torn planking hangs across the break
    to the stern ([#19](https://github.com/James-Thibaudeau/tidewake/pull/19)).
- [x] **Phase 8, the rival captain:** Captain Sable and their ship, the
  Redwing, which is rigged to match your upgrades.
  Six encounters (a sprint, a buoy race, a foot race to a summit, a fog run
  by compass, a relic scramble, a tow after a storm), the letter, the flare
  and the kraken rescue, then Sable as a friend with rematches from the
  Quest Board. Rewards: Sable's tricorn, crimson sails, the title *Lifeline*.
  How it's built, and the decisions taken, are in
  [rival-captain.md](rival-captain.md)
  ([#28](https://github.com/James-Thibaudeau/tidewake/pull/28)).
  - It shipped before Phase 7 and scheduled its own encounters (harbor talk
    on the Quest Board, a search circle, the Redwing appears when you get
    close). Since Phase 7 the living sea's director decides the moment:
    it calls `rival.spawn()`, and clears the water first.
  - Sable has a tab of their own in the journal (`J`), shown once you've
    met: the race record, what you've learned, and everything Sable has
    said to you, newest first, with the story card scenes. It used to be a
    card in the middle of the Quests tab. The talk is saved in
    `state.rival.log`; older saves are given what was said in the
    encounters already behind them (all but the win or lose line).
  - Fix: bringing the letter to Sable did nothing until a new in-game day
    had started since you towed them into port, and nothing said to wait.
    Docking where Sable is refitting now hands it over straight away.
- [x] **Character revamp** (not in the original plan): the explorer has
  roughly real proportions, about four and a half heads tall, with a smaller
  head on a neck, a tapered torso, longer legs and ankle joints. On foot the
  legs are solved from where the feet go (a stride that matches ground
  speed, heel strike and toe-off), the hips bob and sway, the shoulders turn
  against them, jumps have rise, apex and fall poses, and landings sink on a
  spring. At the helm the feet stay flat on the deck and the knees give.
  Every outfit is refitted through one body-shape field in `outfits.js`
  ([#30](https://github.com/James-Thibaudeau/tidewake/pull/30)).
  - Not yet done: a pass over Sable's foot races with the new stride.
  - The poncho now reads narrow (more of a serape); widen it if it bothers.
  - Fix: wardrobe fit on the new body. Straps, pocket flaps, lapels and the
    sailor collar are bands that wrap the clothes instead of flat boxes; the
    satchel hangs behind the hip, clear of the arm; the coat covers a skirt
    and the arms hang wider beside it; sailor stripes are clean bands. The
    vest and coat have their own shoulders (they used to stop at the chest,
    leaving the shirt's), and straps lie over the sailor collar, pocket
    flaps and lapels instead of passing through them
    ([#32](https://github.com/James-Thibaudeau/tidewake/pull/32)).
  - Second pass, on the head, the hair, the face and clipping: heads are
    egg-shaped with a jaw, a chin and a small nose instead of a wide ball;
    the six hair styles are cut from a scalp with a hairline, in thick
    locks; the face is redrawn, with no shadow band across the mouth. Hair
    is pressed inside whatever hat is worn, so none comes through. Scarves,
    collars, pendants and straps lie on the clothes that are worn, thin
    details have no ink of their own, and skirts, coat tails, aprons and the
    parka's hem bend with the thighs (`explorer-cloth.js`), which closes the
    thighs coming through at a run. Everybody drawn as an explorer has it:
    you, Sable, Grandma, the old crew. The same draw calls a figure, 18%
    more triangles. New sheets: `hair`, `hats-round`, `hats-back`, `heads`,
    `faces`, `collars`, `hems`, `straps`. Looked at in the gallery, the
    creator, on a ladder and on a vine; nobody has played it by hand
    ([#198](https://github.com/James-Thibaudeau/tidewake/pull/198)).
  - Third pass, on clipping and ragged edges in everything worn. The clothes
    are one surface now (`outfit-cloth.js`): garments, straps, cords and
    pendants are all laid on it, and one function says where its outside is
    (`wornRadius` in `outfits.js`), lapels and thick edges included.
    - Pendants hang from their cord just clear of the chest, whatever is
      worn, and stand off a bag's strap instead of sinking in it or tipping
      up over it.
    - The watchman's cloak and Grandma's shawl hang from the shoulders over
      all the clothes, with folds, a lining and a part over each arm that
      goes with the arm.
    - A neckerchief is tied at the neck, over an apron's bib, with the
      collar tucked away under it. Collars and ruffs sit on the shoulders
      (the poncho's, the jumper's and the parka's were buried in them). No
      buckle or knot comes through an apron or a sash.
    - The ink line can be thin on small things (`thin`, `aInk`), so beads,
      buttons, ribs and buckles aren't drowned by it. Cap peaks are closed
      shapes, and a bandana's dots lie flat.
    - A captain is 23,400 triangles on average, from 18,900, and takes 17 ms
      to dress on the development Mac, from 10 (only when the clothes change).
    - New sheets `pendants` and `cloaks`, new views `throat` and `pendant`.
      Looked at in the gallery on every top, three outfits in every pose, and in the game
      at the helm, in Port Haven, on a ladder and on a vine; nobody has
      played it by hand
      ([#256](https://github.com/James-Thibaudeau/tidewake/pull/256)).
    - Fix: the line across the middle of Grandpa's scarf. Its tail was two
      stiff pieces, the second turning on the end of the first; the crimson
      scarf's and the harbor scarf's were too. Each is one length of cloth
      now, curving along the whole of it (`TailCloth` in
      `explorer-cloth.js`), its stripes in the cloth instead of laid on it.
      New sheet `tails`. Looked at in the gallery, and in the game at the
      helm, on a ladder and on a vine
      ([#257](https://github.com/James-Thibaudeau/tidewake/pull/257)).
- [x] **Look-dev gallery** (tooling, not a game feature): `gallery.html`
  shows one piece of the art at a time (an outfit, a ship tier, a prop, a
  landmark, a level or one of its pieces) from fixed cameras under fixed
  light, and draws contact sheets such as every top with every bag from
  behind. Driven from the URL or from `window.gallery`. No game file changed.
  How to use it is in `CLAUDE.md`; the design is in
  [shipped-plans.md](shipped-plans.md)
  ([#40](https://github.com/James-Thibaudeau/tidewake/pull/40)).
  - Not yet done: live sliders, and before/after in one image (see
    [feature-plan.md](feature-plan.md)).
  - Two more subjects, for the rival's set pieces (`gallery/rival-view.js`;
    no game file changed): `show=kraken` runs the game's own `Kraken` round
    a held Redwing up to one moment and holds it there
    (`moment=warn|risen|slam|lie|sink|group`, `at=coil|eyes|arm`), and
    `show=pacer` runs the game's own `LandRace` on a generated island and
    holds Sable there
    (`moment=wait|ready|run|crouch|hop|search|top`,
    `side=front|quarter|side|back|wide`, with `view=spot`). Sheets `kraken`
    (15 cells) and `pacer` (28). Both sheets looked at, every cell.
    - Seen in the `pacer` sheet, not changed: in the relic scramble Sable
      stops on the relic itself, so they search standing in its light with
      the idol at their feet.
    - The held Sable is drawn by their own rig, not by `LandRace.update`, so
      anything the race adds each frame (a lantern at night, say) needs
      adding to `pacerView`'s `update` to show there.
- [x] **Phase 5, polish:** sound on foot, the sea's larger features and a
  retuned wave set, bigger touch targets, and a performance pass
  ([#47](https://github.com/James-Thibaudeau/tidewake/pull/47)).
  The design, and what was built instead where they differ, is in
  [shipped-plans.md](shipped-plans.md). Earlier pieces: the quest board and
  Tailor hints ([#25](https://github.com/James-Thibaudeau/tidewake/pull/25)),
  the first-landing hint and the on-foot controls in the README
  ([#11](https://github.com/James-Thibaudeau/tidewake/pull/11)), and the
  first water pass ([#38](https://github.com/James-Thibaudeau/tidewake/pull/38)).
  - **Sound on foot** (`src/audio/ashore.js`, mixed into `SoundSystem`; all
    made from oscillators and noise, like the rest):
    - A footfall each time a foot comes down, by what you're standing on:
      sand, grass, stone, wood or leaf (the surface tags on colliders and
      `groundTag`). Louder at a run.
    - A jump, and a landing that grows with the fall. They replace the sail
      and bow-slam sounds that stood in for them.
    - Coins chime, and the note climbs the scale while you keep collecting
      (it starts again after 1.6 s without one). A chest has its own
      fanfare.
    - Each island has its own air: songbirds by day and crickets at night
      on temperate islands; far-off gulls and wind whistling in the rocks on
      rocky ones (and aboard the wreck). Birds and crickets go quiet in
      rain. A new biome adds a line to `AMBIENCE`. The sea's own sound
      drops back while you're ashore.
    - The score on foot is the same wandering line as at sea, a fourth
      lower on a soft mallet, a little quicker, with a bass note under
      every few.
    - Checked through the real game loop (which sound plays when, on every
      surface) and by rendering each sound offline and measuring it against
      the existing ones.
  - **The sea** (`src/ocean.js`, `src/waves.js`, `WAVE_DEFS`):
    - The wave set is retuned: seven waves instead of five, the three
      biggest close in size and within 36° of each other (all seven within
      52°), no wavelength a simple multiple of another. Crests run long and weave instead of crossing into a grid.
      The storm swell is unchanged.
    - This changes how the boat rides. Measured by `node tools/check.mjs
      ride` (new: the boat's own pitch and bow-slam sums, eight headings at
      9 m/s): heave and crest heights are the same as before; pitch and roll
      now depend on your heading (in clear weather 0.7° running along the
      crests to 1.7° head-on; it was 1.4° on every heading); in a storm the
      bow slams 7.7 times a minute on average, where it was 9.7 (the worst
      heading is as bad as before, about 12). The check fails if a later
      wave change moves these far.
    - Three things larger than a wave, all colouring only: **shallows**
      (paler water over the wide shelf round every island, turquoise close
      in, and a pale patch over every reef, from a map of the world's
      shores built at load; ashore, a ring round the island you're on);
      **gusts** (darker, ruffled bands running downwind, stronger in a
      fresh breeze); **cloud shadows** (the sky's own cloud pattern, thrown
      where the sun would put it; they fade under an overcast sky, at night
      and as the sun gets low).
    - `?sea=0` in the URL turns the three off, `?sea=gusts,shade` picks
      some (`shallows`, `gusts`, `shade`), like `?fx=`.
    - Cost: the colouring pass now gets a wave's height and slope from one
      evaluation instead of four, which pays for the two extra waves and
      the new features; cloud shadows are worked out at the grid's corners.
      The sea's shader costs the same as on `main` within the noise of the
      measurement, on High and on Low.
    - Gallery: `weather=` swaps a light's weather; views `horizon`, `aloft`
      and `high`; sheets `sea`, `sea-lights` and `sea-features`.
    - Shore foam and the kraken read the same wave function and sit on the
      new water (looked at: an island's shore, and the start of the rescue).
  - **Phones:** the stick, Jump, the spyglass button and the HUD's icon
    buttons are bigger; the stick and Jump also take a press that lands a
    little outside them; every button, tab and chip in the menus is at least
    44 px tall on touch. Looked at on a 375×812 screen. The stick's dead zone
    and run threshold are `TOUCH` in `config.js`. On Low, generated islands
    also drop half their sea stacks and the ink line on flowers and bushes
    (Low already halved the trees and left out grass tufts and pebbles).
  - **Performance** (`tidewake.debug.profile()` counts a frame: draw calls,
    triangles, lights and what is in view by kind, ink outlines apart;
    `debug.bench()` times frames):
    - Leaving an island already frees what it made: geometry, texture and
      shader counts come back to the same number after every visit (three
      visits each to a temperate island, a rocky one, the grove, Archway
      Isle and the wreck).
    - The sea is drawn after everything else that is solid, so its shader,
      the dearest thing on screen, no longer runs for water hidden under an
      island or behind the hull.
    - Lantern posts share two lights (Low) or three (High) instead of
      having one each: the nearest posts get them. A light costs every
      pixel of the island whether it reaches it or not, and a different
      number of lights has every shader built again. The lantern you carry
      keeps its light in the scene by day (dark), for the same reason: it
      used to be added at dusk.
    - Ashore on Low, at 1024×768 on the development Mac, ms a frame before
      → after: a temperate island 0.71 → 0.50 by day and 0.82 → 0.49 at
      night; a rocky one 0.75 → 0.36 and 0.74 → 0.40; the Elder Grove 0.60
      → 0.46 and 0.94 → 0.38. On High, where the effects are most of the
      frame, it is about the same (2.6–3.0 ms before, 2.4–3.1 after).
    - Platforms were already one mesh and one outline per level. Ink
      outlines are about a quarter of the triangles ashore on Low; the
      explorer's and the platforms' stay.
- [x] **Phase 7, a living sea** (design in
  [shipped-plans.md](shipped-plans.md);
  [#46](https://github.com/James-Thibaudeau/tidewake/pull/46)): every three
  to six minutes of sailing something turns up off the bow quarter, in open
  water, one at a time.
  - The director (`src/sea-events.js`) rolls from the rules in
    `src/sightings.js` (pure, so `node tools/check.mjs sea` runs them): by
    latitude, time of day, weather and story. A kind that could have been
    picked and wasn't gains weight, and the ghost ship is certain after eight
    misses. No rolls while Sable has your attention, in port, ashore, or with
    the boat stopped. The director has its own random stream.
  - A line of text says which side to look ("A spout of mist, ahead to the
    left!"). It counts as **seen** within 80 m, or held in the spyglass for
    2 s; the spyglass reaches 340 m at tier 1 and 850 m at tier 5.
  - The eight kinds:
    - **Whale** (temperate and cold, not in storms; `src/sea-life.js`),
      about 30 m, four lengths of the starting boat: blows every 8 s,
      breaches, and goes down flukes-up. Keep within 95 m at under 8 kn and
      it stays up (to about 3 minutes). She is solid wherever her body is at
      the height of the hull: at the surface you are kept about 5.5 m from
      her spine amidships (less towards the tail), deep down you sail over
      her. Run into her at speed and it costs half what a rock would, and
      she dives; a breach that catches the boat costs 9 hull, once.
    - **Dolphins** (tropical and temperate, clear or breezy): 4-8 leaping.
      Come within 75 m at over 12 kn and they ride your bow wave: 8% more
      drive from the sail while they stay (up to 45 s).
    - **Sea turtles** (tropical, by day, not in rain or storms): a slow
      line of 5-7. Come among them at under 6 kn and after 3 s one swims
      along beside you for half a minute. Bump one (2.3 m), or come within
      24 m at over 8 kn, and they all dive.
    - **A message in a bottle** (anywhere, uncommon, not in storms): a
      glint 90-170 m off. Stop and haul it up. The first holds a letter
      for the harbormaster at the third-nearest port (80 gold, never
      stale); after that, turn about, a scrap of chart that puts the
      nearest uncharted island on yours, and one of seven notes.
    - **The glowing bloom** (tropical, and half as often temperate, at
      night): a patch about 350 m across where the sea shines blue, drawn
      by the ocean shader (`uBloom`), and your wake shines while you are
      in it. Nothing to do but look.
    - **An iceberg** (cold water; `src/sea-wonders.js`), built from flat-
      faced blades of ice: a great spire 21 m tall, a second spire, a
      shoulder and a low shelf, white on top and blue in the shade. A slab
      breaks off
      with a crack and leaves five pieces of loose ice for about 100 s,
      then the berg rolls over and sinks. The berg and the ice are solid:
      a hard knock costs hull as a rock does.
    - **A waterspout** (storms only, and the likeliest thing in one; a
      storm that blows up looks for its waterspout within 40 s): a column
      that wanders across your bow for 60-85 s. Within 7.5 m it takes 13
      hull (less with a better keel) and throws the boat clear.
    - **The ghost ship** (night only, three times likelier in fog, not
      before Journal I; `src/ghost-ship.js`, her model in
      `src/ghost-model.js`): see-through, green lanterns
      that carry through fog, no wake. She is a three-master with a poop,
      quarterdeck and forecastle, wales, gun ports, lit stern windows, a
      figurehead, an anchor at the cathead, the wheel, a boat and a capstan
      on deck, shrouds with ratlines, torn and holed sails, staysails, a
      spanker, pennants and a ragged ensign; her cloth stirs while she holds
      still. She fades within 38 m and at first
      light. Stay within 340 m and she leads you 650-950 m to a strongbox
      under a beam (110-190 gold; it waits 4 minutes).
  - **Sightings**, a new tab in the journal (`J`): a card for each kind
    (and the crabs under the arch) with a drawing, how often you've seen
    it, and when and where first; a dark shape and a hint until then. Five
    whales earn the whale-tail pendant (neck), three ghost ships the
    lantern hat.
  - **Report quests** for every kind (`src/reports.js`): the first sighting
    starts one at the nearest port. Cartographer: whale 90 gold, turtles
    70. Merchant: dolphins 60. Naturalist: the bloom 80. Harbormaster:
    iceberg 100, waterspout 110. Old salt: the ghost ship 150. News goes
    stale after 3 days (2 for a waterspout); the report is dropped and the
    next sighting starts a new one. Each kind is reported once.
  - **Sighting wanted** on the quest boards (`quests.js`, type
    `sighting`), on about four boards in ten: a whale, dolphins, turtles,
    an iceberg, the glowing sea or the ghost ship, in waters where it can
    turn up, with a 520 m search circle on the chart. Inside the circle
    that kind is the only thing that turns up (no turtles, spouts or
    bottles to wait out), the first look comes 10-25 s after sailing in
    and the director looks four times as often (`SEARCH` in config.js);
    it still needs its hour and weather, which the offer says. The same
    goes for the old crew's sightings (Wren's dolphins, Bram's iceberg). See
    it there, then any port pays (70 gold and up, by distance).
  - **The ghost ship's captain** (`src/ghost-chain.js`), a short side
    chain. After the third sighting she turns up three times as often,
    and instead of a strongbox she makes for an island you can go ashore
    on, 500-1700 m off, and fades off its shore. Follow her there and the
    island goes on your chart with a story step; her captain's log waits
    at the top (the level's vault), with 180 gold of unclaimed pay, and
    reads as four story cards: why she can't make port. It can be read
    again from her Sightings card.
  - **Ambient life** (`src/sea-ambient.js`), always on and not events:
    three gulls that come out to wheel over the boat within 380 m of an
    island by day, seabirds circling reefs, and fish jumping in calm
    water.
  - **Sable comes through the director.** `rival.js` no longer schedules
    itself: the director calls `rival.spawn()` when nothing of Sable's is
    live. A meeting at sea waits for the water to be clear, and whatever
    is out there is sent on its way first, so the Redwing never arrives on
    top of a whale. Where and when Sable appears is unchanged.
  - Saved: `state.sightings` (`seen`, `miss` for the pity counts, `chain`
    for the ghost ship's). A live event is not saved.
  - Tools: `tidewake.debug.sea(kind)` brings one on; the gallery has a
    `sealife` subject and sheet (nine kinds; not the bloom, which only the
    game's ocean can draw).
  - Checked in the preview through the real game: each kind's whole act
    and its way of leaving; the bow-wave ride; the turtle that comes
    along, the bump and the too-fast dive; three bottles (letter, chart,
    note); the bloom and the wake in it; ramming loose ice (27 hull at
    11 kn) and leaning on the berg (none); the waterspout's damage; the
    ghost ship followed to her strongbox, and with the chain begun to an
    island, then ashore to the log and its cards; a bounty taken, seen
    and paid; reports paid at port; the five-whale reward; stale news;
    the spyglass by tier; save and continue; gulls arriving, roosting at
    night and circling a reef; fish jumping; Sable held back until a
    whale had gone. Unattended sailing, 53 minutes over the south, the
    north and a forced storm: the right kinds in each, none overlapping,
    none over land. The Sightings tab at desktop and phone sizes; the
    hats and tops-front sheets for the two new pieces; the sealife sheet.
  - Not yet done: the new writing (`SIGHTINGS`, `REPORTS`, `BOUNTY`,
    `BOTTLES` and `GHOST_LOG` in `story-text.js`) is a first draft.
  - Known: the dolphins and the turtles don't collide with the boat (a
    turtle you touch dives instead). The whale's flukes aren't solid, only
    her body and tail stock.
    Reports go to the nearest port even if you haven't charted it, as the
    crabs' does. The fish's outline is heavy for its size. A bounty's
    kind can only be seen in its hour and weather, so a "glowing sea"
    bounty means waiting for night.
  - Left for later: the plan's link between events and Phase 9's sea
    zones (waterspouts likelier in rough water, turtles and the bloom in
    the home shallows), which waits for Phase 9.
- [x] **Phase 6, anchor refits:** refit grandfather's anchor tier by tier
  to unlock each biome. Shipped alongside the Phase 4 biomes: 4.3 built the
  system, and 4.4, 4.6, 4.8 and 4.10 each added a tier (see 4.3 under Phase 4).
- [x] **Platforming feel, item 4: forgiveness at ledges**
  ([#92](https://github.com/James-Thibaudeau/tidewake/pull/92); see
  *Platforming feel: forgiveness at ledges and smaller things* in
  [shipped-plans.md](shipped-plans.md)):
  - Step up in the air (`ashore/controller.js`): near the top of a jump or
    falling, steering into a wall whose top is just above the feet, the
    explorer steps up onto it instead of sliding down its face. The step
    is `ASHORE.airStep`, 0.15 m; with the round of the feet a held jump
    now gets onto a lip 0.31 m above its height (0.18 m before).
  - Corner correction: a head that clips the edge of a ceiling or of a
    ledge's underside while rising is moved up to `ASHORE.corner`
    (0.12 m) aside and rises on; under a flat ceiling the jump still ends.
  - `check.mjs climb` tests both on made-up ledges and ceilings. The test
    climbers: fewer hops need a second try (generated islands 3 → 2, the
    Elder Grove 1 → 0, Archway Isle 3 → 2, Frostspire 1 → 0, Cinderhorn
    2 → 2), and steps aside on generated islands 3 → 2. The hops left are
    real misses. No layout or required jump changed.
- [x] **Platforming feel, item 7: touch timers, keyboard running, a
  gamepad** ([#92](https://github.com/James-Thibaudeau/tidewake/pull/92);
  see *Platforming feel: forgiveness at ledges and smaller
  things* in [shipped-plans.md](shipped-plans.md)):
  - On a touch screen coyote time is 0.13 s and the jump buffer 0.15 s
    (`ASHORE.touch`); a keyboard or a pad keeps 0.1 s and 0.12 s.
  - A tap of Shift runs until you stand still (0.4 s) or tap it again;
    holding it runs while held, as before (`KEYBOARD` in `config.js`).
    Shift pressed with another key, or with Cmd, Ctrl or Alt, is not a
    tap. The controls on the pause screen and in the README say so.
  - A gamepad (`src/gamepad.js`, standard mapping): left stick to walk or
    steer, right stick to look, A to jump, X to act, a trigger to run,
    the D-pad for the sail, RB and LB for fireworks, Start, Back and Y for
    pause, chart and journal. Only read while one is connected. The pause
    screen lists its buttons then. Numbers in `PAD`.
  - Tested in the browser with a simulated pad and keyboard events, not a
    real pad or a phone.
  - Not done: menus and the title screen can't be worked with a pad yet
    (the mouse or a touch is still needed to start a voyage and to use a
    port).
- [x] **Platforming feel, items 1–3**
  ([#63](https://github.com/James-Thibaudeau/tidewake/pull/63); see
  *Platforming feel* in [shipped-plans.md](shipped-plans.md)):
  - A shadow straight down under the explorer
    (`src/ashore/ground-shadow.js`): a soft dark spot on whatever is right
    below, smaller and fainter the higher up, gone over the sea. It shows
    at every quality and with `?fx=0`. It looks down from the middle and
    the edge of the body and lies on the highest thing it finds, so it
    stays on a ledge you are standing on (or about to land on) by its
    rim.
  - A new jump arc (`gravityScale` in `ashore/controller.js`; numbers in
    `ASHORE`): falling pulls 1.6× gravity, the top of a held jump 0.6×
    (while up or down speed is under 1.5 m/s), and letting go early
    pulls 2× while still rising, instead of the old one-off cut to 0.45
    of the speed. A held jump: 1.52 m up, 0.65 s in the air (before:
    about the same height, 0.64 s, falling as slowly as it rose). A tap
    goes 0.7–1.2 m up, higher than before (0.3–1.0 m).
  - Drawn between physics steps: the explorer and the camera follow
    `ctl.drawn()`, so a 90 or 144 Hz screen doesn't stutter.
  - Generated islands keep their layouts: `LIMITS.optional` in
    `modules.js` keeps the old jump's numbers, and `check.mjs climb` now
    checks that the limits stay inside what the jump really does. The
    test climbers: a few more hops need a second try (generated islands
    1 → 2, the Elder Grove 0 → 1, Archway Isle 3 → 3). The grove's
    climber now gets a second try, like Archway's: on one hop the new arc
    lands it 6 cm further along a small peg, and from there its simple
    pilot walks off the side.
- [x] **Platforming feel, items 5 and 6**
  ([#88](https://github.com/James-Thibaudeau/tidewake/pull/88); see
  *Platforming feel* in [shipped-plans.md](shipped-plans.md)):
  - A steadier camera in jumps (`ashore/camera.js`): in the air it keeps
    the height of the ground you jumped from, so a hop no longer bobs the
    view. It rises once you land somewhere higher, follows you down once
    you drop below where you left, and follows a vent's throw once you are
    2.4 m up (`ASHORE.feel.camHold`). On the ground, on an ice slide,
    round a tree (the tower camera) and under a ledge it works as before.
    A fall is followed more closely than before (the old rate in the air
    was 3.5, now 8).
  - Dust (`ashore/feel.js`): a small puff where you take off, a ring of it
    where you land (over 3 m/s, more the harder), and a little kicked up
    the way you were going when you turn hard at a run (not on ice or in
    water). The puffs are paler than the ground they come off. It costs
    one draw call. The gallery shows it: `show=outfit&dust=land&surface=snow`,
    and the `dust` sheet (every surface, three moments).
  - A landing squash on every landing: at least `ASHORE.feel.squash` (0.18),
    more for harder falls. The explorer's own animation already crouched
    into any landing over 1.5 m/s, so plain hops change little; small
    step-downs now crouch too.
  - On a touch screen, a landing over 17 m/s (a drop of about 3 m)
    buzzes the phone for 18–40 ms. Where `navigator.vibrate` isn't
    supported (desktops, iOS Safari) it does nothing.
  - Checked in the browser: a hop on the beach keeps the camera's height
    exactly level, a hop up the lookout tree raises it after the landing
    (tower view kept), and a 6 m drop is followed down and buzzes (31 ms).
- [x] **Bigger salvage adrift:** the barrels and crates you sail over for
  gold are 1.8× the size of the ones ashore and ride a little higher, so
  they can be seen from the helm (about twice as wide on screen at 140 m).
  The boat hauls one in from 6.5 m (was 5.5 m) to match. Numbers in
  `FLOTSAM` in `config.js`
  ([#73](https://github.com/James-Thibaudeau/tidewake/pull/73)).
- [x] **Favicon:** a little sloop under a gold sun, in the game's flat
  colours with ink outlines (`favicon.svg`), on the game, the gallery and
  the jukebox; `apple-touch-icon.png` is the same drawing at 180 px for a
  phone's home screen.
- [x] **Project skills for Claude Code** (`.claude/skills/`): `land`
  (commit, PR, merge, clean up), `next` (what to build next, from the
  plan's headings), and `browser-test`, `gallery` and `jukebox`, which
  hold the recipes that were in CLAUDE.md. CLAUDE.md keeps one line on each,
  so it is about a third shorter in every session.
- [x] **Closed ink outlines and a new chest:** outlines no longer split
  open at hard edges (the tops of boxes, corners of rocks, roofs). Every
  outline pushes each corner out one way, the average of the faces that
  meet there, instead of each face its own way (`outlineGeometry` in
  `toon.js`). Nothing has to set this up: an outline mesh swaps in a copy
  of its shape that carries the directions on its first draw (that one
  frame uses the old outline) and works them out again if its vertices
  move; `inkOutlines(root)` does it at once, for the gallery's one-frame
  pictures. The copy reads the shape's arrays through attributes of its own,
  so disposing it (as leaving an island does) never pulls the buffers from
  under a shared prop. About 16 ms per 100,000 vertices, once per shape.
  Lengthening each direction so faces moved out the full width was tried
  and dropped: rocks, pebbles and bushes came out far too heavy. The chest
  (`chest()` in `props.js`, used at sea, ashore, at the wreck and in the
  creator) is rebuilt: a dark plinth, gold bands over body and lid, a rim
  at the seam, corner caps, ring handles, plank lines and a lock with a
  keyhole. It was first modelled in Forma and translated to three.js parts;
  it is about 10% bigger than the old one.
- [x] **A new rowboat:** the boat every ashore level draws up on its beach
  is rebuilt (`ashore/rowboat-art.js`, out of `pieces.js`). The old one was
  an open half-pipe you could see through, with rails floating beside it and
  oar blades on edge. The new one was designed in Forma and rebuilt from the
  same numbers: a lofted hull with a wall you can see into, painted in bands
  (red bottom, a cream boot stripe, blue sides, a cream sheer strake), ribs,
  floorboards, three thwarts, a breasthook, a stem post, a transom, rails
  along the gunwale, oarlocks, two oars with flat painted blades and a coil
  of rope. It now lies bow up the beach and transom to the sea (local +x, as
  before), heeled onto its bilge, with its painter run up the sand to a
  stake about 3 m from its middle. Same footprint and collider; about 7,000
  triangles. The gallery shows it on its own: `show=rowboat`.
- [x] Fix: boats that filled with water. The fishing boats moored at the
  ports and at Saffron Reach's jetty bobbed at the water's height under their
  middle and never tilted, so the swell along a 7-10 m hull came aboard (a
  third of a metre in clear weather, metres in a storm). They now lie along
  the waves from bow to stern and side to side (`rideWaves` in `waves.js`,
  `MOORED` in `config.js`) and stay dry in any weather (`check.mjs ride`
  holds them to it). The rowboat ashore lay at sea level on sand that is
  under the water, so the beach's swell washed through it; it now floats off
  the sand whenever the sea reaches it, transom first, and rights itself once
  wholly afloat (`ashore/rowboat.js`; the stake and the painter on the sand
  stay the level's). Its collider stays where it lies.
- [x] **A sun that looks like the sun:** it was a hard-edged disc in its own
  colour, flat orange at sunset with almost no glow. It is now a small core
  too bright to have a colour, soft at its edge, inside a halo that has the
  colour (`sky.js`); with bloom on the core is six times white (`uSunHDR` in
  `fx.js`), so tone mapping burns it out and the bloom carries the gold. On
  Low it is a pale core in the painted halo. The gallery can look at it:
  `view=sun` faces the sun at any hour, `day=<0-1>` sets the hour, and the
  `sun` sheet runs dawn to sunset in clear weather and haze. Not done: a
  cloud in front still hides it completely, with no glow through thin cloud.
- [x] **No beam over treasure already hauled:** the islands round Port Haven
  are built behind the title screen, before a save is read, so on Continue
  their beams stayed lit over treasure the save had already taken (no glint
  on the chart, no prompt to haul) until you sailed far enough for the
  island to be built again. Loading a save or starting a new voyage now sets
  every built island's beam (`streamer.syncTreasures`).
- [x] **Faster sails:** the boat felt slow at the start and in the late game.
  Every Sails tier is quicker, most at the two ends: Patched Canvas 1.0 → 1.3
  (+30%), Sturdy 1.25 → 1.55, Clipper Rig 1.5 → 1.85, Windweaver 1.8 → 2.2,
  Clipper Topsails 2.05 → 2.55, Royal Sunsilk 2.3 → 2.9 (+26%). On a clear
  beam reach that is about 14.6 m/s to start and 32.5 m/s at the top (was
  11.2 and 25.8). Sable's least sail value when coming to meet you and when
  sailing off went up by the same 30% (1.3 → 1.7, 1.5 → 1.95, `rival.js`) so
  Sable still outpaces a new boat; races pace from your own sail value and
  scale by themselves.
- [x] **Menus with a header that stays put:** Set Sail and the journal's
  close sat at the foot of a long sheet, often below the fold. The port, the
  journal and the pause menu are now `.split` sheets: the title row (with the
  way out on its right: Set Sail, an ✕ with `J`, Resume with `Esc`), the gold
  bar and the tabs stay put and only `.sheetBody` scrolls, with a slim gold
  scrollbar. Changing tab starts the new one at its top. On a short screen
  the top shrinks (no eyebrow, a smaller title, the tabs on one row) and on an
  upright phone the gold bar keeps to one row. The character creator already
  worked this way.
- [x] **Tailor, one row per slot:** with everything owned the Accessories tab
  was 37 chips (19 hats), and on a phone the hats alone filled the panel. In
  the creator and the Tailor each clothing slot (hair style, top, bottoms,
  boots, hat, neck, bag) is now one row: what you wear, a dot for each of its
  colours, and ‹ › that flip through the pieces you own (never one to buy).
  Tapping the name opens that slot's chips and colours in place, one slot at
  a time, so the model stays in view while you try things on; buying works
  from the open list as before. On an upright phone the row tightens and a
  long name wraps to two lines. The Body tab keeps its chips.
  - Fix: the ring round a row's first colour (skin, eyes, hair) was cut off on
    its left when it was the one picked. The panel's list scrolls, so it cuts
    whatever sticks out, and now has room at both sides for the ring.
  - Fix: the Tailor's three buttons (Random, Cancel, Done) fit their row on a
    phone; Random stuck out to the panel's edge. They tighten by the width of
    the row. On a small phone held sideways (667 by 375) they were off the
    bottom of the panel altogether, Done with them: a short screen now has the
    upright phone's short head and one line of tabs. Both fixes are
    [#259](https://github.com/James-Thibaudeau/tidewake/pull/259).
- [x] **Phase 4, ashore content and fetch quests:**
  - [x] The Elder Tree at sea: a giant, detailed landmark tree with roots,
    an owl hollow, drifting clouds, birds and fireflies
    ([#20](https://github.com/James-Thibaudeau/tidewake/pull/20))
  Phase 4 is split into fourteen smaller PRs, 4.0 to 4.12: see *Phase 4 in
  smaller PRs* in [shipped-plans.md](shipped-plans.md). Every landmark PR also
  rebuilds that landmark's sea view to the Elder Tree's standard.
  - [x] 4.1 The Elder Grove as a walkable level (design in
    [elder-grove-level.md](elder-grove-level.md)): the beach camp, a log
    bridge over the stream, root arches, the root gate and the vault, twice
    round the trunk on bark ledges, shelf fungus and pegs to the owl hollow,
    fungus steps to the owl bough, and an optional climb on leaf mats to the
    crown, with a diving branch back down to a pool. Hand-built in
    `src/ashore/grove.js` from `grove-layout.js`; `node tools/check.mjs grove`
    checks its limits and walks a test climber up it (40 s to the owl bough
    at a walk, 19 jumps).
    - **Climbing round a tree is easier to control** (this also changes the
      lookout tree on ordinary islands). The camera there is now a tower
      camera: it looks straight in at the trunk and orbits with you, so left
      and right on the stick run round the tree and jumps go across the
      screen. A drag is kept as an offset instead of snapping back. Before,
      it looked about 50° off the trunk, so no stick direction ran along the
      ledge.
    - Fix: walking into a low step at a slant slid you along its face
      instead of stepping up (`controller.js` judged "blocked" by velocity,
      not by where you were steering). On the spiral that stalled you and
      pushed you off the outside edge.
    - The grove's leaf clumps hang from forks at the bough tips, outside the
      climb and the camera that circles it. Nothing hangs over the spiral
      any more: the leaf mats that are the way down from the carving now
      hang beyond the owl bough's tip.
    - The camera ducks under a bough or ledge overhead (it looks along more
      level from below it) instead of rising into it. Passing under the owl
      bough on the spiral used to put the camera inside the bough.
    - Fix: low steps are taken in stride. Stepping up used to carry you 19 cm
      forward in one tick, a lurch at every step of the spiral, and on flat
      ground beside a wall it could fire over and over.
    - A long fall costs one stretch, not the whole climb: once a lantern up
      the tree is lit, a fall of more than 6 m that lands well below it puts
      you back at the last lantern you touched (`level.fallBack`, grove
      only). Each bough of the crown climb has a lantern. The dive into the
      pool doesn't count, and the leaf-mat way down (off the owl bough's
      tip) has no drop over 6 m.
      Jumping straight to the ground from the hollow or higher does send you
      back up, so every lit lantern from the hollow up offers "Climb down to
      the roots", which sets you down by the root gate.
    - Played by hand with the new camera, out along a bough, on Low
      quality and on a phone (2026-11-25).
    - The pool is a still disc on the grass, not real water.
  - [x] 4.2 The grove's story
    ([#34](https://github.com/James-Thibaudeau/tidewake/pull/34)). Journal III has moved off the beach and up
    the tree: chapter III's step is "Go ashore at the Elder Grove", there is
    no search from the sea, and the anchor is needed (without one the step
    says so). Saves that already hold Journal III keep it.
    - A note on the tent pole at the camp sends you inland.
    - At the root of the owl bough, his carving: a heart, two sets of
      initials too worn to read, a little anchor. Journal III is wedged in a
      crack beside it once the story has reached chapter III; before that you
      can only look at the carving, and afterwards you can read the journal
      there.
    - The crown's chest holds the flower crown, which is found nowhere else.
      A chest already opened in 4.1 comes back until you have the crown.
    - The owl guide (`src/ashore/grove-life.js`): it waits a little ahead,
      hoots when you come close and flies on, from the arch over the path,
      up the spiral, through its hollow and the owl bough, to the crown and
      the diving branch. It never talks, and it starts again on each visit.
      This is more than the design asked for, which had it start at the
      hollow.
    - Fireflies round the roots and the lower trunk at night.
    - A level can now carry its own life (`level.update`), a journal spot
      (`spots.journal`) and a chest with its own cosmetic (`chest.cosmetic`),
      ready for the other four landmarks.
    - The tree looks its age (`src/ashore/grove-art.js`). The trunk's bark
      is split by deep furrows into long plates, each a slightly different
      brown, with moss patches low down, lichen, burls, stacks of bracket
      fungus, moss cushions and climbing vines. Boughs, the log, stumps,
      roots and the root arches are in bark too. The fungus steps are banded
      brackets with a neck into the trunk; ledges, boughs and leaf mats have
      patchy moss, tufts, ferns, small mushrooms and blossoms. No collider or
      walking surface moved. Furrows follow the mesh's own columns and each
      quad is one flat colour, which is what keeps them crisp.
    - Fix: grandfather's tent was upside down (its ridge in the sand), here
      and at every camp at sea.
    - The level's own meshes are about 175k triangles with outlines on High;
      Low drops the small growth and uses a coarser trunk. Frame time on
      both, a play by hand from the beach to the crown with the owl and the
      hoot on real speakers were checked by hand (2026-11-25).
    - Not yet done: the pacing check. Chapter III now needs the Oak hull
      (120 gold) and the anchor quest as well as Sails 1.
  - [x] 4.3 Anchor refits (Phase 6), `src/refits.js`
    ([#35](https://github.com/James-Thibaudeau/tidewake/pull/35)). The system is in, but
    no new biome yet, so in normal play nothing changes: the shipwright's
    Anchor card says "Nothing more to fit yet" and other biomes still say
    "too treacherous to land on (yet)".
    - `upgrades.anchor` (0-4) is saved like the other upgrades; old saves
      start at 0 (from `freshState()`; `migrate()` leaves upgrades alone).
    - Tiers, costs and perks are `REFITS` in `config.js`. A refit is offered
      only once its biome is in `ASHORE_BIOMES`, so each biome PR adds its
      biome there and its refit is live.
    - The refit quest: offered (on docking or buying an upgrade) once you own
      the hull, rudder or keel the tier needs. The fitting waits at the vault
      of the nearest landable island of the previous biome (not a landmark),
      with a search circle until it's charted. It's never lost in a wreck.
      At a port it's fitted if you can pay; if not, the Anchor card has a
      Refit button.
    - Perks: tier 1 lands from 62 m off the shore (was 46), tier 2 drops
      anchor at up to 8 kn (was 6), tier 4 is gilded. Tier 3's "holds in
      storms" does nothing yet, because the anchor never drags.
    - The anchor at the bow is rebuilt per tier: grapnel arms, coral flukes,
      a tempered chain (it shows when the anchor is down; the chain from the
      cathead hides behind the bulwark, as the rope did), ice spikes and
      gilding.
    - Per-biome "can't land" lines (`REFIT.cantLand` in `story-text.js`)
      show once a biome has levels and your anchor isn't up to it.
    - Retrieve quests and Sable's rematches only pick islands your anchor
      holds at (`ashore.canLandNow`).
    - `debug.refit(tier, { open: ['rocky'] })` sets the tier and opens a
      biome so its refit can be played before the biome ships.
    - Played in the preview: offer → fitting at Wren Island's vault → survives
      a wreck → fitted at Port Haven (tier 1); the short-of-gold toast and the
      Refit button (tier 2); each tier's model; a pre-change save loads at
      tier 0.
  - [x] 4.4 Rocky islands ([#37](https://github.com/James-Thibaudeau/tidewake/pull/37)). `rocky` is in `ASHORE_BIOMES`, so the grapnel
    refit (tier 1) is live: it's offered once you own the Balanced Rudder,
    and its fitting waits on a temperate island (Wren Island from Port
    Haven). Until it's fitted, rocky shores say "Your anchor won't grip bare
    rock. Ask the shipwright."
    - Rocky levels (`modules.js` `POOLS.rocky`, art in `pieces.js`): taller
      walls (×1.15, summits ×1.12), and three new ways up: sheer ledges
      (narrow shelves on the face), sea stacks (freestanding pillars a step
      out from the wall) and rock arches (long spans on two legs). The moat
      is crossed on sea stacks whose tops step up and down. The chest branch
      is a rock spire with shelves round it instead of a lookout tree, and a
      natural arch stands over the path from the moat. Grey shingle, thin
      turf broken by scree, pines and boulders, sea stacks offshore.
    - Gentler early on (feature plan: refits follow the story, so rocky comes
      before tropical): rocky islands count as 800 m nearer home for
      difficulty (`BIOME_EASE`). The world's rocky islands: Cobalt Isle,
      Amber Isle, Briar Point and Glimmer Skerry are medium; Otter Point,
      Plover Spire and Flint Cove hard. Averages over 300 islands: medium
      27 jumps (temperate 25), hard 33 (31); the widest required gap on a
      medium rocky island is 1.70 m (temperate 1.54, limit 1.9). Arches
      never start a climb (their leg takes the spot you'd hop on from).
    - Rocky levels are lighter than temperate ones (62-81k triangles against
      ~112k), from fewer trees.
    - Sable's foot races stay on temperate islands (`rival.js`), so a new
      biome doesn't move them in old saves.
    - Two controller fixes, found by the new climb check, which apply on
      every island (`collide.js`, `controller.js`):
      - Walking inland off the rim of a rock face: the ground there counted
        as too steep (its slope was sampled across the face's edge) and
        pushed you back onto the rim, so you had to jump. Each axis now
        takes the flatter side.
      - Walking down a bank onto a bridge's end: settling onto the ground
        moved you sideways off the deck's edge, back up the bank, every
        tick. It now only settles straight down.
    - `node tools/check.mjs climb`: the real controller, steered by a simple
      pilot (lifted from the grove check), walks 12 generated islands per
      biome from the beach to the summit; a missed hop is retried at the
      other pace. `layout` now runs 150 islands per landable biome.
    - Known: with 60 islands per biome the pilot misses 3 hops, all on easy
      islands with railed ledges on the summit rock (temperate too). The
      summit rock's invisible wall bulges into the straight line between
      two wide ledges at their joint; a player brushes it and steers round.
  - [x] 4.5 Archway Isle, in two PRs: 4.5a the walkable level and the arch
    at sea, 4.5b the story and the crab report. Design in
    [archway-isle-level.md](archway-isle-level.md).
    - [x] 4.5b, the story and the crabs
      ([#45](https://github.com/James-Thibaudeau/tidewake/pull/45)):
      - Journal IV has moved off the beach and onto the arch: chapter IV's
        step is "Go ashore at Archway Isle. He was heading for the arch.",
        and it needs the grapnel refit (without it, or without an anchor,
        the step says so). Saves that already hold Journal IV keep it.
        Finding it opens Sable's fog run as before.
      - His camp at sea has moved to the head of the bay, where the level
        has it, and the story's marker points into the bay. The way in is
        through the arch, so following the story finds the crabs too.
      - In the cove, a note pinned to his weather board sends you up.
      - At the keystone: a dark flagstone with "SAILED THROUGH" scratched
        into it, two initials too worn to read and an arrow out to sea
        (drawn as a texture, `markTexture` in `archway-art.js`), and
        Journal IV in an oilskin pouch under a stone beside it. Before the
        story reaches chapter IV you can only look at the marks; afterwards
        you can read the journal there.
      - Grandfather's storm lantern: the keystone's lantern is now an iron
        crook with a brass lantern hanging out over the seaward edge, and
        it burns after dark whether you've lit it or not. On the arch at
        sea there is one too, with a glow that carries at night.
      - The stack's chest holds the sou'wester, a new hat found nowhere
        else. A chest opened in 4.5a comes back until you have it.
      - The first report quest (`src/reports.js`): sail through the arch,
        either way, and the camera tips up at the crabs on the underside.
        "The crabs under the arch" joins the story steps (no side-quest
        slot, never expires) and points at the nearest port, Driftwood
        Landing, where a naturalist writes them down as "{captain}'s crab"
        for 120 gold and the crab pin. Saved in `state.quests.reports`.
        The naturalist is a fifth giver every port has but no board uses.
      - The crab pin is worn in the bag slot (`extra:crabPin`), high on the
        chest, so it goes with any scarf but not with a satchel.
      - A level can now word its own note and journal spot, give a chest's
        piece its own line, and draw a lantern itself (`post: false`,
        `burns`, `lamp` on a checkpoint), ready for the other landmarks.
      - Gallery: new subjects `archway` (the level) and `arch` (the sea
        view), a `spot` view for one place in a big subject (`at=keystone`),
        and the sheets `archway-story` and `pins`.
      - Played in the preview through the real game: the three step texts,
        sailing through the arch both ways, the hand-in at Driftwood
        Landing, the note, the journal, the lantern at night, the chest,
        and a save from before this change. Looked at on a phone-sized
        screen.
      - Not yet done: a review of the new writing
        (`STEPS.ashore.IV`, the `arch…` lines and `REPORTS` in
        `story-text.js`), which is a first draft. The pacing check: chapter
        IV now needs the Balanced Rudder and the grapnel refit.
    - [x] 4.5a ([#39](https://github.com/James-Thibaudeau/tidewake/pull/39)):
      - The island is a U round a bay (`world.js`, `bayFor`), and the arch
        spans the mouth, so you sail in through it. The channel is carved
        through the offshore shelf; you can land from inside the bay
        (`inBay`); the chart draws the bay.
      - The arch at sea is new (`sea-arch.js`): banded rock, an undercut
        waterline, rubble, pines on its back, gulls circling and sitting on
        the ledges, surf at the legs as the waves come through, a squall that
        drifts past out to sea now and then, and crabs on the underside. The
        old `arch` prop is gone.
      - The walkable level (`archway-layout.js`, `archway.js`,
        `archway-art.js`): the cove and the storm cave (the vault), the
        gully's terraces, the cliff top, the traverse round the bay's west
        wall and out along the mouth, over the arch to the keystone, and the
        seaward stack (optional) with the chest. (The story came in 4.5b.)
      - A face camera for cliff faces (`camera.js`, `level.faces`): out over
        the water, looking in at the rock.
      - The climb-down prompt takes its lanterns and wording from the level
        ("Climb down to the cove" from the keystone and the stack).
      - `node tools/check.mjs archway`: the layout's limits, and the test
        climber from the cove over the arch (56 s, 35 jumps) and up the
        stack (11 s more, 13 jumps); 3 hops need a second try.
      - The rock (`archway-art.js`): ledges are shelves of rock growing out
        of the wall, deep where they meet it and thin at the lip, with turf
        in patches; the sea stacks are lumpy banded columns; rock is
        coloured a face at a time (`bandFaces`), so bands stay level and
        crisp, and the terrain's cliffs, whose faces are too tall to band,
        take tones that vary along the cliff instead. The handline's pins sit
        on the rock.
      - Gulls (`archway-life.js`): a few wheel over the bay by day; the rest
        sit on ledges, the inlet's stacks, the arch's back, the stack's top
        and the cove, lift off with a cry (`audio` 'gull') when you come
        within 4.5 m, circle out over the water and come back once you've
        moved on. Decor only: the gulls that swoop are 4.12's, on the
        generated islands.
      - Played through the real game loop by a scripted pilot steering the
        stick by the camera (stick → camera → controller, with pickups,
        lanterns, splashes, prompts, the gulls and the cameras all live):
        cove to the east arm in 60 s and up the stack in 13 s, no splashes,
        every lantern lit, the chest opened, back to the ship by the rowboat.
        It found and fixed: the face camera snapped about 70° in one frame
        at the corner into the mouth (it now blends the wall's way in and
        eases round), the shoulder's lantern stood off the path, and the
        stack's lantern and chest were off to one side of where you arrive.
      - Looked at in the preview, at desktop and phone sizes. Landing from
        inside the bay works.
      - Fixes after a play by hand (2026-11-25):
        - You sank into the ground on the gully and at the start of the
          stack. The terrain mesh draws straight lines between grid points
          1.1 m apart, but you walked on the exact height function, so on
          sharp changes (the gully's terraces) the drawn ground rose
          through your feet. Now you walk on the mesh's own triangles
          (`groundH` in `archway-layout.js`, from the same grid
          `archway.js` draws), and the gully's terraces are stone steps
          (pieces) over a floor a step lower.
        - The arch's rock carried on, flat, past the arms' edges, so by the
          stack you waded through it. Over the arms it now goes no higher
          than the ground.
        - Boulders on the cliff tops and the beach are solid.
        - The storm cave: the camera was pushed in close by the narrow nook
          and could end up inside its overhang. The cave is wider and
          deeper, its lintel high and solid, and the camera looks straight
          in while you're at it (a `faces` entry).
  - [x] 4.6 Tropical islands ([#57](https://github.com/James-Thibaudeau/tidewake/pull/57)). `tropical` is in `ASHORE_BIOMES`, so the coral
    flukes refit (tier 2) is live: it's offered once you own Hull 2 (the
    Copper-Clad Hull), and its fitting, a bronze casting, waits on a rocky
    island (Briar Point from Port Haven). Until it's fitted, tropical shores
    say "Your anchor drags in the coral sand. Ask the shipwright." Once it
    is, you can drop anchor at up to 8 kn (was 6).
    - Tropical levels (`modules.js` `POOLS.tropical`, art in the new
      `ashore/tropical-art.js`): three new ways up. Palm-top hops are frond
      crowns on bowed, ringed trunks a step out from the wall. Tide pools are
      basins of pale coral rock that step up the face like terraces, with
      water in them spilling over the front; there is a wide kind for
      islands near home. Rope bridges are slatted decks hung along the face,
      with a sagging handrope on the open side and ropes up to pegs in the
      rock. The moat is crossed on a rope bridge (near home) or between rock
      pools; the chest sits on frond pads round a giant palm. Pale coral sand,
      lush grass, warm coral-brown rock, palms on the beach and the meadow.
    - Difficulty sits near temperate (rocky stays the harder biome):
      tropical islands count 300 m nearer home (`BIOME_EASE`) and their walls
      and summits are a little lower (×0.95). Over 300 islands: medium 25.4
      jumps (temperate 25.2, rocky 27.4), hard 31.2 (31.8, 33.6); the widest
      required gap 1.59 m on medium, 1.65 m on hard (limit 1.9). The world's
      tropical islands: Ivy Isle and Tern Crag easy; Thorn Cove, Copper Cay
      and Lagoon Atoll medium; the rest hard.
    - A rope bridge's deck is long and straight, so it stands off the
      wall's furthest point along its length (the climb check found the
      climber pinned where the cliff bulged into one).
    - Sound: parrots, doves and songbirds by day, tree frogs and crickets at
      night (`AMBIENCE.tropical`); the frogs keep singing in the rain.
      Rendered offline and measured against the other voices (peaks
      0.027-0.045, songbird 0.044).
    - Sable's relic scramble is on Thorn Cove now, and waits until the coral
      flukes are fitted. A save that had already found Sable waiting on the
      old island (before this change) keeps the scramble there
      (`flags.relicsIsle`); a save that hadn't moves to Thorn Cove. A
      scramble already won or lost is untouched.
    - Gallery: `level` takes `at=moat|cliff|mesa|chest` with `view=spot`
      for a close look from outside the island; new sheets `islands` (every
      landable biome near, mid and far) and `island-places` (those four
      places at three distances).
    - A tropical level is about 162k triangles with outlines on High
      (temperate ~100k, rocky ~69k), mostly palm fronds; frame time on
      2048×1536 High is the same as the others (2.5-2.9 ms).
    - Played in the preview through the real game: Thorn Cove blocked at
      tier 1 with the coral line; Hull 2 bought → the offer → the casting
      picked up at Briar Point's vault → fitted at Lanternfall; landing at
      7 kn (and "Slow down" at 9 kn); Thorn Cove (easy) and Saffron Reach
      (hard) climbed to the summit by a scripted climber driving the game's
      own controller in the live level (decor colliders included); the
      relic scramble on Thorn Cove from Sable's hail to a 3-0 win; a save
      caught mid-scramble keeps Fern Atoll; a save from before this change
      loads; desktop and phone sizes.
    - Fix, on every island: "Row back to your ship" stayed on screen after
      you were back aboard. The island kept updating its prompts during the
      fade to the ship and showed it again, and nothing at sea hid it
      (`ashore.js`: no prompts once you've set off).
    - Not done: the pacing check (the scramble now needs Hull 2 and the
      coral flukes).
  - [x] 4.7 The Sunken Temple ([#68](https://github.com/James-Thibaudeau/tidewake/pull/68); design in
    [sunken-temple-level.md](sunken-temple-level.md)): flooded ruins, Journal
    V, the gold circlet, the temple rebuilt at sea. One PR, sea view, level
    and story together. No shaped coast: the temple stands over the edge of
    the round island, facing Port Haven.
    - The walkable level (`temple-layout.js`, `temple.js`, `temple-art.js`,
      `temple-life.js`): the beach with grandfather's hammock and camp table,
      the tide shrine (the vault), the drowned causeway (wading, with gaps of
      deep water to hop, statues with seaweed beards on plinths), two stumps
      and a fallen column up onto the colonnade's beams, along the east row,
      across on a fallen beam and back along the west row to the portico,
      down a stair of fallen blocks into the flooded hall of carved fish,
      across on fallen roof slabs, and up onto the treasury's dais. The way
      out is the breach in the hall's east wall, a one-way drop to the beach.
      Optional: a pile of fallen blocks from the portico onto the
      entablature, then up the broken gable's edge to the chest at its top.
    - Wading: floors 0.2-0.3 m under the water line are walked on (the
      controller only splashes you 0.6 m down); their footsteps slosh (a
      `water` surface in `audio/ashore.js`). The sea is opaque, so each wading
      floor has a pale patch on the still water over it (`level.calm`), and
      at night those patches and the water round the colonnade glow blue.
    - Story: chapter V's step is "Go ashore at Sunken Temple Isle. He went in
      to count the treasure." (`STEPS.ashore.V`, with the no-anchor and
      no-flukes lines). The note on his camp table, Journal V open on his
      crate in the treasury, and two things to look at (`spots.looks`, new
      in `ashore.js`): the carved fish and his one camp stool. Saves that
      found V at the camp keep it; finding V in the level opens Sable's relic
      scramble as before (it keys off the chapter).
    - The gold circlet (`found:ruins`) is the gable's chest. The shell
      necklace stays a tropical-isle find (still not given by any chest).
    - Life (decor only): turtles doze on the causeway's plinths and slide in
      as you come by, fish move as dark shapes under the still water and
      dart off from your feet, rings spread where you wade.
    - The sea view (`sea-temple.js`), in place of the ten pillars: the
      stepped platform and its stair down into the sea, the portico of six
      columns (two broken) under a broken pediment with a carved fish, the
      roofless hall, flooded, with palms growing out of it, the drowned
      colonnade (the avenue between its rows is open to sail up) and a
      giant stone face half sunk beside it. Surf rings at the columns' feet
      as the waves come through, water spilling down the stair, turtles on
      the lowest step that slide in when you sail within 55 m, frigatebirds
      over the hall, mist off it at dawn and dusk, a glint of gold in the
      doorway by day, and blue glow round the colonnade at night.
      `world.js` (`placeTemple`) puts it where the island's shore faces Port
      Haven, raises the portico clear of the ground under the hall (18 m in
      this world), makes the columns, the stair's foot, the face and a
      fallen column hidden collision rocks, and keeps the sunken treasure
      and sea stacks away from it. Chapter V's camp and marker are beside
      it. The landmarks' `update` now gets the boat's position.
    - `node tools/check.mjs temple`: the layout's limits (required gaps up
      to 1.75 m and climbs up to 1.1 m, the gable up to 2.6 m), wading
      depths, the one-way breach, and the test climber from the beach to
      the treasury (45 s, 17 jumps), out by the breach (14 s) and up the
      gable (9 s, 7 jumps).
    - Played through the real game loop by a scripted pilot steering the
      touch stick by the camera, at a walk: beach to the treasury in 45 s
      with no misses and every lantern on the way lit; the note, Journal V,
      the stool and the fish lines; a fall off the colonnade back to its
      lantern; out by the breach and back to the ship; the gable in 10 s,
      the circlet from the chest, and "Climb down to the beach". It found
      and fixed: stumps and pile blocks too small to land on after a jump
      up (now about 2 m across), a stump at a slant to the fallen column's
      foot, stair blocks too short to step down, and a wet ditch under the
      breach.
    - Gallery: subjects `temple` (the sea view, on a sand mound standing in
      for the island; `at=portico|colonnade|steps|face|hall`) and `ruins`
      (the level; `at=overview|sea|beach|causeway|colonnade|portico|hall|treasury|gable|shrine|breach|lantern`);
      sheets `temple`, `temple-places` and `temple-night`, read cell by cell.
      The gallery now honours a level's `calm`.
    - 2.7 ms a frame on High at 2048×1536 standing on the portico (the
      tropical levels: 2.5-2.9).
    - Not done: frame time on Low, the wording of the new lines (first drafts,
      see *Open questions* in the design), the pacing check (chapter V now
      needs Hull 2 and the coral flukes), and the temple's music (12.3 wrote
      its theme and plays it at sea; ashore it still has the tropical
      islands' cue).
  - [x] 4.8 Volcanic islands ([#67](https://github.com/James-Thibaudeau/tidewake/pull/67)). `volcanic` is in `ASHORE_BIOMES`, so the
    tempered chain refit (tier 3) is live: it's offered once you own Keel 2,
    and its fitting, old chain links, waits on a tropical island (Tern Crag
    from Star Cay). Until it's fitted, volcanic shores say "The heat here
    would soften your anchor chain. Ask the shipwright."
    - Volcanic levels (`modules.js` `POOLS.volcanic`; pieces and staircases
      now in the new `ashore/stairs.js`; art in the new
      `ashore/volcanic-art.js`): black sand; the ground is dark rock and ash
      with only a few tufts of hardy grass (and sounds like stone underfoot);
      glowing lava veins wander across it and run down the cliff faces (for
      the look only: they don't burn, and keep clear of the paths and of
      everything you climb); burnt trees, dark boulders, dark rock spires
      offshore; dark banded walls. The moat is lava, crossed by a basalt
      causeway near home or on basalt columns further out; on hard islands
      every other column crumbles. The climbs are hexagonal basalt columns,
      basalt steps near home, basalt slabs that hold, and cinder ledges that
      crumble. The chest sits
      on a stack of basalt columns. The top is a crater, not a plateau: a rim
      round a pool of lava 3 m down (fall in and you're back at the summit
      lantern), and the summit is an outcrop of basalt that runs out from
      where you arrive over the crater's mouth, a jagged lip hanging under
      its tip; the summit's gold waits there, and the lantern, coins and vault
      are round the rim.
    - The steam-vent launch, built here for any level (`ashore/hazards.js`,
      `ctl.launch()` in `controller.js`): stand in a vent's mouth and it
      throws you straight up, `ASHORE.vent.over` (2.6 m) higher than the
      ledge it serves, and you drift only a little until the climb slows,
      so you can't catch the rock beside you. Every cliff 1 starts at a vent
      (near home it throws you to the top, further out to a basalt shelf part
      way up); the mesa's does too from medium on. Required throws stay
      inside `ASHORE.design.launchUp` (6 m) and `launchReach` (1.6 m), with
      nothing overhead; the layout check enforces it. Coins hang in the steam.
    - Crumbling basalt (`hazards.js`): it shakes for 1 s after you land on
      it (its cracks flare), falls, and is back 3.5 s later. Never a rest,
      a lantern's footing, or on an island near home. A fall from a cinder
      ledge lands you on the tier below; into the lava sends you back to your
      last lantern ("Too hot!") and puts every fallen piece back.
    - The moving parts (`ashore/volcanic-life.js`): lava that flows round the
      moat and glows at night, bubbles that swell and pop, wisps over each
      vent and a column of steam when one fires, crumbling pieces that shake,
      drop and rise back. Sound: the vent, rock giving way, the lava's hiss;
      lava bubbling and the mountain rumbling as the island's ambience.
      Rendered offline and measured against the others: the vent peaks at
      0.076 (a stone landing 0.063), rock giving way 0.059, the hiss 0.062
      (the moat's splash 0.048); the rumble and the bubbles sit with the
      wind's whistle and the far gull (RMS 0.0012-0.0018).
    - Difficulty: volcanic islands count 1 km nearer home (`BIOME_EASE`), so
      the world's nearer seven are medium (Star Cay, Thistle Point, Puffin
      Heights, Sprat Islet, Amber Key, Orca Skerry, Willow Rest) and the far
      six hard; walls are ×1.15 and summits ×1.22, the tallest. Over 300
      islands: medium 20.6 jumps, 2 throws and 3.4 crumbling pieces
      (tropical 24.9 jumps), hard 25.8 jumps, 2 throws and 5.5 crumbling
      (30.9); the widest required gap 1.44 m (limit 1.9).
    - The tempered chain's perk, "holds in storms" (`ashore/anchor-drag.js`):
      before it, a storm while you're ashore drags the anchor. The island
      panel counts down 90 s (`ANCHOR_DRAG`); if the storm eases first the
      anchor holds again, and if not she takes a fifth of her hull on the
      rocks (never all of it) and you row out after her. With the chain, a
      storm only tells you it holds.
    - The anchor at the bow shows tier 3 while stowed: blued iron and a few
      links of the tempered chain hanging from the ring (the chain from the
      cathead hides behind the bulwark).
    - Gallery: the `level` subject takes `biome=volcanic` and `at=top` (the
      summit, every biome; now a column of `island-places`); levels now have the
      game's still moat water (`calm`), and a volcanic level's lava moves
      while the gallery plays. New piece kinds `basalt`, `vent`, `shelf`.
    - `node tools/check.mjs climb`: the test climber runs the vents and the
      crumbling pieces as the game does, pushes for the ledge all the way up a
      throw, and steps aside when caught on a rail (which also cleared one of
      temperate's known misses); it also checks that a throw really rises as
      high as it is laid out for. With 60 islands per biome, the known misses
      on easy islands' railed ledges remain (temperate 1, rocky 1, tropical 1,
      volcanic 3).
    - Splitting `modules.js` left every temperate, rocky and tropical island
      laid out exactly as before (checked against `main` over 200 islands per
      biome).
    - Played in the preview through the real game: Star Cay blocked at tier 2
      with the heat line; the offer → the links picked up at Tern Crag's vault
      → a storm there (the countdown, the storm easing, and held on until she
      dragged: hull 600 → 480, back aboard, the links kept) → fitted at Port
      Haven. A scripted climber driving the game's own stick, jump and camera
      climbed Star Cay (medium, 26 s) and Drift Rock (hard, 42 s, all 8
      crumbling pieces fell behind it) to the summit; a fall into the lava;
      a storm at tier 3. A volcanic level is about 72k triangles; 3.0 ms a
      frame on High at 2048×1536 (a tropical one 4.0 ms from the same spot).
    - Not done: the pacing check (chapter VI now needs Keel 2 and the
      tempered chain).
  - [x] 4.9 Mount Cinderhorn ([#71](https://github.com/James-Thibaudeau/tidewake/pull/71); design in
    [mount-cinderhorn-level.md](mount-cinderhorn-level.md)): the crater
    descent, Journal VI, the smoked goggles, the volcano rebuilt at sea. One
    PR, sea view, level and story together. Nothing about the island's coast
    or the landing changed, so the Cinder Rip's calm pocket is as it was.
    - The walkable level (`cinderhorn-layout.js`, `cinderhorn.js`,
      `cinderhorn-art.js`, `cinderhorn-life.js`), made of 4.8's vents,
      crumbling basalt and lava: the black beach with grandfather's camp (his
      kettle boiling on a vent of its own) and the old forge (the vault), up
      the old lava flow and two basalt steps, a vent up to a shelf on the
      mountain's face, a cinder ledge and two columns, a second vent and
      shelf, four steps to the shoulder (the notch in the rim, 24 m). Then
      down the inside of the crater wall, about two thirds of the way round:
      shelves, column tops, a lantern halfway, a gap where lava pours down
      the wall, cinder ledges that crumble turn about with slabs that hold;
      the wall's foot, the ridge across the lake (one column of it crumbles)
      and the knoll in the middle. The way out is the chimney: three vents,
      one above the other, back up to the shoulder. Optional: across the tops
      of basalt stacks on the broken rim (two crumble) to the Horn, and up
      the column tops round it to the chest.
    - A long fall here is 4.5 m (`fallBack.drop`), which keeps the chimney
      one way and makes a miss on the broken rim cost a walk, not a climb.
      The shoulder's, the knoll's and the Horn's lanterns offer "Climb down
      to the beach". Falling in the lake says "Too hot!" (`ashore.js` tells a
      pool of lava from a splash on a level whose water is the sea).
    - Story: chapter VI's step is "Go ashore at Mount Cinderhorn. He went up
      for a look inside." (`STEPS.ashore.VI`, with the no-anchor and no-chain
      lines). The note on the sailcloth at his camp, Journal VI on his
      bedroll on the knoll, and two things to look at: the view from the
      shoulder and the tally marks on the slab beside the bedroll. Saves that
      found VI at the camp keep it; finding VI in the level opens Sable's tow
      as before (it keys off the chapter).
    - The smoked goggles (`hat:goggles`, `found:volcano`, new in
      `outfits.js`): brass, with dark glass, worn pushed up on the forehead.
      The Horn's chest.
    - Life (decor only, `cinderhorn-life.js`): the lake of lava and its
      bubbles, the fall down the wall, sparks off the lake, steam from the
      vents, the kettle and the forge, the crumbling pieces. The rock by the
      lava is drawn a second time, unlit, with its heat for a colour: faint
      by day, and at night the crater's light. `volcanic-life.js` now exports
      the lava's texture, the vents' steam and the crumbling pieces
      (`ventSteam`, `crumblingPieces`); generated islands look the same.
    - The sea view (`sea-volcano.js`), in place of the nine smoke puffs: the
      crater's jagged rim, the Horn (a hooked spire 72 m tall on the far side
      of the rim), the lake of lava, and a river of lava that leaves by a
      notch facing Port Haven and runs down the flank to the sea between
      black banks, parting round an outcrop on the way. The lava creeps, a
      column of smoke leans away from the crater, steam boils up where the
      river meets the sea, a collar of cloud turns round the peak, and every
      23 s the mountain throws a handful of glowing rocks. At night the lake
      lights the smoke and the river is a bright thread to the shore.
      `world.js` (`placeVolcano`, `buildVolcano`) picks the river's side
      clear of the sunken treasure and sea stacks, stands the lake above the
      ground inside the rim (186 m in this world), lays the lava on the
      terrain as its mesh draws it, and keeps trees out of the river. No
      hidden rocks: nothing changes for the boat.
    - The chart's picture of the volcano has the Horn on its rim.
    - `node tools/check.mjs cinderhorn`: the layout's limits (required gaps
      up to 1.8 m, climbs up to 1.1 m and drops up to 2.5 m; the Horn up to
      2.6 m), each vent's throw (no more than 6 m, to a ledge within 1.6 m,
      nothing overhead), that the wall under every ledge of the descent is
      too steep to stand on, that every lantern is on the way, that the
      chimney can't be climbed down, and the test climber from the beach to
      the knoll (41 s, 32 jumps, 2 throws), out by the chimney (8 s, 3
      throws) and up the Horn (15 s, 17 jumps).
    - Played through the real game loop by a scripted pilot steering the
      touch stick by the camera, at a walk: the landing from the sea (the
      heat line at tier 2, the prompt at tier 3, the no-anchor and no-chain
      story lines), the note, beach to the knoll in 47 s with no misses and
      the four lanterns on the way lit, Journal VI and the tally marks, out
      by the chimney in 10 s, the view, "Climb down to the beach" and the row
      back to the ship; the Horn in 34 s with two misses (each a long fall
      back to the shoulder), the goggles from the chest. Falls: into the
      lake ("Too hot!"), off the shoulder into the crater, down the chimney,
      off the outside and onto the broken rim (each back to the lantern). A
      save from before this change loads; one that already held Journal VI
      keeps it and finds the bedroll bare. It found and fixed: column gaps
      on the descent too wide for a part-way stick, two lanterns standing
      just out of reach of the path, and a crest that could be walked along
      past the Horn's jumps (now the broken rim).
    - Gallery: subjects `volcano` (the sea view, on a plain cone standing in
      for the island; `at=mountain|crown|horn|river|shore`) and `cinderhorn`
      (the level; `at=overview|sea|beach|forge|flow|wall|vent|shoulder|crater|descent|fall|ridge|knoll|tally|chimney|rim|horn|tip|lantern`);
      sheets `volcano`, `cinderhorn-places` and `cinderhorn-night`, read cell
      by cell; the goggles on four hair styles.
    - 3.0-3.4 ms a frame on High at 2400×1600 on the descent and the
      shoulder (the temple: 2.7 at 2048×1536). At sea the mountain's top and
      fire are 28,500 triangles and cost nothing that could be measured.
    - Not done: frame time on Low, the pacing check (chapter VI needs Keel 2
      and the tempered chain), and Cinderhorn's music (12.3 wrote its theme
      and plays it at sea; ashore it still has the volcanic islands' cue). No
      new sounds. The ice spikes' offer says its fitting is "at the top of" an
      island, but here it waits at the forge on the beach (the temple's shrine
      has the same mismatch with the chain's offer). `README.md` and
      `CLAUDE.md` don't list the temple's files and gallery names from 4.7.
  - [x] 4.10 Cold islands ([#70](https://github.com/James-Thibaudeau/tidewake/pull/70)). `cold` is in `ASHORE_BIOMES`, so the ice spikes
    refit (tier 4, the last) is live: it's offered once you own Hull 3, and
    its fitting, fire-forged spikes, waits on a volcanic island (Star Cay
    from Whisper Island). Until it's fitted, cold shores say "Your anchor
    would skid on the ice. Ask the shipwright." Frostspire can be landed on
    too: until 4.11 it was a generated cold island (hard), with Journal VII
    at the camp.
    - Cold levels (`modules.js` `POOLS.cold`; art in the new
      `ashore/cold-art.js`): grey shingle, a meadow of frosted grass with
      drifts of snow, and snow from cliff 1 up; snow pines, snowy boulders,
      ice standing offshore, blue-grey walls. Near home the moat is frozen
      over all the way round and you slide across wherever you like; further
      out you hop between ice floes. The climbs are steps and drifts of snow
      near home, then snowy ledges hung with icicles, the flat snow-laden
      tops of pines, and shelves of ice. Each rest between climbs has a
      snowman. The chest sits at the top of a great snow pine; the summit
      has a cairn with a pennant. A frozen pond with coins on it lies on the
      meadow, off the path, just back from where you cross the moat (on 8
      islands in 10 near home, nearly all further out).
    - Ice that slides, built here for any level (`controller.js`,
      `ASHORE.ice`): anything tagged `ice` (a collider, or the level's
      `groundTag`). On it you speed up and turn at a fifth of the usual
      rate and slow down at a tenth, so letting go at a walk slides you 3.7 m
      and steering back stops you in 0.6 m. Required hops onto or off ice
      stay inside `ASHORE.design.iceGap` (1.1 m; a hop from a standstill on
      ice covers 2.1 m) on ice at least `iceWidth` (1.5 m) wide, and near
      home there are none at all: the frozen moat and the pond are walked.
      The layout check enforces both.
    - Wind gusts, built here for any level (`hazards.js` `level.gusts`,
      `ctl.wind`, `ASHORE.gust`): a gust rests 3.6 s, stirs for 0.9 s as a
      warning, then blows for 2.2 s through its box and carries you at
      3.2 m/s in the air (a walking jump into it covers 0.7 m), a third of
      that on your feet. It blows back the way you came, so on your feet it
      only holds you up. Each one is across the hop after a rest (two hops
      for the first on a hard island), the rest being where you wait; a
      pennant on the rest hangs in the lull, stirs, and streams while it
      blows, with streaks of snow in the air and the sound of it coming.
      Medium islands have one, hard ones three. Near home the one gust is
      across a stretch of the terrace walk. Never over ice, a lantern, more
      than `design.gustHops` (2) hops, or a hop near home; the layout check
      enforces it.
    - The moving parts (the new `ashore/cold-life.js`): the ice on the moat
      and the pond, the pennants, the gusts' streaks, and light snow falling
      round you. The first time on ice and the first gust each show a tip
      ("Ice! You slide on after you let go.", "A gust of wind! Cross when
      the pennant hangs still."). In a gust your scarf flies with it.
    - Sound: footsteps on snow (a soft crunch with a squeak) and ice (a hard
      tick), ice creaking as the island's ambience with the wind's whistle
      and a far gull, and a gust that gathers, blows and dies away (only
      from gusts within 18 m). Rendered offline and measured against the
      others: a step on snow peaks at 0.0115 (grass 0.0132, sand 0.0091), on
      ice 0.0178 (stone 0.0169); ice creaking sits with the whistle and the
      far gull (RMS 0.0012 against 0.0013); the gust peaked at 0.064 (the
      vent 0.074) and was then turned down by 15%.
    - Difficulty: cold islands count 2.5 km nearer home (`BIOME_EASE`), so
      Whisper Island (3.7 km), the first you reach, is easy, the four round
      Frostspire are medium (Sprat Atoll, Brine Key, Juniper Key, Crab Cay)
      and the other twelve hard; walls are ×1.05 and summits ×1.12. Over 300
      islands: easy 9.4 jumps (temperate 9.2), medium 27.3 jumps, 7.7 of
      them onto ice, and 1 gust (rocky 26.5 jumps, temperate 24.7), hard
      34.7 jumps, 13.6 onto ice, and 3 gusts over 4 hops (rocky 33.0,
      temperate 30.9): the hardest biome, as the last one. The widest
      required gap is 1.59 m (limit 1.9), onto ice 1.1.
    - The anchor at the bow shows tier 4: gilded, with the ice spikes made
      long enough to see under the flukes.
    - Sable: the story's foot races stay where they were (a temperate island,
      and the scramble's tropical one). A rematch on foot goes to the nearest
      island you can land on that is not cold, because Sable runs the route
      at a set pace and takes no notice of ice or wind (with the spikes
      fitted, rematches from Coralgate and Frostharbor would otherwise have
      gone to cold islands). Quests only pick islands the anchor holds at.
    - Gallery: the `level` subject takes `biome=cold`, `at=pond|gust` and
      `gust=calm|warn|blow`; new sheet `cold-places`; `islands` and
      `island-places` have a fourth column, 7.5 km out, because cold islands
      at the old three distances are easy, easy and medium. New piece kinds
      `pine`, `floe`.
    - `node tools/check.mjs layout` runs 150 cold islands; `climb` walks 12
      to the summit (32 s, 22 jumps on average): ice slides under the test
      climber and gusts push it, and before a hop a gust blows across it
      waits on the rest for the lull. It also checks the slide, the stop,
      the hop from a standstill and what a gust does to a jump. With 60
      islands per biome cold has one of the known misses on easy islands'
      railed ledges. Every temperate, rocky, tropical and volcanic island is
      laid out exactly as before (checked against `main` over 200 islands
      per biome).
    - Played in the preview through the real game: Whisper Island blocked at
      tier 3 with the ice line; the offer → the spikes picked up at Star
      Cay's vault → fitted at Port Haven (tier 4, "It has been everywhere").
      A scripted climber driving the game's own stick, jump and camera
      climbed Whisper Island (easy, 22 s), Sprat Atoll and Brine Key (medium,
      35 s), Minnow Island, Bramble Highlands, Gull Rock and Saltire Cay
      (hard, 51-56 s, waiting 10-14 s for lulls) and Frostspire (55 s), with
      no misses and every lantern lit; a slide across the pond; a jump into
      a gust on purpose, which lands you on the tier below. A save from
      before this change loads. On High at 2048×1536 a cold level takes
      2.3-2.5 ms a frame from the beach and 2.8-3.5 ms from the top (a
      volcanic one 2.8 and 3.5, a tropical one 2.9 and 3.5); on Low at
      1024×768, 0.4-0.5 and 0.55 ms (0.4-0.6 and 0.55).
    - Not done: the wording of the two tips; the pacing check (chapter VII now
      needs Hull 3 and the ice spikes).
    - Seen on the way, not fixed: with a wider sample than the check's, 4 of
      300 volcanic islands laid out as *easy* fail their vent's reach (no
      volcanic island in this world is near enough to be easy); and
      `modules.js` is now 1,100 lines, due a split.
  - [x] 4.11 Frostspire ([#77](https://github.com/James-Thibaudeau/tidewake/pull/77); design in
    [frostspire-level.md](frostspire-level.md)):
    the vertical climb, Journal VII, the fur hood, the spire rebuilt at sea.
    One PR, sea view, level and story together. Nothing about the island's
    coast or the landing changed, so the Reach's calm pocket is as it was.
    The plan carried one line for this level, so the design was written
    with the build; the choices a person may want to change are listed in
    it under *Decisions*.
    - The walkable level (`frostspire-layout.js`, `frostspire.js`,
      `frostspire-art.js`): a tower of rock and ice, 38 m tall, climbed
      three and three-quarter times round the outside. The beach and
      grandfather's camp → up the glacier and across a frozen pool (where
      you learn what ice does, with nothing to fall off) → the lower turn
      (steps cut in the snow, frost ledges, three shelves of ice low over
      the snow, the first gust) → the balcony and his high camp (17 m) →
      the upper turn (ice pillars, ice and ledges turn about, two hops in a
      gust) → the shoulder (29 m) → the needle (a last gust) → the summit,
      where Journal VII is set in a block of clear ice by his cairn ("for
      the ice to keep"): you chip it out. Optional: from the balcony along
      a bridge of ice, 12 m long and 2 m wide, to the Tooth, a second
      pinnacle, and up the column tops round it to the chest with the fur
      hood. The ice cave by the pool is the vault. His trail markers here
      are fixed ropes pegged to the rock.
    - No new mechanics: the ice and the gusts are 4.10's (`hazards.js`, a
      surface tagged `ice`), and the pool's ice, the pennants, the wind's
      streaks and the falling snow are `cold-life.js`, handed the few things
      it reads of a layout. What is new is having them high up, so: ice only
      on shelves at least 2 m deep with hops of 1.1 m or less, never two
      shelves in a row above the balcony, a rest with a pennant before every
      gust (across one, two and one hops; two on the Tooth), and seven
      lanterns, so a long fall never costs more than 9 m of climbing.
    - The spire's own collider is a stack of thin slices, each too little
      wider than the next to stand on. With slices a metre tall the scripted
      pilot fell off the balcony and stood on the wall; the check now
      measures the lip.
    - Story: `IN_LEVEL` has `'VII'`; the step reads "Go ashore at Frostspire.
      He went up for one last look.", with its own lines for no anchor and
      no ice spikes. The note is on his sledge: "One more climb. Then home."
      Saves that already found VII at the camp keep it. The fur hood
      (`hat:furHood`) was modelled long ago but nothing gave it out; the
      Tooth's chest does now, and its hint says where.
    - The sea view (`sea-spire.js`, placed by `placeSpire` in `world.js`): a
      faceted needle of ice over dark rock, standing 135 m over the island's
      peak and leaning a little; the Tooth beside it and lesser shards round
      its foot; a glacier down the flank facing Port Haven, cracked with
      crevasses, ending in an ice cliff. A banner of blown snow streams off
      the tip, the ice glints, a ring of cloud turns round it, and every 37 s
      a block falls off the ice cliff with a splash of spray. At night the
      aurora hangs over it: three curtains of green light edged with violet,
      drawn without fog. The chart's picture has the Tooth at its side.
      12,700 triangles in six draws.
    - Gallery: subjects `spire` (the sea view; `at=island|spire|tooth|glacier|cliff|aurora`)
      and `frostspire` (the level; `at=overview|sea|beach|glacier|pool|cave|foot|ice|low|gust|balcony|camp|pillars|upper|half|shoulder|needle|summit|block|bridge|tooth|tip|lantern`,
      `journal=0`, `kind=…&n=…`); sheets `spire`, `frostspire-places` and
      `frostspire-night`. Every place was looked at one at a time at full
      size, and the night sheet cell by cell.
    - `node tools/check.mjs frostspire`: the layout's limits (jumps, the
      rules for ice and for gusts, headroom, the lip, lanterns, the story's
      spots) and the test climber from the beach to the summit (48 s, 39
      jumps, 5 onto ice, 4 s waiting for lulls) and out to the Tooth (11 s,
      8 jumps).
    - Played in the preview through the real game: Frostspire refused at
      tier 3 with the ice line and the story's "would skid" step; with the
      spikes, a scripted pilot driving the game's own stick, run and jump
      climbed from the beach to the summit in 48 s with no misses and all
      six lanterns on the way lit, chipped Journal VII out (chapter 8, "The
      last of his journals"), crossed the bridge and climbed the Tooth (19 s,
      one hop tried twice) and opened the chest (the fur hood); a walk off
      the bridge is a long fall back to the last lantern; letting go on the
      pool slides 3.7 m; a save that already has all seven journals reads
      VII at the block. The spire was looked at from 1.3 km and 500 m by
      day and by night, and on the chart. On High at 2048×1536 the level
      takes 2.9 ms a frame from the beach and from the shoulder.
    - Not done: frame time on Low; the pacing check (chapter VII needs
      Hull 3 and the ice spikes); the wording of the note, the two spots,
      the block of ice and the hood. The aurora isn't told the weather, so
      it doesn't fade in a storm. The fur hood
      itself wasn't looked at again (it was modelled in Phase 1), and the
      three sheets were checked for warnings but only `frostspire-night`
      was read as a sheet: the rest was read a place at a time.
    - Not built: Frostspire's music. The plan gives it "a slow build, height
      sets the intensity", but the score has no ashore cues until 12.3. The
      level carries `altitude: { base, top }` (the spire's foot and the
      summit) for that theme to follow, and the sea version is still to be
      tuned with it. No new sounds. Phase 10's "logbook's last page" can
      wait in the ice cave; nothing for it is built.
  - [x] 4.11b Frostspire: the ice slide, and two fixes (design in
    [frostspire-level.md](frostspire-level.md), *The ice slide*). From a play
    by hand: the ice cave's back wall could be walked through, the snowshoes
    at the camp hung in the air, and "an ice slide to get down from the top
    would be very cool".
    - **The ice cave is shut on three sides.** Only its two pillars were
      solid; the wall of ice behind them and the slab across the top are now
      too. Its gold sat outside, against a pillar (the spot was worked out
      in the wrong frame); it is inside now, at the back, with whatever a
      quest leaves just inside the mouth. `check.mjs frostspire` walks a
      controller straight at the gold from sixteen sides: it arrives by the
      mouth and never from behind.
    - **The snowshoes are planted.** They were two bare hoops drawn 10 cm
      over the camp's height, not the snow's where they stand. Now a pair of
      laced snowshoes driven into a drift by their tails, leaning together
      at the top (`at=snowshoes` in the gallery).
    - **The ice slide** (`ashore/slide.js`, new; `level.slide`): a frozen
      fall off the summit's south side, the quick way down. A tongue of
      packed snow reaches out from the summit between two horns of ice;
      step off its end, or press the prompt on it ("Slide down the ice"),
      and you are away: over the lip, 30 m down ice as steep as 71°, round
      onto the pool's bank, across the frozen pool and down the glacier to
      the beach. 63 m in 5.4 s, 18 m/s at its fastest, eight coins worth 2
      on the way, and you stand up near the rowboat (the beach is then
      where a fall would return you to).
      - It is a ride on rails, not physics: the colliders are flat-topped,
        so nothing can be stood on at 70°. The rule that keeps it honest:
        the fall can't be stood on anywhere, and touching it anywhere sets
        you off from where you touched it. Under its low end is a heap of
        fallen ice (solid) so nobody walks in beneath it; its last 2.4 m,
        knee high and less, are low blocks you step over, so brushing its
        toe as you cross the pool doesn't carry you off.
      - Why it isn't a helter-skelter round the spire: anything hugging the
        wall sits where a missed jump lands, so every miss would be a ride
        to the bottom instead of a lantern; anything standing off the wall
        all the way round sits between the camera and the climb. One fall
        on one bearing does neither. It leaves 0.36 rad east of south,
        where the last turn's ledges are furthest below the summit, and
        stands 1.9 m or more clear of every ledge that isn't well over or
        under it (`validateFrostspire` measures that, that it only goes
        down, that no gust blows across it and that it lands on the ground).
      - The camera (`camera.js`, `ctrl.ride`) follows from behind over the
        lip, swings out to one side and a little ahead for the plunge
        (behind would be inside the ice), and comes round behind again for
        the run-out. Seen from the climb the fall stands in front of two
        stretches of ledge, so it is drawn see-through and thins to a ghost
        while it is between the eye and you, or right beside the eye.
      - The explorer has no sliding pose: they ride in the falling pose,
        tipped back against the ice.
      - Moved to make room: the summit's gold cache, from the south rim to
        between the cairn and the block.
    - Gallery: `frostspire` gains `at=snowshoes|slide|tongue|landing`, and
      the two sheets carry them; `at=half` looks from the other side (the
      fall stood in front of it).
    - `check.mjs frostspire` also rides the slide: it ends, in 4-9 s, picks
      up all its coins at 30 frames a second, leaves a controller standing
      on the beach near the rowboat with nothing in its run; walking off
      the tongue's end sets you off and standing at the mouth doesn't;
      nothing on either climb touches it; and it knows when it hides
      someone and when it doesn't.
    - In the preview, through the real game: walked off the tongue with the
      W key and rode to the beach (17 gold, standing, 5.4 s); the prompt
      shows on the tongue; from the ledges behind the fall the explorer
      shows through it; every `frostspire-places` cell the fall is in was
      read at full size, and the slide at noon, sunset and night.
    - No new sound: it borrows the gust's rush at the top and the landing
      thud at the bottom. The sea view of the spire doesn't show the fall.
  - [x] Retrieve quests, including "Find the lost map fragment": offered by
    Harbormasters (Cartographers for the fragment) once the anchor is fitted.
    The item waits at the level's vault (on generated islands, by the summit)
    and goes back to the island if you're wrecked.
  - [x] 4.12 Crabs and gulls ([#85](https://github.com/James-Thibaudeau/tidewake/pull/85)): gentle obstacles on every generated island,
    in all five biomes. No combat and no damage: a bump is a knock-back of
    1.5 m and nothing more. The five landmark levels have none (Archway
    Isle keeps its own gulls, which are only company).
    - The rules (`ashore/critters.js`, new, pure): a **crab** walks a line
      3 to 5 m long across a walk you take (up the beach from the rowboat,
      along the meadow, round the terrace). Come within 2.8 m and it lifts
      its claws and sidles across to stand in your way; touch it and it
      bumps you straight back, then runs to the far end of its line and
      sulks for 3 s, so the way is open. You can also walk round the end
      of its line, run past, or jump over it (a bump needs your feet
      within 0.5 m of its back). A **gull** circles 6.5 m over a round patch
      of ground 3.2 to 4.6 m in radius. Stay on the patch 4.5 to 8 s and it cries,
      hangs in the air behind you for 1.1 s, then dives at where you stood
      when it set off: keep walking and it misses, stand there and it
      bumps you towards the middle of its patch. Gulls roost after dark.
      Nothing bumps you twice within 1.2 s, and nothing bumps or dives
      while a race with Sable is counting down or being run.
    - A bump (`controller.js`, the new `knock()`; numbers in
      `ASHORE.critter`): 4.8 m/s away and a hop of 4.2 m/s, and for 0.45 s
      you can't steer or jump, so it carries you the same 1.5 m whatever
      you were doing. Without that, a jump as you were bumped carried its
      speed on for 4 m. Nothing else about the on-foot rules changed, and
      none of the old `ASHORE` numbers.
    - What keeps it gentle is where they are put (`placeCritters`). A crab
      bumps you straight back from it, so everything within 3.6 m of its
      line (its touch, a bump's reach of 2.6 m and a margin) is plain
      ground: no water or lava, no drop of more than 1 m, no ice, no gust
      of wind and none of the pieces you climb on, vents among them. A
      gull bumps you inwards, so its patch is wider than a bump is long
      and only needs a margin of 1 m round it. Neither notices you if you
      are more than 1.2 m above or below its ground. They are also kept
      off the lanterns, the rowboat and where you land. By tier: 2 crabs
      and 1 gull on easy islands, 3 and 1 on medium (2 gulls on a big
      one), 4 and 2 on hard.
    - They are placed last, with dice of their own, so every island is
      laid out as it was: 1,000 layouts (200 per biome) are identical to
      `main`'s but for the critters. Nothing grows where a crab walks and
      no tree stands on a gull's patch: those few are left out after the
      dice are thrown for them (`levelgen.js`), so the rest of an island's
      trees and rocks have not moved either.
    - Art (`ashore/critter-art.js`, new): each biome has its own crab (a
      red shore crab, a slate rock crab, an orange one with red claws, a
      cinder crab with ember claws, a pale ice crab) and its own gull (a
      herring gull, a black-backed gull, a tern, a sooty gull, a skua).
      The crab's claws lift and snap when you are near, open wide after a
      bump and tuck in while it sulks; the gull beats hard to hang, half
      shuts its wings to dive, and throws a soft shadow on the ground
      while it hangs and dives, which is how you see it coming when it is
      above the camera. The gull's shape is the one Archway Isle's gulls
      have had since 4.5a, moved here and shared (`archway-life.js` now
      imports it; they look the same).
    - Sound: `pinch` (a crab's claws and a thump) and `swoop` (wings going
      by and a thump), both new in `audio/ashore.js`; the gull's cry before
      a dive is the existing `gull`. Rendered offline they peak within
      1.5 dB of each other and of the cry.
    - The first time each happens, a line says what to do: "A crab! It
      only wants you off its patch. Walk round it, or jump over." and
      "That gull is about to dive at you. Keep moving and it will miss!"
      (`LINES.crab`, `LINES.gull`; flags `crabTip`, `gullTip`). No new
      saved state.
    - Checks: `node tools/check.mjs layout` now also counts them on its
      750 islands (2,329 crabs, 1,155 gulls, every island has its full
      count) and looks over the ground round every one on a finer grid
      than they were placed with (900,000 points). `climb` runs with them
      about: the test climber is bumped back by 77 crabs on its 60 climbs
      and still reaches every summit. The new `critters` group measures
      the bump on the real controller (1.51 m, the same whether you run
      on, push back or mash jump), walks into a crab (bumped once, then
      past), jumps one, walks round one; stands on a gull's patch (bumped
      towards the middle) and walks on one for 90 s (11 dives, never
      caught); and on 8 islands per biome has every crab and gull bump a
      test explorer who then lets go, runs on, pushes back or mashes jump:
      793 bumps, never wet, never down a drop, on ice or on the climb.
    - Gallery: the `level` subject takes `at=crab|gull` and
      `critter=alert|snap|sulk|hang|dive` (the first crab or gull held at
      that moment, with an explorer standing where it happens); new sheet
      `critters`, every biome's crab and gull at seven moments (35 cells,
      all read, no warnings). In the game, `debug.critters()` says where
      they are and what each is doing; `debug.critters('crab')` and
      `('gull')` stand you by one.
    - Played in the preview through the real game, driven by the stick: on
      Fern Cay (temperate, desktop) walked into the beach crab (bumped,
      the tip shown, the crab off to sulk) and stood under the terrace
      gull (cry, tip, bumped 1 m towards the middle of its patch); on Orca
      Skerry (volcanic, phone size, touch controls) bumped by the meadow
      crab on bare rock, 1.2 m back and still on it; on Brine Key (cold,
      desktop) walked away from a diving gull (missed), met the ice crab
      on the snow, and at night the gull was roosting. No console errors;
      the real save was put back each time. On a hard island (4 crabs, 2
      gulls) they add 59 draw calls and 10,600 triangles on High, with no
      change in the time a frame takes that the bench could measure.
    - Not done: the wording of the two tips. Sable's race pacer takes no
      notice of them, which is why they stand down during a race.
    - Seen on the way, not fixed: `tools/check.mjs` takes about 15 s now,
      not the "about two seconds" `CLAUDE.md` says (it was 10 s before
      this: `syntax` alone is 3 s); this change adds 1.8 s to `layout` and
      3 s for `critters`. `modules.js` is still over 1,100 lines.
- [x] **Phase 9, sea zones:** the map gets a shape you can feel at the
  helm. Three PRs, 9.1 to 9.3: see *Phase 9* in
  [shipped-plans.md](shipped-plans.md).
  - [x] **9.1 Home waters**
    ([#48](https://github.com/James-Thibaudeau/tidewake/pull/48)):
    - **`src/sea-zones.js`** (pure): the zone table (`SEA_ZONES`, one row
      so far), `bandAt(x, z)` (home, coastal or open) and `seaAt(x, z)` →
      `{ shallow, rough, severity, zone, wave, swell }`. Home waters reach
      1,000 m from Port Haven and fade out over the next 400; the open sea
      starts at 3,500 m. `rough` stays 0 until 9.2 adds its rows.
    - **Calmer waves at home:** the wave scale and the swell are halved
      inside, on the CPU (`waveHeight` in `waves.js`) and in the shaders
      (the same table written out as GLSL, so shore foam and the other
      wave-aware materials follow). The ocean works the factor out once a
      vertex and hands it to the pixels. Bow slams and the camera's roll
      use the swell where the boat is.
    - **Storms by distance** (`weather.js`, `BANDS` in `sea-zones.js`):
      the next weather is weighted by the band the boat is in. No storm
      starts in home waters and rain is half as likely; a storm blows out
      40 s after you sail home. In the open sea storms and rain are 1.5
      times as likely and a storm lasts 120–220 s. `calmTimer` still keeps
      a new voyage's first five minutes fair.
    - **The clear shallows** (`ocean.js`, `SHALLOWS_GLSL`, a block of its
      own): turquoise water with sand, beds of weed, ripple bands and slow
      caustic lines showing through near the camera, shallower close to a
      shore (it reads the Phase 5 shore map, not a second one). The edge
      is a lumpy bank with a paler lip. Fades at night, under rain and
      with distance. `?sea=0` hides it with the other large features.
    - **Ashore and in the gallery** the sea is drawn round (0, 0), so
      `setSeaOrigin` (`waves.js`) says where that is on the map: a level
      gets the sea of where its island lies.
    - **Tools:** `tidewake.debug.zone()`; a `seazones` group in
      `tools/check.mjs` and a home-waters case in `ride`; the gallery's
      `zone` parameter (`shallows`, `bank`, `coastal`) and the `shallows`
      and `sea-zones` sheets.
    - **Measured:**
      - Share of time in a storm, over 2,000,000 s of the weather machine
        in each band: 7.8% before, everywhere; now 0% at home, 7.8% on the
        coast, 16.4% in the open sea. An unattended boat in the whole
        game, 40 hours a band: 0%, 7.2% and 15.2%.
      - A storm at home (`ride`): pitch 3.7° and 3.5 bow slams a minute,
        against 7.2° and 7.7 outside. Plain sea is as it was.
      - A frame at sea on the development Mac, before → after: inside home
        waters 4.62 → 5.03 ms on High (2048×1536) and 0.94 → 1.03 ms on
        Low (1024×768); outside them no change (4.75 and 0.95 either way).
      - The gallery's sea sheets in plain sea (`zone=coastal`) match the
        old ones cell for cell; the world's islands, reefs and wreck are
        where they were.
    - **Not as planned:** the plan's weights of × 2 in the open sea gave
      21% of the time in a storm, nearly three times the coast's, so they
      are × 1.5 (one line in `BANDS`). The open sea is not yet "a shade
      darker".
  - [x] **9.2 Rough water**
    ([#53](https://github.com/James-Thibaudeau/tidewake/pull/53)):
    - **Three zones**, as rows in `SEA_ZONES`: the Frostspire Reach
      (severity 3, rough from 600 to 1,500 m from the island's centre,
      worst at 850–950), the Cinder Rip (severity 2, 600 to 1,200 m) and
      the Outer Swell (severity 1). The two rings are centred on their
      landmark islands, read from the world once it is built
      (`placeSeaZones`, by `landmark` key); the hole in each is its calm
      pocket. The Outer Swell is not a ring, so it has a form of its own
      (`edge: true`): a band measured along the further axis from the
      world's centre. It gives way inside a ring's calm pocket, because
      Frostspire's north shore lies inside the band.
    - **Waves by place:** inside, the swell never drops below a floor (0.5,
      0.8 and 1.1 by severity; a full storm is 1), and the wave scale is
      × 1, × 1.5 (the Rip's steep chop) and × 1.25. The CPU
      (`waveFactors`) and the shaders (`seaZones()` and `swellAt()` in the
      GLSL written from the same table) agree; shore foam and the other
      wave-aware materials follow. Ashore only an eighth of the floor is
      let through (`updateWaves`' last argument), or an island inside a
      zone would stand in a storm's surf for good.
    - **Damage** (`ROUGH` in `config.js`, `roughDamage`): a steady
      battering, 0.04 / 0.08 / 0.12 hull points a second at a zone's worst
      with bare poles, × 2.5 reefed and × 9 under full sail, resisted by
      `1 - keel × 0.5`. Bow slams fire under a clear sky from the floor
      alone.
    - **What you see:** rough water is darker, foams more and breaks into
      whitecaps under any sky; from outside the whitecaps still show as
      pale streaks, a broken line at the horizon from the deck. Sailing in
      shows the zone's name as a banner, and the warning is "Rough water:
      reef your sails" under full sail, "Rough water: hull taking a
      beating" otherwise. The sea chart hatches what you have charted of a
      zone and writes its name there, from the fog-of-war cells
      (`src/ui/chart-seas.js`; nothing new is saved). The words are `SEAS`
      in `story-text.js`.
    - **Kept out:** race courses and the kraken's trench ask `raceWater()`
      (`race.js`): no rough water, no home waters. The Deep is where it
      was.
    - **Worth the hull:** sunken treasure and salvage are worth more in
      rough water, up to × 1.5 at a zone's worst (`goldBonus`,
      `ROUGH.gold`), worked out when it is hauled, so the world's own
      numbers are untouched. Twelve islands gain by it, ten of them by a
      quarter or more: eight in the Outer Swell (Heron Atoll
      175 → 250 gold), Plover Spire in the Reach (230 → 333) and Thorn
      Atoll in the Rip (177 → 246). The banner says "Hauled out of rough
      water!". A landmark's own treasure lies in its calm pocket and is
      worth what it was.
    - **Left over from 9.1:** the open sea is a shade darker (about 4% in
      the gallery's `open` cells), ending past the world's corners so the
      gallery's plain sea stays plain. The event director reads `seaAt`:
      a storm over rough water breeds waterspouts twice as fast; turtles
      also turn up over the home shallows by day, and the bloom is twice
      as likely there at night.
    - **Tools:** `debug.zone()` adds the zone's name, the swell's floor,
      the swell now and hull points a second; `debug.teleport('reach' |
      'rip' | 'swell')` goes to the worst of a zone. The gallery's `zone`
      gains `open`, `rough` and `offing` (from 500 m outside, looking in),
      with `severity` 1–3; the `sea-zones` sheet covers every kind of sea
      under every light, and a new `rough` sheet each zone from inside and
      outside. `seazones` in `tools/check.mjs` holds each calm pocket to
      its island plus landing range, every port clear of rough water and
      one within 2,000 m of each zone, the table's centres to `world.js`,
      and the shader to the CPU at 12,769 points; `ride` has a case for
      each zone and `sea` for the director's new weights.
    - **Measured:**
      - `ride`, clear weather at each zone's worst: the Reach pitch 4.0°,
        2.8 bow slams a minute, crests to 6.3 m; the Rip 3.3°, 2.4 and
        4.5 m; the Outer Swell 2.2°, 0.4 and 2.9 m. The Reach in a storm:
        8.8° and 9.4 slams (plain sea in a storm: 7.2° and 7.7). Plain
        sea and home waters are as they were.
      - One crossing of the Reach in clear weather, wind on the beam, a
        test pilot holding a straight course in from three sides (share
        of the hull lost; the plan's target in brackets):

        | Boat | Reefed | Full sail |
        | --- | --- | --- |
        | Starting hull, no keel (100) | 25–35% (35–50%) | 50–59%, not wrecked (wrecked) |
        | Hull 3, keel 2, sails 2 (320) | 4–5% (20–30%) | 7–9% (60–80%) |
        | Everything at its best (600) | 1% (10–15%) | 2% (35–50%) |

        The starting boat is a little under its targets, which leaves room
        for 9.3's rogue waves. The bigger boats are far under, and no
        number in `ROUGH` can fix that: the battering is in hull points,
        the same for every boat, and a faster boat is through in a third
        of the time (35 s against 150 s). 9.3 has to make up the
        difference with something that grows with the boat: rogue waves
        that take a share of the hull, or battering by the metre sailed
        rather than by the second.
      - The Rip, starting boat: 14% reefed, 24% under full sail.
      - A frame at sea on the development Mac, `main` → this branch, run
        back to back: on High (2048×1536) in the Reach 7.54 → 7.87 ms, in
        the Rip 7.75 → 8.03, in the Outer Swell 7.56 → 7.74; on the coast,
        at home and in Frostspire's calm pocket no change (7.61 → 7.60,
        8.20 → 8.24, 7.21 → 7.22). On Low (1024×768) in the Reach
        1.35 → 1.43 ms; elsewhere within the noise.
      - The gallery's sea sheets from before (`sea`, `sea-lights`,
        `sea-features`, `shallows`, and the old cells of `sea-zones`)
        match cell for cell, to 0.1 in 255. The world's 110 islands, 50
        reefs, the wreck and Sable's places are where they were.
    - **Not as planned:**
      - The Outer Swell starts 100 m further out: it fills in from 6,250 m
        and is full from 6,450 m to the edge (the plan: the last 600 m
        before the current, from 6,150). Any nearer and it could reach
        Windrest's dock.
      - Frostspire can't be landed on yet (the cold biome has no levels,
        4.11), so the landing from the calm pocket was tried with the
        biome opened by `debug.refit(4, { open: ['cold'] })`.
      - Not built: fog more often in the Reach, flying spray, the chapter
        VII line and the shipwright's line about the Reach, hatching on
        the minimap, a sound for sailing in.
      - A race asked for inside a zone starts up to 750 m away, outside
        it; deep in home waters there is "no room to race".
    - **Fixed on the way:** a shipwreck ended on a blank dark screen. The
      Shipwrecked screen was drawn underneath the fade-out that comes
      before it (`#fade` above `.screen` in `style.css`, since the first
      commit), so "Wash ashore" could not be reached. It now sits above
      the fade, and the `dom` check holds it there.
    - **Worth knowing:** three islands you can land on lie in rough water,
      with their treasure: Plover Spire (rocky) in the worst of the Reach,
      Thorn Atoll (temperate) and Echo Cove in the Rip. The bonus is the
      same × 1.5 in every zone, though the Reach costs far more hull than
      the Outer Swell: one number a zone would fix that, if it matters.
  - [x] **9.3 Rogue waves and ice growlers**
    ([#55](https://github.com/James-Thibaudeau/tidewake/pull/55)):
    - **Rogue waves** in every rough zone (`src/rogue.js` has the rules,
      `src/rough-water.js` runs them, the numbers are `ROGUE` in
      `config.js`). One every 20–40 s in the Reach; every 40–70 s and
      two thirds the size in the Rip; every 70–120 s and 0.4 the size in the
      Outer Swell. The clock only runs in rough water, slower in a zone's
      fades, and the first wave comes 10–18 s after you are well in, so
      nobody crosses the Reach without meeting one.
    - **Each is announced:** a warning that says where it is ("◀ Big wave
      off the port bow!"), a low roar that swells for four seconds, and a
      dark band on the sea that grows into a dark wall 8 m tall with a
      breaking white top. It rises for 4 s and arrives 4.6 s after the
      call. The warning follows the wave as you turn: bow-on, it reads
      "Big wave dead ahead!".
    - **The wave is one ridge added to `waveHeight`** (`waves.js`:
      `rogueShape`, `rogueHeight`, `setRogueWave`, and `rogueWave()` in
      the GLSL written from the same numbers), so the ocean, the shore foam
      and the boat all have it, and the boat rides it like any other wave.
      The ocean's shader darkens it and breaks its top (`ocean.js`).
    - **What a strike costs is a share of the hull's full strength**, by
      how it was met: 1.5% bow-on with reefed sails; × 5 taken side-on,
      × 2 from astern; × 7.3 under full sail (× 0.7 with bare poles); less
      the keel, as for the wear below. So bow-on and reefed is 1.5% of any
      hull, side-on reefed 7.5%, bow-on under full sail 11%, and side-on
      under full sail 55% of a hull with no keel (24% with the best).
      Within 15° of the bow counts as bow-on. Taken side-on it also shoves
      the boat the way it runs (16 m/s, about 6 m), knocks a third off her
      speed and rolls the camera over (0.3 rad, easing back), with spray
      and the whale's splash for a sound. "Bow-on, and over the top." /
      "The wave caught you side-on!" / "Too much sail up for a wave like
      that!"
    - **It can't be sailed out from under:** a boat running before it is
      still caught (it closes at 14 m/s whatever the boat does), and the
      crest keeps its middle on a boat running along it. Running before it
      costs twice what meeting it does.
    - **The steady battering now goes by the metre sailed and as a share of
      the hull** (`roughWear` in `sea-zones.js`, `ROUGH.wear`): 7%, 14% and
      21% of the hull for each kilometre through a zone's worst with bare
      poles, × 2.5 reefed, × 4.7 under full sail, less `keel × 0.6`. A
      stopped boat counts as making 2 m/s. **Why:** rogue waves alone, as a
      share of the hull, could not reach the targets. With 9.2's battering
      left as it was, a wave cheap enough for the starting boat (38–51%
      sailed well) left hull 3 at 8–12% and the best boat at 2–7%; a wave
      dear enough to bring hull 3 to 25% (10% of the hull, bow-on) put the
      starting boat at 75%. Hull points a second weigh on a slow small boat
      and hardly at all on a fast big one, so the battering had to change
      as well. For the starting boat it costs what it did (26–34% reefed
      with the waves held off, against 9.2's 25–35%).
    - **Ice growlers, the Reach only** (`GROWLERS` in `config.js`): about
      450 of them, about 40 in sight at once, 3.6–6.4 m across, each wandering up
      to 14 m round its own place. They are the loose ice of Phase 7's
      iceberg (`chunkGeometry` in `sea-wonders.js`, drawn as two instanced
      meshes) and striking one is the same knock (`seaEvents.bump`): 40
      hull points at 11 m/s. Where they lie is worked out by hashing, so
      nothing is saved and the world's `rng()` is not touched. None in the
      calm pocket, and none within 70 m of a shore (Plover Spire lies in
      the Reach's worst).
    - **Fog more often in the Reach** (`weather: { fog: 3 }` on its row,
      `zoneWeather`): fog is three times as likely to be the next weather
      while the boat is anywhere inside the Reach's outer edge, pocket and
      island included. Over 300,000 s of the weather machine: fog 12.1% of
      the time there, against 5.6% in the open sea (storms 12.6% against
      15.7%).
    - **Also from 9.2's list:** the minimap hatches rough water you have
      charted, like the chart; the shipwright says a word about the Reach
      when you buy Hull 3; and journal VI's clue, which sends you to
      Frostspire, now ends "The water round the spire never sleeps:
      shorten sail, and turn your bow into the big waves." (It is VI's
      clue, not chapter VII: VII is found at Frostspire, after the
      crossing.) **Not built:** flying spray on the band, and a sound for
      sailing in.
    - **Tools:** `tidewake.debug.rogue(50)` sends a wave now, from 50° off
      the starboard bow (`rogue('state')` says what is out there);
      `tidewake.debug.cross({ badly })` is the test pilot
      (`src/debug-pilot.js`): one crossing of the Reach or the Rip, and
      what it cost, by cause. `debug.zone()` gives the wear in hull points
      a kilometre. The gallery takes `rogue=<seconds before it arrives>`
      and `from=<degrees>` for anything at sea, with a `rogue` sheet (18
      cells). `node tools/check.mjs` has a `rogue` group (the ridge on the
      CPU against the shader at 5,400 points; every wave reaches its boat,
      sailing on, running before it or along it; the damage rule; the wear;
      the ice; the fog) and `ride` gains a rogue wave met bow-on and on the
      beam.
    - **Measured:**
      - One crossing of the Reach in clear weather, wind on the beam, the
        test pilot sailing the real game in from three sides with four
        seeds each (share of the hull lost; the plan's target in brackets):

        | Boat | Sailed well: reefed, bow-on to each wave | Sailed badly: full sail, side-on |
        | --- | --- | --- |
        | Starting hull, no keel (100) | 37–51%, mean 44 (35–50%) | wrecked, 12 of 12, three quarters of the way in (wrecked) |
        | Hull 3, keel 2, sails 2 (320) | 20–26%, mean 22 (20–30%) | 68–71%, mean 70 (60–80%) |
        | Everything at its best (600) | 12.7–14.2%, mean 13 (10–15%) | 47–48%, mean 47 (35–50%) |

        Every cell is inside its target but for one crossing in twelve of
        the starting boat, at 50.7%. Where it went, on average: the
        starting boat sailed well, 29 wear, 9 bow slams, 6 waves (3.8
        met); hull 3 sailed well, 18 wear, 3 from waves; the best boat, 12
        wear, 1 from waves. Sailed badly each met one wave: 55, 35 and 24 points of
        the hull, on top of 40 (to the wreck), 34 and 23 of wear.
      - The Rip, nine crossings a cell: the starting boat 15–20% sailed
        well (9.2: 14%); sailed badly 59–68% when its wave strikes (eight
        of nine), 26% when none does (9.2: 24%). Hull 3: 9–10% and 15%
        (40% with a wave). The best boat: 5–7% and 10–11%.
      - `ride`: a rogue wave in the Reach lifts the boat 8.0 m; met bow-on
        it pitches her 19° (6° without it), on the beam it rolls her 13°
        (5°). Everything else in `ride` reads as it did.
      - A frame in the Reach on the development Mac, `main` → this branch,
        back to back: High (2048×1536) 7.94 → 7.99 ms with 42 growlers in
        view (four more draw calls: they cast no shadows); Low (1024×768)
        1.37 → 1.33 ms. With a wave out, in the same view: 8.07 against
        8.10 ms on High, 1.50 against 1.43 ms on Low.
      - The gallery's sea sheets (`sea`, `sea-lights`, `sea-features`,
        `shallows`, `sea-zones`, `rough`: 114 cells) match `main` cell for
        cell, to 0.03 in 255, with no rogue wave. The world's 110 islands,
        50 reefs and the wreck are where they were.
      - The warning sound, rendered offline and measured: it
        peaks at 0.15 after 3.2 s and lasts 4.3 s (the whale's splash, which
        is the strike's sound, peaks at 0.165).
    - **Not as planned:**
      - The battering by the metre, above. The keel now takes off
        `keel × 0.6` of rough water's damage, not `keel × 0.5`: with 0.5
        the best boat sat above its targets while hull 3 sat below.
      - The wave is 8 m tall, not just "tall": the Reach's own sea already
        crests at 6.3 m.
      - A side-on wave under full sail takes over half of a hull with no
        keel in one blow. That is what the targets ask of a careless
        crossing, and it keeps the careless cost in the thing you can see
        coming rather than in the steady wear; it is also the number to
        turn down first if it feels unfair (`ROGUE.sail[2]`, then raise
        `ROUGH.sail[2]` to keep the table).
      - The test pilot turns at once and never misjudges. It steered round
        every growler in clear weather; in a first run, before it looked
        for ice while turning for a wave, it struck one in about one
        crossing in six.
- [x] **Phase 10, things worth buying at the end:** restore grandfather's
  ship stage by stage at Port Haven and sail her; a paint yard for the
  ship (paints, sail cloth, emblems, figureheads); fireworks. Nothing adds
  stats. Four PRs, 10.1–10.4, all built: see *Phase 10* in
  [shipped-plans.md](shipped-plans.md).
  - [x] **10.1 The paint yard** ([#65](https://github.com/James-Thibaudeau/tidewake/pull/65)):
    - **A Paint Yard tab at every port** (its own tab since
      [#66](https://github.com/James-Thibaudeau/tidewake/pull/66); it began below the upgrades). Pick a part
      (hull, trim, deck, sails, emblem, flag, pennant, figurehead), then a
      paint: one you own goes straight on, free; anything else is tried on a
      side view of your ship first, with a Buy button. "As built" puts a part
      back to its hull tier's look. The figurehead and the flags get close
      views, and the figurehead tiles show each carving on your own bow.
    - **36 items**, priced as the plan says: 10 paints, 7 cloths (one
      striped), 6 emblems, 8 flags (chequered, swallowtail), 5 figureheads
      (gilded eagle, dolphin, owl, sea serpent, mermaid). Nothing changes a
      stat.
    - **Earned, never sold:** crimson cloth (Sable's gift), gold leaf
      (every island charted), kraken ink (the tow out of the Deep), the owl
      emblem (the Elder Grove's crown). Their tiles say how; a toast at the
      next port says when one is yours.
    - **The crimson dye moved in.** The toggle (`rival.flags.dyeOn`) is gone;
      `migrate()` turns a save with it on into crimson sails.
    - **Styling is data per hull.** `HULL_STYLE` in `boat/parts.js` gives
      each hull its paint and its figurehead mount (none below hull 2: no
      stem). `boat/livery.js` paints from `paints.js liveryFor()`, so
      grandfather's ship (10.4) needs only a hull style of its own.
    - **Port tabs are data in the page:** a tab is a button with `data-tab`
      in `#portTabs` and a `.tabPane` with the matching `data-pane`
      (`setPortTab` in `ui/port.js` needs no change). 10.2's Stores can be a
      tab the same way.
    - **Save:** `paints` (owned, `kind:id`) and `livery` (a paint id or null
      per part).
    - **Gallery:** the ship takes `hullPaint`, `trim`, `deck`, `cloth`,
      `emblem`, `flag`, `pennant` and `figurehead`; new views `stem` and
      `masthead`; sheets `paints`, `paint-parts`, `cloths`, `emblems`,
      `flags`, `figureheads`. `check.mjs paints` checks the catalogue.
  - [x] **10.2 Fireworks** ([#69](https://github.com/James-Thibaudeau/tidewake/pull/69)):
    - **A Stores tab at every port** sells a box of rockets (6, for 120
      gold), a festival crate (20 rockets and 4 specials, 450) and a grand
      finale (40 shells in half a minute, 1,500). The hold takes 40 rockets
      and specials together, and 3 grand finales. A wreck doesn't take them.
    - **F sets off what is loaded and G changes it** (rockets, specials, the
      finale); on touch, a rocket button beside the gauges and the label
      under it. It works whenever you are sailing, under way or lying
      stopped. The rocket leaves the stern and bursts 60 m up, over where
      the ship will be by then, and the camera pulls back and tips up while
      one of yours is in the air. The grand finale runs by itself while you
      steer.
    - **Nine shells:** peony, willow, crossette, ring and crackle out of the
      box, in mixed colours. The specials are a heart, a star and an owl's
      face, turned to face you; Sable's crimson wing joins them once the
      crimson sail cloth is yours.
    - **Look:** every spark is one point of a single `THREE.Points`, moved by
      the graphics card (`fireworks/sky.js`): one draw call, and nothing to
      do per spark each frame. Bright enough to bloom. Tails bend downwind
      and embers and smoke drift with it. The sea under a burst takes its
      colour for a moment, in two bands like the lantern's (`seaFlash` in
      `ocean.js`). By day the sparks are pale and painted over the sky, and
      the smoke takes the shell's colour. On Low a shell has about a third
      of the sparks, and only one show goes up at a time.
    - **Cost:** during a grand finale a frame took no longer than without
      one, on High (4.3 ms against 5.2 at 2048×1536) or on Low (0.9 ms
      against 1.6 at 1024×768); the differences are other things in view.
    - **Sound** (`audio/fireworks.js`): a whoosh going up, then the boom,
      late by the distance at 340 m/s as thunder is; a crackle for the shells
      that pop again; a crowd's cheer. The boom is a crack, a thump with
      enough above 200 Hz for small speakers to carry it, three seconds of
      rolling away and two echoes off the water, and it goes through a
      limiter of its own so a volley doesn't add up past full scale. It is
      the loudest sound in the game. Rendered offline and measured (loudest
      50 ms): the boom −17 dB (a whale's breach −22, thunder −27), still
      −23 dB over its second second; a boom 550 m off −23; the whoosh −34;
      the finale's last twelve booms peak at −6 with nothing clipped.
      The first boom was a 0.9 s thump almost all below 120 Hz, which small
      speakers turned into a little pop; the user heard that and it was
      rebuilt. **Listened to by the user in the game (2026-11-27): "it's
      good now."** The boom was their only complaint; the whoosh, the
      crackle and the cheer drew no comment.
    - **Who notices:** with the Redwing in sight and Sable free (not in a
      race, in tow or with the kraken), Sable answers 6 times in 10 with a
      crimson one of their own, at most every 25 s, and a line that goes in
      the journal; once you are friends it is the crimson wing. A port
      cheers one set off within 420 m of its dock at night, with a toast
      the first time at each port.
    - **From code:** `game.fireworks.finale({ free: true, from: { x, z,
      heading } })` runs a grand finale from a fixed place without touching
      the hold: the town's show at the launch of grandfather's ship (10.4).
      `launch(kind, opts)` lights one rocket.
    - **Save:** `fireworks: { rocket, special, finale, cheered }` (`cheered`:
      the ports that have had their toast).
    - **Gallery:** `show=fireworks` holds one shell at its best moment over a
      ship (`kind`, `color`, `seed`, `age`, `low`); sheets `fireworks`,
      `fireworks-low` and `fireworks-ages`. `check.mjs fireworks` checks the
      shells, the hold and the finale. `debug.fireworks()` sets one off;
      `debug.give({ fireworks: 'max' })` fills the hold.
    - **Later fixes:** the whoosh is now quiet beside the boom (−34 dB
      against −17). On a phone held upright the finale's side-by-side
      shells come in to fit the picture (`finaleSpread`: from the camera's
      width as it stands back to watch; landscape unchanged), and the
      port's tabs sit in two even rows, the icon over the name
      (`fix/phone-upright`).
  - [x] **Late-game income, measured** (`chore/late-game-income`), as the
    plan asks before any prices are tuned. **No prices are changed yet:**
    the numbers below are for the user to decide on.
    - **How:** `tidewake.debug.income()` (`src/debug-income.js`) sends a test
      captain through the game's own quest boards (`quests.generate`, every
      real port, day after day) with everything charted, the story done, the
      anchor refitted and every upgrade bought. It takes the best-paying
      jobs, three at a time, and sails to the nearest stop. The game's own
      sea-event rules roll what turns up on the way, so "Sighting wanted"
      jobs are searched for as in the game and the ghost ship leaves her
      cache. Sable's rematch is raced once a day at the port where Sable is
      tied up. Salvage adrift is measured by running the game's own spawner
      along a course. Sailing time comes from the boat's own speed rule; the
      real boat, sailed for a minute on a beam reach in the game, made 25.4
      m/s against the rule's 24.8. Docking, hauling, climbing and racing
      times are guesses (`TIME` in the file).
    - **Two captains, 8 seeds × 10 hours each:**
      - *Efficient* (85% of the best speed made good, 45 s at each port,
        2–4 min a climb): **3,260 gold an hour** (2,390–3,760 by seed).
      - *Relaxed* (60% of the best speed, 2 min at each port, 3–6 min a
        climb): **2,200 gold an hour** (1,860–2,530).
      - Real play is nearer the relaxed one: it has exploring, reading,
        wrecks (cargo lost) and repairs, which neither captain has.
    - **By source** (gold an hour, efficient / relaxed):

      | Source | Efficient | Relaxed | Pays |
      | --- | --- | --- | --- |
      | Deliveries (+40% on time) | 1,475 | 1,000 | ~430 a job |
      | Salvage jobs | 1,160 | 840 | ~185 |
      | Fetch jobs (climb to a vault) | 430 | 135 | ~260 |
      | "Sighting wanted" | 105 | 110 | ~225; often dropped (needs night or the right water) |
      | Ghost ship's cache | 85 | 65 | 110–190 |
      | Sable's rematch | 60 | 55 | 80, once a day |
      | Salvage adrift, sailed past | 20 | 15 | 0.44 gold a km |
      | **Total** | **3,330** | **2,210** | |

      About 13 jobs an hour for the efficient captain: a job every 4–5
      minutes. Its time: 60% sailing, 14% docked, 9% climbing, 6%
      searching, 6% racing Sable. Jobs pay by distance and the boat's
      speed sets the time, so income grows with the sail upgrade (Royal
      Sunsilk sails at 2.3× the starting canvas).
    - **Chasing barrels instead** (steering for every piece in sight):
      about 1,300 an hour, the most a grind of salvage adrift can make, and
      less than jobs do.
    - **Gold that pays once** (gone by the late game, or nearly): the 110
      treasures, 19,355 in all (with rough water's bonus); charting, 3,576;
      reports, 860; Sable's races in the story, 780; the ghost's log, 180;
      plus ashore coins and caches (not counted).
    - **What it all costs, in relaxed hours (2,200 an hour):**
      - Fireworks: a box (120) 3 minutes, a crate (450) 12 minutes, a grand
        finale (1,500) 41 minutes. Small and repeatable, as meant: **no
        change suggested.**
      - The paint yard: 24,250 for all 36 items, about 11 hours. A paint
        (200–600) is 5–16 minutes, a figurehead (1,500–3,000) 40–80.
        Bought a piece at a time and never needed, so a long tail is fine:
        **no change suggested.**
      - The restoration at the plan's 23,000: about 10.5 relaxed hours (7
        efficient), past the plan's 5–8 hours and more than an evening or
        two.
    - **Suggested restoration, 15,000 in all** (about 7 relaxed hours, under
      5 efficient, plus about an hour of trips to the five landmarks for the
      stage items), the same shape as the plan's (a cheap start, the
      heaviest work in the middle):

      | Stage | Plan | Suggested | Relaxed time |
      | --- | --- | --- | --- |
      | 1. Raise her | 2,000 | 1,500 | 40 min |
      | 2. Mend the hull | 4,000 | 2,500 | 70 min |
      | 3. A new keel | 4,000 | 2,500 | 70 min |
      | 4. Step the mast | 5,000 | 3,000 | 80 min |
      | 5. Sails and rigging | 5,000 | 3,500 | 95 min |
      | 6. His cabin | 3,000 | 2,000 | 55 min |
      | **Total** | **23,000** | **15,000** | **~7 h** |

      A player reaching the epilogue may well have gold banked and treasure
      still out there, which shortens the first stages; that is fine.
    - **To measure again** after a price or a job's pay changes:
      `debug.start()`, `debug.give({ upgrades: 'max' })`,
      `debug.journals(7, { anchor: true })`, `debug.refit(4)`,
      `debug.rival(8)`, then `debug.income({ hours: 10, seed })` (the
      relaxed captain: `{ practical: 0.6, time: { dock: 120, haul: 30,
      climb: { easy: 180, medium: 270, hard: 360 } } }`), and
      `debug.restoreSave()` when done. `debug.income('flotsam')` measures
      salvage adrift alone.
  - [x] **10.3 Restoring grandfather's ship** (`feature/restore-ship`). Its
    design is *Phase 10.3* in [shipped-plans.md](shipped-plans.md).
    - **The offer:** the first dock at Port Haven after the epilogue (not
      the dock the epilogue plays at) the shipwright brings it up. It is
      tracked like the anchor refit: no side-quest slot, pinned on the
      tracker until she is finished.
    - **Six stages** at the plan's prices (2,000 / 4,000 / 4,000 / 5,000 /
      5,000 / 3,000: 23,000), paid on a card of its own in the shipwright's
      grid at every port (it says so when you aren't at Port Haven). Stages
      2–6 first need a piece from a landmark's vault: oak heartwood (the
      Elder Grove's root gate), iron bolts (Archway Isle's storm cave), her
      figurehead (the Sunken Temple's tide shrine), sailcloth (Mount
      Cinderhorn's old forge) and his logbook's last page (Frostspire's ice
      cave). The piece waits there only while its stage is the one being
      worked on, and a wreck doesn't take it. Each stage ends with a card
      in his journal's voice, with a drawing of the slipway at that stage.
    - **The slipway:** the town's reserved `slipway` lot at Port Haven,
      beside the pier, gets ways from the top of the beach into the water
      and a capstan. She grows on them: broken in two with barrels (1),
      whole and patched but listing (2), a new keel and upright (3), masts,
      yards, bowsprit and her gilded figurehead (4), furled sails, rigging
      and a red flag (5), and her cabin with its panes and lamp lit at
      night (6). Scaffolding stands on her far side from the pier until she
      is finished. The nameboard stays blank.
    - **The rock:** once she is raised the wreck at sea keeps only its
      rocks, with a red buoy and a brass plaque on a post; the walk aboard
      her is retired, and the plaque can be read from the boat ("Read the
      plaque"). The chart calls the place "Where she lay".
    - **Grandma** has two new lines for it (`ship:raised`, `ship:cabin`,
      rows 49 and 50 in [grandma-text.md](grandma-text.md)), **not yet
      approved**.
    - **Code:** `restore-rules.js` (pure: stages, the save's record, where
      the ways and the ship stand), `restore-text.js` (the words),
      `restore.js` (the game's side, `game.restore`, emits `restore`) and
      `sea-slipway.js` (the ways and the ship at each stage, and the buoy
      and plaque at the rock). The slipway reads the stage from the
      islands' `env.restore`.
    - **Save:** `restore = { open, stage: 0–7, have, ship: 'own' | 'his' }`;
      an old save gets `{ open: false, stage: 0 }`, so she is still on the
      rock and the walk aboard works. Stage 7 (launched) and `ship` are set
      by 10.4.
    - **Checks:** `check.mjs restore`: stages, costs and pieces, the
      texts, the save's record (old saves, odd values, twice migrated), and
      the ways: on the beach at the top, in the water at the foot, her keel
      clear of the ground, clear of the town's lots and the pier.
    - **Gallery:** `show=town&port=Port Haven&restore=0–6&at=ship|stern`,
      `show=wreck&raised=1`; sheets `restore` (every stage close by day,
      from the sea and close at night) and `restore-site`.
    - **Tested in the game:** a chapter-10 save docked at Port Haven, got
      the offer, fetched each piece from its vault ashore, paid all six
      stages and saw her grow on the slipway; read the plaque at the rock.
  - [x] **10.4 His ship: the launch, the sail with Grandma, switching
    ships** ([#115](https://github.com/James-Thibaudeau/tidewake/pull/115)). Its design is *Phase 10.4* in
    [shipped-plans.md](shipped-plans.md).
    - **The launch:** with stage 6 paid for, the next dock at Port Haven
      plays it: a card (the harbor at the slipway, Grandma and the bottle),
      the bottle breaks, she slides down the ways into the harbor, and the
      town fires a finale of its own (`fireworks.finale({ free: true })`,
      nothing from your hold). The clock is set to just before sunset. It
      runs on the game's clock (`debug.step` plays it).
    - **The sail with Grandma:** you are handed her wheel with Grandma
      standing beside the helm. The tracker points round the point to the
      rock where she lay (she has a line there), then home; docking at
      Port Haven ends it with a card. Until then you can't change ships;
      a save made part-way picks the sail up where it was.
    - **Switching ships:** afterwards the shipwright's card at Port Haven
      has one button: sail his ship, or your own. Other ports say where to
      change. She takes your upgrades as they are: every stat comes from
      `applyUpgrades(levels, values)` as before, and the check holds that
      the same levels give the same numbers on either ship.
    - **Her model:** hull style 6 (`HIS` in `boat/parts.js`,
      `boat/his-ship.js`), 1.4× against the biggest tier's 1.25×: bulwarks,
      gilded rails and scrolls, a stern castle with a gallery of windows
      lit at night, a balustrade, his lantern, a brass bell, always a
      bowsprit, a small mizzen (for looks), a long red pennant, a gilded
      figurehead of her own (`lady`) and the pressed flower on the
      mainsail (`flower`; neither is sold). Her nameboard is blank: she is
      never named.
    - **Paint:** each ship keeps its own livery (yours `state.livery`, hers
      `state.restore.livery`); the Paint Yard works on whichever you sail,
      and what you own is shared.
    - **Grandma waves** from the end of the pier whenever you sail in on
      his ship (and after two days away, as before).
    - **Code:** `launch.js` (`game.launch`: the scene, the sail, switching;
      asked by `restore.js` once the stages are done), `boat/his-ship.js`,
      `boat.setShip()`; `LAUNCH_RULES`, `SAIL` and `canSwitch` in
      `restore-rules.js`; the words are `LAUNCH` in `restore-text.js`.
      The `restore` event also says `7` (launched), `'home'` (the sail
      done) and `'ship'` (switched).
    - **Save:** `restore` gains `sail: 0 | 1 | 2` (out, back, done) and
      `livery` (hers); `ship` is `'his'` from the launch until the sail is
      done, then your choice. An old save gets `ship: 'own'`: its boat is
      the one it had. Nothing new in `freshState()` or `save.js`:
      `normalizeRestore` does it.
    - **Checks:** `check.mjs launch`: the hull style and its size, that no
      stat differs between ships, the words (nobody named), ten saves old
      and new, the slide (afloat before the end of the ways, water under
      her all the way), the rock (open water round it on every bearing)
      and her berth (clear of the pier at every port's dock).
    - **Gallery:** `show=ship&hull=his`, views `stern` and `waist`; sheets
      `his-ship` (every view), `his-ship-lights`, `his-ship-tiers` (beside
      each tier), `his-ship-paints`, `his-ship-marks`. All read, with the
      old `ships`, `paints` and `figureheads` sheets (unchanged).
    - **Tested in the game:** paid stage 6, docked, watched the launch,
      sailed past the rock with Grandma aboard and home; switched both
      ways (same stats), painted each ship differently, saw the button
      refuse at another port, saw Grandma wave, and Continue after a
      reload kept his ship and her paint. `debug.ship()` sets any of it up.
    - **Not as designed:** nobody is drawn at the slipway (the crowd is in
      the card's words and the cheer); the ship on the ways is the
      slipway's own model, a little longer than the one you sail (the
      scene cuts between them); Grandma stands at the helm; the HUD stays
      up during the scene. No music changed.
- [x] **Phase 11, islands with shapes:** variety in the archipelago, as
  Archway Isle's bay gave it a shape: crescents, rings, coves, hooks, twins
  and more, spread so neighbours differ. Moon Island is the first, a
  crescent you can sail into. Landmarks, ports, islands and treasure angles
  don't move or change. Four PRs, 11.1–11.4: see *Phase 11* in
  [shipped-plans.md](shipped-plans.md). All four are built; the design
  moved there from the feature plan on 2026-11-30.
  - [x] **11.3 Variety everywhere** (`feature/island-variety`): the other
    eight forms, and every island given its form.
    - **Eight more forms.** Twin (two hills joined by a low sand neck),
      teardrop, point (a round island with a long headland), long, lobed
      (five lobes round a middle), cluster (three to five rocky knobs, from
      the island's seed) and bar (a low sand bar in an arc) each have an
      outline of their own (`OUTLINES` in `island-forms.js`): a few discs
      and fat lines melted together, with a lumpy edge. Their ground rises
      with how far inland a point is, so the ridge runs down the middle of
      the shape. Kidney is the plain island with a bite out of one side.
    - **The spread** (`assignForms`): ports, landmarks and islands with a
      crater stay round; ten islands take the form chosen for them by name;
      the rest go in id order, each taking a form from its seed and skipping
      any already used within 1.5 km. Islands under 60 m can only be twin,
      teardrop, cluster or bar. A form with water of its own needs 105 m and
      plain sea. A name that fits picks its form when it can (Atoll, Lagoon,
      Cove, Point, Reach). The world now has 31 round islands of 110 (28%),
      15 with water to sail into (14%) and every form at least twice.
    - **Saffron Reach is a long island**, laid across the way to Saltmarsh
      Harbor so that one long shore faces it. Its fishing jetty follows the
      new shore: it stands on that side, 532 m of deep water from
      Saltmarsh's dock. The plan had kept it round because it becomes a port
      in Phase 13; **13.2 and 13.3 must now place the camp and the town from
      its coast** (`coastPoint`, `formSdf`), not by angle and radius.
    - **Placed from the coast** on an island with an outline of its own:
      the treasure and the sea stacks (`world.offCoast`, `coastPoint`), a
      dock (`dockFor`: the last land along the ray) and the story's camps
      (`story.campOn`; Amber Isle, where journal II's camp is, is a
      teardrop now).
    - **Saves.** Outlines can put land where there was sea, so a boat saved
      mid-voyage or a salvage site that is now aground is moved to the
      nearest deep water when the save loads (`world.nearestWater`, in
      `continueGame`). Nothing new is saved.
    - **A bug the check caught:** a cove skipped sea stacks near its mouth
      before their `rng()` calls, which shifted every island after it. A
      shape now only drops stacks after the calls.
    - **`node tools/check.mjs forms`** also checks the spread (every form
      at least twice, no two alike within 1.5 km, about a quarter round and
      about one in six with water, sizes, craters round), every shaped
      island's treasure (under water, within reach of a boat afloat) and
      `nearestWater`. `eruption`'s old fingerprint of the world is retired:
      `forms` holds the world to `tools/world-baseline.json` instead. The
      whole check takes about two seconds now; `forms` is one of them.
    - **Gallery:** `show=island&form=twin` shows the biggest island of a
      form (`pick=1`, the next); the `forms` sheet is every form, and
      `forms-small` the four a small island can take.
    - **Checked** in the game: a boat sailed into all 14 islands with water
      of their own and hauled each treasure; all 110 treasures are under
      water; the camp on Amber Isle is on its beach with deep water off it;
      a save with the boat on new land and a salvage site beside it loaded
      with both moved to deep water; the boat lies at Saffron Reach's
      jetty in 7 m; the chart across two regions. A frame costs the same as
      on `main` (about 5 ms on High, measured back to back).
    - **Sailed on the game's own controls** (key events for sail, rudder
      and action, the real physics): Port Haven to Tern Crag (1.7 km), into
      the bight, the treasure hauled with E; on to Pumice Atoll (1.8 km), in
      through the pass, the treasure hauled in the lagoon, ashore from
      there with E and back aboard. No hull lost on any leg. With the wind
      held dead ahead, a boat still gets in through every pass and cove
      mouth (four atolls, four coves): slowly, 35 to 150 s, never stuck.
    - **Sable** (`rival.anchorOff`) was tried on every free island from 16
      sides, 1,536 approaches: the Redwing always found room, in at least
      5 m of water, clear of rocks, 34 m off the shore at the median. At
      first 16 of 768 put her inside an island's own water, twice in a
      cove's mouth and once in an atoll's pass, where she would block the
      way in; she now anchors outside it. Her story's islands are a hook
      (Wren Island, the summit race) and a bar (Thorn Cove, the relic
      scramble); the levels ashore are still made from biome and seed.
    - **Ridges** were looked at on Saffron Reach, Whale Spire and Wren
      Island at noon and at sunset: the lumps in the ground break the
      crest up, and no crease shows from the deck or the crow's nest.
    - **Still not checked:** Sable racing or sailing a course past the new
      shapes (her routes keep clear of an island's bound, which no shape
      leaves); off a pass that points out to sea she can anchor far out
      (507 m at the worst).
    - **Left over:** the `World` class is still in `world.js` (no pure
      `island-layout.js`); ashore levels are still round whatever the
      island's shape.
  - [x] **11.2 Water to sail into** (`feature/island-water`): rings, coves
    and hooks, and a second crescent, on eight islands picked by hand to
    judge each form. With Moon Island that makes nine.
    - **Atolls** (`ring`): Pumice Atoll and Lagoon Atoll. A low ring round a
      lagoon a little off-centre, with one pass through it 60 m wide at the
      waterline.
    - **Coves** (`cove`): Shell Heights and Saffron Cove have a round bay
      behind a mouth 48 m wide, with sandy banks and a beach at the bay's
      head; Cobalt Isle, a rocky island, has cliffs round its bay as Archway
      Isle does. The bay is set back so its rim is whole all the way round,
      and kept clear of the island's heart so it doesn't eat the summit.
    - **Hooks** (`hook`): Tern Crag (1.4 km from Port Haven) and Kelp
      Island. One long arm curving round an open bight.
    - **A second crescent:** Rook Isle, low and broad.
    - **In all of them** the water is a shelf 7 to 8 m deep, the treasure
      lies in it just off the far shore, and you can anchor and go ashore
      from inside. No sea stack stands in it or across the way in.
    - **One carving code for crescent, ring and hook** (`SHAPES` in
      `island-forms.js`): the plain island with discs and passes of water
      cut out of it. Moon Island came through the change the same to the
      last decimal, and so did Archway Isle. A carved island's hill is
      capped at 0.6 of its land's half-width, so a thin ring is a low one
      whatever the island's old peak was. `sheltered(I, x, z)` says whether
      a point is in an island's own water.
    - **Every form only takes land away**, so the save fix-up still isn't
      needed and nothing new is saved.
    - **Calm sea only.** The first picks put an atoll in the Cinder Rip and
      a cove in the Outer Swell, where a boat "sheltering" would lose hull.
      Both were swapped, and the check now refuses a shaped island with
      rough water round it. 11.3's spread has to keep to that.
    - **`node tools/check.mjs forms`** runs the crescent's tests on all
      nine: inside the bound, nothing shallower than it was, no part too
      thin, a beach, a way in 36 m wide and 5 deep from the open sea to the
      middle of the water, the treasure within reach, an anchorage, no rock
      in the way, plain sea all round; and every form is in the world at
      least twice.
    - **Gallery:** `at=bowl` and `at=mouth` on any island with water of its
      own; the `forms` sheet shows all nine with Archway Isle and Port
      Haven, and `forms-water` the inside of each.
    - **Checked** in the game: on each of the nine a boat sailed from the
      mouth to the middle of the water without touching bottom or losing
      hull, came up to the treasure with the haul prompt showing, and could
      land from there.
      The sea chart was read for each of the nine close up, and once
      zoomed out over Port Haven's neighbours, where the cove, the atoll
      and the hook stand out from the plain islands.
    - **Not checked:** from the deck 400 m off the low ones are hard to tell
      apart, which 11.3's taller forms may answer; on the minimap an atoll as
      small as Pumice (200 m across) is mostly under the boat's own marker
      when you are in it.
    - **For 11.3 to decide:** a tall island as a ring (Heron Atoll, 112 m)
      would need its lagoon off to one side to keep a peak, which isn't
      built; `mouth facing by seed` can point a mouth away from where you
      come from.
  - [x] **11.1 The form system, and Moon Island** (`feature/island-forms`):
    - **Moon Island is a crescent.** Its horns open east, round a sheltered
      bowl of shallow turquoise water 8 m deep that you can sail into
      through a mouth 387 m wide. The treasure lies in the bowl, and you can
      anchor and go ashore from inside it. A long low hill runs along the
      middle of the arc at the island's old height; the horns are low sand,
      each trailing a sand bar just under water. Moonflowers along the
      bowl's shore are closed buds by day, and open and glow after dusk
      (`src/moonflowers.js`). The chart and the minimap draw the crescent.
    - **`src/island-forms.js`** (pure): what an island's coast and heights
      are. `edgeFactor`, `islandHeight` and Archway Isle's bay moved here
      from `world.js` unchanged; a plain island has no `I.form` and runs
      the code it always did. A shaped one has a signed distance
      (`formSdf`), heights that follow it, a coast traced from it by
      marching squares (`traceLoops`: `I.coasts`, every loop; `I.coast`,
      the longest), the chart's four bands as lines of equal inland depth
      (`I.bands`), and named spots (`I.form.spots`: a crescent's horns,
      mouth, bowl and the middle of the bowl's shore). `SHAPED` says which
      islands have a shape, by name.
    - **What follows the coast now:** the shallows and foam (a strip along
      each traced loop instead of a ring round the centre), the sea's shore
      map (so the bowl takes the shoal tint), landing (`nearShore`, which
      replaces `inBay`), the treasure (a form can name its spot; the
      treasure *angle* is kept), sea stacks (none on a shaped island's land
      or across its mouth, dropped after their `rng()` calls) and the
      chart. `coastPoint(I, angle)` gives the coast and the way out to sea
      at a bearing on any island.
    - **Archway Isle is a `cove`** on the same system: same bay, same
      heights to the point, same rings. Only its chart outline is now
      traced instead of built by hand.
    - **Nothing moved.** `shapeIsland` draws nothing from the world's
      `rng()`. `tools/world-baseline.json` is the world as `main` built it
      before this PR, and `node tools/check.mjs forms` holds every island,
      reef, dock, rock, treasure angle and the wreck to it, and the heights
      of all 109 plain islands, ports and landmarks to the point. It also
      checks the crescent: inside its bound, 120 m clear of its neighbours,
      no land or shoal where the sea was (so no save can be caught out, and
      nothing new is saved), no part too thin to draw, a beach, a mouth and
      bowl a boat can sail from the open sea, the treasure within reach,
      and an anchorage within landing range.
    - **Gallery:** `show=island&name=Moon Island&at=chart|deck|crow|back|bowl|horn|flowers`
      (any island by name), and the sheets `forms` and `moon-island`. A
      spot can now choose its lens (`fov`), which the straight-down view
      needs to stay under the clouds.
    - **Checked** in the game: the boat afloat in the bowl beside the
      treasure with the haul prompt up, landing from there, the chart at
      two zooms, the minimap, Archway Isle's chart; 4.2 ms a frame beside
      the island on High.
    - **Left for 11.2 and 11.3** (none of it bites while Moon Island is the
      only new shape): the `World` class is still in `world.js` (moving it
      to a pure `island-layout.js` means lifting numbers out of four art
      files first; the check still loads the layout half on its own);
      `story.campOn` still walks a ray from the centre (no island that can
      hold a camp has a shape yet); the fix-up for a saved boat or quest
      spot caught by a coast that grew (a crescent only takes land away);
      decor is still scattered over the disc and kept where there is land,
      which already follows any shape.
  - [x] **11.4 Landmarks on the chart**
    ([#56](https://github.com/James-Thibaudeau/tidewake/pull/56)):
    - **A picture for each landmark you have found**, on the sea chart and
      the minimap, from the moment it is discovered (`state.discovered`;
      nothing new is saved, so an old save shows the ones it has found).
      The Elder Tree (canopy, trunk, arching roots); the arch, its legs on
      the arms of the bay and its feet in the water, turned to span the
      mouth as it does at sea but kept the right way up; columns under a
      broken pediment with water at their feet; a cone with a glowing
      crater, a lava run and smoke; a white needle shaded ice-blue.
    - **`src/ui/landmarks.js`**, a new UI part: one drawing function per
      `I.landmark` key in the chart's style (flat fills, dark ink), each
      drawn in a box from -1 to 1. A key with no function draws nothing.
      `chart.js` grew by four lines.
    - **One spot, `I.landmarkAt = { x, z, rot }`**, set at the end of
      `finishIsland` (Archway Isle's is `archPos`; the rest stand at the
      island's heart, the Elder Tree turned to Port Haven). `buildLandmark`,
      `buildGrove` and `buildArch` now build from it. It draws nothing from
      `rng()`: a fingerprint of every island, coast, rock, dock, treasure,
      reef and the wreck is the same before and after.
    - **Size:** 22 px across (times `dpr`) on the chart at any zoom,
      growing with the island once it is bigger than that, to 0.9 of its
      radius. On the minimap, a port anchor's size. Drawn over the island
      and the fog, under the name (which moves up to clear it), the
      treasure cross, quest markers and the boat.
    - **Checked** in the game (`debug.start()`, `teleport` to each of the
      five): the chart zoomed right out, at the opening zoom and right in,
      at 1280×800 and phone size; the minimap by each one; an island
      charted but not discovered shows no picture; a save made before the
      change with two landmarks found shows those two and no others.
- [x] **Phase 12, music that knows where you are:** a score written in
  code, with real tunes: the main theme, a cue for each band, the weather
  and each rough zone at sea, a theme per biome and landmark, and Sable's
  theme. A `jukebox.html` to listen to it. Four PRs, 12.1–12.4,
  all built: see *Phase 12* in [shipped-plans.md](shipped-plans.md).
  - [x] **12.1 The music engine** ([#59](https://github.com/James-Thibaudeau/tidewake/pull/59)):
    - **A score is data.** Tunes are written in a small text notation
      (`src/music/notation.js`) in `src/music/themes.js`: the Tidewake
      theme (D major, sixteen bars) and an open-sea theme of its own (E
      Dorian, sixteen bars). A cue says how a theme is played somewhere: its
      tempo, its instruments, its layers and how long it rests.
    - **Three cues**, by band: `home` (the theme in full: flute over
      guitar and a strings bed), `coastal` (one phrase of it at a time on
      harp, over a squeezebox) and `open` (fiddle at a run over a driving guitar, a rolling harp and
      hand drums).
      A cue plays a statement, then 20–60 s of its bed alone.
    - **Layers by intensity**, from the boat's speed for now: the tune,
      bass and counter-melody at any speed, the rhythm from 7 m/s (the open
      sea's from the start) (`MUSIC` in `config.js`). Low quality drops the
      counter-melody and the rhythm.
    - **Changes on the bar** (`src/music/score.js`, pure). In the same key
      the old bed dies away under the new cue over two bars. To another
      key the tune drops out, the bed holds a bar, one note both keys
      share is held for a bar, and the new cue begins. A wanted cue must
      hold 8 s first (`CueHold` in `src/music-cues.js`).
    - **A real clock:** bars are written onto the audio context's clock a
      quarter of a second ahead (`src/audio/music.js`).
    - **Fifteen instruments** in `src/audio/instruments.js`, all from
      oscillators and noise: guitar, harp and ukulele (a plucked-string
      model, worked out once a note and kept), celesta, music box,
      marimba and steel drum (FM), squeezebox, flute, tin whistle, fiddle,
      a strings pad, frame drum, bodhrán and shaker. A reverb from a
      generated impulse replaces the echo on the music bus.
    - **One-shots in key:** the discovery, treasure, dock, upgrade and
      chest sounds move to the key of the cue playing. Every cue so far
      has D major's notes, so nothing moves yet.
    - **Retired:** the wandering pluck line at sea (`musicNote`). The
      storm's score and the on-foot mallet line still play, and the new
      score gives way to them, until 12.2 and 12.3 replace them.
    - **`jukebox.html`**: every cue as a button (a change comes on the
      next bar line), intensity and volume, the long rests on or off, Low
      quality, and every instrument by itself. `jukebox.measure()` plays
      each cue through an offline context. `tidewake.debug.music()` says
      what is playing in the game, or forces a cue.
    - **`node tools/check.mjs music`**: themes parse and stay in key,
      every note of every cue is in its instrument's range, layers follow
      intensity, rests are as long as the cue says, the three kinds of
      change happen as designed, each band has a cue, and ten minutes
      back and forth across the edge of home waters changes the music 15
      times in 16 crossings while the band itself flips 52 times.
    - **Measured**, 60 s of each cue at full intensity: home −41.1 dB,
      coastal −42.4, open −42.3 (RMS), peaks −21 dB or lower, no
      clipping. The sea's own bed is about −33 to −29 dB, so the score
      sits some 10 dB under it. A frame took 6.8 ms with a full cue
      playing and 6.6 ms in silence (High quality, the preview tab).
    - A click fixed on the way: a gain node is 1 until its first event's
      time, so a note that began between two samples let one sample
      through at full level. Every note's gain now starts at 0 by value
      too, in the old `tone` and `noise` helpers as well.
    - **After the first listen** ("the strings sound tinny"): the plucked
      strings had most of their energy above 2.5 kHz, and the pick's burst
      of noise was being clipped. The pluck is now smoothed, never
      clipped, and played through a body (a low-pass that closes as the
      note rings, and a low resonance). Energy above 2.5 kHz against the
      whole note: guitar D3 from −4 dB to −17, harp D5 from −5 to −10,
      harp D3 from −1 to −18. The fiddle lost some of its top too (−8 to
      −10 at D5). Cue levels after: home −41.0, coastal −41.3, open −42.4.
    - **After the second listen** ("a bit sleepy"): quicker and with a
      pulse, still gentle. Tempos up (home 84 to 100, coastal 72 to 90,
      open 58 to 76); the guitar or harp's rolling accompaniment plays
      from the start instead of only at speed; the bass walks; a soft
      drum and shaker come in at 7 m/s; the coastal cue plays two phrases
      at a time, not one; the open sea's long notes are walked up to and
      it has a harp keeping step. Rests are 20–60 s, where the plan said
      30–90.
    - **After the third listen** (open "too sad, not adventurous enough"):
      the open sea's theme was rewritten. It was B minor and mostly long
      notes; it is now E Dorian (a minor with a bright fourth chord, as
      sea songs have), opens on a leap up a fifth and has a third phrase
      that climbs. A fourth listen asked for more excitement still, "a
      journey into the unknown", and dropped the plan's "wider and
      lonelier": 108 bpm, a tune that drives on repeated notes, a driving
      guitar bass, a bodhrán counting three, three and two from the
      start, more drums from 7 m/s and a tin whistle on the tune an
      octave up from 14. Cues can now have `drums` and `descant` layers.
      Cue levels after: home −40.5, coastal −41.0, open −40.6.
    - Not built: the music volume slider (the plan gives it no PR; 12.2 is
      the place), and the jukebox's night and rain sliders, which wait
      for those colours in 12.2. Not measured on Low quality.
  - [x] **12.2 Sea music** ([#61](https://github.com/James-Thibaudeau/tidewake/pull/61)):
    - **Twelve more cues** (`src/music/themes.js`), fifteen in all:
      - `storm`: a reel in a hurry in B minor, 126 bpm. Squeezebox tune,
        a guitar hammering the root, drums that never stop, a fiddle on
        top at its worst. Replaces the old storm score (the drone, the
        heartbeat thuds and the sour swells are gone from `audio.js`).
      - `reach`, `rip`, `swell`: one rolling theme in six, played by each
        rough zone in its own key and on its own instruments: bells over
        low strings (B minor), marimbas and hand drums (C minor), a
        fiddle over the deep (D minor).
      - `reach-storm`, `rip-storm`, `swell-storm`: the zone's cue, a
        fifth quicker, over the storm's drums.
      - `fog`: D Lydian, no pulse. A bowed drone, a celesta, a far bell.
      - `harbour` (squeezebox) and `haven` (guitar, Port Haven only): the
        main theme taken easily. `title`: the main theme with everything.
      - `ghost`: no bed at all, so the score falls silent, and a music
        box a third of a semitone out of tune with itself plays a phrase
        of grandfather's tune now and then.
    - **Colours.** In the rain a cue loses its drums, and a major cue
      turns to the Dorian on the same note. At night a calm cue (home,
      coastal, the ports) slows to 85%, loses its drums and gains a
      celesta on the tune. Both come on the next bar line.
    - **The director's priorities** (`src/music-cues.js`), first that
      applies: the title; ashore (no score yet); in port; the ghost ship;
      rough water in a storm; a storm (from 0.3); rough water (from
      half way into a zone); thick fog; then the band. A storm's and
      rough water's intensity go by how bad it is, not by speed. The
      numbers are `MUSIC` in `config.js`.
    - **A cue can play its theme in another key** (`key:` on the cue),
      and can have no bed.
    - **The whale's phrase:** a breach in earshot is answered by five
      long low notes on the strings, in the key of the cue playing
      (`STINGS`, `audio.musicPhrase`).
    - **Music volume** in the pause screen's settings, 0 to 1.5, saved
      with the other settings.
    - **Jukebox:** every new cue, Rain and Night ticks, the whale's
      phrase. `jukebox.measure(seconds, cues, colour)`.
      `debug.music('?')` lists the cues.
    - **Check:** the `music` group now also holds every cue in another
      key to its theme, every colour to its mode and range, the
      director's table of 21 situations in priority order, the phrases
      to their instrument's range in any key, and the ghost's silence.
      9,000 bars on paper.
    - **Measured**, 30 s of each cue at full intensity: all fourteen
      that are meant to be heard lie between −39.8 and −42.5 dB (fog the
      quietest), none clips, peaks −21 dB or lower. The ghost's music
      box is −53.8 dB on purpose. In the rain and at night home and
      coastal stay within 0.3 dB of themselves.
    - **In the game** (preview): the director asked for the right cue at
      home in rain and at night, in a storm and in fog on the coast, in
      each rough zone, in the Reach in a storm, with the ghost ship out,
      docked at Port Haven and at Saltmarsh Harbor, and ashore. The
      storm's cue was heard to start by the player's own state
      (B minor, six layers). No console errors.
    - **A storm doesn't wait.** Asked for after the first build: the
      storm's cues are `urgent`. They need 1.5 s of hold, not 8, come
      in from 0.3 of a storm, not 0.4, and cross between keys in one
      bar, not two. Timed in the game on the coast: the weather turns
      at 0 s, the held note between the keys is sounding by about 5 s
      and the storm's first bar starts at 7.8 s. Before, it was 15–20 s.
    - A grace note could step out of its instrument's range (the open
      sea's whistle, to E7): fixed.
    - Decided against the plan: the rain colour is the Dorian, not the
      plain minor, after the listening on 12.1 (sad was wrong; the
      Dorian keeps a bright fourth chord). The open sea is not a calm
      cue, so it keeps its pace at night.
  - [x] **12.3 Island music** ([#76](https://github.com/James-Thibaudeau/tidewake/pull/76)):
    - **Ten more themes** (`src/music/island-themes.js`, merged into the
      score by `themes.js`), sixteen in all. One for each biome:
      - `meadow` (temperate): D major, a walk over the downs. Each bar
        steps up a chord and skips back down it.
      - `crag` (rocky): E Dorian, a march in six along a clifftop, all of
        it high enough for the tin whistle.
      - `palm` (tropical): G Mixolydian, off the beat.
      - `ember` (volcanic): C Phrygian, low and prowling, leaning on the
        note a half step over the first.
      - `rime` (cold): B minor in three, sparkling; its middle rests on G
        and reaches for the sharp fourth (the Lydian's note).

      And one for each landmark, each opening on the first bar of
      grandfather's tune in its own key:
      - `eldertree` (the Elder Grove): G major, warm and low. The owl's
        two hoots answer at the end of each bar (a `hoot` layer, a low
        flute).
      - `keystone` (Archway Isle): E Dorian. A phrase that searches, then
        one that strides out on long notes and wide leaps.
      - `sunken` (the Sunken Temple): D Dorian (the tropical islands'
        notes). Every other bar waits, then answers from higher up.
      - `cinder` (Mount Cinderhorn): C Phrygian in six, plain and low so
        the drums lead.
      - `spire` (Frostspire): B minor. Three phrases, each starting
        higher than the last.
    - **Twenty-one more cues**, forty-two in all:
      - Ashore by biome, named after it: `temperate` (flute over harp),
        `rocky` (tin whistle over a drone and a guitar), `tropical`
        (steel drum over marimba and ukulele), `volcanic` (low marimbas
        and hand drums), `cold` (celesta over harp and strings).
      - Landmarks ashore: `grove` (a low fiddle over harp; the harp rolls
        and the owl hoots on the trunk's spiral; a flute an octave up and
        a soft drum in the crown) and `archway` (whistle and drone in the
        cove; a bodhrán and guitar on the cliffs; a horn and drums on top
        of the arch).
      - `wreck`: grandfather's tune, slowly, on one guitar and nothing
        else.
      - Landmarks from the sea: `grove-sea`, `archway-sea`, `temple-sea`,
        `cinderhorn-sea`, `frostspire-sea`. Fewer layers than ashore.
      - The sea's colour: `coastal-` and `open-` with `rocky`,
        `tropical`, `volcanic` or `cold`. The band's own tune and key
        with some instruments changed (a whistle, a steel drum, marimbas,
        a celesta and music box), so one colour gives way to another over
        two bars with no break. Temperate is the sea as it was.
    - **The director** (`src/music-cues.js`):
      - Ashore now has a cue: the wreck's, the landmark's own if there is
        a cue with its name, else the biome's. **It follows the climb**:
        intensity 1 on the beach, 2 from a fifth of the way to the
        level's summit, 3 from 85% (`MUSIC.climbLevels`). In Archway
        Isle's storm cave it drops to 0, the drone alone. Stepping ashore
        takes the short hold (1.5 s), not 8.
      - At sea, within 800 m of a landmark's shore its theme plays, under
        fog, storms and rough water and over the bands (home waters
        included). More of it the nearer: the second level from 35% of
        the way in, the third from 70%.
      - Plain coastal and open sea take the colour of the nearest island
        within 600 m of its shore; far from any island the far north is
        cold and the far south tropical (`seaPlace`, pure, looked up
        twice a second). Home waters keep their own cue.
    - **Retired:** the old wandering line on a mallet that played on foot
      (`landNote`), and the score ducking under it.
    - **Sunken Temple, Cinderhorn and Frostspire ashore** play their
      biome's cue for now. A cue called `temple`, `cinderhorn` or
      `frostspire` is all the director needs to play a landmark's own.
    - **Check:** the `music` group now also holds every walkable biome to
      a theme of its own ashore and a colour at sea in the band's key,
      every landmark in `world.js` to a theme at sea that opens on
      grandfather's first bar and sits in the right place in the
      priorities, every cue ashore to a layer more on the way up and
      another at the top, the cave to the bed alone, the wreck to one
      instrument, `seaPlace` in a toy sea, and ten minutes back and
      forth across the edge of an island's colour, a landmark's theme
      and the cold north to 15 changes in 16 crossings each. 25,200 bars
      on paper.
    - **Measured**, 60 s of each new cue at full intensity, after setting
      the gains: all twenty-one between −40.3 and −41.0 dB (RMS), beside
      home at −40.5, coastal −41.0 and open −40.6 in the same run. None
      clips; peaks −20.5 dB (the wreck's guitar) or lower. Ashore a cue
      is quieter than that on the beach, where only its first layers
      play: not measured.
    - **In the game** (preview, clear weather): the director asked for
      the right cue 60, 350, 700 and 900 m off each landmark
      (`grove-sea` at 2 then 3, `temple-sea`, `archway-sea`; nothing at
      900 m), off an island of each biome (`coastal-rocky`,
      `open-tropical`, `open-cold`), and ashore on one island of every
      biome and on all five landmarks: 1 on the beach, 2 half way up, 3
      at the summit, 0 in Archway's cave. Ashore on the Elder Grove the
      score was seen to change to `grove` in G major and to play all
      seven layers at the crown; aboard the wreck, `wreck` with its one
      layer. No console errors.
    - Found on the way: Mount Cinderhorn stands in the Cinder Rip and
      Frostspire in the Reach, and rough water comes above a landmark in
      the plan's priorities. So their themes are only heard from the sea
      within about 100 m of the shore, where the water has calmed; the
      rest of the way in it is the zone's cue. Left as the plan has it.
    - Not done: the Sunken Temple's and Cinderhorn's own cues ashore
      (their PRs left the music for this phase, and this PR did only
      what its row in the plan says), the temple's low-pass in a flooded
      room, Cinderhorn's drums on the way down into the crater. Not
      measured on Low quality.
  - [x] **12.4 Sable's theme** ([#64](https://github.com/James-Thibaudeau/tidewake/pull/64)):
    - **The theme** (`sable` in `src/music/themes.js`): a rakish jig in
      A Dorian, in six. A long note and a quick three, a climb to a
      cheeky D major chord, a high turn that shows off. Sixteen bars,
      plus a two-bar phrase for a race won (ends up) and one for a race
      lost (ends down, with a shrug).
    - **Its versions**, six cues, all `sable…`:
      - `sable`: Sable coming to meet you. The jig at an easy swagger on
        the fiddle, guitar and harp under it, a bodhrán at speed.
      - `sable-race`: the full jig at 116, with drums. Everything while
        you lead or it's close; the whistle drops out while Sable leads
        by more than 30 m (`MUSIC.sableLead`). The countdown gets only
        the first layers.
      - `sable-fog`: the fog run. Only the bass line and a heartbeat.
      - `sable-pacer`: the foot race ashore. Quick and light: a tin
        whistle an octave up over a ukulele.
      - `sable-tow`: slow, tired and kind, in a major key (A Mixolydian;
        the theme has no chords that turn diminished there). Also while
        Sable is adrift, waiting for the line.
      - `sable-kraken`: the theme down on the low strings and guitar,
        huge and slow, under the storm's drums and squeezebox stabs.
    - **Heard before the sails are seen.** A new instrument, the horn
      (two saws through a filter that opens as it speaks), plays the
      theme's first two bars, faint, in the key of whatever is playing
      (`sable-horn`). It sounds 450 m further out than the Redwing
      appears (1,400 m from where Sable waits), and for the first
      encounter, where Sable cuts across your bows out of nowhere, the
      Redwing now comes 5 s after the horn. A race's end plays the won
      or lost phrase instead of the treasure or dock one-shot (those
      still play with the music off).
    - **The director** (`src/music-cues.js`): Sable is second only to the
      title screen, above the weather, the ghost ship and being ashore.
      `rival.musicMoment()` says what Sable is up to: an approach, a race
      (and how far Sable leads, from `SeaRace.lead`), the fog run, adrift
      and the tow, the kraken, the foot race. Sailing off after a race,
      or moored in a port, is nothing, and the sea's music comes back.
      The races and the kraken are urgent (1.5 s hold); the meeting and
      the tow take the usual 8 s. Ashore the score is no longer ducked
      for the on-foot line while it has a cue, and the line stops.
    - **The engine:** a cue can play its theme in another mode on the
      same note (the tow); a sting can be a phrase of a theme, moved
      into the key that shares the playing cue's notes and by an octave
      if that keeps it on its instrument (`stingNotes` in
      `music/score.js`, which the player and the check share).
    - **Check:** the director's table has twelve Sable rows (a race in a
      storm, in rough water, Sable leading, the countdown, the fog run,
      the foot race, the tow, the kraken in the rain, the title above
      it all); every Sable moment has a version of the theme, and the
      hold agrees with the cue; every phrase over every key in every
      mode stays in key and on its instrument.
    - **In the game** (preview): chapter 1's horn sounded at 1,320 m
      with no Redwing yet; the Redwing came at 950 m and the music
      followed through a pivot into `sable` (A Dorian, five layers). The
      race: intensity 1 in the countdown, 3 neck and neck, 2 with Sable
      83 m ahead; Sable won, `sable-lost` played in A Dorian and the
      coastal cue came back. Adrift asked for `sable-tow` at 1; the
      kraken for `sable-kraken` at 3, urgent, out of the open sea in
      one pivot bar; ashore, `sable-pacer` at 1 when meeting Sable and
      2 at the off, with the score at full level; the fog run played
      `sable-fog` (bed, bass, heartbeat), and the meeting before it
      played over the fog's cue. No console errors.
    - **Measured**, 60 s of each at full intensity, after setting the
      gains: all six between −40.5 and −40.7 dB, beside home, open and
      the storm at −40.5 to −40.6; none clips, peaks −24.3 dB or lower.
      The phrases on their own (over D major): the horn −50 dB while it
      sounds (meant to be faint), won and lost −44.7 and −43, the
      whale's −45.7.
    - Not done: the flare at dusk before the kraken has no music of its
      own (it plays whatever the sea plays until the kraken comes).
      Sable waiting in a port, or for a rematch off an island, is not a
      moment. Not measured on Low quality.
  - [x] 12.4 listened to in `jukebox.html` (2026-11-27): "sounds good",
    no changes asked for. Still to hear in the game: the horn before the
    crimson sails come into sight.
- [x] **Phase 13, the mountain wakes:** Saltmarsh Harbor's mountain turns
  out to be a volcano. You and Sable carry the town to Saffron Reach in
  three trips under falling fire on a rising sea; the port moves there, the
  old island becomes a volcanic level, and the refugees send you back for
  what they left. Designed 2026-11-28. Three PRs, 13.1–13.3 (the last in
  two halves), all shipped; one follow-up is open, at the end. See *Phase 13*
  in [feature-plan.md](feature-plan.md).
  - [x] 13.1 Saltmarsh's mountain
    ([#75](https://github.com/James-Thibaudeau/tidewake/pull/75), built
    2026-11-29). Nothing erupts yet.
    - **The mountain.** Saltmarsh's hill (31 m) is a mountain of 95 m
      (`ERUPTION.peak`, `exp` 1.8), raised after the world's `rng()` calls
      so nothing else moves. The check holds the shore, the dock, the
      treasure and all five houses where they were, and every other
      island, reef, treasure and the wreck to a list taken from `main`
      first. A steeper foot (`exp` 2.2 and up) was tried and dropped: its
      bigger lumps dig ponds through the land.
    - **The omens.** A wisp of cloud that never leaves the summit
      (`sea-saltmarsh.js`); harbor talk on Saltmarsh's Quest Board, one
      piece a day (warm springs, the well, the goats); and once Journal
      IV is found, a low rumble every 40–110 s while docked there, with a
      line each time. The first one takes `state.eruption.stage` from
      `none` to `omen`. All of it stops at the call (stage `called`).
    - **Both docks.** Saffron Reach has a fishing jetty on the shore
      facing Saltmarsh's dock (`world.placeJetty`, no `rng()`): a pier,
      four fishing boats riding the swell, nets drying, a lamp that shows
      after dark. It is `I.dock` like a port's, but the island is not a
      port: nothing offers to dock there, and you can still go ashore.
      Dock to jetty is 496 m of water at least 6 m deep (the plan guessed
      about 600 m).
    - **The rules** (`eruption-rules.js`, pure; tuning in `ERUPTION`): the
      saved state and its stages, when the eruption may open, the three
      trips, the count, volleys with a gap, strays, what a hit costs by
      hull and keel, the patch between trips. Nothing runs them yet.
    - **Saved:** `state.eruption = { stage, trip, you, sable, quests }`,
      through `freshState()`, `migrate()`, `continueGame()` and
      `knowledge()`.
    - **Check:** `node tools/check.mjs eruption`. It builds the game's own
      world in Node (the layout half of `world.js`, with the art stood in
      for), which no check could do before.
    - **Tools:** `tidewake.debug.eruption()`; the gallery's `eruption`
      subject (the two real islands, `at=mountain|summit|town|dock|reach|
      jetty|channel`) and the `saltmarsh` sheet.
    - Looked at in the gallery (all 21 cells of the sheet, one at a time)
      and driven in the game: docking at Saltmarsh with and without
      Journal IV, the talk card, four rumbles in four minutes docked and
      none after setting sail, the stage saved and loaded again; the boat
      lying at the jetty for 20 s with no damage and no dock prompt.
    - **How the rules differ from the plan, for 13.2 to decide:**
      - A fireball can only be fair to a boat that is moving. Under about
        7.5 m/s on trip 1 and 10.5 m/s on trip 3 the slowest rudder can't
        get clear of an aimed shot in the warning time, so the rules lay
        the volley further ahead, where it costs nothing. That makes
        crawling across safe from aimed fire. 13.2 needs an answer:
        longer warnings at low speed, wear by the second in the ashfall
        (as `ROUGH.drift` does), or strays that find a slow boat.
      - "Clear" means outside the near-miss ring (14 m) with 2 m to
        spare, with the speed held and with the wind spilled.
      - A boatload is 15 of a trip's 30 (`ERUPTION.carry`); the plan's
        example (14 and 10) is mid-trip.
    - **Not done:**
      - `portNow()` maps Saltmarsh's island to Saffron Reach's once the
        stage is `done`, but nothing moves a save's port-keyed state yet:
        that is 13.2's (`applyEruption`, and about forty uses of ports).
      - The check doesn't cover race courses near the channel (`race.js`
        needs three.js), or Saffron Reach being a refit fitting's island
        or a quest's target: the rule for it is there (`waitsFor`,
        `busy`), and 13.2 has to hand it the ids. In this world the relic
        scramble is on island 34, not 71.
      - No `ashfall` zone, no calm at the docks, no chart mark for the
        jetty.
      - The damage numbers are the plan's table; none of the targets for
        a whole run has been measured (there is no run).
    - **Not done:** the omens' lines (`eruption-text.js`) are first
      drafts, and the plan wants the text approved before 13.2.
  - [x] 13.2 The eruption (built 2026-12-03, merged as PR 108). The call, three trips under fire, the beach, and the
    port moved to a camp on Saffron Reach.
    - **The call.** Once the relic scramble is over, on a new day with
      nothing of Sable's going on and neither island needed by a quest: at
      sea within 2,500 m of Saltmarsh, a boom, a banner with the smoke's
      direction and the bell; docked at another port, a story card and the
      top card on the Quest Board, with a button to track it. No clock.
    - **The run** (`eruption-run.js`). Within 500 m of the dock the Redwing
      sails in and the run starts. Come alongside under 6 kn and hold to
      take 15 aboard; land them at the jetty. Sable carries the rest on a
      scripted shuttle 45 m off your line, so the two ships pass mid-channel
      (the plan said AutoHelm; a rail was steadier at keeping the passes and
      the docks); on the last trip she waits for the harbormaster and is the
      last out. The sky goes clear, haze, ashfall trip by trip
      (`weather.hold`); the ashfall zone eases in over 20 s with calm water
      at both docks; the mountain (`sea-eruption.js`: Cinderhorn's top at
      0.45, no Horn) smokes, then the lava and the town's edge burn, then
      the summit goes.
    - **Fireballs** (`eruption-fire.js`): a ring that tightens, a streak, a
      whistle, a splash or a column of steam; a direct hit sets the deck on
      fire for show. Pooled, glow sprites only, no lights. Two changes to
      13.1's rules, found by the test pilot:
      - **A way out for a person, not a machine.** 13.1's "always a way
        out" assumed the helm went over the instant the ring showed. With
        a pilot that reacts in half a second, trip 2 hit it 70 times. Now
        every volley must leave the slowest rudder a way out with the helm
        put over `ERUPTION.react` (0.4 s) late; the check proves it.
      - **Not every volley is aimed.** A boat holding its course is hit by
        every truly aimed volley, so a straight line sank on trip 1. Now
        only a trip's `aim` share (0.3, 0.25, 0.3) are truly aimed; the rest
        land 30 m ahead (`wide`), close enough to scare.
    - **The great wave** on the last loaded crossing, 40% of the way over:
      a banner, the flank's roar, Sable's shout, and a rogue wave from the
      mountain 9 s later.
    - **Sinking** (`rescue`/`rescued`): no wreck. A fade, the Redwing or a
      fishing boat pulls everyone out, you come to at the jetty with the
      hull at 30%; a boatload aboard counts as Sable's. No gold or cargo
      lost. Putting people ashore patches a hull under 25% up to 25%.
    - **The end** (`eruption.finish`): the beach card with its own picture
      (`STORY_ART.beach`), Sable's tally and their last word (friend or
      rival), a free full repair, the ash-grey neckerchief
      (`neck:ashKerchief`), and the port moved. `world.applyEruption()`
      makes island 6 Old Saltmarsh (volcanic, burning, its pier and a few
      roofs in the ash, not landable: `AFTER.tooHot`) and island 71 New
      Saltmarsh, a port that is a camp (`sea-camp.js`: tents, cook fires,
      timber, a bell). `movePort()` carries the save's port-keyed state
      across in `migrate()`; Sable's errands keep the places they had
      (`world.firstPorts`).
    - **Saving mid-run** keeps the trip; loading puts you at the landing
      last touched with the count as it was when the trip began.
    - **The score:** `eruption` (the tempest theme, urgent, growing by
      trip), `eruption-sable` (Sable's theme over storm drums, while the
      Redwing is near) and `eruption-beach` (the tempest in B major, slow,
      fiddle and harp). Sounds (`audio/eruption.js`): the boom, a
      fireball's whistle and splash, a hit on the hull, the slide, the
      bell. `jukebox.measure()`: the three new cues at −41.2 to −41.5 dB
      against −40.4 to −40.7 for storm, Sable and home, no clipping.
    - **Looked at** in the gallery (both sheets, every cell): trip 2's
      haze hid the mountain from the jetty, so it opens to 1,400 m now
      (`haze.fog` 0.56, `seeing` 1400); Old Saltmarsh had a volcanic
      island's green slopes, so an ashen island gets a grey palette
      (`ASHEN` in `world.js`); the gallery's `camp` place looked at the
      wrong island. Trip 3's cells are a brown wall past 250 m with the
      fires showing through, as the plan's 250 m of seeing asks.
    - **Driven in the game:** the call at sea, the run starting, trips,
      boarding and landing, fireballs, the wave, rescues, the beach and the
      moved port (the pilot, about 30 whole runs), and a save mid-trip 2
      loaded again at the jetty with the count from the trip's start.
    - **Check:** the `eruption` group adds the ashfall (none at 0; at full,
      over the channel with both docks calm; the shader's line run by hand
      against the CPU), the world swap and back, the relic scramble's
      island, a `done` save's port-keyed state on island 71 (twice changes
      nothing), the cues, the keepsake and the picture.
    - **Tools:** `debug.eruption('call' | 1 | 2 | 3 | 'done')`;
      `debug.evacuate({ badly, seed, react })` sails the whole run and says
      what each trip cost, and to what. Gallery: `eruption` takes
      `trip=0-3` and `after=1` (and `at=camp`); sheets `eruption` and
      `eruption-after`.
    - **Measured** with the test pilot (`debug.evacuate`, seeds 1-3), the
      whole run, the patch between trips not counted, the pilot seeing a
      ring 0.6 s after it shows (`react`):

      | Boat | Sailed well | Target | Sailed badly | Target |
      | --- | --- | --- | --- | --- |
      | Hull 2, keel 1 | 45%, 49%, 56% (17–30% at `react` 0.5) | 30–45% | sunk once on trip 3; 98% and afloat | sunk once, trip 3 |
      | Hull 3, keel 2 | 44% (14% at 0.5) | 25–35% | sunk once on trip 3 | 75–90% |
      | Max | 6% | 15–25% | 43% | 55–70% |

      One hit is 7–12% of the hull, so a run moves by a hit either way
      between seeds; the plan's band for the expected boat sits between a
      half-second and a 0.6 s reaction. The steady wear is 5–9%, under the
      plan's 10%. **The max boat is under its targets**: its rudder gets
      clear of nearly everything, and it spends less time in the channel.
      Raising it would make the expected boat's run harder; left for the
      user to decide.
    - **A mercy** found by the pilot: a boat rescued at 30% on trip 3 sank
      again on every empty run back for the next boatload (five times in
      one run). Now nothing is truly aimed after a rescue until you next
      take people aboard or put them ashore (`run.mercy`).
    - **After the user's first play:**
      - Taking people aboard or putting them ashore holds 1.5 s (`board`),
        not 4.
      - The run ends 3 s after your last boatload is ashore (`sable.after`):
        her last load counts then, wherever she is, and she leaves the
        town 3 s after you are loaded, not 14. Before, it waited over a
        minute for the Redwing.
      - After the call the wind comes round to carry you there
        (`ERUPTION.fair`): breezy is held, and while you head within 1.2
        rad of the dock it swings over 5 s to a broad reach (1.75 rad off
        the bow, the best point of sail). Measured: 15 m/s from a fog.
      - A fireball lands with a big splash of water: a spout up to 20 m that
        climbs and slumps, a sheet thrown up round it, drops flung out and
        stretched along their flight, foam at its foot, a foam ring racing
        out 25 m and a flash. Steam boils off once the water has fallen back.
    - **After the user's second play:**
      - People on shore (`eruption-folk.js`): those still waiting queue three
        abreast down Saltmarsh's pier (a figure for every 2.5 people, 36 at
        most), the front of the queue walks out to the boat as you take them
        aboard and the rest move up; Sable's loads leave from the back. At
        Saffron Reach each boatload walks ashore along the jetty to a crowd
        on the beach either side of it.
      - The lava floated over the summit on trip 2: it was laid on the
        crater's rim, which isn't there until the summit goes on trip 3.
        `buildSeaVolcano({ bare: true })` lays a second river and its cold
        fields on the mountain as it is (`parts.bare`); trip 2 shows that
        one, trip 3 and afterwards the crater's.
    - **After the user's third play:**
      - The townsfolk looked like board-game pieces. They are little people
        now, in the explorer's style (`eruption-folk-art.js`): coats with
        belts, buttons and collars, faces, short or long hair, buns, hats
        and headscarves, trousers or dresses, packs, a few children. Legs
        and arms swing as they walk, and some wave at the boat when she is
        near. Twelve instanced pieces, each inked, so about two dozen draws
        for the whole crowd.
    - **Crawling across is still safe from aimed fire** (13.1's open
      question): a slow boat gets warning volleys and strays it can
      always get clear of. It costs time, and Sable carries the town
      while you crawl. Left as it is.
    - **Not done (13.3):** landing on Old Saltmarsh, the refugees' quests,
      the town growing back, Sable's later chapters remembering.
  - [x] 13.3a The refugees' quests, and the new town growing (built
    2026-12-05,
    [#145](https://github.com/James-Thibaudeau/tidewake/pull/145)). 13.3 was
    split in two: this half, and 13.3b, Old Saltmarsh as a level, built at
    the same time in another PR. Its design is *Phase 13.3a* in
    [shipped-plans.md](shipped-plans.md#phase-133a-the-refugees-quests-and-the-new-town-growing).
    - **The quests.** Five on New Saltmarsh's Quest Board under the
      heading "Saltmarsh, left behind", one at a time, in the words
      approved on 2026-11-30 (`REFUGEE_QUESTS` and `refugeeOffer` in
      `eruption-rules.js`; `eruption-quests.js` is the game's side;
      `state.eruption.quests` counts them). The one under way is an
      ordinary quest marked `refugee`, as the old crew's are marked
      `crew`: no slot on the board, no Abandon.
    - **What floats** works end to end: on the board the day after the
      eruption (`state.eruption.day` is new; an older save has 0 and gets
      it at once), five crates afloat in the channel under thin beams of
      light, fished out by sailing up slowly and pressing the
      prompt ("Slow down to fish out the crate" above that), counted in
      the tracker and the hold, kept through a wreck and a reload, handed
      in at the dock for its card and 150 gold.
    - **Quests 2 to 5** (the seed box, the harbormaster's charts, the
      shipwright's tools, the bell) are retrieve quests whose item waits
      at a named place on Old Saltmarsh's level
      (`level.questSpots.seeds | charts | tools | bell`, 13.3b's). They
      pay 180, 220, 260 gold and nothing; the charts put the nearest
      island you haven't charted onto your chart; the tools give the
      paint **cinder black** (`paints.js`, earned, never sold); the bell
      rings on its card and whenever you dock afterwards. Wrecked with
      one aboard, it is back on the old island with the approved line.
      **They are not offered until `ashore.canLand(Old Saltmarsh)` is
      true**, which is 13.3b's change: on this branch alone the chain
      waits after quest 1, with nothing on the board and no error. Once
      it is landable the card shows locked ("Still too hot to land. The
      shipwright may know a way.") until the tempered chain.
    - **New Saltmarsh's four looks** (`camp-layout.js`, pure;
      `sea-camp.js` draws them; `world.growTown(stage)`): 0–1 quests, a
      camp of ten tents, three fires, timber and the four posts; 2, six
      garden beds, four house frames and the tower's first stage in
      scaffolding; 3–4, three finished houses among five frames, a crane
      on staging beside the pier, the tower at its full height with an
      empty belfry; 5, the bell hung, the scaffolding still up, five
      houses of nine finished, three tents still standing. Nothing is
      taken down but tents. After dark the finished houses' windows
      light one at a time, lanterns show on the frames, the scaffolding
      and the crane, and the fires glow. It stays at the last look.
      13.2's camp was laid out again from the coast (it had room for
      four tents and stood the bell posts behind the ridge).
    - Fix: New Saltmarsh's tents lay on their sides, half in the sand,
      and its finished houses' roofs were one-sided lean-tos off the
      middle (the same prism turned the wrong way). Both are now ridge up
      and centred, and a tent sits on the lowest ground under it so its
      door end is not left in the air on a slope. Seen in the gallery.
    - **Gallery:** `show=eruption&after=1&grown=0-3` with
      `at=newtown|camp|tower|houses|gardens|crane`, and the sheets
      `new-saltmarsh` (four looks by noon, sunset and night),
      `new-saltmarsh-places` and `new-saltmarsh-night`. Every cell read.
      Found on the way: a sheet whose cells differ only by light drew a
      subject's lamps for the light before (the subject was told the
      hour a tick late); `gallery/main.js` now ticks twice.
    - **Checks** (`eruption`): every quest has its words and a real
      reward, gold never falls along the chain, the chain is offered one
      at a time and waits or locks as it should, a save from any count
      (and one with a quest under way) loads, the five crates are in
      open water in the game's own world, and each of the four looks
      stands on ground that takes it, clear of the pier and the way up
      to the tower, with nothing built at one look gone at the next.
    - **Debug:** `tidewake.debug.refugees(n)` sets how many are done and
      draws the town at that look; `refugees('crate')` puts the boat by
      a crate; `refugees()` says where things stand.
    - **Tested in the browser:** quest 1 from the board to its card, with
      a wreck and a reload on the way; quests 2 to 5 through the real
      code with the landing stubbed open (accept, the item listed for
      the island with its spot, picked up, lost in a wreck, handed in,
      every reward, the town's look after each); the bell's toast on a
      later docking.
    - **Not tested on this branch:** quests 2 to 5 on the real level
      (13.3b had not merged). Done since, with the two together: see *The
      join with 13.3a* under 13.3b.
    - **Four plain labels were added outside the approved words:**
        "Accept", "Slow down to fish out the crate", "Bring the crates
        to New Saltmarsh", "The charts show {island}. It is on your
        chart now." (listed at the end of `docs/eruption-text.md`).
      - All four fetched items look like the cloth bundle. A bell and a
        seed box of their own would be better.
      - A heading on the Quest Board now takes a row of its own (it sat
        in the grid beside the cards; the old crew's did too).
  - [x] 13.3b Old Saltmarsh, the level (built and played 2026-12-05,
    [#146](https://github.com/James-Thibaudeau/tidewake/pull/146)): what is left of the town,
    landed on with the tempered chain and climbed from the old dock to
    the bell. A level of its own, picked by the island's name
    (`ashore/saltmarsh-layout.js`, pure; `saltmarsh.js`;
    `saltmarsh-art.js`), not a plan's: see *Phase 13.3b* in
    [shipped-plans.md](shipped-plans.md) for why.
    - The way up: the ash against the old dock, the quay, four roofs
      buried to the eaves, the first street, a broken stair, the market
      square, three stones over the lava (one crumbles), the harbour
      office, columns of new basalt in the stream (every other one
      crumbles), the shipwright's yard, a steam vent, the bell tower's
      stump. 22 jumps and one throw; six lanterns; 58 coins, five caches
      and a chest on a fifth roof.
    - `level.questSpots` (`seeds`, `charts`, `tools`, `bell`) is where
      the refugees' quests 2 to 5 keep their things: `ashore.js` puts a
      quest item with `q.spot` there, and one without at the vault as
      before. The names are `SALTMARSH_SPOTS`.
    - Landing: below the tempered chain it says "Still too hot to land.
      The shipwright may know a way."; from it, it lands like any
      volcanic island. Ordinary retrieve quests, a refit's fitting and
      Sable's rematch on the board skip it.
    - Sable remembers: two lines when the tow runs out (rival), two more
      in port (friend), in `rival-text.js` (`AFTERMATH`). Wording approved
      2026-12-05.
    - `hazards.js`: a pool of lava can be a box in plan with a floor.
    - No crabs, gulls or flower; no new theme (the volcanic cue, by
      biome).
    - `node tools/check.mjs saltmarsh` holds it to its limits and walks
      it; `tidewake.debug.oldSaltmarsh('bell')` lands you on it; the
      gallery has `show=oldsaltmarsh` and the sheets `oldsaltmarsh-places`
      and `oldsaltmarsh-night`.
    - [x] The chest hidden (2026-12-06, the one follow-up left from the
      first playtest): it stood on a fifth roof in plain sight of the quay.
      Now it is in what is left of the net loft on the far bank of the
      stream, under the square's wall, down a stair from a breach at the
      west end of the wall by the harbour office. One coin in the breach is
      the hint. From nowhere on the way up, at eye height or 4.4 m over
      it, is there a clear line to it (`chestSight`, in the `saltmarsh`
      check, which also walks down to it and back up). The fifth roof keeps
      its coin and has 10 gold (`os-g5`). Saves: the chest is still
      `os-chest`, the old coins keep their ids, the hint's are `os-h0` and
      `os-h1`; the level stays `lv: 0`. Gallery: `at=breach`, `at=chest`
      (the loft, with the chest drawn), `at=fifth` (the old roof). See
      *Old Saltmarsh's chest* in [shipped-plans.md](shipped-plans.md).
    - Checked in the running game through the console: the landing line
      below the chain and the prompt with it; a test pilot through the
      game's own input from the strand to the bell in 47 s (all six
      lanterns, 51 coins on the way); falling in the lava and a cap
      crumbling both put you back at your lantern; a made-up quest item
      at each of the four spots, picked up by walking into it. Every
      place in the gallery looked at by day; two of the nine night
      cells.
    - **The join with 13.3a**, run through the console on the two
      branches merged: each of quests 2 to 5 taken from New Saltmarsh's
      real board, its item waiting at its own spot on the level, picked up
      by walking into it, carried back and handed in (the count going 1 to
      2, 2 to 3, 3 to 4 and 4 to 5). A story card after a hand-in holds the
      game still until it is closed, which is as everywhere.
    - **Played by hand** on 2026-12-05. What came back: **the chest is not
      very hidden** (on its fifth roof it is in plain sight from the quay).
      A follow-up is written in the plan: *Follow-up: hide Old Saltmarsh's
      chest* in [feature-plan.md](feature-plan.md).
- [x] **Phase 14, port towns:** every port becomes a full town seen from
  the sea, in the style of its part of the world (British in the north,
  Spanish Caribbean in the south, a fishing village in between), each with
  one feature of its own (a clock tower, a lantern stair, a bull ring,
  windmills…), and windows and lanterns that light at dusk. Designed
  2026-11-29. Four PRs, 14.1–14.4: see *Phase 14* in
  [shipped-plans.md](shipped-plans.md).
  - [x] 14.1 The system, and Port Haven
    ([#86](https://github.com/James-Thibaudeau/tidewake/pull/86), built
    2026-11-30). Its design is *Phase 14.1* in
    [shipped-plans.md](shipped-plans.md).
    - **Port Haven is a town:** 47 buildings (a tavern and two net lofts
      on the quay, four rows of three, houses, tall houses and cottages up
      the hill, a chapel), a stone quay with lanterns and bollards, a main
      street up the pier's own line to a square with a market cross and
      stalls, the **clock tower** (23 m, a lit face on each side, hands
      that tell the game's hour) at its head, **Grandma's cottage** alone
      on the hill with its garden and the one window that is lit every
      night, and the **slipway's lot** held free beside the dock for
      Phase 10.3. Fishing boats lie along the quay and on the beach,
      chimneys smoke with the wind. The other eight ports keep their huts.
    - **How:** `town-styles.js` (the table of ports, the home kit as
      data), `town-layout.js` (where everything stands), `town-shapes.js`
      (the town as triangles; all three pure) and `sea-town.js` (draws
      them). `buildPort` hands a port with a town over; the pier, the
      dock, the lighthouse and its lamp are as they were. Nothing is
      saved, and no island, dock or treasure moved.
    - **Measured first**, on Low at 1280×720: today's Port Haven was
      about 150 draws and 470,000 triangles in 2.1 ms a frame, the five
      huts 10 draws and 560 triangles of it. The budget is set from that
      (`TOWN_BUDGET`: 16 draws and 30,000 triangles up close, 14 and
      24,000 on Low, 5 and 6,000 from far off).
    - **What it costs**, town against huts in one session on Low, ms a
      frame (twice each):

      | View | Huts | Town | Draws | Triangles |
      | --- | --- | --- | --- | --- |
      | 250 m out, by day | 2.06, 2.13 | 2.20, 2.14 | 163 → 162 | 471,077 → 486,801 |
      | Off the pier's end, by day | 2.04, 2.02 | 2.06, 2.08 | 162 → 161 | 469,023 → 484,747 |
      | Docked | 1.94, 1.89 | 1.86, 1.86 | 179 → 178 | 355,043 → 370,767 |
      | Off the pier's end, at night | 2.03, 2.10 | 2.03, 2.04 | 166 → 166 | 469,623 → 485,347 |

      No difference that can be measured (the done-when allowed 1 ms).
      The town is 12 draws and 26,800 triangles up close by count (10 and
      20,600 on Low), 4,500 from far off; about thirty trees stand aside
      for it, which is why the draws don't rise. Building the island as
      it streams in takes 8–12 ms with the town against 3–4 ms with huts,
      once. Not measured on High or on a phone.
    - **Check:** `node tools/check.mjs towns` (what it holds a town to is
      listed in shipped-plans.md).
    - **Tools:** the gallery's `town` subject (`at=quay|street|square|
      feature|light|cottage|slipway|beach`, the views `deck`, `crow` and
      `chart`, `low=1`, `lod=mid|far`, `ship=<tier>`) and the sheets
      `towns`, `town-places` and `town-far`.
    - Looked at in the gallery one cell at a time, full size: all 3 cells
      of `towns`, all 24 of `town-places` (every place by day and by
      night, and the quay with a tier 4 ship for scale), and 7 of the 12
      of `town-far` (the other five are the same pictures on the other
      quality; all 12 draw without a warning). Driven in the game on Low
      and on High: sailing in by day and at night, docking (the camera
      behind the port menu shows the town), and the title screen.
    - **How it differs from the plan:**
      - **Nothing is instanced.** Every building is written into one
        batch in its own colours: two draws for all of them, where
        instanced templates would be sixteen.
      - **Rows follow the hill's contours**, and the square squares up to
        the pier. Port Haven's dock stands on a sharp point, so the town
        wraps round it: houses to either side face their own shore, up
        to about 40° off the way you sail in.
      - **The deck and crow views use a long lens**, so the town is as
        big in a sheet's cell as the game's own lens draws it across a
        1280 px screen. Through the game's lens at 400 m a cell showed a
        town 100 px wide.
      - **Late at night two lit windows in five go dark again.** The plan
        only had them come on. It is what makes Grandma's window the one
        that is lit "whatever the hour".
      - **A third pure module**, `town-shapes.js`, so the check can count
        the real triangles. The features are templates in `town-styles.js`
        for now; `sea-town-features.js` waits for one that moves.
      - `towns-low` and `town-kits` are not built: `town-far` shows one
        port on Low, and one kit has nothing to stand beside.
    - **Not done:** washing and flags that fly, gulls over the quay
      (4.12's gull is in `ashore/critter-art.js`), a town's sounds. A port's cheer for a firework is still
      only a sound; the launch's finale (10.4) can be fired from
      `layoutTown(I).square`.
  - [x] 14.3 The northern ports, and the two home ports left (built
    2026-12-02). Its design is *Phase 14.3* in
    [shipped-plans.md](shipped-plans.md).
    - **Five more towns:** Saltmarsh Harbor (47 buildings; the **bell
      tower** on the square, **salt pans** on the beach flats), Driftwood
      Landing (51, in grey timber; the **upturned hull** at the water's
      edge, **houses on piles** along the beach with a boardwalk over the
      surf), Northwatch (37;
      **the fort and the great light** on the headland, its lamp at 25.6 m),
      Coralgate (42, pink coral stone; **the gate** astride the foot of the
      pier, the pier and main street through its arch) and Frostharbor
      (43, tarred timber under snow; **the longhall** on the hilltop, its
      fire baskets lit day and night). Three ports keep their huts.
    - **How:** the northern kit in `town-north.js`, the five features in
      `town-features.js`, what kits share in `town-bits.js` (all pure).
      `layoutTown` now knows the headland, the foot of the pier, the
      hilltop and the shallows as feature sites, and three footings
      (ground, the water's edge, piles). A kit that draws its own
      lighthouse hands its lamp to `buildPort`, which puts the glow and
      beam there.
    - **Northwatch is temperate** (decided before this PR): set after the
      world's `rng()` calls; `tools/world-baseline.json` has the change and
      nothing else moved. Its palms are now broadleaves and pines, the
      sea's music near it is temperate's, and the chart draws it in
      temperate green.
    - **What it costs**, by count (the check holds every town to the
      budget at every distance, on High and on Low):

      | Port | Buildings | Up close | On Low | From far off |
      | --- | --- | --- | --- | --- |
      | Saltmarsh Harbor | 47 | 12 draws, 25,928 | 20,307 | 4,230 |
      | Driftwood Landing | 51 | 12, 25,798 | 20,212 | 5,614 |
      | Northwatch | 37 | 12, 24,237 | 19,555 | 4,319 |
      | Coralgate | 42 | 12, 28,232 | 22,703 | 5,028 |
      | Frostharbor | 43 | 12, 26,968 | 21,725 | 4,408 |

      In a frame, once, on High at 2048×1536 in a hidden tab, 250 m off
      the pier at night: Coralgate's town 4.98 ms, Lanternfall's huts
      4.93 ms. Different islands, so only a sign that nothing is badly
      wrong; not measured on Low or on a phone.
    - **Check:** `node tools/check.mjs towns` (what it now also holds is
      under *Phase 14.3* in shipped-plans.md); the `eruption` group lays
      out Saltmarsh's real town where it used to imagine huts.
    - **Tools:** the gallery's `town` takes `at=pans` and `at=stilts`; the
      new subject `kit` (`show=kit&port=Coralgate`) stands a kit's
      templates side by side beside a tier 1 and a tier 5 ship; new sheets
      `town-kits` and `towns-low`.
    - Looked at in the gallery: `towns` (all 18 cells), `town-far` for
      each new port, `town-places` for Driftwood Landing, `town-kits`,
      `towns-low` and `saltmarsh` (the eruption subject's town and dock
      now show the new town); each feature close up by day. Driven in the
      game by console: each town builds as the boat comes near, and
      Northwatch's great light glows at the top of its tower at night. The
      boat, driven at each of Driftwood's houses on piles and the hull at
      full speed, runs aground 1–2.5 m short of their fronts; the docked
      camera at Coralgate, turned all the way round, never ends up inside
      a building. Sailed into and docked at by hand (2026-12-02), after the
      fixes below.
    - **Found by playing it** (the PR's first review): the docked camera
      sat inside Coralgate's gate, and boats sailed through Driftwood's
      houses on piles. The camera now pulls in in front of a building
      (`armClear`), and nothing in a town stands over water a boat can
      reach (`AGROUND`): Driftwood's row moved to the water's edge along
      the beach either side of a shorter quay, and the gate 2 m up the
      quay. *Phase 14.3* in shipped-plans.md says how.
    - **How it differs from the plan:**
      - **Driftwood Landing has five rows, not six**: at six it came to
        32,500 triangles up close and 7,300 from far off, over the budget.
      - **Driftwood's houses on piles stand at the water's edge, not over
        the shallows**, so boats can't sail through them, and its quay is
        32 m long so they can line the beach either side of it.
      - **The longhall is 12.4 m tall** and on the hilltop, so it stands
        over the town by its place, not its size; the plan's 15–30 m is
        met by its length (29 m).
      - **Coralgate keeps a lighthouse of its own** beside the gate, and
        Frostharbor beside the longhall: the northern kit's. Only
        Northwatch's feature is its light.
      - **Nothing new moves**: the flags and the fire baskets' flames are
        still (the plan's "what moves" waits for Windrest's mills).
  - [x] 14.2 The southern ports (built 2026-12-02). Its design is
    *Phase 14.2* in [shipped-plans.md](shipped-plans.md). Every port now
    has its town.
    - **Three more towns**, in whitewash and pastel stucco under low
      terracotta and flat roofs, with iron balconies, arcades, palms in
      tubs and stalls on the quay: Lanternfall (39 buildings; **the lantern
      stair**, a white chapel with a blue dome on a terrace at the top of a
      stair that runs from the quay up through the plaza to its door,
      strings of paper lanterns across it every 2.6 m: 224 lanterns, the
      brightest port at night), Brightwater (39, ochre; **the bull ring**,
      a round arcaded arena 20 m across on the hilltop, flags round its
      rim, sand inside and nothing staged in it) and Windrest (46, all
      whitewash and blue; **the windmills**, five white mills along the
      ridge whose sails turn with the wind: the first thing in a town that
      moves).
    - **How:** the southern kit in `town-south.js` (pure), its three
      features in `town-features.js`. `layoutTown` knows the last two
      feature sites, the `line` (the main street a stair, in two flights,
      hung with lanterns) and the `ridge` (the mills along one contour).
      A feature may set its own `plinth`, `sink` and `level` where a
      house's rules don't suit it. Paper lanterns are lit like a lamp's
      glass, in their own colours; lanes elsewhere in a southern town get
      smaller strings of them too. `sea-town.js` turns the mills' sails.
    - **What it costs**, by count (the check holds every town to the
      budget at every distance, on High and on Low):

      | Port | Buildings | Up close | On Low | From far off |
      | --- | --- | --- | --- | --- |
      | Lanternfall | 39 | 12 draws, 28,341 | 22,509 | 5,659 |
      | Brightwater | 39 | 12, 26,940 | 21,728 | 4,972 |
      | Windrest | 46 | 14, 27,669 | 21,964 | 4,875 |

      In a frame, once, on High at 2048×1536 in a hidden tab, 250 m off
      the pier at night: Lanternfall 5.10 ms (its huts were 4.93 ms in
      14.3's reading), Brightwater 5.14 ms, Windrest 4.90 ms, Coralgate
      4.74 ms. Only a sign that nothing is badly wrong; not measured on
      Low or on a phone.
    - **Check:** `node tools/check.mjs towns` (what it now also holds is
      under *Phase 14.2* in shipped-plans.md).
    - **Tools:** the gallery's `town` takes `at=stair` and `at=mills`;
      `town-places` shows them; the kit subject and `town-kits` show the
      southern kit (the kit had crashed on a kit with mills: fixed).
    - Looked at in the gallery: each town from the deck by day,
      Lanternfall's also by night, the stair close up by day and night,
      the bull ring and the mills close up, and the southern kit beside
      the ships by day and night. Driven in the game by console: the
      towns build as the boat comes near, the mills' sails turn, and
      Lanternfall's stair shows as a column of light from the sea at
      night; no errors in the console. Played by hand and passed
      (2026-12-02).
    - **How it differs from the plan:**
      - **Five rows of houses**, not six, at Lanternfall and Windrest: at
        six they were over the budget up close and from far off.
      - **The bull ring is 20 m across and 7.8 m to its rim** (first
        drawn 23 m across), on a levelled floor, and may stand a little
        to one side of the pier's line: Brightwater's hill falls away
        either side of that line, and a bigger ring couldn't stand on it.
      - **The chapel and the ring stand on plinths of up to 6 m** (a
        house's is 3.4): Lanternfall's hilltop is narrow.
      - **The mills are 15.5 m apart** along their contour, so their
        sails never cross.
      - **Paper lanterns have only a front and a back**: with four sides,
        Lanternfall was over the budget from far off.
  - [x] 14.4 The features on the chart (built 2026-12-03). Each port's
    feature is a small picture on the sea chart and the minimap once the
    port is discovered, as the landmarks' are: `ui/port-pictures.js`
    (`PORT_PICTURES`, one per feature in `PORTS`, and `portPictureKey`).
    - **Where:** beside the anchor, on the side towards the island's
      middle, never over it; the island's name moves up to clear it.
      Slightly smaller than a landmark's (10 px at the least, against 11).
    - **After the eruption:** New Saltmarsh shows its camp (two tents and
      a cook fire, `camp`), Old Saltmarsh keeps the volcano and no port
      picture. It follows `I.camp`, so old and new saves get the right one
      (`movePort()` marks Saffron Reach discovered).
    - **Checked:** `towns` holds every feature to a picture and the camp
      to its tents. Seen in the browser by day and night, on the chart
      and the minimap; undiscovered ports show only their anchor.
    - **The lights' streaks on the water** were not held back: 14.1 built
      them, so nothing was left.
    - **Still open from the phase (ideas, in no PR):** washing and flags
      that fly with the wind, gulls over the quay, a town's sounds.
- [x] **The ridge walk (an easter egg):** Madeira's PR1 mountain path,
  built from real map and height data, as the level on Spindle Highlands:
  a walk above a sea of cloud down the Stairway to Heaven, with a couple
  of easy hops, a welcome sign,
  its own hat (the barrete de orelhas), and a report to the cartographer
  at Port Haven that puts it on the chart. Secret until found. Designed
  2026-11-30. Five PRs, Ridge 1–4 and 2b: see *The ridge walk* in
  [shipped-plans.md](shipped-plans.md).
  - [x] **Ridge 1, the data** (#93): `tools/bake-ridge.mjs`
    fetches the real route (OpenStreetMap relation 2235102) and the heights
    round it (Terrain Tiles) and writes `src/ashore/ridge-data.js`;
    `ridge-layout.js` reads it; `node tools/check.mjs ridge` holds it to the
    PR1; the gallery shows it (`gallery.html?show=ridge`, sheet
    `ridge-data`); the credits are in the README. Nothing in the game
    changes yet. *What Ridge 1 found* in the plan has the numbers: 307 m of
    path, 71 s at a walk, the Stairway to Heaven 31 m long.
    - The heights are 30 m a sample, so the path's short climbs come from
      mappers' step counts, and which flight is the Stairway is a reading
      of the map.
  - [x] **Ridge 2, the level** (#94): landing on Spindle
    Highlands is now the walk. `ashore/ridge-layout.js` (pure) lays it out
    on the data, `ridge.js` builds it and `ridge-art.js` draws it;
    `ashore.js` picks it by the island's name (`SECRET_LEVELS`). From the
    beach under the cloud: a zigzag up the south face, the welcome sign on
    Pico do Areeiro, the Ninho da Manta on a spur (the chest), the Stairway
    to Heaven (61 steps on a blade, railings both sides), Pedra Rija's
    stepping stone, four tunnels, a fallen boulder, a scramble to gold
    below Pico das Torres, the Casa de Abrigo, Pico Ruivo (gold, and
    "Climb down to the beach"). 417 m from the beach, about 100 s at a
    walk. `node tools/check.mjs ridge` holds the layout to the plan's
    limits and walks a test climber the whole way, the spur and the
    scramble. Gallery: `show=ridge&at=<place>`, sheet `ridge-places`.
    *What Ridge 2 built* in the plan says where it differs from the plan.
    - **Rough, for Ridge 4:** the mist over the zigzag is flat sheets you
      can see the edges of; a tunnel is not dark inside and its rock is
      blocky; the walk is short of the plan's three to four minutes.
    - The chest gave what any island's chest gives until Ridge 3.
  - [x] **Ridge 2b, the look** (#96; designed after
    playing Ridge 2, *After playing it: the look* in the plan, and *What
    Ridge 2b built* for where it differs):
    - Tunnels are a rib of the mountain with a liner through it and stone
      arches at the mouths, not stacks of boxes.
    - Railings only where a slip costs you, in runs with rails that follow
      the slope: 128 m along the path in 6 runs, from about 180 m.
    - The radar station on Pico do Areeiro: the panelled ball on its tower,
      a low building, a mast, a wall and a fence.
    - The cloud (`ashore/ridge-cloud.js`) is a rolling sea with no edge,
      billows where it meets the mountain, and fog when you are in it.
    - The cloud lies at 29 m: the peaks stand above it and 65 m of the path
      goes under it, with lanterns that burn by day. Lost in it means in
      it and 8 m from any paving for a moment.
    - The ground's colours, heather in drifts, paving in flags, the hut.
    - Gallery: `at=dome|lookback|incloud`, sheet `ridge-look` (the eight
      pictures that say whether it looks finished).
    - **Over budget:** about 5 ms a frame at Pico do Areeiro on High, from
      about 3. Low was not measured.
  - [x] **Ridge 3, the reward** (designed in the plan; *What Ridge 3 built*
    says where it differs):
    - **The barrete de orelhas** is in the chest at the Ninho da Manta: a cone
      of knitted wool with a tassel, a band of diamonds in the colour's dark
      partner, and ear flaps with ties. It takes any colour, like the other
      hats (decided 2026-12-01). A chest already opened in Ridge 2 comes back
      until you have it.
    - **`secret` styles** (`cosmetics.js`, `listed`): not at the Tailor, not
      even locked, until you own one.
    - **The report:** standing on Pico Ruivo (`level.report`, run by
      `ashore.js`) shows "The PR1, walked" and starts a report to the
      cartographer at Port Haven (`reports.js` `walked`), which keeps.
      Docking there pays **200 gold** (decided 2026-12-01) and puts the trail
      on the chart. Each walk after that is counted.
    - **Hidden until told** (`SECRETS` and `revealed` in `sightings.js`):
      the log's card ("The PR1", walked n times), the chart's and the
      minimap's picture of the trail (`ui/landmarks.js`), and a radar dome on
      Spindle Highlands' peak at sea (`sea-ridge.js`, shown through the
      streamer's `env.ridge`). `world.js` gives the island `secret` and
      `landmarkAt` by name (`SECRET_ISLANDS` in `config.js`), with no `rng()`.
    - `node tools/check.mjs ridge` checks the report spot, the chest and that
      the secret holds before the report and shows after. Gallery: the
      barrete on `hats`; `show=island&name=Spindle Highlands&at=dome&reported=1`,
      sheet `ridge-reward`. `debug.ridge('ruivo' | 'nest' | 'told' | 'forget')`.
    - Played in the preview: Pico Ruivo → banner and report; the chest → the
      barrete; docking at Port Haven → 200 gold, the chart's trail, the log's
      card, the dome from the deck, the Tailor listing the hat; 'forget' hides
      them all again.
    - **Polish after playing it** (same PR):
      - The hut's roof sits on its walls: it is sized from its own bounding
        box, and its chimney stands by the ridge.
      - The tunnels' mouths are an arch of cut stone (`tunnelLiner` in
        `ridge-art.js`): wedge voussoirs on the curve of the vault, a deeper
        keystone, quoins up each side in long and short, standing a little
        proud of the face. The lamps hang beside the mouth. Gallery:
        `show=ridge&at=mouth&view=spot`, also on `ridge-places`.
      - The cloud (`ridge-cloud.js`) is heaped: billows of noise lift the
        top, and it is lit in three toon bands by the real sun and sky, with
        creases between the heaps, so it changes with the hour and the
        weather. Below it, it is grey.
      - No hole in the cloud as you climb out: the parting disc is gone (its
        edge drew an ink line). Instead, cloud between the eye and you fades
        in a narrow cone, only where it lies above your feet, and the fog
        thickens the deeper you are. Seen in still frames from the zigzag
        out of the cloud and from above at noon, sunset, night and
        overcast.
      - The cloud costs about 0.3 ms more a frame at Pico Ruivo on High
        (4.85 ms against 4.55, 2048×1536, effects on).
  - [x] **Ridge 4, the polish** (`feature/ridge-polish`; after walking it,
    *What Ridge 4 built* in shipped-plans.md):
    - **Stuck on the steps:** walking up a flight at an angle stopped you
      at the riser until you turned. Step-up (`tryStepUp`, `controller.js`)
      now reaches past a riser by as much more as it is slanted to you.
      `node tools/check.mjs ridge` walks into every step at 35° either side:
      220 of 984 stopped you before, none now. This helps steps on every
      level, not only the ridge.
    - **Flicker on the path and at Pico do Areeiro:** faces drawn on top of
      each other (slab against slab, kerb and flags, the plaza and landings
      against the ground). Neighbouring slabs, railing bars and the plaza
      now keep a few millimetres apart, and the ground under paving is cut
      to the paving's floor. The cloud's billows cast no shadow any more
      (`userData.noCast`, read by `fx.js`); they moved, so the shadows on
      the summit crawled. Seen still in the gallery.
    - **The welcome sign stands beside the path**, downhill, turned half to
      you as you come up, with a collider; `ridge-validate.js` checks it
      is off the paving. The board is laid out again.
    - **The ground has texture** (`ridge-ground.js`): sand ripples; turf
      with clumps, heather drifts, tufts, broom, lichen and bare red earth
      where it steepens; rock in beds that follow the height, with cracks
      and scree. About 0.07 ms a frame.
    - **Dawn and night:** a red light on the mast that blinks, the windows
      of the station's low building and of the hut lit (the hut's window is
      now in the end wall you walk up to). Gallery: `light=dawn`, sheets
      `ridge-dawn` and `ridge-night`.
    - **Footsteps on paving:** a `paving` surface, a heel and a toe scuff,
      level with stone when measured offline.
    - **Frame time:** Pico do Areeiro on High 3.2 to 3.8 ms, Pico Ruivo 3.6
      to 4.4, the saddle in the cloud about 3.2; Low 0.6 to 1.0 (the
      development Mac). Ridge 2b's 5 ms at Areeiro no longer reproduces.
    - **Stuck by the Ninho da Manta** (found walking this branch; there since
      Ridge 2b): where the path turns and climbs past the nest, stepping off
      to the left put you in a slot at the foot of the bank, too steep to
      stand on (so no jump) and walled by the lower leg's paving, 0.9 m up.
      Where two legs of the path run close, the ground between them is now
      graded straight from one's paving to the other's (`pinch` in
      `ridge-layout.js`). `node tools/check.mjs ridge` walks off the path
      1,680 ways and checks that wherever you stop, you can get out: it
      found that one spot and no other.
    - **Not built:** the race with Sable (it was a maybe).
    - **Known:** the gallery's `at=boulder` shows only rock (the boulder
      lies under the cloud by a tunnel mouth; it did on main too).
- [x] **Phase 15, coming home:** reasons to come back to Port Haven. You
  tell Grandma what you've seen and she tells you about him; you press a
  flower from every island for her; and you find his old crew in the port
  towns and bring them home for his ship's launch. Design in
  [shipped-plans.md](shipped-plans.md#phase-15-coming-home).
  - [x] 15.1 Grandma's porch (`feature/grandmas-porch`). A Grandma tab at
    Port Haven, from the first dock after Journal I. Each dock there is a
    visit: a line if you've been away three days or more, up to three pieces
    of news with her answers ("The rest can wait"), and with nothing new one
    of his stories. Looking at the tab is telling her; its badge counts
    what's waiting, and the first time there's news it opens by itself.
    - **The news** (`home-news.js`): 30 kinds the game makes today (the
      journals, sea events, Sable's chapters, the eruption, the first wreck,
      rogue wave, finest hull and grand finale, and the five landmark walks,
      counted when the landmark's chest is opened), worked out from the save
      so nothing is missed. Four more are written and wait for what makes
      them (Moon Island's walk; Phase 16's castaways and pen pal). The
      northern lights' line went live with 16.1, which makes 31.
      Rogue waves and finales aren't otherwise saved: `rogue` and `finale`
      events note them in `state.home.noted`. Not told: the ridge walk,
      flowers and crew (15.2 and 15.3 write their own).
    - **Her words** (`home-text.js`, also in
      [grandma-text.md](grandma-text.md), approved 2026-12-03): every line
      is short, plain ASCII, and names nobody.
    - **Her gifts**, knitted (`source: 'grandma'` in `cosmetics.js`): a
      bobble hat in your sail's colour at 5 told, wool socks at 15, a
      fisherman's jumper at 24, her shawl when you've told her everything.
      "Put it on" from the card.
    - **From the sea:** a lamp burns in her cottage window every night
      you're away and is out the night you dock (`sea-town.js`, the cottage's
      first pane). After two days or more away she's at the end of the pier
      when you sail in, turns to face you and waves. She is an explorer like
      Sable, dressed from the wardrobe (`GRANDMA_PROFILE`: silver curls,
      jumper, skirt, wool socks and her shawl, a scarf once she's given it
      you); the gallery shows her with `profile=grandma`.
    - **Saves:** `state.home`; an old save has heard everything that already
      happened but the three newest, so an old captain gets one full visit
      (and the bobble hat), not forty cards. `check.mjs home` holds the
      lines, the news order, the gifts and the migration.
  - [x] 15.2 the pressed-flower book (`feature/pressed-flowers`). One flower
    grows on every island you can land on (99 in the world): by biome (sea
    thrift, sea campion, hibiscus, fireweed, arctic poppy), one of its own on
    each landmark (forget-me-nots, rock samphire, a water lily, mountain
    heather, purple saxifrage) and a moonflower on Moon Island. None on ports,
    the ridge walk or Tumbledown Key. "Pick the sea thrift": the explorer
    kneels and picks it, it rides in your hat band (never lost in a wreck)
    and Grandma presses it the next time you dock at Port Haven, with a card
    of her own. *Your Book of Pressed Flowers* is a page in the journal's
    Grandfather's Journals tab, one leaf a flower (its picture, the island,
    the day), counted against his 60; a pressed island gets a small flower by
    its name on the chart. It glows faintly at night. Rewards: a buttonhole
    at 10 pages (the Tailor), a pressed-flower emblem at 25 (the paint yard),
    *Keeper of the Book* once every kind is in it, and a garland for the bow
    at 61, more than his ("Well. Don't tell him."). Design and how the build
    differs: [shipped-plans.md](shipped-plans.md#phase-152-the-pressed-flower-book).
    - **Where it grows:** beside the path on easy islands, up a side branch
      on medium ones, by the summit on hard ones; never asks for a jump the
      island didn't. Placed after the crabs and gulls with dice of its own, so
      every island lays out as before.
    - **Saves:** `state.home.flowers` (it was already in 15.1's record);
      a page keeps the day it was picked. `check.mjs flowers` climbs the test
      climber to every flower in the world, on generated islands by every
      plan and on the five landmarks.
    - **Tested in the game:** picked on Wren Island, through a wreck and a
      reload, pressed at Port Haven (the porch card, the book page, the
      chart's mark). The gallery has `show=flower` (`kind=all`, `explorer=1`),
      the `pick` pose and a `flowers` sheet (all eleven by day and night).
    - **Not built:** a flower on Tumbledown Key (it isn't in the design's
      table).
    - **Not done:** Grandma's new lines (`FLOWER_TEXT` and the four
      `flowers:*` news lines) are a first draft, not approved.
  - [x] 15.3 the old crew (`feature/old-crew`). Once the restoration opens,
    Grandma gives you six midwinter cards on the porch: his old crew, each
    marked on the chart at their port. At that port's Quest Board their card
    is under its own heading; say you'll help and their favour is an ordinary
    quest (no slot, no gold, never lost in a wreck), handed back to them:
    Hattie's peppers (Brightwater), Bram's iceberg (Northwatch), Wren's
    dolphins (Windrest), Chips's timber (Driftwood Landing), Ingrid's island
    in the far north (Frostharbor), Pip's parcel to Grandma (Coralgate). Then
    their story about him on story cards and on *The Crew* page (the
    journal's Grandfather's Journals tab), a keepsake for the wardrobe, and
    they stand on his ship's deck whenever you sail her (and by the ways at
    the launch). Design and how the build differs:
    [shipped-plans.md](shipped-plans.md#phase-153-the-old-crew).
    - **Saves:** `state.home.crew`; favours are `crew:<id>` quests.
      `check.mjs crew` holds the six to real ports (before and after the
      eruption), every favour finishable in the game's world, keepsakes,
      words, looks and old saves.
    - **Not built:** Chips at the slipway during 10.3's stages.
    - **Not done:** every word in `crew-text.js` and the two new lines of
      Grandma's are a first draft, not approved.
- [x] **Phase 16, more of the living sea:** the northern lights over the
  cold north at night, a castaway on a sandbar to carry home, and a pen
  pal at Lanternfall who answers the bottle note. All three are in
  [shipped-plans.md](shipped-plans.md).
  - [x] 16.1 the northern lights (`feature/northern-lights`). On a clear
    night in the cold north the sky lights up: curtains of green that fold
    and drift, violet at their tops, for about three minutes. Nothing to do
    but look. Design and how the build differs:
    [shipped-plans.md](shipped-plans.md#phase-161-the-northern-lights).
    - **When** (`sea-aurora.js`, numbers in `AURORA` in `config.js`): a sea
      event of a new sort, with no place on the sea (`EVENTS.aurora.sky`).
      Only in the cold north, after dark, in clear or breezy weather; weight
      0.8 (an iceberg is 1.2). When a clear night falls up there the
      director looks within 20 to 50 s, and that look is the lights six times
      in ten, so about two northern nights in three have them. It swells for
      30 s, ripples, and fades in 25 s; cloud, rain, fog, dawn or sailing
      south fade it early. It is seen once it is half bright, and nothing
      else is rolled while it's up.
    - **The sky** (`sky.js`, `uAurora`): three curtains on High, two on Low,
      green at the foot and violet at the head, with rays and gaps that
      drift. They dim the stars behind them, hide behind cloud, and on High
      feed the bloom pass.
    - **The sea** (`ocean.js`, `uAurora`): green on the water that mirrors
      the northern sky, and the wake glows green, fainter than in the bloom.
    - **Ashore:** the lights stay up when you step ashore, and can begin
      while you're ashore on a cold island (levels borrow the sea's sky).
    - **Music:** a colour, like rain and night, over whatever the night is
      playing: a slow celesta arpeggio and a pad of warm strings (`SKY` in
      `music/score.js`), in the cue's own chords, through the rests too. On
      Low, the celesta alone. Measured offline over seven cues (the cold
      sea's, the Reach, Frostspire from the sea, a cold island ashore, plain
      sea): 0.4 to 1.1 dB louder than the same cue at night, all within
      0.8 dB of each other, no clipping; in the rests the bed comes up 3 to
      7 dB and stays 5 dB under the tune.
    - **Told and earned:** a naturalist at the nearest port pays 100 gold for
      the first report (stale after 2 days). The third sighting gives a sail
      cloth for the paint yard, *Northern lights*, green at the foot into
      violet at the head (a new cloth pattern, `fade`). Grandma has her line.
      No bounty is posted for them.
    - **Tools:** `tidewake.debug.sea('aurora')` (it makes a clear night in
      the cold north first); gallery subject `aurora`
      (`at=north|wide|side|south`, `k`, `low`, `ship`) and sheets `aurora`
      and `aurora-swell`; the jukebox's *Northern lights* tick
      (`jukebox.set({ aurora: true })`); `node tools/check.mjs aurora`.
    - **Frame time:** no difference that can be measured with the lights up
      (5.3 to 6.2 ms a frame on High either way, the development Mac).
    - **Saves:** nothing new; `sightings.seen.aurora` as for any sighting.
    - **Known:** Frostspire keeps the small curtains of its own that hang
      over the spire every night (`sea-spire.js`); on a night of northern
      lights both show.
  - [x] 16.2 castaways (`feature/castaways`). Somebody waving from a
    sandbar in the middle of the sea: slow down, take them aboard, carry
    them home. Nobody is ever left behind.
    - **When** (`EVENTS.castaway` in `sightings.js`, numbers in `CASTAWAY`
      in `config.js`): temperate or tropical water, by day, in clear, breezy
      or cloudy weather; never in rough water, not before Journal I, and not
      while somebody is already aboard. Weight 0.5. Placed like the bottle
      but further off (170-300 m, 60 m clear), on the director's own dice.
    - **The sandbar** (`sea-castaway.js`, its phases `CastawayEvent` in
      `castaways.js`): a low spit 10-14 m long, just clear of the swell, foam
      round its edge, a driftwood post with a red shirt flapping, a fire with
      a curl of smoke in the afternoon, and the castaway waving both arms and
      jumping. The sand is a soft stop: the boat runs aground and stops, no
      harm done (`bump(…, 'sand', 0)`). Within 16 m and slow: *Take them
      aboard*; they wade out and stand forward of the helm (the goat at the
      bow) for the trip. When it's over the tide covers the sand.
    - **Nobody left behind:** sail on, time out (4 minutes), or the director
      clears the sea, and a fishing boat comes in from the far side, takes
      them off and sails away, with a toast. Dropped mid-way (docking, a
      wreck, going ashore), the toast still comes (`rescue.ended`). The
      director's call for Sable waits while you are within 220 m, so a
      meeting never takes them from under your bow.
    - **Carrying them home** (`rescue.js`): a quest like a report, no
      side-quest slot, never stale, marked on the chart at their port; they
      stay aboard through a wreck and a reload. Dock there (or wash up there
      after a wreck) for a card: thanks, 80-150 gold, the fisherman's cap.
      The roster in order: the birdwatcher (Windrest), the goat (Driftwood
      Landing), the newlyweds (Lanternfall), the mapmaker (Northwatch), the
      fisherman (Brightwater), the hermit, who stays and gives you a letter
      for Coralgate (a fishing boat takes him off anyway); then a plain
      fisherman, round seven ports. The fifth rescue earns the cork lifebuoy
      emblem for the paint yard. Grandma's line is live (`seen:castaway`,
      news once you have brought one home).
    - **Saves:** `state.sightings.rescue = { next, aboard, saved }`, filled
      by `migrate()`; `aboard` is `{ who, port, day }`.
    - **Tools:** `tidewake.debug.sea('castaway')` (makes it a clear day);
      gallery `show=sealife&kind=sandbar&who=…` (`fire=1`), `kind=fishing`,
      `kind=goat`, sheet `castaways`; `node tools/check.mjs castaway`, and
      the castaway's weights in `sea`.
    - **Built differently from the plan:** the words are their own file,
      `castaway-text.js` (`story-text.js` was already over 600 lines); the
      sandbar is `sea-castaway.js`, not `sea-wonders.js` (near 500 lines),
      and the game's side `rescue.js`, so `castaways.js` stays pure. The
      plan's save has a `saved` count beside `next` and `aboard`, for the
      lifebuoy. The hermit's line from the plan is his card; the fisherman's
      cap is a new hat (`hat:fisher`, a knitted watch cap).
  - [x] 16.3 the pen pal (`feature/pen-pal`). The note in the bottle (now
    the first note there is) asks you to write back, and you can.
    - **Writing back** (`pen-pal.js`, rules in `pen-pal-rules.js`, words in
      `pen-pal-text.js`, numbers in `PENPAL` in `config.js`): a card on the
      Quest Board at any port offers three things to tell, your newest news
      first (Grandma's news keys, as topics), none twice; your letter is
      written for you in two lines, and goes over the side in a bottle a few
      seconds after you set sail.
    - **The answers:** two days later the director's next bottle is Ollie's,
      and bottles are three times as likely while one is due. Ollie answers
      what you told them and asks something new: six letters (saving up for a
      boat, learning to swim, a birthday, the sea at night), each one counted
      on the *Pen pal* card in the Sightings log.
    - **The meeting:** the sixth asks you to Lanternfall at night (a quest on
      the tracker). Dock there after dark: two cards at the top of the lantern
      stair, and Ollie's drawing of your ship, an earned flag at the paint
      yard (`flag:drawing`, drawn in crayon by `boat/marks.js`). By day a
      toast says to come back after dark. Grandma's two lines are live
      (`penpal:wrote`, `penpal:met`).
    - **Saves:** `state.sightings.penpal = { read, stage, topic, due, told }`,
      filled by `migrate()`. An old save that had read the Lanternfall note
      (three notes or more, in the old order) gets the card; one that read
      fewer gets the note next and no note twice.
    - **Fixed on the way:** the castaway had no picture for its Sightings
      card, so the Sightings tab threw and wouldn't open; it has one now.
    - **Tools:** `node tools/check.mjs penpal` (every topic has words or the
      line for anything, the six letters in order on their days, the meeting
      only at night, old saves and their notes, the boost touches only
      bottles, and every log card has its picture); `tidewake.debug.sea('bottle')`
      for a bottle. Played through in the game: the note, the card, the
      bottle over the side, a reload with the letter at sea, all six answers,
      Lanternfall by day and at night, the flag on the masthead, and an old
      save getting the card.
    - **Built differently from the plan:** see *As built (16.3)* in
      [shipped-plans.md](shipped-plans.md#phase-163-the-pen-pal): its own
      text file, `read` and `told` in the save, no throwing pose.
    - **Not done:** the letters are a first draft (Ollie's voice, the
      topics' lines).
- [x] **Phase 17, more ways to move ashore:** ladders you climb with the
  camera behind you and slide down, boulders you push into place to make
  a step or a bridge, vines you swing across on, and a run down a gully
  with a boulder on your heels. All four are built for any level and come
  together at Tumbledown Key, a new hand-built jungle ruin. Design in
  [shipped-plans.md](shipped-plans.md#phase-17-more-ways-to-move-ashore).
  - [x] 17.1 ladders, for any level: a level lists them (`level.ladders`)
    and `ashore.js` draws and runs them. Walk into a ladder's foot with the
    stick pointing at it and you take hold; up climbs at 2.4 m/s, down
    slides at up to 7 m/s and lands you on your feet, letting go of the
    stick hangs still, and jump kicks you off 1.5 m backwards (or to one
    side, to a ladder beside this one). A jump or a fall into a ladder
    catches it. At the head you climb over by yourself; from the ledge a
    prompt offers *Climb down*, and walking to the edge never takes hold.
    The camera comes round behind you, square to the wall, and stands back
    to show the ladder's head; up on the stick is always up. The explorer
    goes hand over hand from rung to rung, and slides with hands and boots
    on the rails. Three kinds: wood, iron rungs (frosted on a cold island)
    and rope, which sways until someone is on it. The rules are
    `ashore/ladders.js` (pure), the look `ashore/ladder-art.js`, the pose
    `explorer-ladder.js`; tuning in `ASHORE.ladder`, limits in
    `ASHORE.design` (no ladder over 8 m, a flat place 1.2 m deep at the
    head, nothing in the climber's way). No island has a ladder yet: that
    is Phase 18. They are on **the test level** (`ashore/moves.js`,
    `tidewake.debug.moves()`), which has seven and room to the east for
    boulders and vines. `node tools/check.mjs ladders` tries every ladder
    every way (see *As built* in [shipped-plans.md](shipped-plans.md)), and
    the test climber has a `ladder` step. Design moved to shipped-plans.md.
    Left for later: Sable on a ladder (when a raced island has one) and the
    gallery's `moves` subject.
  - [x] 17.2 boulders to push, for any level (built and played 2026-12-04,
    PR 117). A level lists them
    (`level.boulders`) and `ashore.js` draws and runs them. Walk into one
    from behind and keep pushing: after a quarter of a second, with the
    stick within 40° of along its groove, it rolls ahead of you at 1.6 m/s,
    and the stick is held to the groove's line so you don't slide off
    round it. Let go and it stops; there is no pulling; it doesn't move
    while you stand on it. A groove is one line or two with a bend, drawn
    as a worn strip with kerbs, and its end is the seat.
    - **A step:** the seat is at the foot of a wall 1.7 to 2.2 m tall (a
      jump climbs 1.55 m at most), marked by a ring of flags; with the
      boulder there, two hops.
    - **A bridge:** the groove runs off the edge of a gap (`edge`), marked
      by two kerb stones. Pushed that far the boulder goes on by itself,
      down to its seat, and sits level with the ground for good. You stop
      at the lip until you let go of the stick. A gap has to be more than
      a running jump: 5.0 m is the most one crosses, so the test level's
      are 5.6 m, with a stone 2 m across in the middle.
    - **Basalt into lava** is a bridge that hisses and glows for 4 s;
      **a block of ice** slides on to its groove's end by itself after one
      shove, and stops short of anyone standing in its way.
    - The rules are `ashore/boulders.js` (pure), the look
      `ashore/boulder-art.js`, the pose `explorer-push.js`; tuning in
      `ASHORE.boulder`, limits in `ASHORE.design` (`stepWall`, `boulderR`,
      `groove`, `grooveBend`). A boulder is a moving collider
      (`level.movers`, checked beside `collide.js`'s grid). The camera
      stands 1.1 m further back while you push. Nothing is saved: a new
      visit finds every boulder back at its start.
    - On **the test level** (`tidewake.debug.moves('b1')` to `'b4'`): a
      stone round a bend to a shelf, a millstone into a pond out to an
      islet, basalt into a channel of lava, a block of ice to a frosted
      shelf. `node tools/check.mjs boulders` tries every one every way,
      and the test climber has a `push` step and goes through all four.
    - Crabs and gulls keep off grooves (`clearGround`), and an island with
      a boulder gets no land race (Sable can't push one).
    - **Not done:** the gallery's `moves` subject (still left from 17.1);
      plates that open a door (not in this phase). Design moved to
      shipped-plans.md (see *As built* there).
  - [x] 17.3 vines, for any level (built 2026-12-04): a level lists them
    (`level.vines`) and `ashore.js` draws and runs them. Jump at a vine and
    you catch it (in the air, within 0.6 m of its lower two thirds) and slide
    to its knot. It swings with the speed you came with, and never less than a
    fair swing, which goes on for as long as you hang. The stick along the
    swing pumps it, up to 65° out; what you pumped dies away. Jump lets go,
    with the swing's speed and 2 m/s of lift. Up to three in a row, caught one
    from the other.
    - The camera comes round side-on when you catch one (on the side
      nearer the view you had), looks at the middle of the swing and
      stays side-on until you land. The stick as you held it when you
      caught on goes on meaning "the way I'm going" until you move it.
    - The rules are `ashore/vines.js` (pure), the look
      `ashore/vine-art.js`, the pose `explorer-vine.js`; tuning in
      `ASHORE.vine`, limits in `ASHORE.design` (`vine`, `vineChain`,
      `vineWindow`, `vineClear`). Vines save nothing.
    - On the test level (`tidewake.debug.moves('v1')` to `'v5'`): one
      over a creek 6 m across, one between two platforms over a 3 m
      drop, and three in a row over a mere. `node tools/check.mjs vines`
      holds every vine to its limits with the real controller (out of
      reach from the bank, caught by a walking and a running jump, at
      least 0.3 s to let go in every swing without touching the stick,
      every miss and every letting go ending in the water or on your
      feet) and the test climber has a `vine` step. Swung in the running
      game from the console: all five crossed, the chain caught vine to
      vine, pumping from 39° to 52° in 15 s with the stick held one way.
    - **Known:** a tapped hop at a walk falls short of a vine (a held
      jump, or a tap at a run, catches it). Design moved to
      shipped-plans.md (see *As built* there).
    - **Not done:** Sable on a vine (when a raced island has one); the
      gallery's `moves` subject (still left from 17.1).
  - [x] 17.4 the boulder run, for any level (built 2026-12-04, PR open): a
    level lists `level.run` and `ashore.js` runs it. Take the idol off its
    plinth and a boulder rolls out of the door behind you: forward is
    automatic, you steer across the gully, jump logs and gaps, duck under bars
    (S/Down, B on a pad, a duck button on a phone), go round rocks and pick up
    coins. A mistake is a stumble; two close together and the boulder has you
    (a fade, and you are back at the plinth, nothing lost). Through the gate
    it jams, and the idol is yours; the best tally is kept.
    - The rules are `ashore/run.js` (pure), the look `ashore/run-art.js`,
      the game's side `ashore/run-play.js`, the pose `explorer-run.js`;
      tuning and limits in `ASHORE.chase`. The record is
      `state.ashore[id].run = { done, best }`, filled when first needed.
      A level with a run gets no land race.
    - The test gully (`ashore/gully-layout.js`, `gully.js`;
      `tidewake.debug.run()`, and `run('auto')` for a test runner): 305 m,
      41 s, 20 rows of obstacles with one of everything, 88 coins.
      `node tools/check.mjs run` runs it every way.
    - The `run` cue: the main theme, fast, with drums. Measured within
      about 1 dB of the other cues, no clipping.
    - **Differs from the design** (see *As built* in shipped-plans.md):
      the boulder keeps 1.4 s behind on a clean run rather than 2.4, so
      mistakes matter; the jump is always the full arc.
    - **Not done:** the chart card's mark for every coin in one run and
      what the idol is (17.5); the gallery's `moves` subject; sounds of
      its own (it borrows the pushed boulder's).
  - [x] 17.5 Tumbledown Key (built 2026-12-04, PR open): a ruined temple in
    the jungle on a small tropical island 800 m from Windrest (the one the
    world called Shell Islet; nothing else moved). Push a boulder to make a
    step, climb two ladders, pump one long vine over a gorge, climb two more
    ladders to the idol, lift it, and run 327 m down the gully with the
    boulder behind you to the gate on the beach.
    - The level is `ashore/tumbledown-layout.js` (pure),
      `tumbledown.js` and `tumbledown-art.js`; at sea `sea-tumbledown.js`
      (a stepped ruin with the great stone on top; once the idol is out the
      stone is in the gate on the beach). The chart draws the same story,
      with a star for every coin in one run (`run.all`).
    - The idol is a pendant for the Tailor (`neck:idol`), given the first
      time you bring it out. Lanterns past the gorge offer a climb back
      down to the beach, since the vines go one way.
    - After the first play (2026-12-05): textures on the sand, the ground
      and the masonry, a waterfall that moves, small things on the beach
      and the ruin, and the green slope that covered the last ladder gone
      (it was the ground's coarse grid, not a bush).
    - The gorge has one vine, not two in a row (after the first play: the
      chain was a jump from one to the next and across). It hangs near the
      near side, so a plain swing falls short and you pump it: two swings
      with the stick, then let go. A vine can now say `pump: true`, and
      `validateVines` holds it to that (`ASHORE.design.vinePump`). A line
      on screen says how the first time you catch it.
    - `node tools/check.mjs tumbledown` climbs it and runs it; it is also
      in the `ladders`, `boulders`, `vines` and `run` checks.
      `tidewake.debug.tumbledown()` lands you on it.
    - Its cue, `tumbledown`, measured within 1 dB of the other cues, no
      clipping.
    - Checked in the running game through the console: the boulder, a
      ladder, the vine, the idol by its prompt, a failed run (back at the
      plinth, nothing lost), a clean one with every coin (the pendant, the
      record, the stone down at sea and on the chart), the climb back down.
    - **Not done:** sounds of its own (the fall is silent); a night look
      (no lamps beyond the lanterns); the gallery's `moves` subject.
- [x] **The Sightings log as a list:** the Sightings tab's big cards are
  now a list (`src/ui/sightings.js`), a row a kind with a small picture,
  the name, the count, a milestone chip and one line of news (a gold dot
  when there is something to do); unseen rows dashed and dimmed with the
  hint; two columns at desktop size, one on a phone; `6 of 12 seen` over
  it. A click opens the card at full size over the list: arrows on the
  picture (and ← →, the d-pad), ✕, a click outside or Escape to close,
  back to the row you opened. The ghost ship's log button is on her card.
  Checked in the game at desktop and phone sizes. Design in
  [shipped-plans.md](shipped-plans.md#the-sightings-log-as-a-list).
- [x] **The sea's foam** ([#152](https://github.com/James-Thibaudeau/tidewake/pull/152) the plan, [#155](https://github.com/James-Thibaudeau/tidewake/pull/155)): from a playtest: the same lace covered deep
  water as shallow, the open sea had no real whitecaps, and the foam raced
  when the wind turned. Foam is now where water breaks (`src/sea-foam.js`,
  pure: the rules as numbers and the same rules written out as GLSL;
  `SEA_FOAM` in `config.js`).
  - **Where it is:** surf on every shore, lace over the shallows that thins
    with distance from the beach and is gone by the shelf's edge, and plain
    blue water beyond. A calm day has a thin lacy edge on the beach and
    nothing else; lace lies in patches along the wind, more of them in more
    wind, and reaches the open sea only near a gale.
  - **Whitecaps:** the sea is cut into cells along its two longest waves.
    Each time a crest passes, a cell draws its lot against the wind: about
    one crest in fourteen in clear weather, half in a fresh breeze, nine in
    ten in a storm, none in fog. A cap bursts white on the crest, rides it
    for a second or so, and leaves a net of lace that stays in the water
    and fades. A cap is 3 to 7 m across in a light wind and up to 11 m in a
    gale. Rough water has a storm's caps under any sky; home waters have
    few, so the sand still shows.
  - **Breaking crests** (after the first playtest of this branch: "the
    whitecaps seem small compared to the waves... in the storm it should be
    cresting on the whole wave kind of like the rogue wave"): from a
    strong wind up, the highest crests of the long waves break white along
    their length, as a rogue wave's top does: a ragged band astride the
    crest, widest where the sea stands highest and tapering at its ends,
    broken into stretches, with lace left on the wave's back. A few of the
    highest crests in a fresh breeze, most of the high ones in a storm,
    none in clear weather or fog (`SEA_FOAM.breaker`, `foamBreak`).
  - **The surf** breaks with the waves: its white line stands while the
    wave at that point of the coast is rising, and it is wider in more
    wind. Nothing in it runs on a clock of its own any more.
  - **How it moves:** the foam drifts downwind at the wind's pace (0.7 m/s
    in fog, 1.7 in a storm; the gusts four times as fast), from offsets the
    game moves each frame. Its pattern is stretched along the wind, so its
    frame follows the wind's line, 30 s behind and never faster than 0.23°
    a second, turning round the camera. With the wind spun at 0.3 rad/s in
    the game, 5.7 km from the world's middle, no foam within 640 m of the
    boat moved faster than 4.2 m/s (as it was built before, about
    1,700 m/s). Nothing reads the waves' hourly clock, so the jump once an
    hour is gone too.
  - **Tools:** `debug.wind(bearing, strength)`, `wind('spin')` and
    `wind('free')`; the gallery's `foam` sheet (the surf, the shallows, the
    shelf's edge and the open sea from low and from above, and rough water,
    in fog, clear, breezy and storm), the `over` view and the island
    subject's `at=surf|shallows|shelf` (and `-above`), which now draws the
    real shore map. `node tools/check.mjs foam`: nothing races with the
    wind turned 90° in ten seconds, swung round at once or wandering for an
    hour, at the world's middle and 6 km out, still and under sail (and a
    frame turned round the world's middle is caught racing); the drift
    follows the wind; no jump when the waves' clock or the caps' count
    wraps; no lace at the shelf's edge short of a gale; no caps below a
    light wind; no crest breaks along its length until the wind is strong,
    and more of them the stronger it blows; the GLSL's numbers are the JS's.
  - Read cell by cell in the gallery (`foam`, and `sea`, `sea-features`,
    `sea-zones` and `rough` looked over) and run in the game at desktop and
    phone sizes, the low-quality shader included. Design, and what it
    settled, in
    [shipped-plans.md](shipped-plans.md#the-seas-foam-shipped).
- [x] **Visual effects follow-ups, done** (`src/fx.js`, `src/toon.js`):
  - [x] Measure frame time on desktop with effects on and off:
    `tidewake.debug.bench()` times frames with the graphics card's work
    included, in a hidden tab too. At sea off Port Haven, High, 2048×1536
    on the development Mac: about 5 ms a frame with effects and 4 ms
    without; the sea's own shader is about 3 ms of either.
  - [x] Shadows stopped at 220 m and the cut-off showed: the cel band turns
    the last cascade's fade into a step, so a mountainside about 200 m off
    that should be in shade (Frostspire at golden hour, Mount Cinderhorn in
    the morning, camera pulled back) had a lit slab with a hard edge that
    slid as you sailed, and Port Haven's far trees had no shadows. On
    desktop the last cascade now reaches 700 m (`SHADOW_SPLITS` in
    `src/fx.js`; the two near cascades still end at 39 m and 88 m, so
    shadows near the boat are as fine as before): the same views match a
    1,500 m range. It costs 2 to 4% more draw calls and 5 to 13% more
    triangles off a big island, and no frame time that could be measured.
    Touch still stops at 140 m, where the same slab shows on Frostspire
    (tried with touch's range on desktop; no phone): settle it with the
    phone test above.
  - [x] Ink edges on storm swells: nothing stray. In a storm at noon and at
    dawn, in plain sea and in the Reach's rough water, stopped and under
    sail, with the camera low, default and pulled right back, a frame with
    the ink pass was compared with one without. Ink falls on the water
    only where a near crest hides the sea behind it (a thin outline of the
    swell), and nowhere on a wave's face, the foam, the wake or the far
    swells. No change.
  - [x] Thinner, lighter ink lines in the creator close-up.
    Also the sunset sun now stays gold, and freckles are bigger
    ([#24](https://github.com/James-Thibaudeau/tidewake/pull/24)).
  - [x] Sunset sun disc reads near-white (neutral tone mapping compresses
    it): the disc drops its white lift and most of `uSunHDR` in golden hour.
  - [x] An "Effects" switch in the pause menu, separate from Quality
    ([#26](https://github.com/James-Thibaudeau/tidewake/pull/26)).
  - [x] Ashore lantern glow takes its bloom boost once at start-up, so
    `tidewake.fx.setEnabled()` doesn't change it. It now follows the boost.
- [x] **Rival captain follow-ups, done** (`src/rival.js`, `src/race.js`,
  `src/kraken.js`, `src/ashore/pacer.js`):
  - [x] Move the relic scramble to a tropical island when that biome can be
    landed on (Phase 4.6, [#57](https://github.com/James-Thibaudeau/tidewake/pull/57)).
  - [x] Hand encounter delivery to the Phase 7 event director
    ([#46](https://github.com/James-Thibaudeau/tidewake/pull/46)).
  - [x] Sounds for the kraken, the buoys' bells and the flare
    (`src/audio/rival.js`): the boil, a tentacle rising, its slam, being
    caught and the lantern's flash; a buoy's bell that tolls with the swell
    when you are near and rings twice as you round it; the flare's hiss, pop
    and fizz. Levels were measured offline beside the sounds they replace.
  - [x] The towed Redwing has no collision with land, and Sable carries no
    lantern ashore at night. A ship in tow is pushed back out to sea when the
    line drags her within 5 m (× her size) of a coast, so she slides round the
    point instead of across the land (`keepOffLand` in `rival.js`, the kraken's
    tow too); Sable hangs the same hip lantern you do in a foot race
    (`ashore/hand-lantern.js`, shared by both).
  - [x] In the fog run the panel shows the bearing but not who's ahead: it
    now reads "Ahead" or "Behind" before the bearing, as the other races do.
- [x] **Known issues, fixed** (moved here from *Known issues*):
  - From Phase 18.2 and 18.1, fixed with 18.3:
    - [x] Five shaped islands (Amber Isle, Crab Island, Rowan Islet, Spindle
      Reach, Star Reach) were still Climb's, and Climb neighbours within
      1.5 km shared a plan: the five are on Gorge and Falls, and no two
      neighbours share any plan now.
    - [x] `ventClimb` (`stairs.js`) set a vent's shelf a fixed way along from
      it, so where the cliff bulged the shelf's corner could turn into the
      vent (Sprat Islet's re-rolls). The shelf now steps on by 0.25 m until
      it is clear of the vent's column. That moves 35 landings on 8
      volcanic islands, all of which left Climb for new plans in 18.3, and
      two of the 600 made-up islands in `tools/level-baseline.json`
      (written again); the three volcanoes that keep Climb are the same
      from every 5°.
  - From Phase 18.5 (every island's moves):
    - [x] ([#180](https://github.com/James-Thibaudeau/tidewake/pull/180)) The frame a vine hangs from was plain square timbers (`timberParts` in
      `vine-art.js`). Now built by hand and weathered: rough round posts, dark
      where they stand in the water or the ground, the beam sat in their tops
      and lashed with a cross of rope, a pegged knee brace under each end, the
      beam running on past the posts, each arm lapped over the beam and lashed,
      and the vine looped twice round its arm. Only the look: the timbers'
      positions and the colliders are as they were. About 1,300 triangles for
      a frame with one vine, 2,000 with three. The gallery's level shows its
      vines now, with `at=vine|vinetop` and the `plans-vines` sheet.
    - [x] Hanging vines over a wide pool took the layout two to three
      seconds on a desktop (Thistle Point, Juniper Spire, Ember Skerry from
      one side). Nearly all of it went on the vines `hang` tried and threw
      away (about a hundred a landing), each held to the whole of
      `validateVines` with the real controller after it had already failed.
      `validateVines(level, P, { first: true })` now stops at the first
      error, runs the checks that fail most first (the walking jump, then
      down the chain from the latest catch, then the running jump, then out
      of reach and the misses), and `vineWindows` stops at the first swing
      too short or the first bad moment; the answer, yes or no, is the same,
      so every island in the world lays out exactly as before (no new `lv`).
      Thistle Point 1.5 to 3.0 s a landing → 0.2 to 0.35 s, Juniper Spire
      1.8 to 2.1 s → 0.2 s. The controller counts its steps (`work` in
      `controller.js`), and `plans` holds every landing of every island on a
      coast or round plan to a million (0.79 million at most now; Thistle
      Point took 6.3 million before).
    - [x] Five of thirteen volcanic islands were about nothing but their
      vents (Pumice Islet, Saltire Skerry and Tern Cay on Climb, Amber Key
      and Gannet Rock on Tower). A plan's `late` moves are handed out last
      (`lateMoves` in `island-moves.js`), to an island still with none and
      only where the move is the own move of fewer than a third of the
      biome's islands and on fewer than half in all, so no island given its
      moves before changes. A Tower's is the boulder: its keep is wider and
      the tower stands on a footing about two metres tall, climbed from the
      keep's gallery by a basalt boulder pushed to its foot (`boulderUp`),
      then the tower by its crumbling floors as before. Amber Key, Gannet
      Rock and the far sea's island 19 have it and are at level 8
      (`RELEVELED`, `FAR_RELEVELED`; 9 is the next free;
      `tools/far-baseline.json` rewritten for 19's move). Cedar Islet, a
      tropical Tower with no move, stays as it is: boulders are on half the
      tropical islands already. The three on Climb stay the old layer cake
      as before Phase 18 (kept on purpose, `OWN` in `plans.js`), and could
      not have a move anyway: with the boulder on Amber Key and Gannet Rock,
      ladders and boulders are each the own move of four volcanic islands
      (a third of thirteen), and a vine needs water a Climb or a Tower
      hasn't.
  - From Phase 18.3 (the plans for round islands):
    - [x] ([#170](https://github.com/James-Thibaudeau/tidewake/pull/170)) The pools on the falls' ledges (and the spring at the top) were
      drawn, not water: you could step in and stand on the surface. Once the
      way is laid, each is now sunk into its ledge as a bowl (`T.dips` in
      `coast-ground.js`, `sink` in `plans/falls.js`): its water a little
      below the ground round it, about half a metre deep in the middle and
      never steeper than about 38°, so you wade in (water underfoot: a
      slosh and a splash) and walk out on any side. `coast-art.js` cuts the
      ledge open over it and `inland-art.js` draws its bed; the falls land
      on its water. In the cold they are ice and stay as they were. Nothing
      in a layout moves (no new `lv`). `plans` drops the real controller in
      every pool on the Falls islands in the world from four landings and on
      two generated ones a biome, and walks it in and out from every side.
  - From Phase 18.2 (the plans that follow a coast):
    - [x] The sea round Islets and outside a Ring was not stilled: stepping
      stones there stood in the swell (only a Ring's lagoon was calm, and its
      circle stopped short of the ring's shore, so the first stone or two of
      every Ring crossing had up to the whole swell round them). A level's
      `calm` now carries `strips` as well as its circle: `stillWater`
      (`ashore/still-water.js`, pure) reads the finished layout, finds every
      row of pieces standing in the sea (stones, tide pools, planks, floes,
      stacks, a bridge) and lays a strip of still water along each, 2.5 m
      past their feet and fading to the swell over 8 m (`CALM`). Nothing is
      laid out differently and no `lv` moves. The ocean's two shaders take
      the sums from `CALM_GLSL`, built from the same numbers as `calmK`, which
      the rowboat rides by; `ocean.setCalm(calm)` sets them, ashore and in
      the gallery. The new `still` check holds the water by all 374 pieces in
      the sea, on every coast island of the world landed from four sides and
      on generated islands by every coast plan, at none of the swell, and the
      strips' fade to no more than 0.19 of the swell a metre. The other coast
      plans put nothing in the sea today; they get the same strips when they do.
    - [x] The whole of `node tools/check.mjs` takes about a minute now, up
      from about 22 s: laying out a coast plan costs more than Climb (it reads
      the coast on a grid and finds its walks cell by cell). Now 27.5 s, from
      72 s, and every island lays out exactly as it did: 2,832 layouts (every
      coast plan's generated islands, 720 by Climb, the world's islands every
      15° and 30°, every degree of the landing sweep) fingerprint the same as
      before, both baselines are untouched, and every group's note is word for
      word the same (only `imports` counts one more name). Where the time went:
      the way-finding (`spread` in `coast-ground.js`) asked whether a cell was
      open, and what it cost, from each of its eight neighbours; it now asks
      once a cell, on a heap in typed arrays that breaks ties as before.
      `levelAt` and `byFace` pass over hills too far off to matter, the walk
      from the rowboat (`geodesic`) is kept while the hills stand, and a
      made-up island's stand-in shape is kept across re-rolls. Climb's rings
      remember the last angle asked; Tumbledown's ground looks the path up by
      number, not by string; `validateLayout` passes over colliders whose box
      is clear of the point. In the check, the world's islands facing home are
      laid out once for `plans`, `flowers` and `ladders` (each gets its own
      colliders, as the climber's crumbling rock moves them), `syntax` runs
      eight files at a time, and `names` only looks for words a file has.
      Seconds, before → after: plans 18.3 → 5.6, layout 14.9 → 5.4, critters
      9.0 → 3.0, flowers 6.8 → 2.0, climb 5.5 → 2.7, syntax 4.3 → 0.8,
      tumbledown 2.8 → 0.7, boulders 2.7 → 0.8, names 1.6 → 0.4; the rest as
      they were. Still checked twice: Tumbledown's boulder is proved a puzzle
      by both `boulders` and `tumbledown` (0.7 s each now), kept as it is.
    - [x] A plan that finds no room from one landing puts the rowboat in up
      to about 80° round the shore from the ship, and after forty tries the
      island is laid out by Climb instead (at its coast plan's `lv`). A sweep
      of every 2° round all 68 islands (12,240 landings) sent none to Climb,
      but 1,828 were rolled again (up to 24 times) and 249 put the rowboat in
      more than 35° round from the ship (up to 88°). Six causes, each mended
      only where it failed: a horn's middle is its bay, so the line in from
      the ship missed the land (it now aims at the deepest ground); through a
      reef's pass the boat landed on the stack in the lagoon (the Ring plan
      now refuses the lagoon); islets joined by a neck of sand too narrow to
      walk (`cross` puts a short bridge over it); no room for the chest's tree
      (it now tries more open ground and the hilltops, on ground a little less
      level); hilltops 7 to 8 m apart fitting neither two tree tops nor three
      (`span` sizes them to fit); and a span's end at the very edge of a top
      that the walk couldn't reach (`T.path`). Now none goes to Climb, none
      puts in more than 32° round (the edge of a reef's pass), 469 are rolled
      again, eight times at most. 47 islands lay out differently from some
      bearing and are at level 3 (`RELEVELED`); the 21 others are as they
      were. The `plans` check puts the rowboat in from every degree round
      every island (the ground laid once: a fifth of a second) and lays out
      four landings an island, three of them turned by a bearing of the
      island's own so that between them the islands cover the circle; none
      may go to Climb, put in more than 35° round or take eight tries.
    - [x] Of made-up coves, about one in six finds no room for its ladder and
      goes to Climb (the check allows one in five); the four real coves don't.
      A ladder's head could fall where two of the hill's unseen walls meet,
      and the climber couldn't stand there; `ladderUp` now holds each spot to
      the ladders' own limits and moves along the face. None of 400 made-up
      coves goes to Climb now (30 did), and the check allows one in twenty.
    - [x] Seen while testing, not from this change: a rocky Climb island with
      a rock arch has no `arch` prop to draw (`PROPS.arch` is missing), and the
      gallery's `level` throws on one (`biome=rocky&dist=5000`). The prop went
      with Archway Isle's old arch (Phase 4.5a) but Climb's meadow arch still
      asks for it (Plover Spire has one). It is back in `props.js`, as the
      layout's colliders expect: ten rough boulders round a half-ellipse 6 m
      each side and 7 m tall at scale 1, with turf on the crown. The gallery
      shows it close (`show=level&biome=rocky&dist=5000&at=arch&view=spot`), and
      the `props` check holds every prop a level or the sea asks for by name to
      one `props.js` makes (the landmark levels left a missing one out quietly).
  - From Phase 18.1 (level plans):
    - [x] Sprat Islet didn't lay out cleanly from one side: landing from
      157.5° to 160.5°, all ten tries left a vent's shelf overlapping the vent,
      and the last one was used. It now takes up to forty tries (it passes on
      the eleventh), and the island is at level 1.
  - From Phase 1 (outfits):
    - [x] The poncho's hem clips the arms when they hang loose.
    - [x] Curly hair pokes through the flower crown and circlet.
    - [x] Grandpa's helmet looks only a little different from the normal pith
      helmet.
    - [x] The ponytail sticks out sideways instead of hanging.
    - [x] The scarf tail hangs inside the back of every top (worst on the long
      coat and poncho), and pokes out through the chest while running.
    - [x] Freckles are hard to see from the sailing camera.
  - From Phase 3 (ashore):
    - [x] The compass shows the ship's heading while you're on foot.
    - [x] Water in the moat rises and falls with the ocean swell.
    - [x] Rock faces fade into the grass with a soft band instead of a crisp
      edge. The terrain now has a row of grass 4 cm from each face's top and
      foot, and the foot row is rock, so the colour changes at a line
      (`levelgen.js`, `EDGE`).
    - [x] Platforms against a cliff can leave a small gap to the rock. The face
      leans back as it rises, so a step's back edge stood 0.6-1 m off the rock
      at its top. Steps, tide pools, ledges and rests against a wall now reach
      `back` to the rock at their top, drawn and solid alike (`reachBack` in
      `stairs.js`), cut short where they would meet a thin neighbour on a tight
      curve. Their footprints, and every gap and coin, are where they were.
  - General:
    - [x] Toasts were drawn under menus such as the port sheet, so messages
      like "Not enough gold" never showed. They now show above an open menu
      ([#26](https://github.com/James-Thibaudeau/tidewake/pull/26)).
    - [x] Large easy islands can still have up to 20 small hops in total (never
      more than 4 in a row). Near home only one staircase may be hops, the rest
      is the biome's steps, and a staircase of hops climbs half the mesa at most:
      easy islands now have 2-11 jumps (median 8, was up to 22), and the
      validator holds them to 12 (`LIMITS.easy.maxJumps`). Easy islands that
      had two staircases of hops are laid out again. Coins are saved by their
      number on the island, so on those few the coins a player already took
      may not match the new ones: some may show again, others stay gone.
    - [x] Near a shore you could land on, a treasure beam a couple of ship
      lengths ahead looked like it was under the bow, but the prompt said
      "Drop anchor & go ashore", so pressing E landed you instead of hauling.
      Slowed within 40 m of a beam you now get "Sail onto the treasure to haul
      it up" until you're close enough to haul
      ([#41](https://github.com/James-Thibaudeau/tidewake/pull/41)).
    - [x] While Sable was hailing you ("Race Sable…") she sails alongside, and
      her prompt blocked hauling treasure, docking and landing until you
      answered. Her challenge now gives way to whatever spot you're at
      (treasure, salvage, a dock, a story spot, or slowing by a shore to land)
      and comes back when you move on
      ([#41](https://github.com/James-Thibaudeau/tidewake/pull/41)).
    - [x] On a volcanic island the console showed "setTargetAtTime … non-finite"
      every 8-20 s, and the mountain's rumble never played. Since fireworks
      (10.2), `audio/fireworks.js` and `audio/ashore.js` both had a `rumble()`,
      and the fireworks one, mixed in later, replaced the volcano's. Its helper
      is now `slowNoise()`; `mixin()` throws if two parts share a name, and
      `node tools/check.mjs mixins` catches it without a browser.
- [x] **A faster check** ([#186](https://github.com/James-Thibaudeau/tidewake/pull/186)): `node tools/check.mjs` had grown to almost 8
  minutes, all on one core. A cold run now takes under 2 minutes; after a
  small change, seconds to a minute (`tools/check-runner.mjs`).
  - Each group runs in a process of its own, several at a time (half the
    cores, up to 6; `TIDEWAKE_CHECK_JOBS=2` for fewer), longest first.
  - A group that passes is kept in a cache in the git folder, shared by
    every worktree, with the hash of everything it read: the modules it
    imported, the files it read and the source it looked at. While none of
    that changes, it isn't run again (*unchanged since it passed*).
- [x] **Checks that rerun only what changed** ([#222](https://github.com/James-Thibaudeau/tidewake/pull/222)): any edit to `check.mjs` ran
  every group again, and three merges in four edited it.
  - Each group is a file of its own in `tools/checks/`, what they share in
    `tools/checks/lib/`. A change to one runs that group alone.
  - `still` and `plans` laid out the same islands from the same four sides:
    `plans` does it for both now.
  - The seven slowest groups are split into parts that run side by side. The
    longest single job went from about 3 minutes to under one.
  - Nothing is checked less: every group reports the numbers it did before,
    and faults planted in seven of them gave the same errors as the old script.
    Nothing changed: 2 s. A change to one UI file: 10 groups in 11 s.
    `--fresh` runs every group. A failure is never kept.
  - Most of the time went to `reaches` (`boulders.js`), which proves with
    the real controller that a boulder's ledge can't be reached without it,
    whenever a level is laid out (in the game too). It stopped a try when a
    jump repeated that try's last take-off; now it remembers every take-off
    from all its tries. `layout` and `climb` run 23-26% faster, and every
    group's note is word for word the same.
  - The longest group, `still` (about 100 s), is now the length of a cold
    run. Splitting it is the next step if that matters.
- [x] **Phase 18, a level of its own for every island:** every ordinary
  island used to be the same layer cake (moat, cliff, terrace, mesa). Each
  now has a plan that follows its shape at sea (an atoll walked round its
  reef, twin peaks, islets to hop), a set piece to remember it by, and up to
  three of Phase 17's moves, its own first. The landmark levels weren't
  touched. Its design is now in
  [shipped-plans.md](shipped-plans.md#phase-18-a-level-of-its-own-for-every-island-shipped);
  what is left over (some of the plans' own moves, the basalt organ's hum)
  is in [feature-plan.md](feature-plan.md#left-over-from-shipped-phases),
  and the gaps are under *Known issues*. The set pieces haven't been played
  by a person.
  - [x] 18.1 ([#107](https://github.com/James-Thibaudeau/tidewake/pull/107)) the seam: nothing in the game changes. The layer cake moved
    out of `ashore/modules.js` into a plan of its own, Climb
    (`ashore/plans/climb.js` and its ground, `plans/climb-terrain.js`); what
    plans share is in `ashore/kit.js` (difficulty and limits, a layout's
    lists, the approach to a climb, the chest's lookout tree, the coin
    count). `ashore/plans.js` holds `PLANS` and `planFor(I)`, Climb for
    every island; `modules.js` lays an island out by its plan (or
    `opts.plan`), validates it and places its crabs and gulls. Each
    island's record in the save has `lv`, the version of its level:
    `migrate()` gives old records 0, and `meetLevel` keeps a record on a
    changed level visited with its chest found and starts its coins and
    caches afresh. Every island is still at 0 but Sprat Islet, at 1
    (`RELEVELED` in `plans.js`): landed on from about 160° it used to fail
    all ten layout tries (a vent's shelf, where the cliff bulges, turned a
    corner into the vent) and the broken last one was used. A layout now
    gets up to forty tries; an island that passed in ten is as it was, and
    that is the one landing of 6,840 tried round every island (every 5°)
    that changed. `tools/level-baseline.json`
    is 600 made-up islands as the layer cake laid them out before the
    move, fingerprinted (every piece, coin, chest, crab and the ground), and
    the new `plans` check holds Climb to it; it also lays out and climbs all
    95 ordinary islands in the game's own world, holds Sprat Islet to
    laying out from 157.5° to 160.5° (and climbs it from 160°), and checks
    the save rules.
    `layout`, `climb` and `critters` run over every plan in `PLANS`.
  - [x] 18.2 ([#130](https://github.com/James-Thibaudeau/tidewake/pull/130)) the plans that follow a coast: Ring (atolls), Twin peaks,
    Islets (clusters), Spine (bars, long islands, points), Horn (crescents,
    hooks, teardrops) and Cove, each a file in `ashore/plans/`. 68 of the 95
    ordinary islands are now walked by their shape (25 Spine, 18 Horn, 10
    Islets, 7 Twin peaks, 4 Ring, 4 Cove) and are at level 2: an old save
    keeps them visited with their chests, and their coins start fresh. The
    27 others keep Climb exactly as it was (`tools/level-baseline.json`):
    round, kidney and lobed islands, every volcanic one, and five shaped
    islands whose neighbour within 1.5 km has the plan they would take
    (`OWN` in `plans.js`). What the plans share is `plans/coast-ground.js`
    (ground from `formSdf`, hills, ways on foot), `plans/coast.js` (the kit)
    and `plans/coast-links.js` (crossings, spans, ladders); `coast-art.js`
    draws the ground. The Cove's medium and hard islands have a ladder, so
    no race there. The `plans` check lays out and climbs every island by
    its plan, tries four landings on each coast-plan island, and holds
    neighbours apart; `layout`, `climb` and `critters` run over every plan
    in the biomes it has; `ladders` takes the real coves. The gallery's
    `level` takes `plan=`, with sheets `plans` and `plans-biomes`. The
    design moved to [shipped-plans.md](shipped-plans.md).
  - [x] 18.3 ([#153](https://github.com/James-Thibaudeau/tidewake/pull/153)) the plans for round islands: Tower (a keep with a tower on
    it and battlements round the top), Terraces (farm terraces stepped back
    away from you, flights back and forth), Gorge (a ravine with a stream
    across the island, square to where you land: up the near tableland,
    down into it, over the stream, up the higher far side), Sinkhole (a ring
    of tableland round a hole with a pool, down the hole's wall and up a
    crag against its far side) and Falls (a hill in tiers with a waterfall
    down its front into a stream you cross). Each is a file in
    `ashore/plans/`; what they share is `plans/inland.js` and `plans/coast-down.js` (the way up by
    tier and biome: steps near home, a ladder or a steam vent further out),
    and `ashore/inland-art.js` draws the battlements, pools and falls
    (ice in the cold). They work in every biome, volcanoes included (vents,
    basalt), and on round, kidney and lobed islands and some shaped ones.
    The 26 islands Climb had now have plans and are at level 4 (`planFor`:
    a small island's is a Tower, a volcano's a Sinkhole, a lobed island's a
    Gorge, the rest Terraces, with exceptions in `OWN`): 6 Sinkhole, 6
    Gorge, 5 Tower, 3 Terraces, 3 Falls. The five shaped islands Climb held
    are on Gorge and Falls. Three small volcanoes keep Climb exactly as it
    was (Pumice Islet, Saltire Skerry, Tern Cay), so the old layer cake is
    still out there; no two islands within 1.5 km share any plan, Climb's
    included. `ventClimb`'s shelf now steps along until it is clear of the
    vent (see *Known issues, fixed*). A plan for round islands eases its
    sizes try by try (`relax`), keeps its staircases clear of the walk just
    taken and of any hill's wall, and keeps crabs off the foot of a rock
    face; none of that touches the plans that follow a coast, which lay
    out exactly as before. The `plans` check holds the world to no
    neighbours sharing a plan and no shaped island on Climb, and lays out
    the new plans' islands from four landings each; the gallery's `plans`
    and `plans-biomes` sheets have them (and a volcanic row), and
    `plans-round` is close on each (`at=feature`).
  - [x] 18.5a ([#159](https://github.com/James-Thibaudeau/tidewake/pull/159)) every island's move, and vines over water: each ordinary
    island in the world is about one of Phase 17's moves, or none
    (`ashore/island-moves.js`, `assignMoves`, called by `world.js` after
    the islands are finished and drawing nothing from `rng()`). A plan says
    the moves it can lay (`can`); in each biome no move goes to more than a
    third of its islands, and a move two or more islands can take goes to
    two at least (the scarcest first, ladders and vines before boulders on
    a tie). No ladder near home; Shell Key and Hazel Skerry have no water
    a vine fits (`CANT`). Today: cold 5 ladders, 4 vines, 4 boulders of 16;
    tropical 10, 3, 8 of 30; temperate 9, 7, 8 of 27; rocky 2, 2, 1 of 7;
    volcanic 4 ladders of 13. `planFor` hands the moves to the plan
    (`C.has(m)`), and a made-up island picks one by seed.
    - **Vines** (`plans/coast-vines.js`): on an island about vines, a way
      over water (`cross`: a Ring's lagoon, the sound between Islets, the
      stream in a Gorge or under the Falls) is a swing from a jetty on one
      shore to a jetty on the other: one vine up to about 7.6 m of water,
      two or three in a chain to 18.5 m, hung from a timber frame (a post
      on each shore, a beam, an arm to each vine) to one side of the way.
      Each is held to `validateVines` with the real controller as it is
      hung, so a miss lands in the water. The Ring tries its shortest
      crossing first. Not between hilltops: letting go over a dry notch
      drops further than a safe drop. A level with vines has no race.
    - **Ladders** only on islands about ladders (`climbOrLadder` in
      `coast-links.js`, the Cove, the Gorge's way down, `up()` for round
      islands); elsewhere a staircase, and the Gorge's floor is 2 m wider
      to hold one. The Gorge looks for its crossing square to the stream.
    - Boulders were handed out (21 islands about them) and laid in 18.5b.
      `layoutLevel` fails a layout that leaves out a move the island is
      about and its plan can lay, so it is rolled again.
    - 58 islands lay out differently and are at level 5 (`RELEVELED`).
      The `plans` check holds every island to its moves (within its plan's
      reach, the third and the two, laid from every landing, none it isn't
      about); the `vines` check takes every island about vines as a level
      and sends the climber across. `tidewake.debug.moves(id)` works on any
      level with ladders, vines or boulders.
  - [x] 18.5b ([#161](https://github.com/James-Thibaudeau/tidewake/pull/161)) boulders on the islands about them (`plans/coast-boulders.js`,
    the kit's third move after `coast-links.js` and `coast-vines.js`). Two
    ways, each held to `validateBoulders` with the real controller as it is
    laid (no way up or over without the boulder, two easy hops with it):
    - **A boulder bridge** (`boulderOver`, from `cross`): where a way over
      water has deep water 5.6 m wide and quays fit either side, a stone
      quay on each shore and a groove along the near one; the boulder
      rolls off its end into the gap and sits level with the quays, a hop
      either side. The far quay ends at the water's edge and you step down
      off it. A Ring tries its shortest crossing first and skips one that
      can't take a bridge; a Gorge about boulders has a wider stream
      (`RAVINE.wide`) and a little less floor beside it.
    - **A step** (`boulderUp`, `crownStep`): a rock face 1.85 to 2.05 m
      tall (more than any jump) with a groove on the ground below it, one
      line or an L; pushed to its foot, the boulder is a hop up and the
      ledge another. Twin peaks, Cove and Islets lay their crown as one
      (`crownStep`: the higher hill's top is flat, the crown a small hill
      on it); Terraces and Falls lay their second tier's face as one. A
      Gorge or a Ring with no room for a bridge falls back to a step at
      the crown.
    - Basalt on a volcanic island, a block of ice that slides on its own in
      the cold (a straight groove only; a bridge is always stone), stone
      elsewhere. Facing home today: 3 bridges (Sprat Atoll, Lagoon Atoll,
      Rowan Islet) and 18 steps (2 of them ice).
    - **Volcanic islands are left out.** No plan for them can lay a boulder
      (Sinkhole, Tower and Climb have no `boulder` in `can`), so 9 of 13
      stay about nothing but their vents. Giving Sinkhole a basalt step
      would hand boulders to volcanic islands that now have ladders (the
      third in a biome) and relevel islands just laid out; it belongs with
      18.5c's pass over which island has what.
      (18.5c did it over the Sinkhole's pool.)
    - The kit's clearance knows a quay is a long rectangle, not a circle
      (`nearPiece` in `coast.js`); every other piece keeps the test it had,
      so no other island moved. `reaches` in `boulders.js` stops a test
      run that took off just as it did before, or never got far enough to
      jump (the same answer, in under half the time).
    - The 21 islands lay out differently and are at level 6
      (`RELEVELED`); nothing else moved. Each lays out within six tries
      from all four landings (most first time). The `boulders` check takes every island about
      boulders as a level (the rules, pushing at 30, 60 and 144 frames a
      second, the test climber through it); the `plans` check holds each to
      laying its boulder from every landing, and a biome's boulders to two
      islands at least where an island could take one without leaving
      another move on fewer than two. Rocky has one (Cobalt Isle): its other
      two that could, Amber Isle and Plover Spire, are its only islands that
      can take vines.
    - The gallery's `level` takes `move=boulder` and draws a level's
      boulders and grooves as the game does (`at=boulder` is close on the
      first); the `plans-boulders` sheet has each plan that lays one, whole
      and at its boulder. In the game, Lark Key's step and Sprat Atoll's
      bridge were pushed and climbed with `tidewake.debug.moves('b0')`.
  - [x] 18.4 ([#191](https://github.com/James-Thibaudeau/tidewake/pull/191)) set pieces: built, not yet played by a person. Every
    ordinary island, in the home sea and the far one, has one thing to
    remember it by, ashore and at sea, and the chart's card says it once
    you've been there (*"Fern Cay: a shipwright's half-built hull on the
    islets."*).
    - The first eight kits: a windmill, a ruined lighthouse, a ring of
      standing stones, a whale's bones, a bell in a wooden frame, a hot
      spring, a basalt organ, a giant clam. Each says which biomes and
      plans it fits (`SET_PIECES` in `ashore/set-pieces.js`); between them
      every biome and plan has at least two. The look is
      `ashore/set-piece-art.js` (the windmill's sails turn, the bell sways,
      the spring steams), the words `set-piece-text.js`.
    - Six more kits
      ([#199](https://github.com/James-Thibaudeau/tidewake/pull/199)), so fourteen of the plan's twenty: a watchtower,
      a beached balloon, a hermit's hut and garden, an old fort and its
      cannon, a great stone face, a rowboat stuck in a tree. They were picked
      for the biomes and plans that had the fewest: tropical (two to four kits
      by plan, now six to ten), temperate ravines (three, now six) and
      volcanic (three, now four to six). No two islands within 3 km share a
      kit now (`APART`, was 1.5 km): 64 pairs in the home sea did and 11 in
      the far sea, now none in either. `assignPieces` does it by always
      serving the island with the fewest kits still open to it; 78 of the home
      sea's 93 ordinary islands have another set piece than they had. At sea a
      kit stands only where the slope is under half its own height, on its
      footing where the whole island is steeper: most hot springs were buried
      in their hills. Ashore a wall flush with the ground no longer runs into
      a kit's footing. New sheet: `pieces-round`.
    - The last six kits
      ([#208](https://github.com/James-Thibaudeau/tidewake/pull/208)), so all twenty: a waterfall
      shrine, a smugglers' cave, a frozen ship's figurehead, a lighthouse
      keeper's cottage, a turtle nesting beach, a shipwright's half-built
      hull. Built, not yet played by a person.
      - Cold and volcanic islands had the fewest to choose from: cold had six
        or seven by plan and now has eight to eleven, volcanic four to six
        and now six to nine. The figurehead is the cold islands' own, the
        turtles the tropical ones' own.
      - The turtles belong on the sand by the landing, not at the top: a kit
        may say `shore` (placed on the beach ashore, on the flattest dry sand
        at sea: `beachSpot`) and `level` (how far its ground may rise and
        fall).
      - The art is `ashore/set-piece-more.js`; what both art files share moved
        to `ashore/set-piece-bits.js`. A kit may have parts that glow by night
        (`glow`: lamps, windows, the shrine's flame) and falling water
        (`fall`).
      - The islands were handed out afresh: 78 of the home sea's 93 ordinary
        islands and 22 of the far sea's 29 have another set piece than they
        had (28 and 7 of them one of the new six). Which island has which is
        saved nowhere.
      - At sea how much of a hill may stand over a kit's foot goes by its
        `body`, without its mast, boom or legs: a cottage was hidden up to its
        chimney by the peak it stood on.
      - A scattered boulder no longer stands on a set piece or in front of
        one: they paid it no heed before. And a long line on the chart's card
        is drawn smaller on a phone, where it ran off both sides.
      - New sheet: `pieces-new`.
    - Still to build: the organ's hum (no sound yet), under *Left over from
      shipped phases* in
      [feature-plan.md](feature-plan.md#left-over-from-shipped-phases).
    - Who gets which: `assignPieces` (no dice, as `assignMoves`) gives
      each island a kit no island within `APART` has (1.5 km with the first
      eight kits, 3 km since), the least used in its biome.
    - Where it stands: `placePiece`, last in `layoutLevel` with no dice, at
      the summit, or on a Gorge or a Sinkhole at the floor; on level,
      clear of everything a level has, and with a way to it from the walk
      that the test climber takes (the turtles: on the sand). On five
      low islands (four rings and one of islets) no spot on top has room and it
      stands beside the path. It
      moves nothing else on the level, so no island needed a new `lv`
      (7 in `RELEVELED` is still unused) and Climb's baseline is as it was.
    - At sea: a model 2.6 times as big on the island's flattest high
      ground (`seaSpot`), facing Port Haven. Placed by the sea's own
      heights, so it needn't be where the level puts it.
    - The chart: tap a charted island for its card; before you've landed it
      says *"not yet explored."* The line goes by the island's plan
      (`PIECE_TEXT.where`), so the chart never lays out a level.
    - Checks: `pieces`. Gallery: the `piece` subject, `piece=<kind>` on
      `island` and `level`, sheets `pieces`, `pieces-ashore`, `pieces-sea`.
  - [x] 18.5c ([#194](https://github.com/James-Thibaudeau/tidewake/pull/194)) more moves (`feature/island-moves-more`): an island away
    from home may have up to three moves, its own first.
    - **Who has what.** `I.moves` is the island's own move, then the
      others (`island-moves.js`: `moreMoves`, after the own moves are
      handed out exactly as before). Near home one move; a medium island
      two at most, a hard one three (`MOST`); no move on more than half a
      biome's islands in all (`moveCapAll`), and still no more than a third
      as the own move. A plan says what it lays after each own move
      (`more`), and what it has learnt to lay as an own move since 18.5b
      (`too`, given only to islands that had none, so nobody's own move
      changed). Today: 29 islands lay two moves or more from some landing
      and 2 lay three (cold 6 ladders, 4 vines, 8 boulders of 16 islands;
      tropical 15, 6, 15 of 30; temperate 13, 9, 13 of 27; rocky 3, 2, 3 of
      7; volcanic 6, 2, 2 of 13).
    - **Own first.** The plan lays another move only once the island's own
      is laid (`C.has(m)`; `C.about(m)` is "this island has m at all", for
      ground that must be ready, and `C.own(m)`). Only the own move is owed:
      `layoutLevel` rolls again without it, and the others are laid where
      they fit (`crownOrStep` in `coast-boulders.js`: a boulder's step at
      the crown, or the staircase). An island with no room at all for its
      second move is listed (`NOT_AFTER`), so every move an island is about
      is laid from one landing in four at least.
    - **The plans' own moves.** The Tower's floors: away from home, on a
      tower with no ladder, every other step of the stair round it gives
      way under you and comes back (`crumble` in `C.climb`, `L.crumbles`).
      Horn: where vines are the island's own, its arm is broken by a
      channel at a narrow place and vines swing over it (`cuts`,
      `overBreak` in `horn.js`): five islands at home, two in the far sea.
      Sinkhole: vines or a boulder bridge over the pool in the hole
      (`overPool`), which gives volcanic islands both. Gorge: a ladder up
      the far side after its vines or its boulder (the far side no taller
      than a ladder). Ring, Islets, Cove, Spine, Horn: a boulder's step at
      the crown after their own move. Terraces and Falls: a ladder and a
      boulder's step on different terraces. Floes on ice crossings and the
      Falls' pools as water were already built (18.2, 18.3).
    - **Fixed on the way:** a volcanic Sinkhole or Tower drew no steam over
      its vents and its cinder steps neither showed nor gave way (the level
      had no lava, so nothing built them: `buildLooseLife` in
      `volcanic-life.js`).
    - 39 islands at home and 11 in the far sea changed and are at level 7
      (`RELEVELED`, and `FAR_RELEVELED` by number for the far sea, whose
      islands have no names); 8 is the next free. Climb is as its baseline
      has it. `tools/far-baseline.json` was rewritten (the far islands'
      moves).
    - Checks: `plans` (own move laid from every landing and met first, no
      move an island isn't about, tier limits, both caps, crumbling floors
      only on a tower's ledges away from home), `far`, `vines`, `boulders`,
      `ladders`. Walked in the game: Moss Reach (the vine over the break),
      Cedar Islet (a floor giving way), Star Cay (the boulder into the
      pool), Thistle Point and Star Reach (laid as the check says).
  - [x] 18.5d ([#213](https://github.com/James-Thibaudeau/tidewake/pull/213)) ladders down a Spine's notches: built, not yet played
    by hand. On a Spine about ladders one gap between two knolls is no
    longer bridged: you climb down a ladder into it and up another out.
    The first knoll's own ladder stays, so you have met the move before the
    first notch.
    - The notch's floor is a low saddle of rock joining the two knolls
      (`addSaddle` in `plans/coast-ground.js`), 2.05 m above the plain: too
      high to jump onto from outside, so there is no walking round, and a
      short safe drop off either side of it, from where you walk back to
      the first ladder. Laid by `plans/coast-notch.js`: which gaps can take
      one (3.2 to 13 m between the walls, both ladders within
      `ASHORE.design`), the best first. One on a medium island, one or two
      on a hard one (two only with four knolls), none near home; the other
      gaps keep their planks, bridges or treetops. A landing with no room
      for one is laid out just as it was.
    - 17 islands lay out differently and are at level 9 (`RELEVELED`,
      `FAR_RELEVELED`): Turtle Islet, Mist Islet, Sable Reach, Juniper Key,
      Fern Reach, Storm Cay, Echo Cove, Kelp Rest, Bramble Highlands, Gannet
      Key, Drift Key, Sable Point, Copper Cay, Saffron Reach, Seal Point, and
      islands 7 and 22 of the far sea. Every other ordinary island in both
      seas was laid out from 12 landings before and after, and is the same
      to the piece; no island's plan, move or set piece changed. Over eight
      landings on each, 117 of 136 have a notch.
    - The `ladders` check takes all 17 as levels, and 16 made-up Spines: the
      test climber from beach to summit, every notch down by one ladder and
      up by the other, no jump into it from the plain, nowhere on its floor
      to be stuck, and a way back to the rowboat from both its sides.
      Walking off a ledge above a ladder is now held to not catching *that*
      ladder: in a narrow notch you may walk on into the one across it.
    - The gallery's `level` now draws ladders (it never had), and takes
      `name=<a real island>` with `from=<degrees>`, `at=notch` and
      `at=notchout`; the sheet is `notches`. In the game Mist Islet's was
      gone down and up with the keys. Turning round on its floor (4.6 m from
      ladder to ladder) the camera is close for about a third of a second
      before it swings behind you on the second ladder.
  - [x] 18.5e ([#231](https://github.com/James-Thibaudeau/tidewake/pull/231)) a boulder bridge between two hilltops: built, not yet played
    by hand. On Twin peaks about boulders you push a boulder along the first
    hilltop and off its edge; it comes to rest in the gap for good and you
    hop over on it.
    - The two hills stand 24 to 54 m apart and a boulder bridges about
      5.6 m, so a small hill, a tor, stands in the neck one boulder's gap
      from the first, and the tree tops go on from there to the second. In
      the gap a broken stump of rock catches the boulder: its top is 1.1 m
      below the first quay and 2 m below the tor's, more than any jump, so
      it is no way over by itself. Laid by `plans/coast-tor.js`.
    - Whoever misses falls 5.9 m at most (the limit is 6) onto the plain,
      and walks back to the first hill's way up from any side.
    - Who gets what: Ivy Isle, the one near home, keeps its step at the
      crown and nothing else (a missed bridge is a fall and the climb
      again). The medium ones (Lark Key, Whale Key) have the bridge, and a
      staircase up the crown. The hard ones (Heron Isle, Turtle Rock, Hazel
      Rock, Gull Rock, and islands 4, 6, 17 and 29 of the far sea) have the
      bridge, then a second boulder as the step at the crown.
    - Those ten are at level 10 (`RELEVELED`, `FAR_RELEVELED`; 11 is the next
      free). Every other ordinary island in both seas was laid out from four
      landings before and after, and is the same. Over 24 landings on each,
      218 of 240 have the bridge; a landing on or by the neck may have no room
      for the tor and is laid out as before. Whale Key straight from Port
      Haven's side is one of those.
    - The `hilltops` check: all of them from four landings and 12 made-up
      ones; no way over without the boulder, there and back with it, a way
      back from 3,000 misses, and the test climber from beach to summit.
    - The gallery's sheet is `hilltops`, and `level` takes `sunk=1` (the
      boulder down in its gap). In the game Turtle Rock and Gull Rock were
      climbed over the bridge to the second hill, and Lark Key's bridge
      crossed at a phone's size, by a script working the stick.
    - A boulder left within about 0.6 m of the edge is a springboard: a
      running jump off its top reaches the far side without pushing it in.
      The bridges over water (18.5b) have always been the same.
  - [x] 18.5f ([#270](https://github.com/James-Thibaudeau/tidewake/pull/270)) caves, and swimming up a
    waterfall: built, not yet played by hand. The Sinkhole's and the Falls'
    own moves from the design.
    - **A Sinkhole's cave.** The way into the hole is now a cave through its
      ring, from the beach side to the floor, 4 to 42 m long (the
      Falls' hollows are the short ones), with bends, a chamber or two, a
      lantern, glowing crystals and coins; nobody climbs over the ring to get
      in. Out again is as before: a steam vent up onto the ring where there
      is steam (medium and hard volcanoes), a ladder on an island about
      ladders, or the crag from the hole's own floor. The set piece still
      stands down in the hole.
    - **Swimming up the Falls.** Away from home the first fall is the way up
      the first tier. Walk into it pushing at it and you swim; let go and the
      water sets you down again; Space leaps. Every few seconds a surge of
      white water comes down it: met swimming it carries you back a little,
      met in a leap it goes under you. Holding the stick up always gets
      there (3 to 6 s), and nothing in it hurts. Not where the fall is ice,
      nor where the way up is a steam vent, nor near home.
    - **A cave behind a fall** further up the hill, with gold in it. Nothing
      points to it but the light of its crystals through the water. There is
      one behind the ice in the cold too.
    - **How it is built.** `ashore/caves.js` and `ashore/swim.js` (pure) hold
      the rules, `plans/coast-caves.js` and `plans/coast-swim.js` lay them. The
      ground has two heights at a cave, so `groundAt(x, z, y)` asks how high
      you are. In a cave the camera keeps out of the rock as it is drawn,
      your lantern is lit by day, and no rain or snow falls. No new control:
      the stick and Space, on a phone the same two.
    - Every Sinkhole and Falls is laid out differently and is at level 11
      (each plan's own `lv`; 12 is the next free): Star Cay, Thistle Point,
      Sprat Islet, Puffin Heights, Drift Rock, Willow Rest, Heron Atoll,
      Spindle Reach, Brine Key, and islands 8 and 12 of the far sea. An old
      save keeps its visit; the chest and coins there start fresh. Every other
      ordinary island in both seas was laid out from four landings before and
      after, and is the same to the piece.
    - Checks: `caves` (40 caves through a ring and 28 behind a fall: walked in
      and out, run and jumped at, the ground over them whole, the camera never
      in the rock nor with rock between it and you, the gold reached) and
      `swim` (23 falls of 5 to 6.5 m: up them at 30, 60 and 144 frames a
      second, surges, leaps, letting go, the climber to the summit).
    - The gallery's sheets are `caves` and `swims`. In the game Heron Atoll's
      fall was swum and leapt, the gold behind the next one taken, and Star
      Cay's cave walked through in a storm, by a script working the keys.
      Nobody has listened to the new sounds (`swimIn`, `swimStroke`,
      `swimLeap`, `swimSurge`, `fallThrough`, `fallRush`).
- [x] **Phase 19, the avalanche on Frostspire:** the ice slide off the
  summit becomes a run like Tumbledown Key's. You go down the frozen fall
  as now, the summit's snow breaks away behind you, and you slide once
  round the mountain steering, jumping and ducking, out between two horns
  of rock onto the beach. Same rules as the boulder run (`ashore/run.js`),
  with a plunge to open it and snow in place of the stone. Built; its
  design is now in [shipped-plans.md](shipped-plans.md). Not yet played by
  a person on a phone.
  - [x] 19.1 ([#142](https://github.com/James-Thibaudeau/tidewake/pull/142)) the seam: a run can have its own tuning, a mouth in place of
    an idol, a plunge to open it and a chaser that isn't a boulder; an ice
    gully to try it in. Nothing in the game changes.
    - **What 19.2 to 19.4 build on.** A level's `run` may now say
      `tune` (numbers over `ASHORE.chase`; `validateRun`, `runPilot`, the
      camera and `debug.run()` all read the merged one, `B.Q`), `mouth`
      (in place of `idol`: no plinth, no posts, no fence at the gate;
      `prompt` is its words), `plunge: { to }` (ridden by `SlideRide` from
      the mouth to `to`, then the rules at the speed it got there, easing
      down at `tune.settle`, default the ramp's rate; the chaser `lag` s
      behind all the way down and at the foot; `ctl.ride` set meanwhile, so
      the camera rides it as the ice slide) and `chaser` (on `ctl.run.chaser`
      for the art; still drawn as the boulder). `ctl.run` also carries
      `steep` and `tune`. `SlideRide` takes an `end`, and a level's `slide`
      may say `end` (a ride touched anywhere stops there); Frostspire's
      doesn't yet.
    - **The ice gully**, `tidewake.debug.run('ice')` (`'stone'` goes back):
      a ledge with the mouth, a 43 m plunge (4.7 s, 14.6 m/s at its foot),
      a 240 m trough at 10 m/s with one of each obstacle and a fork, 29 s
      in all, 59 coins (ids `gi-`), its tune `ICE_TUNE` in
      `gully-layout.js` until 19.2 adds `ASHORE.avalanche`. In the `run`
      check with the other two, plus the plunge's hand-over at 30, 60 and
      144 frames a second. Drawn in plain snow and ice, with the boulder:
      the avalanche, the ice kit and the poses are 19.3's to try there.
    - **The test gully and Tumbledown Key are held to the digit** (`HELD`
      in the `run` check): metres, seconds, spacing, the clean run's time at
      three frame rates, coins, the least lead after a mistake, mashers.
      Their runs were also traced frame by frame before and after (every
      position, speed, event and the chaser): identical. Checked by hand in
      the browser too: Tumbledown's clean run 46.52 s, 47 coins, as in Node.
    - **For 19.2:** with the plan's `lag` of 2.4 s the snow is still about
      2 s behind for the first seconds after the foot (you come off the
      plunge faster than you slide, and it closes to its 1.4 s only at
      0.15 s a second), so two mistakes in a row there are survived and the
      `run` check says so. The ice gully uses 1.6; Frostspire can do the
      same, or keep its first five seconds gentle (no two rows within
      2.5 s).
  - [x] 19.2 ([#157](https://github.com/James-Thibaudeau/tidewake/pull/157)) Frostspire's trough on paper, checked in Node. In the game the
    trough is cut into the snow (soft banks, four crevasses as dips) and
    nothing else changes: the run isn't wired in, its solids and horns aren't
    drawn or solid yet, and the slide still runs to the beach.
    - **It goes the other way round.** The plan had the trough go east off
      the pool, the way the climb goes. But the ice cave stands on the bench
      7 m east of where the fall lands, and the Tooth (at bearing -36°, not
      on the west side as the plan's sketch had it) 30 m on: east is a hook
      of 120° straight into the cave. West follows the fall's own swing, so
      the trough hooks right across the pool's ice (about 12 m in radius,
      in the first second, with nothing in sight beyond it), goes round
      west, north and east on the bench (28.5 to 32.5 m out), passes
      outside the Tooth (35 m out, 2.7 m from its rock) and comes down the
      lower glacier in one left-hand bend, with the cave inside it and 11 m
      off, to the horns at (13.6, -42.2) above the shingle.
    - **What's where**, by the second after the fall's foot: a drift at
      3.6 s; the west side an arch, two seracs with a way between, a fallen
      column; the north side three crevasses (2.5, 3.5 and 3 m) and the fork
      round a 16 m serac with the coins down the outer arm; the east side,
      under the Tooth, a meltwater stream and icicles; a breather from 17 s
      past the Tooth's foot and down the last bend; the horns at 20 s.
      56 coins (ids `av-`).
    - **The numbers:** 243 m from the tongue (a plunge of 42 m in 3.6 s,
      16.4 m/s at its foot), a trough of 200 m, 23.6 s in all (the plan's
      26 would need about 25 m more: a slower slide, or the round wider).
      No bend tighter than 21 m in radius with an obstacle in sight beyond
      it (two seconds of sight holds round the bench). Floor 3.63 m at the
      foot, falling all the way to 1.43 at the horns. The test runner
      finishes clean at 30, 60 and 144 frames a second (25.84 s) and with
      all 56 coins; one mistake leaves the snow 0.52 s behind at the least,
      any two in a row bury you, 0 of 40 mashers get through. Held to the
      digit in the `run` check (`HELD`), with the ice gully now too.
    - **On foot:** the way up crosses the trough once, on the pool, where
      nothing is cut, and never comes within 5.6 m of anything of the run;
      the crevasses are 1 m deep in the middle and shelve up to the floor at
      each side (34° at most), walked out of both ends; every serac, arch
      and drift is got past (a way through, a hop, or round by a bank).
      The climb is held to three decimals (`CLIMB` in the `frostspire`
      check): 47.883 s to the summit, 10.433 up the Tooth, 39 jumps,
      unchanged.
    - **Where it lives:** `ashore/frostspire-run.js` (pure: `TROUGH`, the
      path, `troughGround`, `layTrough`, `validateTrough`);
      `frostspire-layout.js` cuts it into `frostGround` and returns `run`,
      `trough`, `troughSolids` (seracs, arches, drifts, horns: kept out of
      `colliders` until they're drawn), `horns` and `pile` (where the snow
      stops, 10 m clear of the camp and the rowboat). `ASHORE.avalanche`
      is `{ speed: 10, gap: 4, length: [22, 40] }`, the ice gully's old
      numbers, which it now shares; `lag` 1.6 as the ice gully's.
    - **For 19.5:** add `troughSolids` to the colliders when they're drawn;
      set `slide.end` to `run.plunge.to` (it isn't set, so the plain slide
      still runs on to the beach); hand `run` to the level in
      `frostspire.js`.
  - [x] 19.3 ([#165](https://github.com/James-Thibaudeau/tidewake/pull/165)) the avalanche, the ice kit and the poses (built; seen in the
    ice gully and the gallery, not yet on Frostspire, which is 19.5).
    - **The avalanche** (`ashore/avalanche-art.js`, in the boulder's place
      when a run says `chaser: 'avalanche'`): a roll of billows from bank
      to bank, about twice your height, turning over as it comes, with
      lumps of blue ice turning over in it; heaps following it down; powder
      off its crest and at its foot, and blown on past you with bits of ice
      when it is close; it stands a quarter taller on your heels. Behind it
      the trough lies full of snow. At the gate it slumps into a heap
      between the horns and a low wash of powder rolls out. Caught, it is
      spent: the front slumps a few metres on and a mound is left where
      you were. Nothing in it casts a shadow or adds a light; every puff is
      pooled (130 at most).
    - **The ice kit** (`ashore/ice-kit.js`): a drift, a fallen column, an
      arch, a snow bridge with icicles, seracs, the great serac of a fork
      (a chunk every 2.6 m, so it follows a bend), a crevasse's and a
      stream's lips of ice, and the horns. What the snow has gone over is
      not gone but buried: a heap comes up against it, and whatever is
      taller still stands out.
    - **The poses** (`explorer-run.js`, `poseSlide`): seated, flat on your
      back under a bar, the pop, the tumble (once round on your seat),
      scrambling out of a crevasse, lying straight on the plunge, and
      buried with one arm up in a red mitten, waving. `ashore.js` gives a
      slide no stride and no footfalls.
    - **The gallery:** `show=avalanche` (the ice gully played by the game's
      rules and test runner up to a moment and held), sheets `avalanche`
      (30 cells) and `avalanche-lights` (dawn, noon, sunset, night, cloud).
      Every cell read. The gallery has no falling snow, so that light
      wasn't looked at.
    - **In the game** (`debug.run('ice')`): the test runner's clean run and
      one that is caught both play through with nothing in the console; the
      stone gully looks as it did. The run's art is about 63,000 triangles
      at its end (the stone gully's is 11,000); not timed on a phone.
    - **After playing it** (2026-12-07): on a clean run you were down under
      the bottom edge of the view, and it only looked right once the snow
      was near. A slide now has camera numbers of its own
      (`ASHORE.avalanche.cam`: pitch 0.64, 2.8 m further off, looking
      0.9 m ahead in place of 3), so you sit up in the picture from the
      start. The ice gully's last stretch is snow, not sand.
    - **Left for 19.5:** the fade to white and the words when you are
      buried (they are still the boulder's); you white with powder at the
      end; Frostspire's own horns (the kit's stand where a run's gate posts
      do); the camera at the fall's foot. Played by hand on a desktop in the ice
      gully; not on a phone.
  - [x] 19.4 ([#166](https://github.com/James-Thibaudeau/tidewake/pull/166)) the `avalanche` cue and the sounds (built; heard in the ice
    gully, not yet on Frostspire, which is 19.5). **Nobody has listened to
    any of it:** it has been measured and played through on paper only.
    - **The cue** (`avalanche` in `music/themes.js`): Frostspire's tune
      (`spire`) at 148 beats a minute, the boulder's is 136. Sleigh bells
      (the shaker on every step) and drums all through; a fiddle on the
      tune an octave down, where it is warm, with a celesta over it as
      written; a tin whistle on top once the snow is close. It is in B
      minor, the key of the cold islands' cue, so it comes in on the next
      bar with no bar of bed between. Sixteen bars is 26 s, about one
      slide. Eager and urgent, as the boulder's is. Measured at -40.6 dB
      (`cold` -40.8, `run` -41.7), no clipping.
    - **A run names its cue** (`run.cue`, read by `music-cues.js` through
      `running.musicMoment()`): the ice gully's and Frostspire's say
      `avalanche`; a run that names none, or one the score doesn't have,
      gets the boulder's. The rule is otherwise the boulder's: everything
      once it is close.
    - **The stings:** `avalanche-out` (between the horns: a celesta up the
      key's bright chord, D in B minor) and `avalanche-buried` (a
      squeezebox letting its breath go, three notes down).
    - **The sounds** (`audio/ashore.js`): `snowCrack` (the cornice: three
      snaps along the rim, the slab dropping, the roar gathering),
      `snowRoar` (kept coming while it chases, louder the nearer it is,
      with powder hissing past once it is close), `snowThump` (a tumble,
      and whatever the snow goes over) and `snowBury` (caught; and at the
      horns with the powder settling after). `run-play.js` picks a run's
      sounds and stings by its chaser (`VOICE`); the boulder's are what
      they were. Levels set against the boulder's by rendering both
      offline: the roar is within 0.5 dB of the boulder's rumble far and
      close; the crack peaks 3 dB over the boulder breaking loose.
    - **In the game** (`debug.run('ice')`): a clean run and one that is
      caught both play the cue, the crack, the roar and the right sting,
      then go back to the island's cue, with nothing in the console; the
      stone gully plays the boulder's cue and sounds as before.
    - **The checks:** `music` holds the cue to being eager, with drums
      from the start, a layer more at 3, in the key of the cue it follows
      and quicker than the boulder's; `run` holds every run with an
      avalanche to naming the cue, the others to naming none, and
      `VOICE` to real sounds and stings for both chasers.
    - **Left for 19.5:** the puffs a run kicks up are still stone dust;
      the words when you are buried; the cue asked for from the tongue to
      the horns on Frostspire itself (the `frostspire` check).
  - [x] 19.5 ([#183](https://github.com/James-Thibaudeau/tidewake/pull/183)) together on the mountain (built; played through by the test
    runner and by hand in the browser preview on a desktop, and looked at at
    phone size; **not yet played on a phone, and nobody has listened**).
    - **Off the top:** the summit's tongue offers *"Slide down"*; going off
      its end or taking the prompt is the run (`runOffTop` in `run.js`:
      idle, within 2.5 m of the mouth). The plain slide is still there for
      the rest of the fall (touch it lower down and you ride it to the
      fall's foot, `slide.end` = `run.plunge.to`, and walk on from there).
      `slide.js` asks `running.offTop(s)` before starting a plain ride.
    - **The cornice** (`corniceParts`, `crackParts` in `frostspire-art.js`):
      snow lumps along the rim each side of the tongue while the run waits.
      As you go off the top it tips out over the edge and drops down the
      fall, leaving a fresh blue break, which stays while the run is on and
      until it's ready again.
    - **The trough's solids** (seracs, arches, drifts, the horns) are in the
      game's colliders now (`frostspire.js`); the climb's own checks still
      run without them, and nothing of the climb changed (47.883 s, 39
      jumps). The horns are the ice kit's (`look: 'horn'`), standing where
      `L.horns` says, solid.
    - **Buried:** a white fade (`ui.fade(…, tint)`), *"Buried! You dig your
      way out, back at the top."*, and you are back at the summit facing the
      mouth (`run.back`), the cornice back on the rim. The boulder's words
      are unchanged.
    - **Out between the horns:** the banner *"Out between the horns"*, then
      the parka's card the first time. You are white with powder
      (`dustWith` in `explorer-run.js`: every material's emissive, the face
      left alone) and shake it off over 1.3 s with puffs of snow; the heap
      lies against the horns for the rest of the visit. The checkpoint moves
      to the beach. Climb back to the summit lantern and the run is ready
      again (`run.rearm`).
    - **Snow, not stone:** every puff a run kicks up on Frostspire and in the
      ice gully is snow (`VOICE.dust`), and a fall in a crevasse thumps
      instead of crumbling.
    - **The camera** comes off the slide's at the fall's foot with no cut:
      the run camera's turn eases in over 1.4 s after a plunge (about 2° a
      frame at most across the hand-over, from 9.5° before).
    - **The fur parka** (`top:parka`, `found:frost`, hint *"Out between the
      horns, below Frostspire"*): quilted brown hide, a fur ruff, hem and
      cuffs in the hood's fur, bone toggles, no belt. Given at the end of
      the first run out (`level.keepsake`), with a card. Looked at in the
      gallery with the hood on and off in every pose of the slide
      (`parka-slide`) and from behind with every bag (`tops-back`).
    - **The chart:** a star by Frostspire's mark once every coin came out in
      one run (`rec.all`), as Tumbledown Key's.
    - **Honours:** `frost:avalanche` (out between the horns) and `frost:all`
      (every coin in one run) are live; Phase 20's two came with 20.5.
    - **The score:** the `frostspire` check asks `cueFor` every frame of a
      run on Frostspire itself: `avalanche` from the tongue to the horns
      and the island's own before and after. Not listened to.
    - **The gallery:** `show=avalanche&level=frostspire` plays Frostspire's
      own run (`at=cornice|break` added), and the explorer takes the outfit
      subject's dress (`top=parka&hat=furHood`). Sheets
      `avalanche-frostspire` and `parka-slide`; every cell read.
    - **Debug:** `tidewake.debug.frostspire('summit' | 'slide' | a lantern)`.
    - **Not checked:** an honour's banner in the game (Node checks only), and
      the star on the chart in the browser. The run's art on a phone's frame
      time.
  - Fix ([#261](https://github.com/James-Thibaudeau/tidewake/pull/261)): landing on Frostspire you looked straight up the run's way out, and
    could walk into it between the horns, among 56 coins that can only be
    picked up on the run. Now it is snowed in until you have stood on the
    summit (`runSnow`, `troughSnow`): plain snow to look at and to walk on, the
    coins, the ice and the horns under it, and *coins left* counts the climb's
    51 alone. On the summit the snow clears in 1.4 s and the count takes in the
    run's; it closes again when you climb down without sliding, and behind the
    horns once a run is over (the coins you missed used to stay on show). The
    run itself, its record and saved coins are as they were. Checked: the climb
    to the digit over the snow, nothing you need under it, a walk across it
    everywhere (`frostspire`), and played through with the test runner. Not
    yet played by a person.
- [x] **Phase 20, the wailing in the north:** a rumour on Frostharbor's
  board of a wailing on the ice and a Yeti on a hill. On a cold island near
  Frostharbor, after a short climb, a Yeti sits on a plateau tangled in a
  whaler's ropes. You run round him untying six knots while he throws
  snowballs; three hits and you're knocked out and start again. Freed, he
  stays on the island. The design is *Phase 20* in
  [shipped-plans.md](shipped-plans.md#phase-20-the-wailing-in-the-north-shipped).
  - [x] The words, approved first ([#160](https://github.com/James-Thibaudeau/tidewake/pull/160)): [yeti-text.md](yeti-text.md), approved
    as written on 2026-12-07 (36 lines: the rumour, the wail at sea, the
    plateau, the freeing, the hand-in and the flag, the Sightings card,
    Grandma's line). The island keeps the name Whaler's Fell, and the
    hunters are the Haugen brothers. Nothing reads them until 20.5.
  - [x] 20.1 ([#148](https://github.com/James-Thibaudeau/tidewake/pull/148)) the fight on paper: rules, the plateau, a test runner, checked
    in Node. Nothing in the game changes. `YETI` in `config.js`; the plateau
    in `ashore/yeti-layout.js` (32 m across, a bank 1.1 m high round the
    rim with a gap where the path comes up, the lantern there, six stakes
    11 m out, ropes from his shoulders 1.4 m up to the knots 0.3 m up, three
    rocks; the climb a stub for 20.2); the fight in `ashore/yeti-rules.js`;
    the test runner, `yetiPilot`, in `ashore/yeti-pilot.js` (beside the
    rules, as `run-check.js` is beside `run.js`); the `yeti` check. What it
    shows: the ropes are 0.54 m up where the inner ring (9 m) crosses them,
    a hop, and nothing reaches the outer ring (13.3 m); from every one of 684
    spots on the plateau a runner reacting 0.35 s late gets clear of every
    throw (where you are, where you'll be, a fan, a roller) with at least
    0.6 m to spare; a fan's snowballs land 2.6 m apart, leaving 0.9 m
    between their splashes for a runner's middle, so the plateau stayed 32 m
    and the fan three; every one of 10,944 knock-backs lands on plain snow
    (1.5 m at most); the runner frees him in 30.2, 32.3 and 31.6 s at 30,
    60 and 144 frames a second without a hit (and without one in 60 runs
    over 20 of his dice); one standing still is out in 6.4 s; ten that untie
    without looking are all knocked out, and all free him within five tries.
    Changed from the plan: **untying takes 1.8 s, not 1.2.** At 1.2 a knot
    fits between two throws, and one who never looks was knocked out only 2
    times in 10 (at 1.5, 7 in 10). Decided here, for 20.2 and 20.5: he throws
    only at someone more than 3 m from the lantern, so it is a safe place to
    stand; a roller takes every fourth throw at 2–1 knots, only at someone
    7 m off or more, rolls over the ropes and breaks on a rock, a stake or
    the bank; a knock-back goes away from the splash, turned until it lands
    on flat snow and crosses no taut rope; the taut ropes are thin walls in
    `level.movers`, never less than 0.12 m over a step, so nobody stands on
    one.
  - [x] 20.2 ([#158](https://github.com/James-Thibaudeau/tidewake/pull/158)) the island and the climb, playable from `debug.yeti()`, and
    20.5's first piece, the save's record. The island is **Lark Rest**
    (`YETI.was`), renamed with no dice to Whaler's Fell
    (`SECRET_ISLANDS.yeti`; a first go until the words are approved): cold,
    69 m round, 1.3 km from Frostharbor and 2.6 km from any other level of
    its own. Saltire Cay, nearer, is too small (58 m, a bar); the other cold
    islands within 2.5 km are too far out or by Archway Isle. The level is
    the island turned half round (`YETI.at`), the plateau at the head of
    its teardrop, so 20.1's plateau and numbers are untouched. The climb in
    `ashore/yeti-layout.js`: the beach with the whaler's wreck in the
    shallows and the rowboat beside it, four snow ledges up to a shelf at
    12 m (a lantern), a 7.5 m iron ladder up a rock face to a shelf at
    19.5 m (a lantern at its head), a patch of ice, three rocks up to the
    rim at 24 m across a gust, and banks of snow along the path onto the
    plateau; on the way, a torn net on a rock, a crate and the whaler's
    bell; the poppy on the plateau's far rim. `ashore/yeti.js` builds it in
    the cold kit with plain shapes for him (spheres; he turns to you, lifts
    an arm to throw, stands when free), the ropes (taut and slack), the
    knots, snowballs with their shadow rings and the rollers, and runs
    `YetiFight` before the controller (`level.fight`), with the *"Untie"*
    prompt from the plan. `ashore.js` picks it by name. `debug.yeti(at?)`:
    the beach, `'plateau'` (by the lantern, him angry), `{ knots: n }`,
    `'freed'`. What the checks show: the coast within 0.6 m of the table
    the level is laid on; the climb 100 m, 7 hops (0.9 m up, 0.8 m across
    at most); 174 run-and-jumps at the three cliffs find no way up but the
    one laid; the test climber from the beach to the plateau's lantern in
    21 s (it runs the long stretches; about 30 s at a walk), up and down
    the ladder in the `ladders` check, and to the flower in 6 s more; Lark
    Rest leaves `RELEVELED` (a level of its own is at 0: an old record
    keeps visited and its chest). In the browser: landed from
    `debug.yeti()`, the lanterns stand on their shelves, the ladder climbed
    to the upper shelf, the prompt, kneeling, three hits and the knock-out
    and coming round by the lantern, `'freed'`; no console errors.
    `state.yeti = { stage, tries, best }` is in (`normalizeYeti` in
    `yeti-rules.js`; old saves `none`; `tries` never written; nothing
    reads it yet).
  - [x] 20.3 ([#184](https://github.com/James-Thibaudeau/tidewake/pull/184)) the Yeti, the ropes, the snowballs and the poses, swapped in
    for 20.2's plain boxes. **Him** (`ashore/yeti-art.js`): in the props style,
    a shaggy white lump (faceted fur with tufts, blue-shaded underneath), a
    blue-grey face with round eyes under fur brows, a cowlick, a big mouth with
    two teeth, and blue-grey hands and soles; a skeleton of joints posed by hand
    (`buildYeti().update(dt, t, act)`): sitting tangled (sulking, rocking,
    tugging at the net, feet up with their soles out), scooping, throwing (the
    arm cocked back, the other flung out, tongue out to aim, then over and
    let go), rolling (the great snowball patted together, then a shove),
    roaring (when you're knocked out), standing, waving and loping. The cargo
    net is his: a diamond mesh of rope over his shoulders that slides off when
    he's free and lies in a heap behind him. **The ropes** (`ashore/yeti-ropes.js`):
    split stakes with an iron band in heaps of snow; a knot lashed round each
    stake's foot that swells and wriggles as you work it; each rope a tube taut
    from his shoulder with a little sag, shivering when he tugs; untied, it
    whips back across the snow, its end flung up, and lies in loops. **The snow**
    (`ashore/yeti-snow.js`): snowballs that leave his hand and spin, each
    with a shadow ring on the snow that darkens and grows as it falls; the
    splash (lumps flying, a puff, and a splat left lying for a few seconds); the
    great snowball patted together in front of him, rolling and kicking up
    snow, and bursting where it stops; and the snow on the screen after a hit
    (drawn in clip space, opaque and at the near plane, so the ink edges
    outline it, off to one side of the middle; it slides down and thins out in
    2 s). **The explorer** (`explorer-yeti.js`, `ctx.yeti` from `level.fight.pose`):
    kneeling at a knot, both hands tugging in turn; the splat (arms flung up,
    snow stuck on the face for a second before it drops); dazed (sat down in
    the snow, wobbling, stars going round); and the snowball on the head (a
    heap on the hat, a squash, a shake that throws it off: `level.fight.bonk()`,
    for 20.5's freeing). In play from `debug.yeti()`: he faces you, scoops and
    throws, rolls at 2–1 knots, roars while you're out, and on the last knot
    stands, the net slides off and he waves now and then. **The gallery**:
    `show=yeti` (`gallery/yeti-view.js`: the snow played by the game's own
    fight to one moment and held), sheets `yeti` (26 cells) and `yeti-lights`
    (six under five lights), every cell read; the `yeti` check holds both
    sheets to what they show. In the browser: the fight played from
    `debug.yeti('plateau')`: throws, three hits to the knock-out and back,
    kneeling at a knot, freeing him from the last one, the bonk; no console
    errors. Left for 20.5: the freeing scene (`bonk()`, the lope to the rim,
    sitting down there), him on the rim at sea, the sounds' hooks.
  - [x] 20.4 ([#182](https://github.com/James-Thibaudeau/tidewake/pull/182)) the wail, the `yeti` cue and the sounds. **Nobody has
    listened to any of it.** The cue `yeti` in `music/themes.js`, on a theme of
    its own (`THEMES.yeti`): a scamper in B minor, the cold islands' key, so
    it comes in over the climb's cue on the next bar with no bed between;
    tiptoeing up the chord, a scurry that pounces back down, and his stomp,
    low and heavy. A fiddle over an oom-pah on the horn and a shaker; with
    four or three knots left a celesta doubles the tune and a harp and a
    bodhrán join; with the last two a tin whistle an octave up and a frame
    drum. Eager (it starts on its tune and never rests), urgent and plain.
    The director plays it ashore while `s.yeti` is `{ left }` (knots still
    tied), a layer more with each of his tempers (`YETI.stages`), above the
    island's cue and under a run or Sable; **20.5 has to hand it over** in
    `game.musicNow()` while he is angry and tangled, and stop once he is
    free. Two stings: `yeti-freed` (a fiddle up the bright chord to a long top
    note) and `yeti-out` (a celesta wobbling round and down, the stars round
    your head). The sounds in `audio/yeti.js` (`YetiSounds`, mixed into
    `SoundSystem`; `audio.play(name, opts)` with `opts.volume`, `opts.delay`):
    `yeti-wail` (one voice, a rise and a slow sigh; `near` 0 is far off,
    dark, with an echo off the ice, 1 open, rough and breathy), `yeti-call`
    (the happy whoop and yodel, and the answer 2 s later from far across the
    ice; `answer: false` for none), `yeti-roar` (cross, not fearsome),
    `yeti-huff` (his laugh), `snow-whoosh`, `snow-splat` (`hit` on you,
    `big` the roller breaking up), `snow-roll` (`dur`) and `rope-whip`. His
    voice is two sawtooths and a sine through a vowel's two formants, with a
    growl and breath (`yetiVoice`). Nothing in the game plays them yet: 20.5
    wires them to the fight. To try them, the jukebox's new *Sounds* row and
    `jukebox.sound(name, opts)`, and `jukebox.measureSounds()`. Measured:
    the cue at -40.9 dB (peak -26.2), among the other cues' -39.6 to -42.5
    (the ghost ship's meant to be faint), and cold's -40.8; no
    clipping; the sounds' peaks between -24.7 dB (the laugh, the far wail)
    and -12.7 dB (the rope's crack), beside the hoot's -18.9 and the crack's
    -15.7, none clipped; the whoosh, at -28.2, is meant to be quieter than
    the splat it comes before. The `music` check holds the cue to its theme,
    eager, urgent and plain, a layer more each temper, in the cold key with
    the tune on the next bar, the director's table for 6 to 1 knots, the two
    stings, and every sound the jukebox offers to one `audio/yeti.js` plays.
  - [x] 20.5 ([#188](https://github.com/James-Thibaudeau/tidewake/pull/188)) together. **Nobody has played it as a person, nor on a real
    phone, and nobody has listened to it.** Its first piece, `state.yeti`,
    came with 20.2.
    - **The rumour** (`yeti.js`, `game.yeti`): on Frostharbor's board once the
      ice spikes are fitted (refit 4), the old salt's card with *"I'll go and
      look"*; the Haugen brothers in the harbour talk. Taken, it is a story
      quest (`yeti`), pinned, with a search circle 300 m across set 140 m off
      the island by its id, so the island is in it but not at its middle.
    - **The wail at sea:** at night or in fog within 900 m, every 8 to 14 s,
      nearer and louder the closer you sail (`YETI.sea`). The first time a toast
      says which way (*"Something is wailing, far off to the west."*), and
      again under 260 m. It stops once he is free.
    - **Ashore** (`ashore/yeti-play.js`, `YetiPlay` in `ashore.js`): he wails
      while you climb; the first time up a roar and the banner *"A Yeti!"*, then
      the tip; three mittens under the island's card (`#apMitts`) while you're
      up there; the whoosh, roll, splat and rope's whip from the fight's events;
      *"Splat!"* on a hit, the kneeling tip after a hit while untying, the
      roller's line the first time; knocked out, his roar, the `yeti-out` sting
      and a fade at 2.4 s, back by the lantern at 3 s. The score's moment
      (`musicPlace` → `s.yeti`) while he is tangled and angry.
    - **The freeing** (`ashore/yeti.js`, from `fight.cues`): the net slides off,
      he scoops one more and drops it on your head (the bonk and *"That one was
      on purpose…"*), laughs and shakes like a dog, lopes to his spot on the
      rim (`YETI.rim`, `T.rim`), calls (and 2.3 s later the answer from across
      the ice) and sits. The `yeti-freed` sting and the banner *"Free!"*. Saved
      at once: `stage: 'freed'`, `best` the fewest hits, his Sightings card.
      Later landings: he sits on his rim (a collider there), waves now and then
      and throws one at nothing, anywhere you are on the plateau.
    - **The arena camera** (`camera.js`, `level.arena`): on the plateau until he
      has sat down, him as a second subject, eased in over a second with no
      cut: behind you and turned towards him, from a little further back, the
      view drawn a fifth of the way towards him. On a phone held upright, from
      higher up, turned quicker and drawn further towards him. Measured over 28 s
      of the test runner: he never came within 8% of the picture's side at
      1.33 or 0.46; you sat between 0.47 and 0.68 of the height on desktop,
      0.61 and 0.79 on a phone, him between 0.24 and 0.37, clear of the cards.
    - **Told at Frostharbor** (docking there, freed; also a save that freed
      him without the rumour): 250 gold banked, a quest counted, and two cards,
      the old salt's and the hunters' with the Yeti flag (`flag:footprint`, a
      white footprint on blue, given then so the paint yard doesn't announce it
      again). The hunters then tell your story.
    - **At sea and on the chart:** once he is free he sits on his rim at sea
      (`sea-yeti.js`, half again as big, waving and throwing now and then when
      you're within 600 m); the chart shows a white footprint on his plateau
      (`I.mark`, `ui/landmarks.js`) once he is free.
    - **Elsewhere:** his Sightings card (*"The Yeti of Whaler's Fell"*, with a
      picture; the count says how many splats); Grandma's line (`yeti:freed`,
      row 51 of [grandma-text.md](grandma-text.md)); a topic for Ollie (not in
      the approved words: a first draft in `pen-pal-text.js`); his two honours,
      `yeti:freed` and `yeti:clean`, live and in `tools/honours-ids.json`.
    - **Debug:** `debug.yeti('home')` (him on his rim, as on a later landing)
      and `debug.yeti({ stage })` beside the others; untying the last knot in
      play from `{ knots: 5 }` saves it.
    - **The `yeti` check** adds: his spot on the rim clear of every stake, rock,
      the lantern, the flower and the path, facing out; the rumour only at
      Frostharbor after refit 4; no wail by day in clear weather, one at night
      or in fog, louder nearer, none past 900 m or once he's free; the search
      circle round the whole island; freed kept with the fewest hits; told only
      at Frostharbor and only once; the flag earned once told; his card, its
      picture, Grandma's line; every line of `yeti-text.js` used.
    - **In the browser** (desktop and a 375 × 812 phone): the board, the wail,
      the fight, three hits and the knock-out, the freeing played by the test
      runner, a later landing, the hand-in, the card, the chart, the flag on the
      mast and both honours; no console errors. Found and fixed: he slipped out
      of the side of a phone's picture (the view now turns quicker there), and
      from the top of the path, 24 m off, he never waved.
    - **Not checked:** how the throws, the hop over the ropes and a try's
      length feel to a person (a person standing still is knocked out in about
      6.5 s; the test runner frees him in about 30 s); a real phone's frame
      time on the plateau; the sea figure looked at only by its numbers (on its
      rim, at ground height, facing out), not in the gallery.
- [x] **Phase 21, Honours:** the game's achievements. About fifty things
  worth doing (55 at first, one secret, four waiting on Phases 19 and 20),
  each a rule over the save, as Grandma's news is, so an old save has what
  it has already done; a banner that never gets in the way; a page in the
  journal; three paints at 10, 25 and 40. No stat, no new game art, music
  or sound. Planned for Opus and Sonnet: only the stamps' art (21.5) asks
  for Fable, and the phase is done without it. Design in
  [shipped-plans.md](shipped-plans.md#phase-21-honours-shipped); 21.1 to
  21.5 done. Its four waiting honours are all live: 19.5 switched on two
  (`frost:avalanche`, `frost:all`) and 20.5 the other two (`yeti:freed`,
  `yeti:clean`).
  - [x] 21.1 ([#167](https://github.com/James-Thibaudeau/tidewake/pull/167)) the rules on paper: nothing in the game changes. The list,
    the rules and the page's rows (`honours-rules.js`, pure: `honourFacts`,
    `earned`, `progress`, `listed`, `look`, `rewardsDue`, `canShow`), the
    words (`honours-text.js`), `HONOURS` in `config.js`, `state.honours`
    (`{ got, noted, fresh, caught }`) through the save, and the `honours`
    check (`tools/honours-ids.json`). Settled: two of the five **noted**
    honours had a record already: a port's quest board is drawn the first
    time you tie up there (`quests.boards`, so *A berth in every port*), and
    `stats.quests` counts board jobs handed in (the two tallies; no `tally`
    in the record). Only *Any port in a storm* and *By lantern light* start
    from nothing on an old save. "Every chest" is 99: the landable islands
    and Old Saltmarsh, not Saffron Reach, the Yeti's island or the ridge
    walk, and the check lays out 102 levels to prove each is a real chest.
    The six distances stand: no real save on this machine to read, so they
    rest on the plan's figure and the boat's own numbers.
  - [x] 21.2 ([#172](https://github.com/James-Thibaudeau/tidewake/pull/172)) the game's side: earned as you play, the banner, the rewards.
    `honours.js` (`game.honours`) listens to the game's events and looks the
    record over at most once a frame, every 5 s as a heartbeat (the distance
    sailed has no event), on stepping back aboard and when the journal calls
    `check()`; what is earned is saved at once, mid-wreck included. It notes
    `port:<id>` (as first laid out) and `storm` on `dock`, and `night` on a
    new `chest` event from `ashore.js`. Banners wait in their own queue,
    handed to `ui.banner` one at a time when it is free and `canShow` holds
    (story, found and Sightings cards count as a card); the chime is the
    Sightings log's. Settled: the banner sits under the port's screen, so
    docked an honour is a toast instead; an old save's count waits for the
    helm and holds the queue behind it, so the rewards it gives come after.
    The three paints are `flag:honours`, `cloth:honours` and `paint:gilt`,
    one `honours` rule that reads the count from `ctx` (a rule is now handed
    its item); `honours.js` gives them the moment the count reaches them,
    with *"New at the paint yard"*. `debug.honours()`, `debug.honour(id)`,
    `debug.honours('reset')` (the next look is then an old save's), in
    `debug-honours.js`. Known: `stats.quests`, which *Odd jobs* and
    *Dependable* read, counts every job handed in, not only the boards'
    (castaways, reports, the crew's favours, and the refugees' twice).
  - [x] 21.3 ([#171](https://github.com/James-Thibaudeau/tidewake/pull/171)) the journal's Honours tab (at once with 21.2): `ui/honours.js`, after
    Sightings. The head (*"12 of 55"*, the next reward named by the paint yard, or by
    its shelf until 21.2 adds the three), then each group with its own tally, two
    columns, one on a phone held upright. Earned rows are gold with the day (or
    *"before the page was kept"*); not yet is pale with a bar and *"17 of 25"*; hidden
    ones a dashed empty ring and *"Not yet"*; the secret only once earned. Settled:
    a rung of the distance ladder shows no bar until the rung before it is passed (the
    rules clamp it to where it starts, which read *"100 of 250"* at 0 km). Rows are not
    buttons: Tab and ↑ ↓ move through them; a gamepad opens and closes it with Y, as
    the other tabs. On a phone the journal's tabs sit four to a row, icon over name.
    The stamps are plain (`HONOUR_ART`: a ring and a letter in the group's ink,
    S, J, R, A, W, P). The world's facts come from `game.honours.W` if 21.2 keeps them
    there, else the page makes its own; 21.4 should settle on one (21.2 keeps
    them as `game.honours.W`, made on the first look, and `game.honours.facts`).
  - [x] 21.4 ([#174](https://github.com/James-Thibaudeau/tidewake/pull/174)) together, the recipe and the docs. A gold dot on the
    journal's Honours tab and on the journal button while `fresh` has
    anything (`honoursDot` in `ui/honours.js`); the Honours page empties it
    (`game.honours.seen()`), and one earned while the page is open redraws it
    where you were (`honoursChanged`, called from `check()`). Opening the
    journal looks the record over first. The page reads the game's facts
    (`game.honours.W`); its own copy is only for a game with no `honours`.
    In the browser at desktop and phone sizes: a rogue wave at sea, the first
    step ashore and a paint bought at Port Haven (a toast there), each
    entered with its day and the dot; one earned during Sable's race waited
    five real seconds with no banner and showed when the race ended; an old
    save (its record taken out, reloaded from the title) got one banner,
    *"Honours: 11 already yours"*, no dot, and *"before the page was kept"*
    on the page; nothing in the console; the save restored. The
    `browser-test` skill has an *Honours* recipe. `CLAUDE.md` has an
    *Honours* line (a feature brings its honours), `README.md` lists
    `honours.js`, `debug-honours.js` and `ui/honours.js`, and Phase 21's
    design moved to `shipped-plans.md`. Known: `debug.honours('reset')` on
    a save that has spent its gold below *A full purse*'s mark won't give that one
    back (the record is the only proof of it), as the rules intend.
  - [x] 21.5 ([#179](https://github.com/James-Thibaudeau/tidewake/pull/179)) the six stamps drawn: `HONOUR_ART` in `ui/icons.js`, keyed by
    `STAMPS`, an anchor, a book, a red sail, a boot, a whale's tail and a
    lantern, each in its group's ink on cream, pressed a little crooked
    with gaps where the ink ran short and a faint second print; pale grey
    with no paper for one not yet earned. The same stamp sits above an
    honour's banner (`ui.banner(title, sub, stamp)`, `#bannerArt`; smaller
    on a short screen); a toast in port and the old save's count have none.
    Seen in the game: the page at phone width, earned and pale, all six at
    the row's 42 px, and the banner; the save restored.

## Next up

What is left of [feature-plan.md](feature-plan.md). Phase 26 (New Saltmarsh on
foot) is built, people and all (26.4), and waits to be played: nobody has walked it by hand.
Phases 22 and 23 are built and wait to be played: whether the slow walk under
water is fun is still the user's call, and nobody has done it by hand. Phase 24 is built, 24.8 (the far
sea put together) included; so is 24.9 (its sea life), and what is
left of it is a voyage made by a person, and 19 working lines to be read (sections 13 and 14 of
[far-sea-text.md](far-sea-text.md)). Waiting to be played in it:
24.5, his last cairn, 24.6b (Rowanmouth: the race in, the house on the hill, and
the town on foot), and 24.8. 24.7 (Warmwell and Lionhead) has been played. 24.6a,
the eastern town kit, and its near kit wait to be looked at in the gallery.
Phase 25 is all built; 25.7, 25.9 and 25.10 wait to be played, and a phone and an
older laptop to be measured (open the game with `?measure`). Phase 27 (room in the
streets: a performance pass for the towns on foot) and Phase 28 (festival nights) are
designed, and 28.1 and 28.4a (the festivals and their games on paper) and 28.5 (the score) are built; the festivals' words have had their second pass, and the changed and new lines wait to be read. Left over from shipped phases (some of the plans' own moves) can be picked up any time.

- [ ] **Phase 22, a walk round the harbour:** *"Step ashore"* on the port
  screen, and the town you sailed up to is a level laid from the same
  `layoutTown`: the menu's tabs as places with doors, keepers and
  townsfolk with lines, his crew where they live, castaways at home, Sable
  on the pier, Grandma on her porch, and a bench with a view at the top of
  each town's feature. The menu stays as quick as it is. Design in
  [shipped-plans.md](shipped-plans.md); all six PRs are built, and nobody has
  walked it by hand yet.
  - [x] 22.1 ([#169](https://github.com/James-Thibaudeau/tidewake/pull/169)) the walkable town on paper, and the `townwalk` check. Each of the
    nine towns is a level in Node (`ashore/town-level.js`, the ways up in
    `town-ways.js`, the rules and the test walker in `town-walk.js`). Every
    place and every bench is walked from the pier and back by the real
    controller. Nothing anyone can reach is stuck or has a fall over
    `safeDrop` onto anything but water. Some ways changed from the plan:
    the towers' stairs go round the shaft, Coralgate's and Brightwater's
    flights moved, and Driftwood's boardwalk gets a step up from the quay.
    Roofs and rails keep you off them with tall colliders (`air`, `rail`).
    The design says what changed and what 22.2 and 22.5 had to draw.
  - [x] 22.2 ([#189](https://github.com/James-Thibaudeau/tidewake/pull/189)) Port Haven on foot, plainly. *Step ashore* on Port Haven's port
    screen walks the town (`towns.js`, `ashore/town.js`, `ashore/town-play.js`):
    the level is 22.1's, its way up drawn plainly, and the rest is the sea's own
    town, islands and moored ship, lent to the level and given back, so the port
    screen is as quick as it was. Each place has a ring and a sign (a red dot for
    the board's quests and Grandma's news); its prompt opens that pane of the
    port screen with *Back to the town*. The prompt at the pier goes back aboard.
    A save or reload in town is a save in port, and the music is the port's.
    `tidewake.debug.town(port?, at?)`; the `townplay` check. Walked in the browser
    at desktop and phone sizes. Left for later: no
    `state.towns` yet; only Port Haven can be walked (`WALKABLE`).
  - [x] 22.3 ([#190](https://github.com/James-Thibaudeau/tidewake/pull/190)) the near kit and the ground's texture, for the home style
    (Port Haven, Saltmarsh Harbor, Driftwood Landing; the other styles' come
    with 22.5). `town-near.js` (pure) lays it on a town level: frames,
    thresholds and handles at the doors, sills and window boxes, a sign and
    the goods at each keeper's door, the notice board, benches, nets, pots,
    barrels and crates on the quay, a pump and benches on the square, flower
    pots, washing across the lanes (never lower than 2 m over the ground),
    kerbs and the quay's coping. `ashore/town-art.js` draws it and the town's
    own ground textured in the same draw (`ashore/town-ground.js`: flagstones,
    cobbles, setts, earth, boards, masonry), and hands back the furniture as
    colliders; `town-shapes.js` now tags its ground batch by what is laid (the
    sea view is the same to the pixel). The budget on foot is 18 draws and 72k triangles
    (Low 14 and 40k); the three towns take 14 and 52-54k (Low 11 and 28-29k).
    The `townnear` check holds the kit to the town: within the budget, out of
    the places, the pier and the way up's foot, on level ground, headroom
    under the washing, and every town still walked by the real controller with
    the furniture in it. The gallery's `street` subject and the `town-street`,
    `town-streets` and `town-street-low` sheets show it.
  - [x] The near kit in the game ([#200](https://github.com/James-Thibaudeau/tidewake/pull/200)): walking Port
    Haven draws it, with the ground textured, and going aboard takes it away
    again. The level is laid on the ground as it is drawn: the sea's own heights
    (`drawnHeight`, now in `island-forms.js`) and the paving's own triangles
    (`laidTop` in `town-shapes.js`), so feet, furniture and stones agree to the
    centimetre (before, up to half the paving was more than 5 cm off your feet,
    and 36 cm at worst). `walkNear` in `town-near.js` puts the furniture among the
    colliders and the kerbs underfoot. In the game the town takes 14 draws, 11 on
    Low. The camera keeps out of the houses (`STREET` in `ashore/camera.js`, for a
    level with `streets`): with a wall behind you it rises to look down over your
    hat, where it used to stop 1.4 m from your back, and it knows the signs, sills
    and flower boxes over your head. `townplay` now lays the town as the game
    does and holds all of this to it. Walked in the browser by a script, on High
    and Low, by day and after dusk: every place and its pane, the bench, and
    aboard and back twice. Nobody has walked it by hand yet, nor on a phone.
  - [x] The words ([#175](https://github.com/James-Thibaudeau/tidewake/pull/175)) in [town-text.md](town-text.md) (118 lines), approved as
    drafted on 2026-12-22: "the old salt" in lowercase, a fur collar as
    Frostharbor's keepsake, a paper lantern for the mast as Lanternfall's.
  - [x] 22.4 ([#202](https://github.com/James-Thibaudeau/tidewake/pull/202)) the people of Port Haven. The five keepers stand at their
    doors, each with a look of their own, and say one line a visit, in turn, never
    after you have opened their pane; the old salt's first word comes once.
    Twelve townsfolk by day, seven standing and five on walks; after dark four are out,
    with lanterns. Four have a line, and two say the harbor's
    talk, which is the Quest Board's own (`towns.harborTalk`). *Talk* beside
    somebody says it again. Grandma is on her step by day and leans out of her lit
    window at night. Sable stands on the pier with the Redwing at her mooring when
    they are in port, and *Talk* there opens the board with the rematch card (a
    rematch taken on foot goes aboard first). His crew and the castaways are
    placed by where they live, so nobody extra is at Port Haven yet.
    Nobody has a collider: walkers go round you, or wait, and whoever stands steps back.
    The rules are pure (`town-people.js`, `ashore/town-crowd.js`, `town-lines.js`,
    `town-record.js`); `ashore/town-folk-art.js` draws them all in 3 draws and
    `ashore/town-people-play.js` is the game's side. On foot the town is now at 17
    of 18 draws and 71.8k of 72k triangles, Low 14 of 14 and 39.6k of 40k (the
    Redwing, like your own ship, isn't in that count). The save keeps
    `state.towns`. The pause screen's button reads *Back to the ship* in a town, and a
    fall into the harbor has its own words. The `townfolk` check walks everybody
    for five minutes at 30, 60 and 144 frames a second with you in the way. Walked in the browser by a
    script, by day and night, on High and Low and at a phone's size; nobody
    has played it by hand.
  - [x] 22.5 the other eight towns, in three pieces. All nine can be walked.
    - [x] **Northwatch, Coralgate and Frostharbor on foot** ([#205](https://github.com/James-Thibaudeau/tidewake/pull/205)). *Step ashore* at each, with a
      near kit in the northern style (`town-near-north.js`, pure: told as its
      differences from the home kit, with looks for the coral and the snow), the keepers
      and nine townsfolk a town with the approved words, and Bram, Pip, Ingrid
      and the castaways where they live. The ways up are drawn as they are
      walked: through a gap in the fort's back parapet, up the gate's flight and between
      the lamps to the longhall. New on the ground: snow, swept snow
      and ice in `town-ground.js`. Frostharbor has a frozen pond with a skater, lamps
      up the path to the hall, and snow lying over its grass almost down to the
      beach, from the sea too (`snowed` in `town-styles.js`: colour only, its heights and
      trees are the same; its fruit trees are now firs and its flower beds firewood).
      The seal hunter has another line once the Yeti is free. On foot, by the
      `townfolk` check with 19 people out: Northwatch 65k triangles, Coralgate 69k, Frostharbor
      70k, at 17 of 18 draws; Low 37k, 40k and 40k, at 14 of 14. **Nothing is left to
      spend on Low** at Coralgate and Frostharbor (under 150 triangles each).
      Walked in the browser by a script holding the keys: every door and its pane, the bench and back,
      by day and night at desktop size, by day at a phone's; everybody's line; his crew
      at home. Nobody has played it by hand.
      - Fix ([#235](https://github.com/James-Thibaudeau/tidewake/pull/235)): chimneys flickering through the walls as you walk by. In the northern kit a
        cottage's and a tall house's chimneys lay on the gable wall's own plane, and a
        terrace's end ones hung half out past it: all six now stand just inside the wall.
        And in every town a gable was a little narrower than its roof, so from up the
        hill a chimney's foot showed through the gap at the eaves: it now runs right up
        to the roof (`emit` in `town-shapes.js`; no more triangles). The `towns` check
        holds every kit to both.
    - [x] The south ([#204](https://github.com/James-Thibaudeau/tidewake/pull/204)): Lanternfall, Brightwater and Windrest can be
      walked. The southern near kit is `town-near-south.js` (pure): whitewashed door
      frames and tiled signs, benches of masonry with a band of tiles, an orange
      tree in a tub where the home towns have a pump, jars, fruit and hats by the
      doors, balcony railings with light between the bars, low white walls up the ways. Each palette has a look of its own (`looks`):
      paper lanterns at Lanternfall, red tiles and peppers at Brightwater, blue
      tiles and flour sacks at Windrest. The home ground's textures suit all three.
      Lanternfall's lantern stair is climbed as the sea draws it (treads over
      25 cm are split in two), with its bench on the chapel's terrace, looking out
      over the lighthouse; Brightwater's stair goes round the ring's wall to the
      top tier; Windrest's path goes past the five mills. Each has five keepers
      and ten townsfolk. The newlyweds, Hattie and the fisherman, Wren and the
      birdwatcher turn up at theirs.
      Brightwater's cantina stood across its main street and left 10 cm: a row
      house may now put no more than 1.2 m into it (`LOT.nose`), which moves a few
      of Brightwater's houses at sea too, and no other town's.
      With everybody home: Lanternfall 16 of 18 draws and 70.8k of 72k triangles
      (Low 13 of 14 and 40.0k of 40k), Brightwater 16 and 67.4k (13 and 38.6k), Windrest
      18 and 71.6k (14 and 39.3k). The way up itself (2 draws, up to 4.6k triangles with its
      ink) is drawn on top of that and was never in the count, at Port Haven either.
      `townplay` also holds a drawn stair to the one you climb, and every main
      street to 3 m clear. Walked in the browser by a script holding the keys down: every
      place and its pane, the bench and back; looked at on High and
      Low, by day and night and at a phone's size. Nobody has played them by hand.
      Known: on a phone a lantern beam can cross the picture at
      Lanternfall's quest board; the boy with the goat-cart at Brightwater
      has neither goat nor cart; and the console warns of a few townsfolk
      over `FIGURE`'s triangles each, north and south, though every town is within its
      budget by real count with everybody out.
      **Fixed since: the lantern stair couldn't be climbed.** Its last flight was laid down from
      the chapel at a fixed slope and ended 3.5 m over the square, its lanterns' posts in the air
      with it, and the quest board stood in its way; the check only asked that the bench could be
      reached, and there was a way round over the grass. `town-stair.js` now lays both flights:
      the street's lies on the hill, tilted across with it, and the chapel's climbs from inside the
      square. Every post goes down to the ground at its own side (across the lanes too), the board
      stands beside the stair, houses keep off it (a few of Lanternfall's moved a little, at sea
      too), and the chapel's own door steps and a fruit tree no longer stand on it. `towns` and `townplay`
      hold all that, and walk the stair itself both ways.
    - [x] The home style ([#206](https://github.com/James-Thibaudeau/tidewake/pull/206)): Saltmarsh Harbor and
      Driftwood Landing can be walked. Saltmarsh until its mountain wakes: after that
      neither New Saltmarsh's camp nor the old town offers *Step ashore* (`townplay`
      holds that). Each has its five keepers with looks of their own, twelve
      townsfolk at Saltmarsh and ten at Driftwood, and the approved words. At
      Driftwood, Chips stands by the hull and the rescued goat by a heap of
      nets: she has a figure of her own (`look.goat` in `ashore/town-folk-art.js`),
      grazes, and looks up when you come near. Nobody lives at Saltmarsh.
      Driftwood's spot with no way back was a market stall: from the slope above, a
      jump just reached its counter, among the goods. Nobody hops onto the stalls
      there now (nor in any other town, since: see Known issues). Also at Driftwood: the step up
      from the quay to each boardwalk is drawn, a step is laid up to the
      hull's deck before her stair, and the end of the quay's hidden wall no longer
      stands half a metre out of that deck. A box of flowers is left out where it would
      hang low over a shop's door, in the camera's way (one, at Saltmarsh's
      shipwright). With everybody home: Saltmarsh 16 of 18 draws and 69.6k of 72k
      triangles (Low 13 of 14, 39.2k of 40k), Driftwood 16 and 70.6k (13 and 39.3k); no limit
      was raised. Port Haven's level, kit and people are the same to the number.
      Walked in the browser by a script holding the keys down, up the bell tower and up the
      hull, everybody spoken to and every pane opened, by day; looked at by night, and
      on Low at a phone's size. Nobody has played them by hand, nor on a phone.
  - [x] 22.6 ([#210](https://github.com/James-Thibaudeau/tidewake/pull/210)) together. **The benches:** at the top of each town's way up
    *Sit*; you turn and sit, and the camera lifts to a view framed for that town (roofs,
    pier, your ship, the sea). A drag looks round a little; the stick, a jump or the
    button gets you up. The first time, what was left there is yours: eight pieces
    for the wardrobe (`outfit-town.js`), and Lanternfall's paper lantern, a new
    part of the ship at the paint yard (*Masthead*, `boat/mast-lantern.js`), lit
    at dusk. Each waits as a parcel by its bench until then. If the mountain woke
    before you sat at Saltmarsh, its hat lies in the ash of Old Saltmarsh, in the yard
    under the bell. All of it is a line a town in `town-tops.js`, `KEEPSAKES` and the
    wardrobe, so a tenth town needs no code. Driftwood's bench looks out to sea now,
    and Frostharbor's over the terrace's edge.
    **The score:** `haven-walk` and `harbour-walk`: the ports' own tunes at a walk (106 beats
    a minute for 80), guitar or squeezebox on the tune, strings under it, a ukulele off the
    beat, a brush on the drums, and a descant near the top of the way up. Measured within 2 dB of
    their neighbours, none clipped; **nobody has listened**.
    **Honours:** *Shore leave*, *Knows every street*, *The best seat in town* (62 on the page now).
    Landing on Old Saltmarsh, and the hat in its ash,
    stand for Saltmarsh once its mountain has woken.
    **The camera, close to a wall:** with your back to a door or the tower's shaft it steps aside
    and looks past your shoulder, on the side with nobody in the way, instead of down
    at your hat; a phone held upright has no room at the side, and there it rises as before.
    A sign in the air fades when the camera is right under it.
    **A phone:** a long prompt no longer runs under the joystick's ring at any size from 320 px
    (it wraps, over its button), the buttons fit beside each other on the smallest, and
    a banner stands clear of the journal's and the chart's buttons (every banner in the game, on
    a narrow screen). On Low, a town on foot draws in less time than the open sea does.
    **The budget:** the way up is counted now, and fits: beams, rafters and steps nobody can see
    were dropped. No limit was raised. Brightwater's boy still has no goat and no cart: there
    is no room for them on Low.
    New check `benches`; `townplay` holds the camera at every door at both shapes, and
    that it doesn't hunt. Tried in the browser: all nine benches, every keepsake's
    card, all three honours, a real save from before there were towns, the walking cues coming in,
    and Coralgate's at a phone's size with taps. **Nobody has played it by hand, seen it on a
    real phone or listened to it.** Working lines to approve: section 8 of
    [town-text.md](town-text.md).
  - [ ] Walked by a person, at dusk, on a phone.
- [ ] **Phase 23, under the keel:** diving gear in three tiers at the
  shipwright, and about sixteen dive sites (reef gardens, kelp, wrecks,
  under the ice, the temple's drowned court, the lip of the Deep). A dive
  is a level walked on the sea floor by the on-foot controller with
  numbers of its own; air runs down and is refilled at air bells; out of
  air costs nothing but the walk. Eight new Sightings cards. Design in
  [shipped-plans.md](shipped-plans.md#phase-23-under-the-keel-shipped); 23.1 to 23.8 built, and all of it waits
  to be played by hand.
  - [x] 23.1 ([#168](https://github.com/James-Thibaudeau/tidewake/pull/168)) the rules on paper, the test diver and the `dive` check.
    `DIVE` in `config.js`; `dive-rules.js` places 14 sites (4 reef gardens,
    3 kelp, 5 wrecks, 2 under the ice) with no dice; `ashore/dive-layout.js`,
    `dive-validate.js`, `dive-air.js` and `dive-pilot.js` lay out, hold, time
    and walk a site. Settled: no reef is within sight of Port Haven, so the
    first garden is the nearest reef (1.2 km out); the court is 14 to 20 m;
    the Reach is all far water, so both ice sites need the third tier; ice
    sites 800 m apart. Nothing in the game dives yet.
  - [x] 23.2 ([#177](https://github.com/James-Thibaudeau/tidewake/pull/177)) a test tank, from `tidewake.debug.dive()`: the first time anyone
    can walk under water. `ashore.js` runs a level with `dive` on `DIVE`'s
    numbers, under the level's own blue fog; `ashore/dive-play.js` is the
    dial (in the island panel, red under a quarter), air bells, the hose (taut
    at its reach, set back from a crack), and being hauled up out of air to the
    helm with every coin kept; *"Go up"* at the line. The tank
    (`ashore/dive-tank-layout.js`) is a site laid out by 23.1's own legs with
    one of each: coral heads (one gives way), a crack, a bubble column, a kelp
    stalk, a current, a wreck with its anchor chain and hold, two bells; it is
    in the `dive` check, walked by the test diver in about 96 s on the first
    gear's 90 s with two bells. `dive('kelp')` and the rest, and a real site
    by id, are drawn the same plain way (`ashore/dive-tank.js`: boxes, a grid
    on the sand, the helmet, the hose, bubbles). The camera stays under the
    sea's top (`level.ceiling`). **How it felt:** driven from the console and
    looked at frame by frame, at desktop and phone sizes; nobody has played it
    with a keyboard or a thumb yet, so whether the slow walk is fun is still
    open, and it is the user's call before 23.3. What the numbers do: walking
    2.4 m/s (3.6 running), a jump 2.2 m up and about a second and a half in
    the water, holding jump sinks at 2 m/s, a column throws you 4.7 m, a
    current pushes 2.2 m/s, a bell fills in 1.5 s, and the first gear's hose
    edge is 18 s' walk from the line. `DIVE` is unchanged from 23.1; changed
    by look: the haul up rises a few metres before the fade. Found: the
    tank's chest is 10.5 m from the line though its way is 114 m, so you can
    walk straight to the stern and hop up its crates. Real sites wind the same
    way (`aim` keeps legs apart, not the end from the start), so 23.6 should
    keep a site's chest out of reach from the line. Also: going under water
    counts as going ashore for the honours (*Boots on the sand*); 23.6 should
    say whether it should.
  - [x] 23.3 ([#193](https://github.com/James-Thibaudeau/tidewake/pull/193)) the look: the test tank and every made-up site drawn for real.
    `ashore/dive.js` builds a dive's level (`buildDiveLevel`, in place of
    `dive-tank.js`), `dive-art.js` draws the layout by its kind, `dive-kit.js`
    is the parts (coral heads, rock, casks, the wreck's planking, the berg and
    its floes, bells, a chain and a kelp stalk to climb, weed, fans, anemones),
    `dive-water.js` the water (a colour and a reach per kind, the net of light
    on everything, the sea's top from below with the sun's window, shafts,
    motes) and `explorer-dive.js` the diver (three gears: the copper helmet;
    side ports, a breastplate and a red hose; the deep lamp, which carries the
    hand lantern's light). Your own boat is lent to the level and moored over
    the anchor line (`level.moor(boat)`), so her hull is overhead. Gallery:
    subject `dive` (`gallery/dive-view.js`) and sheets `dive`, `dive-tank`,
    `dive-diver`, `dive-lights`, `dive-low`. By count, high / Low, without the
    ship and the diver: reef 56,260 / 45,404 triangles in 18 draws, kelp
    51,336 / 39,781 in 13, wreck 31,908 / 29,556 in 12, ice 25,448 / 22,466 in
    14; the test tank 61,728 in 16. No new number in `DIVE`. Found: the
    ship's lanterns lit her keel and the sea floor orange at night, so their
    reach is drawn in while she is moored; one side of a wreck's hull is laid
    with a negative half-width (the art takes its size, the rules were never
    wrong); Low saves only a fifth, because the sea floor's grid is most of
    it; under the ice the chest sits in the dark of the berg and the gallery's
    `chest` picture shows little; inside an air bell the camera is pushed
    close against the helmet (the camera is 23.2's, left alone); a kelp site's
    rock is still plain blocks with a cap; a reef site's `reef` ladder is
    drawn as kelp. Checked in the game on the tank, each kind and each gear,
    by day and at midnight, hauled up out of air and the boat given back.
    Nobody has played it or looked at it moving by hand.
  - [x] 23.4 ([#192](https://github.com/James-Thibaudeau/tidewake/pull/192)) the sound. The user heard `under` in the jukebox and liked it;
    the dive's sounds and the muffle are measured, not yet heard on a dive. The cue
    `under` (theme `fathom`, G Lydian: home waters' notes, resting on G; 96
    to the minute, eager, so a dive starts on its tune): a flute over a
    rippling harp and a marimba in the shallows; from 8 m warm strings take
    the tune two octaves down, with a soft hand drum; from 16 m a horn, a
    celesta and a slow frame drum (`MUSIC.depthLevels`; a layer is kept until
    1.5 m back above its mark, `diveLevel`). It plays on any dive, whatever
    goes on up top. Measured over 40 s: -40.9, -40.7 and -40.2 dB at 1 to 3
    (peak -26.3, nothing clipped), beside home -40.4, open -40.7, temperate
    -40.6, cold -40.9. `audio/dive.js`: under water the sea, wind, rain and
    birds go through a lowpass at 420 Hz and the on-foot sounds through one
    at 1.5 kHz (the score is not muffled; no birds sing), a low bed of water
    comes in, and the helmet breathes bubbles every 3.4 s (2.1 s when low,
    with the valve's two taps every 4.5 s; nothing once the air is out). The
    moments, from `dive-play.js`: over the side, the hose going taut, an air
    bell, the dial full, running low, the last bubbles, the haul up and out
    through the surface, set back at a bell (-30 to -36 dB each, peaks under
    -14 dB, beside the Yeti's -29 to -36). Tried in the tank from the
    console: each played at its moment, the filters closed and opened, the
    cue came in at the tank's 10 m with its second layer. In the jukebox:
    the cue, each sound, and `jukebox.under()` for the muffle. The `music`
    check holds the cue, its levels and which sounds are played where.
  - [x] The words ([#175](https://github.com/James-Thibaudeau/tidewake/pull/175)) in [dive-text.md](dive-text.md) (41 lines), approved
    2026-12-23. Its section 8 has the lines written since, still to be read.
  - [x] 23.5 ([#197](https://github.com/James-Thibaudeau/tidewake/pull/197)) what lives there. Nobody has played it by hand, and nobody has listened to its four sounds.
    `ashore/dive-life.js` (pure) says who lives where and puts them on a
    site after its layout is validated, with dice of their own, so no site's
    layout moves: a silver shoal (reef, kelp), a ray (reef, and a wreck in
    warm water), an octopus (kelp, wreck), seahorses, a giant clam and a
    turtle asleep under a ledge (reef), a seal (under the ice), and the eye,
    which lives only at the lip of the Deep (23.7) and so is in no site of
    the world yet: the tank has one down its crack. In the world's 14 sites:
    shoal 7, ray 5, octopus 8, seahorses 4, clam 4, turtle 4, seal 2,
    jellyfish on 12, a moray on 7 (none close to home). Walking close makes
    the card (the `sighting` event, a banner and a chime, once a dive):
    `UNDER` in `sightings.js`, words in `SIGHTINGS` from
    [dive-text.md](dive-text.md), pictures in `SIGHTING_ART`. The log shows
    them only once one has been seen, so the game is as it was until 23.6
    (which should show them once the gear is owned); the eye stays hidden
    until seen. `ashore/dive-creatures.js` (pure, `DiveLife`) is what they
    do, run after the controller by the game and the test diver alike: the
    shoal parts round you, the ray lifts off and flies a round, the octopus
    goes red and jets away, the clam shuts, the turtle opens an eye, the
    seal comes down to your faceplate and turns a round, the eye opens under
    the crack's lip. Two get in the way by the crabs' rules (a bump is
    `ctl.knock()` and nothing more): jellyfish drift up and down a line
    across a lane, two on a line mirrored so there is always a gap, and a
    bump pushes you 1.4 m back; a moray watches its doorstep, comes out
    after 1.4 s of standing still, and snaps a second later at whoever is
    still there. Both are placed only where the sand round them is level,
    solid and clear for the bump's reach (`clearSea`). A whale, dolphins or
    turtles within 450 m of the ship as you go over pass overhead while you
    are down (`overheadFor`). Drawn by `ashore/dive-life-art.js` in the
    water's materials. New `divelife` check: every card a name, words and a
    picture; each creature only where it may live, on every site in the
    world and 60 made-up ones of each kind, the same twice; every jellyfish
    and moray bumped into at 30, 60 and 144 fps with four sticks (left on
    your feet on level sand within the hose, carried 1.43 m at most of 1.6);
    a walker never looked at by a moray, one who moves on the warning
    missed; the test diver never snapped at, waiting 13 s at most for a gap;
    each card made by standing at its spot. In the game from the console
    (`debug.dive('<creature>' | 'jelly' | 'moray')`, `{ overhead }`): all
    eight cards made with their banners and shown in the journal, a bump, a
    snap, dolphins overhead. In the gallery: sheet `dive-life`, every cell
    read. The lines for the jellyfish, the moray and what passes overhead
    are working lines, not in the draft.
  - [x] 23.6 ([#215](https://github.com/James-Thibaudeau/tidewake/pull/215)) the sites at sea and the gear. The 14 sites are in the home sea:
    a patch of pale water with something dark in it by its kind
    (`sea-dive.js`), charted when you first come within 180 m, with a
    buoy and a helmet on the chart from then on (a tick once its chest is
    open: `ui/dive.js`). Slow down by the buoy and E is *"Dive"*, or the prompt
    says why not. `dive.js` (`game.dive`) runs it. The gear is a card at any
    shipwright once the Copper-Clad Hull is fitted (1,500, 3,000 and 5,000
    gold; the helmet is 1,000 since 23.8); before that the card is there but locked, its
    button *"Needs the Copper-Clad Hull"*, since a dive site sends a captain with no
    gear to the shipwright whatever their hull. Saved in `state.dive` (`tier`, `told`, `sites`), so no
    island's record moves; a reload during a dive is at the helm by the buoy.
    Half the salvage jobs with a site in range name one your gear reaches
    (`dive-jobs.js`): an ordinary retrieve quest whose item waits by the site's
    chest. Its dice are its own, so a board without one is as it was.
    Decided: a dive does **not** count for *Boots on the sand*; the cards from
    under water show from the day you own a helmet (the eye only once seen)
    and count for *Good company* (23.8) and no other honour; a site's
    chest is at least half the hose's reach from the anchor line; the sea is judged
    rough or not at the site, not under the boat (two sites lie right at the limit, and
    refused you in fair weather). New check `divesites`. Placing the sites adds about
    0.2 s to loading. In the gallery: `show=site`, sheets `dive-sites` and
    `dive-sites-lights`. Tried in the running game from the console: gear bought, a site
    charted, down and up by the line, out of air, a reload mid-dive, a job handed
    in, one lost in a wreck, nothing in the far sea. **Nobody has played it by hand.**
    Working lines to read: section 8 of [dive-text.md](dive-text.md).
  - [x] 23.7 ([#218](https://github.com/James-Thibaudeau/tidewake/pull/218)) the two sites made by hand, the same for everybody
    (`hand` in `DIVE.kinds`), placed after the other fourteen, which have not moved.
    **The drowned court** (19 m, the long hose), 30 m out from the end of the Sunken
    Temple's colonnade: an avenue of bearded statues, a walled court, a chapel, the
    hall of carved fish, a bubble column up onto a wall and three capitals to cross
    in a current, to a terrace with the great seated statue and the chest, 35 m out.
    32 coins, three air bells; the chapel's chest holds the **carved fish**, a pendant
    found nowhere else. **The lip of the Deep** (35 m, the deep lamp), at the edge of
    Sable's trench: tall rocks, two cracks, a tongue of rock and then nothing.
    Nothing to take there (`bare`), and no board sends you. At the end the camera
    looks down with you: something turns over far below, one eye opens, looks, closes,
    and it is gone until the next dive. The site is not there at all (no pale water,
    no prompt, nothing on the chart) until Sable's last chapter is done (`siteOpen`,
    `after`); its helmet on the chart is ticked once the eye has been seen.
    Stepping off the edge sets you back at the bell, as a crack does.
    Found and put right on the way: every dive with a current told you about a *gust
    of wind* and a pennant; it has a line of its own (`DOWN.current`).
    The `dive`, `divesites` and `divelife` checks hold both to all the others are held
    to, and walk out to the hose's edge all round and off the cliff every way. In the
    gallery: `show=dive&kind=court|deep`, sheets `dive-court`, `dive-lip`, `dive-hand-low`.
    Tried in the running game from the console, on a desktop and at phone size.
    **Nobody has played it by hand**, nor listened: the lip has no sound of its own
    but the card's. The court's gold was a plain site's 120 (160 since 23.8).
  - [x] 23.8 ([#227](https://github.com/James-Thibaudeau/tidewake/pull/227)) together. **Said about it at home:** Chips, at his hull once
    his favour is done, while you own a helmet; Sable, once, the first time you meet them in
    port after a dive (`FRIEND.dived`); Grandma, that you walked on the sea floor and, later,
    that something looked back (`dive:first`, `dive:deep`). Both are part of "everything",
    so her shawl now waits for them too: a save that has it keeps it. Each is also something
    to write to Ollie about.
    **Four honours**, a group of their own on the page, *Under the keel*: *Over the side*,
    *Every fathom* (15 chests; the lip has none), *Good company* (the seven) and the hidden
    *It looked back*. They read `state.dive` and `state.sightings`; an old save gets what it
    has earned quietly.
    **Money:** the test captain of `debug.income()` takes dive jobs now (`gear: 0-3`). As
    first guessed they paid less than the salvage work they replaced: a late-game hour,
    captain hurrying, went from 4,148 gold with no gear to 4,056, 3,826 and 4,196 with each tier.
    A dive job now pays 140, 170 or 200 over a salvage job (`DIVE.job`; it was 40, 70, 100):
    4,192, 3,995 and 4,372, and 2,713 to 2,727 against 2,652 at a relaxed pace. The long hose
    is still a little behind for a captain in a hurry, who waits for daylight. A site's chest is
    120, 160 or 200 by the gear it needs (`DIVE.chest`; it was 120), and the helmet costs 1,000
    (it was 1,500), about half a relaxed hour when it first goes on sale; the hose and the lamp
    are as they were.
    **On a phone:** upright, a banner lay over the toasts, and a first dive shows its tip and
    an honour at once; on its side the stick lay over the dial of air and hid *"Air running
    low"*. Both put right, under water only (`style.css`).
    Tried in the running game from the console, on a desktop and at a phone's size with taps:
    the gear, dives, all four honours and their page, each line said when it should be and not
    before, old saves. How the diver moves is as it was. **Nobody has dived by hand.**
  - [ ] Dived by a person on a phone.
- [ ] **Phase 25, the light on the water:** the renderer (light from the live
  sky, surfaces, contact shade, air, reflections, TAA, motion blur), still
  cel-shaded, and no dearer a frame than now. Design, measurements and the ten
  PRs in [rendering-plan.md](rendering-plan.md).
  - [x] 25.1 measuring. Nothing looks different. `tidewake.debug.passes()`
    says what each part of a view costs and `tidewake.debug.views()` times ten
    fixed ones: on the development Mac the sea's shader is 60 to 67% of every
    view from the deck, and all the effects about 1 ms. The quality settings
    are data now (`src/render/tiers.js`); Medium and Ultra exist but draw
    what High does, so the pause menu doesn't offer them yet. Gallery sheet
    `render`; check `render`. The gallery's `waves=` calms the swell too.
    Not measured on an M1, which High has to hold 60 on.
  - [x] 25.2 the bones ([#224](https://github.com/James-Thibaudeau/tidewake/pull/224)). The game looks as it did, with steadier edges, and High's
    dearest view went from 5.6 to 3.2 ms a frame on the development Mac. `fx.js` is
    split into `src/render/`; High and Ultra smooth edges over several frames (TAA) in
    place of SMAA; Medium and High draw at 75% and High rebuilds the rest; the sea reads
    its noise from a table. **Medium and Ultra are on the pause menu now.** Low is as it
    was (the same pictures, pixel for pixel, in three of four moments compared; the
    fourth, a storm, differs less than two runs of the old code do). What was built, what
    it took to keep the ink black, and what looks a little different:
    *As built: 25.2* in [rendering-plan.md](rendering-plan.md).
    Tried from the console at sea in every weather, turning at speed, in town, under
    water and through every cut, in Chrome's engine and in WebKit off screen. **Nobody
    has played it by hand**, nor on a phone, a 1× screen or an older laptop.
    `?fx=edges,bloom,grade,smaa,shadows,rim&draw=1` is the old picture, to compare.
  - [x] 25.3 the finish ([#229](https://github.com/James-Thibaudeau/tidewake/pull/229)). Every hour and weather has an exposure and colours of its own:
    sunset's shade is violet, nights and storms can be seen into, and a storm breaking is
    bright for a moment. Only lights glow now (the sun, lamps, lava, sparks), at half the
    strength; most paints are nearer their swatches; the night sky's bands are broken up. The
    numbers are `src/render/look.js`, held by the `render` check; `?tone=neutral|agx`
    swaps the curve, to compare. High costs 0.04 ms a frame more on average on the
    development Mac. Low is as it was. *As built: 25.3* in
    [rendering-plan.md](rendering-plan.md).
    Looked at on twelve gallery sheets, and tried from the console at sea, on an island,
    in town, under water and in the wardrobe. **Nobody has played it by hand**, nor
    looked at it on a phone, in Safari or on an M1.
  - [x] 25.4 the air ([#226](https://github.com/James-Thibaudeau/tidewake/pull/226)). On Medium, High and Ultra the haze lies on the water: by day a
    peak stands clear of it and an island's foot fades, and what is far off turns a
    little warm towards the sun and cool away from it. **How far you can see is as it
    was**: from 90% thick on the air is the old fog to the last digit, and a fog bank,
    ashfall and the crossing's haze are the old fog all the way up (check `air`). Low is
    as it was, pixel for pixel, in 15 views of the running game. The port windows, the
    wake and the ridge's cloud stand in the same air now; the beams, lights, fireworks
    and rain were left out of it, each with its reason in `tools/render-kinds.json`. What
    was built and what looks different: *As built: 25.4* in [rendering-plan.md](rendering-plan.md).
    Tried from the console in every weather, at sea and ashore. **Nobody has played it by
    hand**, nor on a phone or an M1. `?fx=edges,bloom,grade,taa,shadows,rim` is High
    without it, to compare.
  - [x] 25.5 light from the sky, and one slice of what things are made of ([#232](https://github.com/James-Thibaudeau/tidewake/pull/232)). Its look got its
    yes on 2026-12-27, for everything: that is 25.6. On Medium, High and Ultra the shade takes the colour
    of the sky it faces, everywhere, as bright as before. The ship (the Redwing and grandfather's too)
    and one beach, Thorn Cove, say what they are made of: planks, staves, rope, ripples in sand and
    a wet edge to it, brass that mirrors the sky in three steps, wood and sand that darken in rain. Low is as it was.
    A wall seen edge-on at sunset no longer blazes. It costs 0.0 to 0.2 ms a frame in nine of the ten views on the development Mac.
    What was built and what is still weak: *As built: 25.5* in [rendering-plan.md](rendering-plan.md).
    Looked at on eight gallery sheets, and tried from the console on foot, in a storm, under water, in the
    paint yard and the creator. **Nobody has played it by hand**, nor on a phone or an M1.
    `?fx=edges,bloom,grade,taa,shadows,rim,air` is High without it, to compare.
    - Two gallery faults seen on the way are fixed: `cold-places` takes each distance's frozen pond from a seed that
      has one, and `show=level` no longer throws on a Horn with a break in its arm (Tern Crag); all 93 ordinary home
      islands now show. Seen then, not fixed: no cold island in the world has a frozen pond (the reason is under *Known issues*).
  - [x] 25.6 surfaces everywhere, in four parts, all in.
    - [x] (a) surfaces on people, creatures, the other ships and the dive sites ([#247](https://github.com/James-Thibaudeau/tidewake/pull/247)). Boots, belts,
      buckles, tools, wet hide, shell, the diver's copper and brass, ice and glass have a highlight and marks of their own; skin, hair, fur and nearly all cloth stay as they were.
      Three new surfaces: `leather`, `hide`, `shell`. Low is as it was. It costs nothing that could be measured on High on the development Mac, which was busy at the time.
      What stayed plain and why: *As built: 25.6a* in [rendering-plan.md](rendering-plan.md). Looked at before and after on 22 gallery sheets, and tried from the console
      in a town, the wardrobe, a storm, a dive and by a whale, dolphins, turtles, an iceberg, a bottle and a castaway. Looked at by hand: it looks right. Not tried on Medium, Ultra, a phone or an M1.
      `?fx=edges,bloom,grade,taa,shadows,rim,air,skylight,occlusion,contact,mirror` is High without any surfaces, to compare.
    - [x] (b) every generated island and the shared props ([#250](https://github.com/James-Thibaudeau/tidewake/pull/250)): **built, and merged on the user's word (2026-12-27)**. On Medium, High and Ultra rock has cracks,
      sand has ripples and a wet edge, crates and jetties have planks, trunks have bark, and ground darkens in rain, in every biome, from the deck and on foot.
      Two new surfaces: `cliff` for big faces of rock, `ash` for black ground. Low is as it was. It costs 0.1 to 0.2 ms a frame at sea and up to about 0.55 on foot on the development Mac.
      Two faults of 25.5's went with it: black blocks far off on things that mirror the sky, and saw-teeth where snow meets grass in a storm.
      Numbers, what stays plain and what is weak: *As built: 25.6b* in [rendering-plan.md](rendering-plan.md). Every biome, set piece and plan looked at before and after
      in four lights, and every level and town opened once in the game. **Nobody has played it by hand**, nor on a phone, in Safari or on an M1.
      `?fx=edges,bloom,grade,taa,shadows,rim,air,skylight,occlusion,contact,mirror,blur,soft` is High without surfaces, to compare.
    - [x] (c) what the port towns are made of ([#246](https://github.com/James-Thibaudeau/tidewake/pull/246)): **built, and its look agreed (2026-12-27)**. On Medium, High and Ultra every town, from the
      sea and on foot, says what it is: courses in stone and brick, tiles, thatch, weatherboards, planks, plaster, rope, cloth, iron,
      and streets that take the rain. The pagoda inside and New Saltmarsh too. Windows, lamps and paper screens glow as they did. Low is as it was, pixel for pixel.
      It costs 0.24 to 0.42 ms a frame in a street on the development Mac. What was built, five new surfaces and what is weak: *As built: 25.6c* in [rendering-plan.md](rendering-plan.md).
      Every port looked at on gallery sheets at noon, sunset, night and in a storm. Walked from the console, pier to every door to the bench, at Port Haven, Coralgate, Brightwater, Rowanmouth,
      Warmwell and Lionhead (up the pagoda), in rain at each (the last few steps at Brightwater by the test walker alone). **Nobody has played it by hand**, nor on a phone, in Safari or on an M1.
      - Seen on the way, not fixed: on top of Coralgate's gate two floors lie at the same height and flicker through each other (as before).
    - [x] (d) what things are made of, on the hand-built levels and their landmarks at sea ([#248](https://github.com/James-Thibaudeau/tidewake/pull/248)): **built, and merged on the user's word (2026-12-27)**.
      All ten places, from Archway Isle to grandfather's wreck and the ridge walk, on foot and from the sea: bark, cracked rock, courses of
      stone, planks, rope, snow and ice, gold that mirrors. No shape or colour changed, and Low is as it was, pixel for pixel. 0.03 to 0.15 ms a frame on High.
      25.6a, b, c and 25.9 are merged into its branch, and it was looked at and opened in the game again after that.
      What was learnt and what is weak: *As built: 25.6d* in [rendering-plan.md](rendering-plan.md). Each level was opened in the running game with no errors.
      **Nobody has played it by hand**, nor on a phone, in Safari or on an M1.
  - [ ] 25.7 where things touch ([#238](https://github.com/James-Thibaudeau/tidewake/pull/238)): **built, waiting to be played**. On Medium, High and Ultra there is a dark line where a barrel, a boot
    or a wall meets the ground, in two tones of the shade; High and Ultra also carry the sun's shadows the last half metre
    to what throws them. On foot the shadows round you are finer, with clean edges. Not on the sky, the sea or anything that glows. Low is
    as it was, with none of it built. It costs up to 0.46 ms a frame on High on the development Mac, and the dearest of the ten views went from 3.40 to 3.44 ms.
    Numbers, what looks different and what is weak: *As built: 25.7* in [rendering-plan.md](rendering-plan.md).
    Looked at on fourteen gallery sheets (five of them again after the last change to the shader), and tried from the console at sea, in town, on an island and in the creator on every
    setting. **Nobody has played it by hand**, nor on a phone, in Safari or on an M1. `?fx=edges,bloom,grade,taa,shadows,rim,air,skylight,surfaces,bumps`
    is High without the dark lines, to compare.
    - Decided: at noon a wide-brimmed hat shades the whole face, and stays that way.
  - [x] The sea, cheaper again, looking the same ([#233](https://github.com/James-Thibaudeau/tidewake/pull/233); not a numbered piece, it makes room for 25.8). Foam, storm swells, gusts,
    rain, glitter and the bend in far waves are worked out only where they can show. The sea costs 16 to 30% less on
    High on the development Mac (0.88 ms in clear deep water, was 1.26; 1.28 in a storm, was 1.55), and about as much less on the
    other settings. It is 29 to 42% of a frame at sea now. Old and new were compared pixel by pixel in 15 seas: at most 0.004% of a picture
    is more than one step in 255 out. The `foam` check holds the shader's bounds (`FOAM_MOST`) to its own sums. Numbers, and what was
    left out because it changed the look: *The sea, cheaper again* in [rendering-plan.md](rendering-plan.md).
    Not tried on a phone, in Safari, on an M1 or on another make of graphics card.
  - [x] 25.8 the sea reflects ([#236](https://github.com/James-Thibaudeau/tidewake/pull/236)). On High and Ultra the water takes up
    the ship, cliffs, houses and lit windows in thin painted slices that move with what they mirror, with a thin band of sky far off; the rest is the old sea.
    (The first try was a truer mirror, and cost the sea some of its cartoon style. The second was painted, and flickered as the camera turned.)
    Medium has the sky alone. Low is as it was, pixel for pixel, in three seas. It costs High about 0.5 ms a frame on the development Mac,
    0.7 in the worst of five views at sea: a little over what it was allowed. From the usual camera behind the ship her own reflection is short, and
    clouds aren't mirrored. Numbers and what is weak: *As built: 25.8* in [rendering-plan.md](rendering-plan.md). Looked at on the
    gallery's sheet `sea-mirror`, and frame by frame from the console, turning, tilting and in a storm.
    Played by hand: much better, with a little flicker left. Not tried on a phone, in Safari or on an M1.
  - [x] 25.8b, the sea's reflections hold still ([#249](https://github.com/James-Thibaudeau/tidewake/pull/249)). Played by hand, and it looks fine. They flickered for three reasons, each measured: the rows of slices raced through the ship's
    reflection as the camera went round her (they go round with her now), the waves threw far slices up and down (they lean them less, and hardly at all far off), and the small picture was blurred on a grid (a true blur now).
    A few pixels that are no number (from the beams over treasure islands) left black ticks on the water; they are left out now.
    At a real turn's speed less than half as many pixels flicker in every view tried, and round the ship by day a tenth or fewer. Low and Medium are as they were, and it costs the same within 0.05 ms.
    A port seen from far off and low down is mirrored in tidier slices, where it was thin broken streaks. One number brings the streaks back, with a little under half of the old flicker there.
    Left: at night her lamplit sails still jump a little in the water as you turn, and near a lit town the larger waves still move the bright slices. Numbers: *As built: 25.8b* in [rendering-plan.md](rendering-plan.md).
    Not tried on a phone, in Safari or on an M1.
  - [ ] 25.9 movement ([#244](https://github.com/James-Thibaudeau/tidewake/pull/244)): **built, waiting to be played**. On High and Ultra what moves fast smears a little
    at the helm, on a slide and on a boulder or avalanche run; you and your ship stay sharp, and a walk has none. *Motion blur* in the pause menu
    switches it off, and it stays off where the device asks for less motion. On Ultra a low sun throws faint shafts of light past sails, roofs, hills and clouds, and the
    view from a town's bench has a soft background; the creator has one on High too. Low and Medium are as they were, pixel for pixel, in five moments.
    The blur costs up to 0.27 ms on High on the development Mac, a little over the 0.2 it was allowed. High's worst view wasn't timed again: the machine was too busy.
    Numbers, what is weak and the dials: *As built: 25.9* in [rendering-plan.md](rendering-plan.md). Looked at in the running game from the console: a hard turn, both runs,
    a walk, the creator, a bench by day, dusk and night, a low sun, and every cut. **Nobody has played it by hand**, nor on a phone, in Safari or on an M1.
  - [x] Fix: black blocks from two more bad pixels ([#251](https://github.com/James-Thibaudeau/tidewake/pull/251)). The beam glows (an island's treasure, a quest's
    spot, a race's buoys, a town's lamps on the water, a relic) took a power of a number that can fall just below zero at a shape's edge, which is no number at all;
    in the sea's picture one such pixel spreads. They stop at zero now. A far port's lamp had no brightness until the islands' first update; it starts as by day.
    Nothing looks different. The last such pixels in the sea's picture come from the ship's brass (`toon-light.js`), mended in 25.6b.
  - [ ] 25.10 together ([#254](https://github.com/James-Thibaudeau/tidewake/pull/254)): **built, waiting to be played, and a phone and an older laptop to be measured**. When frames run slow, High draws the
    scene smaller, a step at a time from 75% to 60%, and comes back slowly without going to and fro; Low, Medium and Ultra never change size. A wreck's posts, mast and planks
    under water say what they are made of, and with them the check's list of files that don't is empty. A diver's clothes no longer dry slowly after rain.
    Open the game with `?measure` on the address to time every setting on any device: a table to copy at the end, nothing saved or sent (`python3 tools/serve.py --lan` for a phone
    before it is online). Low is as it was, pixel for pixel, in eight moments. High's worst view is 4.1 ms on the development Mac (5.7 allowed)
    and Medium's 2.9 to 3.4 (5.0 allowed), timed when it was quiet.
    What was built, what was left as it is and why: *As built: 25.10* in [rendering-plan.md](rendering-plan.md). Tried from the console with frames made to seem slow,
    at sea, on foot and through cuts. **Nobody has played it by hand**, nor on a phone, in Safari or on an M1.
- [ ] **Phase 24, past the edge of the chart:** his ship, provisioned at
  Port Haven, sails off the edge into a second sea of about thirty islands
  with a blank chart. You draw it and name every island; his last cairn is
  on the first; a third of them are a new autumn biome; and on the far
  side is Sable's own harbour, with their grandmother's house to buy back
  in three shares. The far sea is the east: its ports (the harbour and two
  fishing villages, decided 2026-12-10) are built in a Japanese style. Nothing is lost out there but gold. Design in
  [feature-plan.md](feature-plan.md); 24.1 to 24.8 built, waiting for a
  voyage made by a person; so is 24.9, its sea life.
  - [x] 24.1 ([#173](https://github.com/James-Thibaudeau/tidewake/pull/173)) a second sea on paper, and the `far` check. `World(seed, sea)`
    builds the far sea (`FAR` in `config.js`; `tools/far-baseline.json`):
    30 islands and 14 reefs, the harbour on the east side facing the way
    in on the west. `far-rules.js` (pure) holds the rest: provisions, who
    may cross, how a voyage ends, names, the save's record, the house.
    `sea-zones.js` is a table per sea (`HOME_SEA`, `FAR_SEA`); the home
    sea, its shader and both baselines are exactly as they were. Settled:
    russet is a look on temperate islands (`I.russet`), not a biome; far
    islands have no names until given one, and their plans are spread by
    `spreadPlans` since `OWN` goes by name; the cairn is on the nearest
    temperate island (no refit to land); the crossing's two days come out
    of the lockers and the way home takes none; far islands are never
    easy. Found: the shaders bake one sea's zones, and `WORLD_HALF`, the
    chart's grid and `world.home` are read in about twenty files; the plan's
    Phase 24 lists them for 24.2. Nothing in the game changes.
  - [x] The words ([#175](https://github.com/James-Thibaudeau/tidewake/pull/175)) in [far-sea-text.md](far-sea-text.md), approved
    2026-12-23: the far harbor is Rowanmouth and the calm water round it
    Rowanmouth Roads, the cairn's island is Far Enough, its page is *He
    turned back for home*, and the russet flower is rowan blossom.
  - [x] 24.2 ([#176](https://github.com/James-Thibaudeau/tidewake/pull/176)) fitting out, the crossing and back (`far.js`, `far-crossing.js`,
    `far-text.js`, `debug-far.js`). At Port Haven, once his ship has sailed
    with Grandma, the Stores sell provisions by the day (his ship only).
    At any edge of the home sea, his ship with three days or more gets the
    card (*"Past here the chart is blank."*); your own boat is turned, and
    the shipwright says why once. The crossing is a minute in a closing
    haze while two days go by, the far sea made live once nothing can be
    seen, and a run in to the way in as the haze lifts. Out there the
    lockers empty by the second; running out, the pause screen's *"Turn
    for home"* or the far sea's west edge take her home, to Port Haven's
    quay at dusk. A wreck out there comes to at Port Haven. Far islands
    are seen by number (`state.far.seen`), with no gold and no beams; no
    landing, docking or chart page out there yet (24.3, 24.4, 24.6).
    Settled: `game.world` stays the home sea (everything kept by an
    island's id is its), and `game.seaWorld` is the boat's; switching
    swaps the islands' streamer, the ocean's shore map and the waves'
    zones on the CPU and in the shaders (`waves.js` `setWaveSea`,
    `followSea`); out there the home sea's systems that live by its
    islands keep still (`far.away`), and the minimap draws only the far
    islands seen. The save carries `state.sea` and `state.far`; a save
    mid-crossing is at the edge it left. The lines are placeholders in
    `far-text.js`, to swap for the approved words. Nobody has made the
    crossing by hand.
    - **The 120 gold a day, against `debug.income()`** ([#178](https://github.com/James-Thibaudeau/tidewake/pull/178), 2026-12-10, 8 seeds ×
      10 hours, set up as in *Late-game income, measured* above): **it
      holds; no change.**
      - Late-game income now: *relaxed* **2,590 an hour** (1,760–2,910 by
        seed), *efficient* **4,160** (3,220–4,520). Both are up on Phase 10's
        2,200 and 3,260, mostly deliveries and salvage jobs; the sums in the
        plan that use 2,200 (the dive gear's) are now on the safe side.
      - A full voyage: 8 days for 960 gold. The crossing out is a minute and
        takes two days; the six left are 72 minutes out there; the way home
        is a minute and takes none. So about 75 minutes at the helm for 960:
        **22 minutes of relaxed income** (14 efficient), against the plan's
        "under half an hour". The shortest voyage `mayCross` allows (3 days,
        360) is 12 minutes out there for 8 minutes of relaxed income.
      - Out there the lockers spend 600 gold an hour, under a quarter of
        what the same hour earns at home. The far sea pays back almost no
        gold, so every voyage is a net cost, but a light one: an evening of
        two hours out there is about 1,400, one relaxed hour at home pays
        for over four hours out there, and the house's 12,000 stays the
        big thing to save for.
      - Not trivial either: the restoration (23,000) has just emptied the
        purse, and a refill each voyage is a real line on it. If it should
        be dearer, 150 a day (1,200 a full voyage) is 28 minutes of relaxed
        income, near what 960 was at Phase 10's 2,200 (26); nothing in the
        measurement asks for it.
  - [x] 24.3 ([#181](https://github.com/James-Thibaudeau/tidewake/pull/181)) the far chart and naming (`ui/far-chart.js`, the naming rules
    and the page's grid in `far-rules.js`, `far.js`). The chart (M) opens at
    the sea you are in; once the edge has been crossed a button by its tools
    turns to the other page. The far page is bare paper on the chart table
    with a compass rose and the west edge you came in by (*"Where you came
    in"*); the sea sailed is washed in behind you (`state.far.map`: a bit per
    100 m cell, inked within 320 m of the boat every half second out there,
    1,668 characters packed); an island seen is a pencil outline lettered
    *"Unnamed island"*; one named (or landed on, once 24.4 records it) is
    inked and lettered in Caveat, the player's hand. The naming card: three
    suggestions from the game's name parts, none in use in either sea,
    *"Write my own"* (letters, spaces, hyphens and apostrophes, up to 20; a
    name in use is refused) and *"Later"*. Names are kept by the island's
    record key the moment they are given (`setName`, the `name` event). In
    port (Port Haven, or the far harbour once docking there is built),
    tapping a named island on the far page changes its name; at sea it says
    *"Names can be changed in port."* When every island you name has a name
    (28: all but the harbour, the town's name, and the cairn's, his), the
    day is kept (`state.far.finished`), a banner says so and the page gets a
    title block bottom right: *Past the edge / Charted and named by
    {captain} / Finished on day {n}*. The home chart and the minimap are
    pixel for pixel what `main` draws (hashed at three zooms with the same
    voyage). Settled: **a stand-in for the beach.** The plan names an island
    the first time you stand on its beach, but far islands can't be landed
    on until 24.4; until then, slowed by the shore of a far island seen and
    unnamed, *"Name this island"* (E) brings up the card. 24.4 drops the
    prompt and calls `far.landed(I)` on the beach. The harbour and the
    cairn's island are drawn in pencil and not lettered: 24.5 and 24.6 give
    them their names. The lines are the draft's (`docs/far-sea-text.md`,
    section 5) as placeholders. Tested in the browser by script: crossing,
    inking, the prompt, typing a taken name and a good one, a reload, the
    rename in port, every island named; nobody has played it by hand.
  - [x] 24.4 ([#187](https://github.com/James-Thibaudeau/tidewake/pull/187)) the far islands ashore and the russet isles. Out there a far
    island is landed on as any island is (*"Drop anchor & go ashore on
    {name}"*, its number until named), its level laid out by its plan
    (`I.plan`). Its record is `state.ashore['far:<id>']` (`ashore.keyOf`),
    and so is its flower's. No race, quest item or story waits on one. The
    first time you stand on an unnamed island's beach the naming card comes
    up (`far.landed`), and the HUD takes the name; the stand-in prompt at
    sea is gone. The russet isles have a look of their own, at sea
    (`BIOMES.russet` in `world.js`) and ashore (`PALETTE.russet`,
    `DECOR.russet` in `levelgen.js`, by `L.look`): pale dry grass, red and
    gold maples (two new props, `maple` and `goldMaple`) among dark pines.
    Their flower is new, kind `ember` (a clump of red-leaved stems tipped
    with spikes of florets, scarlet to gold), named *fire heather* as a
    placeholder until the words' decision 5 is picked. The book has a far
    page, *Past the Edge*, after the home pages: each far flower by the
    name you gave its island (*"Unnamed island"* until then), and a far
    flower counts as a page of the book. Grandma's card names the island
    the same way, and the far chart marks a pressed island as the home
    chart does. `debug.far('ashore', n)` lands on far island `n` (`'cairn'`
    by default, `'russet'` the first russet one); the gallery's level takes
    `biome=russet`, and the `islands` sheet has a russet column. The `far`
    check holds the wiring, the `flowers` check the russet flower (only on
    russet islands past the edge, never at home) and far keys in the book.
    Settled: the book's *every kind* still means the home sea's kinds, so
    nobody loses it by crossing; far levels keep the coins a level of their
    plan lays (the plan's *"few coins"* was left to 24.8, which left it be).
    Tested in the browser by script: landing on a russet island, the card,
    naming it, picking its flower, the crossing home, Grandma pressing it,
    the book's far page, the landing prompt by name, a home island's record
    unchanged, a reload out there; nobody has played it by hand.
  - [x] 24.6a ([#209](https://github.com/James-Thibaudeau/tidewake/pull/209)) the eastern town kit, art and data only: no port has it, and
    nothing in the game changes. **Nobody has looked at it yet but the
    session that built it**: `gallery.sheet('east-kits')`, `'east-towns'`,
    `'east-places'` and `'east-close'`. `town-east.js` tells one set of
    eight buildings three ways (`LOOKS`, one a palette): *vermilion* (white
    plaster, blue-grey tile, red lacquer), *snow* (thick thatch with snow
    on it, dark cedar) and *redTile* (red roofs in white mortar, coral
    stone, a lion-dog on the ridge). Roofs are hipped below and gabled
    above, with corners that turn up, on a new part of the notation
    (`face`, any flat face). Windows are paper screens (a pane's
    `how: 'paper'`): lit through the whole sheet, warmest in the middle,
    their lattice a darker amber, because dark bars broke up into what
    looked like writing from far off. There is no writing anywhere. Beside
    them: stone lanterns at the square's corners and up the way, paper
    lanterns under the eaves, nets and fish drying, rope-bound barrels, low
    walls with a pine over them, boats on the shingle. Until the ports had
    names (24.7), `TRIALS` (`town-styles.js`) was a small town of 21 buildings in
    each palette, which the gallery stood on the far harbour's island
    (`show=trial`) and the `towns` check laid out and counted: 25,694, 21,398
    and 26,306 triangles up close on High, 22,922, 18,654 and 23,534 on Low
    (24,000 allowed), 11 draws and 9. The nine home towns are as they were:
    the same layouts and triangles, and the same pictures.
  - [x] 24.6b, first piece ([#212](https://github.com/James-Thibaudeau/tidewake/pull/212)): the eastern **near kit**, what
    an eastern town has that only shows on foot. No port has it and nothing
    in the game changes. **Nobody has looked at it yet but the session that
    built it**: `gallery.sheet('east-streets')`, `'east-doors'`,
    `'east-near'` and `'east-streets-low'`. `town-near-east.js` is the
    harbour's, and *snow* and *redTile* are told as what differs: framed
    doors a step up, benches spread with red felt, tubs, bales, bamboo,
    umbrellas and hats by the doors, octopus pots on the quay; on the square
    a red maple in a ring of stone, a stone basin with a bamboo pipe, or a
    tree in red flower. There is no writing: a sign is the thing itself
    hung under the eaves (a boat, a brush, a rocket, a hat), and the notice
    board's sheets are blank. The three trial towns are laid as walked
    levels without an entry in `PORTS`, for the gallery
    (`show=street&port=vermilion`) and the `townnear` check only, which
    holds them to the walked ports' rules. On foot they leave, for people, a
    gate and a house, 33,636, 38,322 and 32,862 triangles on High and
    12,792, 17,240 and 12,099 on Low (vermilion, snow, red tile), 13 draws
    of 18 and 10 of 14. The nine home towns' levels and near kits are as
    they were, by hash.
  - [x] 24.5 ([#214](https://github.com/James-Thibaudeau/tidewake/pull/214)) his last cairn and its page. Far Enough, the island
    nearest the way in, has six flat stones and his red pennant on a
    driftwood pole on its beach, seen as you sail in (three times its size
    at sea, on the shore that faces the way in) and a few steps from
    wherever you land. *"Lift the top stone"*: you step up and tip the stone
    back, and the card is his page. It is kept the first time
    (`state.far.cairn`, saved at once) with the line that the rest of the
    sea is yours to name, and there to read again. The island is the one you
    don't name: its banner says *"Named already, in a hand you know"*, and
    the far page letters it in faded brown, crooked, *"Named by him"*. Far
    Enough and Rowanmouth can't be given to an island of yours.
    `ashore/far-cairn.js` (pure) says where it stands, with the set pieces'
    own rules for ground (`placeKit`) and no dice, so nothing else on the
    island moved but trees within 10 m, which are left out so the camera
    has room. The approved words are in for all that has shipped, and the
    lines the file doesn't have were dropped. Changed by that: an unnamed
    island is *"Unnamed island"* everywhere (it had a number at sea); land is
    a banner, the first crossing's its own; at the edge with too few stores a
    line says so; *"Fill her lockers"* waits until you can pay for all of it.
    Grandma's line when the stores ran out was a toast as you dock until
    24.8 gave it to her porch. Rowan blossom is redrawn, ashore and in the book:
    white heads over russet leaves in pairs. The gallery has `show=cairn`
    and the sheets `cairn` and `cairn-places`. Tested in the browser by
    script: the first crossing, sailing up, landing, the page read twice, a
    reload, the far page, the flower picked and pressed, the Stores, the
    edge, a phone's card. Nobody has played it by hand.
  - [x] 24.6b, the sailing half ([#217](https://github.com/James-Thibaudeau/tidewake/pull/217)): **Rowanmouth, the far sea's
    port.** Twenty-two buildings in the vermilion kit, three piers, and a
    great red gate standing in the water off them that you sail through
    (23 m between its posts, its beam 21 m up; the posts are solid). The
    calm water round it says its name, *Rowanmouth Roads*. Docking there
    banks, mends, saves and sells provisions; there are no jobs on its
    board, only what the harbor is saying, a thing a day. A wreck out there
    comes to at the last far port you docked at, and a save made there loads
    at its dock. It is on the far page and the minimap once docked at.
    **Its island is number 0, as Port Haven's is**, so docking there is
    `farDock` and not `dock`, and none of the home sea's records hear of it.
    - **Sable**, once their story is done: waiting off the last island
      before the harbor, they race you in, 1.4 km, through the gate to the
      third pier. A foul wind comes round before *Go*. Won or lost, the town
      is on the quay when you dock (three cards; no crowd is drawn), and
      from then on the Redwing lies at the third pier and Sable says a line
      a day as you cast off, which is on the board too. Declined, sailed
      off from or wrecked in, the race is offered again.
    - **The house on the hill**: for sale on the board after the Deep, in
      three shares of 4,000. Each shows at once (the roof's slates; crimson
      shutters; the garden with a maple, a bench and a lantern), and with
      the last the evening comes in, the lamp is lit in its window, every
      night from then on, and two cards tell it. Before the Deep it is
      shut, and the board says nobody will say whose it was.
    - Drawn for it: `town-east-hill.js` (the gate, the house at its four
      states), 26,253 triangles from the sea on High and 23,439 on Low at
      the most (30,000 and 24,000 allowed).
    - Checks: `towns` lays it out at every state of the house, `townnear`
      walks it, and `far` holds the gate, the piers, the race's water, the
      words, the save and that nothing there goes by its number.
    - Two short labels are new and not yet read (section 8 of
      [far-sea-text.md](far-sea-text.md)): *To the third pier* and *By the
      third pier*.
    - Looked at in the gallery on High and Low (`harbour`, `harbour-far`,
      `harbour-house`, `harbour-house-low`). Tested in the browser by
      script: sailing in, docking, repairs and provisions, a reload at the
      dock, a wreck before and after finding it, the race won, lost and
      wrecked in, the three shares and the lamp, before the Deep, the way
      home, an old save, a phone's board. Nobody has played it by hand, and
      the frame rate there has not been measured on a phone.
  - [x] 24.6b, the half on foot ([#223](https://github.com/James-Thibaudeau/tidewake/pull/223)): **Rowanmouth can be
    walked.** *Step ashore* works there as at a home port: the five keepers at
    their places, each opening its pane; eleven townsfolk; the harbor's talk
    in the street; the provisions shelf at the chandler's. All three piers can
    be walked out on, and Sable is on the third, by the Redwing, once the race
    in has been sailed: they say the day's line there, and don't say it
    again as you cast off.
    - **The way up** is the path from the square, between its stone lanterns, to a
      bench just short of the house's terrace. From it you see the whole
      harbor, your ship and the great gate. It is there whatever has been paid
      for the house: the plan left open whether it should move into the garden
      with the third share, and it doesn't (the garden keeps a bench of its
      own to look at). Beside it the first time is the keepsake, a red
      *racing headband*. It isn't listed in the wardrobe until you have it, so
      it gives nothing away.
    - **A share of the house paid on foot** shows at once: the picture goes
      dark, the town is laid again with you where you stood, and the camera
      looks over the roofs at what you paid for. With the third the evening
      comes in and the two cards tell it, and you are still on foot after.
    - **Its record is its own** (`far:0`, `townKey` in `town-record.js`):
      Port Haven's, which has the same island number, doesn't change, and
      the two honours for walking the home towns count home towns only. A save docked at
      Rowanmouth from before this loads, and steps ashore.
    - The code asks for the boat's sea and a town's key, not for Rowanmouth, so the
      villages need their people, words, tops and ways up and nothing under them.
    - Budget, with everybody out, Sable, and the finished house: 56,143 triangles of 72,000
      and 16 draws of 18 on High; 38,205 of 40,000 and 13 of 14 on Low. Nothing was
      trimmed.
    - Checks: `townwalk`, `townnear`, `townplay`, `townfolk` and `benches`
      hold it to what they hold the home ports to, the walk and the bench at every
      share of the house; `far`, `honours` and `ridge` hold the record, the
      honours and the secret keepsake.
    - Its eleven new lines (134 to 144, section 8 of
      [far-sea-text.md](far-sea-text.md)) were approved as drafted, 2026-12-26.
    - Looked at in the gallery on High and Low, by day, sunset and night, the
      bench's view as a wide screen and an upright phone frame it, and the headband on
      every hair. Tested in the browser by script: every place and its
      pane, buying provisions, the talk, Sable before and after the race, the bench and
      its card once, the three shares and the lamp, going aboard, casting
      off, falling in, a reload on foot, an old save, the
      way home and Port Haven walked after, on Low at a phone's size. Nobody
      has played it by hand or heard its score on foot, and
      the frame rate has not been measured on a phone.
  - [x] 24.7, the sailing half ([#219](https://github.com/James-Thibaudeau/tidewake/pull/219)): **Warmwell and Lionhead, the
    far sea's two fishing villages.** Warmwell in the north has twenty
    buildings under thatch and snow, and hot springs steaming between the
    boulders at the end of its quay, with a few small pools along the beach.
    Lionhead in the south has eighteen under red tile, and a pagoda five
    roofs high with a lantern under each: that is its light. Each has one
    pier. Docking there banks, mends, saves and sells provisions; the board
    says what the village is saying, a thing a day, and has no work. A wreck
    out there comes to whichever far port you docked at last, and each has
    its own words for it. Both are on the far page and the minimap.
    - **Which islands:** `farPorts` picks them by rule, with no dice: numbers
      7 and 21. They are made into ports after everything else in the far sea
      has its place, so nothing else moved: only those two rows of
      `tools/far-baseline.json` changed (round, with no plan or moves).
    - **You name 26 islands now, not 28.** A save that had named one of the
      two lets that name go as it loads, and sees the village for the first
      time; a flower pressed there stays in the book.
    - Drawn for it: `town-east-villages.js` (the springs, the pagoda). From
      the sea on High and Low, Warmwell is 25,275 and 22,824 triangles and
      Lionhead 24,741 and 22,103 (30,000 and 24,000 allowed). The two trial
      towns (`TRIALS`, `show=trial`) are gone: the villages stand in for them.
    - Checks: `towns` and `townnear` lay out and walk both on their own
      islands; `far` holds the rule, the way in by water, the words, the save
      and a wreck coming to each.
    - Looked at in the gallery on High and Low by day, dusk and night
      (`villages`, `village-features`, `village-far`, `east-places`,
      `east-close`, `east-streets`). Tested in the browser by script: sailing
      in and docking at both, repairs and provisions at Warmwell, a reload at
      its dock, a wreck coming to each, an old save with names on both
      islands, a phone's board, the far page, the way home. Nobody has played
      it by hand, and the frame rate has not been measured on a phone.
  - [x] 24.7, the half on foot ([#228](https://github.com/James-Thibaudeau/tidewake/pull/228)): **Warmwell and Lionhead
    walked.** *Step ashore* at both, fifteen people of their own in each, with
    the approved words (section 12 of [far-sea-text.md](far-sea-text.md)).
    - **Warmwell:** the way up goes past the hot springs to a bench above
      them, looking over the bath house to your ship. You can wade into two
      of the pools (the toast, once), somebody is already in one up to their
      neck, and somebody is clearing snow off the bath house's roof. By the
      bench: the quilted jacket.
    - **Lionhead:** the way up is inside the pagoda, five storeys of stairs to
      a gallery under the top roof. While you are inside, the front of it is
      cut away at your storey, so the view looks straight in; come out and it
      is whole. By the bench: the lion-dog figurehead, at the paint yard.
    - Neither sea's layout moved, no budget was raised, and neither town has
      any writing in it. The locked keepsakes name no port.
    - A far port's lighthouse glow now fades as the view comes right up to
      it: from Warmwell's bench at night it hid everything else.
    - Checks: `townwalk`, `townplay`, `townfolk`, `townnear`, `benches` and
      `far` hold both. New: the game's camera all the way up and down the
      pagoda with no lurch (it found one of 7.6 m, from the window sills), its
      storeys cut with nothing left overhead, and people stood in water or on
      a roof.
    - Looked at in the gallery on High and Low, by day, dusk and night
      (`east-streets`, `village-ways`, `town-keepsakes`). Tested in the
      browser by script: both walked from the pier to the bench and aboard
      again, the keepsakes, the springs, everybody at Warmwell who has a line
      of their own, a reload after each, both at an emulated phone size.
    - **Played by the user, 2026-12-26.** The frame rate on a phone has not been
      measured.
  - [x] 24.8 ([#230](https://github.com/James-Thibaudeau/tidewake/pull/230)), **together**:
    - **Wren's calls.** An island first in sight is called by its bearing (*"Land!
      Three points to starboard!"*), a reef ahead within 260 m once each, and
      Rowanmouth has a call of its own. Only with her aboard.
    - **The crew's lines.** Each of the six says one on the first crossing, one
      after you name an island and one at the cairn; `state.far.said` keeps who
      has, so somebody who joins later still gets a turn.
    - **Grandma's news.** Eleven lines, and running out of stores is told on her
      porch (it was a toast). None of it counts towards *everything*, so her
      shawl doesn't wait on the far sea. Nine new topics for the pen pal.
    - **The score.** Cue `far` (theme `beyond`), and `far-russet` near a russet
      island. Measured within about 1 dB of the open sea's, no clipping.
      **Nobody has listened.**
    - **Seven honours**, a group of their own (*Past the edge*, a compass stamp),
      three hidden. An old save gets what it has earned quietly.
    - **On a phone:** the far chart's *Home waters* button lay over the title, its
      foot ran off both sides, and a long captain's name put the finished map's
      title block over the compass; the helm's warnings lay over the hull and under
      the round chart (every warning, at home too); held sideways, what is
      hailed covered the hull and the clock. All fixed.
    - Checks: a new group, `voyage`, and more in `honours`, `music` and `home`.
    - Tested in the browser by script, at desktop size and an emulated phone's:
      the crossing with all six aboard, calls on four bearings, a reef, naming, the
      cairn, running out, a wreck, the porch over five visits, docking at the three
      ports, a reload out there, and a save as 24.7 wrote it. Nobody has played it
      by hand, and the frame rate on a phone has not been measured.
    - Left as it was: how many coins the far sea pays.
  - [x] 24.9 (PR #252) **sea life out there.** Whales, dolphins, turtles, the
    glowing sea, icebergs, waterspouts, the northern lights, gulls, reef birds and
    jumping fish past the edge, by the far sea's own water, size and islands. The
    castaway, the ghost ship and the bottle stay at home for now. What it does and
    why: [feature-plan.md](feature-plan.md), *Sea life past the edge*.
    - **Its news keeps** until you are home, and is told at Port Haven; its days
      are counted from then. The log says where by an island you have named, or
      by where you came in.
    - **Mended:** the northern lights could begin on a far island, name a home
      place in the log, and never go out once you sailed.
    - **The home sea is as it was:** `far` holds 6,000 rolls over it to the number
      they gave before, and 600 through the director in the game were the same.
      `sea` puts every kind in the real far sea.
    - **Tried in the browser:** each kind off Warmwell and Lionhead, docking,
      landing and a wreck with one live, the lights ashore and back, an hour's
      sailing, Sable coming up, a reload out there, the crossing home and the news
      told, old saves. Not tried: a phone, or by hand.
    - Three working lines (161 to 163 in [far-sea-text.md](far-sea-text.md)).
  - [ ] A voyage made by a person, and the working lines read.

- [ ] **Phase 26, New Saltmarsh on foot:** *"Step ashore"* at the refugees'
  town on Saffron Reach, at whichever of its four looks it has got to: the
  same people as Saltmarsh Harbor's, with lines that move on as its quests are
  done, and the bell tower's scaffolding climbed to a bench that looks back at
  the old island. Its design is Phase 26 in [feature-plan.md](feature-plan.md).
  - [x] The design, tried as rough boxes on the real island with the test
    walker: every look can be walked, the bench reached and the view clear, no
    jump and no unsafe fall.
  - [x] The words, in [new-saltmarsh-text.md](new-saltmarsh-text.md)
    (43 lines): approved on 2026-12-29 as drafted, and in the game.
  - [x] 26.1 The camp as a level on paper at its four looks (`ashore/camp-level.js`):
    trodden paths, the five places, the scaffolding's stair, and a check that
    walks it (`campwalk`). Nothing in the game has changed. Only checked in Node:
    nobody has walked it in the game. What came out different from the design is
    under *26.1 as built* in the plan
    ([#260](https://github.com/James-Thibaudeau/tidewake/pull/260)).
  - [x] 26.2 The look. From the sea: the trodden paths, a real stair and rails in the bell
    tower's scaffolding, steps up to the finished houses' doors, the frames railed off. Up
    close (`camp-near.js`, `ashore/camp-art.js`): tents with doors and guy ropes, logs and pots at
    the fires, washing, tools at the frames, each keeper's sign, the board, the
    bench. The check is `campnear`; the gallery has it at `show=street&port=New Saltmarsh&grown=0-3`
    and the sheet `new-saltmarsh-street`. Seen in the gallery by day, at night and on Low;
    joined to 26.3's walk and tried in the game from the console (all four looks built and walked by
    the test walker; on the stair, on the bench, a pane, away and back, at look 2). Nobody has walked it
    by hand, and it hasn't been on a phone ([#264](https://github.com/James-Thibaudeau/tidewake/pull/264)).
  - [x] 26.3 *Step ashore* ([#263](https://github.com/James-Thibaudeau/tidewake/pull/263)): the camp
    walked in the game at each look, with the five places opening their panes,
    the bench and its view, and the way back aboard. The port screen's button came
    with its people (26.4). From the console, `n` being the look, 0 to 3:
    `await tidewake.debug.town('New Saltmarsh', 'pier', n)`.
    - Sitting on its bench keeps nothing, so walking it early uses up nothing of
      26.4's. A keepsake will wait there only once the bell hangs (`from` in `TOPS`).
    - Tried in the browser, before 26.2 was joined to it, at all four looks, wide and at phone size, by a script
      on the game's own stick and keys: pier to each place, each pane opened and
      closed, up to the bench, sat and got up, back aboard. Saves with 0 to 5
      quests done, reloaded (3 to 5 on Low). Falling in, the Tailor's mirror, the
      Redwing at the pier, a reload mid-walk. Not tried: a real phone, or by hand.
  - [x] 26.4 Its people, the keepsake and the honour ([#266](https://github.com/James-Thibaudeau/tidewake/pull/266)): eighteen people (Sable makes nineteen), the same at
    every look, in other places as the town grows, and round the fires after dark, sitting on the logs
    (`camp-people.js`). Their lines move on with the refugees' quests, and the harbor talk says only what is
    so. The spoon pin waits on the bench once the bell hangs, and sitting there is an honour (*Under the
    new bell*, hidden). *Step ashore* is on the port screen. The check is `campfolk`.
    - Two things came with it: a boat for whoever is painting one (there was none), and the refugees' quest can
      be taken from the board on foot (its button did nothing there).
    - Tried in the browser from the console: everybody walked up to at 0 to 5 quests done, twice each, and what
      they said read; day, night and dusk while walking; the port screen's own button; a quest taken on foot; the
      bench at each look, the pin's card, the honour; saves with 0 to 5 quests done and no record of the town, reloaded and
      walked; at phone size. Everybody looked at in the gallery at the four looks by day and three after dark, one view on Low, and the pin.
    - Not tried: a real phone, or by hand.
  - [ ] Walked by a person, at the first look and the last.

- [ ] **Phase 27, room in the streets:** a performance pass for the towns on
  foot, the picture unchanged. It goes ahead by count: there is no phone to measure for
  now, so a phone before and after stays open. Its design is Phase 27 in [feature-plan.md](feature-plan.md).
  - [x] 27.1, the measuring ([#271](https://github.com/James-Thibaudeau/tidewake/pull/271)): `tidewake.debug.foot()` counts a whole frame on foot in all thirteen walked towns, at the
    board and at the pier, by part (`src/debug-foot.js`), and `?measure` times a town by night too. The tables are in the plan, *What was measured*. On Low a
    frame is 71 to 175 draws and 179,000 to 724,000 triangles, the town itself 4 to 18% of them. Trees are the biggest part in ten towns, and
    Lionhead's maples are 502,000. The target (10 draws and 10,000 triangles fewer on Low in each) is still within reach, with
    Coralgate the tight one: it needs the lighter far trees on other islands too. Nothing is faster yet, and no phone has been measured.
  - [x] 27.2, the trees ([#274](https://github.com/James-Thibaudeau/tidewake/pull/274)): trees, bushes and stones cut to what is in view, and a light shape for each big tree where it is
    a few dozen pixels high, on every island. On Low a frame on foot is 16,000 (Coralgate) to 391,000 (Lionhead) triangles fewer, and 2 to 12 draws fewer; on High 54,000 to
    1,124,000 fewer. Old and new compared by pixels: only far trees differ. The check is `trees`. The tables are in the plan, *27.2 as built*.
    - [ ] Walked by a person, looking for a tree that pops or a shadow with none; and a phone.
  - [x] 27.3, you and your ship ([#275](https://github.com/James-Thibaudeau/tidewake/pull/275)): your look is two draws in place of some two dozen, and most of your ship at the pier three (`src/joined.js`,
    `src/boat/moored.js`). On Low every walked town is 26 draws lighter at the board and 46 to 52 at the pier; on High 114 to 118 and 219 to 243. Not a triangle more or fewer anywhere, and the same picture.
    To be played. The time it saves isn't settled: too small to tell on a busy Mac, and Brightwater's board came out slower there. No phone has been measured.
  - [x] 27.4, the budget ([#278](https://github.com/James-Thibaudeau/tidewake/pull/278)): `NEAR_BUDGET` is 20 draws and 75,000 triangles, Low 16 and 42,000, and a festival fits in all thirteen towns (at most 18 and 72,391,
    Low 15 and 40,476). Against the tables from before 27.2 every town is at least 29 draws and 16,418 triangles lighter on Low: no town misses. The near kit is drawn with the town's small things, the Redwing is joined at the
    pier as your ship is, smoke and sails out of view aren't drawn. Flat smoke was tried and dropped: it looked different. The tables are in the plan, *27.4 as built*.
    - [ ] Walked by a person, and a phone measured.
    - Known: at Rowanmouth the Redwing isn't at the third pier while you walk (older than this), and two slabs at the foot of Lionhead's pagoda flicker.
- [ ] **Phase 28, festival nights:** every seventh day, in every port at once, from
  morning to the next dawn: lanterns, a dance, fireworks, two favours asked by townsfolk, games at the
  stalls for a small fee, and a lantern for your ship. After Phase 27. Its design
  is Phase 28 in [feature-plan.md](feature-plan.md). All thirteen walked towns have one, New
  Saltmarsh and the three past the edge included. The words are in
  [festival-text.md](festival-text.md), 104 lines: the user was content with the first draft,
  and the second pass is done (every line gone over, Warmwell's and Lionhead's written, the
  string of twelve, `far:lanterns`). Eleven more were changed and two added when it became every seventh day
  (it was one town every other night). The changed and new lines wait to be read by the user,
  and its five questions are settled (2026-12-30).
  - [x] 28.1 ([#272](https://github.com/James-Thibaudeau/tidewake/pull/272)) the festivals on paper: which days and hours, the 26 favours as data, fees,
    the save's record (`festival-rules.js`), and the ring, stalls, strings, lost things and the dash laid in every
    town (`festival-lay.js`), with the `festival` check. Nothing in the game changes, and nothing in it reads them yet.
    - It all fits in the thirteen towns, New Saltmarsh at each of its four looks, for the triangles planned (at most 1,984 more, 928 on Low).
      The longest favour takes 103 s of the 345 there are.
    - Tight: New Saltmarsh (its beach is level nowhere, so it dances on boards), Driftwood Landing and Coralgate (room for little more).
    - Settled 2026-12-31: the places' keepers dance too (without them most towns have four to seven free, not eight; with them
      nine or more, and the check holds every town to eight). A town by town table is in the plan.
    - Settled 2026-12-31: a string of lanterns over the dance, on two poles. A home town leaves its farthest lane dark for it.
    - Settled 2026-12-31: New Saltmarsh dances on a deck of salvaged boards, walked onto from up the beach. Nothing is left to decide
      for 28.2 but the words.
    - Not seen in the game or the gallery: there is nothing to see yet.
  - [x] 28.4a ([#277](https://github.com/James-Thibaudeau/tidewake/pull/277)) the stalls' three games on paper (`festival-games.js`, the `games` check): ring toss, three cups and the lantern dash, each with a test player, and how long the candle
    burns in every town (31 to 48 s). Nothing in the game changes. 28.4 was split: the stalls, the look, the fees and the prizes are 28.4b, after 28.2.
    - A careful player who acts as late as a person wins practically every time; guessing and mashing win 9% at most; the dash leaves a careful runner a fifth of the candle.
    - [ ] Nobody has played them by hand: there is nothing to play until 28.4b. Ring toss on a phone is the one to try first. What each forgives is in the plan, *28.4a as built*.
  - [x] 28.4c ([#276](https://github.com/James-Thibaudeau/tidewake/pull/276)) the festival's three prizes to wear: a paper crown, a festival mask and a flower garland
    (`outfit-festival.js`), in the gallery only. Nothing gives them out or shows them until `PRIZES_OUT` in `cosmetics.js` is turned on with the stalls.
    - Every cell of their sheets read for clipping, on High and on Low; the six older sheets of clothes are the same to the pixel.
    - [x] Chosen by the user (2026-12-31): the mask blue, the crown yellow, the garland over a scarf or cloak, all as built.
    - [ ] Three hints to be read (in the plan, *28.4c as built*).
  - [x] 28.5 ([#273](https://github.com/James-Thibaudeau/tidewake/pull/273)) the festival's score and sounds: the cue `festival`, a reel in D at 144 for squeezebox, fiddle and hand drum
    over warm strings, a layer more within 28 m and 9 m of the dance after dark and its lightest by day; and ten sounds (`audio/festival.js`: the crowd, the
    rings, the cups, the dash, a win). In the jukebox only: nothing in the game asks for them until 28.2, and what that has to hand the cue is in the plan, *28.5 as built*.
    - Measured: -40.1 to -39.4 dB at full, beside -40.9 to -39.9 for the port, Yeti, home and open-sea cues; 2.5 dB softer by day. Nothing clips.
    - [x] Listened to in the jukebox by the user, and liked as it is (2026-12-31).

## Known issues

From Phase 13 (New Saltmarsh):
- [x] The harbor talk on New Saltmarsh's board came round by the day whatever
  had been built (`portNote` in `eruption.js`): it still said four empty posts
  stood where the tower would go when the tower had its bell. Each line has the
  counts it is true at now, and there are three for the later looks (26.4).

From Phase 20 (the Yeti's island):
- [x] Two walls of snow, up to 15 m high and 4 m apart, ran from the foot of the plateau's
  path down the first cliff, across its ledges and the beach and into the sea. They were
  drawn about a metre wide and only 10 to 20 cm thick underfoot, so you clipped through them
  or got stuck. They were the path's sides: past its end the path went down and they
  didn't (`plateauGround` in `ashore/yeti-layout.js`). Now they go down with it, and
  nothing else moved. The test climber had slipped through them as well, so
  `validateYeti` now has a rule that nothing of the plateau's ground stands on the
  island below it (the old ground fails it). Climbed in the game from the beach to
  the top of the ladder, and out of every gap between the ledges.

From Phase 18 (cold islands):
- [x] No cold island had its frozen pond any more: only the Climb plan lays one, and
  none of the 22 ordinary cold islands (16 at home, 6 in the far sea) is on Climb.
  Now each has one again (`ashore/frozen-pond.js`), put in after everything else with
  no dice, so no piece, coin, crab, flower or set piece moved and no `lv` changed. It
  is 1.8 to 4 m from middle to edge, off the way up, on ground levelled for it, with
  plain ground all round. It has no coins on it, as Climb's have: an island you had
  finished would have had more to find.
  - Where there is no fair room the island goes without, and that depends on where you
    land. Landed on from four sides each, 81 of the 88 have one. Without: Crab Cay from
    two sides, Juniper Key and Squall Island from one, far island 9 from two (the way
    in is one of them) and far island 26 from one. No island is without from every side.
  - Held by a new check, `ponds`. Looked at on the gallery's new sheets `ponds` (all 22)
    and `ponds-lights`, and slid over in the game by script on Brine Key and far island 11.
- [ ] Nobody has played the ponds by hand, and how long placing one takes on a phone
  has not been measured (5 to 75 ms as you step ashore, in Node on the development Mac).
- [ ] The frozen moat and the gusts across a hop are Climb's too, so the 22 have
  neither; their gusts are across walks only.

From Phase 18.4 (set pieces):
- [ ] Nobody has played the twelve newer kits by hand (the watchtower, the
  balloon, the hut, the fort, the stone face, the rowboat in a tree; the
  shrine, the cave, the figurehead, the cottage, the turtles, the hull).
- [ ] From far out only the tall kits show (the windmill, the watchtower, the
  lighthouse, and whatever stands on a bare summit); on a big wooded island
  the hut, the balloon, the rowboat, the bones and the clam show only as you
  come close. Of the last six, the cottage, the figurehead, the hull and the
  cave show on an open hill and not among trees; the shrine and the turtles
  only close.
- [ ] On five low islands (four rings and one of islets) the set piece stands
  beside the path, not on top: no spot up there has the room.
- [ ] At sea the model stands on the island's flattest high ground, which
  needn't be where the level puts it ashore.

From Phase 18.5 (every island's moves):
- [ ] Three of thirteen volcanic islands are still about nothing but their
  vents: the three on Climb, which stay the old layer cake. Ladders and
  boulders are each the own move of a third of the volcanic islands
  already, and a vine needs water a Climb hasn't.
- [ ] Only two islands lay three moves (a Gorge's vines, ladder and
  boulder): few plans have room for three, and a second move is laid only
  where it fits, so from some landings an island shows one move of its two
  (its others are laid 112 times in 155 landings). Twin peaks has no second
  move.
- [ ] A Tower's crumbling floors are few (one or two steps a landing), and
  only where it has no ladder.

From Phase 18.3 (the plans for round islands):
- [ ] Of their own moves from the design, boulders to dam a channel are not
  built, nor is a big island chaining two plans. Crumbling floors on a tower
  and vines or a boulder over the sinkhole's pool (18.5c), a cave through to
  the sinkhole, swimming up the falls and a cave behind one (18.5f) are.
- [ ] A vent out of a Sinkhole's hole only where there is steam: medium and
  hard volcanoes. Elsewhere the crag is climbed from the hole's floor.
- [ ] Nobody has listened to the falls' and the swim's sounds (18.5f).
- [ ] A Tower is a short level (about 15 s for the test climber).

From Phase 18.2 (the plans that follow a coast):
- [ ] The plans' own moves from the design are built: floes, vines over a
  break in a Horn's arm (18.5c), vines over a Ring's lagoon and between
  Islets (18.5a), boulder bridges over water (18.5b) and between two
  hilltops (18.5e, on Twin peaks only: a Spine and a Horn have none) and
  ladders down a Spine's notches (18.5d). But no
  Islets crossing in the world has deep water wide enough for one, so those
  islands push a boulder to their crown. Big islands don't chain two plans.

From the visual effects (`src/fx.js`, `src/toon.js`):
- [x] Shadows on the ocean: the boat, the cliffs and the towns cast them
  now (`src/sea-shadow.js`; see the visual upgrade, above).
- [ ] Shadows on the sea stop where the shadow maps do: they thin out from
  490 m and are gone at 665 m on desktop, 98 m and 133 m on touch, so a far
  mountain's shadow isn't seen from the open sea. Nobody has tried them on
  a real phone.

From Phase 22 (Port Haven on foot):
- [x] ([#203](https://github.com/James-Thibaudeau/tidewake/pull/203)) Sable's rematches at sea never started from Port Haven: *Crossed bows*,
  *Open water* and *Fog run* always said "There's no room to race here". No
  race is sailed in home waters (Phase 9.2), and the start line, 150 m off the
  pier, was too deep in them for the planner to find a way out. From Port
  Haven the race now starts out past their edge, 1,250 m from the dock, and a
  line says so (*"Sable leads the way out past home waters, where there is
  room to race."*, a working line). Every other port is as it was. The course
  planner is a file of its own (`race-course.js`, pure), and the new `rematch`
  check lays every race from every port, before and after the eruption, under
  twelve winds on six days. A race asked for at sea, deep in home waters
  (Sable's first, *Crossed bows*), still says to sail out first.
- [ ] Chase one of the townsfolk into a corner and you can stand inside them:
  nobody has a collider, so that nobody can block you (but the matador and the
  bull, in Brightwater's ring, who never move).
- [x] ([#237](https://github.com/James-Thibaudeau/tidewake/pull/237)) Brightwater's bull ring had no way in: the path ended under its terrace, below two door steps in
  the air and a painted door, and the stair to the rim began round the side in the grass. The path now goes
  to the foot of two stairs: one along the terrace to the gate, which stands open, and one up the side to the
  rim and the bench. You can walk in onto the sand, where a matador and a bull are at home day and night, and
  talk to both (two lines waiting to be approved: section 8 of [town-text.md](town-text.md)). The matador
  stands in for the dancer's silent partner, so that the town keeps to 19 people. The checks `townwalk`
  (in from the pier and out, up to each of them, nobody onto the stands), `townplay` (the camera in the ring)
  and the gallery's sheet `town-ring` cover it. Walked in the running game from the console, by day, at night
  and on a phone's shape. **Nobody has played it by hand.**
- [x] With a wall right behind you the camera came close, and your back hid
  much of the view (22.6): it looks past your shoulder now. It is still
  1.1 to 1.5 m from you there, so you are large at one side of the picture.
- [x] At Frostharbor's bench the camera stood over the longhall's stone
  floor (22.6): its view is from the terrace's edge.
- [x] A place's sign in the air is large when the camera is close under it
  (22.6): it fades from 4 m, and is gone at 2 m.
- [ ] Brightwater's boy with the goat-cart has neither goat nor cart: there is
  no room for them in the budget on Low (22.6).
- [x] Driftwood Landing couldn't be walked on its paving as drawn: the test
  found no way back to the pier from a spot at about (50, 11, -2), a market
  stall's counter (22.5).
- [x] In the other towns you could still hop onto a market stall from uphill,
  and stand among the goods. All eight did; the air over every stall is kept
  now, in every town (the `townplay` check walks and jumps at each).
- [x] On a phone the longest prompts (*"Read the quest board"*) ran under the
  joystick's ring (22.6).

From Phase 23 (diving; the four ticked were fixed in [#234](https://github.com/James-Thibaudeau/tidewake/pull/234), not yet played):
- [ ] Nobody has dived by hand: whether the slow walk is fun, whether 90 s of
  air is tense or tight, and whether the prices feel right are all still open.
- [x] Under the ice the chest sat in the dark of the berg. A shaft of light now
  stays on it through a hole in the ice, by day and by the moon.
- [x] Inside an air bell the camera was pushed against the helmet. The bell's
  shell now comes away while you are in it, and the camera finds a view with
  room (4.4 m, 6 m on an upright phone). Just past a bell, its chain can still
  cross your helmet for a moment.
- [x] A kelp site's rock was plain blocks. It has beds, splits and fallen stones
  now, with its top as wide as what you stand on.
- [x] A reef's `reef` ladder was drawn as kelp. It is two stems of coral with
  plates for rungs. Only the test tank has one: the real reefs' ways use a
  bubble column.
- [x] ([#240](https://github.com/James-Thibaudeau/tidewake/pull/240)) Played by hand at Kelp Rest's reef garden: *"Go up"* could not be found. It worked
  within 1.2 m of the spot where you came down, and the anchor and its rope are drawn 1.65 m
  from there, so standing at the rope offered nothing. It is now 2.8 m all round the
  anchor (as a rowboat's on a beach), at every site; the layout says where the anchor lies
  (`landing` in `dive-bits.js`) and the art draws it there. The test diver only ever went
  back to the last bell: the `dive` check now walks home to the line from both chests at every site.
- [x] The panel still said *"a chest is hidden here"* once the last chest was open, on dives and
  on islands alike, until you picked up something else.
- [x] ([#241](https://github.com/James-Thibaudeau/tidewake/pull/241)) You came down at a dive site facing any way at all: up to 172° off the way at the
  fourteen laid out by rule (92° at Kelp Rest's). You face its first leg now, with your anchor
  to one side as before; nothing else at any site has moved. Held by the `dive` check.
- [x] ([#242](https://github.com/James-Thibaudeau/tidewake/pull/242)) A silver shoal's fish were bare four-sided cones. They have a body, a forked tail, fins and
  an eye now (`fishParts` in `dive-life-art.js`, 86 triangles each; on Low 34 fish of 58), are drawn in the
  water's own material, so they dim at night instead of glowing, and wag as they swim.
- [x] ([#242](https://github.com/James-Thibaudeau/tidewake/pull/242)) Jumping or falling under water, the diver's arms went inside the helmet. `poseDive` added its
  pose to arms that the pose on foot eases on from, so it was added again every frame (four times
  over at 60 frames a second, seven at 120). The dive now sets the arms whole: out to the sides, the
  same at any frame rate, never nearer than 0.56 m to the middle of a 0.32 m helmet in a jump. The gallery
  hid it, because the ship overhead posed the diver as well; it doesn't now, and has `at=fall`.
- [x] ([#262](https://github.com/James-Thibaudeau/tidewake/pull/262)) Low saved only a fifth of a site's triangles (7 to 38% by kind). A site on Low is now
  44 to 56% of High's: a reef 31,086 (it was 52,214), the drowned court 50,159 (62,071), the lip of the Deep 28,607 (47,231).
  The sea floor on Low is 3,448 triangles, not 14,112 (4,176 at the lip, not 15,504), and no further from the ground you
  walk on than High's is, because its squares are the noise's own (`dive-floor.js`). It was not most of
  a site, as this said: lumps of coral and stone, with their ink, were more on a reef, so those have 32 triangles on
  Low in place of 80. The rest of the settings are as they were. The `dive` check holds the floor's
  triangles, its gaps and its seams; the lumps it can't count (three.js draws them): the gallery's note does. Not yet tried on a phone.
- [ ] The lines written since the words were approved (section 8 of
  [dive-text.md](dive-text.md)) are still to be read.

From the rival captain (`src/rival.js`):
- [ ] Sable's writing (`rival-text.js`) is a first draft: review it like
  the journals were.
