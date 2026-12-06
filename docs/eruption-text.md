# The mountain wakes: the words

Every line Phase 13.2 (the eruption) and 13.3 (the refugees' quests) need, in
the order a player meets them. **Approved as written on 2026-11-30**, which
was the last thing 13.2 waited on besides 13.1 and 4.9. Nothing in the game
reads these lines yet. A change to a line from here on is made in the code and
here together.

The lines live in `src/eruption-text.js` (the town, the run, the beach, the
quests) and `src/rival-text.js` (`EVACUATION`: everything Sable says). Each
line below has a number to mark changes against, and the key it lives under.

Blanks the game fills in: `{captain}` your name, `{dir}` a compass word,
`{trip}` / `{trips}` the trip and how many, `{safe}` / `{of}` / `{you}` /
`{sable}` the count, `{aboard}` how many are on your ship, `{hull}` a
percentage, `{n}` a count, `{item}` a quest item.

Sable has two sets: **rival** (the eruption comes right after the relic
scramble, or between *Dismasted* and the Deep on an old save) and **friend**
(an old save already past the Deep).

## Decided (2026-11-30)

1. **"You carried more" stays** (64), although it can't happen with today's
   numbers: each boat holds 15 and a trip moves 30, so a full run is 45 each
   and you only fall behind by sinking. The line is there if the rules change.
2. **"Harbor", not "harbour"**, as in the rest of the game. The harbormaster
   is never given a gender.
3. **Quest givers are roles, not names**: the quartermaster, the gardener,
   the harbormaster, the shipwright.
4. **A new story picture is drawn in 13.2**: the beach at Saffron Reach with
   the mountain burning across the water, for the first beach card (61).
   Until then the cards use `sunset` and `redwing`.
5. **The keepsake is the ash-grey neckerchief** (68-69).

The lines were then approved as written.

---

## 1. The call

The mountain goes up. At sea: a sound, a banner, a bell. Docked elsewhere: a
story card, then the top card on the Quest Board. There is no clock.

| # | Where | Line |
|---|---|---|
| 1 | `CALL.boom` (toast) | A deep boom rolls in from over the horizon. |
| 2 | `CALL.banner` | **Smoke over Saltmarsh!** / A column of smoke, far to the {dir} |
| 3 | `CALL.bell` (toast) | Faint across the water: a bell, ringing and ringing. |
| 4 | `CALL.card` (docked elsewhere) | **Smoke over Saltmarsh.** The pier goes quiet. Far to the {dir}, a column of smoke is climbing where there was only sky this morning. "That's Saltmarsh," somebody says. "That's their mountain." |
| 5 | `CALL.step` (tracker) | **Smoke over Saltmarsh.** The mountain behind Saltmarsh Harbor is smoking. Sail there and see what can be done. |
| 6 | `CALL.board` (Quest Board) | *Urgent* · **Smoke over Saltmarsh.** The mountain behind Saltmarsh Harbor has woken up. The town has more people than boats. Any ship that can carry passengers is asked to go. [Track it] |
| 7 | `CALL.still` (toast, if the game needs a reminder) | Saltmarsh's mountain is still smoking. |

## 2. Sable arrives

Within about 500u of Saltmarsh the Redwing comes in under full sail.

| # | Set | Line |
|---|---|---|
| 8 | rival | {captain}! Put your sails away. There's no race today. There are people on that dock. |
| 9 | rival | Take all you can carry across to the fishing jetty on Saffron Reach, then come back for more. I will do the same. |
| 10 | rival | Watch the sky. It's throwing things. |
| 11 | friend | {captain}! I knew you'd come. I'd have come for you. |
| 12 | friend | The whole town is on that dock. Carry all you can to the fishing jetty on Saffron Reach, and come back for more. |
| 13 | friend | Watch the sky. It's throwing things. |

## 3. The run

**Prompts, the HUD and the tracker** (`RUN`)

| # | Where | Line |
|---|---|---|
| 14 | `prompts.board` | Take townsfolk aboard |
| 15 | `prompts.boarding` (while held) | Taking townsfolk aboard... |
| 16 | `prompts.land` | Put them ashore |
| 17 | `prompts.landing` (while held) | Putting them ashore... |
| 18 | `prompts.tooFast` | Slow down to come alongside |
| 19 | `boarded` (toast) | {aboard} townsfolk aboard. Make for the jetty on Saffron Reach! |
| 20 | `landed` (toast) | {aboard} more safe ashore. |
| 21 | `loaded` (HUD note) | Loaded: your ship is slower, and turns wide |
| 22 | `panel.title` | Trip {trip} of {trips} |
| 23 | `panel.line` | Safe ashore: {safe} of {of}. You {you}, Sable {sable}. |
| 24 | `panel.aboard` | Aboard: {aboard} |
| 25 | `steps.board` | Come alongside Saltmarsh's dock and take the townsfolk aboard. |
| 26 | `steps.cross` | Carry them across the channel to the fishing jetty on Saffron Reach. |
| 27 | `steps.back` | Go back for more. The Redwing is doing the same. |
| 28 | `steps.last` | The last of the town is on its way. Get them to the jetty. |

All four tracker steps are titled **The mountain wakes**.

**Each trip opens with a banner** (`RUN.trips`)

| # | Trip | Banner |
|---|---|---|
| 29 | 1 | **The mountain is throwing fire** / Watch the water for glowing rings |
| 30 | 2 | **Lava on the mountainside** / The edge of the town is alight |
| 31 | 3 | **The summit has gone** / Ash is falling. Day turns to dusk. |

**Fireballs** (`RUN`)

| # | Where | Line |
|---|---|---|
| 32 | `fireTip` (the first one) | A glowing ring on the water is where a fireball will land. Turn, reef or let the sails out to be somewhere else. |
| 33 | `hit` | Hit! Fire on deck. |
| 34 | `near` | Near miss! |
| 35 | `fireOut` | The fire on deck is out. |

**Passing Sable in mid-channel**: one hail each time you pass, in order.

| # | Trip | Rival | Friend |
|---|---|---|---|
| 36 | 1 | Mine are ashore already! Keep up, {captain}! | First load ashore! Race you for the second. Joking. Mostly. |
| 37 | 1 | Is that as fast as your ship goes, loaded? Mine's faster. | Looking good, {captain}! Mind the sparks. |
| 38 | 2 | Watch the rings! It's aiming at us now. | Mind the rings! They come in pairs now. |
| 39 | 2 | The town is catching. Load fast and go! | The edge of the town's alight. Don't hang about at the dock! |
| 40 | 3 | Go! | Go! |

**The fishermen's patch**, putting people ashore with the hull under 25%:

| # | Line |
|---|---|
| 41 | The fishermen patch your hull up to {hull}%. It will do for one more crossing. |

**Trip 3: the harbormaster, the mast, the great wave**

| # | Who | Line |
|---|---|---|
| 42 | Sable, rival | The harbormaster won't leave the bell. Go on. I'll wait for them. / Go! Since when do I need a head start? |
| 43 | Sable, friend | The harbormaster won't leave the bell. Go, I'll wait for them. / Don't argue, {captain}. I'm faster. I'll be right behind you. |
| 44 | `RUN.bellStops` (toast) | Behind you, the bell stops ringing. |
| 45 | Sable, rival (`out`) | Got them! They're still holding the bell rope. Just the rope. |
| 46 | Sable, friend (`out`) | That's everyone. The whole town. Now go! |
| 47 | `RUN.mast` (toast) | A fireball clips the Redwing's mainmast. She sails on. |
| 48 | `RUN.slide` (banner) | **The mountainside is falling into the sea!** / A great wave is coming |
| 49 | Sable, rival (`wave`) | {captain}! The mountainside's gone into the sea! Turn into it! Bow-on, and reef! |
| 50 | Sable, friend (`wave`) | {captain}, behind you! Turn your bow into it and reef! Don't let it take you from astern! |
| 51 | `RUN.lastOut` (toast) | The Redwing is the last ship out of the ash. |

The wave's bearing warnings and what came of meeting it ("Bow-on, and over
the top.", "The wave caught you side-on!") are the rogue wave's, already in
`story-text.js` (`SEAS`).

**Loading a voyage saved mid-run**

| # | Line |
|---|---|
| 52 | Saltmarsh is still burning. Trip {trip} of {trips}. |

## 4. If the hull runs out

No wreck. The screen fades, everyone is pulled out, and you come to at the
jetty with the hull at 30%. Your passengers count as Sable's; the trip is
sailed again.

| # | Where | Line |
|---|---|---|
| 53 | `RESCUE.fade` | The ship goes over. Then cold water, and smoke, and somebody shouting your name. |
| 54 | `RESCUE.redwing` (if the Redwing was near) | Strong hands haul you over a red rail. Sable has a boathook in one hand and a townsman in the other. |
| 55 | `RESCUE.fishing` (if not) | A fishing boat comes out of the smoke. Its crew pull you in, and your passengers after you. |
| 56 | `RESCUE.wake` | You come to on the jetty at Saffron Reach, wrapped in a sail. Everyone who was aboard is ashore and counted. |
| 57 | `RESCUE.patched` | The fishermen have patched your ship to {hull}%. Your passengers went with Sable. Go back for the next ones. |
| 58 | `RESCUE.nothingLost` | No gold or cargo was lost. |
| 59 | Sable, rival (after R2) | Stop trying to drown, {captain}. I'm busy. / Your passengers are on my count now. Go and get some more. |
| 60 | Sable, friend (after R2) | Got you! Breathe. You're all right. / Your lot are on my count. I'll give them back if you ask nicely. Go on, back out there. |

## 5. On the beach

A story card in three parts: the town, Sable's tally, then what you learn
about Sable. It goes in the journal's Captain Sable tab as **The mountain
wakes**, with the line *"Sable turns toward smoke, not away from it."*

**Card 1** (`BEACH.first`, picture: sunset)

> 61 · **Safe ashore.** The whole town is on the beach at Saffron Reach,
> sitting on bundles, counting each other. Across the water the mountain
> burns, and the ash comes down on the sea like snow.

**Card 2, the tally** (picture: the Redwing), one of:

> 62 · **Even** (each carried a full share): Sable walks up the beach, black
> with soot, reading from the back of a chart. "All of them. Every last one.
> {you} on yours, {sable} on mine." A pause. "Dead level. Grandmother would
> have hated that."

> 63 · **Sable carried more** (you went down at least once): Sable walks up
> the beach, black with soot, reading from the back of a chart. "All of
> them. Every last one. {sable} on mine, {you} on yours." A pause. "I am not
> counting the ones I fished out of the water as a win. Much."

> 64 · **You carried more** (see decision 1): Sable walks up the beach, black
> with soot, reading from the back of a chart. "All of them. Every last one.
> {you} on yours, {sable} on mine." A long pause. "Fine. You carried more.
> Write it down, because I won't say it twice."

**Card 3** (picture: sunset), one of:

> 65 · **Rival:** "Everyone sails away from smoke," Sable says, sitting
> down in the sand. "I've always sailed toward it. Don't ask me why. There's
> no prize for it." They look at you sideways. "You came too, though."

> 66 · **Friend:** Sable sits down in the sand next to you. "Grandmother
> always turned toward smoke. I used to think it was showing off." They wipe
> their face and make it worse. "I'm glad it was you out there, {captain}."

**The town's thanks** (`BEACH`)

| # | Where | Line |
|---|---|---|
| 67 | `repair` | Hull repaired: the town's thanks |
| 68 | `keepsake.name` | Ash-grey neckerchief |
| 69 | `keepsake.text` | The town's sailmaker cut it from a sail that came through the ash. Find it in the Tailor's wardrobe. |

## 6. The town afterwards

| # | Where | Line |
|---|---|---|
| 70 | `NAMES.old` | Old Saltmarsh |
| 71 | `NAMES.new` | New Saltmarsh |
| 72 | `NAMES.sister` | Cinderhorn's little sister |
| 73 | `AFTER.talk` (harbor talk, one a day) | **The camp.** Everyone is sleeping under sailcloth for now. The children think it is the best thing that has ever happened. |
| 74 | | **The old mountain.** They call it Cinderhorn's little sister now. Nobody calls it "our mountain" any more. |
| 75 | | **The bell posts.** Four posts stand at the top of the beach, where the bell tower will go. Nobody builds anything inside them. |
| 76 | `AFTER.tooHot` (Old Saltmarsh, before the tempered chain) | Still too hot to land. The shipwright may know a way. |
| 77 | `AFTER.bell` (docking, once the bell is hung) | The bell of New Saltmarsh rings you in. |

## 7. The refugees' quests (13.3)

On New Saltmarsh's Quest Board under the heading **Saltmarsh, left behind**,
one at a time. If you are wrecked with an item aboard: *"The {item} washed
back up on Old Saltmarsh."* (78)

**Q1 · What floats** · asked by the quartermaster · fish five crates out of
the channel

- 79 · Board: When the town went, so did a lot of crates. Some of them
  float. Fish out what you can find in the channel. Anything helps.
- 80 · Item: Saltmarsh crate · Prompt: Fish out the crate · Tracker:
  Crates: {n} of 5
- 81 · Done: Lamp oil, salt fish, a whole crate of spoons. "Spoons," says
  the quartermaster. "Well. We'll eat properly, anyway."

**Q2 · The seed box** · asked by the gardener · the first houses above the
old dock

- 82 · Board: I kept every seed from every year in a tin box under the
  stairs. The house is in the first row above the old dock. If the box is
  still there, we can have gardens by spring.
- 83 · Item: Seed box · Tracker: Bring the seed box to New Saltmarsh
- 84 · Done: The gardener shakes the box, and it rattles. They sit down
  right there on the quay. By evening there are rows dug behind the camp.

**Q3 · The harbormaster's charts** · asked by the harbormaster · the harbor
office, across the lava stream

- 85 · Board: Thirty years of soundings, in a chest in the harbor office.
  The office is on the far side of the lava. I would go myself, but they
  took my boots off me.
- 86 · Item: Harbormaster's charts · Tracker: Bring the charts to New
  Saltmarsh
- 87 · Done: The harbormaster unrolls them on a barrel, weighting the
  corners with stones. "There. An island nobody else has. Copy it onto
  yours, {captain}. It's the least I owe you."

**Q4 · The shipwright's tools** · asked by the shipwright · the yard, along
the crumbling basalt

- 88 · Board: My tools are still in the yard, along the old shore, where the
  rock breaks up under you. I can't build a town with borrowed hammers.
- 89 · Item: Shipwright's tools · Tracker: Bring the tools to New Saltmarsh
- 90 · Done: The shipwright opens the roll and counts every chisel twice.
  "All here." Then, gruffly: "I've mixed a paint from the ash. It's yours,
  if you want it."
- 91 · Reward line: A new paint at the paint yard: cinder black.

**Q5 · The bell** · asked by the harbormaster · the tower's stump, near the
top

- 92 · Board: The bell is still up there, in what is left of the tower,
  near the top. I rang it until they carried me off. The town is too quiet
  without it.
- 93 · Item: The bell of Saltmarsh · Tracker: Bring the bell to New
  Saltmarsh
- 94 · Done: They hang it in the new tower that same evening, scaffolding
  and all. The harbormaster rings it once, then again, and the whole camp
  stops to listen. Saltmarsh has its voice back.

**Added in 13.3a** (not in the copy approved on 2026-11-30; plain labels the
quests needed, for the user to read)

| # | Where | Line |
|---|---|---|
| 95 | `REFUGEES.accept` (the card's button) | Accept |
| 96 | `REFUGEES.slow` (beside a crate, sailing too fast) | Slow down to fish out the crate |
| 97 | `REFUGEES.back` (all five crates aboard: the tracker and a toast) | Bring the crates to New Saltmarsh |
| 98 | `REFUGEES.charted` (after the charts' card) | The charts show {island}. It is on your chart now. |

Elsewhere the quests use words the game already had: "Quest taken: {title}",
"+{n} gold", "In the area" under the tracker, and the hold's "Saltmarsh
crate × 3".
