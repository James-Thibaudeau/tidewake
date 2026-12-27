// Grandma's words (Phase 15, "Coming home"): the porch, every piece of news
// and her answer, her gifts. The keys are home-news.js's; docs/grandma-text.md
// holds the same lines with numbers to mark changes against (her voice was
// approved there). Rules: she is warm and dry, she teases, she is proud of you,
// and she never tells you off for being away. Four short sentences at most
// (180 characters). The grandparents and his ship are never named. {captain} is your name; the far sea's
// news has a few blanks more (home.js newsVars).
// Plain ASCII apostrophes throughout.

// How Grandma looks, from the same wardrobe as everyone (cosmetics.js), like Sable's SABLE_PROFILE:
// silver curls, a cardigan-coloured jumper, a long skirt, her wool socks, and her shawl round her
// shoulders until she gives it to you (home.js then puts a scarf on her). Her name is never shown.
export const GRANDMA_PROFILE = {
  name: 'Grandma',
  skin: 's2',
  head: 'soft',
  eyes: { color: 'grey', shape: 'sleepy' },
  hair: { style: 'curly', color: 'silver' },
  face: { blush: true, freckles: false },
  hat: { style: 'none', color: 'cream' },
  top: { style: 'jumper', color: 'teal', shirt: 'cream' },
  bottom: { style: 'skirt', color: 'navy' },
  boots: { style: 'woolSocks', color: 'cream' },
  neck: { style: 'shawl', color: 'plum' },
  extra: { style: 'none', color: 'tan' },
};

export const PORCH = {
  tab: 'Grandma',
  eyebrow: 'On the porch',
  // the first time there's news, the tab opens by itself
  first: { did: 'You sit down on the porch step.', says: "Well, don't just sit there looking weathered. Tell me everything. Start with the boat." },
  // three days or more away: the visit opens with one of these
  away: [
    "There you are. I've been saving the good biscuits. Not his kind.",
    'Look at the colour of you. Sit down before you fall down, and start at the beginning.',
  ],
  // more news than one visit holds
  more: "The rest can wait for next time. I'm not going anywhere.",
  // nothing new to tell: one of his stories instead, a different one each day
  quiet: [
    "No news? Then I'll tell you one. He once sailed all night to bring me a lemon, because I'd said I fancied one. It was a lime, and I never told him.",
    "He used to whistle coming up the hill, so I'd have time to put the kettle on. Terrible whistler. I'd have known him anywhere.",
    "Sit with me a bit. The tide's turning. He always said that was the best time to sit with somebody.",
    'He was frightened of exactly two things: the dentist, and me when the washing got rained on. Fair, both of them.',
  ],
  // before Journal I: she sends you out to his ship
  locked: "Grandma is on the porch with her knitting. \"Go on, go and see his ship first. Then come back and tell me about it.\"",
  // walking up to her in the town (22.4), said before the pane opens: the first time, by day, and at night at her window
  walked: 'You walked up! He always came up those steps two at a time, and arrived purple. Sit down.',
  day: "There you are. Sit. The step's warm.",
  window: "Grandma opens the window. \"It's late, love. Come in the morning and tell me. Or now. I'm up anyway.\"",
};

