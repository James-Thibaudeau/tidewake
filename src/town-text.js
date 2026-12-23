// The words of a town on foot (Phase 22, docs/feature-plan.md, "Phase 22: A walk round the harbour").
// The signs over the places and the prompts at their doors and at your ship are plain labels, the port
// screen's own tab names. What people say is docs/town-text.md's, approved on 2026-12-22: a change to a line
// is made there and here together. Port Haven's are here (22.4); the other eight towns' come with 22.5.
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

/** The rest: the prompt on the pier beside your ship and beside somebody with a line, the pause screen's button, a fall into the harbor. (The port screen's "Back to the town" is in index.html.) */
export const TOWN_TEXT = {
  aboard: 'Go aboard',
  pause: 'Back to the ship',
  talk: 'Talk',
  splash: 'Splash! Back on the pier, and a lot wetter.',
};

/** The old salt's first word in each town, said once, the first time you walk up to the board. */
export const FIRST_WORD = {
  'Port Haven': 'Ashore at last! Every door on the quay has somebody behind it. And the clock tower has a stair, if your legs are young.',
  Northwatch: "The fort's open to anybody with legs. Up the back, through the gap, and you can see all the way to the ice.",
  Coralgate: "Through the gate and you're in. Over it, and you're on top of the world. There's a flight round the back.",
  Frostharbor: "Stamp your feet, you'll keep them. The path up to the longhall is cut in the snow. Follow the lamps.",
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
};

/** The four in each town with a line of their own: who they are, and what they say as you walk up (`freed`: once the Yeti is). */
export const FOLK = {
  'Port Haven': {
    fish: { who: 'A fish-seller', line: 'Fresh this morning! Well. This morning-ish.' },
    child: { who: 'A child on the quay', line: 'Is that your ship? Is she fast? Is she faster than the red one?' },
    basket: { who: 'A woman with a basket', line: "Your grandmother says you're home. She's told the whole street." },
    clock: { who: "The clock tower's keeper", line: "Three minutes fast, that clock. Everybody knows. Nobody's in a hurry." },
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
};
