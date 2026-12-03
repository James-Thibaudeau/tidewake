# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 10: restoring grandfather's ship and sailing her (10.3 and 10.4);
- Phase 13: the mountain wakes (13.2 and 13.3);
- Phase 14: port towns (14.4; every town is built, 14.1–14.3: their designs are in shipped-plans.md);
- Phase 15: coming home (Grandma's porch, the pressed-flower book, the old crew);
- Phase 16: more of the living sea (the northern lights, castaways, a pen pal);
- Phase 17: more ways to move ashore (ladders, boulders to push, vines, outrunning a
  boulder, and Tumbledown Key, a level that uses all four);
- Phase 18: a level of its own for every ordinary island (plans that follow
  the island's shape, set pieces, and which moves each island is about);
- the platforming ideas not yet tried, and what is left of the look-dev
  gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md). The designs
of everything that has shipped (phases 0–9, 11 and 12, the paint yard and
fireworks, the town system and the six ports built on it, the ridge walk, the
first platforming improvements and the gallery) are in
[shipped-plans.md](shipped-plans.md). When a piece
ships, move its design there in the same PR.

---

## Phase 10: Things worth buying at the end

Late in the game, gold has nowhere to go. Every upgrade together costs about
23,600, the refits 1,750 and everything at the Tailor about 1,200. After
that, the only thing left to buy is repairs. Meanwhile quests and treasure
keep paying 60–400 a time.

This phase adds three things to spend on, each a different size:
- **Restoring grandfather's ship:** one long project you work towards, with
  a story ending.
- **The paint yard:** your ship's look, bought a piece at a time.
- **Fireworks:** small, repeatable fun.

The paint yard (10.1, [#65](https://github.com/James-Thibaudeau/tidewake/pull/65))
and fireworks (10.2, [#69](https://github.com/James-Thibaudeau/tidewake/pull/69))
have shipped; their designs are in [shipped-plans.md](shipped-plans.md).
What is left is the restoration and his ship.

Rules for all three:
- **Nothing makes the ship stronger.** Upgrades stay the only stats, so the
  sea zones' damage targets (Phase 9) and the story's soft gates still
  hold.
- **What you see is what you paid for.** Every purchase shows on the ship,
  at Port Haven or in the sky.
- **Prices follow measured income.** Before tuning, log the gold earned per
  hour in late-game play. Set the restoration's total at about 5–8 hours of
  that. The numbers below are starting points.

### Restoring grandfather's ship

Grandfather's ship lies wrecked on the rock just past the point, where the
game begins. The epilogue ends with Grandma saying *"Just remember to come
home."* This project lets you bring *him* home: raise his ship, rebuild her
at Port Haven and sail her again.

**When it opens:** after the epilogue (the chest's letters read). The
shipwright at Port Haven brings it up the next time you dock: *"I've been
looking at her from the harbor wall for years. She's not as broken as she
looks."* It is tracked like the refit quest: no side-quest slot, always on
the tracker.

**Stages.** Each stage costs gold at Port Haven's shipwright, and most also
need something brought from out in the world, using the Phase 4 retrieve
mechanic: it waits in a landmark's vault while that stage is active, and is
never lost in a wreck.

| Stage | What happens | Gold | Brought from |
| --- | --- | --- | --- |
| 1. Raise her | Barrels and a salvage crew float her off the rock; she is towed into a slipway beside Port Haven's dock | 2,000 | — |
| 2. Mend the hull | New planks over the broken back; the stern section is joined back on | 4,000 | Oak heartwood from the Elder Grove |
| 3. A new keel | A new keel is laid under her, and she sits upright in the slipway | 4,000 | Iron bolts from Archway Isle's storm cave |
| 4. Step the mast | A new mast and yards; her old figurehead goes back on the bow | 5,000 | Her figurehead, from the Sunken Temple |
| 5. Sails and rigging | Canvas, rope and her flag | 5,000 | Sailcloth from Mount Cinderhorn's traders' cache |
| 6. His cabin | The cabin restored: bunk, chart table, his lamp | 3,000 | His logbook's last page, from Frostspire |
| Launch | The slipway scene (below) | — | — |

About 23,000 in all: roughly what the upgrades cost, spent again on
something that isn't a stat. The items are suggestions, to settle with each
landmark's design. A stage whose landmark isn't walkable yet asks for gold
only.

**Seeing it happen:**
- **At sea:** once raised, the wreck site keeps only its rocks, with a buoy
  where she lay. In the slipway at Port Haven you can see each stage from
  the water as you sail in: bare ribs, a planked hull, the mast, sails
  furled, the cabin lamp lit at night.
- **The walkable wreck** (the first ashore level, `ashore/wreck.js`) is
  only needed before the epilogue, so raising her retires it. The rocks stay
  as a small landing spot with a plaque.
- **Each stage ends** with a short card in the journal's voice, read from
  the cabin: what he wrote about this part of her. The text goes in
  `story-text.js`.
- **Writing rule:** his ship is never named, like the grandparents. The
  nameboard on her stern stays blank. At the launch, Grandma explains why:
  *"He said a name was for a ship that might not come back."*

**The launch:** with stage 6 paid for, the next dock at Port Haven plays a
scene: the harbor gathers, Grandma breaks a bottle on the bow, she slides
down the slipway, and the town sets off fireworks (*Fireworks* in
[shipped-plans.md](shipped-plans.md)). Then you sail
her once round the point at sunset with Grandma aboard, past the rock where
she lay.

**Afterwards: she is yours to sail.**
- At Port Haven's shipwright you can switch between your own ship and his.
  She takes **your current upgrades**, so she is never stronger or weaker.
  The choice is a look and a feeling, not stats.
- Grandma waves from the dock when you sail in on her.

**Her model: bigger and grander than any tier.** She has to look special
next to even a maxed ship.
- **How:** a hull style in `boat/model.js`, built from the wreck's lines
  (`ashore/wreck.js`), made whole. Switching ships swaps the hull style, so
  everything already built on the boat keeps working: the rig, the sails,
  the explorer at the helm, the anchor, the livery and the wake.
- **Size:** `sizeScale` 1.4, against 1.25 for the largest tier (the
  Leviathan Flagship, `SIZE_SCALE` in `boat/parts.js`).
- **Ornate:**
  - a raised stern castle with his cabin's gallery windows, lit at night;
  - carved and gilded scrollwork along the rails and round the stern;
  - her own figurehead, the one brought back from the Sunken Temple;
  - always a bowsprit;
  - a small mizzen mast aft, just for looks;
  - a brass bell by the helm, his lantern at the stern;
  - a long red pennant like his scarf;
  - the pressed-flower emblem from Grandma's book on the mainsail.
- **What stays yours:** your sail tier still sets the sail size and cloth,
  and your upgrades set every stat. The mizzen sail doesn't add speed.
- **Paint:** her default colours are his: dark varnished wood and cream
  trim. The paint yard works on her as on any ship, and each ship keeps its
  own livery. Her figurehead can be swapped like any other.

**What being bigger touches.** `sizeScale` already scales the terrain
probes (`boat.js`), the wake, where the explorer stands, the tow line
(`tow.js`) and how close Sable sails (`rival.js`). So most of it follows by
itself. Check:
- **Tight water:** she is bigger, so narrow gaps are tighter: Archway Isle's
  bay, the sea arch and the reefs. That's a fair trade for the look, but
  every landmark approach and the kraken trench must still be passable.
- **Docks:** she has to fit at every port without poking through the pier.
  Scale the berth offset with `sizeScale` if needed.
- **Camera:** the sailing camera pulls back in proportion, as it should
  already for hull 4–5.
- **Landing and hauling:** distances are measured from the boat's centre,
  so a bigger hull puts its edge closer to the shore. Check that the landing
  and treasure prompts still feel right.
- **Gallery:** `gallery.show({ show: 'ship', hull: 'his', view: 'sail' })`
  and a `his-ship` sheet: every view and every light, beside hull 5 for
  scale.

**Save:** `restore = { stage: 0–7, ship: 'own' | 'his' }`, added the usual
three ways (`freshState()`, `migrate()`, `continueGame()` /
`savePortState()`). Stage 7 means launched.

### Phase 10 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 10.1 | (done, #65) | The paint yard: paints, cloth, emblems, flags, figureheads, earned paints; the crimson dye moved in; gallery sheets | — |
| 10.2 | (done, #69) | Stores, rockets, specials and the finale; the sea flash; Sable's answer | — |
| 10.3 | `feature/restore-ship` | The restoration quest and its six stages at the slipway; the wreck site retired; the stage cards | The epilogue and the five landmarks (all done) |
| 10.4 | `feature/his-ship` | His ship as a hull style (bigger and more ornate than any tier); the launch scene with the town's fireworks; the sail with Grandma; switching ships at Port Haven | 10.2 (done), 10.3 |

**Done when:** a late-game captain has something worth saving up for; the
paint yard's choices show on every hull tier and on his ship; fireworks
work at sea and at anchor, day and night, on Low; his ship is raised,
rebuilt stage by stage in sight of the harbor, launched and sailed; and no
purchase changes a stat.

---

## Phase 13: The mountain wakes (the eruption)

A mid-game set piece. The mountain behind a port town turns out to be a
volcano. You answer the town's call, and so does Sable: for once you sail
on the same side. Between you, you carry the town to the next island in
three trips, each under heavier fire and on a rougher sea. Afterwards the
town rebuilds there, the old island becomes a volcanic level, and the
refugees ask you to fetch what they left behind.

It is the first thing in the game that changes the world for good.

Decisions (open to change):
- **The town is Saltmarsh Harbor**, and it moves to **Saffron Reach**.
  See *Where* below.
- **It belongs to Sable's story**, between the relic scramble and
  *Dismasted*. It is the first time Sable drops the rivalry, and the
  reason the next chapters make sense.
- **Nobody is lost, and the run can't be failed.** The danger is to your
  hull, not to the townsfolk. Sinking costs you the trip, not the town.
- **Damage is a share of the hull**, as rogue waves are, so it is fair at
  the hull you are expected to have and still bites on a better one.
- **The town repairs your ship for free at the end**, as thanks, so the
  run never costs gold on top of hull.

### Where

| | Saltmarsh Harbor (island 6) | Saffron Reach (island 71) |
| --- | --- | --- |
| Position | 3300, 1100 | 3951, 744 |
| Radius, peak | 177u, 31u today | 139u, 97u |
| Biome | Temperate | Tropical |
| From Port Haven | 3,480u | 4,020u |
| From Mount Cinderhorn | 2,420u | 2,240u |

- They are 742u apart, centre to centre: about 430u of open channel, and
  a crossing of about 600u from dock to jetty. Short enough for three
  round trips, long enough for things to go wrong.
- Saltmarsh is in Mount Cinderhorn's part of the sea, with small volcanic
  islands round it (Willow Rest is 1,070u off). The town calls it
  *"Cinderhorn's little sister"* afterwards.
- It sits on the way to chapter VI, so the eruption happens where the
  story is already sending you.
- Neither island is in rough water or home waters, and no race course or
  landmark is near.

**The mountain has to be there first.** Saltmarsh's hill is 31u high
today: nobody would call it a mountain. Raise the island's `peak` to
about 95u in `world.js`, keeping the `rng()` call so nothing else in the
world shifts. An island's coast comes from its radius, not its peak, so
the shore and the dock should stay put: check that they do, and look at
where the town's houses land.

**Omens**, so the eruption is a surprise but not a cheat. All small:
- a wisp of "cloud" that always sits on the summit;
- harbour talk at Saltmarsh: warm springs, the well tasting of matches,
  goats that won't graze the top;
- from Journal IV on, a low rumble now and then while docked there.

### When

It opens when all of these hold:
- the relic scramble is over (`rival.chapter >= 5`), which means Journal V
  is found and the hull is at least 2;
- a new day has started since the last meeting with Sable;
- nothing else of Sable's is live.

*Dismasted* (chapter 5's encounter) then waits until the eruption is done.
`rival.chapter` is **not** renumbered, so saves stay as they are; the
eruption keeps its own state (see *Saves*).

| chapter | Next encounter | Opens when |
| --- | --- | --- |
| 4 | 5 Relic scramble | Journal V |
| 5 | **The mountain wakes** | A new day |
| 5 | 6 Dismasted | Journal VI, Hull 2, **the eruption done** |

An old save that is already past chapter 5 gets the eruption at the next
chance. Sable's lines have a second set for when you are already friends.

### The call

1. **Smoke.** Within about 2,500u of Saltmarsh, or at the next port you
   dock at: a boom from over the horizon, a column of smoke that wasn't
   there, the town's bell. A tracked quest appears, *"Smoke over
   Saltmarsh"*, with a mark on the chart. At ports it is the top card on
   the Quest Board.
2. **No clock.** The mountain smokes and rumbles until you come. Nothing
   is lost by finishing what you were doing first.
3. **Arrival.** Within about 500u, the run begins. The Redwing comes in
   from the other side under full sail. Sable hails you: no race today,
   there are people on that dock. Sable's theme plays, then gives way.

### The evacuation

Three trips. A trip is: take townsfolk aboard at Saltmarsh's dock, cross
to a jetty of fishing boats on Saffron Reach's near shore, put them
ashore, come back. Sable does the same, half a trip out of step, so you
pass the Redwing in mid-channel each way.

- **Boarding and landing:** come alongside under 6 kn and hold the prompt
  (*"Take townsfolk aboard"*, *"Put them ashore"*) for about 4 s. The port
  menu does not open. Nothing is aimed at a boat while it is alongside.
- **A loaded boat is heavier:** about 10% slower and slower to turn, so
  the loaded crossings are the hard ones and the empty runs back are a
  breather.
- **The HUD** shows the count in the race panel (`ui.setRace`): *"Safe
  ashore: 24 of 90. You 14, Sable 10."* The numbers always work out: what
  you don't carry on a trip, Sable does.
- **Each trip is worse than the last:**

| | Trip 1 | Trip 2 | Trip 3 |
| --- | --- | --- | --- |
| The mountain | Smoke and sparks | Lava on the flank, the town's edge alight | The summit goes; ash turns day to dusk |
| Fireballs aimed at you | One every 9–12 s | One every 6–8 s, sometimes a pair | A volley of three every 5–6 s |
| Warning before each lands | 3.5 s | 3.0 s | 2.5 s |
| Stray fireballs in the channel | Few | Some | Many |
| The sea | Severity 1: a heavy swell | Severity 2: steep chop | Severity 3: as bad as the Reach |
| Seeing | Clear | Haze | Ashfall: about 250u |
| Set piece | — | — | The flank slides into the sea: one great wave |

The empty run back after a trip already has the next trip's sea and fire,
so the step up is felt before the boat is full again.

**Fireballs.** Built like rogue waves: announced, then dodged or paid for.
- Each one shows where it will land before it does: a glowing ring on the
  water that tightens, a streak across the sky and a falling whistle.
- **Aimed** ones lead the boat: they land where you will be if you hold
  your course and speed. Turning, reefing or letting the sails out all
  work. **Strays** fall at random in the channel so the sea looks under
  fire; they hurt the same if you sail into one.
- **A direct hit** (within about 6u of the hull) costs a share of the
  hull and starts a small fire on deck for show. **A near miss** (out to
  about 14u) costs a little, shoves the boat and throws spray over the
  camera. Outside that: a column of steam.
- **Always a way out.** A volley lands in a line across your course with
  one gap wide enough for the slowest rudder to reach in the warning
  time. The rules are a pure module, so the check proves the gap exists.
- Fireballs are pooled, with glow meshes and bloom, and **no lights
  added at runtime** (that recompiles every shader).

**The sea.** A new zone, `ashfall`, in `sea-zones.js`: a disc over both
islands and the channel, with a strength the game sets (0 at rest, rising
by trip, fading over about 20 s so the boat's motion never jumps). It
reuses rough water's swell floor and battering. Both docks get a small
calm, like the calm in a moat (`uCalm`). At strength 0 it is not there,
which is how it passes the check that no rough zone covers a port.

**The great wave**, once, on the last loaded crossing. The mountain's
flank goes into the sea behind you: a warning, Sable shouting to turn
into it, and one rogue wave (`rogue.js`) from astern. Run before it and
it costs double, as any rogue wave does. Turn, meet it bow-on with the
sails reefed, then turn back for the jetty. This is the moment the run
is remembered for.

**Sable in the run.** The Redwing is sailed by `AutoHelm` between the two
landings. Fireballs fall round her but don't damage her, except once, by
script: on trip 3 one clips her mainmast. She carries on. That is the
mast that comes down in the next chapter. Each pass in mid-channel has a
short hail: a boast on trip 1, a warning on trip 2, on trip 3 only *"Go!"*
On the last trip Sable waits at the dock for the harbourmaster, who won't
leave the bell, and is the last ship out of the ash.

**If the hull runs out.** No wreck: your last port may be the one on
fire. The screen fades; the Redwing or a fishing boat pulls everyone out
of the water; you come to at the jetty on Saffron Reach with the hull
patched to 30%. The people aboard count as Sable's, the trip is sailed
again, and no gold or cargo is lost.

**A floor between trips.** Each time you put people ashore, the town's
fishermen patch a hull that is under 25% back up to 25%. It keeps trip 3
possible after a bad trip 2 without making damage free.

**Quitting mid-run** saves the trip number. Loading puts you at the
landing you last touched, at the start of that trip.

**Everything else waits.** The sea events director sends nothing. The
weather is the eruption's own: no storm or fog starts. Parcels and other
cargo in the hold are untouched.

### Damage by hull

The quest is meant for Hull 2 with the first keel. Damage is a share of
the hull's full strength, so a stronger hull doesn't simply shrug it off,
but upgrades past the expected ones still buy something:

- **Hull:** the share falls by a tenth for each hull tier above 2, and by
  no more than 30%. Below Hull 2 can't happen: the gate needs it.
- **Keel:** counts for `keel × 0.3`. Less than in rough water (`× 0.6`),
  because this is the hull's test.
- **Rudder and sails** help the honest way: a boat that turns faster
  dodges more.

| Hull | Direct hit, no keel | Near miss |
| --- | --- | --- |
| 2 (the expected boat) | 14% | 4% |
| 3 | 12.6% | 3.6% |
| 4 | 11.2% | 3.2% |
| 5 and up | 9.8% | 2.8% |

**Targets for the whole run**: three trips, the sea's battering and the
great wave included, the patch between trips not. A test pilot tunes to
these, as `debug.cross()` does for the Reach.

| Boat | Sailed well (dodging, reefed when it's rough, bow-on to the wave) | Sailed badly (straight lines, full sail, wave from astern) |
| --- | --- | --- |
| Hull 2, keel 1 (expected) | 30–45% of the hull | Sunk once, on trip 3 |
| Hull 3, keel 2 | 25–35% | 75–90% |
| Max hull and keel | 15–25% | 55–70% |

So the expected boat finishes shaken but afloat if sailed with care, and
a maxed boat sailed carelessly still loses more than half. All the
numbers are `ERUPTION` in `config.js`. The channel is short, so most of
the cost should come from fireballs and the wave, not the battering: if
the steady wear alone passes about 10% for the expected boat, turn the
zone's wear down and keep its swell.

### Afterwards

- **On the beach.** A story card on Saffron Reach: the town counted and
  whole, the mountain burning across the water. Sable, sooty, reads out
  the tally. If you carried more, they say so, grudgingly. It goes in
  the journal's Captain Sable tab, and what you learn about them is the
  point: Sable turns toward smoke, not away from it.
  The first card gets a picture of its own (`STORY_ART`): the beach,
  the town on it, the mountain burning across the water.
- **Thanks.** The hull is repaired in full, free, there and then
  (*"Hull repaired: the town's thanks"*). You also get a keepsake to
  wear (suggested: an ash-grey neckerchief). No gold: nobody there has
  any.
- **The friendship.** `rival.flags.eruption = { you, sable }` is kept,
  and later text can lean on it: *Dismasted* (you stop for Sable because
  Sable stopped for Saltmarsh), the letter, and the Deep.

**The world changes**, and stays changed:

| | Before | After |
| --- | --- | --- |
| Saltmarsh's island | A port, temperate, a green mountain | Not a port. Volcanic, a crater, lava to the sea, a plume you can see for miles. Suggested name: **Old Saltmarsh** |
| Saffron Reach | A tropical island you could land on | The port. Suggested name: **New Saltmarsh** |
| The chart | A port mark at Saltmarsh | A volcano mark there; the port mark on Saffron Reach |
| The channel | Plain sea | Plain sea again, with pumice and steam near the old shore |

- **The new port works from the first day**: Quest Board, repairs,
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
- **The old island at sea** uses the parts built for Mount Cinderhorn
  (`sea-volcano.js`, 4.9) at a smaller size: the crater's rim, the lava
  river, the smoke. The old dock and a few roofs still show through the
  ash on the harbour side.
- **How it is done:** the world is still generated from its seed. Both
  islands get a dock at generation (the second placed with its own RNG,
  like the wreck, so nothing else moves), and `world.applyEruption()`
  swaps the two islands' roles when the save says the eruption is done.
- **Everything keyed to the port follows it** from island 6 to island
  71: the Quest Board, parcels addressed to Saltmarsh, the last port for
  wrecks, the discovered set, the ports that have cheered a firework,
  where Sable refits and visits, where a sighting is reported. One
  helper does the mapping; about ten loops over `world.ports` and thirty
  uses of `.port` need a look.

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

### Music and sound

- A cue of its own in `music-cues.js`, above the weather and below the
  title: urgent, like the storm's (the 1.5 s hold), rising a layer each
  trip, with Sable's theme in it once the Redwing is in sight. A quiet,
  warm version on the beach afterwards.
- New sounds: the first boom, the whistle and splash of a fireball, a
  hit on the hull, the flank coming down, the town's bell.
- Nobody can hear them from here: measure them offline and in the
  jukebox, say so in the PR, and they need the user's ears before they
  count as done.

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
| 13.1 | (done, #75) | Saltmarsh's mountain and its omens; both docks; `eruption-rules.js`, `ERUPTION` and the `eruption` check. Nothing erupts yet | — |
| 13.2 | `feature/eruption` | The call, Sable, the three trips, fireballs, the `ashfall` zone, the great wave, the damage targets and the test pilot, the beach, the free repair, the port moved to a camp on Saffron Reach, the old island burning at sea (not yet landable), the music and sounds | 13.1, 4.9 (the volcano's sea art), the text (approved 2026-11-30, `docs/eruption-text.md`) |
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

## Phase 14: Port towns

Today every port looks the same from the sea: a pier, a lighthouse and up
to five identical huts (`buildPort` in `world.js`). You can't tell
Lanternfall from Frostharbor without reading the name. This phase gives
each of the nine ports a real town, in the style of its part of the sea,
with one feature nobody else has, and lights that come on at dusk.

Goals:
- **A town, not a camp.** A quay, streets, a square and 35–60 buildings
  climbing the hill behind the dock.
- **You know where you are.** From 400u out, by day or night, you can name
  the port from its outline alone.
- **Worth arriving at after dark.** Windows and lanterns light up at dusk,
  and a port's glow is how you find it at night.
- **Ports stay menus.** Nothing here is walkable, nothing is saved, and no
  island, dock or treasure moves.

Decisions (open to change):
- **Style follows latitude**, not biome: northern ports are British,
  southern ports Spanish Caribbean, and the middle band keeps the look of
  today's huts, grown up.
- **One feature a port**, big enough to be its silhouette (15–30u tall or
  wide; today's lighthouse is 14u).
- **The town faces the dock.** It stays within about 80° of the dock on
  either side, so the far shore stays wild and the port's treasure (placed
  at least 108° round from the dock) is never built over.

**Built so far:** every town. 14.1, the system and Port Haven; 14.2, the
southern kit, Lanternfall, Brightwater and Windrest; 14.3, the northern
kit, Northwatch, Coralgate and Frostharbor, and the home ports Saltmarsh
Harbor and Driftwood Landing. How a town is laid out, lit and drawn, what
it costs and how it is checked are in [shipped-plans.md](shipped-plans.md)
(*Phase 14.1*, *Phase 14.2* and *Phase 14.3*); what they measured and where
they differ from this plan is in [STATUS.md](STATUS.md). What follows is
what 14.4 still has to build: the features on the chart, and the life by
day that is still to come. The ports, styles and features below are kept
for 14.4's pictures.

### Building on 14.1

A port gets its town when `PORTS[name].ready` is true in `town-styles.js`
and its style has a kit in `KITS`. Until then it keeps today's huts.

- **A new style** (southern, northern) is a new entry in `KITS`: its
  `templates` (the eight, in the notation at the top of `town-styles.js`),
  `things`, `palettes`, `rows`, `square`, `lamp`, `windows` and `smoke`.
  `town-shapes.js` draws any kit; a template names colours by slot, and a
  palette has to hold every slot its kit names (the `towns` check says
  which is missing).
- **A new port in a style that exists** (Saltmarsh, Driftwood Landing) is a
  palette, its entry in `PORTS` (`quay`, `rows`, `ready`) and its feature.
- **A feature** is a template like any other (`clockTower` is the model),
  stood by `layoutTown` on the site `FEATURE_SITES` gives its kind (the
  `square`, `headland`, `pierFoot`, `hilltop`, `shallows`, `line` and
  `ridge`: *Phase 14.2* and *14.3* in shipped-plans.md). A template
  may also stand at the water's edge or on piles (`footing`), and a kit
  that draws its own lighthouse hands its lamp to `world.js` (`T.light`):
  *Phase 14.3* in shipped-plans.md says how.
- **What moves** (flags, fire baskets) belongs in `sea-town.js`, as the
  clock's hands and Windrest's sails are, or in the plan's
  `sea-town-features.js` once there is more than one.
- **The square squares up to the pier** and the rows follow the hill's
  contours. On an island whose hill is far steeper than Port Haven's
  (Saltmarsh, 95 m), check `LOT.maxStep` and the rows' `d` first: the
  `towns` check will say which lots have no ground.
- Take the `towns`, `town-places` and `town-far` sheets for every port you
  build, and run `node tools/check.mjs towns`: it holds every built town to
  the same rules and the same budget.

### The ports

North is −z. Positions are the game's own (`realWorld()`).

| Port | Position | Radius, peak | Biome | Style | Its feature |
| --- | --- | --- | --- | --- | --- |
| Port Haven | 0, 0 | 150u, 34u | Temperate | Home | **The clock tower** on the harbour square, its face lit at night |
| Saltmarsh Harbor | 3300, 1100 | 178u, 95u | Temperate | Home | **The bell tower**, and salt pans along the shore |
| Driftwood Landing | −4600, −1100 | 132u, 26u | Temperate | Home, in grey timber | **The upturned hull**: an old ship turned keel-up for a town hall, with houses on stilts and boardwalks over the shallows |
| Northwatch | 1300, −3300 | 158u, 38u | Temperate (was tropical: made so in 14.3) | Northern | **The fort and the great light**: a stone battery on the headland, and a banded lighthouse twice the height of any other |
| Coralgate | 4600, −3900 | 131u, 33u | Rocky | Northern, in pink coral stone | **The gate**: a harbour wall with a great arch over the foot of the pier; you walk into town through it |
| Frostharbor | −5700, −5500 | 130u, 28u | Cold | Northern, snowbound | **The longhall**: carved gables, a fire basket burning at each end, snow on every roof and smoke from every chimney |
| Lanternfall | −2900, 2400 | 154u, 43u | Tropical | Southern | **The lantern stair**: a long stair from the hilltop chapel to the quay, hung with hundreds of paper lanterns. The brightest port at night |
| Brightwater | −1700, 5000 | 135u, 29u | Tropical | Southern | **The bull ring**: a round arcaded arena above the town, flags round its rim |
| Windrest | 5900, 5600 | 156u, 27u | Tropical | Southern | **The windmills**: five white mills along the ridge, canvas sails turning with the wind |

- Each feature comes from the port's name where the name offers one
  (Lanternfall, Northwatch, Coralgate, Windrest, Driftwood Landing).
- The bull ring is a building only: an empty sand floor and flags.
  Nothing is staged in it.
- **Port Haven is home, so it stays small and snug** (about 40 buildings).
  It also has **Grandma's cottage**: alone on the hill above the town, with
  a garden, and one window that is lit every night, whatever the hour.
  (*"Just remember to come home."*)

### The three styles

A style is a kit: a handful of building templates, a palette and the small
things that go round them. Ports that share a style differ by palette,
material and feature.

| | Home (z between −2,000 and 2,000) | Northern (z under −2,000) | Southern (z over 2,000) |
| --- | --- | --- | --- |
| Looks like | A fishing village: today's hut, grown up | A British harbour town | A Spanish Caribbean port |
| Walls | Cream and whitewash, some timber frames | Grey and honey stone, brick, black-and-white half-timber | Whitewash and pastel stucco: ochre, coral, sky blue |
| Roofs | Steep, red tile and thatch | Steep slate, tall chimneys, gables to the street | Low terracotta tile, flat roofs with parapets |
| Windows | Small and square, with shutters | Tall sashes, bay windows on the quay | Arched, with shutters and iron balconies |
| Public buildings | A chapel with a short spire, a market cross | A church with a square tower, a customs house, a pub with a hanging sign | A white mission church with a bell gable, an arcaded plaza with a fountain |
| On the quay | Net lofts, fish racks, rowing boats | Stone warehouses, a crane, bollards and chains | Awnings, market stalls, palms in tubs |
| Lighthouse | Today's: white with a red band | Stone, with a black lantern room | White and square, with a tiled dome |
| At night | Lamps in windows, a lantern at each door | Gas lamps on posts along the quay | Lanterns strung across the streets |

- **Templates:** a cottage, a house of two storeys, a tall house of three,
  a row of three, a warehouse, a tavern, the church and the lighthouse.
  Eight a style, each with a mirrored and a recoloured variant, so a street
  doesn't repeat.
- **Sizes:** houses are 4–6u wide and 3–8u tall, against today's 3u hut.
  Check them beside a hull 1 and a hull 5 at the pier: a town must not make
  the ship look like a toy, or the other way round.
- **Frostharbor** uses the northern kit with snow on the roofs, steeper
  gables and dark tarred timber in place of stone.
- **Driftwood Landing** uses the home kit in grey, unpainted timber, with
  its waterfront row raised on stilts.

### Life by day

Small, cheap and all for show. Built in 14.1: chimney smoke that leans
with the wind (a kit's `smoke` says how much: thick in Frostharbor, thin in
the south), fishing boats moored along the quay and pulled up the beach,
washing lines (still), and a clock that tells the game's hour. Still to
come:
- flags and washing that fly with the wind (a town's `update` already
  gets the wind; Windrest's mills turn with it, 14.2);
- gulls over the quay (4.12's: `ashore/critter-art.js` has the gull, in five colours).

Nobody walks the streets. Townsfolk are a later idea, and so are bells and
harbour sounds.

### What it touches

| What | Change |
| --- | --- |
| `buildPort` | Hands over to `sea-town.js`. The pier, the dock and the lighthouse's lamp and beam (`streamer.lamps`) stay as they are |
| The docked view | Check that the camera behind the port menu shows the town, not open sea |
| Fireworks | A port's cheer and the launch's finale now go up over a real town: check where they are fired from |
| **The eruption (Phase 13)** | Saltmarsh's town is the one that burns. 13.2 buries this town's roofs in ash and leaves the bell tower standing as a stump. New Saltmarsh's four looks (*Afterwards* in Phase 13) are built from the home kit with palms and awnings, plus a building set of its own: frames, scaffolding, ladders, a crane, tents. It is never finished: the bell is hung in a tower still in scaffolding, and that scaffolding is New Saltmarsh's feature, as the bell tower was the old town's. The town follows `I.port`, so `applyEruption()` moves it with everything else |
| **Grandfather's ship (Phase 10)** | The slipway's lot is reserved at Port Haven; the stages are seen against the town; "the harbor gathers" has a harbour to gather in |
| Islands with shapes (Phase 11) | Nothing: ports keep their round coast |
| The gallery's `eruption` subject | Its `town` and `dock` places show the new town; retake the `saltmarsh` sheet |
| The chart | Later (14.4): a port shows its feature as a small picture once discovered, as landmarks do (`ui/landmarks.js`) |

### Saves

Nothing is saved. A town comes from its island and the style table, so
old saves get the new towns at once.

### Checks and tools

The `towns` check, the gallery's `town` and `kit` subjects and the
`towns`, `town-places`, `town-far`, `town-kits` and `towns-low` sheets are
built (14.1–14.3), with every port in them.
- **The test for "unique":** the `towns` sheet with the labels covered.
  If two ports can be mixed up, one of them isn't done.

### Phase 14 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 14.1 | (done, #86) | The system: `town-layout.js`, `town-styles.js`, `town-shapes.js`, `sea-town.js`; the home kit; windows and lamps at night; levels of detail; the `towns` check and the gallery's `town` subject. **Port Haven** complete, with its clock tower, Grandma's cottage and the slipway's lot. Other ports keep today's huts | — |
| 14.2 | (done) | The southern kit; Lanternfall and its lantern stair, Brightwater and its bull ring, Windrest and its windmills | 14.1 |
| 14.3 | (done) | The northern kit; Northwatch's fort and great light, Coralgate's gate, Frostharbor's longhall; and the two home ports left: Saltmarsh Harbor's bell tower and salt pans, Driftwood Landing's upturned hull and stilts | 14.1 |
| 14.4 | `feature/port-pictures` | Each port's feature as its picture on the chart and the minimap; the lights' streaks on the water if they were held back | 14.2, 14.3 |

- 14.1 is to Port Haven what 11.1 is to Moon Island: one town, close to
  home, to judge the system by before eight more are built on it.
- **With Phase 13:** 14.3 shipped first, so the eruption buries a real
  town (Saltmarsh's 47 buildings and its bell tower: `layoutTown` on the
  island) and 13.3's New Saltmarsh grows from the home kit.

**Done when:** every port is a town with a quay, streets and a square;
you can name each one from the sea by its outline, by day and by night;
windows and lanterns come on at dusk and a port's glow shows on the
horizon; sailing into the largest town on Low costs no more than today's
port did, within a millisecond a frame; and no island, dock or treasure
has moved.

---

## Phase 15: Coming home

The story is about coming home. Grandfather sailed past the edge of the
chart and wrecked a few hours from the harbor. His letter to Sable's
grandmother ends *"Go home sometimes. I should have."* Grandma's last line
is *"Just remember to come home and tell us about them."*

The game rewards going out: further islands, rougher water, rarer sightings.
Nothing yet rewards coming back. This phase gives Port Haven three reasons
to come home, all about Grandma:
- **Grandma's porch:** you tell her what you've seen, and she tells you
  about him.
- **The pressed-flower book:** he brought her a flower from every island he
  named. You carry that on, and she presses them.
- **The old crew:** the people who sailed with him are still out there, in
  the port towns. You find them, and they come home for his ship's launch.

Rules for all three:
- **Nothing makes the ship stronger, and nothing gates the story.** It is
  all something to see, read and wear.
- **The grandparents and his ship are never named**, as everywhere else.
- **Port Haven stays a menu.** Grandma is a tab and some cards. Nothing
  here is walkable.
- **Grandma never tells you off for being away.** She is warm and dry, she
  teases, and she is proud of you. Each of her lines is two or three short
  sentences at most.
- **Writing stays apart from logic:** her lines, the flowers' labels and
  the crew's stories go in `home-text.js`.

### Grandma's porch

**What it is:** a **Grandma** tab in the port sheet, at Port Haven only.
When you've done something she hasn't heard about, the tab carries a badge,
like the Quest Board's. Opening it shows a card (`art: 'home'`) for each
piece of news, oldest first, **three at most a visit**; the rest wait for
the next time you dock. Each card is one line on what you did and her
answer, which is often a memory of him.

- **When it opens:** the first time you dock at Port Haven after finding
  Journal I. The first time there's news, the tab opens by itself once, to
  teach it. After that it only shows a badge: a card that pops up at every
  dock would get old fast.
- **She waits for the rest.** On a dock that plays a scene (the epilogue,
  Sable's letter, a restoration stage), the tab waits until the scene is
  over, as Sable's dock dialogs do (`afterDockDialogs`).
- **Being away counts.** If you've been away three days or more, the visit
  opens with a line about that, before the news (*"There you are. I've been
  saving the good biscuits. Not his kind."*).

**News** is anything worth telling, each told once. A piece of news is a
key, and most are worked out from the save rather than from events, so
nothing is missed when it happened somewhere she couldn't hear:

| Kind of news | Keys | How it's known |
| --- | --- | --- |
| A journal found | `journal:I` … `journal:VII` | `story.journals` |
| A landmark walked to the top | `walk:grove`, `walk:arch`, `walk:temple`, `walk:cinderhorn`, `walk:frostspire`, `walk:moon` | each level's summit find |
| Something seen at sea | `seen:whale` … `seen:ghostShip`, `seen:aurora`, `seen:castaway` | `sightings.seen` |
| Sable | `sable:met`, `sable:house`, `sable:letter`, `sable:kraken` | `rival.chapter` and its flags |
| Firsts | `first:wreck`, `first:rogue`, `first:finale`, `first:hull5` | `stats`, the rough water's flag, the fireworks, `upgrades` |
| The eruption | `eruption:done` | `eruption` |
| Flowers and crew (below) | `flowers:10`, `flowers:25`, `crew:<id>` | `home` |

About 45 keys in all, so about 45 lines to write. Some examples of the
voice:
- `journal:II` (naming islands): *"He named a rock after me once. The
  ugliest rock in the sea. He said it was the only one that would stand up
  to me."*
- `seen:whale`: *"A whale! He saw one his first week out, and wrote me six
  pages about it. Five of them were about the whale."*
- `first:wreck`: *"Everybody's first. His was in the harbor, in front of
  the whole town. Don't tell anyone I told you."*
- `sable:met`: *"The crimson sails. Oh, I know that ship. Well, her
  grandmother's. Forty years of him coming home sulking, or coming home
  insufferable."*
- `walk:arch`: *"He made me promise to write it down somewhere official that
  he sailed through. Consider it written."*

**Gifts.** Every so often she has something for you, knitted while you were
away. It goes in the Tailor's wardrobe like any other piece:

| Told | Gift (suggested) |
| --- | --- |
| 5 | A knitted bobble hat, in your sail's colour |
| 15 | Fingerless mittens, *"for the ropes"* |
| 30 | A thick fisherman's jumper |
| Everything she can be told | Her own shawl, *"he bought it at Brightwater and I never told him it itched"* |

**From the sea**, it costs almost nothing and says everything:
- While you are away, a lamp burns in the window of Grandma's cottage
  (`cottage: true` in Port Haven's town, 14.1) every night. It goes out the
  night you dock.
- When you sail in after two days or more away, she is at the end of the
  pier, waving (a figure on the explorer rig, like Sable's crew). 10.4's
  *"Grandma waves from the dock when you sail in on her"* is the same
  figure.

**Old saves:** everything that has already happened counts as told, except
the three newest pieces of news, so an old captain gets one full visit and
not forty cards.

### The pressed-flower book

At the bottom of his chest was *"a little book of pressed flowers, one from
every island he ever named,"* with the note *"For her, so she can see where
I've been."* Yours is the next book. It's a collection to fill, one island
at a time, and it gives you a reason to land on islands the story never
sends you to.

**On the island.** Every island you can land on has one flower growing
somewhere on its level. Ports don't (they are menus). Walk up to it and the
prompt is *"Pick the sea thrift"*: the explorer kneels and picks it, and
you carry it until you are home.
- On an **easy island**, near Port Haven, it grows beside the main path.
  Further out, it's on a side branch. On the hardest islands it is at the
  summit. So it never asks for a jump the island didn't already ask for.
- It glows faintly at night, like the moonflowers, so you can find it with
  your lantern.

**At home.** Flowers ride with you until you dock at Port Haven, and they
are **never lost**, wreck or no wreck. At Port Haven, Grandma presses them:
each is a page in the book the next time you open it. Her news cards say so
(*"Three more for the book. I've run out of heavy dictionaries. I'm using
the cookbook."*).

**What grows where.** One flower for each biome, and one of its own on each
landmark:

| Where | Flower (suggested) |
| --- | --- |
| Temperate islands | Sea thrift, pink |
| Rocky islands | Sea campion, white |
| Tropical islands | Hibiscus, red |
| Volcanic islands | Fireweed, magenta (it is the first thing to grow on new lava) |
| Cold islands | Arctic poppy, yellow |
| The Elder Grove | Forget-me-nots, at the foot of the tree with the carving |
| Archway Isle | Rock samphire, in a crack beside the keystone |
| Sunken Temple Isle | A water lily, in the temple's pool |
| Mount Cinderhorn | Mountain heather, on the shoulder he wrote about |
| Frostspire | Purple saxifrage, at the summit |
| Moon Island | A moonflower, from the bowl |

The ridge walk has no flower: nothing in the game may point to it.

**The book** is a page in the journal's Grandfather's Journals tab, after
the letters: *Your Book of Pressed Flowers*. It has one page per island
pressed, each with the flower's picture (eleven SVG drawings, in the style of
`STORY_ART`), the island's name, and the day, all labelled in Grandma's
neat hand, against his crooked one. A line at the top counts the pages
against his book: *"27 islands. He had 60. Keep going."* About 95 islands
can be landed on, so his count can be passed, and that is the last reward.

**The chart.** A pressed island gets a small flower by its name, so you can
see what's left.

**Rewards:**

| Pages | Reward (suggested) |
| --- | --- |
| 10 | A flower for your buttonhole, at the Tailor |
| 25 | An emblem for the paint yard: a pressed flower (your book's, not his: his is the one his ship carries in 10.4) |
| Every biome and every landmark | Grandma puts your book on the shelf next to his. A card, and the title *Keeper of the Book* |
| 60, more than his | A garland for the bow, at the paint yard (a figurehead), and Grandma: *"Well. Don't tell him."* |

**How it's placed.** `placeFlower(L, rng)` in a new pure module
`ashore/flowers.js` picks the spot. Like `placeCritters`, it's called last
by `layoutLevel`, with dice of its own from the island's seed, so every
island is laid out as it was and coins and caches keep their ids. It only
uses ground the test climber reaches and that `clearGround` calls safe. The
hand-built landmarks place theirs by hand, in their layout files
(`grove-layout.js` and the rest), at the spots in the table.

### The old crew

He didn't sail alone. Journal II's cook, the crew who *"laughed"* at the
carving and the ones who sang on deck in Journal V were real people. Six of
them are still alive, retired to the port towns that Phase 14 built. You
find each one, do them a favour, and they tell you a story about him that
the journals left out. Then they come home for his ship's launch.

**When it opens:** after the epilogue, at the same time as the restoration
(10.3). On your next visit to the porch, Grandma brings it up: *"He had a
crew, you know. Six of them at the end. They still send me a card every
midwinter. Here, take the cards. They'll be glad to see a face like his."*
Each card is a lead: a small mark on the chart at a port, until you meet
that crew member.

**The crew** (names, ports and favours are suggestions):

| Who | Where | The favour (an existing quest type) | Their story | Keepsake |
| --- | --- | --- | --- | --- |
| **Hattie, the cook** | Brightwater, a soup stall by the bull ring | *Retrieve:* peppers from a tropical island's vault | *"Apologies made of flour, he called my biscuits. He ate eleven a day."* (The bottle note says *"The soup at Brightwater is not as good as they say. Go anyway."* That was him.) | A cook's apron |
| **Bram, the bosun** | Northwatch, keeper of the great light | *Sighting:* an iceberg, in a circle off Northwatch | The squall, from the deck: *"He'll have written that he steered us through. I steered. He held on to the mast and sang."* | A bosun's whistle on a lanyard |
| **Wren, the lookout** | Windrest, minding one of the mills | *Sighting:* a whale | The first sight of a new shore at dawn: *"He always made me call it, then pretended he'd seen it first."* | A lookout's knitted cap |
| **Chips, the carpenter** | Driftwood Landing, living in the upturned hull | *Salvage:* timber hauled up from a salvage site | Patching the mast after the squall. Chips is the one who says his ship can be mended, and turns up at the slipway for 10.3's stages | A carpenter's pencil behind the ear |
| **Ingrid, the navigator** | Frostharbor, by the longhall's fire | *Chart:* an island in the far north | Journal VII from below decks: *"He came down from the summit and said one word. Home. We never sailed so fast."* | A brass pair of dividers on a cord |
| **Pip, the cabin hand** | Coralgate, now its harbormaster | *Deliver:* a parcel to Port Haven, for Grandma | *"He let me steer once, in a flat calm, and told everyone I'd brought us through a gale."* Pip has meant to visit her for forty years. The parcel is news on the porch | A cabin hand's neckerchief |

- **Each favour is an ordinary quest** of a type that exists (`quests.js`),
  marked `crew`. It takes no side-quest slot (like a report), never goes
  stale, and isn't lost in a wreck.
- **The card on the Quest Board** at their port is in their name, under its
  own heading. They can be found in any order.
- **Their stories** go on a page of their own in the journal's
  Grandfather's Journals tab, *The Crew*, one entry each.
- **At the launch** (10.4): every crew member you've found stands on the
  slipway, and afterwards they stand on his ship's deck when you sail her
  (figures on the explorer rig, with outfits of their own; they don't
  change a stat). With all six there, Grandma: *"Look at that. He'd have
  cried. He cried at everything."* Crew you find after the launch join her
  then.
- **If 15.3 ships before 10.4**, the launch part waits for 10.4 and is built
  there. Chips's part at the slipway waits for 10.3.

### Saves

One new field, `state.home`, added the usual three ways (`freshState()`,
`migrate()`, `continueGame()` / `savePortState()`):

```js
home: {
  lastDay: 0,                 // the day you last docked at Port Haven
  told: [],                   // news keys Grandma has heard
  gifts: [],                  // her gifts given, by told-count
  flowers: { picked: {}, pressed: {} },   // { [islandId]: day }: in your hat band, and in the book
  crew: {},                   // { [id]: 'lead' | 'asked' | 'done' }
}
```

`migrate()` marks everything that already happened as told except the
three newest (see *Old saves* above).

### Modules

```
src/
  home.js            the game's side: the porch tab and its badge, news as it comes in,
                     gifts, the lamp and the wave, flowers home, the crew's quests and leads
  home-news.js       pure: the news keys, what the save says has happened, what's left to tell
  home-text.js       every line Grandma says, the flowers' labels, the crew's stories
  ashore/flowers.js  pure: placeFlower(L, rng) and the flower list
  ashore/flower-art.js   the flowers ashore; the book's pictures go in ui/icons.js
```

### Checks and tools

A `home` group in `tools/check.mjs`:
- every news key has a line in `home-text.js`, and every line has a key;
- `home-news.js` gives the same news from a fresh save, an old save and a
  finished save as expected, and old saves are left with three to tell;
- 150 generated islands per landable biome each get exactly one flower, on
  ground the test climber reaches and `clearGround` calls safe, near the
  path on easy islands; and every island lays out exactly as it did without
  it (coins and caches keep their ids);
- every landmark has its flower, within its own limits;
- every crew member's port is a real port, their favour a real quest type,
  and their keepsake a real cosmetic.

The gallery gets a `flowers` subject (all eleven, by day and by night) and
the jukebox nothing: no new music.

### Phase 15 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 15.1 | `feature/grandmas-porch` | The Grandma tab, the news and its lines, the gifts, the lamp in the window, her wave from the pier, old saves | — |
| 15.2 | `feature/pressed-flowers` | Flowers on every landable island and landmark, picking, pressing at home, the book's page, the chart's marks, the rewards | 15.1 (her cards about the book) |
| 15.3 | `feature/old-crew` | Grandma's cards, the six crew and their favours, *The Crew* page, their keepsakes. The launch part waits for 10.4 | 15.1; the epilogue (done) |

- 15.2 and 15.3 can be built at once, each after 15.1.
- 15.1 is mostly writing: about 45 lines, the voice to settle first.

**Done when:** coming home to Port Haven always has something waiting;
Grandma has a line for everything the game lets you do; every landable
island grows a flower that the test climber can reach; the book fills one
page at a time; the six crew are found, helped and heard, and stand on his
ship's deck; and nothing in the phase changes a stat.

---

## Phase 16: More of the living sea

Three new things for the Phase 7 director to roll. Each fills a gap: the
cold north has little to see at night, the sea has no people in trouble to
help, and a note in a bottle has been asking for an answer since Phase 7.

As with every event: one thing at a time, rolled by the director with its
own dice, nothing about a live event is saved, and each one gets a card in
the Sightings log and a line on Grandma's porch (15.1).

### The northern lights

On a clear night in the cold north, the sky lights up: curtains of green
that fold and drift, violet at their tops, for a few minutes. Nothing to do
but look, and maybe stop the boat.

**When:** a new kind, `aurora`, in `EVENTS` (`sightings.js`). It can only
happen in the cold region, at night, in clear or breezy weather, never in
cloud, rain, fog or a storm. Weight 0.8 (an iceberg is 1.2). It isn't
`rare`: you should see it on most northern night crossings.

- It has no place on the sea (it's the sky). It is "seen" as soon as it is
  bright: nobody misses the northern lights.
- **It lasts** about three minutes of real time. It swells for half a
  minute, ripples, and fades. While it's live, the director rolls nothing
  else. Sailing south out of the cold region fades it early.

**How it looks:**
- **The sky:** a new uniform, `uAurora` (0–1), in the sky dome's shader
  (`sky.js`). Two or three bands of `fbm` stretched along an arc across the
  northern sky, green at the foot and violet at the top, with folds that
  drift slowly in time. It dims the stars behind it. On High, it is bright
  enough to feed the bloom pass, as the sun does (`uSunHDR`). On Low, fewer
  octaves.
- **The sea:** the water picks up a green tint where it reflects the sky,
  and the wake glows faintly, as it does in the bloom
  (`WAKE_GLOW` in `sea-events.js`). Gentler than the bloom.
- **Ashore:** if you are ashore on a cold island when it starts, the sky
  there shows it too, if the level shares the sky dome. Otherwise that's
  for later.

**Music:** a layer over the night sea's cue while it's out: a slow,
glassy arpeggio on a bell or celesta, over warm strings. Wonder, not sorrow:
the score stays upbeat. Measured in the jukebox like every cue.

**Reported** to a naturalist (`HEARS.aurora = 'report'`), 100 gold, stale
after 2 days. **Seen three times:** an earned paint for the paint yard,
*Northern lights* (green into violet), on the cloth list.

**Grandma:** *"He wrote me about those. He said it was the sky showing off,
and that it was very nearly as good as our kitchen."*

### A castaway on a sandbar

Somebody is waving from a sandbar in the middle of the sea. You slow down,
take them aboard, and carry them home.

**When:** a new kind, `castaway`. Temperate or tropical water, by day, in
clear, breezy or cloudy weather. Not in rough water, and not before Journal
I. Weight 0.5. Placed like the bottle but further off (`min 170, max 300,
clear 60`), so the waving is what you notice first.

**The sandbar:** a low spit of sand 10–14u long, just clear of the swell,
with foam round its edge, a driftwood post with a shirt flapping on it, and
the castaway on it, waving both arms and jumping. In the afternoon, a thin
curl of smoke from a little fire.
- The sand is solid to the boat (`ctx.bump(x, z, r, 'sand')`), but a
  **soft** stop: the boat runs aground and stops, with no damage to the
  hull.
- **The prompt:** within about 16u and slow: *"Take them aboard."* They
  wade out and climb up, and stand on deck, forward of the helm, for the
  trip (a figure on the explorer rig).
- When the event leaves, the tide covers the sandbar: it sinks out of
  sight.

**Nobody is left behind.** If you sail on, or the event times out, a fishing
boat comes for them, and you get a toast: *"A fishing boat has picked up the
castaway."* The log still counts the sighting.

**Carrying them home:** a quest like a report: no side-quest slot, no
stale date, and never lost in a wreck (they row back with you, and they
wait aboard). It's marked on the chart at their home port. Dock there for a
card: their thanks, some gold, and sometimes something to wear.

**Who** (in this order, then round again with a plain fisherman who needs a
lift):

| Who | Why they're there | Home |
| --- | --- | --- |
| A birdwatcher | Rowed out to count terns. The tide took the boat. *"Twelve terns. Worth it."* | Windrest |
| A goat | She swims out every summer. Nobody knows why. She rides at the bow the whole way and eats a rope | Driftwood Landing |
| Two newlyweds | Their borrowed dinghy sank under them. They are still very happy | Lanternfall |
| A mapmaker | Measuring the sandbar. *"Thirty-one paces long. It was forty this morning."* | Northwatch |
| A fisherman | The skiff slipped its knot while he slept. He gives you his cap | Brightwater |
| A hermit | Doesn't want rescuing at all, thank you. Asks you to carry a letter instead: *"Tell my sister I'm fine, and I'm not coming to her wedding."* | Coralgate (the letter) |

**Rewards:** 80–150 gold a rescue. **Five rescued:** an earned emblem for
the paint yard, a cork lifebuoy.

**Grandma:** *"Off a sandbar! He spent a night on one once. He said he was
surveying it."*

### Pen pal

One of the notes in a bottle already says: *"I am seven. I live at
Lanternfall. Please write back. I do not know how you would."* Now you
can. You write back, throw your bottle over the side, and bottles come
back. It's the only letter-writing in the game that arrives. After six
letters, you meet them.

**Who:** a child at Lanternfall who signs their letters *"Ollie (7)"*. Later
it's *"Ollie (8). I had a birthday."* (The name is a suggestion. The text
never needs a pronoun for them.)

**How it goes:**
1. **The first note.** Move the Lanternfall note to the front of
   `BOTTLES.notes`, so it's the first note you read (old saves that have
   read three notes or more have already seen it). Once read, a card on the
   Quest Board at any port: *"Write back to Lanternfall."*
2. **Writing back.** The card offers three things to tell, taken from your
   own newest news (the same news keys as Grandma's porch, 15.1): *"Tell
   them about the whale," "…about the arch," "…about Sable."* You pick
   one. The letter is written for you, in two lines. When you next set
   sail, the explorer throws a bottle over the side.
3. **The answer.** After two days or more, the director's next bottle is
   Ollie's, and while one is due, bottles are three times as likely (as the
   ghost ship's chain does with `boost`). Ollie answers what you told them:
   *"A WHALE. How big. Bigger than a house? Bigger than two houses? I have
   drawn it. I have run out of paper."* (One line per topic, for the common
   ones, and a line that fits anything.)
4. **Six letters,** each answer asking something new. Ollie is saving up for
   a boat (*"I have four coins and a button"*), learns to swim, and starts
   to ask what it's like to sail at night.
5. **The meeting.** The sixth letter: *"Mum says I can come to the harbor
   and see your ship if you come at night."* The next time you dock at
   Lanternfall after dusk, a card: a small figure at the top of the lantern
   stair waving a lantern, with every one of your bottles on a shelf in the
   window behind them. Ollie gives you a drawing of your ship.

**Reward:** Ollie's drawing becomes a **flag** in the paint yard (earned),
which shows at your masthead: a child's drawing of a boat, in crayon colours.
A card in the Sightings log, *Pen pal*.

**How bottles find you:** they always do. Nobody knows how. Ollie says it's
because they ask them nicely.

**Grandma:** *"You're writing letters? Sending them, I mean? Good. Somebody
in this family had to."*

### Saves

Both rescues and letters live with the sightings
(`state.sightings`, already saved), so `migrate()` only fills defaults:

```js
sightings: {
  // …seen, miss, chain as now
  rescue: { next: 0, aboard: null },          // aboard: { who, port, day } while you carry someone
  penpal: { stage: 0, topic: null, due: 0 },  // stage 0–6, 7 = met; topic: the news key you wrote about;
                                              // due: the day the answer can wash up
}
```

The aurora needs no save beyond `seen`.

### Modules

```
src/
  sightings.js       aurora and castaway in EVENTS, LOG and eventWeights; the pen pal's boost
  sea-wonders.js     Aurora (it drives sky.js and the sea's tint) and Sandbar, as actors
  castaways.js       who's aboard, where they're going, the quest, the fishing boat, the roster
  pen-pal.js         the letters: writing back, the answer's due day, the meeting at Lanternfall
  sky.js             uAurora
  story-text.js      CASTAWAYS and PEN_PAL text, beside BOTTLES
```

`castaways.js` and `pen-pal.js` stay small and import no three.js, so the
checks can run them in Node.

### Checks and tools

- **`events`** (with the living sea's rules): the aurora only in the cold
  north on clear and breezy nights; the castaway never in rough water, in a
  storm or at night; 3,000 placements in a toy sea with both kinds in, and
  every sandbar in open water.
- **`castaway`:** every one on the roster has a real home port and text;
  a castaway aboard survives a wreck and a reload; one left behind is
  always picked up.
- **`penpal`:** every topic Grandma's news can offer has an answer or falls
  back to the line for anything; the six letters come in order; old saves
  that have read the note get the card.
- **`music`:** the aurora's layer is in key and in range, and has a cue.
- **Gallery:** an `aurora` subject (the sky over the cold sea at night,
  High and Low) and the sandbar with its castaway, in the sea subjects.

### Phase 16 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 16.1 | `feature/northern-lights` | The aurora: the event, the sky, the sea's tint, the music layer, the report, the earned paint | — |
| 16.2 | `feature/castaways` | The sandbar, the castaways and carrying them home, the fishing boat, the rewards | — |
| 16.3 | `feature/pen-pal` | The note moved first, writing back, the answers, the meeting at Lanternfall, the earned flag | 15.1 (the news keys it offers to write about) |

- 16.1 and 16.2 don't touch each other and can be built at once.
- Grandma's lines for all three are written in 15.1's text and land with
  whichever ships second.

**Done when:** the cold north at night has something to see; there's
someone at sea to help, and nobody is ever left; the note in the bottle gets
an answer, and you meet who wrote it; each is in the Sightings log; and the
director still sends one thing at a time.

---

## Phase 17: More ways to move ashore

On foot today you walk, run and jump, and the island does things to you:
a steam vent throws you up, basalt crumbles, ice slides, a gust carries
you, a crab bumps you back. The vents worked because they were something
new to *do*, not only something new to avoid. This phase adds four more:
- **Ladders:** walk up to one and push up to climb it, the camera behind
  you; push down to slide down.
- **Boulders to push:** roll one along its groove into place, and it's
  the step up a wall too tall to jump, or a stepping stone in a gap.
- **Vines:** jump at one, swing, and let go at the right moment to fly
  across.
- **Outrunning a boulder:** the big one. Lift an idol, and a boulder
  chases you down a gully to the sea. Forward is automatic; you steer,
  jump and duck, and pick up coins on the way.

All four are built for any level. The run needs a place made for it, so
the phase ends with a new hand-built level that uses all four:
**Tumbledown Key** (a working name), a jungle ruin you climb by ladder,
boulder and vine, then run down. Putting ladders, boulders and vines on
the ordinary islands is Phase 18's job: it gives every island a level of
its own, so the islands change once, not twice.

Rules for all four:
- **Built for any level**, the way vents, crumbling basalt and gusts
  were: a level lists them (`level.ladders`, `level.boulders`,
  `level.vines`, `level.run`), and the rules live in a pure module that
  the game and the test climber share. A hand-built level only has to
  list them.
- **Nothing hurts.** A slip lands you on the tier below or in water, as
  now. The worst the run does is start you over.
- **No new buttons outside the run.** Ladders take the stick, boulders
  are walked into, vines are jumped at. Ducking exists only in the run,
  where forward is automatic and down on the stick is free.
- **Every one has design limits** in `ASHORE.design`, the checks hold
  every level to them, and the test climber uses every one on its way up.
- **Gentle near home.** Wherever they go (Phase 18), easy islands get a
  ladder or a boulder only as a shortcut beside the stairs, never as the
  only way. Vines are medium and hard only.
- **Seen before Phase 18** at Tumbledown Key, and on a test level that
  `tidewake.debug` lands you on, which has every move in a row.

### Ladders

**What it is:** a ladder up a wall. Walk into its foot and you take hold.
Up on the stick climbs, hand over hand; down slides you to the bottom.
Jump kicks you off backwards. At the top you climb over onto the ledge by
yourself.

- **Taking hold:** walk into the foot with the stick pointing at the
  ladder (within 45° of straight at it). In the air, a jump or a fall
  into a ladder catches it (within 0.5 m), so a hop that misses beside a
  ladder isn't a fall.
- **From the top:** stand at its head and a prompt offers *Climb down*
  (the action button). Walking to the edge never grabs it, so you can't
  step onto a ladder you meant to jump past.
- **On it:** up climbs at about 2.4 m/s, a rung at a time. Let go of the
  stick and you hang still. Down slides at up to 7 m/s, hands and boots
  on the rails, and you land on your feet with a squash (`feel.js`).
- **Up is up:** with the camera behind you, W/Up and the stick's up
  always climb, and S/Down always slides, whichever way the camera faced
  before you took hold.
- **Jumping off:** a hop of about 1.5 m straight back from the ladder. A
  hand-built level can use that to reach a ledge behind you. Two ladders
  side by side, less than 1.2 m apart: a jump with the stick to one side
  reaches the other.
- **The camera:** behind you and a little above, looking square at the
  wall, pulled back far enough to see the top. It works like the cliff
  faces' camera (`level.faces`), turned square-on. A drag is kept as an
  offset while you hold on, and it ducks under an overhang as it does now.
- **The controller:** `ctl.ladder`, held to the ladder's line the way an
  ice slide holds you to its path (`ctl.ride`). The usual physics takes
  over when you let go.
- **The explorer:** a `ladder` pose (hands and feet on the rungs, cycled
  by the height climbed) and a `ladderSlide` pose.
- **Sound:** a creak per rung on wood, a clink on iron, a hiss sliding
  down.

Each biome's ladders are its own:

| Biome | Ladder |
| --- | --- |
| Temperate | Wooden, on the scaffold and up the cliffs |
| Rocky | Iron rungs bolted into the sheer face, a fisherman's way down to the water |
| Tropical | Rope ladders that sway a little (only the look: the climb is the same), up a giant palm to its chest |
| Volcanic | None: wood burns, and the vents already throw you up the walls |
| Cold | Iron rungs, frosted. A gust sways you, but you hold on; let go in a gust and it carries you, as in any jump |

A ladder climbs a wall 3 to 8 m tall, or two climb a taller one with a
rest ledge between them. Ladders let a level go straight up, which
nothing does today: the Temple's *climb down to the beach* and
Frostspire's walls are candidates, though not in this phase.

**Data:** `level.ladders [{ id, x, z, y0, y1, rot, w, kind, top }]`: the
foot at (x, y0, z), facing `rot`; its head at `y1`; `top` the place you
step onto at the head; `kind` is `'wood'`, `'rope'` or `'iron'`.

**Limits:** no single ladder taller than 8 m (`design.ladder`); a flat
place at least 1.2 m deep at the head; the foot reached by a walk;
nothing over the ladder within the explorer's width.

### Boulders to push

**What it is:** a boulder sits in a groove worn in the ground. Walk into
it and keep pushing, and it rolls slowly ahead of you along the groove.
Roll it under a ledge too high to jump and it's a step; roll it off the
groove's end into a gap and it's a stepping stone.

- **Pushing:** lean into it for a quarter of a second (so brushing past
  doesn't move it), with the stick within 40° of along the groove. It
  rolls at about 1.6 m/s while you push. Let go and it stops: no rolling
  on, no running away. You can't pull it.
- **It only goes along its groove:** a straight line, or two with one
  bend. The groove is cut into the ground, so you can see where the
  boulder will go before you touch it, and its end, the **seat**, is
  marked (a notch under the ledge it serves, a gap it fits).
- **It can't get stuck.** Anywhere but its seat there is room to stand on
  both sides of it, so it can always be pushed back the other way; at its
  seat it's where it's needed. Leaving the island puts every boulder
  back, so nothing about them is saved.
- **Standing on it:** it's solid, with a flattish top, and it doesn't
  move while you stand on it.
- **The puzzles:**
  - *A step:* a wall 1.7 to 2.2 m tall, too high to jump; with the
    boulder at its foot, two easy hops.
  - *A bridge:* the groove runs off the edge of a gap (a channel across
    the moat, a ditch). Pushed off, the boulder drops in and sits level
    with the ground as a stepping stone, at its seat for good (until you
    leave).
  - *Into lava* (volcanic): a block of basalt pushed into a lava channel
    hisses, settles and is a stepping stone at once, its glow fading over
    a few seconds.
  - *On ice* (cold): a block of ice on an icy groove slides on to the end
    by itself once pushed. Still one line, still one seat.
  - Not in this phase: plates that open a cache's door when a boulder
    sits on them.
- **The camera** pulls back a little while you push, so you can see the
  seat.
- **The explorer:** a `push` pose, leaning in with short steps.
- **Sound:** a grinding roll, a thud at the seat, a splash or a hiss.
- **Moving colliders:** `collide.js` builds its grid once per level. A
  boulder's collider lives in a short list of moving colliders checked
  beside the grid.
- **Crabs:** a groove and a seat aren't plain ground, so `clearGround`
  keeps crabs and gulls off them.

**Data:** `level.boulders [{ id, track: [[x, z], …], y, r, top, at,
seat, kind }]`: `at` where it starts and `seat` where it's needed, both
in metres along the track.

**Limits:** a step's wall is more than a jump (the climber must fail
without the boulder) and no more than a hop from its top; nothing stands
in the groove; the boulder at its start doesn't block the way round it.

### Vines

**What it is:** vines hang from a bough over water or a drop. Jump at
one and you catch it. It swings; jump again to let go, and you fly off
with the swing.

- **Catching:** touch the lower two thirds of a vine in the air (within
  0.6 m) and you take hold at its grip, a knot near the end. You always
  hang at the same place, so every swing on a vine is the same swing.
  Vines hang out of reach from the bank: you have to jump to them.
- **Swinging:** a vine swings in one plane, set by the level, from the
  near side to the far one. You keep the speed you arrive with along that
  plane, so a running jump swings higher. Push the stick along the swing
  to pump it a little higher each time, up to 65° out. Stop pumping and
  it slowly dies down.
- **Letting go:** jump. You leave with the swing's speed and a small lift
  (about 2 m/s up). Let go near the top of the forward swing and you fly
  furthest.
- **Chains:** up to three vines in a row (`design.vineChain`): catch the
  next one in flight.
- **Underneath:** water (a splash puts you back on the near side, as
  everywhere) or a short drop onto the tier below. Never a long fall.
- **Fair:** with a standing jump and no pumping, there is a window of at
  least 0.3 s in every swing in which letting go lands you on the far
  side (or on the next vine). Pumping and a running start make it wider:
  they help, but they're never needed.
- **The camera:** side-on, like the cliff faces, so the swing goes across
  the screen and you can judge the far side. Pumping is then left and
  right on the stick, whichever way the camera faced before.
- **The controller:** `ctl.vine`, held to the pendulum while you hang.
- **The explorer:** a `hang` pose, both hands up, legs trailing the
  swing.
- **Sound:** a creak at each end of the swing, a whoosh at the bottom, a
  rustle as you catch it.

A vine hangs from something that reaches out over the gap: a palm
leaning over a lagoon, an oak's bough, a stone beam. The Elder Grove's
hanging roots could become vines on an optional way round, later.

**Data:** `level.vines [{ id, x, y, z, len, dx, dz, grip, sway }]`: hung
from (x, y, z), `len` long, swinging along (dx, dz); `sway` how much it
moves on its own in the wind.

### Outrunning the boulder

**What it is:** lift an idol off its plinth at the top of a ruin and a
huge boulder breaks loose behind you. You run down a winding gully to
the beach with it on your heels. Forward is automatic: you steer across
the gully, jump, duck, and pick up coins on the way.

- **The start:** taking the idol shakes the ground and dust falls. For
  two seconds the camera looks back up the gully as the boulder rolls out
  of the ruin's door, then it swings in behind you and you're off, up to
  speed over the first second.
- **Controls:** forward is automatic, at about 7.5 m/s (a little over
  your run).
  - The stick (or A/D) steers across the gully, at up to 4.5 m/s.
  - Jump is the usual jump, with the same arc as everywhere else.
  - Duck is down on the stick (S/Down): a running slide under things,
    about 0.7 s, the explorer half height. Hold it to slide up to 1.2 s.
    You can steer while sliding but not jump.
  - On a touch screen the run button becomes a duck button for the run,
    and a flick down on the stick ducks too. On a gamepad, B ducks.
- **On rails:** like an ice slide, the run is a ride along a path (a
  curve made the way `slidePath()` makes one). You are `s` metres along
  it and `u` across it, and the usual physics does the jumping. Bends are
  followed by themselves. Every obstacle is placed in (s, u), so the
  whole run can be checked in Node.
- **What's in the way:**
  - *logs* to jump, up to 0.8 m high: fallen trunks, broken columns;
  - *gaps* to jump, up to 3 m: a crack, a stream;
  - *bars* to duck under, 1.0 to 1.2 m up: a low branch, a fallen
    lintel, a mat of hanging roots;
  - *rocks* to steer round, leaving a lane at least 1.8 m wide;
  - *forks* where the gully splits round a pillar: both ways reach the
    bottom, and one of them has the coins;
  - *coins* in lines and arcs that show the way: an arc over a log says
    jump.
- **A mistake is a stumble, not the end.** Hitting something costs about
  0.6 s, a stagger at half speed. Falling into a gap, you scramble out
  the far side in about a second.
- **The boulder** starts about 2.4 s behind and rolls at your speed, so
  on a clean run it stays right there: its rumble, its shadow and a
  shake of the camera say how close it is. It only gains while you
  stumble, so two mistakes close together and it catches you. It smashes
  whatever you've already passed.
- **Caught:** flattened, cartoon style (squashed flat, a few stars), a
  fade, and you're back at the plinth with the idol on it. Nothing is
  lost.
- **The camera:** behind and above you, looking down the gully about 3 s
  ahead. When the boulder is close it fills the bottom of the screen, but
  the camera stays above it, so it never comes between the camera and
  you.
- **The end:** the gully runs out through a gate onto the beach. You dive
  through and the boulder jams in the gate with a boom and a cloud of
  dust. The idol is yours.
- **Again:** the idol is back on its plinth next visit, and the run can
  be run again. Its coins pay once each, as everywhere; on a run after
  you've picked one up it shows pale and still counts towards the run's
  tally. Your best tally is kept, and every coin in one run marks the
  island's card on the chart.
- **The score:** a `run` cue, fast and bright, drums under the main
  theme's tune in the strings. It ends on a sting at the gate, or a
  falling phrase if you're caught. Upbeat and adventurous, never
  frantic.
- **The explorer:** `duck` (the running slide), `stumble` and `flat`
  poses.

**Data:** `level.run { path, half, idol, gate, obstacles: [{ s, kind,
u0, u1, h }], coins, boulder: { r, lag } }`: `half` the gully's half
width; `lag` how far behind the boulder starts, in seconds.

**Limits** (`ASHORE.run`): obstacles at least 1 s apart, and a jump and
a duck at least 1.2 s apart; every obstacle in sight 2 s before you
reach it (no blind bends); gaps no wider than 3 m, bars 1.0 to 1.2 m up,
lanes at least 1.8 m; the run 35 to 60 s long.

### Tumbledown Key

**What it is:** a new hand-built level, a ruined temple-mountain in the
jungle, on a tropical island (so it needs the coral flukes, refit 2).
It uses all four: you climb it by boulder, ladder and vine, and run down
it with the boulder behind you.

It isn't a story landmark: no journal and no chapter. Like the ridge
walk, it's an island already in the world, picked by name in `ashore.js`,
so the world doesn't move (`tools/world-baseline.json`). Unlike the
ridge, it's on the chart and meant to be found.

A sketch, to become `docs/tumbledown-level.md` before it's built, as the
landmarks were:
- **The beach:** you land beside the gate where the run will end, shut
  by a fallen stone. A hint of what's coming.
- **The way up:** a boulder to push for the first terrace; old wooden
  ladders lashed with rope up the ruin's terraces; two vines across a
  gorge with a river in it; a ladder up the shrine.
- **The top:** the idol on its plinth, and a view down the gully to the
  sea.
- **The way down:** the run, about 350 m and 45 s, from the shrine down
  the gully to the gate.
- **At sea:** a stepped ruin over the jungle with a great round boulder
  perched on top, readable from far off. When it has come down, it sits
  in the gate on the beach.
- **The reward:** the idol, and the coins. What the idol is (a cosmetic,
  something on the ship) is an open question.

Also thought about: the run as the way back down Mount Cinderhorn
(reworks a landmark that has shipped), or at Old Saltmarsh in Phase 13
(that level is generated, and the phase is about fairness under fire).
A level of its own keeps the run from bending either.

### What it touches

- `ashore/controller.js`: the held states (`ladder`, `vine`, the run's
  ride) beside `ride`, ducking (a shorter capsule), and pushing.
- `ashore/collide.js`: moving colliders, for boulders.
- `ashore/camera.js`: behind you on a ladder, side-on on a vine, behind
  and above in the run, pulled back while pushing.
- `explorer.js`: the poses above.
- `input.js` and `gamepad.js`: ducking in the run only (S/Down, the run
  button as a duck button, B).
- `ashore/critters.js`: `clearGround` keeps crabs and gulls off grooves,
  away from a ladder's foot and from under vines.
- `ashore/pacer.js`: Sable climbs ladders and swings on vines with set
  moves. Sable can't push a boulder, so no race is set on an island whose
  way up needs one (`rival.js`).
- `ashore/ashore.js`: runs it all, the idol's prompt, the run's start and
  end.
- `music-cues.js` and `music/themes.js`: the `run` cue.
- The sounds above, in `audio/`.

### Saves

Ladders, boulders and vines save nothing. The run keeps one thing on the
island's own record: `state.ashore[id].run = { done: false, best: 0 }`,
filled for old saves in `migrate()`.

### Checks and tools

New groups in `tools/check.mjs`:
- `ladders`: every ladder on every level that has one within its limits; the climber climbs it, slides down it, and catches
  it from a hop that misses beside it.
- `boulders`: every step is a real puzzle (the climber can't get up
  without the boulder) and easy with it; from every point of a groove
  but its seat there's room to push it back; nothing stands in a groove;
  a boulder doesn't block the way round it.
- `vines`: every vine lets go into a window of at least 0.3 s with a
  standing jump and no pumping; a missed catch lands in water or on the
  tier below; no chain longer than three.
- `run`: spacing, sight lines and sizes; a test runner that reacts 0.35
  s after an obstacle comes into sight finishes without a stumble; one
  that misses every third obstacle is caught.
- `tumbledown`: its limits, the climber from the beach to the idol, and
  the test runner down the gully.
- The test climber learns `ladder`, `push` and `vine` steps and walks
  the test level; every island and landmark lays out exactly as before.
- `music`: the `run` cue, like every other cue.

`tidewake.debug` gets the test level (every move in a row) and a way to
start the run straight away. The gallery gets a `moves` subject (a ladder
of each kind, the boulders, vines, the run's obstacles) and, with 17.5,
the level. The jukebox gets the `run` cue: measure it, and say in the PR
that nobody has listened.

### Phase 17 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 17.1 | `feature/ladders` | Ladders for any level, the camera behind you, the poses, the climber's `ladder` step, the test level | — |
| 17.2 | `feature/boulders` | Boulders for any level: moving colliders, grooves and seats, steps and bridges, basalt into lava, ice blocks; on the test level | 17.1 (the test level) |
| 17.3 | `feature/vines` | Vines for any level, the side-on camera; on the test level | 17.1 (the test level) |
| 17.4 | `feature/boulder-run` | The run for any level: the ride, ducking, obstacles, the boulder, its camera, the `run` cue, a test gully reachable from `tidewake.debug` | — |
| 17.5 | `feature/tumbledown` | Tumbledown Key: the level, its sea view, the idol | 17.1 to 17.4 |

- 17.1 first: it's the smallest, and it sets the pattern (a held state,
  a camera mode, a pose, the test level) that 17.2 and 17.3 follow.
- After it, 17.2, 17.3 and 17.4 can be built at once. Each keeps its
  rules in its own file (`ashore/ladders.js`, `boulders.js`, `vines.js`,
  `run.js`, each with its art beside it), but all of them touch the
  controller, the camera and the explorer, so expect small merges.
- Try 17.4 on a phone early: it decides how wide the gully has to be.

**Done when:** you can climb a ladder and slide down it, push a boulder
into place and climb on it, swing across on a vine, and outrun the
boulder at Tumbledown Key; the test climber uses every one; every level
that was there before is laid out as it was; and nobody can get stuck, or
hurt, doing any of it. Phase 18 takes them to the ordinary islands.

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

Twelve to start with, today's layer cake among them. Each one says which
coasts and sizes it suits, and which moves it is good for.

| Plan | The walk | Coasts | Moves it suits |
| --- | --- | --- | --- |
| **Climb** | Today's layer cake: moat, cliff, terrace, mesa. Kept, but now one plan of twelve | Round, kidney, lobed | Any |
| **Ring** | Round the reef of an atoll, to a stack in the lagoon reached across stepping stones or vines | Ring | Vines, boulder bridges, ice floes |
| **Twin peaks** | Up the lower hill, across the saddle (a rope bridge, vines or a boulder to push into the gap), up the higher. The chest is on the first, the top is the second | Twin | Vines, boulders, gusts on the saddle |
| **Islets** | Hop from islet to islet across the shallows, the highest last | Cluster | Vines, boulder bridges, crumbling basalt, floes |
| **Spine** | End to end along a long ridge: knolls, notches to cross, a tower at the far end | Bar, long, point | Ladders down and up the notches, gusts |
| **Horn** | Out along the arm of a crescent or a hook, climbing as it narrows, to a lookout at its tip over the bay | Crescent, hook, teardrop | Ladders, gusts, vines across breaks in the arm |
| **Cove** | Down to a sheltered harbour and up the cliffs round it on ladders: a smugglers' way. Not Archway Isle's traverse: you go down first, then up the back | Cove | Ladders, boulders |
| **Gorge** | The island is split by a ravine with a stream at the bottom: down one side, across, up the other | Any but the smallest | Ladders, vines, boulder bridges |
| **Tower** | One tall ruin in the middle (a lighthouse, a watchtower, a windmill), climbed inside and out, floor by floor | Small and round | Ladders, crumbling floors |
| **Falls** | Up beside a stream in steps: pools, falls, a spring at the top | Any with height | Vines over the pools, boulders to dam a channel, ice |
| **Sinkhole** | Down into a hole in the middle, through a cave, out up a ladder or a vent, then up to a rim above it | Round, lobed | Ladders, vents, ice |
| **Terraces** | Old farm terraces up the hill, each a small puzzle, with boulders to push into the steps | Round, kidney, teardrop | Boulders, ladders |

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

- **A plan is a pure module** in `ashore/plans/`, one file per plan,
  each under about 600 lines: `climb.js` (today's layout, moved out of
  `modules.js`), `ring.js`, `twin.js`, and so on. A plan's
  `layout(I, ctx)` returns the same layout as today (terrain, pieces,
  route, branches, coins, checkpoints, the vault, the chest). So
  `levelgen.js`, the validator, the test climber, critters and Sable's
  pacer all work on any plan without knowing which it is.
- **What plans share** goes in `ashore/kit.js`: terrain from the coast,
  staircases (`stairs.js`), lanterns, coin lines, the vault, the chest
  branch, the approach to a climb.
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

New levels move coins, so an island's saved record can't simply carry
over. `state.ashore[id]` gains `lv`, the version of the island's level.
When the level an island now has isn't the one its record was made on
(`migrate()` fills `lv: 0` for every old record):
- the island stays **visited**;
- its **chest stays found**, because you own its cosmetic, and the new
  chest spot holds coins instead;
- its **coins and caches start fresh**. The chart's count for it starts
  again, and the gold you already had stays yours.

Every island that changes in a PR gets a new `lv`, so a save that has
been to an island in 18.2 isn't reset again in 18.3 unless that
island's level changed again.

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
| 18.1 | `chore/level-plans` | The seam: today's layout moved into `plans/climb.js`, `kit.js`, `planFor(I)` (Climb for every island), `lv` in the save, the checks over any plan. Nothing in the game changes | — |
| 18.2 | `feature/plans-coasts` | The plans that follow a coast: Ring, Twin peaks, Islets, Spine, Horn, Cove. Islands with those shapes get them | 18.1; 17.1 to 17.3 |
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
- **More subjects** as they are needed: the kraken, the rival's foot-race
  pacer, sea props placed as on an island, weather (rain, fog).
- The gallery is also where an imported model or painted texture would be
  judged, if the game ever takes assets as well as code.

---

## Delivery

One feature branch and PR per phase, matching how the repo already works
(`feature/...` → PR → merge):

| PR | Branch | Depends on |
| --- | --- | --- |
| P10 | 10.3 and 10.4: see *Phase 10 in smaller PRs* | P2b's epilogue and the five landmarks, all done |
| P13 | 13.2 and 13.3: see *Phase 13 in smaller PRs* | P8 (Sable), P9 (zones and rogue waves), 4.8 and 4.9, all done |
| P14 | 14.1 to 14.4: see *Phase 14 in smaller PRs* | — (14.3 and 13.2 meet at Saltmarsh: 14.3 came first) |
| P15 | 15.1 to 15.3: see *Phase 15 in smaller PRs* | — (15.3's launch part waits for 10.4) |
| P16 | 16.1 to 16.3: see *Phase 16 in smaller PRs* | P7 (the director, done); 16.3 needs 15.1 |
| P17 | 17.1 to 17.5: see *Phase 17 in smaller PRs* | — (17.5 needs 17.1 to 17.4) |
| P18 | 18.1 to 18.5: see *Phase 18 in smaller PRs* | 18.1: —; the rest need 17.1 to 17.3 |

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
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).

Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
