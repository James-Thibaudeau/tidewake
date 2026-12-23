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
};

/** The four in each town with a line of their own: who they are, and what they say as you walk up. */
export const FOLK = {
  'Port Haven': {
    fish: { who: 'A fish-seller', line: 'Fresh this morning! Well. This morning-ish.' },
    child: { who: 'A child on the quay', line: 'Is that your ship? Is she fast? Is she faster than the red one?' },
    basket: { who: 'A woman with a basket', line: "Your grandmother says you're home. She's told the whole street." },
    clock: { who: "The clock tower's keeper", line: "Three minutes fast, that clock. Everybody knows. Nobody's in a hurry." },
  },
};
