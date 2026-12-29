// The words of a town on foot (Phase 22, docs/shipped-plans.md, "Phase 22: A walk round the harbour").
// The signs over the places and the prompts at their doors and at your ship are plain labels, the port
// screen's own tab names. What people say is docs/town-text.md's, approved on 2026-12-22: a change to a line
// is made there and here together. A town's come in with its people (town-people.js). The far sea's towns' lines are
// docs/far-sea-text.md's instead (Rowanmouth's are 134 to 144, Warmwell's 103 to 114, Lionhead's 121 to 131, all approved), and
// New Saltmarsh's docs/new-saltmarsh-text.md's (approved on 2026-12-29).
// Grandma's lines are in home-text.js, the castaways' in castaway-text.js, his crew's in crew-text.js.
// {captain} is your name.
// Pure: no three.js, no DOM.

/** Each place (ashore/town-level.js PLACE_TABS): its sign, and the prompt standing at its door. */
export const PLACE_TEXT = {
  shipwright: { sign: 'Shipwright', prompt: 'Visit the shipwright' },
  paint: { sign: 'Paint Yard', prompt: 'Visit the paint yard' },
  chandler: { sign: 'Stores', prompt: 'Visit the chandler' },
  board: { sign: 'Quest Board', prompt: 'Read the quest board' },
  tailor: { sign: 'Tailor', prompt: 'Visit the Tailor' },
  grandma: { sign: 'Grandma', prompt: "Visit Grandma's porch" },
};

/** The rest (`sit`, `view`, `found`: the bench at the top: its prompt, its banner in two lines, and what waited there): the prompt on the pier beside your ship and beside somebody with a line, the pause screen's button, a fall into the harbor. (The port screen's "Back to the town" is in index.html.) */
export const TOWN_TEXT = {
  aboard: 'Go aboard',
  pause: 'Back to the ship',
  talk: 'Talk',
  splash: 'Splash! Back on the pier, and a lot wetter.',
  sit: 'Sit',
  view: ['The best seat in {port}', 'The harbor, your ship, and the sea you came in by'],
  // (…and the second line where a town has one of its own)
  views: { 'New Saltmarsh': 'The harbor, your ship, and the old town smoking across the water' },
  found: "Somebody left something by the bench. It's for you.",
};

/** What was left by each town's bench (town-tops.js says what it is), on its card. `ash`: Saltmarsh's, found in Old Saltmarsh. */
export const KEEPSAKES = {
  'Port Haven': { line: "Knitted in the town's colours. Somebody left it on the bench for whoever made it up all four flights. Find it in the Tailor's wardrobe." },
  'Saltmarsh Harbor': { line: "A wide straw hat, white with salt at the brim. Find it in the Tailor's wardrobe.", ash: "Found in the ash of Old Saltmarsh. A bit scorched. Still a good hat. Find it in the Tailor's wardrobe." },
  'Driftwood Landing': { line: "Patched with sailcloth from six different wrecks, and none of them match. Find it in the Tailor's wardrobe." },
  Northwatch: { line: "Grey wool, heavy as a blanket. For long nights on the wall. Find it in the Tailor's wardrobe." },
  Coralgate: { line: "A little pink branch of coral, pinned on the left as they do in Coralgate. Find it in the Tailor's wardrobe." },
  Frostharbor: { line: "Thick and warm, and it smells faintly of the longhall fire. Find it in the Tailor's wardrobe." },
  Lanternfall: { line: 'A paper lantern for your mast, lit at dusk like the ones on the stair. Ask for it at the paint yard.' },
  Brightwater: { line: "Everybody in Brightwater has one. Now you do. Find it in the Tailor's wardrobe." },
  Windrest: { line: "Flat, so the wind can't take it. Dusted with flour, which won't come out. Find it in the Tailor's wardrobe." },
  Rowanmouth: { line: "Red cotton, twisted and tied at the front, the way the crews in Rowanmouth wear it to race. Find it in the Tailor's wardrobe." },
  Warmwell: { line: "Quilted, the way the fishers wear them out to the nets. Still warm from the steam. Find it in the Tailor's wardrobe." },
  Lionhead: { line: 'A lion-dog carved for your bow, like the clay ones on every ridge, to keep the weather off. The lamp-keeper left it. Ask for it at the paint yard.' },
  'New Saltmarsh': { line: "One of the spoons you fished out of the channel, bent into a pin by somebody with their own tools again. Find it in the Tailor's wardrobe." },
};

