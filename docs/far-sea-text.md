# Past the edge of the chart: the words

Every line Phase 24 (the far sea) needs, in the order a player meets them.
**Not approved yet.** This is a first draft for the user to read; 24.5 (the
cairn) and 24.6 (the far harbor) wait on it, and 24.2 to 24.4 use
placeholders until it is approved. Nothing in the game reads these lines yet.
A change to a line once it is approved is made in the code and here together.

The lines will live in `src/far-text.js` (the Stores' shelf, the edge, the
crossing, Wren's calls, the chart and naming, the cairn, the crew out there,
the far harbor, the house), except what Sable says, which goes in
`src/rival-text.js` (`FAR`, beside `FRIEND`), and Grandma's lines, in
`src/home-text.js` (and as lines 57 to 65 of [grandma-text.md](grandma-text.md)).
Each line has a number to mark changes against, and the key it will live
under. The keys are a first guess for 24.2 to 24.7 to keep or rename.

Blanks the game fills in: `{captain}` your name, `{island}` a far island's
name as you gave it, `{harbor}` the far harbor's name (decision 1), `{cairn}`
the cairn island's name (decision 2), `{days}` / `{n}` a count, `{gold}` a
price, `{side}` port or starboard, `{points}` a count of points in words
(*Two*), `{day}` the day on the calendar, `{share}` the roof, the shutters
or the garden, `{flower}` the russet isles' flower (decision 5).

## The voice

- **Wonder, not farewell.** This is the part of the story where the sea gets
  bigger again. The cairn is where he stopped and you go on: it is a
  hand-over, not a grave. Nothing out here is sad for long.
- **The crew are on holiday.** They sailed with him at the end and never past
  the edge (decision 3). They're delighted, and they say so.
- **Sable at home** is Sable without the armour: proud of the place, a bit
  shy about it, and teasing to cover it.
- Plain words, short lines, harbor not harbour, plain ASCII apostrophes.
  The grandparents and his ship are never named; Sable is "they".

## Open: for the user to pick

1. **The far harbor's name.** It is Sable's home port and the crimson sails'.
   It lies in the russet isles (autumn colours).
   - **a. Rowanmouth.** Rowan trees are the red-berried ones; a harbor at a
     river's mouth. Sounds lived-in.
   - **b. Farhaven.** Port Haven's mirror on the far side. Plain, and Sable
     would pretend not to notice.
   - **c. Emberquay.** Red sails, red leaves. Brighter, more storybook.
