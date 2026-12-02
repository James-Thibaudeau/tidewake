# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 10: restoring grandfather's ship and sailing her (10.3 and 10.4);
- Phase 13: the mountain wakes (13.2 and 13.3);
- Phase 14: port towns (14.2 to 14.4; the system and Port Haven, 14.1, are built: their design is in shipped-plans.md);
- the ridge walk: an easter egg, Madeira's PR1 walked on Spindle Highlands (five PRs; all but Ridge 4 are built);
- the platforming ideas not yet tried, and what is left of the look-dev
  gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md). The designs
of everything that has shipped (phases 0–9, 11 and 12, the paint yard and
fireworks, the town system and Port Haven, the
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

**Built so far (14.1):** the system and Port Haven. How a town is laid
out, lit and drawn, what it costs and how it is checked are in
[shipped-plans.md](shipped-plans.md) (*Phase 14.1*); what it measured and
where it differs from this plan is in [STATUS.md](STATUS.md). What follows
is what 14.2 to 14.4 still have to build.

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
  stood by `layoutTown` on the site `FEATURE_SITES` gives its kind. Only
  the `square` site is built: the headland, the foot of the pier, the
  hilltop, the ridge, the shallows and the line from hilltop to quay each
  need their few lines in `town-layout.js`, where it throws today.
- **What moves** (windmill sails, flags, fire baskets) belongs in
  `sea-town.js`, as the clock's hands are, or in the plan's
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
| Northwatch | 1300, −3300 | 158u, 38u | Tropical | Northern | **The fort and the great light**: a stone battery on the headland, and a banded lighthouse twice the height of any other |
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
- flags and washing that fly with the wind, and Windrest's mills turning
  with its strength (a town's `update` already gets the wind);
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

The `towns` check, the gallery's `town` subject and the `towns`,
`town-places` and `town-far` sheets are built (14.1). Still to come:
- the check's sight line for features that don't stand on the square (a
  fort on a headland, mills on a ridge), as each site is built;
- **`town-kits`**: each style's templates side by side, beside a ship for
  scale (one kit alone didn't need a sheet: `town-places` has a ship at the
  quay);
- **`towns-low`**: every port at night on Low (`town-far` does this for one
  port; with nine it wants a sheet of its own).
- **The test for "unique":** the `towns` sheet with the labels covered.
  If two ports can be mixed up, one of them isn't done.

### Phase 14 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 14.1 | (done, #86) | The system: `town-layout.js`, `town-styles.js`, `town-shapes.js`, `sea-town.js`; the home kit; windows and lamps at night; levels of detail; the `towns` check and the gallery's `town` subject. **Port Haven** complete, with its clock tower, Grandma's cottage and the slipway's lot. Other ports keep today's huts | — |
| 14.2 | `feature/southern-ports` | The southern kit; Lanternfall and its lantern stair, Brightwater and its bull ring, Windrest and its windmills | 14.1 |
| 14.3 | `feature/northern-ports` | The northern kit; Northwatch's fort and great light, Coralgate's gate, Frostharbor's longhall; and the two home ports left: Saltmarsh Harbor's bell tower and salt pans, Driftwood Landing's upturned hull and stilts | 14.1 |
| 14.4 | `feature/port-pictures` | Each port's feature as its picture on the chart and the minimap; the lights' streaks on the water if they were held back | 14.2, 14.3 |

- 14.1 is to Port Haven what 11.1 is to Moon Island: one town, close to
  home, to judge the system by before eight more are built on it.
- 14.2 and 14.3 don't depend on each other and can be built side by side.
- **With Phase 13:** if 14.3 ships before 13.2, the eruption buries a real
  town and 13.3's New Saltmarsh grows from the home kit. If 13.2 ships
  first, 14.3 restyles what it left: the ash-covered roofs on the old
  island and the camp on Saffron Reach.

**Done when:** every port is a town with a quay, streets and a square;
you can name each one from the sea by its outline, by day and by night;
windows and lanterns come on at dusk and a port's glow shows on the
horizon; sailing into the largest town on Low costs no more than today's
port did, within a millisecond a frame; and no island, dock or treasure
has moved.

---

## The ridge walk (an easter egg: Madeira's PR1)

One island gets a level that isn't a platforming climb. It's a walk along
a real mountain path: the PR1, Vereda do Areeiro, on Madeira. It runs from
Pico do Areeiro (1,818 m) along a knife-edge ridge, through tunnels in the
rock and round Pico das Torres (1,851 m) to Pico Ruivo (1,862 m), the
island's highest point. It's about 6–7 km one way and takes about three
hours on foot. In Tidewake it should take three or four minutes, keep the
path's real shape and its ups and downs, and make anyone who has walked it
grin.

Goals:
- **The real shape.** The way the path bends, where it climbs and drops,
  and which side the drops are on all come from the real ground. They are
  not drawn by hand to look like it.
- **A walk, not a climb.** Stairs, ramps, railings, tunnels, viewpoints, and
  a couple of small, easy hops. You can fall off, but only where you go
  looking for it.
- **The famous moment.** You start in cloud on the beach, climb up through
  it, and come out at Pico do Areeiro above a sea of cloud. A trail sign
  welcomes you to the PR1, and the ridge runs away in front of you. That is
  what people remember about it.
- **The Stairway to Heaven.** The path's most famous stretch is a staircase
  running down the spine of the ridge, with nothing but cloud on either
  side. It's the photo everyone takes. In the game it has to be
  unmistakable: long, straight down the crest, and framed so you see the
  whole of it from the top.
- **A complete surprise.** Nothing in the game points to it. The Tailor,
  the log and the chart show nothing until you've found it.
- **No new mechanics.** It's built from pieces the landmark levels and the
  sighting reports already have: a pure layout checked in Node, lanterns,
  `fallBack`, "Climb down", `spots.looks`, a report quest.

### Where

**Spindle Highlands** (id 36: temperate, radius 230, peak 96, 1.8 km from
Port Haven). No other plan uses it. A green, high island fits Madeira
(heather and laurel, not black rock). "Highlands" suits a ridge. It's close
enough to home that people will land there without being sent. Whatever
form Phase 11.3 gave it stays. At sea, nothing about the island changes
until you've reported the walk (*After the walk*).

How it's hooked in: `ashore.js` picks the level by island **name**, next to
`LANDMARK_LEVELS`
(`const SECRET_LEVELS = { 'Spindle Highlands': buildRidgeLevel }`). The
island gets no `landmark`, so its music, its chart entry and how hard it
counts as stay those of an ordinary temperate island. It draws nothing from
the world's `rng()`, so nothing moves (the `forms` check holds the world to
its baseline).

### Getting the data

Two things are needed: **where the path goes** (a line on the map) and **how
high the ground is** round it (a grid of heights). Both are free to
download. A script fetches them once by hand and turns them into a plain
data file that is committed. The game and `tools/check.mjs` never touch the
network.

**The path: OpenStreetMap.** Walkers have mapped PR1 as a hiking route.
Relation **2235102** (`ref=PR 1`, `route=hiking`, "PR 1 - Vereda do
Areeiro") holds 67 ways. One query to the Overpass API returns every way
with its points and tags:

```
https://overpass-api.de/api/interpreter?data=[out:json];relation(2235102);out body;way(r);out tags geom;
```

- The bake checks that this is the right relation (its `ref` and name, and
  that the chained ways end on Pico Ruivo). Relation 4441702 is PR 1.3
  (Encumeada). (This plan first named relation 5562364, which doesn't
  exist.)
- The ways come back in no particular order and some point backwards. The
  script chains them end to end into one line, from Areeiro to Ruivo. If the
  relation holds two ways round a peak, keep the one marked as the main
  route and note the other (see *The route*).
- **Licence:** OpenStreetMap data is ODbL. The baked file carries
  "© OpenStreetMap contributors, ODbL" in its header, and the README gets a
  *Credits* line.
- Backup if OSM falls through: a GPX from Komoot or Gaia GPS, exported by
  hand. These have stricter terms and noisy GPS in the tunnels, so they're
  worse.

**The heights: AWS Terrain Tiles** (open data, no account). These are map
tiles where each pixel's colour encodes a height:
`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`,
height = R × 256 + G + B / 256 − 32768 metres. At zoom 14 a tile is about
2 km across, so four to six tiles cover the route. The script works out
which ones from the route's bounding box, using standard web-map tile maths.
- Why these and not a GeoTIFF: a PNG can be decoded in Node with nothing
  but `zlib` (inflate, then undo the five row filters: about 60 lines). A
  GeoTIFF needs a TIFF reader. That fits "no dependencies".
- The underlying data round Madeira is about 30 m a sample, which works out
  at about 1.5 m in the level (below). That's fine for the mountains on
  either side. The path itself gets its exact ground from the layout, not
  the grid.
- If the ridge comes out too soft, Copernicus GLO-30 (the same 30 m, often
  sharper; tile `N32_00_W017_00` on AWS) is the next try, at the cost of a
  small TIFF reader in the script.
- **Licence:** Terrain Tiles asks that its sources be credited (SRTM and
  others; its README lists them). That goes on the same *Credits* line.

**The bake: `tools/bake-ridge.mjs`** (Node, no dependencies, run by hand):
1. Fetch the route and tiles into `tools/ridge-raw/` (gitignored), or reuse
   them if they're already there.
2. Chain the ways into one line and project it to metres: a flat projection
   about the route's middle (x east, z south), which is accurate to well
   under 0.1% over 3 km. Turn it so Areeiro is at the level's south end.
3. Scale it (*Scale*, below), resample it every 1 m along the path, and
   smooth the heights along it (GPS and the 30 m grid make the profile
   noisy). Named stretches can be drawn larger than the rest
   (*Stretches*, below): the Stairway to Heaven, and any tunnel that would
   come out too short.
4. Sample the heights onto a level grid of 1 m cells over the route's box
   plus a margin: about 170 × 110 cells.
5. Write `src/ashore/ridge-data.js`: a pure module, marked as generated,
   with the credits in its header. It holds the route
   (`[x, y, z, km, realHeight]` every metre), the grid (heights in
   centimetres as base64 Int16, about 50 KB), the path's real length, and
   the real points the script found (the two summits, the lowest point,
   each tunnel's ends if OSM tags them `tunnel=yes`).
6. Print the profile (height against distance) as a little text chart, so
   anyone can see at a glance that it's PR1.

### Scale

The real route is about 2.9 km in a straight line, 6–7 km along the path,
with about 370 m between its lowest and highest points.

- **Across: 1:20.** The path is about 330 m long in the level and the whole
  thing about 150 × 80 m (Frostspire is 120 m across). Walking that takes
  about 75 s. Add stairs, tunnels and stops to look, and it's about three
  to four minutes.
- **Up: 1:15**, so the ground is a third steeper than real life. That
  reads as the knife edge it is without making the path unwalkable.
  `y = (realHeight − 1,190) / 15`: Areeiro about 42 m, Pico das Torres
  about 44, the lowest point (about 1,490 m) about 20, Ruivo about 45.
- **The cloud deck** at about 14 m: a flat sheet of soft cloud filling the
  valleys. Real ground that falls below about 1,400 m disappears into it.
  That hides the level's edges (Madeira's valleys drop to a few hundred
  metres), and a fall into it is a fall: back to the last lantern.
- **The beach** is at 0, under the cloud, below Areeiro. The rowboat lands
  in grey mist. Before the walk there's a zigzag path up a gully (about
  100 m of path, 25 s) that comes out of the cloud just below the summit
  platform and the sign.
- If 1:20 makes the walk drag when played, the bake takes the scale as a
  parameter. Try 1:25 before cutting anything out.

**Stretches.** A few places matter more than their size. At 1:20 the
Stairway to Heaven (a couple of hundred metres in real life) would be about
10 m of path and a dozen steps: gone in three seconds, and nobody would
know it. So the bake takes a list of stretches, each between two real
points along the path, with its own scale across:
- **The Stairway to Heaven at 1:6:** about 30 m of path, steeper than the
  rest (*The route*).
- **Each tunnel** as long as it needs to read as a tunnel: at least 8 m.

How: inside a stretch, distance along the path counts more. The bake lays
the path out again from its real headings, so its bends stay where they
are. Everything after the stretch moves along with it. The ground within
about 25 m of the path is sampled along the path (how far along it, how
far to either side), so the ridge under a stretch is drawn larger too.
Further out the ground goes back to the plain 1:20 map, blended over the
next 15 m. The seam is low on the slopes, under the cloud deck, where
nobody sees it. A stretch makes the walk longer; the check reports the
total, so the four minutes can be kept to.

### The route

The real waypoints, in order, with their real names. The bake confirms
where each one is:

```
 Pico Ruivo (45 m) ── the summit: trig pillar, viewing platform, lantern, "Climb down"; first time: the report
     │  a last short climb
 Casa de Abrigo do Pico Ruivo (≈40 m) ── the rest hut: lantern, water tap, benches
     │  down to the saddle (≈20 m, the lowest), then up
 Pico das Torres (≈44 m) ── long stone stairs round its flank; the scramble to a gold cache
     │
 Pico do Gato: the tunnels (≈30 m) ── lantern before the first
     │  down steep stairs
 Pedra Rija ── viewpoint; the first hop, where the path has slipped
     │
 the Stairway to Heaven ── steps straight down the crest, cloud both sides
     │
 Ninho da Manta ── the viewpoint on a spur: the chest; the top of the stairway
     │  the ridge out: paved path and steps, railings, sheer both sides
 Pico do Areeiro (42 m) ── out of the cloud: the radar dome, trig pillar, the welcome sign, lantern
     │  the zigzag up the gully, through the cloud
 the beach + rowboat (0) ── spawn, in mist
```

- **The welcome sign.** At the top of the zigzag you step out of the cloud
  onto the summit platform. Ahead is a wooden trail sign in the style of
  the real ones: the PR waymark (a yellow stripe over a red one),
  **PR1 · Vereda do Areeiro**, and **Pico Ruivo** with the bake's
  distance. The first time you reach it, a line shows through the same UI
  as `spots.looks`: *"Welcome to the PR1. Pico to pico, above the
  clouds."* After that it's a sign you can read, like any other spot.
- **The Stairway to Heaven** is the showpiece, and it must be plainly what
  it is to anyone who knows it:
  - **Straight down the crest.** About 30 m of stone steps (a stretch, at
    1:6) running down the very spine of the ridge, in one line or with a
    single gentle bend, with the ground falling away sheer on both sides.
    The crest under it is only as wide as the steps, their low walls and
    the railings: no shoulder of ground to either side.
  - **Cloud on both sides.** The cloud deck sits close below there, so
    from the top the steps run down a narrow blade between two seas of
    white. That's the photo.
  - **Seen whole from the top.** The path comes to the head of the stairs
    with the stairway dead ahead and Pico do Gato and Pico das Torres
    beyond it. A spot at the top shows the line *"The Stairway to Heaven."*
    That's what everyone calls it, so the name is kept in English. The
    camera there looks along the steps and down them.
  - **No hop on it, no gap, no open stretch.** Railings both sides, top to
    bottom. It's for walking down slowly and looking.
  - **Which way it runs** comes from the data. From Areeiro it should go
    down. If the bake says up, it's built that way, and the spot moves to
    whichever end gives the view.
- **The path** is a strip about 1.8 m wide that follows the baked line. The
  grid is flattened under it (a bench cut into the slope), with the cut
  blended into the grid over 2 m either side.
- **Slopes and stairs.** Where the path rises at 25° or less, it's a ramp.
  Steeper than that, it's stairs: risers of 0.3 m (under `stepUp`, so you
  walk up them) and treads of about 0.5 m, built as boxes on the path's
  line. The real PR1 has thousands of steps, so this is true to life.
