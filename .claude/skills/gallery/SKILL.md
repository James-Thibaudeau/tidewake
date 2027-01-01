---
name: gallery
description: Look at Tidewake's art in gallery.html, the look-dev page that shows one subject (outfits, ships and paints, props, islands, towns, landmarks, the ridge walk, sea life, the kraken, Sable on foot, fireworks, the sea) from fixed cameras under fixed light, and takes contact sheets. Use whenever a change affects how something looks, for before/after screenshots, visual polish passes, or when adding a gallery subject or sheet.
---

# Look at the art

For how something looks, use the gallery, not the game: `gallery.html` on the
same dev server (`preview_start` the `tidewake` entry) shows one subject at a
time from fixed cameras under fixed light, and it never touches the save.

```js
gallery.help()                             // everything below, and the other parameters
gallery.list()                             // subjects, views, lights, sheets, this subject's parameters
gallery.show({ show: 'outfit', top: 'coat', extra: 'satchel', view: 'back' })
gallery.set({ light: 'sunset' })           // change some parameters, keep the rest
gallery.show({ show: 'ship', tier: 4, view: 'sail' })   // the game's own lens and distance
gallery.set({ weather: 'storm', sea: '0' })             // any weather; the sea without its large features
gallery.set({ view: 'sun', day: 0.735 })                // into the sun at any hour (0.5 = noon); the `sun` sheet has dawn to sunset
gallery.set({ view: 'against', day: 0.735 })            // the same with the subject before the sun: light shafts, on Ultra (`quality=ultra`; sheet `shafts`)
gallery.set({ zone: 'shallows' })                       // the clear home waters (default 'coastal': plain sea; 'bank': their edge)
gallery.set({ zone: 'rough', rogue: 2 })                // rough water, with a rogue wave 2 s from the ship
gallery.show({ show: 'ship', view: 'over', weather: 'breezy' })   // the sea from over the masthead: whitecaps and lace
gallery.show({ show: 'island', form: 'round', at: 'surf', view: 'spot', weather: 'storm' })   // the foam off a beach: surf | shallows | shelf, each also `-above`
await gallery.sheet('tops-back')           // contact sheet: every top with every bag, from behind
gallery.frame()                            // draw before a screenshot when the tab is hidden
```

The same parameters work in the URL: `gallery.html?show=ship&tier=4&light=night`.

Three work only in the URL, as the page loads: `quality=medium|ultra` for those settings
(High otherwise, `low` too: `fx=0` is the nearest to Low), `draw=0.5-1` for the share of the
canvas the scene is drawn at, and `tone=neutral|agx` for another tone curve.
Pictures settle before they are shown (16 frames, for TAA); with `play=1` they run as in the game.

## Subjects

- The ship wears the paint yard's choices: `hullPaint`, `trim`, `deck`, `cloth`,
  `emblem`, `flag`, `pennant`, `figurehead`, `masthead` (ids from `paints.js`); `view=stem` is
  close on the figurehead, `view=masthead` the flags.
  `hull=his` is grandfather's ship (with any `tier` for the sails); `view=stern` and
  `view=waist` are close on her gallery and her rails.
- `outfit`, `ship`, `prop`, `rowboat`, `tree`, `arch`, `volcano`, `spire`, `wreck`, `grove`,
  `archway`, `cinderhorn`, `frostspire`, `level`, `sealife`, `kraken`, `pacer`, `avalanche`, `yeti`, `dive`.
- `piece`: a set piece on its own (Phase 18.4): `show=piece&kind=windmill|lighthouse|stones|bones|bell|spring|organ|clam|watchtower|balloon|hut|fort|face|rowboat|shrine|cave|figurehead|cottage|turtles|hull`,
  or `kind=all` for every one in a row; `explorer=1` stands the explorer beside it. At sea:
  `show=island&piece=<kind>&at=piece` (the island the world gives it; `pick=1` the next). Ashore:
  `show=level&piece=<kind>&at=piece&view=spot`. Sheets `pieces`, `pieces-round`, `pieces-new` (the last six), `pieces-ashore`, `pieces-sea`.