// What you tell her (`did`, in the narration's voice) and what she says back.
export const NEWS_LINES = {
  'journal:I': {
    did: 'You tell her about his first journal, still in the chart table drawer.',
    says: "He wrote 'there is a reward' in the front of every book he ever owned. There never was. Have a biscuit. That's your reward.",
  },
  'journal:II': {
    did: 'You tell her about the cairn on the little green island, and the eleven names.',
    says: 'He named a rock after me once. The ugliest rock in the sea. He said it was the only one that would stand up to me.',
  },
  'journal:III': {
    did: 'You tell her about the heart carved at the top of the great tree.',
    says: "Up a tree? That man couldn't put a shelf up in this kitchen without three days of sulking. Is it straight, at least? Don't tell me.",
  },
  'journal:IV': {
    did: 'You tell her about the squall past the arch.',
    says: 'He always came home from a bad blow very quiet, and very helpful with the washing up. I never asked him why. I think I knew.',
  },
  'journal:V': {
    did: 'You tell her about the drowned temple and its gold.',
    says: "All that gold, and he came home with a carved fish for the mantelpiece. It's still there. It looks disappointed in me.",
  },
  'journal:VI': {
    did: 'You tell her about the smoking mountain, and what he wrote there about you.',
    says: 'He sent you a present from there for your first birthday. A lump of black rock. You chewed it for a year.',
  },
  'journal:VII': {
    did: 'You tell her about the ice at the top of the map, and his last page.',
    says: 'The cups go on the left. Forty years, and he never once remembered. Put the kettle on, love, and put them where they go.',
  },
  'walk:grove': {
    did: 'You tell her you climbed to the crown of the oldest tree in the Elder Grove.',
    says: 'Higher than his heart? Good. He always said the view up there was wasted on the owls.',
  },
  'walk:arch': {
    did: 'You tell her you climbed the sea stack off Archway Isle.',
    says: "He made me promise to write it down somewhere official that he'd sailed through that arch. You went over it. I'll write that down too.",
  },
  'walk:temple': {
    did: "You tell her you climbed the Sunken Temple's broken gable.",
    says: "He'd have sat up there making speeches to the fish. They never listened to him either.",
  },
  'walk:cinderhorn': {
    did: 'You tell her you climbed the Horn of Mount Cinderhorn.',
    says: "He came home from that mountain with no eyebrows. Not a single one. I've a picture somewhere, if you'd like a laugh.",
  },
  'walk:frostspire': {
    did: 'You tell her you stood on the Tooth, past the top of Frostspire.',
    says: "Past the top of the map? He'll be furious. Wherever he is, he's furious, and I'm delighted.",
  },
  'walk:moon': {
    did: 'You tell her you walked the bowl of Moon Island after dark.',
    says: "The flowers that open at night? He brought me one, pressed flat, and swore it glowed. It didn't. I kept it anyway.",
  },
  'seen:dolphins': {
    did: 'You tell her about the dolphins racing your bow.',
    says: 'They used to race him into the harbor. He let them win, and then told everyone he hadn\'t.',
  },
  'seen:whale': {
    did: 'You tell her about the whale.',
    says: 'A whale! He saw one his first week out and wrote me six pages about it. Five of them were about the whale.',
  },
  'seen:turtles': {
    did: 'You tell her about the sea turtles.',
    says: 'He brought one home in a bucket once, to show me. It was very small and very cross. We put it back in the morning, and he sulked for a week.',
  },
  'seen:bottle': {
    did: 'You tell her about the letter you found in a bottle.',
    says: 'He threw dozens of those over the side. Mostly shopping lists, to annoy whoever found them.',
  },
  'seen:bloom': {
    did: 'You tell her about the sea glowing blue under your wake.',
    says: "He told me about that and I didn't believe a word. Then he came home with his boots still glowing, and I had to.",
  },
  'seen:archCrabs': {
    did: 'You tell her about the crabs that live upside down under the great arch.',
    says: "Crabs, upside down. He'd have lain on his back in the boat for an hour watching them, and called it research.",
  },
  'seen:waterspout': {
    did: 'You tell her about the waterspout.',
    says: "He said one picked up his hat and put it down three miles off. I said that's where he'd left it. We never settled it.",
  },
  'seen:iceberg': {
    did: 'You tell her about the iceberg.',
    says: 'Bigger than the church? They always are. He used to say the trick with ice is to be somewhere else.',
  },
  'seen:ghostShip': {
    did: 'You tell her about the ghost ship.',
    says: 'Oh, her. He swore she followed him home one winter. I told him to stop leaving a lantern lit for strangers.',
  },
  'seen:aurora': {
    did: 'You tell her about the lights over the cold sea.',
    says: 'He wrote me about those. He said it was the sky showing off, and that it was very nearly as good as our kitchen.',
  },
  'seen:castaway': {
    did: 'You tell her about the castaway you brought home off a sandbar.',
    says: 'Off a sandbar! He spent a night on one once. He said he was surveying it.',
  },
  'sable:met': {
    did: 'You tell her about a captain with crimson sails.',
    says: "The crimson sails. Oh, I know that ship. Well, her grandmother's. Forty years of him coming home sulking, or coming home insufferable.",
  },
  'sable:house': {
    did: "You tell her Sable sold their grandmother's house to buy the Redwing.",
    says: "The house on the hill? Her grandmother would have done the same for a faster ship, and then sulked about it for years. Bring Sable round for tea. I won't mention it.",
  },
  'sable:letter': {
    did: "You tell her you gave Sable the letter he wrote to Sable's grandmother.",
    says: 'He wrote to her? Of course he did. Forty years of trying to have the last word.',
  },
  'sable:kraken': {
    did: 'You tell her about the thing in the Deep, and how you and Sable saw it off together.',
    says: 'Together! Her grandmother and yours never managed that in forty years. Bring that child here for supper. I mean it this time.',
  },
  'first:wreck': {
    did: 'You tell her about your first wreck.',
    says: "Everybody's first. His was in the harbor, in front of the whole town. Don't tell anyone I told you.",
  },
  'first:rogue': {
    did: 'You tell her about the rogue wave.',
    says: 'Bow into it, I hope? He took one on the side once. The ship was never quite straight again, and neither was he.',
  },
  'first:hull5': {
    did: 'You tell her the shipwright has nothing finer left to sell you.',
    says: "The finest hull in the yard. He'd have been jealous for a week, and then he'd have asked to borrow it.",
  },
  'ship:raised': {
    did: 'You tell her his ship is off the rock and up on the slipway.',
    says: "I watched them tow her past the porch. I had to sit down. Go on, tell me everything the shipwright said, and don't leave out the rude bits.",
  },
  'ship:cabin': {
    did: 'You tell her his cabin is finished, lamp and all.',
    says: "His lamp lit in the harbor again. I can see it from my kitchen window, you know. I've been doing the washing up very slowly.",
  },
  'first:finale': {
    did: 'You tell her about your grand finale over the water.',
    says: 'I saw it from the porch! The whole street came out in their nightclothes. Best night this town has had in years.',
  },
  // his old crew (crew-text.js has theirs): a first draft
  'crew:parcel': {
    did: "You give her Pip's parcel from Coralgate.",
    says: "Pip! That little scrap who brought them through a gale. Tea, and a picture of all of them. He's in the middle, looking at the sky.",
  },
  'crew:all': {
    did: 'You tell her all six of his old crew have stood on his deck.',
    says: "Look at that. He'd have cried. He cried at everything.",
  },
  // past the edge of the chart (docs/far-sea-text.md, section 10; approved 2026-12-23 and 2026-12-25). {n} is how many
  // islands have your names on them, in words; each five of them has the one line (home-news.js NAME_FIVES)
  'far:crossed': {
    did: 'You tell her you sailed his ship off the edge of the chart.',
    says: "Off the edge! I've sat here two days pretending to knit. Look. One row. Now tell me what's out there.",
  },
  'far:cairn': {
    did: 'You tell her about his cairn on the far side, and the page under the stone.',
    says: "He came home a fortnight late once, and wouldn't say where he'd been. Only that he'd thought of me the whole way back. So that's where.",
  },
  'far:named': {
    did: 'You tell her you named an island {island}.',
    says: "You called it what? Well. He named one after his lunch, so you're already ahead.",
  },
  'far:names5': {
    did: 'You tell her {n} islands past the edge have your names on them now.',
    says: "{n}! He'd be green. Sit down and tell me every one, slowly, and spell them.",
  },
  'far:stores': {
    did: 'You tell her the stores ran out, and the crew brought you home.',
    says: 'Came home hungry? So did he, every time. The crew used to say they could smell my kitchen from the edge of the chart.',
  },
  'far:harbor': {
    did: "You tell her about {harbor}, and Sable's pier.",
    says: "Third pier along? I'd have got it wrong too. Did they cry? You don't have to say. They did.",
  },
  'far:russet': {
    did: 'You give her a sprig of {flower} from the russet isles, for the book.',
    says: "Red leaves in my book. It'll be the best page we have. Don't tell the moonflower.",
  },
  'far:house': {
    did: 'You tell her you bought back the house on the hill for Sable.',
    says: "With your own gold? Come here. No, closer. That's the best thing anyone in this family ever spent money on, and he once bought me a piano.",
  },
  'far:map': {
    did: 'You show her the far page, with every island named in your hand.',
    says: "Every one. Your writing's neater than his. Pin it up by his, and don't tell him I said so.",
  },
  'far:north': {
    did: 'You tell her about Warmwell, and the springs in the snow.',
    says: "Hot water out of the ground, and nobody charging for it? He'd have moved there, and I'd have had to go and fetch him.",
  },
  'far:south': {
    did: 'You tell her about Lionhead, and the light five roofs high.',
    says: 'Five flights to light a lamp. I light mine from the armchair. Did the cat like you? Cats always know.',
  },
  // the Yeti on Whaler's Fell (docs/yeti-text.md, line 36; approved 2026-12-07)
  'yeti:freed': {
    did: 'You tell her about the Yeti on Whaler\'s Fell, and the knots, and the snowball he dropped on your head.',
    says: 'A Yeti! He swore something up north threw snowballs at him, and I said it was the cold getting to him. I\'ll have to tell him he was right. He\'ll be unbearable.',
  },
  // under the keel (docs/dive-text.md, lines 40 and 41; approved 2026-12-23)
  'dive:first': {
    did: 'You tell her you walked on the sea floor in a copper helmet.',
    says: 'On the bottom? He wanted to, you know. He tried the helmet on once, got stuck in it, and had to be sawn out. He never wore a hat again.',
  },
  'dive:deep': {
    did: 'You tell her you stood at the lip of the Deep, and something looked back.',
    says: "It looked at you? Well, of course it did. You're worth a look. Have a biscuit, you've gone pale.",
  },
  'eruption:done': {
    did: 'You tell her about the night the mountain went up, and the boats across to Saffron Reach.',
    says: "Three trips. Through that. I'm so proud of you I could burst, and so cross I could spit. Sit still and let me look at you.",
  },
  'penpal:wrote': {
    did: 'You tell her you have been writing to somebody in Lanternfall.',
    says: "You're writing letters? Sending them, I mean? Good. Somebody in this family had to.",
  },
  // the pressed-flower book (ashore/flowers.js BOOK_REWARDS): what its pages earn
  'flowers:10': {
    did: 'You tell her the book has ten pages now.',
    says: "Ten! He took a year to get to ten. I've a flower for your buttonhole, so the Tailor knows you're one of us.",
  },
  'flowers:25': {
    did: 'You tell her the book has twenty-five pages.',
    says: "Twenty-five. I had the paint yard copy one onto sailcloth for you. It'll look better on your sail than in my cookbook.",
  },
  'flowers:all': {
    did: 'You tell her the book has a flower from every kind of island, and every landmark.',
    says: "Every kind there is. It's going on the shelf, next to his. Keeper of the Book, that's you now.",
  },
  'flowers:his': {
    did: 'You tell her your book has more pages than his.',
    says: "More than his. There's a garland for your bow at the paint yard, from me. Well. Don't tell him.",
  },
  'penpal:met': {
    did: 'You tell her you met your pen pal at Lanternfall, and show her their drawing of your ship.',
    says: "Let me see. Oh, that's very good. That's better than any chart he ever drew.",
  },
};
// (every five islands named has the same line, with how many in it)
for (const n of [10, 15, 20, 25]) NEWS_LINES[`far:names${n}`] = NEWS_LINES['far:names5'];

