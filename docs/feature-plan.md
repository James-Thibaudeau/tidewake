# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 13: the mountain wakes (13.3, Old Saltmarsh: the level, the
  refugees' quests, the new town growing back);
- Phases 15, 16 and 17 have shipped: their sections point to the designs;
- Phase 18: a level of its own for every ordinary island (the plans for
  round islands, set pieces, and which moves each island is about);
- Phase 19: the avalanche on Frostspire (the ice slide becomes a run: you
  slide round the mountain with the snow behind you);
- Phase 20: the wailing in the north (a rumour on Frostharbor's board, a
  Yeti tangled in ropes on a plateau, and untying him under a hail of
  snowballs);
- the Sightings log as a list (a row a kind, a small picture beside a few
  words, and the full card on a click);
- the platforming ideas not yet tried, and what is left of the gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md).
The designs of everything that has shipped (phases 0–12, 15, 16 and 17, and the
shipped parts of 13, 14 and 18, the ridge walk, the first platforming
improvements and the gallery) are in [shipped-plans.md](shipped-plans.md).
When a piece ships, move its design there in the same PR.

---

## Phase 13: The mountain wakes (the eruption)

13.1 (Saltmarsh's mountain) and 13.2 (the call, the three trips under fire,
the beach, the port moved to a camp on Saffron Reach) have shipped. Their
design (the decisions, where and when, the call, the evacuation, damage by
hull, the aftermath at sea, the music) is *Phase 13.1 and 13.2* in
[shipped-plans.md](shipped-plans.md#phase-131-and-132-the-mountain-wakes-the-eruption).
What is left is 13.3, Old Saltmarsh: the old island as a level, the
refugees' quests, and the new town growing back.

### The new town grows

**The new port works from the first day**: Quest Board, repairs,
shipwright, tailor. Ports are menus, so nothing is held back. What
grows is the look, and **it is never finished**: New Saltmarsh is a
town going up for as long as the game lasts.

| Refugees' quests done | What you see from the sea |
| --- | --- |
| 0–1 | A camp: tents, cook fires, the fishing jetty, stacks of salvaged timber. Four posts mark where the bell tower will stand |
| 2 | Gardens dug behind the camp; the first house frames; the tower's first stage, in scaffolding |
| 3–4 | The first finished houses among the frames; a crane on the quay; the tower at its full height, scaffolded, its belfry empty |
| 5 | The bell hangs in the tower, **still in its scaffolding**, and rings when you dock. About half the houses are finished; the rest are frames, with ladders, timber and a few tents still standing |

- The last look is where it stays. No quest and no passing of days
  takes the scaffolding down.
- At night: lit windows in the finished houses, lanterns hung on the
  scaffolding, and the camp's fires.

### Old Saltmarsh, the level

Once the old island is volcanic, it is landed on like any volcanic
island: with the **tempered chain** (refit 3). That is the refit of
chapter VI, so the eruption gives a second reason to earn it, and the
refugees' quests open at the same time as Mount Cinderhorn.

- It is a **generated volcanic level** (4.8: lava, crumbling basalt,
  steam vents), not a hand-built landmark, with a few pieces of its own
  in `ashore/modules.js`: the old dock as the landing, roofs half under
  ash to hop across, the stump of the bell tower, the market square
  split by a lava stream.
- Before the tempered chain, the landing line is its own: *"Still too
  hot to land. The shipwright may know a way."*
- The test climber walks it to the top, like every other level.

### The refugees' quests

Retrieve quests (built in 4.0) on New Saltmarsh's board, under their own
heading. The item is only on the island while its quest is active, rides
in the hold, and goes back to the island if you are wrecked. One at a
time, each further up the level than the last.

| # | Quest | Where on Old Saltmarsh | Needs | Reward |
| --- | --- | --- | --- | --- |
| 1 | **What floats**: fish the town's crates out of the channel | At sea, five pickups | Nothing: open the day after | Gold |
| 2 | **The seed box**, for the new gardens | The first houses above the dock | Tempered chain | Gold; gardens at the new port |
| 3 | **The harbourmaster's charts** | The harbour office, across the lava stream | Quest 2 | Gold; an uncharted island is revealed (the map-fragment variant); the town grows |
| 4 | **The shipwright's tools** | The yard, along the crumbling basalt | Quest 3 | Gold; a paint for the paint yard (suggested: cinder black) |
| 5 | **The bell** | The tower's stump, near the top, by steam vent | Quest 4 | No gold. The bell is hung in the scaffolded tower; the port rings it when you dock. The town has its voice back, and goes on building |

- Quest 1 needs no landing, so there is something to do for the town on
  day one, before the tempered chain.
- **Later, maybe:** Sable is on the island for the bell and you bring it
  down together (`LandRace` with a new kind where finds are shared, not
  raced). Not needed for the phase to be done.

### Saves

`state.eruption = { stage, trip, you, sable, quests }`:
- `stage`: `none` → `omen` → `called` → `run` → `done`;
- `trip`: 1–3 during the run;
- `you`, `sable`: how many each carried;
- `quests`: how many of the refugees' quests are done (the town's look).

