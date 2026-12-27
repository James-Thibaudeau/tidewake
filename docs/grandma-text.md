# Grandma's porch: the words

Every line Phase 15.1 (Grandma's porch) needs, and her lines for Phase 16
(the northern lights, castaways, the pen pal). **Her voice was approved on
2026-12-03.** The lines live in `src/home-text.js`; a change to a line is
made there and here together. `node tools/check.mjs home` holds them to the
rules below. Lines 49 and 50 (his ship, Phase 10.3) came after that and are
not yet approved. Nor are her lines at the launch and on the sail round
the point (Phase 10.4): those are in `LAUNCH` in `src/restore-text.js`, with
the scene's other words.

Blanks the game fills in: `{captain}` your name; for the far sea's lines `{island}`,
the first island you named, `{n}`, how many (in words), `{harbor}` and `{flower}`.

## Her voice

- Warm and dry. She teases, and she is proud of you. She never tells you off
  for being away.
- Short: four sentences at most, 180 characters at most.
- Often a memory of him. He is "he", "him", "your grandfather". Neither of
  them is ever named, and nor is his ship.
- Plain words, harbor not harbour, plain ASCII apostrophes.
- A card is one line on what you did, in the narration's voice ("You tell her
  about the whale."), then her answer.

## Decided

1. **The walks** (`walk:grove` and the rest) are told when you've opened the
   landmark's chest, at the real top (the crown of the Elder Grove, the sea
   stack, the temple's broken gable, the Horn, the Tooth). It's in the save,
   so old captains get it too. Moon Island has no level yet: its line waits.
2. **The gifts**, by how many things she has been told: a bobble hat at 5
   (in your sail's colour), wool socks at 15 (the wardrobe has no hands for
   the plan's mittens), a fisherman's jumper at 24, her shawl when she has
   heard everything there is to tell.
3. **Not told:** the ridge walk (nothing may point to it), the flowers and
   the crew (15.2 and 15.3 write their own cards).
4. **Order:** news is told oldest first, three a visit, in the order a voyage
   usually meets it (`NEWS` in `home-news.js`). "(waits)" marks a line
   whose news the game can't make yet.

## Every line

| # | Key | What you did | Her answer |
|---|---|---|---|
| 1 | `porch.first` | You sit down on the porch step. | "Well, don't just sit there looking weathered. Tell me everything. Start with the boat." |
| 2 | `porch.away 1` |  | "There you are. I've been saving the good biscuits. Not his kind." |
| 3 | `porch.away 2` |  | "Look at the colour of you. Sit down before you fall down, and start at the beginning." |
| 4 | `porch.more` |  | "The rest can wait for next time. I'm not going anywhere." |
| 5 | `porch.quiet 1` |  | "No news? Then I'll tell you one. He once sailed all night to bring me a lemon, because I'd said I fancied one. It was a lime, and I never told him." |
| 6 | `porch.quiet 2` |  | "He used to whistle coming up the hill, so I'd have time to put the kettle on. Terrible whistler. I'd have known him anywhere." |
| 7 | `porch.quiet 3` |  | "Sit with me a bit. The tide's turning. He always said that was the best time to sit with somebody." |
| 8 | `porch.quiet 4` |  | "He was frightened of exactly two things: the dentist, and me when the washing got rained on. Fair, both of them." |
| 9 | `porch.locked` | Grandma is on the porch with her knitting. "Go on, go and see his ship first. Then come back and tell me about it." | |
| 10 | `journal:I` | You tell her about his first journal, still in the chart table drawer. | "He wrote 'there is a reward' in the front of every book he ever owned. There never was. Have a biscuit. That's your reward." |
| 11 | `first:wreck` | You tell her about your first wreck. | "Everybody's first. His was in the harbor, in front of the whole town. Don't tell anyone I told you." |
| 12 | `seen:dolphins` | You tell her about the dolphins racing your bow. | "They used to race him into the harbor. He let them win, and then told everyone he hadn't." |
| 13 | `seen:whale` | You tell her about the whale. | "A whale! He saw one his first week out and wrote me six pages about it. Five of them were about the whale." |
| 14 | `seen:turtles` | You tell her about the sea turtles. | "He brought one home in a bucket once, to show me. It was very small and very cross. We put it back in the morning, and he sulked for a week." |
| 15 | `seen:bottle` | You tell her about the letter you found in a bottle. | "He threw dozens of those over the side. Mostly shopping lists, to annoy whoever found them." |
| 16 | `journal:II` | You tell her about the cairn on the little green island, and the eleven names. | "He named a rock after me once. The ugliest rock in the sea. He said it was the only one that would stand up to me." |
| 17 | `sable:met` | You tell her about a captain with crimson sails. | "The crimson sails. Oh, I know that ship. Well, her grandmother's. Forty years of him coming home sulking, or coming home insufferable." |
| 18 | `journal:III` | You tell her about the heart carved at the top of the great tree. | "Up a tree? That man couldn't put a shelf up in this kitchen without three days of sulking. Is it straight, at least? Don't tell me." |
| 19 | `walk:grove` | You tell her you climbed to the crown of the oldest tree in the Elder Grove. | "Higher than his heart? Good. He always said the view up there was wasted on the owls." |
| 20 | `seen:bloom` | You tell her about the sea glowing blue under your wake. | "He told me about that and I didn't believe a word. Then he came home with his boots still glowing, and I had to." |
| 21 | `seen:archCrabs` | You tell her about the crabs that live upside down under the great arch. | "Crabs, upside down. He'd have lain on his back in the boat for an hour watching them, and called it research." |
| 22 | `journal:IV` | You tell her about the squall past the arch. | "He always came home from a bad blow very quiet, and very helpful with the washing up. I never asked him why. I think I knew." |
| 23 | `walk:arch` | You tell her you climbed the sea stack off Archway Isle. | "He made me promise to write it down somewhere official that he'd sailed through that arch. You went over it. I'll write that down too." |
| 24 | `sable:house` | You tell her Sable sold their grandmother's house to buy the Redwing. | "The house on the hill? Her grandmother would have done the same for a faster ship, and then sulked about it for years. Bring Sable round for tea. I won't mention it." |
| 55 | `dive:first` | You tell her you walked on the sea floor in a copper helmet. | "On the bottom? He wanted to, you know. He tried the helmet on once, got stuck in it, and had to be sawn out. He never wore a hat again." |
| 25 | `journal:V` | You tell her about the drowned temple and its gold. | "All that gold, and he came home with a carved fish for the mantelpiece. It's still there. It looks disappointed in me." |
| 26 | `walk:temple` | You tell her you climbed the Sunken Temple's broken gable. | "He'd have sat up there making speeches to the fish. They never listened to him either." |
| 27 | `eruption:done` | You tell her about the night the mountain went up, and the boats across to Saffron Reach. | "Three trips. Through that. I'm so proud of you I could burst, and so cross I could spit. Sit still and let me look at you." |
| 28 | `seen:waterspout` | You tell her about the waterspout. | "He said one picked up his hat and put it down three miles off. I said that's where he'd left it. We never settled it." |
| 29 | `journal:VI` | You tell her about the smoking mountain, and what he wrote there about you. | "He sent you a present from there for your first birthday. A lump of black rock. You chewed it for a year." |
| 30 | `walk:cinderhorn` | You tell her you climbed the Horn of Mount Cinderhorn. | "He came home from that mountain with no eyebrows. Not a single one. I've a picture somewhere, if you'd like a laugh." |
| 31 | `seen:iceberg` | You tell her about the iceberg. | "Bigger than the church? They always are. He used to say the trick with ice is to be somewhere else." |
| 32 | `seen:aurora` | You tell her about the lights over the cold sea. | "He wrote me about those. He said it was the sky showing off, and that it was very nearly as good as our kitchen." |
| 33 | `first:rogue` | You tell her about the rogue wave. | "Bow into it, I hope? He took one on the side once. The ship was never quite straight again, and neither was he." |
| 34 | `journal:VII` | You tell her about the ice at the top of the map, and his last page. | "The cups go on the left. Forty years, and he never once remembered. Put the kettle on, love, and put them where they go." |
| 35 | `walk:frostspire` | You tell her you stood on the Tooth, past the top of Frostspire. | "Past the top of the map? He'll be furious. Wherever he is, he's furious, and I'm delighted." |
| 36 | `seen:ghostShip` | You tell her about the ghost ship. | "Oh, her. He swore she followed him home one winter. I told him to stop leaving a lantern lit for strangers." |
| 37 | `sable:letter` | You tell her you gave Sable the letter he wrote to Sable's grandmother. | "He wrote to her? Of course he did. Forty years of trying to have the last word." |
| 38 | `sable:kraken` | You tell her about the thing in the Deep, and how you and Sable saw it off together. | "Together! Her grandmother and yours never managed that in forty years. Bring that child here for supper. I mean it this time." |
| 56 | `dive:deep` | You tell her you stood at the lip of the Deep, and something looked back. | "It looked at you? Well, of course it did. You're worth a look. Have a biscuit, you've gone pale." |
| 39 | `first:hull5` | You tell her the shipwright has nothing finer left to sell you. | "The finest hull in the yard. He'd have been jealous for a week, and then he'd have asked to borrow it." |
| 49 | `ship:raised` | You tell her his ship is off the rock and up on the slipway. | "I watched them tow her past the porch. I had to sit down. Go on, tell me everything the shipwright said, and don't leave out the rude bits." |
| 50 | `ship:cabin` | You tell her his cabin is finished, lamp and all. | "His lamp lit in the harbor again. I can see it from my kitchen window, you know. I've been doing the washing up very slowly." |
| 51 | `yeti:freed` | You tell her about the Yeti on Whaler's Fell, and the knots, and the snowball he dropped on your head. | "A Yeti! He swore something up north threw snowballs at him, and I said it was the cold getting to him. I'll have to tell him he was right. He'll be unbearable." |
| 40 | `first:finale` | You tell her about your grand finale over the water. | "I saw it from the porch! The whole street came out in their nightclothes. Best night this town has had in years." |
| 41 | `walk:moon (waits)` | You tell her you walked the bowl of Moon Island after dark. | "The flowers that open at night? He brought me one, pressed flat, and swore it glowed. It didn't. I kept it anyway." |
| 42 | `seen:castaway (waits)` | You tell her about the castaway you brought home off a sandbar. | "Off a sandbar! He spent a night on one once. He said he was surveying it." |
| 43 | `penpal:wrote (waits)` | You tell her you have been writing to somebody in Lanternfall. | "You're writing letters? Sending them, I mean? Good. Somebody in this family had to." |
| 44 | `penpal:met (waits)` | You tell her you met your pen pal at Lanternfall, and show her their drawing of your ship. | "Let me see. Oh, that's very good. That's better than any chart he ever drew." |
| 45 | `gift 5: hat:bobble` | A bobble hat | "I knitted you something while you were out. It's the colour of your sail, so I'll see you coming from the porch." |
| 46 | `gift 15: boots:woolSocks` | Wool socks | "Wool socks, for the night watches. His feet were like ice, and he used to warm them on me." |
| 47 | `gift 24: top:jumper` | A fisherman's jumper | "A proper fisherman's jumper. Every family knits its own stitch, so if you ever wash up somewhere, they'll know whose you are." |
| 48 | `gift all: neck:shawl` | Her shawl | "You've told me everything now. Take my shawl. He bought it at Brightwater, and I never told him it itched." |

## Walking up to her porch (22.4), approved 2026-12-22

What she says as you walk up through the town, before the porch pane opens
(`PORCH` in `src/home-text.js`; lines 116 to 118 of
[town-text.md](town-text.md)).

| # | Key | When | Her line |
|---|---|---|---|
| 52 | `walked` | The first time you walk up from the pier | "You walked up! He always came up those steps two at a time, and arrived purple. Sit down." |
| 53 | `day` | By day, after that | "There you are. Sit. The step's warm." |
| 54 | `window` | At night, at her lit window | Grandma opens the window. "It's late, love. Come in the morning and tell me. Or now. I'm up anyway." |

## Past the edge of the chart (24.8), approved 2026-12-23 and 2026-12-25

Lines 86 to 94, 132 and 133 of [far-sea-text.md](far-sea-text.md). Told like any
other news, but never part of "everything" her shawl waits for. Two of them
(`far:crossed`, `far:harbor`) run to five sentences, as approved.

| # | Key | What you did | Her answer |
|---|---|---|---|
| 57 | `far:crossed` | You tell her you sailed his ship off the edge of the chart. | "Off the edge! I've sat here two days pretending to knit. Look. One row. Now tell me what's out there." |
| 58 | `far:cairn` | You tell her about his cairn on the far side, and the page under the stone. | "He came home a fortnight late once, and wouldn't say where he'd been. Only that he'd thought of me the whole way back. So that's where." |
| 59 | `far:named` | You tell her you named an island {island}. | "You called it what? Well. He named one after his lunch, so you're already ahead." |
| 60 | `far:names5` | You tell her {n} islands past the edge have your names on them now. | "{n}! He'd be green. Sit down and tell me every one, slowly, and spell them." |
| 61 | `far:stores` | You tell her the stores ran out, and the crew brought you home. | "Came home hungry? So did he, every time. The crew used to say they could smell my kitchen from the edge of the chart." |
| 62 | `far:harbor` | You tell her about {harbor}, and Sable's pier. | "Third pier along? I'd have got it wrong too. Did they cry? You don't have to say. They did." |
| 63 | `far:russet` | You give her a sprig of {flower} from the russet isles, for the book. | "Red leaves in my book. It'll be the best page we have. Don't tell the moonflower." |
| 64 | `far:house` | You tell her you bought back the house on the hill for Sable. | "With your own gold? Come here. No, closer. That's the best thing anyone in this family ever spent money on, and he once bought me a piano." |
| 65 | `far:map` | You show her the far page, with every island named in your hand. | "Every one. Your writing's neater than his. Pin it up by his, and don't tell him I said so." |
| 66 | `far:north` | You tell her about Warmwell, and the springs in the snow. | "Hot water out of the ground, and nobody charging for it? He'd have moved there, and I'd have had to go and fetch him." |
| 67 | `far:south` | You tell her about Lionhead, and the light five roofs high. | "Five flights to light a lamp. I light mine from the armchair. Did the cat like you? Cats always know." |

## The pressed-flower book (15.2): a first draft, not approved

Her cards about the book (`NEWS_LINES`, told like any other news but never
part of "everything" her shawl waits for) and what she says as she presses
the flowers you bring home (`FLOWER_TEXT.press`, a card of its own at the top
of the visit).

| Key | What you did | Her answer |
|---|---|---|
| `flowers:10` | You tell her the book has ten pages now. | "Ten! He took a year to get to ten. I've a flower for your buttonhole, so the Tailor knows you're one of us." |
| `flowers:25` | You tell her the book has twenty-five pages. | "Twenty-five. I had the paint yard copy one onto sailcloth for you. It'll look better on your sail than in my cookbook." |
| `flowers:all` | You tell her the book has a flower from every kind of island, and every landmark. | "Every kind there is. It's going on the shelf, next to his. Keeper of the Book, that's you now." |
| `flowers:his` | You tell her your book has more pages than his. | "More than his. There's a garland for your bow at the paint yard, from me. Well. Don't tell him." |
| `press.first` | You give her the sea thrift from Wren Island. | "A flower? For a book of your own? Give it here. I'll press it under the big dictionary, the way I did his." |
| `press.single` | (one flower) | "Lovely. Under the dictionary it goes, at P for pretty. Don't look at me like that." |
| `press.two` | You give her 2 flowers from your hat band. | "Two! I'll put them side by side, so they've got company." |
| `press.lots` | You give her 3 flowers from your hat band. | "Three more for the book. I've run out of heavy dictionaries. I'm using the cookbook." |

The book's page: *Your Book of Pressed Flowers*, "In Grandma's hand" (then
"Keeper of the Book"), "27 islands. He had 60. Keep going." and, past his,
"61 islands. He had 60. You passed him."