- **Railings** wherever the ground beside the path drops more than
  `safeDrop` (6 m) within 3 m. They're thin colliders, as on the real path,
  so being sheer on both sides is scary, not unfair. A few short stretches
  are left open on purpose where the drop is gentle.
- **A couple of small hops** on the way, and nothing hard: **two or three**
  in all. At Pedra Rija a short stretch of path has slipped away, leaving
  stepping stones. Near the tunnels a boulder has come down on the path,
  with a step up onto it and off the other side. Each hop is at most 1.2 m
  across and 0.5 m up, onto stone at least 1.5 m wide, with railings
  beside, so a miss puts you back on the path, not over the edge. Half of
  `ASHORE.design`'s limits; the check holds it to them.
- **Tunnels.** The grid is cut down to the path for the tunnel's length.
  The rock above is a mesh with wall and roof colliders. Inside it's dark,
  with a lamp at each end. At 1:20 a 100 m tunnel is 5 m long, so a tunnel
  shorter than 8 m gets its roof run out along the path at both ends until
  it reads as a tunnel.
- **Two ways round Pico das Torres?** If OSM holds both the tunnel route and
  the old stair route as current, the level keeps both: a fork, the only
  choice on the walk. If it holds one, there's one.
- **Lanterns** at Areeiro, before the tunnels, at the saddle, at the hut and
  on Ruivo: no more than about 70 m of path apart. Ruivo's lantern offers
  "Climb down to the beach", as the landmark summits' do.
