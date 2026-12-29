# New Saltmarsh on foot: the words

Every line Phase 26 needs ([feature-plan.md](feature-plan.md), *Phase 26: New
Saltmarsh on foot*). **All 43 were approved by the user on 2026-12-29, as
drafted**, and they are in the game (26.4). The `campfolk` check holds the game
to this file.

Each line has a number to mark changes against. They live where the other
towns' do: `src/town-text.js` (`FIRST_WORD`, `KEEPERS`, `FOLK`, `KEEPSAKES`),
the harbor talk in `src/eruption-text.js` (`AFTER.talk`), the honour in
`src/honours-text.js`. A change to a line is made in the code and here together.

## The voice

As in [town-text.md](town-text.md): small talk, one sentence or two, nobody
explains the game. What is this town's own:

- **They are the same people.** Some of these answer what the same person said
  at Saltmarsh Harbor before the mountain woke (the lines are quoted beside them).
- **Dry, not sad.** They lost a town and nobody in it. They would rather talk
  about spoons.
- **It moves on.** *From* is how many of the refugees' five quests are done: a
  line is said from then until that person's next one. 1 is the crates, 2 the
  seed box, 3 the charts, 4 the shipwright's tools, 5 the bell.
- Nobody is given a gender, and nobody says how many people there are.

## 1. The old salt's first word

Said once, the first time you walk up to the board, whatever has been built.

| # | Line |
|---|---|
| 1 | "Mind the guy ropes. There's a town under all this somewhere, and most of it knows your name." |

## 2. The keepers

Two lines each, said one a visit in turn, as in every town.

| # | Keeper | From | Lines |
|---|---|---|---|
| 2 | Shipwright | 0 | "No yard, no slip, and somebody else's hammer. I can still tell you what's wrong with her." / "I measure everything twice here. Half this timber's been a house already." |
| 3 | Shipwright | 4 | "My own chisels. You've no idea." / "The scaffolding comes down when the tower's finished. I've been saying so for a while." |
| 4 | Painter | 0 | "One pot of white, and there's sand in it. What can I do for you?" / "I've painted a tent. Don't tell the Tailor." |
| 5 | Painter | 3 | "A wall! I'd forgotten what you can do with a wall." / "Everything goes grey with ash in a week. I paint it anyway." |
| 6 | Chandler | 0 | "What you see is what floated." / "The rockets are dry. I slept on them." |
| 7 | Chandler | 1 | "Rope, rockets, lamp oil. Spoons, if you need a spoon." / "The rockets are dry. I slept on them." |
| 8 | Chandler | 3 | "There's a door now. Go out and come in again, if you like." / "I've a shelf for the spoons. That's how you know it's a shop." |
| 9 | The old salt | 0 | "I said that mountain had been quiet all my life. Nobody lets me forget it." / "This is the square. You have to take my word for it." |
| 10 | The old salt | 2 | "They've started on the tower. I've been asked not to help." / "This is the square. You can nearly tell." |
| 11 | The old salt | 5 | "Same bell, new tower, same old salt. That'll do me." / "Hear it? It rings the boats home every evening. Yours too." |
| 12 | Tailor | 0 | "Sailcloth. It's what there is, and you'd be surprised how well it hangs." / "I saved the scissors. Everything else was only cloth." |
| 13 | Tailor | 3 | "Straight walls, and a mirror that stays up. Come in." / "First curtains in New Saltmarsh. Everybody's been by to look at them." |

- 5 answers the painter at home: *"Everything goes white with salt in a week. I
  paint it anyway."*
- 9 and 11 answer the old salt at home: *"That mountain's been quiet all my
  life. Don't you go waking it."* and *"Hear the bell? It rings the boats home
  every evening."*

## 3. The ones who asked

Three of the four who put quests on the board (the fourth is the shipwright).
They have only been names there until now.

| # | Who | Where | From | Line |
|---|---|---|---|---|
| 14 | The quartermaster | by the stacked timber | 0 | "I counted everybody off the boats, and I got the right number. After that the rest is only things." |
| 15 | The quartermaster | | 1 | "Everybody has a spoon. Nobody has a bowl. We're getting there." |
| 16 | The quartermaster | | 3 | "The first three roofs went to the shops. Everybody voted. The Tailor voted twice." |
| 17 | The quartermaster | | 5 | "I've stopped counting heads at night. Most nights." |
| 18 | The gardener | where the beds will be, then among them | 0 | "It's good soil, this. All it wants is something to put in it." |
| 19 | The gardener | | 2 | "Beans there, onions there. That row's a surprise. The label washed off." |
| 20 | The gardener | | 5 | "The surprise was turnips. I'd hoped for anything else." |
| 21 | The harbormaster | at the foot of the pier | 0 | "I wrote down every boat for thirty years. You're the first line in the new book." |
| 22 | The harbormaster | | 3 | "Thirty years of soundings, and not one of them's for this beach. I've started again." |
| 23 | The harbormaster | by the tower | 5 | "I walk up, I ring it, I walk down. Nobody has to carry anybody." |