- `surface`: what things are made of (Phase 25.5): `show=surface&view=spot`, `kind=<one of them>` or all, each on a ball and a block.
  Sheets `surfaces`, `surfaces-ship`, `surfaces-beach` (Thorn Cove: `show=level&name=Thorn Cove&at=beach|sand&view=spot`), `surfaces-islands` (an island of every biome, on foot, at sea and in a storm).
- `cairn`: his last cairn (Phase 24.5): alone, `show=cairn&view=spot`, with `lift=0..1` (the top stone) and `explorer=1`;
  on the far island that has it, `at=stand|page|beach` ashore and `at=sea|sail|island` at sea (`from=<degrees>` turns the landing).
  Sheets `cairn`, `cairn-places`.
- `island`: one real island at sea, by name:
  `show=island&name=Moon Island&at=chart|deck|crow|back|bowl|mouth|horn|flowers`,
  or `form=twin` for the biggest island of a form;
  `name=Spindle Highlands&at=dome&reported=1` for the ridge walk's dome.
- `town`: a port's town on its real island:
  `show=town&port=Port Haven&at=quay|street|square|feature|light|cottage|slipway|beach|pans|stilts&view=spot`,
  or `view=deck|crow|chart` for the town from the sea and from above; `low=1`,
  `lod=mid|far`, `ship=<tier>` for a ship at the pier.
