// The words for set pieces (Phase 18.4, ashore/set-pieces.js): what each one
// is called, and where on an island it stands by the island's plan, for the
// line on the chart's card once you've been ashore: "Fern Cay: a windmill on
// the terraces." Pure (no three.js, no DOM) so tools/check.mjs reads it.

export const PIECE_TEXT = {
  names: {
    windmill: 'a windmill',
    lighthouse: 'a ruined lighthouse',
    stones: 'a ring of standing stones',
    bones: "a whale's bones",
    bell: 'a bell in a wooden frame',
    spring: 'a hot spring',
    organ: 'a basalt organ',
    clam: 'a giant clam',
    watchtower: 'an old watchtower',
    balloon: 'a beached balloon',
    hut: "a hermit's hut and garden",
    fort: 'an old fort and its cannon',
    face: 'a great stone face',
    rowboat: 'a rowboat stuck in a tree',
    shrine: 'a waterfall shrine',
    cave: "a smugglers' cave",
    figurehead: "a frozen ship's figurehead",
    cottage: "a lighthouse keeper's cottage",
    turtles: 'a turtle nesting beach',
    hull: "a shipwright's half-built hull",
  },
  // where it stands, by the island's plan (true wherever on it the kit stands: the top, or under it; a Gorge's and a
  // Sinkhole's down on the floor, which tools/check.mjs makes sure of)
  where: {
    climb: 'up the mountain', ring: 'on the reef', twin: 'by the higher peak', islets: 'on the islets', spine: 'up by the ridge',
    horn: 'on the headland', cove: 'above the cove', tower: 'by the tower', terraces: 'on the terraces', gorge: 'down in the gorge',
    sinkhole: 'down in the sinkhole', falls: 'by the falls',
  },
  // the card before you've been ashore
  unvisited: 'not yet explored.',
};

/**
 * The chart card's line for an island: "Fern Cay: a windmill on the terraces."
 * `name` the island's, `plan` its plan's, `kind` its set piece's.
 */
export function pieceLine(name, plan, kind) {
  const what = PIECE_TEXT.names[kind];
  return what ? `${name}: ${what} ${PIECE_TEXT.where[plan] || PIECE_TEXT.where.climb}.` : null;
}

/** The card's line for an island you haven't been ashore on yet: "Fern Cay: not yet explored." */
export const unexploredLine = (name) => `${name}: ${PIECE_TEXT.unvisited}`;
