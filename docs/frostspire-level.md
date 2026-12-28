# Frostspire: level design

The fifth and last landmark level, and the only one on a cold island. It
moves Journal VII off the beach camp and up to the summit, gives the fur hood
a place to be found, and rebuilds the spire at sea to the Elder Tree's
standard. It follows the template set by
[elder-grove-level.md](elder-grove-level.md),
[archway-isle-level.md](archway-isle-level.md),
[sunken-temple-level.md](sunken-temple-level.md) and
[mount-cinderhorn-level.md](mount-cinderhorn-level.md).

Status: **built** (4.11, #77, 2026-11-29; see [STATUS.md](STATUS.md)). The plan
carried one line for this level ("Frostspire: a vertical climb"), so the
design below was written with the build, by the session that built it. The
choices a person may want to change are under *Decisions*.

---

## What we're building on

- **The island** (`src/world.js`): Frostspire, cold, at (-900, -6000), the
  far north of the chart. Radius 300, a 300 m peak (`exp` 2.4, so a tall
  thin cone), with fourteen stacks of ice standing off its shore. It sits in
  the calm pocket of the Frostspire Reach (`seazones`): **no shaped coast**,
  and nothing about the coast or the landing changes.
- **The sea view today:** the island's own cone, white above the snow line,
  and the ice offshore. Nothing else.
- **The story** (Journal VII, "The Top of the Map"): Journal VI's clue sends
  you to *"an icy spire at the far north, the very top of the chart"*. In
  VII there is *"ice on the rigging, ice in my beard, ice in the ink"*, and
  *"nothing north of here except more north"*. He has done everything he
  meant to, can't picture his own kitchen table any more, and turns the ship
  round: *"I will leave this last journal here for the ice to keep, and then
  I am done. I am going home."* Finding VII opens chapter 8, the chest under
  his bunk.
- **Cold pieces from 4.10:** ice that slides (anything tagged `ice`), gusts
  of wind with their pennants (`hazards.js`, `cold-life.js`), snowy ledges
  hung with icicles, shelves of ice, the cairn and its pennant
  (`cold-art.js`), falling snow, and the sounds (steps on snow and ice, the
  gust, ice creaking as ambience).
- **The gate:** the ice spikes (refit tier 4), offered once you own Hull 3.
  Their fitting waits in a volcanic vault.
- **From the other four:** a pure layout file checked in Node, lantern
  checkpoints, `fallBack` (a long fall puts you back at the last lantern), a
  "Climb down" prompt at chosen lanterns, `hubs` (the camera circles a
  tower), `spots.looks`.
- **The controller:** jump apex about 1.5 m, walking gap 1.9 m, safe drop
  6 m; onto or off ice a required gap is at most 1.1 m, on ice at least
  1.5 m wide; one gust blows across at most two hops (`ASHORE.design`).

## The idea

The grove is a climb **up a tree**. Archway Isle is a walk **along**. The
temple is a way **in**. Cinderhorn is a way **down**. Frostspire is **straight
up**: one tower of rock and ice, climbed round and round the outside, with
nothing beside you but air and the whole chart spread out below. Every other
level ends somewhere sheltered. This one ends on a flat top three strides
across, at the top of the map, with one thing on it.

It is also the level where the two cold mechanics matter. On a generated
island a slip on ice or a hop into a gust costs a step or two. Here the same
slip is a long way down, so the level is laid out to be fair about it: ice
only where the ledge is broad and the gap short, a rest and a pennant before
every gust, a lantern every eight metres or so of height.

## Where it stands

**At sea**, the hand-built part is the spire itself, standing on the island's
own cone: a great needle of ice and dark rock, **the Tooth** (a lesser shard
beside it), and a glacier that runs from the spire's foot down the flank
facing Port Haven to an ice cliff at the sea. `I.landmarkAt` stays at the
island's centre, so the chart's picture stays where it is.

**Ashore**, the level is fixed, like the last three: the rowboat always comes
in on the shingle at the glacier's snout. The level keeps the sea model's
shape at a scale that plays well: the beach, the glacier, the spire, the
Tooth.

## Scale

- The level is about **120 m** across. The snow apron round the spire is
  about 40 m across and **6 m** up.
- **Water line** at 0 (`waterY`): the sea.
- **The spire:** 9 m through at its foot, tapering to a flat top 5.6 m
  across at **38 m**. It is solid: you climb the outside.
- **The balcony**, a broad shelf at about 17 m, and **the shoulder**, a
  smaller one at about 29 m: the two places to stand and look.
- **The Tooth:** a lesser pinnacle 17 m west of the spire, its top at about
  **25 m**, joined to the balcony by a bridge of ice.

## The route

```
 the summit (38 m) ── Journal VII in the ice, his cairn and flag, lantern
     │  the needle: the last turn, narrow, one gust
 the shoulder (29 m) ── lantern, the view
     │  the upper turn: ice pillars, shelves of ice, two hops in a gust
 the balcony (17 m) ── lantern, his high camp ──── the ice bridge ──── the Tooth (25 m):
     │  the lower turn: steps cut in the snow,        (optional, hardest)   the chest
     │  frost ledges, the first ice, the first gust
 the spire's foot (6 m) ── lantern
     │  up the glacier: a walk, and across the frozen pool
 the beach + rowboat ── spawn, grandfather's camp; the ice cave (vault)
```

1. **The beach (spawn).** Grey shingle and snow. The rowboat, and
   grandfather's camp: a small tent half drifted over, his sledge, a pair of
   snowshoes stuck upright in the snow. The **note** is tied to the sledge:
   *"One more climb. Then home."* His trail markers here are **fixed
   ropes**: old rope pegged to the rock with iron spikes, running up beside
   the way (pegs in the grove, cairns on the arch, red sailcloth at the
   temple, chalk on Cinderhorn).
2. **The glacier.** A broad ramp of snow up from the beach. Half way up lies
   a **frozen pool** of meltwater, right across the way: you walk onto it and
   slide. Nothing to fall off, so this is where you learn what ice does.
   **The ice cave**, the vault, opens off the pool's far bank (see *Vault*).
   Lantern at the spire's foot.
3. **The lower turn** (6 m to 17 m). Once round the spire: steps he cut in
   the snow (walked), frost ledges (hopped), the first three **shelves of
   ice** (broad, close together, low over the apron, so a slide off the end
   is a short drop into snow), and after a rest with a pennant on it the
   first **gust**, across one hop.
4. **The balcony (checkpoint).** A broad shelf of rock. His high camp: a
   windbreak of snow blocks, his ice axe driven in beside it, a tin mug.
   Lantern. The bridge to the Tooth leaves from its west end.
5. **The upper turn** (17 m to 29 m). Steeper and more exposed: the tops of
   **ice pillars** (frozen waterfalls standing against the wall), more
   shelves of ice, and from a rest with a lantern a gust across **two**
   hops. A miss from here is a long fall: back to your last lantern.
6. **The shoulder (checkpoint).** The last place wide enough to turn round
   on. Lantern, and a spot at its lip that shows a line about the view.
7. **The needle** (29 m to 38 m). The last turn, on the narrowest part of
   the spire: short ledges, a last rest and a last gust, and three steps cut
   into the top.
8. **The summit.** A flat top 5.6 m across. His cairn, with a red pennant
   that has been flying for years; and beside it, set in a block of clear
   ice, **Journal VII**: *"for the ice to keep"*. You chip it out. Reading
   it here, with nothing above you and nothing north of you, is the payoff.
   Lantern here; it offers **"Climb down to the beach"**, as the shoulder's
   and the balcony's do. Off the south side, **the ice slide** (below).
9. **The Tooth (optional).** From the balcony, out along a **bridge of
   ice**: 12 m long, 2 m wide, nothing either side. No gust blows on it
   (never over ice), but it slides. Then up the Tooth's own pillars, with
   the widest jumps in the level and a gust across two of them. On top: the
   **cosmetic chest** and a gold cache. Lanterns at its foot and its top.

## The ice slide and the avalanche (Phase 19)

The quick way down is a **frozen fall** off the summit's south side, and
from its foot a **run**: down a trough of ice round the mountain to the
beach, with the summit's snow coming down behind you. The design is
*Phase 19* in [shipped-plans.md](shipped-plans.md); this is what the level
has.

- **The tongue and the cornice.** A tongue of packed snow reaches out from
  the summit between two horns of ice, and snow lies along the rim on each
  side of it. The tongue offers *"Slide down"*; take it, or step off its
  end, and the cornice breaks away behind you: it tips out over the edge
  and drops down the fall, leaving a fresh blue break on the rim.
- **The plunge.** Over the lip and down 30 m of ice as steep as 71°, on
  rails (`ashore/slide.js`: the colliders are flat-topped boxes and
  cylinders, so nothing can be stood on at 70°). The run's own rules take
  you to the fall's foot (`run.plunge`), with the snow coming over the lip
  after you.
- **The run.** From the fall's foot you slide once round the mountain,
  steering, jumping and ducking: drifts, arches, seracs, crevasses, coins,
  243 m in about 24 s at 10 m/s, and out between **the horns**, two horns
  of ice at the trough's end above the beach. The rules are the boulder
  run's (`ashore/run.js`), with Frostspire's numbers
  (`ashore/frostspire-run.js`). One mistake is a tumble; two, or doing
  nothing, and you're buried: a red mitten waving out of the snow, a white
  fade, and you dig your way out back on the summit.
- **Out between the horns:** white with powder, which you shake off; the
  snow lies heaped against the horns for the rest of the visit, and the
  beach becomes where a fall returns you to. The first time, the **fur
  parka**. Every coin in one run puts a star by Frostspire on the chart.
  Climb back to the summit lantern and it's ready again.
- **The fall can't be stood on, anywhere.** Touching it lower down sets you
  off from where you touched it, as a plain ride to its foot, never a run;
  so it never has to be a wall you could walk through. Under its low end
  is a heap of fallen ice; its toe, knee high and less, is low blocks you
  can step over, so crossing the pool beside it is safe.
- **Snowed in until the summit.** You land facing the horns, so until you
  have stood on the summit there is nothing of the run to see: the trough is
  full of snow from bank to bank, a plain walk across, with its coins, its ice
  and the horns under it, and the count of coins left on the island leaves the
  run's out. Step up onto the summit and the snow clears below you in a second
  and a half; come down again past the shoulder without sliding and it closes.
  Once a run is over the trough fills behind the horns, which stay, with the
  heap against them. (Before, you could walk up it from the beach among coins
  that couldn't be picked up.) The rule is `runSnow` in `run.js`, the ground
  `troughSnow` in `frostspire-run.js`.
- **The trough on foot.** Nobody is in it on foot now, but it is still laid
  so that they could be: what stands in it is solid while it shows. The way up
  crosses it once, on the pool, where nothing is cut, and never comes within 5.6 m
  of anything of the run; the crevasses shelve up to the floor at each
  side and can be walked out of.
- **Why one fall and not a spiral.** A chute hugging the wall sits exactly
  where a missed jump lands: every miss would be a ride to the bottom
  instead of a trip back to a lantern. A chute standing off the wall all
  the way round sits between the camera and the climb. One fall on one
  bearing does neither: it leaves 0.36 rad east of south, where the last
  turn's ledges are furthest below the summit, and stands 1.9 m or more
  clear of the climb. The trough runs round the mountain lower down, on a
  bench of its own.
- **The camera** follows from behind over the lip, swings out to one side
  and a little ahead for the plunge (behind would be inside the ice), and
  eases round behind you for the run at the fall's foot, with no cut.
- **Seen from the climb** the fall stands in front of two stretches of
  ledge, so it is drawn see-through, and thins to a ghost while it is
  between the eye and you.
- The summit's lantern still offers "Climb down to the beach".
- **The score** is the `avalanche` cue from the tongue to the horns.

## Pickups and rewards

- **Journal VII** at the summit (story, never lost).
- **Cosmetic chest:** the **fur hood**, on the Tooth. It already exists
  (`hat:furHood`, "Found in the frozen north") but nothing gave it out; now
  this chest does, and its hint reads "On the Tooth, beside Frostspire".
- **The fur parka** (`top:parka`), the first time you come out between the
  horns ahead of the avalanche, with fur to match the hood's; its hint reads
  "Out between the horns, below Frostspire".
- **Coins** along the route and down the avalanche's run, and **gold caches**:
  the summit holds the biggest, the balcony and the Tooth smaller ones, and
  the ice cave one on a normal visit (at the back of it, under the roof).
- **Lanterns:** the spire's foot, low on the lower turn (before the first
  ice), the balcony, half way up the upper turn, the shoulder, the summit;
  the Tooth's foot and top.
- **Spots:** the note at the camp, the view from the shoulder, the cairn at
  the summit.
- **At night** nothing here makes its own light: it is the lanterns, yours
  and his, and the snow under the moon. (At sea the spire has the aurora.)

There are **no new movement mechanics**: ice and gusts are 4.10's. What is
new is having them high up.

## Story gate

Going ashore on a cold island needs the **ice spikes** (refit tier 4), so
reading Journal VII needs them too. That matches the chapter's soft gate
(Hull 3, which the Reach asks for anyway). As with the other four, there's
**no sea-search fallback**:

- **The chapter VII step** reads *"Go ashore at Frostspire. He went up for
  one last look."* The search circle on the chart stays the same.
- **Without the anchor:** *"Grandpa's last journal is ashore at Frostspire.
  You'll need an anchor to land there, and a refit that bites into ice."*
- **Without the spikes:** *"Grandpa's last journal is ashore at Frostspire.
  Your anchor would skid on the ice there. Ask the shipwright about a
  refit."*
- **Old saves** that already found VII at the camp keep it.

## Vault

**The ice cave:** a hollow in the glacier's side, off the frozen pool, with
a roof of blue ice and icicles down its mouth. It needs no climbing. Retrieve
quests' items wait here; on a normal visit it holds a gold cache. No refit
looks for a cold vault (the spikes are the last), but Phase 10's "logbook's
last page, from Frostspire" can wait here later; nothing for it is built.

## Difficulty

By distance Frostspire counts as **hard** (6 km out). It is the last
landmark, so it is the hardest of the five on the required route, but not by
much: what makes it feel hard is the height.

- Required gaps up to **1.8 m** and required climbs up to **1.1 m**
  (Cinderhorn: 1.8 m and 1.1 m). Onto or off ice: 1.1 m at most, onto ice
  at least 1.5 m wide.
- Three gusts on the required route, each after a rest with its pennant,
  across one, two and one hops. Never over ice or a lantern.
- Never two shelves of ice in a row above the balcony without a ledge that
  holds between them.
- A miss either lands within a safe drop or is a long fall below a lantern
  you have passed: seconds, not the whole climb.
- Harder jumps only on the optional Tooth, up to about 90% of what the
  controller can really do.

## Sea view (`src/sea-spire.js`, new)

Rebuilt to the Elder Tree's standard: a detailed, hand-built model that reads
from far off and has life in it.

- **The spire:** a faceted needle of ice over dark rock, its tip 135 m over
  the island's peak,
  standing on the island's cone and leaning a little out of true; the Tooth
  beside it; lesser shards round its foot; a skirt of snow and broken ice
  that covers the cone's own lumpy top.
- **The glacier:** a pale blue river of ice from the spire's foot down the
  flank facing Port Haven, cracked across with crevasses, ending in an ice
  cliff at the water.
- **Movement:** a banner of blown snow streams off the tip, downwind;
  the ice glints, a few points of light that come and go as the sun moves;
  and every so often a piece of the ice cliff **calves** into the sea with a
  splash of spray.
- **Weather of its own:** the banner, and a thin ring of cloud that hangs
  round the spire part way up and turns slowly. None of it does anything to
  the boat.
- **At night:** the **aurora**: curtains of green light, edged with violet,
  that hang over the spire and ripple. It is the brightest thing in the far
  north and can be seen from far across the Reach: a light to steer for, as
  the arch's lantern, the temple's glow and the volcano's sparks are.
- **The chart's picture** (`ui/landmarks.js` `frost`: a tall white needle
  shaded ice-blue) gains the Tooth at its side.

