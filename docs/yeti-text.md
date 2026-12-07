# The wailing in the north: the words

Every line Phase 20 (the Yeti) needs, in the order a player meets them.
**Approved as written on 2026-12-07**, which was the last thing 20.5 waited
on besides 20.2, 20.3 and 20.4. Nothing in the game reads these lines yet. A
change to a line from here on is made in the code and here together.

The lines will live in `src/yeti-text.js` (the rumour, the sea, the plateau,
the freeing, the hand-in, the flag), except the Sightings card, which goes
with the others in `src/story-text.js`, and Grandma's line, in
`src/home-text.js` (and as line 51 of [grandma-text.md](grandma-text.md)).
Each line has a number to mark changes against, and the key it lives under.

Blanks the game fills in: `{dir}` a compass word, `{n}` a count.

## The voice

- **He is funny, never scary.** He is frightened and cross, not a monster:
  a big lump in a net who throws like a champion. Nothing says he is in pain,
  and nobody is in danger.
- **Upbeat.** The wail is a call for help, and once he's free it's answered.
- Plain words, short lines. The old salt is never given a gender, and the
  grandparents are never named.

## Decided (2026-12-07)

1. **The island is Whaler's Fell**, the name 20.2 gave Lark Rest as a first
   go (`SECRET_ISLANDS.yeti`). A fell is a hill; the whaler's wreck is on its
   beach.
2. **The hunters are the Haugen brothers**, as the plan has them: two seal
   hunters, named, as the crew are.
3. **"The old salt"**, lowercase, as the game already writes it (the ghost
   ship's report).
4. **No line for the gentler go.** After two knock-outs he throws slower,
   and after four your knots stay untied; the plan says quietly, so nothing
   tells you.

The lines were then approved as written.

---

## 1. The rumour

On Frostharbor's Quest Board once the ice spikes are fitted. It takes no
slot, never goes stale and isn't lost in a wreck, like a report.

| # | Where | Line |
|---|---|---|
| 1 | `RUMOUR.title` (the board, the tracker, the log) | The wailing on the ice |
| 2 | `RUMOUR.label` (above the title) | A rumour |
| 3 | `RUMOUR.board` (the old salt) | "Wailing out past the point, three nights running. The Haugen brothers swear they saw it up on a hill: big as a door, white as the ice. Nobody here will go and look. You've got the spikes for it." |
| 4 | `RUMOUR.status` (tracker, with the search circle) | Find what's wailing. Listen for it at night, or in fog. |
| 5 | `RUMOUR.talk` (Frostharbor's harbor talk, until he's free) | **The Haugen brothers.** Two seal hunters by the longhall fire, telling it again. It gets bigger every time. It's the size of a barn now. |

## 2. At sea

Within about 900 m of the island, at night or in fog, quest or no quest.

| # | Where | Line |
|---|---|---|
| 6 | `SEA.wail` (toast, the first time you hear it) | Something is wailing, far off to the {dir}. |
| 7 | `SEA.near` (toast, once, close to the island) | Louder now. It's coming from up on that hill. |

## 3. On the plateau

| # | Where | Line |
|---|---|---|
| 8 | `ARENA.see` (banner, the first time you come up onto the plateau) | **A Yeti!** / Tangled in a whaler's net, and not pleased to see you |
| 9 | `ARENA.tip` (the first time, as the crab's and gull's tips are) | Untie the knots at the stakes. When his arm goes up, a ring shows where the snowball will land. Three hits and you're out cold. |
| 10 | `ARENA.untie` (prompt, by a knot) | Untie |
| 11 | `ARENA.untying` (while you kneel) | Untying... |
| 12 | `ARENA.knot` (toast, each knot) | Untied! {n} to go. |
| 13 | `ARENA.last` (toast, five untied) | One knot left! |
| 14 | `ARENA.kneel` (tip, the first time a snowball stops you untying) | A knot takes a moment. Start one just after a snowball lands. |
| 15 | `ARENA.roller` (toast, the first great snowball) | A big one! Jump it, or step aside. |
| 16 | `ARENA.hit` (on the splat) | Splat! |
| 17 | `ARENA.out` (toast, coming round by the lantern) | Seeing stars! Back by the lantern, and he's tangled himself up all over again. |

## 4. Freed

The last rope whips back, he stands, drops one snowball gently on your head,
laughs, lopes to the rim and wails once more.

| # | Where | Line |
|---|---|---|
| 18 | `FREED.banner` | **Free!** / The Yeti of Whaler's Fell |
| 19 | `FREED.plop` (toast, after the snowball on your head) | That one was on purpose. You're fairly sure it means thank you. |
| 20 | `FREED.answer` (toast, as the far call answers his) | Far across the ice, something calls back. |
| 21 | `FREED.ready` (toast, if you never took the rumour) | The old salt at Frostharbor will want to hear about this. |
| 22 | `FREED.status` (tracker) | Tell the old salt at Frostharbor |
| 23 | `FREED.again` (toast, landing again later, once a visit) | He waves from the rim. A snowball sails past you, nowhere near. |

## 5. Frostharbor: the hand-in

A story card from the old salt, then one from the hunters.

| # | Where | Line |
|---|---|---|
| 24 | `TOLD.eyebrow` / `TOLD.done` | The old salt at Frostharbor / Not a monster after all |
| 25 | `TOLD.page` | "Tangled in a whaler's net? The poor great lump." The old salt laughs until they have to sit down. "And me telling everyone to bar their doors." |
| 26 | `TOLD.gold` (beside the 250 gold) | For the truth. It's a better story than the rumour. |
| 27 | `TOLD.hunters` (the hunters' card) | The Haugen brothers are waiting on the quay with a flag they've stitched: a great white footprint on blue. "So nobody says we made it up," says one. "We did make up the barn," says the other. |
| 28 | `TOLD.flag` (the keepsake's name) | Yeti flag |
| 29 | `TOLD.flagText` (the keepsake's card) | A great white footprint on blue, for your masthead. Ask for it at the paint yard. |
| 30 | `TOLD.earned` (the paint yard, how it's earned) | A gift from two seal hunters |
| 31 | `TOLD.talk` (Frostharbor's harbor talk, afterwards) | **The Haugen brothers.** They don't tell their story any more. They tell yours. |

## 6. The Sightings card

With a picture: him on the plateau's rim. It shows once he's free.

| # | Where | Line |
|---|---|---|
| 32 | `name` | The Yeti of Whaler's Fell |
| 33 | `hint` (before) | Something is wailing near Frostharbor. |
| 34 | `about` | Three metres of white fur, with a throwing arm to match. Since you untied him, he sits on the rim of his hill and watches the sea. |
| 35 | `best` (the fewest hits in the try that freed him) | Freed without a single splat / Freed with one splat / Freed with {n} splats |

## 7. Grandma

News key `yeti:freed`, told on the porch the next time you're home.

| # | What you did | Her answer |
|---|---|---|
| 36 | You tell her about the Yeti on Whaler's Fell, and the knots, and the snowball he dropped on your head. | "A Yeti! He swore something up north threw snowballs at him, and I said it was the cold getting to him. I'll have to tell him he was right. He'll be unbearable." |