const TEENS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
/** A count in words, as she would say it (0 to 39: the far sea has twenty-six islands to name). */
export const countWord = (n) => TEENS[n] || (n < 40 ? `${n < 30 ? 'twenty' : 'thirty'}${n % 10 ? `-${TEENS[n % 10]}` : ''}` : String(n));

// Her gifts (home-news.js GIFTS): what she says as she hands it over, and the card under it.
export const GIFT_LINES = {
  'hat:bobble': { title: 'A bobble hat', says: "I knitted you something while you were out. It's the colour of your sail, so I'll see you coming from the porch." },
  'boots:woolSocks': { title: 'Wool socks', says: 'Wool socks, for the night watches. His feet were like ice, and he used to warm them on me.' },
  'top:jumper': { title: "A fisherman's jumper", says: "A proper fisherman's jumper. Every family knits its own stitch, so if you ever wash up somewhere, they'll know whose you are." },
  'neck:shawl': { title: 'Her shawl', says: "You've told me everything now. Take my shawl. He bought it at Brightwater, and I never told him it itched." },
};

export const GIFT = {
  eyebrow: 'From Grandma',
  item: "Knitted while you were away. Find it in the Tailor's wardrobe.",
  wear: 'Put it on',
  later: 'Later',
};

// The pressed-flower book (Phase 15.2; the rules are ashore/flowers.js): the flowers' names, the
// prompt ashore, Grandma pressing them at home, the book's page and its marks. {flower}: a flower's
// name, {island}: an island's, {n}: a count, {Count}: a count as a word.
export const FLOWER_TEXT = {
  names: {
    thrift: 'sea thrift', campion: 'sea campion', hibiscus: 'hibiscus', fireweed: 'fireweed', poppy: 'arctic poppy',
    forgetMeNot: 'forget-me-nots', samphire: 'rock samphire', lily: 'water lily', heather: 'mountain heather',
    saxifrage: 'purple saxifrage', moonflower: 'moonflower',
    ember: 'rowan blossom', // (the russet isles': docs/far-sea-text.md, decision 5; its id is from before it had a name)
  },
  // what the book says of a flower, where it says anything (ui/book.js: the far page)
  cards: { ember: 'It grows only on the russet isles, and turns redder as the year goes on.' },
  pick: 'Pick the {flower}',
  picked: '{flower}, for the book. It rides in your hat band until you are home.',
  grows: 'a flower grows here',
  // docking at Port Haven with flowers in your hat band: she presses them (home.js)
  press: {
    one: 'You give her the {flower} from {island}.',
    many: 'You give her {n} flowers from your hat band.',
    first: "A flower? For a book of your own? Give it here. I'll press it under the big dictionary, the way I did his.",
    single: "Lovely. Under the dictionary it goes, at P for pretty. Don't look at me like that.",
    two: "Two! I'll put them side by side, so they've got company.",
    lots: "{Count} more for the book. I've run out of heavy dictionaries. I'm using the cookbook.",
  },
  // the book's page, in the journal's Grandfather's Journals tab (ui/book.js)
  book: {
    title: 'Your Book of Pressed Flowers',
    tab: 'Pressed flowers',
    eyebrow: "In Grandma's hand",
    keeper: 'Keeper of the Book',
    count: '{n} islands. He had {his}. Keep going.',
    one: '1 island. He had {his}. Keep going.',
    passed: '{n} islands. He had {his}. You passed him.',
    empty: 'Nothing pressed yet. Pick a flower ashore and bring it home to Grandma.',
    carried: 'In your hat band: {n}. Grandma will press them when you dock at {home}.',
    day: 'Picked on day {day}',
  },
};
