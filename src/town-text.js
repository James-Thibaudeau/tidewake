// The words of a town on foot (Phase 22, docs/feature-plan.md, "Phase 22: A walk round the harbour").
// The signs over the places and the prompts at their doors and at your ship are plain labels, the port
// screen's own tab names. What people say is docs/town-text.md's, approved on 2026-12-22: a change to a line
// is made there and here together. A town's are here once it can be walked (towns.js WALKABLE).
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
  'Saltmarsh Harbor': "Welcome to Saltmarsh. Mind the salt pans, they're deeper than they look. Climb the bell tower before you go: you can see the mountain from the top.",
  'Driftwood Landing': "Everything here washed up one day, me included. Walk out to the old hull. There's a stair up her side to the keel.",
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
};

/** The four in each town with a line of their own: who they are, and what they say as you walk up. */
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
};