/** The old salt's first word in each town, said once, the first time you walk up to the board. */
export const FIRST_WORD = {
  'Port Haven': 'Ashore at last! Every door on the quay has somebody behind it. And the clock tower has a stair, if your legs are young.',
  'Saltmarsh Harbor': "Welcome to Saltmarsh. Mind the salt pans, they're deeper than they look. Climb the bell tower before you go: you can see the mountain from the top.",
  'Driftwood Landing': "Everything here washed up one day, me included. Walk out to the old hull. There's a stair up her side to the keel.",
  Lanternfall: 'Every lantern on the stair is lit by hand. Climb to the chapel and count them. Everybody gets a different number.',
  Brightwater: "Hot, isn't it? The ring's the coolest place in town, up on the rim. Take the stair round the wall.",
  Windrest: 'Five mills on the ridge, and a path past every one. Hold on to your hat.',
  Northwatch: "The fort's open to anybody with legs. Up the back, through the gap, and you can see all the way to the ice.",
  Coralgate: "Through the gate and you're in. Over it, and you're on top of the world. There's a flight round the back.",
  Frostharbor: "Stamp your feet, you'll keep them. The path up to the longhall is cut in the snow. Follow the lamps.",
  Rowanmouth: "Follow the path up from the square. There's a bench just below the house on the hill, and you can count every mast from it.",
  Warmwell: "Boots off at the springs, and nowhere else. The path up starts behind the drying racks. There's a bench at the top where the steam can't find you.",
  Lionhead: "The light's open to anybody. Five flights, a lamp on every one. Mind your head on the fourth. Everybody hits it.",
  'New Saltmarsh': "Mind the guy ropes. There's a town under all this somewhere, and most of it knows your name.",
};

/** Who each keeper is, over what they say. */
export const KEEPER_NAMES = { shipwright: 'The shipwright', paint: 'The painter', chandler: 'The chandler', board: 'The old salt', tailor: 'The Tailor' };

