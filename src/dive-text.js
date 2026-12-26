// Under the keel (Phase 23): the words of diving. Approved in docs/dive-text.md
// (change a line there and here together): the gear at the shipwright (GEAR), a
// site at sea (SITE), under water (DOWN) and the board's jobs (JOB). The eight
// Sightings cards are with the others in story-text.js. LIFE, and the lines
// marked "working" below, came after the draft and wait to be read. The two
// sites made by hand have words of their own: COURT and LIP.
// Pure: no three.js, no DOM.
export const GEAR = {
  title: 'Diving gear',
  text: 'Go over the side and walk the sea floor. Your hose runs up to the ship.',
  tiers: [null,
    'Copper helmet: down to 10 m, 90 seconds of air.',
    'Long hose: down to 20 m, and further from the ship. Two minutes of air.',
    'Deep lamp: down to 35 m, and a light for night and the dark below. Two and a half minutes of air.'],
  buy: 'Buy: {gold} gold',
  owned: 'Fitted',
  needs: 'Needs the {hull}',
  shipwright: '"Copper and canvas, same as the salvage crews wear. Walk slow, breathe easy, and if you lose your footing, don\'t panic. You\'ll float."',
};

export const SITE = {
  charted: "A dive site! Something dark under pale water. It's on your chart.",
  prompt: 'Dive',
  slow: 'Slow down to dive',
  rough: 'Too rough to dive',
  dark: 'Too dark to dive',
  gear: 'Too deep for your hose. A longer one would reach.',
  noGear: 'A dive site. The shipwright sells diving gear.',
  // what a site is called ("the wreck off Gull Rock"): the kinds are working words but the wreck's
  kinds: { reef: 'reef garden', kelp: 'kelp forest', wreck: 'wreck', ice: 'ice' },
  // …and the two made by hand, by their own names (as their banners have them)
  names: { court: 'the drowned court', deep: 'the lip of the Deep' },
};

export const DOWN = {
  tip: 'Walk the sea floor. Hold jump to float down slowly. Duck into an air bell to fill your air.',
  air: 'Air',
  bell: 'An air bell! Your air is full again.',
  low: 'Air running low. Make for an air bell, or the line.',
  hose: "The hose won't reach. A longer one would.",
  up: 'Go up',
  out: 'Out of air! The hose hauls you up.',
  hauled: 'Back on deck, puffing. You kept everything you found.',
  surfaced: 'Back on deck. {n} gold in the hold.',
  reload: "You're back at the helm, by the buoy.",
  // working: what the chest at the way's end held
  chest: 'Old gold, a little green at the edges. It goes in the hold.',
  // working: the first current that stirs near you
  current: 'A current is stirring! Wait for it to go slack, then hop across.',
  // working: down a crack too deep for the hose
  setBack: 'Too deep for the hose: back at the last air bell.',
  setBackLine: 'Too deep for the hose: back at the anchor line.',
};

// What lives there (23.5): working lines
export const LIFE = {
  jelly: 'A jellyfish! It only pushes you back. Wait for a gap, walk round, or jump over.',
  moray: 'A moray! It snaps at whoever stands still by its hole. Keep moving.',
  overhead: { whale: 'A great shadow passes overhead: the whale.', dolphins: 'Dolphins pass overhead.', turtles: 'Turtles paddle by overhead.' },
};

// The drowned court (23.7): its banner at the foot of the anchor line [title, line], and its keepsake
export const COURT = {
  banner: ['The drowned court', 'Every room, every carving, every coin'],
  chest: 'A little stone fish on a cord, looking slightly disappointed in you. It has a twin on Grandma\'s mantelpiece. Find it in the Tailor\'s wardrobe.',
};

// The lip of the Deep (23.7): its banner, the edge, and what looks up
export const LIP = {
  banner: ['The lip of the Deep', 'The sea floor stops here'],
  edge: 'Your lamp finds the cliff going down, and down, and no bottom.',
  eye: 'Far below, something enormous turns over. One great eye opens and looks at you. Then it closes, and is gone.',
};

// The board's jobs, by the kind of site: { title, text, item }. The strongbox's
// title and all the texts are approved; the items, the other two titles and the
// tracker's lines are working ones.
const STRONGBOX = { title: 'The chest went down with her', text: 'A trader lost her strongbox at {site}. Dive for it and bring it back to {port}.', item: 'Strongbox' };
export const JOB = {
  wreck: STRONGBOX,
  ice: STRONGBOX,
  kelp: { title: 'Salvage the old knife', text: 'A fisherman dropped his grandfather\'s knife at {site}. "It\'s down there somewhere. Bring it up?"', item: 'Old knife' },
  reef: { title: 'Salvage the buoy\'s bell', text: "The harbor's bell buoy lost its bell at {site}. It's somewhere on the bottom.", item: "Buoy's bell" },
  // working: the drowned court's
  court: { title: 'Salvage the bronze lamp', text: 'A scholar was drawing the carvings at {site} and dropped her lamp over the side. "Do mind the fish. They look put out enough already."', item: 'Bronze lamp' },
  dive: 'Dive at {site}',
  search: 'Search for {site}',
};
