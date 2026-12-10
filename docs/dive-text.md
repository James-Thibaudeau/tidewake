# Under the keel: the words

Every line Phase 23 (diving) needs, in the order a player meets them.
**Not approved yet.** This is a first draft for the user to read; 23.6 (the
sites at sea and the gear) waits on it, and 23.2 to 23.5 use placeholders
until it is approved. Nothing in the game reads these lines yet. A change to
a line once it is approved is made in the code and here together.

The lines will live in `src/dive-text.js` (the gear, the prompts, under
water, the two places, the board's jobs), except the eight Sightings cards,
which go with the others in `src/story-text.js` (`SIGHTINGS`), Chips's line,
in `src/crew-text.js`, Sable's, in `src/rival-text.js` (`FRIEND`), and
Grandma's, in `src/home-text.js` (and as lines 55 and 56 of
[grandma-text.md](grandma-text.md)). Each line has a number to mark changes
against, and the key it will live under. The keys are a first guess.

Blanks the game fills in: `{gold}` a price, `{depth}` metres, `{n}` a count,
`{site}` a site as the chart names it (*the wreck off Gull Rock*), `{item}` a quest's item, `{port}` a port.

## The voice

- **Slow, quiet and curious.** Down there it is green light and your own
  breathing. Lines are short, and there are few of them: the walk is the
  point.
- **Nothing hurts.** Out of air is a tug on the hose and a laugh on deck,
  never a scare. The thing at the lip of the Deep looks, and that's all.
- Plain words, harbor not harbour, plain ASCII apostrophes. Metres as
  numbers: *10 m*.

## Open: for the user to pick

1. **The gear's names.** The plan's working names are *Copper helmet*,
   *Long hose*, *Deep lamp* (lines 2 to 4). They read well on the
   shipwright's grid; the draft keeps them.
2. **The drowned court's keepsake** (line 30). The draft makes it a carved
   fish on a cord, twin to the one on Grandma's mantelpiece that "looks
   disappointed in me" (her line 25). The other choice is a **seaweed-green
   cloak**, as the statues wear it.
3. **What the site list calls a site** on the chart and the board (`{site}`):
   by kind and the nearest island (*the wreck off Gull Rock*), or given names
   of their own like the landmarks. The draft assumes the first, which needs
   no new words.

---

## 1. The gear

A card at any shipwright once the Copper-Clad Hull is fitted, beside the
anchor's. Each tier says how deep, how far and how long.

| # | Where | Line |
|---|---|---|
| 1 | `GEAR.title` / `GEAR.text` (the card) | Diving gear / Go over the side and walk the sea floor. Your hose runs up to the ship. |
| 2 | `GEAR.tiers[1]` | Copper helmet: down to 10 m, 90 seconds of air. |
| 3 | `GEAR.tiers[2]` | Long hose: down to 20 m, and further from the ship. Two minutes of air. |
| 4 | `GEAR.tiers[3]` | Deep lamp: down to 35 m, and a light for night and the dark below. Two and a half minutes of air. |
| 5 | `GEAR.buy` / `GEAR.owned` | Buy: {gold} gold / Fitted |
| 6 | `GEAR.shipwright` (the first time the card shows) | "Copper and canvas, same as the salvage crews wear. Walk slow, breathe easy, and if you lose your footing, don't panic. You'll float." |

## 2. Going down

| # | Where | Line |
|---|---|---|
| 7 | `SITE.charted` (toast, the first sight of a site) | A dive site! Something dark under pale water. It's on your chart. |
| 8 | `SITE.prompt` (by the buoy, slow enough) | Dive |
| 9 | `SITE.slow` / `SITE.rough` / `SITE.dark` | Slow down to dive / Too rough to dive / Too dark to dive |
| 10 | `SITE.gear` (the site needs a longer hose) | Too deep for your hose. A longer one would reach. |
| 11 | `SITE.noGear` (no gear yet: once, the first time) | A dive site. The shipwright sells diving gear. |
| 12 | `DOWN.tip` (the first dive, at the anchor line) | Walk the sea floor. Hold jump to float down slowly. Duck into an air bell to fill your air. |

## 3. Under water