- **Off the path** (optional, still easy): the spur out to Ninho da Manta,
  with the chest at its tip (just off the head of the Stairway, so you
  come back to the view), and a short scramble below Pico das Torres to a
  gold cache. Hops there are inside `ASHORE.design`, with nothing above a
  few metres of drop.
- **Coins** are few and along the path, as a trail, not a challenge. A gold
  cache waits at Ruivo.

### The hat: a barrete de orelhas

The chest at Ninho da Manta holds a cosmetic of the walk's own: the
**barrete de orelhas**, Madeira's traditional wool hat. It's a small cone
of knitted wool with ear flaps and a little tassel on top, in dark blue or
red with a band of pattern, as the island's people have worn it for
generations.
- `cosmetics.js`: `S('hat', 'barrete', 'Barrete de orelhas',
  'found:ridge', { secret: true, hint: 'Found above the clouds' })`.
- **`secret`** is new: a style with it isn't listed at the Tailor, and has
  no hint there, until you own it. Then it lists like any other hat. That
  keeps the surprise.
- It's modelled in `outfits.js` like the other hats, with ear flaps that
  follow the head. It wears any cloth colour; its pattern band takes the
  colour's dark partner.
- Gallery: it joins the `hats` sheet. Read the whole sheet, front and back.

### After the walk: tell someone

The first time you reach Pico Ruivo, it becomes a **report**, the quest
kind reports.js already has for things you've seen. It's carried the way
the arch crabs are: no side-quest slot, listed and marked on the chart
with the others, handed in by docking.

- **Who hears it:** the cartographer at the nearest port, which is Port
  Haven. `HEARS.ridge = 'chart'` in `sightings.js`.
- **It never goes stale**, like the crabs. `KINDS.ridge = { gold: 200 }`
  in `reports.js`: more than a sighting, because you walked it.
