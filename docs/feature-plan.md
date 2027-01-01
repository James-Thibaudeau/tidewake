# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 24: past the edge of the chart (his ship, provisioned, into a
  second sea with a blank chart: you name the islands; its ports, two
  fishing villages and Sable's own harbour on the far side, are built in a
  Japanese style, the far sea's look). 24.1 to 24.9 are built;
  left is a voyage made by a person, and then its move to
  [shipped-plans.md](shipped-plans.md);
- Phase 25: the light on the water (the renderer: light from the sky,
  surfaces, contact shade, air, reflections, TAA, still cel-shaded). Its
  design is a file of its own, [rendering-plan.md](rendering-plan.md).
  25.1 to 25.10 are all built; left are 25.7, 25.9 and 25.10 to be played, and a phone
  and an older laptop to be measured, and then its move to [shipped-plans.md](shipped-plans.md);
- Phase 26: New Saltmarsh on foot (the refugees' town as a level at each of
  its four looks, its people, the way up its scaffolding). 26.1 to 26.4 are all
  built; left is for a person to walk it at the first look and the last, and then its
  move to [shipped-plans.md](shipped-plans.md);
- Phase 27: room in the streets (a performance pass for the towns on foot, the
  picture unchanged). Designed; it goes ahead by count, and a phone is measured when there is one;
- Phase 28: festival nights (every seventh day, in every port at once, with favours for the
  townsfolk and games at the stalls). 28.1, its calendar and layouts on paper, is built; the rest follows Phase 27, and its changed
  words wait to be read ([festival-text.md](festival-text.md));
- what is left over from shipped phases (a few of the plans' own moves,
  ideas for honours);
- what is left of the gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md).
The designs of everything that has shipped (phases 0 to 23, the ridge
walk, the platforming improvements, the gallery, the Sightings log and the
sea's foam) are in [shipped-plans.md](shipped-plans.md).
When a piece ships, move its design there in the same PR; while a phase is
half built, its design stays here with an *As built* note per piece.

---

## Left over from shipped phases

Small pieces of phases that have otherwise shipped. Nothing here is
scheduled; the gaps they leave are under *Known issues* in
[STATUS.md](STATUS.md).

- **Phase 18, set pieces:** all twenty kits are built. The basalt organ
  doesn't hum yet (no sound).
- **Phase 18, the plans' own moves not built:** boulders to dam a
  channel; big islands chaining two plans
  (a Gorge whose far side is a Tower). Three volcanic islands (on Climb)
  are about nothing but their vents, and Twin peaks lays no second move.
- **Phase 21, later, maybe:** a figurehead for every honour (art, so
  Fable); Grandma saying something about the page; Sable having a tally of
  their own to tease you with. Every new phase brings its own honours
  (`CLAUDE.md`, *Honours*).
- **Phase 22, later, maybe** (New Saltmarsh on foot is Phase 26 now, and a
  festival night in each town, with parcels handed to people, Phase 28): one
  inside (the longhall, with Ingrid by the fire); a goat and a cart for
  Brightwater's boy (nothing is left to spend on them on Low).
- **Phase 23, later, maybe:** a dive off the stern of grandfather's wreck;
  pearls as a second thing to find, and somewhere to sell them; a site that
  is only there at night, lit by the glowing sea; hauling an island's
  treasure by hand once you have the helmet.

---

## Phase 24: Past the edge of the chart

Grandma's last line in the story is *"The sea is still out there, full of
islands nobody has named. Go and find them. Just remember to come home and
tell us about them."* There are none. Every island on the chart has a name
he gave it, and at the chart's edge a current turns you back.

His ship is launched and has nothing to do: by rule she sails exactly as
your own does. Sable said *"I think I'd like to see my own harbor again.
Would you come and race me there?"*, and that harbour is nowhere in the
world. Late-game gold still has little to be spent on twice.

This phase is the answer to all four. Provision his ship, take his crew,
and sail off the edge into a second sea with a blank chart. You draw it as
you go, you name what you find, and on its far side is the harbour the
Redwing came from.

Decisions (open to change):
- **A second sea, not a bigger first one.** The far sea is a world of its
  own (its own seed, size, islands and bands), built by the same `World`.
  The home sea is not stretched: its islands, its chart, its zones and
  `tools/world-baseline.json` don't move. (24.1: `new World(FAR.seed,
  'far')`, `FAR` in `config.js`: seed 2417, 5 km each way, 30 islands and
  14 reefs; the home sea is `new World(seed)` as before, and is the same
  world built before and after the far one.)
- **The far sea is the east.** Its ports are Japanese in style, as the
  home sea's are English, northern and southern: dark timber and white
  plaster, deep tiled roofs with eaves that turn up at the corners, paper
  screens that glow at dusk, stone lanterns up the streets, a red gate at
  the water. The russet isles are its maples in autumn. It is drawn from
  how real harbour towns are built, not from signs: nothing out there has
  writing on it (a wrong character reads worse than none).
- **Three ports, not one.** Sable's harbour on the far side, and two
  fishing villages between: one in the cold north, one in the warm south.
  A village is small, but a port like any other once docked at: it banks,
  saves, mends and sells provisions, so a voyage can go on from one to the
  next. The harbour stays the big one, with the Redwing and the house.
- **Only his ship crosses.** Not because she is stronger (no stat
  differs, and the `launch` check goes on holding that), but because she
  is the one with lockers for a long voyage and a crew to sail her watch
  and watch. Your own boat is still turned back by the edge's current.
- **The crew are aboard for their company.** Each of his crew you have
  found is on deck, as now, and has things to say on the voyage. They
  change no number. Wren, the lookout, calls land when it is in sight
  (*"Land! Two points to port."*), which is words for what the spyglass
  already does.
- **You name the islands.** A far island has no name until you set foot
  on it. That is the feature: Journal II is called *Names for Everything*,
  and he wrote that *"a map with blank spaces is a map that isn't
  finished."*
- **Provisions are what the voyage costs.** They are bought at Port
  Haven, used by the day, and run out. That is the gold's use, and it
  comes round again every voyage.
- **Nothing is lost but gold.** What you chart and name is kept the
  moment you do it. Running out of stores, or a wreck, sends you home with
  your chart.
- **The far sea pays in names, not gold.** Few coins, no treasure beams.
  What comes home is the chart, flowers for Grandma's book, sightings and
  the story.
- **It opens late, and gates nothing before it.** His ship launched and
  the sail with Grandma done (`canSwitch`). Nothing in the home sea waits
  on it.

### Crossing

- **Fitting out:** at Port Haven, with his ship chosen, the Stores have a
  new shelf: **provisions**, by the day. Her lockers hold **8 days** (a
  day is 12 minutes, so about an hour and a half out there). **120 gold a
  day** as a starting point: 960 for full lockers, under half an hour of
  relaxed income. Set against `debug.income()` before it ships (it needs
  the browser: 24.2). Bought in whole days, used by the second, never
  below nothing (24.1: `buyStores`, `useStores` in `far-rules.js`).
  Provisions left aboard at home stay in her lockers for the next voyage.
- **At the edge:** sail her into the Outer Swell with stores aboard
  (24.1: more than the crossing's two days, so at least three; `mayCross`
  says why not with a key: `own`, `notYet`, `stores`).
  Where the current used to turn you, a card: *"Past here the chart is
  blank."* with *"Sail on"* and *"Not today"*. In your own boat, or with
  empty lockers, the current turns you as ever, and the shipwright at Port
  Haven says why the first time.
- **The crossing itself** is about a minute at the helm in a long swell
  with nothing in sight, while two days go by on the calendar and the crew
  say a line or two. (24.1: the two days come out of the lockers; the
  crossing home takes none, so running out never strands anyone.) Then a smudge on the horizon. It is a scene, not a
  loading screen, and it is where the second world is built.
- **Coming home:** sail to the far sea's near edge and the same card
  offers the way back; or from the pause screen, *"Turn for home"*, any
  time. The crossing home ends at Port Haven's quay, at dusk if it can.
- **Out of provisions:** the crew turn her for home themselves. You keep
  the gold in the hold. Grandma has a line for it.
- **A wreck out there** is a wreck anywhere: the gold in the hold is
  lost and you come to at the last far port you docked at (the harbour or
  a village), which is Port Haven until you have docked at one.

### The blank chart

- **Two pages.** The chart (`M`) shows the sea you are in, and turns to
  the other. The far page starts as bare paper: no outlines, no fog to rub
  away, only a compass rose and the edge you came in by.
- **Drawn as you go.** Sea you have sailed is inked in behind you. An
  island seen is a pencil outline; an island landed on is inked and
  lettered with the name you gave it, in a hand that isn't the printed
  chart's.
- **Naming:** the first time you stand on a far island's beach, a card:
  *"Nobody has named this island."* Three suggestions made from the
  game's own name parts (never one in use in either sea), *"Write my
  own"* (up to 20 letters; letters, spaces, hyphens and apostrophes), and
  *"Later"*. A name can be changed at the far harbour or at home, not at
  sea.
- **A name is used everywhere a name is:** the chart, the banner when
  you sail up, the flower's label in Grandma's book, her news, the crew's
  remarks.
- **Reefs and rocks aren't named.** Unnamed islands read *"Unnamed
  island"* until they are.

### What is out there

About thirty islands in a sea 10 km square, laid out by the same rules as
the home sea and walked by the same plans (Phase 18): every one is an
ordinary island with a level of its own. And four things that are not
ordinary.

Settled in 24.1 (`world.js` `generateFar`, `far-rules.js`):
- **The way in** is on the near (west) edge, at (-4,200, 0), just inside
  the Outer Swell, facing east; no island or reef within 700 m of it. The
  harbour is island 0 at (3,700, 300), its quay facing the way in, 7.9 km
  from it by water.
- **No names from the dice.** A far island's `name` is `null` until it is
  given one (24.2 shows numbers; 24.3 names). So nothing the home sea does
  by name (`SHAPED`, `OWN`, the secret islands) can reach it.
- **Plans without names.** The home sea's `OWN` keeps neighbours apart by
  name; out there `spreadPlans` (`ashore/plans.js`) gives each island
  `I.plan`, the first that takes its coast and biome that no neighbour
  within 1.5 km has, the islands with the fewest choices first.
- **How hard.** A far island counts as `I.away` from Port Haven (1,500 m
  plus its distance from the way in) and is never easy: 7 medium, 22
  hard.
- **Its record** is `far:<id>` in `state.ashore` (`recordKey`); `I.id` stays
  the island's index in its own world, as everything reads it.

- **His last cairn.** The island nearest where you come in has a cairn on
  its beach and a page under a stone: where he turned back. Everything
  past it is yours. This is the one island already named, by him. It is
  placed by rule, not by hand: an ordinary island with one spot added.
  (24.1, `cairnIsland`: the nearest by its shore of the islands you can
  land on with no refit, temperate and russet ones, so nothing but the
  crossing stands before his page. Island 15, 1,041 m from the way in.)
- **The russet isles.** One new biome, by colour and a few props, not by
  a new kit: temperate islands in autumn. Red and gold maples, pale grass,
  a low sun's light in its palette. It is the far sea's own look, and
  about a third of its islands. Its flower is new to the book. (24.1: a
  *look*, not a biome. A russet island is temperate with `I.russet`, so
  every rule kept by biome (plans, refits, flowers, the score) takes it as
  temperate until 24.4 gives the look its palette and its flower. 11 of
  the 30, the harbour among them; `FAR_LOOKS` in `far-rules.js` is the
  table by latitude: cold and rock north, the tropics south.)
- **Sable's harbour** (a working name; it has a name of its own to be
  given in the words). On the far side: a tenth port. Three piers in a
  row, the Redwing at the third. A town of Phase 14's kind in the eastern
  style (below), the biggest of the three, and on the hill above it one
  house with its shutters closed.
- **Two fishing villages,** the eleventh and twelfth ports: one in the
  cold north, one in the warm south (*The eastern ports*, below).

The living sea goes on out there by its own rules (whales in cool water,
the glowing sea at night). (24.9, *Sea life past the edge*, below.) The far sea has bands of its own: no home
waters, a calm pocket round the harbour, rough water at both edges.
No landmark of the home sea is repeated. (24.1, `FAR_SEA` in
`sea-zones.js`: the calm pocket is home waters' size, 900 m and a 400 m
fade; the Outer Swell runs along every edge, the near and far ones
included; the coastal band is within 2,200 m of the harbour and the open
sea is everywhere else. The pocket has no name in `SEAS` yet: the words
give it one.)

### The eastern ports

The far sea's three ports share one style, **eastern**: a fourth kit beside
the home, northern and southern ones (`town-east.js`), on Phase 14's
system, with a palette and a feature for each port. As at home, the style
bends with latitude: snow and thatch in the north, red tile and coral stone
in the south.

- **Houses:** dark timber frames, white plaster or dark board walls, a
  stone step under each, and deep tiled roofs, hipped below and gabled
  above, with eaves that turn up at the corners. Their windows are paper
  screens: a new pane, `how: 'paper'`, a soft warm glow through the whole
  screen rather than glass's bright square.
- **The small things:** stone lanterns at the square's corners and up the
  way, paper lanterns under the eaves (lit at dusk, as a `glass` box is),
  racks of nets and drying fish, rope-bound barrels, low stone walls with
  a pine leaning over them, small boats drawn up on the shingle.
- **No writing anywhere:** no signs, no characters on lanterns or
  curtains. Shape and colour carry it.

| Port | Where | Palette | Its feature |
| --- | --- | --- | --- |
| Sable's harbour (working name) | The far (east) side, in the middle band | Vermilion: dark timber, white plaster, blue-grey tile, red lacquer | **The gate in the water:** a great red gate standing in the shallows off the harbour mouth. You sail through it to the piers, and it is the first thing seen from the last island |
| The northern village (working name) | The cold north | Snow: thick thatch on steep roofs (as Frostharbor's `steep`), dark cedar | **Hot springs:** pools in the rocks at the shore, steam rising off them, thickest on a cold night |
| The southern village (working name) | The warm south | Red tile: red roofs bedded in white mortar, coral-stone walls, clay lion-dogs on the ridges | **A pagoda** on the headland, five roofs high, a lantern under each eave; it is the village's light (`light`) |

- **Placed by rule, not by hand,** as the cairn's island is: `farPorts`
  (`far-rules.js`, no dice) takes, after the fill and before forms, the
  island in each of the north's and the south's rows of `FAR_LOOKS`
  nearest the middle of the sea's width that is big enough for a town
  and has no neighbour within 600 m, and marks it a port. Neither may lie
  within 2 km of the way in, so the first leg still wants full lockers.
  Ports stay round (`assignForms`) and get a dock (`finishIsland`). The
  rest of the sea should not move; if it must, the far baseline is
  written again (no save holds anything out there but names, `seen` and
  the map, all kept by id).
- **Small:** a short quay, three or four rows up the hill, one pier.
- **Named in the words,** as the harbour is. A village can't be named by
  the player (`nameable` already leaves out ports), so the islands you
  name drop from 28 to 26, and a name given in 24.3 to an island that
  becomes a village is dropped on load (`normalizeFar`).
- **The house on the hill** above the harbour is the kit's largest house,
  and its three shares are the kit's: the tiled roof, the wooden storm
  shutters, the garden (a maple, a stone lantern and raked gravel).
- With Phase 22 in, each is walked like any town: the harbour's way up is
  to the house, the northern village's to a bench above the springs, the
  southern's up the pagoda to its top gallery.

### The far harbour

- **A port like any other once found:** docking banks, saves, repairs,
  and its Stores sell provisions, so a second voyage can go further. It
  is where a wreck out there comes to, if it was the last far port you
  docked at, as either village is if it was.
- **Sable is there** if their story is done (the Deep). The first time,
  they race you in for fun from the last island to the third pier, and
  whoever wins, the town turns out on the quay: people there knew the
  crimson sails, and some of them know whose ship yours is.
- **The house.** Sable sold their grandmother's house on the hill to buy
  the Redwing (they tell you after the fog run). It is for sale again.
  You can buy it back for them, in three shares of **4,000 gold**, paid
  at the far harbour's board: the roof, the shutters, the garden. It is the last big thing in
  the game to spend gold on, and it changes nothing but what is on that
  hill. When the third is paid a window up there is lit every night, as
  one is above Port Haven.
- **If Sable's story isn't done,** the harbour is there, the house is
  shut and nobody says whose it was. The offer comes after the Deep.
- With Phase 22 in, the far harbour is walked like any town, and the
  house is at the top of its way up. What a tenth town needs on foot is
  data: `WALKABLE` (`towns.js`), its people (`PEOPLE` and their lines), its
  way up (`ashore/town-ways.js`), and for the bench a line in `TOPS`
  (`town-tops.js`: the view, the keepsake) and one in `KEEPSAKES`
  (`town-text.js`). The `benches` check reads the towns in `PORTS`, and the
  two honours that count towns read `honourFacts`.

### Coming home and telling

- **Grandma's porch** gets news of its own (`home-news.js`): the first
  crossing, the cairn, the first name (*"You called it what?"*), each
  five names, the russet flower, each village, the harbour, the house.
- **The pressed-flower book** gets a far page: a flower from every island
  you name, as he brought her one from every island he named.
- **His crew** each have a line for the first crossing, a few at sea out
  there, and one for the cairn.
- **A finished map:** when every far island is named, the far page gets
  a title block in your hand, with the captain's name and the day.

### Saves

`state.sea` is the sea the boat is in (`'home'` or `'far'`), and
`state.far = { open, trips, stores, names, seen, map, cairn, harbour,
ports, last, house }`:
- `open`: the edge has been crossed once;
- `trips`: voyages made;
- `stores`: days of provisions aboard (it is cargo of his ship only);
- `names`: `{ [id]: name }`, and `seen`, the islands pencilled in;
- `map`: the sea inked in, as the home chart's is kept;
- `cairn`: the page read; `harbour`: found; `house`: 0 to 3 shares paid;
- `ports`: the villages docked at (by id); `last`: the far port a wreck
  comes to (`null` until one has been docked at).

A far island's own record (visited, chest, coins, `lv`) is in
`state.ashore` under its far id (`far:<n>`), so everything that reads an
island's record works as it stands. Names and the map are written the
moment they change (as `saveVoyage()` remembers the boat), not banked at a
port. Added in `freshState()`, defaulted in `migrate()` (old saves: the
home sea, nothing open), copied in `continueGame()`, as usual.

### Modules

```
src/
  far-rules.js        when the edge opens, provisions and their sums, what
                      running out and a wreck do, the far sea's size, seed
                      and bands, the cairn's island, the villages' islands
                      (farPorts), naming (what a name may be, the
                      suggestions) (pure)
  far-text.js         every line: the cards, the crew, the cairn's page,
                      the harbour, the villages, the house (pure)
  far.js              the game's side (game.far): fitting out, the edge,
                      the crossing and back, which sea is live, stores by
                      the day, the house
  far-crossing.js     the crossing's scene
  ui/far-chart.js     the far page, the naming card, the title block
  sea-far-harbour.js  the three piers, the gate in the water, the house on
                      the hill
  town-east.js        the eastern kit: its templates, the paper pane, the
                      lanterns, its three palettes (pure)
  town-styles.js      the eastern style, and the three far ports in PORTS
  town-features.js    the hot springs and the pagoda
  world.js            a World for a named sea (its layout half stays free
                      of three.js, as now)
  sea-zones.js        bands and zones as data for a sea, not one table
  config.js           FAR