/** The keepers' lines, by town and place: said as you walk up, one a visit, in turn. */
export const KEEPERS = {
  'Port Haven': {
    shipwright: ["Come to look at her again? I don't blame you.", 'Every plank in this harbor has been through my hands. Some of them twice.'],
    paint: ["Fresh pots in from Brightwater. Ochre, if you're feeling brave.", 'Your grandfather kept the same blue for forty years. Be braver than him.'],
    chandler: ['Rope, rockets, lamp oil. Everything but wind.', "Mind the rockets. They can tell when you're in a hurry."],
    board: ["Tide's on the turn. I can feel it in my knee.", 'I knew your grandfather when he was smaller than you. He was trouble then, too.'],
    tailor: ['Stand still. No, stiller. There.', "You've the shoulders for a coat, {captain}. Come in and try one."],
  },
  'Saltmarsh Harbor': {
    shipwright: ['Salt gets into the timbers here. Keeps them honest.', 'Bring her round to the slip if she wants looking at.'],
    paint: ['Everything goes white with salt in a week. I paint it anyway.', "Grey and white, that's Saltmarsh. Want something louder?"],
    chandler: ["Salt fish, salt pork, salt. We've a lot of salt.", 'Rockets keep dry in a salt store. Funny, that.'],
    board: ['Hear the bell? It rings the boats home every evening.', "That mountain's been quiet all my life. Don't you go waking it."],
    tailor: ['Linen. Breathes in the heat, and the salt washes out.', "A hat with a brim, that's what you want on the flats."],
  },
  'Driftwood Landing': {
    shipwright: ['Half this town washed up on the beach. The other half is waiting to.', "Chips taught me everything. Don't tell Chips."],
    paint: ['Driftwood takes paint beautifully. It takes everything beautifully.', "Every colour here came in on a tide. This one's off a sunk trader."],
    chandler: ["Rope off the wrecks. Good rope, mind. They don't make wrecks like they used to.", "Lamp oil's dear this week. The goat got into it."],
    board: ["Mind the step. It's mind the step all the way, here.", "That hull up there sailed for sixty years. Now she's a house. Not a bad way to end up."],
    tailor: ['Smocks, mostly. Nets catch on anything with buttons.', 'Patched, not new. Everything at the Landing is patched.'],
  },
  Lanternfall: {
    shipwright: ['Ships come in at night just to see the stair lit. Then they hit the pier.', 'Mended by lantern light, same as by day. Better, some say.'],
    paint: ["Lantern colours: amber, rose, and a green you'll only see after dark.", 'Paint your trim gold. Lanternfall will love you for it.'],
    chandler: ['Paper lanterns, candles, rockets. We like a bit of light.', 'Letters going out? The post bag goes from here. Somebody writes a lot of them.'],
    board: ['Every lantern on that stair was lit for somebody.', 'Weddings on the stair, all summer. Mind the rice.'],
    tailor: ['Something bright. Nobody in Lanternfall wears grey.', "A sash for dancing. You'll be dancing. Everybody does, eventually."],
  },
  Brightwater: {
    shipwright: ['Hot here. The timber shrinks. I swell it back with buckets.', "Sun's hard on paint and pitch. Let me look her over."],
    paint: ['Ochre, red earth, sun yellow. Brightwater colours.', 'Bright, I said. Brighter than that.'],
    chandler: ["Peppers? Hattie's got the good ones. I've got rope.", "Water barrels. Fill every one. It's a long way to anywhere cooler."],
    board: ["They don't fight bulls in the ring any more. They dance in it. Better for the bulls.", "Hattie's soup will put hair on your chest. Or take it off. Depends on the day."],
    tailor: ['A red sash. Everyone here has one. Everyone here is right.', 'Straw for the sun. Nothing else keeps your head on.'],
  },
  Windrest: {
    shipwright: ["Wind's free in Windrest. Sails aren't.", 'Five mills on the ridge, and I made every sail on them.'],
    paint: ["Whitewash, and blue for the doors. That's the rule. I'll break it for you.", "White in the sun hurts your eyes. That's how you know it's clean."],
    chandler: ['Flour from the mills, fresh this morning. Biscuits for the voyage.', "Ship's biscuits. Not the good kind. Nobody makes the good kind."],
    board: ["When all five mills turn at once, there's weather coming.", "Wren's up in the third mill. She sees everything. Wave."],
    tailor: ['A cap for the wind. Flat, so it stays on.', 'Flour on your sleeve. Everybody in Windrest has flour on their sleeve.'],
  },
  Northwatch: {
    shipwright: ['Stone town, wooden boats. We do our best.', "If the ice has had a go at your hull, I'll put it right."],
    paint: ["Fort grey is our best seller. It's our only seller. I'm joking.", 'Paint it bright up here, so they see you coming through the fog.'],
    chandler: ['Lamp oil by the barrel. The great light drinks it.', 'Two blankets, at least. The wind finds the one you forgot.'],
    board: ["That light's never gone out. Bram sees to it.", "The fort's guns haven't fired in a hundred years. Except at New Year."],
    tailor: ["Wool, and more wool. It's Northwatch.", 'A cloak. A proper one. The kind you could sleep in on a wall.'],
  },
  Coralgate: {
    shipwright: ['Through the gate and straight to me. Everybody does.', "Coral's hard on a keel. Let me see the scrapes."],
    paint: ["Coral pink. Don't laugh. It's lovely on a hull.", 'The gate was painted this colour two hundred years ago. We touch it up every spring.'],
    chandler: ['Everything that comes to Coralgate comes through that gate. Including you.', 'Charts? The harbor office has better. Ask for Pip.'],
    board: ['Pip runs this harbor. Steered through a gale once, so they say.', "Under the gate's a good place to stand in the rain. Best gossip in town."],
    tailor: ['A brooch, a collar, something with a bit of pink.', 'Pin it on the left. Everybody here pins it on the left.'],
  },
  Frostharbor: {
    shipwright: ["Ice spikes, ice runners, ice everything. What'll it be?", "Leave her too long in the harbor and she'll freeze in. Ask me how I know."],
    paint: ["Paint doesn't dry here till summer. Come back in summer.", "Red on snow. You'll see it for miles."],
    chandler: ["Candles, oil, and something hot in a jar. You'll want all three.", 'Snow goggles? Those are for the mountain. You want soup.'],
    board: ['In out of the cold, or stand in it. Your choice.', "The longhall fire's never been let out. Not once. Ingrid sees to it."],
    tailor: ["Fur-lined, double-stitched. Nobody's ears fall off on my watch.", "Your nose is blue. That's not a colour I sell."],
  },
  Rowanmouth: {
    shipwright: ["Cedar and copper, same as on your side. It's the varnish that's different.", 'You came over the edge in that? Let me see her seams.'],
    paint: ['Vermilion. One colour, and forty words for it. That gate takes eleven pots.', 'Not vermilion for a hull. Everybody would think you were a gate.'],
    chandler: ["Rice, pickles, lamp oil. Fill the lockers. It's a long way back.", "Rockets? We let ours off when a ship comes home. You'll do."],
    board: ['Every boat that comes in goes through the gate. Go round it, and you buy the whole quay supper.', "I've never been over the edge myself. Somebody has to be here when they come back."],
    tailor: ["Indigo for work, red for feast days. It's nearly always a feast day.", 'Hold your arms out. Wide sleeves, see? You could carry a cat in there.'],
  },
  Warmwell: {
    shipwright: ["Ice is hard on a hull. Cedar's harder. Let me see her.", 'I steam the planks in the springs to bend them. Saves the firewood.'],
    paint: ['Dark cedar, white snow. Any colour looks loud up here.', 'Paint dries slow in the cold. Go and sit in the springs while you wait.'],
    chandler: ["Provisions for the crossing? Dried fish. It's always dried fish.", "Lamp oil, rope, and a towel. You'll want the towel."],
    board: ["Thick steam tonight. That means it's cold out, not warm in.", "Every boat here has come in iced to the rail at least once. Then it's straight in the springs, crew and all."],
    tailor: ['Quilted, two layers, wool between. Nobody fishes here in less.', "Your sleeves are wet. Everybody's sleeves are wet in Warmwell."],
  },
  Lionhead: {
    shipwright: ['Coral stone for the quay, cedar for the boats. Mix them up and you sink.', "The reef's sharp out there. Let me look at her keel."],
    paint: ['Red for the roofs, white for the mortar. The rest is up to you.', "There's coral dust in this. Dries as hard as a shell."],
    chandler: ['Salt fish, oranges, and pickles. Nobody here can stop making pickles.', 'Lamp oil by the jar. The light drinks more than the whole village.'],
    board: ["All five lamps lit means every boat's out. Top one dark means the keeper's asleep.", "Tide's out by noon. You can walk to the reef and back, if you're quick."],
    tailor: ["Light cotton, and loose. The sun here doesn't take no for an answer.", 'A wide hat, and something red. The lion-dogs like red.'],
  },
  // (by how many of the refugees' five quests are done: each pair is said from then until the next)
  'New Saltmarsh': {
    shipwright: {
      0: ["No yard, no slip, and somebody else's hammer. I can still tell you what's wrong with her.", "I measure everything twice here. Half this timber's been a house already."],
      4: ["My own chisels. You've no idea.", "The scaffolding comes down when the tower's finished. I've been saying so for a while."],
    },
    paint: {
      0: ["One pot of white, and there's sand in it. What can I do for you?", "I've painted a tent. Don't tell the Tailor."],
      3: ["A wall! I'd forgotten what you can do with a wall.", 'Everything goes grey with ash in a week. I paint it anyway.'],
    },
    chandler: {
      0: ['What you see is what floated.', 'The rockets are dry. I slept on them.'],
      1: ['Rope, rockets, lamp oil. Spoons, if you need a spoon.', 'The rockets are dry. I slept on them.'],
      3: ["There's a door now. Go out and come in again, if you like.", "I've a shelf for the spoons. That's how you know it's a shop."],
    },
    board: {
      0: ['I said that mountain had been quiet all my life. Nobody lets me forget it.', 'This is the square. You have to take my word for it.'],
      2: ["They've started on the tower. I've been asked not to help.", 'This is the square. You can nearly tell.'],
      5: ["Same bell, new tower, same old salt. That'll do me.", 'Hear it? It rings the boats home every evening. Yours too.'],
    },
    tailor: {
      0: ["Sailcloth. It's what there is, and you'd be surprised how well it hangs.", 'I saved the scissors. Everything else was only cloth.'],
      3: ['Straight walls, and a mirror that stays up. Come in.', "First curtains in New Saltmarsh. Everybody's been by to look at them."],
    },
  },
};