## Music and sound

The plan gives Frostspire "a slow build: height sets the intensity, so the
summit is the peak of the music". The score has no ashore cues yet (they are
12.3, built alongside this), so no music in this PR. The level says how high
you are (`level.altitude`: 0 at the spire's foot, 1 at the summit) so the
theme can follow it when it is written. No new sounds: steps on snow and
ice, the gust and the creaking ice are 4.10's.

## How it plugs in

| Piece | Change |
| --- | --- |
| `src/ashore/frostspire-layout.js` (new, pure) | Where everything stands: beach, camp, pool, cave, the spire and the ledges round it, the balcony, the shoulder, the summit, the bridge and the Tooth, lanterns, gusts. Checked in Node |
| `src/ashore/frostspire.js` (new) | `buildFrostspireLevel(I, opts)`, assembled like `cinderhorn.js`: terrain, colliders, pickups, `spots`, `syncStory`, `gusts`, `hubs`, `fallBack`, `altitude` |
| `src/ashore/frostspire-art.js` (new) | The ground's colours, the spire and the Tooth, the ledges (most of them `cold-art.js`'s), the camps, the ice cave, the fixed ropes, the cairn's block of ice and the journal in it |
| `src/ashore/cold-life.js` | Unchanged but for a note: the level hands it the few things it reads of a generated island's layout (the pool as a pond, the gusts, the pieces, the cairn), and gets the ice, the pennants, the wind's streaks and the falling snow |
| `src/ashore/ashore.js` | `LANDMARK_LEVELS.frost = buildFrostspireLevel` |
| `src/sea-spire.js` (new) | The sea view. `world.js` builds it at Frostspire |
| `src/world.js` | `placeSpire` (which flank the glacier runs down) and `buildSpire`. Nothing else about the island changes |
| `src/story.js`, `src/story-text.js` | `IN_LEVEL` gains `'VII'`; `STEPS.ashore.VII`; the note, the view, the cairn, the block of ice and the hood's lines |
| `src/cosmetics.js` | The fur hood is `found:frost`, with its new hint |
| `src/ui/landmarks.js` | The Tooth on the spire's picture |
| `src/gallery/` | Subjects `spire` (the sea view) and `frostspire` (the level); sheets `spire`, `frostspire-places` and `frostspire-night` |
| `tools/check.mjs` | A `frostspire` group: the layout's limits, the rules for ice and gusts, and the test climber from the beach to the summit and out to the Tooth |