Added in `freshState()`, defaulted in `migrate()`, copied in
`continueGame()` and written at ports, as usual. The run itself is
remembered by `saveVoyage()`. `applyEruption()` runs on load, before
anything asks the world for its ports.

### Modules

```
src/
  eruption-rules.js   pure: the trips, where fireballs are aimed, the gap in a
                      volley, what a hit costs by hull and keel
  eruption.js         the event: stages, boarding, the count, fireballs, the
                      great wave, the fade if the hull runs out, the free repair
  eruption-text.js    every line: the call, the town, the beach, the quests
  rival.js            the gate before Dismasted; the Redwing's shuttle; the mast
  rival-text.js       Sable's hails, in a rival set and a friend set
  sea-zones.js        the `ashfall` zone and its strength
  world.js            Saltmarsh's peak, both docks, applyEruption(), the camp
  config.js           ERUPTION
```

`eruption-rules.js` and `eruption-text.js` join the list of pure modules.

### Checks and tools

- **`tools/check.mjs`** gets an `eruption` group:
  - every volley, at every trip, leaves a gap the slowest rudder can
    reach in the warning time, loaded;
  - the damage table: shares fall with hull tier, never by more than 30%;
  - the two islands are where this plan says, far enough apart, and
    clear of rough water, home waters and the landmarks;
  - Saffron Reach is not the relic scramble's island, a refit fitting's
    island or an active quest's target when the eruption opens (or the
    event waits);
  - a save from before loads with `eruption.stage === 'none'`, and a
    `done` save has its port-keyed state on island 71;
  - the `seazones` rule "every rough zone has a port within 2,000u"
    still holds for the Cinder Rip with the port moved (it is nearer).
- **Debug:** `tidewake.debug.eruption('omen' | 'call' | 1 | 2 | 3 |
  'done')` jumps to a stage beside the dock; `debug.evacuate({ badly:
  true })` is the test pilot: it sails the whole run and says what each
  trip cost and to what.
- **Gallery:** a subject `eruption` (`trip: 0–3`, and `after: true` for
  Old Saltmarsh), the new port's four looks, and a sheet of all of them
  under each light. The ash sky is judged there, not in the game.