- **Wording** (`REPORTS.ridge` in `story-text.js`, short like the
  others):
  - added: *"A path along the roof of an island, above the clouds. The
    cartographer at {port} should hear about this."*
  - status: *"Tell the cartographer at {port}"*
  - handed in: *"'Pico to pico, above the clouds? That goes on every chart
    I sell.' Spindle Highlands now shows its trail on your chart."*
- **Then it's on the chart.** Once the report is handed in, Spindle
  Highlands gets a picture on the chart and the minimap, like a landmark's
  (`ui/landmarks.js`): two peaks with a dotted path between them along a
  ridge, and a small white dome on the left peak. It's keyed `ridge`, drawn
  only while `reports.ridge` is done, at `I.landmarkAt`. world.js sets that
  for this island by name, with no `rng()`.
- **The dome at sea** comes with it: a small white radar dome on the
  island's peak, built at sea once the report is in. People who know will
  spot it from the deck; to anyone else it's just something odd on a hill.
- **The log:** the ridge has no line in the ship's log until it's reported
  (`LOG` in sightings.js lists it last, hidden until then), so even the
  log doesn't give it away.
- **Nothing new is saved:** the report's state already lives in
  `state.quests.reports`, and the chart, the dome and the log read it from
  there.

### The look

- **Its own palette**, in `ridge-art.js`, not the temperate one: rock in
  red-brown and purple layers (the ridge is old volcanic ash), grey basalt
  dykes standing out of it like walls, green heather and broom in tufts,
  pale paving and stone steps, green-painted railings.
- **Before the fire.** A wildfire burned the ridge in 2024. The path was
  closed for two years and reopened in April 2026 (with a fee, and some
  stretches still limited). The level shows it green, as people remember
  it.
- **The landmarks people will spot:** the white radar dome on Pico do
  Areeiro, the trig pillars on both summits, the stone rest hut below
  Ruivo, the welcome sign, and the waymarks: PR paths in Portugal are
  marked with a yellow stripe over a red one, painted on rocks along the
  way.
- **The real names.** Pico do Areeiro, Ninho da Manta, Pedra Rija, Pico do
  Gato, Pico das Torres, Casa de Abrigo do Pico Ruivo and Pico Ruivo, in
  Portuguese, on the sign and in the `spots.looks` lines. Each line is
  short and says what you're looking at (*"Ninho da Manta. The buzzard's
  nest."*). The island itself keeps its name, Spindle Highlands.
- **Dawn** is when it's most itself. The level is lit by whatever time it
  is, but the gallery checks it at dawn.

### What it doesn't do

- **No story.** No journal, no note from grandfather. It's a place you
  find, and a thing you tell someone about.
- **No hint before you find it.** Nothing at the Tailor, in the log, on the
  chart or in a bottle.
- **No sea-view rebuild.** The dome is the only change at sea, and only
  after the report.

### How it plugs in