Settled while building:

- **The spire's collider is a stack of slices 0.35 m tall.** A tapering
  tower made of cylinders has a lip at every joint. With slices a metre
  tall the lip was 0.22 m: enough to stand on, and the scripted pilot did.
  The check now measures it.
- **A lantern low on the lower turn** (on the rest before the first ice), so
  a long fall from the top of that turn brings you back to it, not to the
  spire's foot.
- **His windbreak stands in the balcony's far outer corner.** Across the
  far end it blocked the way on.
- **The Tooth's gust stops short of its top**, so no wind blows on the
  chest.

## Risks

- **Ice at a height.** Sliding off a shelf 25 m up is a long fall. Shelves
  of ice are at least 2 m deep and 3 m long, a required hop onto one is at
  most 1.1 m, and above the balcony there is always a lantern within a few
  hops below.
- **The camera on a tower that tapers.** One `hub` for the whole spire: the
  camera circles with you, as round the Elder Tree's trunk. Near the top the
  spire is thin and the view is mostly sky.
- **The bridge.** 12 m of ice, 2 m wide. Fair on a keyboard; a phone's
  stick may be another matter. It is optional.
- **The spire at sea is the island.** The model stands on the island's own
  terrain, whose top is a 300 m cone. Its skirt has to cover that from every
  side with no ground showing through.
