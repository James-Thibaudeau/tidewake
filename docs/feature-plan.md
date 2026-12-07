# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 18: a level of its own for every ordinary island (18.1 to 18.3
  have shipped; left are the set pieces, and which moves each island is
  about);
- Phase 19: the avalanche on Frostspire (the ice slide becomes a run: you
  slide round the mountain with the snow behind you; 19.1, the seam, and
  19.2, the trough on paper, have shipped);
- Phase 20: the wailing in the north (a rumour on Frostharbor's board, a
  Yeti tangled in ropes on a plateau, and untying him under a hail of
  snowballs; 20.1, the fight on paper, has shipped);
- Phase 21: Honours (the game's achievements: about fifty things worth
  doing, worked out from the save, on a page of their own in the journal);
- what is left of the gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md).
The designs of everything that has shipped (phases 0–17, the shipped parts
of 18, 19 and 20, the ridge walk, the platforming improvements, the
gallery, the Sightings log and the sea's foam) are in
[shipped-plans.md](shipped-plans.md).
When a piece ships, move its design there in the same PR.

---

## Phase 18: A level of its own for every island

Every ordinary island is laid out the same way: the beach, a moat, a
meadow, a cliff, a terrace, a mesa and the summit, in rings round the
middle (`ashore/modules.js`). The biome changes what you climb on and
the tier changes how hard it is, but the walk is always the same: cross
the moat, go round, go up, go round, go up. After a dozen islands you
know the next one before you land. And it pays no attention to the
island's shape: since Phase 11, about three quarters of the islands have
one (crescents, atolls, twins, clusters, long bars), and ashore every
one of them is still a round layer cake.

This phase gives every ordinary island a level of its own: its own
**plan** (the shape of the walk), its own **set piece** (the one thing
you'll remember it by) and its own **moves** (which of the platforming
features it is about). It uses Phase 17's ladders, boulders and vines,
and the vents, crumbling basalt, ice and gusts that are already built.

It doesn't touch the landmark levels (the Elder Grove, Archway Isle, the
Sunken Temple, Mount Cinderhorn, Frostspire), the ridge walk, Tumbledown
Key or the wreck. Ports stay menus.

Rules:
- **Built from parts, not by hand.** There are about 95 ordinary
  islands, too many to build one at a time. A plan is a generator with
  dials. With a set piece and a mix of moves on top, and the island's own
  seed, shape and size underneath, no two islands come out alike.
- **The shape you sail past is the shape you walk.** An atoll is walked
  round its reef, twins are two hills, a cluster is islets to hop
  between. The level is built from the island's coast (`formSdf`), not
  from rings.
- **Neighbours differ.** No two islands within 1.5 km share a plan, and
  none within 3 km share a set piece. That's the same spread rule that
  `assignForms` uses for the coast.
- **Difficulty stays where it is.** Easy, medium and hard still come from
  the distance to Port Haven (`difficultyFor`), and the limits
  (`LIMITS`, `ASHORE.design`) don't change. A plan says how it gets
  gentler near home.
- **The same promises on every island:** you land by the rowboat facing
  your ship, there's a way from the beach to the top, lanterns are your
  checkpoints, there's a vault for quest items, a cosmetic chest off the
  main way, 25 to 50 coins, crabs and gulls on safe ground, falls are
  never fatal, and nowhere is a dead end.
- **Nothing gets harder to find.** The chest and the vault are always
  where a plan says they are, and the chart's coin count keeps working.

### The plans

Twelve to start with, today's layer cake among them (six are left to build). Each one says which
coasts and sizes it suits, and which moves it is good for.

| Plan | The walk | Coasts | Moves it suits |
| --- | --- | --- | --- |
| **Climb** | Today's layer cake: moat, cliff, terrace, mesa. Kept, but now one plan of twelve | Round, kidney, lobed | Any |
| **Gorge** | The island is split by a ravine with a stream at the bottom: down one side, across, up the other | Any but the smallest | Ladders, vines, boulder bridges |
| **Tower** | One tall ruin in the middle (a lighthouse, a watchtower, a windmill), climbed inside and out, floor by floor | Small and round | Ladders, crumbling floors |
| **Falls** | Up beside a stream in steps: pools, falls, a spring at the top | Any with height | Vines over the pools, boulders to dam a channel, ice |
| **Sinkhole** | Down into a hole in the middle, through a cave, out up a ladder or a vent, then up to a rim above it | Round, lobed | Ladders, vents, ice |
| **Terraces** | Old farm terraces up the hill, each a small puzzle, with boulders to push into the steps | Round, kidney, teardrop | Boulders, ladders |

Ring, Twin peaks, Islets, Spine, Horn and Cove, the six that follow a
coast, are built (18.2): their design is in
[shipped-plans.md](shipped-plans.md). Their moves come with 18.5:
vines over water and ladders are built (18.5a), boulders (18.5b); floes
are 18.5c.

- **Biome by biome:** every plan works in every landable biome, but each
  biome leans towards some of them:
  - temperate: Climb, Terraces, Gorge, Falls, Tower;
  - rocky: Spine, Horn, Cove, Gorge;
  - tropical: Ring, Islets, Falls, Twin peaks;
  - volcanic: Sinkhole, Islets (over lava, on basalt), Spine;
  - cold: Gorge, Falls (frozen), Spine, Tower.
- **Size:** small islands (radius under 60 m) take only Tower, Islets,
  Spine or Climb, all short, about 25 s at a walk. Big ones may chain two
  plans: a Gorge whose far side is a Tower, or Twin peaks with Falls up
  the higher hill.
- **Near home:** every plan has an easy version, mostly walking (wide
  steps, rails, bridges instead of gaps), as Climb does today.

### Set pieces

The one thing you remember an island by. It stands where the plan puts
its top (or halfway, on a Gorge or a Sinkhole), and you can see it from
the sea, as a small model on the island's sea view, so you can tell
islands apart before you land.

About twenty to start, each a small kit in the props style, and each
saying which biomes and plans it fits:
- a ruined lighthouse;
- a watchtower;
- a windmill;
- a ring of standing stones;
- a whale's bones;
- a beached balloon;
- a hermit's hut with a garden;
- a bell in a wooden frame;
- an old fort's wall and cannon;
- a giant clam;
- a stone face;
- a waterfall shrine;
- a smugglers' cave;
- a sunken rowboat in a tree;
- a frozen ship's figurehead;
- a basalt organ (columns that hum in the wind);
- a hot spring;
- a lighthouse keeper's cottage;
- a turtle nesting beach;
- a shipwright's half-built hull.

The set piece is the chest's spot or the summit's, and the chart card
gets a line about it once you've been: *"Fern Cay: a windmill on the
terraces."*

### Moves

Each island is about one or two moves, so it has a character of its
own:
- **On easy islands, one move**, met where it can't hurt, the way ice
  and wind are now.
- **On medium and hard islands, up to three.** Of those, one is the
  island's own: met first on the way up and used most.
- **The biome's own move:** an island keeps its biome's hazards (a vent
  on a volcano, ice on a cold island). Which of Phase 17's moves join
  them is up to the plan and the seed.
- **Across the sea, every move turns up often.** No move is on more
  than a third of a biome's islands, and every move on a biome's list is
  on at least two of them.

### How it's built