| # | Where | Line |
|---|---|---|
| 13 | `DOWN.air` (the dial's label) | Air |
| 14 | `DOWN.bell` (toast, the first air bell) | An air bell! Your air is full again. |
| 15 | `DOWN.low` (toast, a quarter left) | Air running low. Make for an air bell, or the line. |
| 16 | `DOWN.hose` (the first time the hose goes taut) | The hose won't reach. A longer one would. |
| 17 | `DOWN.up` (prompt, at the anchor line) | Go up |
| 18 | `DOWN.out` (toast, out of air) | Out of air! The hose hauls you up. |
| 19 | `DOWN.hauled` (toast, on deck) | Back on deck, puffing. You kept everything you found. |
| 20 | `DOWN.surfaced` (toast, up by the line) | Back on deck. {n} gold in the hold. |
| 21 | `DOWN.reload` (a voyage loaded during a dive) | You're back at the helm, by the buoy. |

## 4. What lives there

Eight new Sightings cards, each with a picture, seen by walking close. The
`hint` shows before you've seen it; the eye's card is hidden until seen.

| # | Key | `name` | `hint` | `about` |
|---|---|---|---|---|
| 22 | `shoal` | A silver shoal | Seen on reefs and in the kelp. | A thousand fish that move as one, part round you, and close up behind. |
| 23 | `ray` | A ray | Seen on sand, in warm water. | Flat as a rug on the sand, until it lifts off and flies. |
| 24 | `octopus` | An octopus | Seen among rocks and wrecks. | It's the colour of the rock. Then it isn't, and it's gone. |
| 25 | `seahorses` | Seahorses | Seen in the weed, in warm water. | Tails wrapped round the weed, holding on against the current. |
| 26 | `clam` | A giant clam | Seen on reefs, in warm water. | Big enough to sit in. It doesn't want you to. It shuts. |
| 27 | `turtleAsleep` | A sleeping turtle | Seen under ledges, in warm water. | Wedged under a ledge, fast asleep. Tiptoe. |
| 28 | `seal` | A seal | Seen under the ice. | It comes right up to your helmet to see what you are, then shows off. |
| 29 | `eye` | The eye below | *(hidden)* | At the lip of the Deep, something far below opened one eye, looked up at you, and closed it again. |

## 5. The two places

**The drowned court**, off Sunken Temple Isle: the half of the temple that
went under, where Journal V's "every room, every carving, every coin" was
written.

| # | Where | Line |
|---|---|---|
| 30 | `COURT.banner` (at the foot of the anchor line) | **The drowned court** / Every room, every carving, every coin |
| 31 | `COURT.chest` (its keepsake's name and card, decision 2) | Carved fish / A little stone fish on a cord, looking slightly disappointed in you. It has a twin on Grandma's mantelpiece. Find it in the Tailor's wardrobe. |

**The lip of the Deep**, at the edge of Sable's trench, only after Sable's
last chapter. No chest, no coins.

| # | Where | Line |
|---|---|---|
| 32 | `LIP.banner` | **The lip of the Deep** / The sea floor stops here |
| 33 | `LIP.edge` (toast, at the edge) | Your lamp finds the cliff going down, and down, and no bottom. |
| 34 | `LIP.eye` (toast, as it looks up) | Far below, something enormous turns over. One great eye opens and looks at you. Then it closes, and is gone. |

## 6. The board's jobs

A salvage job may name a dive site, offered only once your gear reaches it.

| # | Where | Line |
|---|---|---|
| 35 | `JOB.title` | The chest went down with her |
| 36 | `JOB.text` | A trader lost her strongbox at {site}. Dive for it and bring it back to {port}. |
| 37 | `JOB.kelp` / `JOB.reef` (two more for the board to choose from) | A fisherman dropped his grandfather's knife at {site}. "It's down there somewhere. Bring it up?" / The harbor's bell buoy lost its bell at {site}. It's somewhere on the bottom. |

## 7. Chips, Sable and Grandma

| # | Who | Line |
|---|---|---|
| 38 | Chips (`CREW_LINES.chips.dive`, at the upturned hull, once you own a helmet) | "A helmet! Mind you, I spent a year in one of those. Talk to the fish. They're better company than most carpenters." |
| 39 | Sable (`FRIEND.lines`, once you have dived) | You walk about on the bottom of the sea now? On purpose? After what we saw down there? You're madder than me. |

**Grandma** (`home-news.js`; lines 55 and 56 of [grandma-text.md](grandma-text.md)):

| # | Key | What you did | Her answer |
|---|---|---|---|
| 40 | `dive:first` | You tell her you walked on the sea floor in a copper helmet. | "On the bottom? He wanted to, you know. He tried the helmet on once, got stuck in it, and had to be sawn out. He never wore a hat again." |
| 41 | `dive:deep` | You tell her you stood at the lip of the Deep, and something looked back. | "It looked at you? Well, of course it did. You're worth a look. Have a biscuit, you've gone pale." |