| Piece | Change |
| --- | --- |
| `tools/bake-ridge.mjs` (new) | The bake (*Getting the data*). Run by hand; never by the check |
| `tools/ridge-raw/` | The downloads. Gitignored |
| `src/ashore/ridge-data.js` (new, generated, pure) | The route, the grid, the path's length and the real points. Never edited by hand |
| `src/ashore/ridge-layout.js` (new, pure) | Everything placed on the data: the bench, ramps and stairs, the Stairway to Heaven, railings, the hops, tunnels, the zigzag, the cloud deck, the sign, lanterns, pickups, viewpoints, `groundAt` / `groundTag`. Checked in Node |
| `src/ashore/ridge.js` (new) | `buildRidgeLevel(I, opts)`, put together like `frostspire.js`; starts the report at Ruivo the first time |
| `src/ashore/ridge-art.js` (new) | The palette, the ground, paving and steps, railings, tunnel mouths, the dome, pillars, hut, sign and waymarks, the cloud deck |
| `src/ashore/ashore.js` | `SECRET_LEVELS` by name, beside `LANDMARK_LEVELS` |
| `src/cosmetics.js`, `src/outfits.js` | The barrete, and `secret` styles |
| `src/ui/` (the Tailor) | Leaves out a `secret` style you don't own |
| `src/reports.js`, `src/sightings.js`, `src/story-text.js` | The `ridge` report: its gold, who hears it, its words; hidden in the log until it's reported |
| `src/ui/landmarks.js` | The `ridge` picture, drawn once the report is in |
| `src/world.js` | `I.landmarkAt` for Spindle Highlands, by name; the dome on its peak once the report is in (a sea-view piece like the landmarks', shown or hidden by the report) |
| `src/gallery/` | Subject `ridge` (`at=beach|areeiro|sign|nest|stairway|rija|tunnel|torres|abrigo|ruivo`; in Ridge 1 it shows the bare grid with the route as a ribbon, `ridge-view.js`, and the sheet is `ridge-data`); sheets `ridge-places` and `ridge-dawn`; the barrete on `hats` |
| `tools/check.mjs` | A `ridge` group (below) |
| `README.md` | Project structure, and a *Credits* line for OpenStreetMap and Terrain Tiles |

### Saves

Nothing new is saved. The level's pickups and chest are saved by id in
`state.ashore[id]`, and their ids start with `r-` so they can't match a
generated level's ids from an older save that already landed on Spindle
Highlands (there the new level just looks unvisited). The hat is in the
wardrobe, and the report is in `state.quests.reports`.

### Checks and tools

The `ridge` group in `tools/check.mjs`:
- **The data:** the route runs one way from end to end with no gaps over
  1.5 m; its start and end heights are Areeiro's and Ruivo's to within
  15 m; its length and the grid's size are as baked; and the file stays
  under 80 KB.
- **The layout's limits:** the path is at least 1.6 m wide everywhere. No
  walked slope is over `slopeMax` and no riser over `stepUp`. There's a
  railing wherever the drop beside the path is more than `safeDrop`, except
  on the stretches listed as open. Tunnels have at least 2.4 m of headroom.
  Lanterns are no more than 70 m of path apart, and everything is inside
  `bounds`. The sign stands where you come out of the cloud.
- **The Stairway to Heaven:** at least 30 m long and 60 steps, every riser
  under `stepUp`, turning no more than 20° from end to end. The ground
  drops at least `safeDrop` on both sides along at least 80% of it, there
  are railings on both sides all the way, and no required jump is on it.
- **The stretches:** the path is continuous through each one, and the
  report gives the walk's total length and time at a walk.
- **The test climber** walks from the beach to Ruivo with **at most three
  jumps**, each no more than 1.2 m across and 0.5 m up. It also walks the
  fork both ways if there is one, and the optional spur and scramble with
  jumps inside `ASHORE.design`. From Ruivo, "Climb down" lands on the
  beach.
- **The secret holds:** a fresh save sees no barrete at the Tailor, no
  ridge in the log and no picture on the chart; after the report is handed
  in, all three are there.

Gallery: `gallery.show({ show: 'ridge', at: 'sign', light: 'dawn' })` and
`at: 'stairway'` (from its head, looking down it: the photo), and
the sheets above. By hand: `await tidewake.debug.ashore(36)`, walk it at
desktop and phone sizes and time it, then dock at Port Haven and check the
report, the gold, the chart and the dome.

Cost: the grid is about 19,000 vertices, one merged mesh. Railings and steps
are instanced, and the cloud deck is one sheet. Measure `debug.bench()` on
Low at Areeiro, where the whole ridge is in view.

### The ridge walk in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| Ridge 1 | `feature/ridge-data` | The bake, `ridge-data.js`, the credits, the `ridge` check's data half, and the gallery's `ridge` subject at `at=data`: the real ground at game scale with the route on it, the Stairway to Heaven's stretch included. Nothing in the game changes yet | — |
| Ridge 2 | `feature/ridge-walk` | The level: layout, builder, art, cloud deck, the welcome sign, tunnels, railings, the hops, lanterns, viewpoints, the hook-up in `ashore.js`, the climber, the sheets. The chest holds gold until Ridge 3 | Ridge 1 |
| Ridge 2b | `feature/ridge-look` | What playing Ridge 2 showed (*After playing it: the look*, below): tunnels that are part of the mountain, fewer railings and in runs, the radar station, a cloud that is a sea and that you walk down into, the ground, plants and paving | Ridge 2 |
| Ridge 3 | (done) `feature/ridge-reward` | The barrete and `secret` styles; the report at Ruivo, the cartographer and the gold; the chart picture and the dome at sea; the log | Ridge 2b |
| Ridge 4 | `feature/ridge-polish` | Dawn and night looks, footsteps on paving, and maybe a race with Sable along the path (`race.js`'s `summit`) | Ridge 3 |

**What Ridge 1 found** (the bake is `tools/bake-ridge.mjs`; its report and
`--ways` print all of this):
- **The numbers.** OSM's line is 5.3 km long (the sign says 6.1: hairpins
  nobody has drawn), so the walk is **307 m of path, 71 s at a walk** before
  stairs, stops and the beach. The route's box is 60 × 180 m, not 150 × 80,
  and the grid is 88 × 171 cells of 1.5 m (the data is 30 m a sample, which
  is 1.5 m here), 52 KB.
- **The 30 m heights can't see the knife edge.** Along the crest they read
  tens of metres low (27 m at Areeiro, 30 m at Ruivo) and get its short
  climbs backwards: they have the path falling to the Ninho da Manta, where
  mappers counted 204 steps up, and rising where the 164 steps go down. So
  the bake believes the mappers where they have counted a flight's steps
  and said which way it climbs (0.17 m a step), follows the heights between
  flights, and pins the two summits to their surveyed heights. The ground
  beside the path is lifted by the same amount, so the two still meet.
- **The Stairway to Heaven** is taken to be way 1309508646: 164 steps with
  handrails, straight down the crest towards Pedra Rija, 40 m long on the
  map. It is drawn at 1:1.1 along the path, 1:6 to the side and 1:3 up:
  **31 m of path dropping 7.4 m**, turning 8°. The crest before it and the
  climb up to the Ninho da Manta are drawn 1:6 and 1:3 too (the stretches
  `nest` and `crest`), so the steeper scale takes off coming down what it
  added going up, and Pico Ruivo (44.8 m) stays above Pico do Areeiro
  (42.0 m). A stretch now has three scales: `along`, `side` and `up`.
- **Left for the level (Ridge 2):** the ground is a rounded ridge, not a
  blade, so the Stairway's crest has to be cut sheer by the layout; the
  grid has under 2 m of rock over any tunnel, so their rock is built, not
  found; two of the five tunnels are 19 m and 12 m long in life (a metre or
  two here); the Ninho da Manta's viewpoint is 6.6 m off the path and, by
  the heights, 12 m below it; and the grid's edge shows above the cloud at
  both ends, where the ridge runs on.

**What Ridge 2 built** (`ridge-layout.js`, `ridge.js`, `ridge-art.js`), and
where it differs from the plan above:
- **The path is paving, not ground.** Slabs a metre long or less, each a
  step of at most 0.3 m from the last, laid no steeper than 0.58 (so the
  steepest of it is exactly the plan's stairs: 0.3 m risers on half-metre
  treads). You walk on the slabs; the ground is cut to just under them.
- **Hairpins get landings.** The real switchbacks are tighter here than
  the path is wide (ten of them), so each has a level round landing, as a
  corner of the zigzag does.
- **The ground is the baked grid with four cuts:** the level's edges fall
  away into the cloud; a south face and a beach stand in for the plateau
  behind Pico do Areeiro; the crest and the Stairway are cut to a blade
  (sheer on both sides along 87% of the Stairway); and a bench under the
  path.
- **Four tunnels, not five:** two that all but touch are one, and the
  12 m one is run out to 6 m. Their rock is built (the data has none).
- **The cloud:** fall or walk 2.5 m down into it anywhere on the ridge and
  you are back at your last lantern ("Lost in the cloud!"); under it on the
  beach and the zigzag you are not. The level's `waterY` is the sea there
  and the cloud on the ridge. Over the beach a tongue of mist lies up the
  face, so you come out of it just under the summit though the deck is at
  14 m.
- **Nine lanterns, not five:** five can't be 70 m apart over 420 m.
- **The Ninho da Manta is a pinnacle** 6 m off the path with one stepping
  stone out to it; the scramble below Pico das Torres is two ledges down
  the low side.
- **Two things ashore.js learned:** a look spot with `once` shows its line
  by itself the first time you pass (the sign, the head of the Stairway),
  and a level with `lost` says that instead of splashing.
- **Not built:** the fork round Pico das Torres (OSM has one way), the
  camera looking down the Stairway from its head, darkness in the tunnels.
- **Length:** 417 m from the beach (114 of zigzag), about 100 s at a walk;
  the test climber, who runs where it is wide, takes 73 s. Short of the
  three to four minutes hoped for.

**What Ridge 3 built** (the reward), and where it differs from the plan above:
- **The report starts on Pico Ruivo's top** (`level.report`, the summit's
  circle, run by `ashore.js` like a pickup), not at its lantern, with a
  banner ("The PR1, walked") the first time. `reports.js` `walked` also
  counts every walk in the log, which says "Walked n times", not "Seen".