```

`far-rules.js` and `far-text.js` join the list of pure modules. The risk
is in the last three rows: today there is one world, and `WORLD_HALF`,
`SEA_ZONES` and the chart's grid are read as constants in many files.
24.1 finds every one of them before anything is built.

**As built in 24.1.** `World(seed, sea = 'home')` builds either sea: the
home sea's code is unchanged in what it rolls (its island making moved
into `rollIsland`, rolled in the same order), and the far sea is
`generateFar`. Each world carries `sea`, `zones` (its rules) and `half`;
the far one has `harbour` and `cairn` and no `home` (null) or wreck;
`applyEruption` and `growTown` do nothing there. `sea-zones.js` is a table
per sea: `makeSea(def)` gives a sea its rules, `HOME_SEA` and `FAR_SEA`,
`seaNamed(id)`; every name it exported before is still the home sea's. The
name parts moved to `island-names.js` (pure) so the suggestions can share
them. Not yet wired: `normalizeFar` and `seaOfSave` (the save's record),
`voyageEnds`, the house's `nextShare`/`payShare`.

What 24.2 has to switch to the live sea (none of it may move for the home
sea; counts are uses):
- **The shaders bake one sea.** `SEA_ZONE_GLSL` writes each zone's numbers
  in, and `uSeaZone` is sized to the table (4 home, 2 far). `FAR_SEA.glsl`
  is ready; the crossing has to rebuild the ocean's and the waves'
  materials with it (or compile both and choose), and set the ashfall to 0.
- **`WORLD_HALF`** (the sea's size): `boat.js` 6 (the edge's current),
  `ui/chart.js` 19, `ui/chart-seas.js` 9, `game.js` 9, `rival.js` 9,
  `quests.js` 5, `crew-rules.js` 4, `dive-rules.js` 4, `music-cues.js` 3,
  `sightings.js` 3, `main.js` 3, `race.js` 2, `debug.js` 2, the gallery.
  Most should read `game.world.half`; the home-only ones (crew, dives,
  quests, Sable) stay as they are because nothing of theirs is out there.
- **The chart's grid** (`MAP_RES`, `MAP_CELL`): `ui/chart.js` 22,
  `ui/chart-seas.js` 20, `game.js` 15. The far page (24.3) is its own grid.
- **`WORLD_SEED`**: `quests.js`, `rough-water.js`, `sea-events.js`,
  `main.js`, the gallery: dice seeded by the home world, fine out there.
- **The home sea's rules by name** (`seaAt`, `bandAt`, `zoneWeather`,
  `SEA_ZONES`): `game.js`, `race.js`, `rogue.js`, `rough-water.js`,
  `dive-rules.js`, `debug*.js`, `ui/chart-seas.js`, `weather.js` (BANDS
  only, which both seas share). The ones the boat meets at sea (`game.js`'s
  sea, the waves' `waveFactors`, `rogue.js`) should ask `world.zones`.
- **`world.home`** (Port Haven), 37 uses in 16 files: `game.js` 6,
  `launch.js` 6, `rival.js` 5, `home.js`, `restore.js`, `story.js` 3 each,
  the rest 1 or 2. In the far sea it is null, so each has to be home-only
  or ask for the home world.

**As built in 24.2.** `game.world` stays the home sea and `game.seaWorld`
is the boat's: only what the boat meets at sea asks the live sea (the sea
loop in `game.js`, the waves, rough water, the camera, the music's place,
the minimap); the rest (quests, story, crew, Sable, the chart, honours)
keeps still out there (`far.away`), so none of `world.home`'s uses had to
change. The shaders compile with the home sea's zones, and `setWaveSea`
swaps the zone code of every material that asked `followSea` (the ocean
and the surf) and their centres, and the CPU's waves with them. The
ashfall is the home sea's and is 0 out there. `WORLD_HALF` stays in the
home-only files; `boat.js` reads `world.half`. The far sea's World is
built in the crossing's haze, the first time it is needed.

**As built in 24.3.** The far page is `ui/far-chart.js`, mixed into the UI
beside `chart.js`, whose `drawMap` turns to it when `map.page` is `'far'`;
`mapHalf()` gives the page's size, so the home page reads `WORLD_HALF` as
before. Its grid is a bit a cell (`FAR_MAP` in `far-rules.js`, packed to
base64 in `state.far.map`), inked by `far.js` round the boat out there.
`state.far` gains `finished` (the day every island was named). The islands
you name are `nameable`: all but the harbour and the cairn's. Since far
islands can't be landed on until 24.4, a prompt by a seen island's shore
brings up the card; 24.4 calls `far.landed(I)` from the beach instead.

**As built in 24.4.** Out there `game.js` offers `ashore.interaction` as at
home, and the landing looks in `game.seaWorld`. `ashore.js` keeps a far
island's record under `recordKey('far', I)` (`keyOf`) and calls it what
you named it (`nameOf`: `far.label`); no race, quest item or story spot is
offered on one. As the level comes in, `far.landed(I)` pencils it in if it
wasn't and brings up the naming card; the stand-in prompt at sea is gone.
The russet look is `BIOMES.russet` at sea and `PALETTE.russet` /
`DECOR.russet` ashore (`L.look`), with two maple props. The flower is
`ember` (`FLOWERS.ember`, `russet: true`); flowers are kept by the same far
key (`isFarKey`, `farPages`), Grandma presses them as any (`far.islandOf`,
`far.label`), and the book has a far page after the home pages. The
book's *every kind* stays the home sea's. `debug.far('ashore', n)` lands.

**As built in 24.5.** `generateFar` marks the cairn's island `I.hisCairn`
(a cold island's own cairn is `L.cairn`, a different thing). `modules.js` asks
`placeCairn` (`ashore/far-cairn.js`, pure) last of all, after the set piece:
it is a kit like those (`CAIRN`), laid by the function they share,
`placeKit`, on the sand by the landing with a way to it. `levelgen.js` builds
it and hands it on as `level.hisCairn`; `ashore/cairn-play.js` (`CairnPlay`,
`ashore.cairn`) is the prompt, the lifting and the page, shown by
`ui.showFound`'s new `page: { text, sign }`. At sea `world.buildCairnSea`
stands it where `cairnAtSea` says. The name is a word, not a record:
`far.called(I)` gives the one you gave, or his for his. The crew's lines
there (24.8) are asked for by `CairnPlay.read`.

### Checks and tools

A `far` group in `tools/check.mjs`:
- **the home sea has not moved:** `tools/world-baseline.json` and
  `tools/level-baseline.json` pass untouched with the far sea built;
- **the far sea against `tools/far-baseline.json`:** how many islands,
  the spread of biomes, forms and plans, no two neighbours on the same
  plan, the cairn's island nearest the way in, the harbour on the far
  side with open water to its three piers, the two villages where
  `farPorts` puts them (round, a town's size, none within 2 km of the way
  in) with open water to their quays;
- **every far island is laid out by its plan and climbed** by the test
  climber, and has a flower where one grows;
- **provisions:** from the way in, the harbour and each village can be
  reached on full lockers by the slowest sails with a day to spare; stores
  never go below nothing; out of stores and a wreck each end at the right
  port (a wreck at the last far port docked at) with the
  chart, the names and (for stores) the gold kept (24.1: the slowest
  sails are the first sails in fog's wind beating dead into it the whole
  way at `debug-income.js`'s share made good, 3.84 m/s: 7.9 km by water is
  2.85 days, leaving 3.15 after the crossing's two);
- **only his ship crosses,** with stores aboard, after the sail with
  Grandma; your own boat is turned at the edge as it is today;
- **names:** what may be typed, that it is shown escaped wherever a name
  is shown, that a suggestion is never a name in use, that a renamed
  island keeps its record;
- **saves:** an old save loads in the home sea with nothing open; a
  reload in the far sea is in the far sea; a save from mid-crossing loads
  at the edge it left;
- **the house:** three shares, paid once each, only after the Deep;
- every line in `far-text.js` is used and every key it asks for exists.

24.1 built the group with what is on paper: the home sea unmoved, the
baseline (`node tools/check.mjs far write` writes it), the cairn's island,
the harbour and the water to its quay, the zones (the far sea's shader and
CPU agree), every far island laid out and climbed and to its flower,
provisions, who may cross, how a voyage ends, names (typed, suggested, a
record kept by id), the save's record and the house's shares. Still to
add as each lands: `far-text.js` (after the words). (24.2 wired the saves;
24.3 added names shown escaped, the page's grid, renaming in port and the
finished map.)

`plans`, `flowers`, `towns`, `music` and `honours` take the far sea's
islands, ports and cues as they take the home sea's. In `towns` that is the
three eastern ports to the budget and the rules every town keeps, and the
gate in the water: its two posts are the only thing it puts in the sea,
solid to the boat, with room for the largest hull to sail between them.

**Debug:** `tidewake.debug.far(at?)`: his ship in the far sea with full
lockers, at `'edge'`, `'cairn'`, `'harbour'`, `'north'` or `'south'` (the
villages) or an island by number;
`debug.far('home')` crosses back. **Gallery:** the `islands` subject takes
the russet palette; the town subject takes the three eastern ports, with
the harbour from the gate and each at dusk with its paper screens lit; the far
chart drawn from made-up records (blank, half drawn, finished).

### Sea life past the edge (24.9, built, waiting to be played)

*What is out there* says the living sea goes on in the far sea. Until 24.9 it
didn't: `game.js` ran the director (`seaEvents.update`) only at home, so there
was not a whale, a dolphin or so much as a gull between those islands.

**What turns up** (built as proposed; each is the user's to change):
- **Out there:** whales, dolphins, turtles, the glowing sea, icebergs,
  waterspouts and the northern lights, by the same rules of water, hour and
  weather as at home; and the everyday life (`sea-ambient.js`: gulls near
  land, birds over the reefs, fish jumping). The calm round Rowanmouth counts
  as home's shallows do: turtles by day, the glow at night.
- **Kept to the home sea for now** (`home` in `EVENTS`): the castaway (their
  homes are home ports), the ghost ship (her chain leads to a home island) and
  the bottle (its letter is for a home port, its scrap of chart shows a home
  island, and the pen pal's answers come in it). Each can follow by itself.
- No new kinds and no new cards: a whale out there is the same whale in the
  log. A creature only the far sea has would be a piece of its own.

**How it works** (`sea-events.js`, `sightings.js`, `reports.js`):
- **The sea it asks** is the one the boat is in (`game.seaWorld`), for placing,
  steering round and the birds, and its size (`world.half`) for where cold and
  warm water begin (2,750 m north, 2,250 m south) and how near the edge a thing
  may be put.
- **Where it was seen:** by the nearest island seen that has a name (yours, his
  or a port's), or as a way from where you came in, whichever is nearer. Never
  "Unnamed island".
- **Search circles** on home boards count for nothing out there, neither for
  what turns up nor for what is seen.
- **Reports** are heard at Port Haven, where every voyage ends, and their days
  are counted from the day you are home (the report's `day` is null until then).
  A sighting out there takes the place of news of the same kind from home that
  hasn't been told, which would be stale by the time you were back.
- **Docking** at a far port clears the sea, as does changing seas. When Sable
  comes to race you in, whatever is out there leaves, and nothing turns up.
- **The northern lights ashore:** tried first, and it was so. On far island 11
  they began, the log said *northwest of Port Haven*, the report was for
  Frostharbor, and once at sea again they never went out: by day, in a storm,
  over warm water. Now they go as they do at home.

**How often:** a roll every 3 to 6 minutes of sailing, as at home. An hour's
sailing by a test captain brought eight. Leave it until somebody has sailed it.

### Phase 24 in smaller PRs

Nine PRs. The first is the second sea on paper and is the one that could
change this plan. The crossing follows it; then the chart, the islands,
the cairn and the harbour can each be built at once; the villages follow
the harbour, whose first half (24.6a) builds the eastern kit; the last puts
it together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 24.1 | `feature/far-sea-rules` | **Shipped** ([#173](https://github.com/James-Thibaudeau/tidewake/pull/173)). A second sea on paper: `World` built for a named sea, zones and bands as data, the far baseline, provisions' sums, the rules of crossing, the `far` check. Nothing in the game changes | — | Opus 5.5, high |
| 24.2 | `feature/far-crossing` | **Shipped** ([#176](https://github.com/James-Thibaudeau/tidewake/pull/176)). Fitting out at the Stores, the edge's card, the crossing and back, which sea is live, stores by the day, the save, `debug.far()`. The far sea can be sailed; its islands have numbers for names | 24.1 | Opus 5.5, high |
| 24.3 | `feature/far-chart` | **Shipped** ([#181](https://github.com/James-Thibaudeau/tidewake/pull/181)). The far page, drawn as you go; naming; the title block | 24.2 | Opus 5.5, high |
| 24.4 | `feature/far-islands` | **Shipped** ([#187](https://github.com/James-Thibaudeau/tidewake/pull/187)). Far islands ashore: their records, the russet palette and its flower, the book's far page | 24.2 | Fable 5.2, high |
| 24.5 | `claude/far-cairn-faea3c` | **Built, waiting to be played** ([#214](https://github.com/James-Thibaudeau/tidewake/pull/214)). His last cairn and its page; the approved words for all that has shipped | 24.2; the text approved | Fable 5.2, medium |
| 24.6a | `claude/far-eastern-kit` | **Built, waiting to be looked at** ([#209](https://github.com/James-Thibaudeau/tidewake/pull/209)). The eastern kit: `town-east.js` in its three palettes, the paper pane, a small trial town of each in the gallery and the `towns` check. No port has it and nothing in the game changes | 24.2 | Opus 5.6 |
| 24.6b, sailing | `claude/far-harbour-ea8bc9` | **Built, waiting to be played** ([#217](https://github.com/James-Thibaudeau/tidewake/pull/217)). Rowanmouth as a port you sail to: its town in the vermilion palette, the great gate, three piers, docking, the Stores, a wreck coming to it, Sable's race in, the house and its three shares, the save, the checks | 24.6a; the text approved | Opus 5.6 |
| 24.6b, on foot | `claude/far-harbour-walk-c8b067` | **Built, waiting to be played** ([#223](https://github.com/James-Thibaudeau/tidewake/pull/223)). *Step ashore* at Rowanmouth: its people and their lines (approved), the way up to a bench below the house, its keepsake, a share of the house paid on foot | the sailing half | Fable 5.2, high |
| 24.7, sailing | `claude/far-villages-dbb277` | **Built, waiting to be played** ([#219](https://github.com/James-Thibaudeau/tidewake/pull/219)). Warmwell and Lionhead as ports you sail to: `farPorts`, their towns in the kit's snow and red-tile palettes, the hot springs and the pagoda, docking, provisions, a wreck coming to the last far port, 26 islands to name, the far baseline | 24.6b, sailing | Opus 5.6 |
| 24.7, on foot | `claude/far-villages-walk-7c56ef` | **Built and played** ([#228](https://github.com/James-Thibaudeau/tidewake/pull/228)). *Step ashore* at both: their people and lines, the path past the springs and the pagoda's stair, the benches, the two keepsakes, the springs' toast | 24.6b on foot | Fable 5.2, high |
| 24.8 | `claude/far-sea-together-2332a5` | **Built, waiting to be played** ([#230](https://github.com/James-Thibaudeau/tidewake/pull/230)). Together: the crew's lines and Wren's calls, Grandma's news, the `far` cue and the russet colour of it, honours, a phone, the docs | all of them | Fable 5.2, high |
| 24.9 | `claude/far-sea-life-bcf2e0` | **Built, waiting to be played** (PR #252). Sea life out there: whales, dolphins, turtles, the glowing sea, icebergs, waterspouts, the northern lights, gulls and fish, by the far sea's own water; their reports kept until you are home. See *Sea life past the edge* above | 24.8 | Opus 5.6 |

**Before any of it: the words** (`docs/far-sea-text.md`, approved
2026-12-23). This phase adds to the story, so the words come before the code:
the cards at the edge, the cairn's page (his last word on where he
stopped), the crew at sea, the harbour's name and its people, the two
villages' names and theirs, Sable on the pier, the house, Grandma's news.
About 110 lines.

- 24.3 to 24.6 touch different files: 24.3 has `ui/far-chart.js` and
  `ui/chart.js`; 24.4 has the palette, `ashore/flowers.js` and
  `ui/book.js`; 24.5 has one spot on one island; 24.6b has
  `sea-far-harbour.js` and `town-styles.js`. `far.js` is
  24.2's. 24.7 uses 24.6's kit, so it waits for it.
- **What the on-foot half of 24.7 picked up** (built since; kept for why it is as it is): both villages lay out as
  walked levels already (`townnear`, and `show=street&port=Warmwell` or
  `Lionhead` in the gallery); the game doesn't walk them. **Ready since
  24.6b on foot:** *Step ashore* in either sea, a record of its own for any
  far port (`townKey`: `far:7`, `far:21`; some home islands have those
  numbers too), honours that count home towns only, the harbour's talk in
  the street, the provisions shelf on foot, and checks that take a town up
  as soon as it is in `WALKABLE` (`tools/checks/lib/towns.mjs`). To do:
  `WALKABLE`; their `PEOPLE` and their words (`FIRST_WORD`, `KEEPERS`,
  `FOLK`: 103 to 112 and 121 to 130 in `far-sea-text.md`; the talk is
  `villageTalk`); the real ways up. Until then `ashore/town-ways.js` gives
  any far town `pathWay`, a bench at the end of its path, and Lionhead's
  looks into a roof. Warmwell's should go past the springs to a bench above
  them, Lionhead's up the pagoda to its top gallery: the pagoda is solid
  boxes now, with no stair and no floors. Then `TOPS` and `KEEPSAKES` (the
  quilted jacket, the lion-dog figurehead; a far town's keepsake is `secret`
  too) and the springs' toast (113). Left for people on foot, High and Low:
  Warmwell 34,803 and 12,850 triangles, Lionhead 34,713 and 13,367;
  nineteen people cost 17,394 and 10,834, so a pagoda with a stair must be
  cheap on Low.
- **Honours** (in since 24.8, a group of their own): *Off the paper* (cross the edge),
  *Names for everything* (name one), *A finished map* (name them all),
  *As far as he got* (the cairn, *hidden*), *The third pier* (the far
  harbour, *hidden*), *A light on the hill* (the house, *hidden*),
  *Every port in the east* (dock at all three).
- If usage is short, 24.1 to 24.4 are a second sea to chart and name, and
  that is a feature by itself; the cairn and the harbour are its story.

**Later, maybe:** dive sites in the far sea (Phase 23); board jobs at the
far harbour that send you out to chart for somebody; a second new biome;
a far landmark built by hand; taking Grandma across once.

**Done when:** his ship, provisioned, sails off the edge and back; your
own boat is turned as before; the far chart starts blank and is drawn and
lettered by the player; every far island can be named, landed on and
climbed; the cairn, the russet isles, the two villages and the far
harbour are there, the three ports in the eastern style; the
house can be bought back in three shares; running out of stores and a
wreck cost nothing but gold; the home sea, its chart and old saves are
exactly as they were; and a person has made a voyage out and home.

---

## Phase 26: New Saltmarsh on foot

The mountain woke, and you and Sable carried a town across the channel in
three trips. The people you carried have been on that beach ever since: five
quests, four looks, a bell. You see all of it from the deck and talk to none
of them. New Saltmarsh is the only port at home that opens a menu and no
gangplank, and it is the one whose people you know best.

This phase lets you step ashore there, at whichever look it has got to, and
come back to find it further on.

It was left out of Phase 22 because the camp is not a Phase 14 town: it has
no quay, no streets and no square, and `layoutTown` knows nothing of it. It
has a layout of its own (`camp-layout.js`), drawn by its own code
(`sea-camp.js`).

Decisions (open to change):
- **The town you sailed up to is the town you walk in**, as in Phase 22: the
  same tents, frames, houses, beds and tower, from the same `layoutCamp(I,
  stage)`. Nothing is laid out a second time.
- **A level builder of its own, the same level.** `ashore/camp-level.js`
  (pure) lays the camp out as a level with everything `buildTownLevel` gives
  (places, the way up, the way aboard, the paths). The places' signs, the
  people, the bench, the camera and the test walker go by the level, so they
  work as they are.
- **It never changes under your feet.** A refugees' quest is handed in as you
  *dock*, so the town has already grown when the port screen opens. You step
  ashore into the new look. No town is laid again while you walk it.
- **The same people.** The shipwright, the painter, the chandler, the old
  salt, the Tailor, the salt-panner, the bell-ringer's boy, the old fisher
  and whoever was painting the boat are Saltmarsh Harbor's own, in the same
  clothes. The quartermaster, the gardener and the harbormaster, who are only
  names on the board so far, are there to be met.
- **What they say moves on as the town does.** A line holds from so many
  quests done until the next one takes over. This is the reason to come back.
- **The way up is the bell tower's scaffolding**, and it goes as high as the
  tower does.
- **The keepsake waits for the bell.** The bench is there from the first day
  with its view; what is left beside it is only there once the bell hangs.
- **No new gold, no new quests**, and nothing else moves out of the menu.
- **Saltmarsh Harbor keeps its own record**: its hat (or the scorched one in
  the ash), its bench and its share of *Knows every street* and *The best
  seat in town*. New Saltmarsh is not a tenth town to those two.

### Tried on the real ground

Before writing this, the camp was laid as rough boxes on Saffron Reach, in
the game's own world after the eruption, and given to Phase 22's test walker
and `validateTown`. A rough level is not the built one, but the ground is
the real one:

| Look | Quests done | On foot from the ship | The bench | Pier to bench and back |
| --- | --- | --- | --- | --- |
| 0 | 0 to 1 | ten tents, three fires, the four posts | beside the posts, 5.8 m up | 98 m |
| 1 | 2 | the beds, four frames, the tower's first stage | on the first staging, 15.4 m, one flight | 138 m |
| 2 | 3 to 4 | three houses, the crane, an empty belfry | the gallery under the belfry, 22.9 m, four flights | 193 m |
| 3 | 5 | five houses, the bell | the same, with the bell over your head | 193 m |

- **At every look** the tower, each fire, each house's front and each garden
  bed is walked to from the ship without a jump, the furthest in half a
  minute. There is no fall that isn't safe, and nowhere to be stuck.
- **The hill closes the town at the back.** Behind the second row it is
  steeper than you can walk (40 to 54°), so no wall is needed there.
- **From the bench you look out over your ship at Old Saltmarsh**, 742 m
  away and 12° off the middle of the picture, on a wide screen and an
  upright phone. Nobody planned that; it is where the tower was put.
- **It is cheap.** The camp is 5 draws and at most 3,400 triangles, where a
  town on foot may be 18 and 72,000 (Low 14 and 40,000). Nineteen people cost
  17,400 (Low 10,800). For once there is room.

### Places

All five panes have worked from the camp's first day, so each has a spot at
every look. The board and the yard stay where they are; the other three start
in tents and move into houses, once, and stay there.

| Place | Looks 0 and 1 | Looks 2 and 3 |
| --- | --- | --- |
| The board | by the four posts, then by the tower that goes up in them | the same |
| The shipwright | the stack of timber nearest the pier | the same, beside the crane |
| The chandler | the tent nearest the pier | the first finished house |
| The Tailor | the next tent | the second |
| The painter | the tent on the other side of the pier | the third |

*First* is by how near the pier a house is among the three finished at look
2. The two that are finished later are somebody's home, so no shop moves
twice.

### The way up

- **Look 0:** nothing to climb. A plank on two stones by the posts, looking out.
- **Look 1:** from the hill behind the tower one flight up the scaffolding, to
  a staging along its front, level with the last course of stone. The top of
  the stone is fenced off: it was the one bare edge in the trial.
- **Looks 2 and 3:** four flights round the tower to a gallery on three sides,
  as Port Haven's clock tower has.
- It is `towerWay`'s stair with other numbers, so the part that goes round a
  shaft comes out of it as a helper both use. The two clock towers' stairs
  must come out exactly as they are (the check compares them).
- **The scaffolding is drawn where you walk.** Its poles stand 1.25 m off the
  stone today, which is in the middle of the stair: they move out to about
  2.5 m, and the stair replaces the loose planks and the ladder, from the sea
  too. It is the one thing that looks different from the deck.

### People

- Everybody was carried across, so there are as many people at look 0 as at
  look 3: about sixteen, inside `FIGURE.most`. Only where they are changes:
  round the fires first, then at the frames and the beds, then at doors.
- **Walks need paths.** Townsfolk only walk on paving, so `camp-layout.js`
  gets trodden ones: from the pier to the tower, along the beach past the
  fires, up to each row of houses and on to the beds. They are the same at
  every look, and are drawn from the sea as well.
- **At night** the fires are where people are: more of them stay out than in a
  town, sitting down.
- **Harbor talk** is said here as anywhere. It needs a fix first: New
  Saltmarsh's three lines come round by the day whatever has been built, so
  the board still says *"Nobody builds anything inside them"* of the four
  posts when the tower has a bell in it. Each line gets the looks it is true at, and
  there are three more for the later ones.
- **The words** are in [new-saltmarsh-text.md](new-saltmarsh-text.md), 43
  lines, approved on 2026-12-29.

### The keepsake and the honour

- **A spoon pin** (`extra:spoonPin`): one of the crate of spoons you fished
  out of the channel in the first quest, bent into a pin. In the wardrobe's
  `'town'` pieces, `secret` until it is yours, so that nothing names New
  Saltmarsh before the mountain has woken.
- **One honour**, *Under the new bell* (`port:newbell`, hidden): sit on New
  Saltmarsh's bench once the bell is hung.

### Saves

Nothing new is kept. The town's record is `state.towns['New Saltmarsh']` by
the rule every home port goes by (`townKey`): how often you walked it, who
has said what they say once, and `top`. `top` is set by sitting down *with
the bell hung*, not before. An old save with all five quests done finds the
town at its last look with everything still to be found.

### Modules

| File | What changes |
| --- | --- |
| `ashore/camp-level.js` (new, pure) | `buildCampLevel(I, { stage, ground })`: the level, with what `buildTownLevel` gives |
| `camp-layout.js` | the paths, where each place is, the steps up to a finished house's door, and the scaffolding's measures |
| `ashore/town-ways.js` | the stair round a shaft as a helper (`roundShaft`), and `layWay` for a way up that isn't a town's |
| `sea-camp.js` | the paths, the stair in the scaffolding |
| `camp-near.js` (new, pure), `ashore/camp-art.js` (new) | what only shows up close: guy ropes and pegs, crates, pots by the fires, washing between tents, tools at the frames, signs, the bench and its parcel |
| `towns.js`, `ashore/town.js` | `canWalk` lets the camp in; lending it; which builder |
| `town-people.js`, `town-lines.js`, `town-text.js` | who is where at each look; a line that holds from so many quests |
| `eruption.js`, `eruption-text.js` | the talk by look |
| `town-tops.js`, `cosmetics.js`, `outfit-town.js`, `honours-rules.js`, `honours-text.js` | the view, the pin, the honour |

### Checks

- A new group, `campwalk`: the four looks held to what `townwalk` asks of a
  town (every place and the bench walked to and back without a jump, no
  unsafe fall, nowhere to be stuck), each place kept from look 2 to look 3,
  no path under a tent or a frame, and the clock towers' stairs unmoved.
- `townplay`, `townfolk` and `benches` take New Saltmarsh up at all four
  looks. `townplay` says today that the camp can *not* be walked: that turns round.
- Every line is true when it is said: a line about the bell only with the bell
  hung, the talk by look, nobody at a door that isn't built yet.
- An old save from each count of quests loads and walks.

### Phase 26 in smaller PRs

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 26.0 | `feature/saltmarsh-walk` | **Shipped** ([#258](https://github.com/James-Thibaudeau/tidewake/pull/258)). This design and the draft words | — | Opus 5.6, high |
| 26.1 | `feature/camp-level` | **Shipped** ([#260](https://github.com/James-Thibaudeau/tidewake/pull/260)), on paper: see *26.1 as built*. The camp as a level at all four looks: paths, places, the scaffolding's stair, the `campwalk` check. Nothing in the game changes | 26.0 | Opus 5.6, high |
| 26.2 | `feature/camp-near` | **Shipped** ([#264](https://github.com/James-Thibaudeau/tidewake/pull/264)): see *26.2 as built*. The look: paths and stair from the sea, what shows up close, `show=street&port=New Saltmarsh&grown=0-3` in the gallery, the `campnear` check | 26.1 | Opus 5.6, high |
| 26.3 | `feature/camp-ashore` | **Shipped** ([#263](https://github.com/James-Thibaudeau/tidewake/pull/263)), the button off until 26.4: see *26.3 as built*. *Step ashore* at New Saltmarsh: lending the camp, the places, the bench, the camera, `debug.town` | 26.1 | Opus 5.6, high |
| 26.4 | `feature/camp-folk` | **Built** ([#266](https://github.com/James-Thibaudeau/tidewake/pull/266)), to be played: see *26.4 as built*. Its people and their lines, the talk by look, the spoon pin, the honour, the docs; the button on | 26.2, 26.3; the words approved | Fable 5.2, high |

- 26.1 needs no words, so it can start before they are approved.
- 26.2 and 26.3 can run at once: 26.2 has `sea-camp.js`, `camp-near.js`,
  `ashore/camp-art.js` and the gallery; 26.3 has `towns.js`,
  `ashore/town.js` and the debug.
- If usage is short, 26.1 and 26.3 are the town to walk, without its people.
  That is not worth shipping alone: the people are the point.

#### 26.1 as built

`buildCampLevel(I, { stage, ground })` in `ashore/camp-level.js`, over
`layoutCamp`, which now also gives `paths` and `places`. On the ground as it is
drawn, the real controller walks every look: pier to bench and back is 98, 139,
193 and 193 m. The view from the bench is clear on a wide screen and an upright
phone at every look, looking out as Port Haven's clock tower does (`SHAFT` in
`town-tops.js`); the plain view is inside the belfry from look 2 on, so 26.4 has
to give the camp a line there. Only Node has walked it.

What the real ground changed:
- **A finished house needs steps.** Its floor is 1.4 to 2.5 m above the ground
  before its door, where the sea draws a doorstep in the air. Each has a landing
  and a flight along its front (`doorSteps`; `level.steps`). 26.2 draws them.
- **Two ways round the chandler's.** Townsfolk keep 1.3 m off the spot you stand
  on at a place, and the chandler's (the tent, then the house) fills a path. So
  one path goes before it and one behind.
- **The far end is two halves for the townsfolk.** Past the second fire a tent
  stands about a metre from the wet sand. You can squeeze by; they can't, and no
  other way is clear at all four looks. Whoever lives by the third fire and the
  beds stays there, and nobody's walk may cross at `s` 72 to 79.
- **The path behind the tower is too steep for them** (`foot`), so it is yours
  alone. They have the rest.
- **The top of the stone is fenced at every look**, not only at look 1, or you
  could get in under the bell.
- **The paths weren't laid round the island's trees**: a bush or two and a palm
  stand near them. They have no colliders in any town. `exclusions` is as it was.
- The pier's racks and baskets are places in `camp-layout.js` now (`JETTY`), so
  the sea and the level have them from one list. They stand where they stood.

Left for 26.2: `sea-camp.js` still has numbers of its own for the walls, floors
and poles. They should come from `CAMP.house`, `lotFloor`, `towerFoot` and
`CAMP.scaffold`. A frame is kept clear by air alone, so it needs something
across it to show why you can't go in.

#### 26.2 as built

`buildCampNear({ level, sea, low, parcel })` in `ashore/camp-art.js`, called as a
town's is. Seen in the gallery, and in the game from the console at look 2 for the
most part; nobody has walked it by hand.

What came out different:
- **The sea draws from the level.** `sea-camp.js` builds `buildCampLevel` itself (4 ms)
  and takes the paths, steps, poles, stair and rails from it, so there are no
  second numbers to keep in step. The planks, the ladder and the doorstep in
  the air are gone.
- **It costs more from the sea than the design's 3,400 triangles**: the stair,
  its rails and the frames bring it to 23,800 at most with its ink (22,400 on Low).
  That is inside a port town's `TOWN_BUDGET` (30,000 and 24,000).
  On foot it is 10 draws and at most 38,000 triangles after dark (Low 9 and 27,900). With
  19 people that leaves about 16,600, and on Low about 1,400: 26.4 has to
  stay at 19.
- **The frames are railed off**: two rails all round and a brace across the front. Their
  tools lie on their own new floor, which is flat.
- **The pole before the bench stops at the staging** (`camp-level.js`). It stood in
  the middle of the view.
- **The tower's glow is out while you walk** (`sea.onFoot`). It is one great disc,
  made for the sea, and cut through the scaffolding. The lanterns have cages up close.
- **The paths are plain trodden earth**, not a town's hill path: that one's
  grass came up in patches on the sand.
- The bench and the plank on two stones are the near kit's: from the sea there is none.
- 26.3 landed first, so this PR joined the two (`ashore/town.js`).

#### 26.3 as built

- **The button is off.** `CAMP_BUTTON` in `towns.js` is `false`: 26.4 turns it on
  in the same PR as its people, and `townplay` fails if one comes without the
  other. `towns.canWalk` lets the camp in; `towns.offers` is what the port
  screen asks.
- **The bench's view is here, not in 26.4**: `TOPS['New Saltmarsh']`, Port
  Haven's clock tower's view, clear at every look. Its `from: 3` is the look its
  keepsake waits from. 26.4 adds `piece` and `wrap` there, and the line in
  `KEEPSAKES`. Until something waits (`topWaits`), sitting down writes no record.
- **At look 0 the score has no top**: the plank is 5 m from the board and there is
  nothing to climb, so the last layer never plays (`climbOf`).
- **Nobody is there, so nothing is said**, and no visit is counted
  (`state.towns` has no New Saltmarsh yet). When the Redwing lies at the pier,
  Sable stays aboard; once the camp has people they come ashore, as in a town.
- **The bench's banner is the towns' own**: *"The best seat in New Saltmarsh"*.

#### 26.4 as built

`camp-people.js` (pure) says who is where; everything else is what a town
already had.

- **Eighteen people, nineteen with Sable**: the five keepers and thirteen
  townsfolk, the same ones at each look. `PEOPLE` learnt three things for it: a
  place by look (`looks`), a log to sit on (`seat`), and a place after dark (`eve`).
- **Lines go by quests done, places by look.** They change together where a
  line leans on a thing: the shops' doors, the beds, the tower, the bell.
- **After dark seven sit round the three fires**, and one stands by; by day it is
  two. Somebody sitting is solid: whoever stands steps aside for you, and they can't. They only go to the fire, and leave it, while you can't see
  either place, so nobody turns up on a log in front of you.
- **There is a boat being painted.** Two of the approved lines come from
  somebody painting one, and the camp had none: a dinghy keel up by the pier, grey
  at looks 0 and 1, blue from look 2. About 100 triangles.
- **It fits.** On foot 13 draws and 54,100 triangles at most, of 18 and 72,000; on Low 12 and
  37,800, of 14 and 40,000.
- **A fault from 26.3, put right:** the refugees' quest could not be taken from the board on
  foot. The button did nothing, because `accept` asked for `docked`; it asks `game.inPort` now.
- **`port:shore` doesn't count New Saltmarsh** (*Step ashore in a town*), nor do *Knows every
  street* and *The best seat in town*: left as the design has them.
- The check is `campfolk`; `benches`, `townplay`, `honours` and `ridge` (who may be a
  secret piece) take New Saltmarsh in as well.

**Later, maybe:** building something with your own hands (carrying a beam up
the scaffolding); a sixth look, years on, with the scaffolding down.

**Done when:** New Saltmarsh has *Step ashore* from the day it is a port, at
every look; its people are Saltmarsh's, and say something new each time
the town has grown; the scaffolding is climbed to a bench that looks at the
old island; the pin is there once the bell is; nothing said is untrue at any
look; Saltmarsh Harbor's record, the other towns and old saves are as they
were; and a person has walked it at the first look and the last.

---

## Phase 27: Room in the streets

A performance pass for the towns on foot, before anything more is put in them.
The picture stays as it is.

The towns' budget (`NEAR_BUDGET` in `town-near.js`) was spent, and Phase 28
wants lanterns, stalls and fireworks. That budget is a count we set
ourselves in 22.3: so many draws and triangles for the town and its people. It leaves
out everything else in the picture, and nobody has measured it against a phone.
So the first question was what a town really costs.

### What was measured

27.1's `tidewake.debug.foot()` (`src/debug-foot.js`): every walked town at midnight in clear weather, at the board and at the
pier, on the development Mac, 2026-12-30. A new voyage with every upgrade, so in the far sea the ship is his. Each cell is draws · triangles
in one frame, all its passes included. The parts are those of the pier, and they add up to the whole. *The town itself* is what `NEAR_BUDGET` counts:
streets, houses, near kit, people. *Other islands* has their trees and towns in it. *The rest* is this island's ground, pier, rocks and bushes,
the sea, the sky and the effects.

**Low, 1170×1266**

| Town | The board | ms | The pier | ms | Town itself | Trees | You | Your ship | Other islands | The rest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 111 · 319,634 | 0.54 | 151 · 337,643 | 1.01 | 13 · 34k | 8 · 129k | 32 · 50k | 35 · 20k | 32 · 26k | 31 · 79k |
| Saltmarsh Harbor | 133 · 380,008 | 0.56 | 175 · 399,581 | 0.97 | 13 · 33k | 8 · 156k | 32 · 50k | 35 · 20k | 52 · 52k | 35 · 90k |
| Lanternfall | 110 · 413,869 | 0.63 | 149 · 434,398 | 0.92 | 13 · 34k | 4 · 191k | 32 · 50k | 35 · 20k | 39 · 62k | 26 · 78k |
| Northwatch | 123 · 452,689 | 0.63 | 162 · 471,804 | 0.97 | 13 · 32k | 8 · 152k | 32 · 50k | 35 · 20k | 46 · 143k | 28 · 76k |
| Driftwood Landing | 104 · 264,786 | 0.53 | 145 · 283,883 | 0.88 | 13 · 33k | 8 · 104k | 32 · 50k | 35 · 20k | 29 · 13k | 28 · 65k |
| Coralgate | 106 · 195,269 | 0.56 | 146 · 214,394 | 0.87 | 13 · 35k | 4 · 11k | 32 · 50k | 35 · 20k | 36 · 40k | 26 · 58k |
| Brightwater | 115 · 408,691 | 0.65 | 154 · 427,660 | 0.90 | 13 · 35k | 4 · 175k | 32 · 50k | 35 · 20k | 40 · 74k | 30 · 74k |
| Windrest | 112 · 405,133 | 0.63 | 153 · 425,014 | 0.97 | 14 · 34k | 4 · 210k | 32 · 50k | 35 · 20k | 39 · 31k | 29 · 80k |
| Frostharbor | 85 · 179,369 | 0.50 | 126 · 198,778 | 0.91 | 13 · 34k | 4 · 37k | 32 · 50k | 35 · 20k | 15 · 4k | 27 · 54k |
| New Saltmarsh | 105 · 261,319 | 0.62 | 166 · 281,888 | 0.86 | 10 · 36k | 2 · 55k | 32 · 50k | 35 · 20k | 39 · 61k | 48 · 59k |
| Rowanmouth | 84 · 353,087 | 0.60 | 137 · 380,075 | 0.93 | 13 · 34k | 6 · 165k | 32 · 50k | 44 · 26k | 11 · 22k | 31 · 82k |
| Warmwell | 71 · 214,544 | 0.47 | 121 · 240,624 | 0.86 | 13 · 33k | 4 · 66k | 32 · 50k | 44 · 26k | 4 · 4k | 24 · 61k |
| Lionhead | 77 · 698,005 | 0.63 | 125 · 723,777 | 0.96 | 13 · 33k | 4 · 502k | 32 · 50k | 44 · 26k | 6 · 4k | 26 · 109k |

At the board the parts are the same but for your ship (7 · 5k: most of her is out of view), the town (2 draws and up to 2k fewer) and
the rest (2k to 6k fewer).

**High, 2048×1536**

| Town | The board | ms | The pier | ms | Town itself | Trees | You | Your ship | Other islands | The rest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 500 · 1,278,830 | 3.42 | 669 · 1,281,982 | 4.38 | 46 · 190k | 20 · 322k | 125 · 190k | 192 · 112k | 166 · 180k | 120 · 288k |
| Saltmarsh Harbor | 506 · 1,481,574 | 3.37 | 683 · 1,588,706 | 4.33 | 49 · 206k | 23 · 459k | 125 · 190k | 192 · 112k | 173 · 282k | 121 · 341k |
| Lanternfall | 516 · 2,190,238 | 4.10 | 673 · 2,179,860 | 4.86 | 49 · 202k | 10 · 477k | 125 · 190k | 192 · 112k | 194 · 924k | 103 · 276k |
| Northwatch | 464 · 1,680,710 | 3.69 | 636 · 1,777,212 | 4.62 | 49 · 193k | 23 · 445k | 125 · 190k | 192 · 112k | 137 · 548k | 110 · 291k |
| Driftwood Landing | 385 · 1,024,682 | 3.00 | 558 · 1,088,650 | 3.84 | 49 · 209k | 22 · 275k | 125 · 190k | 192 · 112k | 67 · 64k | 103 · 239k |
| Coralgate | 444 · 840,782 | 3.11 | 615 · 907,238 | 3.96 | 46 · 190k | 10 · 28k | 125 · 190k | 192 · 112k | 141 · 179k | 101 · 209k |
| Brightwater | 497 · 1,665,638 | 3.68 | 663 · 1,759,236 | 4.60 | 49 · 207k | 11 · 520k | 125 · 190k | 192 · 112k | 178 · 459k | 108 · 271k |
| Windrest | 458 · 1,994,660 | 3.73 | 627 · 2,100,576 | 4.60 | 57 · 205k | 11 · 627k | 125 · 190k | 192 · 112k | 137 · 668k | 105 · 300k |
| Frostharbor | 336 · 671,434 | 2.89 | 504 · 777,570 | 3.70 | 49 · 199k | 11 · 111k | 125 · 190k | 192 · 112k | 36 · 7k | 91 · 160k |
| New Saltmarsh | 507 · 1,166,422 | 3.11 | 721 · 1,288,014 | 3.84 | 31 · 174k | 6 · 166k | 125 · 190k | 192 · 112k | 200 · 454k | 167 · 193k |
| Rowanmouth | 353 · 1,340,539 | 3.26 | 565 · 1,425,054 | 4.18 | 48 · 162k | 17 · 465k | 125 · 190k | 224 · 130k | 31 · 169k | 120 · 310k |
| Warmwell | 308 · 751,361 | 2.95 | 503 · 833,260 | 3.84 | 48 · 157k | 10 · 165k | 125 · 190k | 224 · 130k | 12 · 9k | 84 · 183k |
| Lionhead | 328 · 2,281,153 | 3.69 | 526 · 2,394,386 | 4.48 | 49 · 165k | 12 · 1505k | 125 · 190k | 224 · 130k | 17 · 22k | 99 · 383k |

At the board: you 109 · 163k, your ship 66 · 43k (70 · 45k in the far sea).

**How far to trust it.** Draws and triangles are exact: run again, in the same page and after a reload, every part of every town came out the same.
The times are the middle of three goes of 40 frames, back to back, in the app's browser pane with the page showing; between two runs on Low they moved by up to 0.07 ms.
Low at the board takes 0.2 to 0.5 ms less than at the pier.

What that says:
- **The town itself is small:** 4 to 18% of the triangles on Low, 7 to 28% on High.
- **The trees are the biggest part on Low in ten of the thirteen.** Lionhead's maples are 502,000 of its 724,000: by far the heaviest frame on Low, and
  the design hadn't looked there. In Coralgate and Frostharbor you alone are more than the trees, and in New Saltmarsh the other islands are.
  A tree behind you or over the hill costs as much as the one beside you, because each kind is one draw for the whole island. On Low between a quarter and
  three fifths of an island's tree triangles were in view.
- **You cost more than a town may:** 32 draws and 49,700 triangles on Low, everywhere. Low's limit for a whole town is 40,000.
- **Your ship at the pier is 35 draws on Low, 44 for his** (of the 47 and 55 things she is made of), so 20 to 28% of all the draws at home and about a third past the edge. On High she is 192 and 224, with her shadows and
  her reflection.
- **On High the other islands can be the most of all:** 933,000 at Lanternfall, 668,000 at Windrest.
- **Nothing is hiding in the town itself** (measured for the design). Faces that lie on the ground, which nobody can
  see, come to 11 to 125 triangles a town. The one real saving is chimney
  smoke: three balls of 20 triangles a chimney, 240 (Lionhead) to 3,960 (Frostharbor).

**Against the design's numbers** (six views, with 26.3's build):
- Coralgate, Frostharbor and Windrest on Low agree: within a draw and about 400 triangles.
- Port Haven on Low is 15 draws and 22,000 triangles lower (151 · 338,000, not 166 · 360,000), all of it other islands. Most likely some were left over: islands built round the last place you were stay until you
  are well away, and `foot()` builds them afresh round the pier. In play you may have a few more.
- High is about 46 draws and 60,000 triangles higher (Port Haven's board 500 · 1,279,000, not 453 · 1,219,000). The design's single frame had no motion pass, which is left out
  on the first frame after a jump. A frame in play has it.
- You were 26 draws and 44,000: that is your look alone, without what you hold after dark. The ship was 47 draws: that is all of her, seen or not.

**What this can't say:** a Mac with a fast graphics chip is not a phone. On a phone
draws may matter more than triangles, or the number of pixels more than both. Only measuring
one will say.

Decisions (open to change):
- **It goes ahead without a phone** (settled 2026-12-29: there is none to measure
  now). So nothing is skipped on a guess: draws and triangles both come
  down, and the budget only goes up by less than was saved. Whatever a phone turns out to mind
  most of the two, a festival's frame is lighter than today's. How much faster it is there stays unknown until
  one is measured with `?measure` (25.10), which can be done at any time, on the old build too.
- **The same picture.** Before and after are compared pixel by pixel in the
  same view. What differs has to be smaller than what TAA or a resize
  moves by itself; on Low, which has no TAA, it has to be the far trees and nothing else.
- **Trees first**: most triangles, and it helps the sea and every island too.
- **The budget becomes the whole picture's.** A town keeps a count of its
  own, so that nobody fills a street by accident, but the number that must hold is the frame's.
- **Nothing is taken out of a street** to make room. If the pass finds none, Phase 28 gets smaller, not the towns.

### What to do about it

Ideas, each tried and measured before it is kept. All have been tried: the trees in 27.2, you and your ship in 27.3, the last two in 27.4, where the flat puffs were dropped.

| What | How | What it might free |
| --- | --- | --- |
| Trees out of sight | each kind's list is cut to those in view as the camera turns. On High a tree that casts a shadow into view stays | on Low, over half the trees' triangles from most spots |
| Trees far off | a lighter shape of each big tree (palm, round tree, fruit tree, maples), used where a tree is a few dozen pixels high | most of the rest, on far islands as well |
| You | the parts of a look that share a material and a skeleton joined into one mesh | up to 20 draws |
| Your ship at the pier | parts that don't move on their own joined while she is moored | up to 30 draws |
| Smoke | flat puffs that face you, if they look the same | 200 to 3,600 triangles in a town |
| The near kit | its things joined with the town's own small things | 1 draw, 2 on High |

### 27.2 as built

Trees, bushes, flowers and stones at sea are drawn by `src/plants.js`, one `Plants` an island. Before each picture it makes its lists anew: what is in view
(and, where there are shadows, what throws one into view), and which of those trees are small enough on the picture for their light shape. Near ones are drawn
as they always were; the far ones of every kind go into one mesh, because a second draw for each kind would have cost more draws than there were.

**Low, 1170×1266** (draws · triangles; `foot({ frames: 0 })`, midnight, clear, as in *What was measured*)

| Town | The board, before | after | | The pier, before | after | |
| --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 111 · 319,634 | 107 · 217,554 | −4 · −102,080 | 151 · 337,643 | 147 · 213,819 | −4 · −123,824 |
| Saltmarsh Harbor | 133 · 380,008 | 128 · 215,952 | −5 · −164,056 | 175 · 399,581 | 168 · 228,781 | −7 · −170,800 |
| Lanternfall | 110 · 413,869 | 105 · 241,053 | −5 · −172,816 | 149 · 434,398 | 144 · 241,630 | −5 · −192,768 |
| Northwatch | 123 · 452,689 | 113 · 281,399 | −10 · −171,290 | 162 · 471,804 | 150 · 272,918 | −12 · −198,886 |
| Driftwood Landing | 104 · 264,786 | 100 · 186,174 | −4 · −78,612 | 145 · 283,883 | 141 · 201,215 | −4 · −82,668 |
| Coralgate | 106 · 195,269 | 102 · 176,791 | −4 · −18,478 | 146 · 214,394 | 142 · 197,976 | −4 · −16,418 |
| Brightwater | 115 · 408,691 | 107 · 245,067 | −8 · −163,624 | 154 · 427,660 | 148 · 274,004 | −6 · −153,656 |
| Windrest | 112 · 405,133 | 109 · 263,537 | −3 · −141,596 | 153 · 425,014 | 149 · 277,562 | −4 · −147,452 |
| Frostharbor | 85 · 179,369 | 83 · 155,277 | −2 · −24,092 | 126 · 198,778 | 124 · 173,618 | −2 · −25,160 |
| New Saltmarsh | 105 · 261,319 | 103 · 216,175 | −2 · −45,144 | 166 · 281,888 | 164 · 245,240 | −2 · −36,648 |
| Rowanmouth | 84 · 353,087 | 78 · 211,663 | −6 · −141,424 | 137 · 380,075 | 133 · 215,335 | −4 · −164,740 |
| Warmwell | 71 · 214,544 | 69 · 176,708 | −2 · −37,836 | 121 · 240,624 | 119 · 201,136 | −2 · −39,488 |
| Lionhead | 77 · 698,005 | 75 · 360,861 | −2 · −337,144 | 125 · 723,777 | 121 · 332,553 | −4 · −391,224 |

**High, 2048×1536**

| Town | The board, before | after | | The pier, before | after | |
| --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 500 · 1,278,830 | 451 · 921,594 | −49 · −357,236 | 669 · 1,281,982 | 619 · 985,588 | −50 · −296,394 |
| Saltmarsh Harbor | 506 · 1,481,574 | 466 · 971,028 | −40 · −510,546 | 683 · 1,588,706 | 637 · 1,095,914 | −46 · −492,792 |
| Lanternfall | 516 · 2,190,238 | 468 · 1,254,622 | −48 · −935,616 | 673 · 2,179,860 | 621 · 1,371,244 | −52 · −808,616 |
| Northwatch | 464 · 1,680,710 | 431 · 1,022,070 | −33 · −658,640 | 636 · 1,777,212 | 589 · 1,098,378 | −47 · −678,834 |
| Driftwood Landing | 385 · 1,024,682 | 362 · 709,426 | −23 · −315,256 | 558 · 1,088,650 | 529 · 847,482 | −29 · −241,168 |
| Coralgate | 444 · 840,782 | 421 · 751,068 | −23 · −89,714 | 615 · 907,238 | 586 · 853,462 | −29 · −53,776 |
| Brightwater | 497 · 1,665,638 | 453 · 1,052,678 | −44 · −612,960 | 663 · 1,759,236 | 617 · 1,256,090 | −46 · −503,146 |
| Windrest | 458 · 1,994,660 | 434 · 1,189,844 | −24 · −804,816 | 627 · 2,100,576 | 588 · 1,373,704 | −39 · −726,872 |
| Frostharbor | 336 · 671,434 | 321 · 587,882 | −15 · −83,552 | 504 · 777,570 | 489 · 700,112 | −15 · −77,458 |
| New Saltmarsh | 507 · 1,166,422 | 464 · 948,128 | −43 · −218,294 | 721 · 1,288,014 | 680 · 1,094,516 | −41 · −193,498 |
| Rowanmouth | 353 · 1,340,539 | 330 · 792,091 | −23 · −548,448 | 565 · 1,425,054 | 538 · 914,104 | −27 · −510,950 |
| Warmwell | 308 · 751,361 | 301 · 634,345 | −7 · −117,016 | 503 · 833,260 | 492 · 769,084 | −11 · −64,176 |
| Lionhead | 328 · 2,281,153 | 320 · 1,228,665 | −8 · −1,052,488 | 526 · 2,394,386 | 504 · 1,270,082 | −22 · −1,124,304 |

The target (10,000 triangles fewer on Low, at both spots in every town) is met everywhere; Coralgate, the tight one, by 16,418 at the pier. No view has more draws than before.

What was found and decided on the way:
- **Lionhead's trees are palms**, not maples as *What was measured* says: 335 of them, at 708 triangles each and as many again for their ink. The maples are Rowanmouth's.
- **A tree turns light at 3.2% of the picture's height and back at 3.7%** (40 and 47 pixels on Low), and never within 60 m. The light shapes: palm 248 triangles of 676, round tree
  and maples 140 of 416, fruit tree 196 of 556, birch 92 of 200, snowy pine 118 of 180, pine 78 of 100.
- **Under 60 m nothing goes in the far ones' mesh on Medium and up**: the marks on bark and stone (25.5) are laid by a shape's own space, which a mesh of many trees hasn't. On Low there
  are none, so there the stones, bushes and flowers are always in it, which is what brings the draws down.
- **The sea's reflections** have lists of their own, with every tree light.
- **Where everything stands** moved out of `world.js` into `src/plant-lay.js` (pure), so that the check can count it.

How it was held to the same picture:
- The full shapes are the old ones number for number, and every plant on every island of both seas stands where it stood in the same tint (58,092, both qualities).
- 83 gallery pictures on High, old and new (the `render` sheet but its dives, all twelve ports from a deck, the crow's nest, the board and the bench, six islands): every street the same to the
  pixel, and from the water up to 0.6% of the picture a little different, all of it far trees' edges and the sea's reflection of them.
- On Low, the board and the pier in all thirteen towns, at noon: nothing but clouds, foam and a scarf, which differ between two runs of the old build too.
- In the game on High, 40 ways round from five spots with a low sun, each drawn cut and uncut in the same moment: no tree and no shadow missing. The same for a pan and two walks, frame by frame.
- The ten places of `views()`, on Low and High, each drawn both ways in the same moment (every plant whole, then cut): the five on foot are the same to the pixel (the ridge walk's was in
  cloud, which proves little), the five at sea differ in up to 0.55% of the picture on High and 0.29% on Low.
- Making the lists takes about 0.1 ms a frame while you turn (Port Haven, 19 islands). The far ones' meshes take 7 to 20 MB on High.

Milliseconds on the development Mac, whose graphics card other things were using, so only two ways of drawing the same view turn and turn about can be trusted: on High
0.3 to 1.3 ms a frame less in towns with many trees (Port Haven, Lanternfall, Northwatch, Brightwater, Windrest), and nothing that can be told from noise (±0.3) in Coralgate, Frostharbor and Driftwood Landing. On Low
`foot()` reads the same before and after: this Mac isn't held up by triangles there. What a phone makes of it is still not known.

![Port Haven from a deck on High, before and after](images/trees-far.jpg)

![The same trees six times the size, before and after](images/trees-far-close.jpg)

Not done: nobody has walked it by hand, and no phone has been measured. Levels ashore on ordinary islands draw their trees as before.

### What Phase 28 needs from it

A festival is about 1,000 triangles more on Low and 2,000 on High than a
night today, and 2 draws. So the pass is done when:
- the whole frame on foot, in each of the walked towns, has **at least 10 fewer draws and
  10,000 fewer triangles** than today on Low, and no town is slower on High;
- `NEAR_BUDGET` is then raised by what a festival takes and no more: about **20 draws and
  75,000 triangles, Low 16 and 42,000**. The frame is still lighter than before.

**Still within reach** (27.1), but it takes both 27.2 and 27.3:
- **Draws:** they have to come from you. The trees' cut saves none, and at the board only 7 of the ship's are in view on Low. You are 32, so joining your
  look's parts has to save 10 of them by itself.
- **Triangles:** in twelve towns cutting this island's trees to those in view is enough, 20,000 (Frostharbor) to 257,000 (Lionhead) fewer on Low from these two spots.
- **Coralgate is the tight one.** Its own trees are 11,152 triangles in all, and cutting them to what is in view frees 5,000 at the pier and 7,200 at the board. The rest has to come
  from the lighter far trees, and on other islands as well as its own: 14,208 of theirs are in view from there. If 27.2 leaves other islands alone, Coralgate misses.
- These are two spots that both look inland. From a spot with every tree before you the cut saves nothing, and only the lighter far trees help.

### 27.3 as built

You and your moored ship are drawn as a few joined shapes, and the picture is the one there was. `src/joined.js` is the joining: one skinned mesh for many rigid
parts, one bone a part, every point still in its own part's space, so ink, surfaces, light and movement come out as they did. A part out of sight or hidden isn't drawn: what is drawn is one run
of the shape, from the first part that shows to the last, asked for every camera and shadow map. So the order of the parts is what keeps the triangles down.

- **You** (`explorer.js`): twelve parts and the spyglass are two draws, the look and its ink. The hem and the scarf's tail bend, and stay apart. Everybody who is an `Explorer` gets it: Sable, Grandma, the crew, at sea and ashore too.
- **Your ship** (`boat/moored.js`): some thirty fittings are three draws while you walk the town (`towns.js` moors her as it borrows her). Sails, flags, glass and lamps stay as
  they are. She is taken apart as the town gives her back, so at sea nothing is different. Paint, a refit or a figurehead bought meanwhile joins her afresh.

Draws of a whole frame, `foot({ frames: 0 })`, before → after. **Triangles are the same to the last one in every town, at both spots, on both settings.**

| Town | Low, board | Low, pier | High, board | High, pier |
| --- | --- | --- | --- | --- |
| Port Haven | 111 → 85 (−26) | 151 → 105 (−46) | 500 → 386 (−114) | 669 → 450 (−219) |
| Saltmarsh Harbor | 133 → 107 (−26) | 175 → 129 (−46) | 506 → 392 (−114) | 683 → 464 (−219) |
| Lanternfall | 110 → 84 (−26) | 149 → 103 (−46) | 516 → 402 (−114) | 673 → 454 (−219) |
| Northwatch | 123 → 97 (−26) | 162 → 116 (−46) | 464 → 350 (−114) | 636 → 417 (−219) |
| Driftwood Landing | 104 → 78 (−26) | 145 → 99 (−46) | 385 → 271 (−114) | 558 → 339 (−219) |
| Coralgate | 106 → 80 (−26) | 146 → 100 (−46) | 444 → 330 (−114) | 615 → 396 (−219) |
| Brightwater | 115 → 89 (−26) | 154 → 108 (−46) | 497 → 383 (−114) | 663 → 444 (−219) |
| Windrest | 112 → 86 (−26) | 153 → 107 (−46) | 458 → 344 (−114) | 627 → 408 (−219) |
| Frostharbor | 85 → 59 (−26) | 126 → 80 (−46) | 336 → 222 (−114) | 504 → 285 (−219) |
| New Saltmarsh | 105 → 79 (−26) | 166 → 120 (−46) | 507 → 393 (−114) | 721 → 502 (−219) |
| Rowanmouth | 84 → 58 (−26) | 137 → 85 (−52) | 353 → 235 (−118) | 565 → 322 (−243) |
| Warmwell | 71 → 45 (−26) | 121 → 69 (−52) | 308 → 190 (−118) | 503 → 260 (−243) |
| Lionhead | 77 → 51 (−26) | 125 → 73 (−52) | 328 → 210 (−118) | 526 → 283 (−243) |

On Low you went from 32 draws to 8, and your ship at the pier from 35 to 13 (grandfather's, 44 to 16). The target was 10 fewer; the least is 26. The 10,000 triangles are 27.2's.

- **The picture**, by pixels, before against after. On Low you are the same to the last pixel in a town, at the helm and in motion, by day and by lantern, but for one view with two pixels' difference. On High (whose picture settles over
  frames, and is never quite the same twice) up to 2,540 of 720,000 pixels differ by a shade round you, nearly all of it the sea behind you. The outfit sheets, both ships, every hull tier and a painted ship
  were compared too. Two bugs came out of it: the hidden spyglass showed through an arm, and the ship cost up to 4,208 triangles more until her parts were put in a better order.
- **Milliseconds: not settled.** This Mac was busy with other sessions, and two copies of the *same* version differed by up to 30%. On Low, Port Haven's board as played went from 0.61 to 0.55 ms and the piers came out level or a little faster,
  but Brightwater's board came out slower every time by `bench()` (0.44 to 0.65). On High most towns were within 0.3 ms, some up and some down. It has to be measured on a phone, which is what it was for.
- **One thing worth knowing for 27.4:** bones sent to the graphics card in the middle of a picture make it put the picture down and take it up again. `joined.js` sends its own before the picture begins (and only when something moved).
  The townsfolk's mesh still sends its bones in the middle, every frame (`ashore/town-folk-art.js`), and would take the same few lines.
- **Not joined:** the Redwing at the same pier (Sable's ship: one line in `towns.lend` would do it), and the ship in the gallery's `street`.

### 27.4 as built

**No town misses.** On Low every walked town is at least 29 draws and 16,418 triangles lighter than before the pass, at the board and at the pier alike (the target was 10 and 10,000).
Coralgate is the tight one for triangles, as foreseen. The whole pass, draws · triangles in a frame, `foot({ frames: 0 })`:

**Low, 1170×1266**

| Town | The board, before 27.2 | Now | | The pier, before 27.2 | Now | |
| --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 111 · 319,634 | 80 · 217,554 | −31 · −102,080 | 151 · 337,643 | 100 · 213,819 | −51 · −123,824 |
| Saltmarsh Harbor | 133 · 380,008 | 101 · 215,952 | −32 · −164,056 | 175 · 399,581 | 121 · 228,781 | −54 · −170,800 |
| Lanternfall | 110 · 413,869 | 78 · 241,053 | −32 · −172,816 | 149 · 434,398 | 97 · 241,630 | −52 · −192,768 |
| Northwatch | 123 · 452,689 | 86 · 281,399 | −37 · −171,290 | 162 · 471,804 | 103 · 272,918 | −59 · −198,886 |
| Driftwood Landing | 104 · 264,786 | 73 · 186,174 | −31 · −78,612 | 145 · 283,883 | 94 · 201,215 | −51 · −82,668 |
| Coralgate | 106 · 195,269 | 75 · 176,791 | −31 · −18,478 | 146 · 214,394 | 95 · 197,976 | −51 · −16,418 |
| Brightwater | 115 · 408,691 | 80 · 245,067 | −35 · −163,624 | 154 · 427,660 | 101 · 274,004 | −53 · −153,656 |
| Windrest | 112 · 405,133 | 82 · 263,537 | −30 · −141,596 | 153 · 425,014 | 102 · 277,562 | −51 · −147,452 |
| Frostharbor | 85 · 179,369 | 56 · 155,277 | −29 · −24,092 | 126 · 198,778 | 77 · 173,618 | −49 · −25,160 |
| New Saltmarsh | 105 · 261,319 | 76 · 216,175 | −29 · −45,144 | 166 · 281,888 | 117 · 245,240 | −49 · −36,648 |
| Rowanmouth | 84 · 353,087 | 51 · 211,663 | −33 · −141,424 | 137 · 380,075 | 80 · 215,335 | −57 · −164,740 |
| Warmwell | 71 · 214,544 | 42 · 176,708 | −29 · −37,836 | 121 · 240,624 | 66 · 201,136 | −55 · −39,488 |
| Lionhead | 77 · 698,005 | 48 · 360,861 | −29 · −337,144 | 125 · 723,777 | 68 · 332,553 | −57 · −391,224 |

**High, 2048×1536**

| Town | The board, before 27.2 | Now | | The pier, before 27.2 | Now | |
| --- | --- | --- | --- | --- | --- | --- |
| Port Haven | 500 · 1,278,830 | 331 · 921,594 | −169 · −357,236 | 669 · 1,281,982 | 395 · 985,588 | −274 · −296,394 |
| Saltmarsh Harbor | 506 · 1,481,574 | 346 · 971,028 | −160 · −510,546 | 683 · 1,588,706 | 412 · 1,095,914 | −271 · −492,792 |
| Lanternfall | 516 · 2,190,238 | 348 · 1,254,622 | −168 · −935,616 | 673 · 2,179,860 | 396 · 1,371,244 | −277 · −808,616 |
| Northwatch | 464 · 1,680,710 | 309 · 1,022,030 | −155 · −658,680 | 636 · 1,777,212 | 364 · 1,098,378 | −272 · −678,834 |
| Driftwood Landing | 385 · 1,024,682 | 242 · 709,426 | −143 · −315,256 | 558 · 1,088,650 | 304 · 847,482 | −254 · −241,168 |
| Coralgate | 444 · 840,782 | 299 · 751,028 | −145 · −89,754 | 615 · 907,238 | 362 · 853,462 | −253 · −53,776 |
| Brightwater | 497 · 1,665,638 | 331 · 1,052,638 | −166 · −613,000 | 663 · 1,759,236 | 392 · 1,256,090 | −271 · −503,146 |
| Windrest | 458 · 1,994,660 | 312 · 1,189,804 | −146 · −804,856 | 627 · 2,100,576 | 362 · 1,373,344 | −265 · −727,232 |
| Frostharbor | 336 · 671,434 | 199 · 587,842 | −137 · −83,592 | 504 · 777,570 | 264 · 700,112 | −240 · −77,458 |
| New Saltmarsh | 507 · 1,166,422 | 344 · 948,128 | −163 · −218,294 | 721 · 1,288,014 | 455 · 1,094,516 | −266 · −193,498 |
| Rowanmouth | 353 · 1,340,539 | 204 · 792,059 | −149 · −548,480 | 565 · 1,425,054 | 290 · 920,266 | −275 · −504,788 |
| Warmwell | 308 · 751,361 | 177 · 634,345 | −131 · −117,016 | 503 · 833,260 | 244 · 774,776 | −259 · −58,484 |
| Lionhead | 328 · 2,281,153 | 194 · 1,228,633 | −134 · −1,052,520 | 526 · 2,394,386 | 255 · 1,270,082 | −271 · −1,124,304 |

27.4's own part of that is small at these two spots: 1 draw on Low everywhere, 5 to 8 on High. Triangles are the same, or up to 360 fewer; but at the pier on High two towns draw a few
thousand **more** (Rowanmouth 6,162, Warmwell 5,692: see the near kit, below).

**The budget.** `NEAR_BUDGET` is 20 draws and 75,000 triangles, Low 16 and 42,000 (it was 18 and 72,000, Low 14 and 40,000), which is what Phase 28 asked for and no more. `townnear`, `townfolk` and
`campnear` hold each town to it as it is today, and `festival` with a festival in it: at most **18 draws and 72,391 triangles, on Low 15 and 40,476**, in all thirteen towns and at each of New Saltmarsh's four looks.
New Saltmarsh's draws are held too now (`CAMP_SEA.calls`); they were let off before.

**What was tried**

| Idea | Kept? | What it does |
| --- | --- | --- |
| The Redwing joined while she lies at the pier you walk | **Yes** | The most of all, on a day Sable is in port, which `foot()` never counts. Port Haven, looking her way: on Low 30 draws fewer (126 → 96 at the board, 146 → 116 at the pier), on High 91 and 73 (472 → 381, 506 → 433). The same picture to the pixel. In one view 5,564 triangles more, as a joined ship is drawn from her first part in sight to her last |
| The near kit joined with the town's own small things | **Yes** | 1 draw on Low, 2 and their shadows and reflection on High. The two used to be left out of view apart, so a view with one of them in it now draws both: on Low 8 of 156 views draw up to 4,733 triangles more, and all 156 together 102,000 fewer with the next row |
| Smoke, windmills' sails and the lamps' streaks on the water left out when out of view | **Yes** | Not on the list: every town in range drew them wherever you looked. Up to 2 draws and 2,064 triangles on Low |
| The townsfolk's bones sent before the picture begins | **Yes** | The picture is no longer put down for them twice a frame (8 such uploads to 6, on High). No time saved that can be told from noise: 3.56 ms and 3.65, and ±1 between goes of the same one |
| Smoke as flat puffs | **No** | 432 (Lionhead) to 7,128 (Frostharbor) triangles a High frame, and no draw. But the puffs are lumpy balls with faces that catch the light, and flat ones are smooth pale discs: up to 21,647 of 3.1 million pixels differed, by as much as 119 of 255. Not the same picture |

**How it is joined.** `together()` (`town-shapes.js`) lays the town's small things first and the near kit after, because what is taken off later (the parcel by the bench, the pagoda's storeys over your head)
comes off the end. The sea's own drawing of the small things is left out by its *layer* while you walk: whether it is `visible` belongs to the streamer.

**The picture**, old build against new:
- The gallery, the same address in both builds, whose pictures are the same every time: 136 streets (all thirteen towns, High and Low, day and night, every storey of the pagoda, the four looks of New Saltmarsh, the parcel there and gone).
  98 are identical and 36 differ in at most 213 of 3.1 million pixels, where two things lie in one place. The last two are on Low at the foot of Lionhead's pagoda (28,498 pixels): its step and the path's last
  slab lie at one height and flicker in the old build too; another one of the two wins now.
- The ports from a deck, the crow's nest and the quay, at dawn, sunset and night, and New Saltmarsh: 96 pictures, all identical. This is what caught the one real fault, now mended: see-through things are drawn in the order of the middles
  of their bounding balls, and a new ball for the smoke had the lighthouse's beam and the puffs before it change places.
- In the game, old and new way in the same frozen moment: thirteen towns from three spots, four ways round, on High (at most 80 pixels) and Low (at most 117, a flicker on Coralgate's tower that was there before), and the ten of `views()` on both (identical).

**In the game**, from the console: Port Haven (ashore, the bench, its parcel, aboard, ashore again with Sable in), Lionhead up through the pagoda, Rowanmouth with a share of the house paid while walking, New Saltmarsh at
its first look and its last. After each the sea has its own things back.

**Milliseconds: nothing to report.** Other sessions were using this Mac, and the differences are smaller than that noise. So *no town is slower on High* is shown by count, not by the clock.

Not done: **no phone has been measured, and nobody has walked the towns by hand.**

Found on the way, and left alone:
- At Rowanmouth, with Sable on the third pier, the Redwing isn't there while you walk: as you step ashore the game doesn't count as in port yet, so `far.sable.inPort` says no to `towns.lend`. She would be joined as at home once that is mended.
- The two slabs at the foot of Lionhead's pagoda, above.
- On High `render/motion.js` still sends bones in the middle of the picture, 6 times a frame.

### Checks

- `townnear`, `townfolk`, `campnear` and `festival` hold the new numbers (27.4), and `townnear` that the near kit and the small things come as one batch.
- `joined` (built, 27.3): every part of you drawn once, whatever changes a ship's look joins her afresh, and `joined.js` run on a stand-in for three.
- A new group, `trees`: every light shape has the same height, spread and
  paint as its full one, and a count of each walked town's trees on Low.
- `tidewake.debug.foot()` (built, 27.1) lists what the whole frame costs in every walked town, for the tables here. `foot({ frames: 0 })` only counts, and takes a few seconds.
- `views()` before and after, on High and Low; the gallery's `render` sheet compared by pixels.

### Phase 27 in smaller PRs

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 27.0 | `claude/festival-plan-2ecbc0` | This design, and Phase 28's | — | Opus 5.6, high |
| 27.1 | `perf/foot-measure` | **Built.** `debug.foot()`, every walked town's frame by part, a town by night in `?measure` | 27.0 | Opus 5.6, medium |
| 27.2 | `claude/perf-trees-f2c86b` | **Built** (*27.2 as built*). Trees cut to what is in view, and the lighter far ones | 27.1 | Opus 5.6, high |
| 27.3 | `perf/you-and-ship` | **Built** ([#275](https://github.com/James-Thibaudeau/tidewake/pull/275)), to be played: see *27.3 as built*. Fewer draws for you and for your ship at the pier | 27.1 | Opus 5.6, high |
| 27.4 | `claude/perf-town-budget-136890` | **Built** ([#278](https://github.com/James-Thibaudeau/tidewake/pull/278)), to be played: see *27.4 as built*. The near kit joined, the Redwing at the pier, the new budget and its checks | 27.2, 27.3 | Opus 5.6, high |

- 27.2 and 27.3 can run at once: 27.2 has `world.js` and `props.js`; 27.3 has
  `explorer.js`, the outfits and `src/boat/`.

**Risks:** far trees that pop as you walk (change them by size on the screen, and not back at once); a
shadow with no tree (High keeps what casts into view); joining the explorer's parts
could undo what keeps clothes from clipping, so 27.3 goes through the outfit sheets.

**Later, maybe:** the same for levels ashore, which have trees of their own.

**Done when:** the numbers above are met in every walked town; nobody can tell
the pictures apart; and the budget has room for a festival. Still open after that: a
phone, before and after.

---

## Phase 28: Festival nights

Every seventh day there is a festival in every port at once. From morning there are
stalls on the quay and people with something to ask of you; after dark the
lanterns are lit, everybody comes down for the dance, and there are fireworks over the harbor. You know when it is, so you
can plan the week round it and choose where to be.

Each town has a festival of its own with a name and a reason. People you know by
sight ask you for something that only matters today. The stalls take a few coins for
a game. Help out, and the town gives you a lantern for your ship.

It takes in one left-over from Phase 22: *handing a parcel to a person instead of a pier*.

Decisions (open to change):
- **Every seventh day, in every port, in both seas** (settled 2026-12-29): day 7, 14, 21 and on. It comes from the day
  alone, so nothing is kept. No weather decides it, and rain doesn't stop it.
- **From morning, not from dusk** (settled 2026-12-29). A night is under six minutes at sea: time for one town, and the next festival is 84 minutes
  away. A whole day is time for two.
- **It happens on foot.** From the sea you see the fireworks; the rest is ashore.
- **The clock goes at half pace while you walk a town on its festival** (settled 2026-12-29), day and night. Two favours,
  a game or two and a look round then cost half as much of the day; at sea it goes as ever.
- **The people are the town's own.** By day 14 to 17 are about, as always. After dark, when 3 to 5
  and the keepers would be, everybody is out: no more people than by day, no new faces to draw.
- **Two favours a town**, asked by townsfolk through *Talk*. They take no slot on
  the board, never leave the town, and end at dawn with nobody cross.
- **Three games, not one a town**, for a small fee, and **no game ever pays gold**, so none can be worked for a living.
- **Every town you can walk** (settled 2026-12-29): the nine at home, New Saltmarsh in
  Saltmarsh's place once the mountain has woken, and all three past the edge: Rowanmouth, Lionhead and Warmwell.

### The calendar

- A festival runs from dawn (05:45) on every seventh day to the dawn after. It goes on past midnight, when the day's number
  changes, so it is known by the day it began: day 8 at three in the morning is still day 7's.
- **By day:** the strings are up and unlit, the stalls open, and favours asked. **From dusk (18:15):** the lanterns are
  lit, everybody is out, the dance goes round, and the fireworks are at 22:30. A favour that needs the dark (Lanternfall's lanterns to pinch out) is asked from dusk.
- **How many towns you can be at**, by script over the real distances, with five minutes ashore at each and one to dock:

| Your sails | Towns a festival | Festivals for all nine | From the first to the last |
| --- | --- | --- | --- |
| The best, sailed without hurry | two | five | 28 days, about 6 hours |
| The first ones | one | nine | 56 days, about 12 hours |

  The nine are for late in the game, then, and a captain with their first sails has one town each time.
- **In the far sea** it is the same day. Its three towns take two festivals with good sails. The crossing takes two days off the calendar, so it can
  carry you past one: the chart's count of days is there to be read before you leave.
- **A town that can't be walked has none** (Saltmarsh during the eruption itself). The other ports go on as ever.
- **How you hear:** harbor talk in every port from two days before (`towns.harborTalk`, so the
  board and the townsfolk both say it), and until your first festival a line that says it is every seventh day; the chart
  counts the days to it, and on the day has a small lantern by every port you have found; and the port screen says it beside *Step ashore*.
- **If you are walking the town at dawn**, the screen darkens for a moment and the
  strings are up, or down again (`towns.relay`). At dusk they are lit one at a time, as the windows are.

### Tried on the real ground

By script, on the towns as they are walked, people and furniture included; not
seen in the game. New Saltmarsh wasn't tried: it has no quay, and its people came later (26.4). 28.1 did (*28.1 as built*).

- **The quay, not the square.** Squares slope: a clear round rises 1.4 to 2.3 m from
  edge to edge. The quays are level, and each has room for a ring of dancers
  2.6 m across the middle (4 places at Driftwood, 6 to 12 elsewhere) and for stalls
  (9 at Driftwood, 13 to 28 elsewhere). Those were counted one kind at a time: 28.1 placed them together (*28.1 as built*).
- **The lanterns go where the washing hangs** (and, since 2026-12-31, over the dance: *28.1 as built*): eight cords in each home town, six at
  Rowanmouth, five at Warmwell and only two at Lionhead, whose pagoda has a lamp on every flight already. The
  cords stay, so only the cloths' triangles (about 150) come back.
- **It doesn't fit today.** With 19 people, five lanterns on every cord, two
  stalls and 200 triangles for the town's own thing:

| Town | Low: left of 40,000 | High: left of 72,000 | Draws left, Low / High |
| --- | --- | --- | --- |
| Port Haven | 414 | **447 over** | **0** / 1 |
| Saltmarsh Harbor | 1,067 | 1,876 | 1 / 2 |
| Northwatch | 2,690 | 6,941 | 1 / 2 |
| Coralgate | **612 over** | 408 | 1 / 2 |
| Windrest | 735 | 2,711 | **0** / **0** |
| Brightwater | **85 over** | 2,111 | 1 / 2 |
| Lanternfall | 310 | 3,342 | 1 / 2 |
| Driftwood Landing | 990 | 1,546 | 1 / 2 |
| Frostharbor | 34 | 4,154 | 1 / 2 |
| Rowanmouth | 267 | 13,483 | 1 / 2 |
| Warmwell | 1,045 | 15,594 | 1 / 2 |
| Lionhead | 772 | 14,087 | **0** / 1 |

A festival needs **2 draws**: one for what moves or is picked up (rings, cups, lost things),
one for the fireworks. Strings, stalls and the town's own thing are laid in the near
kit's batch as the town is built for the walk, so they cost none. Phase 27 has to find the rest.

### The night

- **The dance** goes round on the quay from dusk: eight in a ring, townsfolk and the places' keepers
  alike (settled 2026-12-31: without the keepers most towns haven't eight), the rest
  watching. A place opens as ever while its keeper dances. *Join in* puts you in the ring; the stick takes you out.
- **The town's own thing** is one small thing a town, mostly made from what it has:

| Town | The night | What is its own |
| --- | --- | --- |
| Port Haven | The Early Midnight | the clock is three minutes fast, so midnight is cheered twice |
| Saltmarsh Harbor | The Salt Supper | one long table down the quay |
| New Saltmarsh | Landing Night | the fires, a kettle on each, and once it hangs, the bell |
| Northwatch | Little New Year | the old guns are fired, as the town says they only are at New Year |
| Coralgate | Shutting the Gate | everybody pushes the gate nobody has shut in forty years. It doesn't move |
| Windrest | Kite Night | kites with lanterns on their tails, over the mills |
| Brightwater | The Bull's Birthday | a garland on the bull, and the ring open |
| Lanternfall | Lights Out | every lantern put out at once, then lit again from the quay up |
| Driftwood Landing | Swap Night | a table of things the sea brought |
| Frostharbor | The Long Fire | a fire on the quay, and skaters on the pond |
| Rowanmouth | Berry Night | red paper lanterns, and honey |
| Warmwell | The Long Soak | everybody in the springs at once, with lanterns on poles over the pools |
| Lionhead | Something Red | every clay lion-dog in reach gets a red ribbon, for good weather |

- **Fireworks** at 22:30 in every port: a free show over the water, from `fireworks.finale`, about a minute.
  Its sky is drawn in the sea's scene and stops when you step ashore, so 28.2 lends it to the town's.
- **The score:** a cue of its own, `festival`: a quick dance for fiddle, squeezebox and hand drum over warm
  strings, a layer more the nearer you are to the ring, and only its lightest by day. One tune for every town.

### Favours

Two a town, in four shapes, so that 26 favours are four pieces of code:

| Shape | What you do |
| --- | --- |
| `carry` | take something from one person to another |
| `round` | take something to three people |
| `find` | find three or four things lost in the streets |
| `go` | do something at one spot |

- Whoever has a favour to ask has a small lantern over their head, drawn on the screen and not in the town, so it costs no draw. *Talk* gives it, and what it is stays at the top of the screen.
- Every spot is one the test walker reaches from the pier, and back.
- Each pays 30 gold. Both done the first time: the town's lantern. (New Saltmarsh has only one until its beds are planted, so its lantern waits till then.) A town's next festival has the same two again.
- An unfinished favour isn't saved: a reload or the dawn ends it, and you can be asked again.

### The stalls

Two games a town: the dash everywhere, and one of the other two at a stall.

| Game | Fee | How it goes |
| --- | --- | --- |
| **Ring toss** | 5 gold | five rings, three posts. The aim swings from side to side; press to throw. Three on is a win |
| **Three cups** | 5 gold | a shell under one of three cups. Watch them go round, then point. Three right running is a win, each faster |
| **Lantern dash** | 10 gold | eight lanterns through the town's streets. Touch them all before the candle burns down. The streets make it a different race in each town |

- One button and the stick, so they are the same on a phone.
- **Prizes:** the first win at a town's festival is a rocket for your hold (20 gold's worth at the Stores). The first win ever at each game is something to
  wear: a paper crown (ring toss), a festival mask (three cups), a flower garland (the dash). After that it is for fun, and your best time at each town's dash is kept.
- With 60 gold of favours a town and two towns a festival, a captain who never missed one would make about 80
  gold an hour from them, against about 2,200 from a relaxed captain's ordinary work.

### The keepsake and the honours

- **A string of lanterns for your ship**, masthead to bow, one from each town in its own shape and
  color, lit after dark. Twelve in all: nine at home and three from past the edge. Saltmarsh and New
  Saltmarsh share one. Nothing says how many there are until you have the nine, so that the far three stay a surprise. It can be taken down at the paint yard.
- **Honours**, in *In port* but for the last, which is the far sea's:

| Id | Name | For |
| --- | --- | --- |
| `port:festival` | Up past bedtime | see a town's fireworks from its own streets, in either sea |
| `port:lanterns` | A light from every town | all nine home lanterns (counted) |
| `port:stalls` | Beginner's luck | win at all three games, in either sea |
| `far:lanterns` (hidden) | Lit from both sides | the three lanterns from past the edge |

### Saves

- In each town's record: `state.towns[townKey(I)].fest = { night, did, won, light, dash }`: the day the last festival you
  were at began, the favours and wins of it (so that a reload can't pay twice), whether you have the lantern, your best dash.
  `normalizeTowns` drops what it doesn't know, so it has to learn this.
- `state.festival = { games, fireworks }`: which games have ever been won, and whether you have watched the fireworks from a town, whichever
  sea it was in. `port:stalls` and `port:festival` read this. The prizes are in `state.wardrobe`.
- **`port:lanterns` and `far:lanterns` read each town's own `fest.light`**, with no copy kept in `state.far` (settled 2026-12-30): there is nothing to tell between
  the two for speed, and one record can't disagree with itself. It makes `far:lanterns` the one far honour not read from `state.far`,
  and `port:stalls` and `port:festival` the only home honours the far sea can earn. The `honours` check allows neither today, so 28.7 teaches it both.
- An old save has none of it: no lantern, nothing won, and its next festival is the next seventh day.

### Modules

| File | What it is |
| --- | --- |
| `festival-rules.js` (new, pure) | which days, its hours, the favours, fees and prizes, the record |
| `festival-games.js` (new, pure) | the three games' rules, each with a test player (built: *28.4a as built*) |
| `festival-lay.js` (new, pure) | the ring, the stalls, the strings, the lost things and the dash on a town's level, and what is wrong with a layout |
| `festival-text.js` (new, pure) | the words, as [festival-text.md](festival-text.md) has them |
| `ashore/festival-play.js`, `ashore/festival-art.js` (new) | the game's side, and the look |
| `boat/lantern-string.js` (new) | the ship's string |
| `towns.js`, `town-near.js`, `ashore/town-crowd.js`, `ashore/town-people-play.js`, `town-record.js` | dusk and dawn, strings for washing, everybody out and dancing, favours through *Talk*, the record |
| `fireworks.js`, `music-cues.js`, `music/themes.js`, `cosmetics.js`, `honours-rules.js`, `honours-text.js`, `ui/map` | the show ashore, the cue, the prizes, the honours, the chart's mark |

### 28.1 as built

On paper only: `festival-rules.js`, `festival-lay.js` and the `festival` check. Nothing in the game reads them yet.

- **Everything fits in all thirteen towns**, New Saltmarsh at each of its four looks: the ring, two stalls, five lanterns on every lit cord and over the dance,
  the lost things, the spots and doors, and the dash's eight lanterns, all placed together, with the townsfolk and visitors where they stand and walk.
- **Every favour is far inside half a night** (345 s on foot): 103 s at the most, at a walk, taking the longest way about.
- **It costs what was planned:** 1,472 to 1,984 triangles more on High and 708 to 928 on Low, 2 draws. With 19 people the
  fullest towns are Port Haven on High (72,391 of 75,000) and Coralgate on Low (40,476 of 42,000). The town's own thing is
  counted at 200 triangles, the rings and cups not at all.
- The second game by town, which the plan left open: ring toss at Port Haven, Northwatch, Windrest, Driftwood Landing, Frostharbor and Lionhead;
  three cups at the other seven.

| Town | Free to dance: townsfolk / keepers too | Longest favour | Dash, at a run | High / Low, with 19 people |
| --- | --- | --- | --- | --- |
| Port Haven | 8 / 13 | 70 s | 30 s | 72,391 / 39,410 |
| Saltmarsh Harbor | 7 / 12 | 96 s | 32 s | 70,068 / 38,757 |
| Northwatch | **4** / 9 | 95 s | 26 s | 65,003 / 37,134 |
| Coralgate | 5 / 10 | 76 s | 26 s | 71,576 / 40,476 |
| Windrest | 6 / 11 | 81 s | 27 s | 69,243 / 39,099 |
| Brightwater | **4** / 9 | 76 s | 30 s | 69,873 / 39,949 |
| Lanternfall | 5 / 10 | 85 s | 27 s | 68,642 / 39,554 |
| Driftwood Landing | 5 / 10 | 44 s | 26 s | 70,408 / 38,844 |
| Frostharbor | **4** / 9 | 95 s | 32 s | 67,830 / 39,830 |
| Rowanmouth (house begun / finished) | 7 / 12 | 61 s | 24 s | 58,124 / 39,301, 58,679 / 39,691 |
| Warmwell | 5 / 10 | 65 s | 20 s | 56,573 / 38,958 |
| Lionhead | 6 / 11 | 54 s | 19 s | 57,935 / 39,206 |
| New Saltmarsh, look 0 | 9 / 13 | 96 s | 25 s | 51,350 / 37,988 |
| New Saltmarsh, look 1 | 9 / 13 | 96 s | 25 s | 53,310 / 38,896 |
| New Saltmarsh, look 2 | 9 / 13 | 96 s | 28 s | 54,812 / 39,419 |
| New Saltmarsh, look 3 | 9 / 13 | 103 s | 27 s | 55,150 / 39,500 |

*Free to dance* leaves out whoever a favour is about, two to keep the stalls, and anybody up on a wall, a roof or in a pool.

**What gives:**
- **New Saltmarsh has no level ground**, so it dances on boards of salvaged timber (settled 2026-12-31): a round deck 3.4 m across, by the same fire at every look,
  and within 5 m of the same spot. It is level with the beach on its upper side, where you walk straight on, and 0.6 to 0.7 m over it at its lower edge. It is about 180 triangles (`FESTIVAL_PARTS.floor`), in the count.
  Its stalls need legs of two lengths, and move a little as the town grows.
- **Eight can't dance with the rest watching** if only townsfolk do: just Port Haven and New Saltmarsh have eight free. With the
  places' keepers among them every town has nine or more, so eight dance and one to five watch. So the keepers
  dance too (settled 2026-12-31), and the check holds every town to eight.
- **A string of its own hangs over the dance** (added 2026-12-31), on two poles outside the ring, because the washing hangs in the lanes, 15 to 24 m from the ring at its nearest
  (at New Saltmarsh's first three looks, 5 m). For room in the count, each home town leaves its lane farthest from the dance dark, 49 to 73 m off: its cord is the one over the dance (`dark`).
  The three towns past the edge and New Saltmarsh light every lane as well. Lanternfall has 16 triangles left of its 2,000.
  Lionhead has two strings in all, New Saltmarsh three, and two at its last look.
- **Tight on ground:** Driftwood Landing (room for one more thing of a stall's size, its swap table's), Coralgate, and New Saltmarsh's first three looks (room for nothing more).
  The salt supper's long table (8 m) and Frostharbor's fire both fit beside the rest.
- **Up a hill the upper end of a cord is low** (1.2 m over the street at Lanternfall, so a lantern there would hang at your knees): the five lanterns go on the part you can walk under.

**For whoever builds 28.2:** a keeper in the ring is not at their door: their place still opens from its own spot, but their lines and *Talk* go where they are. Somebody's walk goes through the ring (`ring.crossed`) at Port Haven and Driftwood Landing: while there is a dance, that one dances or stands still. In the camp whoever dances stands on the boards (`floor.top`, and each of `ring.spots`), not on the ground, and the boards are down all day, as the stalls are. A stall mended or a share
paid at Rowanmouth moves nothing. The clock reads after midnight as the day before's festival everywhere (`festivalOn`): never ask `day % 7`.

### 28.5 as built

The cue `festival` and ten sounds, to be tried in the jukebox. Nothing in the game asks for either yet. The user has listened to them, and they stay as they are (2026-12-31).

- **The tune** (`quayside` in `music/themes.js`): a reel in D, the key of the walking cues, so it comes in on the next bar as you step ashore. 144 beats a
  minute, four to a bar, 48 bars (80 s): a part that runs up the chord, one that climbs to the top, one that swings through B minor, and the last time round it is
  grandfather's tune at a dance. The dancers never stop, so it never rests. Rain and night don't change it.
- **What plays** (`festivalLevel` in `music-cues.js`; the marks are `MUSIC.ringLevels`):

| Level | When | What |
| --- | --- | --- |
| 1 | all day; after dark, streets away | a squeezebox on the tune, a guitar, warm strings |
| 2 | after dark, within 28 m of the middle of the ring | a fiddle on the tune as well, a hand drum, a ukulele between the beats |
| 3 | after dark, within 9 m | a whistle over the top, a second drum, everybody clapping on two and four |

  A layer is kept until you are 2 m back past its mark. Low keeps the fiddle and the clapping, so it grows there too.

**What 28.2 hands it:** `fest` in what `ashore/town-play.js` `musicPlace()` returns, beside `climb`, and nothing else: `null` with no festival on, or
`{ dark, ring, was }`. `dark` is `phaseOf(day, dayT) === 'dark'`; `ring` the metres from you to the middle of the dance (`layFestival`'s `ring`);
`was` the level it had a moment ago, kept as `dive-play.js` `musicMoment()` keeps the dive's: `this.festLevel = festivalLevel({ dark, ring, was: this.festLevel })`.
The rule then plays it in every port in place of the walking cues; the port screen, before you step ashore, keeps the harbour's own. If the dancers are to keep time, a beat is
60 / 144 s and `audio.lastBar.at` is when the last bar written begins (on the audio's clock).

**Which sound is for what** (`audio/festival.js`, by `audio.play(name, { volume, delay, … })`):

| Sound | When | Also takes |
| --- | --- | --- |
| `fest-cheer` | the fireworks begin, with you on the quay (28.2; Port Haven's midnight, twice). `cheer` stays the crowd heard across the water | |
| `fest-clap` | a round of applause: a favour done, the last shell | `dur`, seconds |
| `ring-throw`, `ring-on`, `ring-miss` | ring toss (28.4) | `ring-on`: `n`, how many are on now (1 to 3), each higher |
| `cups-slide` | each swap of the cups (28.4) | `dur`, how long the swap takes |
| `cups-right`, `cups-wrong` | a cup lifted, with the shell or without | |
| `dash-lantern` | a lantern touched (28.4) | `n`, how many now (1 to 8), a step up the scale each |
| `fest-win` | any of the three games won | |

**Left out:** a sound for losing (a miss, or an empty cup, has said it); the dash's candle burning down; and each town's own thing (Northwatch's guns, New Saltmarsh's bell), which come with their towns in 28.6 and 28.7.

### 28.4a as built

The stalls' rules on paper: `festival-games.js` and the `games` check. Nothing in the game reads them yet, and **nobody has played them by hand**: there is nothing to play.
Every number below is a test player's.

**The games** (the numbers are `FESTIVAL.toss`, `cups`, `dash` and `ready` in `config.js`):
- **Ring toss:** the aim goes over and back in 5.2 s, past three posts, and there is 0.17 s (the middle one) or 0.21 in which to let go over one. The swing never changes. **A post takes as many rings as you
  can put on it**, so three on one post is a win too: the words say *three on*, and a ring turned away by a full post would need explaining. All five are thrown unless the third goes on sooner.
- **Three cups:** 3 changes of 0.7 s, then 5 of 0.55, then 7 of 0.45; the next round goes on from where the shell was found. No change is put straight back, and the number is always odd, because then the shell is
  exactly as likely in one place as another (after four it is back where it began half the time). The stick moves the finger a cup at a time, the button lifts it.
- **Lantern dash:** the lanterns count in any order. The candle burns 1.25 times what a careful runner takes in that town, who runs the walk map's shortest way and stops 0.85 s at each lantern to look for the next.
  It is a table (`FESTIVAL.dash.candle`, New Saltmarsh's a number a look) and not worked out as you play, because that takes half a second on a Mac. When a town's streets change, the check says what to put.
- A stall waits 15 s for a ring and 12 s for a finger, then it is a loss.

**How often each wins**, at 30, 60 and 144 frames a second:

| Player | Ring toss | Three cups |
| --- | --- | --- |
| Careful: acts 0.35 s late, and the thumb is 0.02 s late, give or take 0.045 | 100% | 100% |
| Presses at any old time, or points at any cup | 8 to 9% | 3 to 5% |
| Presses at once, every time | never | 3 to 4% |
| Presses on seeing the aim over a post; or sees only where the shell began | never | 3 to 4% |
| Does nothing | never | never |

**How much they forgive**, for whoever tries them on a phone: with the thumb 0.06 s late every time the careful player still wins 96% at ring toss, at 0.08 s 80 to 97% and at 0.1 s 50 to 86%. (A person gets used to a lag that
is always the same; the test player never does.) At three cups, going round half as fast again leaves it 87 to 93%, and twice as fast about half.

**The dash**, run by the real controller with the stalls, the poles and the boards in the way:

| Town | Careful runner | Candle | Left | The nearest next, as the crow flies |
| --- | --- | --- | --- | --- |
| Port Haven | 36.9 s | 46 s | 20% | 39.8 s |
| Saltmarsh Harbor | 38.7 s | 48 s | 19% | 38.5 s |
| Northwatch | 32.6 s | 41 s | 20% | 37.2 s |
| Coralgate | 32.5 s | 41 s | 21% | 32.4 s |
| Windrest | 33.8 s | 42 s | 20% | 40.1 s |
| Brightwater | 35.8 s | 45 s | 21% | 38.2 s |
| Lanternfall | 33.3 s | 42 s | 21% | 39.4 s |
| Driftwood Landing | 32.8 s | 41 s | 20% | 36.5 s |
| Frostharbor | 38.4 s | 48 s | 20% | 39.6 s |
| Rowanmouth (house begun or finished) | 31.1 s | 39 s | 20% | 34.9 s |
| Warmwell | 26.3 s | 33 s | 20% | 27.7 s |
| Lionhead | 25.2 s | 31 s | 19% | 25.0 s |
| New Saltmarsh, look 0 / 1 / 2 / 3 | 31.1 / 31.2 / 35.5 / 33.6 s | 39 / 39 / 44 / 42 s | 19 to 20% | 35.0 / 35.3 / 37.8 / 35.0 s |

Going for the nearest lantern next is always quick enough, by 2 to 10 s. Any old order wins 6% of the time; walking, standing still and running straight at them through the houses never do.
Windrest and Lanternfall are the tightest for somebody who doesn't know the way.

**What 28.4b does with them:**
- Make the game when the fee is paid (`new RingToss()`, `new ThreeCups(Math.random)`, `new LanternDash(F.dash, candleIn(port, look))`), and each frame it isn't paused
  `for (const c of G.update(dt, input)) audio.play(c.sound, c)`. The sounds of *28.5 as built* come out of that, each when it is due; `fest-clap` and the keeper's lines are the stall's own.
- `input` is `{ press, stick }` (the action button as it goes down, and the stick across) at a stall, where you stand held, and your place, `{ x, y, z }`, at the dash. Hold the runner while `state` is `'ready'` (0.6 s).
- When `G.over` is set (`{ won, n, time }`), do the rest: the rocket, the thing to wear, `fest.won`, `festival.games`, and at the dash the best time. The games know of none of it. To walk away is to let go of the game: the fee is spent.
- **To draw:** ring toss: `aim` (where a ring would come down, on the line `posts` are on), `rings` (`u`, `post`, `k` how far through the air), `left`. Three cups: `cups` (`x` in places along the board, `z` out of the row, `up`), the shell only under `cups[shell]` while that is
  up, and the finger at place `at`. A change is 0.45 of a place out of the row, 0.9 when two go round the third, so the board has to be that deep. The dash: `burn` (the candle, 1 to 0), `lit` (a flag a lantern) and `next`.
- **The lanterns have to be found.** The test runner knows the streets and a person doesn't, so each needs to show from afar, over the roofs if need be, and `next` most of all.
- Try ring toss on a phone before anything else, and change `on` (how near counts) or `swing` if it is luck there: the check says when either has gone too far.

### 28.4c as built: the prizes

The three prizes to wear, seen in the gallery and given out by nothing yet (sheets `prizes`, `prize-crown`, `prize-mask`, `prize-garland`, `prize-garland-poses`).

| Prize | Id | What it is |
| --- | --- | --- |
| Paper crown (ring toss) | `hat:crown` | a strip of yellow paper cut in nine uneven points, creased, a red stripe and diamonds painted by hand, pasted where its ends meet at the back. Hair shows at the top; a ponytail is tied lower under it |
| Festival mask (three cups) | `extra:mask` | a half mask in blue with a gold edge and white brush strokes, tied with a red ribbon. It goes with any hat. The smile under it shows |
| Flower garland (the dash) | `extra:garland` | orange, white, pink, yellow and red flowers on a string, round the neck and low on the chest, over scarves, kerchiefs, cloaks, coats and a parka's ruff |

- **The switch for the stalls' other half** is `PRIZES_OUT` in `cosmetics.js`, `false` now. While it is, the three are secret styles: not at the Tailor, not in the creator, in no count. Made `true`, a locked one is listed with its hint.
  A stall then hands one over with `game.unlockCosmetic('hat:' + …, 'festival')`, by the id above (`GAMES[game].prize` is the style's name, the slot is the style's own). The `prizes` check holds both halves.
- **Two in one place:** the mask and the garland are both *extra*, as the satchel is, so you wear one of the three. That is what lets the mask go under every hat and the garland over every scarf and cloak.
- There are no beards and no glasses in the wardrobe; the goggles are a hat, up on the brow, and clear the mask.
- **New words, to be read:** the three hints, *At a festival, for a win at ring toss* (*three cups*, *the lantern dash*). The names are `docs/festival-text.md`'s.
- **Looks settled by the user, 2026-12-31** (both ways in `docs/images/festival-prizes-choices.jpg`): the mask blue and not red, the crown yellow paper and not white, the garland over a scarf or cloak and not in its place.

### Checks

A new group, `festival` (and `games`, for the stalls' three):
- 400 days in both seas: every seventh, dawn to dawn, in every town that can be walked; past midnight still the same festival,
  so nothing is paid twice; the same answer after a reload; Saltmarsh's passing to New Saltmarsh; no favour that needs the dark asked by day.
- In every town: the ring, stalls, strings and lost things placed on clear level ground, nothing on a place's
  spot, the way to the bench still walked, the camera clear.
- Every favour finished by the test walker inside half a night; every person in it lives in that town and is out.
- Each game won by a careful player and lost by one who does nothing, at 30, 60 and 144 frames a second; the dash with time to spare in every town.
- No town's festival pays more than its 60 gold and one rocket, however often it is done or reloaded. Budget on High and Low with everything out.
- Words as approved, old saves, a reload at every point of the day and night.

### Phase 28 in smaller PRs

Until 28.7 only the towns that are finished have a festival, and the chart marks those alone. The harbor talk says *every
port*, so it waits for 28.7, when that is true.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 28.1 | `claude/festival-rules-f037fd` | **Built** ([#272](https://github.com/James-Thibaudeau/tidewake/pull/272)): see *28.1 as built*. The calendar, the layout in every town, the `festival` check. On paper: nothing in the game changes | 27.0 | Opus 5.6, high |
| 28.2 | `feature/festival-night` | The night at Port Haven and Lanternfall: strings, everybody out, the dance, fireworks ashore, the chart's count and mark | 28.1, 27.4; the words approved | Opus 5.6, high |
| 28.3 | `feature/festival-favours` | The four shapes of favour, and those two towns' four | 28.2 | Opus 5.6, high |
| 28.4a | `claude/festival-games-3e90f7` | **Built** ([#277](https://github.com/James-Thibaudeau/tidewake/pull/277)): see *28.4a as built*. The three games' rules, a test player for each, every town's candle, the `games` check. On paper: nothing in the game changes | 28.1 | Opus 5.6, high |
| 28.4b | `feature/festival-stalls` | The stalls and the games to be seen and played, the fees and the prizes | 28.2, 28.4a | Opus 5.6, high |
| 28.4c | `claude/festival-prizes-84377e` | **Built** ([#276](https://github.com/James-Thibaudeau/tidewake/pull/276)): see *28.4c as built*. The three prizes' looks, in the gallery; given out by nothing until `PRIZES_OUT` is turned on with the stalls | 28.1 | Opus 5.6, high |
| 28.5 | `claude/festival-score-d7e420` | **Built** ([#273](https://github.com/James-Thibaudeau/tidewake/pull/273)), and listened to: see *28.5 as built*. The cue and the sounds, in the jukebox | 28.1 | Fable 5.2, high |
| 28.6 | `feature/festival-towns` | The other seven home towns | 28.3, 28.4b | Fable 5.2, high |
| 28.7 | `feature/festival-far` | Rowanmouth, Lionhead, Warmwell and New Saltmarsh, the harbor talk, the ship's string, the honours, the docs | 28.6 | Fable 5.2, high |

- 28.1 can start before Phase 27 is done. 28.3, 28.4b and 28.5 can run at once (28.4 was split on 2026-12-31: its rules needed nothing of 28.2).
- If usage is short, stop after 28.4b: two towns with everything is a fair test of whether the rest is worth building.

**Risks:** a festival missed that you sailed for (it is on a day you can count to, and lasts until the next dawn); the same two favours
at a town you go back to (they are short, and there are twelve other towns); a crowd in the way (people have
no colliders and go round you); a game that is luck on a phone (try 28.4b on one before 28.6; *28.4a as built* says how much lag each forgives).

**Later, maybe:** Sable at the dash; Grandma asking which one you liked; a line in the pen pal's letters.

**Done when:** each of the thirteen has its festival, and a player can say when the next is; both favours
and both games can be done in one evening without hurrying; the fireworks are seen from the quay; twelve lanterns hang on the ship;
no town is slower than before Phase 27; old saves are as they were; and a person has been to three of them.

---

## Tooling: the look-dev gallery, what's left

The gallery itself has shipped (`gallery.html`; how to use it is in
`CLAUDE.md`, its design in [shipped-plans.md](shipped-plans.md)). These ideas
are not built and not scheduled:

- **Live sliders** for the few numbers being tuned (sea colours, rim
  strength, ink width) with a "copy values" button. Hand-rolled, or a slider
  library from the CDN loaded by the gallery page only: that would be the one
  exception to "no new dependencies", so decide before building.
- **A shot list per polish pass:** agree which gallery views and sheets count
  as done, ideally with a reference image, before the work starts.
- **Before and after in one image:** keep a sheet from `main` and draw it
  beside the same sheet from the branch (today: two screenshots).
- **More subjects** as they are needed: sea props placed as on an island,
  weather (rain, fog).
- The gallery is also where an imported model or painted texture would be
  judged, if the game ever takes assets as well as code.

---

## Delivery

One feature branch and PR per phase, matching how the repo already works
(`feature/...` → PR → merge):

| PR | Branch | Depends on |
| --- | --- | --- |
| P24 | 24.1 to 24.9 built, a person's voyage to come: see *Phase 24 in smaller PRs* | his ship (10.4, done) and the plans (Phase 18, done); the harbour on foot needs Phase 22 (done); its honours need 21.1 (done) |

The words of Phase 24 are approved (`docs/far-sea-text.md`).

Rows for the phases that have shipped are in [shipped-plans.md](shipped-plans.md).

**Verification each PR:** `node tools/check.mjs`, then the browser preview
(the `tidewake` entry in `.claude/launch.json`; how to drive it is in
`CLAUDE.md`):
- Load a pre-change save.
- Play the new loop end to end at desktop and phone sizes.
- Check the console for errors.
- Leave a screenshot or two on the PR.

## Risks and open questions

- **Controller feel** decides whether the platforming is fun. Budget time to
  tune it, and expose the constants in `config.js` (`ASHORE`) so they're easy
  to adjust.
- **Mobile 3D platforming** with a virtual stick is hard. Keep jumps generous
  and the camera auto-framing.
- **Story pacing:** the soft gates assume certain upgrade levels at each
  chapter. Once P2b is playable, check that a player can afford the next
  chapter's upgrades by doing side quests, without grinding.
- **Event frequency:** too many events make them wallpaper. Start rare,
  then tune from playtests.
- **Rough water that punishes more than it thrills:** a wreck in the Reach
  means a long sail back from port. If playtests find it frustrating, lower
  the rogue waves' damage first, and keep the look and the swell.
- **One weather for the world:** a storm that starts while you're far out
  is still blowing when you sail home, until home waters break it up. That
  is how it stays: weather with a place of its own was considered, and
  dropped (2026-12-28).
- **Restoration pricing:** the late-game income is a guess today. If the
  restoration takes too long, players stop before the launch, which is the
  best part. Measure income first, and keep the total within an evening or
  two of play.
- **Shapes that only read from above** (Phase 11): from the deck, a
  crescent is mostly a long hill. If shaped islands don't feel different at
  sea, lean on height (taper the peak along the shape) and on the signature
  touches before adding more forms.
- **Music that is only measured:** Claude can measure a cue but not hear
  it, so every new theme needs a listen on real speakers before it ships.
  Budget for listening sessions in the jukebox, and expect a round of
  changes per theme.
- **Music that wears thin:** long sails hear the same cue for minutes. If
  it starts to grate, add more rest (bed only) before adding more tunes.
- **An eruption that punishes more than it thrills:** three trips under
  fire is long. If playtests find it a slog, cut the empty run back short
  (start the next trip's boarding from mid-channel) before cutting a trip,
  and lower what a direct hit costs before lowering how many fall.
- **A run that's hard on a phone** (Phase 17): steering at speed with a
  thumb on a stick is harder than with keys. Build 17.4's test gully
  early and try it on a phone; widen the gully and the lanes before
  slowing the run down.
- **Boulders that feel sticky:** a push that starts too easily moves
  boulders by accident, one that starts too slowly feels broken. The
  quarter-second lean is a guess; tune it in play.
- **Vines that feel like luck:** the fixed grip and the one plane are
  there so every swing on a vine is the same. If players still miss,
  widen the window before adding anything that shows where you'll land.
- **Twelve plans may not be enough** (Phase 18): 95 islands over twelve
  plans is eight of each. If islands of one plan still feel alike, the
  set piece and the moves are cheaper to add to than a plan; add plans
  last.
- **Coins that come back** (Phase 18): a reshaped island's coins start
  fresh, so an old save can pick up its gold again. That's a few
  thousand gold at most, against a late game where gold has nowhere to go
  (Phase 10). If it matters, pay a reshaped island's coins only up to
  what that island had left.
- **A slide on the flat** (Phase 19): after the plunge the trough falls
  about 4 m in 220. On rails nobody has to believe the physics, but the
  eye might not: it has to look like sliding, not like being pulled. Tilt
  and bank the floor, throw spray, and keep the first seconds off the
  fall quick. If it still looks wrong, the fix is ground, not speed: raise
  the bench's north side into a snowfield so the trough really falls
  (that changes what the climb looks down on, so decide it in 19.2).
- **A run that feels short** (Phase 19): 19.2 kept two seconds of sight
  round the bench (no bend under 21 m with anything beyond it), but the run
  is 23.6 s, not 26. If that feels short in play, the choices are a slower
  slide (9 m/s: the ice gully shares `ASHORE.avalanche`, so give Frostspire
  its own speed), the round wider on the north side, or a second half-turn
  along the shore. Take them in that order.
- **Round and round:** a run that circles one mountain turns the same way
  for twenty seconds. The fork, the S-bend below the pool and what stands
  on each side (the Tooth, the open sea, the ice cave) have to make the
  four sides feel different.
- **The quick way down is no longer quick or safe:** today the slide is a
  gift after the hardest climb in the game. With the avalanche, somebody
  who can't finish it is sent back to the summit. The lantern's "Climb
  down to the beach" is the answer; if playtests find people stuck in a
  loop of being buried, offer it on the fade after the second time.
- **Ice that steers like ice:** it is tempting to make steering slip. The
  first build keeps the run's steering exactly, so the test runner's proof
  holds; any slip is a dial in `ASHORE.avalanche` tried in 19.5 on a
  phone, and dropped if thumbs lose.
- **A fight in a game without one** (Phase 20): until now nothing ashore
  counts hits. Three mittens is a new rule, and it must read as a game of
  tag, not a fight to the death. Keep every hit a cartoon (a splat, stars,
  a laugh), never a red flash; and if playtests find knock-outs sour, give
  a mitten back for each knot untied before adding a fourth.
- **Snowballs nobody saw coming** (Phase 20): a lob from behind the camera
  feels unfair however fair the numbers. The arena camera has to keep his
  wind-up in shot at every size; if it can't on a phone held upright, add a
  marker at the screen's edge before slowing him down.
- **Kneeling while he throws** (Phase 20): a 1.8 s untie (20.1 lengthened
  it from 1.2, which fitted between two throws) against a 1.5 s gap is tight
  by design. If the last two knots turn into luck in play, widen the gap
  before shortening the untie back.
- **A sea that looks empty** (the foam): with the lace gone from open
  water, a fair day's sea leans on the teal wave faces, the gust bands and
  a few caps. If it reads as flat from the deck, add caps before adding
  lace back.
- **Whitecaps that blink:** a cap that appears all at once on a still
  crest reads as a light switching on. Keep the burst quick but not
  instant, and let the lace it leaves do most of the work.
- **Honours that turn play into a list** (Phase 21): a page of things to
  tick off can make a sail feel like a chore. That is why the banner is
  small, nothing is locked behind one and the long ones (every chest,
  5,000 km) carry no reward. If playtests find people sailing for the page,
  cut the long ones before adding more.
- **Honours nobody can finish** (Phase 21): *Every last chest* and *The
  whole sea* are only as fair as the hardest island. The check proves each
  can be earned on paper, not that it is fun; if one island keeps people
  from a stamp, the fix is that island.
- **Rules that drift from the save** (Phase 21): an honour reads a field
  another system owns, and that system can change what the field means
  without knowing. The check's finished save and each honour's `proof` are
  the guard: a rule that stops being earnable fails there.
- **Names:** the honours' names are a first draft.
- **A town that is a longer menu** (Phase 22): if the only thing to do on
  foot is walk to the pane the menu opens at once, nobody walks twice.
  The people are what make it worth it, so 22.4 is the PR to judge the
  phase by. If Port Haven with its people isn't somewhere you want to be,
  don't build the other eight.
- **Towns drawn for a boat, seen from a doorstep** (Phase 22): the kits
  were made to read at 200 m. The near kit has to carry the close view
  without the buildings being modelled again. If it can't, the fix is
  texture on the walls (as the ridge walk's ground), not more triangles.
- **Narrow lanes and a follow camera** (Phase 22): the camera pulled in
  close all the way up a stair is tiring. Widen the main street in the
  level (not in the sea's view) before fighting the camera.
- **A walk that is only slow** (Phase 23): floating is pleasant for a
  minute and a chore for ten. The tank (23.2) is there to find out before
  anything is drawn. If it drags, raise the speeds and shorten the sites
  before adding swimming.
- **Air as a nag** (Phase 23): a dial running down can turn looking
  about into hurrying. If it does, lengthen the air and put bells closer
  before taking the dial away; without it the tiers mean nothing.
- **Sixteen sites of four kinds** (Phase 23): the same worry as twelve
  plans for 95 islands. The creatures and the two places built by hand
  have to carry the variety.
- **More of the same sea** (Phase 24): thirty more islands from the same
  plans could feel like the first sea again. The blank chart, the naming
  and the russet isles are what make it new; if a playtest says it isn't
  enough, a far landmark built by hand comes before more islands.
- **Names typed by players** (Phase 24): a name is the first thing a
  player types that the game then shows back. It stays on their own
  machine, but it has to be escaped everywhere it is drawn, and kept
  short enough for the chart.
- **Adding to a finished story** (Phase 24): the journals end where they
  should. The cairn's page and the house are new canon, so their words
  are approved before any code, and either can be cut without the far sea
  losing its point.
- **Provisions as a tax** (Phase 24): a cost that only says no is a
  chore. 960 gold a voyage is meant to be noticed, not to stop anyone.
  If people stop crossing, halve it before anything else.
- **Working names** (Phases 22 to 24): Sable's harbour, the russet isles,
  the diving gear's tiers and the towns' keepsakes.
Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
