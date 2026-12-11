// Every line of the Yeti (Phase 20), as approved in docs/yeti-text.md (2026-12-07):
// the rumour on Frostharbor's board, the wail at sea, the plateau, the freeing,
// the hand-in and the flag. The Sightings card is SIGHTINGS.yeti in story-text.js,
// Grandma's line 'yeti:freed' in home-text.js. A change to a line is made here and
// in the doc together. Blanks the game fills in: {dir} a compass word, {n} a count.
// Pure: text only, so tools/check.mjs can run it in Node.

// ---- 1. the rumour (yeti.js): on Frostharbor's board once the ice spikes are fitted; no slot, never stale
export const RUMOUR = {
  title: 'The wailing on the ice',
  label: 'A rumour',
  giver: 'The old salt',
  board: '"Wailing out past the point, three nights running. The Haugen brothers swear they saw it up on a hill: big as a door, white as the ice. Nobody here will go and look. You\'ve got the spikes for it."',
  status: 'Find what\'s wailing. Listen for it at night, or in fog.',
  talk: { eyebrow: 'Harbor talk', title: 'The Haugen brothers', text: 'Two seal hunters by the longhall fire, telling it again. It gets bigger every time. It\'s the size of a barn now.' },
  // (the board's button: the plan's, not a line of the doc)
  take: 'I\'ll go and look',
};

// ---- 2. at sea (yeti.js): within about 900 m of the island, at night or in fog, quest or no quest
export const SEA = {
  wail: 'Something is wailing, far off to the {dir}.',
  near: 'Louder now. It\'s coming from up on that hill.',
};

// ---- 3. on the plateau (ashore/yeti-play.js)
export const ARENA = {
  see: { title: 'A Yeti!', sub: 'Tangled in a whaler\'s net, and not pleased to see you' },
  tip: 'Untie the knots at the stakes. When his arm goes up, a ring shows where the snowball will land. Three hits and you\'re out cold.',
  untie: 'Untie',
  untying: 'Untying...',
  knot: 'Untied! {n} to go.',
  last: 'One knot left!',
  kneel: 'A knot takes a moment. Start one just after a snowball lands.',
  roller: 'A big one! Jump it, or step aside.',
  hit: 'Splat!',
  out: 'Seeing stars! Back by the lantern, and he\'s tangled himself up all over again.',
};

// ---- 4. freed (ashore/yeti-play.js; `status` is the tracker's, yeti.js)
export const FREED = {
  banner: { title: 'Free!', sub: 'The Yeti of Whaler\'s Fell' },
  plop: 'That one was on purpose. You\'re fairly sure it means thank you.',
  answer: 'Far across the ice, something calls back.',
  ready: 'The old salt at Frostharbor will want to hear about this.',
  status: 'Tell the old salt at Frostharbor',
  again: 'He waves from the rim. A snowball sails past you, nowhere near.',
};

// ---- 5. Frostharbor: the hand-in (yeti.js), a card from the old salt and one from the hunters
export const TOLD = {
  eyebrow: 'The old salt at Frostharbor',
  done: 'Not a monster after all',
  page: '"Tangled in a whaler\'s net? The poor great lump." The old salt laughs until they have to sit down. "And me telling everyone to bar their doors."',
  gold: 'For the truth. It\'s a better story than the rumour.',
  hunters: 'The Haugen brothers are waiting on the quay with a flag they\'ve stitched: a great white footprint on blue. "So nobody says we made it up," says one. "We did make up the barn," says the other.',
  flag: 'Yeti flag',
  flagText: 'A great white footprint on blue, for your masthead. Ask for it at the paint yard.',
  earned: 'A gift from two seal hunters',
  talk: { eyebrow: 'Harbor talk', title: 'The Haugen brothers', text: 'They don\'t tell their story any more. They tell yours.' },
  // (the cards' buttons and names: the game's usual words, not lines of the doc)
  pageName: 'The old salt',
  huntersName: 'The Haugen brothers',
  main: 'Wonderful!',
};