2. **The cairn island's name**, the one name in the far sea he gave. His
   names are jokes (*Cat's Nap*, the one named after lunch).
   - **a. Far Enough.**
   - **b. Turnabout.**
   - **c. Kettle Island** (goes with page option 3b: he thought of the kettle).
3. **What the cairn's page says, and so when he was here.** Journal VII has
   him turn for home at the top of the map, at the end. This page is from
   another, earlier voyage that no journal tells, and the crew below don't
   know about it (all three options keep that true).
   - **a. He followed the crimson sails.** Young, before the crew, he chased
     Sable's grandmother off the edge of the chart, lost her, landed here,
     and turned back. It explains how the crimson sails come and go.
   - **b. He turned back for home.** He found a whole new sea, and chose the
     kitchen. Warm, and it echoes Journal VII without repeating it.
   - **c. He ran out of biscuits.** The funny one: he meant to go on, the
     stores said no, and he leaves the names to whoever comes next.
   The three pages are lines 46a, 46b and 46c. Line 47 (his sign-off) goes
   with whichever is picked.
4. **The calm water round the far harbor** has no name in `SEAS` yet (line 59):
   **a.** *{harbor} Roads*, **b.** *The Lee*, **c.** *Still water*.
5. **The russet isles' flower** (line 96): **a.** *fire heather*,
   **b.** *rowan blossom* (pairs with 1a), **c.** *ember aster*.

---

## 1. Fitting out

At Port Haven's Stores, with his ship chosen. A shelf beside the rockets.

| # | Where | Line |
|---|---|---|
| 1 | `STORES.title` | Provisions |
| 2 | `STORES.text` | Food and fresh water for a long voyage, by the day. Her lockers hold {days} days. |
| 3 | `STORES.aboard` | Aboard: {days} days |
| 4 | `STORES.buy` / `STORES.fill` (buttons) | Buy a day: {gold} gold / Fill her lockers: {gold} gold |
| 5 | `STORES.full` | Her lockers are full. |
| 6 | `STORES.own` (your own boat chosen) | Only his ship has lockers for a long voyage. |

## 2. At the edge

In the Outer Swell, where the current used to turn you.

| # | Where | Line |
|---|---|---|
| 7 | `EDGE.title` (the card) | Past here the chart is blank. |
| 8 | `EDGE.text` | The current that always turned you back has let go of her. Ahead is open sea, and no chart has a single line on it. |
| 9 | `EDGE.go` / `EDGE.stay` (buttons) | Sail on / Not today |
| 10 | `EDGE.stores` (toast: his ship, too few stores) | Not enough in her lockers for the crossing. Take on provisions at Port Haven. |
| 11 | `EDGE.own` (the shipwright at Port Haven, the first time your own boat is turned) | "Turned you back, did it? That current turns anything with a small hold and no one to stand a watch. His ship has the lockers for a long voyage. Take her." |
| 12 | `EDGE.empty` (the shipwright, the first time his ship is turned for want of stores) | "You'll want more than a sandwich out there. The Stores sell provisions by the day. Fill her up." |

## 3. The crossing

About a minute at the helm in a long swell, while two days pass.

| # | Where | Line |
|---|---|---|
| 13 | `CROSS.banner` | **Off the chart** / Open sea, two days of it |
| 14 | `CROSS.day1` (toast) | Day one. Nothing but swell, all the way round. |
| 15 | `CROSS.day2` (toast) | Day two. A strange bird rides the yard for an hour, then flies on ahead. |
| 16 | `CROSS.land` (banner) | **Land** / A smudge on the horizon, where no chart has anything |
| 17 | `CROSS.landNoWren` (toast, Wren not aboard) | A smudge on the horizon, dead ahead. |
| 18 | `CROSS.again` (banner, every crossing after the first) | **Past the edge** / The far sea |

**Coming home**

| # | Where | Line |
|---|---|---|
| 19 | `HOME.pause` (the pause screen's button) | Turn for home |
| 20 | `HOME.card` (the card at the far sea's near edge) | Turn for home? The crossing back takes none of your stores. |
| 21 | `HOME.banner` (Port Haven's light ahead) | **Home waters** / Port Haven's light, right where you left it |
| 22 | `HOME.low` (toast, one day of stores left) | One day of stores left. When they run out, the crew will take her home. |
| 23 | `HOME.out` (toast, the stores run out) | The last of the stores is gone. The crew turn her for home. Your gold is safe in the hold. |

## 4. Wren's calls

Wren is the lookout (15.3). Once she is aboard, she calls what the spyglass
would show you, out loud. One call an island, the first time it's in sight.

| # | Where | Line |
|---|---|---|
| 24 | `CALL.ahead` | Land! Dead ahead! |
| 25 | `CALL.bow` | Land! {points} points to {side}! |
| 26 | `CALL.beam` | Land on the {side} beam! |
| 27 | `CALL.astern` | Land astern! We sailed right past it. Don't tell anyone. |
| 28 | `CALL.reef` | Rocks! Broken water off the {side} bow! |
| 29 | `CALL.harbor` | Sails! A town, and three piers! |

## 5. The blank chart and naming

| # | Where | Line |
|---|---|---|
| 30 | `CHART.title` (the far page) | Past the edge |
| 31 | `CHART.blank` (the far page, before anything is drawn) | Nothing here yet but you. |
| 32 | `CHART.wayIn` (beside the edge you came in by) | Where you came in |
| 33 | `CHART.unnamed` (the chart, the banner) | Unnamed island |
| 34 | `NAME.title` (the card, first time on a far beach) | Nobody has named this island. |
| 35 | `NAME.text` | It's yours to name. Pick one of these, or write your own. |
| 36 | `NAME.own` / `NAME.later` / `NAME.ok` (buttons) | Write my own / Later / Name it |
| 37 | `NAME.bad` (what was typed can't be a name) | Letters, spaces, hyphens and apostrophes only, up to 20 letters. |
| 38 | `NAME.taken` | There's an island called that already. |
| 39 | `NAME.done` (toast) | {island}. It's on your chart now, in your own hand. |
| 40 | `NAME.change` (at the far harbor's and Port Haven's chart; at sea it says why not) | Change a name / Names can be changed in port. |
| 41 | `MAP.title` (the title block, every far island named) | Charted and named by {captain} / {day} |
| 42 | `MAP.banner` | **A finished map** / Every island past the edge has a name |

## 6. His last cairn

The island nearest the way in. A cairn on the beach, a page under a stone.

| # | Where | Line |
|---|---|---|
| 43 | `CAIRN.banner` (sailing up) | **{cairn}** / Named already, in a hand you know |
| 44 | `CAIRN.prompt` (by the cairn) | Lift the top stone |
| 45 | `CAIRN.eyebrow` / `CAIRN.title` (the card) | A page under a stone / As far as he got |

**The page**, one of (decision 3). In his journal's voice.

> 46a · **He followed the crimson sails.** "She went over the edge of the
> chart this morning as if it wasn't there, so I went after her. Lost her
> in the night. Found this instead. A whole sea, and not a name on it. I
> could stay out here for years. But there is somebody at home who will
> want to know where I've been, and I'd like to be the one to tell her.
> Let the crimson sails have the far side. I'll have the kitchen."

> 46b · **He turned back for home.** "Past the edge of every chart, and the
> islands go on and on. I could name them for the rest of my life. I
> thought about it for a whole afternoon, sitting on this beach. Then I
> thought about the kettle, and who'd be filling it. So this is as far as
> I go. Whoever comes next: they're yours. Choose better names than I
> did."

> 46c · **He ran out of biscuits.** "I meant to go on. I had a list of
> names ready. Then I counted the stores, and the stores won. This
> is as far as I get. I've called this one {cairn}, because it is. The
> rest are for whoever comes after me. Don't call any of them after your
> lunch. Trust me."

| # | Where | Line |
|---|---|---|
| 47 | the page's sign-off (with whichever is picked) | Turned for home, and glad to |
| 48 | `CAIRN.after` (toast, once the card closes) | Everything past here is yours to name. |
| 49 | `CAIRN.chart` (the cairn island on the far page) | Named by him |

## 7. His crew, out there

Each of the six who are aboard says one line on the first crossing, one
somewhere at sea (after you've named an island: `{island}` is the last one
named), and one at the cairn. They change nothing.

| # | Who | First crossing | At sea | At the cairn |
|---|---|---|---|---|
| 50 | Hattie, the cook | "Two days of my soup and not one complaint. I'll take that as a yes." | "{island}! I'll make a soup and call it that. You'll like it, or else." | "A pile of stones and a page, and not a crumb. He never could pack a proper lunch." |
| 51 | Bram, the bosun | "Forty years at sea and I've never been off the chart. Hold the mast, someone. I want to sing." | "{island}. Good name. Short enough to shout in a gale." | "He went past the edge and never told me. I'd have come, you know. I'd have steered." |
| 52 | Wren, the lookout | "Nothing ahead but ocean. Best view I've had in twenty years." | "I see three more out there you haven't named. Hurry up." | "He always made me call land first, then said he'd seen it. This one he really did see first." |
| 53 | Chips, the carpenter | "Listen to her creak. That's a happy ship, that is." | "{island}. I'll carve you a sign for it. Measure twice." | "He built it well, for a man who couldn't put up a shelf. Not one stone's moved." |
| 54 | Ingrid, the navigator | "No chart, no soundings, no idea. Wonderful. Wake me if we hit anything." | "{island}. I'll ink it in properly when we're home." | "That's his hand on the page. I'd know it anywhere. It's dreadful." |
| 55 | Pip, the cabin hand | "Can I steer? Just for a bit? I won't tell anyone it was a gale this time." | "{island}! Can the next one be called Pip? Just a little one." | "He told me once that the best islands are the ones you go back for. I thought he meant Port Haven." |

## 8. The far harbor

On the far side, facing the way in. Three piers; the Redwing at the third.
A port like any other once found.

| # | Where | Line |
|---|---|---|
| 56 | `HARBOR.banner` (first sight) | **{harbor}** / Three piers, and a house on the hill |
| 57 | `HARBOR.found` (toast, first dock) | {harbor} is on your chart. You can bank, save and mend here, and buy provisions. |
| 58 | `HARBOR.wake` (coming to here after a wreck) | You come to on the quay at {harbor}, with a blanket round you and a crowd asking questions. |
| 59 | `SEAS.pocket` (the calm water round it, decision 4) | {harbor} Roads |

**The race in**, the first time, once Sable's story is done (the Deep).
Sable meets you off the last island and races you to the third pier, for fun.

| # | Where | Line |
|---|---|---|
| 60 | Sable (`FAR.hail`) | {captain}! You came! Past the edge and everything. / See the third pier? That's ours. Race you to it. Just for fun. Mostly. |
| 61 | `FAR.prompt` | Race Sable to the third pier |
| 62 | Sable, you win (`FAR.win`) | You beat me into my own harbor. They'll never let me forget this. |
| 63 | Sable, you lose (`FAR.lose`) | Mine! I know every rock in this water. That's not cheating, it's growing up here. |

**The town turns out**: a story card, then Sable's.

> 64 · **The quay.** The whole town is on the quay. Someone rings a bell,
> and children are running along the piers shouting "Crimson sails!" Then
> they see your ship coming in behind, and go quiet, and look at each
> other.

> 65 · **The slow boat.** An old woman with a stick walks right to the edge
> of the quay and looks at your ship for a long time. "The slow boat," she
> says at last. "Well, I never. The captain used to talk about that ship
> every winter. Welcome to {harbor}, grandchild."

> 66 · **Sable.** Sable is red to the ears. "I told them about you. I may
> have made you sound taller." They shove their hands in their pockets.
> "Come on. I'll show you where we keep the good biscuits."

**Harbor talk**, one a day (the board, and in 22's townsfolk's mouths):

| # | Line |
|---|---|
| 67 | **The crimson sails.** Everyone here remembers them. Every spring they'd sail off the edge of the world, and every autumn they'd come back with a story about a slow boat. |
| 68 | **The house on the hill.** Its shutters have been closed for years. Nobody says whose it was. *(Before the Deep: the only line about it.)* |
| 69 | **The house on the hill.** It was the captain's. The crimson sails, that is. Sold, to buy a faster ship. People here think that was exactly like her. *(After the Deep, until the house is bought.)* |
| 70 | **The new chart.** A copy of your far page is pinned up in the harbor office. The harbormaster has corrected your spelling of three islands, in pencil. |

**Sable on the pier**, by the Redwing, one a day (after the race in; the
rematch card stays as it is in the home sea's ports):

| # | Line |
|---|---|
| 71 | Third pier. I told you I'd get it wrong. I got it right first time. |
| 72 | Grandmother learned to sail in this harbor. So did I. I hit that post there. Don't look at it. |
| 73 | How do I cross with no crew? Same as her. A lot of biscuits, and not much sleep. |
| 74 | I named nothing on the way over, you know. Not one island. Grandmother thought naming things was showing off. I think she was jealous. |

## 9. The house on the hill

On the far harbor's board, only once Sable's story is done. Three shares of
4,000 gold, paid once each: the roof, the shutters, the garden. Sable isn't
told.

| # | Where | Line |
|---|---|---|
| 75 | `HOUSE.title` (the board) | The house on the hill |
| 76 | `HOUSE.text` | For sale again. The roof leaks, the shutters hang, and the garden has gone wild. Sable sold it to buy the Redwing, and has never once walked up to look at it. |
| 77 | `HOUSE.shares` (the three, with their price) | The roof / The shutters / The garden |
| 78 | `HOUSE.pay` (button) | Pay for the {share}: {gold} gold |
| 79 | `HOUSE.roof` (toast, the first share) | New slates on the roof. Down in the town, people are asking who bought it. Nobody knows. |
| 80 | `HOUSE.shutters` (toast, the second) | The shutters are mended and painted crimson. Of course they are. |
| 81 | `HOUSE.garden` (toast, the third) | The garden is dug and planted, with a bench where you can see the whole harbor. |

**The third share paid**: a story card at dusk, then Sable.

> 82 · **A light on the hill.** At dusk the whole of {harbor} looks up. In
> the house on the hill, a lamp is lit in the front window, the way one is
> above Port Haven every night.

> 83 · **Sable.** Sable is on the quay, staring up at the hill. "Somebody's
> lit Grandmother's window." They don't look at you. "Somebody impossible."
> A long breath. "Come up for supper, {captain}. I'll cook. Her recipe. It
> was always terrible."

| # | Where | Line |
|---|---|---|
| 84 | Sable on the pier, afterwards (joins 71 to 74) | I sleep up at the house now. The Redwing sulks. She'll get over it. |
| 85 | Harbor talk, afterwards (in place of 69) | **The house on the hill.** The lamp's lit every night now. Nobody asks who paid. Everybody knows. |

## 10. Grandma

News told on the porch, oldest first, three a visit (`home-news.js`). Lines
57 to 65 of [grandma-text.md](grandma-text.md) (52 to 56 are drafted for
Phases 22 and 23).

| # | Key | What you did | Her answer |
|---|---|---|---|
| 86 | `far:crossed` | You tell her you sailed his ship off the edge of the chart. | "Off the edge! I've sat here two days pretending to knit. Look. One row. Now tell me what's out there." |
| 87 | `far:cairn` | You tell her about his cairn on the far side, and the page under the stone. | "He came home a fortnight late once, and wouldn't say where he'd been. Only that he'd thought of me the whole way back. So that's where." |
| 88 | `far:named` | You tell her you named an island {island}. | "You called it what? Well. He named one after his lunch, so you're already ahead." |
| 89 | `far:names5` | You tell her {n} islands past the edge have your names on them now. | "{n}! He'd be green. Sit down and tell me every one, slowly, and spell them." |
| 90 | `far:stores` | You tell her the stores ran out, and the crew brought you home. | "Came home hungry? So did he, every time. The crew used to say they could smell my kitchen from the edge of the chart." |
| 91 | `far:harbor` | You tell her about {harbor}, and Sable's pier. | "Third pier along? I'd have got it wrong too. Did they cry? You don't have to say. They did." |
| 92 | `far:russet` | You give her a sprig of {flower} from the russet isles, for the book. | "Red leaves in my book. It'll be the best page we have. Don't tell the moonflower." |
| 93 | `far:house` | You tell her you bought back the house on the hill for Sable. | "With your own gold? Come here. No, closer. That's the best thing anyone in this family ever spent money on, and he once bought me a piano." |
| 94 | `far:map` | You show her the far page, with every island named in your hand. | "Every one. Your writing's neater than his. Pin it up by his, and don't tell him I said so." |

## 11. The book's far page

| # | Where | Line |
|---|---|---|
| 95 | `BOOK.far` (the page's title and line, 24.4) | Past the Edge / A flower from every island you named, as he brought her one from every island he named. |
| 96 | `FLOWERS.russet` (the flower's name and its card, decision 5) | Fire heather / It grows only on the russet isles, and turns redder as the year goes on. |
