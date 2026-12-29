# Festival nights: the words

Every line Phase 28 needs ([feature-plan.md](feature-plan.md), *Phase 28:
Festival nights*). **A draft.** The user read lines 1 to 92 on 2026-12-29 and is content with them, and
asked for one more pass over all of them before anything is built, with Warmwell's and
Lionhead's written in the same pass: those two have no lines here yet. None of it is in the game.

Each line has a number to mark changes against. They will live in
`src/festival-text.js`, the honours' in `src/honours-text.js`. Once approved, a
change to a line is made in the code and here together.

Blanks the game fills in: `{port}` the town, `{night}` its night's name,
`{where}` a direction (*up north*), `{n}` a number, `{time}` minutes and seconds.

## The voice

As in [town-text.md](town-text.md): small talk, one sentence or two, nobody
explains the game. For these nights besides:

- **Everybody is up too late and pleased about it.** Nobody is solemn.
- **A favour is small and matters enormously** to whoever asks.
- **Nobody minds** if you don't get to it.
- They are the same people as by day, and some of them answer what they say then.
- Nobody is given a gender the game hasn't given them already. The grandparents are never named.

## 1. The nights

On the port screen, the chart, and the banner as you step ashore.

| # | Town | The night | The banner's second line |
|---|---|---|---|
| 1 | Port Haven | The Early Midnight | Three minutes ahead of everybody else |
| 2 | Saltmarsh Harbor | The Salt Supper | One table, and room for one more |
| 3 | New Saltmarsh | Landing Night | Everybody ashore, and nobody carrying anything |
| 4 | Northwatch | Little New Year | Mind your ears |
| 5 | Coralgate | Shutting the Gate | This year, for certain |
| 6 | Windrest | Kite Night | Hold on to your hat, and to the string |
| 7 | Brightwater | The Bull's Birthday | Nobody knows how old he is |
| 8 | Lanternfall | Lights Out | Every lantern on the stair, all at once |
| 9 | Driftwood Landing | Swap Night | Bring something, take something |
| 10 | Frostharbor | The Long Fire | Stand as close as you like |
| 11 | Rowanmouth | Berry Night | Honey on everything |

## 2. Hearing of it

Harbor talk, on every board and in every street of that sea.

| # | When | Line |
|---|---|---|
| 12 | two days before | "It's {night} at {port}, the night after next. They'll be hanging the lanterns by now." |
| 13 | the day before | "{night} at {port} tomorrow. Go, if you've the wind for it." |
| 14 | the day itself | "It's tonight at {port}. {night}. You'll hear it before you see it." |
| 15 | a town you haven't found | "There's a town {where} that stays up all night, day after tomorrow. That's all I know." |

## 3. Around the night

| # | Where | Line |
|---|---|---|
| 16 | the port screen, beside *Step ashore* | Tonight: {night} |
| 17 | the old salt, the first festival you ever walk into | "You've picked your night! If somebody wants a favour, you'll know them by the lantern. The rest of us only want a dance." |
| 18 | you are in the town as it starts | The washing comes in, and the lanterns go up. |
| 19 | a toast before the fireworks | Everybody is looking up. |
| 20 | the ring of dancers, the prompt | Join in |
| 21 | the first time you do | Left foot. Other left foot. |
| 22 | dawn, still ashore | It's getting light. Somebody has started on the washing. |
| 23 | dawn, with a favour not done | It'll keep till next time. |
| 24 | rain, said once a night by somebody | "Rain? It's only the lanterns that mind, and they've been told." |

## 4. What the crowd says

One line a town, said by whoever says the harbor talk by day.

| # | Town | Line |
|---|---|---|
| 25 | Port Haven | "We cheer when the clock says midnight, and again when it is. Best three minutes of the year." |
| 26 | Saltmarsh Harbor | "Everything on the table's been salted. Try the cake last." |
| 27 | New Saltmarsh | "Same people, same songs, different beach. You'd hardly know." |
| 28 | Northwatch | "Three guns, and no shot in any of them. You should hear the seagulls, though." |
| 29 | Coralgate | "It moved last year. My cousin says it didn't, but my cousin wasn't pushing." |
| 30 | Windrest | "Six kites up, and only two of them tangled. That's a record." |
| 31 | Brightwater | "He gets a cake made of hay. Everybody has a slice, to be polite." |
| 32 | Lanternfall | "Wait for the dark. It's only a minute, and you can hear everybody not talking." |
| 33 | Driftwood Landing | "I swapped a boot for a kettle. Next year I'll look for the other boot." |
| 34 | Frostharbor | "Turn round now and then, or you're only done on one side." |
| 35 | Rowanmouth | "The berries are sour, the honey's sweet, and you can't stop. That's the whole festival." |

## 5. The favours