### Phase 13 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 13.1 | (done, #75) | **Shipped.** Saltmarsh's mountain and its omens; both docks; `eruption-rules.js`, `ERUPTION` and the `eruption` check. Nothing erupts yet | — |
| 13.2 | `feature/eruption` | **Shipped.** The call, Sable, the three trips, fireballs, the `ashfall` zone, the great wave, the damage targets and the test pilot, the beach, the free repair, the port moved to a camp on Saffron Reach, the old island burning at sea (not yet landable), the music and sounds | 13.1, 4.9 (the volcano's sea art), the text (approved 2026-11-30, `docs/eruption-text.md`) |
| 13.3 | `feature/old-saltmarsh` | Old Saltmarsh as a level with its town pieces; the five refugees' quests; the new town growing | 13.2 |

13.2 is the big one and can't sensibly be split: a run without its
aftermath leaves the world half changed.

**Done when:** the call reaches a player wherever they are and waits for
them; the three trips feel worse each time and the test pilot hits the
damage targets; sinking never loses the town, gold or cargo; the hull is
repaired free at the end; the port is on Saffron Reach in every system
that knows about ports, in new saves and old; Old Saltmarsh can be landed
on with the tempered chain and climbed; the refugees' quests can all be
finished and the town shows it; and Sable's later chapters remember it.

---

## Phase 15: Coming home

Shipped: Grandma's porch, the pressed-flower book and the old crew. The
phase's design (its rules for all three, saves, modules, checks) and each
part's design and *As built* notes are *Phase 15* to *Phase 15.3* in
[shipped-plans.md](shipped-plans.md#phase-15-coming-home).

### Phase 15 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 15.1 | `feature/grandmas-porch` | **Shipped.** The Grandma tab, the news and its lines, the gifts, the lamp in the window, her wave from the pier, old saves | — |
| 15.2 | `feature/pressed-flowers` | **Shipped.** Flowers on every landable island and landmark, picking, pressing at home, the book's page, the chart's marks, the rewards | 15.1 (her cards about the book) |
| 15.3 | `feature/old-crew` | **Shipped.** Grandma's cards, the six crew and their favours, *The Crew* page, their keepsakes. The launch part waits for 10.4 | 15.1; the epilogue (done) |

- 15.2 and 15.3 can be built at once, each after 15.1.
- 15.1 is mostly writing: about 45 lines, the voice to settle first.

**Done when:** coming home to Port Haven always has something waiting;
Grandma has a line for everything the game lets you do; every landable
island grows a flower that the test climber can reach; the book fills one
page at a time; the six crew are found, helped and heard, and stand on his
ship's deck; and nothing in the phase changes a stat.

---

## Phase 16: More of the living sea

Three new things for the Phase 7 director to roll, all three shipped. Each fills a gap: the
cold north has little to see at night, the sea has no people in trouble to
help, and a note in a bottle has been asking for an answer since Phase 7.

As with every event: one thing at a time, rolled by the director with its
own dice, nothing about a live event is saved, and each one gets a card in
the Sightings log and a line on Grandma's porch (15.1).

### The northern lights

Shipped in 16.1: curtains of green and violet over the cold north on a clear
night, green on the water under them, a celesta over the night's music, a
report for a naturalist and a sail cloth for the third night. The design and
how the build differs are in
[shipped-plans.md](shipped-plans.md#phase-161-the-northern-lights).

### A castaway on a sandbar

Shipped in 16.2: somebody waving from a sandbar, taken aboard and carried
home, with a fishing boat for anybody you leave. The design and how the build
differs are in
[shipped-plans.md](shipped-plans.md#phase-162-a-castaway-on-a-sandbar).

### Pen pal

Shipped in 16.3: write back to the note in the bottle, six answers from a
child at Lanternfall, a meeting at the top of the lantern stair after dark, and
their crayon drawing of your ship as a flag. The design and how the build
differs are in
[shipped-plans.md](shipped-plans.md#phase-163-the-pen-pal).

### Phase 16 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 16.1 | `feature/northern-lights` | **Shipped.** The aurora: the event, the sky, the sea's tint, the music layer, the report, the earned paint | — |
| 16.2 | `feature/castaways` | **Shipped.** The sandbar, the castaways and carrying them home, the fishing boat, the rewards | — |
| 16.3 | `feature/pen-pal` | **Shipped.** The note moved first, writing back, the answers, the meeting at Lanternfall, the earned flag | 15.1 (the news keys it offers to write about) |

- Grandma's lines for all three are written in 15.1's text. The lights' line
  went live with 16.1, the castaway's with 16.2 and the pen pal's with 16.3.

**Done when:** the cold north at night has something to see; there's
someone at sea to help, and nobody is ever left; the note in the bottle gets
an answer, and you meet who wrote it; each is in the Sightings log; and the
director still sends one thing at a time.

---

## Phase 17: More ways to move ashore

Shipped: ladders, boulders to push, vines, outrunning the boulder, and
Tumbledown Key, a jungle ruin that uses all four. The phase's design (its
rules for all four, what it touches, saves, checks) and each part's design
and *As built* notes are *Phase 17* to *Phase 17.5* in
[shipped-plans.md](shipped-plans.md#phase-17-more-ways-to-move-ashore).
Putting them on the ordinary islands is Phase 18's job.

### Phase 17 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 17.1 | `feature/ladders` | **Shipped.** Ladders for any level, the camera behind you, the poses, the climber's `ladder` step, the test level | — |
| 17.2 | `feature/boulders` | **Shipped.** Boulders for any level: moving colliders, grooves and seats, steps and bridges, basalt into lava, ice blocks; on the test level | 17.1 (the test level) |
| 17.3 | `feature/vines` | **Shipped.** Vines for any level, the side-on camera; on the test level | 17.1 (the test level) |
| 17.4 | `feature/boulder-run` | **Shipped.** The run for any level: the ride, ducking, obstacles, the boulder, its camera, the `run` cue, a test gully reachable from `tidewake.debug` | — |
| 17.5 | `feature/tumbledown` | **Shipped.** Tumbledown Key: the level, its sea view, the idol | 17.1 to 17.4 |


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
[shipped-plans.md](shipped-plans.md). Their moves (vines, boulders,
floes) come with 18.5.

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
- **Old Saltmarsh** (Phase 13) can be a plan of its own, a drowned town
  (roofs, the bell tower, the market split by lava), if Phase 13.3 comes
  after this one. If it comes first, it stays as Phase 13 says, and
  moves to a plan here.
- **Flowers** (Phase 15.2): `placeFlower` goes by a layout's route and
  ground, so it works on any plan. If 15.2 comes first, its check is run
  again over every plan.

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
| 18.3 | `feature/plans-inland` | The plans for round islands: Gorge, Tower, Falls, Sinkhole, Terraces | 18.1; 17.1 to 17.3 |
| 18.4 | `feature/set-pieces` | The set pieces, ashore and at sea, and the chart card's line | 18.1 |
| 18.5 | `feature/island-moves` | Every island's moves, and the spread over the sea; the last pass over which island has what | 18.2, 18.3, 18.4 |

- 18.1 can start before Phase 17 is built; the rest wait for its
  ladders, boulders and vines.
- 18.2, 18.3 and 18.4 can be built at once after 18.1: each plan is a
  file of its own.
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
gain four things a level can ask for, each off by default:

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
| `ashore/run.js` | `tune`, `mouth`, `plunge`, `chaser`; `validateRun` and `runPilot` read them |
| `ashore/slide.js` | A ride can end at the fall's foot and hand over; touched low, it stops there |
| `ashore/frostspire-layout.js` | The trough's path and ground, the horns, obstacles, the run's coins (ids `av-…`, so no saved coin moves), `validateFrostspire` |
| `ashore/gully-layout.js`, `gully.js` | A second test gully, in ice, with a plunge: `tidewake.debug.run('ice')` |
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

Five PRs. The first is the seam and changes nothing you can see; the next
three can be built at once, because the ice gully from 19.1 gives the art
and the score somewhere to be tried before Frostspire's own trough exists;
the last puts them together on the mountain.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 19.1 | `chore/run-kinds` | The seam in `run.js` and `slide.js`; the ice gully; the checks. Nothing in the game changes | — | Opus 5.5, high |
| 19.2 | `feature/avalanche-layout` | Frostspire's trough on paper: path, ground, obstacles, coins, horns, all checked in Node; drawn with the run's plain art | 19.1 | Fable 5.2, high |
| 19.3 | `feature/avalanche-art` | The avalanche, the ice kit, the poses, the gallery subject; seen in the ice gully | 19.1 | Fable 5.2, high |
| 19.4 | `feature/avalanche-score` | The `avalanche` cue, the stings, the sounds; measured in the jukebox | 19.1 | Fable 5.2, high |
| 19.5 | `feature/avalanche` | Together on Frostspire: the game's side, the camera, the keepsake, the chart, tuning by hand, the docs | 19.2, 19.3, 19.4 | Fable 5.2, high |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**19.1, the seam** (the risk is breaking Tumbledown Key)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `run.tune`: every `P.chase` read in `run.js` goes through one merged object; limits that are times stay times | Opus 5.5, high |
| 2 | `run.mouth` in place of `idol`, and no `keep` posts when a run has none | Opus 5.5, medium |
| 3 | `run.plunge`: `SlideRide` first, then the rules, with place, speed and the chaser's lead carried over; `slide.js` ends a ride at the fall's foot | Opus 5.5, high |
| 4 | `run.chaser` on `ctl.run`, for the art to read | Sonnet 5.5, medium |
| 5 | The ice gully: `gully-layout.js` takes a kind; `debug.run('ice')` | Sonnet 5.5, medium |
| 6 | Checks: the ice gully in `run`; Tumbledown Key's and the gully's notes unchanged to the digit | Opus 5.5, high |

**19.2, the trough on paper** (the level design; no art of its own)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The path: off the pool's bank, round the bench, down the lower glacier; the bends' radius against two seconds of sight | Fable 5.2, high |
| 2 | The ground: the trough and its banks in `frostGround`, the horns, the heap's place clear of the camp; the climb's ground untouched | Fable 5.2, high |
| 3 | Obstacles and coins by the second of a clean run, as Tumbledown's are (`Ts(t)`): a gentle first five seconds, the crevasse field and the fork on the north side, a breather before the last bend | Fable 5.2, high |
| 4 | `validateFrostspire`: the walker's rules (crevasses with a way out, 4 m from the way up, nothing shutting the trough) | Opus 5.5, high |
| 5 | The `frostspire` check's new lines; the climber's numbers held | Opus 5.5, high |
| 6 | `ASHORE.avalanche` in `config.js`, first values | Sonnet 5.5, medium |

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
| 5 | The parka's entry and card (`cosmetics.js`, `story-text.js`), the star on the chart (`ui/landmarks.js`), the lines | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: the speed, the steering, how close the snow sits, the first five seconds | Fable 5.2, high |
| 7 | `debug.frostspire(at?)`; the `browser-test` skill's recipe | Sonnet 5.5, medium |
| 8 | Docs: *The ice slide* in `frostspire-level.md` rewritten, `STATUS.md`, `CLAUDE.md`'s lines on the run and the slide, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- If 19.2 finds the bench too tight (see *Risks*), stop there and bring
  the numbers back before 19.5 is started: 19.3 and 19.4 lose nothing by
  it.
- 19.2, 19.3 and 19.4 touch different files, except `config.js`
  (`ASHORE.avalanche`: 19.2 owns it) and `tools/check.mjs` (each adds to
  its own group).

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

A small cold island (radius 60–90 m), within about 1.5 km of Frostharbor and
2 km of nothing that already has a level of its own. Its level, built by
hand in `ashore/yeti-layout.js`:

1. **The beach**, with the whaler's wreck on its side in the shallows (the
   ropes' source, so the story reads from the landing), and grandfather's
   rowboat beside it.
2. **The climb** (about 35 s at a walk, easy tier). Up from the beach in
   three short goes: a path of snow-covered ledges; a ladder (17.1) up a
   rock face with a lantern at its top; a patch of ice to cross and a gust
   or two at the rim. On the way up you find what came loose: a torn net on
   a rock, a crate, the whaler's bell. The wail is louder with every turn.
   The climb is held to the same limits (`ASHORE.design`) as any level.
3. **The plateau**, about 32 m across, nearly flat, with a low bank of snow
   all round its rim. A lantern where the path comes up is the checkpoint.
   In the middle the Yeti sits in the net, six ropes running out from his
   harness to six stakes round the plateau.

```
            stake
       .  -  o  -  .          o  stakes, 11 m from the middle, 60° apart
    o'      /|       'o       ─  taut ropes: from his shoulders (1.4 m up)
   /  ▲   /  |   \    ▲ \        down to the knot (0.3 m up); at 9 m out
  |    \ /   |    \  /   |       they're about 0.5 m off the snow: a hop
  |  -- (Y) -------      |    ▲  three rocks for cover, 2 m tall
  |    / \   |    / \    |    L  the lantern where the path comes up
   \  /   \  |   /   \  /
    o'  ▲   \|  /     'o
       ' -  o  - L
```

**Seen from the sea:** before, nothing on the island but the wreck. After,
a big white figure on the plateau's rim, sometimes waving, now and then
throwing a snowball at nothing.

**A flower:** the cold biome's, on the bank at the plateau's rim, off the
way up (`flower` in the layout, as landmarks do).

### Untying him

- **A knot** is at the foot of each stake. Stand by it and the prompt is
  *"Untie"*. Press it once (no holding: easier on a phone) and you kneel and
  work the knot for **1.2 s**. Move, jump or get hit and it stops; the knot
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
  but 1.2 s is longer than his gap at the end. The way to do it is to read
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
                          fan, hits, knock-out, the gentler go; yetiPilot,
                          the test runner (pure)
  ashore/yeti.js          builds the level
  ashore/yeti-art.js      the Yeti, the net and ropes, stakes, snowballs, the
                          splash, the wreck
  ashore/yeti-play.js     the prompt, untying, the mittens, the knock-out fade,
                          the freeing, the record
  explorer-yeti.js        kneeling at a knot, the splat, dazed with stars
  config.js               YETI (the island, the numbers above)
```

`yeti-text.js`, `ashore/yeti-layout.js` and `ashore/yeti-rules.js` join the
list of pure modules. The level is picked by name in `ashore.js`, beside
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

Five PRs. The first is the fight on paper, checked in Node, and changes
nothing you can see; the next three can be built at once, each tried on the
debug island before the real one is wired up; the last puts them together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 20.1 | `feature/yeti-rules` | The fight's rules, the plateau's layout, the test runner and the `yeti` check. Nothing in the game changes | — | Opus 5.5, high |
| 20.2 | `feature/yeti-level` | The island: its place in the world, the climb, the plateau built and drawn plainly; playable from `debug.yeti()` with plain boxes for him and the snowballs | 20.1 | Fable 5.2, high |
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

**20.1, the fight on paper** (the risk is a fight that isn't fair)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `YETI` in `config.js`: the numbers in this section, first values | Sonnet 5.5, medium |
| 2 | `yeti-layout.js`: the plateau (rim bank, stakes, ropes as lines with heights, rocks, lantern); the climb left as a stub | Opus 5.5, high |
| 3 | `yeti-rules.js`: knots and untying, the stages, aiming (where you are, where you'll be, over cover), fans with a gap, rollers, hits and the knock-out, the gentler go | Opus 5.5, high |
| 4 | `yetiPilot`: the test runner on the real controller, reacting late, hopping ropes, reading the rhythm | Opus 5.5, high |
| 5 | The `yeti` check: a way out of every throw, safe knocks, the pilot at three frame rates, the stander and the masher, the ropes' heights | Opus 5.5, high |

**20.2, the island** (level design; plain art)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Choosing the island in the real world (a cold one near Frostharbor, by this plan's rules), `YETI.was` and the rename in `world.js` | Opus 5.5, medium |
| 2 | The climb in `yeti-layout.js`: the ledges, the ladder, the ice and gusts, the wreck on the beach, what came loose on the way up, the flower | Fable 5.2, high |
| 3 | `ashore/yeti.js`: building it, the ground and rocks in the cold kit, picked by name in `ashore.js`; plain shapes for him and the snowballs | Fable 5.2, medium |
| 4 | The climber's lines in the `yeti` check; the island in the `ladders` and `flowers` lists | Sonnet 5.5, medium |
| 5 | `debug.yeti(at?)` | Sonnet 5.5, medium |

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
| 1 | `state.yeti`: `freshState`, `migrate`, `continueGame`, ports; the save lines of the check | Sonnet 5.5, medium |
| 2 | `yeti.js` and `sea-yeti.js`: the rumour on Frostharbor's board, the search circle, the wail at sea, the hand-in, the figure on the rim | Opus 5.5, high |
| 3 | `ashore/yeti-play.js`: the prompt, untying, the mittens, the knock-out fade, the gentler go, the freeing scene, the record | Opus 5.5, high |
| 4 | `camera.js`: the arena camera, with no cut on reaching the plateau, and at phone sizes | Fable 5.2, high |
| 5 | The flag, its card, the Sightings card, Grandma's line, the chart's footprint (`cosmetics.js`, `ui/landmarks.js`, `home-text.js`) | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: how fair the throws feel, the hop over the ropes, how long a try takes | Fable 5.2, high |
| 7 | The `browser-test` skill's recipe for the island | Sonnet 5.5, medium |
| 8 | Docs: `STATUS.md`, `CLAUDE.md`'s lines, `README.md`'s file list, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- 20.2, 20.3 and 20.4 touch different files, except `tools/check.mjs` (each
  adds to its own lines) and `config.js` (`YETI`: 20.1 owns it).
- 20.4 needs nothing from 20.1 and can start at once.
- If 20.1 finds the fan can't leave a fair gap on a 32 m plateau, widen the
  plateau or drop the fan to two before slowing the throws.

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

## The Sightings log as a list

The Sightings tab (`J`, then *Sightings*) is a grid of big cards, one for
each kind in `LOG` (`sightings.js`): thirteen today, more to come (Phase
20's Yeti adds one). Each card is a 320×170 picture with the name, what it
is, when you first saw it, the count, a milestone and up to three lines of
news under it. At desktop size that is three cards a row and a long scroll;
on a phone it is one card a screen, thirteen screens of it. Finding the one
you want, or seeing at a glance what is still unseen, is hard.

The tab becomes a **list**: a small picture on the left, a few words on the
right, one short row for each kind. A click on a row opens its card at
full size, bigger than today's, over the list.

### The list

- **One row a kind**, in `LOG`'s order as now, so a row never moves when
  something is seen. A secret (the ridge walk) still has no row until it's
  reported (`logKinds`).
- **On the left, the picture**: the same `SIGHTING_ART` drawing, whole and
  scaled down (the 320×170 view box, about 112×60 at desktop size and
  84×45 on a phone), with the card's rounded border.
- **On the right, the words**, at most three lines:
  - the name (`T.name`);
  - the count (`Seen 3 times`, or the kind's own words, as the card has
    them now) and, if the kind has a milestone, how far along it is as a
    small chip (`3 of 5 towards the whale-tail pendant`, today's
    `toGo` words; gold once earned);
  - one line of news, if there is any, cut short with an ellipsis: a port
    that wants to hear about it, the ghost ship's chain, the pen pal's
    step. A gold dot at the row's right edge says there is something to do,
    so it isn't missed when the line is cut.
- **Not yet seen** looks as it does today: the dark shape in place of the
  picture, a dashed grey border, *Not yet seen* (`SIGHTINGS.unseen`) in
  place of the name, dimmed, and the hint under it (two lines at most).
- **A heading** over the list: the intro as now, and how many you have seen
  (`8 of 13 seen`, counting only the rows there are).
- At desktop size the list is two columns (each row about 330 px wide), so
  thirteen rows are seven deep and fit the journal without much scrolling;
  below about 600 px it is one column.
- Rows are buttons: they take focus, Enter opens them, and a hover or focus
  lifts the border as the journal's page list does (`.jList`).

### The full card

- A click on a row (seen or not) opens its card over the list, inside the
  journal sheet: the picture as large as the sheet allows (up to about
  560 px wide at desktop size; the sheet's width less its margins on a
  phone), and under it everything today's card has: the name, what it is,
  when and where you first saw it, the count, the milestone, the news. The
  ghost ship's button to read her captain's log (`GHOST_LOG.read`) lives
  here and only here.
- An unseen card opens too: the big dark shape, *Not yet seen* and the hint.
- **Moving on**: arrows either side (and ← and → on a keyboard; a gamepad
  needs its d-pad's left and right, 14 and 15, added to `gamepad.js`) step to the previous and next card in the
  list's order, unseen ones included, without closing.
- **Closing**: the ✕ in its corner, a click outside the card, or Escape (or
  the gamepad's pause), which closes the card and leaves the journal open;
  a second Escape closes the journal as today. `J` closes the journal, card
  and all.
- Closed, you are back on the list where you were: the list keeps its
  scroll, and the row you opened has focus. Switching tabs or closing the
  journal forgets the open card; the journal opens on the list.

### How it's built

- A new part file, `src/ui/sightings.js`, mixed into `UI` like the rest of
  `src/ui/`, takes `renderSightings` out of `ui/port.js` and splits it in
  three: `sightingInfo(kind)` gathers what a card says (the text, the
  count, the milestone, the news; the code that is in `renderSightings`
  now), `sightingRow(kind)` and `sightingCard(kind)` draw it two ways. The
  row and the card can't disagree because they read the same info.
- The open card is `this.sightingOpen` (a kind, or null), like
  `journalPage`: `renderSightings` draws the list and, if it's set, the
  card over it in the same `journalBody`, so there are no new element ids.
  `journalBody`'s click handler in `ui.js` gets `button[data-sighting]`
  (open), `[data-snext]` (step) and the ✕ and the backdrop (close), as it
  has `data-page` for the story's pages.
- Escape: `game.js` asks `ui.isSightingOpen` before `isJournalOpen`, as it
  does for the story cards and the found card, and the arrow keys are
  taken while the card is open, as the story cards take them.
- The card is `role="dialog"` with a label; focus goes to it on opening
  and back to its row on closing.
- New words in `SIGHTINGS` (`story-text.js`): the heading's count
  (`seenOf`), and labels for the arrows and the ✕. Nothing else in the text
  changes.
- CSS in `style.css` beside today's `.sCard` lines: `.sList`, `.sRow`
  (with `.unseen` as today) and `.sBig`. `.sGrid` goes.
- Nothing is saved; no save changes.

### Checks and tools

- `node tools/check.mjs`: the text keys and element ids as always. A
  line in the Sightings checks that every kind in `LOG` has a name, a hint,
  `about` and a picture (today a missing picture stops the tab opening, as
  the castaway's did).
- In the browser (the `browser-test` skill), with a save that has seen some
  kinds and not others, a milestone part way and one earned, a port's news,
  the ghost ship part way through her chain and the pen pal under way: the
  list and the full card at desktop and phone sizes; every way in and out
  of the card; the ghost log's button from the card; the arrows from the
  first card and the last. Screenshots of the list and a card on the PR.

### In one PR

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| S.1 | `feature/sightings-list` | The list, the full card, the keys, the check's line | — | Sonnet 5.5, medium |

Phase 20's Sightings card (20.5, piece 5) needs nothing from this; whichever
lands second adds its kind the other's way.

**Done when:** the Sightings tab is a list a row a kind; seen and unseen
rows look as the cards do today; a click opens the full card larger than
today's; the arrows, Escape, the ✕ and a click outside all do what they
should; the ghost log can be read from her card; it reads well on a phone;
and the console is clean.

---

## Platforming feel: possible improvements

All seven ideas have shipped: 1–3 (a shadow straight down, a better jump
arc, drawing between physics steps), 4 (forgiveness at ledges), 5 (a
steadier camera in jumps), 6 (dust, a squash on every landing, a buzz on a
phone) and 7 (touch timers, keyboard running, a gamepad). Their design is
in [shipped-plans.md](shipped-plans.md).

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
| P10 | Done (10.1–10.4): *Phase 10* in [shipped-plans.md](shipped-plans.md) | P2b's epilogue and the five landmarks, all done |
| P13 | 13.2 and 13.3: see *Phase 13 in smaller PRs* | P8 (Sable), P9 (zones and rogue waves), 4.8 and 4.9, all done |
| P15 | 15.1 to 15.3: see *Phase 15 in smaller PRs* | — (15.3's launch part waits for 10.4) |
| P16 | 16.1 to 16.3: see *Phase 16 in smaller PRs* | P7 (the director, done); 16.3 needs 15.1 |
| P17 | 17.1 to 17.5: see *Phase 17 in smaller PRs* | — (17.5 needs 17.1 to 17.4) |
| P18 | 18.1 to 18.5: see *Phase 18 in smaller PRs* | 18.1: —; the rest need 17.1 to 17.3 |
| P19 | 19.1 to 19.5: see *Phase 19 in smaller PRs* | 17.4 (the run, done) and Frostspire (4.11, done) |
| P20 | 20.1 to 20.5: see *Phase 20 in smaller PRs* | the ice spikes (refit 4), 17.1 (ladders), 4.12 (`knock`), all done |
| S | S.1: see *The Sightings log as a list* | — |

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
- **A port that moves:** the eruption (Phase 13) is the first change to the
  world that a save has to carry. Anything that remembers a port by its
  island can be left pointing at a volcano. Find them all before building
  the run, and test with a save that has a parcel for Saltmarsh, a wreck
  whose last port was Saltmarsh, and Sable refitting there.
- **An eruption that punishes more than it thrills:** three trips under
  fire is long. If playtests find it a slog, cut the empty run back short
  (start the next trip's boarding from mid-channel) before cutting a trip,
  and lower what a direct hit costs before lowering how many fall.
- **Names:** Old Saltmarsh, New Saltmarsh and the `ashfall` zone are
  working names.
- **Towns that cost frames:** a port is the one place every player sails
  into slowly, again and again, so a stutter there is felt more than
  anywhere. Set the budget from a measurement of today's port before
  drawing a single house, and cut small things (stalls, fences, mullions)
  before cutting houses.
- **Nine towns is a lot of art:** three kits carry most of it, but nine
  features are nine hand-built models. If it runs long, ship 14.2 a port
  at a time; a port with a town and no feature yet is still better than
  five huts. (14.2 shipped its three ports together.)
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
- **A bench too tight for the run** (Phase 19): the bench is 10 m wide and
  the trough 6, on a curve about 26 m in radius. If 19.2 can't keep two
  seconds of sight round it, or 26 s feels short, the choices are a
  slower slide (9 m/s), a second half-turn along the shore between the
  ice stacks, or a wider level. Take them in that order.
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
- **Kneeling while he throws** (Phase 20): a 1.2 s untie against a 1.5 s
  gap is tight by design. If the last two knots turn into luck, shorten the
  untie before widening the gap.
- **Names:** the Yeti's island and the hunters are working names, and so is
  the flag.
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).

Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
