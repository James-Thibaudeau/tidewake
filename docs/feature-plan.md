# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 13: the mountain wakes (13.2 and 13.3);
- Phase 15: coming home (Grandma's porch, the pressed-flower book, the old crew);
- Phase 16: more of the living sea (all three have shipped: the section points to them);
- Phase 17: more ways to move ashore (ladders, boulders to push, vines, outrunning a
  boulder, and Tumbledown Key, a level that uses all four);
- Phase 18: a level of its own for every ordinary island (plans that follow
  the island's shape, set pieces, and which moves each island is about);
- Phase 19: the avalanche on Frostspire (the ice slide becomes a run: you
  slide round the mountain with the snow behind you);
- the platforming ideas not yet tried, and what is left of the look-dev
  gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md). The designs
of everything that has shipped (phases 0–12, the town system and the six ports built on it, the northern lights,
the castaways, the ridge walk, ladders from Phase 17, the
first platforming improvements and the gallery) are in
[shipped-plans.md](shipped-plans.md). When a piece
ships, move its design there in the same PR.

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

Built (15.3): its design and how the build differs are *Phase 15.3* in
[shipped-plans.md](shipped-plans.md#phase-153-the-old-crew).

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

Shipped as 17.1. The design, and where the build differs, is in
[shipped-plans.md](shipped-plans.md) (*Phase 17.1: Ladders*). In short: a
level lists `level.ladders`, the rules are `ashore/ladders.js`, and the test
level (`tidewake.debug.moves()`) has seven of them. Boulders and vines
followed its pattern: a held state on the controller, a camera mode, a pose
and a stretch of the test level.

### Boulders to push

Shipped as 17.2. The design, and where the build differs, is in
[shipped-plans.md](shipped-plans.md) (*Phase 17.2: Boulders to push*). In
short: a level lists `level.boulders`, the rules are `ashore/boulders.js`,
a boulder is a moving collider (`level.movers`), and the test level
(`tidewake.debug.moves('b1')` to `'b4'`) has a step, two bridges and a
block of ice.

### Vines

Shipped as 17.3. The design, and where the build differs, is in
[shipped-plans.md](shipped-plans.md) (*Phase 17.3: Vines*). In short: a
level lists `level.vines`, the rules are `ashore/vines.js`, the camera
comes round side-on while you hang, and the test level
(`tidewake.debug.moves('v1')` to `'v5'`) has one over a creek, one over a
short drop and three in a row over a mere.

### Outrunning the boulder

Shipped as 17.4. The design, and where the build differs, is in
[shipped-plans.md](shipped-plans.md) (*Phase 17.4: Outrunning the
boulder*). In short: a level lists `level.run` (a path, the idol, the
gate, obstacles and coins placed along and across the path), and
`ashore/run.js` rides you down it with the boulder behind. Tuning and
limits are `ASHORE.chase`. The test gully (`tidewake.debug.run()`) has one
of everything.

### Tumbledown Key

Shipped as 17.5. The design, and where the build differs, is in
[shipped-plans.md](shipped-plans.md) (*Phase 17.5: Tumbledown Key*). In
short: the island the world's dice called Shell Islet, 800 m from
Windrest, is Tumbledown Key, with a hand-built level
(`ashore/tumbledown-layout.js`) that lists one boulder, five ladders, one
vine and a run of 327 m; the idol is a pendant for the Tailor.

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
| 17.1 | `feature/ladders` | **Shipped.** Ladders for any level, the camera behind you, the poses, the climber's `ladder` step, the test level | — |
| 17.2 | `feature/boulders` | **Shipped.** Boulders for any level: moving colliders, grooves and seats, steps and bridges, basalt into lava, ice blocks; on the test level | 17.1 (the test level) |
| 17.3 | `feature/vines` | **Shipped.** Vines for any level, the side-on camera; on the test level | 17.1 (the test level) |
| 17.4 | `feature/boulder-run` | **Shipped.** The run for any level: the ride, ducking, obstacles, the boulder, its camera, the `run` cue, a test gully reachable from `tidewake.debug` | — |
| 17.5 | `feature/tumbledown` | **Shipped.** Tumbledown Key: the level, its sea view, the idol | 17.1 to 17.4 |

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
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).

Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