Two a town. *Asks* is what they say as they ask, *Told* is what stays at the top
of the screen, *Thanks* is what they say when it's done.

| # | Town, who | Shape | Asks | Told | Thanks |
|---|---|---|---|---|---|
| 36 | Port Haven, the clock tower's keeper | go | "Somebody's gone and put my clock right. Climb up and make it wrong again, would you? Three minutes." | Set the clock three minutes fast | "There. Now it's midnight when we say it is." |
| 37 | Port Haven, the woman with a basket | carry | "Your grandmother says she isn't hungry. Take her this, and don't say it's from me." | Take the plate to Grandma | "Ate it all, did she? I'll do another." |
| 38 | Saltmarsh Harbor, the bell-ringer's boy | carry | "I can only ring it on Sundays. Go and ask the old fisher if it's Sunday." | Ask the old fisher what day it is | "He said it's Sunday if I like? I like!" |
| 39 | Saltmarsh Harbor, the salt-panner | round | "A whole salt supper, and there's three of them without salt. Take these round." | Take the salt round: {n} of 3 | "That's everybody. Now it's a supper." |
| 40 | New Saltmarsh, the old fisher | round | "We've soup, we've bowls, and three people eating with their fingers. Here. Spoons." | Take the spoons round: {n} of 3 | "Whole crate of them, and I'd still lose mine." |
| 41 | New Saltmarsh, the gardener | carry | "First thing out of the ground here, this. The chandler bet me a spoon it wouldn't grow. Go and show them." | Take the first turnip to the chandler | "Not a word? I'll have that spoon, then." |
| 42 | Northwatch, the soldier on the wall | round | "I'm about to fire three guns, and there's three people out there with nothing in their ears. Run." | Take the wool round: {n} of 3 | "All stuffed? Then stand back. Something to report at last." |
| 43 | Northwatch, the woman knitting | carry | "Finished! One arm's longer than the other. The lamp-carrier won't mind. Take it over before I start fixing it." | Take the jumper to the lamp-carrier | "Wearing it already? Which arm did they say was right?" |
| 44 | Coralgate, the gatekeeper | round | "I need three more to push. Tell them it's this year. I said that last year, so say it nicely." | Ask people to push the gate: {n} of 3 | "Everybody ready? Push! No. Well. Next year." |
| 45 | Coralgate, the girl selling shells | find | "I had four special ones and I've dropped every one. They're small, and they're pink, and so is everything here." | Find the pink shells: {n} of 4 | "All four! You can have a copper. No, two coppers. They're special." |
| 46 | Windrest, the kite-flyer | go | "Take this end up to the mills, and let go when I shout. I'll shout. You won't hear me. Let go anyway." | Let the kite go, up by the mills | "It's up! It's over the mill! It's round the mill." |
| 47 | Windrest, somebody chasing a hat | find | "It's stopped! The wind's dropped, and it's stopped somewhere, and I've gone past it four times." | Find the hat | "My hat! I don't know what I'll do with my evenings." |
| 48 | Brightwater, the dancer from the ring | carry | "He's to wear this, and he only takes it from strangers. He's very polite about it." | Take the garland to the bull | "He bowed? He never bows. He was chewing? That's bowing." |
| 49 | Brightwater, the boy with a goat-cart | find | "The goat pulled, and the cart went, and the peppers went everywhere. Hattie's waiting. The goat isn't sorry." | Pick up the peppers: {n} of 4 | "That's all of them, bar what the goat had. Thanks!" |
| 50 | Lanternfall, the lamplighter | find | "One hundred and eight, and I need them all out. There's four still lit somewhere. Pinch them for me." | Put out the last lanterns: {n} of 4 | "Dark as a hat. Now watch this." |
| 51 | Lanternfall, the sweet-seller | carry | "Cakes for the choir. Get one into each of them before they start on the high one." | Take the cakes to the choir | "Listen to that. Not a note. Worth every crumb." |
| 52 | Driftwood Landing, the beachcomber | find | "I've a door to swap, and nobody wants a door without a handle. It's about here somewhere. It was on the door." | Find the door handle | "That's the one. Now it's a door. Somebody'll want that." |
| 53 | Driftwood Landing, someone on a stilt house | carry | "The tide's under my floor and I'm not getting my feet wet. Swap this with the net-mender for me. It's a very good jug." | Take the jug to the net-mender | "A net full of holes, for my jug with one. I've done well." |
| 54 | Frostharbor, the child in too many scarves | find | "I took one off because of the fire. Then another one. Now I'm cold and I don't know where any of them are." | Find the scarves: {n} of 4 | "That's them. I can't feel my nose again. Good." |
| 55 | Frostharbor, someone shovelling snow | carry | "Take this soup to the seal hunter before it freezes. I'd go, but I've just cleared this bit." | Take the soup to the seal hunter | "Still hot? You ran. Look at that, it's snowed on my path." |
| 56 | Rowanmouth, the girl with a basket of berries | round | "Honey first, then a berry, then don't make a face. Take these to three people and tell me who made a face." | Take the berries round: {n} of 3 | "All three? Everybody does. That's why we do it." |
| 57 | Rowanmouth, somebody with paint on their nose | go | "I've painted a lantern to match the gate. Hang it at the end of the pier, and I'll look from here and see if I got it right." | Hang the lantern at the end of the pier | "Very nearly. I'll mix another pot in the morning." |