/** The four in each town with a line of their own: who they are, and what they say as you walk up (`freed`: once the Yeti is). */
export const FOLK = {
  'Port Haven': {
    fish: { who: 'A fish-seller', line: 'Fresh this morning! Well. This morning-ish.' },
    child: { who: 'A child on the quay', line: 'Is that your ship? Is she fast? Is she faster than the red one?' },
    basket: { who: 'A woman with a basket', line: "Your grandmother says you're home. She's told the whole street." },
    clock: { who: "The clock tower's keeper", line: "Three minutes fast, that clock. Everybody knows. Nobody's in a hurry." },
  },
  'Saltmarsh Harbor': {
    panner: { who: 'A salt-panner', line: "Rake it, dry it, bag it. Salt's simple. The weather isn't." },
    ringer: { who: "A bell-ringer's boy", line: "I'm allowed to ring the evening bell on Sundays. Only Sundays." },
    fisher: { who: 'An old fisher', line: "Thirty years I've sailed out of here. Never seen that mountain smoke. Not once." },
    boat: { who: 'Somebody painting a boat', line: "White again. Everything's white here, in the end." },
  },
  'Driftwood Landing': {
    mender: { who: 'A net-mender', line: "A net's mostly holes. The trick is keeping them the right size." },
    comber: { who: 'A beachcomber', line: 'Found a door on the beach this morning. Not the house, just the door.' },
    stilts: { who: 'Someone on a stilt house', line: 'Tide comes right under the floor at night. Sends you to sleep.' },
    child: { who: 'A child with a stick', line: "Have you seen the goat? She's always somewhere she shouldn't be." },
  },
  Lanternfall: {
    lamplighter: { who: 'A lamplighter', line: 'One hundred and twelve lanterns, every night. Or thereabouts.' },
    mother: { who: "A bride's mother", line: "Third wedding this week, and it's only Wednesday." },
    choir: { who: 'A choir singer on the stair', line: "We practise on the stair. The echo's better, and we can't escape." },
    sweets: { who: 'A sweet-seller', line: "Lantern cakes! Glow in the dark. They don't. But they're lovely." },
  },
  Brightwater: {
    dancer: { who: 'A dancer from the ring', line: "Dance at sunset, sleep through noon. That's Brightwater." },
    fan: { who: 'A man fanning himself', line: "Hot, isn't it? It's always hot. I say it anyway." },
    peppers: { who: 'A woman with a pepper basket', line: "Hattie's soup. Have you had Hattie's soup? Have it." },
    cart: { who: 'A boy with a goat-cart', line: 'Peppers for Hattie, one cart a day. The goat eats every third one.' },
    matador: { who: 'The matador', line: "We don't fight. I wave the cape, he walks past, everybody cheers. Eleven years now." },
    bull: { who: 'The bull', line: 'Moo. He looks at you, then at the cape, and goes back to chewing.' },
  },
  Windrest: {
    miller: { who: 'A miller covered in flour', line: "Wind's good today. Flour by the sackful." },
    kite: { who: 'A kite-flyer', line: "It went up the mill and round the sail and came back. I didn't do anything." },
    whitewash: { who: 'A woman whitewashing', line: 'Every spring, every wall. Takes me till the next spring.' },
    chase: { who: 'Somebody chasing a hat', line: 'Has anybody seen a hat? Brown, round, going that way?' },
  },
  Northwatch: {
    soldier: { who: 'A soldier on the wall', line: "Nothing to report. There's never anything to report. I love it." },
    lamp: { who: 'A lamp-carrier', line: 'Up the light with the oil, twice a day. My legs are like iron.' },
    knitting: { who: 'A woman knitting', line: 'A jumper for the winter. Started it last winter.' },
    spyglass: { who: 'A boy with a spyglass', line: "I can see the ice! No. It's a gull. I can see a gull." },
  },
  Coralgate: {
    gatekeeper: { who: 'A gatekeeper', line: "Nobody's shut that gate in forty years. I'm still the keeper, though." },
    diver: { who: 'A diver drying off', line: "The coral's never the same twice. You'd like it down there." },
    shells: { who: 'A girl selling shells', line: "One shell, one copper. Two shells, three coppers. The second one's special." },
    arch: { who: 'An old man under the arch', line: "Rain's coming. I'll stand here till it's gone. I stand here a lot." },
  },
  Frostharbor: {
    seal: { who: 'A seal hunter', line: "My brother tells the stories. I'm the one who says they're true.", freed: "Big lump, wasn't he? Lovely throwing arm." },
    shovel: { who: 'Someone shovelling snow', line: "Clear the path, it snows again. Clear the path. It's a living." },
    scarves: { who: 'A child in too many scarves', line: "I can't feel my nose. Is it still there?" },
    skater: { who: 'A skater on the frozen pond', line: "Watch this! No, don't watch this." },
  },
  Rowanmouth: {
    net: { who: 'A child with a net', line: "I'm not catching anything. I just like it when the big ships come through the gate." },
    gate: { who: 'Somebody with paint on their nose', line: "The gate wants painting again. By the time I reach the far post, the near one's faded." },
    berries: { who: 'A girl with a basket of berries', line: 'Rowan berries. Too sour to eat. We eat them anyway, with honey.' },
    leaves: { who: 'Somebody raking leaves', line: "I rake the leaves down the hill, and the wind brings them up again. We've an understanding." },
  },
  Warmwell: {
    fisher: { who: 'A fisher back from the nets', line: 'Out at dawn, back by noon, in the springs by one. Best job there is.' },
    eggs: { who: 'A boy with a basket of eggs', line: "Three hundred and they're perfect. I lost count at a hundred and twelve. These might be soup." },
    soaking: { who: 'An old woman in the springs', line: "Come in, the water's lovely. No, leave your boots. Not on my head." },
    thatch: { who: 'Somebody clearing snow off the thatch', line: 'Too much snow and the roof comes in. Too little and the house is cold. I live up here, mostly.' },
  },
  Lionhead: {
    keeper: { who: 'The lamp-keeper', line: 'Five lamps, five flights, twice a day. My knees have opinions.' },
    roofer: { who: 'A roofer with a clay lion-dog', line: "Every new roof gets one. This one's for my sister's. It looks like her." },
    reef: { who: 'A girl back from the reef', line: 'I found a shell as big as my head. I left it. Somebody was living in it.' },
    drying: { who: 'Somebody laying fish out on the wall', line: "Sun on one side, wind on the other. By tomorrow it'll keep a year." },
  },
  // (as its keepers': by the refugees' quests done)
  'New Saltmarsh': {
    quartermaster: { who: 'The quartermaster', line: {
      0: 'I counted everybody off the boats, and I got the right number. After that the rest is only things.',
      1: "Everybody has a spoon. Nobody has a bowl. We're getting there.",
      3: 'The first three roofs went to the shops. Everybody voted. The Tailor voted twice.',
      5: "I've stopped counting heads at night. Most nights.",
    } },
    gardener: { who: 'The gardener', line: {
      0: "It's good soil, this. All it wants is something to put in it.",
      2: "Beans there, onions there. That row's a surprise. The label washed off.",
      5: "The surprise was turnips. I'd hoped for anything else.",
    } },
    harbormaster: { who: 'The harbormaster', line: {
      0: "I wrote down every boat for thirty years. You're the first line in the new book.",
      3: "Thirty years of soundings, and not one of them's for this beach. I've started again.",
      5: 'I walk up, I ring it, I walk down. Nobody has to carry anybody.',
    } },
    panner: { who: 'A salt-panner', line: {
      0: 'No flats and no pans. I raked the beach this morning, out of habit.',
      2: "There's a hollow past the point that fills on a big tide. Give me one dry month.",
      5: "Salt! Only a spoonful. But we've got the spoon.",
    } },
    ringer: { who: "A bell-ringer's boy", line: {
      0: 'I still come out at bell time. Somebody should.',
      3: "The tower's got a place for a bell and no bell. I go and look at it every day.",
      5: "I'm only allowed on Sundays. I've told them it's Sunday every day this week.",
    } },
    fisher: { who: 'An old fisher', line: {
      0: "Thirty years I never saw that mountain smoke. I'd have settled for thirty-one.",
      2: "Different beach, same fish. I don't think they've noticed.",
    } },
    boat: { who: 'Somebody painting a boat', line: {
      0: 'Grey this time. Saves waiting for the ash to do it.',
      3: 'Blue! I know. I thought it was time.',
    } },
    child: { who: 'A child by a tent', line: {
      0: "We sleep in a tent! Every night! I'm never living in a house again.",
      5: "We've got a house now. I still sleep in the tent.",
    } },
  },
};

/** Said once ever, in a town with hot springs: as you first wade into a pool (ashore/town-play.js). */
export const SPRINGS = { in: 'Warm right through. Your boots will take a week to dry.' };