- **A plan is a pure module** in `ashore/plans/`, and what plans share is
  in `ashore/kit.js` (and, for plans that follow a coast,
  `plans/coast*.js`): built in 18.1 and 18.2, see *Phase 18.1* in
  [shipped-plans.md](shipped-plans.md#phase-181-the-seam-shipped).
- **Terrain from the coast:** a plan shapes its ground from the island's
  coast (`formSdf`, `islandHeight`) plus shapes of its own (a ravine, a
  hole, a saddle), rather than from rings. `levelgen.js` already builds
  any height field.
- **Which island gets what:** `ashore/plans.js` holds `planFor(I)`,
  which returns `{ plan, piece, moves }`. Like `assignForms`, it goes
  island by island in id order, each taking a choice from its seed and
  skipping any that a neighbour within range already has. It draws
  nothing from the world's `rng()`. A few islands can pick by name, as
  `SHAPED` does (an *Atoll* is a Ring, a *Spire* a Tower).
- **Set pieces:** their rules (`ashore/set-pieces.js`, pure) and their
  art (`ashore/set-piece-art.js`), and a small model at sea, drawn with
  the island (`props.js`).
- **The music** follows how far along the route you are, not only how
  high you are (`climb` in `music-cues.js`), since a Sinkhole goes down
  first and Islets stay low.
- **Sable:** every plan's route can be walked by the pacer, and a
  plan's relics go along it as they do now. As in Phase 17, no race is
  set on an island whose way up needs a boulder.
- **Old Saltmarsh** (13.3b) is a level built by hand and picked by name,
  like Tumbledown Key: it stays out of `planFor`, `PLANS` and the level
  baseline.
- **Flowers** (15.2): `placeFlower` goes by a layout's route and ground,
  so it works on any plan, and the `flowers` check already runs over
  every plan.

### Saves

Built in 18.1 (*Phase 18.1* in [shipped-plans.md](shipped-plans.md#phase-181-the-seam-shipped)):
each island's record has `lv`, the version of its level. An island whose
level changes keeps visited and its chest, and its coins and caches start
fresh. Every island that changes in a PR gets the next `lv` not yet used
(`RELEVELED` in `plans.js`).

### Checks and tools

A `plans` group in `tools/check.mjs`:
- every ordinary island's plan, set piece and moves, as a table;
  neighbours differ by the spread's rules; every plan, set piece and
  move turns up as often as the rules above say; small islands only
  take small plans;
- for every plan, 150 generated layouts per biome it suits, in each
  tier: the validator's limits, 25 to 50 coins, a vault, a chest off
  the main way, lanterns, crabs and gulls on clear ground, and the test
  climber from the beach to the top (and to the chest);
- every island in the real world (not only the 150 test layouts) is laid
  out and climbed once;
- nowhere in any plan is a dead end: the ridge walk's "walk off the path
  and get out" test, over every plan;
- the landmarks, the ridge walk, Tumbledown Key and the wreck lay out
  exactly as before;
- old saves: a record with no `lv` keeps visited and the chest, and
  drops its coins.

The `layout`, `climb` and `critters` groups take every plan, not just
the layer cake. The gallery gets a `plans` subject (one island per plan,
from above and from the beach) and a `pieces` subject (every set piece,
ashore and at sea). `tidewake.debug` gets a way to land on any plan with
any set piece and moves.

### Phase 18 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 18.1 | `chore/level-plans` | **Shipped.** The seam: today's layout moved into `plans/climb.js`, `kit.js`, `planFor(I)` (Climb for every island), `lv` in the save, the checks over any plan. Nothing in the game changes | — |
| 18.2 | `feature/plans-coasts` | **Shipped.** The plans that follow a coast: Ring, Twin peaks, Islets, Spine, Horn, Cove. Islands with those shapes get them | 18.1; 17.1 to 17.3 |
| 18.3 | `feature/plans-inland` | **Shipped.** The plans for round islands: Gorge, Tower, Falls, Sinkhole, Terraces | 18.1; 17.1 to 17.3 |
| 18.4 | `feature/set-pieces` | The set pieces, ashore and at sea, and the chart card's line | 18.1 |
| 18.5a | `feature/island-moves` | **Built.** Each island's move (`island-moves.js`: one each, a third of a biome's islands at most, two at least where two can take it); vines over water from jetties (`plans/coast-vines.js`) on Ring, Islets, Gorge and Falls islands about vines; ladders only on islands about ladders | 18.2, 18.3 |
| 18.5b | `feature/island-boulders` | **Built.** Boulders on the islands about them (`plans/coast-boulders.js`): a boulder bridge between two quays over a Ring's lagoon or a Gorge's stream, a boulder pushed to a step at the crown (Twin peaks, Cove, Islets) or a terrace's face (Terraces, Falls), held by `boulders.js`'s puzzle rules as they are laid. Volcanic islands left out (18.5c) | 18.5a |
| 18.5c | `feature/island-moves-more` | Up to three moves on medium and hard islands (one the island's own, met first); the Tower's crumbling floors, the Falls' pools as water, Horn's vines over breaks in its arm, floes; the last pass over which island has what | 18.4, 18.5b |

- 18.3 and 18.4 can be built at once: each plan is a file of its own,
  and Phase 17's ladders, boulders and vines are all there.
- If a plan PR runs long, split it by plan: each one is playable on its
  own, and `planFor` only hands it out once it's there.

**Done when:** every ordinary island is a level of its own, with a walk,
a set piece and moves that fit its shape and its biome; no two islands
in sight of each other are alike; the test climber reaches the top of
every island in the real world; nobody can get stuck; old saves keep
their chests; and the landmarks are untouched.

---

## Phase 19: The avalanche on Frostspire

Frostspire's ice slide is the quick way down: five seconds on rails, a few
coins, nothing to do but watch. Phase 17.4's boulder run is the opposite:
45 seconds of steering, jumping and ducking with something on your heels.
This phase makes the way down Frostspire a run of that kind. You still go
off the summit down the frozen fall, but the snow on the summit's rim
breaks away behind you, and from the foot of the fall you **slide** down a
trough of ice with **an avalanche** behind: steer, jump, duck, pick up
coins, all the way to the beach.

It is the same game as the boulder run with different clothes on, and it is
built that way: the same rules (`ashore/run.js`), the same test runner, the
same record. What is new is that you slide where you ran, snow chases you
where a stone did, and it begins with a plunge.

Decisions (open to change):
- **The frozen fall stays where it is.** Its bearing is the one place a
  chute clears all three turns of the climb (*Why one fall and not a
  spiral* in [frostspire-level.md](frostspire-level.md)). It becomes the
  run's opening, not the whole ride.
- **The run goes round the mountain on the ground**, not round the spire in
  the air: once round on the snow bench, then down the lower glacier to the
  beach. A trough in the ground hides nothing from the camera and catches
  no missed jump, which is what ruled a spiral out the first time.
- **Nothing starts it but going off the top.** No idol. Journal VII is
  never part of it.
- **Nobody has to do it.** The summit's lantern still offers "Climb down to
  the beach", and the journal, the chest and the story need none of it.
- **Nothing hurts**, as everywhere ashore: caught, you are dug out at the
  summit and nothing is lost.

### What it is

1. **Setting off.** The tongue of packed snow on the summit's south side,
   and its prompt, as now: *"Slide down"*. Stepping off its end does the
   same.
2. **The plunge** (about 3 s, no steering). Over the lip and down the fall
   as today, 30 m of ice at up to 71° and 18 m/s, its coins where they are.
   As you go over, a crack runs across the summit's rim behind you and the
   cornice lets go. The camera does what it does now: behind you over the
   lip, out to the side for the drop. This is the boulder run's two seconds
   of looking back, done with a fall.
3. **The slide** (about 23 s). At the foot of the fall you land sitting, the
   camera comes round behind and above, and the avalanche pours down the
   fall after you. Forward is automatic at about **10 m/s** (the boulder run
   is 7.5): you are sliding, and it should feel quicker than running. The
   trough goes east off the pool's bank, once round the mountain on the
   bench, widening as it goes, back to the south side below the frozen
   pool, and down the lower glacier in one last bend.
4. **The end.** Two horns of rock stand either side of the glacier's foot,
   above grandfather's camp. You shoot out between them onto the snow above
   the shingle; the avalanche piles up against the horns and stops, and a
   cloud of powder rolls over you and settles. You sit up white from hat to
   boots and shake it off.

**Controls** are the run's, unchanged, on every device: the stick or A/D
steers across the trough, jump is the full jump, down on the stick (S/Down,
the run button on a touch screen, B on a gamepad) ducks.

**What's in the way** is the run's four kinds, in ice:

| The run's kind | Here | You |
| --- | --- | --- |
| `log` | A drift of wind-packed snow; a fallen column of ice | Jump |
| `gap` | A crevasse; a meltwater stream | Jump |
| `bar` | An arch of ice; a fringe of icicles under a snow bridge | Duck |
| `rock` | A serac (a block of ice standing in the trough) | Steer round |
| a fork | The trough splits round a great serac; one side has the coins | Choose |

- **Coins** in lines and arcs that show the way, as in the run: an arc over
  a drift says jump, a line low under an arch says duck.
- **A mistake is a tumble**, not the end: hit something and you spin in a
  spray of snow at half speed for about 0.6 s; fall in a crevasse and you
  scramble out the far side in about a second.
- **The avalanche** plays the boulder's part by the boulder's rules: it
  starts 2.4 s behind, closes to 1.4 s and holds there on a clean run,
  gains while you tumble, and gives ground back slowly. One mistake never
  ends a run; two close together do. It buries whatever you have passed.
  You know how close it is by its roar, by powder blowing past you from
  behind, by the shake of the camera, and by chunks of ice bouncing past.
- **Caught:** buried, cartoon style. The snow rolls over you, a mitten
  comes up out of it and waves, the screen fades to white, and you are
  standing at the summit's lantern with the cornice back on the rim.
- **Again:** the cornice is back next time you stand on the summit, on the
  same visit or the next. Coins pay once each and show pale afterwards;
  your best tally is kept; every coin in one run puts a star on
  Frostspire's picture on the chart, as at Tumbledown Key.
- **The first time through the horns** you get a keepsake: a **parka**
  (`top:parka`), to go with the fur hood from the Tooth. Thick and quilted,
  with a fur trim at the collar and cuffs that matches the hood's, so the
  two worn together look like one coat with its hood up. It comes with a
  card. No stat, as ever.
- **Getting on lower down.** The fall still can't be stood on, and touching
  it below the top still carries you off. That is a plain ride to its foot,
  as now, and no avalanche: it leaves you standing on the pool's bank. Only
  going off the top brings the snow down.

### Where it goes

Spire space, from `frostspire-layout.js`: the summit is at 38 m, the snow
apron round the spire's foot at 6 m out to 16 m from the middle, the bench
at 3.6 m from 21 m to 31 m out, the beach beyond 36 m, the sea at about
52 m. The frozen pool is on the bench, due south.

```
            N
        . - ~ - .          the bench: once round, anticlockwise from
     ,'    3     `.        above (the way the climb goes)
    /   .-----.    \
   |   /  the  \   2|      1  the fall lands on the pool's bank
   |  |  spire  |   |      2  east side: drifts and the first arches
   | 4 \  (T)  /    |      3  north side: the crevasse field, the fork
    \   `--+--'    /       4  west side: past the Tooth's foot, seracs
     `.   pool 1 ,'        5  below the pool, across the foot of the
       ` 5 ~ ~ '              way up, and down the lower glacier
          \  6             6  the horns, and out onto the beach
        the beach
```

- **Length:** the fall is about 40 m, the bench about 180 m (a circle that
  opens from 24 m out to 34 m), the lower glacier about 40 m: **about
  260 m, about 26 s** on a clean run. Shorter than Tumbledown's 44 s
  because it opens with a plunge and is a third faster.
- **Width:** the trough is 6 m across (`half: 3`), as the test gully is,
  for the same reason: lanes a thumb's nudge apart on a phone.
- **It falls all the way**, but only just: about 4 m from the pool's bank
  to the horns. The plunge gives the speed, and ice keeps it. The floor is
  cut to tilt downhill and bank into its bends so that it looks it (see
  *Risks*).
- **The ground changes a little.** The bench gets a shallow trough with
  banks of ploughed snow about a metre high, and the lower glacier a last
  bend and the two horns. The level stays the size it is (the terrain grid
  already reaches the sea). The apron, the spire, the Tooth, the way up
  and the ice cave are not touched.
- **It is still ground.** When no avalanche is running you can walk the
  trough. So: seracs and arches are solid and can be walked round; drifts
  are low enough to step or hop; crevasses are cut about a metre deep with
  a ramp out at each end, and none lies within 4 m of the way up the
  glacier. The way up crosses the trough once, below the pool, on a
  stretch with nothing in it.
- **Seen from the climb**, the whole run is laid out below you, round the
  foot of the mountain. That is the level's promise turned to use: on the
  way up you can read the way down.

### How it's built

The run's rules don't change for Tumbledown Key or the test gully. They
gain four things a level can ask for, each off by default. **All four are
built (19.1)**; Frostspire is the first level to use them:

- **`run.tune`**: numbers of its own over `ASHORE.chase` (here
  `ASHORE.avalanche`: the speed, the steering, the lengths). The limits
  that are times (obstacles a second apart, in sight two seconds ahead, a
  runner reacting 0.35 s late) stay as they are and the distances follow
  from the speed: at 10 m/s a crevasse may be up to 4 m and rows are at
  least 10 m apart. The run's length limit becomes 22 to 40 s for a run
  that opens with a plunge.
- **`run.mouth`** in place of `run.idol`: where the prompt shows. No
  plinth, no posts across the trough (`keep`): nothing needs shutting, as
  the trough is plain ground until the snow comes.
- **`run.plunge`**: a stretch of the path ridden by `SlideRide`
  (`slide.js`, `ASHORE.slide`) before the rules take over. The chaser's
  lead is counted from the plunge's foot.
- **`run.chaser: 'avalanche'`**: what `ctl.run.boulder` is drawn as. The
  rules still move one point down the path; the art draws a front of snow
  across the trough at that point and a cloud behind it.

So `level.slide` stays (the fall, the touch rule, the see-through ice) but
ends at the fall's foot, and Frostspire gains `level.run` over the same
path.

| File | What changes |
| --- | --- |
| `ashore/run.js` | Built in 19.1: `tune`, `mouth`, `plunge`, `chaser`; `validateRun` and `runPilot` read them |
| `ashore/slide.js` | Built in 19.1: a ride can end where a level's `slide` says (`end`); Frostspire's says so in 19.2 |
| `ashore/frostspire-layout.js` | The trough's path and ground, the horns, obstacles, the run's coins (ids `av-…`, so no saved coin moves), `validateFrostspire` |
| `ashore/gully-layout.js`, `gully.js` | Built in 19.1: the ice gully, `tidewake.debug.run('ice')`; its tune `ICE_TUNE` moves to `ASHORE.avalanche` in 19.2 |
| `ashore/run-art.js`, new `ashore/avalanche-art.js` | The ice kit for the four kinds; the avalanche, its powder and its heap at the horns |
| `ashore/frostspire.js`, `frostspire-art.js` | The trough, the cornice and its crack, the horns |
| `ashore/run-play.js` | The mouth's prompt, the hand-over from the plunge, buried and dug out, the keepsake, snow in place of dust |
| `explorer-run.js` | Sliding seated, lying flat to duck, the tumble, the mitten |
| `ashore/camera.js` | From the slide's camera to the run's at the fall's foot |
| `music/themes.js`, `music-cues.js` | The `avalanche` cue; a run can name its cue (`run.cue`) |
| `audio/` | The crack, the roar (if what the game has won't do) |
| `cosmetics.js`, `ui/landmarks.js`, `story-text.js` | The parka (its art is in `outfits.js`); the star on the chart's picture; the lines |
| `config.js` | `ASHORE.avalanche` |
| `tools/check.mjs` | See *Checks and tools* |

**The explorer:** seated and leaning back for the slide (the lean the ice
slide has now), flat on their back to duck, a pop up off the snow to jump,
a spin for the tumble. **The camera** is the run's: behind and above,
looking about 3 s ahead, less on a phone held upright.

**The avalanche's look:** a rolling front of white billows the width of
the trough and twice your height, lumps of blue ice turning over in it,
powder streaming off its top and blowing forward past you when it is
close. Built like the ridge walk's cloud: a few soft shapes that cast no
shadow (`userData.noCast`), no lights added, pooled. Judged in the gallery,
by day, at night and in falling snow.

**The score:** a cue of its own, `avalanche`: Frostspire's tune taken at
the run's pace, drums all through, a layer more as the snow closes, and
the run's two stings (through the horns; buried). Quick and bright, a
dash, never doom: this is a toboggan ride with a reason to hurry.

**Saves:** nothing new. The record is the run's own
(`state.ashore[id].run = { done, best, all }`), filled when first needed.
The coins on the fall keep their ids. Journal VII, the chest and the
lanterns are untouched.

**Sable:** a level with a run gets no race. Frostspire has none today;
19.5 checks that `rival.js` never sets one there.

### Checks and tools

In the `frostspire` group, beside what is there:
- the run within its limits (`validateRun` with `ASHORE.avalanche`): rows a
  second apart, every one in sight two seconds ahead round the bench's
  curve, lanes, crevasses and arches within their sizes, 22 to 40 s;
- the test runner, reacting 0.35 s late, from the tongue to the beach
  without a tumble at 30, 60 and 144 frames a second, and with every coin
  in one run; any single mistake is survived; two in a row, every third
  obstacle missed, or doing nothing, is buried; forty runners mashing
  buttons don't get through;
- the hand-over: off the tongue brings the avalanche, the plunge ends
  where the slide begins with no jump in place or speed, and the lead is
  what the rules say at the fall's foot;
- touching the fall lower down is a ride to its foot and no avalanche;
- **the climb is as it was:** the test climber's time, jumps and retries
  from the beach to the summit and up the Tooth don't change, nothing of
  the run stands within 2 m of the way up, and the fall still stands clear
  of every ledge;
- the trough on foot: every crevasse can be walked out of, no serac or
  arch shuts the trough to a walker, and the ride ends on the beach near
  the rowboat with the camp clear of the heap;
- the parka is in the Tailor's list, and the `avalanche` cue is asked for
  from the tongue to the horns.

Frostspire joins the `run` check's list, and the ice gully is run there as
the test gully is. `music` covers the new cue like any other. Tumbledown
Key and the test gully must come out exactly as before: their checks are
the proof that the seam moved nothing.

`tidewake.debug` gets `frostspire(at?)`, as Tumbledown Key has
`tumbledown(at?)`: ashore on it, `'summit'` beside the tongue, `'slide'` at
the fall's foot with the snow coming, or a lantern's id. The gallery
gets an `avalanche` subject (the front at three distances, each obstacle,
the horns before and after) and a sheet of it under each light.

### Phase 19 in smaller PRs

Five PRs. The first, the seam, has shipped (*Phase 19.1* in
[shipped-plans.md](shipped-plans.md#phase-191-the-runs-seam-shipped), with
its pieces and how the build went), and so has the second, Frostspire's
trough on paper (*Phase 19.2* there: it goes round the other way, west
first, because the ice cave and the Tooth stand on the bench east of the
pool; *Where it goes* above is the plan as it was); the next two can be built at once,
because the ice gully from 19.1 gives the art and the score somewhere to be
tried before Frostspire's own trough exists; the last puts them together on
the mountain.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 19.1 | `chore/run-kinds` | **Shipped.** The seam in `run.js` and `slide.js`; the ice gully; the checks. Nothing in the game changes | — | Opus 5.5, high |
| 19.2 | `feature/avalanche-layout` | **Shipped.** Frostspire's trough on paper: path, ground, obstacles, coins, horns, all checked in Node | 19.1 | Fable 5.2, high |
| 19.3 | `feature/avalanche-art` | The avalanche, the ice kit, the poses, the gallery subject; seen in the ice gully | 19.1 | Fable 5.2, high |
| 19.4 | `feature/avalanche-score` | The `avalanche` cue, the stings, the sounds; measured in the jukebox | 19.1 | Fable 5.2, high |
| 19.5 | `feature/avalanche` | Together on Frostspire: the game's side, the camera, the keepsake, the chart, tuning by hand, the docs | 19.2, 19.3, 19.4 | Fable 5.2, high |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**19.3, the look** (gallery work; reads every cell of its sheet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The avalanche: front, lumps, powder, how it grows as it closes; its heap at rest | Fable 5.2, high |
| 2 | The ice kit for `log`, `gap`, `bar`, `rock` and the fork, and how each looks buried | Fable 5.2, high |
| 3 | The poses in `explorer-run.js`: seated, flat, the pop, the tumble, the mitten | Fable 5.2, high |
| 4 | Spray from the heels, snow thrown on a tumble, the powder that settles at the end | Fable 5.2, medium |
| 5 | The gallery's `avalanche` subject and sheet | Sonnet 5.5, medium |

**19.4, the score** (small; nobody will have heard it)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The `avalanche` cue in `music/themes.js`, and `run.cue` in `music-cues.js` | Fable 5.2, high |
| 2 | The crack and the roar, if the gust, the rumble and the ice's creak won't do | Fable 5.2, medium |
| 3 | `jukebox.measure()`, the `music` check, the note in the PR that nobody has listened | Sonnet 5.5, medium |

**19.5, together on the mountain** (the one a person has to play)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `run-play.js`: the mouth's prompt, the cornice, buried and back at the summit, the heap for the rest of the visit | Opus 5.5, high |
| 2 | `camera.js`: the slide's camera into the run's at the fall's foot, with no cut | Fable 5.2, high |
| 3 | `frostspire.js` and `frostspire-art.js`: the trough, the cornice, the horns, drawn | Fable 5.2, high |
| 4 | The parka: a new top in `outfits.js`, its fur matched to the hood's and meeting it at the collar, looked at in the gallery's outfits with the hood on and off and in every pose of the slide | Fable 5.2, high |
| 5 | The parka's entry and card (`cosmetics.js`, `story-text.js`), the star on the chart (`ui/landmarks.js`), the lines; its two honours switched on, if 21.1 is in (*Waiting* in Phase 21) | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: the speed, the steering, how close the snow sits, the first five seconds | Fable 5.2, high |
| 7 | `debug.frostspire(at?)`; the `browser-test` skill's recipe | Sonnet 5.5, medium |
| 8 | Docs: *The ice slide* in `frostspire-level.md` rewritten, `STATUS.md`, `CLAUDE.md`'s lines on the run and the slide, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- 19.3 and 19.4 touch different files, except `tools/check.mjs` (each
  adds to its own group). `ASHORE.avalanche` is 19.2's, in `config.js`.

**Done when:** going off Frostspire's summit brings the snow down behind
you; you slide round the mountain steering, jumping and ducking, and come
out between the horns onto the beach; one mistake is a tumble and two are a
mitten; the test runner finishes clean and with every coin; the climb is
exactly what it was; Tumbledown Key is exactly what it was; and a person
has played it on a phone.

---

## Phase 20: The wailing in the north

Sailors coming into Frostharbor talk about a wailing out on the ice at night,
and a pair of seal hunters swear they saw something big and white on a hill:
a Yeti. They're right. Up on a plateau of one of the northern islands a Yeti
is caught in the rigging of a whaler's wreck: a cargo net and a tangle of
rope, pegged down round him by its stakes. The wailing is him calling for
help. He's frightened and furious, and anyone who comes near gets snowballs.
You run round him, untying the ropes one at a time while he throws, and when
the last one comes off he's free.

It's a short climb and then an arena, the first in the game: a fight with
nobody to hit. You never hurt him; you dodge, and you untie.

Decisions (open to change):
- **One island, built by hand**, like Tumbledown Key: a cold island near
  Frostharbor that the world's dice already placed, renamed with no dice
  (`YETI.was`), so nothing else in the world moves.
- **Nothing gates it but the ice spikes** (refit 4, the cold biome). The
  rumour on the board is how you hear of it, not a key: land there first and
  the Yeti is there anyway, and the news still goes to Frostharbor.
- **Three hits and you're out**, as asked. Being knocked out costs nothing
  but the try: you come round at the plateau's lantern and the ropes are as
  tangled as before (he thrashed while you were dazed).
- **Nothing hurts**, as everywhere ashore. A hit is a knock-back
  (`ctl.knock`), a splat of snow on the screen and one of three mittens gone
  from the corner of the screen. No gold, no cosmetics, nothing in the hold.
- **No combat.** You can't throw back. The only way to win is to untie him.
- **He stays.** Once freed, he lives on the island: friendly, seen from the
  sea on his plateau, and the wailing stops.

### The rumour

- **Who:** the Old Salt on Frostharbor's board, with a line of their own:
  *"Wailing out past the point, three nights running. The Haugen brothers
  say they saw it on the hill. Big as a door, white as the ice. Nobody's
  going to look. You've got the spikes for it."*
- **When:** offered once the ice spikes are fitted. It takes no side-quest
  slot, never goes stale and isn't lost in a wreck, like a report (it is
  listed and marked on the chart with them).
- **On the chart:** a search circle round the island, as a sighting quest
  has, about 600 m across. Not the island itself: hearing it is part of
  finding it.
- **At sea:** within about 900 m of the island, at night or in fog, you
  hear the wail, faint and from its bearing. The nearer, the clearer.
  It plays whether or not you have the quest: the first omen, as Saltmarsh's
  mountain had (13.1). It stops once he's free.
- **Handing in:** dock at Frostharbor after freeing him. The Old Salt pays
  **250 gold**, and the hunters give you the keepsake (see *The reward*).
  Freeing him without the quest offers the quest at Frostharbor already
  *ready*, the way the map-fragment variant does.

### The island

**Built in 20.2** (*Phase 20.2* in
[shipped-plans.md](shipped-plans.md#phase-202-the-yetis-island-shipped), with
the level as designed and what it settled): Lark Rest, renamed for now
Whaler's Fell, 1.3 km from Frostharbor; the beach with the wreck, the climb
by ledges, a ladder, ice and a gust, the plateau, and the flower on its rim.

**Seen from the sea:** before, nothing on the island but the wreck. After,
a big white figure on the plateau's rim, sometimes waving, now and then
throwing a snowball at nothing.

### Untying him

- **A knot** is at the foot of each stake. Stand by it and the prompt is
  *"Untie"*. Press it once (no holding: easier on a phone) and you kneel and
  work the knot for **1.8 s** (20.1: at 1.2 s a knot fits between two throws,
  and one who never looks got through 8 times in 10). Move, jump or get hit and it stops; the knot
  keeps what you'd done, so going back finishes it.
- **Untied,** the rope whips back across the snow to him and lies slack.
  Slack ropes are nothing to hop over.
- **The ropes are the platforming.** Running round inside the stakes you
  cross every taut rope at about half a metre: a hop each time, the
  rhythm of the arena. Running round outside the stakes there's nothing to
  hop, but it's longer and in the open. The fewer ropes left, the clearer the
  inner ring.
- **Order:** any. Each knot untied makes him angrier (*How he throws*).

### How he throws

He throws only at you, from where he sits, and he always shows you first.

- **Wind-up:** he scoops snow and lifts his arm, about **0.7 s**. A shadow
  ring appears on the snow where it will land, as the jump shadow does
  (`ground-shadow.js`), and grows as it falls.
- **Flight:** a high lob of **about 1 s**. The splash is **1.2 m** across.
  At 7 m/s, reacting 0.35 s late, you can be over 4 m away by then.
- **Cover:** the three rocks stop a snowball. Hide behind one for more than
  about 3 s and his next is a high lob over it.
- **Getting angrier,** by knots left:

| Knots left | He throws | About |
| --- | --- | --- |
| 6–5 | One snowball at where you are | Every 2.2 s |
| 4–3 | At where you'll be, if you keep running that way; now and then two | Every 1.8 s |
| 2–1 | A fan of three; and a great snowball rolled along the ground at you, which you jump or step aside from | Every 1.5 s; a roller every 6 s |

- **Kneeling is the risk.** He doesn't save throws for a kneeling explorer,
  but 1.8 s is longer than his gap at the end. The way to do it is to read
  his rhythm: untie just after a throw lands.
- **Always a way out** (the eruption's volleys, 13.1, set the pattern): no
  two snowballs land within 0.5 s of each other in the same place, a fan
  always leaves a gap a runner can reach, and nothing he throws can be
  dodged only by a jump off the plateau.
- **A hit:** a cartoon splat, a knock-back (`ctl.knock`, with `reel`) that
  never sends you over the rim, into a stake or down onto the path:
  the bank round the rim and `clearGround` see to that, as for crabs. One
  mitten goes from the three in the corner. Hits don't come back within a
  try.
- **Knocked out:** the third hit sits you down with stars round your head,
  he roars, the screen fades, and you come round by the lantern with three
  mittens and six knots. He's still angry: he throws as soon as you're back
  in the ring (about 3 m in from the lantern), not before.
- **A gentler second go:** after two knock-outs in one visit his wind-up
  and flight are 15% slower, quietly. After four, the knots you've untied
  stay untied. Nobody should be stuck here.

### Freed

The last rope whips back and the net slides off. He stands: three metres of
him, the camera pulling back to fit him in. He looks at you, picks up one
more snowball, and drops it gently on your head (no mitten). He laughs, a
great huff, shakes the snow off like a dog, and lopes to the rim of the
plateau. He wails once more, long and loud, and from somewhere far across
the ice another answers. Then he sits down on the rim and watches the sea.

- On later landings he's there, friendly: he waves, and a snowball now and
  then sails past you and splashes, nowhere near (*Later, maybe* below).
- The music at sea round the island loses its wail.

### The reward

- **250 gold** from the Old Salt at Frostharbor.
- **A keepsake** from the hunters, with a card: the **Yeti flag**
  (`flag:footprint`), a great white footprint on blue. No stat, as ever.
- **A Sightings card** with a picture: him on the plateau's rim.
- **Grandma's line** (15.1), on the next visit home: the news key `yeti`.
- **On the chart:** a small footprint on the island once he's free.

### The camera and controls

- **The arena camera:** once you're on the plateau the camera keeps you and
  him both in shot: behind and above you, turned a little towards him, so
  you always see the wind-up. On a phone held upright it pulls further
  back. It is the platform camera with a second subject, not a lock-on:
  the stick still moves you as it does everywhere.
- **Controls** are the same as everywhere ashore: move, run, jump, and the
  action button for *"Untie"*. Nothing new to learn.
- **The mittens** (three, top left) only show on the plateau.

### Saves

`state.yeti = { stage, tries, best }`:
- `stage`: `none` → `heard` (the quest taken) → `freed` → `told` (handed
  in at Frostharbor);
- `tries`: knock-outs this visit (for the gentler second go; reset on
  leaving the island, so not saved);
- `best`: the fewest hits taken in a try that freed him (for the card).

Added in `freshState()`, defaulted in `migrate()` (old saves: `none`),
copied in `continueGame()` and written at ports, as usual. The quest
entry itself lives with the reports.

**Built in 20.2** (`blankYeti`, `normalizeYeti` in `ashore/yeti-rules.js`):
`tries` is in the state but never written (a save always loads with 0), and
`best` is kept only once he is freed. Nothing reads it yet.

### Modules

```
src/
  yeti.js                 the game's side at sea: the rumour, the wail at sea,
                          the hand-in, the card, Grandma's news key
  yeti-text.js            every line: the board, the hunters, the card, the
                          prompts, the knock-out, the freeing (pure)
  sea-yeti.js             the wail's bearing and fade, him on the rim at sea
  ashore/yeti-layout.js   the level: beach, wreck, climb, plateau, stakes,
                          ropes, rocks, lantern, flower (pure)
  ashore/yeti-rules.js    the fight: knots, aim, throws by stage, the gap in a
                          fan, hits, knock-out, the gentler go (pure)
  ashore/yeti-pilot.js    yetiPilot, the test runner (pure; 20.1)
  ashore/yeti.js          builds the level
  ashore/yeti-art.js      the Yeti, the net and ropes, stakes, snowballs, the
                          splash, the wreck
  ashore/yeti-play.js     the prompt, untying, the mittens, the knock-out fade,
                          the freeing, the record
  explorer-yeti.js        kneeling at a knot, the splat, dazed with stars
  config.js               YETI (the island, the numbers above)
```

`yeti-text.js`, `ashore/yeti-layout.js`, `ashore/yeti-rules.js` and
`ashore/yeti-pilot.js` join the list of pure modules. The level is picked by name in `ashore.js`, beside
Tumbledown Key's (`SECRET_LEVELS`, though it is no secret: that map is
for any level picked by name). It goes in the `ladders` check's list, and
gets no race.

### Checks and tools

A `yeti` group in `tools/check.mjs`:
- **the island in the game's own world:** cold, the size and distance this
  plan says, renamed with no dice, nothing else in the world moved
  (`tools/world-baseline.json`), not a port, a landmark, a refit fitting's
  island or a flower that clashes;
- **the climb:** the level within `ASHORE.design`, and the test climber from
  the beach to the plateau's lantern and to the flower;
- **every throw has a way out:** from every spot on the plateau, a runner
  reacting 0.35 s late can leave a splash in time; every fan leaves a gap
  reachable in time; every roller can be jumped or stepped round; none needs
  leaving the plateau;
- **a hit is safe:** a knock from any throw, anywhere on the plateau, never
  lands you over the rim, on a stake, in a rock or on the path;
- **the test runner** (`yetiPilot`, reacting 0.35 s late, untying just after
  a throw lands) frees him with at most two hits, at 30, 60 and 144 frames a
  second; one standing still is knocked out; one untying knots as fast as
  it can without looking is knocked out at least nine times in ten;
- **the ropes:** every taut rope can be hopped where the inner ring crosses
  it (over `stepUp`, under `design.jumpUp`), and the outer ring has nothing
  to hop;
- **saves:** an old save loads with `stage: 'none'`; `freed` survives a wreck
  and a reload; the quest is never stale;
- every line in `yeti-text.js` is used and every key it asks for exists; the
  flag is in the Tailor's list; the card has a picture; Grandma has a line.

`music` covers the new cue like any other.

**Debug:** `tidewake.debug.yeti(at?)`: ashore on the island, at `'beach'`,
`'plateau'` (by the lantern, him angry) or with `knots: n` already untied;
`debug.yeti('freed')` skips to after. **Gallery:** a `yeti` subject (him
sitting tangled, winding up, throwing, standing, waving; the net and ropes
taut and slack; a snowball, its shadow and its splash) and a sheet of it
under each light.

### Phase 20 in smaller PRs

Five PRs. The first two, the fight on paper and the island, have shipped
(*Phase 20.1* and *Phase 20.2* in [shipped-plans.md](shipped-plans.md#phase-201-the-yetis-fight-on-paper-shipped),
with their pieces and what they settled); the next two can be built at once,
each tried on the debug island before the real one is wired up; the last
puts them together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 20.1 | `feature/yeti-rules` | **Shipped.** The fight's rules, the plateau's layout, the test runner and the `yeti` check. Nothing in the game changes | — | Opus 5.5, high |
| 20.2 | `feature/yeti-level` | **Shipped.** The island: its place in the world, the climb, the plateau built and drawn plainly; playable from `debug.yeti()` with plain boxes for him and the snowballs | 20.1 | Fable 5.2, high |
| 20.3 | `feature/yeti-art` | The Yeti, the net and ropes, snowballs and splashes, the explorer's poses, the gallery subject | 20.1 | Fable 5.2, high |
| 20.4 | `feature/yeti-sound` | The `yeti` cue and its two stings, the wail (near and far), snowball sounds; measured in the jukebox | — | Fable 5.2, high |
| 20.5 | `feature/yeti` | Together: the rumour, the wail at sea, the arena camera, the mittens, the freeing, the reward, the save, feel on a phone, the docs | 20.2, 20.3, 20.4; the text approved | Fable 5.2, high |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**Before any of it: the words** (to approve first, as the eruption's were)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `docs/yeti-text.md`: the Old Salt's rumour, the hunters, the prompts, the knock-out, the freeing, the card, the keepsake's card, Grandma's line. About 25 lines | Fable 5.2, high |

**20.2, the island:** shipped (*Phase 20.2* in
[shipped-plans.md](shipped-plans.md#phase-202-the-yetis-island-shipped)).

**20.3, the look** (gallery work; read every cell of its sheet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The Yeti in the props style: shaggy, white, a blue-grey face, big hands and feet; sitting tangled, scooping, throwing, rolling, standing, waving, loping. Funny, never scary | Fable 5.2, high |
| 2 | The net and the six ropes: taut with a little sag, whipping back slack; the stakes and knots | Fable 5.2, high |
| 3 | Snowballs, their shadow ring, the splash, the great roller, snow on the screen after a hit | Fable 5.2, medium |
| 4 | The explorer's poses in `explorer-yeti.js`: kneeling at a knot, the splat, dazed with stars, the snowball on the head | Fable 5.2, high |
| 5 | The gallery's `yeti` subject and sheet | Sonnet 5.5, medium |

**20.4, the sound** (small; nobody will have heard it)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The wail: one voice, mournful far off, raw near, and the happy call at the end with its answer | Fable 5.2, high |
| 2 | The `yeti` cue in `music/themes.js`: a scampering cold tune, a layer more as knots come off; the stings (freed; knocked out) | Fable 5.2, high |
| 3 | The whoosh, the splat, the rope's whip, his roar and huff | Fable 5.2, medium |
| 4 | `jukebox.measure()`, the `music` check, the note in the PR that nobody has listened | Sonnet 5.5, medium |

**20.5, together** (the one a person has to play)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | **Done in 20.2.** `state.yeti`: `freshState`, `migrate`, `continueGame`, ports; the save lines of the check (`normalizeYeti` in `yeti-rules.js`; nothing reads it yet) | Sonnet 5.5, medium |
| 2 | `yeti.js` and `sea-yeti.js`: the rumour on Frostharbor's board, the search circle, the wail at sea, the hand-in, the figure on the rim | Opus 5.5, high |
| 3 | `ashore/yeti-play.js`: the prompt, untying, the mittens, the knock-out fade, the gentler go, the freeing scene, the record | Opus 5.5, high |
| 4 | `camera.js`: the arena camera, with no cut on reaching the plateau, and at phone sizes | Fable 5.2, high |
| 5 | The flag, its card, the Sightings card, Grandma's line, the chart's footprint (`cosmetics.js`, `ui/landmarks.js`, `home-text.js`); his two honours switched on, if 21.1 is in (*Waiting* in Phase 21) | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: how fair the throws feel, the hop over the ropes, how long a try takes | Fable 5.2, high |
| 7 | The `browser-test` skill's recipe for the island | Sonnet 5.5, medium |
| 8 | Docs: `STATUS.md`, `CLAUDE.md`'s lines, `README.md`'s file list, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- 20.2, 20.3 and 20.4 touch different files, except `tools/check.mjs` (each
  adds to its own lines) and `config.js` (`YETI`: 20.1 owns it).
- 20.4 needs nothing from 20.1 and can start at once.

**Later, maybe:** once he's free, a snowball fight for fun on later
landings (you throw too, he laughs when hit; first to five), and a card for
winning. Not needed for the phase to be done.

**Done when:** Frostharbor's board has the rumour once the ice spikes are
fitted; the wail can be heard and followed at sea; the climb is walked to
the plateau by the test climber; every throw has a way out and every hit is
safe; three hits is a knock-out that costs nothing but the try; the test
runner frees him at every frame rate; he's free, stays free and waves from
the rim; the flag and the gold are paid at Frostharbor; old saves load; and
a person has played it on a phone.

---

## Phase 21: Honours

The game keeps a great many records and shows them in a great many places:
the chart, the journal, the Sightings log, the pressed-flower book, Grandma's
porch, the Tailor's list. Nothing puts them side by side, and nothing says
"you did that" for the things that have no card of their own: charting the
whole sea, opening every chest, bringing five castaways home. This phase adds
**Honours**, the game's achievements: about fifty things worth doing, each
with a name, a line and a stamp, on a page of their own in the journal.

It is a small phase and almost all of it is rules, a save record and a page
of interface, so it is planned to be built by Opus and Sonnet. Fable is asked
for once (the stamps' art, 21.5), and the phase is done without it.

Decisions (open to change):
- **Called Honours**, not achievements: the game already has one (Sable's
  *"Title: Lifeline"* is `honour` in `rival-text.js`), and it is the word a
  harbour would use.
- **Worked out from the save, not counted by a new system**, the way
  Grandma's news is (`NEWS` in `home-news.js`: a key and a `when(d)`). An
  honour is a rule over `game.state`. So an old save has every honour it has
  already earned the day this ships, nothing is missed when it happened
  somewhere the code wasn't listening, and no game system has to learn about
  honours. Only what the save doesn't keep is written down as it happens
  (`noted`, as `home.noted` does for a rogue wave).
- **No stat, as ever.** An honour gates nothing and changes nothing. Three
  rewards at 10, 25 and 40 honours are paints for the ship, and nothing else
  in the game may read the record.
- **Never in the way.** Earning one is a banner (the one a discovery uses)
  and a chime the game already has. No card to dismiss, nothing that stops
  the boat, and none while something is going on (a race, a run, a fight,
  the eruption): it waits.
- **No spoilers.** A story honour shows as a blank stamp until it is earned.
  The ridge walk's is not on the page at all until it is earned, and never
  counts towards a total: nothing in the game may point to it.
- **Once earned, kept.** Spending the gold or losing the ship doesn't take
  one back. They are not lost in a wreck and are saved the moment they are
  earned.
- **No new art for the game, no new music, no new sounds.** Stamps are small
  pictures on the page, one for each group, not one for each honour.
- **A feature brings its honours with it.** After this phase, a PR that adds
  something worth an honour adds the honour (a line in a list, a line of
  text, a line in the check).

### The honours

Fifty-five at first, in six groups, and one that is secret. Four more wait
for Phases 19 and 20. *Reads* is where the answer comes from: a field of the
save that is there today, or **noted** (written down when it happens).
*(hidden)*: a blank stamp until earned. The names and lines here are the
words that ship (`honours-text.js`): change them here before 21.1 starts.

**At sea** (16)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `sea:landfall` | Landfall | Chart an island beyond Port Haven | `discovered` |
| `sea:chart25` | Mapmaker | Chart 25 islands | `discovered`, counted |
| `sea:chartAll` | The whole sea | Chart every island there is | `discovered`, the world |
| `sea:ports` | A berth in every port | Tie up at every port | **noted** on `dock` |
| `sea:km100` | Sea legs | Sail 100 km | `stats.distance`, counted |
| `sea:km250` | A fair wind | Sail 250 km | `stats.distance`, counted |
| `sea:km500` | Blue water | Sail 500 km | `stats.distance`, counted |
| `sea:km1000` | Old salt | Sail 1,000 km | `stats.distance`, counted |
| `sea:km2500` | Shellback | Sail 2,500 km | `stats.distance`, counted |
| `sea:km5000` | Salt in the blood | Sail 5,000 km | `stats.distance`, counted |
| `sea:treasures` | X marks them all | Haul up every treasure on the chart | `treasures`, the world |
| `sea:wreck` | Learned the hard way | Lose a ship | `stats.wrecks` |
| `sea:rogue` | Over the top | Meet a rogue wave | `home.noted['first:rogue']` |
| `sea:shipshape` | Shipshape | Every part of the ship at its best | `upgrades` |
| `sea:anchor` | Fit for any shore | The anchor's last refit | `upgrades.anchor` |
| `sea:storm` | Any port in a storm | Tie up while a storm is blowing | **noted** on `dock` |

**The story** (9, all hidden)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `story:anchor` | His anchor | Fit grandfather's anchor | `story.flags.anchor` |
| `story:journals` | Seven journals | Find all seven | `story.journals` |
| `story:letters` | The letters | Open the chest in his cabin | `story.flags.letters` |
| `story:eruption` | Everybody off | Bring the last boat out of Saltmarsh | `eruption.stage` |
| `story:town` | A bell for New Saltmarsh | Do all five of the refugees' jobs | `eruption.quests` |
| `story:raised` | Off the rock | Raise his ship | `restore.stage` |
| `story:launched` | Down the ways | Launch her | `restore.stage` |
| `story:crew` | All hands | Find all six of his old crew | `home.crew` |
| `story:porch` | Told her everything | Grandma has heard it all | `wardrobe` (her shawl) |

**Captain Sable** (4)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `sable:met` | A red sail | Meet the Redwing | `rival.flags.met` |
| `sable:win` | Pipped | Beat Sable once | `rival.wins` |
| `sable:wins` | Five to the good | Beat Sable five times | `rival.wins`, counted |
| `sable:lifeline` | Lifeline *(hidden)* | Go into the Deep after a rival | `rival.flags.title` |

**Ashore** (10, and the secret one)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `ashore:first` | Boots on the sand | Go ashore on an island | `ashore[id].visited` |
| `ashore:chests10` | Ten lids lifted | Open ten islands' chests | `ashore[id].chest`, counted |
| `ashore:chestsAll` | Every last chest | Open the chest on every island that has one | `ashore[id].chest`, the world |
| `ashore:biomes` | All weathers underfoot | A chest from each kind of island | `ashore[id].chest`, the world |
| `ashore:landmarks` | Five summits | The top of all five landmarks | `wardrobe` (their five hats) |
| `ashore:flowers10` | Pressed | Ten pages in the book | `home.flowers.pressed`, counted |
| `ashore:flowersAll` | The whole book | A page from every kind of island | `home.noted['flowers:all']` |
| `ashore:night` | By lantern light | Open an island's chest at night | **noted** when a chest opens |
| `ashore:idol` | Tumbledown's idol *(hidden)* | Out of the gate ahead of the stone | `ashore[id].run.done` |
| `ashore:idolAll` | And every coin *(hidden)* | The idol and every coin in one run | `ashore[id].run.all` |
| `ridge` | Above the clouds *(secret)* | Tell of the walk | `quests.reports.ridge` |

**The living sea** (8)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `life:first` | Something out there | Your first sighting | `sightings.seen` |
| `life:log` | The full log | See every kind in the log | `sightings.seen`, `LOG` |
| `life:whales` | Friend of whales | Five whales | `sightings.seen.whale.n`, counted |
| `life:ghost` | Third time, no fright | The ghost ship three times | `sightings.seen.ghostShip.n`, counted |
| `life:aurora` | Lights in the north | The northern lights | `sightings.seen.aurora` |
| `life:rescue` | Five brought home | Carry five castaways to their ports | `sightings.rescue.saved`, counted |
| `life:penpal` | Pen and paper *(hidden)* | Meet the one who wrote back | `sightings.penpal.stage` |
| `life:reports` | Word gets round | Tell eight ports what you saw | `quests.reports`, counted |

**In port** (8)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `port:jobs10` | Odd jobs | Hand in ten jobs from the boards | **noted** (a tally) |
| `port:jobs50` | Dependable | Hand in fifty | **noted** (a tally) |
| `port:purse` | A full purse | 10,000 gold banked at once | `banked` |
| `port:wardrobe` | Dressed for it | Own twenty things to wear | `wardrobe`, counted |
| `port:paint` | A fresh coat | Buy something at the paint yard | `paints` |
| `port:cheer` | A cheer from the quay | Fire a rocket a port can see | `fireworks.cheered` |
| `port:cheerAll` | Every harbour lit | A cheer from every port | `fireworks.cheered`, the world |
| `port:finale` | The grand finale | Set one off | `home.noted['first:finale']` |

**Waiting** (written in 21.1 with `waits`, so they are not shown, counted or
checked for a way to earn them until their phase is in):

| Id | Name | Earned by | Waits for |
| --- | --- | --- | --- |
| `frost:avalanche` | Out between the horns | Outrun the avalanche | 19.5 (`ashore[id].run.done`) |
| `frost:all` | Powder and gold | Every coin in one run | 19.5 (`run.all`) |
| `yeti:freed` | Six knots | Free the Yeti *(hidden)* | 20.5 (`yeti.stage`) |
| `yeti:clean` | Not a snowflake on you | Free him without being hit *(hidden)* | 20.5 (`yeti.best`) |

- **Counted** honours show how far along you are (*"17 of 25"*). The numbers
  are `HONOURS` in `config.js`.
- **Six distances, a ladder:** 100, 250, 500, 1,000, 2,500 and 5,000 km
  (`HONOURS.km`; `stats.distance` is in metres). The one measure there is:
  a long game on day 69 has sailed about 1,000 km, about 15 km a day (a
  day is 12 minutes, and the boat makes about 15 m/s before her sails are
  bettered). So *Sea legs* comes in the first week, *Old salt* is where a
  long game stands today, and the last two are for whoever keeps sailing
  (day 170 or so, and day 350). Each rung's bar runs from the rung before
  it, so the next one never looks nearly done the moment the last is
  earned. 21.1 reads a real save's figure before settling the numbers.
- **"The world"** means a total taken from the game's own world, not a number
  typed in: how many islands, ports, treasures and chests there are, and
  which biome an island is. When Phase 18 or anything else changes the
  world, the honours follow.
- **Chests, not coins:** an island's level can change (`lv`, Phase 18), and
  then its coins start fresh while its chest stays opened. So honours count
  chests and never coins.
- **Ports that move:** *A berth in every port* and *Every harbour lit* count
  ports as first laid out (`world.firstPorts`), so the camp on Saffron Reach
  counts as Saltmarsh and nobody has to have docked there before the
  mountain woke.
- **An old save gets what it can prove.** Five honours are noted from the
  day this ships and start from nothing on an old save: *A berth in every
  port*, *Any port in a storm*, *By lantern light*, and the two tallies of
  jobs (the save's `quests.done` also holds offers turned down, so it can't
  be counted). 21.1 looks for a record that can stand in for each before
  settling for that.

### Earning one

- **When it's looked at:** the game's side listens to the events the game
  already announces (`dock`, `setSail`, `discover`, `haul`, `wreck`,
  `upgrade`, `cosmetic`, `paint`, `outfit`, `pickup`, `sighting`, `rogue`,
  `finale`, `restore`, `flower`, `crew`), and on any of them marks the
  record to be looked over. The look itself (every rule, once) happens at
  most once a frame, and also on stepping back aboard and on opening the
  journal. Fifty rules over a save is nothing; none runs every frame.
- **The banner:** *"Honour: Mapmaker"* with its line under it, by
  `ui.banner`, which already queues. One at a time, and a chime the game
  has.
- **Not now:** nothing shows while the ship is going down, a story card is
  up, or a race with Sable, a boulder run, the Yeti's fight or the
  eruption's trips are on. It is earned and saved at once and the banner
  waits (`canShow`, pure).
- **The journal's tab** gets a dot until the page has been opened.
- **Rewards**, when the count reaches them, by the paint yard's own rule for
  things earned by playing (`earn` in `paints.js`, a new rule that reads the
  count). All three are data, in patterns the yard already draws:

| At | Reward |
| --- | --- |
| 10 | `flag:honours`, a swallow-tailed pennant in blue with a gold band |
| 25 | `cloth:honours`, sail cloth that fades from deep blue at the foot to gold at the head |
| 40 | `paint:gilt`, gold leaf for the hull, the trim or the deck |

  Nothing for all of them but a line on the page (*"Every honour there is.
  For now."*): the last few are long, and no reward should hang on them.
- **An old save** (and any save that loads with honours it has earned but
  not been given, as when a later phase adds some): they are entered
  quietly, with no banners, and the first time you are at the helm one
  banner says how many: *"Honours: 23 already yours"*. Their day is left
  blank (*"before the page was kept"*). Rewards due are given with it.

### The page

A tab in the journal (`J`), after Sightings: **Honours**.

- **The head:** *"23 of 55"*, and what the next reward is and how far off.
- **The list,** group by group, as the Sightings tab is a list: a stamp, the
  name, the line, and on the right the day it was earned, or how far along a
  counted one is (a thin bar and *"17 of 25"*). One column on a phone held
  upright.
- **Earned** is in full colour; **not yet** is pale, with its name and line
  showing, so the page says what there is to do.
- **Hidden** and not yet earned: a blank stamp, *"Not yet"*, no line.
- **Secret** and not yet earned: not there, and not in *"of 55"*.
- **Waiting:** not there.
- **Stamps:** one for each group (an anchor, a book, a red sail, a boot, a
  whale's tail, a lantern), inked like a rubber stamp, a little crooked.
  21.3 ships them plain (the group's first letter in a ring); 21.5 draws
  them.

### How it's built

```
src/
  honours-rules.js   the list (id, group, when, count, hidden, secret, waits,
                     proof), earned and progress, the rewards, what an old
                     save has, when a banner may show (pure)
  honours-text.js    every name and line, the groups, the banner, the page's
                     words (pure)
  honours.js         the game's side (game.honours): the events, what is
                     noted, the look, the queue and the banner, the rewards
  ui/honours.js      the journal's Honours tab (mixed into UI)
  ui/icons.js        HONOUR_ART: the stamps
  config.js          HONOURS (the numbers above)
```

- **An honour** is `{ id, group, when(d, W), count?(d, W), hidden?, secret?,
  waits?, proof(d, W) }`. `d` is a save or `game.state`; `W` is the few
  facts about the world an honour needs (`honourFacts(world)`: counts of
  islands, ports, treasures and chests, each island's biome), made once by
  the game and, in the check, from `realWorld()`. `count` returns `{ n, of }`
  for the bar. `proof` is the smallest change to a fresh save that earns it:
  the check's proof that it can be earned, and what `debug.honour(id)` does.
- **`honours-rules.js` and `honours-text.js` are pure** and join the list in
  `CLAUDE.md`. `home-news.js` already has the helpers this needs (`seen`,
  `journal`, `walk`, `noted`); share them, don't copy them.
- **`paints.js`** gets the three rewards and one rule in `RULES`.
- **`world.movePort()`** needs nothing: what is noted about ports is keyed
  by `firstPorts`.
- **Nothing else changes.** No game system calls into honours; honours
  listen.

### Saves

`state.honours = { got, noted, tally, fresh, caught }`:
- `got`: `{ [id]: day }`, what has been earned and when (0: before the page
  was kept);
- `noted`: `{ [key]: day }`, what happened that the save keeps nowhere else
  (`storm`, `night`, `port:<n>`);
- `tally`: `{ [key]: n }`, counts kept from now on (`jobs`);
- `fresh`: ids earned since the page was last opened (the tab's dot);
- `caught`: how many were entered quietly and not yet told of.

Added in `freshState()`, defaulted in `migrate()` (old saves: empty, and the
first look fills `got`), copied in `continueGame()` and written in
`knowledge()`, with the things that persist the moment they happen.
`blankHonours` and `normalizeHonours` are in `honours-rules.js`.

### Checks and tools

An `honours` group in `tools/check.mjs`:
- every honour has an id of its own, a group, a name and a line, and its
  group a stamp; every line in `honours-text.js` is used;
- **a fresh save has none**; each honour's `proof` earns it; a save with
  everything done in the game's own world earns every one that isn't
  waiting, so no number asks for more than the world holds (25 islands, ten
  chests, a chest from every landable biome, every port);
- counted honours never show more than their total, and one that is earned
  stays earned when its rule stops holding (the gold spent);
- **an old save:** no record gives everything it can prove, no banners, one
  count; a record from before a new honour existed gains it quietly;
- **the secret stays one:** not in the list, the count or the total until
  earned, and no other line of text names it; hidden ones give no name or
  line until earned; waiting ones appear nowhere;
- **the rewards** are real entries in the paint yard's catalogue, each given
  once, at counts the honours can reach;
- **nothing else reads it:** `state.honours` is named only in the honours
  files, the save and `paints.js`'s one rule;
- **ids are for good:** `tools/honours-ids.json` lists every id that has
  shipped, and none may go missing or change;
- saves: an old save loads with an empty record; `got` survives a wreck and
  a reload; `canShow` is false through a wreck, a card, a race, a run, the
  fight and the eruption's trips.

**Debug:** `tidewake.debug.honours()` prints the table (earned, how far
along, what it reads); `debug.honour(id)` earns one by its proof, banner
and all; `debug.honours('reset')` empties the record. **No gallery subject**
(it is a page, not a model): the `browser-test` skill gets a recipe that
opens the tab at desktop and phone sizes, earns one of each kind, and loads
an old save.

### Phase 21 in smaller PRs

Five PRs, four of them without Fable. The first is the rules on paper; the
next two can be built at once, because one is the game's side and the other
is the page and both only read 21.1; the fourth puts them together; the
fifth is the art, and can wait as long as it likes.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 21.1 | `feature/honours-rules` | The list, the rules, the words, the save's record, the `honours` check. Nothing in the game changes | — | Opus 5.5, high |
| 21.2 | `feature/honours-play` | The game's side: earned as you play, the banner, the rewards, an old save's count, `debug.honours` | 21.1 | Opus 5.5, high |
| 21.3 | `feature/honours-page` | The journal's tab, with plain stamps, at desktop and phone sizes | 21.1 | Opus 5.5, medium |
| 21.4 | `feature/honours` | Together: the tab's dot, a pass in the browser, the recipe, the docs | 21.2, 21.3 | Sonnet 5.5, medium |
| 21.5 | `feature/honours-stamps` | The six stamps drawn, and the stamp on the banner | 21.3 | Fable 5.2, medium |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**21.1, the rules on paper** (all in Node; nothing to look at)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Every field in *Reads* above confirmed against the code, and a stand-in found (or not) for each **noted** one; the six distances set against a real save's `stats.distance` and day; what changed, written back into this plan | Opus 5.5, high |
| 2 | `honours-rules.js`: the list with `when`, `count` and `proof`; `honourFacts`'s shape; `earned`, `progress`, `rewardsDue`, `canShow` | Opus 5.5, high |
| 3 | `honours-text.js` from the tables above; `HONOURS` in `config.js` | Sonnet 5.5, medium |
| 4 | `state.honours`: `blankHonours`, `normalizeHonours`, `freshState`, `migrate`, `continueGame`, `knowledge` | Sonnet 5.5, medium |
| 5 | The `honours` check and `tools/honours-ids.json`; the finished save built from `realWorld()` | Opus 5.5, high |

**21.2, the game's side** (driven from the console; no page yet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `honours.js`: the events, the look once a frame, entering what is earned, saving at once | Opus 5.5, high |
| 2 | What is noted and tallied: ports docked at, a dock in a storm, a chest at night, jobs handed in | Opus 5.5, medium |
| 3 | The queue and the banner, held back by `canShow`; the chime | Opus 5.5, medium |
| 4 | The three rewards in `paints.js` and their rule; given once, with a line | Sonnet 5.5, medium |
| 5 | An old save: entered quietly, one banner with the count | Opus 5.5, medium |
| 6 | `debug.honours()`, `debug.honour(id)`, `debug.honours('reset')` | Sonnet 5.5, medium |

**21.3, the page** (interface; looked at in the browser, not the gallery)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `ui/honours.js` on the pattern of `ui/sightings.js`: the head, the groups, the rows, the bar, the day; hidden, secret and waiting ones as *The page* says | Opus 5.5, medium |
| 2 | The tab in the journal and its styles (`index.html`, `ui/port.js`); one column on a phone held upright; keys and a gamepad move through it as they do the other tabs | Opus 5.5, medium |
| 3 | Plain stamps in `ui/icons.js` (`HONOUR_ART`: a ring and a letter), earned and pale | Sonnet 5.5, medium |
| 4 | Screenshots at desktop and phone sizes from made-up records (none, some, all), read and left on the PR | Sonnet 5.5, medium |

**21.4, together** (short)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The tab's dot from `fresh`, cleared when the page opens; the page redrawn when one is earned while it is open | Sonnet 5.5, medium |
| 2 | In the browser at desktop and phone sizes: earn one at sea, one ashore and one in port; a banner that waits out a race; an old save's count; nothing in the console | Sonnet 5.5, medium |
| 3 | The `browser-test` skill's recipe | Sonnet 5.5, medium |
| 4 | Docs: `STATUS.md`, `CLAUDE.md`'s lines (`game.honours`, the pure modules, "a feature brings its honours"), `README.md`'s file list, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

**21.5, the stamps** (the only piece for Fable; not needed for the phase to
be done)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Six stamps in the chart's style in `ui/icons.js`, inked and a little crooked, earned and pale, read at the size of a row on a phone; the same stamp on the banner | Fable 5.2, medium |

- 21.2 and 21.3 touch different files: 21.2 has `honours.js`, `game.js`,
  `main.js`, `debug.js` and `paints.js`; 21.3 has `ui/honours.js`, `ui.js`,
  `ui/port.js`, `ui/icons.js` and `index.html`. `honours-rules.js`,
  `honours-text.js`, `config.js`, `save.js` and the check are 21.1's.
- Phases 19 and 20: whichever lands second switches on the four waiting
  honours (drop `waits`, add the id to `tools/honours-ids.json`). It is one
  of the pieces of 19.5 and 20.5.
- If usage is short, 21.1 to 21.4 are the whole feature. 21.5 changes six
  small pictures.

**Later, maybe:** a figurehead for every honour (art, so Fable); Grandma
saying something about the page; Sable having a tally of their own to tease
you with. Not needed for the phase to be done.

**Done when:** the journal has an Honours page; an old save opens it to find
what it has already done, with one banner and no flood; playing earns the
rest, each with a banner that never gets in the way; the three paints turn
up at the paint yard at 10, 25 and 40; the story's are blank until earned
and the ridge walk's can't be seen at all; nothing in the game is easier,
harder or locked because of any of it; and the check proves every one can be
earned in the game's own world.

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
| P18 | 18.4 and 18.5c (18.1 to 18.3 shipped, 18.5a and 18.5b built): see *Phase 18 in smaller PRs* | 17.1 to 17.3, done |
| P19 | 19.3 to 19.5 (19.1 and 19.2 shipped): see *Phase 19 in smaller PRs* | 17.4 (the run, done) and Frostspire (4.11, done) |
| P20 | 20.2 to 20.5 (20.1 shipped): see *Phase 20 in smaller PRs* | the ice spikes (refit 4), 17.1 (ladders), 4.12 (`knock`), all done |
| P21 | 21.1 to 21.5: see *Phase 21 in smaller PRs* | nothing: it reads what is already saved |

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
- **Port islands:** should ports be explorable towns later? That's out of
  scope here. Ports stay menus.
- **Event frequency:** too many events make them wallpaper. Start rare,
  then tune from playtests.
- **Rough water that punishes more than it thrills:** a wreck in the Reach
  means a long sail back from port. If playtests find it frustrating, lower
  the rogue waves' damage first, and keep the look and the swell.
- **One weather for the world:** a storm that starts while you're far out
  is still blowing when you sail home, until home waters break it up. If
  that reads as odd, the next step is a storm front with a position, which
  is a much bigger change.
- **Restoration pricing:** the late-game income is a guess today. If the
  restoration takes too long, players stop before the launch, which is the
  best part. Measure income first, and keep the total within an evening or
  two of play.
- **Shapes that only read from above** (Phase 11 is built, but nobody has
  judged this in play): from the deck, a crescent is mostly a long hill. If
  shaped islands don't feel different at sea, lean on height (taper the peak
  along the shape) and on the signature touches before adding more forms.
- **Music nobody has heard:** Claude can measure a cue but not hear it,
  so every theme needs a listen on real speakers before it ships. Budget
  for listening sessions in the jukebox, and expect a round of changes per
  theme.
- **Music that wears thin:** long sails hear the same cue for minutes. If
  it starts to grate, add more rest (bed only) before adding more tunes.
- **An eruption that punishes more than it thrills:** three trips under
  fire is long. If playtests find it a slog, cut the empty run back short
  (start the next trip's boarding from mid-channel) before cutting a trip,
  and lower what a direct hit costs before lowering how many fall.
- **A town nobody can walk in:** a full town invites landing. Ports stay
  menus in this phase; if the towns make that feel like a locked door,
  that is the argument for explorable ports later, not a reason to build
  smaller towns.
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
- **Names:** the Yeti's island and the hunters are working names, and so is
  the flag. The honours' names are a first draft.
Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