- **The aurora and the weather.** It is drawn unlit and without fog, like
  the volcano's glow, so it shows through the Reach's fog. The sea view
  isn't told the weather, so it shows in a storm too.
- **Story pacing.** Chapter VII needs Hull 3 and the ice spikes' quest.

## Decisions (2026-11-29, by the building session; change any of them)

1. **Journal VII is at the top**, set in ice by his cairn: "for the ice to
   keep". The chest is off to the side, on the Tooth.
2. **The cosmetic is the fur hood**, as the plan and Cinderhorn's design
   said. It was already modelled.
3. **The Tooth** is new: a second pinnacle, at sea, ashore and on the
   chart, so the optional climb has somewhere to go that isn't the summit.
4. **The ice cave is the vault**, by the pool.
5. **The note:** *"One more climb. Then home."*
6. **No shaped coast**, and no change to the landing.
7. **The aurora** is the spire's light at night.
8. **No music yet** (see above), and no new sounds.

Wording, as built:

- Note: *"One more climb. Then home."* Under it: *"Tied to his sledge, the
  ink gone pale. The tent is half under the snow. An old rope, pegged to
  the rock, runs up towards the spire."*
- The view from the shoulder: *"Every island he ever named, all at once, and
  small."*
- The cairn: *"His cairn, and a red flag worn to a ribbon. Nothing north of
  here except more north."*
- The block of ice, before the journal is yours to take: *"Something dark,
  set deep in a block of clear ice."*
- The hood: *"A hood lined with fur, stiff with frost. Somebody went home
  without it. Try it on at any port's Tailor."*
