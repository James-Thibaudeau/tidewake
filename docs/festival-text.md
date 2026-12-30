# Festival nights: the words

Every line Phase 28 needs ([feature-plan.md](feature-plan.md), *Phase 28:
Festival nights*). **A draft.** The user read the first draft on 2026-12-29 and was
content with it. The second pass, asked for then, is done (2026-12-29): every line gone
over, Warmwell's and Lionhead's written, the ship's string made twelve and the far
honour `far:lanterns`. There are now **104 lines**. The changed and new ones wait to be
read by the user; the rest stand as they were read. None of it is in the game.

- **Changed in the second pass:** 14, 17, 29, 43, 44, 46, 49, 53, 54, 55, 83, 89, 92, 93, 99, 102.
- **New in the second pass:** 12, 13, 38, 39, 62 to 65, 74, 94.
- **Changed again when the festival became every seventh day, in every port, from morning** (2026-12-29): 5, 7, 14 to 17, 19, 27, 31, 35, 48. **New:** 103, 104 (numbered last, so that no other number moves).

Each line has a number to mark changes against. They will live in
`src/festival-text.js`, the honours' in `src/honours-text.js`. Once approved, a
change to a line is made in the code and here together.

Blanks the game fills in: `{port}` the town, `{night}` its night's name,
`{n}` a number, `{time}` minutes and seconds.
A night's name that starts with *The* is said *the* in the middle of a line
(*It's the Long Soak at Warmwell*).

## The voice

As in [town-text.md](town-text.md): small talk, one sentence or two, nobody
explains the game. For these nights besides:

- **Everybody is up too late and pleased about it.** Nobody is solemn.
- **A favour is small and matters enormously** to whoever asks.
- **Nobody minds** if you don't get to it.
- They are the same people as by day, and some of them answer what they say then.
- Nobody is given a gender the game hasn't given them already. The grandparents are never named.
- In the far towns, as by day: people with a sense of humour, not customs, and no writing on anything.

## 1. The nights

On the port screen, the chart, and the banner as you step ashore.

| # | Town | The night | The banner's second line |
|---|---|---|---|
| 1 | Port Haven | The Early Midnight | Three minutes ahead of everybody else |
| 2 | Saltmarsh Harbor | The Salt Supper | One table, and room for one more |
| 3 | New Saltmarsh | Landing Night | Everybody ashore, and nobody carrying anything |
| 4 | Northwatch | Little New Year | Mind your ears |
| 5 | Coralgate | Shutting the Gate | This time, for certain |
| 6 | Windrest | Kite Night | Hold on to your hat, and to the string |
| 7 | Brightwater | The Bull's Birthday | Nobody knows the date, so he has plenty |
| 8 | Lanternfall | Lights Out | Every lantern on the stair, all at once |
| 9 | Driftwood Landing | Swap Night | Bring something, take something |
| 10 | Frostharbor | The Long Fire | Stand as close as you like |
| 11 | Rowanmouth | Berry Night | Honey on everything |
| 12 | Lionhead | Something Red | The lion-dogs are dressing up |
| 13 | Warmwell | The Long Soak | Everybody in, and the first one out fetches the towels |

## 2. Hearing of it

Harbor talk, on every board and in every street. `{night}` is the name of that town's own.

| # | When | Line |
|---|---|---|
| 14 | two days before | "Festival's the day after tomorrow, in every port there is. Here it's {night}. I'm only saying." |
| 15 | the day before | "Festival tomorrow, and every port will tell you theirs is the one to see. Ours is." |
| 16 | the day itself | "The stalls are open! The dancing's after dark. You'll hear it before you see it." |
| 17 | any other day, until your first festival | "Every seventh day, every port stays up all night. You can't be at all of them. People have tried." |
| 104 | the chart, always | Festival in {n} days / Festival tomorrow / Festival today |

## 3. Around the night

| # | Where | Line |
|---|---|---|
| 18 | the port screen, beside *Step ashore* | Tonight: {night} |
| 19 | the old salt, the first festival you ever walk into | "You've picked your day! If somebody wants a favour, you'll know them by the lantern. The rest of us only want a dance." |
| 20 | you are in the town as it starts, at dawn | The washing comes in, and the lanterns go up. |
| 103 | you are in the town at dusk | Somebody lights the first lantern, and then everybody does. |
| 21 | a toast before the fireworks | Everybody is looking up. |
| 22 | the ring of dancers, the prompt | Join in |
| 23 | the first time you do | Left foot. Other left foot. |
| 24 | the dawn after, still ashore | It's getting light. Somebody has started on the washing. |
| 25 | the dawn after, with a favour not done | It'll keep till next time. |
| 26 | rain, said once a festival by somebody | "Rain? It's only the lanterns that mind, and they've been told." |

## 4. What the crowd says

One line a town, said by whoever says the harbor talk by day.

| # | Town | Line |
|---|---|---|
| 27 | Port Haven | "We cheer when the clock says midnight, and again when it is. Best three minutes of the week." |
| 28 | Saltmarsh Harbor | "Everything on the table's been salted. Try the cake last." |
| 29 | New Saltmarsh | "The songs came ashore with us. Nobody thought to pack them, either." |
| 30 | Northwatch | "Three guns, and no shot in any of them. You should hear the seagulls, though." |
| 31 | Coralgate | "It moved last time. My cousin says it didn't, but my cousin wasn't pushing." |
| 32 | Windrest | "Six kites up, and only two of them tangled. That's a record." |
| 33 | Brightwater | "He gets a cake made of hay. Everybody has a slice, to be polite." |
| 34 | Lanternfall | "Wait for the dark. It's only a minute, and you can hear everybody not talking." |
| 35 | Driftwood Landing | "I swapped a boot for a kettle. Next time I'll look for the other boot." |
| 36 | Frostharbor | "Turn round now and then, or you're only done on one side." |
| 37 | Rowanmouth | "The berries are sour, the honey's sweet, and you can't stop. That's the whole festival." |
| 38 | Lionhead | "Every lion-dog gets a ribbon, for the good weather. The one on the bakery gets two. It knows what it did." |
| 39 | Warmwell | "You can't see a thing for steam. I've been talking to the wrong person for an hour. Lovely person, though." |

## 5. The favours

Two a town. *Asks* is what they say as they ask, *Told* is what stays at the top
of the screen, *Thanks* is what they say when it's done.

| # | Town, who | Shape | Asks | Told | Thanks |
|---|---|---|---|---|---|
| 40 | Port Haven, the clock tower's keeper | go | "Somebody's gone and put my clock right. Climb up and make it wrong again, would you? Three minutes." | Set the clock three minutes fast | "There. Now it's midnight when we say it is." |
| 41 | Port Haven, the woman with a basket | carry | "Your grandmother says she isn't hungry. Take her this, and don't say it's from me." | Take the plate to Grandma | "Ate it all, did she? I'll do another." |
| 42 | Saltmarsh Harbor, the bell-ringer's boy | carry | "I can only ring it on Sundays. Go and ask the old fisher if it's Sunday." | Ask the old fisher what day it is | "He said it's Sunday if I like? I like!" |
| 43 | Saltmarsh Harbor, the salt-panner | round | "A salt supper, and three people down the table with no salt. Take these round." | Take the salt round: {n} of 3 | "That's everybody. Now it's a supper." |
| 44 | New Saltmarsh, the old fisher | round | "Three bowls, carved this week. Take them round, and don't let anybody tell you they're next." | Take the bowls round: {n} of 3 | "Three people with bowls. The rest of us are getting there." |
| 45 | New Saltmarsh, the gardener | carry | "First thing out of the ground here, this. The chandler bet me a spoon it wouldn't grow. Go and show them." | Take the first turnip to the chandler | "Not a word? I'll have that spoon, then." |
| 46 | Northwatch, the soldier on the wall | round | "I'm about to fire three guns, and there's three people out there with nothing in their ears. Run." | Take the wool round: {n} of 3 | "Everybody stuffed. Stand back, then. Something to report at last!" |
| 47 | Northwatch, the woman knitting | carry | "Finished! One arm's longer than the other. The lamp-carrier won't mind. Take it over before I start fixing it." | Take the jumper to the lamp-carrier | "Wearing it already? Which arm did they say was right?" |
| 48 | Coralgate, the gatekeeper | round | "I need three more to push. Tell them it's this time. I said that last time, so say it nicely." | Ask people to push the gate: {n} of 3 | "Everybody ready? Push! No. Well. Next time." |
| 49 | Coralgate, the girl selling shells | find | "I had four special ones and I've dropped every one. They're small, and they're pink, and so is everything here." | Find the pink shells: {n} of 4 | "All four! Two coppers each, these. No, three. They're special." |
| 50 | Windrest, the kite-flyer | go | "Take this end up to the mills, and let go when I shout. I'll shout. You won't hear me. Let go anyway." | Let the kite go, up by the mills | "It's up! It's over the mill! It's round the mill." |
| 51 | Windrest, somebody chasing a hat | find | "It's stopped! The wind's dropped, and it's stopped somewhere, and I've gone past it four times." | Find the hat | "My hat! I don't know what I'll do with my evenings." |
| 52 | Brightwater, the dancer from the ring | carry | "He's to wear this, and he only takes it from strangers. He's very polite about it." | Take the garland to the bull | "He bowed? He never bows. He was chewing? That's bowing." |
| 53 | Brightwater, the boy with a goat-cart | find | "The goat pulled, and the cart went, and the peppers went everywhere. Hattie's waiting. The goat isn't sorry." | Pick up the peppers: {n} of 4 | "That's all of them, bar what the goat had. Hattie need never know." |
| 54 | Lanternfall, the lamplighter | find | "A hundred and eight out, and four still lit somewhere. Pinch them for me." | Put out the last lanterns: {n} of 4 | "Dark as the inside of a hat. Now watch this." |
| 55 | Lanternfall, the sweet-seller | carry | "A cake for the singer on the stair, quick, before they try the high note again." | Take the cake to the choir singer | "Listen to that. No high note. Worth every crumb." |
| 56 | Driftwood Landing, the beachcomber | find | "I've a door to swap, and nobody wants a door without a handle. It's about here somewhere. It was on the door." | Find the door handle | "That's the one. Now it's a door. Somebody'll want that." |
| 57 | Driftwood Landing, someone on a stilt house | carry | "The tide's under my floor and I'm not getting my feet wet. Swap this with the net-mender for me. It's a very good jug." | Take the jug to the net-mender | "A net full of holes, for my jug with one. I've done well." |
| 58 | Frostharbor, the child in too many scarves | find | "I took one off because of the fire. Then another one. Now I'm cold and I don't know where any of them are." | Find the scarves: {n} of 4 | "That's them. I can't feel my nose again. Good." |
| 59 | Frostharbor, someone shovelling snow | carry | "Take this soup to the seal hunter before it freezes. I'd go, but I've just cleared this bit." | Take the soup to the seal hunter | "Still hot? You ran. Look at that, it's snowed on my path." |
| 60 | Rowanmouth, the girl with a basket of berries | round | "Honey first, then a berry, then don't make a face. Take these to three people and tell me who made a face." | Take the berries round: {n} of 3 | "All three? Everybody does. That's why we do it." |
| 61 | Rowanmouth, somebody with paint on their nose | go | "I've painted a lantern to match the gate. Hang it at the end of the pier, and I'll look from here and see if I got it right." | Hang the lantern at the end of the pier | "Very nearly. I'll mix another pot in the morning." |
| 62 | Lionhead, the lamp-keeper | go | "My knees have opinions, and tonight they say no. Take this red paper up the five flights and wrap the top lamp." | Wrap the top lamp in red | "Top one red. Every boat out there knows what night it is." |
| 63 | Lionhead, the roofer with a clay lion-dog | round | "I've done every lion-dog on the roofs. The ones over the doors are yours. Three ribbons, three doors." | Take the ribbons round: {n} of 3 | "That's every lion-dog in reach. The weather hasn't a chance." |
| 64 | Warmwell, the boy with a basket of eggs | carry | "These are for the old woman in the springs. Three hundred exactly, and I only lost count once." | Take the eggs to the old woman in the springs | "She ate two. That means they're perfect." |
| 65 | Warmwell, somebody clearing snow off the thatch | find | "Everybody ran for the springs and kicked their boots off on the way. Then I cleared the roofs. Dig them out before anybody wants to go home?" | Dig out the boots: {n} of 4 | "Every pair, and nobody the wiser. I won't tell if you don't." |

What the people you take things to say:

| # | Town, who | Line |
|---|---|---|
| 66 | Port Haven, Grandma | "I'm not hungry. Who says I'm hungry? Leave it there." |
| 67 | Saltmarsh Harbor, the old fisher | "Sunday? It is if he likes." |
| 68 | New Saltmarsh, the chandler | "From here? Out of this? Well. Give me a minute." |
| 69 | Northwatch, the lamp-carrier | "One arm for the lamp, and one for the stairs. It's perfect." |
| 70 | Brightwater, the bull | Moo. He puts his head down for the garland, and eats one flower. |
| 71 | Lanternfall, the choir singer | "Mmf. Mm-mmf. Mmf!" |
| 72 | Driftwood Landing, the net-mender | "There's a hole in this jug. I like it. Give them this net." |
| 73 | Frostharbor, the seal hunter | "Soup! My brother says he once ate a whole pot. He did, too." |
| 74 | Warmwell, the old woman in the springs | "He lost count again, didn't he? Never mind. I like them soft." |
| 75 | anybody, given something in a round | "For me? You're kind." / "Oh, go on, then." / "I was just saying we needed that." |

## 6. The stalls

| # | Where | Line |
|---|---|---|
| 76 | Ring toss: sign, prompt | Ring toss / Play, 5 gold |
| 77 | how it goes | Five rings, three posts. Press to throw. |
| 78 | a win | "Three on! Take your rocket and don't point it at my stall." |
| 79 | a loss | "Close! They're all close. That's how I pay for the rings." |
| 80 | Three cups: sign, prompt | Three cups / Play, 5 gold |
| 81 | how it goes | Watch the shell. Then point. |
| 82 | right, and on to the next | "Good eyes. Again, and quicker." |
| 83 | a win | "Three times running! Don't tell anybody how." |
| 84 | a loss | "Under there? No. I'd have said so too." |
| 85 | Lantern dash: sign, prompt | Lantern dash / Run, 10 gold |
| 86 | how it goes | Eight lanterns round the town. Touch them all before the candle burns out. |
| 87 | a win | "All eight, and the candle's still going! {time}." |
| 88 | your best yet here | "Quickest you've ever done it. {time}." |
| 89 | a loss | "Burnt out! You had {n}. The streets don't get any shorter, I'm afraid." |
| 90 | not enough gold | "Come back when your purse is heavier. We're here all night." |
| 91 | won already at this festival | "You've had your rocket. This one's for fun." |

## 7. What you keep

The card, once each. Nothing says how many lanterns the string takes until you
have the nine from home, so that the three from past the edge are a surprise.

| # | What | Name | Line |
|---|---|---|---|
| 92 | both favours done, the first time in a town (but for the two below) | A lantern from {port} | It goes on the string between your masthead and your bow. There's room for more. |
| 93 | the last of the nine at home, with a far one still to come | Nine lights | One from every town at home that kept you up. You can be seen for miles. |
| 94 | the last of all twelve, from whichever sea | The whole string | Twelve lights, from both sides of the edge. Whichever sea you're in, they'll see you coming. |
| 95 | first win, ring toss | Paper crown | "Everybody who wins one says they won't wear it. Find it in the Tailor's wardrobe." |
| 96 | first win, three cups | Festival mask | "So nobody knows it was you. Everybody knows it was you. Find it in the Tailor's wardrobe." |
| 97 | first win, lantern dash | Flower garland | "Still fresh. You went past too fast for it to wilt. Find it in the Tailor's wardrobe." |
| 98 | the paint yard, the string's switch | Festival lanterns | Up / Down |

## 8. Honours

| # | Id | Name | Line |
|---|---|---|---|
| 99 | `port:festival` | Up past bedtime | Watch a town's fireworks from its own streets |
| 100 | `port:lanterns` | A light from every town | A festival lantern from all nine |
| 101 | `port:stalls` | Beginner's luck | Win at all three festival games |
| 102 | `far:lanterns` (hidden) | Lit from both sides | A festival lantern from every town past the edge |

## To settle as you read

- **The nights' names** (1 to 13) matter most: they are on the chart and said in every port.
- **41** and **66** put words in Grandma's mouth; the rest of hers are in [grandma-text.md](grandma-text.md).
- **3**, **29**, **44**, **45** and **68** are New Saltmarsh's people as [new-saltmarsh-text.md](new-saltmarsh-text.md) has them, approved and in the game (26.4): they must agree with it, and change only if it does. Everybody there has a spoon and nobody a bowl (its 15), so 44 takes round the first bowls, and its thanks answers that line. 45's turnip is the gardener's surprise row (its 19 and 20), and the chandler has spoons to bet (its 7). 29 is not its old fisher's *"Different beach, same fish"* (its 31) again. 45 can only be asked once the beds are planted (two of the refugees' quests done); before that, 44 is the only favour there.
- **54** answers the lamplighter by day (*"One hundred and twelve lanterns, every night. Or thereabouts."*): 108 out and the four you find. It is asked only from dusk: by day there is nothing lit.
- **42** wants no change: a festival every seventh day is always on the same day of the week, so the boy may well be right.
- **62** is the lamp-keeper's own line by day (*"My knees have opinions."*), and the top lamp hangs over the top gallery, where the way up ends. **64** and **74** answer the boy's (*"I lost count at a hundred and twelve"*), **65** the old salt's (*"Boots off at the springs"*).
- **64**, **65** and **74**: the old woman is up to her neck in a pool and whoever clears the thatch is on a roof (`fixed`). Both are spoken to from the edge, as by day (`CROWD.hail`, 3.6 m), so the eggs are handed over and the boots told of from there.
- **38** answers the harbor talk about the lion-dogs (the bakery's faces the wrong way, and is never rained on).
- **76**, **80** and **85** in the far towns: a stall has no sign there. Its name is on the screen, and the stall shows what it is (rings, cups, a lantern).

## Questions

1. **Warmwell's lanterns afloat.** The design has lanterns floating between the
   soakers. Lanterns set on water read as a rite for the dead, so none of the words
   mention them. Could they hang on poles over the pools instead?
2. **Every 18 days, or once a year?** Settled 2026-12-29: it is every seventh day, so those
   lines say *last time* and *next time* (5, 27, 31, 35, 48).
3. **`far:lanterns` and the save.** The far sea's honours read `state.far` alone,
   but a far town's lantern is kept in `state.towns['far:<id>'].fest.light`. Keep a
   copy in `state.far`, or let this one honour read `state.towns`?
4. **Do the far towns count for the home honours?** A walk at Rowanmouth counts for
   no honour of the home towns'. Should fireworks or a win at a far town's stall count
   for `port:festival` (99) and `port:stalls` (101)?
5. **99's new name.** The fireworks are at 22:30, so *Up past midnight* wasn't true
   when you earn it. *Up past bedtime* is drafted; the old name can stay if you like it.