- `street`: a town on foot with its near kit (22.3, 22.5), an explorer at each place:
  `show=street&port=Port Haven&at=pier|quay|shipwright|paint|chandler|board|tailor|grandma|main|square|lane|bench|paving|foot|top|pond&view=spot`,
  (`foot` and `top` of the way up; `pond` is Frostharbor's)
  `low=1`, `who=0` for no explorer. The note gives the town on foot by count against `NEAR_BUDGET`.
  `at=bench` is the game's own view from the bench at the top (`tall=1` as an upright phone frames it), `at=seat` you sitting on it;
  `ship=<tier>` is yours at the pier, `took=1` with the keepsake's parcel gone. Sheets `town-benches`, `town-benches-tall`, `town-seats`,
  and what waits there: `town-keepsakes`, `mast-lanterns`.
  Its people are out (22.4; `folk=0` for none), and the count has them in it:
  `meet=<id>` looks one in the face (`shipwright|paint|chandler|board|tailor|grandma|sable`, whoever of his crew and the castaways lives there (`chips|goat|fisher` at Driftwood Landing), or a townsperson's id in
  `PEOPLE`, `town-people.js`), `turn=<degrees>` goes round them, `light=night` gives them lanterns.
  Sheets `town-street` (one port by day and night), `town-streets`, `town-streets-north` (the three
  northern towns, by day and at dusk), `town-streets-south` (the southern three, at night too), `town-street-low`,
  `town-folk`, `town-folk-south`, `town-folk-night`, `town-folk-round`. `town-street`, `town-street-low`, `town-folk`,
  `town-folk-night` and `town-folk-round` take the port the page shows:
  `gallery.show({ show: 'street', port: 'Coralgate' })` first.
- `kit`: every template of a port's kit side by side, beside a tier 1 ship and a
  `ship=<tier>`.
  `port=Rowanmouth|Warmwell|Lionhead` is the eastern kit in its three palettes; `low=1`.
- `near`: a style's near kit side by side on a plain floor: `show=near&port=<port>&set=signs|goods|street&view=spot`, `low=1`.
  Sheet `east-near`. On foot, `show=street&port=Rowanmouth|Warmwell|Lionhead` walks the eastern towns: sheets `east-streets`, `east-doors`, `east-streets-low`.
  Warmwell also has `at=springs|spur` (the pools, and you in one), Lionhead `at=door|storey0-4|gallery` (the pagoda's way in, and each floor as the game's camera sees it, cut open; `tall=1`): sheet `village-ways`.
- Rowanmouth, the far sea's harbour (24.6b), is a `town` as any port: `show=town&port=Rowanmouth&view=spot&at=town|feature|mouth|piers|quay|hill|house|garden`
  (`feature` is the great gate), `house=0-3` the shares of the house on the hill that are paid, `low=1`, `lod=mid|far`.
  Sheets `harbour`, `harbour-far`, `harbour-house`, `harbour-house-low`.
- The fishing villages, Warmwell and Lionhead (24.7), are `town`s too: `at=feature` is the hot springs or the pagoda, `at=pool` a pool on Warmwell's beach.
  Any eastern town also takes `at=hall|inn|houses|homes|store|shore|wall|skiff|lantern|screen|eaves|ridge&view=spot`.
  Sheets `villages`, `village-features`, `village-far`, and all three towns: `east-kits`, `east-places`, `east-close`.
- `eruption`: Saltmarsh Harbor and Saffron Reach as the game builds them:
  `at=mountain|summit|town|dock|reach|jetty|channel`. With `after=1`, New Saltmarsh
  at `grown=0-3` (its four looks, by refugees' quests done):
  `at=newtown|camp|tower|houses|gardens|crane&view=spot` (sheets `new-saltmarsh`,
  `new-saltmarsh-places`, `new-saltmarsh-night`).
  On foot, with its near kit (26.2), it is a `street`: `show=street&port=New Saltmarsh&grown=0-3&view=spot` with
  `at=pier|shipwright|chandler|tailor|paint|board|beach|fire|washing|west|row|frame|house|beds|tower|foot|stair|top|bench|seat`; `low=1`, `who=0`, `tall=1`, `ship=<tier>`,
  `took=1` and `meet=<id>` (camp-people.js) as for a town; the sheets `town-folk` and `town-folk-night` are its people with the port and `grown` on the page. Sheet `new-saltmarsh-street` (keeps `light=night` or `low=1` from the page:
  `gallery.show({ show: 'street', port: 'New Saltmarsh', light: 'night' })` first).
- `ridge`: the ridge walk:
  `show=ridge&at=overview|beach|zigzag|corner|areeiro|dome|lookback|incloud|sign|ridge|nest|crest|stairway|foot|rija|hairpin|tunnel|mouth|boulder|torres|saddle|abrigo|ruivo|back&view=spot`;
  `at=data`, or `data=1` with a place, shows the baked data it stands on instead.
- `tumbledown`: Tumbledown Key's level:
  `show=tumbledown&at=overview|sea|beach|gate|boulder|court|ladder|terrace|gorge|vines|fig|fall|chest|upper|shrine|last|idol|door|gully|bend|run&view=spot`;
  `fallen=1` has the gate's stone down. At sea: `show=island&name=Tumbledown Key&at=ruin|gate&tumbled=1`
  (sheets `tumbledown-places`, `tumbledown-sea`).
- `oldsaltmarsh`: Old Saltmarsh's level (what is left of the town):
  `show=oldsaltmarsh&at=overview|sea|back|strand|dock|quay|roofs|chest|street|stair|square|stones|office|climb|falls|shore|yard|tools|vent|bell|top&view=spot`
  (sheets `oldsaltmarsh-places`, `oldsaltmarsh-night`). The island at sea is `eruption` with `after=1`.
- `fireworks`: one shell held at its best moment over a ship:
  `show=fireworks&kind=willow&view=spot&light=night`; `age=loop` plays it.
- `aurora`: the northern lights over the cold sea at night:
  `show=aurora&at=north|wide|side|south`, `k=0.5` for how bright, `low=1` for
  the Low sky, `ship=<tier>`.
- `kraken`: the kraken round the held Redwing, run by the game's own `Kraken` up to
  one moment and held: `show=kraken&moment=warn|risen|slam|lie|sink|group`;
  `at=coil|eyes|arm&view=spot` is close on the coil, the eyes or the one tentacle.
- `avalanche`: the avalanche in the ice gully (Phase 19), played by the game's own rules
  and test runner up to one moment and held:
  `show=avalanche&at=far|near|close|behind|fall|settle|drift|column|arch|icicles|serac|fork|crevasse|stream|horns|luge|seated|flat|pop|tumble|mitten&view=spot`;
  `after=1` with something in the way shows it once the snow has gone over (the horns:
  its heap). `level=frostspire` plays Frostspire's own run instead, with `at=cornice|break` (the cornice on
  the rim, and letting go); the explorer takes the outfit subject's dress (`top=parka&hat=furHood`).
  Sheets `avalanche`, `avalanche-lights`, `avalanche-frostspire`, `parka-slide` (the parka in every pose,
  hood on and off).
- `dive`: a dive (Phase 23.3), your ship moored overhead: `show=dive&kind=tank|reef|kelp|wreck|ice|court|deep&view=spot`
  with `at=line|up|hull|wide|bell|inbell|bell2|column|stalk|chain|current|crack|chest|edge|heads|shelf|wreck|deck|stern|berg|floes|weed`
  or a pose `at=diver|helmet|back|walk|float|fall|duck|haul`, or what lives there (23.5), each held at one moment:
  `at=shoal|ray|ray-fly|octopus|octopus-red|octopus-jet|seahorses|clam|clam-shut|turtleAsleep|seal|eye|jelly|jelly-bump|moray|moray-rear|moray-snap|whale|dolphins|turtles`; `tier=1-3` the gear, `band=easy|medium|hard`, `ship=<tier>`,
  `low=1`, `who=0`. `inbell` (and `bell2`, in the last bell) is the game's own camera with you in it: `turn=<degrees>` the way you came in, `tall=1` an upright phone (sheet `dive-bells`). The two made by hand (23.7) have places of their own: `kind=court&at=avenue|gate|court|fish|chapel|hall|capitals|throne|plan`,
  `kind=deep&at=rocks|lip|down|cliff|turn|eye|gone`. The note gives triangles and draws. Sheets `dive-court`, `dive-lip`, `dive-hand-low`, `dive`, `dive-tank`, `dive-diver`, `dive-life`, `dive-lights`, `dive-low`.
- `site`: a dive site from the deck (23.6): `show=site&kind=reef|kelp|wreck|ice|court|deep&at=helm|off|above|buoy|over&view=spot`, `seen=0` before it is
  charted (no buoy), `ship=0`. Sheets `dive-sites`, `dive-sites-lights`.
- `yeti`: the Yeti's plateau (Phase 20), the snow played by the game's own fight up to one moment and held:
  `show=yeti&at=sit|scoop|throw|roll|roar|stand|wave|lope|freed|ropes|knot|whip|slack|ball|fan|splash|splat|forming|roller|burst|screen|kneel|hit|dazed|bonk|overview&view=spot`.
  Sheets `yeti`, `yeti-lights`.
- `pacer`: Sable on foot in a land race, run by the game's own `LandRace` on a
  generated island (`biome`, `seed`, `dist` as `level`):
  `show=pacer&moment=wait|ready|run|crouch|hop|search|top&side=front|quarter|side|back|wide&view=spot`;
  `phase=<0-1>` holds the stride.
- A big subject takes `at=<place>` with `view=spot` for a close look at one place
  (`show=archway&at=keystone&view=spot`). A generated island's `level` takes
  `at=moat|cliff|mesa|chest|top|crab|gull|arch|feature|boulder|ladder|notch|notchout|vine|vinetop|cave|caveout|cavein|cavemid|cavelast|caveend|swimfoot|swimup|swimleap|swimsurge|swimsink|swimtop` (`feature`: what a plan for round islands is: its falls, battlements, terraces, ravine or hole; `vine`: its first vines and their frame side-on, `vinetop` close on where the first one hangs; sheet `plans-vines`; `notch`: a Spine's first notch crossed by ladder, `notchout` its ladder out; sheet `notches`; `boulder`: its first boulder side-on, `sunk=1` with every bridge's boulder down in its gap; sheet `hilltops`; `cave` and `caveout`: a cave's mouths from outside, `cavein` to `caveend` walking through it by the game's own camera (view `spot`, `n=1` the second cave), sheet `caves`; `swimfoot` to `swimtop`: up a Falls' first waterfall the same way, sheet `swims`; `name=<a real ordinary island>` shows its own level, landed on facing home or `from=<degrees>` round from there; `far=<number>` one of the far sea's, landed on from the way in), with `critter=alert|snap|sulk|hang|dive`
  to hold its first crab or gull at one moment, and a cold one `at=pond|gust`
  with `gust=calm|warn|blow`.

- `outfit` with `phase=<0-1>` holds still; `flutter=<s>` is then the moment of a scarf's flutter and `wind=<0-2>` how hard it blows (sheet `tails`).
- `outfit` has close views of its own: `brow`, `face`, `profile`, `nape`, `crown` on the head,
  `chest`, `shoulder`, `behind` on the clothes, `throat` and `pendant` (from the side) on what is worn round the neck.

## Contact sheets

**After changing how something looks, take the contact sheet that covers it**
and read every cell, not only the one you were fixing: `tops-back`, `scarves`,
`running`, `hats`, `hats-back`, `hats-round`, `hair`, `heads`, `faces`, `collars`, `pendants`, `cloaks`, `tails`, `straps`, `hems`, `ships`, `anchors`, `paints`, `paint-parts`, `cloths`,
`emblems`, `flags`, `figureheads`, `his-ship`, `his-ship-lights`,
`his-ship-tiers`, `his-ship-paints`, `his-ship-marks`, `fireworks`, `fireworks-low`,
`fireworks-ages`, `aurora`, `aurora-swell`, `sealife`, `pieces`, `pieces-round`, `pieces-new`, `pieces-ashore`, `pieces-sea`, `cairn`, `cairn-places`, `kraken`, `pacer`, `sea`, `sea-shadows`, `sea-mirror` (what the sea reflects: a ship, cliffs, a port and still water, in four lights), `foam`, `shallows`, `rough`, `rogue`, `forms`,
`forms-small`, `forms-water`, `moon-island`, `towns`, `town-places`, `town-far`,
`town-kits`, `towns-low`, `villages`, `village-features`, `village-ways`, `village-far`, `east-kits`, `east-places`, `east-close`, `east-streets`, `east-doors`, `east-near`, `east-streets-low`, `town-street`, `town-streets`, `town-streets-north`, `town-streets-south`, `town-street-low`, `town-benches`, `town-benches-tall`, `town-seats`, `town-keepsakes`, `prizes`, `prize-crown`, `prize-mask`, `prize-garland`, `prize-garland-poses` (a festival's, 28.4), `mast-lanterns`, `town-folk`, `town-folk-south`, `town-folk-night`, `town-folk-round`, `islands`, `island-places`, `cold-places`, `ponds`, `ponds-lights`, `critters`,
`dust`, `volcano`, `saltmarsh`, `oldsaltmarsh-places`, `oldsaltmarsh-night`, `cinderhorn-places`, `cinderhorn-night`, `spire`,
`frostspire-places`, `frostspire-night`, `ridge-look`, `ridge-places`,
`ridge-dawn`, `ridge-night`, `ridge-data`, `ridge-reward`, `avalanche`, `avalanche-lights`, `avalanche-frostspire`, `parka-slide`, `yeti`, `yeti-lights`, `dive`, `dive-tank`, `dive-diver`, `dive-life`, `dive-lights`, `dive-low`… (`gallery.list()` has
them all), or `views` / `lights` / `distance` for the subject showing. A sheet
takes the parameters already showing, so `gallery.set({ bottom: 'skirt' })` first
narrows it.

- The same URL always draws the same picture, so a screenshot before and one
  after show only your change. Take the "before" first.
- To compare a whole sheet before and after, open the page on a different subject
  first (`gallery.html?show=prop&play=0`), or `gallery.show({ show: 'prop' })` and
  then the sheet in the same call: a sheet of the subject already showing starts
  from however long the page has been animating.
- `state()` and `sheet()` return `warnings` for anything not understood (an
  unknown style, a misspelt parameter). Check it is empty.
- Sheets are big. `resize_window` to about 1700×1300 fits a 5×4 sheet in one
  readable screenshot (reset with preset `desktop` after), or restyle `#sheet`
  (fixed position, natural width, negative left/top) to bring three cells into
  view. `window.innerWidth` reads 0 on the first call in a hidden tab: call it twice.

## Keep the context small

Every screenshot stays in the conversation for every later turn; on a long
polish pass they add up to a large share of the session's cost. So:

- Check `gallery.state()` (and its `warnings`) before taking a picture.
- Use `scale: 0.5` for a whole sheet and `zoom` on the cells that matter.
- For a sheet that only needs a verdict ("any clipping on any cell?"), hand it
  to a subagent that reports back in words, so the images stay in its context,
  not yours.

## Adding to the gallery

New art that the gallery can't show yet gets a subject in
`src/gallery/subjects.js`; a new combination worth checking gets a sheet in
`src/gallery/sheets.js`.