- **The secret** is one rule in `sightings.js` (`SECRETS`, `revealed`,
  `logKinds`) that the log, the chart and the dome all ask; the Tailor asks
  `listed` in `cosmetics.js`. `world.js` gives Spindle Highlands
  `I.secret = 'ridge'` and `I.landmarkAt` on its highest point, by name
  (`SECRET_ISLANDS` in `config.js`).
- **The dome at sea** is only the ball on its tower (`sea-ridge.js`), half as
  large again as the level's, its foot run down into the island's pointed
  peak; the low building and the mast hung off the point. It is built with
  the island and shown through the streamer's `env.ridge`, so handing in
  the report needs no rebuild. The island's trees keep 16 m clear of it
  whether it shows or not, so nothing moves when it appears.
- **The chart's picture**: two peaks of red-brown rock and green slopes, the
  dotted path along the crest, the dome on the left peak and the trig
  pillar on the right, standing in cloud.
- **`debug.ridge()`** stands you a step short of Ruivo's top or by the
  chest, hands the report in, or takes all of it back.
- **Polish after playing it**: the hut's roof sits on its walls; the
  tunnels' mouths are arches of cut stone (voussoirs, keystone, quoins); the
  cloud is heaped and lit in toon bands by the real sun and sky; and the
  hole the cloud opened round you is gone (its edge drew an ink line).
  Instead, the cloud fades in a narrow cone between the eye and you.

Ridge 1 is the cheap way to find out whether this works. If the real
ground at 1:20 / 1:15 doesn't look like PR1 in the gallery, or the
Stairway to Heaven doesn't read as itself, change the scales and stretches
before any level work. Ridges 2 and 3 can ship together, since
nobody will find the walk by accident between them anyway.

**Done when:** you can land on Spindle Highlands, climb out of the cloud
to a sign welcoming you to the PR1, walk down the Stairway to Heaven
between two seas of cloud and know it at once, and walk on to Pico Ruivo in a few
minutes with only a couple of easy hops; the barrete is in the chest at
Ninho da Manta; telling the cartographer at Port Haven pays 200 gold and
puts the trail on your chart; nothing gives any of it away beforehand;
someone who has walked it recognises it; and `node tools/check.mjs ridge`
holds it to the data.

### After playing it: the look (Ridge 2b)

Ridge 2 was played on 2026-11-30 by someone who has walked the real path.
The walk works; the look doesn't yet. Five things, and each is specified
below: the tunnels, the railings, the radar station, the cloud, and where
the cloud lies. This comes before Ridge 3: there's no point rewarding a
walk that looks unfinished.

Goals:
- **Nothing reads as a box.** Whatever is built should look as if it
  belongs to the mountain or was put there by people, never like the
  collider under it.
- **The cloud is the star.** It's what people remember of the PR1, and it
  takes up half of every picture.
- **In and out of the cloud.** The peaks stand above it and the low parts
  of the path go down into it, as on the real walk.
- **The walk doesn't change.** The path, the hops, the lanterns' places and
  what the test climber does stay as Ridge 2 has them, except where a rule
  below says otherwise.

#### 1. Tunnels: through the mountain, not through a stack of blocks

Today a tunnel is three dark boxes a metre (two walls and a roof) standing
on the ridge, in colours the ground doesn't have. They look dropped there.

- **The mountain rises to meet the path.** At each tunnel the ground itself
  is raised into a rib of rock across the path: a new cut in
  `ridge-layout.js`'s `ground`, beside the bench and the blade. The rib is
  5 to 8 m higher than the path (by noise, so no two are alike), runs the
  tunnel's length plus 2 m at each end, and falls away to the real ground
  over 8 to 12 m on either side, no steeper than 65°. It is drawn by the
  terrain mesh, so it has the ground's own colours: ash layers where it's
  steep, heather on top.
- **The way through.** The ground can't have a hole in it (it's a grid of
  heights), so the grid is left out along a corridor 2.6 m wide under the
  rib, and a **liner** fills it: one mesh per tunnel, lofted along the
  path, with an arched inside (2.7 m high at the crown, 1.9 m at the
  shoulders) and an outside that follows the rib. Its outside is coloured
  by `groundColour`, the same function as the ground, so the seam doesn't
  show.
- **The mouths** are rough arches, not rectangles: 9 to 11 uneven stones
  round each, in the paving's pale stone, as the real ones are dressed.
- **Dark inside.** The liner's inside is coloured by how far in you are:
  the ground's colour at the mouth, a quarter as bright 3 m in. No new
  lights (a light that comes and goes rebuilds every shader). The lamp at
  each mouth stays.
- **Colliders** stay the per-metre walls and roof, now inside the rock and
  never drawn.
- **The two short ones** (6 m and 8 m) get the same rib; a rib shorter than
  it is tall reads as a rock gate, which is what the real short tunnels
  are.

Check (`ridge`): every tunnel still has 2.4 m of headroom; the rib is at
least 4 m over the path along the whole tunnel; no rib is within 6 m of a
lantern, the boulder or a hairpin's landing; the climber still walks
through all four.

#### 2. Railings: fewer, and in runs

Today there are 343 lengths of railing, each its own 0.8 m piece with its
own post, stepping up and down with the slabs. Along the path that is 226
pieces on 303 m. They are everywhere and they look like a row of staples.

- **Where.** A railing only where a slip would cost you:
  1. both sides of the crest and the Stairway to Heaven, all the way (as
     now);
  2. both sides at the three hops (as now);
  3. where the ground beside the path drops more than `safeDrop` (6 m)
     within 3 m. Today's rule is 3 m of drop, which is most of the ridge;
  4. round the outside of a hairpin's landing where rule 3 holds.
  The zigzag keeps a railing on its downhill side only.
- **In runs.** Pieces closer than 3 m apart are joined into one run, and a
  run shorter than 4 m is dropped unless it's at a hop. A landing's ring
  joins the runs that arrive at it.
- **Target:** no more than 120 m of railing on the path's 303 m (today:
  about 180 m), in no more than 20 runs.