- 23 answers the quest: *"I rang it until they carried me off."*

## 4. Townsfolk

The same four who had a line at Saltmarsh Harbor, and a child.

| # | Who | From | Line |
|---|---|---|---|
| 24 | A salt-panner | 0 | "No flats and no pans. I raked the beach this morning, out of habit." |
| 25 | A salt-panner | 2 | "There's a hollow past the point that fills on a big tide. Give me one dry month." |
| 26 | A salt-panner | 5 | "Salt! Only a spoonful. But we've got the spoon." |
| 27 | A bell-ringer's boy | 0 | "I still come out at bell time. Somebody should." |
| 28 | A bell-ringer's boy | 3 | "The tower's got a place for a bell and no bell. I go and look at it every day." |
| 29 | A bell-ringer's boy | 5 | "I'm only allowed on Sundays. I've told them it's Sunday every day this week." |
| 30 | An old fisher | 0 | "Thirty years I never saw that mountain smoke. I'd have settled for thirty-one." |
| 31 | An old fisher | 2 | "Different beach, same fish. I don't think they've noticed." |
| 32 | Somebody painting a boat | 0 | "Grey this time. Saves waiting for the ash to do it." |
| 33 | Somebody painting a boat | 3 | "Blue! I know. I thought it was time." |
| 34 | A child by a tent | 0 | "We sleep in a tent! Every night! I'm never living in a house again." |
| 35 | A child by a tent | 5 | "We've got a house now. I still sleep in the tent." |

- 29 answers the boy at home: *"I'm allowed to ring the evening bell on Sundays.
  Only Sundays."* 32 and 33 answer *"White again. Everything's white here, in
  the end."* The two houses finished last are the first anybody lives in, so 35 waits for 5.

## 5. Harbor talk

On the board, and said by whoever is by the fire. Lines A, B and C are in the
game since Phase 13, and used to come round by the day whatever had been built: so
the board still talked of four empty posts when the tower had a bell in it.
Now each is only said while it is true, and 36 to 38 take over.

| # | Title | While | Line |
|---|---|---|---|
| A | The camp | quests 0 to 2 | *(as it is)* Everyone is sleeping under sailcloth for now. The children think it is the best thing that has ever happened. |
| B | The old mountain | always | *(as it is)* They call it Cinderhorn's little sister now. Nobody calls it "our mountain" any more. |
| C | The bell posts | quests 0 to 1 | *(as it is)* Four posts stand at the top of the beach, where the bell tower will go. Nobody builds anything inside them. |
| 36 | The tower | from 2, until the bell | The tower is going up inside the four posts. Everybody in town has carried a stone to it, and some of them say which one. |
| 37 | Three roofs | from 3 | The first three houses have roofs. The doors stand open all day, so that everybody can have a turn at being indoors. |
| 38 | The bell | from 5 | The bell rings at dusk. Boats with no business here have started coming in at dusk. |

## 6. The bench and the keepsake

| # | Where | Line |
|---|---|---|
| 39 | The bench's banner, second line (the first is every town's: *The best seat in New Saltmarsh*) | The harbor, your ship, and the old town smoking across the water |
| 40 | The keepsake's name | Spoon pin |
| 41 | Its card, once the bell is hung | One of the spoons you fished out of the channel, bent into a pin by somebody with their own tools again. Find it in the Tailor's wardrobe. |
| 42 | The wardrobe's hint | At the top of New Saltmarsh, on foot |

## 7. The honour

Hidden: a blank stamp until it is earned.

| # | Id | Name | Its line |
|---|---|---|---|
| 43 | `port:newbell` | Under the new bell | Sit on New Saltmarsh's bench with the bell hung |

## Three choices, made

All three stay as drafted (2026-12-29): the painter keeps the ash, the keepsake
is the spoon pin, and nobody mentions Sable. What was asked:

1. **The painter and the ash** (5): Old Saltmarsh is 742 m off and still
   smoking, so the joke is that nothing has changed but the colour. If it is
   too bleak, "with sand" does as well.
2. **The spoon pin** (40): or something to do with the bell, such as a small
   brass bell to hang on your belt. The spoon is drafted because it is the
   first thing you brought them.
3. **Nobody mentions Sable.** They carried half the town, and Sable's own lines
   already remember it. If somebody here should say so, the quartermaster is
   the one: "Two boats came. We know what both of them are called."
