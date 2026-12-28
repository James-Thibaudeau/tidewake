# Past the edge of the chart: the words

Every line Phase 24 (the far sea) needs, in the order a player meets them.
**Approved by the user, 2026-12-23**, with the five decisions below. All of it
is in the game since 24.8. A change to a line is made in the code and here
together; the `far` and `voyage` checks hold most of them to this file.
The two fishing villages (24.7, [section 12](#12-the-two-fishing-villages-247)),
and Grandma's lines 132 and 133, were **approved by the user, 2026-12-25**, as
drafted, with the recommended choices; built in 24.7 and 24.8.
Lines 134 to 144, what Rowanmouth says on foot (24.6b, at the end of section 8),
were **approved by the user, 2026-12-26**, as drafted, and so were the two
keepsakes' hints at the end of section 12. **Waiting to be read:**
the two short labels marked *new* in section 8, and lines 145 to 160 in
[section 13](#13-together-248-working-lines-waiting-to-be-read).

The lines will live in `src/far-text.js` (the Stores' shelf, the edge, the
crossing, Wren's calls, the chart and naming, the cairn, the crew out there,
the far harbor, the house), except what Sable says, which goes in
`src/rival-text.js` (`FAR`, beside `FRIEND`), and Grandma's lines, in
`src/home-text.js` (and as lines 57 to 67 of [grandma-text.md](grandma-text.md)).
Each line has a number to mark changes against, and the key it will live
under. The keys are a first guess for 24.2 to 24.7 to keep or rename.

Blanks the game fills in: `{captain}` your name, `{island}` a far island's
name as you gave it, `{harbor}` the far harbor's name (*Rowanmouth*), `{cairn}`
the cairn island's name (*Far Enough*), `{days}` / `{n}` a count, `{gold}` a
price, `{side}` port or starboard, `{points}` a count of points in words
(*Two*), `{day}` the day on the calendar, `{share}` the roof, the shutters
or the garden, `{flower}` the russet isles' flower (*rowan blossom*).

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

## Decided by the user, 2026-12-23

1. **The far harbor is Rowanmouth.** Rowan trees are the red-berried ones; a
   harbor at a river's mouth. It is Sable's home port and the crimson sails',
   in the russet isles. (Not taken: *Farhaven*, *Emberquay*.)
2. **The cairn's island is Far Enough**, the one name in the far sea he gave.
   (Not taken: *Turnabout*, *Kettle Island*.)
3. **The cairn's page is "He turned back for home"** (line 46b), signed off
   with line 47. He found a whole new sea, and chose the kitchen; it echoes
   Journal VII without repeating it. This page is from another, earlier voyage
   that no journal tells, and the crew don't know about it. (Dropped: 46a, *He
   followed the crimson sails*, and 46c, *He ran out of biscuits*.)
4. **The calm water round the far harbor is Rowanmouth Roads** (line 59).
   (Not taken: *The Lee*, *Still water*.)
5. **The russet isles' flower is rowan blossom** (line 96). Its id in the code
   and in saves stays `ember`. (Not taken: *fire heather*, *ember aster*.)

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
| 43 | `CAIRN.banner` (sailing up) | **Far Enough** / Named already, in a hand you know |
| 44 | `CAIRN.prompt` (by the cairn) | Lift the top stone |
| 45 | `CAIRN.eyebrow` / `CAIRN.title` (the card) | A page under a stone / As far as he got |

**The page** (decision 3), in his journal's voice.

> 46b · **He turned back for home.** "Past the edge of every chart, and the
> islands go on and on. I could name them for the rest of my life. I
> thought about it for a whole afternoon, sitting on this beach. Then I
> thought about the kettle, and who'd be filling it. So this is as far as
> I go. Whoever comes next: they're yours. Choose better names than I
> did."

| # | Where | Line |
|---|---|---|
| 47 | the page's sign-off | Turned for home, and glad to |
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
| 59 | `SEAS.pocket` (the calm water round it, decision 4) | Rowanmouth Roads |

**The race in**, the first time, once Sable's story is done (the Deep).
Sable meets you off the last island and races you to the third pier, for fun.

| # | Where | Line |
|---|---|---|
| 60 | Sable (`FAR.hail`) | {captain}! You came! Past the edge and everything. / See the third pier? That's ours. Race you to it. Just for fun. Mostly. |
| 61 | `FAR.prompt` | Race Sable to the third pier |
| 62 | Sable, you win (`FAR.win`) | You beat me into my own harbor. They'll never let me forget this. |
| 63 | Sable, you lose (`FAR.lose`) | Mine! I know every rock in this water. That's not cheating, it's growing up here. |
| new | The race's panel, while it is on (added in 24.6b, not yet read) | To the third pier |
| new | The title over 71 to 74 on the board (added in 24.6b, not yet read) | By the third pier |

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

**On foot (24.6b).** Lines 134 to 144 were written as the harbor's town was
built, and **approved by the user, 2026-12-26**, as drafted.
The way up is the path from the square; the bench stands beside it, just
below the house. Sable is on the third pier, and says 71 to 74.

| # | Who | Line |
|---|---|---|
| 134 | The old salt, first word (`FIRST_WORD`) | Follow the path up from the square. There's a bench just below the house on the hill, and you can count every mast from it. |
| 135 | The shipwright | "Cedar and copper, same as on your side. It's the varnish that's different." / "You came over the edge in that? Let me see her seams." |
| 136 | The painter | "Vermilion. One colour, and forty words for it. That gate takes eleven pots." / "Not vermilion for a hull. Everybody would think you were a gate." |
| 137 | The chandler | "Rice, pickles, lamp oil. Fill the lockers. It's a long way back." / "Rockets? We let ours off when a ship comes home. You'll do." |
| 138 | The old salt | "Every boat that comes in goes through the gate. Go round it, and you buy the whole quay supper." / "I've never been over the edge myself. Somebody has to be here when they come back." |
| 139 | The Tailor | "Indigo for work, red for feast days. It's nearly always a feast day." / "Hold your arms out. Wide sleeves, see? You could carry a cat in there." |
| 140 | A child with a net | "I'm not catching anything. I just like it when the big ships come through the gate." |
| 141 | Somebody with paint on their nose | "The gate wants painting again. By the time I reach the far post, the near one's faded." |
| 142 | A girl with a basket of berries | "Rowan berries. Too sour to eat. We eat them anyway, with honey." |
| 143 | Somebody raking leaves | "I rake the leaves down the hill, and the wind brings them up again. We've an understanding." |

**The bench below the house**, and what waits there (`KEEPSAKES`; a hat,
*Racing headband*, not listed in the wardrobe until you have it, so it
gives nothing away):

| # | Where | Line |
|---|---|---|
| 144 | `KEEPSAKES.Rowanmouth` | Red cotton, twisted and tied at the front, the way the crews in Rowanmouth wear it to race. Find it in the Tailor's wardrobe. |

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
57 to 67 of [grandma-text.md](grandma-text.md) (52 to 56 are drafted for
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
| 132 | `far:north` | You tell her about Warmwell, and the springs in the snow. | "Hot water out of the ground, and nobody charging for it? He'd have moved there, and I'd have had to go and fetch him." |
| 133 | `far:south` | You tell her about Lionhead, and the light five roofs high. | "Five flights to light a lamp. I light mine from the armchair. Did the cat like you? Cats always know." |

## 11. The book's far page

| # | Where | Line |
|---|---|---|
| 95 | `BOOK.far` (the page's title and line, 24.4) | Past the Edge / A flower from every island you named, as he brought her one from every island he named. |
| 96 | `FLOWERS.russet` (the flower's name and its card, decision 5) | Rowan blossom / It grows only on the russet isles, and turns redder as the year goes on. |

---

## 12. The two fishing villages (24.7)

**Approved by the user, 2026-12-25**, as drafted, with the choices below.
Lines 97 to 102 and 115 to 120 are built (24.7's sailing half, as
`FAR_TEXT.villages`), and so are 103 to 114 and 121 to 131 (its half on
foot, in `town-text.js`). Lines 97 to 131 (Grandma's news of the villages, 132 and 133,
is in section 10); sections 1 to 11 are as approved and their numbers
don't move. The villages are the eleventh and twelfth ports, both in the
eastern style (*The eastern ports* in [feature-plan.md](feature-plan.md)):
small, a short quay, one pier, three or four rows up the hill. A village is
a port like any other once found (bank, save, mend, provisions), and a
wreck out there comes to whichever far port you docked at last.

What a village says on foot is the shape of a Phase 22 town
([town-text.md](town-text.md)): the old salt's first word, two lines for
each keeper, four townsfolk with a line of their own (the rest say harbor
talk), and the keepsake by the bench. The bench's banner is the one every
town has (*"The best seat in {port}"*). If a village ends up with fewer
places than five, its lines for the missing ones are dropped.

The voice is the file's: these are working places, cold or hot, where
people fish and are pleased to see you. Nothing in either town is written
on, so no line mentions a sign or lettering.

### The names

Neither name clashes with a port, a landmark or a part of an island's name
(`island-names.js`); neither may be given to a far island (as Rowanmouth
and Far Enough can't).

**The northern village** (snow, thatch, the hot springs at the shore).

- **Warmwell** *(recommended)*. A warm well in the snow: says what it has, and
  sounds like a place people have lived for a long time.
- *Kettle Cove*. The whole shore steams like a kettle. It echoes his page at
  the cairn (*"I thought about the kettle"*), which may be one echo too many;
  *Kettle Island* was a name not taken for the cairn.
- *Snowsteam*. Plain, but reads more as weather than a place.

**The southern village** (red tile, coral stone, the pagoda on the headland
that is its light).

- **Lionhead** *(recommended)*. The headland the pagoda stands on, and the clay
  lion-dogs on every ridge.
- *Fiveroofs*. The pagoda, five roofs high, seen from the sea. Plainer.
- *Redtile Point*. Says the look, but sounds like any red-roofed town.

### Warmwell, the northern village

| # | Where | Line |
|---|---|---|
| 97 | `VILLAGE.north.banner` (first sight) | **Warmwell** / Snow on the roofs, and steam all along the shore |
| 98 | `VILLAGE.north.found` (toast, first dock) | Warmwell is on your chart. You can bank, save and mend here, and buy provisions. |
| 99 | `VILLAGE.north.wake` (coming to here after a wreck) | You come to in Warmwell, up to your chin in a hot spring, with somebody's grandad keeping an eye on you. |

The calm water: the far sea's only calm pocket is round the harbor
(Rowanmouth Roads, line 59), so the villages' water needs no name.

**Harbor talk**, one a day (the board, and in the townsfolk's mouths):

| # | Line |
|---|---|
| 100 | **The springs.** Nobody in Warmwell stays cold for long. Fish all morning in the snow, sit in the springs all afternoon. |
| 101 | **Lunch.** Lower a basket of eggs into the hottest pool and count to three hundred. That's lunch. Count to four hundred and it's an argument. |
| 102 | **The crimson sails.** They used to put in here every spring on the way north, for a soak. The captain always took the hottest pool and said it was lukewarm. |

**On foot.** The way up climbs past the springs to a bench on the rocks
above them.

| # | Who | Line |
|---|---|---|
| 103 | The old salt, first word (`FIRST_WORD`) | Boots off at the springs, and nowhere else. The path up starts behind the drying racks. There's a bench at the top where the steam can't find you. |
| 104 | The shipwright | "Ice is hard on a hull. Cedar's harder. Let me see her." / "I steam the planks in the springs to bend them. Saves the firewood." |
| 105 | The painter | "Dark cedar, white snow. Any colour looks loud up here." / "Paint dries slow in the cold. Go and sit in the springs while you wait." |
| 106 | The chandler | "Provisions for the crossing? Dried fish. It's always dried fish." / "Lamp oil, rope, and a towel. You'll want the towel." |
| 107 | The old salt | "Thick steam tonight. That means it's cold out, not warm in." / "Every boat here has come in iced to the rail at least once. Then it's straight in the springs, crew and all." |
| 108 | The Tailor | "Quilted, two layers, wool between. Nobody fishes here in less." / "Your sleeves are wet. Everybody's sleeves are wet in Warmwell." |
| 109 | A fisher back from the nets | "Out at dawn, back by noon, in the springs by one. Best job there is." |
| 110 | A boy with a basket of eggs | "Three hundred and they're perfect. I lost count at a hundred and twelve. These might be soup." |
| 111 | An old woman in the springs | "Come in, the water's lovely. No, leave your boots. Not on my head." |
| 112 | Somebody clearing snow off the thatch | "Too much snow and the roof comes in. Too little and the house is cold. I live up here, mostly." |
| 113 | `SPRINGS.in` (toast, the first time you wade into a pool) | Warm right through. Your boots will take a week to dry. |

**The bench above the springs**, and what waits there (`KEEPSAKES`; a
wardrobe piece, as most towns' are):

| # | Where | Line |
|---|---|---|
| 114 | `KEEPSAKES.Warmwell` | Quilted, the way the fishers wear them out to the nets. Still warm from the steam. Find it in the Tailor's wardrobe. |

### Lionhead, the southern village

| # | Where | Line |
|---|---|---|
| 115 | `VILLAGE.south.banner` (first sight) | **Lionhead** / Red roofs, and a light five roofs high |
| 116 | `VILLAGE.south.found` (toast, first dock) | Lionhead is on your chart. You can bank, save and mend here, and buy provisions. |
| 117 | `VILLAGE.south.wake` (coming to here after a wreck) | You come to on the floor of the light at Lionhead, under a dry blanket, with the lamp-keeper's cat asleep on your feet. |

**Harbor talk**, one a day:

| # | Line |
|---|---|
| 118 | **The light.** Five roofs, five lamps. The lamp-keeper lights them all at dusk and comes down when the last boat is in. Some nights that's morning. |
| 119 | **The lion-dogs.** There's a clay one on every ridge, to keep the weather off the house. The one on the bakery faces the wrong way. The bakery has never once been rained on, so nobody will turn it round. |
| 120 | **The crimson sails.** They came south once a year for the fishing. The captain swam out to the reef every morning, and beat everyone back. |

**On foot.** The way up is the pagoda's own stair, a flight to each roof,
to the top gallery under the last lamp.

| # | Who | Line |
|---|---|---|
| 121 | The old salt, first word (`FIRST_WORD`) | The light's open to anybody. Five flights, a lamp on every one. Mind your head on the fourth. Everybody hits it. |
| 122 | The shipwright | "Coral stone for the quay, cedar for the boats. Mix them up and you sink." / "The reef's sharp out there. Let me look at her keel." |
| 123 | The painter | "Red for the roofs, white for the mortar. The rest is up to you." / "There's coral dust in this. Dries as hard as a shell." |
| 124 | The chandler | "Salt fish, oranges, and pickles. Nobody here can stop making pickles." / "Lamp oil by the jar. The light drinks more than the whole village." |
| 125 | The old salt | "All five lamps lit means every boat's out. Top one dark means the keeper's asleep." / "Tide's out by noon. You can walk to the reef and back, if you're quick." |
| 126 | The Tailor | "Light cotton, and loose. The sun here doesn't take no for an answer." / "A wide hat, and something red. The lion-dogs like red." |
| 127 | The lamp-keeper | "Five lamps, five flights, twice a day. My knees have opinions." |
| 128 | A roofer with a clay lion-dog | "Every new roof gets one. This one's for my sister's. It looks like her." |
| 129 | A girl back from the reef | "I found a shell as big as my head. I left it. Somebody was living in it." |
| 130 | Somebody laying fish out on the wall | "Sun on one side, wind on the other. By tomorrow it'll keep a year." |

**The top gallery**, and what waits there (`KEEPSAKES`; a figurehead at
the paint yard, as Lanternfall's lantern is a part of the ship):

| # | Where | Line |
|---|---|---|
| 131 | `KEEPSAKES.Lionhead` | A lion-dog carved for your bow, like the clay ones on every ridge, to keep the weather off. The lamp-keeper left it. Ask for it at the paint yard. |

### Decided by the user, 2026-12-25

1. **The northern village is Warmwell.** (Not taken: *Kettle Cove*, *Snowsteam*.)
2. **The southern village is Lionhead.** (Not taken: *Fiveroofs*, *Redtile Point*.)
3. **Warmwell's keepsake** (line 114) is a quilted fisher's jacket, in the
   Tailor's wardrobe.
4. **Lionhead's keepsake** (line 131) is a lion-dog figurehead, at the paint yard.
5. **The springs keep their toast** (line 113).

### The keepsakes' hints

Written while building the villages on foot, as Rowanmouth's headband has, and
**approved by the user, 2026-12-26**. Each shows only once the thing is yours.

| Where | Line |
|---|---|
| The quilted jacket's hint, in the Tailor's wardrobe | At the top of Warmwell, on foot |
| The lion-dog's, at the paint yard | At the top of Lionhead, on foot |

---

## 13. Together (24.8): working lines, waiting to be read

Nothing here has been read by the user yet. The plan names the honours; their
lines, and all of the pen pal's, were written as they were built.

**The pen pal** (`PEN_PAL.topics` in `src/pen-pal-text.js`): what you can write to
Ollie about once Grandma could hear of it, your line, and Ollie's answer.

| # | News | Tell them about | Your letter | Ollie's answer |
|---|---|---|---|---|
| 145 | `far:crossed` | the edge of the chart | I sailed right off the edge of the chart. There is more sea there, and more islands. | I went to the edge of our garden. There is a fence. I looked over it. |
| 146 | `far:cairn` | grandfather's cairn | I found a pile of stones my grandfather left, further out than any chart goes, with a page under it. | I made a pile of stones too. I put a biscuit under it. The biscuit is gone. |
| 147 | `far:named`, each five, `far:map` | the islands I named | There are islands out there with no names, so I have been giving them some. | Can one be called Ollie? If that is taken, Gerald. |
| 148 | `far:russet` | the red islands | There are islands where every tree is red and gold, as if somebody had lit them. | I have a red crayon and a gold one. I know what I am doing tomorrow. |
| 149 | `far:stores` | running out of food | We ran out of food past the edge of the chart, and the crew turned the ship for home. | Next time take jam. Jam lasts for ever. I have checked. |
| 150 | `far:north` | the hot springs | There is a village in the snow with hot pools you can sit in. Only your head gets cold. | Mum says that is called a bath. |
| 151 | `far:south` | the tall light | There is a light at Lionhead five roofs high, with a lamp under every roof, and a cat. | What is the cat called? Please find out. |
| 152 | `far:harbor` | Sable's harbor | Past the edge of the chart there is a town where Sable grew up. The whole town came out to look at us. | Was Sable small once? How small? Smaller than me? |
| 153 | `far:house` | the house on the hill | I bought back a house for a friend. It was their grandmother's, and there is a lamp in the window again. | I would like to buy my friend a house. How many coins is a house? |

**Honours** (`src/honours-text.js`), a group of their own on the page, *Past the edge*.
*Hidden* ones are a blank stamp until earned.

| # | Id | Name | Its line |
|---|---|---|---|
| 154 | `far:crossed` | Off the paper | Sail off the edge of the chart |
| 155 | `far:cairn` (hidden) | As far as he got | Read the page under his last cairn |
| 156 | `far:named` | Names for everything | Name an island past the edge |
| 157 | `far:map` | A finished map | Name every island past the edge |
| 158 | `far:harbour` (hidden) | The third pier | Tie up at Rowanmouth |
| 159 | `far:ports` | Every port in the east | Tie up at all three ports past the edge |
| 160 | `far:house` (hidden) | A light on the hill | Buy back the house on the hill |

**One line dropped:** as you docked after running out of stores, Grandma's line 90
was a toast. It is told on her porch now, so the toast is gone (she would have
said it twice).

---

## 14. Sea life past the edge (24.9): working lines, waiting to be read

Nothing here has been read by the user yet. The whales, dolphins and the rest
say what they say at home (`src/story-text.js`); these three are the only new
lines, in `FAR_TEXT.sea`.

| # | Where | Line |
|---|---|---|
| 161 | `sea.news`: a toast, the first time on a voyage that something you saw is worth telling somebody at Port Haven | News from out here keeps until you are home. |
| 162 | `sea.keeps`: after the report's own line in the journal, until you are home | Tell the cartographer at Port Haven · it keeps until you are home |
| 163 | `sea.wayIn`: a place in the Sightings log, when no island with a name is nearer | First seen on day 12, east of where you came in, past the edge. |