- **Built as a run, not as pieces.** Posts every 1.6 m, upright, standing
  on the paving's edge. The top rail and the lower rail are each one strip
  from the run's first post to its last, following the path's line and its
  slope, so on stairs they run parallel to the pitch and never step. Each
  run ends in a post. Square section, 5 cm, painted green as now.
- **Colliders** follow the runs: thin, 0.8 m lengths as now (the camera
  ignores anything that short), at the rail's own height at that point.

Check: the Stairway and the hops are still railed both sides; nowhere does
the ground drop more than `safeDrop` within 3 m of unrailed paving, except
the places left open on purpose; every run is at least 4 m; a rail's
height changes by no more than 2 cm between one vertex and the next that
isn't along its slope; and the totals above.

#### 3. The radar station on Pico do Areeiro

Today it's a white ball on a white drum, 3 m across. The real one is the
first thing you see and the thing people look back at from the Stairway.

- **Bigger.** The ball 4.4 m across on a tower 3 m high, so it shows from
  the head of the Stairway (84 m of path away).
- **The ball** has its panels: the seams of a geodesic sphere, drawn as a
  second, slightly darker tone along the edges of an icosphere's faces.
- **The tower** is a white drum with a grey band under the ball, a door at
  the foot of four steps, and a railed walkway round the top.
- **Beside it:** a low flat-roofed building with three windows and a door,
  joined to the tower; a mast with two dishes and a lightning rod; a
  chain-link fence on three sides, open to the summit's paving.
- **The summit's paving** gets a low stone wall round its southern half,
  where people stand to look.
- **The trig pillar** stays, and gets its brass plate.
- At night (Ridge 4) one red light on the mast.

Its collider grows with it: the tower, the building and the fence. The
summit's paving goes from 5 m to 6.5 m in radius to hold it, and the
zigzag's top moves out with it. No more than 1,800 triangles.

Gallery: `at=dome` (close) and `at=lookback` (from the head of the
Stairway, looking back at it).

#### 4. The cloud

Today the cloud is one flat white sheet, 84 flattened balls standing in
it, and over the beach a stack of flat sheets of mist whose edges show.

- **A sea, not a sheet.** One mesh, about 1.4 km across and 96 by 96
  cells, finer near the ridge. Its surface rolls: two layers of noise,
  swells 40 to 60 m long and 1.2 m high and ripples 12 m long and 0.3 m
  high, drifting slowly north-east at different speeds. Moved in the
  vertex shader, so it costs nothing on the CPU. Toon-shaded in three
  tones (lit tops, the white, a blue-grey in the troughs), so the swells
  read at a distance.
- **No edge.** Its colour goes to the sky's haze over the last 300 m, so
  there is no line where it stops.
- **Where it meets the mountain.** No hard line there either: each vertex
  knows how far above the ground it is (baked from `groundH`), and within
  1.5 m of the ground the cloud thins to nothing. Along that line stand
  **billows**: clumps of three to six merged spheres, 3 to 8 m across,
  lapping a little way up the slope, in every valley head. About 60 of
  them (24 on Low), rising and falling half a metre.
- **Inside it** you are in fog, not behind a sheet. When the camera is
  under the cloud's top, the scene's fog becomes the cloud: pale grey,
  30 m of sight at the surface, 14 m of sight 3 m down, eased over half a
  second as you go in or come out. `ridge.js` keeps the game's own fog and
  puts it back on `dispose`. The stack of sheets over the beach goes.
- **From below** (the beach) the cloud is a grey ceiling with the same
  swells, and the face disappears up into it.
- **Low quality:** the mesh at 48 by 48 and still, 24 billows, the same
  fog.

Cost: one draw for the sea, one for the billows. Measure `debug.bench()`
on High and on Low at Pico do Areeiro and in the cloud at the saddle;
within half a millisecond of today.

#### 5. Where the cloud lies: peaks above, the low path below

Today the cloud is at 14 m, under the whole path (whose lowest point is
24.4 m), so you only ever look down on it.

- **The deck goes up to 29 m** (`CLOUD_DECK`). The path's heights, for
  reference: Pico do Areeiro 41.9, the head of the Stairway 38.8, its foot
  31.6, the tunnels 27.5 to 34.8, the boulder 26.2, the saddle 24.4, the
  hut 38.8, Pico Ruivo 44.4.
- **What that does:**
  - The three peaks stand clear: Areeiro by 13 m, Pico das Torres by
    11 m, Ruivo by 15 m.
  - The Stairway to Heaven comes down to within 3 m of the cloud: you walk
    down it towards the white.
  - Two stretches go under: from the far end of the first tunnel past the
    boulder to the second tunnel (152 to 171 m along), and from the last
    tunnel across the saddle (217 to 258 m). Together 60 m of the path's
    303, a fifth of it. At their deepest you are 3 m and 4.6 m down.
  - You climb out of the second one towards the hut and Ruivo, into the
    sun: the walk ends the way it begins.
  - The zigzag comes out of the cloud two thirds of the way up, 13 m below
    the summit, with no trick needed.
- **Finding your way in it.** With 14 m of sight:
  - a lantern at each end of both stretches and one in the middle of the
    saddle's (so no more than 25 m apart in the cloud). They burn by day
    in the cloud, lit or not, so there is always one in sight;
  - the coins there are 4 m apart, not 8: a trail to follow;
  - a waymark at each end.
- **Lost in the cloud** can no longer mean "below the deck", since the
  path goes below it. The new rule: you are lost when you are under the
  cloud's top and more than 8 m from any paving for 1.5 seconds. Then, as
  now, back to your last lantern with the same line. The beach and the
  zigzag are paving's neighbours all the way, so they need no exception.
  `ridge-layout.js` answers `lostAt(x, y, z)` and the level turns it into
  what `ashore.js` already understands. A long fall still sends you back
  as it does today.
- **The blade** under the Stairway is cut down to the new deck (its sheer
  drop is 24 m today; 12 m reaches the cloud now), which leaves less odd
  ground for the cloud to hide.
- **The level's edges** still have to end under the cloud. With the deck
  15 m higher that is easier, not harder.

The deck's height is one dial. If a fifth of the path in the cloud is too
much or too little when played, 28 m gives 51 m of path under and 30 m
gives 87 m.