What the people you take things to say:

| # | Town, who | Line |
|---|---|---|
| 58 | Port Haven, Grandma | "I'm not hungry. Who says I'm hungry? Leave it there." |
| 59 | Saltmarsh Harbor, the old fisher | "Sunday? It is if he likes." |
| 60 | New Saltmarsh, the chandler | "From here? Out of this? Well. Give me a minute." |
| 61 | Northwatch, the lamp-carrier | "One arm for the lamp, and one for the stairs. It's perfect." |
| 62 | Brightwater, the bull | Moo. He puts his head down for the garland, and eats one flower. |
| 63 | Lanternfall, the choir singer | "Mmf. Mm-mmf. Mmf!" |
| 64 | Driftwood Landing, the net-mender | "There's a hole in this jug. I like it. Give them this net." |
| 65 | Frostharbor, the seal hunter | "Soup! My brother says he once ate a whole pot. He did, too." |
| 66 | anybody, given something in a round | "For me? You're kind." / "Oh, go on, then." / "I was just saying we needed that." |

## 6. The stalls

| # | Where | Line |
|---|---|---|
| 67 | Ring toss: sign, prompt | Ring toss / Play, 5 gold |
| 68 | how it goes | Five rings, three posts. Press to throw. |
| 69 | a win | "Three on! Take your rocket and don't point it at my stall." |
| 70 | a loss | "Close! They're all close. That's how I pay for the rings." |
| 71 | Three cups: sign, prompt | Three cups / Play, 5 gold |
| 72 | how it goes | Watch the shell. Then point. |
| 73 | right, and on to the next | "Good eyes. Again, and quicker." |
| 74 | a win | "Three times! Nobody's to play after this one." |
| 75 | a loss | "Under there? No. I'd have said so too." |
| 76 | Lantern dash: sign, prompt | Lantern dash / Run, 10 gold |
| 77 | how it goes | Eight lanterns round the town. Touch them all before the candle burns out. |
| 78 | a win | "All eight, and the candle's still going! {time}." |
| 79 | your best yet here | "Quickest you've ever done it. {time}." |
| 80 | a loss | "Out! You had {n}. The hills don't get any flatter, I'm afraid." |
| 81 | not enough gold | "Come back when your purse is heavier. We're here all night." |
| 82 | won already tonight | "You've had your rocket. This one's for fun." |

## 7. What you keep

The card, once each.

| # | What | Name | Line |
|---|---|---|---|
| 83 | both favours done, the first time in a town | A lantern from {port} | It goes on the string between your masthead and your bow. There's room for ten. |
| 84 | the tenth | The whole string | One from every town that kept you up. You can be seen for miles. |
| 85 | first win, ring toss | Paper crown | "Everybody who wins one says they won't wear it. Find it in the Tailor's wardrobe." |
| 86 | first win, three cups | Festival mask | "So nobody knows it was you. Everybody knows it was you. Find it in the Tailor's wardrobe." |
| 87 | first win, lantern dash | Flower garland | "Still fresh. You went past too fast for it to wilt. Find it in the Tailor's wardrobe." |
| 88 | the paint yard, the string's switch | Festival lanterns | Up / Down |

## 8. Honours

| # | Id | Name | Line |
|---|---|---|---|
| 89 | `port:festival` | Up past midnight | Watch a town's fireworks from its own streets |
| 90 | `port:lanterns` | A light from every town | A festival lantern from all nine |
| 91 | `port:stalls` | Beginner's luck | Win at all three festival games |
| 92 | `far:berry` (hidden) | Honey on everything | The lantern from Berry Night |

## To settle as you read

- **The nights' names** (1 to 11) matter most: they are on the chart and said in every port.
- **37** and **58** put words in Grandma's mouth; the rest of hers are in [grandma-text.md](grandma-text.md).
- **40** and **41** use New Saltmarsh's people as [new-saltmarsh-text.md](new-saltmarsh-text.md) drafts them. If they change there, they change here. 41 can only be asked once the beds are planted (two of the refugees' quests done); before that, 40 is the only favour there.
- **50** answers the lamplighter by day (*"One hundred and twelve lanterns, every night. Or thereabouts."*): 108 and the four you find.
