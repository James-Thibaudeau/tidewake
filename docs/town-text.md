# A walk round the harbor: the words

Every line Phase 22 (walking the port towns) needs, town by town.
**Approved by the user on 2026-12-22**, as drafted, with the three open
choices settled (below), and all of it is in the game: Port Haven's lines (22.4),
the other eight towns' (22.5), the benches and keepsakes (lines 6 to 8 and
106 to 115, 22.6). A change to a line is made in the code and here together.
**Not yet approved:** the working lines 22.6 needed besides, in
[section 8](#8-working-lines-waiting-to-be-approved).

The lines live in `src/town-text.js`, except Grandma's, in
`src/home-text.js` (and as lines 52 to 54 of [grandma-text.md](grandma-text.md)),
and the castaways' thanks, in `src/castaway-text.js` beside their cards.
Each line has a number to mark changes against. In the code: `TOWN_TEXT`
(what section 1 calls `ASHORE`), `FIRST_WORD`, `KEEPERS`, `FOLK`, and
`home` for each castaway.

Blanks the game fills in: `{captain}` your name, `{port}` the town.

Words the game already has are not repeated here: the port screen's tabs
name the places' signs (Shipwright, Paint Yard, Stores, Quest Board, Tailor,
Grandma), harbor talk is the board's lines said out loud, his crew open their
own card, and Sable on the pier opens the rematch card.

## The voice

- **Small talk, warmly.** Everyone here is busy and pleased to see you.
  Nobody explains the game; the old salt says one thing, once.
- **A town has a flavour:** salt at Saltmarsh, driftwood at the Landing, the
  cold at Frostharbor, light at Lanternfall. The keepers wear it in their
  lines.
- **One sentence, two at most.** A keeper's lines are said in turn as you
  walk up, one a visit, and never after you've pressed to open the pane.
- Nobody is given a gender unless the game already gave one (Wren and Hattie
  are "she", Bram and Chips "he"; the castaways as `castaway-text.js` has
  them). The grandparents and his ship are never named. Harbor, not harbour.

## The three choices, settled on 2026-12-22

1. **"The old salt"**, lowercase: one old salt in every port, by the board.
2. **Frostharbor's keepsake is a fur collar** (line 112), because the
   wardrobe has no hands for mittens.
3. **Lanternfall's keepsake is a paper lantern for the mast** (line 113): a
   piece for the paint yard, not the wardrobe.

---

## 1. Stepping ashore