Check: both summits, the sign, the nest and the head of the Stairway are
at least 5 m above the deck; at least 80% of the Stairway is above it;
between 10% and 30% of the path is under it, in no more than three
stretches, none deeper than 6 m; in every stretch under it the lanterns
are no more than 25 m apart; the climber walks the whole way without being
lost, and a test walker who leaves the path in the cloud is lost within
12 m.

#### 6. The rest of the look

The same pass takes in what else looks unfinished:
- **The ground.** The ash's layers are stripes on every slope today. They
  should show only on steep faces, as level bands that follow height, with
  heather mottled over the gentle ground and loose stones along the foot
  of each bank beside the path.
- **The plants.** The bushes are large bright discs. Heather is low, dark
  and in drifts; broom is taller with yellow flower. Smaller, darker, in
  clumps, none on bare rock.
- **The paving.** Slabs of two sizes with a darker joint between them;
  steps with a worn nosing; the kerb a different stone.
- **The hut**, the sign's posts, and the two summits' paving get the
  detail the radar station gets, to the same standard.

**Agree the shots first.** Before the work starts, pick the gallery views
that decide whether it's done, with a photo of the real place beside each
where there is one: `at=foot` (the Stairway), `at=stairway`, `at=tunnel`,
`at=dome`, `at=lookback`, `at=saddle` (in the cloud), `at=ruivo` and
`at=overview`. A sheet, `ridge-look`, holds those eight.

#### How Ridge 2b plugs in

| Piece | Change |
| --- | --- |
| `src/ashore/ridge-layout.js` | `CLOUD_DECK` 29; the tunnels' ribs in `ground` and the corridor left out of the grid; railings by the new rule, as runs; the bigger summit; the extra lanterns and coins in the cloud; `lostAt` |
| `src/ashore/ridge.js` | The cloud (its sea, billows and fog); the tunnels' liners; `lost` from `lostAt` |
| `src/ashore/ridge-art.js` | The liner and the mouths; a run of railing; the radar station; the ground's colours; plants, paving, the hut |
| `src/ashore/ridge-cloud.js` (new) | The cloud's mesh, shader and fog, if `ridge.js` passes about 450 lines with them in it |
| `src/ashore/ashore.js` | Nothing new, unless being lost needs its 1.5 s of grace there |
| `src/gallery/` | `at=dome`, `at=lookback`, `at=incloud`; the sheet `ridge-look` |
| `tools/check.mjs` | The checks listed under each item above, in `ridge` |

Saves: nothing changes. Pickups keep their ids; the new coins in the cloud
take new ones.

**Done when:** someone who has walked it looks at the eight shots and
doesn't wince; a tunnel looks like the mountain with a hole through it;
the railings can be counted in runs; the cloud has no edge, no flat sheet
and no visible seam with the ground; and you walk down the Stairway
towards the cloud, into it past the tunnels and at the saddle, and out of
it again to Pico Ruivo.

Still open: whether the cloud should sit at one height always, or a little
higher or lower by the hour (lower at noon, so the saddle clears); and
whether the tunnels should be properly dark, which needs the hand lantern
to light in them by day.

**What Ridge 2b built**, and where it differs from the spec above:
- **Tunnels** as specified: a rib in `ground`, a liner per tunnel
  (`tunnelLiner` in `ridge-art.js`), dressed stones round each mouth, the
  inside darkening to a quarter. The colliders are the same boxes, now
  inside the rock and never drawn.
- **Railings: 128 m in runs, not 120.** The crest and the Stairway alone
  are 94 m (both sides of 47 m), so 120 was never reachable; the budget in
  `ridge-validate.js` is 140 m and 20 runs. There were about 180 m. A
  landing's ring is its own run and does not join the path's.
- **The radar station** as specified, with the wall round the south of the
  summit and a wire fence to the west (not on three sides). 6.5 m paving.
- **The cloud** (`ridge-cloud.js`): the rolling sea is 1.5 km across and
  one density of mesh (not finer near the ridge); beyond it the same cloud
  lies flat out to the haze. It opens over you when you are down in it,
  because the camera is often above its top while you are below: the spec
  missed that. The fog is the scene's, lent a fog of this file's.
- **The deck at 29 m** as specified: 65 m of path under it in two
  stretches, 4.2 m at its deepest; five lanterns that burn by day
  (`beacon`, one line in `ashore.js`); coins every 4 m there.
- **The Ninho da Manta clears the cloud by 2.6 m**, not 5: it is a
  pinnacle that only just stands out of it. The check asks 2 m of it.
- **Lost in the cloud** needs one exception after all: the beach. It is
  under the cloud and most of it is more than 8 m from any paving.
- **Not built:** a worn nosing on the steps; the red light on the mast
  (Ridge 4).
- **Cost:** at Pico do Areeiro on High, about 5 ms a frame on the
  development Mac, from about 3: over the half millisecond the spec
  allowed. In the cloud at the saddle, about 3 ms. Low was not measured.

### Decisions (2026-11-30)

1. **Spindle Highlands.**
2. **The real Portuguese names**, on the sign and in the lines.
3. **A walk with two or three small, easy hops** on the way, and the
   harder hops only off the path.
4. **A cosmetic of its own:** the barrete de orelhas.
5. **No hint at all** before you find it.
6. **A welcome sign** where you come out of the cloud.
7. **The Stairway to Heaven is the showpiece**: drawn larger than the rest
   so it reads, framed from its head, and named by its English nickname.
8. **The first finish is a report** to the cartographer at Port Haven:
   gold, then the trail on the chart.

**Decided 2026-12-01:** the report pays 200 gold, and the barrete's colours
are free like the other hats (its pattern band takes the colour's dark
partner).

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
| P14 | 14.1 to 14.4: see *Phase 14 in smaller PRs* | — (14.3 and 13.2 meet at Saltmarsh, in either order) |
| Ridge | Ridge 1 to 4: see *The ridge walk in smaller PRs* | — |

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
  features are nine hand-built models. If it runs long, ship 14.2 and 14.3
  a port at a time; a port with a town and no feature yet is still better
  than five huts.
- **Styles against biomes:** style follows latitude, but Northwatch, a
  northern port, was dealt a tropical island: palms round a British town.
  Either keep it as the odd one out, or give it a temperate biome after
  the world's `rng()` calls, as Saltmarsh's peak is raised. Look at what
  else reads a port's biome before choosing.
- **A town nobody can walk in:** a full town invites landing. Ports stay
  menus in this phase; if the towns make that feel like a locked door,
  that is the argument for explorable ports later, not a reason to build
  smaller towns.
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).

Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