| # | Where | Line |
|---|---|---|
| 1 | `ASHORE.step` (the port screen's button) | Step ashore |
| 2 | `ASHORE.aboard` (prompt, by your ship on the pier) | Go aboard |
| 3 | `ASHORE.pause` (the pause screen's button) | Back to the ship |
| 4 | `ASHORE.talk` (prompt, by somebody with a line) | Talk |
| 5 | `ASHORE.splash` (toast, a fall into the harbor) | Splash! Back on the pier, and a lot wetter. |
| 6 | `ASHORE.sit` (prompt, at the bench) | Sit |
| 7 | `ASHORE.view` (banner, sitting at the top) | **The best seat in {port}** / The harbor, your ship, and the sea you came in by |
| 8 | `ASHORE.found` (toast, beside the bench, the first time) | Somebody left something by the bench. It's for you. |

## 2. The old salt's first word

By the board, the first time you step ashore in each town: one line about
the town, and the way up.

| # | Port | Line |
|---|---|---|
| 9 | Port Haven | "Ashore at last! Every door on the quay has somebody behind it. And the clock tower has a stair, if your legs are young." |
| 10 | Saltmarsh Harbor | "Welcome to Saltmarsh. Mind the salt pans, they're deeper than they look. Climb the bell tower before you go: you can see the mountain from the top." |
| 11 | Driftwood Landing | "Everything here washed up one day, me included. Walk out to the old hull. There's a stair up her side to the keel." |
| 12 | Northwatch | "The fort's open to anybody with legs. Up the back, through the gap, and you can see all the way to the ice." |
| 13 | Coralgate | "Through the gate and you're in. Over it, and you're on top of the world. There's a flight round the back." |
| 14 | Frostharbor | "Stamp your feet, you'll keep them. The path up to the longhall is cut in the snow. Follow the lamps." |
| 15 | Lanternfall | "Every lantern on the stair is lit by hand. Climb to the chapel and count them. Everybody gets a different number." |
| 16 | Brightwater | "Hot, isn't it? The ring's the coolest place in town, up on the rim. Take the stair round the wall." |
| 17 | Windrest | "Five mills on the ridge, and a path past every one. Hold on to your hat." |

## 3. The keepers

Each keeper has two lines, said one a visit as you walk up. The shipwright,
the painter, the chandler (the Stores), the old salt (by the board) and the
Tailor.

**Port Haven** (`KEEPERS['Port Haven']`)

| # | Keeper | Lines |
|---|---|---|
| 18 | Shipwright | "Come to look at her again? I don't blame you." / "Every plank in this harbor has been through my hands. Some of them twice." |
| 19 | Painter | "Fresh pots in from Brightwater. Ochre, if you're feeling brave." / "Your grandfather kept the same blue for forty years. Be braver than him." |
| 20 | Chandler | "Rope, rockets, lamp oil. Everything but wind." / "Mind the rockets. They can tell when you're in a hurry." |
| 21 | The old salt | "Tide's on the turn. I can feel it in my knee." / "I knew your grandfather when he was smaller than you. He was trouble then, too." |
| 22 | Tailor | "Stand still. No, stiller. There." / "You've the shoulders for a coat, {captain}. Come in and try one." |

**Saltmarsh Harbor** (until the mountain wakes)

| # | Keeper | Lines |
|---|---|---|
| 23 | Shipwright | "Salt gets into the timbers here. Keeps them honest." / "Bring her round to the slip if she wants looking at." |
| 24 | Painter | "Everything goes white with salt in a week. I paint it anyway." / "Grey and white, that's Saltmarsh. Want something louder?" |
| 25 | Chandler | "Salt fish, salt pork, salt. We've a lot of salt." / "Rockets keep dry in a salt store. Funny, that." |
| 26 | The old salt | "Hear the bell? It rings the boats home every evening." / "That mountain's been quiet all my life. Don't you go waking it." |
| 27 | Tailor | "Linen. Breathes in the heat, and the salt washes out." / "A hat with a brim, that's what you want on the flats." |

**Driftwood Landing**

| # | Keeper | Lines |
|---|---|---|
| 28 | Shipwright | "Half this town washed up on the beach. The other half is waiting to." / "Chips taught me everything. Don't tell Chips." |
| 29 | Painter | "Driftwood takes paint beautifully. It takes everything beautifully." / "Every colour here came in on a tide. This one's off a sunk trader." |
| 30 | Chandler | "Rope off the wrecks. Good rope, mind. They don't make wrecks like they used to." / "Lamp oil's dear this week. The goat got into it." |
| 31 | The old salt | "Mind the step. It's mind the step all the way, here." / "That hull up there sailed for sixty years. Now she's a house. Not a bad way to end up." |
| 32 | Tailor | "Smocks, mostly. Nets catch on anything with buttons." / "Patched, not new. Everything at the Landing is patched." |

**Northwatch**

| # | Keeper | Lines |
|---|---|---|
| 33 | Shipwright | "Stone town, wooden boats. We do our best." / "If the ice has had a go at your hull, I'll put it right." |
| 34 | Painter | "Fort grey is our best seller. It's our only seller. I'm joking." / "Paint it bright up here, so they see you coming through the fog." |
| 35 | Chandler | "Lamp oil by the barrel. The great light drinks it." / "Two blankets, at least. The wind finds the one you forgot." |
| 36 | The old salt | "That light's never gone out. Bram sees to it." / "The fort's guns haven't fired in a hundred years. Except at New Year." |
| 37 | Tailor | "Wool, and more wool. It's Northwatch." / "A cloak. A proper one. The kind you could sleep in on a wall." |

**Coralgate**

| # | Keeper | Lines |
|---|---|---|
| 38 | Shipwright | "Through the gate and straight to me. Everybody does." / "Coral's hard on a keel. Let me see the scrapes." |
| 39 | Painter | "Coral pink. Don't laugh. It's lovely on a hull." / "The gate was painted this colour two hundred years ago. We touch it up every spring." |
| 40 | Chandler | "Everything that comes to Coralgate comes through that gate. Including you." / "Charts? The harbor office has better. Ask for Pip." |
| 41 | The old salt | "Pip runs this harbor. Steered through a gale once, so they say." / "Under the gate's a good place to stand in the rain. Best gossip in town." |
| 42 | Tailor | "A brooch, a collar, something with a bit of pink." / "Pin it on the left. Everybody here pins it on the left." |

**Frostharbor**

| # | Keeper | Lines |
|---|---|---|
| 43 | Shipwright | "Ice spikes, ice runners, ice everything. What'll it be?" / "Leave her too long in the harbor and she'll freeze in. Ask me how I know." |
| 44 | Painter | "Paint doesn't dry here till summer. Come back in summer." / "Red on snow. You'll see it for miles." |
| 45 | Chandler | "Candles, oil, and something hot in a jar. You'll want all three." / "Snow goggles? Those are for the mountain. You want soup." |
| 46 | The old salt | "In out of the cold, or stand in it. Your choice." / "The longhall fire's never been let out. Not once. Ingrid sees to it." |
| 47 | Tailor | "Fur-lined, double-stitched. Nobody's ears fall off on my watch." / "Your nose is blue. That's not a colour I sell." |

**Lanternfall**

| # | Keeper | Lines |
|---|---|---|
| 48 | Shipwright | "Ships come in at night just to see the stair lit. Then they hit the pier." / "Mended by lantern light, same as by day. Better, some say." |
| 49 | Painter | "Lantern colours: amber, rose, and a green you'll only see after dark." / "Paint your trim gold. Lanternfall will love you for it." |
| 50 | Chandler | "Paper lanterns, candles, rockets. We like a bit of light." / "Letters going out? The post bag goes from here. Somebody writes a lot of them." |
| 51 | The old salt | "Every lantern on that stair was lit for somebody." / "Weddings on the stair, all summer. Mind the rice." |
| 52 | Tailor | "Something bright. Nobody in Lanternfall wears grey." / "A sash for dancing. You'll be dancing. Everybody does, eventually." |

**Brightwater**

| # | Keeper | Lines |
|---|---|---|
| 53 | Shipwright | "Hot here. The timber shrinks. I swell it back with buckets." / "Sun's hard on paint and pitch. Let me look her over." |
| 54 | Painter | "Ochre, red earth, sun yellow. Brightwater colours." / "Bright, I said. Brighter than that." |
| 55 | Chandler | "Peppers? Hattie's got the good ones. I've got rope." / "Water barrels. Fill every one. It's a long way to anywhere cooler." |
| 56 | The old salt | "They don't fight bulls in the ring any more. They dance in it. Better for the bulls." / "Hattie's soup will put hair on your chest. Or take it off. Depends on the day." |
| 57 | Tailor | "A red sash. Everyone here has one. Everyone here is right." / "Straw for the sun. Nothing else keeps your head on." |

**Windrest**

| # | Keeper | Lines |
|---|---|---|
| 58 | Shipwright | "Wind's free in Windrest. Sails aren't." / "Five mills on the ridge, and I made every sail on them." |
| 59 | Painter | "Whitewash, and blue for the doors. That's the rule. I'll break it for you." / "White in the sun hurts your eyes. That's how you know it's clean." |
| 60 | Chandler | "Flour from the mills, fresh this morning. Biscuits for the voyage." / "Ship's biscuits. Not the good kind. Nobody makes the good kind." |
| 61 | The old salt | "When all five mills turn at once, there's weather coming." / "Wren's up in the third mill. She sees everything. Wave." |
| 62 | Tailor | "A cap for the wind. Flat, so it stays on." / "Flour on your sleeve. Everybody in Windrest has flour on their sleeve." |

## 4. Townsfolk

Four in each town who have a line, said when you walk up. Some stand,
some walk; at night, the ones still out carry lanterns.

| # | Port | Who | Line |
|---|---|---|---|
| 63 | Port Haven | A fish-seller | "Fresh this morning! Well. This morning-ish." |
| 64 | | A child on the quay | "Is that your ship? Is she fast? Is she faster than the red one?" |
| 65 | | A woman with a basket | "Your grandmother says you're home. She's told the whole street." |
| 66 | | The clock tower's keeper | "Three minutes fast, that clock. Everybody knows. Nobody's in a hurry." |
| 67 | Saltmarsh Harbor | A salt-panner | "Rake it, dry it, bag it. Salt's simple. The weather isn't." |
| 68 | | A bell-ringer's boy | "I'm allowed to ring the evening bell on Sundays. Only Sundays." |
| 69 | | An old fisher | "Thirty years I've sailed out of here. Never seen that mountain smoke. Not once." |
| 70 | | Somebody painting a boat | "White again. Everything's white here, in the end." |
| 71 | Driftwood Landing | A net-mender | "A net's mostly holes. The trick is keeping them the right size." |
| 72 | | A beachcomber | "Found a door on the beach this morning. Not the house, just the door." |
| 73 | | Someone on a stilt house | "Tide comes right under the floor at night. Sends you to sleep." |
| 74 | | A child with a stick | "Have you seen the goat? She's always somewhere she shouldn't be." |
| 75 | Northwatch | A soldier on the wall | "Nothing to report. There's never anything to report. I love it." |
| 76 | | A lamp-carrier | "Up the light with the oil, twice a day. My legs are like iron." |
| 77 | | A woman knitting | "A jumper for the winter. Started it last winter." |
| 78 | | A boy with a spyglass | "I can see the ice! No. It's a gull. I can see a gull." |
| 79 | Coralgate | A gatekeeper | "Nobody's shut that gate in forty years. I'm still the keeper, though." |
| 80 | | A diver drying off | "The coral's never the same twice. You'd like it down there." |
| 81 | | A girl selling shells | "One shell, one copper. Two shells, three coppers. The second one's special." |
| 82 | | An old man under the arch | "Rain's coming. I'll stand here till it's gone. I stand here a lot." |
| 83 | Frostharbor | A seal hunter | "My brother tells the stories. I'm the one who says they're true." *(once the Yeti is free: "Big lump, wasn't he? Lovely throwing arm.")* |
| 84 | | Someone shovelling snow | "Clear the path, it snows again. Clear the path. It's a living." |
| 85 | | A child in too many scarves | "I can't feel my nose. Is it still there?" |
| 86 | | A skater on the frozen pond | "Watch this! No, don't watch this." |
| 87 | Lanternfall | A lamplighter | "One hundred and twelve lanterns, every night. Or thereabouts." |
| 88 | | A bride's mother | "Third wedding this week, and it's only Wednesday." |
| 89 | | A choir singer on the stair | "We practise on the stair. The echo's better, and we can't escape." |
| 90 | | A sweet-seller | "Lantern cakes! Glow in the dark. They don't. But they're lovely." |
| 91 | Brightwater | A dancer from the ring | "Dance at sunset, sleep through noon. That's Brightwater." |
| 92 | | A man fanning himself | "Hot, isn't it? It's always hot. I say it anyway." |
| 93 | | A woman with a pepper basket | "Hattie's soup. Have you had Hattie's soup? Have it." |
| 94 | | A boy with a goat-cart | "Peppers for Hattie, one cart a day. The goat eats every third one." |
| 95 | Windrest | A miller covered in flour | "Wind's good today. Flour by the sackful." |
| 96 | | A kite-flyer | "It went up the mill and round the sail and came back. I didn't do anything." |
| 97 | | A woman whitewashing | "Every spring, every wall. Takes me till the next spring." |
| 98 | | Somebody chasing a hat | "Has anybody seen a hat? Brown, round, going that way?" |

## 5. The castaways, at home

Once you've carried them home (16.2), they live in their home port: one
figure each, who waves when you pass and says this once (`met` in the town's
record).

| # | Who | Port | Line |
|---|---|---|---|
| 99 | The birdwatcher | Windrest | "My rescuer! You're in the notebook. Page four, under 'Birds, large, white'. I've underlined it." |
| 100 | The goat | Driftwood Landing | The goat looks at you for a long time, chewing. You decide it's a thank you. |
| 101 | The newlyweds | Lanternfall | "It's them! Come to the party, there's always a party." / "We bought the owner a new dinghy. Well, a new oar. It's a start." |
| 102 | The mapmaker | Northwatch | "The sandbar's gone, you know. Washed away. My drawing is the only proof it was there." |
| 103 | The fisherman | Brightwater | "Still tying them the way I showed you? Good knots. Good." |
| 104 | The hermit's sister | Coralgate | "He came to the wedding! Late, sandy, complaining. Thank you for the letter." |
| 105 | A fisherman (any of them after the six) | their home port | "Ha! The sandbar captain. Drinks are on me, if I ever have any money." |

## 6. The tops: the bench and the keepsake

What lies by each bench, given the first time you sit. Each card ends,
as the game's others do, with "Find it in the Tailor's wardrobe." (or at
the paint yard, for Lanternfall's).

| # | Port | Keepsake | Its card |
|---|---|---|---|
| 106 | Port Haven | Harbor scarf | Knitted in the town's colours. Somebody left it on the bench for whoever made it up all four flights. |
| 107 | Saltmarsh Harbor | Salt-panner's hat | A wide straw hat, white with salt at the brim. |
| 108 | *(the mountain woke first: found in Old Saltmarsh's level)* | Salt-panner's hat | Found in the ash of Old Saltmarsh. A bit scorched. Still a good hat. |
| 109 | Driftwood Landing | Net-mender's smock | Patched with sailcloth from six different wrecks, and none of them match. |
| 110 | Northwatch | Watchman's cloak | Grey wool, heavy as a blanket. For long nights on the wall. |
| 111 | Coralgate | Coral brooch | A little pink branch of coral, pinned on the left as they do in Coralgate. |
| 112 | Frostharbor | Fur collar | Thick and warm, and it smells faintly of the longhall fire. |
| 113 | Lanternfall | Paper lantern | A paper lantern for your mast, lit at dusk like the ones on the stair. Ask for it at the paint yard. |
| 114 | Brightwater | Red sash | Everybody in Brightwater has one. Now you do. |
| 115 | Windrest | Miller's cap | Flat, so the wind can't take it. Dusted with flour, which won't come out. |

## 7. Grandma

On her porch by day, at her lit window at night. Walking up opens the
porch pane; before it opens she says one of these. Lines 52 to 54 of
[grandma-text.md](grandma-text.md).

| # | Key | When | Her line |
|---|---|---|---|
| 116 | `porch.walked` | The first time you walk up from the pier | "You walked up! He always came up those steps two at a time, and arrived purple. Sit down." |
| 117 | `porch.day` | By day, after that | "There you are. Sit. The step's warm." |
| 118 | `porch.window` | At night, at her lit window | Grandma opens the window. "It's late, love. Come in the morning and tell me. Or now. I'm up anyway." |

## 8. Working lines, waiting to be approved

Written for 22.6, where something needed words this file didn't have. They
are in the game as they stand here until the user says otherwise.

| # | Where | Line |
|---|---|---|
| 119 | The Tailor's wardrobe, under a keepsake not yet yours (one a town) | At the top of {port}, on foot |
| 120 | The paint yard, the new part of the ship | Masthead |
| 121 | …its shelf, and the line under it | Masthead lanterns / Hung from the masthead, and lit at dusk. |
| 122 | …and what is on it, before and after | Paper lantern / At the top of Lanternfall, on foot |
| 123 | The Honours page: *Shore leave* | Step ashore in a town |
| 124 | The Honours page: *Knows every street* | Walk all nine towns |
| 125 | The Honours page: *The best seat in town* | Sit on the bench at the top of every town |
| 161 | Brightwater, in the bull ring: the matador | "We don't fight. I wave the cape, he walks past, everybody cheers. Eleven years now." |
| 162 | …and the bull | Moo. He looks at you, then at the cape, and goes back to chewing. |
